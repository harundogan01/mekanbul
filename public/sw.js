// mekanbul service worker
//
// Yalnızca çevrimdışı yedek sayfayı önbelleğe alır. Arama sonuçları ve
// fotoğraflar önbelleğe ALINMAZ: veriler güncel kalır, Google Places
// kotası da etkilenmez.

const CACHE = "mekanbul-v2";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(OFFLINE_URL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  // Eski sürümlerin önbelleklerini temizle
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  // Yalnızca sayfa geçişleri: ağ başarısız olursa çevrimdışı sayfasını göster
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(() =>
      caches.match(OFFLINE_URL).then((res) => res ?? Response.error()),
    ),
  );
});
