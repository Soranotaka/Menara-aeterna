/* SIM-RZ18d: uji kait simulasi.
 * (1) Semua penimpa dimatikan (V0): salinan tempur.js berkait (kait SIM-RZ18c + 5 kait V4) memberi urutan giliran,
 *     hasil, dan HP akhir yang sama persis dengan tempur.js asli (benih sama), solo dan regu 2/3/4, bos, mini bos, mob.
 * (2) Aturan V4 butir 1-5 bekerja seperti yang ditulis kartu; aturan V3 yang tidak diubah tetap.
 *   node tests/sim_rz18d_uji.js
 * Turunan tests/sim_rz18c_uji.js.
 */
"use strict";
const sim = require("./sim_rz18d.js");
let fail = 0;
const ok = (c, m) => { console.log((c ? "LULUS " : "GAGAL ") + m); if (!c) fail++; };

const EQ_CONDS = [
  { enemy: "eboss_l5", profile: "P-L5a", compLv: 7, party: ["toma", "nata", "kensei"] },
  { enemy: "eboss_l5", profile: "P-L5b", compLv: 7, party: [] },
  { enemy: "boss_l10", profile: "P-L10a", compLv: 9, party: [] },
  { enemy: "boss_l10", profile: "P-L10a", compLv: 9, party: ["shiori", "kensei"] },
  { enemy: "chief5", profile: "P-L5b", compLv: 7, party: [] },
  { enemy: "chief9", profile: "P-L5a", compLv: 7, party: [] },
  { enemy: "sentinel9", profile: "P-L5a", compLv: 7, party: [] },
  { enemy: "sentinel5", profile: "P-L5a", compLv: 7, party: ["nata"] },
  { enemy: "sentinel5", profile: "P-L5b", compLv: 7, party: ["nata", "kensei"] },
  { enemy: "gate10", profile: "P-L10a", compLv: 9, party: ["toma", "nata", "shiori"] },
  { enemy: "wolf_elite10", profile: "P-L10a", compLv: 9, party: [] },
  { enemy: "raider_mob5", profile: "P-L5a", compLv: 7, party: [] }
];

async function seqs(nopatch) {
  if (nopatch) process.env.SIM_NOPATCH = "1"; else delete process.env.SIM_NOPATCH;
  const pool = await sim.openPool(1);
  try {
    return await pool.run((conds) => {
      window.__SIM.keepSeq = true;
      return conds.map((c) => window.__rz18d.runBatch([c], { v2: false }, 8, 5)[0].res.map((r) => [r.seq, r.win, r.soraHpLeft, r.enemyHpEnd, r.soraTurns, r.bossActs, JSON.stringify(r.initAv)].join("/")));
    }, EQ_CONDS);
  } finally { await pool.close(); }
}

(async () => {
  const a = await seqs(true), b = await seqs(false);
  delete process.env.SIM_NOPATCH;
  ok(JSON.stringify(a) === JSON.stringify(b), "V0 berkait (semua penimpa mati) = tempur.js asli (" + EQ_CONDS.length + " kondisi x 8 laga: AV awal, urutan giliran, menang, HP akhir Sora & musuh)");
  if (JSON.stringify(a) !== JSON.stringify(b)) a.forEach((x, i) => { if (JSON.stringify(x) !== JSON.stringify(b[i])) console.log("  beda:", JSON.stringify(EQ_CONDS[i]), x[0], "|", b[i][0]); });

  // V3 di skrip ini (V4 mati) = SIM-RZ18c (skrip cabang claude/sim-rz18c), benih sama.
  const v3seq = async (mod, key) => {
    const pool = await mod.openPool(1);
    try {
      return await pool.run((a) => { window.__SIM.keepSeq = true; return a.conds.map((c) => window[a.key].runBatch([c], a.prm, 6, 5)[0].res.map((r) => [r.seq, r.win, r.soraHpLeft, r.enemyHpEnd].join("/"))); },
        { conds: EQ_CONDS, prm: sim.V3_FIXED, key });
    } finally { await pool.close(); }
  };
  const c3 = await v3seq(require("./sim_rz18c.js"), "__rz18c"), d3 = await v3seq(sim, "__rz18d");
  ok(JSON.stringify(c3) === JSON.stringify(d3), "V3 (angka SIM-RZ18c) di skrip SIM-RZ18d = skrip SIM-RZ18c (" + EQ_CONDS.length + " kondisi x 6 laga)");

  const pool = await sim.openPool(1);
  try {
    const r = await pool.run((prm) => {
      const T = Tempur._test, SIM = window.__SIM, R = window.__rz18d;
      const out = {};
      const setup = (p, enemy, party, pk) => {
        R.applyParams(p);
        const pr = R.buildProfile(pk || "P-L5a", pk === "P-L10a" ? 9 : 7);
        Sistem.state.roster = JSON.parse(JSON.stringify(pr.roster));
        Sistem.state.world.activeParty = ["sora"].concat(party || []);
        Tempur.start({ devTest: true, zone: 1, floor: enemy.level, canFlee: false, enemies: [enemy] }, function () {});
        T.manual(true);
        return T.B;
      };
      const sk = (id, skill, grade) => T.skillGraded(id, skill, 0, grade);
      const SENT5 = { speciesId: "mon_z1_sentinel", tier: "MINI_BOSS", level: 5 };
      const SENT9 = { speciesId: "mon_z1_sentinel", tier: "MINI_BOSS", level: 9 };
      const GATE10 = { speciesId: "mon_z1_sentinel", tier: "MINI_BOSS", level: 10 };
      const CHIEF5 = { speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 5 };
      const CHIEF9 = { speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 9 };
      const EB = { bossId: "eboss_l5", level: 5 };
      const LB = { bossId: "boss_l10", level: 10 };
      let B, e;
      const tokOf = (BB, x) => BB.ctbTokens.filter((t) => t.unit === x);
      const pctMove = (BB, x, fn) => { const a0 = tokOf(BB, x).map((t) => t.av); fn(); const b0 = tokOf(BB, x).map((t) => t.av); return b0.map((v, i) => Math.round((v - a0[i]) / (10000 / x.baseSpd) * 100)); };
      const nearIdx = (BB, x) => { const av = tokOf(BB, x).map((t) => t.av); return av.indexOf(Math.min(...av)); };

      // Butir 3: Break dasar 5 untuk mini bos Lv9-10 (isian objek); Penjaga D5 dan Kepala Penjarah Lv5 tetap 4.
      const parties = [[], ["toma"], ["toma", "nata"], ["toma", "nata", "shiori"]];
      out.brk = {};
      [["SENT5", SENT5], ["SENT9", SENT9], ["GATE10", GATE10], ["CHIEF5", CHIEF5], ["CHIEF9", CHIEF9], ["EB", EB], ["LB", LB]].forEach(([k, en]) => {
        out.brk[k] = parties.map((p) => { const BB = setup(prm.V4, en, p); const x = BB.enemies[0]; const o = [x.maxBreak, x.slots]; Tempur.stop(); return o; });
        out.brk[k + "_v3"] = parties.map((p) => { const BB = setup(prm.V3, en, p); const x = BB.enemies[0]; const o = [x.maxBreak, x.slots, x.maxHp]; Tempur.stop(); return o; });
      });

      // Butir 2: token awal party tersebar: anggota ke-k dari n di (0,5 + k/n) x baseAv (+ jitter 0-3 AV). V3: semua 0,5.
      const spread = (p) => {
        const BB = setup(p, EB, ["toma", "nata", "shiori"]);
        const o = BB.allies.map((u) => { const t = tokOf(BB, u)[0]; const base = 10000 / u.baseSpd; return [u.id, Math.round((t.av / base) * 1000) / 1000, Math.round(3 / base * 1000) / 1000]; });
        const eb = 10000 / BB.enemies[0].baseSpd;
        const en = tokOf(BB, BB.enemies[0]).map((t) => [Math.round(t.av / eb * 1000) / 1000, Math.round(3 / eb * 1000) / 1000]);
        Tempur.stop();
        return { allies: o, enemy: en };
      };
      out.spread4 = spread(prm.V4); out.spread3 = spread(prm.V3);
      { const BB = setup(prm.V4, EB, []); const t = tokOf(BB, BB.allies[0])[0]; const bs = 10000 / BB.allies[0].baseSpd; out.spreadSolo = [Math.round(t.av / bs * 1000) / 1000, Math.round(3 / bs * 1000) / 1000]; Tempur.stop(); }

      // Butir 4: mundur giliran ke musuh hanya menggeser SATU token terdekat. Pengendali Jarak Perfect (25%), Nata (15%).
      B = setup(prm.V4, SENT5, ["nata", "toma"]); e = B.enemies[0];
      out.gbNear = nearIdx(B, e); out.gb1 = pctMove(B, e, () => sk("sora", "sora_guardbreak", "PERFECT"));
      // Butir 5: kunci: kedua kalinya ditolak; sesudah musuh BERAKSI (onTurnStart) terbuka lagi; giliran bangkit Broken tidak membuka.
      out.gb2 = pctMove(B, e, () => sk("sora", "sora_guardbreak", "PERFECT"));
      e.broken = true; SIM.onTurnStart(e, B); e.broken = false;
      out.gbAfterBrokenTurn = pctMove(B, e, () => sk("sora", "sora_guardbreak", "PERFECT"));
      SIM.onTurnStart(e, B); e.breakGauge = e.maxBreak; // isi ulang Break agar Pengendali Jarak ke-4 tidak memicu Broken
      out.gbNear3 = nearIdx(B, e); out.gb3 = pctMove(B, e, () => sk("sora", "sora_guardbreak", "PERFECT"));
      Tempur.stop();
      B = setup(prm.V4, EB, ["nata", "toma"]); e = B.enemies[0];
      out.nataNear = nearIdx(B, e); out.nata1 = pctMove(B, e, () => sk("nata", "nata_bash", "PERFECT"));
      Tempur.stop();
      // V3 pembanding: semua token mundur.
      B = setup(prm.V3, SENT5, ["nata", "toma"]); e = B.enemies[0];
      out.gbV3 = pctMove(B, e, () => sk("sora", "sora_guardbreak", "PERFECT"));
      Tempur.stop();

      // Butir 5: dorongan Broken ikut kunci. (a) kunci kosong: dorongan 15% satu token, kunci terpakai.
      B = setup(prm.V4, EB, ["nata"]); e = B.enemies[0];
      SIM.run = { enemy: e, lostTok: {}, dmgBy: {}, dmgTo: {}, dmgToSora: 0, dmgToComp: 0, pushBlocked: 0, capDelay: 0, delayBlocked: 0, delayBlockedSora: 0, brokenAt: [], brokenAtAv: [], brokenSrc: [], soraTurns: 0, elapsedAv: 0 };
      out.pushNear = nearIdx(B, e);
      e.breakGauge = 1; out.pushA = pctMove(B, e, () => sk("sora", "sora_heavy", "GOOD")); out.pushAbroken = e.broken; out.pushAlock = !!e.__delayedOnce;
      // (b) kunci sudah dipakai Nata: Broken tetap terjadi (slot bangkit hilang), dorongan dilewati.
      e.broken = false; e.__brokenCount = 0; e.__breakImmune = false; e.breakGauge = e.maxBreak; SIM.onTurnStart(e, B);
      out.lockByNata = pctMove(B, e, () => sk("nata", "nata_bash", "PERFECT"));
      e.breakGauge = 1; out.pushB = pctMove(B, e, () => sk("sora", "sora_heavy", "GOOD")); out.pushBbroken = e.broken; out.pushBlocked = SIM.run.pushBlocked;
      SIM.run = null;
      Tempur.stop();
      // (c) Pengendali Jarak Perfect yang memicu Broken: dorongan 15% memakai kunci, bonus Perfect 25% ditolak.
      B = setup(prm.V4, SENT5, ["nata", "toma"]); e = B.enemies[0];
      out.gbBrkNear = nearIdx(B, e); e.breakGauge = 1;
      out.gbBrk = pctMove(B, e, () => sk("sora", "sora_guardbreak", "PERFECT")); out.gbBrkBroken = e.broken;
      Tempur.stop();

      // Butir 1: batas 3 aksi beruntun. Token party dijauhkan (AV 100000); bos 3 slot bertindak terus.
      const capRun = (p) => {
        const BB = setup(p, LB, ["toma", "nata"], "P-L10a"); const x = BB.enemies[0];
        BB.ctbTokens.forEach((t) => { if (t.unit.side === "ALLY") t.av = 100000; });
        const seq = [];
        for (let i = 0; i < 9 && BB.active; i++) {
          T.nextTurn();
          const u = BB.activeUnit;
          if (u === x) { seq.push("B"); T.finishParry(); }
          else if (u && u.side === "ALLY") { seq.push("S"); if (BB.phase === "PLAYER_INPUT") T.basicAttack(u.id, 0); }
        }
        Tempur.stop();
        return seq.join("");
      };
      out.capV4 = capRun(prm.V4); out.capV3 = capRun(prm.V3);
      R.applyParams({ v2: false });
      return out;
    }, { V3: sim.V3_FIXED, V4: sim.V4 });
    console.log(JSON.stringify(r));
    const S = [1, 1.55, 2.05, 2.5];
    const exp = (b) => JSON.stringify(S.map((m) => Math.round(b * m)));
    const br = (k) => JSON.stringify(r.brk[k].map((x) => x[0]));
    ok(br("SENT9") === exp(5) && br("CHIEF9") === exp(5) && br("GATE10") === exp(5), "V4 butir 3: Break dasar 5 untuk Penjaga Lv9, Kepala Penjarah Lv9, Ksatria Penjaga L10 " + br("SENT9") + " " + br("GATE10"));
    ok(br("SENT5") === exp(4) && br("CHIEF5") === exp(4) && br("EB") === exp(5) && br("LB") === exp(7), "V4: Penjaga D5 dan Kepala Penjarah Lv5 tetap 4; Extra Boss 5; Bos Labirin 7 " + [br("SENT5"), br("EB"), br("LB")].join(" "));
    ok(["SENT5", "SENT9", "GATE10", "EB", "LB"].every((k) => JSON.stringify(r.brk[k].map((x) => x[1])) === "[2,2,3,3]"), "V4: slot 2/2/3/3 tetap");
    ok(JSON.stringify(r.brk.SENT9_v3.map((x) => x[0])) === exp(4), "V3 pembanding: Penjaga Lv9 Break dasar 4 " + JSON.stringify(r.brk.SENT9_v3.map((x) => x[0])));
    const sp = r.spread4.allies;
    ok(sp.every((x, k) => x[1] >= 0.5 + k / 4 - 1e-3 && x[1] <= 0.5 + k / 4 + x[2] + 1e-3), "V4 butir 2: token awal anggota ke-k dari 4 di (0,5 + k/4) x baseAv " + JSON.stringify(sp.map((x) => x[0] + " " + x[1])));
    ok(r.spread3.allies.every((x) => x[1] >= 0.5 - 1e-3 && x[1] <= 0.5 + x[2] + 1e-3), "V3 pembanding: semua anggota mulai di 0,5 " + JSON.stringify(r.spread3.allies.map((x) => x[1])));
    const inS = (x, lo, j) => x >= lo - 1e-3 && x <= lo + j + 1e-3;
    ok([r.spread4.enemy, r.spread3.enemy].every((en) => en.every((x, s) => inS(x[0], 0.5 + s / 3, x[1]))), "V4 = V3: token bos di (0,5 + s/3) x baseAv " + JSON.stringify(r.spread4.enemy.map((x) => x[0])));
    ok(inS(r.spreadSolo[0], 0.5, r.spreadSolo[1]), "V4: solo tetap 0,5 (" + r.spreadSolo[0] + ")");
    const onlyNear = (arr, idx, v) => arr.every((x, i) => x === (i === idx ? v : 0));
    ok(r.gb1.length === 3 && onlyNear(r.gb1, r.gbNear, 25), "V4 butir 4: Pengendali Jarak Perfect hanya token terdekat +25% " + JSON.stringify(r.gb1));
    ok(r.nata1.length === 3 && onlyNear(r.nata1, r.nataNear, 15), "V4 butir 4: Nata Perfect hanya token terdekat +15% " + JSON.stringify(r.nata1));
    ok(r.gbV3.every((x) => x === 25), "V3 pembanding: semua token +25% " + JSON.stringify(r.gbV3));
    ok(r.gb2.every((x) => x === 0) && r.gbAfterBrokenTurn.every((x) => x === 0) && onlyNear(r.gb3, r.gbNear3, 25),
      "V4 butir 5: kunci: ke-2 ditolak, giliran bangkit Broken tidak membuka, aksi musuh membuka " + JSON.stringify([r.gb2, r.gbAfterBrokenTurn, r.gb3]));
    ok(onlyNear(r.pushA, r.pushNear, 15) && r.pushAbroken && r.pushAlock, "V4 butir 5: dorongan Broken 15% satu token dan memakai kunci " + JSON.stringify(r.pushA));
    ok(r.lockByNata.some((x) => x === 15) && r.pushB.every((x) => x === 0) && r.pushBbroken && r.pushBlocked === 1, "V4 butir 5: kunci sudah dipakai: Broken tetap, dorongan dilewati " + JSON.stringify([r.lockByNata, r.pushB]));
    ok(r.gbBrkBroken && onlyNear(r.gbBrk, r.gbBrkNear, 15), "V4: Pengendali Jarak Perfect pemicu Broken: dorongan 15% saja, bonus Perfect 25% ditolak " + JSON.stringify(r.gbBrk));
    ok(/^BBBS/.test(r.capV4) && !/BBBB/.test(r.capV4), "V4 butir 1: aksi ke-4 ditunda sampai anggota regu beraksi: " + r.capV4);
    ok(/BBBB/.test(r.capV3), "V3 pembanding: tanpa batas: " + r.capV3);
  } finally { await pool.close(); }
  console.log(fail ? fail + " GAGAL" : "SEMUA LULUS");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
