import { useEffect } from 'react';

const SITE = 'https://nobuggy.com.br';

type SeoProps = {
  titulo: string;
  descricao: string;
  caminho: string;
};

const definir = (seletor: string, atributo: string, valor: string) => {
  document.querySelectorAll(seletor).forEach((el) => el.setAttribute(atributo, valor));
};

const Seo = ({ titulo, descricao, caminho }: SeoProps) => {
  useEffect(() => {
    const url = SITE + caminho;
    document.title = titulo;
    definir('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', 'content', descricao);
    definir('meta[property="og:title"], meta[name="twitter:title"]', 'content', titulo);
    definir('meta[property="og:url"]', 'content', url);
    definir('link[rel="canonical"]', 'href', url);
  }, [titulo, descricao, caminho]);
  return null;
};

export default Seo;
