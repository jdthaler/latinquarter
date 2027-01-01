// sw.js: Latin Quarter offline. The browser keeps one release's files as a
// set and serves them from there, so a page never mixes two releases. Bump
// CACHE on every release, in step with js/version.js and package.json
// (test/site.test.mjs checks that, and that the list is complete).

const CACHE = 'latinquarter-0.5.0';
const ASSETS = [
  './', 'index.html', 'maths/', 'maths/index.html', 'manifest.webmanifest',
  'css/fonts.css', 'css/game.css', 'css/looks.css', 'css/page.css',
  'js/app.js', 'js/art.js', 'js/drag.js', 'js/edges.js', 'js/groups.js', 'js/looks.js', 'js/maths.js', 'js/moves.js', 'js/newgame.js', 'js/puzzle.js', 'js/robot.js', 'js/settings.js', 'js/stats.js', 'js/store.js', 'js/version.js',
  'img/facade.svg', 'img/entrance.svg', 'img/plan.svg',
  'icons/icon-64.png', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'fonts/alegreya-sans-500.woff2', 'fonts/alegreya-sans-700.woff2', 'fonts/alegreya-sans-800.woff2', 'fonts/amarante-400.woff2',
  'fonts/barlow-semi-condensed-500.woff2', 'fonts/barlow-semi-condensed-600.woff2', 'fonts/barlow-semi-condensed-700.woff2',
  'fonts/grenze-400.woff2', 'fonts/grenze-600.woff2', 'fonts/grenze-gotisch-600.woff2', 'fonts/hind-500.woff2', 'fonts/hind-600.woff2', 'fonts/hind-700.woff2', 'fonts/kalam-400.woff2', 'fonts/kalam-700.woff2', 'fonts/yeseva-one-400.woff2',
];

self.addEventListener('install', (e) => e.waitUntil(
  caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))),
));
// a new release waits until the page says it can take over (js/app.js)
self.addEventListener('message', (e) => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('latinquarter-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
