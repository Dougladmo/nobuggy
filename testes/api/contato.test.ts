import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import configuracao from "../../next.config";
import * as acoes from "../../app/acoes";
import {
  contatar,
  DIA,
  enviarPeloResend,
  REGRAS_CONTATO,
  type Envio,
} from "../../src/servidor/contato";
import { Conversa } from "../../src/compartilhado/formato";
import { novoIp } from "./apoio";

const MSG = {
  nome: "Ana",
  email: "ana@exemplo.com",
  assunto: "Site",
  mensagem: "Quero um site.",
};

const envioFalso = (resultado = true) => vi.fn<Envio>(async () => resultado);

describe("contato pelo site", () => {
  it("envia a mensagem válida", async () => {
    const enviar = envioFalso();
    expect(await contatar(MSG, novoIp(), enviar)).toEqual({ ok: true });
    expect(enviar).toHaveBeenCalledWith(MSG);
  });

  it("tira quebra de linha do nome e do assunto", async () => {
    const enviar = envioFalso();
    await contatar(
      { ...MSG, nome: "Ana\r\nBcc: x@y.com", assunto: "a\nb" },
      novoIp(),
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
    expect(
      await contatar({ ...MSG, site: "http://spam" }, novoIp(), enviar),
    ).toEqual({ ok: true });
    expect(enviar).not.toHaveBeenCalled();
  });

  it("recusa e-mail inválido e mensagem vazia", async () => {
    const enviar = envioFalso();
    expect(
      await contatar({ ...MSG, email: "nao-e-email" }, novoIp(), enviar),
    ).toEqual({ ok: false, motivo: "dados" });
    expect(
      await contatar({ ...MSG, mensagem: "   " }, novoIp(), enviar),
    ).toEqual({ ok: false, motivo: "dados" });
    expect(enviar).not.toHaveBeenCalled();
  });

  it("recusa corpo grande e dado que não é a mensagem esperada sem enviar", async () => {
    const enviar = envioFalso();
    expect(
      await contatar({ ...MSG, mensagem: "x".repeat(20_000) }, novoIp(), enviar),
    ).toEqual({ ok: false, motivo: "dados" });
    expect(await contatar("{quebrado", novoIp(), enviar)).toEqual({
      ok: false,
      motivo: "dados",
    });
    expect(await contatar(null, novoIp(), enviar)).toEqual({
      ok: false,
      motivo: "dados",
    });
    expect(enviar).not.toHaveBeenCalled();
  });

  it("o 4º envio do mesmo IP em 10 minutos é recusado pelo limite com tempo de espera", async () => {
    const enviar = envioFalso();
    const ip = novoIp();
    for (let i = 0; i < 3; i++)
      expect(await contatar(MSG, ip, enviar)).toEqual({ ok: true });
    const quarto = await contatar(MSG, ip, enviar);
    expect(quarto).toMatchObject({ ok: false, motivo: "limite" });
    expect(
      quarto.ok === false && quarto.motivo === "limite" ? quarto.espera : 0,
    ).toBeGreaterThan(0);
    expect(enviar).toHaveBeenCalledTimes(3);
  });

  it("falha do provedor de e-mail vira falha de envio", async () => {
    expect(await contatar(MSG, novoIp(), envioFalso(false))).toEqual({
      ok: false,
      motivo: "envio",
    });
  });
});

describe("Server Actions no lugar das rotas HTTP", () => {
  it("as ações existem com 'use server'", () => {
    const fonte = readFileSync(
      new URL("../../app/acoes.ts", import.meta.url),
      "utf8",
    );
    expect(fonte.trimStart().startsWith("'use server'")).toBe(true);
    expect(typeof acoes.enviarContato).toBe("function");
    expect(typeof acoes.perguntarAoAssistente).toBe("function");
    expect(typeof acoes.carregarConversa).toBe("function");
  });

  it("uma conversa longa e válida do assistente cabe no corpo aceito pela action", () => {
    const usuario = { role: "user", content: "ação ".repeat(400) };
    const assistente = {
      role: "assistant",
      content: JSON.stringify({ texto: "a".repeat(1500), rascunho: "b".repeat(4000), extra: "c".repeat(2400) }),
    };
    const turnos = Array.from({ length: 19 }, (_, i) => (i % 2 === 0 ? usuario : assistente));
    expect(Conversa.safeParse({ turnos, sessao: randomUUID() }).success).toBe(true);
    const bytes = Buffer.byteLength(JSON.stringify([turnos, randomUUID()]));
    const limite = Number.parseInt(String(configuracao.experimental?.serverActions?.bodySizeLimit), 10) * 1024;
    expect(bytes).toBeLessThan(limite);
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

  it("manda o aviso para o Gmail da equipe (contato@nobuggy.com.br não existe) e depois a confirmação para quem escreveu", async () => {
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
      to: ["douglasdmoliver@gmail.com"],
      reply_to: "ana@exemplo.com",
      subject: "Ana escreveu pelo site",
    });
    expect(equipe.html).toContain("Quero um site.");
    expect(confirmacao).toMatchObject({
      to: ["ana@exemplo.com"],
      reply_to: "douglasdmoliver@gmail.com",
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
