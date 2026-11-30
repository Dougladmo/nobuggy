(() => {
  const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const brl = (n) => Math.round(n).toLocaleString("pt-BR");
  const minutos = (v) => {
    const t = Math.round(v), h = Math.floor(t / 60), m = t % 60;
    return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
  };
  const CASOS = [
    { cor: "orange", area: "Implantação de ERP", de: 480, para: 22, fmt: (v) => `${brl(v)} h`, rA: "Antes", rD: "Depois", sub: "de 3 meses para 1 na implantação do ERP", gN: "−95%", g: "de horas nas tarefas críticas", txt: "Agentes de IA assumiram as tarefas críticas da implantação do ERP. O que levava um trimestre passou a caber em um mês." },
    { cor: "violet", area: "Custo de IA · solução de ERP", de: 1100, para: 210, fmt: (v) => `US$ ${brl(v)}`, rA: "Antes", rD: "Depois", sub: "por mês numa etapa que roda 2.500 vezes", gN: "US$ 10,7 mil", g: "a menos por ano, só nessa etapa", txt: "Uma etapa de uma solução de ERP foi redesenhada para gastar menos com IA, sem perder qualidade." },
    { cor: "blue", area: "Leitura de documentos · ERP", de: 120, para: 25, fmt: minutos, rA: "Antes", rD: "Depois", sub: "por leitura, 4,8× mais rápido", gN: "1 h 35 min", g: "devolvidas a cada leitura", txt: "A leitura dos documentos com RAG foi refeita para reaproveitar o que já tinha sido processado, em vez de começar do zero a cada vez." },
    { cor: "orange", area: "Infraestrutura · startup", de: 11, para: 4, fmt: (v) => `R$ ${brl(v)} mil`, rA: "Antes, por mês", rD: "Depois, por mês", sub: "por mês na conta de nuvem, −64%", gN: "R$ 84 mil", g: "por ano de volta no caixa", txt: "A infraestrutura de uma startup foi reorganizada na nuvem: a conta caiu e o sistema continuou estável." },
    { cor: "pink", area: "Atendimento com agentes de IA", de: 0, para: 100, fmt: (v) => `${brl(v)} clientes`, rA: "Convertidos", rD: "Convertidos", sub: "de 500 contatos: 1 em cada 5 virou cliente", gN: "500 contatos", g: "atendidos sem ninguém digitando", txt: "Agentes de IA da NoBuggy atenderam 500 contatos no WhatsApp e no LinkedIn, a qualquer hora, sem fila." },
    { cor: "violet", area: "Manutenção e evolução · produto de IA", de: 0, para: 600, fmt: (v) => `R$ ${brl(v)} mil+`, rA: "Por ano", rD: "Por ano", sub: "economizados por ano, sem reescrever o sistema", gN: "R$ 50 mil+", g: "a menos por mês, sem mudar nada para quem usa", txt: "Manutenção e ajustes num software que já existia, com IA no centro do produto: cache de input nas chamadas de IA e melhorias nos fluxos." },
  ];
  const ENTRA = 0.16, CONTA = 0.68, SAI = 0.9;
  const cl = (v, a, b) => Math.min(b, Math.max(a, v));
  const suave = (t) => t * t * (3 - 2 * t);
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const cai = (c) => c.de > c.para;
  const $ = (id) => document.getElementById(id);

  const troca = (el, entrada, saida) => {
    const op = Math.min(entrada, saida);
    el.style.opacity = op;
    el.style.transform = `translateY(${entrada < 1 ? (1 - entrada) * 14 : (saida - 1) * 14}px)`;
  };

  const montar = (sec, i) => {
    const c = CASOS[i];
    sec.dataset.i = i;
    sec.querySelector(".rs-palco").style.setProperty("--c", `var(--${c.cor})`);
    $("rs-area").textContent = c.area;
    $("rs-chip").innerHTML = `<strong>${c.gN}</strong> ${c.g}`;
    $("rs-txt").textContent = c.txt;
    const fant = $("rs-fant");
    fant.style.width = cai(c) ? "100%" : "0";
    fant.style.opacity = cai(c) ? ".6" : "0";
  };

  const quadro = (sec) => {
    const r = sec.getBoundingClientRect(), total = r.height - innerHeight;
    if (r.top < innerHeight * 0.55) sec.classList.add("visto");
    const n = CASOS.length, s = cl(-r.top / total, 0, 0.9999) * (n + 1);
    const abre = reduz ? (s < 1 ? 1 : 0) : 1 - suave(cl((s - 0.55) / 0.4, 0, 1));
    const ab = $("rs-abre");
    ab.style.opacity = abre;
    ab.style.transform = `translateY(${(abre - 1) * 40}px)`;
    ab.style.visibility = abre > 0 ? "" : "hidden";
    sec.querySelector(".rs-palco").style.setProperty("--brilho", 1 - abre * 0.6);
    $("rs-prog").style.width = `${(s / (n + 1)) * 100}%`;
    $("rs-prog").parentElement.style.setProperty("--prog", 1 - suave(cl((s - n - 0.75) / 0.2, 0, 1)));
    const i = Math.max(0, Math.floor(s) - 1), u = s < 1 ? 0 : s - 1 - i, c = CASOS[i];
    if (sec.dataset.i !== String(i)) montar(sec, i);
    const t = reduz ? 1 : ease(cl((u - ENTRA) / (CONTA - ENTRA), 0, 1));
    const v = c.de + (c.para - c.de) * t, maior = Math.max(c.de, c.para);
    const rotulo = t > 0.98 ? c.sub : cai(c) ? (t < 0.02 ? c.rA : `${c.rA} → ${c.rD}`) : c.rD;
    $("rs-grande").innerHTML = `${c.fmt(v)}<small>${rotulo}</small>`;
    $("rs-barra").style.width = `${(v / maior) * 100}%`;
    const antes = s < 1 ? 0 : 1;
    const entra1 = reduz ? antes : suave(cl(u / 0.12, 0, 1)) * antes;
    const entra2 = reduz ? antes : suave(cl((u - 0.05) / 0.14, 0, 1)) * antes;
    const sai = reduz || i === n - 1 ? 1 : 1 - suave(cl((u - SAI) / (1 - SAI), 0, 1));
    $("rs-in").style.visibility = antes ? "" : "hidden";
    troca($("rs-troca"), entra1, sai);
    troca($("rs-troca2"), entra2, sai);
    $("rs-barra").style.opacity = Math.min(entra1, sai);
  };

  let pendente = false;
  const pedir = () => {
    if (pendente) return;
    pendente = true;
    requestAnimationFrame(() => {
      pendente = false;
      const sec = $("rs");
      if (sec) quadro(sec);
    });
  };
  addEventListener("scroll", pedir, { passive: true });
  addEventListener("resize", pedir);
  pedir();
})();
