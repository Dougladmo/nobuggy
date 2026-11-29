import Anthropic from '@anthropic-ai/sdk';
import type { z } from 'zod';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { Conversa, Resposta } from './_lib/formato.js';
import { SISTEMA, aparar } from './_lib/harness.js';
import { lerPedido, recusaDoLimite, responder } from './_lib/http.js';
import { criarLimite, ipDe } from './_lib/limite.js';

const MINUTO = 60_000;
const DIA = 24 * 60 * MINUTO;

const limitar = criarLimite([
  { nome: 'ia-ip-10m', vezes: 20, ms: 10 * MINUTO },
  { nome: 'ia-ip-dia', vezes: 80, ms: DIA },
  { nome: 'ia-todos-dia', vezes: 3000, ms: DIA, global: true },
]);

const RECUSA: Resposta = {
  texto: 'Nisso eu não consigo ajudar. Posso falar do seu projeto: imóvel em 3D, site, app, marca ou IA para os seus processos.',
  sugestoes: ['Tour 3D de um imóvel', 'IA para meus processos', 'Site ou app'],
  estimativa: null,
  rascunho: null,
};

type Chamada = { ok: true; resposta: Resposta | null; recusou: boolean } | { ok: false; status: number };

const FORMATO = zodOutputFormat(Resposta);

const lerResposta = async (texto: string) => {
  const bruto: unknown = await new Response(texto).json().catch(() => null);
  const lido = Resposta.safeParse(bruto);
  return lido.success ? lido.data : null;
};

const perguntar = (cliente: Anthropic, turnos: z.infer<typeof Conversa>['turnos']): Promise<Chamada> =>
  cliente.messages
    .create({
      model: process.env.ASSISTENTE_MODELO || 'claude-opus-5-5',
      max_tokens: 2000,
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

export const atender = async (request: Request, cliente: Anthropic | null = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null) => {
  const leitura = await lerPedido(request, 128_000);
  if (!leitura.ok) return leitura.resposta;
  const pedido = Conversa.safeParse(leitura.dados);
  if (!pedido.success) return responder(400, { erro: 'conversa' });
  if (pedido.data.site) return responder(200, RECUSA);
  const recusa = recusaDoLimite(await limitar(ipDe(request)));
  if (recusa) return recusa;
  if (!cliente) return responder(503, { erro: 'indisponivel' });
  const chamada = await perguntar(cliente, pedido.data.turnos);
  if (!chamada.ok) return responder(chamada.status === 429 || chamada.status >= 500 ? 503 : 502, { erro: 'ia' });
  if (chamada.recusou) return responder(200, RECUSA);
  if (!chamada.resposta) return responder(502, { erro: 'ia' });
  return responder(200, aparar(chamada.resposta));
};

export const POST = (request: Request) => atender(request);
