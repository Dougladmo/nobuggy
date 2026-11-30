import { afterEach, describe, expect, it, vi } from "vitest";
import {
  atender,
  DIA,
  enviarPeloResend,
  REGRAS_CONTATO,
  type Envio,
} from "../../api/contato";
import { novoIp, pedido } from "./apoio";

const MSG = {
  nome: "Ana",
  email: "ana@exemplo.com",
  assunto: "Site",
  mensagem: "Quero um site.",
};

const envioFalso = (resultado = true) => vi.fn<Envio>(async () => resultado);

describe("POST /api/contato", () => {
  it("envia a mensagem válida", async () => {
    const enviar = envioFalso();
    const r = await atender(pedido(MSG), enviar);
    expect(r.status).toBe(200);
    expect(enviar).toHaveBeenCalledWith(MSG);
  });

  it("tira quebra de linha do nome e do assunto", async () => {
    const enviar = envioFalso();
    await atender(
      pedido({ ...MSG, nome: "Ana\r\nBcc: x@y.com", assunto: "a\nb" }),
      enviar,
    );
    expect(enviar).toHaveBeenCalledWith({
      ...MSG,
      nome: "Ana Bcc: x@y.com",
      assunto: "a b",
    });
  });

  it("honeypot preenchido finge sucesso e não envia", async () => {
    const enviar = envioFalso();
    const r = await atender(pedido({ ...MSG, site: "http://spam" }), enviar);
    expect(r.status).toBe(200);
    expect(enviar).not.toHaveBeenCalled();
  });

  it("recusa e-mail inválido e mensagem vazia", async () => {
    const enviar = envioFalso();
    expect(
      (await atender(pedido({ ...MSG, email: "nao-e-email" }), enviar)).status,
    ).toBe(400);
    expect(
      (await atender(pedido({ ...MSG, mensagem: "   " }), enviar)).status,
    ).toBe(400);
    expect(enviar).not.toHaveBeenCalled();
  });

  it("recusa origem de fora, método errado, formato errado, corpo grande e JSON quebrado", async () => {
    const enviar = envioFalso();
    expect(
      (await atender(pedido(MSG, { origem: "https://golpe.com" }), enviar))
        .status,
    ).toBe(403);
    expect((await atender(pedido(MSG, { origem: null }), enviar)).status).toBe(
      403,
    );
    expect((await atender(pedido(MSG, { metodo: "GET" }), enviar)).status).toBe(
      405,
    );
    expect(
      (await atender(pedido(MSG, { tipo: "text/plain" }), enviar)).status,
    ).toBe(415);
    expect(
      (await atender(pedido({ ...MSG, mensagem: "x".repeat(20_000) }), enviar))
        .status,
    ).toBe(413);
    expect((await atender(pedido("{quebrado"), enviar)).status).toBe(400);
    expect(enviar).not.toHaveBeenCalled();
  });

  it("o 4º envio do mesmo IP em 10 minutos leva 429 com Retry-After", async () => {
    const enviar = envioFalso();
    const ip = novoIp();
    for (let i = 0; i < 3; i++)
      expect((await atender(pedido(MSG, { ip }), enviar)).status).toBe(200);
    const quarto = await atender(pedido(MSG, { ip }), enviar);
    expect(quarto.status).toBe(429);
    expect(Number(quarto.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(enviar).toHaveBeenCalledTimes(3);
  });

  it("falha do provedor de e-mail vira 502", async () => {
    expect((await atender(pedido(MSG), envioFalso(false))).status).toBe(502);
  });
});

describe("limites do contato no plano grátis do Resend", () => {
  const total = (nome: string) => REGRAS_CONTATO.find((r) => r.nome === nome);
  const EMAILS_POR_CONTATO = 2;

  it("cada IP envia no máximo 10 por dia", () => {
    expect(total("mail-ip-dia")).toMatchObject({ vezes: 10, ms: DIA });
  });

  it("contato e confirmação somados ficam abaixo dos 3.000 e-mails grátis do mês", () => {
    expect(total("mail-todos-mes")).toMatchObject({
      global: true,
      ms: 30 * DIA,
    });
    expect(
      (total("mail-todos-mes")?.vezes ?? Infinity) * EMAILS_POR_CONTATO,
    ).toBeLessThanOrEqual(2800);
  });

  it("o site inteiro fica abaixo dos 100 e-mails grátis do dia", () => {
    expect(total("mail-todos-dia")).toMatchObject({ global: true, ms: DIA });
    expect(
      (total("mail-todos-dia")?.vezes ?? Infinity) * EMAILS_POR_CONTATO,
    ).toBeLessThanOrEqual(90);
  });
});

describe("envio pelo Resend", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  const resposta = (...oks: boolean[]) => {
    const fila = [...oks];
    return vi.fn<(url: string, init: RequestInit) => Promise<Response>>(
      async () =>
        new Response("{}", { status: (fila.shift() ?? true) ? 200 : 422 }),
    );
  };
  const corpos = (chamada: ReturnType<typeof resposta>) =>
    chamada.mock.calls.map(([, init]) => JSON.parse(String(init.body)));

  it("manda o aviso para a equipe e depois a confirmação para quem escreveu", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_teste");
    const chamada = resposta(true, true);
    vi.stubGlobal("fetch", chamada);
    expect(await enviarPeloResend(MSG)).toBe(true);
    const [url, init] = chamada.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(new Headers(init.headers).get("authorization")).toBe(
      "Bearer re_teste",
    );
    const [equipe, confirmacao] = corpos(chamada);
    expect(equipe).toMatchObject({
      to: ["contato@nobuggy.com.br"],
      reply_to: "ana@exemplo.com",
      subject: "Ana escreveu pelo site",
    });
    expect(equipe.html).toContain("Quero um site.");
    expect(confirmacao).toMatchObject({
      to: ["ana@exemplo.com"],
      reply_to: "contato@nobuggy.com.br",
      subject: "Sua mensagem chegou na NoBuggy",
    });
    expect(confirmacao.html).not.toContain("Quero um site.");
  });

  it("sem a chave do Resend não chama nada e devolve falha", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const chamada = resposta();
    vi.stubGlobal("fetch", chamada);
    expect(await enviarPeloResend(MSG)).toBe(false);
    expect(chamada).not.toHaveBeenCalled();
  });

  it("se o aviso para a equipe falha, não confirma nada para quem escreveu", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_teste");
    const chamada = resposta(false);
    vi.stubGlobal("fetch", chamada);
    expect(await enviarPeloResend(MSG)).toBe(false);
    expect(chamada).toHaveBeenCalledTimes(1);
  });

  it("falha só na confirmação não derruba o contato, que já chegou na equipe", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_teste");
    vi.stubGlobal("fetch", resposta(true, false));
    expect(await enviarPeloResend(MSG)).toBe(true);
  });
});
