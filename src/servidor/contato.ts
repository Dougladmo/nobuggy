import 'server-only';
import { z } from "zod";
import {
  emailDaEquipe,
  emailDeConfirmacao,
  type Contato,
  type Email,
} from "./emails";
import { criarLimite, recusaDe, type Recusa, type Regra } from "./limite";

const MINUTO = 60_000;
export const DIA = 24 * 60 * MINUTO;

export const REGRAS_CONTATO: Regra[] = [
  { nome: "mail-ip-10m", vezes: 3, ms: 10 * MINUTO },
  { nome: "mail-ip-dia", vezes: 10, ms: DIA },
  { nome: "mail-todos-dia", vezes: 45, ms: DIA, global: true },
  { nome: "mail-todos-mes", vezes: 1400, ms: 30 * DIA, global: true },
];

const limitar = criarLimite(REGRAS_CONTATO);

const umaLinha = (limite: number) =>
  z
    .string()
    .transform((v) => v.replace(/[\r\n\t]+/g, " ").trim())
    .pipe(z.string().max(limite));

const Mensagem = z.object({
  nome: umaLinha(120).pipe(z.string().min(1)),
  email: umaLinha(200).pipe(z.email()),
  assunto: umaLinha(160).default(""),
  mensagem: z.string().trim().min(1).max(5000),
  site: z.string().max(200).optional(),
});

export type Envio = (dados: Contato) => Promise<boolean>;

export type ResultadoContato =
  | { ok: true }
  | { ok: false; motivo: "dados" | "envio" }
  | Recusa;

const EQUIPE = "douglasdmoliver@gmail.com";

const mandar = (
  chave: string,
  para: string,
  responderPara: string,
  { assunto, html }: Email,
) =>
  fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${chave}`,
    },
    body: JSON.stringify({
      from: process.env.CONTATO_DE || "NoBuggy <site@nobuggy.com.br>",
      to: [para],
      reply_to: responderPara,
      subject: assunto,
      html,
    }),
  }).then(
    (r) => r.ok,
    () => false,
  );

export const enviarPeloResend: Envio = async (dados) => {
  const chave = process.env.RESEND_API_KEY;
  if (!chave) return false;
  const chegou = await mandar(chave, EQUIPE, dados.email, emailDaEquipe(dados));
  if (chegou)
    await mandar(chave, dados.email, EQUIPE, emailDeConfirmacao(dados));
  return chegou;
};

export const contatar = async (
  dados: unknown,
  ip: string,
  enviar: Envio = enviarPeloResend,
): Promise<ResultadoContato> => {
  const pedido = Mensagem.safeParse(dados);
  if (!pedido.success) return { ok: false, motivo: "dados" };
  const { site, ...mensagem } = pedido.data;
  if (site) return { ok: true };
  const veredito = await limitar(ip);
  if (veredito.tipo === "sem-servico") return { ok: false, motivo: "envio" };
  const recusa = recusaDe(veredito);
  if (recusa) return recusa;
  return (await enviar(mensagem)) ? { ok: true } : { ok: false, motivo: "envio" };
};
