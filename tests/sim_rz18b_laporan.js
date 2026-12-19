/* SIM-RZ18b: susun tests/SIM-RZ18b-laporan.md dari tests/SIM-RZ18b-laporan.src.md.
 *   {{SEC:<judul>}}  -> isi bagian <judul> di tests/sim_rz18b_out/tabel.md (tanpa baris judul)
 *   {{FILE:ringkas.md|maks.md|diag.md}} -> tabel ringkas yang dihitung di sini dari akhir/maks/diag_slot2.json
 *   node tests/sim_rz18b_tabel.js && node tests/sim_rz18b_laporan.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const sim = require("./sim_rz18b.js");
const OUT = path.join(__dirname, "sim_rz18b_out");
const J = (n) => JSON.parse(fs.readFileSync(path.join(OUT, n), "utf8"));
const f = (x) => (x == null ? "-" : String(Math.round(x * 10) / 10).replace(".", ","));
const ORD = ["sentinel5", "eboss_l5", "gate10", "boss_l10", "chief5", "chief9", "sentinel9"];

const akhir = J("akhir.json"), maks = J("maks.json"), diag = J("diag_slot2.json");
const bossKeys = Object.keys(akhir.v2).filter((k) => sim.ENEMY_TIER[akhir.v2[k].enemy]).sort((x, y) => {
  const A = akhir.v2[x], B = akhir.v2[y];
  return ORD.indexOf(A.enemy) - ORD.indexOf(B.enemy) || A.profile.localeCompare(B.profile) || A.size - B.size;
});
const brk = (s) => s.brk.slice(0, 3).map(f).join("/") + (s.brk[3] ? "/" + f(s.brk[3]) : "");

const FILES = {
  "ringkas.md": () => ["| Lawan | Profil | Anggota | Aksi bos: sekarang → V2 | Broken pertama %: sekarang → V2 | Broken 0/1/2(/3+): sekarang → V2 | % 3+ beruntun: sekarang → V2 | Giliran Sora: sekarang → V2 |",
    "|---|---|---|---|---|---|---|---|"].concat(bossKeys.map((k) => {
    const o = akhir.v0[k].all, n = akhir.v2[k].all, g = akhir.v2[k];
    return "| " + sim.ENEMY_NAME[g.enemy] + " | " + g.profile + " | " + g.size + " | " + f(o.bossMed) + " → **" + f(n.bossMed) + "** | " + f(o.fbMed) + " → " + f(n.fbMed) +
      " | " + brk(o) + " → " + brk(n) + " | " + f(o.streak3) + " → " + f(n.streak3) + " | " + f(o.turnsMed) + " → " + f(n.turnsMed) + " |";
  })).join("\n"),
  "maks.md": () => ["| Lawan | Profil | Anggota | Aksi bos: terpilih → tuas di batas | Broken pertama %: terpilih → batas | % 3+ beruntun: terpilih → batas | Menang % (batas) | Sora tumbang % (batas) |",
    "|---|---|---|---|---|---|---|---|"].concat(bossKeys.map((k) => {
    const n = akhir.v2[k].all, x = maks.v2[k].all, g = akhir.v2[k];
    return "| " + sim.ENEMY_NAME[g.enemy] + " | " + g.profile + " | " + g.size + " | " + f(n.bossMed) + " → " + f(x.bossMed) + " | " + f(n.fbMed) + " → " + f(x.fbMed) +
      " | " + f(n.streak3) + " → " + f(x.streak3) + " | " + f(x.win) + " | " + f(x.soraDead) + " |";
  })).join("\n"),
  "diag.md": () => ["| Lawan (2 anggota, gabungan 4 kombinasi) | Profil | Aksi bos: 3 slot → 2 slot | Broken pertama %: 3 slot → 2 slot | % 3+ beruntun: 3 slot → 2 slot |", "|---|---|---|---|---|"]
    .concat(Object.keys(diag.res).map((k) => {
      const n = akhir.v2[k].all, x = diag.res[k].all, g = akhir.v2[k];
      return "| " + sim.ENEMY_NAME[g.enemy] + " | " + g.profile + " | " + f(n.bossMed) + " → " + f(x.bossMed) + " | " + f(n.fbMed) + " → " + f(x.fbMed) + " | " + f(n.streak3) + " → " + f(x.streak3) + " |";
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

let src = fs.readFileSync(path.join(__dirname, "SIM-RZ18b-laporan.src.md"), "utf8");
src = src.replace(/\{\{SEC:([^}]+)\}\}/g, (_, t) => section(t)).replace(/\{\{FILE:([^}]+)\}\}/g, (_, n) => FILES[n]());
if (/\{\{/.test(src)) throw new Error("penanda tersisa");
fs.writeFileSync(path.join(__dirname, "SIM-RZ18b-laporan.md"), src);
console.log("SIM-RZ18b-laporan.md: " + src.split("\n").length + " baris");
