import { Outlet } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import CookieBanner from './consentimento/CookieBanner';

const App = () => (
  <>
    <Header />
    <Outlet />
    <Footer />
    <CookieBanner />
  </>
);

export default App;
