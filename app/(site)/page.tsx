import IniciarHome from '@/src/home/IniciarHome';
import { corpoDaHome } from '@/src/servidor/corpo';
import { assistenteLigado } from '@/src/servidor/ligado';
import '@/src/home/home.css';
import '@/src/assistente/assistente.css';

export const maxDuration = 60;

const Home = () => (
  <>
    <div dangerouslySetInnerHTML={{ __html: corpoDaHome() }} />
    <IniciarHome assistenteLigado={assistenteLigado()} />
  </>
);

export default Home;
