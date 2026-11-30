import 'server-only';
import {
  Conversa,
  FORA_DO_TEMA_POR_CONVERSA,
  FORA_DO_TEMA_POR_DIA,
  PERGUNTAS_POR_CONVERSA,
  type Encerramento,
  type Resposta,
} from '../compartilhado/formato';
import { aparar } from './harness';
import { criarMotor, type Motor, type Turnos } from './hermes';
import { criarLimite, pessoaDe, recusaDe, type Recusa } from './limite';
import { guardaPadrao, type Guarda } from './historico';
import { faltasPadrao, type Faltas } from './faltas';

const MINUTO = 60_000;
const DIA = 24 * 60 * MINUTO;

const limitar = criarLimite([
  { nome: 'ia-ip-10m', vezes: 20, ms: 10 * MINUTO },
  { nome: 'ia-ip-dia', vezes: 60, ms: DIA },
  { nome: 'ia-todos-dia', vezes: 3000, ms: DIA, global: true },
]);

const limitarConversa = criarLimite([{ nome: 'ia-conversa', vezes: PERGUNTAS_POR_CONVERSA, ms: 30 * DIA }]);

export type ResultadoAssistente =
  | { ok: true; resposta: Resposta }
  | { ok: false; motivo: Encerramento | 'dados' | 'motor' }
  | Recusa;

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

export const responder = async (
  dados: unknown,
  ip: string,
  motor: Motor | null = criarMotor(),
  guarda: Guarda = guardaPadrao,
  faltas: Faltas = faltasPadrao,
): Promise<ResultadoAssistente> => {
  if (!motor) return { ok: false, motivo: 'motor' };
  const pedido = Conversa.safeParse(dados);
  if (!pedido.success) return { ok: false, motivo: 'dados' };
  const { turnos, sessao, site } = pedido.data;
  if (site) return { ok: true, resposta: RECUSA };
  const pessoa = pessoaDe(ip);
  if (await passouDoTema(faltas, sessao, pessoa)) return { ok: false, motivo: 'fora-do-tema' };
  const doIp = await limitar(ip);
  const recusa = recusaDe(doIp);
  if (recusa) return recusa;
  if (doIp.tipo === 'sem-servico') return { ok: false, motivo: 'motor' };
  const naConversa = await limitarConversa(sessao);
  if (naConversa.tipo === 'cheio') return { ok: false, motivo: 'conversa-longa' };
  if (naConversa.tipo === 'sem-servico') return { ok: false, motivo: 'motor' };
  const chamada = await motor(turnos);
  if (!chamada.ok || !chamada.resposta) return { ok: false, motivo: 'motor' };
  const resposta = aparar(chamada.resposta);
  if (resposta.fora_do_tema) await marcarFalta(faltas, sessao, pessoa);
  await guardar(guarda, sessao, turnos, resposta);
  return { ok: true, resposta };
};
