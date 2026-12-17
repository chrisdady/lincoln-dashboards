/* Dashboard service worker: keeps an offline copy of this folder's (encrypted) files.
 * Start file, lock settings, app and data: fresh from the network when there is signal (up to 4 s),
 * saved for next time; with no signal the saved copy is used. Stored files (PDFs, images,
 * fonts, icons) never change under the same name, so the saved copy is used first.
 * Only this folder's caches (prefix below) are ever touched. */
const VERSION = '2cf11bc75f9b8ffb';
const PREFIX = 'dl-020b89dc61d6-';
const CACHE = PREFIX + VERSION;
const FILES = [
 "./",
 "./_blob/003799fc385e3bbd4af801122357a243.png.enc",
 "./_blob/04d7d93c0d35d66aa2c9270c078e03eb.png.enc",
 "./_blob/18e56e7e143258949f92a71de3ac9289.png.enc",
 "./_blob/1a6389c23424343c4c5ad3dc284f01d2.jpg.enc",
 "./_blob/3c27c317b346e3d203ba2a5dda86edfc.png.enc",
 "./_blob/50441ecbd5414c4ab60a2a0fa4ec47f0.png.enc",
 "./_blob/5218f6ac3709238a118d86c073c6ace1.png.enc",
 "./_blob/5429828822bdf2c097856d7251afafe2.png.enc",
 "./_blob/6d836709f3e0ea94adb052d0a7ca944f.jpg.enc",
 "./_blob/7d362ee71b059f3c0646a9966cdeab73.png.enc",
 "./_blob/7fe7b125219c3ffce47cf4cb16b189a4.png.enc",
 "./_blob/8228d1ac05eff4c7ff537f7ed5e183a8.png.enc",
 "./_blob/866c8a347aab417e62a717039020847c.jpg.enc",
 "./_blob/8b0b22d2cadd57c1a83141bcf77c353c.jpg.enc",
 "./_blob/8cfc9cef8185680ef8a9df1bfa6e5118.jpg.enc",
 "./_blob/91a1601c27f03d734cf429639f094d93.png.enc",
 "./_blob/92b19bdb166c82f571912c34a70d07e9.png.enc",
 "./_blob/9a54bc180ec5e9018000023e6b17572c.png.enc",
 "./_blob/9c6985f551f9bfb8ca34b9932e24a4b5.png.enc",
 "./_blob/ac64d0fe5f81f1a640c2682c643dcdc8.png.enc",
 "./_blob/b2624afbb659ee7cdf5550743997870e.pdf.enc",
 "./_blob/c1f5e7b4965d43f570aef451239201be.jpg.enc",
 "./_blob/cd80ba9bdb874ad2814c747e8355cdf2.png.enc",
 "./_blob/d33a096a4fe9cea8b888c241bf35c03d.png.enc",
 "./_blob/ddb65ada93f37069f60f8ec1de560f62.png.enc",
 "./_blob/e3de9deb8fe2618a50230f4be12c872c.png.enc",
 "./_blob/e6bd1af28fe4b24729d713bd7fca694f.pdf.enc",
 "./_blob/ee6103bde09ebc1638f7e932ad41d49d.png.enc",
 "./_blob/efacc26a501808330da28df1b52d6045.png.enc",
 "./_blob/fd135fc2ede3a48bb5fc88d17c0e970a.png.enc",
 "./_blob/ff59207854b035574d3c26e187f26b5f.png.enc",
 "./_blob/ff64f2bfb2dc73d3a5f712f24e6ee146.png.enc",
 "./app.enc",
 "./data/datasets.json.enc",
 "./data/db.json.enc",
 "./data/game_reports.json.enc",
 "./data/games.json.enc",
 "./data/local_games.json.enc",
 "./data/player_games.json.enc",
 "./data/player_notes.json.enc",
 "./data/players_watch.json.enc",
 "./data/rosters.json.enc",
 "./data/school_games.json.enc",
 "./data/scouting.json.enc",
 "./data/standings.json.enc",
 "./data/team_games.json.enc",
 "./fonts/DMSans-latin-wght.woff2",
 "./fonts/Literata-latin-wght.woff2",
 "./fonts/OFL-DMSans.txt",
 "./fonts/OFL-Literata.txt",
 "./fonts/fonts.css",
 "./forget.html",
 "./icons/icon-180.png",
 "./icons/icon-192.png",
 "./icons/icon-512.png",
 "./index.html",
 "./lock.json",
 "./manifest.webmanifest"
];
const WAIT_MS = 4000;
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
function fresh(req, key) {
  return caches.open(CACHE).then((c) => new Promise((resolve) => {
    let done = false;
    const finish = (r) => { if (!done) { done = true; resolve(r); } };
    fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then((r) => {
      if (r.ok) { c.put(key, r.clone()); finish(r); } else c.match(key).then((m) => finish(m || r));
    }, () => c.match(key).then((m) => finish(m || Response.error())));
    setTimeout(() => c.match(key).then((m) => { if (m) finish(m); }), WAIT_MS);
  }));
}
function saved(req) {
  return caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }).then((r) => r || fetch(req).then((n) => { if (n && n.ok) c.put(req, n.clone()); return n; })));
}
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const scope = new URL(self.registration.scope);
  if (!url.pathname.startsWith(scope.pathname)) return;
  const rel = url.pathname.slice(scope.pathname.length);
  if (req.mode === 'navigate') {
    const doc = rel === 'forget.html' ? './forget.html' : './index.html';
    e.respondWith(fresh(req, new Request(doc)));
    return;
  }
  if (rel === 'lock.json' || rel === 'app.enc' || rel.startsWith('data/')) { e.respondWith(fresh(req, new Request('./' + rel))); return; }
  e.respondWith(saved(req));
});
