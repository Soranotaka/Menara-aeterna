/* Uji otomatis KARTU POLES PETA: waktu dunia (world.timeOfDay, setTime), cahaya siang/senja/malam, gerak alam,
 * dan peralihan tanah peta bertingkat.
 * Jalankan dari akar repo:  node tests/poles_uji.js   (Playwright + Chromium)
 *   POLES_FOTO=<folder>   simpan tangkapan layar 390x844 dan 360x780 (kota, desa, floor_2, floor_5; siang, senja, malam)
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".mp3": "audio/mpeg" };
const J = JSON.stringify;
const SHOTS = process.env.POLES_FOTO || "";
const SCENES = { z1_f1_after_night: "DUSK", z1_f2_dusk_arrival: "NIGHT", z1_f3_village_arrive: "DUSK", z1_f3_inn_talk: "NIGHT",
  z1_f4_village_arrival: "DUSK", z1_f4_elder_brief: "NIGHT", z1_f5_aftermath: "DUSK" };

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
  const P = window.__p = { trigger: Cerita.trigger };
  const sleep = P.sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  Cerita.trigger = (e, done) => { if (done) done({ played: false }); };
  P.W = () => Sistem.state.world;
  P.time = (t) => Sistem.setTimeOfDay(t);
  P.fresh = () => { Sistem.newGame("STANDARD"); Sistem.save(); };
  P.free = async () => { for (let i = 0; i < 300; i++) { await sleep(20); const s = Roaming.getState(); if (s.active && !s.hold && !s.paused) return; } throw new Error("kendali tidak kembali"); };
  P.go = async (cfg) => { UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start(cfg); await P.free(); };
  P.raw = () => JSON.parse(localStorage.getItem("aeterna_pwa_save_v3"));
  // Adegan sungguhan dimainkan lewat Cerita.play sampai selesai; pilihan ke-n diambil di setiap choice.
  P.play = async (arc, id, pick) => {
    let end = null; const seen = [];
    Cerita.play(arc, id, (info) => { end = info || {}; });
    for (let i = 0; i < 4000 && !end; i++) {
      const btn = [...document.querySelectorAll("#story-choices button")].filter((b) => !b.disabled);
      if (btn.length) btn[Math.min(pick || 0, btn.length - 1)].click();
      else { const n = document.getElementById("story-next") || document.getElementById("story-text"); n.click(); }
      if (seen[seen.length - 1] !== P.W().timeOfDay) seen.push(P.W().timeOfDay);
      await sleep(4);
    }
    return { end, seen };
  };
  // Rekam panggilan gambar di kanvas peta selama ms.
  P.spy = async (ms) => {
    const C = CanvasRenderingContext2D.prototype, keep = { fillRect: C.fillRect, fillText: C.fillText, drawImage: C.drawImage };
    const log = []; const mine = (x) => x.canvas.id === "roaming-canvas";
    C.fillRect = function () { if (mine(this)) log.push(["rect", String(this.fillStyle), arguments[2], arguments[3]]); return keep.fillRect.apply(this, arguments); };
    C.fillText = function (t) { if (mine(this)) log.push(["text", t]); return keep.fillText.apply(this, arguments); };
    C.drawImage = function (im) { if (mine(this)) log.push(["img", (im.width || 0) + "x" + (im.height || 0), arguments.length, this.globalCompositeOperation]); return keep.drawImage.apply(this, arguments); };
    await sleep(ms); Object.assign(C, keep); return log;
  };
}

async function openGame(b, w, h) {
  const srv = await startServer();
  const page = await b.newPage({ viewport: { width: w || 390, height: h || 844 }, deviceScaleFactor: SHOTS ? 2 : 1, serviceWorkers: "block" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  // zone1_tiles.png dihapus di TU-8 (P0 1.1) dan hanya diminta mesin lama yang di bawah sengaja dipaksa; berkas lain tetap dihitung.
  page.on("response", (x) => { if (x.status() >= 400 && !/zone1_tiles\.png/.test(x.url())) errors.push(x.status() + " " + x.url()); });
  await page.goto("http://127.0.0.1:" + srv.address().port + "/");
  await page.waitForFunction(() => window.Sistem && window.Roaming && window.UI && window.Cerita && window.AeternaStory);
  await page.waitForTimeout(300);
  await page.evaluate(installTools);
  return { page, errors, ev: (f, a) => page.evaluate(f, a), close: async () => { await page.close(); srv.close(); } };
}

// ---------------------------------------------------------------------------- 1. Waktu di Sistem
async function partTime(g) {
  console.log("1. Waktu (Sistem)");
  check("BUILD sah, minimal v3.13-81", require("./bantu_uji_umum.js").buildMin(81));
  const r = await g.ev(() => {
    const S = Sistem, out = {};
    __p.fresh(); out.fresh = [S.state.meta.version, __p.W().timeOfDay, __p.raw().world.timeOfDay];
    __p.time("DUSK");
    out.bad = ["day", "MORNING", "", null, undefined, 1, {}, ["NIGHT"], "night"].map((v) => { const x = S.setTimeOfDay(v); return x.ok === false && typeof x.message === "string" && __p.W().timeOfDay === "DUSK"; });
    S.state.roster.sora.hp = 7;
    const before = JSON.stringify([__p.W(), S.state.roster, S.state.inventory, S.state.flags]).replace('"DUSK"', '"X"');
    const set = S.setTimeOfDay("NIGHT");
    out.set = [set.ok, set.timeOfDay, __p.W().timeOfDay, __p.raw().world.timeOfDay];
    out.only = JSON.stringify([__p.W(), S.state.roster, S.state.inventory, S.state.flags]).replace('"NIGHT"', '"X"') === before;
    __p.W().locationType = "TOWN"; __p.W().coins = 500;
    const inn = S.restAtTown(); out.inn = [inn.ok, __p.W().timeOfDay];
    S.skipDays(2); out.skip = __p.W().timeOfDay;
    S.restoreBattleSnapshot(S.takeBattleSnapshot()); out.back = __p.W().timeOfDay;
    const d = __p.W().day; S.restStory(1); out.rest = [__p.W().timeOfDay, __p.W().day - d, __p.raw().world.timeOfDay];
    __p.time("DUSK"); S.restStory(0); out.rest0 = __p.W().timeOfDay;
    // Save tanpa field, atau dengan nilai tidak sah.
    const KEY = "aeterna_pwa_save_v3";
    out.load = [undefined, "PAGI", 3, null, "DUSK", "NIGHT"].map((v) => {
      const raw = __p.raw(); raw.world.coins = 777; if (v === undefined) delete raw.world.timeOfDay; else raw.world.timeOfDay = v;
      localStorage.setItem(KEY, JSON.stringify(raw)); S.load(); return [S.state.meta.version, __p.W().timeOfDay, __p.W().coins].join("/");
    });
    __p.time("NIGHT"); const code = S.exportCode(); __p.fresh(); S.importCode(code); out.code = __p.W().timeOfDay;
    return out;
  });
  check("New Game: DAY, meta.version 3.12, tersimpan", J(r.fresh) === '["3.12","DAY","DAY"]', r.fresh);
  check("Nilai tidak sah ditolak tanpa perubahan", r.bad.every(Boolean), r.bad);
  check("setTimeOfDay NIGHT: tersimpan; hari, HP, koin, dan lainnya tidak berubah", J(r.set) === '[true,"NIGHT","NIGHT","NIGHT"]' && r.only, r);
  check("restAtTown, skipDays, dan pemulihan Mundur/Ulangi tidak mengubah waktu", J(r.inn) === '[true,"NIGHT"]' && r.skip === "NIGHT" && r.back === "NIGHT", r);
  check("restStory mengembalikan DAY (juga 0 hari)", J(r.rest) === '["DAY",1,"DAY"]' && r.rest0 === "DAY", r);
  check("Save tanpa timeOfDay atau tidak sah = DAY, data utuh; DUSK dan NIGHT dimuat", J(r.load) === J(["3.12/DAY/777", "3.12/DAY/777", "3.12/DAY/777", "3.12/DAY/777", "3.12/DUSK/777", "3.12/NIGHT/777"]), r.load);
  check("Kode cadangan membawa waktu", r.code === "NIGHT", r.code);
}

// ---------------------------------------------------------------------------- 2. Naskah
async function partStory(g) {
  console.log("2. Naskah Arc 1");
  const r = await g.ev((SCENES) => {
    const A = AeternaStory.arc1, out = { first: {}, all: [], open: [] };
    Object.keys(SCENES).forEach((id) => { const c = A[id][0]; out.first[id] = c.type + ":" + c.time; });
    Object.keys(A).forEach((id) => A[id].forEach((c, i) => { if (c.type === "setTime") out.all.push(id + "#" + i); }));
    // Semua jalur dari satu adegan sampai ujung (jump, pilihan, menang, kalah): jalur tanpa rest dilaporkan.
    const walk = (id, rested, trail) => {
      if (trail.includes(id)) return;
      const t = trail.concat(id); let i = 0;
      for (; i < A[id].length; i++) {
        const c = A[id][i];
        if (c.type === "rest") rested = true;
        if (c.type === "jump") return walk(c.sceneId, rested, t);
        const nexts = (c.options || []).map((o) => o.next).concat([c.nextWin, c.nextLose]).filter(Boolean);
        nexts.forEach((n) => walk(n, rested, t));
        if (nexts.length && (c.type === "choice" || (c.nextWin && c.nextLose))) return;
      }
      if (!rested) out.open.push(t.join(">"));
    };
    ["z1_f2_village_night", "z1_f3_inn_talk", "z1_f4_inn_night"].forEach((id) => walk(id, false, []));
    // Penghadang utara tiap lantai baru bisa dibuka sesudah adegan yang berisi rest.
    const req = (id) => (AeternaStory.triggers.find((x) => x.sceneId === id) || {}).reqFlag;
    out.gate = [req("z1_f2_day2_players"), req("z1_f2_day2_elder"), req("z1_f2_clear_pass"), req("z1_f3_north_clear"), req("z1_f4_north_ruins")];
    return out;
  }, SCENES);
  check("Tujuh adegan: setTime perintah pertama, nilai benar", J(r.first) === J(Object.fromEntries(Object.entries(SCENES).map(([k, v]) => [k, "setTime:" + v]))), r.first);
  check("Tidak ada setTime di adegan lain", r.all.length === 7 && r.all.every((x) => /#0$/.test(x)), r.all);
  check("Semua jalur desa L2, penginapan L3, dan penginapan L4 berakhir dengan rest", r.open.length === 0, r.open);
  check("Jalan ke utara L2, L3, L4 terkunci sampai adegan yang berisi rest selesai", J(r.gate) === J(["SEEN_z1_f2_village_night", "SEEN_z1_f2_day2_players", "SEEN_z1_f2_day2_elder", "SEEN_z1_f3_inn_talk", "SEEN_z1_f4_inn_night"]), r.gate);

  const played = await g.ev(async () => {
    const out = {};
    __p.fresh(); await __p.go({ mapId: "village_3" }); out.before = Roaming.getState().mood;
    const run = async (id, pick) => { __p.time("DAY"); const x = await __p.play("arc1", id, pick); return x.seen.join(">") + (x.end ? "" : " (tidak selesai)"); };
    out.arrive = await run("z1_f3_village_arrive", 0);
    UI.switchScreen("ROAMING"); await __p.free(); out.map = [Roaming.getState().timeOfDay, Roaming.getState().mood];
    out.inn = []; for (const p of [0, 1, 2]) out.inn.push(await run("z1_f3_inn_talk", p));
    out.brief = await run("z1_f4_elder_brief", 0);
    out.f4 = []; for (const p of [0, 1, 2]) { __p.time("NIGHT"); out.f4.push((await __p.play("arc1", "z1_f4_inn_night", p)).seen.join(">")); }
    out.f2 = []; for (const p of [0, 1, 2, 3]) { __p.time("NIGHT"); out.f2.push((await __p.play("arc1", "z1_f2_village_night", p)).seen.join(">")); }
    UI.switchScreen("ROAMING"); await __p.free(); out.end = Roaming.getState().mood;
    AeternaStory._uji_poles = { bad: [{ type: "setTime", time: "SIANG" }], go: [{ type: "setTime", time: "NIGHT" }, { type: "goto", screen: "ROAMING", roamingConfig: { floor: 1, zone: 1, mapType: "FLOOR" } }] };
    __p.time("DUSK"); await __p.play("_uji_poles", "bad"); out.bad = __p.W().timeOfDay;
    await __p.play("_uji_poles", "go"); await __p.free(); out.go = [Roaming.getState().mapId, Roaming.getState().mood];
    return out;
  });
  check("Adegan dimainkan: peta desa menjadi senja sesudah z1_f3_village_arrive", played.before === "DAY" && played.arrive === "DUSK" && J(played.map) === '["DUSK","DUSK"]', played);
  check("Penginapan L3 (3 pilihan): malam lalu pagi", played.inn.every((x) => /NIGHT>DAY$/.test(x)), played.inn);
  check("Sesepuh L4: malam; penginapan L4 (3 pilihan) dan desa L2 (4 pilihan): kembali siang", /NIGHT$/.test(played.brief) && played.f4.every((x) => x === "NIGHT>DAY") && played.f2.every((x) => x === "NIGHT>DAY") && played.end === "DAY", played);
  check("setTime tidak sah dilewati tanpa galat; setTime + goto: peta baru langsung malam", played.bad === "DUSK" && J(played.go) === '["floor_1","NIGHT"]', played);
}

// ---------------------------------------------------------------------------- 3. Cahaya
async function partLight(g) {
  console.log("3. Cahaya");
  const r = await g.ev(async () => {
    __p.fresh(); const out = { mood: {}, light: {} };
    Object.keys(AeternaMaps).forEach((id) => { const m = AeternaMaps[id]; if (m && m.tiles && !/^test/.test(id)) out.light[id] = m.light; });
    const final9 = AeternaMaps.floor_9; delete AeternaMaps.floor_9; // mesin lama: peta final Lantai 9 (PE-9b) dilepas dulu
    const maps = { town_z1: { mapId: "town_z1" }, village_2: { mapId: "village_2" }, floor_1: { mapId: "floor_1" }, floor_5: { mapId: "floor_5" }, floor_9: { mapType: "FLOOR", floor: 9 },
      md_z1_1: { mapId: "md_z1_1" }, md_z1_2: { mapType: "MINI_DUNGEON", floor: 7, mapId: "md_z1_2" }, dungeon_l5: { mapId: "dungeon_l5" }, labyrinth_l10: { mapType: "LABYRINTH", floor: 10 } };
    for (const id in maps) { out.mood[id] = ""; for (const t of ["DAY", "DUSK", "NIGHT"]) { __p.time(t); await __p.go(maps[id]); out.mood[id] += Roaming.getState().mood + " "; } }
    AeternaMaps.floor_9 = final9;
    const N = Roaming._test.nightTint, isNight = (x) => x[0] === "rect" && x[1] === "rgba(" + [N.r, N.g, N.b, N.alpha].join(", ") + ")";
    const look = async (cfg, t, fx) => {
      Roaming.setVisualFx(fx); __p.time(t); await __p.go(cfg); await __p.sleep(150);
      const log = await __p.spy(250), last = log.map(isNight).lastIndexOf(true), tail = log.slice(last);
      return { night: log.some(isNight), full: log.filter(isNight).every((x) => x[2] >= 380 && x[3] >= 500), textAfter: tail.some((x) => x[0] === "text"), lamp: log.some((x) => x[0] === "img" && x[1] === "96x96" && x[3] === "lighter") };
    };
    // Teks di peta = label aksi. Titik masuk floor_5 tidak dekat objek apa pun, jadi berdiri di sebelah peti.
    const M5 = AeternaMaps.floor_5, box5 = M5.objects.find((o) => o.kind === "CHEST" && !o.hidden && !o.reqFlag && !o.showFlag);
    let near5 = null;
    for (const [dx, dy, dir] of [[-1, 0, "RIGHT"], [1, 0, "LEFT"], [0, 1, "UP"], [0, -1, "DOWN"]]) {
      Roaming.start({ mapId: "floor_5", spawn: { col: box5.col + dx, row: box5.row + dy, dir } }); await __p.free(); await __p.sleep(80);
      if (!document.getElementById("btn-roam-act").disabled) { near5 = { mapId: "floor_5", spawn: { col: box5.col + dx, row: box5.row + dy, dir } }; break; }
    }
    out.near5 = near5;
    out.f5 = await look({ mapId: "floor_5" }, "NIGHT", "FULL"); out.f5l = await look({ mapId: "floor_5" }, "NIGHT", "LITE"); // lampu ada di titik masuk
    out.f5t = await look(near5, "NIGHT", "FULL"); out.f5tl = await look(near5, "NIGHT", "LITE");
    out.town = await look({ mapId: "town_z1" }, "NIGHT", "FULL"); out.townl = await look({ mapId: "town_z1" }, "NIGHT", "LITE");
    out.day = await look({ mapId: "town_z1" }, "DAY", "FULL"); out.dun = await look({ mapId: "dungeon_l5" }, "NIGHT", "FULL"); out.lab = await look({ mapType: "MINI_DUNGEON", floor: 7, mapId: "md_z1_2" }, "NIGHT", "FULL");
    Roaming.setVisualFx("FULL");
    // Dungeon: gambar yang sama pada siang dan malam (jenis panggilan dan warna).
    const sig = async (t) => { __p.time(t); await __p.go({ mapId: "dungeon_l5" }); await __p.sleep(500); return [...new Set((await __p.spy(250)).map((x) => x.slice(0, 2).join(":")))].sort().join("|"); };
    out.same = (await sig("DAY")) === (await sig("NIGHT"));
    // Warp / pindah peta / getPosition tidak mengubah waktu.
    __p.time("NIGHT"); await __p.go({ mapId: "floor_2" }); await __p.go({ mapId: "town_z1", spawn: "from_warp" }); out.keep = __p.W().timeOfDay;
    return out;
  });
  const L = "DAY DUSK NIGHT ", D = "DUNGEON DUNGEON DUNGEON ";
  check("Tabel suasana: kota, desa, lantai (mesin baru dan lama), floor_5 bawaan senja, dungeon tetap", J(r.mood) === J({ town_z1: L, village_2: L, floor_1: L, floor_5: "DUSK DUSK NIGHT ", floor_9: L, md_z1_1: D, md_z1_2: D, dungeon_l5: D, labyrinth_l10: D }), r.mood);
  check("Zona 1: hanya floor_5 yang light DUSK", J(r.light) === J({ floor_1: "DAY", floor_2: "DAY", floor_3: "DAY", floor_4: "DAY", floor_5: "DUSK", md_z1_1: "DUNGEON", dungeon_l5: "DUNGEON", floor_6: "DAY", floor_7: "DAY", floor_8: "DAY", floor_9: "DAY", md_z1_2: "DUNGEON", labyrinth_l10: "DUNGEON",
    town_z1: "DAY", village_2: "DAY", village_3: "DAY", village_4: "DAY", village_6: "DAY", village_7: "DAY", village_8: "DAY", village_9: "DAY", village_9_hall: "INDOOR" }), r.light);
  check("Malam: satu isian rata selebar layar; teks peta digambar sesudahnya", [r.f5, r.f5l, r.f5t, r.f5tl, r.town, r.townl].every((x) => x.night && x.full) && [r.f5t, r.f5tl, r.town, r.townl].every((x) => x.textAfter), r);
  check("Lampu: menyala di FULL, mati di LITE; warna malam tetap di LITE", r.f5.lamp && r.town.lamp && !r.f5l.lamp && !r.townl.lamp && r.f5l.night, r);
  check("Siang tanpa lapisan malam; dungeon tanpa lapisan malam, gambarnya sama siang dan malam", !r.day.night && !r.dun.night && !r.lab.night && r.same, r);
  check("Pindah peta dan warp tidak mengubah waktu", r.keep === "NIGHT", r.keep);
}

// ---------------------------------------------------------------------------- 4. Gerak alam
async function partNature(g) {
  console.log("4. Gerak alam");
  const r = await g.ev(async () => {
    const T = Roaming._test, out = { on: {} }; __p.fresh();
    for (const [id, cfg] of Object.entries({ town: { mapId: "town_z1" }, desa: { mapId: "village_2" }, f1: { mapId: "floor_1" }, f9: { mapType: "FLOOR", floor: 9 }, f9b: { mapId: "floor_9" }, md: { mapId: "md_z1_1" }, dg: { mapId: "dungeon_l5" }, lab: { mapType: "LABYRINTH", floor: 10 } })) {
      const keep9 = AeternaMaps.floor_9; if (id === "f9") delete AeternaMaps.floor_9; // f9 = mesin lama, f9b = peta final PE-9b
      await __p.go(cfg); AeternaMaps.floor_9 = keep9; const n = T.nature(); out.on[id] = n.on + "/" + (n.birds.length > 1) + "/" + (n.tufts > 0);
    }
    // Acak permainan tidak dipakai, save tidak berubah, sel yang bisa diinjak tidak berubah.
    // PE-9c: orang dan kawanan Lantai 1 berjalan; hanya sel yang sedang mereka tempati yang dianggap bebas di kedua sisi.
    const land = () => { const g = Roaming.getMapInfo().walkable.map((l) => l.split("")); T.actors().forEach((a) => { g[a.r][a.c] = "."; }); return JSON.stringify(g); };
    await __p.go({ mapId: "floor_1" }); const walk = land();
    const mr = Math.random; let calls = 0; Math.random = () => { calls++; return mr(); };
    await __p.go({ mapId: "floor_1" }); const save = localStorage.getItem("aeterna_pwa_save_v3"); await __p.sleep(700); Math.random = mr;
    out.random = calls; out.save = localStorage.getItem("aeterna_pwa_save_v3") === save && !/tuft|bird|nature|mood/.test(save); out.walk = land() === walk;
    // Burung: jauh dari objek, terbang bila didekati.
    const objs = Roaming.getMapInfo().objects; out.birdFar = T.nature().birds.every((b) => objs.every((o) => Math.max(Math.abs(o.c - b.c), Math.abs(o.r - b.r)) > 2));
    const b = T.nature().birds[0]; out.sit = b.mode;
    await __p.go({ mapId: "floor_1", spawn: { col: b.c, row: b.r } }); await __p.sleep(200); out.at = Roaming.getPosition().col === b.c && Roaming.getPosition().row === b.r;
    out.fly = T.nature().birds[0].mode; await __p.sleep(1900); out.away = T.nature().birds[0].mode;
    // Jumlah per bingkai menurut jenis gambar.
    const count = async (t, fx) => {
      Roaming.setVisualFx(fx); __p.time(t); await __p.go({ mapId: "floor_1" }); await __p.sleep(400);
      const f0 = Roaming.getRenderStats().frames, log = await __p.spy(600), f = Roaming.getRenderStats().frames - f0;
      const n = (s) => Math.round(log.filter((x) => x[0] === "img" && x[1] === s).length / f * 10) / 10;
      return { leaf: n("64x16"), fly: n("24x24"), cloud: n("140x88"), tuft: n("560x180"), bird: n("320x60") };
    };
    for (const t of ["DAY", "DUSK", "NIGHT"]) for (const fx of ["FULL", "LITE"]) out[t + fx] = await count(t, fx);
    Roaming.setVisualFx("FULL"); __p.time("DAY");
    // Berhenti saat dijeda (adegan, tempur, menu).
    await __p.go({ mapId: "floor_1" }); Roaming.pause(); const t0 = T.nature().t; await __p.sleep(300); out.stop = T.nature().t === t0; Roaming.resume(); await __p.sleep(200); out.run = T.nature().t > t0;
    return out;
  });
  check("Aktif di kota, desa, dan lantai (kedua mesin); tidak di dungeon", J(r.on) === J({ town: "true/true/true", desa: "true/true/true", f1: "true/true/true", f9: "true/true/true", f9b: "true/true/true", md: "false/false/false", dg: "false/false/false", lab: "false/false/false" }), r.on);
  check("Tidak memakai Math.random, tidak masuk save, sel yang bisa diinjak tidak berubah", r.random === 0 && r.save && r.walk, r);
  check("Burung jauh dari semua objek (termasuk kilauan) dan terbang pergi saat didekati", r.birdFar && r.sit === "SIT" && r.at && r.fly === "FLY" && r.away === "AWAY", r);
  check("FULL: 24 daun; LITE: 12 daun, tanpa awan, rumput, dan burung", ["DAY", "DUSK", "NIGHT"].every((t) => Math.abs(r[t + "FULL"].leaf - 24) <= 1 && Math.abs(r[t + "LITE"].leaf - 12) <= 0.6 && !r[t + "LITE"].cloud && !r[t + "LITE"].tuft && !r[t + "LITE"].bird && r[t + "FULL"].tuft > 0), r);
  check("Kunang-kunang hanya senja dan malam, LITE lebih sedikit", !r.DAYFULL.fly && !r.DAYLITE.fly && r.DUSKFULL.fly > r.DUSKLITE.fly && r.NIGHTFULL.fly > r.NIGHTLITE.fly && r.DUSKLITE.fly > 0 && r.NIGHTLITE.fly > 0, r);
  check("Bayangan awan siang dan senja, tidak di malam yang merata", r.DAYFULL.cloud > 0 && r.DUSKFULL.cloud > 0 && !r.NIGHTFULL.cloud, r);
  check("Berhenti saat peta dijeda, lanjut sesudahnya", r.stop && r.run, r);
}

// ---------------------------------------------------------------------------- 5. Peralihan tanah
async function partBlend(g) {
  console.log("5. Peralihan tanah");
  const r = await g.ev(async () => {
    __p.fresh(); __p.time("DAY"); const out = {};
    const LEG = AeternaMaps.LEGEND.z1, SOFT = ["z1_dirt", "z1_path", "z1_cobble", "z1_grass_a", "z1_grass_b", "z1_flowers"];
    for (const id of ["floor_1", "floor_2", "floor_3", "floor_4", "floor_5", "md_z1_1", "dungeon_l5"]) {
      const m = AeternaMaps[id]; await __p.go({ mapId: id });
      // Hitung ulang sel tepi dari data peta: hanya jenis tanah berbeda di tingkat yang sama.
      const at = (c, r) => { const d = LEG[(m.tiles[r] || "")[c]]; return d && SOFT.includes(d.tile) ? d.tile + m.heights[r][c] : null; };
      let want = 0;
      for (let r = 0; r < m.h; r++) for (let c = 0; c < m.w; c++) { const a = at(c, r); if (!a) continue; let hit = false; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const b = at(c + x, r + y); if (b && b !== a && b.slice(-1) === a.slice(-1)) hit = true; } if (hit) want++; }
      out[id] = [Roaming._test.blend().edge === want, want];
    }
    await __p.go({ mapId: "floor_2" }); await __p.sleep(1500); const a = Roaming._test.blend(); await __p.sleep(500); const b = Roaming._test.blend();
    out.once = [a.ready > 20, b.ready === a.ready, a.pages]; const log = await __p.spy(200); out.used = log.some((x) => x[0] === "img" && x[1] === "512x512");
    return out;
  });
  const maps = Object.keys(r).filter((k) => /_/.test(k));
  check("Sel tepi = hanya tanah berbeda jenis di tingkat yang sama (air, tebing, dinding, langit tidak ikut)", maps.every((k) => r[k][0]) && r.floor_2[1] > 100 && r.dungeon_l5[1] === 0, r);
  check("Disusun sekali: sesudah siap tidak ada penyusunan lagi saat diam", r.once[0] && r.once[1] && r.used, r);
}

// ---------------------------------------------------------------------------- Tangkapan layar
async function shots(b) {
  fs.mkdirSync(SHOTS, { recursive: true });
  await Promise.all([[390, 844], [360, 780]].map(async ([w, h]) => {
    const g = await openGame(b, w, h);
    await g.ev(() => __p.fresh());
    for (const id of ["town_z1", "village_2", "floor_2", "floor_5"]) for (const t of ["DAY", "DUSK", "NIGHT"]) {
      await g.ev(async ([id, t]) => { __p.time(t); await __p.go({ mapId: id }); }, [id, t]);
      await g.page.waitForTimeout(1500);
      await g.page.screenshot({ path: path.join(SHOTS, id + "_" + { DAY: "siang", DUSK: "senja", NIGHT: "malam" }[t] + "_" + w + "x" + h + ".png") });
    }
    await g.close();
  }));
}

(async () => {
  const b = await chromium.launch();
  try {
    if (SHOTS) { await shots(b); return; }
    for (const part of [partTime, partStory, partLight, partNature, partBlend]) {
      const g = await openGame(b);
      try { await part(g); } catch (e) { check(part.name + " berjalan", false, String(e.stack || e)); }
      check(part.name + ": tanpa galat konsol", g.errors.length === 0, g.errors);
      await g.close();
    }
    const ok = results.filter((x) => x.ok).length;
    console.log("\nHasil: " + ok + "/" + results.length + " lulus.");
    if (ok !== results.length) process.exitCode = 1;
  } finally { await b.close(); }
  process.exit(process.exitCode || 0);
})();
