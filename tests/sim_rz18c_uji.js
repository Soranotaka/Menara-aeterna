/* SIM-RZ18c: uji kait simulasi.
 * (1) V0 netral: salinan tempur.js berkait dengan __SIM.v2 = false memberi urutan giliran, hasil, dan HP akhir yang
 *     sama persis dengan tempur.js asli (benih sama), untuk solo dan regu 2/3/4 anggota, bos, mini bos, mob.
 * (2) Aturan V2 butir 1-8 bekerja seperti yang ditulis kartu.
 *   node tests/sim_rz18c_uji.js
 */
"use strict";
const sim = require("./sim_rz18c.js");
// SIM-RZ18c: uji SIM-RZ18b + aturan V3 (slot 2/2/3/3, tidak menumpuk untuk semua sumber termasuk Sora).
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
  { enemy: "gate10", profile: "P-L10a", compLv: 9, party: ["toma", "nata", "shiori"] },
  { enemy: "wolf_elite10", profile: "P-L10a", compLv: 9, party: [] }
];

async function seqs(nopatch) {
  if (nopatch) process.env.SIM_NOPATCH = "1"; else delete process.env.SIM_NOPATCH;
  const pool = await sim.openPool(1);
  try {
    return await pool.run((conds) => {
      window.__SIM.keepSeq = true;
      return conds.map((c) => window.__rz18c.runBatch([c], { v2: false }, 8, 5)[0].res.map((r) => [r.seq, r.win, r.soraHpLeft, r.enemyHpEnd, r.soraTurns, r.bossActs].join("/")));
    }, EQ_CONDS);
  } finally { await pool.close(); }
}

(async () => {
  const a = await seqs(true), b = await seqs(false);
  delete process.env.SIM_NOPATCH;
  ok(JSON.stringify(a) === JSON.stringify(b), "V0 berkait = tempur.js asli (" + EQ_CONDS.length + " kondisi x 8 laga: urutan giliran, menang, HP akhir Sora & musuh)");
  if (JSON.stringify(a) !== JSON.stringify(b)) a.forEach((x, i) => { if (JSON.stringify(x) !== JSON.stringify(b[i])) console.log("  beda:", JSON.stringify(EQ_CONDS[i]), x[0], "|", b[i][0]); });

  const pool = await sim.openPool(1);
  try {
    const r = await pool.run(() => {
      const T = Tempur._test, D = AeternaData, SIM = window.__SIM, R = window.__rz18c;
      const out = {};
      const P2 = { v2: true, v3: true, soraDmg: 1, tier: { MINI_BOSS: { brk: 4, hp: 1, z: 0 }, EXTRA_BOSS: { brk: 5, hp: 1.2, z: 0 }, LABYRINTH_BOSS: { brk: 6, hp: 1, z: 0 } } };
      const setup = (v2, enemy, party, pk) => {
        R.applyParams(v2 ? P2 : { v2: false });
        const pr = R.buildProfile(pk || "P-L5a", pk === "P-L10a" ? 9 : 7);
        Sistem.state.roster = JSON.parse(JSON.stringify(pr.roster));
        Sistem.state.world.activeParty = ["sora"].concat(party || []);
        Tempur.start({ devTest: true, zone: 1, floor: enemy.level, canFlee: false, enemies: [enemy] }, function () {});
        T.manual(true);
        return T.B;
      };
      const used = (e) => e.maxBreak - e.breakGauge;
      const sk = (id, skill, grade) => T.skillGraded(id, skill, 0, grade);
      const CHIEF = { speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 5 };
      const SENT = { speciesId: "mon_z1_sentinel", tier: "MINI_BOSS", level: 5 };
      const EB = { bossId: "eboss_l5", level: 5 };
      let B, e;
      // Butir 7: Tusukan Presisi BREAK[1]; PIERCE = kelemahan Kepala Penjarah -> 2.
      B = setup(true, CHIEF); e = B.enemies[0]; sk("sora", "sora_thrust", "PERFECT"); out.thrustChief = used(e); Tempur.stop();
      B = setup(false, CHIEF); e = B.enemies[0]; sk("sora", "sora_thrust", "PERFECT"); out.thrustChiefV0 = used(e); Tempur.stop();
      // Penjaga Batu Lonceng: lemah hanya BLUNT di V2; Pengendali Jarak (BLUNT, BREAK 2 + armored) -> 2; Tebasan (SLASH) -> 1.
      B = setup(true, SENT); e = B.enemies[0]; out.sentWeakV2 = e.weak.join(","); sk("sora", "sora_guardbreak", "PERFECT"); out.gbSent = used(e); Tempur.stop();
      B = setup(true, SENT); e = B.enemies[0]; sk("sora", "sora_heavy", "PERFECT"); out.heavySent = used(e); Tempur.stop();
      B = setup(false, SENT); e = B.enemies[0]; out.sentWeakV0 = e.weak.join(","); Tempur.stop();
      // Butir 1: serangan dasar, assist, parry penuh (+Razor Timing 3) = 0.
      B = setup(true, EB); e = B.enemies[0];
      T.basicAttack("sora", 0); out.basic = used(e);
      B.supportGaugeOn = true; B.supportGauge = 100; B.assists = ["assist_squad"]; T.assist("assist_squad"); out.assist = used(e);
      const P = T.attack(0, "mv_eboss_l5_bite", "sora");
      for (const bt of P.beats) { T.stepParryTo(bt.strikeAt - 30); T.input(); }
      const lp = T.finishParry(); out.fullParry = lp.fullParry; out.fullParryBreak = used(e); Tempur.stop();
      // Butir 3: Broken memundurkan hanya SATU token (terdekat) sebesar 15%; butir 2: kebal sesudah Broken kedua.
      B = setup(true, EB, ["nata"]); e = B.enemies[0];
      const toks = () => B.ctbTokens.filter((t) => t.unit === e).map((t) => t.av);
      const before = toks(); const near = before.indexOf(Math.min(...before));
      e.breakGauge = 1; sk("sora", "sora_heavy", "GOOD");
      const after = toks();
      out.pushPerToken = after.map((v, i) => Math.round((v - before[i]) / (10000 / e.baseSpd) * 100));
      out.pushNearIdx = near; out.slotsRegu = e.slots;
      out.bc1 = e.__brokenCount;
      e.broken = false; e.breakGauge = 1; sk("sora", "sora_heavy", "GOOD");
      out.bc2 = e.__brokenCount; out.immune = !!e.__breakImmune;
      e.broken = false; e.breakGauge = e.maxBreak; sk("sora", "sora_heavy", "GOOD"); out.afterImmune = used(e); Tempur.stop();
      // Butir 6: Break dasar x pengali regu (dibulatkan), slot 2 SOLO / 3 REGU, HP = skala regu kode x HP tambahan.
      const parties = [[], ["toma"], ["toma", "nata"], ["toma", "nata", "shiori"]];
      out.scale = {};
      [["MINI", SENT], ["EB", EB], ["LB", { bossId: "boss_l10", level: 10 }]].forEach(([k, en]) => {
        out.scale[k] = parties.map((p) => { const BB = setup(true, en, p); const x = BB.enemies[0]; const o = [x.maxBreak, x.slots, x.maxHp]; Tempur.stop(); return o; });
        out.scale[k + "_v0"] = parties.map((p) => { const BB = setup(false, en, p); const x = BB.enemies[0]; const o = [x.maxBreak, x.slots, x.maxHp]; Tempur.stop(); return o; });
      });
      // Butir 5: mundur giliran companion (nata_bash Perfect +15%) hanya sekali di antara dua giliran musuh.
      B = setup(true, EB, ["nata"]); e = B.enemies[0];
      const tk0 = B.ctbTokens.filter((t) => t.unit === e)[0];
      const av0 = tk0.av; sk("nata", "nata_bash", "PERFECT"); const av1 = tk0.av; sk("nata", "nata_bash", "PERFECT"); const av2 = tk0.av;
      out.delay1 = Math.round((av1 - av0) / (10000 / e.baseSpd) * 100); out.delay2 = Math.round((av2 - av1) / (10000 / e.baseSpd) * 100);
      Tempur.stop();
      // V3 butir 4: Sora juga terkunci. Pengendali Jarak Perfect (+25%) dua kali -> 25 lalu 0; Nata lalu Sora -> 15 lalu 0;
      // sesudah giliran musuh kunci terbuka lagi. V2 (tanpa v3): Sora tidak terkunci.
      const tokOf = (BB, x) => BB.ctbTokens.filter((t) => t.unit === x);
      const pctMove = (BB, x, fn) => { const a = tokOf(BB, x).map((t) => t.av); fn(); const b = tokOf(BB, x).map((t) => t.av); return b.map((v, i) => Math.round((v - a[i]) / (10000 / x.baseSpd) * 100)); };
      B = setup(true, SENT, ["nata", "toma"]); e = B.enemies[0];
      out.soraGb1 = pctMove(B, e, () => sk("sora", "sora_guardbreak", "PERFECT"));
      out.soraGb2 = pctMove(B, e, () => sk("sora", "sora_guardbreak", "PERFECT"));
      e.__delayedOnce = false; // = awal giliran musuh (runOne mereset di tiap giliran musuh)
      out.soraGb3 = pctMove(B, e, () => sk("sora", "sora_guardbreak", "PERFECT"));
      Tempur.stop();
      B = setup(true, SENT, ["nata", "toma"]); e = B.enemies[0];
      out.nataThenSora = [pctMove(B, e, () => sk("nata", "nata_bash", "PERFECT")), pctMove(B, e, () => sk("sora", "sora_guardbreak", "PERFECT"))];
      Tempur.stop();
      R.applyParams(Object.assign({}, P2, { v3: false }));
      Sistem.state.world.activeParty = ["sora", "nata", "toma"];
      Tempur.start({ devTest: true, zone: 1, floor: 5, canFlee: false, enemies: [SENT] }, function () {}); T.manual(true); B = T.B; e = B.enemies[0];
      out.v2SoraGb = [pctMove(B, e, () => sk("sora", "sora_guardbreak", "PERFECT")), pctMove(B, e, () => sk("sora", "sora_guardbreak", "PERFECT"))];
      Tempur.stop();
      // Butir 4: Solo Tempo hanya saat SOLO (perilaku kode).
      B = setup(true, EB); out.spdSolo = B.allies[0].baseSpd; Tempur.stop();
      B = setup(true, EB, ["toma"]); out.spdRegu = B.allies[0].baseSpd; Tempur.stop();
      // Butir 8: SINGLE rata + pengaman beruntun.
      R.applyParams(P2);
      const fake = [{ id: "sora" }, { id: "toma" }, { id: "nata" }, { id: "shiori" }];
      const cnt = {}; SIM.streak = { unit: null, cnt: 0 };
      for (let i = 0; i < 8000; i++) { const t = SIM.pickSingle(fake); cnt[t.id] = (cnt[t.id] || 0) + 1; }
      out.uniform = cnt;
      SIM.streak = { unit: fake[0], cnt: 2 };
      let hitSora = 0; for (let i = 0; i < 500; i++) if (SIM.pickSingle(fake) === fake[0]) hitSora++;
      out.streakBlocked = hitSora;
      SIM.streak = { unit: fake[0], cnt: 2 }; out.onlyOne = SIM.pickSingle([fake[0]]).id;
      R.applyParams({ v2: false });
      out.sentWeakRestored = D.MONSTER_SPECIES.mon_z1_sentinel.weak.join(",");
      out.thrustRestored = D.SKILLS.sora_thrust.effects.some((x) => x.tag === "BREAK");
      return out;
    });
    console.log(JSON.stringify(r));
    ok(r.thrustChief === 2 && r.thrustChiefV0 === 0, "V2: Tusukan Presisi Perfect ke Kepala Penjarah (lemah PIERCE) = 2 (V0 = 0, tanpa efek BREAK)");
    ok(r.sentWeakV2 === "BLUNT" && r.sentWeakV0 === "BLUNT,GUARD_BREAK", "V2: Penjaga Batu Lonceng lemah hanya BLUNT (V0: BLUNT, GUARD_BREAK)");
    ok(r.gbSent === 2 && r.heavySent === 1, "V2: Pengendali Jarak ke Penjaga = 2 (BLUNT lemah), Tebasan Pembelah Perfect = 1");
    ok(r.basic === 0 && r.assist === 0, "V2: serangan dasar dan assist = 0");
    ok(r.fullParry === true && r.fullParryBreak === 0, "V2: parry penuh + Razor Timing 3 = 0");
    const others = r.pushPerToken.filter((_, i) => i !== r.pushNearIdx);
    ok(r.pushPerToken[r.pushNearIdx] === 15 && others.every((x) => x === 0), "V2: Broken memundurkan hanya token terdekat 15% " + JSON.stringify(r.pushPerToken));
    ok(r.bc2 === 2 && r.immune && r.afterImmune === 0, "V2: kebal Break sesudah Broken kedua");
    const exp = (b) => [1, 1.55, 2.05, 2.5].map((m) => Math.round(b * m));
    ok(JSON.stringify(r.scale.MINI.map((x) => x[0])) === JSON.stringify(exp(4)) && JSON.stringify(r.scale.EB.map((x) => x[0])) === JSON.stringify(exp(5)) &&
      JSON.stringify(r.scale.LB.map((x) => x[0])) === JSON.stringify(exp(6)), "V2: Break = dasar x 1/1,55/2,05/2,50 dibulatkan " + JSON.stringify([r.scale.MINI, r.scale.EB, r.scale.LB].map((s) => s.map((x) => x[0]))));
    ok(["MINI", "EB", "LB"].every((k) => JSON.stringify(r.scale[k].map((x) => x[1])) === "[2,2,3,3]"), "V3: slot 2 SOLO / 2 REGU-2 / 3 REGU-3 / 3 REGU-4 " + JSON.stringify(r.scale.MINI.map((x) => x[1])));
    const all = (a, v) => a.every((x) => x === v);
    ok(r.soraGb1.length === 3 && all(r.soraGb1, 25) && all(r.soraGb2, 0) && all(r.soraGb3, 25), "V3: mundur giliran dari Sora (bonus Perfect Pengendali Jarak) tidak menumpuk, terbuka lagi sesudah giliran musuh " + JSON.stringify([r.soraGb1, r.soraGb2, r.soraGb3]));
    ok(all(r.nataThenSora[0], 15) && all(r.nataThenSora[1], 0), "V3: Nata lalu Sora: 15% lalu 0% " + JSON.stringify(r.nataThenSora));
    ok(all(r.v2SoraGb[0], 25) && all(r.v2SoraGb[1], 25), "V2 (pembanding): Sora tidak terkunci " + JSON.stringify(r.v2SoraGb));
    ok(["MINI", "LB"].every((k) => r.scale[k].every((x, i) => x[2] === r.scale[k + "_v0"][i][2])) && r.scale.EB.every((x, i) => Math.abs(x[2] / r.scale.EB_v0[i][2] - 1.2) < 0.001),
      "V2: HP = skala regu kode (sama dengan V0) x HP tambahan");
    ok(r.delay1 === 15 && r.delay2 === 0, "V2: mundur giliran companion tidak menumpuk");
    ok(Math.abs(r.spdSolo / r.spdRegu - 1.15) < 0.01, "Solo Tempo hanya SOLO (" + r.spdSolo + " vs " + r.spdRegu + ")");
    ok(Object.values(r.uniform).every((x) => Math.abs(x / 8000 - 0.25) < 0.02), "V2: SINGLE diundi rata " + JSON.stringify(r.uniform));
    ok(r.streakBlocked === 0 && r.onlyOne === "sora", "V2: anggota yang 2x beruntun tidak dipilih lagi selama ada anggota lain hidup");
    ok(r.sentWeakRestored === "BLUNT,GUARD_BREAK" && r.thrustRestored === false, "Penimpa data dipulihkan saat V2 dimatikan");
  } finally { await pool.close(); }
  console.log(fail ? fail + " GAGAL" : "SEMUA LULUS");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
