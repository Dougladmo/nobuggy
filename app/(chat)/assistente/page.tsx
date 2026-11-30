import { redirect } from 'next/navigation';
import CookieBanner from '@/src/consentimento/CookieBanner';
import MontarChat from '@/src/assistente/MontarChat';
import { metadadosDe } from '@/src/metadados';
import { PAGINAS } from '@/src/paginas';
import { pecasDoChat } from '@/src/servidor/corpo';
import { assistenteLigado } from '@/src/servidor/ligado';
import '@/src/home/home.css';
import '@/src/assistente/assistente.css';

export const metadata = metadadosDe(PAGINAS.assistente);

export const maxDuration = 60;

const AssistentePage = () => {
  if (!assistenteLigado()) redirect('/');
  return (
    <main className="assistente contact">
      <div dangerouslySetInnerHTML={{ __html: pecasDoChat() }} />
      <MontarChat />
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
