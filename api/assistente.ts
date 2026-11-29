import Anthropic from '@anthropic-ai/sdk';
import type { z } from 'zod';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import {
  Conversa,
  FORA_DO_TEMA_POR_CONVERSA,
  FORA_DO_TEMA_POR_DIA,
  PERGUNTAS_POR_CONVERSA,
  Resposta,
} from './_lib/formato.js';
import { SISTEMA, aparar } from './_lib/harness.js';
import { lerPedido, recusaDoLimite, responder } from './_lib/http.js';
import { criarLimite, ipDe, pessoaDe } from './_lib/limite.js';
import { guardaPadrao, type Guarda } from './_lib/historico.js';
import { faltasPadrao, type Faltas } from './_lib/faltas.js';

const MINUTO = 60_000;
const DIA = 24 * 60 * MINUTO;

const limitar = criarLimite([
  { nome: 'ia-ip-10m', vezes: 20, ms: 10 * MINUTO },
  { nome: 'ia-ip-dia', vezes: 60, ms: DIA },
  { nome: 'ia-todos-dia', vezes: 3000, ms: DIA, global: true },
]);

const limitarConversa = criarLimite([{ nome: 'ia-conversa', vezes: PERGUNTAS_POR_CONVERSA, ms: 30 * DIA }]);

const RECUSA: Resposta = {
  texto: 'Nisso eu não consigo ajudar. Posso falar do seu projeto: imóvel em 3D, site, app, marca ou IA para os seus processos.',
  sugestoes: ['Tour 3D de um imóvel', 'IA para meus processos', 'Site ou app'],
  estimativa: null,
  rascunho: null,
  midia: [],
  fora_do_tema: true,
};

type Chamada = { ok: true; resposta: Resposta | null; recusou: boolean } | { ok: false; status: number };

type Turnos = z.infer<typeof Conversa>['turnos'];

const FORMATO = zodOutputFormat(Resposta);

const lerResposta = async (texto: string) => {
  const bruto: unknown = await new Response(texto).json().catch(() => null);
  const lido = Resposta.safeParse(bruto);
  return lido.success ? lido.data : null;
};

const perguntar = (cliente: Anthropic, turnos: Turnos): Promise<Chamada> =>
  cliente.messages
    .create({
      model: process.env.ASSISTENTE_MODELO || 'claude-opus-5-5',
      max_tokens: 1500,
      system: SISTEMA,
      messages: turnos,
      output_config: { effort: 'low', format: FORMATO },
    })
    .then(
      async (m): Promise<Chamada> => {
        if (m.stop_reason === 'refusal') return { ok: true, resposta: null, recusou: true };
        const texto = m.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
        return { ok: true, resposta: await lerResposta(texto), recusou: false };
      },
      (erro: unknown): Chamada => ({ ok: false, status: erro instanceof Anthropic.APIError ? (erro.status ?? 500) : 500 }),
    );

const guardar = (guarda: Guarda, sessao: string, turnos: Turnos, resposta: Resposta) => {
  const pergunta = turnos.at(-1);
  if (!pergunta) return Promise.resolve(false);
  return guarda.somar(sessao, [pergunta, { role: 'assistant', content: JSON.stringify(resposta) }]).then(
    () => true,
    () => false,
  );
};

const passouDoTema = async (faltas: Faltas, sessao: string, pessoa: string) => {
  const [naConversa, noDia] = await Promise.all([faltas.ver(`s:${sessao}`), faltas.ver(`p:${pessoa}`)]);
  return naConversa >= FORA_DO_TEMA_POR_CONVERSA || noDia >= FORA_DO_TEMA_POR_DIA;
};

const marcarFalta = (faltas: Faltas, sessao: string, pessoa: string) =>
  Promise.all([faltas.marcar(`s:${sessao}`, 30 * DIA / 1000), faltas.marcar(`p:${pessoa}`, DIA / 1000)]).then(
    () => true,
    () => false,
  );

export const atender = async (
  request: Request,
  cliente: Anthropic | null = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null,
  guarda: Guarda = guardaPadrao,
  faltas: Faltas = faltasPadrao,
) => {
  const leitura = await lerPedido(request, 128_000);
  if (!leitura.ok) return leitura.resposta;
  const pedido = Conversa.safeParse(leitura.dados);
  if (!pedido.success) return responder(400, { erro: 'conversa' });
  const { turnos, sessao, site } = pedido.data;
  if (site) return responder(200, RECUSA);
  const pessoa = pessoaDe(request);
  if (await passouDoTema(faltas, sessao, pessoa)) return responder(403, { erro: 'fora-do-tema' });
  const recusa = recusaDoLimite(await limitar(ipDe(request)));
  if (recusa) return recusa;
  const naConversa = await limitarConversa(sessao);
  if (naConversa.tipo === 'cheio') return responder(429, { erro: 'conversa-longa' });
  const semServico = recusaDoLimite(naConversa);
  if (semServico) return semServico;
  if (!cliente) return responder(503, { erro: 'indisponivel' });
  const chamada = await perguntar(cliente, turnos);
  if (!chamada.ok) return responder(chamada.status === 429 || chamada.status >= 500 ? 503 : 502, { erro: 'ia' });
  if (!chamada.recusou && !chamada.resposta) return responder(502, { erro: 'ia' });
  const resposta = chamada.resposta ? aparar(chamada.resposta) : RECUSA;
  if (resposta.fora_do_tema) await marcarFalta(faltas, sessao, pessoa);
  await guardar(guarda, sessao, turnos, resposta);
  return responder(200, resposta);
};

export const POST = (request: Request) => atender(request);
