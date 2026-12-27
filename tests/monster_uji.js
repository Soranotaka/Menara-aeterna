/* Uji otomatis KARTU MONSTER DI PETA: objek MONSTER, pos istirahat (CAMP), balon pendek & langkah NPC, prasasti
 * berbalon, dan bar Danger Gauge. Kode asli; peta kecil test_mon* dibuat di halaman.
 * Jalankan dari akar repo:  node tests/monster_uji.js   (Playwright + Chromium)
 *   MONSTER_FOTO=<folder>   simpan tangkapan layar test_obj 390x844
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
const SHOTS = process.env.MONSTER_FOTO || "";

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info).slice(0, 900)));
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

// ---------------------------------------------------------------------------- Alat di halaman (window.__m)
function installTools() {
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms)), T = Tempur._test, R = Roaming._test;
  const realRandom = crypto.getRandomValues.bind(crypto);
  const M = window.__m = { sleep, T, R, events: [], toasts: [] };
  Cerita.trigger = (e, done) => { M.events.push(e.type + ":" + (e.objectId || e.npcId || e.mapId || "")); done({ played: false }); };
  Cerita.checkQuestTriggers = (done) => done({ played: false });
  const toast = UI.toast; UI.toast = function (t) { M.toasts.push(String(t)); return toast.apply(this, arguments); };
  M.wait = async (f, what, ms) => { const end = performance.now() + (ms || 9000); while (performance.now() < end) { const v = f(); if (v) return v; await sleep(8); } throw new Error("lama: " + what); };
  M.W = () => Sistem.state.world;
  M.fresh = () => { Tempur.stop(); Sistem.newGame("STANDARD"); M.W().coins = 500; const c = Sistem.state.roster.sora; c.lv = 30; Sistem.save(); };
  M.raw = () => localStorage.getItem("aeterna_pwa_save_v3");
  M.free = () => M.wait(() => { const s = Roaming.getState(); return s.active && !s.hold && !s.paused; }, "kendali peta");
  M.go = async (cfg) => { UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start(cfg); await M.free(); };
  M.at = () => { const p = Roaming.getPosition(); return p.col + "," + p.row; };
  M.mon = (id) => R.actors().find((a) => a.id === (id || "m1"));
  M.battle = () => M.wait(() => T.B.active && T.B.phase !== "ENDED", "laga mulai");
  M.win = async () => { T.manual(true); for (let i = 0; i < 12 && T.B.active && T.B.phase !== "ENDED"; i++) { T.B.actionSeq++; T.killEnemies(); } await M.free(); };
  M.flee = async () => { T.manual(true); crypto.getRandomValues = (b) => b.fill(0); T.flee(); try { await M.free(); } finally { crypto.getRandomValues = realRandom; } };
  M.key = (k, down) => window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { code: k, bubbles: true }));
  M.step = async (k) => { const from = M.at(); M.key(k, true); M.key(k, false); await M.wait(() => M.at() !== from || Roaming.getState().hold, "melangkah", 2500); await sleep(30); };
  M.btn = (text) => [...document.querySelectorAll("#panel-confirm button")].find((b) => b.textContent === text);
  // Peta uji: rumput w x h; walls = [[col, row]]; isian lain menimpa bawaan.
  M.map = (id, extra) => {
    const o = Object.assign({ w: 24, h: 24, walls: [] }, extra || {});
    const rows = Array.from({ length: o.h }, () => Array(o.w).fill("g"));
    o.walls.forEach(([c, r]) => { rows[r][c] = "x"; });
    AeternaMaps[id] = Object.assign({ id, mapType: "FLOOR", zone: 1, floor: 3, name: id, danger: false, legend: "z1", tiles: rows.map((r) => r.join("")),
      heights: Array(o.h).fill("0".repeat(o.w)), stairs: [], props: [], npcs: [], objects: [], bgm: "explore", light: "DAY" }, o, { spawns: Object.assign({ default: { col: 1, row: 1, dir: "DOWN" } }, o.spawns) });
  };
  // Orang ber-roam di sebelah peti (13,12) dan tangga (12,11); n9 meminta jari-jari 9, batasnya 3.
  M.roamMap = () => M.map("test_mon", { npcs: [{ id: "n1", name: "Uji", col: 12, row: 12, roam: 2, talk: ["Obrolan."] }, { id: "n9", col: 20, row: 20, roam: 9 }], objects: [{ id: "p1", kind: "CHEST", col: 13, row: 12 }], heights: Array.from({ length: 24 }, (_, r) => r === 10 ? "000000000000100000000000" : "0".repeat(24)), stairs: [{ col: 12, row: 11 }] });
  M.wolf = (extra) => Object.assign({ id: "m1", kind: "MONSTER", col: 12, row: 12, enemies: [{ speciesId: "mon_z1_wolf" }] }, extra);
}

// seed: jam dibekukan selama skrip game dimuat, jadi benih langkah acak (Date.now di roaming.js) selalu sama.
async function openGame(b, scale, seed) {
  const srv = await startServer();
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: scale || 1, serviceWorkers: "block" });
  await require("./bantu_uji_umum.js").kendaliKetuk(page);
  if (seed) await page.addInitScript((t) => { const real = Date.now; Date.now = () => t; window.addEventListener("load", () => { Date.now = real; }); }, seed);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("http://127.0.0.1:" + srv.address().port + "/");
  await page.waitForFunction(() => window.Sistem && window.Roaming && window.UI && window.Cerita && window.Tempur && window.AeternaStory);
  await page.waitForTimeout(300);
  await page.evaluate(installTools);
  return { page, errors, ev: (f, a) => page.evaluate(f, a), close: async () => { await page.close(); srv.close(); } };
}

// ---------------------------------------------------------------------------- 1. Gerak
async function partMove(g) {
  console.log("1. Santai, mengejar, pulang");
  check("BUILD sah, minimal v3.13-81", require("./bantu_uji_umum.js").buildMin(81));
  const r = await g.ev(async () => {
    const M = __m, out = {}; M.fresh();
    // Santai: pemain di sudut (jauh); kawanan di tengah kotak benda terlarang.
    M.map("test_mon", { objects: [M.wolf(), M.wolf({ id: "m2", col: 20, row: 20, guard: true }), { id: "p1", kind: "CHEST", col: 13, row: 13 }, { id: "t1", type: "TRAP", col: 11, row: 11, mode: "HP" }],
      npcs: [{ id: "n1", col: 12, row: 10 }], stairs: [{ col: 14, row: 12 }], heights: Array.from({ length: 24 }, (_, r) => r === 11 ? "000000000000001000000000" : "0".repeat(24)) });
    await M.go({ mapId: "test_mon", spawn: { col: 3, row: 12 } });
    let far = 0, cells = new Set(), guard = new Set(), t0 = performance.now(), modes = new Set();
    while (performance.now() - t0 < 14000) { const a = M.mon(), b = M.mon("m2"); far = Math.max(far, Math.hypot(a.c - 12, a.r - 12)); cells.add(a.c + "," + a.r); guard.add(b.c + "," + b.r); modes.add(a.mode); await M.sleep(30); }
    out.idle = { far, n: cells.size, bad: ["13,13", "11,11", "12,10", "14,12", "14,11"].filter((x) => cells.has(x)), guard: [...guard], modes: [...modes] };

    // Mengejar: 4 langkah ya, 5 tidak; kecepatan 0,24 detik per sel.
    const chase = async (col, walls, extra) => {
      M.map("test_mon", Object.assign({ walls: walls || [], objects: [M.wolf({ guard: true })] }, extra)); await M.go({ mapId: "test_mon", spawn: { col, row: 12 } });
      await M.sleep(500); const x = [M.mon().mode, M.mon().steps, Roaming.getState().hold]; if (Roaming.getState().hold) { await M.battle(); await M.win(); } return x;
    };
    out.five = await chase(7); out.four = await chase(8);
    // Dinding memanjang: garis lurus 2 sel, jalan memutar jauh. Tebing (beda tingkat) sama.
    out.wall = await chase(10, Array.from({ length: 14 }, (_, i) => [11, 5 + i]));
    out.cliff = await chase(10, [], { heights: Array(24).fill("0".repeat(11) + "1".repeat(13)), stairs: [], objects: [M.wolf({ guard: true })] });

    // Kecepatan: lorong lurus, waktu antar pindah sel.
    M.map("test_mon", { objects: [M.wolf({ guard: true })] }); await M.go({ mapId: "test_mon", spawn: { col: 8, row: 12 } });
    const times = []; let last = M.mon().c; t0 = performance.now();
    while (!Roaming.getState().hold && performance.now() - t0 < 3000) { const c = M.mon().c; if (c !== last) { times.push(performance.now()); last = c; } await new Promise(requestAnimationFrame); }
    out.speed = times.slice(1).map((t, i) => Math.round(t - times[i])); out.touch = Roaming.getState().hold;
    out.where = [M.at(), M.mon().c + "," + M.mon().r]; await M.battle(); await M.win();

    // Pulang: pemain lari terus ke barat; monster menyerah lalu kembali ke tempatnya.
    M.map("test_mon", { w: 40, objects: [M.wolf({ guard: true, col: 25 })] }); await M.go({ mapId: "test_mon", spawn: { col: 21, row: 12 } }); await M.wait(() => M.mon().mode === "CHASE", "mengejar");
    M.key("ArrowLeft", true); let max = 0, wentHome = false; t0 = performance.now(); const seen = [];
    while (performance.now() - t0 < 9000) { const a = M.mon(); max = Math.max(max, 25 - a.c); if (seen[seen.length - 1] !== a.mode) seen.push(a.mode); if (a.mode === "IDLE" && a.c === 25 && seen.includes("RETURN")) { wentHome = true; break; } await M.sleep(15); }
    M.key("ArrowLeft", false); out.home = { max, wentHome, seen, hold: Roaming.getState().hold };
    // Tali 8 langkah: pemain menunggu di sel terlarang (tangga) 3 sel di depan, monster tidak masuk ke sana.
    M.map("test_mon", { objects: [M.wolf({ guard: true })], heights: Array.from({ length: 24 }, (_, r) => r === 11 ? "000000000100000000000000" : "0".repeat(24)), stairs: [{ col: 9, row: 12 }] });
    await M.go({ mapId: "test_mon", spawn: { col: 9, row: 12 } }); await M.sleep(1800); out.stair = [Roaming.getState().hold, M.mon().mode, M.mon().steps];
    return out;
  });
  check("Santai: mondar-mandir paling jauh 3 sel, tidak masuk peti, jebakan, NPC, tangga; guard diam", r.idle.far > 0 && r.idle.far <= 3 && r.idle.n > 2 && !r.idle.bad.length && J(r.idle.guard) === '["20,20"]' && J(r.idle.modes) === '["IDLE"]', r.idle);
  check("Mengejar pada 4 langkah, tidak pada 5", r.five[0] === "IDLE" && r.five[2] === false && (r.four[0] === "CHASE" || r.four[2]), r);
  check("Dinding dan tebing menghalangi pengejaran", r.wall[0] === "IDLE" && r.cliff[0] === "IDLE" && r.cliff[1] === -1, r);
  check("0,24 detik per sel saat mengejar", r.speed.length === 2 && r.speed.every((x) => x > 200 && x < 330), r.speed);
  check("Monster menyentuh pemain = tempur; keduanya tetap di sel masing-masing", r.touch && J(r.where) === '["8,12","9,12"]', r.where);
  check("Pemain lari: monster pulang ke tempatnya, paling jauh 9 langkah", r.home.wentHome && r.home.max <= 9 && J(r.home.seen.slice(-3)) === '["CHASE","RETURN","IDLE"]' && !r.home.hold, r.home);
  check("Pemain di sel tangga: monster menunggu di luarnya, tanpa tempur", !r.stair[0] && r.stair[1] === "CHASE" && r.stair[2] === 1, r.stair);
}

// ---------------------------------------------------------------------------- 2. Tempur
async function partBattle(g) {
  console.log("2. Tempur, menang, kabur, kalah, muat ulang");
  const r = await g.ev(async () => {
    const M = __m, out = {}; M.fresh();
    const pack = () => M.map("test_mon", { objects: [M.wolf({ guard: true, enemies: [{ speciesId: "mon_z1_wolf" }, { speciesId: "mon_z1_raider", tier: "ELITE" }] })] });
    pack(); await M.go({ mapId: "test_mon", spawn: { col: 2, row: 2 } });
    out.look = [M.mon().speciesId, M.mon().tier]; out.enc = M.R.monsterEncounter("m1");
    // Pemain melangkah ke sel monster (monster dibuat tidak mengejar: Lanjutkan di dekatnya).
    M.events.length = 0; const before = M.raw();
    await M.go({ mapId: "test_mon", spawn: { col: 11, row: 12, dir: "RIGHT" }, resume: true }); out.calm = [M.mon().mode, M.mon().calm > 2];
    await M.step("ArrowRight"); await M.battle(); out.step = [M.at(), M.T.B.enemies.map((e) => e.speciesId + "/" + e.tier).join()];
    // Kabur.
    await M.flee(); const f0 = performance.now(); out.flee = [M.mon().visible, M.mon().calm > 2, M.mon().mode !== "CHASE"];
    let early = false; while (performance.now() - f0 < 2300) { if (Roaming.getState().hold || M.mon().mode === "CHASE") early = true; await M.sleep(20); }
    out.early = early; await M.battle(); out.again = true; // 3 detik lewat: mengejar lagi (pemain masih di sebelahnya)
    // Menang: hilang, tiap musuh dihitung, tanpa OBJECT_USED / BATTLE_END.
    const coins = M.W().coins;
    await M.win(); out.win = [M.mon().visible, M.W().coins > coins]; out.events = M.events.slice();
    out.enemies = M.T.B.enemies.length; await M.sleep(400); out.gone = !Roaming.getState().hold;
    // Menu lalu kembali: tetap hilang. Peta dimuat lagi: muncul.
    UI.openPanel("quickmenu"); await M.sleep(150); UI.closeModal(); await M.free(); out.menu = M.mon().visible;
    out.saveClean = !/\bm1\b/.test(M.raw()) && !/homeC|"mode":"(IDLE|CHASE|RETURN)"/.test(M.raw());
    await M.go({ mapId: "test_mon", spawn: { col: 2, row: 2 } }); out.reload = [M.mon().visible, M.mon().c, M.mon().r];
    // Periksa dari sel tetangga.
    await M.go({ mapId: "test_mon", spawn: { col: 12, row: 13, dir: "UP" }, resume: true }); await M.sleep(60);
    const act = document.getElementById("btn-roam-act"); out.label = act.textContent; act.click(); await M.battle(); await M.win(); out.check = M.mon().visible;
    // Kalah: pilihan Ulangi / Mundur, lalu Mundur memuat peta lagi.
    await M.go({ mapId: "test_mon", spawn: { col: 12, row: 13, dir: "UP" }, resume: true }); await M.sleep(60); act.click(); await M.battle(); M.T.manual(true);
    M.T.B.allies.forEach((a) => { if (a.alive) M.T.damage(a, 9999999); }); if (M.T.B.phase !== "ENDED") M.T.nextTurn();
    await M.wait(() => document.querySelector("#battle-actions #battle-retry"), "Ulangi"); out.retry = [...document.querySelectorAll("#battle-actions button")].map((b) => b.id);
    document.getElementById("battle-retry").click(); await M.wait(() => M.T.B.active && M.T.B.phase !== "ENDED" && M.T.B.enemies.every((e) => e.alive), "laga ulang"); await M.win(); out.retried = M.mon().visible;
    out.log = Roaming.getControlLog().events.filter((e) => e.t === "USE").length;
    return out;
  });
  const e = r.enc;
  check("Encounter: bukan bos/raid, bisa kabur, bukan dungeon, tanpa Support Gauge, retry SELF", !e.isBoss && !e.isRaid && e.canFlee && !e.isDungeon && !e.supportGauge && e.retry === "SELF" && !!e.arenaId, e);
  check("Level kosong: MOB = lantai (3), ELITE = lantai + 1 (4); speciesId terisi", J(e.enemies.map((x) => [x.speciesId, x.tier || "MOB", x.level])) === J([["mon_z1_wolf", "MOB", 3], ["mon_z1_raider", "ELITE", 4]]), e.enemies);
  check("Yang digambar: anggota ELITE", J(r.look) === '["mon_z1_raider","ELITE"]', r.look);
  check("Lanjutkan dalam 4 sel: tidak langsung mengejar", r.calm[1] && r.calm[0] === "IDLE", r.calm);
  check("Pemain melangkah ke sel monster = tempur dengan isi kawanan", r.step[0] === "11,12" && r.step[1] === "mon_z1_wolf/MOB,mon_z1_raider/ELITE", r.step);
  check("Kabur: kawanan tetap ada, tidak mengejar 3 detik, sesudahnya mengejar lagi", r.flee.every(Boolean) && !r.early && r.again, r);
  check("Menang: kawanan hilang, hadiah masuk, tetap hilang sesudah menu", !r.win[0] && r.win[1] && r.gone && r.menu === false, r);
  check("Tanpa OBJECT_USED dan BATTLE_END", r.events.every((x) => !/OBJECT_USED|BATTLE_END/.test(x)) && r.log === 0, r.events);
  check("Tidak disimpan di save; muncul lagi saat peta dimuat", r.saveClean && J(r.reload) === "[true,12,12]", r);
  check("Periksa dari sel tetangga (tombol Hadapi) = tempur", r.label === "Hadapi" && r.check === false, r);
  check("Kalah: Ulangi / Mundur; Ulangi lalu menang = hilang", r.retry.includes("battle-retry") && r.retry.length === 2 && r.retried === false, r);

  const q = await g.ev(async () => {
    const M = __m, out = {}; M.fresh();
    // Musuh yang kalah dihitung quest dan drop: quest buatan dengan tujuan KILL.
    const seen = []; const apply = Sistem.applyBattleResult; Sistem.applyBattleResult = function (x) { seen.push(x); return apply.apply(this, arguments); };
    M.map("test_mon", { objects: [M.wolf({ guard: true, enemies: [{ speciesId: "mon_z1_wolf" }, { speciesId: "mon_z1_slime" }, { speciesId: "mon_z1_wolf" }] })] });
    await M.go({ mapId: "test_mon", spawn: { col: 12, row: 13, dir: "UP" }, resume: true }); await M.sleep(60);
    document.getElementById("btn-roam-act").click(); await M.battle(); await M.win(); Sistem.applyBattleResult = apply;
    out.n = seen.length; out.kills = (seen[0].defeatedSpecies || []).map((s) => s.speciesId || s); out.exp = seen[0].expTotal > 0;
    // Jenis peta.
    const enc = async (mapType, floor, extra) => { M.map("test_mon", Object.assign({ mapType, floor, objects: [M.wolf({ guard: true })] }, extra)); await M.go({ mapId: "test_mon" }); const e = M.R.monsterEncounter("m1"); return [e.isDungeon, e.supportGauge, e.arenaId, e.enemies[0].level]; };
    out.types = [await enc("FLOOR", 2), await enc("MINI_DUNGEON", 3), await enc("LABYRINTH", 10), await enc("FLOOR", 4, { arenaId: "z1_forest" }), await enc("FLOOR", 4, { arenaId: "z1_forest", objects: [M.wolf({ guard: true, arenaId: "z1_boss" })] })];
    // Labirin: checkpoint Safe Spot aktif = monster hilang di peta itu.
    M.map("test_mon", { mapType: "LABYRINTH", floor: 10, objects: [M.wolf({ guard: true }), { id: "s1", type: "SAFE_SPOT", col: 3, row: 3 }] });
    await M.go({ mapId: "test_mon" }); out.lab = [M.mon().visible]; M.R.useObject("s1"); await M.sleep(200); UI.closeModal(); /* pilih ulang party: Batal */ await M.free(); out.lab.push(M.mon().visible, M.W().checkpoint.mapId);
    // Flag, isian tidak sah, lebih dari 3.
    M.map("test_mon", { objects: [M.wolf({ showFlag: "UJI_A" }), M.wolf({ id: "m2", hideFlag: "UJI_A" }), M.wolf({ id: "m3", enemies: [{ speciesId: "tidak_ada" }] }), M.wolf({ id: "m4", enemies: undefined })] });
    await M.go({ mapId: "test_mon" }); const vis = () => M.R.actors().map((a) => a.id + ":" + a.visible).join(); out.flag = [vis()]; Sistem.setFlag("UJI_A", true); Roaming.pause(); Roaming.resume(); out.flag.push(vis());
    // Minimap dan tanda "!".
    out.marks = Roaming.getMinimapMarks().length; out.story = M.R.actors().some((a) => a.story);
    return out;
  });
  check("Tiap musuh yang kalah diteruskan satu kali ke hasil tempur (quest dan drop)", q.n === 1 && J(q.kills.slice().sort()) === J(["mon_z1_slime", "mon_z1_wolf", "mon_z1_wolf"]) && q.exp, q);
  check("isDungeon di mini dungeon dan Labirin; Support Gauge hanya Labirin; arena: objek, peta, bawaan", J(q.types) === J([[false, false, "z1_forest", 2], [true, false, "z1_dungeon", 3], [true, true, "z1_dungeon", 10], [false, false, "z1_forest", 4], [false, false, "z1_boss", 4]]), q.types);
  check("Labirin: sesudah checkpoint Safe Spot, monster tidak tampil", J(q.lab) === '[true,false,"test_mon"]', q.lab);
  check("showFlag / hideFlag; isian tidak sah diabaikan tanpa galat", J(q.flag) === J(["m1:false,m2:true", "m1:true,m2:false"]), q.flag);
  check("Tidak ada di minimap dan tanpa tanda \"!\"", q.marks === 0 && !q.story, q);
}

// ---------------------------------------------------------------------------- 3. Berhenti saat ditahan, mode ketuk
async function partHold(g) {
  console.log("3. Berhenti saat ditahan, mode ketuk");
  const r = await g.ev(async () => {
    const M = __m, out = {}; M.fresh();
    M.map("test_mon", { objects: [M.wolf()], npcs: [{ id: "n1", col: 5, row: 5, roam: 3, talk: ["Halo."] }, { id: "n2", col: 2, row: 3, talk: ["Diam."] }] });
    const snap = () => JSON.stringify(M.R.actors().map((a) => [a.id, a.x, a.footY]));
    // Ditahan tepat saat ada yang sedang melangkah: langkah itu pun harus membeku.
    const walking = () => M.wait(() => M.R.actors().some((a) => a.moving), "ada yang melangkah");
    const still = async () => { await M.sleep(60); const a = snap(), mid = M.R.actors().some((x) => x.moving); await M.sleep(900); return mid && snap() === a; };
    await M.go({ mapId: "test_mon", spawn: { col: 2, row: 2, dir: "DOWN" } }); await walking(); out.moves = !(await still());
    await walking(); UI.openPanel("quickmenu"); out.menu = await still(); UI.closeModal(); await M.free();
    await M.sleep(80); await walking(); document.getElementById("btn-roam-act").click(); await M.wait(() => Roaming.getTalkBalloon(), "balon"); out.talk = await still();
    document.getElementById("talk-layer").click(); await M.free();
    const q = UI.isQuestBoxBlocking; await walking(); UI.isQuestBoxBlocking = () => true; out.quest = await still(); UI.isQuestBoxBlocking = q;
    // Jalur ketuk menghindari monster dan sel di sebelahnya.
    M.map("test_mon", { objects: [M.wolf({ guard: true })] }); await M.go({ mapId: "test_mon", spawn: { col: 5, row: 12 } });
    out.path = Math.min(...M.R.tapPath(19, 12).map((p) => Math.abs(p.c - 12) + Math.abs(p.r - 12)));
    // Lorong selebar satu sel: tidak ada jalan lain, tanpa jalur menembus monster.
    M.map("test_mon", { walls: Array.from({ length: 48 }, (_, i) => [i % 24, i < 24 ? 11 : 13]), objects: [M.wolf({ guard: true })], spawns: { default: { col: 5, row: 12 } } }); await M.go({ mapId: "test_mon" });
    out.narrow = M.R.tapPath(19, 12);
    // Berhenti saat ada yang mulai mengejar.
    M.map("test_mon", { objects: [M.wolf({ guard: true, row: 14 })] }); await M.go({ mapId: "test_mon", spawn: { col: 8, row: 11 } }); await M.sleep(700);
    const cv = document.getElementById("roaming-canvas"), box = cv.getBoundingClientRect(), k = box.width / 720, cam = Roaming.getRenderStats().camera;
    cv.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 7, clientX: box.left + (15.5 * 64 - cam.x) * k, clientY: box.top + (11.5 * 64 - cam.y) * k }));
    window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 7 }));
    await M.wait(() => M.mon().mode === "CHASE", "mengejar"); await M.sleep(230); const p1 = M.at(); await M.sleep(200); out.stop = [p1, M.at()]; await M.battle(); await M.win();
    return out;
  });
  check("Monster dan orang bergerak saat bebas; berhenti saat menu, balon obrolan, dan kotak quest", r.moves && r.menu && r.talk && r.quest, r);
  check("Jalur ketuk menghindari monster; tidak menembus lorong yang dihadang", r.path >= 2 && r.narrow === null, r);
  check("Jalan ketuk berhenti saat ada yang mulai mengejar", r.stop[0] === r.stop[1] && r.stop[0] !== "8,11" && r.stop[0] !== "15,11", r.stop);
}

// ---------------------------------------------------------------------------- 4. CAMP
async function partCamp(g) {
  console.log("4. Pos istirahat (CAMP)");
  const r = await g.ev(async () => {
    const M = __m, out = {}, S = Sistem; M.fresh();
    const cost = S.getInnQuote().cost; out.cost = cost;
    await M.go({ mapId: "floor_1" }); const b0 = JSON.stringify(S.state); out.noCamp = [S.refillAtCamp(), S.restAtCamp()].map((x) => x.ok === false && !!x.message); out.noCampSame = JSON.stringify(S.state) === b0;
    M.map("test_mon", { objects: [{ id: "c1", kind: "CAMP", col: 12, row: 12 }] });
    await M.go({ mapId: "test_mon", spawn: { col: 12, row: 13, dir: "UP" } }); await M.sleep(80);
    const act = document.getElementById("btn-roam-act"); out.label = act.textContent;
    const world = () => [M.W().locationType, M.W().timeOfDay, M.W().day, M.W().checkpoint, M.W().usedObjects.length].join("/");
    const hurt = () => { const c = S.state.roster.sora; c.hp = 5; c.fp = 0; Object.assign(S.state.inventory.pouch, { potion: 0, high_potion: 0 }); S.state.inventory.bag.potion = 10; };
    const cur = () => { const c = S.state.roster.sora; return [M.W().coins, c.hp, c.fp, S.state.inventory.pouch.potion, S.state.inventory.bag.potion]; };
    S.setTimeOfDay("NIGHT"); hurt(); const w0 = world(); out.type = M.W().locationType;
    // Batal.
    act.click(); await M.wait(() => M.btn("Batal"), "konfirmasi"); out.text = document.querySelector("#panel-confirm p").textContent; M.btn("Batal").click(); await M.free(); out.cancel = cur();
    // Bayar (pakai lagi: tidak sekali pakai).
    await M.sleep(80); hurt(); act.click(); await M.wait(() => document.querySelector("#modal-root").hidden === false && M.btn("Lanjutkan"), "konfirmasi 2"); M.btn("Lanjutkan").click(); await M.free(); out.pay = cur();
    out.full = [S.state.roster.sora.maxHp, S.state.roster.sora.maxFp]; out.world = world() === w0; out.saved = JSON.parse(M.raw()).world.coins === M.W().coins;
    // Koin kurang: pouch tetap terisi, tanpa konfirmasi, tanpa potongan.
    hurt(); M.W().coins = cost - 1; M.toasts.length = 0; await M.sleep(80); act.click(); await M.sleep(200); await M.free(); out.poor = cur(); out.poorAsk = document.querySelector("#modal-root").hidden; out.poorToast = M.toasts.some((t) => /Koin tidak cukup/.test(t));
    const b1 = JSON.stringify(S.state); const d = S.restAtCamp(); out.poorApi = [d.ok, JSON.stringify(S.state) === b1]; out.world2 = world() === w0;
    out.quote = S.getInnQuote().available;
    return out;
  });
  check("Tanpa CAMP di peta aktif: refillAtCamp dan restAtCamp ditolak tanpa perubahan", r.noCamp.every(Boolean) && r.noCampSame, r);
  check("Batal: pouch terisi dari tas gratis, koin dan HP tetap", r.cancel[0] === 500 && r.cancel[1] === 5 && r.cancel[3] > 0 && r.cancel[3] + r.cancel[4] === 10 && r.text.includes(r.cost + " Koin"), r);
  check("Bayar: koin berkurang sebesar biaya penginapan, HP dan FP penuh, tersimpan; bisa dipakai berulang", r.pay[0] === 500 - r.cost && r.pay[1] === r.full[0] && r.pay[2] === r.full[1] && r.saved, r);
  check("locationType, waktu, hari, checkpoint, dan objek terpakai tidak berubah", r.type === "FLOOR" && r.world && r.world2, r);
  check("Koin kurang: pouch terisi, tanpa konfirmasi, tanpa potongan", r.poor[0] === r.cost - 1 && r.poor[1] === 5 && r.poor[3] > 0 && r.poorAsk && r.poorToast && J(r.poorApi) === "[false,true]" && r.quote, r);
}

// ---------------------------------------------------------------------------- 5. Orang, prasasti, bar gauge
async function partPeople(g) {
  console.log("5. Balon pendek, langkah NPC, prasasti, bar gauge");
  const r = await g.ev(async () => {
    const M = __m, out = {}; M.fresh();
    M.map("test_mon", { npcs: [{ id: "n1", name: "Uji", col: 12, row: 12, bark: ["Satu", "Dua"], talk: ["Obrolan."] }] });
    await M.go({ mapId: "test_mon", spawn: { col: 7, row: 12, dir: "RIGHT" } }); const b = () => M.mon("n1").bark;
    await M.sleep(200); out.far = b(); await M.step("ArrowRight"); await M.sleep(80); out.four = b(); await M.step("ArrowRight"); await M.sleep(80); out.near = b(); const t0 = performance.now();
    const drawn = []; const ft = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t) { drawn.push(t); return ft.apply(this, arguments); }; await M.sleep(150); CanvasRenderingContext2D.prototype.fillText = ft; out.drawn = drawn.includes("Satu");
    out.free = !Roaming.getState().hold; await M.wait(() => !b(), "balon hilang"); out.time = performance.now() - t0; await M.sleep(500); out.once = b();
    for (let i = 0; i < 3; i++) await M.step("ArrowLeft"); await M.sleep(80); for (let i = 0; i < 3; i++) await M.step("ArrowRight"); await M.sleep(80); out.six = b(); // hanya sampai 6 sel
    for (let i = 0; i < 4; i++) await M.step("ArrowLeft"); await M.sleep(80); for (let i = 0; i < 4; i++) await M.step("ArrowRight"); await M.sleep(80); out.back = b(); // 7 sel

    // Orang ber-roam (langkahnya diuji di partRoam) tetap bisa diajak bicara.
    M.roamMap();
    // Bicara: berdiri di sebelahnya lalu Periksa.
    await M.go({ mapId: "test_mon", spawn: { col: 12, row: 13, dir: "UP" } }); await M.sleep(80); document.getElementById("btn-roam-act").click(); await M.wait(() => Roaming.getTalkBalloon(), "bicara"); out.talk = Roaming.getTalkBalloon().text;
    document.getElementById("talk-layer").click(); await M.sleep(300); if (document.getElementById("talk-layer")) document.getElementById("talk-layer").click(); await M.free();

    // Prasasti: peta bertingkat dan mesin lama.
    M.map("test_mon", { objects: [{ id: "i1", kind: "INSCRIPTION", col: 12, row: 12, talk: ["Baris satu.", "Baris dua."] }] }); await M.go({ mapId: "test_mon", spawn: { col: 12, row: 13, dir: "UP" } });
    const read = async (id) => { M.toasts.length = 0; M.R.useObject(id); const t = await M.wait(() => Roaming.getTalkBalloon(), "balon prasasti"); const x = [t.text, t.total, M.toasts.length, Roaming.getState().hold]; for (let i = 0; i < t.total; i++) { await M.sleep(300); document.getElementById("talk-layer").click(); } await M.free(); return x; };
    out.insc = await read("i1");
    AeternaMaps.test_mon.danger = true;
    // Bar gauge.
    const bar = () => document.querySelector(".bar.danger").offsetParent !== null; out.bar = {}; const final9 = AeternaMaps.floor_9; delete AeternaMaps.floor_9; // mesin lama = peta generator (peta final PE-9b dilepas dulu)
    for (const [k, cfg] of Object.entries({ off: { mapId: "dungeon_l5" }, town: { mapId: "town_z1" }, on: { mapId: "test_obj" }, legacy: { mapType: "FLOOR", floor: 9 }, test: { mapId: "test_mon" } })) { await M.go(cfg); out.bar[k] = bar(); }
    AeternaMaps.floor_9 = final9; return out;
  });
  check("bark: muncul dalam 3 sel, satu baris di kanvas, tidak menahan gerak, hilang sekitar 3 detik", r.far === null && r.four === null && r.near === "Satu" && r.drawn && r.free && r.time > 2300 && r.time < 3600 && r.once === null, r);
  check("bark: muncul lagi hanya sesudah menjauh lebih dari 6 sel", r.six === null && r.back === "Dua", r);
  check("NPC yang berjalan tetap bisa diajak bicara", r.talk === "Obrolan.", r.talk);
  check("INSCRIPTION tanpa adegan memakai balon, bukan toast", J(r.insc) === '["Baris satu.",2,0,true]', r.insc);
  check("Bar Danger Gauge: tersembunyi saat danger false, tampil saat true (kedua mesin)", J(r.bar) === J({ off: false, town: false, on: true, legacy: true, test: true }), r.bar);
}

// Langkah acak NPC. Hasilnya pasti: benih acak tetap (openGame) dan bingkai dijalankan satu per satu, 50 ms tiap bingkai,
// selama 60 detik waktu permainan. Posisi diperiksa di SETIAP bingkai.
const ROAM_SEED = 20261225;
async function partRoam(g) {
  const r = await g.ev(async () => {
    const M = __m, out = {}; M.fresh(); M.roamMap();
    const real = window.requestAnimationFrame; let queue = [], now = 1000;
    window.requestAnimationFrame = (f) => queue.push(f);
    const frame = () => { const q = queue; queue = []; now += 50; q.forEach((f) => f(now)); };
    UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start({ mapId: "test_mon", spawn: { col: 11, row: 13 } });
    await M.wait(() => { const s = Roaming.getState(); if (s.active && !s.hold && !s.paused) return true; frame(); return false; }, "kendali peta");
    const cells = new Set(); let far = 0, far9 = 0, solid = true;
    for (let i = 0; i < 1200; i++) {
      frame(); const a = M.mon("n1"), z = M.mon("n9"); cells.add(a.c + "," + a.r);
      far = Math.max(far, Math.hypot(a.c - 12, a.r - 12)); far9 = Math.max(far9, Math.hypot(z.c - 20, z.r - 20));
      if (i % 20 === 0) solid = solid && Roaming.getMapInfo().walkable[a.r][a.c] === "#";
    }
    window.requestAnimationFrame = real; queue.forEach((f) => real(f));
    return Object.assign(out, { n: cells.size, far, far9, bad: ["13,12", "12,11", "12,10", "11,13"].filter((x) => cells.has(x)), solid });
  });
  check("roam: di dalam jari-jari (maks 3), tidak masuk objek, tangga, atau sel pemain; selnya tetap solid", r.n > 2 && r.far > 0 && r.far <= 2 && r.far9 <= 3 && !r.bad.length && r.solid, r);
  if (process.env.ROAM_INFO) console.log("  " + J(r));
}

// ---------------------------------------------------------------------------- 6. test_obj, gambar, beban
async function partMap(g) {
  console.log("6. Peta uji test_obj, gambar, beban");
  const r = await g.ev(async () => {
    const M = __m, out = {}, m = AeternaMaps.test_obj; M.fresh();
    const mons = m.objects.filter((o) => o.kind === "MONSTER"), gates = m.objects.filter((o) => /GATE|STAIRS|PORTAL/.test(o.type || "")).concat(Object.values(m.spawns));
    out.near = Math.min(...mons.flatMap((a) => gates.map((b) => Math.hypot(a.col - b.col, a.row - b.row)))); out.guard = mons.map((o) => [Boolean(o.guard), o.enemies.map((e) => e.tier || "MOB").join("+")]);
    out.reach = Roaming.checkReachability("test_obj").ok; out.camp = m.objects.filter((o) => o.kind === "CAMP").length; out.npc = m.npcs.filter((n) => n.bark && n.roam).length;
    await M.go({ mapId: "test_obj", spawn: "default" }); await M.sleep(700); out.shown = M.R.actors().filter((a) => a.visible && a.type !== "CHEST").length; // peti jebakan juga berbalon, dihitung di peti_uji.js
    // Gambar: baris sprite 1, dibalik saat ke kanan, ELITE 1,15x.
    const C = CanvasRenderingContext2D.prototype, keep = C.drawImage; let log = [];
    C.drawImage = function (im, sx, sy, sw, sh, x, y, w) { if (this.canvas.id === "roaming-canvas" && im.src && /mon_/.test(im.src)) log.push([im.src.split("/").pop(), sy > 0, w, this.getTransform().a < 0]); return keep.apply(this, arguments); };
    M.map("test_mon", { objects: [M.wolf({ guard: true }), M.wolf({ id: "m2", col: 16, row: 12, guard: true, enemies: [{ speciesId: "mon_z1_wolf" }, { speciesId: "mon_z1_raider", tier: "ELITE" }] })] });
    await M.go({ mapId: "test_mon", spawn: { col: 14, row: 5 } }); await M.sleep(900); log = []; await M.sleep(120); out.draw = [...new Set(log.map((x) => x.join("|")))].sort();
    await M.go({ mapId: "test_mon", spawn: { col: 7, row: 12, dir: "RIGHT" } }); await M.step("ArrowRight"); await M.wait(() => M.mon().c < 11, "ke kiri"); log = []; await M.sleep(60); out.left = log.some((x) => x[3]); await M.battle(); await M.win();
    await M.go({ mapId: "test_mon", spawn: { col: 19, row: 12, dir: "LEFT" } }); await M.wait(() => M.mon("m2").c > 17, "ke kanan"); log = []; await M.sleep(60); out.right = log.filter((x) => /raider/.test(x[0])).length > 0 && log.filter((x) => /raider/.test(x[0])).every((x) => x[3]); await M.battle(); await M.win();
    C.drawImage = keep;
    // Beban: 64x64, 24 kawanan; pencarian jalur hanya saat perlu.
    const many = []; for (let i = 0; i < 24; i++) many.push(M.wolf({ id: "m" + i, col: 4 + (i % 6) * 10, row: 8 + Math.floor(i / 6) * 14 }));
    M.map("test_mon", { w: 64, h: 64, objects: many }); await M.go({ mapId: "test_mon", spawn: { col: 30, row: 31 } }); await M.sleep(500);
    const fill = Int16Array.prototype.fill; let fields = 0; Int16Array.prototype.fill = function () { fields++; return fill.apply(this, arguments); }; const f0 = Roaming.getRenderStats().frames; await M.sleep(1500); Int16Array.prototype.fill = fill;
    const st = Roaming.getRenderStats(); out.load = { fields, frames: st.frames - f0, drawn: st.entitiesDrawn, total: st.entitiesTotal, ms: st.renderMs };
    return out;
  });
  check("test_obj: 1 guard (2 MOB), 1 bebas (MOB + ELITE), 1 CAMP, 1 NPC bark + roam; semua tercapai", J(r.guard) === J([[true, "MOB+MOB"], [false, "MOB+ELITE"]]) && r.camp === 1 && r.npc === 1 && r.reach && r.shown === 3, r);
  check("Jarak monster minimal 6 sel dari titik muncul dan gerbang: " + r.near.toFixed(1), r.near >= 6, r.near);
  check("Sprite baris 1; ELITE 1,15x", J(r.draw) === J(["mon_z1_raider.png|true|129|false", "mon_z1_wolf.png|true|112|false"]), r.draw);
  check("Dibalik mendatar hanya saat bergerak ke kanan", r.left === false && r.right, r);
  check("64x64 dengan 24 kawanan: tanpa pencarian jalur saat pemain diam, hanya yang di layar digambar (" + J(r.load) + ")", r.load.fields <= 2 && r.load.frames > 20 && r.load.drawn < r.load.total / 2, r.load);

  // Sprite tidak ada: siluet, tanpa galat skrip.
  const err = g.errors.length;
  await g.ev(async () => { const M = __m, sp = AeternaData.MONSTER_SPECIES; const id = Object.keys(sp).find((k) => k !== "mon_z1_wolf" && sp[k].zone > 1) || "mon_z1_wolf"; M.map("test_mon", { objects: [M.wolf({ guard: true, enemies: [{ speciesId: id }] })] }); await M.go({ mapId: "test_mon", spawn: { col: 12, row: 6 } }); await M.sleep(700); });
  const added = g.errors.splice(err);
  check("Berkas sprite tidak ada: siluet, tanpa galat skrip", added.every((x) => /Failed to load resource/.test(x)), added);
}

async function shots(b) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const g = await openGame(b, 2), snap = (n) => g.page.screenshot({ path: path.join(SHOTS, n + ".png") });
  await g.ev(() => __m.fresh());
  for (const [name, spawn, ms] of [["kawanan", { col: 11, row: 20 }, 1200], ["camp_npc", { col: 11, row: 25 }, 900]]) {
    await g.ev((s) => __m.go({ mapId: "test_obj", spawn: s }), spawn); await g.page.waitForTimeout(ms); await snap(name);
  }
  await g.close();
}

(async () => {
  const b = await chromium.launch();
  try {
    if (SHOTS) { await shots(b); return; }
    for (const part of [partMove, partBattle, partHold, partCamp, partPeople, partRoam, partMap]) {
      const g = await openGame(b, 1, part === partRoam ? ROAM_SEED : 0);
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
