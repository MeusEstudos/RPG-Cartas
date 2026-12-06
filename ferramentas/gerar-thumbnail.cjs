// Gera assets/thumbnail.jpg (1200×630, proporção 1,91:1), a imagem de compartilhamento
// usada pelo WhatsApp, LinkedIn, Discord e X (meta tags og:image e twitter:image).
//
// Uso:  1) sirva a pasta do jogo:  python3 -m http.server 8000
//       2) node ferramentas/gerar-thumbnail.cjs [http://localhost:8000/]
// Requer Playwright com Chromium. Mantenha o arquivo abaixo de 300 KB (o WhatsApp
// ignora imagens grandes) e, depois de trocar a imagem, aumente o ?v= das meta tags
// og:image e twitter:image no index.html.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')

const base = process.argv[2] || 'http://localhost:8000/'
const saida = path.join(__dirname, '..', 'assets', 'thumbnail.jpg')

// Carta no mesmo estilo do jogo (usa as classes de css/estilo.css)
const carta = (id, nome, titulo, estilo) => `<div class="carta" style="--cor:#22e6ff;position:absolute;width:210px;${estilo}">
  <div class="carta__arte"><img src="assets/personagens/${id}.jpg"></div>
  <div class="carta__info"><div class="carta__nome">${nome}</div><div class="carta__titulo">${titulo}</div></div></div>`

;(async () => {
  const navegador = await chromium.launch()
  const pagina = await navegador.newPage({ viewport: { width: 1200, height: 630 } })
  await pagina.goto(base + 'manifest.json') // abre a origem do servidor para os caminhos relativos carregarem
  await pagina.setContent(`<!doctype html><html><head><base href="${base}"><link rel="stylesheet" href="css/estilo.css"></head>
  <body style="width:1200px;height:630px;overflow:hidden;position:relative;margin:0">
    <div style="position:absolute;inset:0;background:url(assets/tabuleiro.jpg) center/cover;filter:brightness(.5) saturate(1.2)"></div>
    <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(5,7,13,.95) 0%,rgba(5,7,13,.75) 45%,rgba(5,7,13,.1) 100%)"></div>
    <div style="position:absolute;left:64px;top:70px;width:600px">
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:28px">
        <img src="assets/icones/favicon.svg" width="54" height="54" style="filter:drop-shadow(0 0 8px #22e6ff)">
        <span style="font:400 15px 'JetBrains Mono';color:#22e6ff;letter-spacing:.2em">RPG DE CARTAS · OFFLINE · PWA</span></div>
      <h1 style="font:700 92px/0.95 Rajdhani;text-transform:uppercase;margin:0">Protocolo<br>Produção</h1>
      <div style="font:700 44px Rajdhani;color:#22e6ff;text-shadow:0 0 22px #22e6ff;letter-spacing:.08em;text-transform:uppercase;margin-top:8px">Arquitetos do Caos</div>
      <p style="color:#c9d8e6;font-size:22px;margin-top:22px;max-width:520px">12 cartas · 6 frentes de batalha reais · 3 fichas de hot-swap. Mantenha o sistema no ar.</p>
    </div>
    <div style="position:absolute;left:640px;top:0;width:560px;height:630px">
      ${carta('java', 'Java', 'Cavaleiro Corporativo', 'left:300px;top:120px;transform:rotate(9deg)')}
      ${carta('typescript', 'TypeScript', 'Guardiã dos Tipos', 'left:200px;top:90px;transform:rotate(3deg)')}
      ${carta('javascript', 'JavaScript', 'Trapaceira Ubíqua', 'left:90px;top:110px;transform:rotate(-4deg)')}
      ${carta('python', 'Python', 'Feitiço da Biblioteca Infinita', 'left:-10px;top:150px;transform:rotate(-10deg)')}
    </div>
  </body></html>`)
  await pagina.waitForLoadState('networkidle')
  await pagina.evaluate(() => document.fonts.ready)
  await pagina.screenshot({ path: saida, type: 'jpeg', quality: 86 })
  await navegador.close()
  const kb = Math.round(fs.statSync(saida).size / 1024)
  console.log(`thumbnail.jpg gerado: ${kb} KB${kb > 300 ? ' (ACIMA de 300 KB: reduza a qualidade)' : ''}`)
})()
