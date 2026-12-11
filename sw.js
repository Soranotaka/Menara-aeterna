/* ============================================================================
 * sw.js — Service Worker Cache-First (Menara Aeterna PWA v3.0)
 * Patuh P0_Kontrak_Teknis_PWA.md — Vanilla JS tanpa bundler/npm
 * ============================================================================ */

const CACHE_VERSION = "aeterna-pwa-cache-v3.0.10";

const CORE_SHELL_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.json",
  "./js/data_master.js",
  "./js/audio.js",
  "./js/sistem.js",
  "./js/cerita_engine.js",
  "./js/roaming.js",
  "./js/tempur.js",
  "./js/cerita_arc1.js"
];

/**
 * Install: Pre-cache file inti satu per satu agar berkas opsional/belum ada
 * (mis. saat uji coba terpisah) tidak membatalkan registrasi Service Worker.
 */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async (cache) => {
      await Promise.allSettled(
        CORE_SHELL_ASSETS.map(async (url) => {
          try {
            const response = await fetch(url, { cache: "no-cache" });
            if (response && response.ok && response.type === "basic") {
              await cache.put(url, response);
            }
          } catch (_) {
            // Abaikan berkas yang belum ada saat fase pengembangan
          }
        })
      );
    }).then(() => self.skipWaiting())
  );
});

/**
 * Activate: Bersihkan cache versi lama & ambil alih kontrol klien segera.
 */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION)
          .map((oldKey) => caches.delete(oldKey))
      )
    ).then(() => self.clients.claim())
  );
});

/**
 * Fetch: Strategi Cache-First untuk seluruh permintaan GET same-origin.
 * Aset dinamis (portraits, sprites, bgm, sfx, cerita_arc2..20) otomatis
 * disimpan ke cache saat pertama kali berhasil dimuat.
 */
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(req)
        .then((networkResponse) => {
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            networkResponse.type === "basic"
          ) {
            const cloned = networkResponse.clone();
            caches.open(CACHE_VERSION).then((cache) => {
              cache.put(req, cloned).catch(() => {});
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // Jika navigasi halaman offline, kembalikan kerangka index.html
          if (req.mode === "navigate") {
            return caches.match("./index.html");
          }
          // Kembalikan 404 bersih agar procedural fallback audio/canvas langsung berjalan
          return new Response("", { status: 404, statusText: "Offline Asset Missing" });
        });
    })
  );
});

/**
 * Pesan kendali dari aplikasi (opsional: paksa pembaruan versi SW).
 */
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
