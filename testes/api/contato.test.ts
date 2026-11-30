import { afterEach, describe, expect, it, vi } from 'vitest';
import { atender, DIA, enviarPeloResend, REGRAS_CONTATO, type Envio } from '../../api/contato';
import { novoIp, pedido } from './apoio';

const MSG = { nome: 'Ana', email: 'ana@exemplo.com', assunto: 'Site', mensagem: 'Quero um site.' };

const envioFalso = (resultado = true) => vi.fn<Envio>(async () => resultado);

describe('POST /api/contato', () => {
  it('envia a mensagem válida', async () => {
    const enviar = envioFalso();
    const r = await atender(pedido(MSG), enviar);
    expect(r.status).toBe(200);
    expect(enviar).toHaveBeenCalledWith(MSG);
  });

  it('tira quebra de linha do nome e do assunto', async () => {
    const enviar = envioFalso();
    await atender(pedido({ ...MSG, nome: 'Ana\r\nBcc: x@y.com', assunto: 'a\nb' }), enviar);
    expect(enviar).toHaveBeenCalledWith({ ...MSG, nome: 'Ana Bcc: x@y.com', assunto: 'a b' });
  });

  it('honeypot preenchido finge sucesso e não envia', async () => {
    const enviar = envioFalso();
    const r = await atender(pedido({ ...MSG, site: 'http://spam' }), enviar);
    expect(r.status).toBe(200);
    expect(enviar).not.toHaveBeenCalled();
  });

  it('recusa e-mail inválido e mensagem vazia', async () => {
    const enviar = envioFalso();
    expect((await atender(pedido({ ...MSG, email: 'nao-e-email' }), enviar)).status).toBe(400);
    expect((await atender(pedido({ ...MSG, mensagem: '   ' }), enviar)).status).toBe(400);
    expect(enviar).not.toHaveBeenCalled();
  });

  it('recusa origem de fora, método errado, formato errado, corpo grande e JSON quebrado', async () => {
    const enviar = envioFalso();
    expect((await atender(pedido(MSG, { origem: 'https://golpe.com' }), enviar)).status).toBe(403);
    expect((await atender(pedido(MSG, { origem: null }), enviar)).status).toBe(403);
    expect((await atender(pedido(MSG, { metodo: 'GET' }), enviar)).status).toBe(405);
    expect((await atender(pedido(MSG, { tipo: 'text/plain' }), enviar)).status).toBe(415);
    expect((await atender(pedido({ ...MSG, mensagem: 'x'.repeat(20_000) }), enviar)).status).toBe(413);
    expect((await atender(pedido('{quebrado'), enviar)).status).toBe(400);
    expect(enviar).not.toHaveBeenCalled();
  });

  it('o 4º envio do mesmo IP em 10 minutos leva 429 com Retry-After', async () => {
    const enviar = envioFalso();
    const ip = novoIp();
    for (let i = 0; i < 3; i++) expect((await atender(pedido(MSG, { ip }), enviar)).status).toBe(200);
    const quarto = await atender(pedido(MSG, { ip }), enviar);
    expect(quarto.status).toBe(429);
    expect(Number(quarto.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(enviar).toHaveBeenCalledTimes(3);
  });

  it('falha do provedor de e-mail vira 502', async () => {
    expect((await atender(pedido(MSG), envioFalso(false))).status).toBe(502);
  });
});

describe('limites do contato no plano grátis do Resend', () => {
  const total = (nome: string) => REGRAS_CONTATO.find((r) => r.nome === nome);

  it('cada IP envia no máximo 10 por dia', () => {
    expect(total('mail-ip-dia')).toMatchObject({ vezes: 10, ms: DIA });
  });

  it('o site inteiro fica abaixo dos 100 por dia grátis', () => {
    expect(total('mail-todos-dia')).toMatchObject({ global: true, ms: DIA });
    expect(total('mail-todos-dia')?.vezes).toBeLessThanOrEqual(50);
  });

  it('o site inteiro fica abaixo dos 3.000 por mês grátis', () => {
    expect(total('mail-todos-mes')).toMatchObject({ global: true, ms: 30 * DIA });
    expect(total('mail-todos-mes')?.vezes).toBeLessThanOrEqual(1500);
  });
});

describe('envio pelo Resend', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  const resposta = (ok: boolean) => vi.fn(async () => new Response('{}', { status: ok ? 200 : 422 }));

  it('manda texto puro para a caixa da NoBuggy com responder-para de quem escreveu', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_teste');
    const chamada = resposta(true);
    vi.stubGlobal('fetch', chamada);
    expect(await enviarPeloResend(MSG)).toBe(true);
    const [url, opcoes] = chamada.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect(new Headers(opcoes.headers).get('authorization')).toBe('Bearer re_teste');
    expect(JSON.parse(String(opcoes.body))).toEqual({
      from: 'Site NoBuggy <site@nobuggy.com.br>',
      to: ['contato@nobuggy.com.br'],
      reply_to: 'ana@exemplo.com',
      subject: 'Contato pelo site: Site',
      text: 'Nome: Ana\nE-mail: ana@exemplo.com\nAssunto: Site\n\nQuero um site.',
    });
  });

  it('usa remetente e destino das envs quando existem', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_teste');
    vi.stubEnv('CONTATO_DE', 'onboarding@resend.dev');
    vi.stubEnv('CONTATO_PARA', 'caixa@exemplo.com');
    const chamada = resposta(true);
    vi.stubGlobal('fetch', chamada);
    await enviarPeloResend({ ...MSG, assunto: '' });
    const corpo = JSON.parse(String((chamada.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(corpo).toMatchObject({ from: 'onboarding@resend.dev', to: ['caixa@exemplo.com'], subject: 'Contato pelo site: Ana' });
  });

  it('sem chave não chama o Resend e falha', async () => {
    vi.stubEnv('RESEND_API_KEY', '');
    const chamada = resposta(true);
    vi.stubGlobal('fetch', chamada);
    expect(await enviarPeloResend(MSG)).toBe(false);
    expect(chamada).not.toHaveBeenCalled();
  });

  it('recusa do Resend vira falha', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_teste');
    vi.stubGlobal('fetch', resposta(false));
    expect(await enviarPeloResend(MSG)).toBe(false);
  });
});
