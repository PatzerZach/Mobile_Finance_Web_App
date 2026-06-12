const CACHE_NAME = "pocket-ledger-v1";
const RUNTIME_CACHE = "pocket-ledger-runtime-v1";

const scopeUrl = new URL(self.registration.scope);
const coreAssets = [
  scopeUrl.href,
  new URL("index.html", scopeUrl).href,
  new URL("manifest.webmanifest", scopeUrl).href,
  new URL("icons/icon.svg", scopeUrl).href,
  new URL("icons/icon-192.png", scopeUrl).href,
  new URL("icons/icon-512.png", scopeUrl).href,
  new URL("icons/apple-touch-icon.png", scopeUrl).href
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(coreAssets))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(scopeUrl.href, copy));
          return response;
        })
        .catch(() =>
          caches.match(scopeUrl.href).then((cached) => cached || caches.match(new URL("index.html", scopeUrl).href))
        )
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        return cached;
      }

      return fetch(request).then((response) => {
        if (!response || response.status !== 200 || response.type === "opaque") {
          return response;
        }

        const copy = response.clone();
        caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
        return response;
      });
    })
  );
});
