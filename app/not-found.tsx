import Header from '@/src/components/Header';
import Footer from '@/src/components/Footer';
import { metadadosDe } from '@/src/metadados';
import { PAGINAS } from '@/src/paginas';

export const metadata = metadadosDe(PAGINAS.erro);

const NaoEncontrada = () => (
  <>
    <Header />
    <main className="w erro">
      <span className="mono">Erro 404</span>
      <h1>Página não encontrada.</h1>
      <p className="lede">O endereço não existe ou mudou de lugar.</p>
      <a className="btn pri" href="/">
        Voltar para a home
      </a>
    </main>
    <Footer />
  </>
);

export default NaoEncontrada;
