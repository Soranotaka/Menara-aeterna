/* SIM-RZ18: susun tabel markdown dari tests/sim_rz18_out/{banding,cari,akhir}.json.
 *   node tests/sim_rz18_tabel.js  -> tests/sim_rz18_out/tabel.md
 */
"use strict";
const fs = require("fs");
const path = require("path");
const sim = require("./sim_rz18.js");
const OUT = path.join(__dirname, "sim_rz18_out");
const load = (n) => (fs.existsSync(path.join(OUT, n)) ? JSON.parse(fs.readFileSync(path.join(OUT, n), "utf8")) : null);

const LABEL = {
  chief5: "Kepala Penjarah Lv5 (md_z1_1)", sentinel9: "Penjaga Batu Lonceng Lv9 (md_z1_2)", sentinel5: "Penjaga Batu Lonceng Lv5 (pintu L5)",
  gate10: "Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10)", eboss_l5: "eboss_l5 Raja Serigala Lembah", boss_l10: "boss_l10 Alpha Padang"
};
const fmt = (x) => (x === null || x === undefined ? "-" : String(x).replace(".", ","));
const turns = (s) => fmt(s.turnsMed) + " (" + fmt(Math.round(s.turnsP10 * 10) / 10) + "–" + fmt(Math.round(s.turnsP90 * 10) / 10) + ")";
const brk = (s) => s.brk.map((x) => fmt(x)).join(" / ");
const fb = (s) => (s.firstBrokenN ? fmt(s.firstBrokenMed) + "% (" + fmt(s.firstBrokenP10) + "–" + fmt(s.firstBrokenP90) + ")" : "-");
const hp = (s) => fmt(s.soraHpLeftMed) + "/" + fmt(s.soraMaxHp);

function strongest(per) {
  return per.slice().sort((a, b) => b.win - a.win || a.turnsMed - b.turnsMed || a.dmgToSoraMed - b.dmgToSoraMed)[0];
}

function rowsFor(key, v, lbl) {
  const [ek, pk] = key.split("|");
  const name = LABEL[ek] || ek;
  const out = [];
  const s = v.all;
  const line = (who, x) => "| " + name + " | " + who + " | " + lbl + " | " + fmt(x.win) + " | " + turns(x) + " | " + fmt(x.ratio) + " | " + brk(x) + " | " + fb(x) +
    " | " + x.maxStreak + " / " + fmt(x.streak3) + "% | " + fmt(x.dmgToSoraMed) + " | " + hp(x) + " |";
  if (v.combo) {
    out.push(line(pk + " (median 4 kombinasi)", s));
    const st = strongest(v.per);
    out.push(line(pk + " terkuat: " + st.party, st));
  } else out.push(line(pk, s));
  return out;
}

const HEAD = "| Lawan | Profil | Varian | Menang % | Median giliran Sora (p10–p90) | Giliran bos / giliran Sora | Broken 0/1/2/3+ (% laga) | Broken pertama, % laga (p10–p90) | Beruntun maks / % laga 3+ | Damage diterima Sora (median) | HP Sora sisa (median/maks) |\n|---|---|---|---|---|---|---|---|---|---|---|";

function compareTable(a, b, la, lb, keys) {
  const lines = [HEAD];
  keys.forEach((k) => {
    if (!a[k]) return;
    rowsFor(k, a[k], la).forEach((l) => lines.push(l));
    if (b && b[k]) rowsFor(k, b[k], lb).forEach((l) => lines.push(l));
  });
  return lines.join("\n");
}

function comboTable(res, keys, lbl) {
  const lines = ["| Lawan | Kombinasi | Varian | Menang % | Median giliran Sora (p10–p90) | Giliran bos / Sora | Broken 0/1/2/3+ | Broken pertama | Companion hidup (median) | HP Sora sisa |", "|---|---|---|---|---|---|---|---|---|---|"];
  keys.forEach((k) => {
    if (!res[k] || !res[k].combo) return;
    res[k].per.forEach((p) => lines.push("| " + (LABEL[k.split("|")[0]] || k) + " | " + p.party + " | " + lbl + " | " + fmt(p.win) + " | " + turns(p) + " | " + fmt(p.ratio) + " | " + brk(p) + " | " + fb(p) + " | " + fmt(p.compAliveMed) + " | " + hp(p) + " |"));
  });
  return lines.join("\n");
}

function mobTable(v0, v1, lbl1) {
  const lines = ["| Mob / Elite | Profil | V0 median giliran Sora (p10–p90) | " + lbl1 + " median (p10–p90) | Selisih median | V0 menang % | " + lbl1 + " menang % | V0 Broken 0/1/2/3+ | " + lbl1 + " Broken 0/1/2/3+ |", "|---|---|---|---|---|---|---|---|---|"];
  sim.MOBS.forEach((m) => {
    const a = v0[m.key].all, b = v1[m.key].all;
    const [ek, pk] = m.key.split("|");
    lines.push("| " + ek + " | " + pk + " | " + turns(a) + " | " + turns(b) + " | " + fmt(b.turnsMed - a.turnsMed) + " | " + fmt(a.win) + " | " + fmt(b.win) + " | " + brk(a) + " | " + brk(b) + " |");
  });
  return lines.join("\n");
}

function lostTable(res, keys, lbl) {
  const lines = ["| Lawan | Profil | Varian | Slot hilang saat Broken | Dorongan Broken (15%) | Companion (mundur giliran) | Pengendali Jarak | Assist | Solo Tempo* | Total | Bagian damage: Sora / companion / serangan balik & tangkis / assist / DoT |", "|---|---|---|---|---|---|---|---|---|---|---|"];
  keys.forEach((k) => {
    if (!res[k]) return;
    const s = res[k].all;
    const L = s.lostPct;
    const solo = !res[k].combo && k.indexOf("regu") < 0;
    const tot = (L.brokenSkip || 0) + (L.brokenPush || 0) + (L.companion || 0) + (L.pengendaliJarak || 0);
    const d = s.dmgBy;
    lines.push("| " + (LABEL[k.split("|")[0]] || k) + " | " + k.split("|")[1] + " | " + lbl + " | " + fmt(L.brokenSkip || 0) + "% | " + fmt(L.brokenPush || 0) + "% | " + fmt(L.companion || 0) + "% | " +
      fmt(L.pengendaliJarak || 0) + "% | 0% | " + (solo ? "13%" : "–") + " | " + fmt(Math.round(tot * 10) / 10) + "% | " +
      [d.sora, d.comp, d.parry, d.assist, d.dot].map((x) => fmt(x || 0)).join(" / ") + " |");
  });
  return lines.join("\n");
}

const MAIN_KEYS = ["chief5|P-L5a", "chief5|P-L5b", "sentinel9|P-L5a", "sentinel9|P-L5b", "sentinel5|regu-L5", "gate10|regu-L10", "eboss_l5|regu-L5", "boss_l10|regu-L10",
  "eboss_l5|solo-P-L5a", "eboss_l5|solo-P-L5b", "boss_l10|solo-P-L10a"];

const parts = [];
const ban = load("banding.json");
if (ban) {
  parts.push("## Tabel V0 vs V1 (angka awal), " + ban.runs + " laga per kondisi\n\n" + compareTable(ban.v0, ban.v1, "V0", "V1 awal", MAIN_KEYS));
  parts.push("### Rincian per kombinasi regu (V0 dan V1 awal)\n\n" + comboTable(ban.v0, MAIN_KEYS, "V0") + "\n" + comboTable(ban.v1, MAIN_KEYS, "V1 awal").split("\n").slice(2).join("\n"));
  parts.push("### Pengaman mob: V0 vs V1 awal\n\n" + mobTable(ban.v0, ban.v1, "V1 awal"));
  parts.push("### Giliran bos yang hilang per sumber (V0 dan V1 awal)\n\n" + lostTable(ban.v0, MAIN_KEYS, "V0") + "\n" + lostTable(ban.v1, MAIN_KEYS, "V1 awal").split("\n").slice(2).join("\n"));
  parts.push("### Stat lawan\n\n| Lawan | V0: HP / ATK / DEF / SPD x slot / Break | V1 awal: HP / Break |\n|---|---|---|\n" +
    ban.info.V0.map(([k, a], i) => { const b = ban.info.V1[i][1]; return "| " + LABEL[k] + " | " + a.hp + " / " + a.atk + " / " + a.def + " / " + a.spd + " x" + a.slots + " / " + a.brk + " | " + b.hp + " / " + b.brk + " |"; }).join("\n") +
    "\n\n(HP di tabel ini untuk party 1 orang; regu 4 orang = x2,50 Dynamic Scaling.)");
}
const akh = load("akhir.json");
if (akh && ban) {
  parts.push("## Angka terpilih: " + JSON.stringify(akh.picked) + ", " + akh.runs + " laga per kondisi\n\n" + compareTable(ban.v0, akh.res, "V0", "V1 terpilih", MAIN_KEYS));
  parts.push("### Rincian per kombinasi regu (V1 terpilih)\n\n" + comboTable(akh.res, MAIN_KEYS, "V1 terpilih"));
  parts.push("### Pengaman mob: V0 vs V1 terpilih\n\n" + mobTable(ban.v0, akh.res, "V1 terpilih"));
  parts.push("### Giliran bos yang hilang per sumber (V1 terpilih)\n\n" + lostTable(akh.res, MAIN_KEYS, "V1 terpilih"));
  const sc = [];
  Object.keys(sim.GROUPS).forEach((tier) => sim.GROUPS[tier].forEach((g) => {
    const s = akh.res[g.key].all;
    const r = sim.scoreGroup(tier, s);
    sc.push("| " + (LABEL[g.key.split("|")[0]] || g.key.split("|")[0]) + " · " + g.key.split("|")[1] + " | " + tier + " | " + fmt(s.turnsMed) + " (sasaran " + sim.TARGET_TURNS[tier].join("–") + ") | " + (s.firstBrokenN ? fmt(s.firstBrokenMed) + "%" : "tidak Broken") + " (35–60) | " + fmt(s.brk[3]) + "% laga >2 | " + fmt(s.ratio) + " (1,5–1,9) | " + r.ok + "/4 |");
  }));
  parts.push("### Sasaran Bagian D (V1 terpilih)\n\n| Kondisi | Tingkat | Median giliran Sora | Broken pertama | Broken >2 | Giliran bos / Sora | Tercapai |\n|---|---|---|---|---|---|---|\n" + sc.join("\n"));
}
const maks = load("maks.json");
if (maks && akh) {
  parts.push("## Semua tuas di batas: " + JSON.stringify(maks.picked) + ", " + maks.runs + " laga per kondisi\n\n" + compareTable(akh.res, maks.res, "V1 terpilih", "V1 tuas maks", MAIN_KEYS));
  parts.push("### Pengaman mob: V0 vs V1 tuas maks\n\n" + mobTable(ban.v0, maks.res, "V1 maks"));
}
const cari = load("cari.json");
if (cari) {
  const lines = ["| Tahap | Tingkat | Pengali damage Sora | Break | HP | z | Sasaran tercapai | Jarak |", "|---|---|---|---|---|---|---|---|"];
  Object.keys(cari.stage1).forEach((d) => Object.keys(cari.stage1[d]).forEach((t) => { const b = cari.stage1[d][t]; lines.push("| 1 (terbaik per d) | " + t + " | " + d + " | " + b.x.brk + " | " + b.x.hp + " | " + b.x.z + " | " + b.sc.ok + " | " + fmt(Math.round(b.sc.dist * 100) / 100) + " |"); }));
  Object.keys(cari.chosen).forEach((t) => { const b = cari.chosen[t]; lines.push("| 3 (akhir) | " + t + " | " + cari.picked.soraDmg + " | " + b.x.brk + " | " + b.x.hp + " | " + b.x.z + " | " + b.sc.ok + " | " + fmt(Math.round(b.sc.dist * 100) / 100) + " |"); });
  parts.push("## Jejak pencarian (" + cari.runs + " laga per kondisi saat mencari)\n\nPengaman mob per pengali damage Sora: " + JSON.stringify(cari.mobSafe) + "\n\n" + lines.join("\n"));
}
fs.writeFileSync(path.join(OUT, "tabel.md"), parts.join("\n\n") + "\n");
console.log("tabel.md ditulis (" + parts.length + " bagian)");
