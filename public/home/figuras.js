const sec = document.getElementById("servicos"), figs = sec ? [...sec.querySelectorAll("[data-s11-fig]")] : [];
if (figs.length) {
  try {
    const H = await import("https://cdn.jsdelivr.net/npm/@lucasmarkes/hairline@0.5.1/dist/index.js");
    if (sec.isConnected) {
      const vivos = figs.map((el) => H[el.dataset.s11Fig](el, { theme: "dark", intensity: 0.75, play: el.dataset.play === "1", label: el.dataset.label }));
      const mo = new MutationObserver(() => {
        if (sec.isConnected) return;
        vivos.forEach((v) => v && v.destroy && v.destroy());
        mo.disconnect();
      });
      mo.observe(document.getElementById("nbpage") || document.body, { childList: true });
    }
  } catch (err) {
    const fb = document.getElementById("s11-fb");
    if (fb) fb.hidden = false;
  }
}
