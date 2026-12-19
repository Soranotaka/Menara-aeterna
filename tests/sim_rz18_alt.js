/* SIM-RZ18: alternatif "utamakan giliran" untuk Extra Boss & Bos Labirin (regu): HP x1,30, z 0,30, damage Sora 0,90,
 * Break 4..10. Menunjukkan apa yang dikorbankan bila sasaran giliran Sora didahulukan.
 *   node tests/sim_rz18_alt.js [n=60]  -> tests/sim_rz18_out/alt.json
 */
"use strict";
const fs = require("fs");
const path = require("path");
const sim = require("./sim_rz18.js");
(async () => {
  const runs = Number(process.argv[2]) || 60;
  const pool = await sim.openPool(4);
  const out = [];
  try {
    for (const tier of ["EXTRA_BOSS", "LABYRINTH_BOSS"]) {
      for (const brk of [4, 5, 6, 7, 8, 9, 10]) {
        const params = { v1: true, soraDmg: 0.9, tier: { [tier]: { brk, hp: 1.3, z: 0.3 } } };
        const res = await sim.runGroups(pool, sim.GROUPS[tier], params, runs, 1);
        const g = sim.GROUPS[tier][0].key;
        const s = res[g].all;
        const sc = sim.scoreGroup(tier, s);
        out.push({ tier, brk, turnsMed: s.turnsMed, turnsP10: s.turnsP10, turnsP90: s.turnsP90, firstBrokenMed: s.firstBrokenMed, ratio: s.ratio, brk012: s.brk, win: s.win, streak3: s.streak3, ok: sc.ok });
        console.log(tier, brk, JSON.stringify(out[out.length - 1]));
      }
    }
  } finally { await pool.close(); }
  fs.writeFileSync(path.join(__dirname, "sim_rz18_out", "alt.json"), JSON.stringify({ runs, out }, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
