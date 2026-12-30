/* Uji otomatis PE-10b butir A (P0 v3.10 + v3.11): EXP per level, pengurang EXP, ATK per tingkat, drop mat_z<Z>_e,
 * FP awal gear, CRIT dasar. Kode asli. Bahaya dan panjang laga ada di tests/pe10b_ukur.js.
 * Jalankan dari akar repo:  node tests/pe10b_uji.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const U = require("./pe10a_ukur.js");

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + JSON.stringify(info)));
}
const J = JSON.stringify;
const ATK = { MOB: 1.7, ELITE: 2.3, MINI_BOSS: 2.75, EXTRA_BOSS: 3.4, LABYRINTH_BOSS: 2.45 };

(async () => {
  const pool = await U.openPool(1), ev = (fn, a) => pool.run(fn, a === undefined ? null : a);
  await ev(() => {
    const real = crypto.getRandomValues.bind(crypto), T = Tempur._test;
    const wait = (f, what) => new Promise((ok, no) => { let n = 0; const t = setInterval(() => { if (f()) { clearInterval(t); ok(); } else if (n++ > 400) { clearInterval(t); no(new Error("lama: " + what)); } }, 25); });
    Cerita.trigger = (e, done) => setTimeout(() => done({ played: false }), 0);
    Cerita.checkQuestTriggers = (done) => setTimeout(() => done({ played: false }), 0);
    const H = window.__h = { wait, T,
      rng(r) { crypto.getRandomValues = r === null ? real : (b) => { for (let i = 0; i < b.length; i++) b[i] = Math.floor(r * 4294967295); return b; }; },
      fresh(party) { Tempur.stop(); Sistem.newGame("STANDARD"); (party || []).forEach((id) => Sistem.recruitCompanion(id)); Sistem.setActiveParty(["sora"].concat(party || []), party ? "DUNGEON" : null); },
      acc(charId) { Sistem.state.roster[charId || "sora"].equip.acc = { uid: "uji_acc_" + (charId || "sora"), baseId: "acc", name: "Uji", slot: "acc", subtype: "acc", zone: 1, grade: "RARE", reinforce: 0, uniqueEffect: "ue_acc_fp" }; },
      fight(extra) { Tempur.start(Object.assign({ zone: 1, floor: 3, canFlee: false, enemies: [{ speciesId: "mon_z1_wolf", level: 1 }] }, extra || {}), () => {}); T.manual(true); },
      fp() { return T.B.allies.map((a) => a.id + ":" + a.fp + "/" + a.maxFp).join(); },
      btn: (id) => document.querySelector("#battle-actions #" + id),
      lose() { T.B.allies.slice().forEach((a) => { if (a.alive) T.damage(a, 9999999); }); if (T.B.active && T.B.phase !== "ENDED") T.nextTurn(); },
      win() { for (let i = 0; i < 12 && T.B.active && T.B.phase !== "ENDED"; i++) { T.B.actionSeq++; T.killEnemies(); } },
      choice: () => wait(() => H.btn("battle-retry"), "pilihan Ulangi/Mundur") };
  });

  console.log("A1. EXP naik level");
  const a1 = await ev(() => {
    const S = Sistem, out = {};
    out.need = [1, 2, 7, 10, 50, 99, 100].map((l) => S.expToNextLevel(l));
    out.all = Array.from({ length: 99 }, (_, i) => i + 1).every((l) => S.expToNextLevel(l) === 200 * l);
    __h.fresh(); const c = S.state.roster.sora, seen = [];
    S.addExp(199); seen.push([c.lv, c.exp]); S.addExp(1); seen.push([c.lv, c.exp]); S.addExp(400 + 600 + 5); seen.push([c.lv, c.exp]);
    out.seen = seen;
    c.lv = 99; c.exp = 0; S.state.world.zone = 10; S.addExp(99999); out.cap = [c.lv, c.exp];
    return out;
  });
  check("expToNextLevel(L) = 200 x L untuk Lv 1-99; Lv 100 = 0", a1.all && J(a1.need) === "[200,400,1400,2000,10000,19800,0]", a1.need);
  check("addExp: 199 belum naik, 200 naik ke Lv 2, +1005 naik ke Lv 4 sisa 5; berhenti di Lv 100", J(a1.seen) === "[[1,199],[2,0],[4,5]]" && J(a1.cap) === "[100,0]", a1);

  console.log("A2. Pengurang EXP");
  const a2 = await ev(() => {
    const S = Sistem, st = () => S.state, out = {};
    const gain = (lv, zone, run) => { __h.fresh(); st().roster.sora.lv = lv; st().roster.sora.exp = 0; st().world.zone = zone; return run(); };
    const add = (lv, zone) => gain(lv, zone, () => S.addExp(100).gains.sora.expGained);
    out.z1 = [1, 5, 10, 11, 13, 14, 16, 17, 30].map((l) => add(l, 1));
    out.z2 = [1, 10, 20, 21, 23, 24, 26, 27].map((l) => add(l, 2));
    // Lantai dan level musuh tidak berpengaruh.
    const battle = (lv, floor, enemyLevel) => gain(lv, 1, () => { st().world.floor = floor; return S.applyBattleResult({ outcome: "WIN", expTotal: 100, coinsTotal: 0, enemyLevel, drops: [] }).expResult.gains.sora.expGained; });
    out.battle = [battle(10, 1, 1), battle(10, 10, 30), battle(12, 1, 1), battle(12, 10, 30)];
    out.quest = [1, 10].map((f) => gain(12, 1, () => { st().world.floor = f; const c = st().roster.sora; S.grantLoot({ exp: 100 }, "QUEST"); return c.exp; }));
    __h.fresh(); S.recruitCompanion("toma"); S.recruitCompanion("nata"); S.setActiveParty(["sora", "toma"], "DUNGEON");
    st().roster.nata.lv = 11; st().roster.toma.lv = 11;
    const g = S.addExp(1000).gains; out.reserve = [g.sora.expGained, g.toma.expGained, g.nata.expGained, g.nata.isReserve];
    return out;
  });
  check("Zona 1 (T = 10): Lv <= 10 100%, 11-13 60%, 14-16 25%, >= 17 10%", J(a2.z1) === "[100,100,100,60,60,25,25,10,10]", a2.z1);
  check("Zona 2 (T = 20): batas ikut bergeser, tanpa bonus untuk level rendah", J(a2.z2) === "[100,100,100,60,60,25,25,10]", a2.z2);
  check("Lantai dan level musuh tidak mengubah EXP (laga dan hadiah quest)", J(a2.battle) === "[100,100,60,60]" && J(a2.quest) === "[60,60]", a2);
  check("Reserve EXP companion 75%, dikalikan pengurangnya sendiri (Lv 11: 60% x 75% = 45%)", J(a2.reserve) === "[1000,600,450,true]", a2.reserve);

  console.log("A3. ATK per tingkat");
  const a3 = await ev(() => {
    const D = AeternaData, out = { data: {}, battle: {} };
    Object.keys(D.ENEMY_CLASS_MULTS).forEach((k) => { out.data[k] = D.ENEMY_CLASS_MULTS[k].atk; });
    const one = (e) => { __h.fight({ devTest: true, enemies: [e] }); const x = __h.T.B.enemies[0], r = [x.tier, x.baseAtk]; Tempur.stop(); return r; };
    __h.fresh();
    [{ speciesId: "mon_z1_wolf", level: 5 }, { speciesId: "mon_z1_wolf", tier: "ELITE", level: 5 }, { speciesId: "mon_z1_sentinel", tier: "MINI_BOSS", level: 5 }, { bossId: "eboss_l5", level: 5 }, { bossId: "boss_l10", level: 5 }]
      .forEach((e) => { const r = one(e); out.battle[r[0]] = r[1]; });
    return out;
  });
  const expAtk = {}; Object.keys(ATK).forEach((k) => { expAtk[k] = Math.round((18 + 5 * 4.2) * ATK[k]); });
  check("ENEMY_CLASS_MULTS.atk: MOB 1,7 (FIX-5), ELITE 2,3, MINI_BOSS 2,75, EXTRA_BOSS 3,4, LABYRINTH_BOSS 2,45", J(a3.data) === J(ATK), a3.data);
  check("ATK musuh Lv 5 di tempur = ATK dasar x pengali (" + Object.values(expAtk).join("/") + ")", Object.keys(ATK).every((k) => a3.battle[k] === expAtk[k]), a3.battle);
  const src = fs.readFileSync(path.join(__dirname, "../js/tempur.js"), "utf8").split("const FALLBACK_CLASS_MULTS = ")[1].split("};")[0] + "}";
  const fb = new Function("return " + src)();
  check("Tabel cadangan tempur.js: atk dan matEDropPct sama dengan data", Object.keys(ATK).every((k) => fb[k].atk === ATK[k]) && fb.ELITE.matEDropPct === 25 && fb.MINI_BOSS.matEDropPct === 50, fb);

  console.log("A4. Drop mat_z<Z>_e"); // relik (Perbaikan 1A) diuji di tests/perbaikan1a_uji.js
  const a4 = await ev(() => {
    const M = AeternaData.ENEMY_CLASS_MULTS, out = {};
    __h.fresh();
    out.data = Object.keys(M).map((k) => M[k].matEDropPct === undefined ? null : M[k].matEDropPct);
    const drop = (e, r) => { __h.fight({ devTest: true, enemies: [e] }); __h.rng(r); __h.win(); __h.rng(null); const d = __h.T.B.drops.filter((x) => /^mat_/.test(x.id)).map((x) => x.id).join(); Tempur.stop(); return d; };
    const elite = { speciesId: "mon_z1_wolf", tier: "ELITE", level: 5 }, mini = { speciesId: "mon_z1_sentinel", tier: "MINI_BOSS", level: 5 }, mob = { speciesId: "mon_z1_wolf", level: 5 };
    out.elite = [drop(elite, 0.24), drop(elite, 0.26)]; out.mini = [drop(mini, 0.49), drop(mini, 0.51)];
    out.mob = [drop(mob, 0.44), drop(mob, 0.46)]; out.boss = drop({ bossId: "eboss_l5", level: 5 }, 0.99);
    const keep = M.ELITE.matEDropPct; M.ELITE.matEDropPct = 90; out.fromData = drop(elite, 0.89); M.ELITE.matEDropPct = keep;
    let n = 0; for (let i = 0; i < 2000; i++) { __h.fight({ devTest: true, enemies: [elite] }); __h.win(); n += __h.T.B.drops.filter((x) => /^mat_/.test(x.id)).length; Tempur.stop(); } out.rate = n / 20;
    return out;
  });
  check("Data: ELITE 25, MINI_BOSS 50", J(a4.data) === "[null,25,50,null,null]", a4.data);
  check("ELITE jatuh di bawah 25%, MINI_BOSS di bawah 50%; 2.000 elite: " + a4.rate + "%", J(a4.elite) === '["mat_z1_e",""]' && J(a4.mini) === '["mat_z1_e",""]' && Math.abs(a4.rate - 25) <= 4, a4);
  check("rollEnemyDrop membaca data (90 -> jatuh di 0,89); mob (mat_u 45%) dan bos (mat_l) tetap", a4.fromData === "mat_z1_e" && J(a4.mob) === '["mat_z1_u",""]' && a4.boss === "mat_z1_l", a4);

  console.log("A5. FP awal gear");
  const a5 = await ev(async () => {
    const H = __h, T = H.T, st = () => Sistem.state, out = {};
    const start = (fp, gear) => { H.fresh(); if (gear) H.acc(); st().roster.sora.fp = fp; H.fight(); const r = H.fp(); Tempur.stop(); return r; };
    out.basic = [start(3, false), start(3, true), start(7, true), start(8, true), start(0, true)];
    // Hanya pemakai; dua laga berturut-turut sama-sama mendapat bonus.
    H.fresh(["toma"]); H.acc("toma"); st().roster.sora.fp = 2; st().roster.toma.fp = 2; H.fight(); out.toma = H.fp(); H.win(); await H.wait(() => !T.B.active, "selesai");
    H.fight(); out.second = H.fp(); Tempur.stop();
    // Ulangi: selalu dari snapshot.
    H.fresh(); H.acc(); st().roster.sora.fp = 3; out.retry = [];
    H.fight(); out.retry.push(H.fp());
    for (let i = 0; i < 3; i++) { H.lose(); await H.choice(); H.btn("battle-retry").click(); T.manual(true); out.retry.push(H.fp()); }
    Tempur.stop();
    // Duel: FP sesudah duel = sebelum duel.
    H.fresh(); H.acc(); st().roster.sora.fp = 3;
    H.fight({ duel: { limitPct: 50 }, enemies: [{ speciesId: "mon_z1_raider", tier: "MINI_BOSS", level: 3 }] }); out.duel = [H.fp()]; H.win(); await H.wait(() => !T.B.active, "duel selesai"); out.duel.push(st().roster.sora.fp);
    return out;
  });
  check("FP 3 + 2 = 5; 7 dan 8 dibatasi maxFp 8; 0 + 2 = 2; tanpa gear tetap 3", J(a5.basic) === J(["sora:3/8", "sora:5/8", "sora:8/8", "sora:8/8", "sora:2/8"]), a5.basic);
  check("Hanya pemakai gear yang mendapat bonus, di setiap laga", a5.toma === "sora:2/8,toma:4/8" && a5.second === "sora:2/8,toma:6/8", a5);
  check("Ulangi 3x: selalu FP snapshot 3 + 2 = 5, tidak menumpuk", a5.retry.length === 4 && a5.retry.every((x) => x === "sora:5/8"), a5.retry);
  check("Duel: bonus berlaku di dalam duel, FP kembali ke nilai sebelum duel", a5.duel[0] === "sora:5/8" && a5.duel[1] === 3, a5.duel);

  const trap = await ev(async () => {
    const H = __h, T = H.T, st = () => Sistem.state, out = {};
    const free = () => H.wait(() => { const s = Roaming.getState(); return s.active && !s.hold && !T.B.active; }, "kendali peta");
    const battle = (n) => H.wait(() => T.B.active && T.B.phase !== "ENDED" && (n === undefined || T.B.sessionId !== n), "laga mulai");
    H.fresh(); H.acc(); UI.switchScreen("ROAMING"); Roaming.start({ zone: 1, mapId: "test_obj", spawn: "default" }); await free();
    st().roster.sora.lv = 5; // FIX-3: EXP laga naik; hindari naik level di tengah uji (naik level mengisi penuh FP)
    st().roster.sora.fp = 3;
    Roaming._test.useObject("trap_test_obj_wave", { stepped: true }); await battle(); T.manual(true); out.w1 = H.fp();
    let sid = T.B.sessionId; H.win(); await battle(sid); T.manual(true); out.w2 = H.fp();
    H.lose(); await H.choice(); sid = T.B.sessionId; H.btn("battle-retry").click(); await battle(sid); T.manual(true); out.again1 = H.fp();
    sid = T.B.sessionId; H.win(); await battle(sid); T.manual(true); out.again2 = H.fp();
    H.win(); await free(); out.after = st().roster.sora.fp;
    return out;
  });
  check("Trap Zone: bonus hanya di gelombang pertama (5, lalu tetap 5); Ulangi dari gelombang 1 = 5 lagi", ["w1", "w2", "again1", "again2"].every((k) => trap[k] === "sora:5/8") && trap.after === 5, trap);

  console.log("A6. CRIT dasar");
  const a6 = await ev(() => {
    const S = Sistem, st = () => S.state, out = {}, H = __h; H.fresh(["toma", "shiori"]);
    const crit = (id, agi, ins) => { const c = st().roster[id]; c.stats.agi = agi; c.stats.ins = ins; return S.getDerivedStats(id).crit; };
    st().roster.sora.equip.acc = null;
    out.sora = [crit("sora", 5, 5), crit("sora", 5, 40), crit("sora", 20, 5)];
    out.soraIns = [5, 40].map((i) => { st().roster.sora.stats.ins = i; const d = S.getDerivedStats("sora"); return [d.insight, d.lanternRadius]; });
    ["toma", "shiori"].forEach((id) => { ["weapon", "armor", "offhand", "acc"].forEach((s) => { st().roster[id].equip[s] = null; }); st().roster[id].skills = {}; });
    out.toma = [crit("toma", 5, 3), crit("toma", 5, 13)];
    crit("shiori", 7, 7); out.shiori = [S.getDerivedStats("shiori").crit]; st().roster.shiori.skills = { shiori_keen: 1 }; const d = S.getDerivedStats("shiori"); out.shiori.push(d.crit, d.ins);
    // Gear: katana +3 CRIT, efek unik CRIT; keduanya sesudah rumus dasar.
    const w = AeternaData.UNIQUE_EFFECTS.weapon.find((u) => u.mod && u.mod.crit);
    st().roster.sora.stats = { might: 5, agi: 5, end: 5, ins: 5, res: 5 };
    st().roster.sora.equip.weapon = { uid: "w", baseId: "w", slot: "weapon", subtype: "katana", zone: 1, grade: "RARE", reinforce: 0, uniqueEffect: w ? w.id : null };
    out.gear = [S.getDerivedStats("sora").crit, 11 + 3 + (w ? w.mod.crit : 0)];
    return out;
  });
  check("Sora = 8,5 + Agility x 0,5; Insight tidak dihitung (11, 11, 18,5), lentera tetap memakai Insight", J(a6.sora) === "[11,11,18.5]" && a6.soraIns[1][1] > a6.soraIns[0][1] && a6.soraIns[1][0] === 40, a6);
  check("Companion = 5 + Agility x 0,5 + Insight AWAL x 0,7 + 5 per kelipatan 10 Insight (Perbaikan 1A; Toma 9,6 dan 14,6; Shiori 13,4; dengan Analis Celah Lv1 Insight 9 dan CRIT +4 = 17,4)", J(a6.toma) === "[9.6,14.6]" && J(a6.shiori) === "[13.4,17.4,9]", a6);
  check("Bonus CRIT gear ditambahkan sesudah rumus dasar", a6.gear[0] === a6.gear[1], a6.gear);

  const err = await pool.errors(); await pool.close();
  check("Tanpa galat konsol", !err.length, err.slice(0, 5));
  const fail = results.filter((r) => !r.ok).length;
  console.log("\nHasil: " + (results.length - fail) + "/" + results.length + " lulus.");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
