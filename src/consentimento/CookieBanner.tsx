'use client';

import { useState } from 'react';
import { decidir, useConsentimento, type Escolha } from './store';

type Opcional = 'estatisticas' | 'desempenho';

const OPCIONAIS: { id: Opcional; titulo: string; texto: string }[] = [
  {
    id: 'estatisticas',
    titulo: 'Estatísticas de visita',
    texto: 'Contam visitas e páginas vistas de forma agregada, com a Vercel Analytics, para entender o que interessa a quem chega aqui.',
  },
  {
    id: 'desempenho',
    titulo: 'Desempenho',
    texto: 'Medem a velocidade de carregamento com o Vercel Speed Insights, para manter o site rápido em qualquer aparelho.',
  },
];

type InterruptorProps = { id: string; ligado: boolean; fixo?: boolean; alternar?: () => void };

const Interruptor = ({ id, ligado, fixo, alternar }: InterruptorProps) => (
  <button type="button" role="switch" className="ck-sw" aria-checked={ligado} aria-labelledby={id} disabled={fixo} onClick={alternar} />
);

type AvisoProps = { inicial: Escolha | null; comDetalhes: boolean };

const Aviso = ({ inicial, comDetalhes }: AvisoProps) => {
  const [detalhes, setDetalhes] = useState(comDetalhes);
  const [marcados, setMarcados] = useState({
    estatisticas: inicial?.estatisticas ?? false,
    desempenho: inicial?.desempenho ?? false,
  });

  const alternar = (id: Opcional) => setMarcados((atual) => ({ ...atual, [id]: !atual[id] }));

  return (
    <section className="ck" role="dialog" aria-labelledby="ck-titulo" aria-describedby="ck-texto">
      <div className="ck-caixa">
        <div className="ck-texto">
          <h2 id="ck-titulo">Sua privacidade</h2>
          <p id="ck-texto">
            Usamos cookies necessários para o site funcionar e, só com a sua permissão, cookies de estatística e de desempenho. Você
            pode mudar a escolha quando quiser pelo rodapé. <a href="/politica-privacidade">Política de privacidade</a>
          </p>
        </div>
        {detalhes && (
          <ul className="ck-lista">
            <li>
              <div>
                <h3 id="ck-necessarios">Necessários</h3>
                <p>Guardam a sua escolha sobre cookies e mantêm o site e o formulário de contato funcionando.</p>
              </div>
              <span className="ck-fixo">
                <span className="mono">Sempre ativo</span>
                <Interruptor id="ck-necessarios" ligado fixo />
              </span>
            </li>
            {OPCIONAIS.map(({ id, titulo, texto }) => (
              <li key={id}>
                <div>
                  <h3 id={`ck-${id}`}>{titulo}</h3>
                  <p>{texto}</p>
                </div>
                <Interruptor id={`ck-${id}`} ligado={marcados[id]} alternar={() => alternar(id)} />
              </li>
            ))}
          </ul>
        )}
        <div className="ck-acoes">
          {detalhes ? (
            <button type="button" className="btn ck-mais" onClick={() => decidir(marcados.estatisticas, marcados.desempenho)}>
              Salvar escolhas
            </button>
          ) : (
            <button type="button" className="btn ck-mais" onClick={() => setDetalhes(true)}>
              Personalizar
            </button>
          )}
          <button type="button" className="btn pri" onClick={() => decidir(false, false)}>
            Recusar opcionais
          </button>
          <button type="button" className="btn pri" onClick={() => decidir(true, true)}>
            Aceitar todos
          </button>
        </div>
      </div>
    </section>
  );
};

const CookieBanner = () => {
  const { escolha, painel } = useConsentimento();
  if (escolha && !painel) return null;
  return <Aviso key={escolha?.data ?? 'novo'} inicial={escolha} comDetalhes={painel} />;
};

export default CookieBanner;
