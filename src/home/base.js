const NB = {
  C: [[61, 99, 240], [122, 53, 232], [234, 44, 132], [247, 122, 63]],
  B: [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21],
  still: matchMedia("(prefers-reduced-motion: reduce)").matches,
};
NB.mix = (t) => {
  const u = Math.max(0, Math.min(0.9999, t)) * 3, i = u | 0, f = u - i, a = NB.C[i], b = NB.C[i + 1];
  return `rgb(${(a[0] + (b[0] - a[0]) * f) | 0},${(a[1] + (b[1] - a[1]) * f) | 0},${(a[2] + (b[2] - a[2]) * f) | 0})`;
};
NB.fields = {
  hero(x, y, t, px, py, r, o) {
    const g = (cx, cy, sx, sy) => Math.exp(-(((x - cx) ** 2) / sx + ((y - cy) ** 2) / sy));
    const dx = (x - px) * r, dy = y - py;
    o.h = x + 0.07 * Math.sin(y * 5 + t * 0.5);
    return 0.6 * g(0.3 + 0.08 * Math.sin(t * 0.3), 0.7, 0.07, 0.2) + 0.85 * g(0.7 + 0.07 * Math.cos(t * 0.25), 0.45 + 0.1 * Math.sin(t * 0.4), 0.07, 0.22) + 0.55 * Math.exp(-(dx * dx + dy * dy) / 0.03);
  },
  band(x, y, t, px, py, r, o) {
    o.h = x;
    return 0.15 + 0.75 * (0.5 + 0.5 * Math.sin(x * 9 - t * 0.8 + y * 2)) * (1 - Math.abs(y - 0.5) * 1.2);
  },
  ramp(x, y, t, px, py, r, o) { o.h = x; return 1 - y; },
  radial(x, y, t, px, py, r, o) {
    const d = Math.hypot((x - 0.5) * r, y - 0.5);
    o.h = 0.5 + 0.5 * Math.sin(d * 6 - t * 0.6);
    return 1 - d * 1.6;
  },
  waves(x, y, t, px, py, r, o) {
    o.h = y + 0.1 * Math.sin(x * 6);
    return 0.5 + 0.5 * Math.sin(x * 14 + Math.sin(y * 6 + t * 0.5) * 2);
  },
};
NB.dither = (cv, opt = {}) => {
  const cell = opt.cell || 6, field = NB.fields[opt.field || "hero"], ctx = cv.getContext("2d");
  const pal = Array.from({ length: 24 }, (_, i) => NB.mix(i / 23)), o = { h: 0 };
  let W = 0, H = 0, cols = 0, rows = 0, px = 0.7, py = 0.4, tx = 0.7, ty = 0.4, on = true;
  const size = () => {
    const b = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    W = b.width; H = b.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    cols = Math.ceil(W / cell); rows = Math.ceil(H / cell);
  };
  const draw = (ms) => {
    const t = ms / 1000, r = W / Math.max(H, 1);
    px += (tx - px) * 0.06; py += (ty - py) * 0.06;
    ctx.clearRect(0, 0, W, H);
    const bk = pal.map(() => []);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const v = field(i / cols, j / rows, t, px, py, r, o);
      if (v * 64 > NB.B[(j & 7) * 8 + (i & 7)] + 0.5) bk[Math.max(0, Math.min(23, (o.h * 23) | 0))].push(i, j);
    }
    bk.forEach((b, k) => {
      if (!b.length) return;
      ctx.fillStyle = pal[k];
      for (let n = 0; n < b.length; n += 2) ctx.fillRect(b[n] * cell, b[n + 1] * cell, cell - 1, cell - 1);
    });
  };
  const loop = (ms) => { if (on) draw(ms); if (!NB.still) requestAnimationFrame(loop); };
  size();
  new ResizeObserver(() => { size(); if (NB.still) draw(4000); }).observe(cv);
  new IntersectionObserver((e) => { on = e[0].isIntersecting; }).observe(cv);
  const host = opt.pointer || cv;
  host.addEventListener("pointermove", (e) => {
    const b = cv.getBoundingClientRect();
    tx = (e.clientX - b.left) / b.width; ty = (e.clientY - b.top) / b.height;
  });
  NB.still ? draw(4000) : requestAnimationFrame(loop);
};
document.querySelectorAll("canvas[data-dither]").forEach((c) =>
  NB.dither(c, { field: c.dataset.dither, cell: +c.dataset.cell || 6, pointer: c.closest("[data-pointer]") || c }));
