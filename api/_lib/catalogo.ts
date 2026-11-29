export type ItemDoCatalogo = {
  id: string;
  tipo: 'imagem' | 'video' | 'interativo';
  titulo: string;
  quando_mostrar: string;
  url: string;
};

export const CATALOGO: ItemDoCatalogo[] = [];

export const itemDoCatalogo = (id: string, catalogo: ItemDoCatalogo[] = CATALOGO) => catalogo.find((item) => item.id === id);
