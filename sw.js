/* ============================================================================
 * sw.js — Service Worker Menara Aeterna PWA (TU-3: keamanan save dan cache)
 * Patuh P0 Kontrak Teknis v3.6 (Bab 1.3, N31) — Vanilla JS tanpa bundler/npm.
 *
 * Dua cache:
 *  1. SHELL_CACHE  "aeterna-shell-<BUILD>": semua file kode (Bab 1.1 kecuali assets/).
 *     Satu cache per build, diisi utuh sekaligus. Dihapus saat build naik.
 *  2. ASSET_CACHE  "aeterna-assets-v<n>": isi assets/ (gambar, audio). TIDAK ikut build (N31).
 *     Berkas yang isinya berubah dengan nama yang sama diganti lewat hash di assets/daftar.json (unduhan awal,
 *     P0 5.10 A), jadi ASSET_VERSION tidak perlu naik. Bila naik, berkas yang masih sama dipindah dari cache lama.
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

const BUILD = "v3.13-104";
const SHELL_PREFIX = "aeterna-shell-";
const SHELL_CACHE = SHELL_PREFIX + BUILD;
const ASSET_VERSION = 13;
const ASSET_PREFIX = "aeterna-assets-v";
const ASSET_CACHE = ASSET_PREFIX + ASSET_VERSION;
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
    // Daftar aset build ini, supaya sesudah pembaruan unduhannya diketahui walau dibuka tanpa jaringan.
    await fetchList().catch(() => null);
    await self.skipWaiting();
  })());
});

/**
 * Activate: pindahkan aset dari cache skema lama ke ASSET_CACHE (agar gambar tidak diunduh ulang),
 * lalu hapus semua cache kode build lain. ASSET_CACHE tidak disentuh. Cache aset versi lain dihapus nanti oleh
 * checkAssets, sesudah berkas yang masih sama dipindah.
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
    await Promise.all(keys.filter((k) => k !== SHELL_CACHE && !k.startsWith(ASSET_PREFIX)).map((k) => caches.delete(k)));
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
    // Tanpa jaringan sebelum berkas sempat dipindah: pakai yang ada di cache aset versi lama
    const old = await caches.match(url.href);
    if (old) return isRange ? serveRange(req, old) : old;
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

/* ----------------------------------------------------------------------------
 * Unduhan awal (P0 5.10 A). Halaman (ui.js) mengatur antrean dan tampilan; di sini hanya tiga pekerjaan, masing-masing
 * satu pesan, supaya service worker boleh dimatikan peramban di antara dua berkas tanpa kehilangan apa pun:
 *  ASSET_CHECK  ambil daftar terbaru, cocokkan dengan cache, jawab berkas yang harus diunduh
 *  ASSET_GET    unduh satu berkas, cocokkan hash-nya, simpan
 *  ASSET_DONE   semua selesai: catat, buang aset yang sudah tidak ada di daftar
 * Berkas yang sudah dicocokkan disimpan dengan header HASH_HEADER. STATE_URL = catatan unduhan yang pernah selesai:
 * { done: { path: hash }, missing: { path: hash } }; missing = tidak ada di server, tidak ditagih lagi sampai hash-nya berubah.
 * -------------------------------------------------------------------------- */
const LIST_URL = new URL("./assets/daftar.json", self.location).href;
const STATE_URL = LIST_URL + "?catatan";
const HASH_HEADER = "X-Aeterna-Hash";
const LIST_TIMEOUT_MS = 4000;
const STALL_MS = 20000; // unduhan tanpa data baru selama ini dianggap putus
const CHECK_PARALLEL = 6;

const assetUrl = (path) => new URL("./" + path, self.location).href;

async function hashOf(buf) {
  const sum = new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
  return Array.from(sum.subarray(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
}

function putAsset(cache, href, buf, type, hash) {
  return cache.put(href, new Response(buf, {
    status: 200,
    headers: { "Content-Type": type || "application/octet-stream", "Content-Length": String(buf.byteLength), [HASH_HEADER]: hash }
  }));
}

/** Daftar segar dari server, disimpan ke ASSET_CACHE. null = server menjawab daftarnya tidak ada. Jaringan putus = galat. */
async function fetchList() {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), LIST_TIMEOUT_MS);
  try {
    const res = await fetch(LIST_URL + "?b=" + BUILD + "-" + Date.now(), { cache: "no-store", signal: stop.signal });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error("Daftar aset " + res.status);
    const text = await res.text();
    const files = readList(text);
    const cache = await caches.open(ASSET_CACHE);
    await cache.put(LIST_URL, new Response(text, { headers: { "Content-Type": "application/json" } })).catch(() => {});
    return files;
  } finally {
    clearTimeout(timer);
  }
}

function readList(text) {
  const files = JSON.parse(text).files;
  if (!Array.isArray(files)) throw new Error("Daftar aset rusak");
  return files.filter((f) => new URL(assetUrl(f.path)).pathname.startsWith(ASSET_PATH));
}

async function readState(cache) {
  try {
    const s = await (await cache.match(STATE_URL)).json();
    return { done: s.done || {}, missing: s.missing || {} };
  } catch (_) {
    return { done: {}, missing: {} };
  }
}

function writeState(cache, state) {
  return cache.put(STATE_URL, new Response(JSON.stringify(state), { headers: { "Content-Type": "application/json" } }));
}

/** Isi cache untuk f sama dengan daftar? Berkas tanpa HASH_HEADER (disimpan saat dimainkan) dihitung dulu, lalu diberi header. */
async function hasAsset(cache, f, target) {
  const href = assetUrl(f.path);
  const res = await cache.match(href);
  if (!res) return false;
  const known = res.headers.get(HASH_HEADER);
  if (known && known !== f.hash) return false;
  if (known && cache === target) return true;
  const buf = await res.arrayBuffer();
  if (!known && (await hashOf(buf)) !== f.hash) return false;
  await putAsset(target, href, buf, res.headers.get("Content-Type"), f.hash);
  if (cache !== target) await cache.delete(href);
  return true;
}

/**
 * { files, total, have, first }: files = yang harus diunduh; total dan have = byte seluruh daftar dan yang sudah ada;
 * first = belum pernah selesai di perangkat ini. { error: "jaringan" } = daftar tidak bisa diambil dan belum pernah ada.
 */
async function checkAssets(tell) {
  const cache = await caches.open(ASSET_CACHE);
  const oldNames = (await caches.keys()).filter((k) => k.startsWith(ASSET_PREFIX) && k !== ASSET_CACHE);
  const olds = await Promise.all(oldNames.map((k) => caches.open(k)));
  let list;
  try {
    list = await fetchList();
    if (!list) return { files: [], total: 0, have: 0, first: false }; // server tanpa daftar: game jalan seperti biasa
  } catch (_) {
    let saved = null;
    for (const c of [cache].concat(olds)) saved = saved || (await c.match(LIST_URL));
    if (!saved) return { error: "jaringan" };
    list = readList(await saved.text());
  }

  const state = await readState(cache);
  const first = !Object.keys(state.done).length && !olds.length;
  const stored = new Set((await cache.keys()).map((r) => r.url));
  const files = [];
  const done = {}, missing = {};
  let total = 0, have = 0, looked = 0;
  const queue = list.slice();
  const look = async () => {
    for (let f = queue.shift(); f; f = queue.shift()) {
      let ok = state.done[f.path] === f.hash && stored.has(assetUrl(f.path));
      if (!ok) {
        ok = await hasAsset(cache, f, cache);
        for (const old of olds) ok = ok || (await hasAsset(old, f, cache));
        if (++looked % 10 === 0) tell({ alive: true });
      }
      if (!ok && state.missing[f.path] === f.hash) { missing[f.path] = f.hash; continue; }
      total += f.bytes;
      if (ok) { have += f.bytes; done[f.path] = f.hash; } else files.push(f);
    }
  };
  await Promise.all(Array.from({ length: CHECK_PARALLEL }, look));
  // Yang tersisa di cache lama sudah berubah atau tidak dipakai lagi.
  await Promise.all(oldNames.map((k) => caches.delete(k)));
  const changed = Object.keys(state.done).length !== Object.keys(done).length ||
    list.some((f) => state.done[f.path] !== done[f.path] || state.missing[f.path] !== missing[f.path]);
  if (!files.length && changed) await finishAssets(cache, list, done, missing);
  return { files: files, total: total, have: have, first: first };
}

async function finishAssets(cache, list, done, missing) {
  const keep = new Set(list.map((f) => assetUrl(f.path)).concat(LIST_URL, STATE_URL));
  for (const req of await cache.keys()) {
    if (!keep.has(req.url)) await cache.delete(req);
  }
  await writeState(cache, { done: done, missing: missing });
}

/** Halaman selesai mengunduh. gone = path yang 404. Yang tidak tersimpan dengan hash benar ditagih lagi saat dibuka berikutnya. */
async function finishFromPage(gone) {
  const cache = await caches.open(ASSET_CACHE);
  const list = readList(await (await cache.match(LIST_URL)).text());
  const state = await readState(cache);
  const done = {}, missing = {};
  for (const f of list) {
    const res = state.done[f.path] === f.hash ? null : await cache.match(assetUrl(f.path));
    if (state.done[f.path] === f.hash || (res && res.headers.get(HASH_HEADER) === f.hash)) done[f.path] = f.hash;
    else if (gone.includes(f.path) || state.missing[f.path] === f.hash) missing[f.path] = f.hash;
  }
  await finishAssets(cache, list, done, missing);
  return { ok: true };
}

/** Unduh isi satu alamat tanpa cache HTTP; tell({ got }) selama berjalan. */
async function download(href, tell) {
  const stop = new AbortController();
  let timer = 0;
  const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), STALL_MS); };
  alive();
  try {
    const res = await fetch(href, { cache: "no-store", signal: stop.signal });
    if (res.status !== 200) return { status: res.status };
    const chunks = [];
    let got = 0;
    const reader = res.body.getReader();
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      chunks.push(part.value);
      got += part.value.byteLength;
      alive();
      tell({ got: got });
    }
    return { status: 200, type: res.headers.get("Content-Type"), buf: await new Blob(chunks).arrayBuffer() };
  } finally {
    clearTimeout(timer);
  }
}

const isFull = (err) => Boolean(err) && err.name === "QuotaExceededError";

/** Jawaban: { ok }, { missing } (404), { stale } (isi server belum cocok dengan daftar), atau { error: jaringan | server | penuh }. */
async function getAsset(f, tell) {
  const href = assetUrl(f.path);
  if (!new URL(href).pathname.startsWith(ASSET_PATH)) return { missing: true };
  const cache = await caches.open(ASSET_CACHE);
  try {
    if (await hasAsset(cache, f, cache)) return { ok: true };
    // ?h=<hash>: CDN tidak bisa memberi salinan lama. Bila tetap tidak cocok, sekali lagi dengan alamat yang belum pernah dipakai.
    for (const query of ["?h=" + f.hash, "?h=" + f.hash + "&t=" + Date.now()]) {
      let file;
      try { file = await download(href + query, tell); } catch (_) { return { error: "jaringan" }; }
      if (file.status === 404) return { missing: true };
      if (file.status !== 200) return { error: "server" };
      if ((await hashOf(file.buf)) !== f.hash) continue;
      await putAsset(cache, href, file.buf, file.type, f.hash);
      return { ok: true };
    }
    return { stale: true };
  } catch (err) {
    return { error: isFull(err) ? "penuh" : "server" };
  }
}

const ASSET_JOBS = {
  ASSET_CHECK: (data, tell) => checkAssets(tell),
  ASSET_GET: (data, tell) => getAsset(data.file, tell),
  ASSET_DONE: (data) => finishFromPage(data.missing || [])
};

/** Pesan dari aplikasi: tanya build service worker yang aktif, dan pekerjaan unduhan awal (jawaban terakhir membawa end: true). */
self.addEventListener("message", (event) => {
  const data = event.data || {};
  const port = event.ports && event.ports[0];
  if (data.type === "GET_BUILD" && port) {
    port.postMessage({ build: BUILD });
  } else if (ASSET_JOBS[data.type] && port) {
    const tell = (msg) => port.postMessage(msg);
    tell({ alive: true });
    event.waitUntil(ASSET_JOBS[data.type](data, tell)
      .catch((err) => ({ error: isFull(err) ? "penuh" : "server" }))
      .then((answer) => tell(Object.assign({ end: true }, answer))));
  } else if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
