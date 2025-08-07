const CACHE_VERSION = "v2";                 // bump this on each deploy
const CACHE_NAME = `fnb-app-cache-${CACHE_VERSION}`;
const PRECACHE_URLS = [
  "/",                 // HTML fallback
  "/index.html",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/style.css",
  "/music.css",
  "/main.js",
  "/favicon.ico"
];

// Install: precache core assets
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting(); // take control ASAP
});

// Activate: cleanup old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.map((n) => (n !== CACHE_NAME ? caches.delete(n) : null)))
    )
  );
  self.clients.claim();
});

// Fetch: network-first for navigations (HTML), cache-first for others
self.addEventListener("fetch", (event) => {
  const req = event.request;

  // Handle page navigations so the PWA never hangs
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(req);
          // Optionally: put a copy in cache
          const cache = await caches.open(CACHE_NAME);
          cache.put("/", fresh.clone());
          return fresh;
        } catch (e) {
          // Offline fallback to cached index
          const cached = await caches.match("/");
          return cached || caches.match("/index.html");
        }
      })()
    );
    return;
  }

  // Static assets: cache-first, then network
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req))
  );
});
