/* Uji otomatis PE-10a bagian B: Ulangi / Mundur. Tempur, Sistem, Roaming, dan Cerita asli;
 * hanya pemicu adegan peta yang dimatikan.
 * Juga: kunci simpan manual, Auto-timing, ekspor, dan impor selama pertarungan.
 * Jalankan dari akar repo:  node tests/pe10a_retry_uji.js
 */
"use strict";
const U = require("./pe10a_ukur.js");

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + JSON.stringify(info)));
}
const J = JSON.stringify;

function helpers() {
  const T = Tempur._test, KEY = "aeterna_pwa_save_v3";
  const wait = (f, what) => new Promise((ok, no) => { let n = 0; const t = setInterval(() => { if (f()) { clearInterval(t); ok(); } else if (n++ > 400) { clearInterval(t); no(new Error("lama: " + what)); } }, 25); });
  const H = window.__r = { applied: [], finished: [], saves: 0, wait, T };
  const apply = Sistem.applyBattleResult;
  Sistem.applyBattleResult = function (r) { H.applied.push(r.outcome); return apply.apply(this, arguments); };
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k) { if (k === KEY) H.saves++; return set.apply(this, arguments); };
  // Pemicu adegan peta dimatikan (bagian 5 menguji Roaming + Tempur); perintah battle Cerita di bagian 6 tetap asli.
  Cerita.trigger = function (ev, done) { setTimeout(() => done({ played: false }), 0); };
  Cerita.checkQuestTriggers = function (done) { setTimeout(() => done({ played: false }), 0); };
  H.fresh = function (mode) {
    Tempur.stop();
    Sistem.newGame(mode || "STANDARD");
    ["toma", "nata"].forEach((id) => Sistem.recruitCompanion(id));
    Sistem.setActiveParty(["sora", "toma"], "DUNGEON");
    H.clear();
  };
  H.clear = function () { H.applied.length = 0; H.finished.length = 0; H.saves = 0; };
  H.fight = function (extra) {
    H.clear();
    Tempur.start(Object.assign({ zone: 1, floor: 10, canFlee: false, isBoss: true, enemies: [{ bossId: "boss_l10", level: 10 }], onPhaseGate: (p, go) => go() }, extra || {}),
      (r, a) => H.finished.push([r && r.outcome, a && Object.assign({}, a)]));
    T.manual(true);
  };
  H.lose = function () { T.B.allies.slice().forEach((a) => { if (a.alive) T.damage(a, 9999999); }); if (T.B.active && T.B.phase !== "ENDED") T.nextTurn(); };
  // Bos berhenti di gerbang fase (HP ditahan, sisa damage aksi itu hangus), jadi pukulan diulang sampai laga selesai.
  H.win = function () { for (let i = 0; i < 12 && T.B.active && T.B.phase !== "ENDED"; i++) { T.B.actionSeq++; T.killEnemies(); } };
  H.btn = (id) => document.querySelector("#battle-actions #" + id);
  // Mundur ditanya sekali lagi (D121): dijawab Lanjutkan.
  H.yes = () => { const y = [...document.querySelectorAll("#panel-confirm button")].find((b) => b.textContent === "Lanjutkan"); if (y) y.click(); };
  H.withdraw = () => { H.btn("battle-withdraw").click(); H.yes(); };
  H.choice = () => wait(() => H.btn("battle-retry") && H.btn("battle-withdraw"), "pilihan Ulangi/Mundur");
  // Panel hasil menang (P0 5.9f): laga bos menunggu ketukan.
  const tapWon = () => { const w = document.getElementById("battle-result"); if (w) w.click(); };
  H.done = () => wait(() => { tapWon(); return H.finished.length; }, "onFinish");
  H.sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  H.shape = () => { const B = T.B; return JSON.stringify({ e: B.enemies.map((e) => [e.name, e.hp, e.maxHp, e.breakGauge, e.maxBreak, e.slots, e.broken, e.brokenCount, e.phaseTriggered, e.pushLocked, e.actionStreak, e.telegraph, e.buffs.length]),
    a: B.allies.map((a) => [a.id, a.hp, a.fp, a.cooldowns, a.buffs.length, a.ailments.length]), tok: B.ctbTokens.map((t) => [t.unit.name, t.tokenIdx === undefined ? 0 : t.tokenIdx].join()).sort(), g: B.supportGauge, turn: B.turnCount, st: B.singleStreak }); };
  H.vitals = () => { const st = Sistem.state; return JSON.stringify([Object.keys(st.roster).map((k) => [k, st.roster[k].hp, st.roster[k].fp, st.roster[k].alive, st.roster[k].ailments]), st.inventory.pouch]); };
  H.gains = () => { const st = Sistem.state; return JSON.stringify([st.world.coins, st.roster.sora.lv, st.roster.sora.exp, st.inventory.materials, st.inventory.bag, st.inventory.gearBag.length, st.world.clearedDungeons, st.quests, st.world.day]); };
}

(async () => {
  const pool = await U.openPool(1), ev = (fn, a) => pool.run(fn, a === undefined ? null : a);
  await ev(helpers);

  console.log("1. Snapshot Sistem");
  const s1 = await ev(() => {
    const H = __r, st = () => Sistem.state, out = {};
    H.fresh();
    Object.assign(st().roster.sora, { hp: 77, fp: 3, ailments: [{ type: "POISON", turns: 2 }] });
    st().roster.nata.hp = 11; st().inventory.pouch.potion = 4;
    const v0 = H.vitals(), snap = Sistem.takeBattleSnapshot();
    out.keys = [Object.keys(snap).sort(), Object.keys(snap.members)];
    H.saves = 0;
    st().roster.sora.hp = 0; st().roster.sora.fp = 0; st().roster.sora.ailments = []; st().roster.toma.hp = 0; st().roster.toma.alive = false; st().inventory.pouch.potion = 0; st().world.coins = 123;
    out.res = Sistem.restoreBattleSnapshot(snap).ok; out.same = H.vitals() === v0; out.coins = st().world.coins; out.saves = H.saves;
    out.bad = Sistem.restoreBattleSnapshot(null).ok;
    return out;
  });
  check("take/restoreBattleSnapshot: HP, FP, KO, ailment anggota party + pouch saja, tanpa menulis save", J(s1.keys) === '[["members","pouch"],["sora","toma"]]' && s1.res && s1.same && s1.coins === 123 && s1.saves === 0 && s1.bad === false, s1);

  console.log("2. SELF (Mode Standar)");
  const s2 = await ev(async () => {
    const H = __r, T = H.T, st = Sistem.state && (() => Sistem.state), out = {};
    H.fresh();
    st().roster.sora.hp = 100; st().roster.sora.fp = 5; st().inventory.pouch.potion = 3;
    const v0 = H.vitals(), g0 = H.gains();
    H.fight(); const shape0 = H.shape();
    out.tries = [];
    for (let i = 0; i < 3; i++) {
      // Kacaukan laga: Broken, gerbang fase, cooldown, ramuan, giliran
      const B = T.B, e = B.enemies[0];
      T.manual(true); T.forceBroken(e); T.damage(e, Math.round(e.maxHp * 0.55)); B.allies[0].cooldowns.sora_heavy = 3; T.useItem("sora", "potion");
      const pouch = st().inventory.pouch.potion;
      T.nextTurn(); if (B.parry) T.finishParry();
      H.lose(); await H.sleep(300);
      const early = !!H.btn("battle-retry");
      await H.choice();
      const mid = { early, pouch, applied: H.applied.length, finished: H.finished.length, saves: H.saves, gains: H.gains() === g0, labels: [H.btn("battle-retry").textContent, H.btn("battle-withdraw").textContent], primary: H.btn("battle-retry").classList.contains("primary") };
      if (i === 0) out.sora0 = st().roster.sora.hp;
      H.btn("battle-retry").click(); T.manual(true);
      mid.vitals = H.vitals() === v0; mid.shape = H.shape() === shape0; mid.buttons = !!H.btn("battle-retry");
      out.tries.push(mid);
    }
    H.win(); await H.done();
    out.win = { applied: H.applied.slice(), finished: H.finished.map((x) => x[0]), gains: H.gains() !== g0 };
    return out;
  });
  check("Kalah: tombol 'Ulangi pertarungan' (utama) dan 'Mundur' tampil", s2.tries.every((t) => J(t.labels) === '["Ulangi pertarungan","Mundur"]' && t.primary && !t.early), s2.tries[0]);
  check("Percobaan gagal: tanpa applyBattleResult, onFinish, save, EXP, koin, drop, quest (3 kali berturut-turut)", s2.tries.every((t) => t.applied === 0 && t.finished === 0 && t.saves === 0 && t.gains), s2.tries);
  check("Ulangi: HP/FP/pouch kembali (Sora sempat HP " + s2.sora0 + ", ramuan terpakai)", s2.sora0 === 0 && s2.tries.every((t) => t.vitals && t.pouch === 2), s2.tries);
  check("Ulangi: laga sama dari awal (HP musuh, Break, Broken, slot, Phase Gate, cooldown, giliran)", s2.tries.every((t) => t.shape && !t.buttons), s2.tries);
  check("Menang sesudah mengulang: hasil diterapkan tepat sekali", J(s2.win.applied) === '["WIN"]' && J(s2.win.finished) === '["WIN"]' && s2.win.gains, s2.win);

  console.log("3. Mundur");
  const s3 = await ev(async () => {
    const H = __r, out = {}, st = () => Sistem.state;
    H.fresh(); st().roster.toma.ailments = [{ type: "BLEED", turns: 3 }];
    const g0 = H.gains();
    H.fight(); H.lose(); await H.choice();
    const b = H.btn("battle-withdraw"); b.click(); b.click(); H.yes(); await H.done(); await H.sleep(200);
    const r = st().roster;
    Object.assign(out, { applied: H.applied.slice(), fin: H.finished.map((x) => x[0]), info: H.finished[0][1], gains: H.gains() === g0,
      half: ["sora", "toma"].every((id) => r[id].hp === Math.ceil(r[id].maxHp * 0.5) && r[id].fp === Math.ceil(r[id].maxFp * 0.5)), ail: r.toma.ailments.length, active: H.T.B.active });
    return out;
  });
  check("Mundur (diketuk dua kali): DEFEAT diterapkan dan onFinish dipanggil tepat sekali", J(s3.applied) === '["DEFEAT"]' && J(s3.fin) === '["DEFEAT"]' && s3.info.defeatRecovered && !s3.active, s3);
  check("Mundur: HP/FP 50% dibulatkan ke atas, ailment hilang, tanpa denda", s3.half && s3.ail === 0 && s3.gains, s3);

  console.log("4. Mode dan jenis laga");
  const s4 = await ev(async () => {
    const H = __r, out = {};
    H.fresh("IRONMAN"); H.fight(); H.lose(); await H.choice(); out.before = true; H.withdraw(); await H.done(); out.beforeInfo = [H.finished[0][0], H.finished[0][1].gameOver, !!Sistem.state];
    const none = async (extra, prep) => { H.fresh(); if (prep) prep(); H.fight(extra); H.lose(); await H.done(); return [H.finished.length, H.finished[0][0], H.applied.length, !!H.btn("battle-retry")]; };
    out.none = await none({ retry: "NONE" }); out.soft = await none({ softLose: true });
    out.duel = await none({ isBoss: false, duel: { limitPct: 0 }, enemies: [{ speciesId: "mon_z1_raider", tier: "MINI_BOSS", level: 3 }] });
    H.fresh(); H.fight({ retry: "CALLER" }); H.lose(); await H.choice(); H.btn("battle-retry").click();
    out.caller = [J2(H.finished), H.applied.length, H.T.B.active]; function J2(x) { return JSON.stringify(x); }
    H.fresh(); H.fight({ retry: "CALLER" }); H.lose(); await H.choice(); H.withdraw(); await H.done();
    out.callerOut = [H.finished[0][0], H.applied.slice()];
    H.fresh("IRONMAN"); Sistem.setFlag("PERMADEATH_ANNOUNCED", true); H.fight(); H.lose(); await H.done();
    out.after = [H.finished[0][0], H.finished[0][1].gameOver, !!Sistem.state, !!H.btn("battle-retry")];
    H.fresh();
    return out;
  });
  check("IRONMAN sebelum PERMADEATH_ANNOUNCED: pilihan tampil, Mundur tidak mengakhiri run", s4.before && J(s4.beforeInfo) === '["DEFEAT",false,true]', s4);
  check("IRONMAN sesudah pengumuman: tanpa pilihan, run berakhir seperti sebelumnya", J(s4.after) === '["DEFEAT",true,false,false]', s4.after);
  check("retry NONE, softLose, dan duel: tanpa pilihan", [s4.none, s4.soft].every((x) => J(x) === '[1,"DEFEAT",1,false]') && s4.duel[0] === 1 && !s4.duel[3], s4);
  check("CALLER: Ulangi = onFinish({ outcome: \"RETRY\" }, null) tanpa applyBattleResult; Mundur = DEFEAT sekali", J(s4.caller) === J(['[["RETRY",null]]', 0, false]) && J(s4.callerOut) === '["DEFEAT",["DEFEAT"]]', s4);

  console.log("5. Trap Zone (Roaming)");
  const s5 = await ev(async () => {
    const H = __r, T = H.T, out = {}, st = () => Sistem.state;
    const free = () => H.wait(() => { const s = Roaming.getState(); return s.active && !s.hold && !T.B.active; }, "kendali peta");
    const battle = (n) => H.wait(() => T.B.active && T.B.phase !== "ENDED" && (n === undefined || T.B.sessionId !== n), "laga mulai");
    H.fresh(); UI.switchScreen("ROAMING"); Roaming.start({ zone: 1, mapId: "test_obj", spawn: "default" }); await free();
    st().roster.sora.hp = 90; st().inventory.pouch.potion = 2; Sistem.save();
    const v0 = H.vitals(), g0 = H.gains(); H.clear();
    const wavesN = AeternaMaps.test_obj.objects.find((o) => o.id === "trap_test_obj_wave").waves.length;
    out.waves = wavesN;
    Roaming._test.useObject("trap_test_obj_wave", { stepped: true });
    await battle(); T.manual(true); out.enc = [T.B.encounter.retry, T.B.encounter.holdResult]; out.first = T.B.enemies.map((e) => e.name).join();
    T.damage(T.B.allies[0], 30); T.useItem("toma", "potion");
    let sid = T.B.sessionId; H.win(); await battle(sid); T.manual(true);
    out.wave2 = { applied: H.applied.length, gains: H.gains() === g0, hp: st().roster.sora.hp };
    H.lose(); await H.choice(); sid = T.B.sessionId; H.btn("battle-retry").click(); await battle(sid); T.manual(true);
    out.retry = { vitals: H.vitals() === v0, applied: H.applied.length, gains: H.gains() === g0, first: T.B.enemies.map((e) => e.name).join(), saves: H.saves };
    for (let i = 0; i < wavesN; i++) { sid = T.B.sessionId; H.win(); if (i + 1 < wavesN) { await battle(sid); T.manual(true); out["beforeEnd"] = H.applied.length; } }
    await free();
    out.end = { applied: H.applied.slice(), gains: H.gains() !== g0, used: Sistem.isObjectUsed("test_obj", "trap_test_obj_wave"), map: Roaming.getState().mapId };
    // Mundur di gelombang 2 pada peta uji: tetap di peta uji, hasil gelombang 1 tidak diterapkan
    H.fresh(); UI.switchScreen("ROAMING"); Roaming.start({ zone: 1, mapId: "test_obj", spawn: "default" }); await free(); H.clear();
    const g1 = H.gains();
    Roaming._test.useObject("trap_test_obj_wave", { stepped: true }); await battle(); T.manual(true);
    sid = T.B.sessionId; H.win(); await battle(sid); T.manual(true); H.lose(); await H.choice(); H.withdraw(); await free();
    out.out = { applied: H.applied.slice(), gains: H.gains() === g1, used: Sistem.isObjectUsed("test_obj", "trap_test_obj_wave"), map: Roaming.getState().mapId, hp: st().roster.sora.hp === Math.ceil(st().roster.sora.maxHp / 2) };
    // Laga biasa di peta: Mundur pindah ke titik aman (lantai 3 -> desa)
    Sistem.setActiveParty(["sora"], null); Roaming.start({ zone: 1, mapType: "FLOOR", floor: 3 }); await free(); H.clear();
    Roaming._test.useObject(Roaming.getMapInfo().objects.find((o) => o.type === "MONSTER" && o.visible).id); await battle(); T.manual(true); sid = T.B.sessionId; H.lose(); await H.choice(); H.btn("battle-retry").click(); T.manual(true);
    out.floorRetry = [T.B.active, Roaming.getState().mapId]; H.lose(); await H.choice(); H.withdraw(); await free();
    out.floorOut = [H.applied.slice(), Roaming.getState().mapId];
    return out;
  });
  check("Trap Zone: retry CALLER; gelombang 1 menang belum diterapkan, HP terbawa ke gelombang 2", J(s5.enc) === '["CALLER",true]' && s5.waves >= 2 && s5.wave2.applied === 0 && s5.wave2.gains && s5.wave2.hp < 90, s5);
  check("Trap Zone Ulangi: keadaan saat jebakan dipicu kembali, mulai dari gelombang pertama, tanpa hasil dan save", s5.retry.vitals && s5.retry.applied === 0 && s5.retry.gains && s5.retry.first === s5.first && s5.retry.saves === 0, s5);
  check("Trap Zone menang: " + s5.waves + " hasil gelombang diterapkan setelah gelombang terakhir, jebakan ditandai", s5.beforeEnd === 0 && s5.end.applied.length === s5.waves && s5.end.applied.every((x) => x === "WIN") && s5.end.gains && s5.end.used, s5);
  check("Trap Zone Mundur di peta test_*: tetap di peta uji, DEFEAT sekali, hasil gelombang 1 hangus, jebakan aktif", J(s5.out) === J({ applied: ["DEFEAT"], gains: true, used: false, map: "test_obj", hp: true }), s5.out);
  check("Laga kawanan di peta: Ulangi mengulang di tempat, Mundur pindah ke titik aman (village_3)", J(s5.floorRetry) === '[true,"floor_3"]' && J(s5.floorOut) === '[["DEFEAT"],"village_3"]', s5);

  console.log("6. Naskah tanpa nextLose (Cerita)");
  const s6 = await ev(async () => {
    const H = __r, T = H.T, out = {}, battle = () => H.wait(() => T.B.active && T.B.phase !== "ENDED", "laga naskah");
    const enc = { isBoss: false, canFlee: false, enemies: [{ archetypeId: "arch_beast", level: 1 }] };
    AeternaStory._t10 = {
      a: [{ type: "battle", encounter: enc }, { type: "setFlag", key: "T10_AFTER", val: true }],
      c: [{ type: "battle", encounter: Object.assign({ retry: "CALLER" }, enc) }, { type: "setFlag", key: "T10_CALLER", val: true }]
    };
    const play = (id) => { const o = { info: null, n: 0 }; Cerita.play("_t10", id, (i) => { o.info = i || {}; o.n++; }); return o; };
    H.fresh(); H.clear();
    let p = play("a"); await battle(); T.manual(true); H.lose(); await H.choice(); await H.sleep(200);
    out.wait = [p.n, H.applied.length, Sistem.hasFlag("T10_AFTER")];
    H.btn("battle-retry").click(); T.manual(true); out.again = [p.n, T.B.active];
    H.win(); await H.wait(() => p.n, "adegan selesai"); out.win = [p.n, Sistem.hasFlag("T10_AFTER"), H.applied.slice()];
    H.fresh(); H.clear(); Sistem.setFlag("T10_AFTER", false);
    p = play("a"); await battle(); T.manual(true); H.lose(); await H.choice(); H.withdraw(); await H.wait(() => p.n, "adegan berhenti");
    out.quit = [p.n, !!p.info.defeated, !!p.info.relocated, Sistem.hasFlag("T10_AFTER"), H.applied.slice()];
    H.fresh(); H.clear();
    p = play("c"); await battle(); T.manual(true); H.lose(); await H.choice(); H.btn("battle-retry").click(); T.manual(true); out.caller = [p.n, T.B.active];
    H.win(); await H.wait(() => p.n, "adegan c"); out.callerWin = Sistem.hasFlag("T10_CALLER");
    delete AeternaStory._t10;
    return out;
  });
  check("Adegan menunggu selama pilihan dan Ulangi; menang = adegan lanjut, hasil sekali", J(s6.wait) === "[0,0,false]" && J(s6.again) === "[0,true]" && J(s6.win) === '[1,true,["WIN"]]', s6);
  check("Mundur menghentikan adegan (defeated + relocated, perintah berikutnya tidak jalan)", J(s6.quit) === '[1,true,true,false,["DEFEAT"]]', s6.quit);
  check("Isian retry CALLER di naskah diperlakukan SELF", J(s6.caller) === "[0,true]" && s6.callerWin, s6);

  console.log("7. Simpan dikunci selama pertarungan");
  const s7 = await ev(async () => {
    const H = __r, T = H.T, out = {}, $ = (id) => document.getElementById(id), ids = ["btn-menu-save", "btn-menu-title", "btn-save"];
    const buttons = () => { UI.switchScreen("MENU"); const a = ids.slice(0, 2).map((i) => $(i).disabled); UI.openPanel("settings"); return a.concat($("btn-save").disabled); };
    // Klik lewat tombol mati dan klik paksa (jalur cadangan): keduanya tidak boleh menulis save atau keluar dari menu.
    const press = () => { const n = H.saves; ids.forEach((i) => { $(i).click(); $(i).disabled = false; $(i).click(); }); return [H.saves - n, UI.getScreen()]; };
    H.fresh(); Sistem.save(); H.clear();
    H.fight(); out.battle = [buttons(), press()]; out.label = $("btn-menu-save").textContent;
    UI.switchScreen("BATTLE"); H.lose(); out.ended = [buttons(), press()];
    UI.switchScreen("BATTLE"); await H.choice(); out.choice = [buttons(), press()];
    // Menu cepat (biasanya hanya di peta): kedua tombol simpannya juga ditolak.
    UI.openPanel("quickmenu"); const q = [...document.querySelectorAll("#panel-quickmenu button")].filter((b) => /^Simpan/.test(b.textContent)), n = H.saves;
    q.forEach((b) => b.click());
    // Sejak RU-1 "Simpan & ke layar judul" ada di Pengaturan yang dibuka dari menu peta; dipaksa tampil dan aktif.
    UI.openPanel("settings"); const t = $("btn-settings-title"); if (/^Simpan/.test(t.textContent)) q.push(t); t.hidden = false; t.disabled = false; t.click(); t.hidden = true;
    out.quick = [q.length, H.saves - n, UI.getScreen()];
    UI.switchScreen("BATTLE"); H.withdraw(); await H.done();
    out.after = buttons(); out.labelAfter = $("btn-menu-save").textContent;
    const k = H.saves; $("btn-save").click(); UI.switchScreen("MENU"); $("btn-menu-save").click(); $("btn-menu-title").click(); out.afterSaves = [H.saves - k, UI.getScreen()];
    out.hp = JSON.parse(localStorage.getItem("aeterna_pwa_save_v3")).roster.sora.hp;
    return out;
  });
  const locked = J([[true, true, true], [0, "MENU"]]);
  check("Saat laga, sesudah kalah, dan di layar Ulangi/Mundur: Simpan permainan, Kembali ke layar judul, dan Simpan sekarang terkunci", [s7.battle, s7.ended, s7.choice].every((x) => J(x) === locked) && /terkunci/.test(s7.label), s7);
  check("Menu cepat: 'Simpan' dan 'Simpan & ke layar judul' ditolak saat laga", J(s7.quick) === '[2,0,"MENU"]', s7.quick);
  check("Sesudah laga selesai: ketiganya terbuka lagi, label kembali, save berisi HP pulih", J(s7.after) === "[false,false,false]" && s7.labelAfter === "Simpan permainan" && J(s7.afterSaves) === '[3,"TITLE"]' && s7.hp > 0, s7);

  const s8 = await ev(async () => {
    const H = __r, T = H.T, out = {}, $ = (id) => document.getElementById(id);
    const ids = ["opt-autotiming", "btn-backup-image", "btn-restore-image", "btn-check-image", "btn-backup-file", "btn-restore-file"];
    const settings = () => { UI.switchScreen("MENU"); UI.openPanel("settings"); return ids.map((i) => $(i).disabled); };
    const label = () => $("opt-autotiming").parentNode.querySelector("span").textContent;
    const labels = () => [label()].concat(ids.slice(1).map((i) => $(i).textContent));
    const aClick = HTMLAnchorElement.prototype.click, inClick = HTMLInputElement.prototype.click;
    const dls = []; let picks = 0, pngFile = null, txtFile = null;
    HTMLAnchorElement.prototype.click = function () {
      if (this.hasAttribute("download")) { dls.push({ name: this.download, href: this.href }); return; }
      return aClick.apply(this, arguments);
    };
    HTMLInputElement.prototype.click = function () {
      if (this.type === "file") {
        picks++;
        const f = this.accept === "image/*" ? pngFile : txtFile;
        if (f) { const dt = new DataTransfer(); dt.items.add(f); this.files = dt.files; this.dispatchEvent(new Event("change")); }
        return;
      }
      return inClick.apply(this, arguments);
    };
    try {
      H.fresh(); Sistem.state.world.coins = 4321; Sistem.save();
      const auto0 = Sistem.state.meta.autoTiming;
      settings();
      $("btn-backup-file").click();
      $("btn-backup-image").click();
      await H.wait(() => dls.length === 2, "unduh cadangan awal");
      const txtBlob = await fetch(dls[0].href).then((r) => r.blob());
      const pngBlob = await fetch(dls[1].href).then((r) => r.blob());
      txtFile = new File([txtBlob], dls[0].name, { type: "text/plain" });
      pngFile = new File([pngBlob], dls[1].name, { type: "image/png" });
      Sistem.state.world.coins = 7; Sistem.save();
      // Klik lewat kontrol mati, lalu klik paksa: save, state, unduhan, pemilih, dan sakelar tidak boleh jalan.
      const press = async () => {
        const n = H.saves, raw = localStorage.getItem("aeterna_pwa_save_v3"), st = Sistem.state;
        dls.length = 0; picks = 0;
        ids.forEach((i) => { $(i).click(); $(i).disabled = false; $(i).click(); });
        await H.sleep(40);
        const yes = document.querySelector("#panel-confirm .btn.primary");
        if (yes) { yes.click(); await H.sleep(20); }
        return [H.saves - n, localStorage.getItem("aeterna_pwa_save_v3") === raw, Sistem.state === st && st.world.coins === 7, st.meta.autoTiming === auto0, $("opt-autotiming").checked === Boolean(auto0), dls.length === 0 && picks === 0];
      };
      H.fight(); out.battle = [settings(), await press()]; settings(); out.label = labels();
      UI.switchScreen("BATTLE"); H.lose(); await H.choice(); out.choice = [settings(), await press()];
      // Ulangi: tetap terkunci di percobaan berikutnya
      UI.switchScreen("BATTLE"); H.btn("battle-retry").click(); T.manual(true); out.again = [settings(), await press()];
      UI.switchScreen("BATTLE"); H.lose(); await H.choice(); H.withdraw(); await H.done();
      out.after = settings(); out.labelAfter = labels();
      $("opt-autotiming").click(); out.auto = Sistem.state.meta.autoTiming === !auto0; $("opt-autotiming").click();
      dls.length = 0; $("btn-backup-file").click(); $("btn-backup-image").click();
      await H.wait(() => dls.length === 2, "unduh sesudah laga");
      out.exported = (await fetch(dls[0].href).then((r) => r.text())).length > 100 && dls.length === 2;
      $("btn-restore-image").click();
      await H.wait(() => document.querySelector("#panel-confirm .btn.primary"), "konfirmasi pulihkan gambar");
      document.querySelector("#panel-confirm .btn.primary").click(); await H.sleep(20);
      const coinsImg = Sistem.state.world.coins;
      Sistem.state.world.coins = 9;
      $("btn-restore-file").click();
      await H.wait(() => document.querySelector("#panel-confirm .btn.primary"), "konfirmasi pulihkan berkas");
      document.querySelector("#panel-confirm .btn.primary").click(); await H.sleep(20);
      out.coins = [coinsImg, Sistem.state.world.coins];
      return out;
    } finally {
      HTMLAnchorElement.prototype.click = aClick;
      HTMLInputElement.prototype.click = inClick;
    }
  });
  const locked8 = J([[true, true, true, true, true, true], [0, true, true, true, true, true]]);
  check("Saat laga, di layar Ulangi/Mundur, dan sesudah Ulangi: Auto-timing dan kelima tombol cadangan terkunci (save, state, unduhan, dan pemilih tidak jalan)", [s8.battle, s8.choice, s8.again].every((x) => J(x) === locked8) && s8.label.every((x) => /terkunci saat bertarung/.test(x)), s8);
  check("Sesudah laga selesai: Auto-timing dan kelima tombol cadangan berfungsi lagi", J(s8.after) === "[false,false,false,false,false,false]" && s8.labelAfter[0] === "Auto-timing QTE" && s8.labelAfter.every((x) => !/terkunci saat bertarung/.test(x)) && s8.auto && s8.exported && J(s8.coins) === "[4321,4321]", s8);

  const err = await pool.errors();
  check("Tanpa galat konsol", !err.length, err.slice(0, 5));
  await pool.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log("\nHasil: " + (results.length - fail) + "/" + results.length + " lulus.");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
