// Readers only. The newsroom and all database calls always go straight to the network.
const PAGES = "nk-pages-v2";
const FILES = "nk-files-v2";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(FILES).then((c) => c.addAll(["/offline.html", "/icon-192.png"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== PAGES && k !== FILES).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function trim(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => cache.delete(k)));
}

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/newsroom") || url.pathname.includes("/verify/")) return;

  // Pages: fresh news first, the saved copy only when the network fails.
  if (request.mode === "navigate") {
    e.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok && /^\/(hi|en)(\/|$)/.test(url.pathname)) {
            const copy = res.clone();
            e.waitUntil(caches.open(PAGES).then((c) => c.put(request, copy)).then(() => trim(PAGES, 40)));
          }
          return res;
        })
        .catch(async () => (await caches.match(request, { ignoreVary: true })) || caches.match("/offline.html")),
    );
    return;
  }

  // Build files have unique names, so a saved copy never goes stale.
  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(
      caches.match(request).then((hit) => hit || fetch(request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(FILES).then((c) => c.put(request, copy)).then(() => trim(FILES, 120)));
        }
        return res;
      })),
    );
  }
});
