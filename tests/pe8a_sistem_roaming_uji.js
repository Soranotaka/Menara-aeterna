/* Uji otomatis PE-8a (Sistem & Roaming): kalah biasa D52 + getDefeatPoint, companion Zona 1 (D46),
 * migrasi save lama ke versi sekarang, skipDays/setPopulation, hasil duel, getAvailableAssists, isian encounter Roaming, arenaId.
 * Jalankan dari akar repo:  node tests/pe8a_sistem_roaming_uji.js
 * Butuh Playwright + Chromium. Server statis kecil dijalankan sendiri (tanpa dependensi lain).
 * Alur memakai Permainan baru (Mode Standar) dari layar judul. Tempur diganti tiruan kecil yang meneruskan
 * hasil ke Sistem.applyBattleResult persis seperti Tempur (kecuali satu uji ujung-ke-ujung dengan Tempur asli).
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };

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

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond, info });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + JSON.stringify(info)));
}

(async () => {
  const srv = await startServer();
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const consoleErrors = [];
  const bad = [];
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
  page.on("response", (r) => { if (r.status() >= 400) { bad.push(r.status() + " " + r.url().replace(base, "")); if (process.env.PE8_DEBUG && /sprites/.test(r.url())) console.log("    [404] " + r.url().replace(base, "")); } });
  page.on("requestfailed", (r) => bad.push("FAILED " + r.url().replace(base, "")));

  await page.goto(base + "index.html");
  await page.waitForFunction(() => window.Sistem && window.Tempur && window.Roaming && window.AeternaData);
  await page.click("#btn-new-game"); await page.click('#new-tutorial [data-tutorial="OFF"]'); await page.click("#btn-new-standard"); // Permainan baru, Mode Standar
  await page.waitForFunction(() => window.Sistem.state && window.Sistem.state.world);
  await page.waitForTimeout(1500);
  const newGameErrors = consoleErrors.length;
  check("Permainan baru: nol galat konsol", newGameErrors === 0, consoleErrors.slice());

  // ---------------------------------------------------------------- 1. getDefeatPoint
  console.log("1. Sistem.getDefeatPoint (hanya membaca)");
  const dp = await page.evaluate(() => {
    const S = Sistem;
    const before = JSON.stringify(S.state);
    const pick = (p) => p && [p.mapType, p.floor, p.zone, p.mapId, p.spawn].join("|");
    const out = {};
    for (let f = 1; f <= 9; f++) out["floor_" + f] = pick(S.getDefeatPoint("floor_" + f));
    out.md1 = pick(S.getDefeatPoint("md_z1_1"));
    out.md2 = pick(S.getDefeatPoint("md_z1_2"));
    out.l5 = pick(S.getDefeatPoint("dungeon_l5"));
    out.test = pick(S.getDefeatPoint("test_obj"));
    out.testF1 = pick(S.getDefeatPoint("test_f1"));
    // Labirin: before_stairs bila ada di floor_9, selain itu from_above, selain itu default.
    const M = window.AeternaMaps;
    // PE-9b: floor_9 punya peta final (dengan before_stairs); peta tiruan dipasang sementara untuk ketiga aturan.
    const final9 = M.floor_9; out.labFinal = pick(S.getDefeatPoint("labyrinth_l10"));
    M.floor_9 = { spawns: { default: { col: 1, row: 1 } } };
    out.lab = pick(S.getDefeatPoint("labyrinth_l10"));
    M.floor_9 = { spawns: { default: { col: 1, row: 1 }, from_above: { col: 2, row: 2 }, before_stairs: { col: 3, row: 3 } } };
    out.labBefore = pick(S.getDefeatPoint("labyrinth_l10"));
    M.floor_9 = { spawns: { default: { col: 1, row: 1 }, from_above: { col: 2, row: 2 } } };
    out.labAbove = pick(S.getDefeatPoint("labyrinth_l10"));
    M.floor_9 = final9;
    // Tanpa argumen: dari world.position (posisi tercatat), lalu locationType + floor.
    const w = S.state.world;
    const savedPos = w.position;
    S.setPlayerPosition({ mapType: "MINI_DUNGEON", floor: 7, zone: 1, mapId: "md_z1_2", col: 3, row: 3, dir: "UP" });
    out.posMd = pick(S.getDefeatPoint());
    S.setPlayerPosition({ mapType: "LABYRINTH", floor: 10, zone: 1, mapId: "labyrinth_l10", col: 3, row: 3, dir: "UP" });
    out.posLab = pick(S.getDefeatPoint());
    S.setPlayerPosition({ mapType: "DUNGEON_L5", floor: 5, zone: 1, mapId: "dungeon_l5", col: 3, row: 3, dir: "UP" });
    out.posL5 = pick(S.getDefeatPoint());
    S.setPlayerPosition(savedPos);
    out.unchanged = JSON.stringify(S.state) === before;
    return out;
  });
  const expFloor = { 1: "TOWN|1|1|town_z1|default", 5: "TOWN|1|1|town_z1|default" };
  [2, 3, 4, 6, 7, 8, 9].forEach((f) => { expFloor[f] = "VILLAGE|" + f + "|1|village_" + f + "|default"; });
  const floorOk = Object.keys(expFloor).every((f) => dp["floor_" + f] === expFloor[f]);
  check("FLOOR lantai x2-x4, x6-x9 -> village_<F>; x1 & x5 -> town_z1 (spawn default)", floorOk, dp);
  check("MINI_DUNGEON md_z1_1 (L3) -> village_3, md_z1_2 (L7) -> village_7", dp.md1 === "VILLAGE|3|1|village_3|default" && dp.md2 === "VILLAGE|7|1|village_7|default", [dp.md1, dp.md2]);
  check("DUNGEON_L5 -> floor_5 spawn from_dungeon", dp.l5 === "FLOOR|5|1|floor_5|from_dungeon", dp.l5);
  check("LABYRINTH L10 -> floor_9 default (tanpa before_stairs/from_above)", dp.lab === "FLOOR|9|1|floor_9|default", dp.lab);
  check("LABYRINTH -> before_stairs bila ada, selain itu from_above", dp.labBefore === "FLOOR|9|1|floor_9|before_stairs" && dp.labAbove === "FLOOR|9|1|floor_9|from_above" && dp.labFinal === "FLOOR|9|1|floor_9|before_stairs", [dp.labBefore, dp.labAbove, dp.labFinal]);
  check("test_* tetap di peta uji itu, spawn default", dp.test === "LABYRINTH|10|1|test_obj|default" && /\|test_f1\|default$/.test(dp.testF1), [dp.test, dp.testF1]);
  check("Tanpa argumen: dari world.position (mini dungeon, labirin, Dungeon L5)", dp.posMd === "VILLAGE|7|1|village_7|default" && dp.posLab === "FLOOR|9|1|floor_9|before_stairs" && dp.posL5 === "FLOOR|5|1|floor_5|from_dungeon", [dp.posMd, dp.posLab, dp.posL5]);
  check("getDefeatPoint tidak mengubah state", dp.unchanged);

  // ---------------------------------------------------------------- 2. Pemulihan kalah biasa (D52)
  console.log("2. Kalah biasa: pemulihan 50%, tanpa denda");
  const rec = await page.evaluate(() => {
    const S = Sistem;
    S.newGame("STANDARD");
    S.recruitCompanion("toma");
    S.recruitCompanion("shiori");
    const st = S.state;
    const w = st.world;
    w.coins = 777; w.day = 5;
    st.inventory.bag.potion = 3; st.inventory.pouch.potion = 1; st.inventory.materials.mat_z1_u = 4;
    S.setPlayerPosition({ mapType: "FLOOR", floor: 3, zone: 1, mapId: "floor_3", col: 4, row: 4, dir: "UP" });
    w.locationType = "FLOOR";
    const r = st.roster;
    r.sora.hp = 0; r.sora.fp = 0; r.sora.ailments = ["POISON"];
    r.toma.hp = 0; r.toma.fp = 0; // KO
    r.shiori.hp = r.shiori.maxHp; // di luar party, HP penuh
    const exp0 = { sora: r.sora.exp, lv: r.sora.lv, toma: r.toma.exp };
    const res = S.applyBattleResult({ outcome: "DEFEAT", expTotal: 0, coinsTotal: 0, drops: [] });
    const half = (cid) => {
      const d = S.getDerivedStats(cid);
      return { hp: r[cid].hp, fp: r[cid].fp, expHp: Math.max(1, Math.ceil(d.maxHp * 0.5)), expFp: Math.max(1, Math.ceil(d.maxFp * 0.5)), alive: r[cid].alive };
    };
    return {
      res, sora: half("sora"), toma: half("toma"), shiori: half("shiori"), ail: r.sora.ailments,
      coins: w.coins, day: w.day, bag: st.inventory.bag.potion, pouch: st.inventory.pouch.potion, mat: st.inventory.materials.mat_z1_u,
      exp: { sora: r.sora.exp, lv: r.sora.lv, toma: r.toma.exp }, exp0,
      loc: w.locationType, pos: w.position && w.position.mapId
    };
  });
  const halfOk = (h) => h.hp === h.expHp && h.fp === h.expFp && h.alive === true;
  check("HP & FP = 50% maks dibulatkan ke atas (Sora, companion KO, roster di luar party)", halfOk(rec.sora) && halfOk(rec.toma) && halfOk(rec.shiori), rec);
  check("Companion KO (HP 0) ikut pulih, minimal 1", rec.toma.hp >= 1 && rec.toma.fp >= 1 && rec.toma.alive, rec.toma);
  check("Ailment hilang", Array.isArray(rec.ail) && rec.ail.length === 0, rec.ail);
  check("Tanpa denda: koin, barang, material, EXP, hari tetap; pouch tidak diisi", rec.coins === 777 && rec.day === 5 && rec.bag === 3 && rec.pouch === 1 && rec.mat === 4 &&
    rec.exp.sora === rec.exp0.sora && rec.exp.lv === rec.exp0.lv && rec.exp.toma === rec.exp0.toma, rec);
  check("applyBattleResult tidak memindah lokasi/posisi (pemindahan oleh Roaming)", rec.loc === "FLOOR" && rec.pos === "floor_3" && rec.res.gameOver === false && rec.res.defeatRecovered === true, rec);
  const fpMin = await page.evaluate(() => {
    // Minimal 1: maxFp 1 -> ceil(0,5) = 1; maxHp diuji lewat rumus yang sama.
    return [1, 2, 3, 7].map((m) => Math.max(1, Math.ceil(m * 0.5)));
  });
  check("Pembulatan: 1->1, 2->1, 3->2, 7->4", JSON.stringify(fpMin) === "[1,1,2,4]", fpMin);

  // ---------------------------------------------------------------- 3. Mode IRONMAN & D46
  console.log("3. IRONMAN sebelum/sesudah PERMADEATH_ANNOUNCED, companion Zona 1");
  const iron = await page.evaluate(() => {
    const S = Sistem;
    const out = {};
    S.newGame("IRONMAN");
    S.recruitCompanion("toma");
    S.state.roster.sora.hp = 0;
    const a = S.applyBattleResult({ outcome: "DEFEAT" });
    out.before = { gameOver: a.gameOver, live: !!S.state, hasSave: S.hasSave(), hp: S.state && S.state.roster.sora.hp };
    // Sesudah flag, Zona 1: companion HP 0 hanya KO.
    S.setFlag("PERMADEATH_ANNOUNCED", true);
    out.permActive = S.isCompanionPermadeathActive();
    S.state.world.zone = 1;
    S.state.roster.toma.hp = 0;
    const k = S.markCompanionFallen("toma");
    out.z1 = { permanent: k.permanent, alive: S.state.roster.toma.alive };
    S.restAtTown && S.state.world.coins < 100 && (S.state.world.coins = 100);
    S.restStory(0);
    out.z1Rest = S.state.roster.toma.hp > 0;
    // Zona 2: gugur permanen.
    S.state.world.zone = 2;
    const k2 = S.markCompanionFallen("toma");
    out.z2 = { permanent: k2.permanent, alive: S.state.roster.toma.alive };
    // Sora HP 0 sesudah flag: run berakhir.
    S.state.world.zone = 1;
    S.state.roster.sora.hp = 0;
    const b = S.applyBattleResult({ outcome: "DEFEAT" });
    out.after = { gameOver: b.gameOver, live: !!S.state, hasSave: S.hasSave() };
    return out;
  });
  check("IRONMAN sebelum flag: kalah = pemulihan 50%, save tetap", iron.before.gameOver === false && iron.before.live && iron.before.hasSave && iron.before.hp > 0, iron.before);
  check("IRONMAN + flag, Zona 1: companion HP 0 hanya KO (alive tetap true), pulih lewat istirahat", iron.permActive && iron.z1.permanent === false && iron.z1.alive === true && iron.z1Rest, iron);
  check("IRONMAN + flag, Zona 2: companion gugur permanen", iron.z2.permanent === true && iron.z2.alive === false, iron.z2);
  check("IRONMAN sesudah flag: HP Sora 0 mengakhiri run (aturan lama)", iron.after.gameOver === true && !iron.after.live && !iron.after.hasSave, iron.after);

  // ---------------------------------------------------------------- 4. Migrasi save
  console.log("4. Migrasi save: companion Zona 1, meta.version 3.12, parryAid");
  const mig = await page.evaluate(() => {
    const S = Sistem;
    const KEY = "aeterna_pwa_save_v3";
    const SET = "aeterna_pwa_settings";
    S.newGame("IRONMAN");
    S.recruitCompanion("toma");
    S.recruitCompanion("shiori");
    const raw = JSON.parse(localStorage.getItem(KEY));
    const out = {};
    const prevSettings = localStorage.getItem(SET);
    // a) Zona 1: toma gugur di save lama -> hidup lagi HP 1; parryAid false pindah ke pengaturan.
    const a = JSON.parse(JSON.stringify(raw));
    a.meta.version = "3.6"; a.meta.parryAid = false; a.world.zone = 1; a.world.highestFloor = 3;
    a.flags.PERMADEATH_ANNOUNCED = false;
    a.roster.toma.alive = false; a.roster.toma.hp = 0;
    localStorage.setItem(SET, JSON.stringify({ visualFx: "LITE" }));
    localStorage.setItem(KEY, JSON.stringify(a));
    S.load();
    const setA = JSON.parse(localStorage.getItem(SET));
    out.a = { alive: S.state.roster.toma.alive, hp: S.state.roster.toma.hp, version: S.state.meta.version,
      hasParry: Object.prototype.hasOwnProperty.call(S.state.meta, "parryAid"), set: setA, perm: S.state.flags.PERMADEATH_ANNOUNCED };
    // b) parryAid sudah ada di pengaturan: tidak ditimpa. Zona 2: alive false tetap.
    const b = JSON.parse(JSON.stringify(raw));
    b.meta.version = "3.6"; b.meta.parryAid = false; b.world.zone = 2; b.world.floor = 12; b.world.highestFloor = 12;
    b.roster.shiori.alive = false; b.roster.shiori.hp = 0;
    localStorage.setItem(SET, JSON.stringify({ visualFx: "FULL", parryAid: true, mute: false, volume: 0.5 }));
    localStorage.setItem(KEY, JSON.stringify(b));
    S.load();
    out.b = { alive: S.state.roster.shiori.alive, set: JSON.parse(localStorage.getItem(SET)), hasParry: Object.prototype.hasOwnProperty.call(S.state.meta, "parryAid") };
    // c) tanpa parryAid: lewati tanpa galat.
    const c = JSON.parse(JSON.stringify(raw));
    c.meta.version = "3.6"; delete c.meta.parryAid;
    localStorage.setItem(KEY, JSON.stringify(c));
    let err = null;
    try { S.load(); } catch (e) { err = String(e); }
    out.c = { err, ok: !!S.state, version: S.state && S.state.meta.version };
    if (prevSettings === null) localStorage.removeItem(SET); else localStorage.setItem(SET, prevSettings);
    return out;
  });
  check("Companion alive:false + world.zone 1 -> alive true, HP 1", mig.a.alive === true && mig.a.hp === 1, mig.a);
  check("meta.version menjadi \"3.12\" setelah dimuat (PE-9a-1)", mig.a.version === "3.12" && mig.c.version === "3.12", [mig.a.version, mig.c.version]);
  check("meta.parryAid pindah ke aeterna_pwa_settings (kunci lain tetap) lalu dihapus dari save", mig.a.hasParry === false && mig.a.set.parryAid === false && mig.a.set.visualFx === "LITE", mig.a);
  check("parryAid yang sudah ada di pengaturan tidak ditimpa", mig.b.set.parryAid === true && mig.b.set.volume === 0.5 && mig.b.hasParry === false, mig.b);
  check("Zona 2: companion alive:false tetap gugur", mig.b.alive === false, mig.b);
  check("Save tanpa meta.parryAid dimuat tanpa galat", mig.c.err === null && mig.c.ok, mig.c);
  check("Migrasi v3.5 lama tidak berjalan ulang untuk save 3.6 (PERMADEATH_ANNOUNCED tetap false)", mig.a.perm === false, mig.a);

  // ---------------------------------------------------------------- 5. skipDays, setPopulation, duel, assist
  console.log("5. skipDays, setPopulation, duel, getAvailableAssists");
  const misc = await page.evaluate(() => {
    const S = Sistem;
    S.newGame("STANDARD");
    S.recruitCompanion("toma");
    const st = S.state;
    const out = {};
    st.roster.sora.hp = 10;
    const d0 = st.world.day;
    const sk = S.skipDays(3);
    out.skip = { day: st.world.day, d0, ok: sk.ok, hp: st.roster.sora.hp };
    out.pop = [S.setPopulation(12345).population, S.setPopulation(-5).population, S.setPopulation(4321.7).population, S.setPopulation("x").ok, st.world.population];
    // Duel menang: tanpa EXP/koin/drop.
    const coins = st.world.coins, exp = st.roster.sora.exp, mat = st.inventory.materials.mat_z1_u || 0, cleared = st.world.clearedDungeons.length;
    const w = S.applyBattleResult({ outcome: "WIN", duel: true, expTotal: 500, coinsTotal: 300, drops: [{ type: "material", id: "mat_z1_u", qty: 2 }], bossClearedId: "boss_l10" });
    out.duelWin = { coins: st.world.coins === coins, exp: st.roster.sora.exp === exp, mat: (st.inventory.materials.mat_z1_u || 0) === mat, cleared: st.world.clearedDungeons.length === cleared, duel: w.duel };
    // Duel kalah tanpa softLose: tanpa akibat kalah (HP tidak dipulihkan 50%, tidak pindah).
    st.roster.sora.hp = 7;
    S.setPlayerPosition({ mapType: "FLOOR", floor: 2, zone: 1, mapId: "floor_2", col: 2, row: 2, dir: "UP" });
    const dl = S.applyBattleResult({ outcome: "DEFEAT", duel: true });
    out.duelLose = { hp: st.roster.sora.hp, gameOver: dl.gameOver, pos: st.world.position && st.world.position.mapId, recovered: !!dl.defeatRecovered };
    // Duel kalah dengan softLose: HP 0 -> 1.
    st.world.activeParty = ["sora", "toma"];
    st.roster.sora.hp = 0; st.roster.toma.hp = 0;
    const ds = S.applyBattleResult({ outcome: "DEFEAT", duel: true, softLose: true });
    out.duelSoft = { sora: st.roster.sora.hp, toma: st.roster.toma.hp, soft: ds.softLose };
    st.world.activeParty = ["sora"];
    // Duel kalah di IRONMAN + flag dengan HP Sora 0: bukan akhir run.
    S.newGame("IRONMAN");
    S.setFlag("PERMADEATH_ANNOUNCED", true);
    S.state.roster.sora.hp = 0;
    const di = S.applyBattleResult({ outcome: "DEFEAT", duel: true });
    out.duelIron = { gameOver: di.gameOver, live: !!S.state };
    S.newGame("STANDARD");
    out.assistZ1 = S.getAvailableAssists();
    S.setFlag("UNIQUE_AWAKENED", true);
    out.assistAwake = S.getAvailableAssists();
    S.setFlag("UNIQUE_AWAKENED", false);
    return out;
  });
  check("skipDays(3): hari +3, tanpa pemulihan", misc.skip.day === misc.skip.d0 + 3 && misc.skip.ok && misc.skip.hp === 10, misc.skip);
  check("setPopulation: dibatasi 0..10000, bilangan bulat, nilai bukan angka ditolak", JSON.stringify(misc.pop) === "[10000,0,4321,false,4321]", misc.pop);
  check("Duel menang: tanpa EXP, koin, drop, clear bos", misc.duelWin.coins && misc.duelWin.exp && misc.duelWin.mat && misc.duelWin.cleared && misc.duelWin.duel, misc.duelWin);
  check("Duel kalah: tanpa akibat kalah (HP tidak diubah, tidak dipulihkan, posisi tetap)", misc.duelLose.hp === 7 && misc.duelLose.gameOver === false && misc.duelLose.pos === "floor_2" && !misc.duelLose.recovered, misc.duelLose);
  check("Duel kalah + softLose: HP 0 -> 1", misc.duelSoft.sora === 1 && misc.duelSoft.toma === 1 && misc.duelSoft.soft === true, misc.duelSoft);
  check("Duel kalah di IRONMAN + flag: run tidak berakhir", misc.duelIron.gameOver === false && misc.duelIron.live, misc.duelIron);
  check("getAvailableAssists Zona 1 = [assist_squad]", JSON.stringify(misc.assistZ1) === "[\"assist_squad\"]", misc.assistZ1);
  check("getAvailableAssists dengan UNIQUE_AWAKENED = 6 assist", misc.assistAwake.length === 6, misc.assistAwake);

  // ---------------------------------------------------------------- 6. Isian encounter Roaming
  console.log("6. Isian encounter Roaming (Danger Gauge, mini bos, bos, Trap Zone, arenaId)");
  // Tiruan Cerita (tanpa adegan) dan Tempur (meneruskan hasil ke Sistem.applyBattleResult seperti Tempur).
  await page.evaluate(() => {
    const H = window.__pe8 = { encs: [], toasts: [], events: [], outcome: "DEFEAT", battleEndInfo: null, realTempurStart: Tempur.start };
    Cerita.trigger = function (ev, done) {
      H.events.push(ev.type + (ev.mapId ? ":" + ev.mapId : ""));
      setTimeout(() => done(ev.type === "BATTLE_END" && H.battleEndInfo ? H.battleEndInfo : { played: false }), 0);
    };
    Cerita.checkQuestTriggers = function (done) { setTimeout(() => done({ played: false }), 0); };
    const toast = UI.toast;
    UI.toast = function (msg, type) { H.toasts.push(String(msg)); return toast.apply(this, arguments); };
    H.fakeTempur = function (enc, cb) {
      H.encs.push(enc);
      const st = Sistem.state;
      if (H.outcome === "DEFEAT") st.world.activeParty.forEach((cid) => { st.roster[cid].hp = 0; });
      const payload = { outcome: H.outcome, expTotal: 0, coinsTotal: 0, drops: [], defeatedArchetypes: [], defeatedSpecies: [] };
      const applied = Sistem.applyBattleResult(payload);
      setTimeout(() => cb(payload, applied), 0);
    };
    Tempur.start = H.fakeTempur;
    H.go = function (cfg) {
      UI.switchScreen("ROAMING");
      Roaming.start(Object.assign({ zone: 1 }, cfg));
    };
    Sistem.newGame("STANDARD");
  });
  const waitFree = () => page.waitForFunction(() => { const s = Roaming.getState(); return s.active && !s.hold; }, null, { timeout: 8000 });
  const goMap = async (cfg) => { await page.evaluate((c) => __pe8.go(c), cfg); await waitFree(); };
  const gauge = async () => page.evaluate(() => Roaming._test.buildEncounter());
  const flags = (e) => e ? [e.isBoss, e.isRaid, e.isDungeon, e.canFlee, e.supportGauge].map((b) => b ? 1 : 0).join("") : null;

  await goMap({ mapType: "FLOOR", floor: 3 });
  const gF3 = await gauge();
  await goMap({ mapType: "FLOOR", floor: 4 });
  const gF4 = await gauge();
  const mobs = await page.evaluate(() => AeternaData.helpers.getZoneSpecies(1, "MOB"));
  // Banyak sampel: semua musuh punya speciesId MOB Zona 1; ELITE bertier ELITE.
  const many = await page.evaluate(() => { const a = []; for (let i = 0; i < 60; i++) a.push(Roaming._test.buildEncounter()); return a; });
  const allSpecies = many.every((e) => e.enemies.every((x) => mobs.indexOf(x.speciesId) !== -1 && x.archetypeId));
  const elites = [].concat.apply([], many.map((e) => e.enemies)).filter((x) => x.tier === "ELITE");
  check("Danger Gauge Zona Lantai: false/false/false/true/false, tanpa assists", flags(gF3) === "00010" && gF3.assists === null, gF3);
  check("Danger Gauge: speciesId MOB Zona 1 di setiap musuh (60 sampel), ELITE bertier ELITE level lantai+1", allSpecies && elites.every((x) => x.level === 5), { elites: elites.length });
  check("arenaId Zona Lantai: L3 = z1_forest, L4 = z1_plains", gF3.arenaId === "z1_forest" && gF4.arenaId === "z1_plains", [gF3.arenaId, gF4.arenaId]);

  await goMap({ mapType: "MINI_DUNGEON", floor: 3, mapId: "md_z1_1" });
  const gMd = await gauge();
  check("Danger Gauge Mini Dungeon: false/false/true/true/false, arena z1_dungeon", flags(gMd) === "00110" && gMd.arenaId === "z1_dungeon", gMd);
  // Mini bos mini dungeon (peta final PE-9a-2, objek BOSS): speciesId dan level dari peta, tier MINI_BOSS.
  await page.evaluate(() => { __pe8.encs.length = 0; __pe8.outcome = "FLEE"; Roaming._test.useObject("obj_mboss_md1"); });
  await page.waitForFunction(() => __pe8.encs.length === 1);
  await waitFree();
  const mb = await page.evaluate(() => { const e = __pe8.encs[0]; return { f: [e.isBoss, e.isRaid, e.isDungeon, e.canFlee, e.supportGauge], arenaId: e.arenaId, en: e.enemies[0], assists: e.assists }; });
  check("Mini bos mini dungeon: false/false/true/false/false, speciesId bossSpeciesId, tier MINI_BOSS, level 5",
    JSON.stringify(mb.f) === "[false,false,true,false,false]" && mb.en.speciesId === "mon_z1_raider_chief" && mb.en.tier === "MINI_BOSS" && mb.en.level === 5 && mb.arenaId === "z1_dungeon" && mb.assists === undefined, mb);
  // Mesin lama (MINIBOSS) diuji di md_z1_2; peta finalnya (PE-9b) dilepas dulu.
  await page.evaluate(() => { window.__md2 = AeternaMaps.md_z1_2; delete AeternaMaps.md_z1_2; });
  await goMap({ mapType: "MINI_DUNGEON", floor: 7, mapId: "md_z1_2" });
  await page.evaluate(() => { __pe8.encs.length = 0; __pe8.outcome = "FLEE"; Roaming._test.useObject("mini_boss"); });
  await page.waitForFunction(() => __pe8.encs.length === 1);
  await waitFree();
  const mbOld = await page.evaluate(() => { const e = __pe8.encs[0]; return { f: [e.isBoss, e.isRaid, e.isDungeon, e.canFlee, e.supportGauge], arenaId: e.arenaId, en: e.enemies[0], want: AeternaData.MINI_DUNGEONS.md_z1_2.bossSpeciesId, assists: e.assists }; });
  check("Mini bos mini dungeon mesin lama (md_z1_2): false/false/true/false/false, speciesId bossSpeciesId, tier MINI_BOSS, level L+2",
    JSON.stringify(mbOld.f) === "[false,false,true,false,false]" && mbOld.en.speciesId === mbOld.want && mbOld.en.tier === "MINI_BOSS" && mbOld.en.level === 9 && mbOld.arenaId === "z1_dungeon" && mbOld.assists === undefined, mbOld);
  await page.evaluate(() => { AeternaMaps.md_z1_2 = window.__md2; });

  await goMap({ mapType: "DUNGEON_L5", floor: 5 });
  const gL5 = await gauge();
  const bL5 = await page.evaluate(() => Roaming._test.bossEncounter("obj_boss_d5"));
  check("Extra Boss eboss_l5: true/false/true/false/true, arena z1_boss, assists [assist_squad]",
    flags(bL5) === "10101" && bL5.enemies[0].bossId === "eboss_l5" && bL5.arenaId === "z1_boss" && JSON.stringify(bL5.assists) === "[\"assist_squad\"]", bL5);
  check("Danger Gauge Dungeon L5: isDungeon & supportGauge, arena z1_dungeon", flags(gL5) === "00111" && gL5.arenaId === "z1_dungeon", gL5);

  await goMap({ mapType: "LABYRINTH", floor: 10 });
  const gLab = await gauge();
  const bLab = await page.evaluate(() => Roaming._test.bossEncounter("obj_boss_l10"));
  check("Danger Gauge Labirin: false/false/true/true/true, assists [assist_squad], arena z1_dungeon",
    flags(gLab) === "00111" && JSON.stringify(gLab.assists) === "[\"assist_squad\"]" && gLab.arenaId === "z1_dungeon", gLab);
  check("Bos Labirin boss_l10: true/true/true/false/true, arena z1_boss, assists [assist_squad]",
    flags(bLab) === "11101" && bLab.enemies[0].bossId === "boss_l10" && bLab.arenaId === "z1_boss" && JSON.stringify(bLab.assists) === "[\"assist_squad\"]", bLab);

  // Peta uji test_obj (LABYRINTH L10, arenaId peta "arena_z1_field" = tidak sah): objek BOSS mini/elite & Trap Zone.
  await goMap({ mapId: "test_obj", spawn: "default" });
  const tMini = await page.evaluate(() => Roaming._test.bossEncounter("boss_test_obj_mini"));
  const tElite = await page.evaluate(() => Roaming._test.bossEncounter("boss_test_obj_elite"));
  check("Mini bos objek BOSS (MINI_BOSS): false/false/true/false/false, level cadangan L+2 = 12, tanpa assists",
    flags(tMini) === "00100" && tMini.enemies[0].speciesId === "mon_z1_raider_chief" && tMini.enemies[0].tier === "MINI_BOSS" && tMini.enemies[0].level === 12 && tMini.assists === null, tMini);
  check("Objek BOSS bertier ELITE: tier ELITE, flags mini bos", flags(tElite) === "00100" && tElite.enemies[0].tier === "ELITE" && tElite.enemies[0].speciesId === "mon_z1_sentinel", tElite);
  check("arena_z1_field dianggap tidak ada -> bawaan z1_dungeon", tMini.arenaId === "z1_dungeon" && (await page.evaluate(() => Roaming._test.validArenaId("arena_z1_field"))) === null, tMini.arenaId);
  const arenaPrio = await page.evaluate(() => {
    const M = AeternaMaps.test_obj;
    const boss = M.objects.find((o) => o.id === "boss_test_obj_mini");
    const prevMap = M.arenaId;
    boss.arenaId = "z1_forest"; boss.level = 3;
    M.arenaId = "z1_plains";
    return { prevMap };
  });
  await goMap({ mapId: "test_obj", spawn: "default" });
  const tPrio1 = await page.evaluate(() => Roaming._test.bossEncounter("boss_test_obj_mini"));
  await page.evaluate(() => { delete AeternaMaps.test_obj.objects.find((o) => o.id === "boss_test_obj_mini").arenaId; });
  await goMap({ mapId: "test_obj", spawn: "default" });
  const tPrio2 = await page.evaluate(() => Roaming._test.bossEncounter("boss_test_obj_mini"));
  await page.evaluate((p) => { const M = AeternaMaps.test_obj; M.arenaId = p.prevMap; delete M.objects.find((o) => o.id === "boss_test_obj_mini").level; }, arenaPrio);
  check("arenaId: objek BOSS menang atas field peta; field peta sah menang atas bawaan", tPrio1.arenaId === "z1_forest" && tPrio2.arenaId === "z1_plains", [tPrio1.arenaId, tPrio2.arenaId]);
  check("Level mini bos dari isian objek selalu menang (level 3)", tPrio1.enemies[0].level === 3, tPrio1.enemies[0]);

  // Trap Zone (gelombang) di peta uji labirin: isDungeon & supportGauge ikut peta; kalah = tetap di peta uji.
  await goMap({ mapId: "test_obj", spawn: "default" });
  await page.evaluate(() => { __pe8.encs.length = 0; __pe8.toasts.length = 0; __pe8.outcome = "DEFEAT"; Roaming._test.useObject("trap_test_obj_wave", { stepped: true }); });
  await page.waitForFunction(() => __pe8.encs.length >= 1);
  await waitFree();
  const trap = await page.evaluate(() => {
    const e = __pe8.encs[0];
    const obj = Roaming.getMapInfo().objects.find((o) => o.id === "trap_test_obj_wave");
    return { f: [e.isBoss, e.isRaid, e.isDungeon, e.canFlee, e.supportGauge], assists: e.assists, arenaId: e.arenaId, species: e.enemies.map((x) => x.speciesId),
      mapId: Roaming.getState().mapId, triggered: obj && obj.state.triggered, used: Sistem.isObjectUsed("test_obj", "trap_test_obj_wave"), toasts: __pe8.toasts.slice() };
  });
  check("Gelombang Trap Zone (Labirin uji): false/false/true/false/true, assists [assist_squad], speciesId terisi",
    JSON.stringify(trap.f) === "[false,false,true,false,true]" && JSON.stringify(trap.assists) === "[\"assist_squad\"]" && trap.species.every(Boolean) && trap.arenaId === "z1_dungeon", trap);
  check("Kalah di peta test_*: tetap di peta uji itu, Trap Zone tetap aktif, tanpa toast lama (P0 8.10)", trap.mapId === "test_obj" && !trap.triggered && !trap.used &&
    trap.toasts.indexOf("Kau tersadar di tempat yang aman.") === -1, trap);

  // ---------------------------------------------------------------- 7. Pemindahan setelah kalah (Roaming)
  console.log("7. Roaming: pindah ke titik aman setelah kalah");
  // Danger Gauge di Lantai 3 -> village_3 lewat enterSafeMap, posisi tersimpan, ENTER_MAP dikirim.
  await page.evaluate(() => {
    // Kalimat layar hitam Mundur (#defeat-notice) yang terakhir tampil.
    new MutationObserver(() => { const p = document.querySelector("#defeat-notice p"); if (p) __pe8.notice = p.textContent; }).observe(document.body, { childList: true, subtree: true });
  });
  await goMap({ mapType: "FLOOR", floor: 3 });
  await page.evaluate(() => {
    const st = Sistem.state;
    __pe8.notice = null;
    st.inventory.bag.potion = 5; st.inventory.pouch.potion = 0;
    __pe8.coins = st.world.coins; __pe8.day = st.world.day;
    __pe8.encs.length = 0; __pe8.toasts.length = 0; __pe8.events.length = 0; __pe8.outcome = "DEFEAT";
    Roaming._test.triggerEncounter();
  });
  await page.waitForFunction(() => Roaming.getState().mapId === "village_3", null, { timeout: 8000 });
  await waitFree();
  const d1 = await page.evaluate(() => {
    const st = Sistem.state;
    const saved = JSON.parse(localStorage.getItem("aeterna_pwa_save_v3"));
    return { notice: __pe8.notice, noticeWant: AeternaData.DEFEAT_TEXTS.VILLAGE, loc: st.world.locationType, pos: st.world.position && st.world.position.mapId, savedPos: saved.world.position && saved.world.position.mapId,
      pouch: st.inventory.pouch.potion, coins: st.world.coins === __pe8.coins, day: st.world.day === __pe8.day, events: __pe8.events.slice(), toasts: __pe8.toasts.slice(),
      hp: st.roster.sora.hp, half: Math.ceil(Sistem.getDerivedStats("sora").maxHp * 0.5), screen: UI.getScreen() };
  });
  check("Gauge kalah di Lantai 3 -> village_3 (VILLAGE), posisi tersimpan otomatis", d1.loc === "VILLAGE" && d1.pos === "village_3" && d1.savedPos === "village_3" && d1.screen === "ROAMING", d1);
  check("Masuk desa lewat enterSafeMap: pouch diisi dari tas", d1.pouch > 0, d1.pouch);
  check("ENTER_MAP dikirim di peta tujuan; kalimat layar hitam dari DEFEAT_TEXTS, tanpa toast lama (P0 8.10)", d1.events.indexOf("ENTER_MAP:village_3") !== -1 && d1.toasts.indexOf("Kau tersadar di tempat yang aman.") === -1 && d1.notice === d1.noticeWant && Boolean(d1.notice), d1);
  check("Tanpa denda (koin & hari tetap), HP 50%", d1.coins && d1.day && d1.hp === d1.half, d1);

  // Lantai 5 (FLOOR) -> town_z1.
  await goMap({ mapType: "FLOOR", floor: 5 });
  await page.evaluate(() => Roaming._test.triggerEncounter());
  await page.waitForFunction(() => Roaming.getState().mapId === "town_z1", null, { timeout: 8000 });
  await waitFree();
  const d5 = await page.evaluate(() => Sistem.state.world.locationType);
  check("Gauge kalah di Lantai 5 -> town_z1 (TOWN)", d5 === "TOWN", d5);

  // Mini bos mini dungeon kalah -> village_3; mini bos tidak tercatat kalah.
  await goMap({ mapType: "MINI_DUNGEON", floor: 3, mapId: "md_z1_1" });
  await page.evaluate(() => { __pe8.outcome = "DEFEAT"; Roaming._test.useObject("obj_mboss_md1"); });
  await page.waitForFunction(() => Roaming.getState().mapId === "village_3", null, { timeout: 8000 });
  await waitFree();
  const dmd = await page.evaluate(() => ({ cleared: Sistem.state.world.clearedDungeons.indexOf("md_z1_1") !== -1 }));
  check("Mini bos mini dungeon kalah -> village_3, mini bos tetap ada", !dmd.cleared, dmd);

  // Dungeon L5 (party dungeon) kalah melawan Extra Boss -> floor_5 from_dungeon, party bubar, checkpoint dihapus.
  await page.evaluate(() => { Sistem.recruitCompanion("toma"); Sistem.setActiveParty(["sora", "toma"], "DUNGEON"); });
  await goMap({ mapType: "DUNGEON_L5", floor: 5 });
  await page.evaluate(() => { __pe8.events.length = 0; Sistem.setCheckpoint("dungeon_l5", "default"); Roaming._test.useObject("obj_boss_d5"); });
  await page.waitForFunction(() => Roaming.getState().mapId === "floor_5", null, { timeout: 8000 });
  await waitFree();
  const dl5 = await page.evaluate(() => {
    const w = Sistem.state.world;
    const info = Roaming.getMapInfo();
    const p = Roaming.getPosition();
    const fd = info.spawns.from_dungeon;
    return { party: w.activeParty.slice(), ctx: w.partyContext, cp: w.checkpoint, loc: w.locationType, atFromDungeon: !!fd && p && p.col === fd.c && p.row === fd.r,
      events: __pe8.events.slice(), cleared: w.clearedDungeons.indexOf("eboss_l5") !== -1 };
  });
  check("Dungeon L5 kalah -> floor_5 titik from_dungeon (perilaku lama tetap, lewat getDefeatPoint)", dl5.loc === "FLOOR" && dl5.atFromDungeon, dl5);
  check("Keluar Dungeon L5: party bubar (resetParty) dan checkpoint dihapus", JSON.stringify(dl5.party) === "[\"sora\"]" && dl5.ctx === null && dl5.cp === null, dl5);
  check("BATTLE_END dikirim sebelum pindah; bos tidak tercatat kalah", dl5.events.indexOf("BATTLE_END") !== -1 && dl5.events.indexOf("BATTLE_END") < dl5.events.lastIndexOf("ENTER_MAP:floor_5") && !dl5.cleared, dl5.events);

  // Labirin kalah melawan bos -> floor_9.
  await page.evaluate(() => Sistem.setActiveParty(["sora", "toma"], "DUNGEON"));
  await goMap({ mapType: "LABYRINTH", floor: 10 });
  await page.evaluate(() => { Sistem.setCheckpoint("labyrinth_l10", "default"); Roaming._test.useObject("obj_boss_l10"); });
  await page.waitForFunction(() => Roaming.getState().mapId === "floor_9", null, { timeout: 8000 });
  await waitFree();
  const dlab = await page.evaluate(() => ({ party: Sistem.state.world.activeParty.slice(), cp: Sistem.state.world.checkpoint, loc: Sistem.state.world.locationType }));
  check("Labirin kalah -> floor_9, party bubar, checkpoint dihapus", dlab.loc === "FLOOR" && JSON.stringify(dlab.party) === "[\"sora\"]" && dlab.cp === null, dlab);

  // BATTLE_END dengan relocated: pemindahan tidak dijalankan.
  await goMap({ mapType: "DUNGEON_L5", floor: 5 });
  await page.evaluate(() => {
    __pe8.battleEndInfo = { played: true, relocated: true };
    __pe8.toasts.length = 0;
    Roaming._test.useObject("obj_boss_d5");
  });
  await page.waitForFunction(() => __pe8.events.lastIndexOf("BATTLE_END") !== -1 && Roaming.getState().hold === false, null, { timeout: 8000 });
  await page.waitForTimeout(300);
  const drel = await page.evaluate(() => ({ mapId: Roaming.getState().mapId, toasts: __pe8.toasts.slice() }));
  await page.evaluate(() => { __pe8.battleEndInfo = null; });
  check("BATTLE_END { relocated: true }: Roaming tidak memindah", drel.mapId === "dungeon_l5" && drel.toasts.indexOf("Kau tersadar di tempat yang aman.") === -1, drel);

  // ---------------------------------------------------------------- 8. Ujung ke ujung dengan Tempur asli
  console.log("8. Ujung ke ujung: Tempur asli, kalah di Lantai 2 -> village_2");
  await page.evaluate(() => { __pe8.notice = null; Tempur.start = __pe8.realTempurStart; Sistem.resetParty(); });
  await goMap({ mapType: "FLOOR", floor: 2 });
  await page.evaluate(() => { __pe8.toasts.length = 0; Roaming._test.triggerEncounter(); });
  await page.waitForFunction(() => Tempur._test.B.active && Tempur._test.B.allies.length > 0, null, { timeout: 8000 });
  const realEnc = await page.evaluate(() => {
    const T = Tempur._test;
    T.manual(true);
    const B = T.B;
    const enc = B.encounter;
    B.allies.forEach((a) => { a.baseEva = 0; });
    T.attack(0, { name: "Uji", target: "SINGLE", power: 999, dmgType: "BLUNT", beats: [{ tempo: "NORMAL" }] }, "sora");
    T.finishParry();
    for (let i = 0; i < 400 && B.phase !== "ENDED"; i++) {
      T.step(20, 5);
      if (B.manualPendingTurn && B.phase !== "ENDED") T.nextTurn();
    }
    return { phase: B.phase, arenaId: enc.arenaId, arena: B.arena && B.arena.requested, species: enc.enemies.map((e) => e.speciesId), unitSpecies: B.enemies.map((e) => e.speciesId) };
  });
  // PE-10a bagian B: kalah menawarkan Ulangi / Mundur; Mundur yang memindahkan pemain.
  await page.waitForFunction(() => document.getElementById("battle-withdraw"), null, { timeout: 8000 });
  await page.evaluate(() => document.getElementById("battle-withdraw").click());
  await page.click('#panel-confirm button:has-text("Lanjutkan")'); // Mundur ditanya sekali lagi (D121)
  await page.waitForFunction(() => Roaming.getState().mapId === "village_2", null, { timeout: 10000 }).catch(async (e) => {
    console.log("  (debug)", JSON.stringify(await page.evaluate(() => ({ st: Roaming.getState(), phase: Tempur._test.B.phase, allies: Tempur._test.B.allies.map((a) => [a.id, a.hp, a.alive]), screen: UI.getScreen(), log: Roaming.getControlLog().events.slice(-6) }))));
    throw e;
  });
  await waitFree();
  const e2e = await page.evaluate(() => ({ notice: __pe8.notice, noticeWant: AeternaData.DEFEAT_TEXTS.VILLAGE, loc: Sistem.state.world.locationType, hp: Sistem.state.roster.sora.hp, half: Math.ceil(Sistem.getDerivedStats("sora").maxHp * 0.5), toasts: __pe8.toasts.slice() }));
  check("Tempur asli membaca arenaId encounter (z1_forest) dan speciesId", realEnc.arenaId === "z1_forest" && realEnc.arena === "z1_forest" && realEnc.species.every(Boolean) &&
    JSON.stringify(realEnc.species) === JSON.stringify(realEnc.unitSpecies), realEnc);
  check("Kalah nyata di Lantai 2 -> village_2, HP 50%, kalimat layar hitam, tanpa toast lama", e2e.loc === "VILLAGE" && e2e.hp === e2e.half && e2e.toasts.indexOf("Kau tersadar di tempat yang aman.") === -1 && e2e.notice === e2e.noticeWant && Boolean(e2e.notice), e2e);

  // ---------------------------------------------------------------- 9. Konsol & 404
  console.log("9. Konsol dan 404");
  check("Tidak ada galat konsol / pageerror", consoleErrors.length === 0, consoleErrors);
  // zone1_tiles.png dihapus di TU-8 (P0 1.1); hanya diminta mesin lama yang di bagian 6 sengaja dipaksa di md_z1_2.
  const nonAudio = bad.filter((b) => !/assets\/(sfx|bgm)\//.test(b) && !/assets\/tilesets\/zone1_tiles\.png/.test(b));
  check("Tidak ada 404 di luar audio (assets/sfx, assets/bgm belum ada di repo)", nonAudio.length === 0, nonAudio);
  const audio = Array.from(new Set(bad.filter((b) => /assets\/(sfx|bgm)\//.test(b)).map((b) => b.replace(/^\S+ /, "").replace(/\?.*$/, ""))));
  console.log("  404 audio (berkas audio belum ada di repo): " + (audio.join(", ") || "(tidak ada)"));

  await browser.close();
  srv.close();
  const failed = results.filter((r) => !r.ok);
  console.log("\nHasil: " + (results.length - failed.length) + "/" + results.length + " lulus.");
  process.exit(failed.length ? 1 : 0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
