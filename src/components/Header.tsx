'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

const LINKS = [
  { id: 'servicos', rotulo: 'Serviços' },
  { id: 'equipe', rotulo: 'Equipe' },
  { id: 'sobre', rotulo: 'Sobre' },
  { id: 'contato', rotulo: 'Contato' },
];

const useSecaoAtiva = (ativo: boolean) => {
  const [secao, setSecao] = useState('');
  useEffect(() => {
    if (!ativo) return;
    const alvos = LINKS.map(({ id }) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
    const observador = new IntersectionObserver(
      (entradas) =>
        entradas.forEach(({ target, isIntersecting }) =>
          setSecao((atual) => (isIntersecting ? target.id : atual === target.id ? '' : atual)),
        ),
      { rootMargin: '-40% 0px -55% 0px' },
    );
    alvos.forEach((el) => observador.observe(el));
    return () => observador.disconnect();
  }, [ativo]);
  return ativo ? secao : '';
};

const useRolou = () => {
  const [rolou, setRolou] = useState(false);
  useEffect(() => {
    const medir = () => setRolou(window.scrollY > 8);
    medir();
    window.addEventListener('scroll', medir, { passive: true });
    return () => window.removeEventListener('scroll', medir);
  }, []);
  return rolou;
};

const Header = () => {
  const pathname = usePathname();
  const secao = useSecaoAtiva(pathname === '/');
  const rolou = useRolou();
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    const fechar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(false);
    };
    window.addEventListener('keydown', fechar);
    return () => window.removeEventListener('keydown', fechar);
  }, [aberto]);

  const fecharMenu = () => setAberto(false);

  return (
    <header className={rolou || aberto ? 'hd rolou' : 'hd'}>
      <div className="w top">
        <div className="hd-marca">
          <a className="logo" href="/" id="topo" aria-label="NoBuggy, página inicial">
            <i className="px" />
            NoBuggy
          </a>
          <span className="mono hd-local">IA · Software · Design</span>
        </div>
        <nav className={aberto ? 'nav aberta' : 'nav'} id="menu" aria-label="Principal">
          {LINKS.map(({ id, rotulo }) => (
            <a key={id} href={`/#${id}`} aria-current={secao === id ? 'location' : undefined} onClick={fecharMenu}>
              {rotulo}
            </a>
          ))}
          <a className="btn pri nav-cta" href="/#contato" onClick={fecharMenu}>
            Começar um projeto
          </a>
        </nav>
        <a className="btn pri hd-cta" href="/#contato">
          Começar um projeto
        </a>
        <button
          type="button"
          className="hd-menu"
          aria-expanded={aberto}
          aria-controls="menu"
          aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
          onClick={() => setAberto((a) => !a)}
        >
          <span />
          <span />
        </button>
      </div>
    </header>
  );
};

export default Header;
