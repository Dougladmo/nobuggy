import { Resposta } from '../../api/_lib/formato';

type Turno = { role: 'user' | 'assistant'; content: string };
type Estimativa = NonNullable<Resposta['estimativa']>;
type Rascunho = NonNullable<Resposta['rascunho']>;
type Dados = { nome: string; email: string; assunto: string; mensagem: string; site?: string };

const ZAP = 'https://wa.me/5591981941219';
const linkZap = (texto: string) => `${ZAP}?text=${encodeURIComponent(texto)}`;
const brl = (v: number) => `R$ ${(Math.round(v / 500) * 500).toLocaleString('pt-BR')}`;

const criar = <K extends keyof HTMLElementTagNameMap>(tag: K, classe = '', texto = '') => {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto) e.textContent = texto;
  return e;
};

const botao = (texto: string, classe = 'btn') => {
  const b = criar('button', classe, texto);
  b.type = 'button';
  return b;
};

const postar = (caminho: string, corpo: object) =>
  fetch(caminho, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });

export const enviarContato = (dados: Dados) =>
  postar('/api/contato', dados).then(
    (r) => r.status,
    () => 0,
  );

export const perguntar = (turnos: Turno[]): Promise<Resposta | number> =>
  postar('/api/assistente', { turnos }).then(
    async (r) => {
      if (!r.ok) return r.status;
      const lido = Resposta.safeParse(await r.json().catch(() => null));
      return lido.success ? lido.data : 502;
    },
    () => 0,
  );

export const avisoDeFalha = (status: number) => {
  if (status === 429) return 'Recebi muitas mensagens em pouco tempo. Espere alguns minutos ou fale com a equipe por e-mail ou WhatsApp.';
  if (status === 400) return 'Confira o nome, o e-mail e a mensagem e tente de novo.';
  return 'Não consegui responder agora. Tente de novo em instantes ou fale com a equipe por e-mail ou WhatsApp.';
};

const COR = { baixa: 'var(--blue)', média: 'var(--violet)', alta: 'var(--orange)' };
const NIVEL = { baixa: 1, média: 2, alta: 3 };

const cartaoEstimativa = (e: Estimativa) => {
  const c = criar('div', 'cartao');
  c.style.setProperty('--c', COR[e.dificuldade]);
  const faixa = criar('div', 'faixa', `${brl(e.min)} a ${brl(e.max)}`);
  faixa.append(criar('small', '', `prazo de ${e.prazo || 'a combinar'}`));
  const nivel = criar('div', 'nivel', `Dificuldade ${e.dificuldade}`);
  [1, 2, 3].forEach((i) => nivel.append(criar('i', i <= NIVEL[e.dificuldade] ? 'on' : '')));
  const linhas = criar('ul', 'linhas');
  [
    ['Inclui', e.inclui],
    ['Pode subir', e.pode_subir],
  ]
    .filter(([, v]) => v)
    .forEach(([k, v]) => {
      const li = criar('li');
      li.append(criar('b', '', k), criar('span', '', v));
      linhas.append(li);
    });
  const nota = criar('p', 'nota', 'Estimativa para você se planejar. O valor final a equipe passa depois de conversar com você.');
  c.append(criar('span', 'mono', `${e.titulo || 'Estimativa'} · estimativa`), faixa, nivel, linhas, nota);
  return c;
};

const campo = (rotulo: string, valor: string, tipo = 'text') => {
  const l = criar('label');
  const i = criar('input');
  i.type = tipo;
  i.value = valor;
  l.append(criar('span', '', rotulo), i);
  return { l, i };
};

export const iniciarContato = () => {
  const msgs = document.getElementById('msgs');
  const caixa = document.getElementById('texto');
  const entrada = document.getElementById('entrada');
  const enviar = document.getElementById('b-enviar');
  const molde = document.getElementById('t-av');
  if (!(msgs && caixa instanceof HTMLTextAreaElement && entrada instanceof HTMLFormElement)) return;
  if (!(enviar instanceof HTMLButtonElement && molde instanceof HTMLTemplateElement)) return;

  const avatar = () => molde.content.cloneNode(true);
  document.querySelectorAll('[data-av]').forEach((l) => l.replaceWith(avatar()));
  const humor = (classe: string, ligar: boolean) => document.querySelectorAll('.vivo').forEach((v) => v.classList.toggle(classe, ligar));
  const momento = (classe: string, ms: number) => {
    humor(classe, true);
    setTimeout(() => humor(classe, false), ms);
  };
  document.addEventListener('pointermove', (ev) => {
    document.querySelectorAll<SVGElement>('.vivo .av').forEach((a) => {
      const r = a.getBoundingClientRect();
      const dx = ev.clientX - (r.left + r.width / 2);
      const dy = ev.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 260);
      a.style.setProperty('--ox', `${((dx / d) * 2 * k).toFixed(2)}px`);
      a.style.setProperty('--oy', `${((dy / d) * 1.6 * k).toFixed(2)}px`);
    });
  });

  const turnos: Turno[] = [];
  let ocupado = false;
  let ultimoBot: Element | null = null;
  const rolar = () => requestAnimationFrame(() => (msgs.scrollTop = msgs.scrollHeight));
  const pendurar = (no: Element) => {
    msgs.append(no);
    ultimoBot = null;
    rolar();
  };
  const linhaBot = () => {
    const l = criar('div', 'linha de-bot vivo');
    if (ultimoBot && ultimoBot === msgs.lastElementChild) l.classList.add('cont');
    l.append(avatar());
    msgs.append(l);
    return l;
  };
  const falar = (texto: string) => {
    const l = linhaBot();
    l.append(criar('div', 'm', texto));
    ultimoBot = l;
    rolar();
    momento('falando', Math.min(1800, 300 + texto.length * 12));
  };
  const pensar = () => {
    const l = linhaBot();
    const d = criar('div', 'digitando');
    ['blue', 'violet', 'pink', 'orange'].forEach((c) => {
      const i = criar('i');
      i.style.setProperty('--c', `var(--${c})`);
      d.append(i);
    });
    l.append(d);
    rolar();
    humor('pensando', true);
    return () => {
      l.remove();
      humor('pensando', false);
    };
  };
  const sugerir = (lista: string[]) => {
    msgs.querySelectorAll('.chips').forEach((c) => c.remove());
    if (!lista.length) return;
    const caixaChips = criar('div', 'chips');
    lista.forEach((t) => {
      const b = botao(t, 'chip');
      b.onclick = () => mandar(t);
      caixaChips.append(b);
    });
    msgs.append(caixaChips);
    rolar();
  };

  const cartaoRascunho = (r: Rascunho) => {
    const porZap = r.canal === 'whatsapp';
    const c = criar('div', 'cartao');
    c.style.setProperty('--c', porZap ? 'var(--zap)' : 'var(--pink)');
    const campos = criar('div', 'email-campos');
    const nome = campo('Nome', r.nome);
    const email = campo('E-mail', r.email, 'email');
    const assunto = campo('Assunto', r.assunto);
    campos.append(nome.l, ...(porZap ? [] : [email.l, assunto.l]));
    const corpo = criar('textarea', 'email-corpo');
    corpo.value = r.texto;
    corpo.maxLength = 5000;
    corpo.setAttribute('aria-label', 'Texto da mensagem');
    const pergunta = criar('p', 'nota', 'Pode revisar e editar à vontade. Posso enviar assim?');
    const ok = botao(porZap ? 'Abrir no WhatsApp' : 'Pode enviar', 'btn pri');
    const mudar = botao('Quero mudar algo');
    const outro = botao(porZap ? 'Prefiro e-mail' : 'Prefiro WhatsApp');
    const acoes = criar('div', 'acoes');
    acoes.append(ok, mudar, outro);
    c.append(criar('span', 'mono', porZap ? 'Mensagem de WhatsApp · rascunho' : 'E-mail · rascunho'), campos, corpo, pergunta, acoes);
    pendurar(c);
    const travar = (texto: string) => {
      acoes.remove();
      pergunta.remove();
      corpo.readOnly = true;
      [nome.i, email.i, assunto.i].forEach((i) => (i.readOnly = true));
      c.append(criar('p', 'enviado', texto));
      rolar();
    };
    const porEmail = async () => {
      ok.disabled = true;
      ok.textContent = 'Enviando...';
      humor('pensando', true);
      const status = await enviarContato({ nome: nome.i.value, email: email.i.value, assunto: assunto.i.value, mensagem: corpo.value });
      humor('pensando', false);
      ok.disabled = false;
      ok.textContent = 'Pode enviar';
      if (status !== 200) return falar(avisoDeFalha(status));
      travar('✓ Enviado para a equipe');
      momento('feliz', 1400);
      falar('Pronto, mandei! A equipe responde em até um dia útil no seu e-mail. Se quiser, sigo tirando dúvidas por aqui.');
      sugerir(['Como funciona o pagamento?', 'Quero estimar outra coisa']);
    };
    ok.onclick = () => {
      if (!porZap) return porEmail();
      window.open(linkZap(corpo.value), '_blank', 'noopener');
      travar('✓ Aberto no WhatsApp, é só tocar em enviar');
      falar('Abri o WhatsApp com a mensagem pronta. A equipe costuma responder no mesmo dia útil.');
    };
    mudar.onclick = () => {
      caixa.value = 'Quero mudar no rascunho: ';
      caixa.focus();
    };
    outro.onclick = () => mandar(porZap ? 'Prefiro mandar por e-mail' : 'Prefiro mandar pelo WhatsApp');
  };

  const mostrar = (r: Resposta) => {
    if (r.texto) falar(r.texto);
    if (r.estimativa) pendurar(cartaoEstimativa(r.estimativa));
    if (r.rascunho) cartaoRascunho(r.rascunho);
    sugerir(r.sugestoes);
  };

  const mandar = async (bruto: string) => {
    const texto = bruto.trim().slice(0, 2000);
    if (!texto || ocupado) return;
    ocupado = true;
    enviar.disabled = true;
    sugerir([]);
    pendurar(criar('div', 'm eu', texto));
    turnos.push({ role: 'user', content: texto });
    const parar = pensar();
    const r = await perguntar(turnos.slice(-19));
    parar();
    if (typeof r === 'number') {
      turnos.pop();
      falar(avisoDeFalha(r));
    } else {
      turnos.push({ role: 'assistant', content: JSON.stringify(r) });
      mostrar(r);
    }
    ocupado = false;
    enviar.disabled = false;
    caixa.focus({ preventScroll: true });
  };

  caixa.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' || ev.shiftKey || ev.isComposing) return;
    ev.preventDefault();
    entrada.requestSubmit();
  });
  caixa.addEventListener('input', () => {
    caixa.style.height = '48px';
    caixa.style.height = `${Math.min(140, caixa.scrollHeight + 2)}px`;
  });
  entrada.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const texto = caixa.value;
    caixa.value = '';
    caixa.style.height = '48px';
    mandar(texto);
  });

  falar('Oi! Sou o NoBuggy Assistant. Me conta o que você quer tirar do papel que eu te ajudo a entender o caminho, o prazo e quanto custa, mais ou menos.');
  sugerir(['Quero um tour 3D de um imóvel', 'Quero IA nos meus processos', 'Preciso de um site ou app', 'Quem é a NoBuggy?']);
  ultimoBot = null;
};

export const iniciarModo = () => {
  const modo = document.getElementById('modo');
  if (!modo) return;
  const partes = ['b-chat', 'b-email', 'chat', 'sobre-bot', 'f', 'lado-email'].map((id) => document.getElementById(id));
  const [bChat, bEmail, chat, sobre, form, lado] = partes;
  if (!(bChat && bEmail && chat && sobre && form && lado)) return;
  const trocar = (m: 'chat' | 'email') => {
    modo.dataset.modo = m;
    bChat.setAttribute('aria-pressed', String(m === 'chat'));
    bEmail.setAttribute('aria-pressed', String(m === 'email'));
    chat.hidden = m !== 'chat';
    sobre.hidden = m !== 'chat';
    form.hidden = m !== 'email';
    lado.hidden = m !== 'email';
  };
  bChat.onclick = () => trocar('chat');
  bEmail.onclick = () => trocar('email');
};
