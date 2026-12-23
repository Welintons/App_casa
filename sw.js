// Service worker do App da Casa: guarda a casca do app para abrir rápido
// e funcionar mesmo com internet fraca. Dados do Supabase nunca são cacheados.
const CACHE = 'app-casa-v43-teste-hard';
const SHELL = [
    './',
    './index.html',
    './manifest.webmanifest',
    './css/app.css?v=43',
    './js/config.js?v=43',
    './js/cat.js?v=43',
    './js/pig.js?v=43',
    './js/app.js?v=43',
    './js/clementina.js?v=43',
    './js/pwa.js?v=43',
    './js/tailwind-config.js?v=43',
    './icons/icon-192.png',
    './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    if (event.request.method !== 'GET') return;
    if (url.hostname.endsWith('supabase.co')) return; // dados sempre da rede

    if (event.request.mode === 'navigate') {
        event.respondWith(
            fetch(event.request)
                .then((res) => {
                    const copy = res.clone();
                    caches.open(CACHE).then((cache) => cache.put('./index.html', copy));
                    return res;
                })
                .catch(() => caches.match('./index.html'))
        );
        return;
    }

    event.respondWith(
        caches.match(event.request).then((cached) => {
            const network = fetch(event.request).then((res) => {
                if (res.ok) {
                    const copy = res.clone();
                    caches.open(CACHE).then((cache) => cache.put(event.request, copy));
                }
                return res;
            }).catch(() => cached);
            return cached || network;
        })
    );
});
