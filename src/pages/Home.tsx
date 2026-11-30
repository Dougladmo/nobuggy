import { useEffect } from 'react';
import corpo from '../home/corpo.html?raw';
import baseUrl from '../home/base.js?url';
import logosUrl from '../home/logos.js?url';
import filmeUrl from '../home/filme.js?url';
import figurasUrl from '../home/figuras.js?url';
import resultadosUrl from '../home/resultados.js?url';
import Seo from '../components/Seo';
import { enviarContato, iniciarModo, montarChat } from '../assistente/chat';
import { ASSISTENTE_LIGADO } from '../assistente/ligado';
import '../home/home.css';

const SCRIPTS = [
  { src: baseUrl, module: false },
  { src: logosUrl, module: false },
  { src: filmeUrl, module: false },
  { src: figurasUrl, module: true },
  { src: resultadosUrl, module: false },
];

let iniciada = false;

const valor = (form: HTMLFormElement, nome: string) => {
  const campo = form.elements.namedItem(nome);
  return campo instanceof HTMLInputElement || campo instanceof HTMLTextAreaElement ? campo.value : '';
};

const CAMPOS = ['nome', 'email', 'assunto', 'msg'];

const DICAS = {
  vazio: '',
  parcial: 'Continue: falta pouco para o catavento girar.',
  pronto: 'Tudo certo. É só enviar.',
  enviando: '',
  enviado: '',
  erro: '',
};

const RESPOSTA = {
  enviado: 'Mensagem enviada. A equipe responde em até um dia útil.',
  limite: 'Muitos envios em pouco tempo. Tente de novo em alguns minutos ou chame a gente no WhatsApp.',
  erro: 'Não foi possível enviar agora. Tente de novo ou chame a gente no WhatsApp.',
};

type Estado = keyof typeof DICAS;

const marcar = (form: HTMLFormElement, visual: HTMLElement, estado?: Estado) => {
  const preenchidos = CAMPOS.filter((nome) => {
    const campo = form.elements.namedItem(nome);
    const ok =
      (campo instanceof HTMLInputElement || campo instanceof HTMLTextAreaElement) &&
      campo.value.trim() !== '' &&
      campo.checkValidity();
    if (campo instanceof HTMLElement) campo.closest('label')?.classList.toggle('ok', ok);
    visual.querySelectorAll(`[data-p="${nome}"]`).forEach((el) => el.classList.toggle('on', ok));
    return ok;
  });
  const atual = estado ?? (form.checkValidity() ? 'pronto' : preenchidos.length ? 'parcial' : 'vazio');
  visual.dataset.estado = atual;
  const status = visual.querySelector('.cv-status');
  if (status) status.textContent = DICAS[atual];
};

const enviar = (form: HTMLFormElement, saida: HTMLOutputElement, visual: HTMLElement) => {
  const botao = form.querySelector('button');
  if (botao) {
    botao.disabled = true;
    botao.textContent = 'Enviando...';
  }
  saida.textContent = '';
  marcar(form, visual, 'enviando');
  const dados = {
    nome: valor(form, 'nome'),
    email: valor(form, 'email'),
    assunto: valor(form, 'assunto'),
    mensagem: valor(form, 'msg'),
    site: valor(form, 'site'),
  };
  enviarContato(dados).then((status) => {
    if (botao) {
      botao.disabled = false;
      botao.textContent = 'Enviar';
    }
    if (status === 200) form.reset();
    marcar(form, visual, status === 200 ? 'enviado' : 'erro');
    saida.textContent = status === 200 ? RESPOSTA.enviado : status === 429 ? RESPOSTA.limite : RESPOSTA.erro;
  });
};

const iniciar = () => {
  SCRIPTS.forEach(({ src, module }) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    if (module) s.type = 'module';
    document.body.appendChild(s);
  });
  iniciarModo(ASSISTENTE_LIGADO);
  if (ASSISTENTE_LIGADO) montarChat(false);
  const form = document.getElementById('f');
  const saida = document.getElementById('out');
  const visual = document.getElementById('cv');
  if (form instanceof HTMLFormElement && saida instanceof HTMLOutputElement && visual instanceof HTMLElement) {
    form.addEventListener('input', () => {
      saida.textContent = '';
      marcar(form, visual);
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      enviar(form, saida, visual);
    });
  }
};

const Home = () => {
  useEffect(() => {
    if (iniciada) return;
    iniciada = true;
    iniciar();
  }, []);

  return (
    <>
      <Seo
        titulo="NoBuggy · Estúdio de IA, software e design"
        descricao="Estúdio de IA, software e design. Agentes de IA, sistemas web, apps, infraestrutura em cloud e virtualização imobiliária, do processo travado ao sistema em produção."
        caminho="/"
      />
      <div dangerouslySetInnerHTML={{ __html: corpo }} />
    </>
  );
};

export default Home;
