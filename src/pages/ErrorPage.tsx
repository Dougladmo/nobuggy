import Seo from '../components/Seo';
import Header from '../components/Header';
import Footer from '../components/Footer';

const ErrorPage = () => (
  <>
    <Seo titulo="Página não encontrada · NoBuggy" descricao="O endereço não existe ou mudou de lugar." caminho="/" />
    <meta name="robots" content="noindex" />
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

export default ErrorPage;
