import { afterEach, describe, expect, it, vi } from 'vitest';
import { atender, DIA, enviarPeloEmailJs, REGRAS_CONTATO, type Envio } from '../../api/contato';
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

describe('limites do contato no plano grátis do EmailJS', () => {
  const total = (nome: string) => REGRAS_CONTATO.find((r) => r.nome === nome);
  const EMAILS_POR_CONTATO = 2;

  it('cada IP envia no máximo 10 por dia', () => {
    expect(total('mail-ip-dia')).toMatchObject({ vezes: 10, ms: DIA });
  });

  it('contato e confirmação somados não passam de 180 e-mails por mês, abaixo dos 200 grátis', () => {
    expect(total('mail-todos-mes')).toMatchObject({ global: true, ms: 30 * DIA });
    expect((total('mail-todos-mes')?.vezes ?? Infinity) * EMAILS_POR_CONTATO).toBeLessThanOrEqual(180);
  });

  it('o site inteiro não gasta a cota do mês num dia só', () => {
    expect(total('mail-todos-dia')).toMatchObject({ global: true, ms: DIA });
    expect((total('mail-todos-dia')?.vezes ?? Infinity) * EMAILS_POR_CONTATO).toBeLessThanOrEqual(20);
  });
});

describe('envio pelo EmailJS', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  const resposta = (...oks: boolean[]) => {
    const fila = [...oks];
    return vi.fn(async () => new Response('OK', { status: (fila.shift() ?? true) ? 200 : 400 }));
  };
  const corpos = (chamada: ReturnType<typeof resposta>) =>
    chamada.mock.calls.map((c) => JSON.parse(String((c as unknown as [string, RequestInit])[1].body)));

  it('manda o aviso para a equipe e depois a confirmação para quem escreveu', async () => {
    vi.stubEnv('EMAILJS_PUBLIC_KEY', 'pub');
    vi.stubEnv('EMAILJS_PRIVATE_KEY', 'priv');
    vi.stubEnv('EMAILJS_TEMPLATE_ID', 'template_equipe');
    vi.stubEnv('EMAILJS_TEMPLATE_CONFIRMACAO_ID', 'template_confirmacao');
    const chamada = resposta(true, true);
    vi.stubGlobal('fetch', chamada);
    expect(await enviarPeloEmailJs(MSG)).toBe(true);
    const [equipe, confirmacao] = corpos(chamada);
    expect(equipe).toMatchObject({ template_id: 'template_equipe', user_id: 'pub', accessToken: 'priv', template_params: MSG });
    expect(confirmacao).toMatchObject({ template_id: 'template_confirmacao', template_params: MSG });
  });

  it('sem template de confirmação manda só o aviso para a equipe', async () => {
    vi.stubEnv('EMAILJS_TEMPLATE_CONFIRMACAO_ID', '');
    const chamada = resposta(true);
    vi.stubGlobal('fetch', chamada);
    expect(await enviarPeloEmailJs(MSG)).toBe(true);
    expect(chamada).toHaveBeenCalledTimes(1);
  });

  it('se o aviso para a equipe falha, não confirma nada para quem escreveu', async () => {
    vi.stubEnv('EMAILJS_TEMPLATE_CONFIRMACAO_ID', 'template_confirmacao');
    const chamada = resposta(false);
    vi.stubGlobal('fetch', chamada);
    expect(await enviarPeloEmailJs(MSG)).toBe(false);
    expect(chamada).toHaveBeenCalledTimes(1);
  });

  it('falha só na confirmação não derruba o contato, que já chegou na equipe', async () => {
    vi.stubEnv('EMAILJS_TEMPLATE_CONFIRMACAO_ID', 'template_confirmacao');
    vi.stubGlobal('fetch', resposta(true, false));
    expect(await enviarPeloEmailJs(MSG)).toBe(true);
  });
});
