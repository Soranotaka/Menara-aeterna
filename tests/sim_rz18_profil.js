/* SIM-RZ18: cetak profil Sora + companion yang dibangun lewat API Sistem (dipakai laporan). */
"use strict";
const path = require("path");
const fs = require("fs");
const sim = require("./sim_rz18.js");
(async () => {
  const pool = await sim.openPool(1);
  try {
    const prof = await pool.run((a) => ["P-L5a", "P-L5b", "P-L10a"].map((pk) => [pk, window.__rz18.buildProfile(pk, a[pk]).summary]), sim.COMP_LV);
    const errs = await pool.run(() => window.__rz18.errors);
    fs.mkdirSync(path.join(__dirname, "sim_rz18_out"), { recursive: true });
    fs.writeFileSync(path.join(__dirname, "sim_rz18_out", "profil.json"), JSON.stringify({ prof, errs }, null, 1));
    prof.forEach(([pk, p]) => {
      console.log("== " + pk);
      Object.entries(p).forEach(([k, v]) => console.log(k, "Lv", v.lv, JSON.stringify(v.stats), "HP", v.hp, "ATK", v.atk, "DEF", v.def, "SPD", v.spd, JSON.stringify(v.skills), v.gear.join(" | "), "sisaStat", v.statPointsLeft, "sisaSP", v.spLeft));
    });
    console.log("galat", errs);
  } finally { await pool.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
