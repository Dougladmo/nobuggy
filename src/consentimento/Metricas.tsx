import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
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
