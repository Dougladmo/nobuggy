import { useEffect } from 'react';
import type { Pagina } from '../paginas';

const SITE = 'https://nobuggy.com.br';

const definir = (seletor: string, atributo: string, valor: string) => {
  document.querySelectorAll(seletor).forEach((el) => el.setAttribute(atributo, valor));
};

const Seo = ({ pagina }: { pagina: Pagina }) => {
  const { titulo, descricao, caminho, indexar } = pagina;
  useEffect(() => {
    const url = SITE + caminho;
    document.title = titulo;
    definir('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', 'content', descricao);
    definir('meta[property="og:title"], meta[name="twitter:title"]', 'content', titulo);
    definir('meta[property="og:url"]', 'content', url);
    definir('meta[name="robots"]', 'content', indexar ? 'index, follow, max-image-preview:large' : 'noindex');
    definir('link[rel="canonical"]', 'href', indexar ? url : SITE + '/');
  }, [titulo, descricao, caminho, indexar]);
  return null;
};

export default Seo;
