/* RAKCHA KOURAA — keeps the site on the phone, so it opens at once on a weak signal and the
   one-phone games work with no signal at all. The server fills in the two values below. */
const CACHE = 'rakcha-__VERSION__';
const SHELL = __SHELL__;
/* The long list of footballers and what Mind Reader knows about them are big: each is saved the first
   time a game needs it, and stays saved when the rest of the site is updated. */
const LIST = 'footballers-list', BIG = /\/(?:footballers|mind-data)\.js$/;
const PAGE_WAIT_MS = 4000;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('rakcha-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* The newest page when it arrives in time, otherwise the saved one. */
async function page(req){
  const saved = await caches.match('./', { cacheName: CACHE });
  const fresh = fetch(req);
  if (!saved) return fresh;
  fresh.catch(() => {});
  const late = new Promise(resolve => setTimeout(resolve, PAGE_WAIT_MS));
  try { const res = await Promise.race([fresh, late]); return res && res.ok ? res : saved; }
  catch (err){ return saved; }
}
/* Files are named by their content, so a saved copy is always right. */
async function file(req){
  const saved = await caches.match(req);
  if (saved) return saved;
  const res = await fetch(req);
  if (res.ok){
    const copy = res.clone(), name = new URL(req.url).pathname;
    if (BIG.test(name)) saveBig(name, req, copy).catch(() => {});
    else caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
  }
  return res;
}
/* Keeps only the newest version of a big file. */
async function saveBig(name, req, copy){
  const c = await caches.open(LIST);
  for (const old of await c.keys()) if (new URL(old.url).pathname === name) await c.delete(old);
  await c.put(req, copy);
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (e.request.mode === 'navigate'){ if (url.pathname === '/') e.respondWith(page(e.request)); }
  else if (url.searchParams.has('v')) e.respondWith(file(e.request));
});
