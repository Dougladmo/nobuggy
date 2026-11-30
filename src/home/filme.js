(() => {
  const film = document.getElementById("film");
  if (!film) return;
  const stage = film.querySelector(".stage"), layers = [...film.querySelectorAll(".cena")], caps = [...film.querySelectorAll(".cap")], btns = [...film.querySelectorAll("[data-go]")], hud = document.getElementById("hud"), capaCv = film.querySelector(".capa");
  const CENAS = [
    { id: "01-abertura", nome: "Abertura", peso: 2.1, linger: 0.12, quieto: 0.62, sai: 0.8, foco: "68%" },
    { id: "02-agentes", nome: "IA", peso: 3.0, linger: 0.06, quieto: 0.66, sai: 0.8, foco: "30%" },
    { id: "03-imoveis", nome: "Imóveis", peso: 6.6, vai: 0.18, linger: 0.06, quieto: 0.74, sai: 0.8, foco: "66%" },
    { id: "04-sistemas", nome: "Sistemas", peso: 3.6, linger: 0.06, quieto: 0.7, sai: 0.8, foco: "64%" },
    { id: "05-equipe", nome: "Equipe", peso: 2.5, linger: 0.06, quieto: 0.56, sai: 0.8, foco: "33%" },
    { id: "06-convite", nome: "Convite", peso: 2.0, linger: 0.34, quieto: 0.7, foco: "68%" },
  ];
  const N = CENAS.length, FADE = 0.4;
  let soma = 0;
  CENAS.forEach((c) => { c.ini = soma; soma += c.peso; c.fim = soma; });
  const TOTAL = soma;
  film.style.setProperty("--total", TOTAL);
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (v) => { v = cl(v); return v * v * (3 - 2 * v); }, lerp = (a, b, k) => a + (b - a) * k, fr = (v) => v - Math.floor(v), TAU = Math.PI * 2;
  const pad = (n) => String(n).padStart(2, "0");
  const QUIETO = NB.still, MOB = matchMedia("(hover:none) and (pointer:coarse)").matches || innerWidth <= 860, LIMIAR = MOB ? 0.02 : 0.008;
  const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const COR = [[61, 99, 240], [122, 53, 232], [234, 44, 132], [247, 122, 63]], HEX = ["#3d63f0", "#7a35e8", "#ea2c84", "#f77a3f"];
  const PAL = Array.from({ length: 24 }, (_, i) => NB.mix(i / 23)), PALC = PAL.map((s) => s.match(/\d+/g).map(Number));
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${cl(a)})`;
  const mixc = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const R0 = rng(7), P = Array.from({ length: 900 }, (_, i) => ({ q: i % 4, a: R0(), b: R0(), c: R0(), d: R0() }));
  let W = 0, H = 0, D = 1, NP = 760, mob = false;
  const telas = layers.map((l) => { const cv = l.querySelector("canvas"); return { cv, c: cv.getContext("2d"), w: 0, h: 0 }; });
  const capa = { cv: capaCv, c: capaCv.getContext("2d"), w: 0, h: 0 };
  let MARCA = null, REDE = null, MAQ = null;
  const medir = () => {
    const b = stage.getBoundingClientRect();
    W = b.width; H = b.height; D = Math.min(devicePixelRatio || 1, 1.5);
    mob = W <= 860; NP = mob ? 420 : 760; MARCA = null; REDE = null; MAQ = null;
  };
  const preparar = (t) => {
    if (t.w !== W || t.h !== H) { t.cv.width = Math.round(W * D); t.cv.height = Math.round(H * D); t.w = W; t.h = H; }
    t.c.setTransform(D, 0, 0, D, 0, 0);
    return t.c;
  };
  const liberar = (t) => { if (t.w) { t.cv.width = t.cv.height = 1; t.w = t.h = 0; } };
  const fundo = (c) => { c.globalAlpha = 1; c.fillStyle = "#07060b"; c.fillRect(0, 0, W, H); };
  const vinheta = (c, f = 0.6) => {
    const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.62);
    g.addColorStop(0, "rgba(7,6,11,0)"); g.addColorStop(1, `rgba(7,6,11,${f})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  };
  const brilho = (c, x, y, r, cor, a) => {
    if (a <= 0 || r <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(cor, a)); g.addColorStop(1, rgba(cor, 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); else c.rect(x, y, w, h); };
  let mx = 0.72, my = 0.48, tmx = 0.72, tmy = 0.48, ultPon = -1e9;

  const campo = (c, u, t, o = {}) => {
    fundo(c);
    const dim = (o.dim === undefined ? 1 : o.dim) * (1 - 0.66 * ss((u - 0.06) / 0.5));
    if (dim > 0.01) {
      const cell = o.cell || (mob ? 8 : Math.max(7, Math.round(Math.max(W, H) / 180)));
      const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell), bk = PAL.map(() => []), r = W / Math.max(H, 1);
      const e = ss(u), z = 1 + e * 0.55, fx = mob ? 0.5 : 0.68, fy = mob ? 0.3 : 0.5;
      const ax = fx + 0.1 * Math.sin(t * 0.31), ay = fy + 0.15 + 0.06 * Math.cos(t * 0.27), bx = fx - 0.12 + 0.08 * Math.cos(t * 0.23), by = fy - 0.16 + 0.07 * Math.sin(t * 0.37);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const nx = ((i + 0.5) / cols - fx) / z + fx, ny = ((j + 0.5) / rows - fy) / z + fy;
        const m = mob ? cl(1.12 - ny * 1.3) : ss((nx - 0.14) / 0.52);
        if (m <= 0) continue;
        const g1 = Math.exp(-((((nx - ax) * r) ** 2) / 0.1 + ((ny - ay) ** 2) / 0.12));
        const g2 = Math.exp(-((((nx - bx) * r) ** 2) / 0.08 + ((ny - by) ** 2) / 0.1));
        const dp = Math.exp(-((((nx - mx) * r) ** 2) + (ny - my) ** 2) / 0.03);
        const v = (0.66 * g1 + 0.74 * g2 + 0.55 * dp + 0.15 * Math.sin(nx * 8 + ny * 4 - t * 0.9) + 0.08 * Math.sin(ny * 13 + t * 0.7 + nx * 3)) * m * dim;
        if (v * 64 <= NB.B[(j & 7) * 8 + (i & 7)] + 0.5) continue;
        bk[(cl(nx * 0.6 + ny * 0.24 + 0.08 * Math.sin(t * 0.2 + ny * 3) - 0.06) * 23) | 0].push(i, j);
      }
      bk.forEach((b, k) => { if (!b.length) return; c.fillStyle = PAL[k]; for (let n = 0; n < b.length; n += 2) c.fillRect(b[n] * cell, b[n + 1] * cell, cell - 1.5, cell - 1.5); });
    }
    if (o.leve) return;
    vinheta(c, 0.5);
    const fim = ss((u - 0.72) / 0.28);
    if (fim > 0) { c.fillStyle = `rgba(7,6,11,${fim * 0.85})`; c.fillRect(0, 0, W, H); }
  };

  const marca = () => {
    if (MARCA) return MARCA;
    const ww = mob ? Math.min(W * 0.72, H * 0.42) : Math.min(W * 0.36, H * 0.6, 620), cols = mob ? 88 : 128, gc = ww / cols, f = "Comfortaa, Manrope, sans-serif";
    const oc = document.createElement("canvas"), x = oc.getContext("2d");
    x.font = `700 100px ${f}`;
    const mw = x.measureText("NoBuggy").width, fs = (100 * cols) / mw, ps = Math.round(cols * (mob ? 0.36 : 0.34)), q = (ps * 6) / 13, gp = q / 6, th = Math.ceil(fs * 1.25), ve = Math.round(fs * 0.35);
    oc.width = cols; oc.height = ps + ve + th;
    const px0 = (cols - ps) / 2;
    for (let k = 0; k < 4; k++) { x.fillStyle = HEX[k]; peca(x, k, px0 + QX[k] * (q + gp), QY[k] * (q + gp), q, 1); }
    x.font = `700 ${fs}px ${f}`; x.textBaseline = "middle"; x.fillStyle = "#fff"; x.fillText("NoBuggy", 0, ps + ve + th / 2);
    const px = x.getImageData(0, 0, oc.width, oc.height).data, R = rng(3), cx = mob ? W * 0.5 : W * 0.68, cy = mob ? H * 0.31 : H * 0.5, cells = [];
    for (let j = 0; j < oc.height; j++) for (let i = 0; i < oc.width; i++) {
      const o4 = (j * oc.width + i) * 4;
      if (px[o4 + 3] <= 120) continue;
      const tx = cx - ww / 2 + (i + 0.5) * gc, ty = cy + (j + 0.5 - oc.height / 2) * gc, ang = R() * TAU, raio = (0.2 + R()) * Math.max(W, H) * 0.3;
      const branco = px[o4] > 200 && px[o4 + 1] > 200 && px[o4 + 2] > 200;
      const pk = branco ? -1 : COR.reduce((b, cr, n) => (Math.abs(cr[0] - px[o4]) + Math.abs(cr[1] - px[o4 + 1]) + Math.abs(cr[2] - px[o4 + 2]) < Math.abs(COR[b][0] - px[o4]) + Math.abs(COR[b][1] - px[o4 + 1]) + Math.abs(COR[b][2] - px[o4 + 2]) ? n : b), 0);
      cells.push({ tx, ty, sx: tx + Math.cos(ang) * raio, sy: ty + Math.sin(ang) * raio * 0.6, o: 0.55 * R() + 0.45 * (i / cols), h: cl((i / cols) * 0.92 + (j / oc.height) * 0.08), k: pk, pi: -1 });
    }
    for (let i = 0; i < NP && cells.length; i++) cells[Math.floor(((i + 0.5) * cells.length) / NP)].pi = i;
    MARCA = { cells, gc, cx, cy, ww, hh: oc.height * gc };
    return MARCA;
  };
  const solto = (i) => {
    const m = marca(), n = m.cells.length;
    if (!n) return [m.cx, m.cy];
    const e = m.cells[Math.floor(((i + 0.5) * n) / NP)], p = P[i], fx = (e.tx - (m.cx - m.ww / 2)) / m.ww, fy = (e.ty - m.cy) / Math.max(m.hh, 1);
    return mob
      ? [W * (0.08 + 0.84 * fx) + (p.a - 0.5) * m.gc * 14, H * (0.31 + fy * 0.62) + (p.b - 0.5) * m.gc * 14]
      : [W * (0.1 + 0.42 * fx) + (p.a - 0.5) * m.gc * 18, H * (0.5 + fy * 0.75) + (p.b - 0.5) * m.gc * 18];
  };
  const letreiro = (c, u, t, al) => {
    if (al <= 0) return;
    const m = marca(), dz = ss((u - 0.8) / 0.2), gs = m.gc - Math.max(1, m.gc * 0.16), forma = ss((u - 0.2) / 0.4) * (1 - dz);
    if (forma > 0) {
      const g = c.createRadialGradient(m.cx, m.cy, 0, m.cx, m.cy, m.ww * 0.62);
      g.addColorStop(0, `rgba(7,6,11,${0.78 * forma * al})`); g.addColorStop(0.7, `rgba(7,6,11,${0.5 * forma * al})`); g.addColorStop(1, "rgba(7,6,11,0)");
      c.save(); c.translate(m.cx, m.cy); c.scale(1, Math.min(1, (m.hh / m.ww) * 1.15)); c.translate(-m.cx, -m.cy); c.fillStyle = g; c.fillRect(m.cx - m.ww, m.cy - m.ww, m.ww * 2, m.ww * 2); c.restore();
      c.save(); c.globalCompositeOperation = "lighter";
      brilho(c, m.cx, m.cy, m.ww * 0.7, COR[1], 0.18 * forma * al);
      c.restore();
    }
    for (let n = 0; n < m.cells.length; n++) {
      const e = m.cells[n], k = ss((u - 0.08 - e.o * 0.34) / 0.26);
      if (k <= 0) continue;
      let x = lerp(e.sx, e.tx, k), y = lerp(e.sy, e.ty, k), s = lerp(2, gs, k), a = k * al * (0.8 + 0.2 * Math.sin(t * 1.6 - e.tx * 0.012 + e.ty * 0.006)), cor = e.k >= 0 ? COR[e.k] : PALC[(e.h * 23) | 0];
      if (dz > 0) {
        if (e.pi < 0) a *= 1 - dz;
        else { const L = solto(e.pi); x = lerp(x, L[0], dz); y = lerp(y, L[1], dz); s = lerp(s, 2.6, dz); cor = mixc(cor, COR[P[e.pi].q], dz); }
      }
      if (a <= 0.01) continue;
      c.fillStyle = rgba(cor, a);
      c.fillRect(x - s / 2, y - s / 2, s, s);
    }
  };
  const po = (c, t) => {
    const n = mob ? 34 : 64;
    for (let i = 0; i < n; i++) {
      const p = P[899 - i], x = fr(p.a + t * 0.006 * (p.b - 0.5)) * W, y = fr(p.c - t * 0.012 * (0.4 + p.d)) * H, s = 1.2 + p.b * 2.2;
      c.fillStyle = rgba(COR[i % 4], 0.12 + 0.14 * (0.5 + 0.5 * Math.sin(t * (0.6 + p.d) + i)));
      c.fillRect(x, y, s, s);
    }
  };

  const rede = () => {
    if (REDE) return REDE;
    const x0 = mob ? W * 0.12 : W * 0.1, x1 = mob ? W * 0.88 : W * 0.56, y0 = mob ? H * 0.15 : H * 0.22, y1 = mob ? H * 0.49 : H * 0.82, sp = mob ? 5 : 8;
    const X = (f) => lerp(x0, x1, f), Y = (f) => lerp(y0, y1, f), nos = [], pix = [], arestas = [];
    [0.08, 0.29, 0.5, 0.71, 0.92].forEach((f) => nos.push({ x: X(0), y: Y(f), g: 3, q: -1 }));
    [0.12, 0.37, 0.63, 0.88].forEach((f, q) => nos.push({ x: X(0.5), y: Y(f), g: 6, q }));
    [0.2, 0.5, 0.8].forEach((f, k) => nos.push({ x: X(1), y: Y(f), g: 4, q: -2, k }));
    for (let k = 0; k < 5; k++) [k % 4, (k + 1) % 4].forEach((a) => arestas.push({ a: nos[k], b: nos[5 + a], q: a }));
    for (let a = 0; a < 4; a++) [a % 3, (a + 1) % 3].forEach((o) => arestas.push({ a: nos[5 + a], b: nos[9 + o], q: a }));
    nos.forEach((n) => { for (let j = 0; j < n.g; j++) for (let i = 0; i < n.g; i++) pix.push({ n, i, j, x: n.x + (i - (n.g - 1) / 2) * sp, y: n.y + (j - (n.g - 1) / 2) * sp, ord: (j * n.g + i) / (n.g * n.g) }); });
    REDE = { nos, arestas, pix, sp, x0, x1, y0, y1 };
    return REDE;
  };
  const bz = (e, s) => {
    const ax = e.a.x, ay = e.a.y, bx = e.b.x, by = e.b.y, dx = (bx - ax) * 0.5, m = 1 - s;
    return [m * m * m * ax + 3 * m * m * s * (ax + dx) + 3 * m * s * s * (bx - dx) + s * s * s * bx, m * m * m * ay + 3 * m * m * s * ay + 3 * m * s * s * by + s * s * s * by];
  };
  const pacote = (i, u, t, R, atraso = 0) => {
    const e = R.arestas[i % R.arestas.length];
    return bz(e, fr(P[i].a + (t - atraso) * (0.05 + 0.1 * u) * (0.6 + P[i].b * 0.8)));
  };

  const INI3 = [0, 0.16, 0.32, 0.48];
  const quadro = (k, u) => {
    const pw = mob ? W * 0.6 : Math.min(W * 0.3, 470), gap = mob ? W * 0.8 : pw * 1.18;
    const dims = [[pw, pw * 0.66], [pw * 0.46, pw * 0.88], [pw, pw * 0.66], [pw * 1.12, pw * 1.0]];
    const x0 = mob ? W * 0.5 : W * 0.64, y0 = mob ? H * 0.31 : H * 0.5;
    let pan = 0;
    for (let m = 0; m < 3; m++) pan += ss((u - (0.14 + m * 0.16)) / 0.11);
    const d = k - pan, ad = Math.abs(d);
    const cx = x0 + d * gap, borda = mob ? 1 : ss((cx - W * 0.4) / (W * 0.12));
    const foco = k === 3 ? 1 + 0.14 * ss(1 - ad) : 1;
    return { cx, cy: y0 + ad * pw * 0.06, sc: (1 - Math.min(ad, 1.6) * 0.2) * foco, sk: -d * 0.16, w: dims[k][0], h: dims[k][1], al: (1 - ss((ad - 0.3) / 0.8) * 0.86) * borda, d: ad, pan, gap, pw };
  };
  const contorno = (i) => {
    const k = i % 4, Q = quadro(k, 0), w = Q.w, h = Q.h, a = P[i].a * 2 * (w + h);
    let lx, ly;
    if (a < w) { lx = -w / 2 + a; ly = -h / 2; }
    else if (a < w + h) { lx = w / 2; ly = -h / 2 + a - w; }
    else if (a < 2 * w + h) { lx = w / 2 - (a - w - h); ly = h / 2; }
    else { lx = -w / 2; ly = h / 2 - (a - 2 * w - h); }
    return [Q.cx + Q.sc * lx, Q.cy + Q.sc * (Q.sk * lx + ly)];
  };
  const trilho = () => mob
    ? { x0: W * 0.12, x1: W * 0.88, cy: H * 0.3, g0: H * 0.05, A: H * 0.07, sq: 22 }
    : { x0: W * 0.09, x1: W * 0.57, cy: H * 0.5, g0: H * 0.085, A: H * 0.13, sq: 34 };
  const T4 = (k) => { const R = trilho(); return { x: R.x0, y: R.cy + (k - 1.5) * R.g0, s: R.sq }; };
  const ponto4 = (k, p, t, R) => {
    const env = ss(p / 0.22) * (1 - ss((p - 0.8) / 0.2));
    return [lerp(R.x0, R.x1, p), R.cy + (k - 1.5) * R.g0 * (1 - env) + Math.sin(p * TAU * 1.5 + (k * TAU) / 4 + t * 0.35) * R.A * env];
  };
  const sim = () => {
    const S = mob ? Math.min(W * 0.46, H * 0.25) : Math.min(W * 0.24, H * 0.4), gap = S / 13, q = (S - gap) / 2;
    return { S, gap, q, sx: mob ? W * 0.5 : W * 0.68, sy: mob ? H * 0.29 : H * 0.5 };
  };
  const QX = [0, 1, 0, 1], QY = [0, 0, 1, 1], CAT = [[0, 0, 14, 10], [16, 0, 10, 14], [0, 12, 10, 14], [12, 16, 14, 10]];
  const peca = (c, k, x, y, s, f) => { const u = s / 12, [a, b, w, h] = CAT[k]; c.fillRect(x + (a - QX[k] * 14) * u * f, y + (b - QY[k] * 14) * u * f, s + (w - 12) * u * f, s + (h - 12) * u * f); };
  const S5 = (k) => { const m = sim(); return { x: m.sx - m.S / 2 + QX[k] * (m.q + m.gap) + m.q / 2, y: m.sy - m.S / 2 + QY[k] * (m.q + m.gap) + m.q / 2, s: m.q }; };

  const grade = (c, t, al, dx = 0) => {
    const g = mob ? 22 : 30, ox = fr((t * 4 + dx) / g) * g;
    c.fillStyle = `rgba(165,157,182,${0.09 * al})`;
    for (let y = g / 2; y < H; y += g) for (let x = -ox; x < W; x += g) c.fillRect(x, y, 1.2, 1.2);
  };
  const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';
  const ROBO = ["XXXXXX", "XEXXEX", "XEXXEX", "XXXXXX", "XXMMXX", "XXXXXX"], LLM = ["claude", "openai", "gemini", "hermes"];
  const FONTES = ["E-mail", "Planilha", "ERP", "CRM", "WhatsApp"], SAIDAS = ["Resposta", "Relatório", "Ação no sistema"];
  const CAMINHOS = {};
  const logo = (c, nome, x, y, s) => {
    const L = NB.logos && NB.logos[nome];
    if (!L) return;
    if (!CAMINHOS[nome]) CAMINHOS[nome] = L.d.map((d) => new Path2D(d));
    c.save(); c.translate(x, y); c.scale(s / 24, s / 24);
    CAMINHOS[nome].forEach((p) => c.fill(p, "evenodd"));
    c.restore();
  };
  const escrever = (c, s, x, y, tam, cor, al = "center", peso = 500) => { c.font = `${peso} ${tam}px ${MONO}`; c.textAlign = al; c.textBaseline = "middle"; c.fillStyle = cor; c.fillText(s, x, y); };
  const selo = (c, nome, s, x, y, tam, a) => {
    const L = NB.logos && NB.logos[nome], ls = tam * 1.35, gap = tam * 0.55;
    c.font = `500 ${tam}px ${MONO}`;
    const tw = c.measureText(s).width, x0 = x - (ls + gap + tw) / 2;
    c.fillStyle = `rgba(244,241,248,${a})`;
    if (L) logo(c, nome, x0, y - ls / 2, ls);
    escrever(c, s, x0 + ls + gap, y, tam, `rgba(244,241,248,${a * 0.86})`, "left");
    return ls + gap + tw;
  };
  const agentes = (c, u, t) => {
    fundo(c);
    const R = rede(), E = ss((u - 0.1) / 0.3), kz0 = ss((u - 0.8) / 0.2), A = ss((u - 0.22) / 0.2) * (1 - kz0), lit = ss((u - 0.3) / 0.45), tx = ss((u - 0.3) / 0.16) * (1 - kz0);
    const meio = R.sp * 3, tam = mob ? 8.5 : 11;
    grade(c, t, ss(u / 0.3) * (1 - kz0 * 0.6));
    if (E > 0 && kz0 < 1) {
      c.lineWidth = 1;
      R.arestas.forEach((e) => {
        c.strokeStyle = rgba(COR[e.q], 0.26 * (1 - kz0));
        c.beginPath();
        for (let n = 0; n <= 28; n++) { const p = bz(e, (n / 28) * E); n ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
        c.stroke();
      });
    }
    if (A > 0) {
      c.save(); c.globalCompositeOperation = "lighter";
      R.nos.forEach((n) => { if (n.q >= 0) brilho(c, n.x, n.y, R.sp * 8, COR[n.q], 0.2 * A * (0.75 + 0.25 * Math.sin(t * 2.2 + n.q))); });
      c.restore();
      c.lineWidth = 1.2;
      R.nos.forEach((n) => {
        if (n.q < 0) return;
        const topo = n.y - meio - R.sp * 0.7, ponta = topo - R.sp * 1.5;
        c.strokeStyle = rgba(COR[n.q], 0.55 * A);
        rr(c, n.x - meio - R.sp * 0.7, topo, (meio + R.sp * 0.7) * 2, (meio + R.sp * 0.7) * 2, R.sp * 0.9); c.stroke();
        c.beginPath(); c.moveTo(n.x, topo); c.lineTo(n.x, ponta); c.stroke();
        c.fillStyle = rgba(COR[n.q], A * (0.6 + 0.4 * Math.sin(t * 4 + n.q * 1.3)));
        c.beginPath(); c.arc(n.x, ponta, R.sp * 0.42, 0, TAU); c.fill();
      });
    }
    const PX = R.pix.length;
    for (let i = 0; i < NP; i++) {
      const p = P[i], k = ss((u - p.c * 0.16) / 0.26), kz = ss((u - 0.8 - p.d * 0.08) / 0.12), L = solto(i);
      let T, s, cor, a = 1;
      if (i < PX) {
        const q = R.pix[i];
        T = [q.x, q.y]; s = R.sp - 1.5;
        if (q.n.q >= 0) {
          const parte = ROBO[q.j][q.i], pisca = fr(t * 0.29 + q.n.q * 0.23) < 0.035;
          cor = COR[q.n.q]; a = 0.82 + 0.18 * Math.sin(t * 2 + q.n.q);
          if (parte === "E" && !pisca) { cor = [248, 246, 252]; a = 1; }
          if (parte === "M") { cor = [248, 246, 252]; a = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 7 + q.n.q * 2)) * A; }
        }
        else if (q.n.q === -1) { cor = [176, 168, 196]; a = 0.75; }
        else { const on = q.ord < lit; cor = on ? PALC[(((q.n.k + q.ord) / 3) * 23) | 0] : [64, 58, 84]; a = on ? 1 : 0.7; }
      } else {
        T = pacote(i, u, t, R); s = 2.8; cor = COR[R.arestas[i % R.arestas.length].q];
        if (k >= 1 && kz <= 0) {
          [0.5, 0.28].forEach((ra, n) => { const q = pacote(i, u, t, R, 0.12 * (n + 1)); c.fillStyle = rgba(cor, ra); c.fillRect(q[0] - 1, q[1] - 1, 2, 2); });
        }
      }
      let x = lerp(L[0], T[0], k), y = lerp(L[1], T[1], k);
      cor = mixc(COR[p.q], cor, k); s = lerp(2.6, s, k);
      if (kz > 0) { const C = pj(vista(0, 0), ...parede(i)); x = lerp(x, C[0], kz); y = lerp(y, C[1], kz); s = lerp(s, 2.2, kz); cor = mixc(cor, [150, 180, 255], kz); a = lerp(a, 1, kz); }
      c.fillStyle = rgba(cor, a);
      c.fillRect(x - s / 2, y - s / 2, s, s);
    }
    if (tx > 0) {
      R.nos.forEach((n, m) => {
        if (n.q === -1) escrever(c, FONTES[m], n.x, n.y + R.sp * 2.9, tam, `rgba(196,189,214,${tx})`);
        if (n.q === -2) escrever(c, SAIDAS[n.k], n.x, n.y + R.sp * 3.6, tam, `rgba(196,189,214,${tx})`);
        if (n.q >= 0) selo(c, LLM[n.q], NB.logos ? NB.logos[LLM[n.q]].nome : "", n.x, n.y + meio + R.sp * 0.7 + tam * 1.5, tam, tx);
      });
    }
    vinheta(c, 0.45);
  };

  const MADEIRA = [201, 164, 114], MADEIRA2 = [185, 143, 98], MARMORE = [241, 239, 236], PORC = [168, 168, 166], PAREDE = [236, 232, 226], BRANCO = [247, 245, 241], BRANCO2 = [226, 222, 216];
  const ESCURO = [66, 62, 72], INOX = [196, 199, 204], VIDRO = [170, 205, 225], FERRUGEM = [196, 98, 62], TAPETE = [126, 126, 134], VERDE = [92, 148, 102], AZUL = [150, 180, 255];
  const PAREDES = [[0, 0, 6.5, 0, 1], [6.5, 0, 6.5, 1, 1], [6.5, 2.4, 6.5, 3.2, 1], [2.76, 0, 2.76, 1.3, 1], [1.05, 0, 1.05, 1.3, 1], [0, 1.3, 1.16, 1.3, 1], [1.9, 1.3, 2.76, 1.3, 1], [0, 0, 0, 1.53, 0.3], [0, 2.37, 0, 3.2, 0.3], [0, 3.2, 6.5, 3.2, 0.3], [6.62, 0, 7.57, 0, 0.32], [7.57, 0, 7.57, 3.2, 0.32], [6.62, 3.2, 7.57, 3.2, 0.32]];
  const PISOS = [
    { x: 0, z: 0, w: 2.76, d: 1.3, cor: MARMORE, nome: "Banho", m2: "3,6 m²" },
    { x: 2.76, z: 0, w: 0.84, d: 1.3, cor: MADEIRA },
    { x: 0, z: 1.3, w: 3.6, d: 1.9, cor: MADEIRA, nome: "Cozinha e estar", m2: "6,8 m²" },
    { x: 3.6, z: 0, w: 2.9, d: 3.2, cor: MADEIRA, nome: "Quarto", m2: "9,3 m²" },
    { x: 6.62, z: 0, w: 0.95, d: 3.2, cor: PORC, nome: "Sacada", m2: "3,0 m²" },
  ];
  const MOVEIS = [
    [4.0, 0.55, 2.3, 1.8, 0.02, TAPETE], [0.1, 0.1, 0.9, 1.1, 0.05, VIDRO],
    [1.4, 0, 0.9, 0.45, 0.85, ESCURO], [1.9, 0.6, 0.4, 0.6, 0.42, BRANCO], [2.88, 0, 0.62, 1.42, 1.1, MADEIRA2],
    [0.08, 2.56, 0.66, 0.62, 1.1, INOX], [0.87, 2.6, 2.63, 0.6, 0.9, BRANCO2],
    [4.33, 0, 1.6, 2.0, 0.42, BRANCO], [4.33, 0.78, 1.6, 1.22, 0.47, FERRUGEM], [4.45, 0.1, 0.62, 0.4, 0.54, BRANCO], [5.19, 0.1, 0.62, 0.4, 0.54, BRANCO],
    [3.8, 0.05, 0.45, 0.4, 0.5, MADEIRA2], [6.0, 0.05, 0.45, 0.4, 0.5, MADEIRA2],
    [4.25, 2.52, 0.46, 0.46, 0.45, ESCURO], [3.6, 2.7, 2.9, 0.5, 0.75, MADEIRA],
    [6.72, 0.1, 0.8, 0.75, 0.45, FERRUGEM], [7.05, 2.55, 0.38, 0.38, 0.62, VERDE],
  ].map(([x, z, w, d, h, cor], n) => ({ x, z, w, d, h, cor, n }));
  const CAIXAS_PAREDE = PAREDES.map(([x1, z1, x2, z2, h]) => ({ x: Math.min(x1, x2) - 0.06, z: Math.min(z1, z2) - 0.06, w: Math.abs(x2 - x1) + 0.12, d: Math.abs(z2 - z1) + 0.12, h: h * 1.15, cor: PAREDE, n: 0 }));
  const vista = (u, t) => {
    const tilt = ss((u - 0.3) / 0.28), e = lerp(Math.PI / 2, 0.98, tilt), th = lerp(0, -0.361, tilt);
    const S = mob ? (W * 0.84) / 7.8 : Math.min(W * 0.5, H * 1.05) / 7.8;
    return { S, tilt, ce: Math.cos(th), se: Math.sin(th), sp: Math.sin(e), cp: Math.cos(e), cx: mob ? W * 0.5 : W * 0.67, cy: (mob ? H * 0.29 : H * 0.48) + tilt * S * 0.45 };
  };
  const pj = (V, X, Y, Z) => {
    const xc = X - 3.785, zc = Z - 1.6, xr = xc * V.ce - zc * V.se, zr = xc * V.se + zc * V.ce;
    return [V.cx + xr * V.S, V.cy + (zr * V.sp - Y * V.cp) * V.S, zr];
  };
  const parede = (i) => {
    if (!MAQ) { const tam = PAREDES.map(([x1, z1, x2, z2]) => Math.hypot(x2 - x1, z2 - z1)); MAQ = { tam, tot: tam.reduce((s, v) => s + v, 0) }; }
    let a = P[i].a * MAQ.tot, n = 0;
    while (n < PAREDES.length - 1 && a > MAQ.tam[n]) { a -= MAQ.tam[n]; n++; }
    const [x1, z1, x2, z2] = PAREDES[n], f = cl(a / Math.max(MAQ.tam[n], 0.001));
    return [lerp(x1, x2, f), 0, lerp(z1, z2, f)];
  };
  const poligono = (c, pts) => { c.beginPath(); pts.forEach((q, n) => (n ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); };
  const SOMBRA = [0.62, 0.78, 0.9, 0.7];
  const caixa = (c, V, b, hk, al) => {
    const h = b.h * hk;
    if (h <= 0.003 || al <= 0.01) return;
    const cant = [[b.x, b.z], [b.x + b.w, b.z], [b.x + b.w, b.z + b.d], [b.x, b.z + b.d]], baixo = cant.map(([X, Z]) => pj(V, X, 0, Z)), alto = cant.map(([X, Z]) => pj(V, X, h, Z));
    c.lineWidth = 0.6; c.strokeStyle = `rgba(7,6,11,${0.28 * al})`;
    [0, 1, 2, 3].map((k) => ({ k, z: baixo[k][2] + baixo[(k + 1) % 4][2] })).sort((a, b2) => a.z - b2.z).forEach(({ k }) => {
      const k2 = (k + 1) % 4;
      c.fillStyle = rgba(b.cor.map((v) => v * SOMBRA[k]), al);
      poligono(c, [baixo[k], baixo[k2], alto[k2], alto[k]]); c.fill(); c.stroke();
    });
    c.fillStyle = rgba(b.cor, al); poligono(c, alto); c.fill(); c.stroke();
  };
  const imoveis = (c, u, t) => {
    fundo(c);
    const V = vista(u, t), kz = ss((u - 0.8) / 0.2), fora = 1 - ss(kz * 1.6), some = vela(u) < 1 ? fora : 0, ini = 1 - ss(u / 0.1);
    const bp = ss((u - 0.02) / 0.1) * (1 - ss((u - 0.46) / 0.14)), lb = ss((u - 0.16) / 0.08) * (1 - ss((u - 0.34) / 0.08)), fl = ss((u - 0.4) / 0.16) * some, hw = ss((u - 0.32) / 0.2);
    grade(c, t, 0.7 * (1 - V.tilt * 0.6) * fora);
    vinheta(c, 0.45);
    if (fl > 0) { c.save(); c.globalCompositeOperation = "lighter"; const m = pj(V, 3.785, 0, 1.6); brilho(c, m[0], m[1], V.S * 5, COR[2], 0.14 * fl); c.restore(); }
    PISOS.forEach((r) => {
      const pts = [[r.x, r.z], [r.x + r.w, r.z], [r.x + r.w, r.z + r.d], [r.x, r.z + r.d]].map(([X, Z]) => pj(V, X, 0, Z));
      poligono(c, pts);
      if (bp > 0) { c.fillStyle = rgba(COR[0], 0.07 * bp); c.fill(); }
      if (fl > 0) { c.fillStyle = rgba(r.cor, fl); c.fill(); }
    });
    if (bp > 0) {
      c.lineCap = "square"; c.strokeStyle = rgba(AZUL, 0.95 * bp); c.lineWidth = Math.max(2, V.S * 0.1);
      PAREDES.forEach(([x1, z1, x2, z2], n) => {
        const r = ss((u - 0.03 - n * 0.008) / 0.1);
        if (r <= 0) return;
        const a = pj(V, x1, 0, z1), b = pj(V, lerp(x1, x2, r), 0, lerp(z1, z2, r));
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      });
      const mb = bp * ss((u - 0.12) / 0.08);
      c.lineWidth = 1; c.strokeStyle = rgba(AZUL, 0.55 * mb); c.setLineDash([4, 3]);
      MOVEIS.forEach((m) => { poligono(c, [[m.x, m.z], [m.x + m.w, m.z], [m.x + m.w, m.z + m.d], [m.x, m.z + m.d]].map(([X, Z]) => pj(V, X, 0, Z))); c.stroke(); });
      c.setLineDash([]);
      c.strokeStyle = rgba(AZUL, 0.7 * mb); c.beginPath();
      for (let n = 0; n <= 12; n++) { const g = (n / 12) * (Math.PI / 2), q = pj(V, 0.84 * Math.sin(g), 0, 1.53 + 0.84 * Math.cos(g)); n ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }
      c.stroke();
      const cota = (x1, z1, x2, z2, s, nx, nz) => {
        const a = pj(V, x1, 0, z1), b = pj(V, x2, 0, z2), m = pj(V, (x1 + x2) / 2 + nx, 0, (z1 + z2) / 2 + nz);
        c.strokeStyle = rgba(AZUL, 0.5 * mb); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
        escrever(c, s, m[0], m[1], mob ? 8 : 10, rgba(AZUL, 0.85 * mb));
      };
      cota(0, -0.4, 7.57, -0.4, "7,57 m", 0, -0.22);
      cota(-0.4, 0, -0.4, 3.2, "3,20 m", -0.42, 0);
    }
    if (lb > 0) PISOS.forEach((r) => {
      if (!r.nome) return;
      const m = pj(V, r.x + r.w / 2, 0, r.z + r.d / 2), tam = mob ? 7.5 : 10;
      escrever(c, r.nome.toUpperCase(), m[0], m[1] - tam * 0.7, tam, `rgba(244,241,248,${lb})`);
      escrever(c, r.m2, m[0], m[1] + tam * 0.75, tam, rgba(AZUL, lb));
    });
    if (hw > 0 && some > 0) {
      const um = PL.ok ? Math.min(0.7, u + Math.max(0, u - 0.46)) : u, chao = MOVEIS.filter((m) => m.h < 0.06), resto = MOVEIS.filter((m) => m.h >= 0.06).concat(CAIXAS_PAREDE);
      chao.forEach((m) => caixa(c, V, m, ss((u - 0.44) / 0.1), fl));
      resto.map((b) => ({ b, z: pj(V, b.x + b.w / 2, 0, b.z + b.d / 2)[2] })).sort((a, b) => a.z - b.z).forEach(({ b }) => {
        const ehParede = b.cor === PAREDE;
        caixa(c, V, b, ehParede ? hw : ss((um - 0.46 - b.n * 0.012) / 0.14), (ehParede ? hw : fl) * some);
      });
    }
    if (ini > 0) for (let i = 0; i < NP; i++) { const q = pj(V, ...parede(i)); c.fillStyle = rgba(AZUL, ini); c.fillRect(q[0] - 1.1, q[1] - 1.1, 2.2, 2.2); }
    if (kz > 0) for (let i = 0; i < NP; i++) {
      const q = pj(V, ...parede(i)), C = contorno(i), e = ss(kz * 1.1 - P[i].d * 0.1);
      c.fillStyle = rgba(mixc(AZUL, COR[i % 4], e), Math.min(1, kz * 3));
      c.fillRect(lerp(q[0], C[0], e) - 1.1, lerp(q[1], C[1], e) - 1.1, 2.2, 2.2);
    }
  };

  const site = (c, x, y, w, h, lp, t, A0) => {
    const ap = (d) => ss((lp - d) / 0.3), bar = h * 0.1, pd = w * 0.05;
    c.fillStyle = "rgba(255,255,255,.05)"; c.fillRect(x + 1, y + 1, w - 2, bar);
    HEX.slice(1).forEach((h0, n) => { c.fillStyle = h0; c.beginPath(); c.arc(x + pd + n * w * 0.035, y + bar / 2, w * 0.009, 0, TAU); c.fill(); });
    c.fillStyle = "rgba(255,255,255,.08)"; rr(c, x + w * 0.3, y + bar * 0.28, w * 0.4, bar * 0.44, 4); c.fill();
    const hx = x + pd, hy = y + bar + pd, hw = w - pd * 2, hh = h * 0.38;
    c.globalAlpha = A0 * ap(0.02);
    const g = c.createLinearGradient(hx, hy, hx + hw, hy + hh);
    HEX.forEach((h0, n) => g.addColorStop(n / 3, h0));
    c.fillStyle = g; rr(c, hx, hy, hw, hh, 6); c.fill();
    const gd = c.createLinearGradient(hx, 0, hx + hw * 0.7, 0);
    gd.addColorStop(0, "rgba(7,6,11,.9)"); gd.addColorStop(1, "rgba(7,6,11,0)");
    c.fillStyle = gd; rr(c, hx, hy, hw, hh, 6); c.fill();
    c.globalAlpha = A0 * ap(0.14);
    c.fillStyle = "#f4f1f8"; c.fillRect(hx + pd, hy + hh * 0.26, hw * 0.42, hh * 0.12); c.fillRect(hx + pd, hy + hh * 0.44, hw * 0.3, hh * 0.12);
    c.fillStyle = "rgba(244,241,248,.5)"; c.fillRect(hx + pd, hy + hh * 0.64, hw * 0.36, hh * 0.05);
    c.fillStyle = HEX[2]; rr(c, hx + pd, hy + hh * 0.76, hw * 0.14, hh * 0.13, 3); c.fill();
    const cy0 = hy + hh + pd, cw = (hw - pd * 2) / 3, ch = y + h - pd - cy0;
    for (let n = 0; n < 3; n++) {
      c.globalAlpha = A0 * ap(0.3 + n * 0.12);
      const cx0 = hx + n * (cw + pd);
      c.strokeStyle = "rgba(244,241,248,.16)"; c.lineWidth = 1; rr(c, cx0, cy0, cw, ch, 5); c.stroke();
      c.fillStyle = HEX[n]; c.fillRect(cx0 + cw * 0.1, cy0 + ch * 0.18, cw * 0.18, cw * 0.18);
      c.fillStyle = "rgba(244,241,248,.4)"; c.fillRect(cx0 + cw * 0.1, cy0 + ch * 0.58, cw * 0.7, ch * 0.08); c.fillRect(cx0 + cw * 0.1, cy0 + ch * 0.74, cw * 0.48, ch * 0.08);
    }
    c.globalAlpha = A0 * ap(0.5);
    const px = x + w * (0.52 + 0.26 * Math.sin(t * 0.7)), py = y + h * (0.56 + 0.2 * Math.sin(t * 1.13)), cs = w * 0.032;
    c.fillStyle = "#fff"; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py + cs * 1.4); c.lineTo(px + cs * 0.38, py + cs * 1.05); c.lineTo(px + cs, py + cs); c.closePath(); c.fill();
    c.globalAlpha = A0;
  };
  const app = (c, x, y, w, h, lp, t, A0) => {
    const ap = (d) => ss((lp - d) / 0.3), pd = w * 0.08;
    c.fillStyle = "rgba(255,255,255,.12)"; rr(c, x + w * 0.36, y + pd * 0.6, w * 0.28, pd * 0.5, pd); c.fill();
    c.globalAlpha = A0 * ap(0.04);
    c.fillStyle = "#f4f1f8"; c.fillRect(x + pd, y + pd * 2, w * 0.46, h * 0.035);
    c.fillStyle = HEX[1]; rr(c, x + w - pd - w * 0.14, y + pd * 1.8, w * 0.14, w * 0.14, w * 0.07); c.fill();
    const ty = y + pd * 2 + h * 0.07, th = h * 0.68, rh = h * 0.12, off = fr(t * 0.12) * rh;
    c.save(); c.beginPath(); c.rect(x + 2, ty, w - 4, th); c.clip();
    for (let n = -1; n < 7; n++) {
      const ry = ty + n * rh - off, idx = ((n + Math.floor(t * 0.12)) % 4 + 4) % 4;
      c.globalAlpha = A0 * ap(0.1 + Math.max(0, n) * 0.08);
      c.fillStyle = "rgba(255,255,255,.05)"; rr(c, x + pd, ry + rh * 0.1, w - pd * 2, rh * 0.8, 6); c.fill();
      c.fillStyle = HEX[idx]; c.fillRect(x + pd * 1.5, ry + rh * 0.3, rh * 0.4, rh * 0.4);
      c.fillStyle = "rgba(244,241,248,.55)"; c.fillRect(x + pd * 1.5 + rh * 0.6, ry + rh * 0.32, w * 0.36, rh * 0.12);
      c.fillStyle = "rgba(244,241,248,.25)"; c.fillRect(x + pd * 1.5 + rh * 0.6, ry + rh * 0.56, w * 0.24, rh * 0.1);
    }
    c.restore();
    c.globalAlpha = A0 * ap(0.4);
    const by = y + h - pd * 2.2;
    c.fillStyle = "rgba(255,255,255,.06)"; c.fillRect(x + 2, by, w - 4, pd * 1.6);
    for (let n = 0; n < 4; n++) { c.fillStyle = n === Math.floor(t * 0.4) % 4 ? HEX[n] : "rgba(244,241,248,.3)"; c.fillRect(x + pd + n * ((w - pd * 2) / 3.4), by + pd * 0.5, pd * 0.6, pd * 0.6); }
    c.globalAlpha = A0;
  };
  const dados = (c, x, y, w, h, lp, t, A0) => {
    const ap = (d) => ss((lp - d) / 0.3), pd = w * 0.05;
    for (let n = 0; n < 3; n++) {
      c.globalAlpha = A0 * ap(0.02 + n * 0.08);
      const kx = x + pd + n * ((w - pd * 2) / 3), kw = (w - pd * 4) / 3;
      c.fillStyle = "rgba(255,255,255,.05)"; rr(c, kx, y + pd, kw, h * 0.2, 5); c.fill();
      c.fillStyle = HEX[n + 1]; c.fillRect(kx + kw * 0.1, y + pd + h * 0.05, kw * 0.12, h * 0.03);
      c.fillStyle = "#f4f1f8"; c.fillRect(kx + kw * 0.1, y + pd + h * 0.11, kw * (0.4 + 0.15 * Math.sin(t * 0.9 + n)), h * 0.05);
    }
    const bx = x + pd, bw = w * 0.56, by = y + h - pd, bh = h * 0.52, nb = 10;
    for (let n = 0; n < nb; n++) {
      c.globalAlpha = A0 * ap(0.2 + n * 0.03);
      const v = (0.28 + 0.72 * (0.5 + 0.5 * Math.sin(n * 1.3 + t * 0.8))) * ss((lp - 0.2) / 0.5), cw = bw / nb;
      c.fillStyle = PAL[Math.round((n / (nb - 1)) * 23)]; c.fillRect(bx + n * cw + cw * 0.18, by - bh * v, cw * 0.64, bh * v);
    }
    c.globalAlpha = A0 * ap(0.4);
    const lx = x + w * 0.66, lw = w * 0.29, cx0 = lx + lw / 2, cy0 = y + h * 0.62, rd = Math.min(lw, h * 0.5) * 0.42, fa = ss((lp - 0.4) / 0.5);
    c.lineWidth = rd * 0.28;
    [0.36, 0.27, 0.22, 0.15].forEach((v, n, arr) => { const a0 = -Math.PI / 2 + arr.slice(0, n).reduce((s, q) => s + q, 0) * TAU * fa + t * 0.15; c.strokeStyle = HEX[n]; c.beginPath(); c.arc(cx0, cy0, rd, a0, a0 + v * TAU * fa - 0.04); c.stroke(); });
    c.lineWidth = 1.6; c.strokeStyle = "#f4f1f8"; c.beginPath();
    for (let n = 0; n <= 40; n++) { const f = n / 40; if (f > ss((lp - 0.3) / 0.5)) break; const px = bx + f * bw, py = by - bh * (0.62 + 0.22 * Math.sin(f * 7 + t * 0.6)) ; n ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.stroke();
    c.globalAlpha = A0;
  };
  const ETAPAS = ["build", "testes", "deploy", "no ar"], LINHAS = ["$ git push origin main", "✓ 214 testes passaram", "✓ build em 38 s", "→ deploy na nuvem", "● no ar · 99,98% uptime"];
  const infra = (c, x, y, w, h, lp, t, A0) => {
    const ap = (d) => ss((lp - d) / 0.3), pd = w * 0.05, bar = h * 0.09, ciclo = fr(t * 0.16) * 5;
    c.fillStyle = "rgba(255,255,255,.05)"; c.fillRect(x + 1, y + 1, w - 2, bar);
    HEX.slice(1).forEach((h0, n) => { c.fillStyle = h0; c.beginPath(); c.arc(x + pd + n * w * 0.035, y + bar / 2, w * 0.009, 0, TAU); c.fill(); });
    escrever(c, "pipeline · produção", x + pd + w * 0.13, y + bar / 2, bar * 0.36, "rgba(244,241,248,.6)", "left");
    const py = y + bar + pd, ph = h * 0.12, gw = pd * 0.6, bw = (w - pd * 2 - gw * 3) / 4;
    ETAPAS.forEach((nome, n) => {
      c.globalAlpha = A0 * ap(0.04 + n * 0.06);
      const bx = x + pd + n * (bw + gw), feito = ciclo >= n + 1, vez = ciclo >= n && !feito;
      c.fillStyle = feito ? rgba(COR[n], 0.2) : "rgba(255,255,255,.04)"; rr(c, bx, py, bw, ph, 5); c.fill();
      c.lineWidth = 1; c.strokeStyle = feito || vez ? rgba(COR[n], 0.9) : "rgba(244,241,248,.16)"; c.stroke();
      if (vez) { c.fillStyle = rgba(COR[n], 0.8); c.fillRect(bx + 3, py + ph - 4, (bw - 6) * (ciclo - n), 2); }
      escrever(c, (feito ? "✓ " : "") + nome, bx + bw / 2, py + ph / 2, ph * 0.3, feito || vez ? "#f4f1f8" : "rgba(244,241,248,.45)");
      if (n < 3) { c.fillStyle = "rgba(244,241,248,.25)"; c.fillRect(bx + bw + 2, py + ph / 2 - 0.5, gw - 4, 1); }
    });
    const ty = py + ph + pd * 0.8, lh = h * 0.068, tw = w - pd * 2;
    c.globalAlpha = A0 * ap(0.12);
    c.fillStyle = "rgba(0,0,0,.32)"; rr(c, x + pd, ty, tw, lh * 5.8, 5); c.fill();
    LINHAS.forEach((s, n) => {
      const a = ap(0.16 + n * 0.07);
      if (a <= 0) return;
      c.globalAlpha = A0 * a;
      escrever(c, s, x + pd * 1.6, ty + lh * (0.9 + n), lh * 0.48, n === 0 ? "rgba(244,241,248,.85)" : HEX[(n - 1) % 4], "left");
    });
    if (fr(t * 1.1) < 0.55) { c.globalAlpha = A0 * ap(0.5); c.fillStyle = "#f4f1f8"; c.fillRect(x + pd * 1.6, ty + lh * 5.5 - lh * 0.24, lh * 0.32, lh * 0.48); }
    const by = ty + lh * 5.8 + pd * 0.8, bh = y + h - pd - by, meio = w / 2;
    c.globalAlpha = A0 * ap(0.4);
    escrever(c, "latência p95 · 120 ms", x + pd, by + bh * 0.14, bh * 0.15, "rgba(244,241,248,.6)", "left");
    c.lineWidth = 1.6; c.strokeStyle = HEX[0]; c.beginPath();
    for (let n = 0; n <= 32; n++) { const f = n / 32, px = x + pd + f * (meio - pd * 2), py2 = by + bh * (0.66 + 0.16 * Math.sin(f * 9 + t * 1.2) * Math.sin(f * 3.1 - t * 0.4)); n ? c.lineTo(px, py2) : c.moveTo(px, py2); }
    c.stroke();
    escrever(c, "uptime · 30 dias", x + meio, by + bh * 0.14, bh * 0.15, "rgba(244,241,248,.6)", "left");
    const nb = 20, cw = (meio - pd) / nb;
    for (let n = 0; n < nb; n++) {
      const vh = bh * (0.44 + 0.12 * (0.5 + 0.5 * Math.sin(n * 2.1 + t * 0.7)));
      c.fillStyle = PAL[Math.round((n / (nb - 1)) * 23)]; c.fillRect(x + meio + n * cw, by + bh * 0.95 - vh, cw * 0.62, vh);
    }
    c.globalAlpha = A0;
  };
  const CONTEUDO = [site, app, dados, infra];
  const painel = (c, k, Q, lp, t, al, borda) => {
    if (al <= 0.01) return;
    c.save();
    c.setTransform(D * Q.sc, D * Q.sc * Q.sk, 0, D * Q.sc, D * Q.cx, D * Q.cy);
    const w = Q.w, h = Q.h, x = -w / 2, y = -h / 2;
    c.globalCompositeOperation = "lighter"; c.globalAlpha = al;
    brilho(c, 0, h * 0.2, w * 0.75, COR[k], 0.16 * (1 - Q.d * 0.5));
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = al * borda;
    c.fillStyle = "rgba(13,11,21,.95)"; rr(c, x, y, w, h, k === 1 ? w * 0.14 : 10); c.fill();
    c.lineWidth = 1.2 / Q.sc; c.strokeStyle = rgba(COR[k], 0.9); c.stroke();
    c.save(); rr(c, x, y, w, h, k === 1 ? w * 0.14 : 10); c.clip();
    CONTEUDO[k](c, x, y, w, h, lp, t, al * borda);
    c.restore();
    c.restore();
  };
  const piso = (c, Q, al) => {
    const hy = Q.cy + Q.pw * 0.55, off = fr((Q.pan * Q.gap) / 90) * 90;
    c.lineWidth = 1;
    c.strokeStyle = `rgba(122,53,232,${0.12 * al})`;
    c.beginPath();
    for (let n = 1; n < 9; n++) { const yy = hy + n * n * 6; if (yy > H) break; c.moveTo(0, yy); c.lineTo(W, yy); }
    const vx = mob ? W * 0.5 : W * 0.64;
    for (let n = -14; n <= 14; n++) { const bx = vx + (n * 90 - off) * 3; c.moveTo(vx + (n * 90 - off) * 0.35, hy); c.lineTo(bx, H); }
    c.stroke();
  };
  const construcao = (c, u, t) => {
    fundo(c);
    const kz = ss((u - 0.8) / 0.2), ini = 1 - ss(u / 0.1), borda = ss(u / 0.1);
    const Qs = [0, 1, 2, 3].map((k) => quadro(k, u));
    piso(c, Qs[0], borda * (1 - kz));
    vinheta(c, 0.45);
    if (kz < 1) [0, 1, 2, 3].sort((a, b) => Qs[b].d - Qs[a].d).forEach((k) => painel(c, k, Qs[k], ss((u - INI3[k]) / 0.13), t, Qs[k].al * (1 - ss(kz * 1.8)), borda));
    if (kz > 0) {
      const Q = Qs[3];
      for (let k = 0; k < 4; k++) {
        const T = T4(k), e = ss(kz * 1.15 - k * 0.05), ox = (QX[k] - 0.5) * Q.w * Q.sc * 0.5, oy = (QY[k] - 0.5) * Q.h * Q.sc * 0.5;
        const sx = Q.cx + ox, sy = Q.cy + oy, x = lerp(sx, T.x, e), y = lerp(sy, T.y, e) - Math.sin(e * Math.PI) * H * 0.06 * (k - 1.5), sz = lerp(Q.w * Q.sc * 0.42, T.s, e);
        const g = c.createLinearGradient(sx, sy, x, y);
        g.addColorStop(0, rgba(COR[k], 0)); g.addColorStop(1, rgba(COR[k], 0.85 * Math.min(1, kz * 3)));
        c.strokeStyle = g; c.lineWidth = mob ? 2 : 3; c.lineCap = "round";
        c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo((sx + x) / 2, (sy + y) / 2 - Math.sin(e * Math.PI) * H * 0.06 * (k - 1.5), x, y); c.stroke();
        c.save(); c.globalCompositeOperation = "lighter"; brilho(c, x, y, sz * 2.4, COR[k], 0.5 * Math.min(1, kz * 3)); c.restore();
        c.fillStyle = rgba(COR[k], Math.min(1, kz * 3)); peca(c, k, x - sz / 2, y - sz / 2, sz, e);
      }
    }
    if (ini > 0) for (let i = 0; i < NP; i++) { const C = contorno(i); c.fillStyle = rgba(COR[i % 4], ini); c.fillRect(C[0] - 1.1, C[1] - 1.1, 2.2, 2.2); }
  };

  const PARADAS = [0.2, 0.45, 0.7, 0.93];
  const equipe = (c, u, t) => {
    fundo(c);
    const R = trilho(), kz = ss((u - 0.8) / 0.2), fa = 1 - kz;
    grade(c, t, 0.6 * fa);
    vinheta(c, 0.45 * fa);
    const pk = [0, 1, 2, 3].map((k) => 0.97 * ss((u - 0.04 - k * 0.025) / 0.7)), menor = Math.min(...pk);
    if (fa > 0) {
      PARADAS.forEach((ps, n) => {
        const x = lerp(R.x0, R.x1, ps), on = ss((menor - ps + 0.02) / 0.06), h0 = R.g0 * 2.4 + R.A;
        c.strokeStyle = `rgba(165,157,182,${(0.16 + 0.3 * on) * fa})`; c.lineWidth = 1; c.setLineDash([3, 5]);
        c.beginPath(); c.moveTo(x, R.cy - h0); c.lineTo(x, R.cy + h0); c.stroke(); c.setLineDash([]);
        c.fillStyle = on > 0.5 ? rgba(COR[n], fa) : `rgba(165,157,182,${0.4 * fa})`;
        c.save(); c.translate(x, R.cy - h0 - 8); c.rotate(Math.PI / 4); c.fillRect(-4, -4, 8, 8); c.restore();
      });
      for (let k = 0; k < 4; k++) {
        if (pk[k] <= 0.002) continue;
        c.beginPath();
        const n = Math.max(2, Math.ceil(pk[k] * 90));
        for (let s = 0; s <= n; s++) { const p = ponto4(k, (s / n) * pk[k], t, R); s ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
        c.lineCap = "round";
        c.strokeStyle = rgba(COR[k], 0.14 * fa); c.lineWidth = mob ? 6 : 9; c.stroke();
        c.strokeStyle = rgba(COR[k], 0.9 * fa); c.lineWidth = mob ? 1.6 : 2.2; c.stroke();
        c.setLineDash([2, 16]); c.lineDashOffset = -t * 36;
        c.strokeStyle = `rgba(255,255,255,${0.55 * fa})`; c.lineWidth = mob ? 1.6 : 2.2; c.stroke();
        c.setLineDash([]);
      }
    }
    for (let k = 0; k < 4; k++) {
      const p = ponto4(k, pk[k], t, R), T = S5(k), bob = Math.sin(t * 2 + k * 1.3) * 2.5 * fa;
      const x = lerp(p[0], T.x, kz), y = lerp(p[1] + bob, T.y, kz), s = lerp(R.sq, T.s, kz);
      c.save(); c.globalCompositeOperation = "lighter"; brilho(c, x, y, s * 2.6, COR[k], 0.45 * fa); c.restore();
      c.fillStyle = HEX[k]; peca(c, k, x - s / 2, y - s / 2, s, kz);
    }
  };

  const convite = (c, u, t) => {
    campo(c, 0, t, { dim: 0.34 * ss(u / 0.7), leve: 1, cell: mob ? 9 : 11 });
    const m = sim(), sp = ss(u), br = 1 + 0.018 * Math.sin(t * 1.3) * sp;
    c.save(); c.globalCompositeOperation = "lighter";
    brilho(c, m.sx, m.sy, m.S * 1.5, COR[1], 0.32 * ss(u / 0.4));
    brilho(c, m.sx, m.sy, m.S * 0.9, COR[2], 0.16 * ss(u / 0.5));
    c.restore();
    const n = mob ? 220 : 380;
    for (let i = 0; i < n; i++) {
      const p = P[i], a = ss((u - p.d * 0.3) / 0.3);
      if (a <= 0) continue;
      const ang = p.a * TAU + t * (0.05 + 0.08 * p.b) * (i % 2 ? 1 : -1), rd = m.S * (0.78 + p.c * 0.85 + 0.25 * sp), s = 1.6 + p.b * 3;
      c.fillStyle = rgba(COR[i % 4], a * (0.45 + 0.4 * Math.sin(t * 1.5 + i)));
      c.fillRect(m.sx + Math.cos(ang) * rd - s / 2, m.sy + Math.sin(ang) * rd * 0.92 - s / 2, s, s);
    }
    for (let k = 0; k < 4; k++) {
      const T = S5(k), s = T.s * br, dx = (T.x - m.sx) * (br - 1) * 2.4, dy = (T.y - m.sy) * (br - 1) * 2.4;
      c.fillStyle = HEX[k]; peca(c, k, T.x + dx - s / 2, T.y + dy - s / 2, s, 1);
      const g = c.createLinearGradient(T.x - s / 2, T.y - s / 2, T.x + s / 2, T.y + s / 2);
      g.addColorStop(0, `rgba(255,255,255,${0.16 * sp})`); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; peca(c, k, T.x + dx - s / 2, T.y + dy - s / 2, s, 1);
    }
    vinheta(c, 0.4);
  };
  const CENA_COD = [campo, agentes, imoveis, construcao, equipe, convite];

  const VID = CENAS.map(() => ({ el: null, url: "", ac: null, dur: 0, pintou: 0, img: null, livre: false, carregando: false }));
  const PL = { el: film.querySelector(".planta"), v: film.querySelector(".planta video"), ok: false, livre: false, solta: false, g: 0, g0: 0, x0: 0, arr: -1, op: -1, caixa: "" };
  const TRANS = 4, QUADRO = { l: 2190, x: 978.6, y: 856.8, s: 215.19 }, vela = (u) => (PL.ok ? ss((u - 0.58) / 0.04) : 0);
  const planta = (u, t) => {
    if (!PL.el) return;
    const k = ss((u - 0.62) / 0.12), op = vela(u) * (1 - ss((u - 0.8) / 0.06)), solta = op > 0.5 && k >= 1;
    if (op !== PL.op) { PL.v.style.opacity = op; PL.el.classList.toggle("on", op > 0); PL.op = op; }
    if (solta !== PL.solta) { PL.el.classList.toggle("solta", solta); PL.el.tabIndex = solta ? 0 : -1; PL.solta = solta; }
    if (op <= 0) return;
    if (k < 1) PL.g = 0;
    const V = vista(u, t), e = V.S / QUADRO.s, caixa = `${(V.cx - QUADRO.x * e).toFixed(1)}|${(V.cy - QUADRO.y * e).toFixed(1)}|${(QUADRO.l * e).toFixed(1)}`;
    if (caixa !== PL.caixa) { const [x, y, l] = caixa.split("|"); Object.assign(PL.el.style, { left: `${x}px`, top: `${y}px`, width: `${l}px` }); PL.caixa = caixa; }
    const d = PL.v.duration || 0;
    if (!d || PL.v.seeking) return;
    const giro = PL.g + cl((u - 0.74) / 0.06, 0, 1) / 2, alvoT = k < 1 ? k * TRANS : TRANS + fr(giro) * (d - TRANS - 0.04);
    if (Math.abs(PL.v.currentTime - alvoT) > 0.02) PL.v.currentTime = alvoT;
  };
  const carregarPlanta = () => {
    if (!PL.v || PL.v.getAttribute("src")) return;
    PL.v.addEventListener("loadeddata", () => { PL.ok = true; chamar(); }, { once: true });
    PL.v.addEventListener("seeked", () => chamar());
    PL.v.preload = "auto";
    PL.v.src = "/imoveis/maquete.mp4";
  };
  const girar = (g) => { PL.g = fr(g); PL.el.setAttribute("aria-valuenow", String(Math.round(PL.g * 100))); chamar(); };
  const BASES = /\/preview\//.test(location.pathname) ? ["../", ""] : ["", "../"];
  let base = "", man = null, alvo = 0, atual = 0, pedido = false, ultAtivo = -1, ultP = -1, ultCap = "";
  const ops = layers.map(() => -1);
  layers.forEach((l, i) => l.style.setProperty("--foco", CENAS[i].foco || "50%"));
  const IMO = [[1.769, 0.58], [2, 0.62], [3.7, 0.74], [5.7, 0.8], [6.204, 1]];
  const imo = (x) => {
    if (x <= IMO[0][0]) return ss(x / 3.196);
    const n = IMO.findIndex(([px]) => px >= x), [x0, u0] = IMO[Math.max(n, 1) - 1], [x1, u1] = IMO[n < 0 ? IMO.length - 1 : n];
    return n < 0 ? 1 : lerp(u0, u1, (x - x0) / (x1 - x0));
  };
  const prog = (i, s) => { const c = CENAS[i]; return i === 2 ? imo(s - c.ini) : ss((s - c.ini) / c.peso / (1 - c.linger)); };
  const opac = (i, s) => (i === 0 ? 1 : ss((s - (CENAS[i].ini - FADE)) / FADE));
  const ativo = (s) => { for (let i = 0; i < N; i++) if (s < CENAS[i].fim) return i; return N - 1; };
  const rotulo = () => {
    if (ultAtivo < 0) return;
    const v = VID[ultAtivo], st = v.pintou ? "vídeo de IA" : v.carregando ? "carregando vídeo" : v.img && v.img.complete ? "poster" : "cena em código";
    if (hud) hud.innerHTML = `Cena ${pad(ultAtivo + 1)}/${pad(N)} · ${CENAS[ultAtivo].nome} · <i>${st}</i>`;
  };
  const trocar = (a) => {
    ultAtivo = a;
    film.setAttribute("data-active-section", a);
    film.setAttribute("data-lado", caps[a] && caps[a].classList.contains("r") ? "r" : "l");
    btns.forEach((el, i) => el.setAttribute("aria-current", i === a ? "true" : "false"));
    rotulo();
  };
  const buscar = (v, u) => {
    if (!v.dur || v.el.seeking) return;
    const t = Math.min(u * v.dur, v.dur * 0.999);
    if (Math.abs(v.el.currentTime - t) > LIMIAR) v.el.currentTime = t;
  };
  const desenhar = (s, t) => {
    const b = film.getBoundingClientRect();
    if (b.bottom < 0 || b.top > innerHeight || !W) return false;
    const p = s / TOTAL;
    if (Math.abs(p - ultP) > 0.0003) { film.style.setProperty("--ss-progress", p.toFixed(4)); ultP = p; }
    const a = ativo(s);
    if (a !== ultAtivo) trocar(a);
    const ua = prog(a, s), mostra = QUIETO || (ua >= (CENAS[a].entra || 0) && ua < (CENAS[a].sai || 2)), chave = `${a}${mostra}`;
    if (chave !== ultCap) { caps.forEach((el, i) => el.classList.toggle("on", i === a && mostra)); ultCap = chave; film.setAttribute("data-cap", mostra ? "1" : "0"); }
    for (let i = 0; i < N; i++) {
      let op = QUIETO ? (i === a ? 1 : 0) : opac(i, s);
      if (!QUIETO && i < N - 1 && opac(i + 1, s) >= 1) op = 0;
      if (op !== ops[i]) { layers[i].style.opacity = op; layers[i].style.visibility = op > 0 ? "visible" : "hidden"; ops[i] = op; }
      const v = VID[i], tl = telas[i];
      if (op <= 0) { if (i === 2) planta(0, t); liberar(tl); continue; }
      const u = QUIETO ? CENAS[i].quieto : prog(i, s);
      if (i === 2) planta(u, t);
      if (v.el) buscar(v, u);
      if (v.pintou && !QUIETO) v.el.style.transform = `scale(${(1.035 + 0.012 * Math.sin(t * 0.5 + i)).toFixed(4)})`;
      if (v.pintou && performance.now() - v.pintou > 1000) { liberar(tl); continue; }
      if (v.img && v.img.complete && v.img.naturalWidth && layers[i].classList.contains("com-poster")) { liberar(tl); continue; }
      CENA_COD[i](preparar(tl), u, t);
    }
    const cc = preparar(capa);
    cc.clearRect(0, 0, W, H);
    if (!QUIETO) po(cc, t);
    if (ops[0] > 0) letreiro(cc, QUIETO ? CENAS[0].quieto : prog(0, s), t, QUIETO ? 1 : 1 - opac(1, s));
    return true;
  };
  const tick = (agora) => {
    pedido = false;
    if (!film.isConnected) return;
    const t = QUIETO ? 4 : (agora || performance.now()) / 1000;
    if (QUIETO) atual = alvo;
    else { const d = alvo - atual; atual = Math.abs(d) < 0.0005 ? alvo : atual + d * 0.2; }
    if (!QUIETO && performance.now() - ultPon > 2500) { tmx = (mob ? 0.5 : 0.7) + 0.16 * Math.sin(t * 0.45); tmy = (mob ? 0.3 : 0.5) + 0.2 * Math.sin(t * 0.33); }
    mx += (tmx - mx) * 0.06; my += (tmy - my) * 0.06;
    const vis = desenhar(atual, t);
    if (atual !== alvo || (vis && !QUIETO)) chamar();
  };
  const chamar = () => { if (!pedido) { pedido = true; requestAnimationFrame(tick); } };
  const ler = () => { const b = film.getBoundingClientRect(); return cl(-b.top / Math.max(stage.offsetHeight, 1), 0, TOTAL); };
  const url = (id, nome) => `${base}cenas/v11/${id}/web/${nome}`;
  const poster = (i) => {
    const im = new Image(), id = CENAS[i].id;
    im.decoding = "async"; im.alt = ""; im.setAttribute("aria-hidden", "true");
    VID[i].img = im;
    im.onload = () => { if (!film.isConnected) return; layers[i].classList.add("com-poster"); rotulo(); chamar(); };
    im.src = url(id, `${id}-poster.jpg`);
    layers[i].insertBefore(im, layers[i].querySelector(":scope>video"));
  };
  const video = (i, m) => {
    const v = VID[i], id = CENAS[i].id;
    v.ac = new AbortController(); v.carregando = true; rotulo();
    fetch(url(id, m.mobile && MOB ? `${id}-mobile.mp4` : `${id}.mp4`), { signal: v.ac.signal })
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => {
        v.carregando = false;
        if (!blob || !film.isConnected) { rotulo(); return; }
        const el = document.createElement("video");
        el.muted = true; el.defaultMuted = true; el.playsInline = true; el.preload = "auto"; el.disableRemotePlayback = true;
        ["muted", "playsinline"].forEach((a) => el.setAttribute(a, ""));
        el.setAttribute("aria-hidden", "true");
        const pintar = () => { if (v.pintou || !film.isConnected) return; v.pintou = performance.now(); layers[i].classList.add("com-video"); rotulo(); chamar(); };
        el.addEventListener("loadedmetadata", () => { v.dur = el.duration || 0; chamar(); });
        el.addEventListener("loadeddata", pintar);
        el.addEventListener("seeked", () => { pintar(); chamar(); });
        v.url = URL.createObjectURL(blob);
        el.src = v.url;
        v.el = el;
        layers[i].append(el);
      })
      .catch(() => { v.carregando = false; rotulo(); });
  };
  const perto = (s) => {
    if (!man) return;
    const a = ativo(s);
    CENAS.forEach((c, i) => {
      const m = man[c.id];
      if (!m || typeof m !== "object") return;
      if (typeof m.foco === "string" && /^\d{1,3}%$/.test(m.foco)) layers[i].style.setProperty("--foco", m.foco);
      const junto = QUIETO ? Math.abs(i - a) <= 1 : s >= c.ini - 1.5 && s <= c.fim + 1;
      if (!junto) return;
      if (m.poster && !VID[i].img) poster(i);
      if (!QUIETO && m.video && !VID[i].ac) video(i, m);
    });
  };
  const rolou = () => { alvo = ler(); perto(alvo); if (alvo >= CENAS[2].ini - 1.5) carregarPlanta(); chamar(); };
  const limpar = () => {
    VID.forEach((v) => {
      if (v.ac) v.ac.abort();
      if (v.el) { v.el.pause(); v.el.removeAttribute("src"); v.el.load(); }
      if (v.url) URL.revokeObjectURL(v.url);
    });
    if (PL.v) { PL.v.pause(); PL.v.removeAttribute("src"); PL.v.load(); }
    telas.forEach(liberar); liberar(capa);
    mo.disconnect(); ro.disconnect();
  };
  const mo = new MutationObserver(() => { if (!film.isConnected) limpar(); });
  mo.observe(document.getElementById("nbpage") || document.body, { childList: true });
  const ro = new ResizeObserver(() => { medir(); ops.fill(-1); chamar(); });
  ro.observe(stage);
  addEventListener("scroll", rolou, { passive: true });
  addEventListener("resize", rolou, { passive: true });
  addEventListener("pointermove", (e) => {
    if (!W) return;
    const b = stage.getBoundingClientRect();
    tmx = (e.clientX - b.left) / b.width; tmy = (e.clientY - b.top) / b.height; ultPon = performance.now();
  }, { passive: true });
  addEventListener("pointerdown", () => {
    if (PL.v && PL.v.getAttribute("src") && !PL.livre) { PL.livre = true; PL.v.play().then(() => { PL.v.pause(); chamar(); }, () => { PL.livre = false; }); }
    VID.forEach((v) => {
      if (!v.el || v.livre) return;
      v.livre = true;
      const pr = v.el.play();
      if (pr && pr.then) pr.then(() => { v.el.pause(); chamar(); }, () => { v.livre = false; });
    });
  }, { passive: true });
  if (PL.el) {
    PL.el.addEventListener("pointerdown", (e) => { if (!PL.solta) return; PL.arr = e.pointerId; PL.x0 = e.clientX; PL.g0 = PL.g; PL.el.setPointerCapture(e.pointerId); });
    PL.el.addEventListener("pointermove", (e) => { if (e.pointerId === PL.arr) girar(PL.g0 + (e.clientX - PL.x0) / PL.el.offsetWidth); });
    ["pointerup", "pointercancel"].forEach((n) => PL.el.addEventListener(n, (e) => { if (e.pointerId === PL.arr) PL.arr = -1; }));
    PL.el.addEventListener("keydown", (e) => {
      const d = e.key === "ArrowRight" ? 0.05 : e.key === "ArrowLeft" ? -0.05 : 0;
      if (!d || !PL.solta) return;
      e.preventDefault(); girar(PL.g + d);
    });
  }
  btns.forEach((el, i) => el.addEventListener("click", () => {
    const c = CENAS[i], topo = film.getBoundingClientRect().top + scrollY;
    scrollTo({ top: topo + (c.ini + c.peso * (c.vai ?? (i ? 0.35 : 0))) * stage.offsetHeight + 1, behavior: QUIETO ? "auto" : "smooth" });
  }));
  if (document.fonts && document.fonts.load) document.fonts.load("700 60px Comfortaa").then(() => { if (!film.isConnected) return; MARCA = null; chamar(); }, () => {});
  const manifesto = (b) => fetch(`${b}cenas/v11/manifest.json`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null), () => null).catch(() => null);
  manifesto(BASES[0])
    .then((m) => (m ? ((base = BASES[0]), m) : manifesto(BASES[1]).then((m2) => (m2 ? ((base = BASES[1]), m2) : null))))
    .then((m) => { if (!film.isConnected) return; man = m; perto(alvo); rotulo(); });
  medir();
  alvo = atual = ler();
  if (alvo >= CENAS[2].ini - 1.5) carregarPlanta();
  chamar();
})();
