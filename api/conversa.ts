import { PedidoDeHistorico } from './_lib/formato.js';
import { guardaPadrao, type Guarda } from './_lib/historico.js';
import { lerPedido, recusaDoLimite, responder } from './_lib/http.js';
import { criarLimite, ipDe } from './_lib/limite.js';

const MINUTO = 60_000;

const limitar = criarLimite([
  { nome: 'hist-ip-10m', vezes: 60, ms: 10 * MINUTO },
  { nome: 'hist-todos-dia', vezes: 20_000, ms: 24 * 60 * MINUTO, global: true },
]);

export const atender = async (request: Request, guarda: Guarda = guardaPadrao) => {
  const leitura = await lerPedido(request, 1_000);
  if (!leitura.ok) return leitura.resposta;
  const pedido = PedidoDeHistorico.safeParse(leitura.dados);
  if (!pedido.success) return responder(400, { erro: 'sessao' });
  const recusa = recusaDoLimite(await limitar(ipDe(request)));
  if (recusa) return recusa;
  return responder(200, { turnos: await guarda.ler(pedido.data.sessao) });
};

export const POST = (request: Request) => atender(request);
