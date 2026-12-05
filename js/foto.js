/* --------------------------------------------------------------------------
   Recorte da foto do operador: arrastar para enquadrar, pinça/roda/slider
   para aproximar. Exporta um JPEG 4:3 (usado no HUD e no certificado).
   -------------------------------------------------------------------------- */

const SAIDA_L = 600;
const SAIDA_A = 450;

function carregarImagem(arquivo) {
  return new Promise((ok, falha) => {
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = () => ok({ img, url });
    img.onerror = () => { URL.revokeObjectURL(url); falha(new Error('Imagem inválida')); };
    img.src = url;
  });
}

export async function recortarFoto(arquivo) {
  const { img, url } = await carregarImagem(arquivo);
  const dlg = document.createElement('dialog');
  dlg.className = 'modal modal--recorte';
  dlg.setAttribute('aria-labelledby', 'titulo-recorte');
  dlg.innerHTML = `
    <div class="modal__corpo">
      <p class="rotulo">identidade do operador</p>
      <h2 id="titulo-recorte" class="modal__titulo">Enquadre sua foto</h2>
      <p class="modal__texto">Arraste para posicionar e use o controle (ou a pinça) para aproximar. É assim que você vai aparecer no HUD da sala de comando e no certificado.</p>
      <div class="recorte__janela" tabindex="0" aria-label="Área de enquadramento. Use as setas para mover e + ou - para aproximar.">
        <img class="recorte__img" alt="" draggable="false">
        <span class="recorte__grade" aria-hidden="true"></span>
      </div>
      <label class="recorte__zoom"><span>zoom</span><input type="range" min="1" max="4" step="0.01" value="1"></label>
      <div class="modal__acoes">
        <button type="button" class="botao botao--linha" data-acao="cancelar">Cancelar</button>
        <button type="button" class="botao botao--cheio" data-acao="ok">Usar esta foto</button>
      </div>
    </div>`;
  document.body.append(dlg);
  const janela = dlg.querySelector('.recorte__janela');
  const el = dlg.querySelector('.recorte__img');
  const zoom = dlg.querySelector('input[type=range]');
  el.src = url;
  dlg.showModal();

  let L = 0, A = 0, base = 1, z = 1, x = 0, y = 0;
  const nw = img.naturalWidth, nh = img.naturalHeight;

  function medir() {
    const r = janela.getBoundingClientRect();
    L = r.width; A = r.height;
    base = Math.max(L / nw, A / nh);
  }
  function limitar() {
    const s = base * z;
    x = Math.min(0, Math.max(L - nw * s, x));
    y = Math.min(0, Math.max(A - nh * s, y));
  }
  function aplicar() {
    limitar();
    const s = base * z;
    el.style.width = nw + 'px';
    el.style.height = nh + 'px';
    el.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
  }
  function zoomEm(novo, cx = L / 2, cy = A / 2) {
    novo = Math.min(4, Math.max(1, novo));
    const s0 = base * z, s1 = base * novo;
    x = cx - ((cx - x) / s0) * s1;
    y = cy - ((cy - y) / s0) * s1;
    z = novo;
    zoom.value = z;
    aplicar();
  }

  medir();
  x = (L - nw * base) / 2;
  y = (A - nh * base) / 2;
  aplicar();
  const aoRedimensionar = () => { const cx = -x / (base * z), cy = -y / (base * z); medir(); x = -cx * base * z; y = -cy * base * z; aplicar(); };
  addEventListener('resize', aoRedimensionar);

  const pts = new Map();
  let ultimaDist = 0;
  janela.addEventListener('pointerdown', (e) => {
    janela.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  janela.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    const ant = pts.get(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      x += e.clientX - ant.x;
      y += e.clientY - ant.y;
      aplicar();
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (ultimaDist) {
        const r = janela.getBoundingClientRect();
        zoomEm(z * (d / ultimaDist), (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      }
      ultimaDist = d;
    }
  });
  const soltar = (e) => { pts.delete(e.pointerId); if (pts.size < 2) ultimaDist = 0; };
  janela.addEventListener('pointerup', soltar);
  janela.addEventListener('pointercancel', soltar);
  janela.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = janela.getBoundingClientRect();
    zoomEm(z * (e.deltaY < 0 ? 1.08 : 0.92), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  janela.addEventListener('keydown', (e) => {
    const passo = 12;
    if (e.key === 'ArrowLeft') x += passo;
    else if (e.key === 'ArrowRight') x -= passo;
    else if (e.key === 'ArrowUp') y += passo;
    else if (e.key === 'ArrowDown') y -= passo;
    else if (e.key === '+' || e.key === '=') return zoomEm(z * 1.1);
    else if (e.key === '-') return zoomEm(z / 1.1);
    else return;
    e.preventDefault();
    aplicar();
  });
  zoom.addEventListener('input', () => zoomEm(parseFloat(zoom.value)));

  return new Promise((ok) => {
    const fechar = (valor) => {
      removeEventListener('resize', aoRedimensionar);
      dlg.close();
      dlg.remove();
      URL.revokeObjectURL(url);
      ok(valor);
    };
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); fechar(null); });
    dlg.querySelector('[data-acao=cancelar]').onclick = () => fechar(null);
    dlg.querySelector('[data-acao=ok]').onclick = () => {
      const s = base * z;
      const c = document.createElement('canvas');
      c.width = SAIDA_L;
      c.height = SAIDA_A;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, -x / s, -y / s, L / s, A / s, 0, 0, SAIDA_L, SAIDA_A);
      fechar(c.toDataURL('image/jpeg', 0.86));
    };
  });
}
