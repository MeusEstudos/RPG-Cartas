/* Service worker: o jogo inteiro fica em cache no primeiro acesso e funciona
   sem internet. Os caminhos são relativos ao escopo, então o jogo funciona em
   qualquer subpasta do GitHub Pages (hoje /RPG-LP-Cartas/).

   Manutenção: sempre que mudar qualquer arquivo publicado, aumente VERSAO
   (rpg-cartas-vN) para que quem já instalou receba a atualização. Ao criar,
   renomear ou apagar um arquivo, atualize também a lista ARQUIVOS. */
const VERSAO = 'rpg-cartas-v7';
const ARQUIVOS = [
  './',
  './index.html',
  './manifest.json',
  './favicon.ico',
  './css/estilo.css',
  './js/app.js',
  './js/armazem.js',
  './js/campanha.js',
  './js/certificado.js',
  './js/foto.js',
  './js/dados/cartas.js',
  './js/dados/frentes.js',
  './js/dados/taverna.js',
  './fontes/jetbrains-mono-latin-400-normal.woff2',
  './fontes/jetbrains-mono-latin-600-normal.woff2',
  './fontes/rajdhani-latin-500-normal.woff2',
  './fontes/rajdhani-latin-600-normal.woff2',
  './fontes/rajdhani-latin-700-normal.woff2',
  './fontes/space-grotesk-latin-400-normal.woff2',
  './fontes/space-grotesk-latin-500-normal.woff2',
  './fontes/space-grotesk-latin-600-normal.woff2',
  './assets/icones/apple-touch-icon.png',
  './assets/icones/favicon-16.png',
  './assets/icones/favicon-32.png',
  './assets/icones/favicon.svg',
  './assets/icones/icon-192.png',
  './assets/icones/icon-512.png',
  './assets/icones/icon-maskable-192.png',
  './assets/icones/icon-maskable-512.png',
  './assets/selos/licenca-cc-by-nc-sa-4.0.svg',
  './assets/tabuleiro.jpg',
  './assets/thumbnail.jpg',
  './assets/personagens/ai.jpg',
  './assets/personagens/angular.jpg',
  './assets/personagens/api.jpg',
  './assets/personagens/assembly.jpg',
  './assets/personagens/aws.jpg',
  './assets/personagens/bash.jpg',
  './assets/personagens/c.jpg',
  './assets/personagens/cicd.jpg',
  './assets/personagens/cobol.jpg',
  './assets/personagens/codereview.jpg',
  './assets/personagens/cpp.jpg',
  './assets/personagens/csharp.jpg',
  './assets/personagens/css.jpg',
  './assets/personagens/cybersec.jpg',
  './assets/personagens/docker.jpg',
  './assets/personagens/elixir.jpg',
  './assets/personagens/flutter.jpg',
  './assets/personagens/git.jpg',
  './assets/personagens/go.jpg',
  './assets/personagens/graphql.jpg',
  './assets/personagens/haskell.jpg',
  './assets/personagens/html.jpg',
  './assets/personagens/java.jpg',
  './assets/personagens/javascript.jpg',
  './assets/personagens/julia.jpg',
  './assets/personagens/kotlin.jpg',
  './assets/personagens/kubernetes.jpg',
  './assets/personagens/linux.jpg',
  './assets/personagens/lua.jpg',
  './assets/personagens/mongo.jpg',
  './assets/personagens/nodejs.jpg',
  './assets/personagens/observabilidade.jpg',
  './assets/personagens/php.jpg',
  './assets/personagens/python.jpg',
  './assets/personagens/qa.jpg',
  './assets/personagens/r.jpg',
  './assets/personagens/react.jpg',
  './assets/personagens/ruby.jpg',
  './assets/personagens/rust.jpg',
  './assets/personagens/scrum.jpg',
  './assets/personagens/seguranca.jpg',
  './assets/personagens/solidity.jpg',
  './assets/personagens/sql.jpg',
  './assets/personagens/svelte.jpg',
  './assets/personagens/swift.jpg',
  './assets/personagens/terraform.jpg',
  './assets/personagens/typescript.jpg',
  './assets/personagens/uml.jpg',
  './assets/personagens/unity.jpg',
  './assets/personagens/ux.jpg',
  './assets/personagens/vue.jpg',
  './assets/personagens/zig.jpg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSAO)
      .then((c) => c.addAll(ARQUIVOS.map((a) => new Request(new URL(a, self.registration.scope), { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('rpg-cartas-') && k !== VERSAO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Navegação: rede primeiro (para pegar atualizações), cache como reserva offline
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => {
          const copia = r.clone();
          caches.open(VERSAO).then((c) => c.put(new URL('./index.html', self.registration.scope), copia));
          return r;
        })
        .catch(() => caches.match(new URL('./index.html', self.registration.scope)))
    );
    return;
  }

  // Demais arquivos: cache primeiro, atualizando em segundo plano
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((emCache) => {
      const daRede = fetch(req)
        .then((r) => {
          if (r.ok) {
            const copia = r.clone();
            caches.open(VERSAO).then((c) => c.put(req, copia));
          }
          return r;
        })
        .catch(() => emCache);
      return emCache || daRede;
    })
  );
});
