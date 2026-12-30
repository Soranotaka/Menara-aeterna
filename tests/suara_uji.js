/* Uji kartu TU-8: beres-beres aset dan tombol suara (v3.13-99), layar 360x640 dan 360x760.
 * Jalankan dari akar repo:  node tests/suara_uji.js
 * Bagian pembaruan membutuhkan git (build lama diambil dari commit dasar). SHOT_DIR=<folder> menyimpan tangkapan layar.
 */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os");
const { execSync } = require("child_process");
const { chromium } = require("playwright");
const daftar = require("./buat_daftar.js");

const ROOT = path.resolve(__dirname, "..");
const DASAR = "21c31b9"; // build v3.13-98, sebelum kartu ini
const SHOTS = process.env.SHOT_DIR || "";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp",
  ".png": "image/png", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".mp4": "video/mp4", ".woff2": "font/woff2" };
const J = JSON.stringify;
let fails = 0, total = 0;
const check = (name, ok, info) => { total++; if (!ok) fails++; console.log((ok ? "  LULUS " : "  GAGAL ") + name + (ok ? "" : "  -> " + J(info === undefined ? null : info).slice(0, 900))); };

async function serve() {
  const S = { root: ROOT, asked: [] };
  const srv = http.createServer((q, r) => {
    const p = decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/^\//, "") || "index.html", f = path.join(S.root, p);
    S.asked.push(p);
    if (!f.startsWith(S.root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream", "Cache-Control": "max-age=600" });
    fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  S.base = "http://127.0.0.1:" + srv.address().port + "/";
  S.close = () => { srv.closeAllConnections(); return new Promise((ok) => srv.close(ok)); };
  return S;
}

async function open(browser, S, height, opts) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 360, height }, hasTouch: true, deviceScaleFactor: SHOTS ? 2 : 1 }, opts || {}));
  await ctx.addInitScript(() => localStorage.setItem("aeterna_pwa_settings", JSON.stringify({ tutorial: false })));
  const page = await ctx.newPage(), t = { ctx, page, errors: [] };
  page.on("pageerror", (e) => t.errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") t.errors.push(m.text() + " " + m.location().url); });
  t.ev = (f, a) => page.evaluate(f, a);
  t.load = async (q) => { await t.page.goto(S.base + (q || "")); await t.page.waitForFunction(() => window.UI && window.Sistem && window.Roaming && window.Tempur && document.readyState === "complete"); };
  t.shot = async (n) => { if (SHOTS) { await page.waitForTimeout(350); await page.screenshot({ path: path.join(SHOTS, height + "_" + n + ".png") }); } };
  return t;
}

// Tiap kendali digulir ke tampilan, lalu diukur terhadap badan lembar.
const measure = () => [["#opt-bgm"], ["#opt-sfx"], ["#opt-mute"]].map(([sel]) => {
  const el = document.querySelector(sel), box = sel === "#opt-mute" ? el.closest("label") : el, view = document.getElementById("sheet-body");
  box.scrollIntoView({ block: "center" });
  const r = box.getBoundingClientRect(), v = view.getBoundingClientRect();
  const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return { sel, shown: r.width > 0 && r.height >= 44, inside: r.left >= v.left && r.right <= v.right && r.top >= v.top - 1 && r.bottom <= v.bottom + 1,
    hit: box.contains(hit), wide: view.scrollWidth <= view.clientWidth };
});
const state = () => ({ v: AudioFX.getVolumes(), m: AudioFX.isMuted(), bgm: document.getElementById("opt-bgm").value, sfx: document.getElementById("opt-sfx").value,
  bgmText: document.getElementById("opt-bgm-val").textContent, sfxText: document.getElementById("opt-sfx-val").textContent, mute: document.getElementById("opt-mute").checked });

// Geser dengan penunjuk sungguhan ke bagian f (0..1) dari lebar geseran.
async function drag(t, sel, f) {
  await t.ev((s) => document.querySelector(s).scrollIntoView({ block: "center" }), sel);
  const b = await t.page.locator(sel).boundingBox(), y = b.y + b.height / 2;
  await t.page.mouse.move(b.x + b.width / 2, y);
  await t.page.mouse.down();
  await t.page.mouse.move(f <= 0 ? b.x + 1 : f >= 1 ? b.x + b.width - 1 : b.x + 12 + (b.width - 24) * f, y, { steps: 5 });
  await t.page.mouse.up();
}

async function panel(browser, S, height) {
  console.log("Panel Pengaturan 360x" + height);
  const t = await open(browser, S, height, { serviceWorkers: "block" }), ev = t.ev;
  await t.load();
  await t.page.click("#screen-title [data-open=settings]");
  await t.page.waitForTimeout(350);
  let m = await ev(measure);
  check("Dari judul (tanpa permainan): tiga kendali tampil, utuh, bisa diketuk", m.every((x) => x.shown && x.inside && x.hit && x.wide) && await ev(() => !Sistem.state), m);
  check("Teks minimal 14 px", await ev(() => [...document.querySelectorAll("#opt-sound-row *")].every((e) => parseFloat(getComputedStyle(e).fontSize) >= 14 || e.tagName === "INPUT")));
  let s = await ev(state);
  check("Awal: angka = getVolumes, tidak bisu", s.bgmText === Math.round(s.v.bgm * 100) + "%" && s.sfxText === Math.round(s.v.sfx * 100) + "%" && !s.m && !s.mute, s);
  check("Langkah 10%", await ev(() => ["opt-bgm", "opt-sfx"].every((i) => { const e = document.getElementById(i); return e.min === "0" && e.max === "100" && e.step === "10"; })));

  const sfx0 = s.v.sfx;
  await drag(t, "#opt-bgm", 0.3);
  s = await ev(state);
  check("Geser Musik mengubah bgm saja", s.v.bgm === 0.3 && s.v.sfx === sfx0 && s.bgmText === "30%", s);
  await drag(t, "#opt-sfx", 1);
  s = await ev(state);
  check("Geser Efek suara sampai 100%", s.v.sfx === 1 && s.v.bgm === 0.3 && s.sfxText === "100%", s);
  await drag(t, "#opt-sfx", 0);
  check("Geser sampai 0%", (await ev(state)).v.sfx === 0);
  await drag(t, "#opt-sfx", 0.6);
  await t.page.click("#opt-mute");
  s = await ev(state);
  check("Bisu mengubah isMuted, angka geser tetap", s.m && s.mute && s.bgm === "30" && s.sfx === "60" && s.v.bgm === 0.3 && s.v.sfx === 0.6, s);
  await t.shot("judul");

  await t.load();
  await ev(() => UI.openPanel("settings"));
  s = await ev(state);
  check("Sesudah muat ulang: nilai dan bisu tetap", s.v.bgm === 0.3 && s.v.sfx === 0.6 && s.m && s.mute && s.bgm === "30" && s.sfx === "60", s);
  await t.page.click("#opt-mute");
  check("Bisu dimatikan", await ev(() => !AudioFX.isMuted()));

  await ev(() => {
    UI.closeModal();
    Cerita.trigger = (e, done) => setTimeout(() => done({ played: false }), 0);
    Cerita.checkQuestTriggers = (done) => setTimeout(() => done({ played: false }), 0);
    Sistem.newGame("STANDARD");
    UI.switchScreen("TOWN");
  });
  await t.page.waitForTimeout(900);
  await ev(() => UI.openPanel("settings"));
  await t.page.waitForTimeout(350);
  m = await ev(measure);
  check("Dari permainan: tiga kendali tampil, utuh, bisa diketuk", m.every((x) => x.shown && x.inside && x.hit && x.wide), m);
  check("Panel bisa digulir", await ev(() => { const v = document.getElementById("sheet-body"); v.scrollTop = 0; v.scrollTop = 99999; return v.scrollHeight > v.clientHeight && v.scrollTop > 0; }));
  check("Suara tidak masuk save", await ev(() => { Sistem.save(); return !/bgmVolume|sfxVolume|"muted"/.test(localStorage.getItem("aeterna_pwa_save_v3")); }));
  await t.shot("permainan");
  check("Tanpa AudioFX: bagian Suara tersembunyi", await ev(() => {
    const A = window.AudioFX; UI.closeModal(); window.AudioFX = undefined;
    UI.openPanel("settings");
    const hidden = !document.getElementById("opt-sound-row").offsetParent && document.getElementById("opt-visualfx-row").offsetParent !== null;
    window.AudioFX = A; return hidden;
  }));
  check("Tanpa galat konsol", !t.errors.length, t.errors);
  await t.ctx.close();
}

async function assets(browser, S, height) {
  console.log("Aset di permainan 360x" + height);
  S.asked.length = 0;
  const t = await open(browser, S, height, { serviceWorkers: "block" }), ev = t.ev;
  await t.load("?transisi=uji"); // kartu tempat (pemakai latar md_z1_1) juga tampil pada uji otomatis
  await ev(() => {
    Cerita.trigger = (e, done) => setTimeout(() => done({ played: false }), 0);
    Cerita.checkQuestTriggers = (done) => setTimeout(() => done({ played: false }), 0);
    Sistem.newGame("STANDARD");
  });
  const ids = await ev(() => Object.keys(AeternaMaps).filter((i) => !/^test|^LEGEND/.test(i)));
  const legacy = [];
  for (const id of ids) {
    await ev((mapId) => { UI.switchScreen("ROAMING"); Roaming.start({ mapId, openScreen: true }); }, id);
    await t.page.waitForFunction((mapId) => !UI.isTransitionUp() && (Roaming.getMapInfo() || {}).mapId === mapId, id).catch(() => legacy.push(id));
  }
  check("Semua peta Zona 1 (" + ids.length + ") terbuka", !legacy.length, legacy);

  await ev(() => { UI.switchScreen("ROAMING"); Roaming.start({ mapId: "floor_3", openScreen: true }); });
  await t.page.waitForFunction(() => !UI.isTransitionUp() && Roaming.getMapInfo().mapId === "floor_3");
  await ev(() => { Roaming.start({ mapId: "md_z1_1", openScreen: true }); });
  await t.page.waitForFunction(() => { const i = document.querySelector("#place-card img"); return i && /zone1_ruins/.test(i.src) && i.naturalWidth; });
  check("Latar md_z1_1 termuat 720x1280", J(await ev(() => { const i = document.querySelector("#place-card img"); return [i.naturalWidth, i.naturalHeight]; })) === "[720,1280]");
  await t.page.waitForFunction(() => !UI.isTransitionUp());

  // Lembar arketipe = cadangan terakhir: lembar spesiesnya ditolak supaya benar-benar dipakai di laga.
  check("Tanpa galat konsol sebelum laga", !t.errors.length, t.errors);
  await t.page.route("**/mon_z1_wolf*", (r) => r.fulfill({ status: 404, body: "" }));
  await t.load(); // halaman baru: lembar serigala dari peta tadi tidak lagi di memori
  await ev(() => { Sistem.newGame("STANDARD"); UI.switchScreen("ROAMING"); });
  await ev(() => { Roaming.pause(); Tempur.start({ zone: 3, floor: 21, canFlee: true, enemies: [{ archetypeId: "arch_beast", level: 21 }] }, () => {}); });
  await t.page.waitForFunction(() => [...document.querySelectorAll("#battle-timeline .face img")].some((i) => /mon_arch_beast/.test(i.src) && i.naturalWidth), null, { timeout: 30000 }).catch(() => {});
  const face = await ev(() => { const i = [...document.querySelectorAll("#battle-timeline .face img")].find((x) => /mon_arch_beast/.test(x.src)); return i ? [i.naturalWidth, i.naturalHeight] : null; });
  check("Sprite arketipe termuat 384x384 di laga", J(face) === "[384,384]", face);
  t.errors = t.errors.filter((e) => !/mon_z1_wolf/.test(e));
  await t.page.waitForTimeout(600);
  await t.shot("laga");
  check("zone1_tiles.png tidak diminta", !S.asked.some((p) => /zone1_tiles/.test(p)), S.asked.filter((p) => /tiles/.test(p)));
  check("Tanpa galat konsol", !t.errors.length, t.errors);
  await t.ctx.close();
}

// Pemain build lama (cache aset v11) membuka build baru.
async function update(browser, S, height) {
  console.log("Pembaruan dari cache lama 360x" + height);
  const old = fs.mkdtempSync(path.join(os.tmpdir(), "suara_uji_"));
  execSync("git archive " + DASAR + " | tar -x -C " + JSON.stringify(old), { cwd: ROOT });
  S.root = old;
  const t = await open(browser, S, height), ev = t.ev;
  const gateOpen = () => t.page.waitForFunction(() => window.UI && !document.getElementById("screen-title").classList.contains("gated"), null, { timeout: 120000 });
  await t.load("?unduhan=uji");
  await t.page.waitForFunction(() => !document.getElementById("btn-download").hidden);
  await t.page.click("#btn-download");
  await gateOpen();
  await t.page.close();

  S.root = ROOT;
  S.asked.length = 0;
  const page = await t.ctx.newPage();
  t.page = page; t.ev = (f, a) => page.evaluate(f, a);
  page.on("pageerror", (e) => t.errors.push(String(e)));
  await t.load("?unduhan=uji");
  // Build baru aktif, lalu layar judul (yang boleh dimuat ulang sendiri) meminta berkas yang berubah.
  const names = () => page.evaluate(() => caches.keys()).catch(() => []);
  for (let i = 0; i < 300 && !J(await names()).includes("v3.13-100"); i++) await page.waitForTimeout(100);
  await page.waitForFunction(() => window.UI && (!document.getElementById("btn-download").hidden || !document.getElementById("screen-title").classList.contains("gated")), null, { timeout: 60000 });
  if (await page.evaluate(() => !document.getElementById("btn-download").hidden)) await page.click("#btn-download");
  await gateOpen();
  const got = await page.evaluate(async () => {
    const keys = (await caches.keys()).sort(), c = await caches.open("aeterna-assets-v12");
    return { keys, paths: (await c.keys()).map((q) => new URL(q.url).pathname.slice(1)) };
  });
  check("Pembaruan selesai, tidak macet: cache build -100 dan aset v12 saja", J(got.keys) === J(["aeterna-assets-v12", "aeterna-shell-v3.13-100"]), got.keys);
  check("zone1_tiles.png dibuang dari cache", !got.paths.some((p) => /zone1_tiles/.test(p)) && got.paths.includes("assets/sprites/mon_arch_beast.png"));
  const fetched = S.asked.filter((p) => /^assets\/.+\.(png|webp|ogg|mp3)$/.test(p));
  check("Hanya gambar yang berubah diunduh ulang", ["assets/bg/zone1_ruins.webp", "assets/sprites/mon_arch_beast.png"].every((p) => fetched.includes(p)) && fetched.length < 10, fetched);
  check("Tanpa galat halaman", !t.errors.length, t.errors);
  await t.ctx.close();
  fs.rmSync(old, { recursive: true, force: true });
}

(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  console.log("Berkas");
  const files = daftar.build(), saved = JSON.parse(fs.readFileSync(path.join(ROOT, daftar.LIST), "utf8")).files;
  const size = (p) => fs.statSync(path.join(ROOT, p)).size;
  check("daftar.json cocok dengan isi assets/ (" + files.length + " berkas)", J(saved) === J(files), files.filter((f, i) => J(f) !== J(saved[i])).slice(0, 3));
  check("zone1_tiles.png sudah dihapus dan tidak terdaftar", !fs.existsSync(path.join(ROOT, "assets/tilesets/zone1_tiles.png")) && !saved.some((f) => /zone1_tiles/.test(f.path)));
  check("mon_arch_beast.png maks 300 KB (" + size("assets/sprites/mon_arch_beast.png") + " byte)", size("assets/sprites/mon_arch_beast.png") <= 300000);
  check("zone1_ruins.webp maks 250 KB (" + size("assets/bg/zone1_ruins.webp") + " byte)", size("assets/bg/zone1_ruins.webp") <= 250000);
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  check("BUILD v3.13-100, ASSET_VERSION 12", /BUILD = "v3\.13-100"/.test(sw) && /ASSET_VERSION = 12;/.test(sw));

  const browser = await chromium.launch(), S = await serve();
  try {
    for (const height of [640, 760]) {
      await panel(browser, S, height);
      await assets(browser, S, height);
      await update(browser, S, height);
    }
  } catch (e) {
    check("Uji berjalan", false, String(e.stack || e));
  }
  await browser.close();
  await S.close();
  console.log((total - fails) + "/" + total + " lulus");
  process.exit(fails ? 1 : 0);
})();
