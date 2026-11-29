import { describe, expect, it } from 'vitest';
import { aparar, sistema } from '../../api/_lib/harness';
import type { ItemDoCatalogo } from '../../api/_lib/catalogo';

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

  it('o sistema lista os itens do catálogo para a IA escolher', () => {
    const texto = sistema(CATALOGO);
    expect(texto).toContain('tour-casa (interativo): Tour 3D de uma casa. Mostrar quando: pessoa fala de imóvel');
    expect(texto).not.toContain('/exemplos/casa.html');
  });

  it('catálogo vazio avisa a IA para não mostrar mídia', () => {
    expect(sistema([])).toContain('Nenhum item ainda');
  });
});
