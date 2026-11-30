import 'server-only';
import { Redis } from '@upstash/redis';
import { Historico, type TurnoGuardado } from '../compartilhado/formato';

type Ambiente = Record<string, string | undefined>;

export const TURNOS_GUARDADOS = 120;
const VALIDADE_S = 30 * 24 * 60 * 60;

export type Guarda = {
  ler: (sessao: string) => Promise<TurnoGuardado[]>;
  somar: (sessao: string, turnos: TurnoGuardado[]) => Promise<void>;
};

const chave = (sessao: string) => `nb:conversa:${sessao}`;

const validar = (turnos: unknown[]) => {
  const lido = Historico.safeParse({ turnos });
  return lido.success ? lido.data.turnos : [];
};

const guardaNoRedis = (redis: Redis): Guarda => ({
  ler: async (sessao) => validar(await redis.lrange<unknown>(chave(sessao), 0, -1)),
  somar: async (sessao, turnos) => {
    await redis
      .pipeline()
      .rpush(chave(sessao), ...turnos)
      .ltrim(chave(sessao), -TURNOS_GUARDADOS, -1)
      .expire(chave(sessao), VALIDADE_S)
      .exec();
  },
});

const guardaNaMemoria = (): Guarda => {
  const conversas = new Map<string, TurnoGuardado[]>();
  return {
    ler: async (sessao) => conversas.get(sessao) ?? [],
    somar: async (sessao, turnos) => {
      conversas.set(sessao, [...(conversas.get(sessao) ?? []), ...turnos].slice(-TURNOS_GUARDADOS));
    },
  };
};

export const criarGuarda = (ambiente: Ambiente = process.env): Guarda => {
  const url = ambiente.UPSTASH_REDIS_REST_URL;
  const token = ambiente.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? guardaNoRedis(new Redis({ url, token })) : guardaNaMemoria();
};

export const guardaPadrao = criarGuarda();
