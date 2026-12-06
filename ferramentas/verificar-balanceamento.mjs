// Verifica o balanceamento da campanha com um solucionador exaustivo.
//
// Uso:  node ferramentas/verificar-balanceamento.mjs [id1,id2,...,id12]
//   Sem argumento: sorteia 300 squads "planejados" (duas necessidades principais de cada
//   frente) e 300 squads aleatórios, e mostra quantos têm um caminho de vitória sem hot-swap.
//   Com 12 ids: diz se aquele squad pode vencer e mostra uma formação vencedora por frente.
//
// O solucionador testa as 495 formações de 4 cartas em cada frente e respeita a regra de
// escalar todas as 12 cartas ao longo da campanha. Rode sempre que mudar pesos, danos,
// limiares ou constantes de js/campanha.js. Referência atual: planejados ~100%, aleatórios ~0%.
import { cartas } from '../js/dados/cartas.js'
import { frentes } from '../js/dados/frentes.js'
import { resolver } from '../js/campanha.js'

const combos = []
for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) for (let d = c + 1; d < 12; d++) combos.push([a, b, c, d])
const contarBits = x => { let n = 0; while (x) { x &= x - 1; n++ } return n }

/** Devolve a lista de formações vencedoras (uma por frente) ou null se o squad não tem saída. */
export function resolverSquad (squad) {
  const vitorias = frentes.map(f => combos
    .map(cm => ({ cm, r: resolver(f, cm.map(i => squad[i])) }))
    .filter(x => x.r.venceu)
    .sort((a, b) => b.r.estabilidade - a.r.estabilidade))
  const falhou = new Set()
  function busca (k, usadas, caminho) {
    if (k === frentes.length) return caminho
    const chave = k + ':' + usadas
    if (falhou.has(chave)) return null
    for (const { cm, r } of vitorias[k]) {
      const u = cm.reduce((m, i) => m | 1 << i, usadas)
      if (12 - contarBits(u) > (frentes.length - 1 - k) * 4) continue // sobrariam cartas sem vaga
      const achou = busca(k + 1, u, [...caminho, { formacao: cm.map(i => squad[i]), estabilidade: r.estabilidade }])
      if (achou) return achou
    }
    falhou.add(chave)
    return null
  }
  return busca(0, 0, [])
}

const arg = process.argv[2]
if (arg) {
  const squad = arg.split(',')
  const desconhecidas = squad.filter(id => !cartas.some(c => c.id === id))
  if (squad.length !== 12 || desconhecidas.length) { console.error('Informe 12 ids válidos.', desconhecidas); process.exit(1) }
  const plano = resolverSquad(squad)
  if (!plano) console.log('Este squad NÃO tem caminho de vitória sem hot-swap.')
  else plano.forEach((p, i) => console.log(`F0${i + 1}  ${p.estabilidade}%  ${p.formacao.join(', ')}`))
} else {
  const sortear = a => a[Math.floor(Math.random() * a.length)]
  const todasDosGrupos = [...new Set(frentes.flatMap(f => f.grupos.flatMap(g => g.cartas)))]
  let planejados = 0; let aleatorios = 0; const N = 300
  for (let n = 0; n < N; n++) {
    const s = new Set()
    for (const f of frentes) for (const g of [...f.grupos].sort((a, b) => b.peso - a.peso).slice(0, 2)) s.add(sortear(g.cartas))
    for (const id of [...todasDosGrupos].sort(() => Math.random() - 0.5)) { if (s.size >= 12) break; s.add(id) }
    if (resolverSquad([...s].slice(0, 12))) planejados++
    if (resolverSquad([...cartas.map(c => c.id)].sort(() => Math.random() - 0.5).slice(0, 12))) aleatorios++
  }
  console.log(`Squads planejados com vitória possível: ${planejados}/${N}`)
  console.log(`Squads aleatórios com vitória possível: ${aleatorios}/${N}`)
}
