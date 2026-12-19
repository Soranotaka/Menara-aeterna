/* SIM-RZ18c: susun tests/SIM-RZ18c-laporan.md dari tests/SIM-RZ18c-laporan.src.md.
 *   {{SEC:<judul>}}  -> isi bagian <judul> di tests/sim_rz18c_out/tabel.md (tanpa baris judul)
 *   {{FILE:ringkas.md|maks.md|diag.md|share.md|bahaya.md}} -> tabel ringkas yang dihitung di sini
 *   node tests/sim_rz18c_tabel.js && node tests/sim_rz18c_laporan.js
 * Turunan tests/sim_rz18b_laporan.js.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const sim = require("./sim_rz18c.js");
const OUT = path.join(__dirname, "sim_rz18c_out");
const J = (n) => (fs.existsSync(path.join(OUT, n)) ? JSON.parse(fs.readFileSync(path.join(OUT, n), "utf8")) : null);
const f = (x) => (x == null ? "-" : String(Math.round(x * 10) / 10).replace(".", ","));
const ORD = ["sentinel5", "gate10", "chief5", "chief9", "sentinel9", "eboss_l5", "boss_l10"];
const SHORT = { sentinel5: "Penjaga pintu D5", gate10: "Ksatria Penjaga L10", chief5: "Kepala Penjarah Lv5", chief9: "Kepala Penjarah Lv9", sentinel9: "Penjaga Batu Lonceng Lv9", eboss_l5: "eboss_l5", boss_l10: "boss_l10" };

const akhir = J("akhir.json"), maks = J("maks.json"), diag = J("diag_slot3.json");
const bossKeys = Object.keys(akhir.v3).filter((k) => sim.ENEMY_TIER[akhir.v3[k].enemy]).sort((x, y) => {
  const A = akhir.v3[x], B = akhir.v3[y];
  return ORD.indexOf(A.enemy) - ORD.indexOf(B.enemy) || A.profile.localeCompare(B.profile) || A.size - B.size;
});
const brk = (s) => s.brk.slice(0, 3).map(f).join("/") + (s.brk[3] ? "/" + f(s.brk[3]) : "");
const mark = (e, s) => sim.scoreGroup(e, s).d.slice(0, 3).map((x) => (x === 0 ? "✓" : "✗")).join("");

const FILES = {
  // Tabel inti untuk bagian 2: satu baris per lawan x profil x ukuran (gabungan kombinasi).
  "inti.md": () => ["| Lawan | Profil | Anggota | Menang % | Aksi bos median (p10–p90) | Sasaran | Giliran Sora | Broken 0/1/2 % | Broken pertama % laga | % 3+ beruntun | aksi·Broken·beruntun |",
    "|---|---|---|---|---|---|---|---|---|---|---|"].concat(bossKeys.map((k) => {
    const s = akhir.v3[k].all, g = akhir.v3[k];
    return "| " + SHORT[g.enemy] + " | " + g.profile + " | " + g.size + " | " + f(s.win) + " | **" + f(s.bossMed) + "** (" + f(s.bossP10) + "–" + f(s.bossP90) + ") | " + sim.TARGET_BOSS[g.enemy].join("–") +
      " | " + f(s.turnsMed) + " | " + brk(s) + " | " + f(s.fbMed) + " | " + f(s.streak3) + " | " + mark(g.enemy, s) + " |";
  })).join("\n"),
  "ringkas.md": () => ["| Lawan | Profil | Anggota | Aksi bos: sekarang → V3 | Broken pertama %: sekarang → V3 | Broken 0/1/2(/3+): sekarang → V3 | % 3+ beruntun: sekarang → V3 | Giliran Sora: sekarang → V3 |",
    "|---|---|---|---|---|---|---|---|"].concat(bossKeys.map((k) => {
    const o = akhir.v0[k].all, n = akhir.v3[k].all, g = akhir.v3[k];
    return "| " + SHORT[g.enemy] + " | " + g.profile + " | " + g.size + " | " + f(o.bossMed) + " → **" + f(n.bossMed) + "** | " + f(o.fbMed) + " → " + f(n.fbMed) +
      " | " + brk(o) + " → " + brk(n) + " | " + f(o.streak3) + " → " + f(n.streak3) + " | " + f(o.turnsMed) + " → " + f(n.turnsMed) + " |";
  })).join("\n"),
  "bahaya.md": () => ["| Lawan | Profil | Anggota | Damage diterima / laga, median (p90): Sora · Toma · Nata · Shiori · Kensei | Sora tumbang % | Companion KO % | HP Sora sisa median (p10) / maks |",
    "|---|---|---|---|---|---|---|"].concat(bossKeys.map((k) => {
    const s = akhir.v3[k].all, g = akhir.v3[k];
    const d = ["sora", "toma", "nata", "shiori", "kensei"].map((id) => (s.dmgMed[id] === undefined ? "–" : f(s.dmgMed[id]) + " (" + f(s.dmgP90[id]) + ")")).join(" · ");
    return "| " + SHORT[g.enemy] + " | " + g.profile + " | " + g.size + " | " + d + " | " + f(s.soraDead) + " | " + f(s.compKo) + " | " + f(s.soraHpLeftMed) + " (" + f(s.soraHpLeftP10) + ") / " + s.soraMaxHp + " |";
  })).join("\n"),
  "share.md": () => ["| Lawan | Profil | Anggota | Sora % SINGLE saat 4 hidup: sekarang → V3 (n V3) | SINGLE V3: Sora · Toma · Nata · Shiori · Kensei (%) | Sasaran SINGLE sama beruntun maks: sekarang → V3 |",
    "|---|---|---|---|---|---|"].concat(bossKeys.filter((k) => akhir.v3[k].size > 1).map((k) => {
    const o = akhir.v0[k].all, n = akhir.v3[k].all, g = akhir.v3[k];
    const sh = ["sora", "toma", "nata", "shiori", "kensei"].map((id) => (n.single[id] === undefined ? "–" : f(n.single[id]))).join(" · ");
    return "| " + SHORT[g.enemy] + " | " + g.profile + " | " + g.size + " | " + (n.single4N ? f(o.single4.sora || 0) + " → **" + f(n.single4.sora || 0) + "** (" + n.single4N + ")" : "–") + " | " + sh + " | " + o.maxSameSingle + " → " + n.maxSameSingle + " |";
  })).join("\n"),
  "maks.md": () => ["| Lawan | Profil | Anggota | Aksi bos: terpilih → batas | Broken pertama %: terpilih → batas | % 3+ beruntun: terpilih → batas | Menang % (batas) | Sora tumbang % (batas) |",
    "|---|---|---|---|---|---|---|---|"].concat(bossKeys.map((k) => {
    const n = akhir.v3[k].all, x = maks.v3[k].all, g = akhir.v3[k];
    return "| " + SHORT[g.enemy] + " | " + g.profile + " | " + g.size + " | " + f(n.bossMed) + " → " + f(x.bossMed) + " | " + f(n.fbMed) + " → " + f(x.fbMed) +
      " | " + f(n.streak3) + " → " + f(x.streak3) + " | " + f(x.win) + " | " + f(x.soraDead) + " |";
  })).join("\n"),
  "diag.md": () => ["| Lawan (3 anggota, gabungan 6 kombinasi) | Profil | Aksi bos: 3 slot → 2 slot | Broken pertama %: 3 slot → 2 slot | % 3+ beruntun: 3 slot → 2 slot |", "|---|---|---|---|---|"]
    .concat(Object.keys(diag.res).sort((a, b) => ORD.indexOf(diag.res[a].enemy) - ORD.indexOf(diag.res[b].enemy) || a.localeCompare(b)).map((k) => {
      const n = akhir.v3[k].all, x = diag.res[k].all, g = akhir.v3[k];
      return "| " + SHORT[g.enemy] + " | " + g.profile + " | " + f(n.bossMed) + " → " + f(x.bossMed) + " | " + f(n.fbMed) + " → " + f(x.fbMed) + " | " + f(n.streak3) + " → " + f(x.streak3) + " |";
    })).join("\n")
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

let src = fs.readFileSync(path.join(__dirname, "SIM-RZ18c-laporan.src.md"), "utf8");
src = src.replace(/\{\{SEC:([^}]+)\}\}/g, (_, t) => section(t)).replace(/\{\{FILE:([^}]+)\}\}/g, (_, n) => FILES[n]());
if (/\{\{/.test(src)) throw new Error("penanda tersisa");
fs.writeFileSync(path.join(__dirname, "SIM-RZ18c-laporan.md"), src);
console.log("SIM-RZ18c-laporan.md: " + src.split("\n").length + " baris");
