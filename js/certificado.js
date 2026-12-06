// Certificado ilustrativo em PNG, desenhado num canvas de 2000×1414 (proporção A4 deitada).
// A versão em HTML, usada para imprimir/salvar em PDF, fica na tela "certificado" de app.js.
// gerarPNG recebe { nome, foto, patente, resumo, conquistas, fortes, melhorar, data, id }.

const W = 2000; const H = 1414

function carregarImg (src) {
  return new Promise(ok => {
    if (!src) return ok(null)
    const i = new Image()
    i.onload = () => ok(i)
    i.onerror = () => ok(null)
    i.src = src
  })
}

function quebrar (ctx, texto, largura) {
  const palavras = texto.split(/\s+/); const linhas = []; let atual = ''
  for (const p of palavras) {
    const t = atual ? atual + ' ' + p : p
    if (ctx.measureText(t).width > largura && atual) { linhas.push(atual); atual = p } else atual = t
  }
  if (atual) linhas.push(atual)
  return linhas
}

function hexagono (ctx, cx, cy, r) {
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + i * Math.PI / 3
    ctx[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a), cy + r * Math.sin(a))
  }
  ctx.closePath()
}

export async function gerarPNG (d) {
  await Promise.all([
    document.fonts.load('700 40px Rajdhani'), document.fonts.load('400 20px "Space Grotesk"'),
    document.fonts.load('400 20px "JetBrains Mono"'), document.fonts.load('600 20px "JetBrains Mono"'),
  ]).catch(() => {})
  const [fundo, foto] = await Promise.all([carregarImg('./assets/tabuleiro.jpg'), carregarImg(d.foto)])
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const ctx = c.getContext('2d')
  const ciano = '#22e6ff'; const roxo = '#b04dff'; const ambar = '#ffae2b'

  ctx.fillStyle = '#04070e'; ctx.fillRect(0, 0, W, H)
  if (fundo) { ctx.globalAlpha = 0.1; ctx.drawImage(fundo, 0, 0, W, H); ctx.globalAlpha = 1 }
  let g = ctx.createRadialGradient(W / 2, 0, 50, W / 2, 0, W * 0.7)
  g.addColorStop(0, 'rgba(34,230,255,.22)'); g.addColorStop(1, 'rgba(4,7,14,0)')
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = 'rgba(34,230,255,.06)'; ctx.lineWidth = 1
  for (let x = 0; x < W; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke() }
  for (let y = 0; y < H; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke() }

  ctx.shadowColor = ciano; ctx.shadowBlur = 24
  ctx.strokeStyle = ciano; ctx.lineWidth = 4; ctx.strokeRect(30, 30, W - 60, H - 60)
  ctx.shadowBlur = 0
  ctx.strokeStyle = 'rgba(176,77,255,.6)'; ctx.lineWidth = 2; ctx.strokeRect(54, 54, W - 108, H - 108)

  // topo
  ctx.strokeStyle = ciano; ctx.lineWidth = 5; hexagono(ctx, 140, 140, 40); ctx.stroke()
  ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(128, 124); ctx.lineTo(112, 140); ctx.lineTo(128, 156); ctx.moveTo(152, 124); ctx.lineTo(168, 140); ctx.lineTo(152, 156); ctx.stroke()
  ctx.strokeStyle = ambar; ctx.beginPath(); ctx.moveTo(146, 118); ctx.lineTo(134, 162); ctx.stroke()
  ctx.font = '700 34px Rajdhani'; ctx.fillStyle = ciano; ctx.textBaseline = 'middle'
  ctx.fillText('PROTOCOLO // PRODUÇÃO', 200, 132)
  ctx.font = '400 22px "JetBrains Mono"'; ctx.fillStyle = '#6b7f96'
  ctx.fillText('Arquitetos do Caos · RPG de Cartas', 200, 166)
  ctx.textAlign = 'right'; ctx.fillText(`ID ${d.id}`, W - 110, 132); ctx.fillText(d.data, W - 110, 166)

  // centro
  ctx.textAlign = 'center'
  ctx.font = '600 26px "JetBrains Mono"'; ctx.fillStyle = roxo
  ctx.fillText('C E R T I F I C A D O   I L U S T R A T I V O', W / 2, 300)
  ctx.font = '700 72px Rajdhani'; ctx.fillStyle = '#e6f4ff'
  ctx.fillText('CAMPANHA CONCLUÍDA EM PRODUÇÃO', W / 2, 380)
  let nx = W / 2
  ctx.font = '700 120px Rajdhani'
  const ln = ctx.measureText(d.nome).width
  if (foto) {
    const r = 70; const fx = W / 2 - ln / 2 - r - 20
    nx = W / 2 + r + 10
    ctx.save(); ctx.beginPath(); ctx.arc(fx, 520, r, 0, Math.PI * 2); ctx.clip()
    const s = Math.max(2 * r / foto.width, 2 * r / foto.height)
    ctx.drawImage(foto, fx - foto.width * s / 2, 520 - foto.height * s / 2, foto.width * s, foto.height * s); ctx.restore()
    ctx.strokeStyle = ciano; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(fx, 520, r, 0, Math.PI * 2); ctx.stroke()
  }
  ctx.shadowColor = ciano; ctx.shadowBlur = 30; ctx.fillStyle = ciano
  ctx.fillText(d.nome, nx, 520); ctx.shadowBlur = 0
  ctx.font = '700 54px Rajdhani'; ctx.fillStyle = ambar
  ctx.fillText(`PATENTE: ${d.patente.toUpperCase()}`, W / 2, 640)
  ctx.font = '400 30px "Space Grotesk"'; ctx.fillStyle = '#9fb3c8'
  quebrar(ctx, d.resumo, 1450).forEach((l, i) => ctx.fillText(l, W / 2, 712 + i * 42))

  // colunas
  const colunas = [['CONQUISTAS', d.conquistas], ['HABILIDADES INATAS', d.fortes], ['PONTOS A MELHORAR', d.melhorar]]
  const cw = (W - 260) / 3
  ctx.textAlign = 'left'
  colunas.forEach(([t, itens], i) => {
    const x = 130 + i * cw; let y = 880
    ctx.font = '600 24px "JetBrains Mono"'; ctx.fillStyle = ciano; ctx.fillText(t, x, y)
    ctx.strokeStyle = 'rgba(34,230,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + 22); ctx.lineTo(x + cw - 50, y + 22); ctx.stroke()
    y += 64; ctx.font = '400 25px "Space Grotesk"'; ctx.fillStyle = '#e6f4ff'
    for (const it of itens.slice(0, 5)) {
      const ls = quebrar(ctx, it, cw - 90)
      ctx.fillStyle = i === 2 ? ambar : '#3dffa2'; ctx.fillText('▸', x, y); ctx.fillStyle = '#e6f4ff'
      ls.forEach((l, k) => ctx.fillText(l, x + 32, y + k * 32))
      y += ls.length * 32 + 12
    }
  })

  // rodapé
  ctx.textAlign = 'center'; ctx.font = '700 34px Rajdhani'; ctx.fillStyle = '#e6f4ff'
  ctx.strokeStyle = 'rgba(120,220,255,.4)'; ctx.beginPath(); ctx.moveTo(W / 2 - 220, 1250); ctx.lineTo(W / 2 + 220, 1250); ctx.stroke()
  ctx.fillText('O MESTRE', W / 2, 1282)
  ctx.font = '400 20px "JetBrains Mono"'; ctx.fillStyle = '#6b7f96'
  ctx.fillText('Narrador do Protocolo Produção · documento ilustrativo, sem valor acadêmico', W / 2, 1318)

  return new Promise(ok => c.toBlob(ok, 'image/png'))
}

export async function baixarPNG (d) {
  const blob = await gerarPNG(d)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = `certificado-protocolo-producao-${d.nome.toLowerCase().normalize('NFD').replace(/[^\w]+/g, '-')}.png`
  document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
