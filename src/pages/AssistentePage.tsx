import { useEffect } from 'react';
import corpo from '../home/corpo.html?raw';
import Seo from '../components/Seo';
import { montarChat } from '../assistente/chat';
import '../home/home.css';

const PECAS = corpo.match(/<svg width="0"[\s\S]*?<\/template>/)?.[0] ?? '';

const AssistentePage = () => {
  useEffect(() => montarChat(true), []);

  return (
    <main className="w assistente">
      <Seo
        titulo="NoBuggy Assistant · NoBuggy"
        descricao="Converse com o assistente da NoBuggy sobre o seu projeto, veja exemplos e saia com uma faixa de custo e prazo."
        caminho="/assistente"
      />
      <div dangerouslySetInnerHTML={{ __html: PECAS }} />
      <div className="contact">
        <div className="painel">
          <div className="chat" id="chat">
            <div className="chat-topo vivo">
              <div data-av />
              <div>
                <b>NoBuggy Assistant</b>
                <span>
                  <i />
                  online · responde na hora
                </span>
              </div>
              <div className="chat-acoes">
                <button type="button" id="b-link">
                  Copiar link
                </button>
                <button type="button" id="b-nova">
                  Nova conversa
                </button>
              </div>
            </div>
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
        </div>
      </div>
    </main>
  );
};

export default AssistentePage;
