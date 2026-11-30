import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { atender } from '../../api/assistente';
import { Resposta } from '../../api/_lib/formato';
import { criarGuarda, type Guarda } from '../../api/_lib/historico';
import { criarFaltas } from '../../api/_lib/faltas';
import { criarMotor } from '../../api/_lib/hermes';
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
  fora_do_tema: false,
};

const FORA = { ...RESPOSTA, texto: 'Só falo dos projetos da NoBuggy.', estimativa: null, midia: [], fora_do_tema: true };

const mensagem = (texto: string) => ({
  id: 'chatcmpl-1',
  object: 'chat.completion',
  model: 'nobuggy',
  choices: [{ index: 0, message: { role: 'assistant', content: texto }, finish_reason: 'stop' }],
});

const HERMES = { ASSISTENTE: 'ligado', HERMES_URL: 'https://hermes.teste', HERMES_KEY: 'chave-teste' };

const clienteFalso = (status: number, corpo: object) => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json' } }));
  return { fetch, cliente: criarMotor(HERMES, fetch) };
};

const TURNOS = [{ role: 'user', content: 'Quanto custa um site?' }];

const conversa = (sessao: string = crypto.randomUUID()) => ({ turnos: TURNOS, sessao });

describe('POST /api/assistente', () => {
  it('responde com o JSON da IA aparado (no máximo 3 sugestões)', async () => {
    const { cliente } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    const r = await atender(pedido(conversa()), cliente);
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
    const sessao = crypto.randomUUID();
    expect((await atender(pedido(conversa(sessao)), cliente, guarda)).status).toBe(200);
    const turnos = await guarda.ler(sessao);
    expect(turnos.map((t) => t.role)).toEqual(['user', 'assistant']);
    expect(turnos[0]?.content).toBe('Quanto custa um site?');
    expect(Resposta.parse(JSON.parse(turnos[1]?.content ?? '')).texto).toBe(RESPOSTA.texto);
  });

  it('pedido sem sessão vira 400 sem chamar a IA', async () => {
    const { cliente, fetch } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    expect((await atender(pedido({ turnos: TURNOS }), cliente)).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('falha ao guardar o histórico não derruba a resposta', async () => {
    const { cliente } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    const quebrada: Guarda = { ler: async () => [], somar: () => Promise.reject(new TypeError('redis fora')) };
    expect((await atender(pedido(conversa()), cliente, quebrada)).status).toBe(200);
  });

  it('sessão que não é um ID válido vira 400 sem chamar a IA', async () => {
    const { cliente, fetch } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    expect((await atender(pedido({ turnos: TURNOS, sessao: '../outra-chave' }), cliente)).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('manda as instruções do site e a conversa para o Hermes com a chave', async () => {
    const { cliente, fetch } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    await atender(pedido(conversa()), cliente);
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(String(url)).toBe('https://hermes.teste/v1/chat/completions');
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer chave-teste');
    const corpo = z.object({ stream: z.boolean(), messages: z.array(z.object({ role: z.string(), content: z.string() })) }).parse(JSON.parse(String(init?.body)));
    expect(corpo.stream).toBe(false);
    expect(corpo.messages[0]?.role).toBe('system');
    expect(corpo.messages[0]?.content).toContain('FORMATO');
    expect(corpo.messages.slice(1)).toEqual(TURNOS);
  });

  it('JSON com texto ou bloco de código em volta ainda é lido', async () => {
    const { cliente } = clienteFalso(200, mensagem('Claro!\n```json\n' + JSON.stringify(RESPOSTA) + '\n```'));
    const r = await atender(pedido(conversa()), cliente);
    expect(r.status).toBe(200);
    expect(Resposta.parse(await r.json()).texto).toBe(RESPOSTA.texto);
  });

  it('resposta sem JSON vira 502 sem contar falta', async () => {
    const { cliente } = clienteFalso(200, mensagem('Não posso ajudar com isso.'));
    const faltas = criarFaltas({});
    const sessao = crypto.randomUUID();
    expect((await atender(pedido(conversa(sessao)), cliente, criarGuarda({}), faltas)).status).toBe(502);
    expect(await faltas.ver(`s:${sessao}`)).toBe(0);
  });

  it('Hermes fora do ar ou lento vira 503', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => Promise.reject(new DOMException('tempo', 'TimeoutError')));
    expect((await atender(pedido(conversa()), criarMotor(HERMES, fetch))).status).toBe(503);
  });

  it('sem endereço ou chave do Hermes o motor nem é criado', () => {
    expect(criarMotor({ ASSISTENTE: 'ligado', HERMES_URL: 'https://hermes.teste' })).toBeNull();
    expect(criarMotor({ ASSISTENTE: 'ligado', HERMES_KEY: 'x' })).toBeNull();
  });

  it('com a chave ASSISTENTE desligada o motor não é criado mesmo com Hermes configurado', () => {
    expect(criarMotor({ HERMES_URL: 'https://hermes.teste', HERMES_KEY: 'x' })).toBeNull();
    expect(criarMotor({ ASSISTENTE: 'desligado', HERMES_URL: 'https://hermes.teste', HERMES_KEY: 'x' })).toBeNull();
  });

  it('assistente desligado responde 503 sem gastar o limite do IP', async () => {
    const ip = novoIp();
    for (let i = 0; i < 21; i++) expect((await atender(pedido(conversa(), { ip }), null)).status).toBe(503);
    const r = await atender(pedido(conversa(), { ip }), null);
    expect(await r.json()).toEqual({ erro: 'indisponivel' });
  });

  it('JSON da IA fora do formato vira 502', async () => {
    const { cliente } = clienteFalso(200, mensagem('{"texto": 1}'));
    expect((await atender(pedido(conversa()), cliente)).status).toBe(502);
  });

  it('IA sobrecarregada vira 503 e erro de pedido vira 502', async () => {
    const sobrecarga = clienteFalso(529, { error: { message: 'x' } });
    expect((await atender(pedido(conversa()), sobrecarga.cliente)).status).toBe(503);
    const ruim = clienteFalso(401, { error: { message: 'x' } });
    expect((await atender(pedido(conversa()), ruim.cliente)).status).toBe(502);
  });

  it('sem chave da IA responde 503 sem quebrar', async () => {
    expect((await atender(pedido(conversa()), null)).status).toBe(503);
  });

  it('recusa conversa fora de ordem, terminando na IA, longa demais ou com papel inventado', async () => {
    const { cliente, fetch } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    const u = { role: 'user', content: 'oi' };
    const a = { role: 'assistant', content: '{}' };
    for (const turnos of [[a], [u, a], [u, u, a], Array(21).fill(u), [{ role: 'system', content: 'x' }], [{ ...u, content: 'x'.repeat(2001) }]])
      expect((await atender(pedido({ turnos, sessao: crypto.randomUUID() }), cliente)).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('a 21ª mensagem do mesmo IP em 10 minutos leva 429 sem gastar IA', async () => {
    const { cliente, fetch } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    const ip = novoIp();
    for (let i = 0; i < 20; i++) await atender(pedido(conversa(), { ip }), cliente);
    const r = await atender(pedido(conversa(), { ip }), cliente);
    expect(r.status).toBe(429);
    expect(fetch).toHaveBeenCalledTimes(20);
  });

  it('origem de fora não chega na IA', async () => {
    const { cliente, fetch } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    expect((await atender(pedido(conversa(), { origem: 'https://golpe.com' }), cliente)).status).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('a 26ª pergunta da mesma conversa leva 429 de conversa longa sem gastar IA', async () => {
    const { cliente, fetch } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    const sessao = crypto.randomUUID();
    for (let i = 0; i < 25; i++) expect((await atender(pedido(conversa(sessao)), cliente)).status).toBe(200);
    const r = await atender(pedido(conversa(sessao)), cliente);
    expect(r.status).toBe(429);
    expect(await r.json()).toEqual({ erro: 'conversa-longa' });
    expect(fetch).toHaveBeenCalledTimes(25);
  });

  it('três respostas fora do tema fecham a conversa sem gastar mais IA', async () => {
    const { cliente, fetch } = clienteFalso(200, mensagem(JSON.stringify(FORA)));
    const faltas = criarFaltas({});
    const sessao = crypto.randomUUID();
    for (let i = 0; i < 3; i++) await atender(pedido(conversa(sessao)), cliente, criarGuarda({}), faltas);
    const r = await atender(pedido(conversa(sessao)), cliente, criarGuarda({}), faltas);
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ erro: 'fora-do-tema' });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('seis faltas no dia fecham o assistente para o mesmo IP mesmo em conversa nova', async () => {
    const { cliente, fetch } = clienteFalso(200, mensagem(JSON.stringify(FORA)));
    const faltas = criarFaltas({});
    const ip = novoIp();
    for (let i = 0; i < 6; i++) await atender(pedido(conversa(), { ip }), cliente, criarGuarda({}), faltas);
    expect((await atender(pedido(conversa(), { ip }), cliente, criarGuarda({}), faltas)).status).toBe(403);
    expect((await atender(pedido(conversa()), cliente, criarGuarda({}), faltas)).status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(7);
  });

  it('resposta dentro do tema não conta falta', async () => {
    const { cliente } = clienteFalso(200, mensagem(JSON.stringify(RESPOSTA)));
    const faltas = criarFaltas({});
    const sessao = crypto.randomUUID();
    for (let i = 0; i < 4; i++) expect((await atender(pedido(conversa(sessao)), cliente, criarGuarda({}), faltas)).status).toBe(200);
    expect(await faltas.ver(`s:${sessao}`)).toBe(0);
  });
});
