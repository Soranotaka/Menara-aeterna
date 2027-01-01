/* Uji Kartu Peti Jebakan dan Batu Penutup. Tempur, Sistem, dan Roaming asli; adegan cerita hanya dicatat.
 * Jalankan dari akar repo:  node tests/peti_uji.js
 *   PETI_FOTO=<folder>   simpan tangkapan layar test_obj 390x844
 */
"use strict";
const fs = require("fs");
const path = require("path");
const U = require("./pe10a_ukur.js");

const ROOT = path.resolve(__dirname, "..");
const J = JSON.stringify;
const FOTO = process.env.PETI_FOTO || "";
const CHEST = "uji_chest_test_obj_trap", TRAP = "uji_trap_test_obj_chest", GATE = "uji_md_test_obj_hidden", ROCK = "uji_insc_test_obj_rock";
const BARK = "Banyak jejak di sekitar peti itu.";
const PLAIN = "Batu besar berlumut. Tidak ada yang istimewa.", FOUND = "Ada celah di balik batu ini. Batunya bisa digeser.";

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}

// Server berkas untuk tangkapan layar (uji sendiri memakai openPool).
function serve() {
  const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp" };
  return new Promise((ok) => { const srv = require("http").createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
  }).listen(0, "127.0.0.1", () => ok(srv)); });
}

// Alat uji di halaman (window.__u).
function helpers() {
  const T = Tempur._test, wait = (f, what) => new Promise((ok, no) => { const t0 = Date.now(); const t = setInterval(() => { if (f()) { clearInterval(t); ok(); } else if (Date.now() - t0 > 12000) { clearInterval(t); no(new Error("lama: " + what)); } }, 15); });
  const P = window.__u = { T, wait, events: [], toasts: [], labels: [], sfx: 0, applied: [], drops: null };
  P.sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  Cerita.trigger = (e, done) => { P.events.push(e.type + ":" + (e.objectId || e.mapId || "")); setTimeout(() => done({ played: false }), 0); };
  Cerita.checkQuestTriggers = (done) => setTimeout(() => done({ played: false }), 0);
  const toast = UI.toast; UI.toast = (m, t) => { P.toasts.push(String(m)); toast(m, t); };
  // Label barang di peta (P0 5.9f) menggantikan toast "Peti dibuka" dan "Tas penuh". P.labels = satu isian per kemunculan.
  const loot = UI.lootLabels, full = UI.bagFullLabel;
  UI.lootLabels = (l, o) => { P.labels.push("isi:" + l.map((x) => x.kind).sort().join()); loot(l, o); };
  UI.bagFullLabel = () => { P.labels.push("Tas penuh"); full(); };
  // Pertanyaan yang pernah tampil (D165: jebakan tidak bertanya).
  P.asks = []; const confirm = UI.confirm; UI.confirm = function (t) { P.asks.push(String(t)); return confirm.apply(this, arguments); };
  const apply = Sistem.applyBattleResult;
  Sistem.applyBattleResult = function (r) { P.applied.push(r.outcome); if (P.drops && r.outcome === "WIN") r.drops = (r.drops || []).concat(P.drops); return apply.apply(this, arguments); };
  setInterval(() => { const b = document.getElementById("btn-quest-ok"); if (b) b.click(); }, 50);
  P.clear = () => { P.events.length = P.toasts.length = P.labels.length = P.applied.length = P.asks.length = 0; };
  P.used = (id, m) => Sistem.isObjectUsed(m || Roaming.getState().mapId, id);
  P.obj = (id) => Roaming.getMapInfo().objects.find((o) => o.id === id);
  P.at = () => { const p = Roaming.getPosition(); return [p.col, p.row].join(); };
  P.free = () => wait(() => { const s = Roaming.getState(); return s.active && !s.hold && !s.paused && !T.B.active; }, "kendali peta");
  P.go = async (spawn, mapId) => { UI.switchScreen("ROAMING"); Roaming.start({ mapId: mapId || "test_obj", spawn: spawn || "default" }); await P.free(); };
  P.fresh = async (spawn, ins, mapId) => { UI.closeModal(); Tempur.stop(); Sistem.newGame("STANDARD"); P.drops = null; if (ins) Sistem.state.roster.sora.stats.ins = ins; await P.go(spawn, mapId); await P.sleep(40); P.clear(); };
  P.act = async () => { await wait(() => !document.getElementById("btn-roam-act").disabled, "tombol aksi"); document.getElementById("btn-roam-act").click(); await P.sleep(60); };
  P.btn = () => document.getElementById("btn-roam-act").textContent;
  P.sheet = () => { const p = document.getElementById("panel-confirm"); return p && !p.hidden && !document.getElementById("modal-root").hidden ? p.querySelector("p").textContent : null; };
  P.answer = (l) => Array.from(document.querySelectorAll("#panel-confirm button")).find((b) => b.textContent === l).click();
  P.balloon = async () => { const out = []; while (Roaming.getTalkBalloon()) { out.push(Roaming.getTalkBalloon().text); await P.sleep(270); document.getElementById("talk-layer").click(); } return out; };
  const CODE = { UP: "ArrowUp", DOWN: "ArrowDown", LEFT: "ArrowLeft", RIGHT: "ArrowRight" };
  P.step = async (dir, n) => { for (let i = 0; i < (n || 1); i++) { ["keydown", "keyup"].forEach((k) => window.dispatchEvent(new KeyboardEvent(k, { code: CODE[dir] }))); await P.sleep(60); await wait(() => !Roaming.getRenderStats().player.moving, "berhenti"); } };
  P.bark = (id) => { const a = Roaming._test.actors().find((x) => x.id === id); return a ? a.bark : undefined; };
  // Laga asli.
  P.battle = async (sid) => { await wait(() => T.B.active && T.B.phase !== "ENDED" && T.B.sessionId !== sid, "laga mulai"); T.manual(true); return T.B.sessionId; };
  P.win = () => { for (let i = 0; i < 12 && T.B.active && T.B.phase !== "ENDED"; i++) { T.B.actionSeq++; T.killEnemies(); } };
  P.lose = async () => { T.B.allies.slice().forEach((a) => { if (a.alive) T.damage(a, 9999999); }); if (T.B.active && T.B.phase !== "ENDED") T.nextTurn(); await wait(() => document.querySelector("#battle-actions #battle-retry"), "pilihan Ulangi/Mundur"); };
  P.pick = (id) => { document.querySelector("#battle-actions #" + id).click(); if (id === "battle-withdraw") P.answer("Lanjutkan"); }; // Mundur ditanya sekali lagi (D121)
  P.foes = () => T.B.enemies.length;
  P.inv = () => { const s = Sistem.state; return JSON.stringify([s.world.coins, s.inventory.bag, s.inventory.materials, s.inventory.gearBag.length, s.roster.sora.exp, s.world.usedObjects]); };
  // Gambar yang digambar satu bingkai: [nama berkas, x tengah, y bawah]; penanda gulungan = kanvas 68x64.
  P.drawn = async () => {
    const proto = CanvasRenderingContext2D.prototype, real = proto.drawImage, out = [];
    proto.drawImage = function (img, x, y, w, h) { if (this.canvas.id === "roaming-canvas") { const n = img.src ? img.src.split("/").pop() : "kanvas" + img.width + "x" + img.height; if (arguments.length <= 5) out.push([n, Math.round(x + (w || img.width) / 2), Math.round(y + (h || img.height))]); } return real.apply(this, arguments); };
    await P.sleep(80); proto.drawImage = real; return out;
  };
  P.at64 = (list, name, o) => list.some((d) => d[0] === name && d[1] === o.c * 64 + 32 && Math.abs(d[2] - (o.r + 1) * 64) <= 3);
  P.map = (id, objects, spawn) => { AeternaMaps[id] = { id, mapType: "FLOOR", zone: 1, floor: 3, name: id, w: 16, h: 16, danger: false, legend: "z1", tiles: Array(16).fill("g".repeat(16)), heights: Array(16).fill("0".repeat(16)), stairs: [], props: [], npcs: [], objects, spawns: { default: spawn }, bgm: "explore", light: "DAY" }; };
}

(async () => {
  const pool = await U.openPool(1), ev = (fn, a) => pool.run(fn, a === undefined ? null : a);
  await ev(helpers);
  const ids = { CHEST, TRAP, GATE, ROCK };
  await ev((i) => { Object.assign(window, i); }, ids);

  console.log("0. Data");
  const d = await ev(() => { const m = AeternaMaps.test_obj, f = (id) => m.objects.find((o) => o.id === id); return { reach: Roaming.checkReachability("test_obj"), trap: f(TRAP), chest: f(CHEST), gate: f(GATE), rock: f(ROCK), official: ["floor_1", "floor_2", "floor_3", "floor_4", "floor_5"].map((k) => AeternaMaps[k].objects.filter((o) => o.chestId || o.mark === false || o.cover).length).join("") }; });
  check("BUILD sah, minimal v3.13-81", require("./bantu_uji_umum.js").buildMin(81));
  check("test_obj: semua sel, tangga, dan objek tercapai", d.reach.ok, d.reach);
  check("test_obj: peti ber-loot + TRAP dua gelombang, gerbang md_z1_2, batu kosong berteks sama; di lantai hanya peti jebakan dan batu kosong kartu PE-9c yang memakainya",
    d.chest.loot && d.trap.chestId === CHEST && d.trap.waves.length === 2 && d.trap.insightReq === undefined && d.gate.mdId === "md_z1_2" && d.rock.prop === "z1_rock_l" && d.rock.mark === false && d.rock.lockedText === PLAIN && d.official === "00221", d);

  console.log("A. Peti jebakan");
  const a1 = await ev(async () => {
    const P = __u, out = {}; await P.fresh({ col: 6, row: 25, dir: "LEFT" }, 60);
    out.far = P.bark(CHEST); out.trap = P.obj(TRAP).visible; out.reveal = [P.obj(TRAP).state.revealed, Sistem.state.world.revealedObjects.length];
    await P.step("LEFT", 1); await P.sleep(60); out.near = [P.at(), P.bark(CHEST)];
    const dr = await P.drawn(), o = P.obj(CHEST); out.draw = dr.some((x) => x[0] === "chest_closed.webp" && x[1] === o.c * 64 + 32);
    await P.step("LEFT", 2); out.label = P.btn();
    // Tas penuh sebelum laga
    Sistem.state.inventory.bag.potion = 10; P.clear(); await P.act(); out.full = [P.sheet(), P.labels.slice(), P.T.B.active, P.events.length, Roaming.getState().hold, P.obj(CHEST).opened];
    // Muat: langsung laga
    Sistem.state.inventory.bag.potion = 3; P.clear(); const i0 = P.inv(); await P.act(); out.ask = [P.sheet(), P.asks.length, Roaming.getState().hold]; await P.battle();
    out.start = [P.at(), P.inv() === i0, P.events.length, P.labels.length, P.T.B.active, P.obj(CHEST).opened, P.used(TRAP)]; Tempur.stop();
    return out;
  });
  check("Balon diam di 4 sel, tampil dalam 3 sel; peti tampil sebagai peti biasa", !a1.far && J(a1.near) === J(["5,25", BARK]) && a1.draw && a1.label === "Buka Peti", a1);
  check("TRAP peti tidak pernah tampil dan tidak ditemukan walau Insight tinggi", !a1.trap && J(a1.reveal) === "[false,0]", a1);
  check("Membuka peti: tidak ada lembar pertanyaan, kendali ditahan", J(a1.ask) === "[null,0,true]", a1.ask);
  check("Laga langsung mulai; belum ada event, isi peti belum diambil, peti tertutup, TRAP belum terpakai", J(a1.start) === J(["3,25", true, 0, 0, true, false, false]), a1.start);
  check("Tas penuh sebelum laga: label \"Tas penuh\", tanpa pertanyaan dan tanpa laga", J(a1.full) === J([null, ["Tas penuh"], false, 0, false, false]), a1.full);

  const a2 = await ev(async () => {
    const P = __u, out = {}, st = () => Sistem.state; await P.fresh({ col: 3, row: 25, dir: "LEFT" });
    st().roster.sora.hp = 90; const bag = st().inventory.bag, pot = bag.potion || 0, coins = st().world.coins;
    await P.act(); let sid = await P.battle(); out.enc = [P.T.B.encounter.canFlee, P.T.B.encounter.retry, P.foes()];
    P.T.damage(P.T.B.allies[0], 30); P.win(); sid = await P.battle(sid); out.w2 = [P.foes(), st().roster.sora.hp < 90, P.applied.length, P.used(TRAP)]; const hp2 = st().roster.sora.hp;
    // Ulangi dari gelombang 2 -> gelombang pertama, HP semula
    await P.lose(); P.pick("battle-retry"); sid = await P.battle(sid); out.retry = [P.foes(), st().roster.sora.hp, P.applied.length, P.used(TRAP), P.obj(CHEST).opened]; out.hp2 = hp2;
    P.win(); sid = await P.battle(sid); P.win(); await P.free();
    out.win = [P.applied.join(), P.used(TRAP), P.used(CHEST), P.obj(CHEST).opened, bag.potion - pot >= 1, st().world.coins - coins >= 80, P.at()];
    out.ev = P.events.slice(); out.toast = P.labels.filter((t) => /^isi:/.test(t)).length;
    await P.go({ col: 11, row: 29 }); await P.go({ col: 5, row: 25, dir: "LEFT" }); await P.sleep(100); out.quiet = P.bark(CHEST);
    return out;
  });
  check("Dibuka: gelombang 1 lalu 2 tanpa pemulihan, tanpa kabur, hasil belum diterapkan", J(a2.enc) === J([false, "CALLER", 1]) && J(a2.w2) === "[2,true,0,false]", a2);
  check("Ulangi: kembali ke gelombang pertama dengan HP semula", J(a2.retry) === "[1,90,0,false,false]" && a2.hp2 < 90, a2);
  check("Menang: TRAP tercatat terpakai, peti langsung terbuka dan isinya masuk", J(a2.win) === J(["WIN,WIN", true, true, true, true, true, "3,25"]) && a2.toast === 1, a2);
  check("OBJECT_USED hanya milik peti, sekali; TRAP tidak mengirim", J(a2.ev.filter((e) => /^OBJECT_USED/.test(e))) === J(["OBJECT_USED:" + CHEST]), a2.ev);
  check("Balon berhenti sesudah TRAP terpakai", !a2.quiet, a2.quiet);

  const a3 = await ev(async () => {
    const P = __u, out = {}, st = () => Sistem.state; await P.fresh({ col: 3, row: 25, dir: "LEFT" });
    // Mundur di gelombang 2 (peta uji: tetap di peta uji)
    await P.act(); let sid = await P.battle(); P.win(); await P.battle(sid); await P.lose(); P.pick("battle-withdraw"); await P.free();
    out.out = [P.applied.join(), P.used(TRAP), P.used(CHEST), P.obj(CHEST).opened, P.events.filter((e) => /^OBJECT_USED/.test(e)).length];
    await P.go({ col: 3, row: 25, dir: "LEFT" }); P.clear(); await P.act(); await P.battle(); out.again = [P.sheet(), P.asks.length, P.foes()]; Tempur.stop();
    // Tas menjadi penuh karena drop
    await P.fresh({ col: 3, row: 25, dir: "LEFT" }); st().inventory.bag.potion = 9; P.drops = [{ type: "consumable", id: "potion", qty: 1 }];
    await P.act(); sid = await P.battle(); P.win(); await P.battle(sid); P.win(); await P.free(); P.drops = null;
    out.drop = [P.used(TRAP), P.used(CHEST), P.obj(CHEST).opened, st().inventory.bag.potion, P.labels.includes("Tas penuh")];
    Sistem.save(); Sistem.load(); await P.go({ col: 3, row: 25, dir: "LEFT" }); await P.act(); await P.free(); out.still = [P.sheet(), P.obj(CHEST).opened];
    st().inventory.bag.potion = 2; P.clear(); await P.act(); await P.free(); out.later = [P.sheet(), P.applied.length, P.obj(CHEST).opened, st().inventory.bag.potion];
    // Save lama: TRAP sudah terpakai = peti biasa. Peti sudah terbuka, TRAP belum = tanpa balon dan laga.
    await P.fresh({ col: 11, row: 29 }); Sistem.markObjectUsed("test_obj", TRAP); await P.go({ col: 3, row: 25, dir: "LEFT" }); out.old = [P.bark(CHEST)]; await P.act(); await P.free(); out.old.push(P.sheet(), P.obj(CHEST).opened);
    await P.fresh({ col: 11, row: 29 }); Sistem.markObjectUsed("test_obj", CHEST); await P.go({ col: 3, row: 25, dir: "LEFT" }); await P.sleep(80); out.open = [P.bark(CHEST), P.obj(CHEST).opened, document.getElementById("btn-roam-act").disabled];
    return out;
  });
  check("Mundur: DEFEAT sekali, peti dan TRAP tetap, dibuka lagi = langsung laga lagi", J(a3.out) === J(["DEFEAT", false, false, false, 0]) && J(a3.again) === "[null,0,1]", a3);
  check("Tas penuh karena drop: TRAP terpakai, peti tetap tertutup dengan label \"Tas penuh\"", J(a3.drop) === "[true,false,false,10,true]", a3.drop);
  check("Sesudah itu peti dibuka TANPA laga (juga sesudah save dimuat ulang)", J(a3.still) === "[null,false]" && J(a3.later) === "[null,0,true,3]", a3);
  check("Save lama: TRAP terpakai = peti biasa; peti sudah terbuka = diam", J(a3.old) === "[null,null,true]" && J(a3.open) === "[null,true,true]", a3);

  const a4 = await ev(async () => {
    const P = __u, out = {}, W = [[{ speciesId: "mon_z1_wolf", level: 1 }]];
    P.map("test_peti", [
      { id: "c", type: "CHEST", col: 5, row: 5, rarity: "COMMON" }, { id: "t", type: "TRAP", col: 8, row: 5, mode: "WAVE", chestId: "c", bark: "Bau anyir.", waves: W },
      { id: "c2", type: "CHEST", col: 12, row: 12, rarity: "COMMON", locked: true }, { id: "t2", type: "TRAP", col: 12, row: 11, mode: "WAVE", chestId: "c2", bark: ["Satu.", "Dua."], waves: W },
      { id: "c3", type: "CHEST", col: 12, row: 3, rarity: "COMMON" }
    ], { col: 9, row: 5, dir: "LEFT" });
    out.reach = Roaming.checkReachability("test_peti").ok;
    await P.fresh("default", 60, "test_peti"); await P.step("LEFT", 3); await P.sleep(60); out.step = [P.at(), P.T.B.active, P.events.length, P.bark("c")];
    await P.act(); out.ask = [P.sheet(), P.asks.length]; await P.battle(); P.win(); await P.free(); out.win = [P.obj("c").opened, P.used("t"), Sistem.state.world.coins];
    P.clear(); await P.go({ col: 11, row: 12, dir: "RIGHT" }, "test_peti"); await P.sleep(60); out.bark2 = P.bark("c2"); await P.act(); out.locked = [P.sheet(), P.toasts.slice()]; await P.free();
    await P.go({ col: 11, row: 3, dir: "RIGHT" }, "test_peti"); await P.act(); await P.free(); out.plain = [P.sheet(), P.obj("c3").opened, P.bark("c3") === undefined];
    delete AeternaMaps.test_peti; return out;
  });
  check("Sel TRAP peti diinjak: tidak terjadi apa-apa", a4.reach && J(a4.step.slice(0, 3)) === J(["6,5", false, 0]), a4);
  check("bark milik TRAP dipakai, tanpa pertanyaan; peti tanpa loot (rarity) juga bisa dijebak", a4.step[3] === "Bau anyir." && a4.bark2 === "Satu." && J(a4.ask) === "[null,0]" && a4.win[0] && a4.win[1], a4);
  check("Peti terkunci tetap terkunci; peti tanpa TRAP tetap langsung terbuka", J(a4.locked) === J([null, ["Peti ini masih dijaga musuh kuat!"]]) && J(a4.plain) === "[null,true,true]", a4);

  console.log("B. Batu penutup Hidden Dungeon");
  const b1 = await ev(async () => {
    const P = __u, out = {}, md = () => Sistem.state.world.unlockedMiniDungeons.length; await P.fresh({ col: 19, row: 26, dir: "UP" }, 13);
    await P.sleep(200); const g = P.obj(GATE), dr = await P.drawn();
    out.look = [g.visible, g.solid, g.story, g.state.cover, g.state.coverHint, P.at64(dr, "z1_rock_l.webp", g), P.at64(dr, "z1_md_gate.webp", g), P.btn()];
    out.map = Roaming.getMinimapMarks().some((m) => m.id === GATE);
    await P.step("UP"); out.block = P.at();
    await P.act(); out.low = await P.balloon(); await P.free(); out.after = [P.obj(GATE).state.cover, md(), P.events.length];
    // Insight cukup: hanya cahaya, tanpa toast dan suara, sampai diperiksa
    await P.fresh({ col: 19, row: 30, dir: "UP" }, 14); const sound = spySound();
    out.hint = []; for (let i = 0; i < 4; i++) { out.hint.push([P.at(), P.obj(GATE).state.coverHint]); await P.step("UP"); }
    out.silent = [P.toasts.length, sound.stop(), md(), P.obj(GATE).state.cover];
    await P.act(); out.found = await P.balloon(); await P.free(); await P.sleep(150); const dr2 = await P.drawn(), g2 = P.obj(GATE);
    out.gate = [g2.state.cover, g2.state.coverHint, g2.solid, P.at64(dr2, "z1_rock_l.webp", g2), P.at64(dr2, "z1_md_gate.webp", g2), P.btn(), md(), P.events.length];
    Sistem.state.roster.sora.stats.ins = 1; Sistem.save(); Sistem.load(); await P.go({ col: 19, row: 26, dir: "UP" }); out.forever = [P.obj(GATE).state.cover, P.obj(GATE).visible];
    await P.act(); await P.wait(() => Roaming.getState().mapId === "md_z1_2", "masuk"); await P.free(); out.enter = P.events.filter((e) => /^OBJECT_USED/.test(e));
    // Insight naik lewat panel saat berdiri di dekatnya
    await P.fresh({ col: 19, row: 26, dir: "UP" }, 5); out.up = [P.obj(GATE).state.coverHint]; UI.openPanel("skills"); Sistem.state.roster.sora.stats.ins = 20; UI.closeModal(); await P.free(); out.up.push(P.obj(GATE).state.coverHint);
    // Gerbang QUEST: tetap tidak tampil dan tidak solid sampai terbuka; jebakan ber-insightReq tetap ditemukan sendiri
    await P.fresh({ col: 2, row: 21, dir: "LEFT" }, 60); const q = P.obj("md_test_obj"); out.quest = [q.visible, q.solid, q.state.cover]; await P.go({ col: 17, row: 18 }); out.trap = [P.obj("trap_test_obj_hidden").state.revealed, P.toasts.filter((t) => /ganjil/.test(t)).length];
    return out;
    function spySound() { const A = window.AudioFX, names = []; window.AudioFX = Object.assign({}, A, { playSFX: (n) => { if (n !== "step") names.push(n); } }); return { stop: () => { const ok = window.AudioFX !== A; window.AudioFX = A; return ok ? names.length : -1; } }; }
  });
  check("Belum ditemukan: batu besar, tampil dan solid, tanpa \"!\", tombol Periksa, tidak menyebut nama dungeon", J(b1.look) === J([true, true, false, true, false, true, false, "Periksa"]) && !b1.map && b1.block === "19,26", b1);
  check("Insight kurang: balon batu biasa, tidak ada yang tercatat", J(b1.low) === J([PLAIN]) && J(b1.after) === "[true,0,0]", b1);
  check("Insight cukup: cahaya hanya dalam 2 sel, tanpa toast, suara, atau kemunculan otomatis", J(b1.hint) === J([["19,30", false], ["19,29", false], ["19,28", false], ["19,27", true]]) && J(b1.silent) === "[0,0,0,true]", b1);
  check("Diperiksa: balon celah, batu berganti gerbang, tercatat; tanpa OBJECT_USED", J(b1.found) === J([FOUND]) && b1.gate[0] === false && !b1.gate[1] && b1.gate[2] && !b1.gate[3] && b1.gate[4] && /^Masuk /.test(b1.gate[5]) && b1.gate[6] === 1 && b1.gate[7] === 0, b1);
  check("Tetap gerbang walau Insight turun dan save dimuat ulang; diperiksa lagi = masuk md_z1_2", J(b1.forever) === "[false,true]" && J(b1.enter) === J(["OBJECT_USED:" + GATE]), b1);
  check("Insight naik saat panel terbuka: cahaya menyala ketika kembali", J(b1.up) === "[false,true]", b1.up);
  check("Gerbang QUEST dan jebakan ber-insightReq tidak berubah", J(b1.quest) === "[false,false,false]" && J(b1.trap) === "[true,1]", b1);

  console.log("C. Prasasti tanpa gulungan");
  const c1 = await ev(async () => {
    const P = __u, out = {}, sc = (l) => l.filter((x) => x[0] === "kanvas68x64").length; await P.fresh({ col: 13, row: 25, dir: "DOWN" }, 60); await P.sleep(150);
    const dr = await P.drawn(); out.rock = [sc(dr), P.at64(dr, "z1_rock_l.webp", P.obj(ROCK)), P.btn()]; await P.act(); out.text = await P.balloon(); await P.free();
    P.map("test_peti", [{ id: "a", type: "INSCRIPTION", col: 5, row: 5, prop: "z1_rock_s", lockedText: "x" }], { col: 5, row: 7 });
    await P.go("default", "test_peti"); await P.sleep(100); out.normal = [sc(await P.drawn()) > 0, P.obj("a").state.label]; delete AeternaMaps.test_peti; return out;
  });
  check("Batu kosong: tanpa gulungan, tombol Periksa, balon sama dengan batu penutup", J(c1.rock) === J([0, true, "Periksa"]) && J(c1.text) === J([PLAIN]), c1);
  check("Prasasti biasa tetap bergulungan", J(c1.normal) === J([true, "Baca Prasasti"]), c1);

  const errors = pool.consoleErrors || [];
  check("Tanpa galat konsol", !errors.length, errors.slice(0, 5));

  if (FOTO) {
    const srv = await serve(), b = await require("playwright").chromium.launch(), page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await page.goto("http://127.0.0.1:" + srv.address().port + "/index.html"); await page.waitForFunction(() => window.Sistem && window.Tempur && window.Roaming && window.UI);
    await page.evaluate(helpers); await page.evaluate((i) => { Object.assign(window, i); }, ids);
    const snap = async (n) => { await page.waitForTimeout(250); await page.screenshot({ path: path.join(FOTO, n + ".png") }); };
    const go = async (c, r, dir, ins) => { await page.evaluate(([s, i]) => __u.fresh(s, i), [{ col: c, row: r, dir }, ins]); await page.waitForTimeout(3200); };
    await go(6, 25, "LEFT"); await page.evaluate(() => __u.step("LEFT")); await snap("1_balon_peti");
    await go(3, 25, "LEFT"); await page.evaluate(() => __u.act()); await snap("2_laga_langsung");
    await go(18, 27, "UP", 13); await snap("3_batu_insight_kurang");
    await go(18, 26, "UP", 14); await snap("4_batu_cahaya");
    await go(19, 26, "UP", 14); await page.evaluate(() => __u.act()); await snap("5_balon_celah");
    await page.evaluate(async () => { await __u.balloon(); await __u.free(); }); await snap("6_gerbang");
    await go(13, 25, "DOWN", 5); await page.evaluate(() => __u.act()); await snap("7_batu_kosong");
    await b.close(); srv.close();
  }
  await pool.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log("\nHasil: " + (results.length - fail) + "/" + results.length + " lulus.");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
