import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gerarHtml } from '../../paginas-estaticas';
import { PAGINAS } from '../../src/paginas';

const ler = (caminho: string) => readFileSync(new URL(`../../${caminho}`, import.meta.url), 'utf8');
const base = ler('index.html');
const corpo = ler('src/home/corpo.html');
const vercel = JSON.parse(ler('vercel.json'));

const meta = (html: string, seletor: string) => html.match(new RegExp(`<meta ${seletor} content="([^"]*)"`))?.[1];
const canonical = (html: string) => html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
const raiz = (html: string) => html.match(/<div id="root">([\s\S]*?)<\/div>\s*<noscript>/)?.[1] ?? '';

describe('HTML estático de cada página', () => {
  it('a home sai do build com o texto dentro do root, para robô que não roda JavaScript', () => {
    const html = gerarHtml(base, PAGINAS.home, corpo);
    expect(raiz(html)).toContain('<h1>Inteligência que <em>simplifica.</em></h1>');
    expect(raiz(html)).toContain('Consultoria e infraestrutura de IA');
  });

  it('a política de privacidade tem título, descrição e canonical próprios em vez dos da home', () => {
    const html = gerarHtml(base, PAGINAS.privacidade);
    expect(html).toContain(`<title>${PAGINAS.privacidade.titulo}</title>`);
    expect(meta(html, 'name="description"')).toBe(PAGINAS.privacidade.descricao);
    expect(meta(html, 'property="og:title"')).toBe(PAGINAS.privacidade.titulo);
    expect(meta(html, 'property="og:url"')).toBe('https://nobuggy.com.br/politica-privacidade');
    expect(canonical(html)).toBe('https://nobuggy.com.br/politica-privacidade');
  });

  it('a página de erro não é indexada e não aponta canonical para a home', () => {
    const html = gerarHtml(base, PAGINAS.erro);
    expect(meta(html, 'name="robots"')).toBe('noindex');
    expect(canonical(html)).toBeUndefined();
  });

  it('toda descrição cabe no resultado do Google', () => {
    Object.values(PAGINAS).forEach(({ descricao }) => expect(descricao.length).toBeLessThanOrEqual(155));
  });

  it('endereço inexistente não é reescrito para a home com status 200', () => {
    const destinos = (vercel.rewrites ?? []).map(({ source }: { source: string }) => source);
    expect(destinos.every((source: string) => !source.includes('(.*)') && !source.includes('.*'))).toBe(true);
  });
});
