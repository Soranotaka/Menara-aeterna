/* Uji otomatis suara suasana (D130) dan teks Tentang. Modul asli semua, AudioContext asli peramban, 360x760.
 * Yang diukur: sumber berulang yang benar-benar berjalan dan hasil kali gain sampai keluaran.
 * Jalankan dari akar repo:  node tests/suasana_uji.js   (Playwright + Chromium)
 */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".mp4": "video/mp4" };
const J = JSON.stringify, IDS = ["amb_wind", "amb_birds", "amb_crickets"];
const SIZES = Object.fromEntries(fs.readdirSync(path.join(ROOT, "assets/sfx")).map((f) => [fs.statSync(path.join(ROOT, "assets/sfx", f)).size, f.replace(".ogg", "")]));
let fails = 0, total = 0, browser;
const check = (name, ok, info) => { total++; if (!ok) fails++; console.log((ok ? "  LULUS " : "  GAGAL ") + name + (ok ? "" : "  -> " + J(info))); };

// mode[id]: "hilang" (404) | "rusak" (isi bukan suara) | "putus" (sambungan diputus)
function serve(mode, asked) {
  const srv = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html"));
    const id = path.basename(f, ".ogg");
    if (IDS.includes(id)) {
      asked.push(id);
      if (mode[id] === "putus") { q.socket.destroy(); return; }
      if (mode[id] === "hilang") { r.writeHead(404); r.end(); return; }
      if (mode[id] === "rusak") { r.writeHead(200, { "Content-Type": "audio/ogg" }); r.end("bukan suara"); return; }
    }
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(r);
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok(srv)));
}

function spy(sizes) {
  const S = window.__a = { all: [], sfx: 0 };
  const P = AudioNode.prototype, connect = P.connect, B = AudioBufferSourceNode.prototype, start = B.start, stop = B.stop;
  P.connect = function (to) { this.__to = to; return connect.apply(this, arguments); };
  const decode = BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData = function (buf) { const id = sizes[buf.byteLength]; return decode.apply(this, arguments).then((b) => { b.__id = id; return b; }); };
  B.start = function () { if (this.loop) { this.__on = true; S.all.push(this); } else S.sfx++; return start.apply(this, arguments); };
  B.stop = function () { this.__on = false; return stop.apply(this, arguments); };
  let hidden = false;
  Object.defineProperty(document, "hidden", { get: () => hidden });
  S.hide = (h) => { hidden = h; document.dispatchEvent(new Event("visibilitychange")); };
  // Yang berjalan: { id: volume } tanpa naik turun angin; "GANDA" bila ada dua salinan.
  S.now = () => {
    const out = {};
    S.all.filter((s) => s.__on).forEach((s) => {
      const id = s.buffer.__id; let n = s.__to, v = 1;
      if (id === "amb_wind") n = n.__to;
      for (; n instanceof GainNode; n = n.__to) v *= n.gain.value;
      out[id] = id in out ? "GANDA" : Math.round(v * 1000) / 1000;
    });
    return out;
  };
  S.sway = () => { const s = S.all.find((x) => x.__on && x.buffer.__id === "amb_wind"); return s ? s.__to.gain.value : null; };
  S.started = () => S.all.length;
}

async function open(mode) {
  const asked = [], srv = await serve(mode || {}, asked);
  const ctx = await browser.newContext({ viewport: { width: 360, height: 760 }, hasTouch: true, serviceWorkers: "block" });
  const page = await ctx.newPage(), errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text() + " " + m.location().url); });
  // Service worker diblokir di sini: register() mengembalikan kosong (reg.update di ui.js), bukan galat permainan.
  page.on("pageerror", (e) => { if (!/reading 'update'/.test(String(e))) errors.push(String(e)); });
  await page.addInitScript(spy, SIZES);
  await page.goto("http://127.0.0.1:" + srv.address().port + "/");
  await page.waitForFunction(() => window.UI && window.Sistem);
  const t = { page, errors, asked, mode, ev: (f, a) => page.evaluate(f, a), wait: (ms) => page.waitForTimeout(ms), now: () => page.evaluate(() => __a.now()) };
  t.close = async () => { await ctx.close(); srv.close(); };
  // Permainan baru tanpa adegan pembuka; pemicu cerita dimatikan supaya peta langsung bisa dipakai.
  t.play = async () => {
    await page.click("#btn-new-game"); await page.click("#btn-new-standard"); await page.waitForFunction(() => Sistem.state);
    await t.ev(() => { Cerita.stop(); Cerita.trigger = (e, d) => d({ played: false }); Cerita.checkQuestTriggers = (d) => d({ played: false }); });
  };
  t.go = (id, time) => t.ev(([id, time]) => { if (time) Sistem.state.world.timeOfDay = time; UI.switchScreen("ROAMING"); Roaming.start({ mapId: id, spawn: "default" }); return [Roaming.getState().mapId, Roaming.getState().mood]; }, [id, time]);
  return t;
}
const SFX = 0.7, MASTER = 0.4;
const same = (got, want, k) => J(Object.keys(got).sort()) === J(Object.keys(want).sort()) && Object.keys(want).every((id) => Math.abs(got[id] - want[id] * SFX * MASTER * (k === undefined ? 1 : k)) < 0.004);
const DAY = { amb_wind: 0.35, amb_birds: 0.6 }, DUSK = { amb_wind: 0.45, amb_birds: 0.2, amb_crickets: 0.35 }, NIGHT = { amb_wind: 0.4, amb_crickets: 0.7 };

async function levels() {
  console.log("1. Tingkat, tempat, dan sambungan");
  const t = await open();
  check("Layar judul: hening, tidak ada yang diunduh", J(await t.now()) === "{}" && !t.asked.length, t.asked);
  await t.page.click("#title-ver"); await t.wait(300);
  check("Sesudah sentuhan pertama di judul: tetap tidak diunduh", !t.asked.length, t.asked);
  await t.play();
  let at = await t.go("town_z1", "DAY"); await t.wait(500); const mid = await t.now(); await t.wait(1900);
  check("Kota siang: angin dan burung, masuk perlahan", same(await t.now(), DAY) && mid.amb_birds < 0.16, [at, mid, await t.now()]);
  check("Jangkrik (tidak dipakai siang) belum diunduh", t.asked.length > 0 && !t.asked.includes("amb_crickets"), t.asked);
  let n = await t.ev(() => __a.started());
  await t.go("floor_1"); await t.wait(100); const right = await t.now(); await t.wait(1700);
  check("Pindah peta: suara yang sama jalan terus, tanpa turun dan tanpa salinan", same(right, DAY) && same(await t.now(), DAY) && await t.ev(() => __a.started()) === n, [right, n]);
  at = await t.go("floor_5"); await t.wait(1800);
  check("floor_5 siang: senja", same(await t.now(), DUSK), [at, await t.now()]);
  await t.go("floor_5", "NIGHT"); await t.wait(1800); check("floor_5 malam: malam", same(await t.now(), NIGHT), await t.now());
  await t.go("floor_1", "DUSK"); await t.wait(1800); check("floor_1 senja", same(await t.now(), DUSK), await t.now());
  const windy = { DAY: { amb_wind: 0.63, amb_birds: 0.3 }, DUSK: { amb_wind: 0.81, amb_birds: 0.1, amb_crickets: 0.35 }, NIGHT: { amb_wind: 0.72, amb_crickets: 0.7 } };
  for (const [id, time] of [["floor_4", "DAY"], ["floor_7", "DUSK"], ["floor_8", "NIGHT"], ["village_4", "DUSK"], ["village_8", "DAY"]]) {
    at = await t.go(id, time); await t.wait(1800); check(id + " " + time + ": berangin", at[0] === id && same(await t.now(), windy[time]), [at, await t.now()]);
  }
  await t.go("floor_1", "DAY"); await t.wait(1800); const day = await t.now();
  await t.ev(() => { Roaming.pause(); Sistem.state.world.timeOfDay = "NIGHT"; Roaming.resume(); }); await t.wait(1800);
  check("Waktu berganti saat kendali kembali: berganti tanpa pindah peta", same(day, DAY) && same(await t.now(), NIGHT), [day, await t.now()]);
  const quiet = await t.ev(() => Object.values(AeternaMaps).filter((m) => m.light === "INDOOR" || ["MINI_DUNGEON", "DUNGEON_L5", "LABYRINTH"].includes(m.mapType)).map((m) => [m.id, m.light + " " + m.mapType]).filter((m) => !/^test_/.test(m[0])));
  const kinds = quiet.map((q) => q[1]).join();
  check("Ada ruangan dalam, mini dungeon, Dungeon L5, dan Labirin untuk diuji", ["INDOOR", "MINI_DUNGEON", "DUNGEON_L5", "LABYRINTH"].every((k) => kinds.includes(k)), quiet);
  for (const [id, kind] of quiet) {
    await t.go("floor_1", "DUSK"); await t.wait(300); at = await t.go(id); await t.wait(1700);
    check(id + " (" + kind + "): hening", at[0] === id && J(await t.now()) === "{}", [at, await t.now()]);
  }
  check("Tanpa galat konsol", !t.errors.length, t.errors); await t.close();
}

async function screens() {
  console.log("2. Layar, volume, dan jingle");
  const t = await open(); await t.play(); await t.go("floor_1", "DAY"); await t.wait(2200);
  for (const s of ["BATTLE", "STORY", "TITLE"]) {
    await t.ev((s) => UI.switchScreen(s), s); await t.wait(200); const mid = await t.now(); await t.wait(550); const off = await t.now();
    await t.ev(() => UI.switchScreen("ROAMING")); await t.wait(1800);
    check(s + ": memudar sekitar 0,5 detik lalu hening; kembali ke peta: berbunyi lagi", mid.amb_birds > 0.01 && mid.amb_birds < 0.16 && J(off) === "{}" && same(await t.now(), DAY), [mid, off, await t.now()]);
  }
  // Tempur dan adegan sungguhan
  await t.ev(() => Roaming._test.useObject(Roaming.getMapInfo().objects.find((o) => o.type === "MONSTER" && o.visible).id)); await t.wait(800); let r = [await t.ev(() => UI.getScreen()), await t.now()];
  check("Tempur sungguhan: hening", J(r) === '["BATTLE",{}]', r);
  await t.ev(() => { Tempur.stop(); UI.switchScreen("ROAMING"); Roaming.start({ mapId: "floor_1" }); }); await t.wait(1800);
  await t.ev(() => { AeternaStory._ts = { a: [{ type: "narasi", text: "x" }] }; Cerita.play("_ts", "a", () => {}); }); await t.wait(800); r = [await t.ev(() => UI.getScreen()), await t.now()];
  check("Adegan sungguhan: hening", J(r) === '["STORY",{}]', r);
  await t.ev(() => { Cerita.stop(); UI.switchScreen("ROAMING"); Roaming.start({ mapId: "floor_1" }); }); await t.wait(1800);
  // Layar Mundur
  await t.ev(() => { UI.showDefeatNotice({ messageKey: "TOWN", zone: 1 }, () => {}); Roaming.start({ mapId: "town_z1" }); }); await t.wait(800); r = [await t.ev(() => UI.isDefeatNoticeUp()), await t.now()];
  await t.wait(2500); await t.ev(() => Roaming.start({ mapId: "town_z1" })); await t.wait(1800);
  check("Layar hitam sesudah Mundur: hening walau peta baru sudah dimulai di baliknya", J(r) === "[true,{}]" && same(await t.now(), DAY), [r, await t.now()]);
  // Menu dan panel
  let n = await t.ev(() => __a.started());
  await t.ev(() => UI.switchScreen("MENU")); await t.wait(700); const menu = await t.now(); await t.ev(() => { UI.openPanel("settings"); }); await t.wait(700); const panel = await t.now();
  await t.ev(() => UI.switchScreen("ROAMING")); await t.wait(300);
  check("Menu dan panel: tetap jalan, tidak mulai ulang", same(menu, DAY) && same(panel, DAY) && same(await t.now(), DAY) && await t.ev(() => __a.started()) === n, [menu, panel]);
  await t.ev(() => { for (let i = 0; i < 5; i++) { AudioFX.setAmbience({ amb_wind: 0.35, amb_birds: 0.6, slash: 1, amb_rain: 1 }); } }); await t.wait(100);
  check("Isi sama dan ID asing: tidak ada yang berubah", same(await t.now(), DAY) && await t.ev(() => __a.started()) === n, await t.now());
  // Berbalik di tengah pemudaran: sumber yang sama dipakai lagi
  await t.ev(() => AudioFX.stopAmbience()); await t.wait(250); await t.ev(() => AudioFX.setAmbience({ amb_wind: 0.35, amb_birds: 0.6 })); await t.wait(1800);
  check("Berhenti lalu diminta lagi di tengah pemudaran: tanpa salinan baru", same(await t.now(), DAY) && await t.ev(() => __a.started()) === n, await t.now());
  // Bisu dan volume
  await t.ev(() => AudioFX.setMute(true)); await t.wait(300); const mute = await t.now(); await t.ev(() => AudioFX.setMute(false)); await t.wait(300);
  check("Bisu: diam; dibuka lagi: kembali", same(mute, DAY, 0) && same(await t.now(), DAY), [mute, await t.now()]);
  await t.ev(() => AudioFX.setVolume(undefined, 0.35)); await t.wait(300); const half = await t.now(); await t.ev(() => AudioFX.setVolume(undefined, 0.7)); await t.wait(300);
  check("Mengikuti volume SFX", same(half, DAY, 0.5), half);
  await t.ev(() => Roaming.setVisualFx && Roaming.setVisualFx("LITE")); await t.go("floor_1"); await t.wait(300);
  check("Efek visual Ringan: suara sama", same(await t.now(), DAY), await t.now());
  // Angin naik turun
  const sway = []; for (let i = 0; i < 60; i++) { sway.push(await t.ev(() => __a.sway())); await t.wait(250); }
  const lo = Math.min(...sway), hi = Math.max(...sway), jump = Math.max(...sway.map((v, i) => (i ? Math.abs(v - sway[i - 1]) : 0)));
  check("Angin naik turun pelan sampai 25%", lo >= 0.749 && lo < 0.8 && hi <= 1.251 && hi > 1.2 && jump < 0.1, [lo, hi, jump]);
  // Jingle
  await t.ev(() => AudioFX.playJingle("quest_done")); await t.wait(400); const duck = await t.now(); await t.wait(5500);
  check("quest_done: ikut dikecilkan ke 30%, lalu kembali", same(duck, DAY, 0.3) && same(await t.now(), DAY), [duck, await t.now()]);
  for (const id of ["victory", "defeat"]) {
    r = await t.ev(async (id) => {
      const zz = (ms) => new Promise((ok) => setTimeout(ok, ms)), out = {};
      UI.switchScreen("BATTLE"); await zz(700); AudioFX.playJingle(id); await zz(200);
      AudioFX.playBGM("explore"); UI.switchScreen("ROAMING"); await zz(600); out.held = [AudioFX.getCurrentTrack(), __a.now()];
      const t0 = performance.now(); let amb = 0, bgm = 0;
      while ((!amb || !bgm) && performance.now() - t0 < 8000) { if (!bgm && AudioFX.getCurrentTrack()) bgm = performance.now(); if (!amb && Object.keys(__a.now()).length) amb = performance.now(); await zz(10); }
      out.gap = Math.abs(amb - bgm); out.both = Boolean(amb && bgm); await zz(1800); out.end = __a.now(); return out;
    }, id);
    check(id + ": suasana menunggu dan masuk bersama kembalinya BGM", J(r.held) === "[null,{}]" && r.both && r.gap < 100 && same(r.end, DAY), r);
  }
  // Latar belakang
  n = await t.ev(() => __a.started()); await t.ev(() => __a.hide(true)); await t.wait(50); const hid = await t.now();
  await t.go("floor_1", "NIGHT"); await t.wait(200); const hid2 = await t.now(); await t.ev(() => __a.hide(false)); await t.wait(1900);
  check("Latar belakang: langsung berhenti; kembali: menurut waktu sekarang, tanpa salinan", J([hid, hid2]) === "[{},{}]" && same(await t.now(), NIGHT) && await t.ev(() => __a.started()) === n + 2, [hid, hid2, await t.now()]);
  await t.ev(() => UI.switchScreen("TITLE")); await t.wait(700); await t.ev(() => { __a.hide(true); __a.hide(false); }); await t.wait(300);
  check("Kembali dari latar belakang di layar judul: tetap hening", J(await t.now()) === "{}", await t.now());
  check("Tidak masuk save", !/amb_|ambience/i.test(await t.ev(() => JSON.stringify(Sistem.state))));
  check("Tanpa galat konsol", !t.errors.length, t.errors); await t.close();
}

async function broken() {
  console.log("3. Berkas hilang, rusak, atau jaringan putus");
  const t = await open({ amb_wind: "hilang", amb_birds: "rusak", amb_crickets: "putus" }); await t.play();
  await t.go("floor_1", "DUSK"); await t.wait(1500);
  const osc = await t.ev(() => { let n = 0; const o = BaseAudioContext.prototype.createOscillator; BaseAudioContext.prototype.createOscillator = function () { n++; return o.apply(this, arguments); }; window.__osc = () => n; const b = __a.sfx; AudioFX.playSFX("coin"); return b; });
  await t.wait(500); await t.ev(() => AudioFX.playSFX("coin")); await t.wait(200);
  check("Hening; BGM dan SFX tetap jalan", J(await t.now()) === "{}" && await t.ev(() => AudioFX.getCurrentTrack()) === "explore" && await t.ev(() => __a.sfx) > osc, await t.now());
  let n = t.asked.length; const o = await t.ev(() => __osc());
  t.mode.amb_crickets = ""; await t.go("floor_2"); await t.wait(2200);
  const again = t.asked.slice(n);
  check("Peta berikutnya: hanya yang gagal karena jaringan dicoba lagi, lalu berbunyi", again.length > 0 && again.every((id) => id === "amb_crickets") && same(await t.now(), { amb_crickets: 0.35 }), [again, await t.now()]);
  check("Tanpa bunyi buatan", await t.ev(() => __osc()) === o);
  check("Tanpa galat konsol", !t.errors.length, t.errors); await t.close();
}

async function about() {
  console.log("4. Tentang");
  const t = await open(); await t.page.click(".title-low [data-open=about]"); await t.wait(500);
  const txt = await t.page.locator("#panel-about").innerText();
  const rows = fs.readFileSync(path.join(ROOT, "assets/CREDITS.md"), "utf8").split("\n").filter((l) => /^\| [a-z_]+ \|/.test(l)).map((l) => l.split("|").map((c) => c.trim()));
  const makers = rows.map((c) => (/^(CC0|\[CC)/.test(c[4]) ? c[3] : c[4])).filter((m) => m !== "-");
  check("Semua pembuat di CREDITS.md disebut", rows.length >= 29 && makers.every((m) => txt.includes(m)), makers.filter((m) => !txt.includes(m)));
  check("Musik judul, jingle, dan suara suasana ada", ["Fantasy Choir 1", "gearfox98", "Spring Spring", "SketchMan3", "isaiah658"].every((s) => txt.includes(s)), txt);
  check("victory ditulis lengkap", txt.includes('"Won!", spuispuin, CC-BY 4.0'), txt);
  check("Kalimat \"Semua audio berlisensi CC0\" hilang, juga di kode", !/semua(nya)?( audio berlisensi)? CC0/i.test(txt + fs.readFileSync(path.join(ROOT, "js/ui.js"), "utf8")));
  const fit = await t.ev(() => { const p = document.getElementById("panel-about"), s = document.getElementById("sheet-body"); s.scrollTop = 99999; const b = p.querySelector("button").getBoundingClientRect(); return [p.scrollWidth <= p.clientWidth, document.documentElement.scrollWidth <= 360, b.bottom <= 760 && b.top >= s.getBoundingClientRect().top]; });
  check("Muat di 360x760 (daftarnya digulir sampai tombol Tutup)", fit.every(Boolean), fit);
  if (process.argv[2]) await t.page.screenshot({ path: path.resolve(process.argv[2], "tentang.png") });
  check("Tanpa galat konsol", !t.errors.length, t.errors); await t.close();
}

(async () => {
  browser = await chromium.launch();
  for (const part of [levels, screens, broken, about]) {
    try { await part(); } catch (e) { check(part.name + " berjalan sampai akhir", false, String(e.stack || e)); }
  }
  await browser.close();
  console.log((fails ? "GAGAL " : "SEMUA LULUS ") + (total - fails) + "/" + total);
  process.exit(fails ? 1 : 0);
})();
