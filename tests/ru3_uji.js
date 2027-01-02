/* Uji otomatis RU-3: layar judul (gambar, video, musik, Lanjutkan, Permainan Baru, Pengaturan, Tentang).
 * Modul asli semua. Jalankan dari akar repo:  node tests/ru3_uji.js [folder tangkapan layar]
 * Tiap bagian memakai halaman sendiri, di 360x760 dan 360x640.
 */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const SHOTS = process.argv[2] ? path.resolve(process.argv[2]) : "";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".mp4": "video/mp4" };
const J = JSON.stringify, KEY = "aeterna_pwa_save_v3", PWA = "aeterna_pwa_settings";
const V = require("./bantu_uji_umum.js"), BUILD = V.BUILD; // yang harus tampil di judul dan Tentang
let fails = 0, total = 0, browser, base, goodSave;

function serve() {
  const srv = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html"));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(r);
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok(srv)));
}

const check = (name, ok, info) => {
  total++; if (!ok) fails++;
  console.log((ok ? "  LULUS " : "  GAGAL ") + name + (ok ? "" : "  -> " + J(info)));
};

// Dijalankan sebelum skrip game: pencatat tulisan save, percobaan musik, nada cadangan, dan galat.
function spy(o) {
  if (!sessionStorage.getItem("__ready")) {
    sessionStorage.setItem("__ready", "1");
    Object.keys(o.store).forEach((k) => localStorage.setItem(k, o.store[k]));
  }
  const S = window.__s = { writes: [], bgm: [], els: [], osc: 0, video: [], stillFirst: [] };
  ["setItem", "removeItem"].forEach((m) => {
    const real = Storage.prototype[m];
    Storage.prototype[m] = function (k) { if (this === localStorage) S.writes.push(m + ":" + k); return real.apply(this, arguments); };
  });
  const A = window.Audio;
  window.Audio = function () { const a = new A(); S.els.push(a); return a; };
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (this.tagName === "VIDEO") {
      S.video.push(this);
      const img = document.getElementById("title-img");
      S.stillFirst.push(img.complete && img.naturalWidth > 0 && !img.hidden && !this.classList.contains("on"));
      if (o.denyVideo) return Promise.reject(new DOMException("ditolak", "NotAllowedError"));
    }
    else S.bgm.push(this.getAttribute("src"));
    return play.apply(this, arguments);
  };
  const osc = AudioContext.prototype.createOscillator;
  AudioContext.prototype.createOscillator = function () { S.osc++; return osc.apply(this, arguments); };
}

async function open(o) {
  o = Object.assign({ w: 360, h: 760, store: {} }, o);
  const ctx = await browser.newContext({ viewport: { width: o.w, height: o.h }, hasTouch: true, deviceScaleFactor: o.scale || 1, serviceWorkers: o.sw ? "allow" : "block", reducedMotion: o.reduce ? "reduce" : "no-preference" });
  const page = await ctx.newPage(), errors = [], dialogs = [];
  page.on("console", (m) => { if (m.type() === "error" && !(/title\.mp3/.test(m.location().url) || (o.mayFail && o.mayFail.test(m.location().url)))) errors.push(m.text() + " " + m.location().url); });
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("dialog", (d) => { dialogs.push(d.message()); d.dismiss(); });
  if (o.route) await o.route(page);
  await page.addInitScript(spy, { store: o.store, denyVideo: o.denyVideo });
  await page.goto(base);
  await page.waitForFunction(() => { const i = document.getElementById("title-img"); return window.UI && (i.complete && i.naturalWidth || i.hidden); });
  await page.waitForTimeout(150);
  return { page, errors, dialogs, ev: (f, a) => page.evaluate(f, a), close: () => ctx.close() };
}

const seen = (t, sel) => t.page.locator(sel).isVisible();
const save = (t) => t.ev((k) => localStorage.getItem(k), KEY);
const videoOn = (t) => t.page.waitForFunction(() => { const v = document.querySelector("#screen-title video"); return v && v.classList.contains("on") && v.currentTime > 0; }, null, { timeout: 8000 }).then(() => true, () => false);

// Kotak semua isi layar judul: di dalam layar, tidak saling menutupi, tulisan tidak terpotong.
function layout() {
  const sel = ["#title-logo", "#btn-continue", "#btn-new-game", ".title-low [data-open=settings]", ".title-low [data-open=about]", "#title-ver"];
  const H = innerHeight, bad = [], list = [];
  sel.forEach((q) => {
    const el = document.querySelector(q);
    if (!el.offsetParent) return;
    const r = el.getBoundingClientRect();
    list.push({ q, x: r.left, y: r.top, r: r.right, b: r.bottom });
    if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > H) bad.push(q + " keluar layar");
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) bad.push(q + " terpotong");
    if (q !== "#title-logo" && r.height < 44) bad.push(q + " < 44 px");
    if (q !== "#title-logo") [el, ...el.querySelectorAll("*")].forEach((e) => { if (parseFloat(getComputedStyle(e).fontSize) < 14) bad.push(q + " tulisan < 14 px"); });
    if (q === "#title-logo" ? r.bottom > H * 0.3 + 1 : r.top < H * 0.72 - 1) bad.push(q + " di luar ruang tulisan " + Math.round(r.top) + "-" + Math.round(r.bottom));
  });
  list.forEach((a, i) => list.slice(i + 1).forEach((b) => { if (Math.min(a.r, b.r) - Math.max(a.x, b.x) > 1 && Math.min(a.b, b.b) - Math.max(a.y, b.y) > 1) bad.push(a.q + "+" + b.q); }));
  return bad;
}

const sections = {
  async "Tanpa save"(z) {
    const t = await open(z);
    check("Lanjutkan tidak ada; Permainan Baru, Pengaturan, Tentang ada", !(await seen(t, "#btn-continue")) && await seen(t, "#btn-new-game") && await seen(t, ".title-low [data-open=settings]") && await seen(t, ".title-low [data-open=about]"));
    const r = await t.ev(() => ({ st: Sistem.state, sum: Sistem.getSaveSummary(), w: __s.writes, img: document.getElementById("title-img").getAttribute("src"), logo: document.querySelector("#title-logo img").naturalWidth, fit: getComputedStyle(document.getElementById("title-img")).objectFit }));
    check("State null, ringkasan null, tidak ada tulisan ke penyimpanan", r.st === null && r.sum === null && !r.w.length, r);
    check("Gambar title_1 dan logo tampil", r.img === "assets/bg/title_1.webp" && r.logo === 1080 && r.fit === "cover", r);
    const bad = await t.ev(layout); check("Tata letak", !bad.length, bad);
    if (z.shot) { const s = await open(Object.assign({ scale: 2 }, z)); await s.page.waitForTimeout(900); await s.page.screenshot({ path: path.join(SHOTS, "ru3_tanpa_save_" + z.h + ".png") }); await s.close(); }
    return t;
  },

  async "Dengan save"(z) {
    const t = await open(Object.assign({ store: { [KEY]: goodSave } }, z));
    const r = await t.ev(() => ({ st: Sistem.state, sum: Sistem.getSaveSummary(), w: __s.writes, info: document.getElementById("continue-info").textContent }));
    check("Ringkasan benar: " + r.info, r.info === "Lantai 3 \u00B7 Lv 7 \u00B7 17 Nov 2026 (Hari 12)" && r.sum.floor === 3 && r.sum.lv === 7 && r.sum.mode === "STANDARD" && r.sum.flags.UJI === true, r);
    check("State tetap null, localStorage tidak berubah", r.st === null && !r.w.length && await save(t) === goodSave, r.w);
    const bad = await t.ev(layout); check("Tata letak", !bad.length, bad);
    if (z.shot) { const s = await open(Object.assign({ scale: 2, store: { [KEY]: goodSave } }, z)); await s.page.waitForTimeout(900); await s.page.screenshot({ path: path.join(SHOTS, "ru3_dengan_save_" + z.h + ".png") }); await s.close(); }
    const long = await t.ev((src) => { document.getElementById("continue-info").textContent = "Lantai 100 \u00B7 Lv 100 \u00B7 28 Nov 2027 (Hari 388)"; return eval("(" + src + ")")(); }, layout.toString());
    check("Tata letak dengan ringkasan terpanjang", !long.length, long);
    await t.page.click("#btn-continue");
    await t.page.waitForFunction(() => UI.getScreen() === "ROAMING" && Roaming.getState().mapId);
    const g = await t.ev(() => ({ lv: Sistem.state.roster.sora.lv, map: Roaming.getState().mapId, bgm: AudioFX.getCurrentTrack() }));
    check("Lanjutkan memuat save ke peta; musik peta menggantikan title", g.lv === 7 && g.map === "town_z1" && g.bgm === "town", g);
    await t.ev(() => UI.switchScreen("TITLE")); await t.page.waitForTimeout(100);
    check("Kembali ke judul: musik title diminta lagi, Lanjutkan ada", await t.ev(() => AudioFX.getCurrentTrack()) === "title" && await seen(t, "#btn-continue"));
    return t;
  },

  async "Save lama dan rusak"(z) {
    // meta.parryAid: migrasi biasa menulis pengaturan PWA; ringkasan tidak boleh.
    const old = JSON.parse(goodSave); old.meta.parryAid = false; old.meta.version = "3.6"; old.meta.mode = "IRONMAN";
    const a = await open(Object.assign({ store: { [KEY]: J(old) } }, z));
    const r = await a.ev(() => ({ sum: Sistem.getSaveSummary(), w: __s.writes, st: Sistem.state }));
    check("Save versi lama: ringkasan ada, tidak ada yang ditulis", r.sum && r.sum.mode === "IRONMAN" && !r.w.length && r.st === null, r); await a.close();
    const t = await open(Object.assign({ store: { [KEY]: "{rusak" } }, z));
    check("Save rusak: Lanjutkan ada tanpa ringkasan", await seen(t, "#btn-continue") && !(await seen(t, "#continue-info")) && await t.ev(() => Sistem.getSaveSummary()) === null);
    await t.page.click("#btn-continue");
    const m = await t.ev(() => [document.getElementById("toast-root").textContent, UI.getScreen(), Sistem.state]);
    check("Diketuk: pesan galat, tetap di judul, save tidak diubah", /Save rusak atau tidak sah/.test(m[0]) && m[1] === "TITLE" && m[2] === null && await save(t) === "{rusak", m);
    return t;
  },

  async "Permainan Baru"(z) {
    for (const [btn, mode, name] of [["#btn-new-standard", "STANDARD", "Standar"], ["#btn-new-ironman", "IRONMAN", "Aeterna"]]) {
      const t = await open(z);
      await t.page.click("#btn-new-game");
      const vis = await seen(t, "#btn-new-standard") && await seen(t, "#btn-new-ironman");
      await t.page.click("#panel-newgame [data-close]");
      check(name + ": dua pilihan tampil; Batal kembali ke judul tanpa permainan", vis && !(await seen(t, "#btn-new-standard")) && await seen(t, "#btn-new-game") && await t.ev(() => Sistem.state) === null && await save(t) === null);
      await t.page.click("#btn-new-game"); await t.page.click(btn);
      await t.page.waitForFunction(() => UI.getScreen() !== "TITLE");
      const r = await t.ev(() => [Sistem.state.meta.mode, UI.getScreen(), Cerita.isPlaying(), AudioFX.getCurrentTrack()]);
      check(name + ": tanpa save langsung mulai, adegan pembuka berjalan, bukan musik title", r[0] === mode && r[1] === "STORY" && r[2] && r[3] !== "title", r);
      check(name + ": tanpa galat", !t.errors.length && !t.dialogs.length, [t.errors, t.dialogs]); await t.close();

      const o = await open(Object.assign({ store: { [KEY]: goodSave } }, z));
      await o.page.click("#btn-new-game"); await o.page.click(btn);
      const ask = await o.page.locator("#panel-confirm").innerText();
      await o.page.locator("#panel-confirm button", { hasText: "Batal" }).click();
      check(name + ": save lama minta konfirmasi; Batal tidak mengubah apa pun", /menimpa save lama/.test(ask) && await o.ev(() => Sistem.state) === null && await save(o) === goodSave && await seen(o, "#btn-continue"), ask);
      await o.page.click("#btn-new-game"); await o.page.click(btn);
      await o.page.locator("#panel-confirm button", { hasText: "Lanjutkan" }).click();
      await o.page.waitForFunction(() => UI.getScreen() !== "TITLE");
      const n = await o.ev(() => [Sistem.state.meta.mode, Sistem.state.roster.sora.lv, UI.getScreen()]);
      check(name + ": setuju = permainan baru; tanpa dialog bawaan peramban", n[0] === mode && n[1] === 1 && n[2] === "STORY" && !o.dialogs.length && !o.errors.length, [n, o.dialogs, o.errors]); await o.close();
    }
  },

  async "Pengaturan dan Tentang"(z) {
    const t = await open(z);
    await t.page.click(".title-low [data-open=settings]");
    const need = ["#opt-autotiming", "#btn-save", "#btn-backup-image", "#btn-backup-file", "#btn-settings-title"], any = ["#opt-parryaid", "#opt-visualfx", "#opt-move", "#btn-restore-image", "#btn-check-image", "#btn-restore-file"];
    const hid = [], shown = []; for (const q of need) hid.push(await seen(t, q)); for (const q of any) shown.push(await seen(t, q));
    check("Tanpa permainan: tombol yang butuh state tersembunyi, sisanya ada", hid.every((x) => !x) && shown.every(Boolean), [hid, shown]);
    await videoOn(t);
    await t.page.click("#opt-visualfx [data-fx=LITE]"); const lite = await t.ev(() => [JSON.parse(localStorage.aeterna_pwa_settings).visualFx, document.querySelectorAll("#screen-title video").length]);
    await t.page.click("#opt-visualfx [data-fx=FULL]"); const full = await videoOn(t);
    check("Efek visual dari judul: Ringan melepas video, Penuh memasangnya lagi", J(lite) === J(["LITE", 0]) && full, [lite, full]);
    await t.page.click("#opt-move [data-move=TAP]"); await t.page.click("#opt-parryaid");
    check("Pilihan lain tersimpan, save tidak dibuat", await t.ev(() => { const o = JSON.parse(localStorage.aeterna_pwa_settings); return o.moveControl === "TAP" && o.parryAid === false; }) && await save(t) === null && await t.ev(() => Sistem.state) === null);
    await t.page.click("#sheet header [data-close]");
    await t.page.click(".title-low [data-open=about]");
    const txt = await t.page.locator("#panel-about").innerText();
    const credits = [...fs.readFileSync(path.join(ROOT, "assets/CREDITS.md"), "utf8").matchAll(/^\| (?!ID|-)[^|]+\|[^|]+\|[^|]+\| ([^|]+) \| CC0/gm)].map((m) => m[1].trim());
    check("Tentang: nama game, CC0, semua pembuat di CREDITS.md", /Menara Aeterna/.test(txt) && /CC0/.test(txt) && credits.length > 10 && credits.every((c) => txt.includes(c)), [credits.filter((c) => !txt.includes(c)), txt]);
    await t.page.locator("#panel-about button").click();
    for (let i = 0; i < 5; i++) await t.page.click("#title-ver");
    check("Ketuk versi 5 kali: mode pengembang menyala", await seen(t, "#dev-toggle"));
    await t.ev(() => { Sistem.newGame("STANDARD"); UI.switchScreen("MENU"); UI.openPanel("settings"); });
    const back = []; for (const q of need) back.push(await seen(t, q));
    check("Dalam permainan semua tombol Pengaturan ada lagi", back.every(Boolean), back);
    return t;
  },

  async "BUILD"(z) {
    const t = await open(Object.assign({ sw: true }, z));
    const ok = await t.page.waitForFunction((b) => document.getElementById("title-ver").textContent === "build " + b, BUILD, { timeout: 10000 }).then(() => true, () => false);
    await t.page.click(".title-low [data-open=about]");
    check("Versi dan Tentang menampilkan " + BUILD, ok && (await t.page.locator("#panel-about").innerText()).includes(BUILD));
    await t.page.click("#panel-about button"); const bad = await t.ev(layout); check("Tata letak dengan tulisan build", !bad.length, bad);
    return t;
  },

  async "Video"(z) {
    const t = await open(z);
    check("Video tampil dan berputar", await videoOn(t));
    const p = await t.ev(() => { const v = __s.video[0]; return { a: [v.muted, v.loop, v.playsInline, !v.controls, v.paused], still: __s.stillFirst, n: document.querySelectorAll("video").length }; });
    check("Tanpa suara, berulang, di dalam halaman, tanpa tombol; gambar diam lebih dulu", J(p.a) === J([true, true, true, true, false]) && J(p.still) === "[true]" && p.n === 1, p);
    await t.page.click("#btn-new-game"); await t.page.click("#btn-new-standard"); await t.page.waitForFunction(() => UI.getScreen() !== "TITLE");
    const d = await t.ev(() => { const v = __s.video[0]; return [v.isConnected, v.hasAttribute("src"), v.readyState, v.videoWidth, v.buffered.length, v.networkState === 0 || v.networkState === 3, v.paused, document.querySelectorAll("video").length]; });
    check("Keluar dari judul: video terlepas dari memori", J(d) === J([false, false, 0, 0, 0, true, true, 0]), d);
    await t.ev(() => UI.switchScreen("TITLE")); check("Kembali ke judul: video dipasang lagi", await videoOn(t));

    const none = async (name, o) => {
      const x = await open(Object.assign(o, z)); await x.page.waitForTimeout(900);
      const r = await x.ev(() => { const i = document.getElementById("title-img"); return { v: document.querySelectorAll("video").length, img: i.naturalWidth > 0 && !i.hidden, tried: __s.video.length }; });
      check(name + ": gambar diam saja, tanpa galat", r.v === 0 && r.img && r.tried === (o.tried || 0) && !x.errors.length, [r, x.errors]); await x.close();
    };
    await none("Efek visual LITE", { store: { [PWA]: J({ visualFx: "LITE" }) } });
    await none("Gerak dikurangi", { reduce: true });
    await none("Berkas video gagal", { tried: 1, mayFail: /title_1\.mp4/, route: (pg) => pg.route("**/title_1.mp4", (q) => q.fulfill({ status: 404 })) });
    await none("Putar otomatis ditolak", { tried: 1, denyVideo: true });
    await none("Video tidak terdaftar", { route: (pg) => pg.route("**/js/data_master.js", (q) => q.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(ROOT, "js/data_master.js"), "utf8").replace(', "video": "title_1.mp4"', "") })) });
    return t;
  },

  async "Pilihan gambar dan cadangan"(z) {
    const list = (pg) => pg.route("**/js/data_master.js", (q) => q.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(ROOT, "js/data_master.js"), "utf8")
      .replace(/("TITLE_SCREENS": \[)[^\]]*\]/, '$1{ file: "title_1.webp" }, { file: "z1_plains_road.webp", reqFlag: "UJI" }, { file: "tidak_ada.webp", reqFlag: "UJI_HILANG" }]') }));
    const src = (t) => t.ev(() => document.getElementById("title-img").getAttribute("src"));
    let t = await open(Object.assign({ route: list }, z)); const a = await src(t); await t.close();
    t = await open(Object.assign({ route: list, store: { [KEY]: goodSave } }, z)); const b = await src(t); await t.close();
    const s = JSON.parse(goodSave); s.flags = { UJI_HILANG: true };
    t = await open(Object.assign({ route: list, store: { [KEY]: J(s) }, mayFail: /tidak_ada/ }, z));
    await t.page.waitForFunction(() => /title_1/.test(document.getElementById("title-img").src) && !document.getElementById("title-img").hidden);
    const c = await src(t); await t.close();
    check("Tanpa save = title_1; flag menyala = entri terakhir; file tidak ada = title_1", /title_1/.test(a) && /plains_road/.test(b) && /title_1/.test(c), [a, b, c]);
    t = await open(Object.assign({ mayFail: /title_logo/, route: (pg) => pg.route("**/title_logo.webp", (q) => q.fulfill({ status: 404 })) }, z));
    const txt = (await t.page.locator("#title-logo").innerText()).split(/\n+/).map((x) => x.trim()).filter(Boolean), bad = await t.ev(layout);
    check("Logo tidak ada: tulisan biasa", J(txt) === J(["MENARA", "AETERNA", "Seratus lantai. Satu kali kesempatan."]) && !bad.length, [txt, bad]);
    return t;
  },

  async "Musik title"(z) {
    // Berkas tidak ada: hening. Rute 404 dipasang agar uji ini tetap berlaku sesudah title.mp3 masuk repo.
    const t = await open(Object.assign({ route: (pg) => pg.route("**/title.mp3", (q) => q.fulfill({ status: 404 })) }, z));
    const n0 = await t.ev(() => __s.bgm.length);
    await t.page.touchscreen.tap(180, z.h / 2); await t.page.waitForTimeout(5000); // lewat batas nada cadangan (4 d) dan coba ulang (3 d)
    const r = await t.ev(() => [__s.bgm, __s.osc]);
    check("title.mp3 tidak ada: hening, satu permintaan, tanpa nada cadangan", n0 === 0 && J(r) === J([["assets/bgm/title.mp3"], 0]), [n0, r]);

    const mp3 = fs.readFileSync(path.join(ROOT, "assets/bgm/town.mp3"));
    const m = await open(Object.assign({ route: (pg) => pg.route("**/title.mp3", (q) => q.fulfill({ contentType: "audio/mpeg", body: mp3 })) }, z));
    const quiet = await m.ev(() => __s.bgm.length === 0);
    await m.page.touchscreen.tap(180, z.h / 2); await m.page.waitForFunction(() => __s.els.length && __s.els[0].currentTime > 0, null, { timeout: 8000 }).catch(() => {});
    const p = await m.ev(() => { const e = __s.els[0], o = [e.loop, !e.paused, Math.abs(e.volume - AudioFX.getVolumes().bgm) < 0.01]; AudioFX.setVolume(0.2); o.push(Math.abs(e.volume - 0.2) < 0.01); AudioFX.setMute(true); o.push(e.volume === 0); AudioFX.setMute(false); return o; });
    check("Ada: mulai saat sentuhan pertama, berulang, mengikuti volume dan bisu", quiet && p.every(Boolean), [quiet, p]);
    await m.page.click("#btn-new-game"); await m.page.click("#btn-new-standard"); await m.page.waitForFunction(() => UI.getScreen() !== "TITLE"); await m.page.waitForTimeout(1300);
    check("Masuk permainan: musik title berhenti", await m.ev(() => __s.els[0].paused && AudioFX.getCurrentTrack() !== "title"));
    check("Tanpa galat konsol", !m.errors.length, m.errors); await m.close();
    return t;
  }
};

(async () => {
  const srv = await serve();
  base = "http://127.0.0.1:" + srv.address().port + "/";
  browser = await chromium.launch();
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const m = await open({});
  goodSave = await m.ev((k) => {
    Sistem.newGame("STANDARD"); const s = Sistem.state;
    s.world.floor = s.world.highestFloor = 3; s.world.day = 12; s.roster.sora.lv = 7; s.flags.UJI = true; Sistem.save();
    return localStorage.getItem(k);
  }, KEY);
  await m.close();
  for (const h of [760, 640]) {
    for (const name of Object.keys(sections)) {
      console.log(name + " (360x" + h + ")");
      try {
        const t = await sections[name]({ w: 360, h, shot: Boolean(SHOTS) });
        if (t) { check("Tanpa galat konsol dan dialog bawaan", !t.errors.length && !t.dialogs.length, [t.errors, t.dialogs]); await t.close(); }
      } catch (e) { check(name + " selesai", false, String(e).slice(0, 400)); }
    }
  }
  check("BUILD sah, minimal v3.13-88", V.buildMin(88));
  console.log("\nHasil: " + (total - fails) + "/" + total + " lulus.");
  await browser.close(); srv.close();
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
