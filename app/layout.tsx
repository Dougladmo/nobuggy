import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import Metricas from '@/src/consentimento/Metricas';
import dados from '@/src/dados-estruturados.json';
import { metadadosDe } from '@/src/metadados';
import { PAGINAS } from '@/src/paginas';
import '@/src/index.css';

const FONTES =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Unbounded:wght@500..800&family=Sora:wght@200..600&family=Comfortaa:wght@500;700&family=JetBrains+Mono:wght@400;500&family=Manrope:wght@400;500;600;700&display=swap';

export const metadata = {
  ...metadadosDe(PAGINAS.home),
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/simbolo-catavento.svg', type: 'image/svg+xml' },
      { url: '/icone-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

export const viewport: Viewport = { themeColor: '#07060b' };

const RaizLayout = ({ children }: { children: ReactNode }) => (
  <html lang="pt-BR">
    <head>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={FONTES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dados) }} />
    </head>
    <body>
      {children}
      <Metricas />
    </body>
  </html>
);

export default RaizLayout;
