/* Service worker: o jogo inteiro fica em cache no primeiro acesso e funciona
   sem internet. Caminhos relativos ao escopo (funciona em /RPG-Cartas/). */
const VERSAO = 'rpg-cartas-v1';
const ARQUIVOS = [
  './',
  './index.html',
  './manifest.json',
  './favicon.ico',
  './css/estilo.css',
  './js/app.js',
  './js/motor.js',
  './js/armazem.js',
  './js/carta.js',
  './js/foto.js',
  './js/campo.js',
  './js/dados/cartas.js',
  './js/dados/missoes.js',
  './js/dados/conceitos.js',
  './js/dados/rotulos.js',
  './fontes/instrument-serif-latin-400-normal.woff2',
  './fontes/instrument-serif-latin-400-italic.woff2',
  './fontes/space-grotesk-latin-300-normal.woff2',
  './fontes/space-grotesk-latin-400-normal.woff2',
  './fontes/space-grotesk-latin-500-normal.woff2',
  './fontes/space-grotesk-latin-600-normal.woff2',
  './fontes/jetbrains-mono-latin-400-normal.woff2',
  './fontes/jetbrains-mono-latin-600-normal.woff2',
  './assets/icones/favicon.svg',
  './assets/icones/favicon-16.png',
  './assets/icones/favicon-32.png',
  './assets/icones/apple-touch-icon.png',
  './assets/icones/icon-192.png',
  './assets/icones/icon-512.png',
  './assets/icones/icon-maskable-192.png',
  './assets/icones/icon-maskable-512.png',
  './assets/thumbnail.jpg',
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
