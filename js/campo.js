/* Campo de partículas da abertura (adaptado do site Arte & Tecnologia):
   pontos de luz formam um "&". O cursor ou o dedo espalha os pontos, e eles
   voltam ao lugar como uma memória. */

const CORES = ['#7fe8ff', '#7fe8ff', '#c9f6ff', '#ffffff', '#ffb547', '#ff7a59'];

export function iniciarCampo(canvas, { reduzido = false } = {}) {
  if (!canvas || !canvas.getContext) return () => {};
  let parado = false;
  const ctx = canvas.getContext('2d');
  const secao = canvas.parentElement;
  let L = 0, A = 0, dpr = 1, parts = [], visivel = true, rodando = false;
  const ponteiro = { x: -9999, y: -9999, ativo: false };

  function alvos() {
    // Desenha o "&" num canvas fora da tela e amostra os pixels preenchidos
    const off = document.createElement('canvas');
    const w = (off.width = Math.round(L));
    const h = (off.height = Math.round(A));
    const o = off.getContext('2d');
    const tam = Math.min(h * (w < 700 ? 0.46 : 0.85), w * (w < 700 ? 0.95 : 0.5));
    o.fillStyle = '#fff';
    o.textAlign = 'center';
    o.textBaseline = 'middle';
    o.font = `italic 400 ${tam}px "Instrument Serif", Georgia, serif`;
    o.fillText('&', w * (w < 700 ? 0.62 : 0.7), h * (w < 700 ? 0.3 : 0.5));
    const dados = o.getImageData(0, 0, w, h).data;
    const passo = Math.max(4, Math.round(Math.sqrt((w * h * 0.06) / (w < 700 ? 900 : 1700))));
    const pts = [];
    for (let y = 0; y < h; y += passo)
      for (let x = 0; x < w; x += passo)
        if (dados[(y * w + x) * 4 + 3] > 128) pts.push([x + (Math.random() - 0.5) * passo, y + (Math.random() - 0.5) * passo]);
    return pts;
  }

  function montar() {
    if (parado) return;
    dpr = Math.min(devicePixelRatio || 1, 2);
    const r = secao.getBoundingClientRect();
    L = r.width;
    A = r.height;
    canvas.width = L * dpr;
    canvas.height = A * dpr;
    canvas.style.width = L + 'px';
    canvas.style.height = A + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pts = alvos();
    const poeira = Math.round(pts.length * 0.18);
    parts = pts.map(([tx, ty]) => ({
      tx, ty,
      x: reduzido ? tx : Math.random() * L,
      y: reduzido ? ty : Math.random() * A,
      vx: 0, vy: 0,
      r: Math.random() * 1.3 + 0.5,
      c: CORES[(Math.random() * CORES.length) | 0],
      f: Math.random() * Math.PI * 2,
      ex: (Math.random() - 0.5) * 2, ey: (Math.random() - 0.5) * 2,
    }));
    // poeira solta ao fundo
    for (let i = 0; i < poeira; i++)
      parts.push({ livre: true, x: Math.random() * L, y: Math.random() * A, vx: 0, vy: 0, r: Math.random() * 1 + 0.3, c: CORES[i % 3], f: Math.random() * 6 });
    document.documentElement.classList.add('campo-ativo');
    if (reduzido) desenhar(0);
  }

  function desenhar(t) {
    ctx.clearRect(0, 0, L, A);
    const exp = 0;
    const raio = L < 700 ? 70 : 120;
    for (const p of parts) {
      if (p.livre) {
        p.x += Math.sin(t * 0.0002 + p.f) * 0.15;
        p.y -= 0.08;
        if (p.y < -5) p.y = A + 5;
      } else {
        const ox = Math.sin(t * 0.001 + p.f) * 1.2;
        const oy = Math.cos(t * 0.0013 + p.f) * 1.2;
        const gx = p.tx + ox + p.ex * exp * L * 0.6;
        const gy = p.ty + oy + p.ey * exp * A * 0.6;
        p.vx += (gx - p.x) * 0.012;
        p.vy += (gy - p.y) * 0.012;
        if (ponteiro.ativo) {
          const dx = p.x - ponteiro.x, dy = p.y - ponteiro.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < raio * raio) {
            const d = Math.sqrt(d2) || 1;
            const forca = (1 - d / raio) * 6;
            p.vx += (dx / d) * forca;
            p.vy += (dy / d) * forca;
          }
        }
        p.vx *= 0.86;
        p.vy *= 0.86;
        p.x += p.vx;
        p.y += p.vy;
      }
      const brilho = 0.55 + Math.sin(t * 0.003 + p.f) * 0.35;
      ctx.globalAlpha = (p.livre ? 0.35 : 0.9) * brilho * (1 - exp * 0.5);
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x, p.y, p.r * 1.6, p.r * 1.6);
    }
    ctx.globalAlpha = 1;
  }

  function loop(t) {
    if (!visivel || parado) return void (rodando = false);
    desenhar(t);
    requestAnimationFrame(loop);
  }
  function iniciar() {
    if (rodando || reduzido) return;
    rodando = true;
    requestAnimationFrame(loop);
  }

  const mover = (e) => {
    const r = canvas.getBoundingClientRect();
    ponteiro.x = e.clientX - r.left;
    ponteiro.y = e.clientY - r.top;
    ponteiro.ativo = true;
  };
  secao.addEventListener('pointermove', mover, { passive: true });
  secao.addEventListener('pointerdown', mover, { passive: true });
  secao.addEventListener('pointerleave', () => (ponteiro.ativo = false));
  secao.addEventListener('pointerup', (e) => e.pointerType !== 'mouse' && (ponteiro.ativo = false));

  new IntersectionObserver(([en]) => {
    visivel = en.isIntersecting;
    if (visivel) iniciar();
  }).observe(secao);

  let timer, largura = innerWidth;
  const redimensionar = () => {
    // No celular, a barra do navegador muda a altura ao rolar: só remonta se a largura mudar
    if (innerWidth === largura) return;
    largura = innerWidth;
    clearTimeout(timer);
    timer = setTimeout(montar, 200);
  };
  addEventListener('resize', redimensionar);

  (document.fonts?.load ? document.fonts.load('italic 100px "Instrument Serif"').catch(() => {}) : Promise.resolve()).then(() => {
    montar();
    iniciar();
  });
  return () => {
    parado = true;
    removeEventListener('resize', redimensionar);
    document.documentElement.classList.remove('campo-ativo');
  };
}
