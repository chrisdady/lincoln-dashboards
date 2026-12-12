/* Dashboard service worker: keeps an offline copy of this folder's (encrypted) files.
 * Start file, lock settings, app and data: fresh from the network when there is signal (up to 4 s),
 * saved for next time; with no signal the saved copy is used. Stored files (PDFs, images,
 * fonts, icons) never change under the same name, so the saved copy is used first.
 * Only this folder's caches (prefix below) are ever touched. */
const VERSION = '2ee662f4bb489e77';
const PREFIX = 'dl-d36f01e37c39-';
const CACHE = PREFIX + VERSION;
const FILES = [
 "./",
 "./_blob/267b51068bb005dd1cba450ec91a2737.png.enc",
 "./_blob/802fd42d3daa8226eeca0ca78e604ad5.png.enc",
 "./_blob/817209882f3c075daed17447eabc0b55.png.enc",
 "./_blob/833394c6775e80361e01d457faacca73.png.enc",
 "./_blob/89a9b1dc08e86ec5df25a95b5347f470.png.enc",
 "./_blob/9828dcfdbd3e91847c1d7f277148903f.png.enc",
 "./_blob/9d146235e5964a1c14d0157b07b37b56.png.enc",
 "./_blob/b01d430c3089321d7e818287f4abe816.png.enc",
 "./_blob/ccbf7b2870b8a57202c223fb5b4209f7.png.enc",
 "./_blob/f04e6e133954e8c8efe45713fad79224.png.enc",
 "./app.enc",
 "./data/datasets.json.enc",
 "./data/db.json.enc",
 "./data/game_reports.json.enc",
 "./data/games.json.enc",
 "./data/local_games.json.enc",
 "./data/player_games.json.enc",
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
