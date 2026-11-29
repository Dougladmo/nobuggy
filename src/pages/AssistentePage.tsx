import { useEffect } from 'react';
import corpo from '../home/corpo.html?raw';
import Seo from '../components/Seo';
import CookieBanner from '../consentimento/CookieBanner';
import { montarChat } from '../assistente/chat';
import '../home/home.css';

const PECAS = corpo.match(/<svg width="0"[\s\S]*?<\/template>/)?.[0] ?? '';

const AssistentePage = () => {
  useEffect(() => montarChat(true), []);
  useEffect(() => {
    document.documentElement.classList.add('tela-chat');
    return () => document.documentElement.classList.remove('tela-chat');
  }, []);

  return (
    <main className="assistente contact">
      <Seo
        titulo="NoBuggy Assistant · NoBuggy"
        descricao="Converse com o assistente da NoBuggy sobre o seu projeto, veja exemplos e saia com uma faixa de custo e prazo."
        caminho="/assistente"
      />
      <div dangerouslySetInnerHTML={{ __html: PECAS }} />
      <div className="chat" id="chat">
        <header className="chat-topo vivo">
          <a className="logo" href="/" aria-label="NoBuggy, voltar ao site">
            <i className="px" />
            <span className="logo-nome">NoBuggy</span>
          </a>
          <div className="quem">
            <div data-av />
            <div>
              <b>NoBuggy Assistant</b>
              <span>
                <i />
                online · responde na hora
              </span>
            </div>
          </div>
          <div className="chat-acoes">
            <button type="button" id="b-link">
              Copiar link
            </button>
            <button type="button" id="b-nova">
              Nova conversa
            </button>
          </div>
        </header>
        <div className="msgs" id="msgs" aria-live="polite" />
        <form className="entrada" id="entrada">
          <textarea
            id="texto"
            rows={1}
            maxLength={2000}
            aria-label="Sua mensagem"
            placeholder="Escreva aqui, do jeito que você falaria..."
          />
          <button className="btn pri" type="submit" id="b-enviar">
            Enviar
          </button>
        </form>
        <p className="dica-envio">Enter envia · Shift + Enter quebra a linha</p>
      </div>
      <CookieBanner />
    </main>
  );
};

export default AssistentePage;
