import { describe, expect, it } from 'vitest';
import { ALMA, INSTRUCOES_DO_SITE, aparar, instrucoesDoSite } from '../../src/servidor/harness';
import type { ItemDoCatalogo } from '../../src/compartilhado/catalogo';

const CATALOGO: ItemDoCatalogo[] = [
  { id: 'tour-casa', tipo: 'interativo', titulo: 'Tour 3D de uma casa', quando_mostrar: 'pessoa fala de imóvel', url: '/exemplos/casa.html' },
  { id: 'fluxo-ia', tipo: 'imagem', titulo: 'Fluxo de atendimento com IA', quando_mostrar: 'pessoa fala de processo', url: '/exemplos/fluxo.svg' },
  { id: 'video-app', tipo: 'video', titulo: 'App em uso', quando_mostrar: 'pessoa fala de app', url: '/exemplos/app.mp4' },
];

const BASE = { texto: 'Veja.', sugestoes: [], estimativa: null, rascunho: null, fora_do_tema: false };

describe('mídia do catálogo', () => {
  it('a resposta só leva IDs que existem no catálogo, sem repetir, no máximo 2', () => {
    const r = aparar({ ...BASE, midia: ['tour-casa', 'inventado', 'tour-casa', 'fluxo-ia', 'video-app'] }, CATALOGO);
    expect(r.midia).toEqual(['tour-casa', 'fluxo-ia']);
  });

  it('as instruções do site listam os itens do catálogo para a IA escolher', () => {
    const texto = instrucoesDoSite(CATALOGO);
    expect(texto).toContain('tour-casa (interativo): Tour 3D de uma casa. Mostrar quando: pessoa fala de imóvel');
    expect(texto).not.toContain('/exemplos/casa.html');
  });

  it('catálogo vazio avisa a IA para não mostrar mídia', () => {
    expect(instrucoesDoSite([])).toContain('Nenhum item ainda');
  });
});

describe('alma do Hermes', () => {
  it('o SOUL.md que sobe para o Hermes é o mesmo texto do código', async () => {
    await expect(ALMA).toMatchFileSnapshot('../../hermes/SOUL.md');
  });

  it('a alma não fala do formato do site, que vai só nas instruções do site', () => {
    expect(ALMA).not.toContain('JSON');
    expect(ALMA).not.toContain('botão de confirmação');
    expect(INSTRUCOES_DO_SITE).toContain('fora_do_tema');
  });
});
