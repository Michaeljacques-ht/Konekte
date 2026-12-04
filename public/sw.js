// Cache limité aux ressources publiques statiques. Aucun HTML ni API.
const CACHE = 'konekte-v145-acces';
const STATIQUES = ['/style.css?v=112','/espace-ui.css','/compat.js?v=112','/app.js?v=112','/compta.js?v=112','/translations.js?v=112','/manifest.json','/icone-192.png','/icone-512.png','/favicon.ico','/apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(STATIQUES.map(p => c.add(p).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('konekte-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !STATIQUES.includes(u.pathname + u.search)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request)).catch(() => null).then(hit => hit || fetch(e.request).then(r => {
    if (r.ok && !r.redirected) { const copie = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request,copie)).catch(() => {})); }
    return r;
  }).catch(() => caches.open(CACHE).then(c => c.match(e.request)).then(r => r || Response.error()))));
});

/* ---- Notifications poussées ----
   Le message arrive chiffré, déchiffré par le navigateur, puis remis ici. */
self.addEventListener('push', (e) => {
  let d = { titre: 'Konekte', corps: 'Vous avez du nouveau.' };
  try { if (e.data) d = { ...d, ...e.data.json() }; } catch { /* charge illisible */ }
  e.waitUntil(Promise.all([self.registration.showNotification(d.titre, {
    body: d.corps,
    icon: '/icone-192.png',
    badge: '/icone-192.png',
    tag: d.tag || 'biznis',
    renotify: true,
    data: { url: d.url || '/dashboard.html' }
  }), Promise.resolve().then(()=>{if (Number.isFinite(d.nonLues) && self.navigator.setAppBadge) return self.navigator.setAppBadge(d.nonLues);}).catch(()=>{})]));
});

/* Au clic : on réutilise l'onglet déjà ouvert plutôt que d'en créer un. */
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const cible = (e.notification.data && e.notification.data.url) || '/dashboard.html';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((liste) => {
    for (const c of liste) {
      if (c.url.includes(cible) && 'focus' in c) return c.focus();
    }
    return clients.openWindow(cible);
  }));
});
