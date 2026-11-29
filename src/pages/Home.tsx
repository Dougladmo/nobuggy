import { useEffect } from 'react';
import emailjs from '@emailjs/browser';
import corpo from '../home/corpo.html?raw';
import baseUrl from '../home/base.js?url';
import filmeUrl from '../home/filme.js?url';
import figurasUrl from '../home/figuras.js?url';
import Seo from '../components/Seo';
import '../home/home.css';

const SCRIPTS = [
  { src: baseUrl, module: false },
  { src: filmeUrl, module: false },
  { src: figurasUrl, module: true },
];

let iniciada = false;

const valor = (form: HTMLFormElement, nome: string) => {
  const campo = form.elements.namedItem(nome);
  return campo instanceof HTMLInputElement || campo instanceof HTMLTextAreaElement ? campo.value : '';
};

const enviar = (form: HTMLFormElement, saida: HTMLOutputElement) => {
  const botao = form.querySelector('button');
  if (botao) botao.disabled = true;
  saida.textContent = 'Enviando...';
  const dados = {
    nome: valor(form, 'nome'),
    email: valor(form, 'email'),
    assunto: valor(form, 'assunto'),
    mensagem: valor(form, 'msg'),
  };
  emailjs
    .send('service_x4ku9gh', 'template_anjjjpq', dados, 'knyaUvJ_eCpgcJXpX')
    .then(
      () => {
        form.reset();
        saida.textContent = 'Mensagem enviada. A gente responde em breve.';
      },
      () => {
        saida.textContent = 'Não foi possível enviar agora. Tente de novo ou fale com a gente no Instagram.';
      },
    )
    .finally(() => {
      if (botao) botao.disabled = false;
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
  const form = document.getElementById('f');
  const saida = document.getElementById('out');
  if (form instanceof HTMLFormElement && saida instanceof HTMLOutputElement) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      enviar(form, saida);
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
        titulo="NoBuggy · Estúdio de IA, software e design em Belém"
        descricao="Estúdio de IA, software e design em Belém. Agentes de IA, sistemas web, apps, infraestrutura em cloud e virtualização imobiliária, do processo travado ao sistema em produção."
        caminho="/"
      />
      <div dangerouslySetInnerHTML={{ __html: corpo }} />
    </>
  );
};

export default Home;
