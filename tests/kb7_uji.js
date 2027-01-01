/* Uji KB-7: jebakan dan peti jebakan langsung terpicu tanpa lembar pertanyaan (P0 8.4, D165); balon peti tetap ada.
 * Tempur, Sistem, dan Roaming asli; adegan cerita hanya dicatat.
 * Jalankan dari akar repo:  node tests/kb7_uji.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const U = require("./pe10a_ukur.js");

const J = JSON.stringify;
const BARK = "Banyak jejak di sekitar peti itu.";
const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}

// Alat uji di halaman (window.__u).
function helpers() {
  const T = Tempur._test, B = T.B;
  const wait = (f, what) => new Promise((ok, no) => { const t0 = Date.now(); const t = setInterval(() => { if (f()) { clearInterval(t); ok(); } else if (Date.now() - t0 > 12000) { clearInterval(t); no(new Error("lama: " + what)); } }, 15); });
  const P = window.__u = { T, wait, events: [], labels: [], asks: [], applied: [] };
  P.sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  Cerita.trigger = (e, done) => { P.events.push(e.type + ":" + (e.objectId || e.mapId || "")); setTimeout(() => done({ played: false }), 0); };
  Cerita.checkQuestTriggers = (done) => setTimeout(() => done({ played: false }), 0);
  const full = UI.bagFullLabel; UI.bagFullLabel = () => { P.labels.push("Tas penuh"); full(); };
  const ask = UI.confirm; UI.confirm = function (t) { P.asks.push(String(t)); return ask.apply(this, arguments); };
  const apply = Sistem.applyBattleResult; Sistem.applyBattleResult = function (r) { P.applied.push(r.outcome); return apply.apply(this, arguments); };
  setInterval(() => { const b = document.getElementById("btn-quest-ok"); if (b) b.click(); }, 50);
  P.clear = () => { P.events.length = P.labels.length = P.asks.length = P.applied.length = 0; };
  P.used = (id) => Sistem.isObjectUsed(Roaming.getState().mapId, id);
  P.obj = (id) => Roaming.getMapInfo().objects.find((o) => o.id === id);
  P.at = () => { const p = Roaming.getPosition(); return [p.col, p.row].join(); };
  P.free = () => wait(() => { const s = Roaming.getState(); return s.active && !s.hold && !s.paused && !B.active; }, "kendali peta");
  P.fresh = async (spawn, ins) => {
    UI.closeModal(); Tempur.stop(); Sistem.newGame("STANDARD"); Sistem.state.roster.sora.stats.ins = ins || 1;
    UI.switchScreen("ROAMING"); Roaming.start({ mapId: "test_kb7", spawn }); await P.free(); await P.sleep(60); P.clear();
  };
  P.sheet = () => { const p = document.getElementById("panel-confirm"); return p && !p.hidden && !document.getElementById("modal-root").hidden ? p.querySelector("p").textContent : null; };
  P.act = async () => { await wait(() => !document.getElementById("btn-roam-act").disabled, "tombol aksi"); document.getElementById("btn-roam-act").click(); };
  const CODE = { UP: "ArrowUp", LEFT: "ArrowLeft", RIGHT: "ArrowRight" };
  P.press = (dir) => ["keydown", "keyup"].forEach((k) => window.dispatchEvent(new KeyboardEvent(k, { code: CODE[dir] })));
  P.step = async (dir) => { P.press(dir); await P.sleep(60); await wait(() => !Roaming.getRenderStats().player.moving, "berhenti"); };
  P.battle = async (sid) => { await wait(() => B.active && B.phase !== "ENDED" && B.sessionId !== sid, "laga mulai"); T.manual(true); return B.sessionId; };
  P.start = () => [P.sheet(), P.asks.length, B.active, Roaming.getState().hold];
  P.win = () => { for (let i = 0; i < 12 && B.active && B.phase !== "ENDED"; i++) { B.actionSeq++; T.killEnemies(); } };
  P.lose = async () => { B.allies.slice().forEach((a) => { if (a.alive) T.damage(a, 9999999); }); if (B.active && B.phase !== "ENDED") T.nextTurn(); await wait(() => document.querySelector("#battle-actions #battle-retry"), "pilihan Ulangi/Mundur"); };
  P.pick = (id) => { document.querySelector("#battle-actions #" + id).click(); if (id === "battle-withdraw") [...document.querySelectorAll("#panel-confirm button")].find((b) => b.textContent === "Lanjutkan").click(); };
  P.bark = (id) => { const a = Roaming._test.actors().find((x) => x.id === id); return a ? a.bark : undefined; };

  const W = [[{ speciesId: "mon_z1_wolf", level: 1 }], [{ speciesId: "mon_z1_wolf", level: 1 }]];
  AeternaMaps.test_kb7 = { id: "test_kb7", mapType: "FLOOR", zone: 1, floor: 3, name: "test_kb7", w: 24, h: 16, danger: false, legend: "z1", tiles: Array(16).fill("g".repeat(24)), heights: Array(16).fill("0".repeat(24)), stairs: [], props: [], npcs: [],
    objects: [
      { id: "tampil", type: "TRAP", col: 3, row: 3, mode: "WAVE", visible: true, waves: W },
      { id: "temuan", type: "TRAP", col: 3, row: 12, mode: "WAVE", insightReq: 10, waves: W },
      { id: "peti", type: "CHEST", col: 18, row: 3, loot: { coins: 50, items: [{ id: "potion", qty: 1 }] } },
      { id: "jebakan_peti", type: "TRAP", col: 18, row: 3, mode: "WAVE", chestId: "peti", waves: W },
      { id: "peti_kosong", type: "CHEST", col: 18, row: 12, loot: { coins: 5 } },
      { id: "jebakan_kosong", type: "TRAP", col: 18, row: 12, mode: "WAVE", chestId: "peti_kosong" }
    ],
    spawns: { default: { col: 10, row: 8, dir: "UP" }, tampil: { col: 3, row: 4, dir: "UP" }, temuan: { col: 3, row: 13, dir: "UP" }, jauh: { col: 22, row: 3, dir: "LEFT" }, peti: { col: 19, row: 3, dir: "LEFT" }, kosong: { col: 19, row: 12, dir: "LEFT" } }, bgm: "explore", light: "DAY" };
}

(async () => {
  const pool = await U.openPool(1), ev = (fn, a) => pool.run(fn, a === undefined ? null : a);
  await ev(helpers);

  console.log("1. Data dan kode");
  const d = await ev(() => { let traps = 0; const bad = []; Object.keys(AeternaMaps).forEach((k) => (AeternaMaps[k].objects || []).forEach((o) => { if ((o.kind || o.type) !== "TRAP") return; traps++; if ("confirmText" in o) bad.push(k + ":" + o.id); })); return { traps, bad, ids: ["obj_trap_f6", "trap_test_obj_confirm"].map((i) => Object.keys(AeternaMaps).some((k) => (AeternaMaps[k].objects || []).some((o) => o.id === i))) }; });
  check("Tidak ada TRAP ber-confirmText di peta mana pun; ID objeknya tetap", d.traps > 20 && !d.bad.length && J(d.ids) === "[true,true]", d);
  const src = ["roaming", "peta_z1"].map((f) => fs.readFileSync(path.join(__dirname, "..", "js", f + ".js"), "utf8")).join("\n");
  check("Kode dan komentar tidak lagi memuat pertanyaan jebakan", !/confirmText|TRAP_CONFIRM|TRAP_WAVE_CONFIRM|trapConfirm/.test(src));

  console.log("2. Jebakan di lantai");
  for (const [id, ins, name] of [["tampil", 1, "Jebakan WAVE yang tampil"], ["temuan", 30, "Jebakan yang ditemukan lewat Insight"]]) {
    const r = await ev(async ([id, ins]) => {
      const P = __u, out = {}; await P.fresh(id, ins); out.shown = [P.obj(id).visible, P.obj(id).state.revealed];
      P.press("UP"); let sid = await P.battle(); out.start = P.start(); out.at = P.at(); out.events = P.events.filter((e) => /^OBJECT_USED/.test(e));
      P.win(); await P.battle(sid); out.mid = P.used(id); P.win(); await P.free(); out.end = [P.used(id), P.at(), P.applied.join(), P.asks.length];
      return out;
    }, [id, ins]);
    check(name + ": tampil sebelum diinjak", id === "tampil" ? r.shown[0] : r.shown[1], r.shown);
    check(name + " diinjak: tidak ada lembar pertanyaan dan laga langsung mulai", J(r.start) === "[null,0,true,true]" && J(r.events) === J(["OBJECT_USED:" + id]), r);
    check(name + ": dua gelombang, baru tercatat terpakai sesudah menang, kendali kembali", r.mid === false && J(r.end) === J([true, r.at, "WIN,WIN", 0]), r);
  }

  console.log("3. Peti jebakan");
  const c = await ev(async () => {
    const P = __u, out = {}, st = () => Sistem.state;
    await P.fresh("jauh"); out.far = P.bark("peti") || null; await P.step("LEFT"); await P.sleep(80); out.near = P.bark("peti");
    // Tas penuh: tanpa laga.
    await P.fresh("peti"); st().inventory.bag.potion = 10; await P.act(); await P.sleep(300);
    out.full = [P.labels.slice(), P.start(), P.events.length, P.obj("peti").opened, P.used("jebakan_peti")];
    // Muat: langsung laga; Ulangi; menang = peti terbuka.
    st().inventory.bag.potion = 2; P.clear(); const coins = st().world.coins; await P.act(); let sid = await P.battle(); out.start = P.start();
    await P.lose(); P.pick("battle-retry"); sid = await P.battle(sid); out.retry = [P.sheet(), P.asks.length, P.obj("peti").opened, P.used("jebakan_peti")];
    P.win(); await P.battle(sid); P.win(); await P.free();
    out.win = [P.obj("peti").opened, P.used("peti"), P.used("jebakan_peti"), st().world.coins - coins >= 50, st().inventory.bag.potion >= 3, P.asks.length];
    // Mundur: keduanya tetap, kendali kembali.
    await P.fresh("peti"); await P.act(); await P.battle(); out.beforeOut = P.start(); await P.lose(); P.pick("battle-withdraw"); await P.free(); out.out = [P.obj("peti").opened, P.used("jebakan_peti"), P.applied.join()];
    // Tanpa isian waves: tidak ada laga, kendali tidak tersangkut.
    const warn = console.warn; console.warn = () => {}; await P.fresh("kosong"); await P.act(); await P.free(); console.warn = warn;
    const at = P.at(); out.empty = [P.asks.length, P.T.B.active, P.obj("peti_kosong").opened]; await P.step("RIGHT"); out.move = at !== P.at();
    return out;
  });
  check("Balon peti jebakan: diam di 4 sel, tampil dalam 3 sel", c.far === null && c.near === BARK, c);
  check("Tas penuh: label \"Tas penuh\", tanpa laga, kendali bebas, tidak ada yang tercatat", J(c.full) === J([["Tas penuh"], [null, 0, false, false], 0, false, false]), c.full);
  check("Peti jebakan dibuka: tidak ada lembar pertanyaan dan laga langsung mulai", J(c.start) === "[null,0,true,true]", c.start);
  check("Ulangi: laga lagi tanpa pertanyaan, peti dan jebakan belum berubah", J(c.retry) === "[null,0,false,false]", c.retry);
  check("Menang: peti langsung terbuka, isinya masuk, jebakan terpakai", J(c.win) === "[true,true,true,true,true,0]", c.win);
  check("Mundur: peti tertutup dan jebakan tetap, kendali kembali", J(c.beforeOut) === "[null,0,true,true]" && J(c.out) === J([false, false, "DEFEAT"]), c);
  check("Jebakan peti tanpa isian waves: tanpa laga dan pertanyaan, pemain tetap bisa berjalan", J(c.empty) === "[0,false,false]" && c.move, c);

  const errors = pool.consoleErrors || [];
  check("Tanpa galat konsol", !errors.length, errors.slice(0, 5));
  await pool.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log("\nHasil: " + (results.length - fail) + "/" + results.length + " lulus.");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
