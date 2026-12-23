/* Garde la page dans le téléphone : elle s'ouvre ensuite sans internet. Changer le numéro à chaque nouvelle version. */
const NOM = 'labolyze-lecteur-1', FICHIERS = ['./', 'index.html', 'lecteur.js', 'jsQR.js', 'manifest.webmanifest', 'icone-180.png', 'icone-192.png', 'icone-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NOM).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k.startsWith('labolyze-lecteur-') && k != NOM).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method == 'GET') e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
