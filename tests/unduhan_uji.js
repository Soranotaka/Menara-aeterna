/* Uji kartu Unduhan awal (D137; P0 v3.13 5.10 A). Modul asli semua, 360x640 dan 360x760, server lokal.
 * Jalankan dari akar repo:  node tests/unduhan_uji.js   (Playwright + Chromium)
 * Layar unduhan dilewati pada uji otomatis (navigator.webdriver); di sini dipaksa tampil dengan ?unduhan=uji.
 * SHOT_DIR=/folder menyimpan tangkapan layar. ONLY=<kata> menjalankan bagian yang namanya memuat kata itu.
 */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os"), crypto = require("crypto");
const { chromium } = require("playwright");
const daftar = require("./buat_daftar.js"), V = require("./bantu_uji_umum.js");
const NEXT = "aeterna-assets-v" + (V.ASSET_VERSION + 1); // cache sesudah ASSET_VERSION dinaikkan di bagian pembaruan

const ROOT = path.resolve(__dirname, "..");
const SHOTS = process.env.SHOT_DIR || path.join(os.tmpdir(), "unduhan_uji");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".mp4": "video/mp4", ".woff2": "font/woff2", ".txt": "text/plain", ".md": "text/markdown" };
const J = JSON.stringify, SIZES = [[360, 640], [360, 760]];
const FILES = daftar.build(), TOTAL = FILES.reduce((n, f) => n + f.bytes, 0), MB = Math.floor(TOTAL / 1e6);
// Dua font sudah disimpan saat service worker dipasang (sw.js cacheFonts), jadi tidak ikut diunduh lagi.
const FRESH = FILES.filter((f) => !/\.woff2$/.test(f.path));
const hash = (b) => crypto.createHash("sha256").update(b).digest("hex").slice(0, 16);
const real = (p) => fs.readFileSync(path.join(ROOT, p));
let fails = 0, total = 0, browser;
const check = (name, ok, info) => { total++; if (!ok) fails++; console.log((ok ? "  LULUS " : "  GAGAL ") + name + (ok ? "" : "  -> " + J(info === undefined ? null : info).slice(0, 1200))); };

/* Server: over = { path: Buffer | null (404) }; stale = { path: Buffer } hanya untuk alamat tanpa ?h= (salinan lama CDN);
 * down = sambungan diputus; cutAfter = putus sesudah sekian unduhan; got = unduhan awal (?h=) yang terkirim utuh. */
async function serve() {
  const S = { over: {}, stale: {}, down: false, cutAfter: Infinity, delay: 4, now: 0, peak: 0, got: [], asked: [], plain: [] };
  const srv = http.createServer((q, r) => {
    const u = new URL(q.url, "http://x"), p = decodeURIComponent(u.pathname).replace(/^\//, "") || "index.html", dl = u.searchParams.has("h");
    if (S.down) { q.socket.destroy(); return; }
    if (dl) { S.asked.push(p); if (S.asked.length > S.cutAfter) { S.down = true; srv.closeAllConnections(); return; } }
    else if (p.startsWith("assets/")) S.plain.push(p);
    let body = p in S.over ? S.over[p] : fs.existsSync(path.join(ROOT, p)) && fs.statSync(path.join(ROOT, p)).isFile() ? real(p) : null;
    if (!dl && S.stale[p]) body = S.stale[p];
    if (dl) { S.now++; S.peak = Math.max(S.peak, S.now); }
    let open = dl; const end = () => { if (open) { open = false; S.now--; } };
    r.on("close", end);
    setTimeout(() => {
      if (S.down) { q.socket.destroy(); return; }
      if (body === null) { r.writeHead(404); r.end(); return; }
      // GitHub Pages: berkas boleh disimpan peramban 10 menit
      r.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream", "Content-Length": body.length, "Cache-Control": "max-age=600" });
      r.end(body, () => { if (dl) S.got.push(p); });
    }, dl ? S.delay : 0);
  });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  S.base = "http://127.0.0.1:" + srv.address().port + "/";
  S.close = () => { srv.closeAllConnections(); return new Promise((ok) => srv.close(ok)); };
  S.list = (files) => { S.over["assets/daftar.json"] = Buffer.from(J({ files })); };
  S.reset = () => { S.got = []; S.asked = []; S.plain = []; S.peak = 0; };
  return S;
}

// Mata-mata di halaman (window.__u): isi layar unduhan dari waktu ke waktu dan sumber bunyi.
function spy() {
  const U = window.__u = { log: [], osc: 0, files: 0, decoded: 0, persist: 0, atStart: null };
  const watch = () => {
    const box = document.getElementById("download"), menu = document.querySelector("#screen-title .title-menu");
    const read = () => {
      const g = (id) => { const e = document.getElementById(id); return e && !e.hidden ? e.textContent : null; };
      const bar = document.getElementById("download-bar");
      const s = JSON.stringify({ on: !box.hidden, menu: getComputedStyle(menu).display !== "none", title: g("download-title"), text: g("download-text"), note: g("download-note"), pct: bar.hidden ? null : +bar.getAttribute("aria-valuenow"), btn: g("btn-download") });
      if (s !== U.log[U.log.length - 1]) U.log.push(s);
    };
    new MutationObserver(read).observe(document.getElementById("screen-title"), { attributes: true, childList: true, subtree: true, characterData: true });
    read();
    const start = Sistem.newGame; Sistem.newGame = function () { U.atStart = { decoded: U.decoded, osc: U.osc }; return start.apply(this, arguments); };
  };
  document.addEventListener("DOMContentLoaded", watch);
  const A = AudioContext.prototype, dec = BaseAudioContext.prototype.decodeAudioData, osc = BaseAudioContext.prototype.createOscillator, src = BaseAudioContext.prototype.createBufferSource;
  A.decodeAudioData = function (b) { return dec.call(this, b).then((x) => { U.decoded++; return x; }); };
  A.createOscillator = function () { U.osc++; return osc.call(this); };
  A.createBufferSource = function () { U.files++; return src.call(this); };
  if (navigator.storage) { const p = navigator.storage.persist.bind(navigator.storage); navigator.storage.persist = () => { U.persist++; return p(); }; }
}

async function context(o) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 360, height: 640 }, hasTouch: true, deviceScaleFactor: process.env.SHOT_DIR ? 2 : 1 }, o || {}));
  ctx.errors = [];
  await ctx.addInitScript(() => localStorage.setItem("aeterna_pwa_settings", JSON.stringify({ tutorialOn: false })));
  await ctx.addInitScript(spy);
  return ctx;
}
async function open(ctx, S, query) {
  const page = await ctx.newPage();
  page.on("pageerror", (e) => ctx.errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") ctx.errors.push(m.text() + " " + m.location().url); });
  page.on("response", (r) => { if (/\/assets\//.test(r.url()) && r.status() >= 400) (ctx.bad = ctx.bad || []).push(r.status() + " " + r.url()); });
  await page.goto(S.base + (query === undefined ? "?unduhan=uji" : query));
  await page.waitForFunction(() => window.UI && window.__u && window.__u.log.length);
  const t = { page, ev: (f, a) => page.evaluate(f, a) };
  t.log = async () => (await t.ev(() => __u.log)).map((s) => JSON.parse(s));
  t.last = async () => (await t.log()).pop();
  t.until = (what, f, ms) => page.waitForFunction(f, null, { timeout: ms || 60000 }).catch(() => { throw new Error("lama: " + what); });
  t.offer = () => t.until("tombol unduh", () => !document.getElementById("btn-download").hidden);
  t.menu = (ms) => t.until("tombol judul", () => !document.getElementById("screen-title").classList.contains("gated"), ms);
  t.tap = () => page.click("#btn-download");
  t.shot = (n) => page.screenshot({ path: path.join(SHOTS, n + ".png") });
  return t;
}
// Isi cache aset: { path: hash isi sebenarnya }
const cached = (t) => t.ev(async () => {
  const out = {}, names = (await caches.keys()).filter((k) => k.startsWith("aeterna-assets-"));
  for (const n of names) { const c = await caches.open(n); for (const q of await c.keys()) { const u = new URL(q.url); if (u.search || /daftar\.json$/.test(u.pathname)) continue; const h = await crypto.subtle.digest("SHA-256", await (await c.match(q)).arrayBuffer()); out[u.pathname.slice(1)] = [...new Uint8Array(h)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join(""); } }
  return { names, files: out };
});
const same = (got, files) => files.filter((f) => got.files[f.path] !== f.hash).map((f) => f.path);
const twice = (list) => list.filter((p, i) => list.indexOf(p) !== i);
const saveText = (t) => t.ev(() => localStorage.getItem("aeterna_pwa_save_v3"));
async function install(ctx, S) { const t = await open(ctx, S); await t.offer(); await t.tap(); await t.menu(); return t; }

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  browser = await chromium.launch({ args: ["--autoplay-policy=user-gesture-required"] });
  const run = async (name, f) => {
    if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
    console.log(name); const S = await serve(), open = [];
    try { await f(S, async (o) => { const c = await context(o); open.push(c); return c; }); } catch (e) { check(name + " berjalan", false, String(e.stack || e)); }
    for (const c of open) await c.close(); await S.close();
  };

  await run("1. Berkas", async () => {
    const saved = JSON.parse(real("assets/daftar.json")), sw = String(real("sw.js"));
    check("daftar.json cocok dengan isi assets/ (path, bytes, hash): " + FILES.length + " berkas, " + TOTAL + " byte", J(saved.files) === J(FILES) && J(Object.keys(saved)) === '["files"]', FILES.filter((f, i) => J(f) !== J(saved.files[i])).slice(0, 3));
    check("BUILD dan ASSET_VERSION sah, minimal v3.13-94 dan 11", V.buildMin(94) && V.assetMin(11), [V.BUILD, V.ASSET_VERSION]);
    check("SHELL_FILES tanpa assets/ dan tests/", !/assets|tests/.test(sw.split("SHELL_FILES = [")[1].split("]")[0]));
  });

  for (const [w, h] of SIZES) await run("2. Pemasangan pertama sampai offline " + w + "x" + h, async (S, make) => {
    const ctx = await make({ viewport: { width: w, height: h } }), tag = w + "x" + h + " ";
    // Save lama: dibuat lewat halaman tanpa layar unduhan, tanpa service worker
    const maker = await make({ serviceWorkers: "block" }), m = await open(maker, S, "");
    const old = await m.ev(() => { Sistem.newGame("STANDARD"); Sistem.state.world.coins = 4321; Sistem.save(); return localStorage.getItem("aeterna_pwa_save_v3"); });
    S.reset();
    await ctx.addInitScript((s) => { if (!localStorage.getItem("aeterna_pwa_save_v3")) localStorage.setItem("aeterna_pwa_save_v3", s); }, old);
    let t = await open(ctx, S); await t.offer();
    let s = await t.last();
    check(tag + "layar tampil: ukuran dan tombol, tombol judul belum ada", s.on && !s.menu && s.text === "Ukuran unduhan " + MB + " MB" && s.btn === "Mulai unduh" && S.asked.length === 0, s);
    await t.page.waitForTimeout(300); await t.shot("1_awal_" + w + "x" + h);
    const look = (name) => t.ev(() => { const L = document.getElementById("title-logo").getBoundingClientRect(), D = document.getElementById("download").getBoundingClientRect(), B = document.getElementById("btn-download").getBoundingClientRect(); return { logo: document.querySelector("#title-logo img").getBoundingClientRect().height > 40, art: !document.getElementById("title-img").hidden, apart: D.top >= L.bottom, inside: D.left >= 0 && D.right <= innerWidth && D.bottom <= innerHeight, btn: B.height === 0 || B.height >= 44, small: [...document.querySelectorAll("#download *")].filter((e) => e.textContent && parseFloat(getComputedStyle(e).fontSize) < (/Marcellus/.test(getComputedStyle(e).fontFamily.split(",")[0]) ? 18 : 14)).map((e) => e.id), font: getComputedStyle(document.getElementById("download-text")).fontFamily.split(",")[0], h2: getComputedStyle(document.getElementById("download-title")).fontWeight, cut: [...document.querySelectorAll("#download p,#download h2,#download button")].some((e) => e.scrollWidth > e.clientWidth + 1) }; }).then((r) => check(tag + name + ": logo dan ilustrasi terlihat, tulisan dan tombol cukup besar, tidak terpotong", r.logo && r.art && r.apart && r.inside && r.btn && !r.small.length && /Nunito Sans/.test(r.font) && r.h2 === "400" && !r.cut, r));
    await look("sebelum unduh");
    await t.tap(); await t.until("setengah jalan", () => +document.getElementById("download-bar").getAttribute("aria-valuenow") >= 40);
    await t.shot("2_jalan_" + w + "x" + h); await look("selama unduh");
    await t.menu(); await t.page.waitForTimeout(300); await t.shot("3_selesai_" + w + "x" + h);
    const log = await t.log(), go = log.filter((x) => x.on && x.pct !== null), mb = go.map((x) => Number(/^(\d+) dari (\d+) MB$/.exec(x.text || "")?.[1] ?? NaN));
    check(tag + "selama unduh: judul, MB, dan Hanya sekali", go.length > 20 && go.every((x) => x.title === "Menyiapkan dunia" && x.note === "Hanya sekali" && x.text.endsWith(" dari " + MB + " MB") && !x.menu), go.find((x) => x.title !== "Menyiapkan dunia" || x.note !== "Hanya sekali" || !x.text.endsWith(" dari " + MB + " MB")));
    check(tag + "kemajuan naik terus sampai penuh, MB cocok dengan garisnya", mb.every((n, i) => (i === 0 || n >= mb[i - 1]) && Math.abs(n / (TOTAL / 1e6) * 100 - go[i].pct) < 3.5) && mb[mb.length - 1] === MB && go[go.length - 1].pct === 100, [mb.length, mb.slice(-3), go.slice(-1)]);
    s = await t.last(); check(tag + "selesai: tombol judul muncul (Lanjutkan ada), layar unduhan hilang", !s.on && s.menu && await t.ev(() => !document.getElementById("btn-continue").hidden), s);
    check(tag + "paling banyak 6 unduhan bersamaan (puncak " + S.peak + ")", S.peak <= 6 && S.peak >= 4, S.peak);
    check(tag + "setiap berkas diunduh tepat sekali", S.got.length === FRESH.length && !twice(S.asked).length, [S.got.length, twice(S.asked)]);
    const c = await cached(t); check(tag + "isi cache sama dengan daftar", !same(c, FILES).length && Object.keys(c.files).length === FILES.length && J(c.names) === J([V.ASSET_CACHE]), [same(c, FILES), c.names]);
    check(tag + "penyimpanan tetap diminta", await t.ev(() => __u.persist) === 1);
    check(tag + "save lama utuh", await saveText(t) === old);

    // Pembukaan kedua: tidak ada layar unduhan, SFX dan jingle siap sebelum permainan
    await t.page.close(); S.reset(); t = await open(ctx, S); await t.menu(10000);
    check(tag + "pembukaan kedua: tidak tampil sama sekali, tidak mengunduh", (await t.log()).every((x) => !x.on) && !S.asked.length && !S.plain.some((p) => p !== "assets/daftar.json"), [await t.log(), S.asked.length, S.plain]);
    check(tag + "SFX belum disiapkan sebelum sentuhan pertama", await t.ev(() => __u.decoded) === 0);
    const sfx = FILES.filter((f) => /^assets\/sfx\/(?!amb_)/.test(f.path)).length;
    await t.page.click("[data-open=newgame]"); await t.page.click("#btn-new-standard"); await t.page.click("#panel-confirm .btn.primary");
    await t.until("permainan mulai", () => __u.atStart, 15000);
    const st = await t.ev(() => [__u.atStart, __u.files]);
    check(tag + "semua " + sfx + " SFX dan jingle siap sebelum permainan, tanpa bunyi buatan kode", st[0].decoded === sfx && st[0].osc === 0 && st[1] >= 1, st);
    await t.ev((s) => { localStorage.setItem("aeterna_pwa_save_v3", s); }, old); await t.page.close();

    // Offline: Lanjutkan, peta, tempur
    S.down = true; await S.close(); await ctx.setOffline(true); ctx.bad = []; t = await open(ctx, S); await t.menu(10000);
    check(tag + "offline: tidak menahan pemain", (await t.log()).every((x) => !x.on) && await t.ev(() => Boolean(navigator.serviceWorker.controller)));
    await t.page.click("#btn-continue"); await t.until("masuk peta", () => UI.getScreen() === "ROAMING" && Roaming.getState().active, 15000);
    check(tag + "offline: Lanjutkan memuat save lama", await t.ev(() => Sistem.state.world.coins) === 4321);
    for (const id of ["town_z1", "floor_3", "village_9_hall", "dungeon_l5", "md_z1_1"]) { await t.ev((m) => { Tempur.stop(); UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start({ mapId: m }); }, id); await t.page.waitForTimeout(700); }
    await t.ev(() => { Cerita.trigger = (e, d) => d && setTimeout(() => d({ played: false }), 0); Tempur.start({ zone: 1, floor: 3, canFlee: true, enemies: [{ speciesId: "mon_z1_wolf", level: 3 }, { speciesId: "mon_z1_raider", level: 3 }] }, () => {}); });
    await t.page.waitForTimeout(1500); await t.shot("4_offline_tempur_" + w + "x" + h);
    check(tag + "offline: peta dan tempur jalan tanpa aset hilang", await t.ev(() => UI.getScreen()) === "BATTLE" && !ctx.bad.length, [await t.ev(() => UI.getScreen()), ctx.bad]);
    check(tag + "tanpa galat konsol", !ctx.errors.length, ctx.errors);
  });

  await run("3. Terputus, dilanjutkan, tanpa jaringan", async (S, make) => {
    const ctx = await make(); S.cutAfter = 80; let t = await open(ctx, S); await t.offer(); await t.tap();
    await t.until("pesan", () => document.getElementById("btn-download").textContent === "Coba lagi", 40000);
    let s = await t.last(); await t.shot("5_putus");
    check("Putus di tengah: berhenti dengan pesan dan Coba lagi, tombol judul tetap tertutup", /Tidak ada jaringan/.test(s.text) && / dari \d+ MB$/.test(s.note) && !s.menu && s.on, s);
    const before = S.got.slice(); check("Sebagian sudah tersimpan", before.length > 50 && before.length < 100, before.length);
    await t.tap(); await t.until("pesan lagi", () => document.getElementById("btn-download").textContent === "Coba lagi" && __u.log.filter((x) => /Coba lagi/.test(x)).length >= 2, 40000);
    check("Coba lagi tanpa jaringan: pesan yang sama", /Tidak ada jaringan/.test((await t.last()).text));
    // Aplikasi ditutup, dibuka tanpa jaringan
    await t.page.close(); await ctx.setOffline(true); t = await open(ctx, S); await t.offer(); await t.tap();
    await t.until("pesan offline", () => document.getElementById("btn-download").textContent === "Coba lagi", 40000);
    check("Dibuka tanpa jaringan sebelum selesai: tetap tertahan dengan pesan", /Tidak ada jaringan/.test((await t.last()).text) && !(await t.last()).menu);
    await t.page.close(); await ctx.setOffline(false); S.down = false; S.cutAfter = Infinity; t = await open(ctx, S); await t.offer(); s = await t.last();
    const left = Math.floor(FILES.filter((f) => !before.includes(f.path)).reduce((n, f) => n + f.bytes, 0) / 1e6);
    check("Dibuka lagi: sisa unduhan ditulis (" + s.text + ")", s.text === "Sisa " + left + " dari " + MB + " MB" && s.btn === "Mulai unduh", [s, left]);
    // Dimuat ulang di tengah: lanjut sendiri
    S.delay = 25; await t.tap(); await t.until("berjalan", () => +document.getElementById("download-bar").getAttribute("aria-valuenow") >= 60);
    await t.page.reload(); await t.menu(); S.delay = 4;
    check("Dimuat ulang di tengah: lanjut tanpa ketukan", (await t.log()).every((x) => x.btn !== "Mulai unduh"), await t.log());
    const again = twice(S.got);
    check("Tidak mengulang berkas yang sudah ada", !again.filter((p) => before.includes(p)).length && again.length <= 6 && new Set(S.got).size === FRESH.length, [again, new Set(S.got).size]);
    check("Isi cache lengkap", !same(await cached(t), FILES).length);
    // Coba lagi di halaman yang sama sesudah jaringan kembali
    const c2 = await make(); S.reset(); S.cutAfter = 60; t = await open(c2, S); await t.offer(); await t.tap(); await t.until("pesan", () => document.getElementById("btn-download").textContent === "Coba lagi", 40000);
    S.down = false; S.cutAfter = Infinity; await t.tap(); await t.menu();
    check("Coba lagi sesudah jaringan kembali: selesai tanpa mengulang", !twice(S.got).length && S.got.length === FRESH.length, [twice(S.got), S.got.length]);
    const noise = ctx.errors.concat(c2.errors).filter((e) => !/ERR_|Failed to fetch|fetching the script/.test(e));
    check("Tanpa galat konsol selain jaringan putus", !noise.length, noise);
  });

  await run("4. Berkas 404 dan pembaruan", async (S, make) => {
    const ctx = await make(), gone = ["assets/portraits/toma_normal.webp", "assets/bg/zone1_ruins.webp"];
    gone.forEach((p) => { S.over[p] = null; }); let t = await install(ctx, S);
    check("404 tidak menahan pemain", !same(await cached(t), FILES.filter((f) => !gone.includes(f.path))).length && gone.every((p) => S.asked.filter((x) => x === p).length === 1));
    await t.page.close(); S.reset(); t = await open(ctx, S); await t.menu(10000);
    check("404 dicatat: pembukaan berikutnya tidak tampil dan tidak ditagih lagi", (await t.log()).every((x) => !x.on) && !S.asked.length, S.asked);

    // Pembaruan: dua berubah dengan nama sama (salinan lama masih di alamat polos), satu baru, satu dihapus
    const mod = ["assets/sfx/coin.ogg", "assets/icons/ui/" + FILES.find((f) => f.path.startsWith("assets/icons/ui/")).path.split("/").pop()];
    S.over[mod[0]] = real("assets/sfx/heal.ogg"); S.over[mod[1]] = real("assets/bg/title_logo.webp"); mod.forEach((p) => { S.stale[p] = real(p); });
    S.over["assets/sfx/baru.ogg"] = real("assets/sfx/hit.ogg");
    const next = FILES.filter((f) => f.path !== "assets/sfx/bell_toll.ogg").map((f) => (mod.includes(f.path) ? { path: f.path, bytes: S.over[f.path].length, hash: hash(S.over[f.path]) } : f)).concat({ path: "assets/sfx/baru.ogg", bytes: S.over["assets/sfx/baru.ogg"].length, hash: hash(S.over["assets/sfx/baru.ogg"]) });
    const want = next.filter((f) => !FILES.some((g) => g.path === f.path && g.hash === f.hash)); S.list(next);
    await t.page.close(); S.reset(); t = await open(ctx, S); await t.offer(); let s = await t.last(); await t.page.waitForTimeout(300); await t.shot("6_pembaruan");
    const mb = (Math.floor(want.reduce((n, f) => n + f.bytes, 0) / 1e5) / 10).toFixed(1).replace(".", ",");
    check("Pembaruan: ukurannya ditulis (" + s.text + ")", s.title === "Pembaruan" && s.text === "Ukuran unduhan " + mb + " MB", [s, mb]);
    await t.tap(); await t.menu(); const c = await cached(t);
    check("Hanya berkas baru dan yang berubah diunduh, isinya terganti", J(S.got.slice().sort()) === J(want.map((f) => f.path).sort()) && !same(c, next.filter((f) => !gone.includes(f.path))).length, [S.got, same(c, next)]);
    check("Berkas yang dihapus dari daftar dibuang", !("assets/sfx/bell_toll.ogg" in c.files));
    await t.page.close(); S.reset(); t = await open(ctx, S); await t.menu(10000);
    check("Sesudah pembaruan: tidak tampil lagi", (await t.log()).every((x) => !x.on) && !S.asked.length, S.asked);

    // Server masih memberi isi lama walau alamatnya segar: tidak menahan, ditagih lagi nanti. Gambar judul berubah: halaman dimuat ulang sekali.
    const list3 = next.map((f) => (f.path === "assets/sfx/fail.ogg" ? { path: f.path, bytes: f.bytes, hash: "0000000000000000" } : f)); S.list(list3);
    await t.page.close(); S.reset(); t = await open(ctx, S); await t.offer(); await t.tap(); await t.menu();
    check("Isi server belum cocok: dicoba dua kali, tidak menahan, berkas lama tetap ada", S.asked.length === 2 && (await cached(t)).files["assets/sfx/fail.ogg"] === FILES.find((f) => f.path === "assets/sfx/fail.ogg").hash, S.asked);
    S.over["assets/bg/title_1.webp"] = real("assets/bg/z1_plains_road.webp"); const art = S.over["assets/bg/title_1.webp"]; S.list(next.map((f) => (f.path === "assets/bg/title_1.webp" ? { path: f.path, bytes: art.length, hash: hash(art) } : f)));
    await t.page.close(); S.reset(); t = await open(ctx, S); await t.offer(); await t.ev(() => { window.__lama = true; }); await t.tap();
    await t.until("dimuat ulang", () => !window.__lama && window.UI && !document.getElementById("screen-title").classList.contains("gated"));
    check("Gambar judul yang berubah langsung dipakai", J(S.got) === '["assets/bg/title_1.webp"]' && await t.ev(async () => { const i = document.getElementById("title-img"); await i.decode(); return i.naturalWidth; }) !== 0 && (await cached(t)).files["assets/bg/title_1.webp"] === hash(art), S.got);
    check("Tanpa galat konsol", !ctx.errors.length, ctx.errors);
  });

  await run("5. Cache lama dipindah", async (S, make) => {
    const ctx = await make(); let t = await install(ctx, S);
    // Seperti pemain build -93: aset tersimpan sambil bermain, tanpa hash, sebagian belum ada, satu versi lama
    const miss = FILES.filter((f, i) => i % 100 === 7).map((f) => f.path), old = "assets/sfx/coin.ogg";
    await t.ev(async ([miss, old, cache]) => { const c = await caches.open(cache); for (const q of await c.keys()) { const u = new URL(q.url), p = u.pathname.slice(1); if (u.search || /daftar/.test(p) || miss.includes(p)) { await c.delete(q); continue; } const r = await c.match(q); await c.put(q.url, new Response(p === old ? "lama" : await r.blob(), { headers: { "Content-Type": r.headers.get("Content-Type") } })); } }, [miss, old, V.ASSET_CACHE]);
    await t.page.close(); S.reset(); t = await open(ctx, S); await t.offer(); const s = await t.last(); await t.tap(); await t.menu();
    check("Pemain lama: hanya yang belum ada dan yang usang diunduh (" + s.text + ")", J(S.got.slice().sort()) === J(miss.concat(old).sort()) && /^Sisa /.test(s.text) && !same(await cached(t), FILES).length, [S.got, miss]);
    // ASSET_VERSION naik, satu berkas berubah
    S.over["sw.js"] = Buffer.from(String(real("sw.js")).replace("ASSET_VERSION = " + V.ASSET_VERSION, "ASSET_VERSION = " + (V.ASSET_VERSION + 1)).replace(V.BUILD, "v3.13-uji")); S.over[old] = real("assets/sfx/hit.ogg");
    const next = FILES.map((f) => (f.path === old ? { path: old, bytes: S.over[old].length, hash: hash(S.over[old]) } : f)); S.list(next);
    await t.page.close(); S.reset(); t = await open(ctx, S);
    // Build baru aktif dan halaman dimuat ulang sendiri; cache lama baru boleh hilang sesudah isinya dipindah.
    for (let i = 0; i < 100 && J(await t.ev(() => caches.keys()).catch(() => 0)) !== J(["aeterna-shell-v3.13-uji", NEXT]); i++) await t.page.waitForTimeout(100);
    await t.until("tombol", () => window.UI && !document.getElementById("btn-download").hidden); await t.tap(); await t.menu(); const c = await cached(t);
    check("ASSET_VERSION naik: berkas yang sama dipindah, hanya yang berubah diunduh", J(S.got) === J([old]) && J(c.names) === J([NEXT]) && !same(c, next).length && !S.plain.filter((p) => !/daftar|fonts/.test(p)).length, [S.got, c.names, same(c, next), S.plain]);
    // Build baru terpasang, lalu dibuka tanpa jaringan: berkas pindahan tetap cukup
    await t.page.close(); await ctx.setOffline(true); t = await open(ctx, S); await t.menu(10000); check("Sesudah itu offline tetap jalan", (await t.log()).every((x) => !x.on));
    check("Tanpa galat konsol", !ctx.errors.length, ctx.errors);
  });

  await run("6. Penyimpanan penuh", async (S, make) => {
    const ctx = await make(); const t = await open(ctx, S); await t.offer(); const cdp = await ctx.newCDPSession(t.page), origin = S.base.slice(0, -1);
    await cdp.send("Storage.overrideQuotaForOrigin", { origin, quotaSize: 15e6 }); await t.tap();
    await t.until("pesan", () => document.getElementById("btn-download").textContent === "Coba lagi"); const s = await t.last(); await t.shot("7_penuh");
    check("Pesan penyimpanan penuh yang jelas", /^Penyimpanan HP penuh\. Kosongkan sekitar \d+ MB, lalu coba lagi\.$/.test(s.text) && !s.menu, s);
    await cdp.send("Storage.overrideQuotaForOrigin", { origin }); await t.tap(); await t.menu();
    check("Sesudah ruang ada: selesai", !same(await cached(t), FILES).length && !ctx.errors.length, ctx.errors);
  });

  await run("7. Tanpa service worker dan uji otomatis", async (S, make) => {
    const play = async (t) => { await t.menu(15000); await t.page.click("[data-open=newgame]"); await t.page.click("#btn-new-standard"); await t.until("permainan mulai", () => Sistem.state && UI.getScreen() !== "TITLE", 15000); return (await t.log()).every((x) => !x.on); };
    const a = await make(); await a.addInitScript(() => { delete Navigator.prototype.serviceWorker; });
    check("Tidak didukung: layar tidak tampil, permainan mulai", await play(await open(a, S)) && !S.asked.length && !a.errors.length, a.errors);
    S.over["sw.js"] = null; const b = await make(); check("Gagal didaftar: layar tidak tampil, permainan mulai", await play(await open(b, S)) && !S.asked.length, b.errors); delete S.over["sw.js"];
    const c = await make(), t = await open(c, S, ""); await t.page.waitForTimeout(1500);
    check("Uji otomatis melewati layar ini", (await t.log()).every((x) => !x.on && x.menu) && !S.asked.length && !c.errors.length, [await t.log(), c.errors]);
  });

  await browser.close();
  console.log("\nHasil: " + (total - fails) + "/" + total + " lulus. Tangkapan layar: " + SHOTS);
  process.exit(fails ? 1 : 0);
})();
