import { describe, expect, it } from 'vitest';
import { lerConversa } from '../../src/servidor/conversa';
import { criarGuarda } from '../../src/servidor/historico';
import { type TurnoGuardado } from '../../src/compartilhado/formato';
import { novoIp } from './apoio';

const SESSAO = '0d9e8f7a-6b5c-4d3e-8f21-0a1b2c3d4e5f';

describe('leitura da conversa', () => {
  it('devolve o histórico guardado da sessão', async () => {
    const guarda = criarGuarda({});
    await guarda.somar(SESSAO, [
      { role: 'user', content: 'oi' },
      { role: 'assistant', content: '{"texto":"olá"}' },
    ]);
    const r = await lerConversa({ sessao: SESSAO }, novoIp(), guarda);
    expect(r.ok).toBe(true);
    expect(r.ok && r.turnos).toHaveLength(2);
  });

  it('sessão desconhecida devolve histórico vazio', async () => {
    expect(await lerConversa({ sessao: SESSAO }, novoIp(), criarGuarda({}))).toEqual({ ok: true, turnos: [] });
  });

  it('recusa ID inválido', async () => {
    const guarda = criarGuarda({});
    expect(await lerConversa({ sessao: 'nb:limite:todos' }, novoIp(), guarda)).toEqual({ ok: false, motivo: 'dados' });
    expect(await lerConversa(null, novoIp(), guarda)).toEqual({ ok: false, motivo: 'dados' });
  });

  it('a 61ª leitura do mesmo IP em 10 minutos é recusada pelo limite com tempo de espera', async () => {
    const guarda = criarGuarda({});
    const ip = novoIp();
    for (let i = 0; i < 60; i++) expect((await lerConversa({ sessao: SESSAO }, ip, guarda)).ok).toBe(true);
    const r = await lerConversa({ sessao: SESSAO }, ip, guarda);
    expect(r).toMatchObject({ ok: false, motivo: 'limite' });
    expect(r.ok === false && r.motivo === 'limite' ? r.espera : 0).toBeGreaterThan(0);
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
