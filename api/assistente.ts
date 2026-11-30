import {
  Conversa,
  FORA_DO_TEMA_POR_CONVERSA,
  FORA_DO_TEMA_POR_DIA,
  PERGUNTAS_POR_CONVERSA,
  Resposta,
} from './_lib/formato.js';
import { aparar } from './_lib/harness.js';
import { criarMotor, type Motor, type Turnos } from './_lib/hermes.js';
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
  motor: Motor | null = criarMotor(),
  guarda: Guarda = guardaPadrao,
  faltas: Faltas = faltasPadrao,
) => {
  const leitura = await lerPedido(request, 128_000);
  if (!leitura.ok) return leitura.resposta;
  if (!motor) return responder(503, { erro: 'indisponivel' });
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
  const chamada = await motor(turnos);
  if (!chamada.ok) return responder(chamada.status === 429 || chamada.status >= 500 ? 503 : 502, { erro: 'ia' });
  if (!chamada.resposta) return responder(502, { erro: 'ia' });
  const resposta = aparar(chamada.resposta);
  if (resposta.fora_do_tema) await marcarFalta(faltas, sessao, pessoa);
  await guardar(guarda, sessao, turnos, resposta);
  return responder(200, resposta);
};

export const POST = (request: Request) => atender(request);
