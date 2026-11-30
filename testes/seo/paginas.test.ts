import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import configuracao, { CABECALHOS } from '../../next.config';
import { metadadosDe, SITE } from '../../src/metadados';
import { PAGINAS } from '../../src/paginas';
import { corpoDaHome } from '../../src/servidor/corpo';

const existe = (caminho: string) => existsSync(new URL(`../../${caminho}`, import.meta.url));

describe('metadados de cada página', () => {
  it('a home sai do servidor com o texto no HTML, para robô que não roda JavaScript', () => {
    const corpo = corpoDaHome();
    expect(corpo).toContain('<h1>Inteligência que <em>simplifica.</em></h1>');
    expect(corpo).toContain('Consultoria e infraestrutura de IA');
  });

  it('cada página indexada tem título, descrição, og e canonical próprios em vez dos da home', () => {
    Object.values(PAGINAS)
      .filter(({ indexar }) => indexar)
      .forEach((pagina) => {
        expect(metadadosDe(pagina)).toMatchObject({
          title: pagina.titulo,
          description: pagina.descricao,
          robots: { index: true },
          openGraph: { title: pagina.titulo, url: `${SITE}${pagina.caminho}` },
          alternates: { canonical: `${SITE}${pagina.caminho}` },
        });
      });
    expect(metadadosDe(PAGINAS.privacidade)).toMatchObject({
      title: 'Política de privacidade · NoBuggy',
      openGraph: { url: 'https://nobuggy.com.br/politica-privacidade' },
      alternates: { canonical: 'https://nobuggy.com.br/politica-privacidade' },
    });
  });

  it('a página de erro não é indexada e não aponta canonical para a home', () => {
    const erro = metadadosDe(PAGINAS.erro);
    expect(erro.robots).toEqual({ index: false });
    expect(erro.alternates?.canonical).toBeUndefined();
  });

  it('toda descrição cabe no resultado do Google', () => {
    Object.values(PAGINAS).forEach(({ descricao }) => expect(descricao.length).toBeLessThanOrEqual(155));
  });

  it('endereço inexistente cai na página 404 em vez de ser reescrito para a home com status 200', () => {
    expect(configuracao.rewrites).toBeUndefined();
    expect(existe('app/not-found.tsx')).toBe(true);
  });
});

describe('cabeçalhos de segurança', () => {
  it('toda resposta sai com os cabeçalhos de segurança', () => {
    const todas = CABECALHOS.find(({ source }) => source === '/(.*)');
    expect(todas?.headers).toEqual(
      expect.arrayContaining([
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
        { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
      ]),
    );
  });

  it('não sobrescreve o cache dos arquivos estáticos, que o Next já serve como imutável', () => {
    expect(CABECALHOS.flatMap(({ headers }) => headers).some(({ key }) => key === 'Cache-Control')).toBe(false);
  });

  it('o next.config entrega os mesmos cabeçalhos ao Next', async () => {
    expect(await configuracao.headers?.()).toEqual(CABECALHOS);
  });
});
