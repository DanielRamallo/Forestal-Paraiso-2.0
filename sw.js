const CACHE_NAME = 'madera-calc-v15'; // Corrige el cacheo para GitHub Pages
const urlsToCache = [
    'index.html',
    'manifest.json',
    'icon-192x192.png',
    'icon-512x512.png'
];

// Evento de instalación: Se enfoca en cachear los recursos y activar el nuevo SW rápidamente.
self.addEventListener('install', event => {
    console.log('SW: Evento de instalación');
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('SW: Cache abierto, añadiendo URLs base');
                return cache.addAll(urlsToCache);
            })
            .then(() => {
                console.log('SW: Todos los archivos cacheados correctamente. Forzando activación...');
                // self.skipWaiting() fuerza al Service Worker en espera a convertirse en el activo.
                return self.skipWaiting();
            })
            .catch(error => {
                console.error('SW: Falló el cacheo de archivos base:', error);
                // ¡NUEVO! Envía un mensaje de error detallado a la página.
                self.clients.matchAll({ includeUncontrolled: true, type: 'window' }).then(clients => {
                    clients.forEach(client => client.postMessage({ type: 'caching-error', msg: `Error al cachear: ${error.message}` }));
                });

            })
    );
});

// Evento de activación: Limpia cachés antiguos y toma control de la página.
self.addEventListener('activate', event => {
    console.log('SW: Evento de activación');
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('SW: Borrando caché antiguo:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            ).then(() => {
                console.log('SW: Reclamando clientes...');
                // clients.claim() permite que un SW activado tome control de los clientes inmediatamente.
                return self.clients.claim();
            });
        })
    );
});

// Evento de fetch: Sirve la app desde el caché para que funcione offline.
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request).then(response => {
            // Si el recurso está en el caché, lo devuelve. Si no, lo busca en la red.
            return response || fetch(event.request);
        })
    );
});