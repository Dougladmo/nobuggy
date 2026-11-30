import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import dados from '../../src/dados-estruturados.json';
import { SITE } from '../../src/metadados';
import { PAGINAS } from '../../src/paginas';
import { corpoDaHome } from '../../src/servidor/corpo';

const llms = readFileSync(new URL('../../public/llms.txt', import.meta.url), 'utf8');
const links = [...llms.matchAll(/\]\(([^)]+)\)/g)].map(([, url]) => url);
const caminhos = new Set(Object.values(PAGINAS).map(({ caminho }) => caminho));
const servicos = dados['@graph'][0].hasOfferCatalog?.itemListElement.map(({ itemOffered }) => itemOffered.name) ?? [];

describe('llms.txt', () => {
  it('segue o formato do llmstxt.org: título, resumo em citação e seções com lista de links', () => {
    const linhas = llms.split('\n');
    expect(linhas[0]).toBe('# NoBuggy');
    expect(linhas.find((linha) => linha.startsWith('> '))).toBeDefined();
    expect(llms).toMatch(/^## Serviços$/m);
    expect(llms).toMatch(/^## Optional$/m);
  });

  it('todo link do site aponta para uma página ou âncora que existe', () => {
    const doSite = links.filter((url) => url.startsWith(SITE));
    expect(doSite.length).toBeGreaterThan(0);
    doSite.forEach((url) => {
      const { pathname, hash } = new URL(url);
      expect(caminhos.has(pathname)).toBe(true);
      if (hash) expect(corpoDaHome()).toContain(`id="${hash.slice(1)}"`);
    });
  });

  it('lista todos os serviços que os dados estruturados do site oferecem', () => {
    expect(servicos.length).toBeGreaterThan(0);
    servicos.forEach((nome) => expect(llms).toContain(`[${nome}]`));
  });

  it('traz o e-mail e o WhatsApp de contato do site', () => {
    expect(links).toContain(`mailto:${dados['@graph'][0].email}`);
    expect(links).toContain('https://wa.me/5591981941219');
  });
});
