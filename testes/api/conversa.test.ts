import { describe, expect, it } from 'vitest';
import { atender } from '../../api/conversa';
import { criarGuarda } from '../../api/_lib/historico';
import { Historico, type TurnoGuardado } from '../../api/_lib/formato';
import { novoIp, pedido } from './apoio';

const SESSAO = '0d9e8f7a-6b5c-4d3e-8f21-0a1b2c3d4e5f';

describe('POST /api/conversa', () => {
  it('devolve o histórico guardado da sessão', async () => {
    const guarda = criarGuarda({});
    await guarda.somar(SESSAO, [
      { role: 'user', content: 'oi' },
      { role: 'assistant', content: '{"texto":"olá"}' },
    ]);
    const r = await atender(pedido({ sessao: SESSAO }), guarda);
    expect(r.status).toBe(200);
    expect(Historico.parse(await r.json()).turnos).toHaveLength(2);
  });

  it('sessão desconhecida devolve histórico vazio', async () => {
    const r = await atender(pedido({ sessao: SESSAO }), criarGuarda({}));
    expect(Historico.parse(await r.json()).turnos).toEqual([]);
  });

  it('recusa ID inválido e origem de fora', async () => {
    const guarda = criarGuarda({});
    expect((await atender(pedido({ sessao: 'nb:limite:todos' }), guarda)).status).toBe(400);
    expect((await atender(pedido({ sessao: SESSAO }, { origem: 'https://golpe.com' }), guarda)).status).toBe(403);
  });

  it('a 61ª leitura do mesmo IP em 10 minutos leva 429', async () => {
    const guarda = criarGuarda({});
    const ip = novoIp();
    for (let i = 0; i < 60; i++) await atender(pedido({ sessao: SESSAO }, { ip }), guarda);
    expect((await atender(pedido({ sessao: SESSAO }, { ip }), guarda)).status).toBe(429);
  });

  it('guarda no máximo 120 mensagens por conversa', async () => {
    const guarda = criarGuarda({});
    const par: TurnoGuardado[] = [
      { role: 'user', content: 'oi' },
      { role: 'assistant', content: '{}' },
    ];
    for (let i = 0; i < 70; i++) await guarda.somar(SESSAO, par);
    const turnos = await guarda.ler(SESSAO);
    expect(turnos).toHaveLength(120);
    expect(turnos[0]?.role).toBe('user');
  });
});
