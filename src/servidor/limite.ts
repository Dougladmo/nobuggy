import 'server-only';
import { createHash } from 'node:crypto';
import { Redis } from '@upstash/redis';

export type Regra = { nome: string; vezes: number; ms: number; global?: boolean };

export type Veredito = { tipo: 'livre' } | { tipo: 'cheio'; espera: number } | { tipo: 'sem-servico' };

type Ambiente = Record<string, string | undefined>;

type Contador = (chave: string) => Promise<{ success: boolean; reset: number }>;

const contadorNaMemoria = (regra: Regra): Contador => {
  const marcas = new Map<string, number[]>();
  return async (chave) => {
    const agora = Date.now();
    const recentes = (marcas.get(chave) ?? []).filter((t) => agora - t < regra.ms);
    const success = recentes.length < regra.vezes;
    if (success) recentes.push(agora);
    marcas.set(chave, recentes);
    return { success, reset: (recentes[0] ?? agora) + regra.ms };
  };
};

type RedisDeContagem = Pick<Redis, 'incr' | 'pexpire'>;

export const contadorNoRedis =
  (redis: RedisDeContagem, regra: Regra): Contador =>
  async (chave) => {
    const janela = Math.floor(Date.now() / regra.ms);
    const nome = `nb:${regra.nome}:${chave}:${janela}`;
    const vezes = await redis.incr(nome);
    if (vezes === 1) await redis.pexpire(nome, regra.ms);
    return { success: vezes <= regra.vezes, reset: (janela + 1) * regra.ms };
  };

export type Recusa = { ok: false; motivo: 'limite'; espera: number };

export const recusaDe = (veredito: Veredito): Recusa | null =>
  veredito.tipo === 'cheio' ? { ok: false, motivo: 'limite', espera: veredito.espera } : null;

export const anonimizar = (ip: string, sal: string) => createHash('sha256').update(`${sal}:${ip}`).digest('hex').slice(0, 32);

export const ipDe = (cabecalhos: Pick<Headers, 'get'>) =>
  cabecalhos.get('cf-connecting-ip') ??
  cabecalhos.get('x-real-ip') ??
  cabecalhos.get('x-forwarded-for')?.split(',')[0]?.trim() ??
  'desconhecido';

export const pessoaDe = (ip: string, ambiente: Ambiente = process.env) => anonimizar(ip, ambiente.LIMITE_SAL ?? '');

export const criarLimite = (regras: Regra[], ambiente: Ambiente = process.env) => {
  const url = ambiente.UPSTASH_REDIS_REST_URL;
  const token = ambiente.UPSTASH_REDIS_REST_TOKEN;
  const sal = ambiente.LIMITE_SAL ?? '';
  const producao = ambiente.VERCEL_ENV === 'production';
  const redis = url && token ? new Redis({ url, token }) : null;
  const pronto = producao ? redis !== null && sal !== '' : true;
  const contadores = regras.map((regra) => ({
    regra,
    contar: redis ? contadorNoRedis(redis, regra) : contadorNaMemoria(regra),
  }));

  return async (ip: string): Promise<Veredito> => {
    if (!pronto) return { tipo: 'sem-servico' };
    const pessoa = anonimizar(ip, sal);
    for (const { regra, contar } of contadores) {
      const { success, reset } = await contar(regra.global ? 'todos' : pessoa);
      if (!success) return { tipo: 'cheio', espera: Math.max(1, Math.ceil((reset - Date.now()) / 1000)) };
    }
    return { tipo: 'livre' };
  };
};
