import type { Metadata } from 'next';
import type { Pagina } from './paginas';

export const SITE = 'https://nobuggy.com.br';

const IMAGEM = {
  url: `${SITE}/og-image.png`,
  width: 1200,
  height: 630,
  alt: 'NoBuggy: agentes de IA, sistemas web e apps sob medida.',
};

export const metadadosDe = ({ titulo, descricao, caminho, indexar }: Pagina): Metadata => ({
  metadataBase: new URL(SITE),
  title: titulo,
  description: descricao,
  robots: indexar ? { index: true, follow: true, 'max-image-preview': 'large' } : { index: false },
  alternates: indexar ? { canonical: `${SITE}${caminho}` } : undefined,
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'NoBuggy',
    title: titulo,
    description: descricao,
    url: `${SITE}${caminho}`,
    images: [IMAGEM],
  },
  twitter: {
    card: 'summary_large_image',
    title: titulo,
    description: descricao,
    images: [IMAGEM.url],
  },
});
