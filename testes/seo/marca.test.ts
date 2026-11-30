import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { metadata } from '../../app/layout';
import manifest from '../../app/manifest';
import dados from '../../src/dados-estruturados.json';
import { PAGINAS } from '../../src/paginas';

const publico = (arquivo: string) => readFileSync(new URL(`../../public/${arquivo}`, import.meta.url));
const ladoDoPng = (png: Buffer) => png.readUInt32BE(16);
const [organizacao, site] = dados['@graph'];

describe('o que o Google mostra no resultado', () => {
  it('o título da home tem a marca e o serviço e cabe nos 60 caracteres do resultado', () => {
    expect(PAGINAS.home.titulo.startsWith('NoBuggy')).toBe(true);
    expect(PAGINAS.home.titulo).toMatch(/IA/);
    expect(PAGINAS.home.titulo.length).toBeLessThanOrEqual(60);
  });

  it('nenhum título, descrição ou dado estruturado traz a marca antiga de Belém', () => {
    const textos = [...Object.values(PAGINAS).flatMap(({ titulo, descricao }) => [titulo, descricao]), organizacao.description, site.name];
    textos.forEach((texto) => expect(texto).not.toMatch(/bel[eé]m/i));
  });

  it('existe /favicon.ico com 16, 32 e 48 px, o tamanho mínimo que o Google aceita', () => {
    const ico = publico('favicon.ico');
    expect(ico.readUInt16LE(2)).toBe(1);
    const lados = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico.readUInt8(6 + 16 * i));
    expect(lados).toEqual([16, 32, 48]);
  });

  it('o head declara o favicon.ico, o símbolo em SVG, o ícone de 192 px e o da Apple', () => {
    expect(JSON.stringify(metadata.icons)).toContain('/favicon.ico');
    expect(JSON.stringify(metadata.icons)).toContain('/simbolo-catavento.svg');
    expect(JSON.stringify(metadata.icons)).toContain('/icone-192.png');
    expect(ladoDoPng(publico('icone-192.png'))).toBe(192);
    expect(ladoDoPng(publico('icone-512.png'))).toBe(512);
    expect(ladoDoPng(publico('apple-touch-icon.png'))).toBe(180);
  });

  it('o manifest aponta para os ícones que existem', () => {
    manifest().icons?.forEach(({ src, sizes }) => expect(`${ladoDoPng(publico(src.slice(1)))}x${ladoDoPng(publico(src.slice(1)))}`).toBe(sizes));
  });

  it('o nome do site para o Google é NoBuggy, com nomes alternativos e logo em PNG', () => {
    expect(site.name).toBe('NoBuggy');
    expect(site.alternateName).toContain('nobuggy.com.br');
    expect(organizacao.logo).toBe('https://nobuggy.com.br/icone-512.png');
  });

  it('a imagem de compartilhamento tem 1200x630', () => {
    const og = publico('og-image.png');
    expect([og.readUInt32BE(16), og.readUInt32BE(20)]).toEqual([1200, 630]);
  });
});
