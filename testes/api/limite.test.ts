import { describe, expect, it } from 'vitest';
import { anonimizar, contadorNoRedis, criarLimite, ipDe } from '../../api/_lib/limite';
import { origemPermitida } from '../../api/_lib/http';

describe('limite por IP', () => {
  it('libera até o limite e depois devolve quanto tempo esperar', async () => {
    const limitar = criarLimite([{ nome: 't', vezes: 2, ms: 60_000 }], {});
    expect(await limitar('1.1.1.1')).toEqual({ tipo: 'livre' });
    expect(await limitar('1.1.1.1')).toEqual({ tipo: 'livre' });
    const terceiro = await limitar('1.1.1.1');
    expect(terceiro.tipo).toBe('cheio');
    expect(terceiro.tipo === 'cheio' && terceiro.espera).toBeGreaterThan(50);
    expect(await limitar('2.2.2.2')).toEqual({ tipo: 'livre' });
  });

  it('o teto global vale para todos os IPs juntos', async () => {
    const limitar = criarLimite([{ nome: 'g', vezes: 2, ms: 60_000, global: true }], {});
    await limitar('1.1.1.1');
    await limitar('2.2.2.2');
    expect((await limitar('3.3.3.3')).tipo).toBe('cheio');
  });

  it('em produção sem Redis ou sem sal recusa em vez de liberar sem limite', async () => {
    const semRedis = criarLimite([{ nome: 'p', vezes: 5, ms: 1000 }], { VERCEL_ENV: 'production', LIMITE_SAL: 'x' });
    expect(await semRedis('1.1.1.1')).toEqual({ tipo: 'sem-servico' });
    const semSal = criarLimite([{ nome: 'p', vezes: 5, ms: 1000 }], {
      VERCEL_ENV: 'production',
      UPSTASH_REDIS_REST_URL: 'https://exemplo.upstash.io',
      UPSTASH_REDIS_REST_TOKEN: 't',
    });
    expect(await semSal('1.1.1.1')).toEqual({ tipo: 'sem-servico' });
  });

  it('guarda só o hash do IP, nunca o IP', () => {
    const chave = anonimizar('189.10.20.30', 'sal');
    expect(chave).toMatch(/^[0-9a-f]{32}$/);
    expect(chave).not.toContain('189');
    expect(anonimizar('189.10.20.30', 'outro')).not.toBe(chave);
  });

  it('lê o IP do Cloudflare antes do da Vercel', () => {
    const r = new Request('http://x', { headers: { 'cf-connecting-ip': '1.2.3.4', 'x-real-ip': '9.9.9.9' } });
    expect(ipDe(r)).toBe('1.2.3.4');
    expect(ipDe(new Request('http://x', { headers: { 'x-forwarded-for': '5.6.7.8, 10.0.0.1' } }))).toBe('5.6.7.8');
  });
});

describe('contador no Redis', () => {
  const redisComum = () => {
    const valores = new Map<string, number>();
    return {
      incr: async (chave: string) => {
        const n = (valores.get(chave) ?? 0) + 1;
        valores.set(chave, n);
        return n;
      },
      pexpire: async () => 1 as const,
    };
  };

  it('conta num Redis comum só com INCR e PEXPIRE, sem o script exclusivo da Upstash', async () => {
    const contar = contadorNoRedis(redisComum(), { nome: 'r', vezes: 2, ms: 60_000 });
    expect((await contar('a')).success).toBe(true);
    expect((await contar('a')).success).toBe(true);
    const terceiro = await contar('a');
    expect(terceiro.success).toBe(false);
    expect(terceiro.reset).toBeGreaterThan(Date.now());
    expect((await contar('b')).success).toBe(true);
  });
});

describe('origem', () => {
  it('aceita o domínio e a URL da Vercel, recusa o resto', () => {
    expect(origemPermitida('https://nobuggy.com.br', {})).toBe(true);
    expect(origemPermitida('https://www.nobuggy.com.br', {})).toBe(true);
    expect(origemPermitida('https://previa-x.vercel.app', { VERCEL_URL: 'previa-x.vercel.app' })).toBe(true);
    expect(origemPermitida('https://golpe.com', {})).toBe(false);
    expect(origemPermitida(null, {})).toBe(false);
  });

  it('localhost só fora de produção', () => {
    expect(origemPermitida('http://localhost:5180', {})).toBe(true);
    expect(origemPermitida('http://localhost:5180', { VERCEL_ENV: 'production' })).toBe(false);
  });
});
