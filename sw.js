/* ============================================================================
 * sw.js — Service Worker Menara Aeterna PWA (TU-3: keamanan save dan cache)
 * Patuh P0 Kontrak Teknis v3.6 (Bab 1.3, N31) — Vanilla JS tanpa bundler/npm.
 *
 * Dua cache:
 *  1. SHELL_CACHE  "aeterna-shell-<BUILD>": semua file kode (Bab 1.1 kecuali assets/).
 *     Satu cache per build, diisi utuh sekaligus. Dihapus saat build naik.
 *  2. ASSET_CACHE  "aeterna-assets-v<n>": isi assets/ (gambar, audio). TIDAK ikut build (N31).
 *     Naikkan ASSET_VERSION hanya bila isi file di assets/ berubah dengan nama yang sama.
 *
 * Satu versi saja per halaman:
 *  - File kode hanya disajikan dari SHELL_CACHE build ini. Tidak pernah dari jaringan langsung
 *    dan tidak pernah dari cache build lain, jadi sistem.js baru tidak bisa bertemu ui.js lama.
 *  - Precache mengunduh semua file dulu (dengan ?b=<BUILD> agar CDN tidak memberi salinan lama),
 *    baru menyimpannya. Bila satu gagal, instalasi batal dan build lama tetap dipakai utuh.
 *  - Setiap respons kode diberi header Server-Timing "build". ui.js memeriksa semua skrip halaman
 *    berasal dari build yang sama; bila tidak, halaman dimuat ulang sekali sebelum game dimulai.
 *
 * Pembaruan: skipWaiting + clients.claim. Build baru aktif begitu selesai diunduh, jadi pembukaan
 * app berikutnya sudah memakai file baru. Halaman yang sedang terbuka tidak dimuat ulang paksa
 * (ui.js hanya memuat ulang bila masih di layar judul tanpa permainan aktif).
 * Save di localStorage tidak disentuh service worker.
 * ============================================================================ */

const BUILD = "v3.13-93";
const SHELL_PREFIX = "aeterna-shell-";
const SHELL_CACHE = SHELL_PREFIX + BUILD;
const ASSET_VERSION = 11;
const ASSET_CACHE = "aeterna-assets-v" + ASSET_VERSION;
// Cache skema lama (sampai v3.6-17): satu cache campur kode + aset. Asetnya dipindah, lalu dihapus.
const LEGACY_PREFIX = "aeterna-pwa-";

// Semua file P0 Bab 1.1 kecuali isi assets/. Urutan tidak berpengaruh.
const SHELL_FILES = [
  "./index.html",
  "./style.css",
  "./manifest.json",
  "./sw.js",
  "./js/data_master.js",
  "./js/peta_z1.js",
  "./js/audio.js",
  "./js/sistem.js",
  "./js/cerita_engine.js",
  "./js/roaming.js",
  "./js/tempur.js",
  "./js/cerita_arc1.js",
  "./js/cerita_arc2.js",
  "./js/ui.js"
];

// Font (P0 5.9h): pembukaan pertama memuatnya sebelum service worker aktif, jadi pemasangan ikut menyimpannya ke
// ASSET_CACHE agar ada saat offline. Gagal tidak membatalkan pemasangan; dicoba lagi saat font diminta halaman.
const FONT_FILES = ["./assets/fonts/marcellus.woff2", "./assets/fonts/nunito_sans.woff2"];
const FONT_TIMEOUT_MS = 15000;

async function cacheFonts() {
  const cache = await caches.open(ASSET_CACHE);
  await Promise.all(FONT_FILES.map(async (f) => {
    const href = new URL(f, self.location).href;
    if (await cache.match(href)) return;
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), FONT_TIMEOUT_MS);
    try {
      const res = await fetch(href, { signal: stop.signal });
      if (res.status === 200) await cache.put(href, res);
    } catch (_) { /* font bawaan HP dipakai */ }
    clearTimeout(timer);
  }));
}

const SCOPE_URL = new URL("./", self.location).href;
const ASSET_PATH = new URL("./assets/", self.location).pathname;
const INDEX_URL = new URL("./index.html", self.location).href;
const SHELL_URLS = new Set(SHELL_FILES.map((f) => new URL(f, self.location).href));

/** Salin respons dan tambahkan header build (dibaca ui.js lewat PerformanceResourceTiming.serverTiming). */
async function stampBuild(res) {
  const headers = new Headers(res.headers);
  headers.set("Server-Timing", 'build;desc="' + BUILD + '"');
  headers.set("X-Aeterna-Build", BUILD);
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers });
}

/**
 * Install: unduh semua file kode dulu, periksa semuanya 200, baru simpan.
 * ?b=<BUILD> membuat CDN GitHub Pages memberi salinan segar; disimpan dengan URL bersih.
 */
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const responses = await Promise.all(SHELL_FILES.map(async (f) => {
      const url = new URL(f, self.location);
      const fetchUrl = new URL(url.href);
      fetchUrl.searchParams.set("b", BUILD);
      const res = await fetch(fetchUrl.href, { cache: "reload", credentials: "same-origin" });
      if (!res.ok) throw new Error("Precache gagal: " + f + " (" + res.status + ")");
      return [url.href, await stampBuild(res)];
    }));
    // Cache build ini dibuat ulang dari nol agar tidak ada sisa instalasi yang gagal sebelumnya.
    await caches.delete(SHELL_CACHE);
    const cache = await caches.open(SHELL_CACHE);
    try {
      await Promise.all(responses.map(([href, res]) => cache.put(href, res)));
    } catch (err) {
      await caches.delete(SHELL_CACHE);
      throw err;
    }
    await cacheFonts().catch(() => {});
    await self.skipWaiting();
  })());
});

/**
 * Activate: pindahkan aset dari cache skema lama ke ASSET_CACHE (agar gambar tidak diunduh ulang),
 * lalu hapus semua cache kode build lain dan cache aset versi lain. ASSET_CACHE tidak disentuh.
 */
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const assets = await caches.open(ASSET_CACHE);
    for (const key of keys) {
      if (!key.startsWith(LEGACY_PREFIX)) continue;
      const old = await caches.open(key);
      for (const req of await old.keys()) {
        if (new URL(req.url).pathname.startsWith(ASSET_PATH) && !(await assets.match(req))) {
          const res = await old.match(req);
          if (res && res.status === 200) await assets.put(req, res).catch(() => {});
        }
      }
    }
    await Promise.all(keys.filter((k) => k !== SHELL_CACHE && k !== ASSET_CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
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

/** Aset (assets/): cache-first dari ASSET_CACHE; bila belum ada, unduh sekali lalu simpan permanen. */
async function handleAsset(req, url) {
  const isRange = req.headers.has("range");
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(url.href);
  if (cached) return isRange ? serveRange(req, cached) : cached;
  try {
    // Permintaan Range diganti permintaan penuh agar bisa disimpan utuh
    const res = await fetch(isRange ? url.href : req);
    if (res && res.status === 200 && res.type === "basic") {
      await cache.put(url.href, res.clone()).catch(() => {});
      return isRange ? serveRange(req, res) : res;
    }
    return res;
  } catch (_) {
    // 404 bersih agar fallback prosedural audio/canvas langsung berjalan
    return new Response("", { status: 404, statusText: "Offline Asset Missing" });
  }
}

/** File kode: hanya dari SHELL_CACHE build ini (satu versi utuh). Jaringan hanya bila cache hilang. */
async function handleShell(req, href) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(href);
  if (cached) return cached;
  // Cache build ini hilang (mis. dihapus peramban): ambil dari jaringan tanpa menyimpan,
  // agar SHELL_CACHE tidak pernah berisi campuran. Build ini dipasang ulang saat pembaruan berikutnya.
  try {
    return await fetch(req);
  } catch (_) {
    return new Response("", { status: 503, statusText: "Offline" });
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith(ASSET_PATH)) {
    event.respondWith(handleAsset(req, url));
    return;
  }
  const clean = url.origin + url.pathname;
  // Membuka app (./ atau ./index.html, dengan query apa pun) selalu memakai index.html build ini.
  if (req.mode === "navigate" && (clean === SCOPE_URL || clean === INDEX_URL)) {
    event.respondWith(handleShell(req, INDEX_URL));
    return;
  }
  if (SHELL_URLS.has(clean)) {
    event.respondWith(handleShell(req, clean));
  }
  // Permintaan lain: dibiarkan ke jaringan seperti biasa (tidak di-cache).
});

/** Pesan dari aplikasi: tanya build service worker yang aktif. */
self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "GET_BUILD" && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ build: BUILD });
  } else if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
