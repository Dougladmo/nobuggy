import type { MetadataRoute } from 'next';
import { PAGINAS } from '@/src/paginas';

const manifest = (): MetadataRoute.Manifest => ({
  name: 'NoBuggy',
  short_name: 'NoBuggy',
  description: PAGINAS.home.descricao,
  start_url: '/',
  display: 'standalone',
  background_color: '#07060b',
  theme_color: '#07060b',
  lang: 'pt-BR',
  icons: [
    { src: '/icone-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icone-512.png', sizes: '512x512', type: 'image/png' },
  ],
});

export default manifest;
