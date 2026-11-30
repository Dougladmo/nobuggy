import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));

const textosDe = (pasta: string, extensoes: RegExp) =>
  readdirSync(join(RAIZ, pasta), { recursive: true, withFileTypes: true })
    .filter((item) => item.isFile() && extensoes.test(item.name))
    .map((item) => join(item.parentPath, item.name));

const ARQUIVOS = [...textosDe('src', /\.(html|tsx?|json)$/), ...textosDe('app', /\.tsx?$/), join(RAIZ, 'public/llms.txt')];

describe('tom do texto do site', () => {
  it('fala na primeira pessoa do plural, sem "a gente"', () => {
    const comAGente = ARQUIVOS.filter((caminho) => /\ba gente\b/i.test(readFileSync(caminho, 'utf8')));
    expect(comAGente).toEqual([]);
  });
});
