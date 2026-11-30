import 'server-only';

export type Contato = {
  nome: string;
  email: string;
  assunto: string;
  mensagem: string;
};

export type Email = { assunto: string; html: string };

const escapar = (texto: string) =>
  texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const FONTE = "'Manrope','Helvetica Neue',Arial,sans-serif";
const TITULAR =
  "'Bricolage Grotesque','Avenir Next','Segoe UI',Arial,sans-serif";

const botaoCheio = (href: string, texto: string) =>
  `<td class="botao" style="background-color:#f4f1f8;border-radius:2px;border-bottom:3px solid #ea2c84;"><a href="${href}" style="display:block;padding:14px 22px;font-family:${FONTE};font-size:15px;font-weight:600;color:#07060b;text-decoration:none;text-align:center;">${texto}</a></td>`;

const botaoVazado = (href: string, texto: string) =>
  `<td class="botao" style="border:1px solid #2b2738;border-radius:2px;"><a href="${href}" style="display:block;padding:13px 21px;font-family:${FONTE};font-size:15px;font-weight:600;color:#f4f1f8;text-decoration:none;text-align:center;">${texto}</a></td>`;

const moldura = (
  titulo: string,
  previa: string,
  corpo: string,
  rodape: string,
) => `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${titulo}</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Comfortaa:wght@700&family=Manrope:wght@400;600&display=swap" rel="stylesheet">
<style>
:root{color-scheme:dark}
a{color:inherit}
@media (max-width:600px){.miolo{padding-left:24px!important;padding-right:24px!important}.titulo{font-size:30px!important}.acoes{width:100%!important}.botao{display:block!important;width:100%!important}.vao{display:block!important;height:12px!important;width:auto!important}}
</style>
</head>
<body style="margin:0;padding:0;background-color:#07060b;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${previa}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#07060b;">
<tr><td align="center" style="padding:40px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
<tr><td class="miolo" style="padding:0 40px 28px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="padding-right:10px;"><img src="https://nobuggy.com.br/apple-touch-icon.png" width="30" height="30" alt="" style="display:block;border:0;border-radius:2px;"></td>
<td style="font-family:'Comfortaa',${FONTE};font-size:21px;font-weight:700;color:#f4f1f8;letter-spacing:-0.2px;">NoBuggy</td>
</tr></table>
</td></tr>
<tr><td style="padding:0;font-size:0;line-height:0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td height="3" width="25%" style="background-color:#3d63f0;"></td><td height="3" width="25%" style="background-color:#7a35e8;"></td><td height="3" width="25%" style="background-color:#ea2c84;"></td><td height="3" width="25%" style="background-color:#f77a3f;"></td>
</tr></table>
</td></tr>
<tr><td class="miolo" style="background-color:#100e18;border:1px solid #2b2738;border-top:0;padding:40px 40px 44px;font-family:${FONTE};color:#f4f1f8;">
<h1 class="titulo" style="margin:0 0 20px;font-family:${TITULAR};font-size:38px;line-height:1.02;font-weight:800;letter-spacing:-1.2px;color:#f4f1f8;">${titulo}</h1>
${corpo}
</td></tr>
<tr><td class="miolo" style="padding:24px 40px 0;font-family:${FONTE};font-size:13px;line-height:1.6;color:#a59db6;">${rodape}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

export const emailDaEquipe = (contato: Contato): Email => {
  const nome = escapar(contato.nome);
  const email = escapar(contato.email);
  const assunto = escapar(contato.assunto);
  const resposta = escapar(
    `mailto:${contato.email}?subject=${encodeURIComponent(`Re: ${contato.assunto || "seu contato"}`)}`,
  );
  const linhaDoAssunto = assunto
    ? `<p style="margin:0 0 12px;font-family:${TITULAR};font-size:20px;line-height:1.25;font-weight:700;letter-spacing:-0.3px;color:#f4f1f8;">${assunto}</p>`
    : "";
  const corpo = `<p style="margin:0 0 28px;font-size:16px;line-height:1.6;color:#a59db6;">Responder este e-mail manda a resposta direto para <a href="mailto:${email}" style="color:#f4f1f8;font-weight:600;text-decoration:underline;text-decoration-color:#ea2c84;">${email}</a>.</p>
${linhaDoAssunto}
<div style="border-left:3px solid #ea2c84;padding:4px 0 4px 20px;font-size:16px;line-height:1.65;color:#f4f1f8;white-space:pre-wrap;">${escapar(contato.mensagem)}</div>
<table class="acoes" role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:36px;"><tr>
${botaoCheio(resposta, `Responder ${nome}`)}
</tr></table>`;
  return {
    assunto: `${contato.nome} escreveu pelo site`,
    html: moldura(
      `${nome} escreveu pelo site`,
      `${nome} escreveu pelo site. ${assunto}`,
      corpo,
      "Mensagem enviada pelo formulário de contato de nobuggy.com.br.",
    ),
  };
};

export const emailDeConfirmacao = (contato: Contato): Email => {
  const corpo = `<p style="margin:0 0 16px;font-size:16px;line-height:1.65;color:#f4f1f8;">Quem lê é a equipe que vai construir o projeto. A resposta vem por este e-mail, com um caminho, um prazo e um preço.</p>
<p style="margin:0 0 32px;font-size:16px;line-height:1.65;color:#a59db6;">Se tiver um print, um link ou uma planilha do que existe hoje, responda este e-mail com o material. A primeira conversa já começa com ele em mãos.</p>
<table class="acoes" role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
${botaoCheio("https://wa.me/5591981941219", "Chamar no WhatsApp")}
<td class="vao" width="12" style="width:12px;"></td>
${botaoVazado("https://nobuggy.com.br/", "Ver o site")}
</tr></table>`;
  return {
    assunto: "Sua mensagem chegou na NoBuggy",
    html: moldura(
      `Sua mensagem chegou, ${escapar(contato.nome)}.`,
      "A resposta vem por este e-mail, com um caminho, um prazo e um preço.",
      corpo,
      "Você recebeu este e-mail porque preencheu o formulário de contato em nobuggy.com.br. Se não foi você, ignore esta mensagem.",
    ),
  };
};
