import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it, vi } from 'vitest';
import { atender } from '../../api/assistente';
import { Resposta } from '../../api/_lib/formato';
import { criarGuarda, type Guarda } from '../../api/_lib/historico';
import { novoIp, pedido } from './apoio';

const RESPOSTA = {
  texto: 'Um site institucional fica nessa faixa.',
  sugestoes: ['Sim', 'Não', 'Talvez', 'Quarta a mais'],
  estimativa: {
    titulo: 'Site',
    min: 6000,
    max: 14000,
    prazo: '3 a 5 semanas',
    dificuldade: 'baixa',
    inclui: 'Design',
    pode_subir: 'Muitas páginas',
  },
  rascunho: null,
  midia: ['id-inventado'],
};

const SESSAO = '6f1c2a4e-8b3d-4c5e-9f70-1a2b3c4d5e6f';

const mensagem = (texto: string, stop_reason = 'end_turn') => ({
  id: 'msg_1',
  type: 'message',
  role: 'assistant',
  model: 'claude-opus-5-5',
  content: [{ type: 'text', text: texto }],
  stop_reason,
  stop_sequence: null,
  usage: { input_tokens: 1, output_tokens: 1 },
});

const clienteFalso = (status: number, corpo: object) => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json' } }));
  return { fetch, cliente: new Anthropic({ apiKey: 'teste', maxRetries: 0, fetch }) };
};

const CONVERSA = { turnos: [{ role: 'user', content: 'Quanto custa um site?' }] };

describe('POST /api/assistente', () => {
  it('responde com o JSON da IA aparado (no máximo 3 sugestões)', async () => {
    const { cliente } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    const r = await atender(pedido(CONVERSA), cliente);
    expect(r.status).toBe(200);
    const corpo = Resposta.parse(await r.json());
    expect(corpo.texto).toBe(RESPOSTA.texto);
    expect(corpo.sugestoes).toEqual(['Sim', 'Não', 'Talvez']);
    expect(corpo.estimativa?.min).toBe(6000);
    expect(corpo.midia).toEqual([]);
  });

  it('guarda a pergunta e a resposta no histórico da sessão', async () => {
    const { cliente } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    const guarda = criarGuarda({});
    expect((await atender(pedido({ ...CONVERSA, sessao: SESSAO }), cliente, guarda)).status).toBe(200);
    const turnos = await guarda.ler(SESSAO);
    expect(turnos.map((t) => t.role)).toEqual(['user', 'assistant']);
    expect(turnos[0]?.content).toBe('Quanto custa um site?');
    expect(Resposta.parse(JSON.parse(turnos[1]?.content ?? '')).texto).toBe(RESPOSTA.texto);
  });

  it('sem sessão não guarda nada', async () => {
    const { cliente } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    const guarda = criarGuarda({});
    await atender(pedido(CONVERSA), cliente, guarda);
    expect(await guarda.ler(SESSAO)).toEqual([]);
  });

  it('falha ao guardar o histórico não derruba a resposta', async () => {
    const { cliente } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    const quebrada: Guarda = { ler: async () => [], somar: () => Promise.reject(new TypeError('redis fora')) };
    expect((await atender(pedido({ ...CONVERSA, sessao: SESSAO }), cliente, quebrada)).status).toBe(200);
  });

  it('sessão que não é um ID válido vira 400 sem chamar a IA', async () => {
    const { cliente, fetch } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    expect((await atender(pedido({ ...CONVERSA, sessao: '../outra-chave' }), cliente)).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('manda o sistema e a conversa com o modelo configurado', async () => {
    const { cliente, fetch } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    await atender(pedido(CONVERSA), cliente);
    const [, init] = fetch.mock.calls[0] ?? [];
    const corpo: unknown = JSON.parse(String(init?.body));
    expect(corpo).toMatchObject({ model: 'claude-opus-5-5', messages: CONVERSA.turnos, output_config: { effort: 'low' } });
    expect(JSON.stringify(corpo)).toContain('NoBuggy Assistant');
  });

  it('recusa da IA vira resposta fixa que volta para o projeto', async () => {
    const { cliente } = clienteFalso(200, mensagem('', 'refusal'));
    const r = await atender(pedido(CONVERSA), cliente);
    expect(r.status).toBe(200);
    expect(Resposta.parse(await r.json()).texto).toContain('seu projeto');
  });

  it('JSON da IA fora do formato vira 502', async () => {
    const { cliente } = clienteFalso(200, mensagem('{"texto": 1}'));
    expect((await atender(pedido(CONVERSA), cliente)).status).toBe(502);
  });

  it('IA sobrecarregada vira 503 e erro de pedido vira 502', async () => {
    const sobrecarga = clienteFalso(529, { type: 'error', error: { type: 'overloaded_error', message: 'x' } });
    expect((await atender(pedido(CONVERSA), sobrecarga.cliente)).status).toBe(503);
    const ruim = clienteFalso(400, { type: 'error', error: { type: 'invalid_request_error', message: 'x' } });
    expect((await atender(pedido(CONVERSA), ruim.cliente)).status).toBe(502);
  });

  it('sem chave da IA responde 503 sem quebrar', async () => {
    expect((await atender(pedido(CONVERSA), null)).status).toBe(503);
  });

  it('recusa conversa fora de ordem, terminando na IA, longa demais ou com papel inventado', async () => {
    const { cliente, fetch } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    const u = { role: 'user', content: 'oi' };
    const a = { role: 'assistant', content: '{}' };
    for (const turnos of [[a], [u, a], [u, u, a], Array(21).fill(u), [{ role: 'system', content: 'x' }], [{ ...u, content: 'x'.repeat(2001) }]])
      expect((await atender(pedido({ turnos }), cliente)).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('a 21ª mensagem do mesmo IP em 10 minutos leva 429 sem gastar IA', async () => {
    const { cliente, fetch } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    const ip = novoIp();
    for (let i = 0; i < 20; i++) await atender(pedido(CONVERSA, { ip }), cliente);
    const r = await atender(pedido(CONVERSA, { ip }), cliente);
    expect(r.status).toBe(429);
    expect(fetch).toHaveBeenCalledTimes(20);
  });

  it('origem de fora não chega na IA', async () => {
    const { cliente, fetch } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    expect((await atender(pedido(CONVERSA, { origem: 'https://golpe.com' }), cliente)).status).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });
});
