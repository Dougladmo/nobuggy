import { abrirPreferencias } from '../consentimento/store';

const Footer = () => (
  <footer className="w foot">
    <span className="logo" style={{ fontSize: '1.05rem' }}>
      <i className="px" />
      NoBuggy
    </span>
    <span>
      <a href="/politica-privacidade">Políticas de privacidade</a> · <a href="/termos-uso">Termos de uso</a> ·{' '}
      <button type="button" className="foot-link" onClick={abrirPreferencias}>
        Preferências de cookies
      </button>{' '}
      ·{' '}
      <a href="https://www.instagram.com/nobuggybelem/">@nobuggybelem</a>
    </span>
    <span>© {new Date().getFullYear()} NoBuggy. Todos os direitos reservados.</span>
  </footer>
);

export default Footer;
