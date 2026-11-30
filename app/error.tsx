'use client';

import Header from '@/src/components/Header';
import Footer from '@/src/components/Footer';

const Erro = () => (
  <>
    <Header />
    <main className="w erro">
      <span className="mono">Erro</span>
      <h1>Algo deu errado.</h1>
      <p className="lede">Tente de novo em instantes.</p>
      <a className="btn pri" href="/">
        Voltar para a home
      </a>
    </main>
    <Footer />
  </>
);

export default Erro;
