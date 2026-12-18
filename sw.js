/**
 * Service Worker - Estrategia "primero la red" (Network First)
 * Permite que las actualizaciones lleguen automáticamente y garantiza
 * el funcionamiento sin conexión guardando los archivos en caché.
 */

const NOMBRE_CACHE = 'bono-alquiler-villaverde-v1';

const ARCHIVOS_APP = [
  './',
  './index.html',
  './reglas.js',
  './motor.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(NOMBRE_CACHE).then((cache) => {
      return cache.addAll(ARCHIVOS_APP);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys().then((nombres) => {
      return Promise.all(
        nombres
          .filter((nombre) => nombre !== NOMBRE_CACHE)
          .map((nombre) => caches.delete(nombre))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (evento) => {
  if (evento.request.method !== 'GET') {
    return;
  }

  evento.respondWith(
    fetch(evento.request)
      .then((respuestaRed) => {
        if (respuestaRed && respuestaRed.status === 200) {
          const copia = respuestaRed.clone();
          caches.open(NOMBRE_CACHE).then((cache) => {
            cache.put(evento.request, copia);
          });
        }
        return respuestaRed;
      })
      .catch(() => {
        return caches.match(evento.request).then((respuestaCache) => {
          return respuestaCache || caches.match('./index.html');
        });
      })
  );
});