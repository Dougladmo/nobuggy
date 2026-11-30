import { z } from 'zod';
import { lerPedido, recusaDoLimite, responder } from './_lib/http.js';
import { criarLimite, ipDe, type Regra } from './_lib/limite.js';

const MINUTO = 60_000;
export const DIA = 24 * 60 * MINUTO;

export const REGRAS_CONTATO: Regra[] = [
  { nome: 'mail-ip-10m', vezes: 3, ms: 10 * MINUTO },
  { nome: 'mail-ip-dia', vezes: 10, ms: DIA },
  { nome: 'mail-todos-dia', vezes: 10, ms: DIA, global: true },
  { nome: 'mail-todos-mes', vezes: 90, ms: 30 * DIA, global: true },
];

const limitar = criarLimite(REGRAS_CONTATO);

const umaLinha = (limite: number) =>
  z
    .string()
    .transform((v) => v.replace(/[\r\n\t]+/g, ' ').trim())
    .pipe(z.string().max(limite));

const Mensagem = z.object({
  nome: umaLinha(120).pipe(z.string().min(1)),
  email: umaLinha(200).pipe(z.email()),
  assunto: umaLinha(160).default(''),
  mensagem: z.string().trim().min(1).max(5000),
  site: z.string().max(200).optional(),
});

export type Envio = (dados: { nome: string; email: string; assunto: string; mensagem: string }) => Promise<boolean>;

const enviarTemplate = (templateId: string, dados: Parameters<Envio>[0]) =>
  fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      service_id: process.env.EMAILJS_SERVICE_ID || 'service_x4ku9gh',
      template_id: templateId,
      user_id: process.env.EMAILJS_PUBLIC_KEY || 'knyaUvJ_eCpgcJXpX',
      accessToken: process.env.EMAILJS_PRIVATE_KEY,
      template_params: dados,
    }),
  }).then(
    (r) => r.ok,
    () => false,
  );

export const enviarPeloEmailJs: Envio = async (dados) => {
  const chegou = await enviarTemplate(process.env.EMAILJS_TEMPLATE_ID || 'template_anjjjpq', dados);
  const confirmacao = process.env.EMAILJS_TEMPLATE_CONFIRMACAO_ID;
  if (chegou && confirmacao) await enviarTemplate(confirmacao, dados);
  return chegou;
};

export const atender = async (request: Request, enviar: Envio = enviarPeloEmailJs) => {
  const leitura = await lerPedido(request, 16_000);
  if (!leitura.ok) return leitura.resposta;
  const pedido = Mensagem.safeParse(leitura.dados);
  if (!pedido.success) return responder(400, { erro: 'campos' });
  const { site, ...dados } = pedido.data;
  if (site) return responder(200, { ok: true });
  const recusa = recusaDoLimite(await limitar(ipDe(request)));
  if (recusa) return recusa;
  return (await enviar(dados)) ? responder(200, { ok: true }) : responder(502, { erro: 'envio' });
};

export const POST = (request: Request) => atender(request);
