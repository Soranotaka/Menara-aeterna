/* SIM-RZ18: uji kait simulasi.
 * (1) V0 netral: salinan tempur.js berkait dengan __SIM.v1 = false memberi urutan giliran, HP akhir, dan hasil yang
 *     sama persis dengan tempur.js asli (benih sama).
 * (2) Aturan V1 butir 1, 3, 4, 7 bekerja seperti yang ditulis kartu.
 *   node tests/sim_rz18_uji.js
 */
"use strict";
const sim = require("./sim_rz18.js");
let fail = 0;
const ok = (c, m) => { console.log((c ? "LULUS " : "GAGAL ") + m); if (!c) fail++; };

async function seqs(nopatch) {
  if (nopatch) process.env.SIM_NOPATCH = "1"; else delete process.env.SIM_NOPATCH;
  const pool = await sim.openPool(1);
  try {
    return await pool.run((conds) => {
      window.__SIM.keepSeq = true;
      return conds.map((c) => window.__rz18.runBatch([c], { v1: false }, 6, 5)[0].res.map((r) => [r.seq, r.win, r.soraHpLeft, r.enemyHpEnd, r.dmgToSora].join("/")));
    }, [
      { enemy: "eboss_l5", profile: "P-L5a", compLv: 7, party: ["toma", "nata", "kensei"] },
      { enemy: "boss_l10", profile: "P-L10a", compLv: 9, party: [] },
      { enemy: "chief5", profile: "P-L5b", compLv: 7, party: [] },
      { enemy: "sentinel5", profile: "P-L5a", compLv: 7, party: ["nata", "shiori", "kensei"] }
    ]);
  } finally { await pool.close(); }
}

(async () => {
  const a = await seqs(true), b = await seqs(false);
  delete process.env.SIM_NOPATCH;
  // Tanpa kait, onDmg tidak terpanggil: bandingkan urutan, menang, HP akhir Sora & musuh saja.
  const strip = (x) => x.map((r) => r.map((s) => s.split("/").slice(0, 4).join("/")));
  ok(JSON.stringify(strip(a)) === JSON.stringify(strip(b)), "V0 berkait = tempur.js asli (4 kondisi x 6 laga, urutan giliran + HP akhir)");

  const pool = await sim.openPool(1);
  try {
    const r = await pool.run(() => {
      const T = Tempur._test, D = AeternaData, SIM = window.__SIM, R = window.__rz18;
      const out = {};
      const setup = (v1, enemy, party) => {
        R.applyParams(v1 ? { v1: true, soraDmg: 1, tier: { MINI_BOSS: { brk: 4 }, EXTRA_BOSS: { brk: 5 }, LABYRINTH_BOSS: { brk: 6 } } } : { v1: false });
        const pr = R.buildProfile("P-L5a", 7);
        Sistem.state.roster = JSON.parse(JSON.stringify(pr.roster));
        Sistem.state.world.activeParty = ["sora"].concat(party || []);
        Tempur.start({ devTest: true, zone: 1, floor: 5, canFlee: false, enemies: [enemy] }, function () {});
        T.manual(true);
        return T.B;
      };
      const ally = (B, id) => B.allies.find((a) => a.id === id);
      // Skill BREAK SLASH ke target lemah SLASH (eboss): V0 1+1 = 2 (+1 Perfect = 3); V1 = 2 (Perfect tidak menambah).
      let B = setup(true, { bossId: "eboss_l5", level: 5 }); let e = B.enemies[0];
      T.skillGraded("sora", "sora_heavy", 0, "PERFECT"); out.v1HeavyWeakPerfect = e.maxBreak - e.breakGauge; Tempur.stop();
      B = setup(false, { bossId: "eboss_l5", level: 5 }); e = B.enemies[0];
      T.skillGraded("sora", "sora_heavy", 0, "PERFECT"); out.v0HeavyWeakPerfect = e.maxBreak - e.breakGauge; Tempur.stop();
      // Skill BREAK 2 bukan kelemahan (nata_bash BLUNT ke eboss resist BLUNT): V1 = 1.
      B = setup(true, { bossId: "eboss_l5", level: 5 }, ["nata"]); e = B.enemies[0];
      T.skillGraded("nata", "nata_bash", 0, "GOOD"); out.v1BashNotWeak = e.maxBreak - e.breakGauge; Tempur.stop();
      // Serangan dasar & assist & parry penuh (+Razor 100%): V1 = 0.
      B = setup(true, { bossId: "eboss_l5", level: 5 }); e = B.enemies[0];
      T.basicAttack("sora", 0); out.v1Basic = e.maxBreak - e.breakGauge;
      B.supportGaugeOn = true; B.supportGauge = 100; B.assists = ["assist_squad"]; T.assist("assist_squad"); out.v1Assist = e.maxBreak - e.breakGauge;
      const P = T.attack(0, "mv_eboss_l5_bite", "sora");
      for (const bt of P.beats) { T.stepParryTo(bt.strikeAt - 30); T.input(); }
      const lp = T.finishParry(); out.v1FullParry = lp.fullParry; out.v1FullParryBreak = e.maxBreak - e.breakGauge; Tempur.stop();
      // Broken: token mundur 15% (V1) vs 30% (V0); kebal sesudah Broken kedua (V1).
      B = setup(true, { bossId: "eboss_l5", level: 5 }); e = B.enemies[0];
      const avBefore = B.ctbTokens.filter((t) => t.unit === e).map((t) => t.av);
      e.breakGauge = 1; T.skillGraded("sora", "sora_heavy", 0, "GOOD");
      const avAfter = B.ctbTokens.filter((t) => t.unit === e).map((t) => t.av);
      out.v1PushPct = Math.round((avAfter[0] - avBefore[0]) / (10000 / e.baseSpd) * 100);
      out.brokenCount1 = e.__brokenCount;
      e.broken = false; e.breakGauge = 1; T.skillGraded("sora", "sora_heavy", 0, "GOOD");
      out.brokenCount2 = e.__brokenCount; out.immune = !!e.__breakImmune;
      e.broken = false; e.breakGauge = e.maxBreak; T.skillGraded("sora", "sora_heavy", 0, "GOOD"); out.afterImmuneBreak = e.maxBreak - e.breakGauge; Tempur.stop();
      // Butir 7: mundur giliran companion (nata_bash Perfect AV +15%) hanya sekali di antara dua giliran musuh.
      B = setup(true, { bossId: "eboss_l5", level: 5 }, ["nata"]); e = B.enemies[0];
      const av0 = B.ctbTokens.filter((t) => t.unit === e)[0].av;
      T.skillGraded("nata", "nata_bash", 0, "PERFECT"); const av1 = B.ctbTokens.filter((t) => t.unit === e)[0].av;
      T.skillGraded("nata", "nata_bash", 0, "PERFECT"); const av2 = B.ctbTokens.filter((t) => t.unit === e)[0].av;
      out.delay1 = Math.round((av1 - av0) / (10000 / e.baseSpd) * 100); out.delay2 = Math.round((av2 - av1) / (10000 / e.baseSpd) * 100);
      Tempur.stop();
      R.applyParams({ v1: false });
      return out;
    });
    console.log(JSON.stringify(r));
    ok(r.v0HeavyWeakPerfect === 3, "V0: Tebasan Pembelah Perfect ke lemah SLASH = 3");
    ok(r.v1HeavyWeakPerfect === 2, "V1: Tebasan Pembelah Perfect ke lemah SLASH = 2 (bonus Perfect 0)");
    ok(r.v1BashNotWeak === 1, "V1: Hantam Perisai (BREAK 2) bukan kelemahan = 1");
    ok(r.v1Basic === 0 && r.v1Assist === 0, "V1: serangan dasar dan assist = 0");
    ok(r.v1FullParry === true && r.v1FullParryBreak === 0, "V1: parry penuh + Razor Timing 3 = 0");
    ok(r.v1PushPct === 15, "V1: Broken memundurkan token 15%");
    ok(r.brokenCount2 === 2 && r.immune && r.afterImmuneBreak === 0, "V1: kebal Break sesudah Broken kedua");
    ok(r.delay1 === 15 && r.delay2 === 0, "V1: mundur giliran companion tidak menumpuk");
  } finally { await pool.close(); }
  console.log(fail ? fail + " GAGAL" : "SEMUA LULUS");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
