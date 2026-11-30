'use client';

import { useEffect } from 'react';
import { enviarContato } from '@/app/acoes';
import { iniciarModo, montarChat } from '../assistente/chat';

const SCRIPTS = [
  { src: '/home/base.js', module: false },
  { src: '/home/logos.js', module: false },
  { src: '/home/filme.js', module: false },
  { src: '/home/figuras.js', module: true },
  { src: '/home/resultados.js', module: false },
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
  enviarContato(dados)
    .catch(() => ({ ok: false, motivo: 'envio' }) as const)
    .then((r) => {
      if (botao) {
        botao.disabled = false;
        botao.textContent = 'Enviar';
      }
      if (r.ok) form.reset();
      marcar(form, visual, r.ok ? 'enviado' : 'erro');
      saida.textContent = r.ok ? RESPOSTA.enviado : r.motivo === 'limite' ? RESPOSTA.limite : RESPOSTA.erro;
    });
};

const iniciar = (ligado: boolean) => {
  SCRIPTS.forEach(({ src, module }) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    if (module) s.type = 'module';
    document.body.appendChild(s);
  });
  iniciarModo(ligado);
  if (ligado) montarChat(false);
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

const IniciarHome = ({ assistenteLigado }: { assistenteLigado: boolean }) => {
  useEffect(() => {
    if (iniciada) return;
    iniciada = true;
    iniciar(assistenteLigado);
  }, [assistenteLigado]);

  return null;
};

export default IniciarHome;
