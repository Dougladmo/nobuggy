import { Historico, type TurnoGuardado } from '../../api/_lib/formato';

const CHAVE = 'nb-assistente-sessao';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const daUrl = () => new URLSearchParams(location.search).get('c') ?? '';

const lerGuardada = () =>
  Promise.resolve()
    .then(() => localStorage.getItem(CHAVE) ?? '')
    .catch(() => '');

export const guardarSessao = (sessao: string) =>
  Promise.resolve()
    .then(() => localStorage.setItem(CHAVE, sessao))
    .catch(() => undefined);

export const sessaoSalva = async () => {
  const daLink = daUrl();
  if (UUID.test(daLink)) {
    await guardarSessao(daLink);
    return daLink;
  }
  const guardada = await lerGuardada();
  return UUID.test(guardada) ? guardada : '';
};

export const novaSessao = async () => {
  const sessao = crypto.randomUUID();
  await guardarSessao(sessao);
  return sessao;
};

export const alterna = (turnos: TurnoGuardado[]) =>
  turnos.length % 2 === 0 && turnos.every((t, i) => t.role === (i % 2 === 0 ? 'user' : 'assistant'));

export const carregarHistorico = (sessao: string): Promise<TurnoGuardado[]> =>
  fetch('/api/conversa', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sessao }) }).then(
    async (r) => {
      const lido = Historico.safeParse(r.ok ? await r.json().catch(() => null) : null);
      return lido.success && alterna(lido.data.turnos) ? lido.data.turnos : [];
    },
    () => [],
  );

export const linkDaConversa = (sessao: string) => `${location.origin}/assistente?c=${sessao}`;
