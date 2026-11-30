'use client';

import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { useConsentimento } from './store';

const Metricas = () => {
  const { escolha } = useConsentimento();
  return (
    <>
      {escolha?.estatisticas && <Analytics />}
      {escolha?.desempenho && <SpeedInsights />}
    </>
  );
};

export default Metricas;
