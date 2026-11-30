# Templates de e-mail do contato (EmailJS)

O formulário manda dois e-mails pelo EmailJS: o aviso para a equipe e a confirmação para quem escreveu.
Os dois usam as variáveis `{{nome}}`, `{{email}}`, `{{assunto}}` e `{{mensagem}}`. No aviso, o bloco `{{#assunto}}...{{/assunto}}` só aparece quando a pessoa preencheu o assunto.
O símbolo do cabeçalho vem de `https://nobuggy.com.br/apple-touch-icon.png`, então ele só aparece com o site no ar.

## Aviso para a equipe (`contato-equipe.html`)

Em Email Templates, abra o template atual (`EMAILJS_TEMPLATE_ID`) e preencha:

- Subject: `{{nome}} escreveu pelo site`
- To Email: `contato@nobuggy.com.br`
- From Name: `Site NoBuggy`
- Reply To: `{{email}}`
- Content: clique em "Edit Content" → "Code" e cole o arquivo inteiro.

## Confirmação para quem escreveu (`contato-confirmacao.html`)

Crie um template novo e coloque o ID dele em `EMAILJS_TEMPLATE_CONFIRMACAO_ID`.

- Subject: `Sua mensagem chegou na NoBuggy`
- To Email: `{{email}}`
- From Name: `NoBuggy`
- Reply To: `contato@nobuggy.com.br`
- Content: cole o arquivo inteiro no modo "Code".

Sem `EMAILJS_TEMPLATE_CONFIRMACAO_ID`, só o aviso para a equipe é enviado.

## Envs

Preencha `.env.vercel` (criado a partir do `.env.example`) e rode `sh scripts/subir-envs.sh`.
O script mostra o que vai subir e só envia depois do "s".
