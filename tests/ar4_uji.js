/* Uji otomatis AR-4 (bersih-bersih kode sebelum Zona 2, D156, D157, D158). Kode game asli.
 * tests/ar4_save_lama.json = kode cadangan buatan versi a341f3e (v3.13-105): Mode Standar dan Aeterna, Zona 1 dan 2,
 * dengan stress 12, trust 5, dan Nata alive:false.
 *
 *   node tests/ar4_uji.js            semua bagian
 *   AR4_BAGIAN=1,5 node tests/ar4_uji.js   bagian tertentu
 */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { chromium } = require("playwright");
const V = require("./bantu_uji_umum.js"), U = require("./pe10a_ukur.js"), TU5 = require("./tu5_uji.js"), LIST = require("./buat_daftar.js");

const ROOT = path.resolve(__dirname, ".."), J = JSON.stringify;
const PARTS = (process.env.AR4_BAGIAN || "1,2,3,4,5,6,7").split(",");
const CODES = JSON.parse(fs.readFileSync(path.join(__dirname, "ar4_save_lama.json"), "utf8"));
const results = [];
function check(name, cond, info) {
  results.push(!!cond);
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + (J(info) || "").slice(0, 1200)));
}

// ------------------------------------------------------------------ 1. Kode sumber, naskah, versi, aset
function partSource() {
  console.log("1. Kode sumber, naskah, versi, aset");
  const js = fs.readdirSync(path.join(ROOT, "js")).filter((f) => /\.js$/.test(f));
  const src = Object.fromEntries(js.map((f) => [f, fs.readFileSync(path.join(ROOT, "js", f), "utf8")]));
  const GONE = ["adjustTrust", "adjustStress", "markCompanionFallen", "undoCompanionFallen", "isCompanionPermadeathActive", "_isDummy", "FALLBACK_", "_tiles.png", "addDanger",
    "createDummyState", "ensureSistemFallback", "createDummySistem", "__aeternaDummySistem", "startDemo", "initStandaloneDevHook", "ENCOUNTER_WEIGHTS"];
  // TILE_FALLBACK (warna ubin) bukan data cadangan: yang dicari nama yang diawali FALLBACK_.
  const found = GONE.flatMap((w) => js.filter((f) => new RegExp("(^|[^A-Za-z])" + w.replace(".", "\\.")).test(src[f])).map((f) => f + ": " + w));
  check("Tidak ada lagi di js/: " + GONE.join(", "), !found.length, found);
  check("#danger-fill tidak ada lagi di index.html dan style.css", !/danger-fill/.test(fs.readFileSync(path.join(ROOT, "index.html"), "utf8") + fs.readFileSync(path.join(ROOT, "style.css"), "utf8")));

  // Sidik naskah a341f3e tanpa isian trust.
  global.window = global;
  ["data_master", "cerita_arc1", "cerita_arc2"].forEach((f) => require(path.join(ROOT, "js", f + ".js")));
  const story = JSON.stringify(global.AeternaStory, (k, v) => (typeof v === "function" ? String(v) : v));
  check("Naskah Arc 1 dan Arc 2 (pilihan, adegan, pemicu) sama dengan sebelum kartu, kecuali trust", !/"trust"/.test(story) &&
    crypto.createHash("sha256").update(story).digest("hex") === "4a30dc8894cbd6630c22e6d998028b18e71f06ef94069c5bdb60c0603c981017", [story.length]);

  check("BUILD minimal v3.13-106, ASSET_VERSION minimal 13", V.buildMin(106) && V.assetMin(13), [V.BUILD, V.ASSET_VERSION]);
  const listed = JSON.parse(fs.readFileSync(path.join(ROOT, LIST.LIST), "utf8")).files;
  check("material_node.webp sudah tidak ada; daftar.json sama dengan isi assets/", !fs.existsSync(path.join(ROOT, "assets/props/material_node.webp")) && J(listed) === J(LIST.build()));
}

// ------------------------------------------------------------------ alat di halaman
function tools() {
  const KEY = "aeterna_pwa_save_v3", T = Tempur._test;
  const X = window.__x = { KEY, T, toasts: [], end: [], sleep: (ms) => new Promise((ok) => setTimeout(ok, ms)) };
  X.wait = async (f, what, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 15000)) { const r = f(); if (r) return r; await X.sleep(25); } throw new Error("lama: " + what); };
  X.raw = () => localStorage.getItem(KEY);
  X.saved = () => JSON.parse(X.raw());
  const toast = UI.toast;
  UI.toast = function (m) { X.toasts.push(String(m)); return toast.apply(this, arguments); };
  // Pemicu adegan peta dimatikan; perintah dan pemicu cerita yang diuji memanggil X.trigger / Cerita.play.
  X.trigger = Cerita.trigger;
  Cerita.trigger = (ev, done) => setTimeout(() => done && done({ played: false }), 0);
  Cerita.checkQuestTriggers = (done) => setTimeout(() => done && done({ played: false }), 0);
  X.go = async (cfg) => {
    Tempur.stop(); Roaming.start(Object.assign({ openScreen: true, noCard: true }, cfg));
    const id = cfg.mapId || "floor_" + cfg.floor;
    await X.wait(() => { const s = Roaming.getState(); return s.active && !s.hold && s.mapId === id; }, "peta " + id);
    await X.sleep(80);
  };
  // Pasang peta seolah belum dibuat selama fn berjalan.
  X.without = async (ids, fn) => {
    const kept = ids.map((id) => [id, AeternaMaps[id]]);
    ids.forEach((id) => { delete AeternaMaps[id]; });
    try { return await fn(); } finally { kept.forEach(([id, m]) => { AeternaMaps[id] = m; }); }
  };
  X.look = () => JSON.stringify([Sistem.state, X.raw()]);
  X.vit = (s) => JSON.stringify([["sora", "toma"].map((k) => [k, s.roster[k].hp, s.roster[k].fp, s.roster[k].alive, s.roster[k].ailments]), s.inventory.pouch]);
  X.party = (mode, flag) => {
    Tempur.stop(); Sistem.newGame(mode || "STANDARD"); ["toma", "nata"].forEach((id) => Sistem.recruitCompanion(id));
    ["sora", "toma"].forEach((id) => { Sistem.state.roster[id].ailments = []; });
    if (flag) Sistem.setFlag("PERMADEATH_ANNOUNCED", true);
    Sistem.setActiveParty(["sora", "toma"], "DUNGEON");
  };
  X.fight = (extra) => {
    X.end = [];
    Tempur.start(Object.assign({ zone: 1, floor: 3, canFlee: true, enemies: [{ speciesId: "mon_z1_wolf", level: 3 }] }, extra || {}), (r, a) => X.end.push([r && r.outcome, !!(a && a.gameOver)]));
    T.manual(true);
  };
  X.spend = () => { // luka, FP terpakai, KO, racun, dan dua ramuan habis di tengah laga
    Sistem.consumePouchItem("potion"); Sistem.consumePouchItem("potion");
    const B = T.B, s = B.allies.find((a) => a.id === "sora"), t = B.allies.find((a) => a.id === "toma");
    s.hp = 21; s.fp = 1; if (t) t.hp = 7;
    Sistem.syncBattleVitals(B.allies.map((a) => ({ id: a.id, hp: a.hp, fp: a.fp })));
    Sistem.state.roster.sora.ailments = [{ type: "POISON", turns: 2 }];
  };
  X.win = () => { for (let i = 0; i < 12 && T.B.active && T.B.phase !== "ENDED" && !T.B.paused; i++) { T.B.actionSeq++; T.killEnemies(); } };
  X.lose = () => { T.B.allies.slice().forEach((a) => { if (a.alive) T.damage(a, 9999999); }); if (T.B.active && T.B.phase !== "ENDED") T.nextTurn(); };
  X.done = () => X.wait(() => { const w = document.getElementById("battle-result"); if (w) w.click(); return X.end.length; }, "hasil laga");
  X.btn = (id) => document.querySelector("#battle-actions #" + id);
  X.withdraw = async () => { await X.wait(() => X.btn("battle-withdraw"), "tombol Mundur"); X.btn("battle-withdraw").click(); (await X.wait(() => document.querySelector("#panel-confirm .btn.primary"), "tanya Mundur")).click(); };
  // Ketuk cerita sampai syarat terpenuhi.
  X.read = (f, what) => X.wait(() => { if (f()) return true; const c = document.querySelector("#story-choices button"); if (c) c.click(); else { const b = document.getElementById("story-notice") || document.getElementById("story-box"); if (b) b.click(); } return false; }, what, 30000);
}

// ------------------------------------------------------------------ 2. Save lama
async function partOldSaves(ev) {
  console.log("2. Save lama buatan a341f3e");
  for (const [name, code] of Object.entries(CODES)) {
    const raw = JSON.parse(Buffer.from(code.replace(/^AET3:/, ""), "base64").toString("utf8"));
    const base = raw.world.stress === 12 && raw.roster.toma.trust === 5 && raw.roster.nata.alive === false && raw.roster.nata.hp === 0;
    const want = JSON.parse(J(raw));
    delete want.world.stress;
    Object.values(want.roster).forEach((c) => { delete c.trust; });
    Object.assign(want.roster.nata, { alive: true, hp: 1 }); // D156: tidak ada gugur permanen
    const r = await ev(({ text, code }) => {
      const X = __x, out = {};
      Tempur.stop(); localStorage.setItem(X.KEY, text);
      out.summary = Sistem.getSaveSummary(); out.same = X.raw() === text;
      out.loaded = JSON.parse(JSON.stringify(Sistem.load())); out.err = Sistem.getLastLoadError(); out.untouched = X.raw() === text;
      Sistem.newGame("STANDARD");
      const res = Sistem.importCode(code); out.ok = res.ok; out.msg = res.message; out.imported = JSON.parse(JSON.stringify(Sistem.state));
      out.rest = Sistem.setLocation({ locationType: "TOWN" }) && Sistem.restAtTown().ok; out.nata = [Sistem.state.roster.nata.hp > 1, Sistem.state.roster.nata.alive];
      return out;
    }, { text: J(raw), code });
    const flat = (o, at, acc) => { Object.keys(o || {}).forEach((k) => { const v = o[k]; if (v && typeof v === "object" && Object.keys(v).length) flat(v, at + k + ".", acc); else acc[at + k] = J(v); }); return acc; };
    const diff = (s) => { const a = flat(want, "", {}), b = flat(s, "", {}); return [...new Set(Object.keys(a).concat(Object.keys(b)))].filter((k) => a[k] !== b[k] && k !== "meta.savedAt").map((k) => [k, a[k], b[k]]); };
    check(name + ": dimuat tanpa galat; hanya stress, trust, dan status gugur yang berubah", base && !r.err && !diff(r.loaded).length, [base, r.err, diff(r.loaded)]);
    check(name + ": ringkasan judul benar dan tidak menulis save; memuat juga tidak menulis", r.summary && r.summary.floor === raw.world.floor && r.summary.mode === raw.meta.mode && r.same && r.untouched, [r.summary, r.same, r.untouched]);
    check(name + ": kode cadangan lama bisa diimpor, isinya sama", r.ok && !diff(r.imported).length, [r.msg, diff(r.imported)]);
    check(name + ": Nata pulih di penginapan", r.rest && J(r.nata) === "[true,true]", [r.rest, r.nata]);
  }
}

// ------------------------------------------------------------------ 3. Mode Aeterna (D156)
async function partAeterna(ev) {
  console.log("3. Mode Aeterna sebelum dan sesudah PERMADEATH_ANNOUNCED");
  const r = await ev(async () => {
    const X = __x, T = X.T, st = () => Sistem.state, out = {};
    out.rule = [["STANDARD", 0], ["STANDARD", 1], ["IRONMAN", 0], ["IRONMAN", 1]].map(([m, f]) => { X.party(m, f); return Sistem.isSoraDeathFinal(); });

    const downSora = () => { T.damage(T.B.allies.find((a) => a.id === "sora"), 9999999); };
    // Sesudah flag: Sora HP 0, Toma masih hidup
    X.party("IRONMAN", true); X.fight(); const toma = T.B.allies.find((a) => a.id === "toma"); downSora(); out.tomaUp = toma.alive;
    if (T.B.active && T.B.phase !== "ENDED") T.nextTurn();
    await X.done(); out.final = [X.end[0], Sistem.state === null, X.raw()];

    // Rekan HP 0 = KO saja: laga jalan terus, bisa dibangkitkan, dan pulih di penginapan
    X.party("IRONMAN", true); X.fight();
    T.damage(T.B.allies.find((a) => a.id === "toma"), 9999999);
    out.koGoes = [T.B.active, T.B.phase !== "ENDED"];
    st().inventory.pouch.revive_item = 1; T.useItem("sora", "revive_item", "toma");
    const t = T.B.allies.find((a) => a.id === "toma"); out.revived = [t.alive, t.hp > 0, st().inventory.pouch.revive_item];
    T.damage(t, 9999999); X.win(); await X.done();
    out.ko = [X.end[0], st().roster.toma.hp, st().roster.toma.alive, st().roster.toma.recruited, X.saved().roster.toma.alive];
    Sistem.setLocation({ locationType: "TOWN" }); out.inn = [Sistem.restAtTown().ok, st().roster.toma.hp === st().roster.toma.maxHp];

    // Sebelum flag: persis seperti Mode Standar
    out.before = [];
    for (const m of ["STANDARD", "IRONMAN"]) {
      X.party(m, false); X.fight(); downSora(); const go = T.B.active && T.B.phase !== "ENDED";
      X.lose(); await X.withdraw(); await X.done();
      out.before.push([go, X.end[0], !!Sistem.state && ["sora", "toma", "nata"].map((k) => [st().roster[k].alive, st().roster[k].hp === Math.ceil(st().roster[k].maxHp / 2)]), !!X.raw()]);
    }
    return out;
  });
  check("isSoraDeathFinal: hanya Mode Aeterna sesudah flag", J(r.rule) === "[false,false,false,true]", r.rule);
  check("Sesudah flag: Sora HP 0 mengakhiri run walaupun Toma hidup; save dihapus", r.tomaUp && J(r.final) === '[["DEFEAT",true],true,null]', [r.tomaUp, r.final]);
  check("Sesudah flag: rekan HP 0 tidak mengakhiri laga dan bisa dibangkitkan", J(r.koGoes) === "[true,true]" && J(r.revived) === "[true,true,0]", [r.koGoes, r.revived]);
  check("Rekan KO sampai laga selesai: HP 0, tetap anggota, tidak gugur; pulih di penginapan", J(r.ko) === '[["WIN",false],0,true,true,true]' && J(r.inn) === "[true,true]", [r.ko, r.inn]);
  check("Sebelum flag: Mode Aeterna sama dengan Mode Standar (Sora tumbang, laga lanjut; Mundur memulihkan 50%)", J(r.before[0]) === J(r.before[1]) && r.before[0][0] === true && J(r.before[0].slice(1)) === '[["DEFEAT",false],[[true,true],[true,true],[true,true]],true]', r.before);
}

// ------------------------------------------------------------------ 4. Peta yang belum dibuat (D158)
async function partMaps(ev) {
  console.log("4. Peta yang belum dibuat");
  const r = await ev(async () => {
    const X = __x, out = { obj: [] }, TEXT = "Peta ini belum tersedia.";
    X.party(); Sistem.reachFloor(10);
    Object.values(AeternaMaps).forEach((m) => (m.objects || []).forEach((o) => { if (o.reqFlag && !/^!|^(TEST|SEEN_z1_f10)/.test(o.reqFlag)) Sistem.setFlag(o.reqFlag, true); }));
    out.zone2 = Sistem.hasFlag("ZONE2_OPEN");
    // [peta, objek, peta tujuan yang dilepas]
    const CASES = [["labyrinth_l10", "obj_stairs_10", []], ["floor_1", "obj_stairs_1", ["floor_2"]], ["floor_2", "obj_down_2", ["floor_1"]], ["floor_2", "obj_vgate_2", ["village_2"]],
      ["floor_3", "obj_mdgate_1", ["md_z1_1"]], ["floor_5", "obj_dgate_5", ["dungeon_l5"]], ["floor_9", "obj_stairs_9", ["labyrinth_l10"]], ["town_z1", "obj_tgate_1", ["floor_1"]],
      ["village_2", "obj_vexit_2", ["floor_2"]], ["village_9", "obj_room_hall", ["village_9_hall"]]];
    for (const [mapId, id, gone] of CASES) {
      const F = Number((mapId.match(/_(?:l)?(\d+)$/) || [])[1]) || 1;
      await X.go({ mapId, floor: mapId === "town_z1" ? 1 : F, zone: 1 });
      const o = Roaming.getMapInfo().objects.find((x) => x.id === id), def = AeternaMaps[mapId].objects.find((x) => x.id === id);
      out.obj.push(await X.without(gone, async () => {
        Sistem.save(); const a = X.look(), n = X.toasts.length, pos = JSON.stringify(Roaming.getPosition());
        Roaming._test.useObject(id); await X.sleep(350);
        const s = Roaming.getState(), modal = document.getElementById("modal-root");
        return { id, there: !!o, same: X.look() === a, map: s.mapId === mapId && JSON.stringify(Roaming.getPosition()) === pos, free: s.active && !s.hold && !s.paused, toast: X.toasts.slice(n), want: def && def.lockedText || TEXT, party: modal.hidden };
      }));
    }

    // Warp: hanya peta yang ada
    Sistem.state.world.warps = [1, 6, 11, 16];
    out.warp = [Sistem.getWarpList().map((w) => w.mapId), await X.without(["village_6"], () => Sistem.getWarpList().map((w) => w.mapId))];
    Sistem.state.world.warps = [1, 6];

    // goto dari naskah
    AeternaStory.ar4 = { pergi: [{ type: "narasi", text: "Uji" }, { type: "goto", screen: "ROAMING", roamingConfig: { floor: 12, zone: 2, mapType: "FLOOR" } }] };
    await X.go({ mapId: "floor_1", floor: 1, zone: 1 });
    const world = () => { const w = Object.assign({}, Sistem.state.world); return JSON.stringify([w.floor, w.highestFloor, w.zone, w.locationType, w.position, w.activeParty, w.warps, w.day]); };
    let a = world(), n = X.toasts.length, played = false;
    Cerita.play("ar4", "pergi", () => { played = true; });
    await X.read(() => played && !Cerita.isPlaying(), "goto"); await X.sleep(300);
    out.goto = { same: world() === a, map: Roaming.getState().mapId, screen: UI.getScreen(), free: !Roaming.getState().hold && !Roaming.getState().paused && Roaming.getState().active, toast: X.toasts.slice(n) };

    // Roaming.start langsung (panel TES) saat berada di peta
    a = X.look(); n = X.toasts.length; Roaming.start({ floor: 14, zone: 2, mapType: "FLOOR", openScreen: true }); await X.sleep(300);
    out.dev = { same: X.look() === a, map: Roaming.getState().mapId, free: !Roaming.getState().hold && !Roaming.getState().paused, toast: X.toasts.slice(n) };
    out.has = [Roaming.hasMap({ mapId: "town_z2" }), Roaming.hasMap({ floor: 11, mapType: "FLOOR" }), Roaming.hasMap({ floor: 6, mapType: "FLOOR" }), ["test_big", "test_96", "test_128", "test_160"].map((mapId) => Roaming.hasMap({ mapId }))];
    delete AeternaStory.ar4;
    return out;
  });
  const bad = r.obj.filter((o) => !(o.there && o.same && o.map && o.free && o.party && o.toast.length === 1 && o.toast[0] === o.want));
  check("obj_stairs_10 dengan ZONE2_OPEN menyala tetap terblokir dengan kalimatnya sendiri", r.zone2 && !bad.some((o) => o.id === "obj_stairs_10") && /Zona 2 belum terbuka/.test(r.obj[0].want), r.obj[0]);
  check("Tangga naik/turun, gerbang desa/kota/dungeon/mini dungeon, Labirin, dan pintu: terblokir, state, save, dan party tidak berubah (" + r.obj.length + " objek)", !bad.length, bad);
  check("Daftar warp hanya berisi peta yang ada", J(r.warp) === '[["town_z1","village_6"],["town_z1"]]', r.warp);
  check("goto ke peta yang belum ada: tetap di tempat, kendali kembali, lantai tidak dicatat", r.goto.same && r.goto.map === "floor_1" && r.goto.screen === "ROAMING" && r.goto.free && r.goto.toast.includes("Peta ini belum tersedia."), r.goto);
  check("Roaming.start ke peta yang belum ada: tetap di tempat, state dan save tidak berubah", r.dev.same && r.dev.map === "floor_1" && r.dev.free && J(r.dev.toast) === '["Peta ini belum tersedia."]', r.dev);
  check("Roaming.hasMap; peta uji berseed tetap ada", J(r.has) === "[false,false,true,[true,true,true,true]]", r.has);
}

// Lanjutkan dari layar judul dengan save yang menunjuk peta yang tidak ada.
async function partContinue(browser, base) {
  const old = (k) => Buffer.from(CODES[k].slice(5), "base64").toString("utf8");
  const at = (pos) => { const s = JSON.parse(old("STANDARD_Z1")); s.world.position = pos; return J(s); };
  const CASES = [["save Zona 2 tanpa posisi", old("IRONMAN_Z2")], ["posisi di floor_11", at({ mapId: "floor_11", col: 3, row: 3, dir: "UP" })], ["posisi di town_z2", at({ mapId: "town_z2", col: 3, row: 3, dir: "UP" })]];
  const out = await Promise.all(CASES.map(async ([name, text]) => {
    const errors = [], g = await TU5.openGame(browser, base, errors);
    await g.ev((t) => { localStorage.setItem("aeterna_pwa_save_v3", t); }, text);
    await g.reload();
    const spot = await g.ev(() => { const s = AeternaMaps.town_z1.spawns.default, p = Roaming.getPosition(); return [Roaming.getState().mapId, p.col === s.col && p.row === s.row, UI.getScreen(), !Roaming.getState().hold, __p.toasts.filter((t) => t === "Peta ini belum tersedia.").length, Sistem.state.world.coins]; });
    await g.close();
    return [name, spot, errors];
  }));
  check("Lanjutkan dengan save ke peta yang tidak ada: town_z1 titik default, tanpa galat", out.every(([, s, e]) => J(s.slice(0, 4)) === '["town_z1",true,"ROAMING",true]' && s[5] === 777 && !e.length), out);
}

// ------------------------------------------------------------------ 5. Perbaikan kecil (Bagian E)
async function partFixes(ev) {
  console.log("5. Flag, syarat save, dan save di tengah laga");
  const a = await ev(() => {
    const X = __x, out = {}, writes = [], set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === X.KEY) writes.push(JSON.parse(v)); return set.apply(this, arguments); };
    try {
      Tempur.stop(); Sistem.newGame("STANDARD"); writes.length = 0;
      Sistem.recruitCompanion("akane"); const ak = (s) => [s.roster.akane.recruited, !!s.roster.akane.equip.weapon, s.roster.akane.hp > 0, s.flags.AKANE_ACTIVE];
      out.akane = writes.map(ak);
      Sistem.setFlag("GUILD_ACCESS", true); Sistem.state.world.coins = 1000; Sistem.setLocation({ locationType: "TOWN" }); writes.length = 0;
      out.hire = Sistem.hireFieldService("PATHFINDER").ok; out.hired = writes.map((s) => [s.world.coins, s.flags.SERVICE_PATHFINDER_ACTIVE]);
      // Satu syarat save sah untuk ringkasan dan muat
      const good = JSON.parse(X.raw()), mk = (f) => { const s = JSON.parse(JSON.stringify(good)); f(s); return JSON.stringify(s); };
      const cases = ["{rusak", "null", "[]", "3", mk((s) => { delete s.world; }), mk((s) => { s.world = []; }), mk((s) => { delete s.roster; }), mk((s) => { delete s.roster.sora; }), mk((s) => { s.roster.sora = 5; }), mk((s) => { s.inventory = "x"; }), mk((s) => { s.inventory = null; }),
        mk((s) => { delete s.inventory; }), mk((s) => { delete s.meta; }), mk(() => {})];
      out.valid = cases.map((t) => { set.call(localStorage, X.KEY, t); writes.length = 0; const sum = Sistem.getSaveSummary(); const quiet = !writes.length && X.raw() === t; return [!!sum, !!Sistem.load(), quiet && X.raw() === t]; });
    } finally { Storage.prototype.setItem = set; }
    return out;
  });
  check("recruitCompanion(akane): setiap save yang tertulis sudah lengkap (gear, HP, dan AKANE_ACTIVE)", a.akane.length > 0 && a.akane.every((x) => J(x) === "[true,true,true,true]"), a.akane);
  check("hireFieldService: koin dan flag tertulis bersama", a.hire && a.hired.length > 0 && a.hired.every((x) => J(x) === "[880,true]"), [a.hire, a.hired]);
  check("getSaveSummary dan load menerima save yang sama; keduanya tidak menulis", a.valid.every(([x, y, q]) => x === y && q) && J(a.valid.map((x) => +x[0])) === "[0,0,0,0,0,0,0,0,0,0,0,1,1,1]", a.valid);

  const b = await ev(async () => {
    const X = __x, T = X.T, st = () => Sistem.state, out = {};
    let n = 0;
    // Tulis save lewat setFlag, lalu bandingkan isinya: [HP/FP/KO/status/pouch = sebelum laga, flag tercatat, memori = terpakai]
    const probe = (before) => { const f = "UJI_" + ++n, mem = X.vit(st()); Sistem.setFlag(f, true); const s = X.saved(); return [X.vit(s) === before, s.flags[f] === true, X.vit(st()) === mem && mem !== before]; };
    const after = () => { const f = "UJI_" + ++n; Sistem.setFlag(f, true); return X.vit(X.saved()) === X.vit(st()); };

    X.party(); let v0 = X.vit(st()); X.fight(); X.spend(); out.normal = probe(v0); X.win(); await X.done();
    out.win = [X.end[0][0], X.vit(X.saved()) === X.vit(st()), st().inventory.pouch.potion === X.saved().inventory.pouch.potion && st().inventory.pouch.potion < JSON.parse(v0)[1].potion, after()];

    // Bos L10: adegan babak 2 yang asli
    X.party(); st().world.floor = 10; v0 = X.vit(st()); let resumed = false;
    X.fight({ floor: 10, isBoss: true, canFlee: false, enemies: [{ bossId: "boss_l10", level: 10 }], onPhaseGate: (p, go) => X.trigger({ type: "BOSS_PHASE", bossId: "boss_l10", phase: p }, () => { resumed = true; go(); }) });
    X.spend(); T.B.actionSeq++; T.killEnemies(); await X.read(() => resumed, "adegan babak 2");
    const s = X.saved(); out.boss = [X.vit(s) === v0, s.flags.SEEN_z1_f10_boss_phase2 === true, Tempur.getState().active, st().inventory.pouch.potion < s.inventory.pouch.potion];
    Tempur.stop();

    // Kabur
    X.party(); v0 = X.vit(st()); X.fight(); X.spend(); out.flee = [probe(v0)]; st().inventory.pouch.smoke_bomb = 1; T.useItem("sora", "smoke_bomb"); await X.done(); out.flee.push(X.end[0][0], X.vit(X.saved()) === X.vit(st()), after());

    // Kalah: layar Ulangi/Mundur, Ulangi, lalu Mundur
    X.party(); v0 = X.vit(st()); X.fight(); X.spend(); X.lose(); await X.wait(() => X.btn("battle-retry"), "layar kalah"); out.retry = [probe(v0)];
    X.btn("battle-retry").click(); T.manual(true); await X.sleep(50); out.retry.push(X.vit(st()) === v0); X.spend(); out.retry.push(probe(v0)); X.lose(); await X.withdraw(); await X.done();
    out.withdraw = [X.end[0][0], X.vit(X.saved()) === X.vit(st()), st().roster.sora.hp === Math.ceil(st().roster.sora.maxHp / 2), after()];

    // Dihentikan, lalu laga berikutnya dan permainan baru: catatan lama tidak terbawa
    X.party(); X.fight(); X.spend(); Tempur.stop(); out.stop = [after()]; const v1 = X.vit(st()); X.fight(); Sistem.consumePouchItem("potion"); out.stop.push(probe(v1)); Tempur.stop();
    X.party(); X.fight(); X.spend(); Sistem.newGame("STANDARD"); out.fresh = [X.vit(X.saved()) === X.vit(st()), X.saved().inventory.pouch.potion, after()]; Tempur.stop(); out.fresh.push(after());

    // Tempur dari naskah
    AeternaStory.ar4 = { laga: [{ type: "narasi", text: "Uji" }, { type: "battle", encounter: { isBoss: false, canFlee: false, enemies: [{ speciesId: "mon_z1_wolf", level: 3 }] } }, { type: "narasi", text: "Selesai" }] };
    X.party(); await X.go({ mapId: "floor_1", floor: 1, zone: 1 }); v0 = X.vit(st()); let over = false; Cerita.play("ar4", "laga", () => { over = true; });
    await X.read(() => T.B.active, "laga naskah"); T.manual(true); X.spend(); out.story = [probe(v0)]; X.win();
    await X.wait(() => { const w = document.getElementById("battle-result"); if (w) w.click(); return !T.B.active; }, "laga naskah selesai"); await X.read(() => over, "naskah selesai");
    out.story.push(X.vit(X.saved()) === X.vit(st()), after()); delete AeternaStory.ar4;

    // Trap Zone dua gelombang: selama gelombang kedua save tetap = sebelum gelombang pertama
    X.party(); Sistem.setActiveParty(["sora", "toma"], "DUNGEON"); await X.go({ mapId: "md_z1_1", floor: 3, zone: 1, mapType: "MINI_DUNGEON" });
    const trap = AeternaMaps.md_z1_1.objects.find((o) => o.id === "obj_trap_md1_1"); v0 = X.vit(st()); const coins = st().world.coins;
    Roaming._test.useObject(trap.id, { stepped: true }); await X.wait(() => T.B.active, "gelombang 1"); T.manual(true); const first = T.B.sessionId; X.spend(); out.trap = [trap.waves.length, probe(v0)]; X.win();
    await X.wait(() => T.B.active && T.B.phase !== "ENDED" && T.B.sessionId !== first && T.B.enemies.length, "gelombang 2"); T.manual(true); Sistem.consumePouchItem("antidote"); out.trap.push(probe(v0), X.saved().world.coins === coins);
    X.win(); await X.wait(() => { const w = document.getElementById("battle-result"); if (w) w.click(); return !T.B.active; }, "jebakan selesai"); await X.sleep(200);
    out.trap.push(X.vit(X.saved()) === X.vit(st()), X.saved().world.coins > coins, after());
    return out;
  });
  const mid = "[true,true,true]";
  check("Laga biasa: save di tengah laga = HP, FP, KO, status, dan pouch sebelum laga; flag tercatat; memori tetap", J(b.normal) === mid, b.normal);
  check("Menang: save mengikuti keadaan sesudah laga (barang yang terpakai memang hilang)", J(b.win) === '["WIN",true,true,true]', b.win);
  check("Bos L10, adegan babak 2: barang tidak hilang dari save, SEEN tercatat", J(b.boss) === "[true,true,true,true]", b.boss);
  check("Kabur: selama laga seperti sebelum laga, sesudahnya seperti memori", J(b.flee) === "[" + mid + ',"FLEE",true,true]', b.flee);
  check("Ulangi: catatan laga pertama dipakai lagi", J(b.retry) === "[" + mid + ",true," + mid + "]", b.retry);
  check("Mundur: save = HP 50% dan pouch sesudah laga", J(b.withdraw) === '["DEFEAT",true,true,true]', b.withdraw);
  check("Laga dihentikan: catatan tidak terbawa ke laga berikutnya", J(b.stop) === "[true," + mid + "]", b.stop);
  check("Permainan baru sesudah (dan tanpa) laga dihentikan: save = permainan baru", J(b.fresh) === "[true,4,true,true]", b.fresh);
  check("Tempur dari naskah", J(b.story) === "[" + mid + ",true,true]", b.story);
  check("Trap Zone dua gelombang: sampai semua gelombang menang, save = sebelum gelombang pertama", J(b.trap) === "[2," + mid + "," + mid + ",true,true,true,true]", b.trap);
}

// ------------------------------------------------------------------ 6. Berkas yang diminta, judul sampai Lantai 2
async function part404(browser, base) {
  console.log("6. Permintaan berkas dari judul sampai Lantai 2");
  const errors = [], missing = [], g = await TU5.openGame(browser, base, errors);
  const watch = (r) => { if (r.status() >= 400) missing.push(r.url().replace(base, "")); };
  g.page.on("response", watch);
  await g.page.reload();
  await g.page.waitForFunction(() => window.Sistem && window.UI && window.AeternaStory && window.AeternaStory.arc1);
  await g.ev(TU5.installTools);
  await g.run(0, TU5.STEPS.findIndex((s) => s[0] === "tangga ke Lantai 2"));
  const map = await g.ev(async () => { await new Promise((ok) => setTimeout(ok, 1500)); return Roaming.getState().mapId; });
  check("Tidak ada permintaan 404 dari judul sampai Lantai 2", map === "floor_2" && !missing.length, [map, [...new Set(missing)]]);
  check("Tidak ada error atau warning konsol", !errors.length, errors.slice(0, 6));
  await g.close();
}

// ------------------------------------------------------------------ 7. Pengaman modul yang hilang
async function partGuard(browser, base) {
  console.log("7. Pengaman modul yang tidak termuat");
  const FILES = ["data_master", "peta_z1", "sistem", "cerita_arc1", "cerita_arc2", "cerita_engine", "roaming", "tempur", "audio"];
  const out = [];
  for (let i = 0; i < FILES.length; i += 3) {
    out.push(...await Promise.all(FILES.slice(i, i + 3).map(async (f) => {
      const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, serviceWorkers: "block" }), page = await ctx.newPage(), errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await ctx.route("**/js/" + f + ".js*", (r) => r.abort());
      await page.goto(base + "index.html"); await page.waitForTimeout(800);
      const s = await page.evaluate(() => ({ menu: [...document.querySelectorAll(".title-menu .btn")].filter((b) => b.offsetParent).length, text: document.getElementById("download-title").offsetParent ? document.getElementById("download-title").textContent : "", state: !!(window.Sistem && Sistem.state) }));
      await ctx.close();
      return [f, s.menu === 0 && s.text === "File game tercampur antar versi. Tutup app lalu buka lagi." && !s.state && !errors.length, s, errors];
    })));
  }
  check("Satu berkas hilang: permainan tidak dimulai, pesannya tampil, tanpa galat (" + FILES.length + " berkas)", out.every((x) => x[1]), out.filter((x) => !x[1]));
  const ctx = await browser.newContext({ serviceWorkers: "block" }), page = await ctx.newPage();
  await page.goto(base + "index.html"); await page.waitForTimeout(500);
  const s = await page.evaluate(() => { const o = [Sistem.state, UI.getScreen()]; Roaming.start({ floor: 1 }); Tempur.start({ enemies: [{ speciesId: "mon_z1_wolf", level: 1 }] }); UI.updateHUD(); Roaming.pause(); Roaming.resume(); return o.concat([UI.getScreen(), Tempur.getState().active, Roaming.getState().active, Sistem.save(), Sistem.applyBattleResult({ outcome: "WIN" }).ok]); });
  check("Belum ada permainan (Sistem.state null): semua modul aman", J(s) === '[null,"TITLE","TITLE",false,false,false,false]', s);
  await ctx.close();
}

(async () => {
  const on = (n) => PARTS.includes(String(n));
  if (on(1)) partSource();
  if (on(2) || on(3) || on(4) || on(5)) {
    const pool = await U.openPool(1), ev = (fn, a) => pool.run(fn, a === undefined ? null : a);
    try {
      await ev(tools);
      if (on(2)) await partOldSaves(ev);
      if (on(3)) await partAeterna(ev);
      if (on(4)) await partMaps(ev);
      if (on(5)) await partFixes(ev);
      const err = await pool.errors();
      check("Tanpa galat konsol", !err.length, err.slice(0, 5));
    } catch (e) { check("Uji berjalan sampai selesai", false, String(e.message).slice(0, 900)); }
    await pool.close();
  }
  if (on(4) || on(6) || on(7)) {
    const srv = await TU5.startServer(), base = "http://127.0.0.1:" + srv.address().port + "/", browser = await chromium.launch();
    try {
      if (on(4)) { console.log("4b. Lanjutkan"); await partContinue(browser, base); }
      if (on(6)) await part404(browser, base);
      if (on(7)) await partGuard(browser, base);
    } catch (e) { check("Uji berjalan sampai selesai", false, String(e.message).slice(0, 900)); }
    await browser.close(); srv.close();
  }
  const ok = results.filter(Boolean).length;
  console.log("\n" + ok + "/" + results.length + " lulus");
  process.exit(ok === results.length ? 0 : 1);
})();
