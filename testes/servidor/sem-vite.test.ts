import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));

const arquivosDe = (pasta: string): string[] =>
  readdirSync(join(RAIZ, pasta), { recursive: true, withFileTypes: true })
    .filter((item) => item.isFile())
    .map((item) => join(item.parentPath, item.name));

const ARQUIVOS = [...arquivosDe('src'), ...arquivosDe('app')];

const contendo = (padrao: RegExp) => ARQUIVOS.filter((caminho) => padrao.test(readFileSync(caminho, 'utf8')));

describe('site só no Next, sem resto do Vite nem das funções da Vercel', () => {
  it('não existe mais config do Vite, index.html, plugin de páginas estáticas nem a pasta api/', () => {
    ['vite.config.ts', 'index.html', 'paginas-estaticas.ts', 'api'].forEach((caminho) =>
      expect(existsSync(join(RAIZ, caminho)), caminho).toBe(false),
    );
  });

  it('o deploy na Vercel usa o build do Next, e não o preset do Vite que procura a pasta dist', () => {
    const caminho = join(RAIZ, 'vercel.json');
    expect(existsSync(caminho)).toBe(true);
    const config: unknown = JSON.parse(readFileSync(caminho, 'utf8'));
    expect(config).toMatchObject({ framework: 'nextjs' });
    expect(config).not.toHaveProperty('outputDirectory');
  });

  it('nenhum código em src/ ou app/ lê import.meta.env', () => {
    expect(ARQUIVOS.length).toBeGreaterThan(0);
    expect(contendo(/import\.meta\.env/)).toEqual([]);
  });

  it("nenhum código em src/ ou app/ chama fetch('/api/", () => {
    expect(contendo(/fetch\(\s*['"`][/]api[/]/)).toEqual([]);
  });
});
