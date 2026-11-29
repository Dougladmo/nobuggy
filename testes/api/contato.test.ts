import { describe, expect, it, vi } from 'vitest';
import { atender, type Envio } from '../../api/contato';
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
