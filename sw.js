// sw.js: Latin Quarter offline. The browser keeps one release's files as a
// set and serves them from there, so a page never mixes two releases. Bump
// CACHE on every release, in step with js/version.js and package.json
// (test/site.test.mjs checks that, and that the list is complete).

const CACHE = 'latinquarter-0.10.0';
const ASSETS = [
  './', 'index.html', 'maths/', 'maths/index.html', 'strategie/', 'strategie/index.html', 'manifest.webmanifest',
  'css/fonts.css', 'css/game.css', 'css/metro.css', 'css/page.css',
  'js/app.js', 'js/drag.js', 'js/groups.js', 'js/lessons.js', 'js/lines.js', 'js/maker.js', 'js/maths.js', 'js/mode.js', 'js/moves.js', 'js/newgame.js', 'js/object.js', 'js/picture.js', 'js/puzzle.js', 'js/rectangles.js', 'js/robot.js', 'js/settings.js', 'js/stats.js', 'js/store.js', 'js/strategy.js', 'js/tour.js', 'js/version.js',
  'img/tiles.svg', 'img/tiles-dark.svg', 'img/frame.svg', 'img/frame-dark.svg', 'img/ear.svg', 'img/ear-dark.svg', 'img/crest.svg', 'img/crest-dark.svg',
  'icons/icon-64.png', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'fonts/hind-500.woff2', 'fonts/hind-600.woff2', 'fonts/hind-700.woff2',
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
