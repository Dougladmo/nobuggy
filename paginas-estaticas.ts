import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { PAGINAS, type Pagina } from './src/paginas';

const SITE = 'https://nobuggy.com.br';

const escapar = (texto: string) =>
  texto.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const trocarConteudo = (html: string, seletor: string, valor: string) =>
  html.replace(new RegExp(`(<meta ${seletor} content=")[^"]*(")`, 'g'), `$1${escapar(valor)}$2`);

export const gerarHtml = (base: string, pagina: Pagina, corpo = '') => {
  const url = SITE + pagina.caminho;
  const campos: [string, string][] = [
    ['name="description"', pagina.descricao],
    ['property="og:description"', pagina.descricao],
    ['name="twitter:description"', pagina.descricao],
    ['property="og:title"', pagina.titulo],
    ['name="twitter:title"', pagina.titulo],
    ['property="og:url"', url],
    ['name="robots"', pagina.indexar ? 'index, follow, max-image-preview:large' : 'noindex'],
  ];
  const comMeta = campos.reduce((html, [seletor, valor]) => trocarConteudo(html, seletor, valor), base);
  const comTitulo = comMeta.replace(/<title>[^<]*<\/title>/, `<title>${escapar(pagina.titulo)}</title>`);
  const comCanonical = pagina.indexar
    ? comTitulo.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
    : comTitulo.replace(/\s*<link rel="canonical" href="[^"]*" \/>/, '');
  return comCanonical.replace('<div id="root"></div>', `<div id="root">${corpo}</div>`);
};

export const paginasEstaticas = (): Plugin => {
  let saida = 'dist';
  let raiz = '';
  return {
    name: 'paginas-estaticas',
    apply: 'build',
    configResolved(config) {
      raiz = config.root;
      saida = join(config.root, config.build.outDir);
    },
    closeBundle() {
      const base = readFileSync(join(saida, 'index.html'), 'utf8');
      const corpo = readFileSync(join(raiz, 'src/home/corpo.html'), 'utf8');
      Object.values(PAGINAS).forEach((pagina) => {
        const html = gerarHtml(base, pagina, pagina === PAGINAS.home ? corpo : '');
        writeFileSync(join(saida, pagina.arquivo), html);
      });
    },
  };
};
