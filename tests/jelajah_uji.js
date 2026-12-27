/* Uji otomatis Kartu Jelajah (P0 v3.12): world.exploredMaps, minimap Zona Lantai yang terungkap per petak 4x4,
 * penanda dan bentuk minimap, serta kilauan (objek MATERIAL) termasuk isian loot dan tas penuh.
 * Jalankan dari akar repo:  node tests/jelajah_uji.js   (Playwright + Chromium)
 *   JELAJAH_FOTO=<folder>   simpan tangkapan layar (Lantai 1 baru dimasuki, sesudah berjalan, satu kilauan)
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };
const J = JSON.stringify;
const SHOTS = process.env.JELAJAH_FOTO || "";

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info).slice(0, 700)));
}

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
      const f = path.join(ROOT, u === "/" ? "index.html" : u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("404"); return; }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve(srv));
  });
}

// ---------------------------------------------------------------------------- Alat di halaman (window.__p)
function installTools() {
  const P = window.__p = { toasts: [], labels: [] };
  const sleep = P.sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const toast = UI.toast;
  UI.toast = (m, t) => { P.toasts.push(String(m)); toast(m, t); };
  // Label barang di atas kepala Sora (P0 5.9f) menggantikan toast kilauan dan peti.
  const loot = UI.lootLabels, full = UI.bagFullLabel;
  UI.lootLabels = (list, o) => { list.forEach((l) => P.labels.push(l.name + " x" + l.qty)); loot(list, o); };
  UI.bagFullLabel = () => { P.labels.push("Tas penuh"); full(); };
  Cerita.trigger = (e, done) => { if (done) done({ played: false }); };
  P.W = () => Sistem.state.world;
  P.fresh = () => { Sistem.newGame("STANDARD"); Sistem.save(); };
  P.free = async () => { for (let i = 0; i < 200; i++) { await sleep(20); const s = Roaming.getState(); if (s.active && !s.hold && !s.paused) return; } throw new Error("kendali tidak kembali"); };
  P.go = async (cfg) => { UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start(cfg); await P.free(); };
  P.raw = () => JSON.parse(localStorage.getItem("aeterna_pwa_save_v3"));
  P.obj = (id) => Roaming.getMapInfo().objects.find((o) => o.id === id);
  P.marks = () => Roaming.getMinimapMarks().map((m) => m.kind + ":" + m.id).sort();
  // Satu langkah sungguhan lewat tombol arah.
  P.step = async (dir) => {
    const a = Roaming.getPosition(), code = "Arrow" + dir;
    window.dispatchEvent(new KeyboardEvent("keydown", { code }));
    for (let i = 0; i < 200; i++) { await sleep(5); const b = Roaming.getPosition(); if (b.col !== a.col || b.row !== a.row) break; }
    window.dispatchEvent(new KeyboardEvent("keyup", { code }));
    await sleep(350);
    return Roaming.getPosition();
  };
  // Petak yang seharusnya terbuka dari satu posisi: dihitung sel demi sel.
  P.want = (list, w, h) => {
    const out = new Set(), pw = Math.ceil(w / 4);
    list.forEach((p) => { for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (Math.hypot(c - p[0], r - p[1]) <= 6) out.add(Math.floor(r / 4) * pw + Math.floor(c / 4)); });
    return [...out].sort((a, b) => a - b);
  };
  // Bandingkan titik tengah tiap sel di kanvas minimap dengan bentuk yang seharusnya. Sel di bawah penanda dilewati.
  P.checkMinimap = async (open) => {
    await sleep(80);
    const cv = document.getElementById("minimap").tagName === "CANVAS" ? document.getElementById("minimap") : document.querySelector("#minimap canvas");
    const m = Roaming.getMapInfo(), g = m.walkable, h = g.length, w = g[0].length, px = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
    const pad = Math.max(w / cv.width, h / cv.height) <= 1 && Math.min((cv.width - 6) / w, (cv.height - 6) / h) < 1 ? 0 : 6;
    const s = Math.min((cv.width - pad) / w, (cv.height - pad) / h), ox = (cv.width - w * s) / 2, oy = (cv.height - h * s) / 2;
    const at = (c, r) => [ox + (c + 0.5) * s, oy + (r + 0.5) * s];
    const pos = Roaming.getPosition(), skip = Roaming.getMinimapMarks().map((x) => at(x.c, x.r)).concat([at(pos.col, pos.row)], m.objects.filter((o) => !["CHEST", "MATERIAL", "TRAP", "MONSTER", "INSCRIPTION", "DOOR", "SWITCH", "CAMP", "NPC"].includes(o.type)).map((o) => at(o.c, o.r)));
    const seen = {}, hole = {};
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      if (g[r][c] === "." || seen[c + "," + r]) continue;
      const cells = [], todo = [[c, r]]; let edge = false;
      while (todo.length) {
        const [x, y] = todo.pop();
        if (x < 0 || y < 0 || x >= w || y >= h) { edge = true; continue; }
        if (g[y][x] === "." || seen[x + "," + y]) continue;
        seen[x + "," + y] = 1; cells.push(x + "," + y);
        todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      if (!edge && cells.length <= 4) cells.forEach((k) => { hole[k] = 1; });
    }
    const set = new Set(open), bad = [], out = { lit: 0, dark: 0, holes: 0, big: 0, hidden: 0 };
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      const [x, y] = at(c, r);
      if (!pad && (r < 2 || c < 2 || r > h - 3 || c > w - 3)) continue; // di bawah garis bingkai minimap (2 piksel), tidak pernah lantai
      if (skip.some((k) => Math.abs(k[0] - x) < 9 && Math.abs(k[1] - y) < 9)) continue;
      const i = (Math.floor(y) * cv.width + Math.floor(x)) * 4, lit = !(px[i] === 7 && px[i + 1] === 11 && px[i + 2] === 20);
      const isOpen = set.has(Math.floor(r / 4) * Math.ceil(w / 4) + Math.floor(c / 4)), floor = g[r][c] === "." || !!hole[c + "," + r];
      if (lit !== (isOpen && floor)) bad.push([c, r, lit]);
      if (lit) out.lit++; else out.dark++;
      if (isOpen && hole[c + "," + r]) out.holes++;
      if (isOpen && !floor) out.big++;
      if (!isOpen && floor) out.hidden++;
    }
    out.bad = bad.slice(0, 8); out.ok = !bad.length;
    return out;
  };
}

async function openGame(browser, base, size, errors, scale) {
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: scale || 1, serviceWorkers: "block" });
  const page = await ctx.newPage();
  const urls = [];
  page.on("request", (q) => urls.push(q.url()));
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/Failed to load resource|ERR_|AudioContext|Service Worker registration blocked|willReadFrequently/.test(m.text())) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  const ready = async () => {
    await page.waitForFunction(() => window.Sistem && window.Tempur && window.Roaming && window.Cerita && window.UI && window.AeternaMaps);
    await page.evaluate(installTools);
  };
  await page.goto(base + "index.html");
  await ready();
  return { page, urls, ev: (fn, a) => page.evaluate(fn, a === undefined ? null : a), reload: async () => { await page.reload(); await ready(); }, close: () => ctx.close() };
}

// ---------------------------------------------------------------------------- 1. Penyimpanan
async function partSave(g) {
  console.log("1. Penyimpanan (world.exploredMaps)");
  check("BUILD sah, minimal v3.13-81", require("./bantu_uji_umum.js").buildMin(81));
  let r = await g.ev(() => {
    __p.fresh();
    const out = { ver: Sistem.state.meta.version, fresh: JSON.stringify(__p.W().exploredMaps), time: __p.W().timeOfDay, empty: Sistem.getExplored("floor_1") };
    const disk = localStorage.getItem("aeterna_pwa_save_v3");
    out.a = Sistem.markExplored("floor_1", [0, 9, 383]);
    out.code = __p.W().exploredMaps.floor_1;
    out.again = Sistem.markExplored("floor_1", [9, 383]); out.same = __p.W().exploredMaps.floor_1 === out.code;
    out.one = Sistem.markExplored("floor_1", 3); out.none = Sistem.markExplored("floor_1", []);
    out.junk = Sistem.markExplored("floor_1", [-1, 384, 1.5, "x", null, 999]);
    out.list = Sistem.getExplored("floor_1");
    out.notWritten = localStorage.getItem("aeterna_pwa_save_v3") === disk;
    Sistem.save(); out.saved = __p.raw().world.exploredMaps;
    out.other = ["town_z1", "village_2", "md_z1_1", "dungeon_l5", "labyrinth_l10", "test_f1", "__proto__", "", null].map((id) => [Sistem.markExplored(id, [1]).ok, Sistem.getExplored(id).length]);
    out.keys = Object.keys(__p.W().exploredMaps);
    return out;
  });
  check("meta.version 3.12; permainan baru: exploredMaps {}, timeOfDay DAY (D78)", r.ver === "3.12" && r.fresh === "{}" && r.time === "DAY" && J(r.empty) === "[]", r);
  // Lantai 1 = 64x96 sel = 16x24 petak = 384 bit = 48 byte (PE-9c).
  const bytes = [...Buffer.from(r.code, "base64")];
  check("Satu bit per petak: 384 petak Lantai 1 = 48 byte, tepat tiga bit menyala", bytes.length === 48 && bytes[0] === 1 && bytes[1] === 2 && bytes[47] === 1 << 7 && bytes.filter(Boolean).length === 3, bytes);
  check("markExplored aman diulang, menerima satu nomor atau daftar, mengabaikan nomor tidak sah", r.a.added === 3 && r.again.added === 0 && r.same && r.one.added === 1 && r.none.ok && r.junk.added === 0 && J(r.list) === "[0,3,9,383]", r);
  check("markExplored tidak menulis save; ikut save berikutnya", r.notWritten && Object.keys(r.saved).join() === "floor_1", r.saved);
  check("Hanya peta FLOOR yang dicatat", r.other.every((x) => x[0] === false && x[1] === 0) && J(r.keys) === '["floor_1"]', r.other);

  r = await g.ev(() => {
    const out = {}, old = __p.raw(), enc = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
    old.meta.version = "3.11"; old.world.coins = 777; delete old.world.exploredMaps;
    localStorage.setItem("aeterna_pwa_save_v3", JSON.stringify(old));
    Sistem.load(); out.load = [Sistem.state.meta.version, JSON.stringify(__p.W().exploredMaps), __p.W().coins];
    Sistem.markExplored("floor_1", [5]);
    out.imp = Sistem.importCode(enc(old)).ok; out.impState = [Sistem.state.meta.version, JSON.stringify(__p.W().exploredMaps), __p.W().coins];
    Sistem.markExplored("floor_1", [5, 6]); Sistem.markExplored("floor_6", [100]);
    const code = Sistem.exportCode();
    Sistem.newGame("STANDARD"); out.rt = Sistem.importCode(code).ok; out.rtState = [Sistem.getExplored("floor_1"), Sistem.getExplored("floor_6")];
    const bad = __p.raw(); bad.world.exploredMaps = [1]; out.badType = Sistem.importCode(enc(bad)); out.kept = Sistem.getExplored("floor_1");
    // Catatan yang panjangnya tidak cocok, rusak, atau bukan lantai.
    const odd = __p.raw(); odd.world.exploredMaps = { floor_1: btoa("\xff\xff"), floor_2: "%%%", floor_3: 7, town_z1: "AAAA", floor_4: "A", floor_5: old.x || btoa(String.fromCharCode.apply(null, new Uint8Array(18).fill(255))) };
    localStorage.setItem("aeterna_pwa_save_v3", JSON.stringify(odd)); out.oddLoad = !!Sistem.load();
    out.odd = [1, 2, 3, 4].map((f) => Sistem.getExplored("floor_" + f).length); out.readOnly = __p.W().exploredMaps.floor_1 === btoa("\xff\xff");
    out.restart = Sistem.markExplored("floor_1", [7]); out.after = Sistem.getExplored("floor_1");
    return out;
  });
  check("Save 3.11 dimuat: versi 3.12, exploredMaps {}, data utuh", J(r.load) === J(["3.12", "{}", 777]), r.load);
  check("Kode cadangan 3.11 diimpor: exploredMaps {}, data utuh", r.imp && J(r.impState) === J(["3.12", "{}", 777]), r.impState);
  check("Ekspor lalu impor 3.12: petak kedua lantai utuh", r.rt && J(r.rtState) === "[[5,6],[100]]", r.rtState);
  check("Impor exploredMaps bukan objek ditolak, state tidak berubah", !r.badType.ok && /exploredMaps/.test(r.badType.message) && J(r.kept) === "[5,6]", r.badType);
  check("Panjang catatan tidak cocok atau rusak: peta mulai tertutup, tanpa galat, pembacaan tidak mengubah apa pun", r.oddLoad && J(r.odd) === "[0,0,0,0]" && r.readOnly, r);
  check("Sesudah catatan yang tidak cocok, penandaan mulai dari awal", r.restart.added === 1 && J(r.after) === "[7]", r);
}

// Lantai 2 (96x96 = 576 petak): catatan bertahan, dan save dari peta 64x64 lama tetap bisa dipakai.
async function partBig(g) {
  console.log("1b. Lantai 2 berukuran 96x96");
  const some = [0, 7, 8, 23, 24, 255, 256, 300, 431, 575];
  let r = await g.ev(async (some) => {
    __p.fresh(); const out = {};
    await __p.go({ mapId: "floor_2" }); const p = Roaming.getPosition();
    out.start = [Sistem.getExplored("floor_2"), __p.want([[p.col, p.row]], 96, 96)];
    out.mark = Sistem.markExplored("floor_2", some.concat([576, 999])); out.walk = Sistem.getExplored("floor_2");
    out.code = __p.W().exploredMaps.floor_2; await __p.go({ mapId: "town_z1" }); Sistem.save(); out.disk = __p.raw().world.exploredMaps.floor_2 === out.code;
    return out;
  }, some);
  check("Petak radius 6 di peta 96x96 tercatat; petak terakhir 575, petak 576 ditolak", J(r.start[0]) === J(r.start[1]) && some.every((n) => r.walk.includes(n)) && Math.max(...r.walk) === 575, r);
  check("Satu bit per petak: 576 petak = 72 byte = 96 huruf, ikut ditulis ke save", r.code.length === 96 && Buffer.from(r.code, "base64").length === 72 && r.disk, r.code);
  const before = r.walk;
  await g.reload();
  r = await g.ev(async () => {
    Sistem.load(); const out = { load: Sistem.getExplored("floor_2") };
    await __p.go({ mapId: "floor_2" }); out.after = Sistem.getExplored("floor_2"); out.shape = await __p.checkMinimap(out.after);
    const code = Sistem.exportCode(); Sistem.newGame("STANDARD"); out.imp = Sistem.importCode(code).ok; out.rt = Sistem.getExplored("floor_2");
    Sistem.markExplored("floor_2", Array.from({ length: 576 }, (_, i) => i)); out.full = Sistem.getExplored("floor_2").length; Sistem.save(); return out;
  });
  check("Sesudah simpan dan muat ulang halaman: semua petak Lantai 2 tetap terbuka, minimap sama", J(r.load) === J(before) && before.every((n) => r.after.includes(n)) && r.shape.ok, r);
  check("Ekspor lalu impor: petak Lantai 2 utuh", r.imp && J(r.rt) === J(r.after) && r.full === 576, r);
  await g.reload();
  r = await g.ev(async () => {
    const out = {}; Sistem.load(); out.full = Sistem.getExplored("floor_2").length;
    // Save dari peta 64x64: 32 byte catatan, posisi yang sekarang tebing, peti dan kilauan sudah diambil.
    __p.fresh(); await __p.go({ mapId: "floor_2" });
    const M = AeternaMaps.floor_2, used = ["obj_chest_f2_1", "obj_glint_f2_1", "obj_mat_f2_2"], bad = [];
    used.forEach((id) => Sistem.markObjectUsed("floor_2", id)); Sistem.save();
    const old = __p.raw(); old.world.exploredMaps = { floor_2: btoa(String.fromCharCode.apply(null, new Uint8Array(32).fill(255))) };
    localStorage.setItem("aeterna_pwa_save_v3", JSON.stringify(old)); out.loaded = !!Sistem.load();
    out.closed = Sistem.getExplored("floor_2").length;
    for (const [col, row] of [[0, 0], [2, 2], [63, 63], [36, 57]]) { await __p.go({ mapId: "floor_2", spawn: { col, row, dir: "DOWN" } }); const p = Roaming.getPosition(); if (p.col !== M.spawns.default.col || p.row !== M.spawns.default.row) bad.push([col, row, p]); }
    out.bad = bad; out.taken = used.map((id) => { const o = __p.obj(id); return o.type === "CHEST" ? o.opened : !o.visible; }); out.still = used.every((id) => Sistem.isObjectUsed("floor_2", id));
    return out;
  });
  check("Peta terbuka penuh (576 petak) juga bertahan sesudah muat ulang", r.full === 576, r);
  check("Save peta 64x64 lama: jelajah Lantai 2 mulai tertutup, tanpa galat", r.loaded && r.closed === 0, r);
  check("Posisi lama yang sekarang tebing atau di balik penghadang jatuh ke titik masuk", !r.bad.length, r.bad);
  check("Peti dan kilauan yang sudah diambil tetap terambil", r.still && r.taken.every(Boolean), r);
}

// ---------------------------------------------------------------------------- 2. Terungkap, penanda, bentuk
async function partMinimap(g) {
  console.log("2. Minimap Zona Lantai");
  let r = await g.ev(async () => {
    __p.fresh(); const out = {};
    await __p.go({ mapId: "floor_1", spawn: "from_town" });
    const a = Roaming.getPosition();
    out.start = [Sistem.getExplored("floor_1"), __p.want([[a.col, a.row]], 64, 96)];
    out.disk0 = JSON.stringify(__p.raw().world.exploredMaps) === JSON.stringify(__p.W().exploredMaps);
    out.shape0 = await __p.checkMinimap(out.start[1]);
    out.marks0 = __p.marks();
    const path = [[a.col, a.row]];
    const go = async (d) => { const p = await __p.step(d); path.push([p.col, p.row]); };
    for (let i = 0; i < 6; i++) await go("Left"); while (Roaming.getPosition().row < 85) await go("Down"); for (let i = 0; i < 12; i++) await go("Left"); // lewat lorong ke ruang barat
    out.moved = Math.abs(path[path.length - 1][0] - a.col);
    out.walk = [Sistem.getExplored("floor_1"), __p.want(path, 64, 96)];
    out.disk1 = JSON.stringify(__p.raw().world.exploredMaps) === JSON.stringify(__p.W().exploredMaps);
    out.shape1 = await __p.checkMinimap(out.walk[1]);
    await __p.go({ mapId: "town_z1" }); out.disk2 = JSON.stringify(__p.raw().world.exploredMaps) === JSON.stringify(__p.W().exploredMaps);
    out.townKeys = Object.keys(__p.W().exploredMaps);
    return out;
  });
  check("Saat peta dimulai: tepat petak yang punya sel dalam radius 6, langsung ikut save", J(r.start[0]) === J(r.start[1]) && r.disk0, r.start);
  check("Tiap langkah membuka petak radius 6; petak lama tetap terbuka", r.moved >= 10 && r.walk[0].length > r.start[0].length && J(r.walk[0]) === J(r.walk[1]), r);
  check("Langkah tidak menulis save; pindah peta menyimpannya; kota tidak dicatat", !r.disk1 && r.disk2 && J(r.townKeys) === '["floor_1"]', [r.disk1, r.disk2, r.townKeys]);
  check("Minimap yang digambar = petak terungkap saja (awal dan sesudah berjalan)", r.shape0.ok && r.shape1.ok && r.shape0.hidden > 500 && r.shape1.lit > r.shape0.lit, [r.shape0, r.shape1]);
  check("Lantai 1 baru dimasuki: tangga naik tidak ditandai", !r.marks0.some((m) => /STAIRS_NEXT/.test(m)), r.marks0);
  const walked = r.walk[0];

  await g.reload();
  r = await g.ev(async () => {
    Sistem.load(); const out = { load: Sistem.getExplored("floor_1") };
    await __p.go({ mapId: "floor_1", spawn: "from_town" });
    out.shape = await __p.checkMinimap(out.load);
    // Insight tinggi (lentera lebih luas) tidak berpengaruh.
    __p.fresh(); Sistem.devAddInsight(60); await __p.go({ mapId: "floor_1", spawn: "from_town" });
    const p = Roaming.getPosition(); out.ins = [Sistem.getExplored("floor_1"), __p.want([[p.col, p.row]], 64, 96)];
    return out;
  });
  check("Sesudah pindah peta dan halaman dimuat ulang: petak dan minimap sama", J(r.load) === J(walked) && r.shape.ok, r);
  check("Insight tidak memperluas petak yang terbuka", J(r.ins[0]) === J(r.ins[1]), r.ins);

  r = await g.ev(async () => {
    __p.fresh(); const out = { shapes: {} }, all = Array.from({ length: 576 }, (_, i) => i);
    // Semua lantai: tertutup lebih dulu (penanda), lalu dibuka semua (bentuk).
    out.closed = {}; out.open = {}; out.types = {};
    for (const f of [1, 2, 3, 4, 5]) {
      await __p.go({ mapId: "floor_" + f });
      const seen = new Set(Sistem.getExplored("floor_" + f)), info = Roaming.getMapInfo(), pw = Math.ceil(info.w / 4);
      const inOpen = (o) => seen.has(Math.floor(o.r / 4) * pw + Math.floor(o.c / 4));
      const exits = info.objects.filter((o) => o.visible && ["STAIRS_NEXT", "STAIRS_DOWN", "DUNGEON_GATE", "VILLAGE_GATE", "PORTAL_EXIT", "VILLAGE_EXIT"].includes(o.type));
      const story = info.objects.filter((o) => o.visible && o.story);
      out.closed[f] = [__p.marks(), exits.filter((o) => inOpen(o) || o.type === "VILLAGE_GATE" || o.story).map((o) => o.type + ":" + o.id).concat(story.map((o) => "STORY:" + o.id)).sort()];
      out.hiddenExits = (out.hiddenExits || 0) + exits.filter((o) => !inOpen(o) && o.type !== "VILLAGE_GATE").length;
      out.farVillage = out.farVillage || exits.some((o) => o.type === "VILLAGE_GATE" && !inOpen(o));
      Sistem.markExplored("floor_" + f, all); await __p.go({ mapId: "floor_" + f });
      out.open[f] = [__p.marks(), exits.map((o) => o.type + ":" + o.id).concat(story.map((o) => "STORY:" + o.id)).sort()];
      out.shapes[f] = await __p.checkMinimap(all);
    }
    return out;
  });
  check("Belum terungkap: tangga dan gerbang dungeon tidak ditandai, gerbang desa tetap", [1, 2, 3, 4, 5].every((f) => J(r.closed[f][0]) === J(r.closed[f][1])) && r.hiddenExits >= 5 && r.farVillage, r.closed);
  check("Sudah terungkap: semua jalan keluar ditandai", [1, 2, 3, 4, 5].every((f) => J(r.open[f][0]) === J(r.open[f][1])), r.open);
  check("Bentuk Lantai 1-5 terbuka penuh: hanya sel yang bisa diinjak, lubang sampai 4 sel terisi, sisanya gelap", [1, 2, 3, 4, 5].every((f) => r.shapes[f].ok && r.shapes[f].big > 50) && r.shapes[1].holes > 20, r.shapes);

  r = await g.ev(async () => {
    // "!" di bagian yang belum terungkap: tampil beserta ikon objeknya (tangga naik jauh di utara).
    __p.fresh(); const old = Cerita.hasReadyTrigger, out = {};
    Cerita.hasReadyTrigger = (e) => e.objectId === "obj_stairs_1";
    await __p.go({ mapId: "floor_1", spawn: "from_town" }); out.on = __p.marks();
    Cerita.hasReadyTrigger = () => false;
    Roaming.pause(); Roaming.resume(); out.off = __p.marks();
    // Jalan keluar muncul sesudah petaknya terungkap, lalu tetap walau pemain menjauh.
    await __p.go({ mapId: "floor_1", spawn: "from_above" }); out.near = __p.marks();
    await __p.go({ mapId: "floor_1", spawn: "from_town" }); out.back = __p.marks();
    Cerita.hasReadyTrigger = old;
    // Peti, kilauan, jebakan tidak pernah ditandai, juga saat pemain berdiri di sampingnya.
    out.secret = [];
    for (const id of ["obj_chest_f1_1", "obj_mat_f1_1", "obj_trap_f1_1"]) {
      const o = AeternaMaps.floor_1.objects.find((x) => x.id === id);
      await __p.go({ mapId: "floor_1", spawn: { col: o.col, row: o.row + 1, dir: "UP" } }); out.secret.push(...__p.marks().filter((m) => m.includes(id)));
    }
    // Gerbang mini dungeon: aturan lama (tidak pernah di minimap bertingkat).
    Sistem.devUnlockMiniDungeon("md_z1_1"); Sistem.markExplored("floor_3", Array.from({ length: 576 }, (_, i) => i)); await __p.go({ mapId: "floor_3" });
    out.md = [Roaming.getMapInfo().objects.some((o) => o.type === "MD_GATE" && o.visible), __p.marks().some((m) => /MD_GATE/.test(m))];
    // Peta bertingkat selain lantai tidak berubah: semua jalan keluar dan "!" sejak awal, tanpa catatan.
    out.others = [];
    for (const id of ["dungeon_l5", "test_obj"]) {
      await __p.go({ mapId: id });
      const want = [];
      Roaming.getMapInfo().objects.filter((o) => o.visible).forEach((o) => {
        if (["STAIRS_NEXT", "STAIRS_DOWN", "DUNGEON_GATE", "VILLAGE_GATE", "PORTAL_EXIT"].includes(o.type)) want.push(o.type + ":" + o.id);
        if (o.story) want.push("STORY:" + o.id);
      });
      out.others.push([__p.marks(), want.sort()]);
    }
    await __p.go({ mapId: "village_2" }); out.keys = Object.keys(__p.W().exploredMaps).sort();
    return out;
  });
  check("\"!\" di bagian belum terungkap tampil beserta ikon objeknya, hilang keduanya sesudah selesai", r.on.includes("STORY:obj_stairs_1") && r.on.includes("STAIRS_NEXT:obj_stairs_1") && !r.off.some((m) => /obj_stairs_1/.test(m)), r);
  check("Tangga naik muncul sesudah petaknya terungkap, lalu tetap", r.near.includes("STAIRS_NEXT:obj_stairs_1") && r.back.includes("STAIRS_NEXT:obj_stairs_1"), [r.near, r.back]);
  check("Peti, kilauan, dan jebakan tidak pernah ditandai", !r.secret.length, r.secret);
  check("MD_GATE tetap mengikuti aturan lama", r.md[0] && !r.md[1], r.md);
  check("Dungeon L5, Labirin, dan desa tidak berubah dan tidak dicatat", r.others.every((x) => J(x[0]) === J(x[1])) && r.others[1][0].length === 5 && J(r.keys) === '["floor_1","floor_3"]', r);

  r = await g.ev(async () => {
    // Peta lantai hasil generator (Lantai 6): aturan yang sama. PE-9b: peta final dilepas dulu supaya generator dipakai.
    const final6 = AeternaMaps.floor_6; delete AeternaMaps.floor_6; __p.fresh(); const out = {};
    await __p.go({ floor: 6, mapType: "FLOOR" });
    const p = Roaming.getPosition(); out.engine = Roaming.getState().engine;
    out.list = [Sistem.getExplored("floor_6"), __p.want([[p.col, p.row]], 48, 48)]; out.shape = await __p.checkMinimap(out.list[1]);
    const n = out.list[0].length; let q = p; for (let i = 0; i < 8 && Math.floor(q.row / 4) === Math.floor(p.row / 4); i++) q = await __p.step("Down");
    out.grow = Sistem.getExplored("floor_6").length > n;
    Sistem.markExplored("floor_6", Array.from({ length: 144 }, (_, i) => i)); await __p.go({ floor: 6, mapType: "FLOOR" });
    out.full = await __p.checkMinimap(Array.from({ length: 144 }, (_, i) => i));
    // Peta uji berjenis FLOOR: terungkap selama sesi, tanpa catatan di save.
    await __p.go({ mapId: "test_f1" }); const t = Roaming.getPosition(); out.test = await __p.checkMinimap(__p.want([[t.col, t.row]], 24, 32));
    out.keys = Object.keys(__p.W().exploredMaps); AeternaMaps.floor_6 = final6;
    return out;
  });
  check("Peta generator (Lantai 6): radius, bentuk, dan penambahan petak sama", r.engine === "LEGACY" && J(r.list[0]) === J(r.list[1]) && r.shape.ok && r.grow && r.full.ok, r);
  check("Peta uji berjenis FLOOR: minimap terungkap, tidak dicatat di save", r.test.ok && J(r.keys) === '["floor_6"]', [r.test, r.keys]);
}

// ---------------------------------------------------------------------------- 3. Kilauan
async function partGlint(g) {
  console.log("3. Kilauan (objek MATERIAL)");
  let r = await g.ev(async () => {
    __p.fresh(); const out = {}, inv = () => Sistem.state.inventory, use = async (id) => { __p.toasts.length = __p.labels.length = 0; Roaming._test.useObject(id); await __p.free(); };
    const count = () => ({ coins: __p.W().coins, potion: inv().bag.potion || 0, u: inv().materials.mat_z1_u || 0, gear: inv().gearBag.length });
    // materialId + qty di Lantai 1 (ID lama tetap).
    await __p.go({ mapId: "floor_1", spawn: { col: 14, row: 60, dir: "UP" } }); await __p.sleep(120);
    out.label = document.getElementById("btn-roam-act").textContent; out.seen = __p.obj("obj_mat_f1_1").visible;
    let a = count(); __p.labels.length = 0; document.getElementById("btn-roam-act").click(); await __p.free(); let b = count();
    out.mat = [b.u - a.u, __p.labels.slice(), __p.obj("obj_mat_f1_1").visible, Sistem.isObjectUsed("floor_1", "obj_mat_f1_1")];
    await use("obj_mat_f1_1").catch(() => 0); await __p.go({ mapId: "floor_1" }); out.once = __p.obj("obj_mat_f1_1").visible;
    // Isian loot di peta uji: koin + potion.
    const T = AeternaMaps.test_obj.objects.find((o) => o.id === "mat_test_obj_loot"), keep = T.loot;
    inv().bag.potion = 10; await __p.go({ mapId: "test_obj" }); a = count(); await use("mat_test_obj_loot"); b = count();
    out.fullItem = [JSON.stringify(a) === JSON.stringify(b), __p.labels.slice(), __p.obj("mat_test_obj_loot").visible, __p.obj("mat_test_obj_loot").solid, Sistem.isObjectUsed("test_obj", "mat_test_obj_loot")];
    inv().bag.potion = 9; a = count(); await use("mat_test_obj_loot"); b = count();
    out.loot = [b.coins - a.coins, b.potion - a.potion, __p.labels.slice(), __p.obj("mat_test_obj_loot").visible, Sistem.isObjectUsed("test_obj", "mat_test_obj_loot")];
    // Gear dengan 12 slot terisi, lalu koin + material dengan tas penuh.
    while (inv().gearBag.length < 12) Sistem.grantLoot({ gear: ["wpn_z1_c_sword"] }, "SCRIPT");
    out.slots = inv().gearBag.length;
    T.loot = { gear: ["wpn_z1_c_sword"], coins: 5 }; await __p.go({ mapId: "floor_1" }); await __p.go({ mapId: "test_obj" }); a = count(); await use("mat_test_obj_loot"); b = count();
    out.fullGear = [JSON.stringify(a) === JSON.stringify(b), __p.labels.slice(), __p.obj("mat_test_obj_loot").visible];
    T.loot = { coins: 40, materials: [{ id: "mat_z1_u", qty: 2 }] }; await __p.go({ mapId: "floor_1" }); await __p.go({ mapId: "test_obj" }); a = count(); await use("mat_test_obj_loot"); b = count();
    out.always = [b.coins - a.coins, b.u - a.u, __p.obj("mat_test_obj_loot").visible];
    T.loot = keep;
    return out;
  });
  check("Tombol aksi berlabel \"Ambil\"", r.label === "Ambil" && r.seen, r);
  check("materialId + qty: masuk, tercatat, tidak muncul lagi sesudah peta dimulai ulang", r.mat[0] === 1 && J(r.mat[1]) === '["Bijih Besi Padang x1"]' && r.mat[2] === false && r.mat[3] && r.once === false, r);
  check("Loot tidak muat (potion 10): \"Tas penuh\", kilauan tetap, tidak ada yang masuk", r.fullItem[0] && J(r.fullItem[1]) === '["Tas penuh"]' && r.fullItem[2] && r.fullItem[3] && !r.fullItem[4], r.fullItem);
  check("Loot sesudah ada tempat: koin dan potion masuk, kilauan hilang dan tercatat", r.loot[0] === 35 && r.loot[1] === 1 && J(r.loot[2]) === '["Koin x35","Ramuan Embun Padang x1"]' && r.loot[3] === false && r.loot[4], r.loot);
  check("Loot gear dengan 12 slot terisi: \"Tas penuh\", koinnya pun tidak diambil", r.slots === 12 && r.fullGear[0] && J(r.fullGear[1]) === '["Tas penuh"]' && r.fullGear[2], r.fullGear);
  check("Koin dan material selalu muat walau tas penuh", J(r.always) === "[40,2,false]", r.always);

  r = await g.ev(async () => {
    // Kilauan digambar di kedua mesin; LITE diam, FULL bergerak.
    const out = {}, P = CanvasRenderingContext2D.prototype, draw = P.drawImage; let log = null;
    P.drawImage = function (img) { if (log && this.canvas.id === "roaming-canvas" && img.width === 152 && img.height === 152) log.gem++; if (log && this.canvas.id === "roaming-canvas" && img.width === 80 && img.height === 80 && img.tagName === "CANVAS" && arguments.length === 5) log.star.add(Math.round(arguments[3] * 10)); return draw.apply(this, arguments); };
    const watch = async () => { log = { gem: 0, star: new Set() }; await __p.sleep(900); const x = [log.gem > 0, log.star.size]; log = null; return x; };
    const final6 = AeternaMaps.floor_6; delete AeternaMaps.floor_6; // peta lama = generator (peta final Lantai 6 dari PE-9b dilepas dulu)
    for (const fx of ["FULL", "LITE"]) {
      Roaming.setVisualFx(fx); __p.fresh();
      await __p.go({ mapId: "floor_1", spawn: { col: 14, row: 61 } }); out[fx] = [await watch()];
      await __p.go({ floor: 6, mapType: "FLOOR" }); const o = Roaming.getMapInfo().objects.find((x) => x.type === "MATERIAL");
      await __p.go({ floor: 6, mapType: "FLOOR", spawn: { col: o.c, row: o.r } }); out[fx].push(await watch()); out.label6 = document.getElementById("btn-roam-act").textContent;
    }
    Roaming.setVisualFx("FULL"); P.drawImage = draw; AeternaMaps.floor_6 = final6;
    return out;
  });
  check("Kilauan digambar di peta bertingkat dan peta lama; efek LITE tanpa animasi", r.FULL.every((x) => x[0] && x[1] > 10) && r.LITE.every((x) => x[0] && x[1] === 0) && r.label6 === "Ambil", r);
  // Hanya cahaya: tanpa permata; terlihat di tanah terang (setapak) dan tanah lain, di FULL dan LITE.
  r = await g.ev(async () => {
    const out = {}, tiles = { p: "setapak", d: "tanah", c: "batu", g: "rumput", b: "rumput kering", f: "bunga" };
    const cv = document.getElementById("roaming-canvas"), ctx = cv.getContext("2d");
    const lum = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    for (const fx of ["FULL", "LITE"]) for (const t of Object.keys(tiles)) {
      Roaming.setVisualFx(fx); __p.fresh();
      AeternaMaps.test_kilau = { id: "test_kilau", mapType: "FLOOR", zone: 1, floor: 1, name: "t", w: 12, h: 14, danger: false, legend: "z1", tiles: Array(14).fill(t.repeat(12)), heights: Array(14).fill("0".repeat(12)), stairs: [], props: [], npcs: [], spawns: { default: { col: 2, row: 10, dir: "DOWN" } }, objects: [{ id: "k", type: "MATERIAL", col: 6, row: 7, loot: { coins: 1 } }] };
      await __p.go({ mapId: "test_kilau" }); await __p.sleep(250);
      // Kotak 76x76 di sekitar kilauan dibandingkan dengan kotak sama tiga sel ke kiri: beda terang antar titik.
      const k = cv.width / 720, cam = Roaming.getRenderStats().camera, box = (c) => ctx.getImageData(Math.round(((c + 0.5) * 64 - 38 - cam.x) * k), Math.round((8 * 64 - 70 - cam.y) * k), Math.round(76 * k), Math.round(76 * k)).data;
      let least = 999; for (let n = 0; n < 5; n++) { const a = box(6); let lo = 999, hi = 0; for (let i = 0; i < a.length; i += 4) { const v = lum(a, i); lo = Math.min(lo, v); hi = Math.max(hi, v); } least = Math.min(least, hi - lo); await __p.sleep(170); }
      const e = box(3); let lo = 999, hi = 0; for (let i = 0; i < e.length; i += 4) { const v = lum(e, i); lo = Math.min(lo, v); hi = Math.max(hi, v); }
      out[fx + " " + tiles[t]] = [Math.round(least), Math.round(hi - lo)];
    }
    delete AeternaMaps.test_kilau; Roaming.setVisualFx("FULL");
    return out;
  });
  console.log("    beda terang [kilauan, tanah kosong]: " + J(r));
  check("Kilauan jelas di semua jenis tanah, FULL dan LITE: beda terang minimal 100 dan lebih besar dari tanahnya", Object.values(r).every((x) => x[0] >= 100 && x[0] > x[1] + 20), r);
  check("Tidak ada lagi gambar permata di kode", !/paintGem|\bgem\b|permata/i.test(fs.readFileSync(path.join(ROOT, "js/roaming.js"), "utf8")));
  check("Gambar material_node tidak diminta lagi", !g.urls.some((u) => /material_node/.test(u)) && !/material_node/.test(fs.readFileSync(path.join(ROOT, "js/roaming.js"), "utf8")));
}

// ---------------------------------------------------------------------------- Tangkapan layar
async function photos(browser, base, size) {
  const g = await openGame(browser, base, size, [], 2), shot = (n) => g.page.screenshot({ path: path.join(SHOTS, n + "_" + size.width + "x" + size.height + ".png") });
  fs.mkdirSync(SHOTS, { recursive: true });
  await g.ev(async () => { __p.fresh(); await __p.go({ mapId: "floor_1", spawn: "from_town" }); await __p.sleep(1200); }); await shot("lantai1_baru");
  await g.ev(async () => { for (const p of [[24, 86], [15, 84], [15, 74], [14, 62], [14, 50]]) await __p.go({ mapId: "floor_1", spawn: { col: p[0], row: p[1], dir: "UP" } }); await __p.sleep(800); }); await shot("lantai1_berjalan");
  await g.ev(async () => { await __p.go({ mapId: "floor_1", spawn: { col: 14, row: 60, dir: "UP" } }); await __p.sleep(900); }); await shot("kilauan");
  await g.close();
}

(async () => {
  const srv = await startServer(), base = "http://127.0.0.1:" + srv.address().port + "/";
  const browser = await chromium.launch();
  const errors = [];
  try {
    for (const [part, size] of [[partSave, { width: 390, height: 844 }], [partBig, { width: 390, height: 844 }], [partMinimap, { width: 390, height: 844 }], [partGlint, { width: 360, height: 780 }]]) {
      const g = await openGame(browser, base, size, errors);
      try { await part(g); } catch (err) { check(part.name + " selesai tanpa galat", false, String(err && err.stack || err)); }
      await g.close();
    }
    check("Tanpa galat di konsol", !errors.length, errors);
    if (SHOTS) await Promise.all([{ width: 390, height: 844 }, { width: 360, height: 780 }].map((s) => photos(browser, base, s)));
  } finally { await browser.close(); srv.close(); }
  const bad = results.filter((x) => !x.ok);
  console.log("\nHasil: " + (results.length - bad.length) + "/" + results.length + " lulus.");
  process.exit(bad.length ? 1 : 0);
})();
