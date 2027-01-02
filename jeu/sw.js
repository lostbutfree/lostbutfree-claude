/* « Lost in Games » installé, et hors ligne. Le jeu a son propre gardien, à part de celui du site :
   le réseau d'abord, toujours, et la dernière copie reçue quand il manque. Rien d'extérieur au site n'est gardé. */
const COFFRE = 'lost-in-game|' + new URL(self.registration.scope).pathname;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin || q.headers.has('range')) return;
  const cle = u.origin + u.pathname;      // une seule copie par fichier, quels que soient les réglages dans l'adresse
  e.respondWith(fetch(q).then(r => { if (r.ok && r.type === 'basic') { const c = r.clone(); e.waitUntil(caches.open(COFFRE).then(k => k.put(cle, c)).catch(() => {})); } return r; }).catch(async x => { const r = await (await caches.open(COFFRE)).match(cle); if (r) return r; throw x; }));
});
