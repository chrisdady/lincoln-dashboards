/* Dashboard service worker: keeps an offline copy of this folder's (encrypted) files.
 * Start file, lock settings, app and data: fresh from the network when there is signal (up to 4 s),
 * saved for next time; with no signal the saved copy is used. Stored files (PDFs, images,
 * fonts, icons) never change under the same name, so the saved copy is used first.
 * Only this folder's caches (prefix below) are ever touched. */
const VERSION = '185e584a844ac669';
const PREFIX = 'dl-c9b20a68986a-';
const CACHE = PREFIX + VERSION;
const FILES = [
 "./",
 "./_blob/08a1156fd62d1382227b9856872b138d.png.enc",
 "./_blob/09020dc5b81190bf512a76f1441f2f24.png.enc",
 "./_blob/2242f25de5d88681e4fb8b154b71300d.png.enc",
 "./_blob/2765a93bc1b40211020f3a27bd430643.png.enc",
 "./_blob/3b3400be1e5d1b8a56966c83a9b5fa10.png.enc",
 "./_blob/4cd49300a23c6e390f4e548422cdc279.png.enc",
 "./_blob/5268b32152afc2faa037181e0c3be1b7.png.enc",
 "./_blob/5a18953caca7d1e257ee9c23c33ac13a.png.enc",
 "./_blob/5acc14c4432bc15b14af6ec825c2303b.png.enc",
 "./_blob/61b2e79c52e3d84f02be8668d782e9eb.png.enc",
 "./_blob/65a42be2991add27352d0a8c01f9250d.png.enc",
 "./_blob/756685340448bd4684b501d5e845b6f3.pdf.enc",
 "./_blob/7ed0256b0b9a65c9f4fb8c5872cc70d4.png.enc",
 "./_blob/851282f2ca89efe28c7535bc80bd8f32.png.enc",
 "./_blob/981bb034282fbc87bbdea67b533e9931.png.enc",
 "./_blob/9a3ed25bbe26ecac582446555e9f92ac.png.enc",
 "./_blob/acc4a558d544a7e23c7277deb6242f12.png.enc",
 "./_blob/c6190ea07dc02d63874082e26ac78866.png.enc",
 "./_blob/deaf17fd2587f58f6f207d8a1928baf3.pdf.enc",
 "./_blob/fdd55a1db35c6ecc67425e9bd8d3b031.png.enc",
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
