/* ============================================================================
 * sw.js — Service Worker Cache-First (Menara Aeterna PWA v3.0)
 * Patuh P0_Kontrak_Teknis_PWA.md — Vanilla JS tanpa bundler/npm
 * ============================================================================ */

const CACHE_NAME = "aeterna-pwa-v3.6-10";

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
  "./js/cerita_arc1.js",
  "./js/ui.js"
];

/**
 * Install: precache semua file inti ke cache versi baru. Tanpa skipWaiting:
 * SW baru menunggu sampai semua jendela aplikasi ditutup, lalu aktif saat dibuka lagi.
 * addAll bersifat atomik: bila ada yang gagal, instalasi batal dan versi lama tetap jalan.
 */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(CORE_SHELL_ASSETS.map((u) => new Request(u, { cache: "reload" })))
    )
  );
});

/**
 * Activate: hapus semua cache selain versi ini. Tanpa clients.claim:
 * halaman yang sudah terbuka tetap memakai versi lamanya sampai ditutup.
 */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
});

/** Layani permintaan Range (audio/video, Safari/iOS) dari respons penuh di cache. */
async function serveRange(req, full) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") || "");
  if (!m || (m[1] === "" && m[2] === "")) return full;
  const buf = await full.arrayBuffer();
  const size = buf.byteLength;
  let start, end;
  if (m[1] === "") { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
  else { start = parseInt(m[1], 10); end = m[2] === "" ? size - 1 : Math.min(parseInt(m[2], 10), size - 1); }
  if (start >= size || start > end) {
    return new Response("", { status: 416, headers: { "Content-Range": "bytes */" + size } });
  }
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": full.headers.get("Content-Type") || "application/octet-stream",
      "Content-Range": "bytes " + start + "-" + end + "/" + size,
      "Content-Length": String(end - start + 1)
    }
  });
}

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

  const isRange = req.headers.has("range");

  event.respondWith((async () => {
    // Hanya cache versi ini (bukan cache lain yang mungkin sudah terisi saat SW baru menunggu)
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req, { ignoreSearch: false });
    if (cached) return isRange ? serveRange(req, cached) : cached;

    try {
      // Permintaan Range diganti permintaan penuh agar bisa disimpan utuh
      const networkResponse = await fetch(isRange ? url.href : req);
      if (networkResponse && networkResponse.status === 200 && networkResponse.type === "basic") {
        await cache.put(url.href, networkResponse.clone()).catch(() => {});
        return isRange ? serveRange(req, networkResponse) : networkResponse;
      }
      return networkResponse;
    } catch (_) {
      // Jika navigasi halaman offline, kembalikan kerangka index.html
      if (req.mode === "navigate") {
        const shell = await cache.match("./index.html");
        if (shell) return shell;
      }
      // 404 bersih agar fallback prosedural audio/canvas langsung berjalan
      return new Response("", { status: 404, statusText: "Offline Asset Missing" });
    }
  })());
});

/**
 * Pesan kendali dari aplikasi (opsional: paksa pembaruan versi SW).
 */
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
