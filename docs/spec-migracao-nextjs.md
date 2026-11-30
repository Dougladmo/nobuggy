# Spec: migração do site da NoBuggy de Vite + React Router para Next.js com Server Actions

## Objetivo

Trocar 100% do site de Vite + react-router + funções `api/` da Vercel por Next.js 16 (App Router), com o backend
(envio de e-mail pelo Resend, assistente de IA pelo Hermes, histórico e limite no Redis) rodando em Server Actions.
O visual e o comportamento para o visitante ficam idênticos. Nenhum arquivo de Vite pode sobrar.

As dependências já foram trocadas no `package.json`: `next@16.4.6` e `server-only` instalados; `vite`,
`@vitejs/plugin-react`, `react-router-dom` e `eslint-plugin-react-refresh` removidos. Scripts: `dev`/`build`/`start`
usam `next`; `test` é `vitest run --maxWorkers=2`. Não mexa em dependências (não há como instalar nada).

## Gate

`npm test` e `npm run build` (`next build`) passando. Todos os testes existentes em `testes/` continuam existindo e
passando, adaptados ao novo formato; nenhum teste pode ser apagado ou enfraquecido.

## Regras de código (valem para todo arquivo novo ou alterado)

- Zero comentário (nem `//`, nem JSDoc).
- Sem `any`, sem cast `as` (exceto `as const`), sem non-null `!`, sem `try`/`catch` novo, sem `eslint-disable`, sem `@ts-ignore`.
- Nomes em português, no estilo do código existente (funções curtas, `const` com arrow).
- Mesmos textos, classes CSS, ids e HTML de hoje. Não reescreva o `src/home/corpo.html` nem os scripts da home.

## Estrutura final

```
app/
  layout.tsx            html lang="pt-BR", <head> com fontes do Google, favicon, theme-color e o JSON-LD do index.html;
                        corpo com Header, {children}, Footer, CookieBanner e Metricas
  page.tsx              home
  politica-privacidade/page.tsx
  termos-uso/page.tsx
  assistente/page.tsx   tela cheia do chat (sem Header/Footer do site: usar route group, ver abaixo)
  not-found.tsx         conteúdo do ErrorPage atual
  error.tsx             'use client', mesmo visual do ErrorPage
  acoes.ts              'use server' com as 3 Server Actions
src/
  servidor/             tudo que hoje está em api/_lib + o núcleo de api/contato.ts, api/assistente.ts, api/conversa.ts;
                        cada arquivo começa com import 'server-only' (exceto o que os testes importam direto, ver Testes)
  compartilhado/        formato.ts e catalogo.ts (usados no navegador e no servidor, sem segredo)
  components/, consentimento/, assistente/, home/, empresa.ts, paginas.ts, index.css, marca.css   (ficam)
next.config.ts
vitest.config.ts        (se preciso para os testes rodarem sem o vite.config.ts)
```

Para a página `/assistente` não herdar Header/Footer: use route groups — `app/(site)/layout.tsx` com Header, Footer e
CookieBanner envolvendo home, política e termos; `app/(chat)/assistente/page.tsx` sem eles (o chat já renderiza o
próprio CookieBanner hoje). O `app/layout.tsx` raiz fica só com `<html>`, `<head>`, `<body>` e Metricas.

Apagar: `vite.config.ts`, `index.html`, `paginas-estaticas.ts`, `src/main.tsx`, `src/App.tsx`, `src/vite-env.d.ts`,
`src/components/Seo.tsx`, `src/pages/` (o conteúdo vai para `app/`), a pasta `api/` inteira, `vercel.json`,
`tsconfig.app.json`, `tsconfig.node.json`, `tsconfig.api.json`. O `tsconfig.json` vira o padrão do Next
(`strict: true`, `moduleResolution: bundler`, `jsx: preserve`, plugin `next`, `paths` `@/*` -> `./*`), incluindo
`app`, `src`, `testes`, `next-env.d.ts` e `.next/types/**/*.ts`.

## SEO

- `src/paginas.ts` continua sendo a fonte. Criar `src/metadados.ts` com `metadadosDe(pagina: Pagina): Metadata`
  que gera `title`, `description`, `robots` (`index, follow` + `max-image-preview: large` quando `indexar`, senão
  `noindex`), `alternates.canonical` (só quando `indexar`), `openGraph` (type website, locale pt_BR, siteName
  NoBuggy, title, description, url, imagem `https://nobuggy.com.br/og-image.png` 1200x630 com alt
  "NoBuggy: Inteligência que simplifica.") e `twitter` (summary_large_image, title, description, imagem).
  `metadataBase` = `https://nobuggy.com.br`.
- Cada página exporta `export const metadata = metadadosDe(PAGINAS.x)`. `not-found.tsx` usa `PAGINAS.erro`.
- `themeColor` `#07060b` via `export const viewport` no layout raiz.
- O JSON-LD do `index.html` vai para o layout raiz num `<script type="application/ld+json">` com o mesmo conteúdo.
- O texto da home precisa sair no HTML do servidor (sem depender de JavaScript), como o plugin `paginas-estaticas` garantia.
- `public/robots.txt`, `public/sitemap.xml`, `public/llms.txt` ficam como estão.

## Headers

O que está em `vercel.json` vai para `async headers()` no `next.config.ts`: os 5 headers de segurança em `/(.*)`
e `Cache-Control: public, max-age=31536000, immutable` em `/_next/static/(.*)`. Também em `next.config.ts`:
`experimental.serverActions.bodySizeLimit` pequeno (`'64kb'`). Não usar `output: 'export'`.

## Home (`app/(site)/page.tsx`)

- Server Component que lê `src/home/corpo.html` com `readFileSync` (caminho via `process.cwd()`) e renderiza com
  `dangerouslySetInnerHTML`, para o HTML já sair do servidor.
- Um Client Component `src/home/IniciarHome.tsx` (`'use client'`) faz o que o `iniciar()` do `src/pages/Home.tsx`
  faz hoje: liga o formulário de contato (`#f`, `#out`, `#cv`, estados e textos idênticos) e o chat
  (`iniciarModo`, `montarChat(false)`), com a mesma proteção contra rodar duas vezes.
- Os 5 scripts (`base.js`, `logos.js`, `filme.js`, `figuras.js` como módulo, `resultados.js`) vão para
  `public/home/` e carregam com `next/script` (`strategy="afterInteractive"`), na mesma ordem de hoje
  (os não-módulo dependem da ordem; garanta a ordem, por exemplo encadeando com `onLoad` ou carregando em sequência
  no `IniciarHome`). Confira caminhos relativos usados dentro deles (`cenas/v11/manifest.json`, mp4) para que
  continuem resolvendo igual.
- `home.css` importado na página (CSS global importado em componente do App Router é permitido no layout; se o
  build reclamar, importar no layout do grupo `(site)`).
- A flag do assistente: hoje é `import.meta.env.VITE_ASSISTENTE === 'ligado'` em `src/assistente/ligado.ts`.
  Passa a ser lida no servidor: `process.env.ASSISTENTE === 'ligado'` numa função de `src/servidor/`, e o valor
  desce como prop para os componentes de cliente que precisam dele. `src/assistente/ligado.ts` deixa de existir.

## Página do assistente (`app/(chat)/assistente/page.tsx`)

- Se a flag estiver desligada: `redirect('/')` (de `next/navigation`), no servidor.
- Server Component que extrai `PECAS` do `corpo.html` (mesma regex de hoje) e renderiza o mesmo JSX do
  `AssistentePage` atual; um Client Component faz `montarChat(true)` e a classe `tela-chat` no `<html>`.
- `export const maxDuration = 60` nessa página e na home (as actions do assistente rodam no tempo da função da página).

## Backend com Server Actions

1. Mover `api/_lib/*` para `src/servidor/` (`formato.ts` e `catalogo.ts` para `src/compartilhado/`), tirando a
   extensão `.js` dos imports.
2. Separar o núcleo do transporte. Hoje `atender(request: Request, ...)` lê o corpo, checa origem e tamanho e
   devolve `Response`. O núcleo passa a ser uma função pura de dados, mantendo a injeção de dependências que os
   testes usam (`Envio`, `Motor`, `Guarda`, `Faltas`):
   - `src/servidor/contato.ts`: `contatar(dados: unknown, ip: string, enviar: Envio = enviarPeloResend): Promise<ResultadoContato>`
   - `src/servidor/assistente.ts`: `responder(dados: unknown, ip: string, ...deps): Promise<ResultadoAssistente>`
   - `src/servidor/conversa.ts`: `lerConversa(dados: unknown, ip: string, guarda?): Promise<ResultadoConversa>`
   Validação com zod igual à de hoje. Retornos tipados como união discriminada, por exemplo
   `{ ok: true } | { ok: false; motivo: 'dados' | 'limite' | 'envio' }` para o contato; para o assistente,
   `{ ok: true; resposta: Resposta } | { ok: false; motivo: Encerramento | 'limite' | 'dados' | 'motor' }`
   (preserve todos os casos de erro que hoje viram status HTTP diferentes, para o front mostrar a mesma mensagem);
   para a conversa, `{ ok: true; turnos: TurnoGuardado[] } | { ok: false; motivo: 'dados' | 'limite' }`.
   O campo honeypot `site` do contato continua funcionando como hoje.
3. `origemPermitida` e `lerPedido` deixam de ser usados pelas actions (o Next já barra Server Action de outra
   origem e o `bodySizeLimit` limita o tamanho). Remova o que ficar sem uso de `http.ts`. `ipDe` passa a receber
   um `Headers` (ou o ip já extraído) em vez de `Request`, mantendo a ordem `x-real-ip`, depois o primeiro de
   `x-forwarded-for`.
4. `app/acoes.ts` (`'use server'`): `enviarContato(dados)`, `perguntarAoAssistente(turnos, sessao)`,
   `carregarConversa(sessao)`. Cada uma pega o ip com `(await headers())` de `next/headers` e chama o núcleo.
5. Front: `src/assistente/chat.ts` e `src/assistente/sessao.ts` trocam o `fetch('/api/...')` pelas actions
   (importadas de `app/acoes.ts`). Toda a lógica de UI que hoje olha `status === 200`, `429` ou o `Encerramento`
   passa a olhar o `ok`/`motivo`, mostrando exatamente as mesmas mensagens de hoje em cada caso.
   Falha de rede (a action rejeitar) continua caindo na mensagem de erro genérica, via `.then(sucesso, falha)`
   como o código já faz (sem `try`).
6. Envs não mudam de nome, exceto `VITE_ASSISTENTE`, que vira `ASSISTENTE`. Atualizar `.env.example` e
   `scripts/subir-envs.sh` se citarem a antiga.
7. `hermes/` fica como está, só corrigindo o caminho do `harness.ts` (agora `src/servidor/harness.ts`) onde ele for
   citado (`subir.sh`, teste de snapshot do SOUL.md).

## Métricas

`src/consentimento/Metricas.tsx` passa a usar `@vercel/analytics/next` e `@vercel/speed-insights/next`, mantendo a
regra de consentimento atual. Componentes que usam hook ou `window` recebem `'use client'` (Header, CookieBanner,
Metricas e os novos clientes).

## Testes

- `testes/api/*.test.ts` passam a chamar o núcleo (`contatar`, `responder`, `lerConversa`, funções de `limite`,
  `emails`, `harness`) com dados e ip, conferindo o resultado tipado em vez do `status` HTTP. Todo cenário que existe
  hoje continua coberto com a mesma intenção (ex.: "tira quebra de linha do nome e do assunto", limite por ip,
  honeypot, encerramento fora do tema). Os cenários que testavam só origem e tamanho do corpo HTTP viram testes da
  configuração equivalente: `bodySizeLimit` definido no `next.config.ts`.
- `testes/api/apoio.ts` passa a oferecer `novoIp()` e o que mais for útil, sem `Request`.
- `testes/seo/paginas.test.ts` passa a testar `metadadosDe`: título, descrição, og, canonical por página, `noindex`
  sem canonical na de erro, descrições até 155 caracteres; e que o `corpo.html` contém o `<h1>` e o texto
  "Consultoria e infraestrutura de IA" (o que garante o texto no HTML do servidor). O teste que lia `vercel.json`
  passa a ler os headers exportados pelo `next.config.ts`.
- Teste novo `testes/servidor/sem-vite.test.ts`: falha se existir `vite.config.ts`, `index.html`, a pasta `api/`
  ou qualquer `import.meta.env` em `src/` ou `app/`.
- Arquivos de `src/servidor/` importados por testes não podem quebrar no vitest por causa do `server-only`:
  configure `vitest.config.ts` com `resolve.alias` de `server-only` para um módulo vazio de teste
  (`testes/vazio.ts`), e o alias `@/` igual ao do tsconfig.

## Pronto quando

- `npm test` e `npm run build` passam.
- Não sobra nenhum arquivo, import ou env de Vite; `api/` não existe.
- As rotas `/`, `/politica-privacidade`, `/termos-uso`, `/assistente` e a 404 existem com o metadata certo.
- Formulário de contato e assistente chamam Server Actions; nenhum `fetch('/api/` no código.
