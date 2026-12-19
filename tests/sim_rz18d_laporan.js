/* SIM-RZ18d: susun tests/SIM-RZ18d-laporan.md dari tests/SIM-RZ18d-laporan.src.md.
 *   {{SEC:<judul>}}  -> isi bagian <judul> di tests/sim_rz18d_out/tabel.md (tanpa baris judul)
 *   {{FILE:<nama>}}  -> tabel ringkas yang dihitung di sini
 *   node tests/sim_rz18d_tabel.js && node tests/sim_rz18d_laporan.js
 * Turunan tests/sim_rz18c_laporan.js.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const sim = require("./sim_rz18d.js");
const OUT = path.join(__dirname, "sim_rz18d_out");
const J = (n) => (fs.existsSync(path.join(OUT, n)) ? JSON.parse(fs.readFileSync(path.join(OUT, n), "utf8")) : null);
const f = (x) => (x == null || Number.isNaN(x) ? "-" : String(Math.round(x * 10) / 10).replace(".", ","));
const ORD = ["sentinel5", "gate10", "chief5", "chief9", "sentinel9", "eboss_l5", "boss_l10"];
const SHORT = { sentinel5: "Penjaga pintu D5", gate10: "Ksatria Penjaga L10", chief5: "Kepala Penjarah Lv5", chief9: "Kepala Penjarah Lv9", sentinel9: "Penjaga Batu Lonceng Lv9", eboss_l5: "eboss_l5", boss_l10: "boss_l10" };
const mk = (v) => (v === null ? "–" : v ? "✓" : "✗");

const A = J("akhir.json");
const bossKeys = Object.keys(A.v4).filter((k) => sim.ENEMY_TIER[A.v4[k].enemy]).sort((x, y) => {
  const P = A.v4[x], Q = A.v4[y];
  return ORD.indexOf(P.enemy) - ORD.indexOf(Q.enemy) || P.profile.localeCompare(Q.profile) || P.size - Q.size;
});
const brk = (s) => s.brk.slice(0, 3).map(f).join("/") + (s.brk[3] ? "/" + f(s.brk[3]) : "");

// Daftar periksa sasaran per kelompok (V4 dan V3 dengan sasaran yang sama).
function checkRows(set) {
  return bossKeys.map((k) => { const g = A[set][k]; return { k, g, s: g.all, c: sim.checkV4(g.enemy, g.size, g.all) }; });
}
function tally(set) {
  const rows = checkRows(set);
  const cnt = (fn, key) => { const r = rows.filter(fn).filter((x) => x.c[key] !== null); return [r.filter((x) => x.c[key]).length, r.length]; };
  return {
    r34: cnt((x) => x.g.size >= 3 && x.g.enemy !== "chief5", "aksi"),
    r2: cnt((x) => x.g.size === 2, "aksi"),
    solo9: cnt((x) => x.g.size === 1 && x.g.enemy !== "chief5", "aksi"),
    fb: cnt((x) => x.g.enemy !== "chief5", "broken1"),
    fbAll: cnt(() => true, "broken1"),
    b4: cnt(() => true, "beruntun4"),
    m2: cnt(() => true, "maks2"),
    single: cnt((x) => x.g.size === 4, "single")
  };
}

const FILES = {
  "inti.md": () => ["| Lawan | Profil | Anggota | Menang % | Aksi bos median (p10–p90) | Sasaran | Giliran Sora | Broken 0/1/2 % | Broken pertama % | % tepat 3 beruntun | % 4+ | Sora SINGLE % (4 hidup) | aksi · Broken · 4+ · ≤2 · SINGLE |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|---|"].concat(checkRows("v4").map(({ g, s, c }) =>
    "| " + SHORT[g.enemy] + " | " + g.profile + " | " + g.size + " | " + f(s.win) + " | **" + f(s.bossMed) + "** (" + f(s.bossP10) + "–" + f(s.bossP90) + ") | " + sim.tgtLabel(sim.targetV4(g.enemy, g.size)) +
    " | " + f(s.turnsMed) + " | " + brk(s) + " | " + f(s.fbMed) + " | " + f(s.streakEq3) + " | " + f(s.streak4) + " | " + (g.size === 4 ? f(s.single4.sora || 0) : "–") +
    " | " + [c.aksi, c.broken1, c.beruntun4, c.maks2, c.single].map(mk).join(" ") + " |")).join("\n"),
  "tally.md": () => {
    const t4 = tally("v4"), t3 = tally("v3"), t0 = tally("v0");
    const c = (x) => x[0] + "/" + x[1];
    return ["| Sasaran | V0 (aturan sekarang) | V3 (SIM-RZ18c) | **V4** |", "|---|---|---|---|",
      "| Aksi bos regu 3–4 (mini bos 8–11, eboss_l5 9–12, boss_l10 16–20) | " + c(t0.r34) + " | " + c(t3.r34) + " | **" + c(t4.r34) + "** |",
      "| Aksi bos regu 2 (≥6 / ≥7 / ≥12) | " + c(t0.r2) + " | " + c(t3.r2) + " | **" + c(t4.r2) + "** |",
      "| Aksi bos mini bos solo Lv9 (6–9) | " + c(t0.solo9) + " | " + c(t3.solo9) + " | **" + c(t4.solo9) + "** |",
      "| Broken pertama 35–60% (tanpa Kepala Penjarah Lv5) | " + c(t0.fb) + " | " + c(t3.fb) + " | **" + c(t4.fb) + "** |",
      "| 4+ aksi bos beruntun 0% | " + c(t0.b4) + " | " + c(t3.b4) + " | **" + c(t4.b4) + "** |",
      "| Maksimal 2 Broken | " + c(t0.m2) + " | " + c(t3.m2) + " | **" + c(t4.m2) + "** |",
      "| Sora SINGLE 20–30% (4 anggota) | " + c(t0.single) + " | " + c(t3.single) + " | **" + c(t4.single) + "** |"].join("\n");
  },
  "ringkas.md": () => ["| Lawan | Profil | Anggota | Aksi bos V0 → V3 → V4 | Broken pertama % V0 → V3 → V4 | % 3+ beruntun V0 → V3 → V4 | % 4+ V0 → V3 → V4 |", "|---|---|---|---|---|---|---|"]
    .concat(bossKeys.map((k) => {
      const o = A.v0[k].all, t = A.v3[k].all, n = A.v4[k].all, g = A.v4[k];
      return "| " + SHORT[g.enemy] + " | " + g.profile + " | " + g.size + " | " + f(o.bossMed) + " → " + f(t.bossMed) + " → **" + f(n.bossMed) + "** | " + f(o.fbMed) + " → " + f(t.fbMed) + " → " + f(n.fbMed) +
        " | " + f(o.streak3) + " → " + f(t.streak3) + " → " + f(n.streak3) + " | " + f(o.streak4) + " → " + f(t.streak4) + " → " + f(n.streak4) + " |";
    })).join("\n"),
  "mobsum.md": () => {
    const d = sim.MOBS.map((m) => A.v4[m.key].all.turnsMed - A.v0[m.key].all.turnsMed);
    return "Selisih median giliran Sora V4 − V0 di " + d.length + " kondisi: maks " + (Math.max(...d) > 0 ? "+" : "") + f(Math.max(...d)) + ", min " + f(Math.min(...d)) +
      "; naik di " + d.filter((x) => x > 0).length + ", sama di " + d.filter((x) => x === 0).length + ", turun di " + d.filter((x) => x < 0).length + ".";
  }
};

const tabel = fs.readFileSync(path.join(OUT, "tabel.md"), "utf8");
function section(title) {
  const lines = tabel.split("\n");
  const i = lines.indexOf(title);
  if (i < 0) throw new Error("bagian tidak ada di tabel.md: " + title);
  let j = i + 1;
  while (j < lines.length && !lines[j].startsWith("## ")) j++;
  return lines.slice(i + 1, j).join("\n").trim();
}
let src = fs.readFileSync(path.join(__dirname, "SIM-RZ18d-laporan.src.md"), "utf8");
src = src.replace(/\{\{SEC:([^}]+)\}\}/g, (_, t) => section(t)).replace(/\{\{FILE:([^}]+)\}\}/g, (_, n) => FILES[n]());
if (/\{\{/.test(src)) throw new Error("penanda tersisa");
fs.writeFileSync(path.join(__dirname, "SIM-RZ18d-laporan.md"), src);
console.log("SIM-RZ18d-laporan.md: " + src.split("\n").length + " baris");
