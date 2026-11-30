import { describe, expect, it } from "vitest";
import { emailDaEquipe, emailDeConfirmacao } from "../../src/servidor/emails";

const CONTATO = {
  nome: "Ana",
  email: "ana@exemplo.com",
  assunto: "Site novo",
  mensagem: "Quero um site.",
};

describe("e-mails do contato", () => {
  it("o aviso para a equipe traz nome, e-mail, assunto e mensagem", () => {
    const { assunto, html } = emailDaEquipe(CONTATO);
    expect(assunto).toBe("Ana escreveu pelo site");
    [
      "Ana escreveu pelo site",
      "mailto:ana@exemplo.com",
      "Site novo",
      "Quero um site.",
      "Responder Ana",
    ].forEach((trecho) => expect(html).toContain(trecho));
  });

  it("o texto de quem escreveu entra escapado e não vira HTML no e-mail da equipe", () => {
    const { html } = emailDaEquipe({
      ...CONTATO,
      nome: "<b>Ana</b>",
      mensagem: "<script>alert(1)</script>",
      assunto: '"x" & y',
    });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>Ana</b>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("&quot;x&quot; &amp; y");
  });

  it("sem assunto, o aviso para a equipe não mostra a linha do assunto", () => {
    const { html } = emailDaEquipe({ ...CONTATO, assunto: "" });
    expect(html).not.toContain("font-size:20px");
  });

  it("a confirmação cumprimenta pelo nome e não repete a mensagem", () => {
    const { assunto, html } = emailDeConfirmacao({
      ...CONTATO,
      nome: "<i>Ana</i>",
    });
    expect(assunto).toBe("Sua mensagem chegou na NoBuggy");
    expect(html).toContain("Sua mensagem chegou, &lt;i&gt;Ana&lt;/i&gt;.");
    expect(html).not.toContain("Quero um site.");
    expect(html).toContain("https://wa.me/5591981941219");
  });
});
