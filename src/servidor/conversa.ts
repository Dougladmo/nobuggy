import 'server-only';
import { PedidoDeHistorico, type TurnoGuardado } from '../compartilhado/formato';
import { guardaPadrao, type Guarda } from './historico';
import { criarLimite, recusaDe, type Recusa } from './limite';

const MINUTO = 60_000;

const limitar = criarLimite([
  { nome: 'hist-ip-10m', vezes: 60, ms: 10 * MINUTO },
  { nome: 'hist-todos-dia', vezes: 20_000, ms: 24 * 60 * MINUTO, global: true },
]);

export type ResultadoConversa = { ok: true; turnos: TurnoGuardado[] } | { ok: false; motivo: 'dados' } | Recusa;

export const lerConversa = async (dados: unknown, ip: string, guarda: Guarda = guardaPadrao): Promise<ResultadoConversa> => {
  const pedido = PedidoDeHistorico.safeParse(dados);
  if (!pedido.success) return { ok: false, motivo: 'dados' };
  const veredito = await limitar(ip);
  const recusa = recusaDe(veredito);
  if (recusa) return recusa;
  if (veredito.tipo === 'sem-servico') return { ok: false, motivo: 'limite', espera: 1 };
  return { ok: true, turnos: await guarda.ler(pedido.data.sessao) };
};
