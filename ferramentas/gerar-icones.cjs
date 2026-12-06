// Gera favicon e ícones do PWA a partir de assets/icones/favicon.svg.
//
// Uso:  node ferramentas/gerar-icones.cjs
// Requer Node 18+ e Playwright com Chromium (npm i -D playwright && npx playwright install chromium).
// Depois rode `python3 ferramentas/gerar-ico.py` para montar o favicon.ico (16/32/48) com Pillow.
//
// Saídas em assets/icones: favicon-16/32.png, apple-touch-icon.png (180), icon-192/512.png
// e icon-maskable-192/512.png (com margem de 20% para os recortes do Android).
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const pasta = path.join(__dirname, '..', 'assets', 'icones')
const svg = fs.readFileSync(path.join(pasta, 'favicon.svg'), 'utf8').replace('<svg ', '<svg width="100%" height="100%" ')

;(async () => {
  const navegador = await chromium.launch()
  const pagina = await navegador.newPage()
  // fundo: transparente (favicons), escuro (ícones de app); mascaravel: margem maior
  async function gerar (tamanho, arquivo, { fundo = false, mascaravel = false } = {}) {
    await pagina.setViewportSize({ width: tamanho, height: tamanho })
    const margem = mascaravel ? tamanho * 0.2 : fundo ? tamanho * 0.1 : 0
    const cor = fundo || mascaravel ? 'radial-gradient(circle at 50% 40%,#0d1d38,#05070d)' : 'transparent'
    await pagina.setContent(`<body style="margin:0;width:${tamanho}px;height:${tamanho}px;display:grid;place-items:center;background:${cor}">
      <div style="width:${tamanho - 2 * margem}px;height:${tamanho - 2 * margem}px;filter:drop-shadow(0 0 ${tamanho / 40}px #22e6ff)">${svg}</div></body>`)
    await pagina.screenshot({ path: path.join(pasta, arquivo), omitBackground: !(fundo || mascaravel) })
  }
  await gerar(16, 'favicon-16.png')
  await gerar(32, 'favicon-32.png')
  await gerar(48, 'favicon-48.png') // usado só para montar o .ico
  await gerar(180, 'apple-touch-icon.png', { fundo: true })
  await gerar(192, 'icon-192.png', { fundo: true })
  await gerar(512, 'icon-512.png', { fundo: true })
  await gerar(192, 'icon-maskable-192.png', { mascaravel: true })
  await gerar(512, 'icon-maskable-512.png', { mascaravel: true })
  await navegador.close()
  console.log('Ícones gerados em', pasta)
})()
