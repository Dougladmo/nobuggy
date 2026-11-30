import 'server-only';
import { Redis } from '@upstash/redis';

type Ambiente = Record<string, string | undefined>;

export type Faltas = {
  ver: (chave: string) => Promise<number>;
  marcar: (chave: string, validadeS: number) => Promise<void>;
};

const nome = (chave: string) => `nb:fora:${chave}`;

const faltasNoRedis = (redis: Redis): Faltas => ({
  ver: async (chave) => Number((await redis.get<number>(nome(chave))) ?? 0),
  marcar: async (chave, validadeS) => {
    await redis.pipeline().incr(nome(chave)).expire(nome(chave), validadeS).exec();
  },
});

const faltasNaMemoria = (): Faltas => {
  const contas = new Map<string, { n: number; ate: number }>();
  const atual = (chave: string) => {
    const conta = contas.get(chave);
    return conta && conta.ate > Date.now() ? conta.n : 0;
  };
  return {
    ver: async (chave) => atual(chave),
    marcar: async (chave, validadeS) => {
      contas.set(chave, { n: atual(chave) + 1, ate: Date.now() + validadeS * 1000 });
    },
  };
};

export const criarFaltas = (ambiente: Ambiente = process.env): Faltas => {
  const url = ambiente.UPSTASH_REDIS_REST_URL;
  const token = ambiente.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? faltasNoRedis(new Redis({ url, token })) : faltasNaMemoria();
};

export const faltasPadrao = criarFaltas();
