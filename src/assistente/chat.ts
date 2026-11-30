import {
  Encerramento,
  FORA_DO_TEMA_POR_CONVERSA,
  PERGUNTAS_POR_CONVERSA,
  Resposta,
  type TurnoGuardado,
} from '../../api/_lib/formato';
import { itemDoCatalogo, type ItemDoCatalogo } from '../../api/_lib/catalogo';
import { carregarHistorico, linkDaConversa, novaSessao, sessaoSalva } from './sessao';
import './assistente.css';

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

export const perguntar = (turnos: TurnoGuardado[], sessao: string): Promise<Resposta | Encerramento | number> =>
  postar('/api/assistente', { turnos, sessao }).then(
    async (r) => {
      const corpo: unknown = await r.json().catch(() => null);
      if (!r.ok) {
        const fim = Encerramento.safeParse(corpo);
        return fim.success ? fim.data.erro : r.status;
      }
      const lido = Resposta.safeParse(corpo);
      return lido.success ? lido.data : 502;
    },
    () => 0,
  );

const FIM: Record<Encerramento, string> = {
  'fora-do-tema':
    'Por aqui eu só converso sobre projetos com a NoBuggy, então vou fechar esta conversa. Se tiver um projeto em mente, fale direto com a equipe.',
  'conversa-longa':
    'Esta conversa já rendeu bastante e chegou ao limite de mensagens. O melhor próximo passo é falar com a equipe, que continua daqui com você.',
};

const restantes = (turnos: TurnoGuardado[]) => PERGUNTAS_POR_CONVERSA - turnos.filter((t) => t.role === 'user').length;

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

const ROTULO = { imagem: 'Imagem', video: 'Vídeo', interativo: 'Exemplo interativo' };

const embutir = (item: ItemDoCatalogo) => {
  if (item.tipo === 'imagem') {
    const img = criar('img');
    img.src = item.url;
    img.alt = item.titulo;
    img.loading = 'lazy';
    return img;
  }
  if (item.tipo === 'video') {
    const video = criar('video');
    video.src = item.url;
    video.controls = true;
    video.preload = 'metadata';
    video.playsInline = true;
    return video;
  }
  const quadro = criar('iframe');
  quadro.src = item.url;
  quadro.title = item.titulo;
  quadro.loading = 'lazy';
  quadro.allow = 'fullscreen';
  return quadro;
};

const cartaoMidia = (item: ItemDoCatalogo, completo: boolean) => {
  const c = criar('div', 'cartao midia');
  c.append(criar('span', 'mono', `${ROTULO[item.tipo]} · ${item.titulo}`));
  if (completo) {
    c.append(embutir(item));
    return c;
  }
  const abrir = criar('a', 'btn', 'Ver na conversa completa');
  abrir.href = '/assistente';
  c.append(criar('p', 'nota', 'Aqui no cantinho fica pequeno. Na conversa completa você vê o exemplo inteiro.'), abrir);
  return c;
};

const lerTurno = (turno: TurnoGuardado) =>
  new Response(turno.content).json().then(
    (bruto: unknown) => {
      const lido = Resposta.safeParse(bruto);
      return lido.success ? lido.data : null;
    },
    () => null,
  );

const SAUDACAO = 'Oi! Sou o NoBuggy Assistant. Me conta o que você quer tirar do papel que eu te ajudo a entender o caminho, o prazo e quanto custa, mais ou menos.';
const PRIMEIRAS = ['Quero um tour 3D de um imóvel', 'Quero IA nos meus processos', 'Preciso de um site ou app', 'Quem é a NoBuggy?'];
const NO_CANTINHO = 6;

export const montarChat = (completo: boolean) => {
  const msgs = document.getElementById('msgs');
  const caixa = document.getElementById('texto');
  const entrada = document.getElementById('entrada');
  const enviar = document.getElementById('b-enviar');
  const molde = document.getElementById('t-av');
  if (!(msgs && caixa instanceof HTMLTextAreaElement && entrada instanceof HTMLFormElement)) return;
  if (!(enviar instanceof HTMLButtonElement && molde instanceof HTMLTemplateElement)) return;
  if (msgs.dataset.pronto) return;
  msgs.dataset.pronto = 'sim';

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

  const topo = document.querySelector('.chat-topo');
  if (topo && !completo) {
    const abrir = criar('a', 'abrir-cheia', 'Conversa completa');
    abrir.href = '/assistente';
    topo.append(abrir);
  }

  let turnos: TurnoGuardado[] = [];
  let sessao = '';
  let ocupado = true;
  let ultimoBot: Element | null = null;
  let faltas = 0;
  const dica = document.querySelector('.dica-envio');
  const dicaPadrao = dica?.textContent ?? '';
  const contar = () => {
    const sobram = restantes(turnos);
    if (dica) dica.textContent = sobram <= 5 ? `Faltam ${Math.max(0, sobram)} mensagens nesta conversa` : dicaPadrao;
  };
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

  const cartaoRascunho = (r: Rascunho, antigo: boolean) => {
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
    if (antigo) return travar('Rascunho de antes nesta conversa');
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

  const mostrar = (r: Resposta, antigo = false) => {
    if (r.fora_do_tema) faltas += 1;
    if (r.texto) falar(r.texto);
    if (r.estimativa) pendurar(cartaoEstimativa(r.estimativa));
    r.midia.forEach((id) => {
      const item = itemDoCatalogo(id);
      if (item) pendurar(cartaoMidia(item, completo));
    });
    if (r.rascunho) cartaoRascunho(r.rascunho, antigo);
    if (antigo) return;
    sugerir(r.sugestoes);
    if (r.fora_do_tema && faltas === FORA_DO_TEMA_POR_CONVERSA - 1)
      pendurar(criar('p', 'nota aviso', 'Mais uma mensagem fora do assunto e esta conversa se encerra.'));
  };

  const encerrar = (motivo: Encerramento) => {
    falar(FIM[motivo]);
    const c = criar('div', 'cartao contato-fim');
    const zap = criar('a', 'btn pri', 'Falar no WhatsApp');
    zap.href = linkZap('Oi! Vim do assistente do site e quero conversar sobre um projeto.');
    zap.target = '_blank';
    zap.rel = 'noopener';
    const email = criar('a', 'btn', 'Mandar e-mail');
    email.href = 'mailto:contato@nobuggy.com.br';
    const acoes = criar('div', 'acoes');
    acoes.append(zap, email);
    c.append(criar('span', 'mono', 'Fale com a equipe'), acoes);
    pendurar(c);
    caixa.disabled = true;
    caixa.placeholder = motivo === 'conversa-longa' ? 'Conversa encerrada. Comece uma nova ou fale com a equipe.' : 'Conversa encerrada.';
  };

  const liberar = () => {
    ocupado = false;
    enviar.disabled = false;
  };

  const saudar = () => {
    falar(SAUDACAO);
    sugerir(PRIMEIRAS);
    ultimoBot = null;
  };

  const repetir = async (historico: TurnoGuardado[]) => {
    const visiveis = completo ? historico : historico.slice(-NO_CANTINHO);
    if (visiveis.length < historico.length) pendurar(criar('p', 'nota antes', 'Mensagens anteriores na conversa completa.'));
    const lidas = await Promise.all(visiveis.map((t) => (t.role === 'assistant' ? lerTurno(t) : Promise.resolve(null))));
    visiveis.forEach((t, i) => {
      const r = lidas[i];
      if (t.role === 'user') return pendurar(criar('div', 'm eu', t.content));
      if (r) mostrar(r, true);
    });
    const ultima = lidas[lidas.length - 1];
    if (ultima) sugerir(ultima.sugestoes);
  };

  const mandar = async (bruto: string) => {
    const texto = bruto.trim().slice(0, 2000);
    if (!texto || ocupado) return;
    ocupado = true;
    enviar.disabled = true;
    sugerir([]);
    pendurar(criar('div', 'm eu', texto));
    turnos.push({ role: 'user', content: texto });
    if (!sessao) sessao = await novaSessao();
    const parar = pensar();
    const r = await perguntar(turnos.slice(-19), sessao);
    parar();
    if (typeof r === 'string') {
      turnos.pop();
      encerrar(r);
      return;
    }
    if (typeof r === 'number') {
      turnos.pop();
      falar(avisoDeFalha(r));
    } else {
      turnos.push({ role: 'assistant', content: JSON.stringify(r) });
      mostrar(r);
    }
    contar();
    liberar();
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

  const nova = document.getElementById('b-nova');
  const copiar = document.getElementById('b-link');
  if (nova) {
    nova.onclick = async () => {
      if (ocupado && !caixa.disabled) return;
      sessao = await novaSessao();
      turnos = [];
      faltas = 0;
      caixa.disabled = false;
      caixa.placeholder = 'Escreva aqui, do jeito que você falaria...';
      contar();
      liberar();
      msgs.replaceChildren();
      history.replaceState(null, '', '/assistente');
      saudar();
    };
  }
  if (copiar) {
    copiar.onclick = () => {
      if (!turnos.length) return falar('Assim que a gente conversar, eu te dou o link desta conversa para você voltar depois.');
      navigator.clipboard.writeText(linkDaConversa(sessao)).then(
        () => (copiar.textContent = 'Link copiado'),
        () => falar(`Guarde este link para voltar à conversa: ${linkDaConversa(sessao)}`),
      );
    };
  }

  enviar.disabled = true;
  sessaoSalva()
    .then(async (salva) => {
      sessao = salva;
      const historico = salva ? await carregarHistorico(salva) : [];
      turnos = historico;
      contar();
      if (historico.length) return repetir(historico);
      saudar();
    })
    .then(liberar);
};

const SO_MENSAGEM = 'Mande uma mensagem direto para a equipe. A gente responde em até um dia útil.';

export const iniciarModo = (ligado: boolean) => {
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
  if (ligado) return;
  trocar('email');
  modo.hidden = true;
  const lede = modo.parentElement?.querySelector('.lede');
  if (lede) lede.textContent = SO_MENSAGEM;
};
