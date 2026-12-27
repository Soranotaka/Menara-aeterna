/* Uji otomatis PE-9a-1 (mesin peta lantai final): sambungan peta dan titik muncul, objek baru, kumpulan monster
 * per lantai, rahasia peta (P0 v3.11), NPC Desa Lantai 2, tombol TES, muat save lama.
 * Memakai peta tiruan yang hanya hidup di memori halaman; peta final PE-9a-2 dilepas dulu (P.unmap) dan diuji di
 * pe9a2_uji.js.
 * Jalankan dari akar repo:  node tests/pe9a1_uji.js   (Playwright + Chromium; Cerita dan Tempur ditiru)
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
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}

// Alat uji di halaman (window.__p).
function installTools() {
  const wait = (f, what) => new Promise((ok, no) => {
    const t0 = Date.now();
    const t = setInterval(() => {
      if (f()) { clearInterval(t); ok(); } else if (Date.now() - t0 > 12000) { clearInterval(t); no(new Error("lama: " + what)); }
    }, 15);
  });
  const P = window.__p = { wait, events: [], toasts: [], labels: [], encs: [], quest: [], outcome: "WIN", played: null };
  Cerita.trigger = (e, done) => { P.events.push(Object.assign({}, e)); setTimeout(() => done({ played: P.played === e.type }), 0); };
  Cerita.checkQuestTriggers = (done) => setTimeout(() => done({ played: false }), 0);
  Tempur.start = (enc, onFinish) => { P.encs.push(enc); const o = P.outcome; setTimeout(() => onFinish({ outcome: o, expTotal: 0, coinsTotal: 0, drops: [] }, null), 0); };
  const toast0 = UI.toast;
  UI.toast = (m, t) => { P.toasts.push(String(m)); toast0(m, t); };
  // Label barang di peta (P0 5.9f) menggantikan toast "Peti dibuka" dan "Tas penuh".
  const loot0 = UI.lootLabels, full0 = UI.bagFullLabel;
  UI.lootLabels = (list, o) => { P.labels.push(...list.map((l) => l.name)); loot0(list, o); };
  UI.bagFullLabel = () => { P.labels.push("Tas penuh"); full0(); };
  P.clear = () => { P.events.length = 0; P.toasts.length = 0; P.labels.length = 0; P.encs.length = 0; };
  // FIX-3: kotak quest ditutup seperti pemain mengetuk "Lanjut".
  setInterval(() => { const b = document.getElementById("btn-quest-ok"); if (b) b.click(); }, 50);
  // FIX-3: balon obrolan diketuk sampai tertutup; kembalikan baris "Nama: teks".
  P.balloon = async () => {
    const out = [];
    while (Roaming.getTalkBalloon()) {
      const b = Roaming.getTalkBalloon();
      out.push(b.name + ": " + b.text);
      await new Promise((r) => setTimeout(r, 270));
      document.getElementById("talk-layer").click();
    }
    return out;
  };
  P.free = () => wait(() => { const s = Roaming.getState(); return s.active && !s.hold && !s.paused; }, "kendali peta");
  P.at = () => { const p = Roaming.getPosition(); return p && [p.mapId, p.col, p.row].join("|"); };
  P.go = async (cfg) => { UI.switchScreen("ROAMING"); Roaming.start(cfg); await P.free(); };
  P.fresh = () => { UI.closeModal(); Sistem.newGame("STANDARD"); P.outcome = "WIN"; P.played = null; P.clear(); };
  P.obj = (id) => Roaming.getMapInfo().objects.find((o) => o.id === id);
  P.use = async (id, ctx) => { if (!Roaming._test.useObject(id, ctx)) throw new Error("objek tidak ada: " + id); await new Promise((r) => setTimeout(r, 40)); await P.free(); };
  P.still = async () => { await new Promise((r) => setTimeout(r, 60)); await wait(() => !Roaming.getRenderStats().player.moving, "berhenti"); };
  const CODE = { UP: "ArrowUp", DOWN: "ArrowDown", LEFT: "ArrowLeft", RIGHT: "ArrowRight" };
  P.press = (dir) => { window.dispatchEvent(new KeyboardEvent("keydown", { code: CODE[dir] })); window.dispatchEvent(new KeyboardEvent("keyup", { code: CODE[dir] })); };
  P.step = async (dir, n) => { for (let i = 0; i < (n || 1); i++) { P.press(dir); await P.still(); } };
  P.tap = (c, r) => {
    const cv = document.getElementById("roaming-canvas");
    const b = cv.getBoundingClientRect(), cam = Roaming.getRenderStats().camera, k = b.width / 720;
    cv.dispatchEvent(new PointerEvent("pointerdown", { clientX: b.left + ((c + 0.5) * 64 - cam.x) * k, clientY: b.top + ((r + 0.5) * 64 - cam.y) * k, bubbles: true, button: 0 }));
  };
  P.sheet = () => { const p = document.getElementById("panel-confirm"); return p && !p.hidden && !document.getElementById("modal-root").hidden ? p.querySelector("p").textContent : null; };
  P.answer = (label) => Array.from(document.querySelectorAll("#panel-confirm button")).find((b) => b.textContent === label).click();
  // Peta tiruan 16 x 16 rata, semua rumput. Titik muncul tiap nama di kolom berbeda agar mudah dibedakan.
  P.map = (id, mapType, floor, objects, more) => {
    AeternaMaps[id] = Object.assign({
      id, mapType, zone: Math.ceil(floor / 10), floor, name: id, w: 16, h: 16, danger: false, legend: "z1",
      tiles: Array(16).fill("g".repeat(16)), heights: Array(16).fill("0".repeat(16)), stairs: [], props: [], npcs: [], objects: objects || [],
      spawns: { default: { col: 1, row: 14 }, from_below: { col: 2, row: 14 }, from_above: { col: 3, row: 14 }, from_town: { col: 4, row: 14 },
        from_village: { col: 5, row: 14 }, from_dungeon: { col: 6, row: 14 }, from_floor: { col: 7, row: 14 } },
      bgm: "explore", light: "DAY"
    }, more || {});
  };
  P.unmap = () => Object.keys(AeternaMaps).filter((k) => !/^(test_|LEGEND)/.test(k)).forEach((k) => delete AeternaMaps[k]);
  P.flags = (o) => Object.keys(o).forEach((k) => Sistem.setFlag(k, o[k]));
  P.ins = (n) => { Sistem.state.roster.sora.stats.ins = n; };
}

(async () => {
  const srv = await startServer();
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await require("./bantu_uji_umum.js").kendaliKetuk(page);
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  await page.goto(base + "index.html");
  await page.waitForFunction(() => window.Sistem && window.Tempur && window.Roaming && window.AeternaData && window.UI);
  await page.evaluate(installTools);
  const ev = (fn, a) => page.evaluate(fn, a === undefined ? null : a);

  // ------------------------------------------------------------------ A
  console.log("A. Sambungan peta");
  const a0 = await ev(async () => {
    const P = __p, out = {};
    const type = () => { const s = Roaming.getState(); return s.engine + "|" + s.mapType + "|" + s.floor; };
    P.fresh(); P.unmap();
    await P.go({ mapId: "town_z1", spawn: "default" }); await P.use("obj_tgate_1"); out.town = type();
    await P.use("stairs_up"); out.f2 = type(); out.f2hi = Sistem.state.world.highestFloor;
    await P.go({ mapId: "village_2", spawn: "default" }); await P.use("obj_vexit_2"); out.vexit = type();
    await P.go({ mapType: "FLOOR", floor: 4, zone: 1 }); Sistem.state.world.partyContext = "DUNGEON"; await P.use("stairs_up"); out.f5 = type();
    await P.go({ mapType: "FLOOR", floor: 9, zone: 1 }); Sistem.state.world.partyContext = "DUNGEON"; await P.use("stairs_up"); out.f10 = type();
    return out;
  });
  check("Tanpa peta floor_: gerbang kota, tangga, dan pintu desa tetap memakai generator lama", a0.town === "LEGACY|FLOOR|1" && a0.f2 === "LEGACY|FLOOR|2" && a0.vexit === "LEGACY|FLOOR|2" && a0.f2hi === 2, a0);
  check("Tanpa peta floor_5: tangga Lantai 4 tetap ke Dungeon L5; Lantai 9 tetap ke Labirin", a0.f5 === "LEGACY|DUNGEON_L5|5" && a0.f10 === "LEGACY|LABYRINTH|10", a0);

  const a1 = await ev(async () => {
    const P = __p, out = {}, pos = () => { const p = Sistem.state.world.position; return p && [p.mapId, p.col, p.row].join("|"); };
    P.fresh();
    for (let f = 1; f <= 9; f++) {
      P.map("floor_" + f, "FLOOR", f, [{ id: "up", type: "STAIRS_NEXT", col: 8, row: 2 }, { id: "down", type: "STAIRS_DOWN", col: 9, row: 2 },
        { id: "vg", type: "VILLAGE_GATE", col: 10, row: 2 }]);
    }
    await P.go({ mapId: "town_z1", spawn: "default" }); await P.use("obj_tgate_1"); out.town = [P.at(), pos()];
    const reached = [], rf = Sistem.reachFloor;
    Sistem.reachFloor = (f) => { const r = rf(f); if (r.raised) reached.push(f); return r; };
    const cat = AeternaData.QUEST_CATALOG; cat.uji_lantai = { id: "uji_lantai", type: "SIDE", target: 1, title: "Uji", objective: { kind: "REACH_FLOOR", floor: 6 }, rewards: {}, autoComplete: false };
    Sistem.startQuest("uji_lantai"); out.quest = [Sistem.state.quests.active.find((x) => x.id === "uji_lantai").progress];
    for (let f = 1; f < 9; f++) await P.use("up"), (out.up = out.up || []).push(P.at() + (P.at() === pos() ? "" : " (posisi beda)"));
    Sistem.reachFloor = rf;
    out.reached = reached;
    out.quest.push(Sistem.state.quests.active.find((x) => x.id === "uji_lantai").progress); delete cat.uji_lantai;
    for (let f = 9; f > 1; f--) await P.use("down"), (out.down = out.down || []).push(P.at());
    await P.use("down"); out.toTown = Roaming.getState().mapId; const g = Roaming.getMapInfo().spawns.from_floor, p = Roaming.getPosition(); out.fromFloor = p.col === g.c && p.row === g.r;
    await P.go({ mapId: "floor_3", spawn: "default" }); await P.use("vg"); const v = Roaming.getMapInfo().spawns.from_village, vp = Roaming.getPosition();
    out.village = [Roaming.getState().mapId, vp.col === v.c && vp.row === v.r]; await P.use("obj_vexit_3"); out.vback = P.at();
    await P.go({ mapType: "DUNGEON_L5", floor: 5 }); await P.use("dungeon_exit"); out.dungeon = P.at();
    await P.go({ mapType: "MINI_DUNGEON", floor: 3, mapId: "md_z1_1" }); await P.use("dungeon_exit"); out.md = P.at();
    await P.go({ mapType: "FLOOR", floor: 7, zone: 1 }); out.implied = P.at();
    await P.go({ mapId: "floor_5" }); Sistem.setPlayerPosition({ mapType: "FLOOR", floor: 5, zone: 1, mapId: "floor_5", col: 9, row: 9, dir: "UP" });
    const rp = Sistem.getResumePoint(); await P.go({ floor: rp.floor, zone: rp.zone, mapType: rp.mapType, customMapId: rp.customMapId, spawn: rp.spawn }); out.resume = P.at();
    await P.go({ mapId: "floor_9" }); Sistem.state.world.partyContext = "DUNGEON"; await P.use("up"); out.lab = Roaming.getState().mapType;
    return out;
  });
  check("TOWN_GATE -> floor_1 titik from_town, posisi tersimpan", J(a1.town) === J(["floor_1|4|14", "floor_1|4|14"]), a1.town);
  check("Naik tangga -> floor_2 sampai floor_9 titik from_below (Lantai 5 = zona lantai floor_5), posisi tersimpan", J(a1.up) === J([2, 3, 4, 5, 6, 7, 8, 9].map((f) => "floor_" + f + "|2|14")), a1.up);
  check("FLOOR_REACHED sekali untuk tiap lantai baru, quest REACH_FLOOR L6 penuh", J(a1.reached) === "[2,3,4,5,6,7,8,9]" && J(a1.quest) === "[0,1]", a1);
  check("STAIRS_DOWN -> floor_<F-1> titik from_above; Lantai 1 -> town_z1 titik from_floor", J(a1.down) === J([8, 7, 6, 5, 4, 3, 2, 1].map((f) => "floor_" + f + "|3|14")) && a1.toTown === "town_z1" && a1.fromFloor, a1);
  check("VILLAGE_GATE -> village_3 titik from_village; VILLAGE_EXIT -> floor_3 titik from_village", J(a1.village) === J(["village_3", true]) && a1.vback === "floor_3|5|14", a1);
  check("Portal Dungeon L5 dan mini dungeon -> titik from_dungeon", a1.dungeon === "floor_5|6|14" && a1.md === "floor_3|6|14", a1);
  check("Tanpa mapId (goto naskah, panel Eksplorasi) dan Lanjutkan memakai peta floor_ yang ada", a1.implied === "floor_7|1|14" && a1.resume === "floor_5|9|9", a1);
  check("Tangga Lantai 9 tetap ke Labirin", a1.lab === "LABYRINTH", a1.lab);

  // ------------------------------------------------------------------ B
  console.log("B. Jenis objek dan isian");
  const b1 = await ev(async () => {
    const P = __p, out = {}, st = () => Sistem.state;
    P.fresh(); P.unmap();
    P.map("floor_3", "FLOOR", 3, [
      { id: "c1", type: "CHEST", col: 3, row: 12, loot: { coins: 70, exp: 10, items: [{ id: "potion", qty: 2 }], materials: [{ id: "mat_z1_e", qty: 1 }], gear: ["acc_z1_r_gema", "wea_z1_r_sword"] } },
      { id: "c2", type: "CHEST", col: 5, row: 12, rarity: "COMMON" },
      { id: "m1", type: "MATERIAL", col: 7, row: 12, materialId: "mat_z1_l", qty: 4 },
      { id: "m2", type: "MATERIAL", col: 9, row: 12, tier: "e" },
      { id: "md", type: "MD_GATE", col: 11, row: 12, mdId: "md_z1_1" },
      { id: "old", type: "MINI_DUNGEON_GATE", col: 13, row: 12, mdId: "md_z1_1" }
    ], { npcs: [{ id: "n1", col: 3, row: 9, name: "Warga", talk: ["Baris satu.", "Baris dua."] }, { id: "n2", col: 5, row: 9, name: "Lain", fallbackText: "Cadangan." }] });
    await P.go({ mapId: "floor_3" });
    st().inventory.bag.potion = 9; const c0 = st().world.coins;
    await P.use("c1"); out.full = [P.obj("c1").opened, P.labels.includes("Tas penuh"), st().world.coins - c0, Sistem.isObjectUsed("floor_3", "c1")];
    st().inventory.bag.potion = 0; P.clear(); await P.use("c1");
    out.loot = [P.obj("c1").opened, st().world.coins - c0, st().inventory.bag.potion, st().inventory.materials.mat_z1_e, st().inventory.gearBag.map((g) => g.baseId), Sistem.isObjectUsed("floor_3", "c1")];
    out.lootToast = P.labels.join(", ");
    const c1 = st().world.coins; await P.use("c2"); out.oldChest = [st().world.coins - c1, st().inventory.bag.potion];
    const m = Object.assign({}, st().inventory.materials); P.clear(); await P.use("m1");
    out.mat = [st().inventory.materials.mat_z1_l - m.mat_z1_l, P.obj("m1").visible, P.obj("m1").solid];
    await P.use("m2"); out.matOld = [st().inventory.materials.mat_z1_e - m.mat_z1_e, Object.keys(st().inventory.materials).filter((k) => /_\d+$/.test(k))];
    out.mdHidden = [P.obj("md"), P.obj("old")].map((o) => [o.visible, o.solid]);
    Sistem.devUnlockMiniDungeon("md_z1_1"); await P.go({ mapId: "floor_3" });
    out.mdShown = [P.obj("md"), P.obj("old")].map((o) => [o.visible, o.solid]);
    P.clear(); await P.use("md"); out.md = [Roaming.getState().mapId, st().world.activeParty.join(), P.events[0].type + ":" + P.events[0].objectId];
    await P.go({ mapId: "floor_3" }); await P.use("old"); out.old = Roaming.getState().mapId;
    // talk
    await P.go({ mapId: "floor_3", spawn: { col: 3, row: 10 } }); await P.step("UP"); P.clear(); document.getElementById("btn-roam-act").click(); await new Promise((r) => setTimeout(r, 60)); out.talk = await P.balloon(); await P.free();
    P.played = "TALK_NPC"; P.clear(); document.getElementById("btn-roam-act").click(); await new Promise((r) => setTimeout(r, 60)); out.talkScene = await P.balloon(); await P.free(); P.played = null;
    await P.go({ mapId: "floor_3", spawn: { col: 5, row: 10 } }); await P.step("UP"); P.clear(); document.getElementById("btn-roam-act").click(); await new Promise((r) => setTimeout(r, 60)); out.talkOld = await P.balloon(); await P.free();
    // STAIRS_DOWN di luar FLOOR
    P.map("labyrinth_l10", "LABYRINTH", 10, [{ id: "down", type: "STAIRS_DOWN", col: 9, row: 2 }]); await P.go({ mapId: "labyrinth_l10" }); await P.use("down"); out.downLab = Roaming.getState().mapId;
    return out;
  });
  check("CHEST loot, tas penuh: tetap tertutup, label \"Tas penuh\", tidak ada yang diambil", J(b1.full) === J([false, true, 0, false]), b1.full);
  check("CHEST loot: koin, barang, material, dan Jimat masuk; Rare biasa dibuang; tercatat terpakai", J(b1.loot) === J([true, 70, 2, 1, ["acc_z1_r_gema"], true]) && /Jimat Gema Sunyi/.test(b1.lootToast), b1);
  check("CHEST lama tanpa loot tetap seperti sebelumnya (45 koin + 1 potion)", J(b1.oldChest) === J([45, 3]), b1.oldChest);
  check("MATERIAL materialId + qty; titik habis hilang dan tidak solid", J(b1.mat) === J([4, false, false]), b1.mat);
  check("MATERIAL tanpa materialId di peta bertingkat: tingkat dari data, tidak ada ID salah", b1.matOld[0] === 1 && !b1.matOld[1].length, b1.matOld);
  check("MD_GATE dan MINI_DUNGEON_GATE belum terlihat: tidak tampil, tidak solid; terbuka: tampil, solid", J(b1.mdHidden) === "[[false,false],[false,false]]" && J(b1.mdShown) === "[[true,true],[true,true]]", b1);
  check("MD_GATE: OBJECT_USED, lalu masuk md_z1_1 solo; nama lama tetap jalan", J(b1.md) === J(["md_z1_1", "sora", "OBJECT_USED:md"]) && b1.old === "md_z1_1", b1);
  check("NPC talk tampil bila tanpa adegan, diam bila ada adegan; fallbackText lama tetap", J(b1.talk) === J(["Warga: Baris satu.", "Warga: Baris dua."]) && !b1.talkScene.length && J(b1.talkOld) === J(["Lain: Cadangan."]), b1);
  check("STAIRS_DOWN di luar zona lantai tidak memindahkan pemain", b1.downLab === "labyrinth_l10", b1.downLab);

  const b2 = await ev(async () => {
    const P = __p, out = {}, W = [[{ speciesId: "mon_z1_wolf", level: 1 }], [{ speciesId: "mon_z1_wolf", level: 1 }]];
    P.fresh(); P.unmap();
    P.map("floor_3", "FLOOR", 3, [
      { id: "t1", type: "TRAP", col: 3, row: 10, mode: "WAVE", visible: true, confirmText: "Yakin masuk?", waves: W },
      { id: "t2", type: "TRAP", col: 6, row: 10, mode: "WAVE", visible: true, waves: W }
    ], { spawns: { default: { col: 3, row: 11, dir: "UP" }, b: { col: 6, row: 11, dir: "UP" } } });
    await P.go({ mapId: "floor_3" }); P.clear();
    P.press("UP"); await P.wait(() => P.sheet(), "konfirmasi"); out.text = P.sheet(); out.paused = Roaming.getState().hold;
    P.answer("Batal"); await P.free(); await P.still(); out.no = [P.at(), P.events.length, P.encs.length, Sistem.isObjectUsed("floor_3", "t1")];
    P.press("UP"); await P.wait(() => P.sheet(), "konfirmasi"); UI.closeModal(); await P.free(); out.closed = [P.at(), P.events.length];
    P.press("UP"); await P.wait(() => P.sheet(), "konfirmasi"); P.answer("Lanjutkan"); await P.wait(() => P.encs.length === 2, "2 gelombang"); await P.free();
    out.yes = [P.at(), P.events.map((e) => e.type + ":" + e.objectId), Sistem.isObjectUsed("floor_3", "t1"), P.obj("t1").visible];
    await P.go({ mapId: "floor_3", spawn: "b" }); P.clear(); await P.step("UP"); await P.wait(() => P.encs.length === 2, "tanpa konfirmasi"); await P.free(); out.plain = [P.sheet(), P.at()];
    return out;
  });
  check("TRAP confirmText: UI.confirm tampil sebelum masuk sel, kendali ditahan", b2.text === "Yakin masuk?" && b2.paused, b2);
  check("Batal atau lembar ditutup: tetap di sel sebelumnya, tanpa event, jebakan masih aktif", J(b2.no) === J(["floor_3|3|11", 0, 0, false]) && J(b2.closed) === J(["floor_3|3|11", 0]), b2);
  check("Ya: melangkah, OBJECT_USED sekali, dua gelombang, tercatat selesai", J(b2.yes) === J(["floor_3|3|10", ["OBJECT_USED:t1"], true, false]), b2.yes);
  check("TRAP visible tanpa confirmText: langsung terpicu seperti sebelumnya", J(b2.plain) === J([null, "floor_3|6|10"]), b2.plain);

  // ------------------------------------------------------------------ C
  console.log("C. Kumpulan monster per lantai");
  const c1 = await ev(async () => {
    const P = __p, out = {}; P.fresh(); P.unmap();
    const sample = () => { const sp = {}, lv = {}; let elite = 0, n = 0; for (let i = 0; i < 600; i++) Roaming._test.buildEncounter().enemies.forEach((e) => { n++; sp[e.speciesId] = 1; if (e.tier === "ELITE") elite++; lv[(e.tier || "MOB") + e.level] = 1; }); return { sp: Object.keys(sp).sort().join(), elite: elite > 0, lv: Object.keys(lv).sort().join() }; };
    for (const f of [1, 2, 3, 7]) { await P.go({ mapType: "FLOOR", floor: f, zone: 1 }); out["l" + f] = sample(); }
    P.map("floor_1", "FLOOR", 1, []); await P.go({ mapId: "floor_1" }); out.t1 = sample(); P.unmap();
    await P.go({ mapType: "MINI_DUNGEON", floor: 3, mapId: "md_z1_1" }); out.md = sample();
    await P.go({ mapType: "MINI_DUNGEON", floor: 7, mapId: "md_z1_2" }); out.md2 = sample();
    return out;
  });
  const ALL = "mon_z1_raider,mon_z1_sentinel,mon_z1_slime,mon_z1_wolf";
  check("Lantai 1 (peta lama dan bertingkat): hanya serigala, tanpa ELITE, level 1", [c1.l1, c1.t1].every((x) => x.sp === "mon_z1_wolf" && !x.elite && x.lv === "MOB1"), c1);
  check("Lantai 2: serigala, penjarah, lendir; ELITE ada (level +1)", c1.l2.sp === "mon_z1_raider,mon_z1_slime,mon_z1_wolf" && c1.l2.elite && c1.l2.lv === "ELITE3,MOB2", c1.l2);
  check("Lantai 3 ke atas dan mini dungeon tanpa aturan sendiri (md_z1_2): keempat spesies", c1.l3.sp === ALL && c1.l7.sp === ALL && c1.md2.sp === ALL && c1.l3.elite, c1);
  check("md_z1_1 (PE-9a-2): hanya serigala dan penjarah, ELITE ada", c1.md.sp === "mon_z1_raider,mon_z1_wolf" && c1.md.elite, c1.md);

  // ------------------------------------------------------------------ D
  console.log("D. Rahasia peta");
  const d1 = await ev(() => {
    const P = __p, S = Sistem, out = {}, st = () => S.state, D = AeternaData; P.fresh();
    out.ver = st().meta.version; out.fresh = J(st().world.revealedObjects);
    function J(x) { return JSON.stringify(x); }
    // Save lama tanpa field baru.
    const KEY = Object.keys(localStorage).find((k) => /save/.test(k)); S.save();
    const raw = JSON.parse(localStorage.getItem(KEY)); raw.meta.version = "3.10"; delete raw.world.revealedObjects; raw.world.coins = 4321; raw.world.clearedDungeons = ["md_z1_1"]; raw.roster.sora.sp = 7;
    localStorage.setItem(KEY, JSON.stringify(raw)); S.load(); out.old = [st().meta.version, J(st().world.revealedObjects), st().world.coins, st().roster.sora.sp];
    S.markDungeonCleared("md_z1_1"); out.oldSp = st().roster.sora.sp;
    st().world.revealedObjects = ["floor_3:t9"]; S.save(); S.load(); out.keep = J(st().world.revealedObjects);
    const code = S.exportCode(); out.imp = S.importCode(code).ok && J(st().world.revealedObjects);
    const md = D.MINI_DUNGEONS; out.md = [md.md_z1_1, md.md_z1_2].map((m) => [m.name, m.access, m.questId, m.bonusSp, m.insightReq, "miniBossName" in m, D.MONSTER_SPECIES[m.bossSpeciesId].name]);
    // Terlihat
    P.fresh(); P.ins(50);
    out.vis0 = ["md_z1_1", "md_z1_2", "md_z2_1", "zzz"].map((id) => S.isMiniDungeonVisible(id));
    st().quests.active.push({ id: "sq_z1_f3_lair", type: "SIDE", progress: 0, target: 1 }); out.visQ = S.isMiniDungeonVisible("md_z1_1");
    st().quests.active = []; st().quests.completed = ["sq_z1_f3_lair"]; out.visQc = S.isMiniDungeonVisible("md_z1_1"); st().quests.completed = [];
    st().world.clearedDungeons = ["md_z1_2"]; out.visC = S.isMiniDungeonVisible("md_z1_2"); st().world.clearedDungeons = [];
    // canReveal
    const t = (r) => ({ mapId: "floor_3", objectId: "t", insightReq: r });
    P.ins(13); const snap = J(st()); out.can13 = [S.canReveal({ mdId: "md_z1_2" }), S.canReveal(t(14)), S.canReveal(t(13)), S.canReveal({ mapId: "floor_3", objectId: "t" }), S.canReveal({ mdId: "md_z1_1" }), S.canReveal(null)];
    out.reject = [S.revealHidden({ mdId: "md_z1_2" }).ok, S.revealHidden({ mdId: "md_z1_1" }).ok, S.revealHidden(t(99)).ok]; out.pure = J(st()) === snap;
    P.ins(14); out.can14 = [S.canReveal({ mdId: "md_z1_2" }), S.canReveal({ mdId: "md_z2_1" }), S.canReveal({ mdId: "md_z3_2" })];
    out.rev = [S.revealHidden({ mdId: "md_z1_2" }), S.revealHidden({ mdId: "md_z1_2" }), S.revealHidden(t(5)), S.revealHidden(t(5))].map((r) => [r.ok, !!r.already]);
    P.ins(1); S.save(); S.load(); out.after = [J(st().world.unlockedMiniDungeons), J(st().world.revealedObjects), S.isMiniDungeonVisible("md_z1_2"), S.isObjectRevealed("floor_3", "t"), S.isObjectRevealed("floor_3", "x"), S.canReveal({ mdId: "md_z1_2" }), S.canReveal(t(0))];
    // SP dan event
    P.fresh(); const cat = D.QUEST_CATALOG; cat.uji_md = { id: "uji_md", type: "SIDE", target: 1, title: "Uji", objective: { kind: "CLEAR", mdId: "md_z1_2" }, rewards: {} }; S.startQuest("uji_md");
    const sp = () => st().roster.sora.sp, s0 = sp(); out.sp = [];
    S.markDungeonCleared("md_z1_1"); out.sp.push(sp() - s0); S.markDungeonCleared("md_z1_1"); out.sp.push(sp() - s0);
    S.applyBattleResult({ outcome: "WIN", expTotal: 0, coinsTotal: 0, drops: [], bossClearedId: "md_z1_2" }); out.sp.push(sp() - s0); S.markDungeonCleared("md_z1_2"); out.sp.push(sp() - s0);
    S.markDungeonCleared("eboss_lain"); S.markDungeonCleared("md_z2_1"); out.sp.push(sp() - s0); out.quest = st().quests.active.find((q) => q.id === "uji_md").progress; delete cat.uji_md;
    // Gear bernama
    P.fresh(); const before = S.getDerivedStats("sora"); out.gear = [];
    for (let i = 0; i < 5; i++) S.grantLoot({ gear: ["acc_z1_r_gema"] }, "CHEST"); S.grantLoot({ gear: ["acc_z1_r_acc"] }, "CHEST"); S.grantLoot({ gear: ["wpn_z1_c_sword"] }, "CHEST");
    out.gear = st().inventory.gearBag.map((g) => [g.baseId, g.name, g.grade, J(g.uniqueEffect)].join("|")); out.uids = new Set(st().inventory.gearBag.map((g) => g.uid)).size;
    const g = st().inventory.gearBag[0]; S.equipGear("sora", g.uid); const gs = S.getGearStats(g), af = S.getDerivedStats("sora");
    out.stat = [af.spd - before.spd - gs.spd, gs.uniqueEffects.map((u) => J(u.mod)), af.startFpBonus];
    out.fx = J(D.SKILLS.sora_lantern); return out;
  });
  check("meta.version 3.12, revealedObjects [] di permainan baru", d1.ver === "3.12" && d1.fresh === "[]", d1);
  check("Save 3.10 dimuat: revealedObjects [], data utuh; mini dungeon yang sudah selesai tidak memberi SP lagi", J(d1.old) === J(["3.12", "[]", 4321, 7]) && d1.oldSp === 7, d1);
  check("revealedObjects tahan simpan, muat, ekspor, impor", d1.keep === "[\"floor_3:t9\"]" && d1.imp === "[\"floor_3:t9\"]", d1);
  check("Data md_z1_1 (QUEST) dan md_z1_2 (HIDDEN, syarat 14); nama mini bos dari spesies, tanpa miniBossName (PE-9b)", J(d1.md) === J([["Sarang Penjarah Reruntuhan", "QUEST", "sq_z1_f3_lair", 1, null, false, "Kepala Penjarah"], ["Ruang Bawah Tanah Suaka", "HIDDEN", null, 2, 14, false, "Penjaga Batu Lonceng"]]), d1.md);
  check("isMiniDungeonVisible: Insight tinggi saja tidak cukup; quest aktif/selesai atau sudah ditaklukkan = terlihat", J(d1.vis0) === "[false,false,false,false]" && d1.visQ && d1.visQc && d1.visC, d1);
  check("canReveal: batas Insight tepat, tanpa insightReq selalu false, QUEST false; Zona 2 kosong = HIDDEN", J(d1.can13) === "[false,false,true,false,false,false]" && J(d1.can14) === "[true,true,false]", d1);
  check("revealHidden ditolak bila canReveal false, tanpa mengubah state", J(d1.reject) === "[false,false,false]" && d1.pure, d1);
  check("revealHidden dicatat sekali, aman diulang, tetap tampil walau Insight turun dan save dimuat ulang", J(d1.rev) === "[[true,false],[true,true],[true,false],[true,true]]" && J(d1.after) === J(["[\"md_z1_2\"]", "[\"floor_3:t\"]", true, true, false, false, false]), d1);
  check("bonusSp +1 dan +2 tepat sekali (kedua jalur clear); dungeon tanpa bonusSp 0", J(d1.sp) === "[1,1,3,3,3]", d1.sp);
  check("BOSS_CLEARED dari hasil tempur membawa mdId (quest CLEAR mdId penuh)", d1.quest === 1, d1.quest);
  check("Jimat Gema Sunyi: nama dan efek tetap, uid beda; Rare biasa dari peti dibuang; starter tetap", d1.gear.length === 6 && d1.gear.slice(0, 5).every((x) => x === "acc_z1_r_gema|Jimat Gema Sunyi|RARE|[\"ue_acc_spd\",\"ue_acc_fp\"]") && /^wpn_z1_c_sword/.test(d1.gear[5]) && d1.uids === 6, d1.gear);
  check("Efek Jimat terpasang: SPD +8 dan FP awal +2", d1.stat[0] === 8 && J(d1.stat[1]) === J(["{\"spd\":8}", "{\"startFpBonus\":2}"]), d1.stat);

  const d2 = await ev(async () => {
    const P = __p, out = {}, W = [[{ speciesId: "mon_z1_wolf", level: 1 }]], MSG = "Ada yang ganjil di sekitar sini.";
    const n = () => P.toasts.filter((t) => t === MSG).length;
    P.fresh(); P.unmap();
    // Baris 14: gerbang HIDDEN di (12,14), sejak v3.13-68 tertutup batu dan tidak muncul sendiri. Baris 8: jebakan. Baris 2: jebakan HP.
    P.map("floor_7", "FLOOR", 7, [
      { id: "gate", type: "MD_GATE", col: 12, row: 14, mdId: "md_z1_2" },
      { id: "tw", type: "TRAP", col: 12, row: 8, mode: "WAVE", insightReq: 10, waves: W },
      { id: "th", type: "TRAP", col: 12, row: 2, mode: "HP", damage: 5, insightReq: 10 },
      { id: "tx", type: "TRAP", col: 3, row: 2, mode: "HP", damage: 5 }
    ], { spawns: { default: { col: 5, row: 14, dir: "RIGHT" }, w: { col: 5, row: 8, dir: "RIGHT" }, near: { col: 11, row: 8, dir: "RIGHT" }, h: { col: 11, row: 2, dir: "RIGHT" }, x: { col: 4, row: 2, dir: "LEFT" } } });
    P.ins(30); await P.go({ mapId: "floor_7" }); await P.step("RIGHT", 5); out.gate = [P.at(), P.obj("gate").state.cover, P.obj("gate").solid, n(), Sistem.state.world.unlockedMiniDungeons.length];
    await P.go({ mapId: "floor_7", spawn: "w" }); out.far = [P.obj("tw").state.revealed, n()];
    await P.step("RIGHT"); out.six = [P.obj("tw").state.revealed, n()];
    await P.step("RIGHT"); out.five = [P.at(), P.obj("tw").state.revealed, n(), Sistem.state.world.revealedObjects.join()];
    await P.step("RIGHT"); await P.go({ mapId: "floor_7", spawn: { col: 10, row: 8 } }); out.once = n();
    // Insight kurang, lalu naik saat panel terbuka: ditemukan saat kendali kembali.
    P.fresh(); P.ins(5); await P.go({ mapId: "floor_7", spawn: { col: 10, row: 8 } }); out.low = [P.obj("tw").state.revealed, n()];
    UI.openPanel("skills"); P.ins(14); UI.closeModal(); await P.free(); out.panel = [P.obj("tw").state.revealed, n()];
    // Jebakan belum ditemukan: langsung terpicu tanpa peringatan.
    P.fresh(); P.ins(5); await P.go({ mapId: "floor_7", spawn: "near" }); P.clear(); await P.step("RIGHT"); await P.wait(() => P.encs.length === 1, "langsung"); await P.free();
    out.blind = [P.sheet(), P.at(), Sistem.isObjectUsed("floor_7", "tw"), P.obj("tw").state.revealed];
    // Sudah ditemukan: konfirmasi WAVE, HP langsung.
    P.fresh(); P.ins(10); await P.go({ mapId: "floor_7", spawn: "near" }); out.shown = [P.obj("tw").state.revealed, n(), Sistem.state.world.revealedObjects.join()];
    P.clear(); P.press("RIGHT"); await P.wait(() => P.sheet(), "konfirmasi"); out.text = P.sheet(); P.answer("Batal"); await P.free(); out.no = [P.at(), P.events.length];
    P.press("RIGHT"); await P.wait(() => P.sheet(), "konfirmasi"); P.answer("Lanjutkan"); await P.wait(() => P.encs.length === 1, "gelombang"); await P.free(); out.yes = [P.at(), Sistem.isObjectUsed("floor_7", "tw")];
    await P.go({ mapId: "floor_7", spawn: "h" }); out.hpShown = P.obj("th").state.revealed; const hp = Sistem.state.roster.sora.hp; await P.step("RIGHT"); await P.free(); out.hp = [P.sheet(), hp - Sistem.state.roster.sora.hp, Sistem.isObjectUsed("floor_7", "th")];
    P.ins(99); await P.go({ mapId: "floor_7", spawn: "x" }); out.noReq = P.obj("tx").state.revealed;
    // Ketuk: memutar bila tampil, lewat bila belum ditemukan, masuk bila selnya sendiri yang diketuk.
    const walk = async (c, r) => { const cells = []; P.tap(c, r); await new Promise((ok) => setTimeout(ok, 60)); for (let i = 0; i < 400; i++) { const a = P.at(); if (cells[cells.length - 1] !== a) cells.push(a); if (P.sheet() || a === "floor_7|" + c + "|" + r) break; await new Promise((ok) => setTimeout(ok, 10)); } return cells; };
    P.fresh(); P.ins(10); await P.go({ mapId: "floor_7", spawn: { col: 10, row: 8 } }); out.tap = await walk(14, 8); out.tapEnc = P.encs.length; await P.still();
    await walk(12, 8); out.tapOn = P.sheet() !== null; UI.closeModal(); await P.free();
    P.fresh(); P.ins(5); await P.go({ mapId: "floor_7", spawn: { col: 10, row: 8 } }); P.clear(); P.tap(14, 8); await P.wait(() => P.encs.length === 1, "jebakan tersembunyi dilewati"); await P.free(); out.tapHidden = P.at();
    // showFlag: rahasia yang belum ada di peta tidak ditemukan.
    P.fresh(); P.ins(30); AeternaMaps.floor_7.objects[1].showFlag = "UJI_ADA"; await P.go({ mapId: "floor_7", spawn: { col: 10, row: 8 } }); out.flag = [n(), Sistem.state.world.revealedObjects.length];
    // Mesin lama Lantai 7: gerbang md_z1_2 juga tertutup batu; dekat saja tidak cukup, harus diperiksa.
    const legacy = async (ins) => { P.unmap(); P.fresh(); P.ins(ins); await P.go({ mapType: "FLOOR", floor: 7, zone: 1 }); const g = P.obj("gate_md"); await P.go({ mapType: "FLOOR", floor: 7, zone: 1, spawn: { col: g.c, row: g.r + 1 } });
      const r = [P.obj("gate_md").state.cover, n()]; Roaming._test.useObject("gate_md"); await new Promise((ok) => setTimeout(ok, 40)); r.push((await P.balloon()).length); await P.free(); r.push(P.obj("gate_md").state.cover); return r; };
    out.leg13 = await legacy(13); out.leg14 = await legacy(14); await P.use("gate_md"); out.legIn = Roaming.getState().mapId;
    await P.go({ mapType: "FLOOR", floor: 3, zone: 1 }); out.leg3 = P.obj("gate_md").visible;
    return out;
  });
  check("MD_GATE HIDDEN: tidak muncul sendiri walau Insight tinggi dan tepat di depannya, tanpa toast, tetap batu solid", J(d2.gate) === J(["floor_7|10|14", true, true, 0, 0]), d2.gate);
  check("Jebakan ber-insightReq: 6-7 sel belum, tepat 5 sel ditemukan sesudah satu langkah, satu toast", J(d2.far) === "[false,0]" && J(d2.six) === "[false,0]" && J(d2.five) === J(["floor_7|7|8", true, 1, "floor_7:tw"]) && d2.once === 1, d2);
  check("Insight naik saat panel terbuka: ditemukan ketika kendali kembali", J(d2.low) === "[false,0]" && J(d2.panel) === "[true,1]", d2);
  check("Jebakan belum ditemukan: langsung terpicu tanpa peringatan, dicatat di usedObjects", J(d2.blind) === J([null, "floor_7|12|8", true, false]), d2.blind);
  check("Jebakan ditemukan: tercatat di revealedObjects; WAVE konfirmasi dengan teks baku; Batal tanpa event", J(d2.shown) === J([true, 1, "floor_7:tw"]) && d2.text === "Kepungan monster menunggu di sini: beberapa gelombang berturut-turut, tanpa bisa kabur. Lanjutkan?" && J(d2.no) === J(["floor_7|11|8", 0]) && J(d2.yes) === J(["floor_7|12|8", true]), d2);
  check("Jebakan HP yang sudah ditemukan langsung terpicu; tanpa insightReq tidak pernah ditemukan", d2.hpShown && J(d2.hp) === "[null,5,true]" && !d2.noReq, d2);
  check("Ketuk untuk jalan: memutari jebakan yang tampil, kecuali selnya yang diketuk", d2.tapEnc === 0 && !d2.tap.includes("floor_7|12|8") && d2.tap[d2.tap.length - 1] === "floor_7|14|8" && d2.tapOn, d2);
  check("Ketuk untuk jalan tidak membocorkan jebakan yang belum ditemukan", d2.tapHidden === "floor_7|12|8", d2.tapHidden);
  check("Rahasia yang tertutup showFlag tidak ditemukan", J(d2.flag) === "[0,0]", d2.flag);
  check("Mesin lama: gerbang Lantai 7 tertutup batu, terbuka hanya bila diperiksa dengan Insight 14; gerbang Lantai 3 tertutup sampai questnya ada", J(d2.leg13) === "[true,0,1,true]" && J(d2.leg14) === "[true,0,1,false]" && d2.legIn === "md_z1_2" && !d2.leg3, d2);

  const src = ["data_master", "sistem", "roaming", "ui", "cerita_engine", "peta_z1"].map((f) => fs.readFileSync(path.join(ROOT, "js", f + ".js"), "utf8")).join("\n");
  check("Teks lama soal Insight dan rahasia serta detectNearSecret sudah hilang", !/Insight tinggi (mendeteksi|membantumu)|Rahasia Terdeteksi|detectNearSecret/.test(src));

  // ------------------------------------------------------------------ E
  console.log("E. Desa Lantai 2");
  const e1 = await ev(async () => {
    const P = __p, out = {}, ids = ["npc_player_f2_1", "npc_player_f2_2"]; P.fresh(); P.unmap();
    const vis = async (m) => { await P.go({ mapId: m || "village_2" }); return ids.map((i) => { const o = P.obj(i); return o ? o.visible : null; }); };
    out.before = await vis(); const cell = Roaming.getMapInfo().objects.filter((o) => ids.includes(o.id)).map((o) => [o.c, o.r]), w = Roaming.getMapInfo().walkable;
    out.near = Math.abs(cell[0][0] - cell[1][0]) + Math.abs(cell[0][1] - cell[1][1]); out.open = cell.every(([c, r]) => w[r][c] === ".");
    const talk = async (i) => { await P.go({ mapId: "village_2", spawn: { col: cell[i][0], row: cell[i][1] } }); await P.wait(() => !document.getElementById("btn-roam-act").disabled, "tombol"); P.clear(); document.getElementById("btn-roam-act").click(); await new Promise((r) => setTimeout(r, 60)); const lines = await P.balloon(); await P.free(); return [P.events.filter((e) => e.type === "TALK_NPC").map((e) => e.npcId).join(), lines[0]]; };
    await P.go({ mapId: "village_2", spawn: { col: cell[0][0], row: cell[0][1] } }); await new Promise((r) => setTimeout(r, 80)); const lbl = document.getElementById("btn-roam-act").textContent; out.hiddenTalk = /Pemain/.test(lbl);
    Sistem.setFlag("SEEN_z1_f2_village_night", true); out.night = await vis(); out.t = [await talk(0), await talk(1)];
    Sistem.setFlag("SEEN_z1_f2_day2_players", true); out.day2 = await vis(); out.v3 = await vis("village_3");
    return out;
  });
  check("Dua pemain: hilang sebelum malam, muncul sesudah SEEN_z1_f2_village_night, hilang lagi sesudah SEEN_z1_f2_day2_players", J(e1.before) === "[false,false]" && J(e1.night) === "[true,true]" && J(e1.day2) === "[false,false]" && J(e1.v3) === "[null,null]", e1);
  check("Berdiri berdekatan di area terbuka; saat tersembunyi tidak bisa diajak bicara", e1.near <= 2 && e1.open && !e1.hiddenTalk, e1);
  check("TALK_NPC lalu baris bicara masing-masing", J(e1.t) === J([["npc_player_f2_1", "Pemain Bertombak: Bukit gersang ini ternyata lebih melelahkan dari bayanganku, aku mau istirahat sebentar."], ["npc_player_f2_2", "Pemain Berpedang: Kalau sudah sampai desa ini, rasanya lega sekali bisa duduk tanpa khawatir ada monster."]]), e1.t);

  // ------------------------------------------------------------------ F, G
  console.log("F-G. Tombol TES dan peta uji test_obj");
  await ev(() => { __p.fresh(); });
  // Panel TES digambar saat tombolnya ditekan; tombol dicari dari teksnya.
  const dev = async (label) => { await ev(() => { document.getElementById("dev-panel").hidden = true; const t = document.querySelector("[data-dev-toggle], #dev-toggle, #btn-dev"); if (t) t.click(); }); return ev((l) => { const b = Array.from(document.querySelectorAll("#dev-panel button")).find((x) => x.textContent === l); if (!b) return false; b.click(); return true; }, label); };
  const f0 = [await dev("Nyalakan flag cerita"), await dev("Buka gerbang md_z1_1 (khusus tes)"), await dev("Sora Insight +10 (khusus tes)")];
  const f1 = await ev(() => ({
    flags: ["SEEN_z1_f1_plains_adapt", "SEEN_z1_f1_plains_rescue", "SEEN_z1_f2_village_night", "F2_PASS_CLEARED", "F3_PATH_CLEARED", "F4_GATE_CLEARED", "L5_GATEKEEPER_CLEARED", "L5_BOSS_CLEARED"].every((k) => Sistem.hasFlag(k)),
    md: Sistem.isMiniDungeonVisible("md_z1_1"), ins: Sistem.state.roster.sora.stats.ins }));
  check("Tiga tombol TES ada dan bekerja", f0.every(Boolean) && f1.flags && f1.md && f1.ins === 15, [f0, f1]);

  const g1 = await ev(async () => {
    const P = __p, out = {}; P.fresh();
    out.reach = Roaming.checkReachability("test_obj").ok;
    await P.go({ mapId: "test_obj", spawn: "default" }); out.md0 = P.obj("md_test_obj").visible;
    for (const id of ["down_test_obj", "village_test_obj", "chest_test_obj_loot", "mat_test_obj"]) await P.use(id);
    out.map = Roaming.getState().mapId; const inv = Sistem.state.inventory; out.got = [inv.gearBag.map((x) => x.baseId).join(), inv.materials.mat_z1_u, inv.materials.mat_z1_e];
    P.ins(12); await P.go({ mapId: "test_obj", spawn: { col: 17, row: 17 } }); out.rev = [P.obj("trap_test_obj_hidden").state.revealed, Sistem.state.world.revealedObjects.length];
    Sistem.devUnlockMiniDungeon("md_z1_1"); await P.go({ mapId: "test_obj" }); await P.use("md_test_obj"); out.in = [Roaming.getState().mapId, Roaming.getState().floor];
    out.clean = Sistem.state.world.revealedObjects.length + Sistem.state.world.usedObjects.filter((k) => /^test_/.test(k)).length;
    return out;
  });
  check("test_obj: semua tercapai; tangga turun dan gerbang desa tidak memindahkan; peti dan material sesuai isian", g1.reach && !g1.md0 && g1.map === "test_obj" && J(g1.got) === J(["acc_z1_r_gema", 3, 1]), g1);
  check("test_obj: jebakan ber-insightReq ditemukan; MD_GATE masuk md_z1_1 Lantai 3; catatan uji bersih setelah keluar", J(g1.rev) === "[true,1]" && J(g1.in) === J(["md_z1_1", 3]) && g1.clean === 0, g1);

  check("Tanpa galat konsol", !errors.length, errors.slice(0, 5));
  await browser.close();
  srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log("\nHasil: " + (results.length - fail) + "/" + results.length + " lulus.");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
