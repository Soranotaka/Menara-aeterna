/* SIM-RZ18b: susun tabel markdown dari tests/sim_rz18b_out/{banding,cari,akhir,maks}.json.
 *   node tests/sim_rz18b_tabel.js  -> tests/sim_rz18b_out/tabel.md
 */
"use strict";
const fs = require("fs");
const path = require("path");
const sim = require("./sim_rz18b.js");
const OUT = path.join(__dirname, "sim_rz18b_out");
const load = (n) => (fs.existsSync(path.join(OUT, n)) ? JSON.parse(fs.readFileSync(path.join(OUT, n), "utf8")) : null);

const fmt = (x) => (x === null || x === undefined || Number.isNaN(x) ? "-" : String(Math.round(x * 10) / 10).replace(".", ","));
const rng = (m, a, b) => fmt(m) + " (" + fmt(a) + "–" + fmt(b) + ")";
const TIER_LBL = { MINI_BOSS: "mini bos", EXTRA_BOSS: "Extra Boss", LABYRINTH_BOSS: "Bos Labirin" };
const COMP = ["sora", "toma", "nata", "shiori", "kensei"];
const NAME = sim.ENEMY_NAME;
const ORDER = ["sentinel5", "eboss_l5", "gate10", "boss_l10", "chief5", "chief9", "sentinel9"];

function groupsOrdered(res) {
  return Object.keys(res).filter((k) => sim.ENEMY_TIER[res[k].enemy]).sort((a, b) => {
    const A = res[a], B = res[b];
    return ORDER.indexOf(A.enemy) - ORDER.indexOf(B.enemy) || A.profile.localeCompare(B.profile) || A.size - B.size;
  });
}
function extremes(per) {
  const s = per.slice().sort((a, b) => a.bossMed - b.bossMed || a.bossMean - b.bossMean);
  return { strong: s[0], weak: s[s.length - 1] };
}
function okMark(tier, s) {
  const sc = sim.scoreGroup(tier, s);
  return sc.d.map((x) => (x === 0 ? "✓" : "✗")).join("");
}

// Tabel 3: hasil per lawan x ukuran regu x profil.
function mainTable(res, label) {
  const L = ["| Lawan | Profil | Anggota | Baris | Menang % | Aksi bos / laga, median (p10–p90) | Giliran Sora (median) | Broken 0 / 1 / 2 (% laga) | Broken pertama, % laga (p10–p90) | % laga 3+ aksi bos beruntun | Sasaran aksi·Broken·beruntun |",
    "|---|---|---|---|---|---|---|---|---|---|---|"];
  groupsOrdered(res).forEach((k) => {
    const g = res[k];
    const row = (who, s) => "| " + NAME[g.enemy] + " | " + g.profile + " | " + g.size + " | " + who + " | " + fmt(s.win) + " | " + rng(s.bossMed, s.bossP10, s.bossP90) + " | " + fmt(s.turnsMed) +
      " | " + s.brk.slice(0, 3).map(fmt).join(" / ") + (s.brk[3] ? " (3+: " + fmt(s.brk[3]) + ")" : "") + " | " + (s.fbN ? rng(s.fbMed, s.fbP10, s.fbP90) + (s.fbN < s.n ? " [n=" + s.fbN + "]" : "") : "-") +
      " | " + fmt(s.streak3) + " | " + okMark(g.tier, s) + " |";
    if (g.per.length > 1) {
      L.push(row("gabungan " + g.per.length + " kombinasi", g.all));
      const ex = extremes(g.per);
      L.push(row("terkuat: " + ex.strong.party, ex.strong));
      L.push(row("terlemah: " + ex.weak.party, ex.weak));
    } else L.push(row(g.size === 1 ? "solo" : g.per[0].party, g.all));
  });
  return "**" + label + "**\n\n" + L.join("\n");
}

// Tabel 4: bahaya.
function dangerTable(res, label) {
  const L = ["| Lawan | Profil | Anggota | Damage diterima / laga, median (p90): Sora · Toma · Nata · Shiori · Kensei | % laga Sora tumbang | % laga ada companion KO | HP Sora sisa, median (p10) / maks |",
    "|---|---|---|---|---|---|---|"];
  groupsOrdered(res).forEach((k) => {
    const g = res[k], s = g.all;
    const d = COMP.map((id) => (s.dmgMed[id] === undefined ? "–" : fmt(s.dmgMed[id]) + " (" + fmt(s.dmgP90[id]) + ")")).join(" · ");
    L.push("| " + NAME[g.enemy] + " | " + g.profile + " | " + g.size + " | " + d + " | " + fmt(s.soraDead) + " | " + fmt(s.compKo) + " | " + fmt(s.soraHpLeftMed) + " (" + fmt(s.soraHpLeftP10) + ") / " + s.soraMaxHp + " |");
  });
  return "**" + label + "**\n\n" + L.join("\n");
}

// Tabel 5: porsi target per anggota.
function shareTable(v0, v2) {
  const L = ["| Lawan | Profil | Anggota | Aturan | Sora % SINGLE saat 4 hidup (n) | SINGLE: Sora · Toma · Nata · Shiori · Kensei (%) | RANDOM per ketukan: Sora · Toma · Nata · Shiori · Kensei (%) | Sasaran SINGLE sama beruntun, maks |",
    "|---|---|---|---|---|---|---|---|"];
  groupsOrdered(v2).forEach((k) => {
    const g = v2[k];
    if (g.size === 1) return;
    [["sekarang", v0 && v0[k]], ["V2", g]].forEach(([lbl, x]) => {
      if (!x) return;
      const s = x.all;
      const sh = (o) => COMP.map((id) => (o[id] === undefined ? "–" : fmt(o[id]))).join(" · ");
      L.push("| " + NAME[g.enemy] + " | " + g.profile + " | " + g.size + " | " + lbl + " | " + (s.single4N ? fmt(s.single4.sora || 0) + " (" + s.single4N + ")" : "-") + " | " + sh(s.single) + " | " + (s.randN ? sh(s.rand) : "-") + " | " + s.maxSameSingle + " |");
    });
  });
  return L.join("\n");
}

// Tabel 6: pengaman mob.
function mobTable(v0, v2) {
  const L = ["| Lawan | Profil | Menang % sekarang / V2 | Giliran Sora median (p10–p90) sekarang | V2 | Selisih median | Broken 0/1/2 sekarang | V2 |", "|---|---|---|---|---|---|---|---|"];
  sim.MOBS.forEach((m) => {
    const a = v0[m.key].all, b = v2[m.key].all;
    L.push("| " + m.enemy + " | " + m.profile + " | " + fmt(a.win) + " / " + fmt(b.win) + " | " + rng(a.turnsMed, a.turnsP10, a.turnsP90) + " | " + rng(b.turnsMed, b.turnsP10, b.turnsP90) + " | " + (b.turnsMed - a.turnsMed >= 0 ? "+" : "") + fmt(b.turnsMed - a.turnsMed) +
      " | " + a.brk.slice(0, 3).map(fmt).join("/") + " | " + b.brk.slice(0, 3).map(fmt).join("/") + " |");
  });
  return L.join("\n");
}

// Stat lawan per ukuran regu.
function infoTable(info) {
  const L = ["| Lawan | Aturan | HP 1 / 2 / 3 / 4 anggota | Break 1 / 2 / 3 / 4 | Slot 1 / 2 / 3 / 4 | SPD | Lemah / tahan |", "|---|---|---|---|---|---|---|"];
  ["V0", "V2"].forEach((v) => (info[v] || []).forEach(([k, arr]) => {
    L.push("| " + NAME[k] + " | " + (v === "V0" ? "sekarang" : "V2") + " | " + arr.map((x) => x.hp).join(" / ") + " | " + arr.map((x) => x.brk).join(" / ") + " | " + arr.map((x) => x.slots).join(" / ") + " | " + arr[0].spd + " | " + arr[0].weak.join(",") + " / " + arr[0].resist.join(",") + " |");
  }));
  return L.join("\n");
}

// Ringkasan sasaran per tingkat.
function targetSummary(res) {
  const L = ["| Tingkat | Kelompok (lawan · profil · anggota) | Aksi bos median | Sasaran | Broken pertama median | % 3+ beruntun | Tercapai |", "|---|---|---|---|---|---|---|"];
  groupsOrdered(res).forEach((k) => {
    const g = res[k], s = g.all;
    const t = sim.TARGET_BOSS[g.tier];
    L.push("| " + TIER_LBL[g.tier] + " | " + g.enemy + " · " + g.profile + " · " + g.size + " | " + fmt(s.bossMed) + " | " + t[0] + "–" + t[1] + " | " + fmt(s.fbMed) + " | " + fmt(s.streak3) + " | " + okMark(g.tier, s) + " |");
  });
  return L.join("\n");
}

function lostTable(res) {
  const L = ["| Lawan | Profil | Anggota | Slot bangkit hilang | Dorongan Broken | Pengendali Jarak | Companion | Damage: Sora · companion · tangkis/balas · assist · DoT (%) |", "|---|---|---|---|---|---|---|---|"];
  groupsOrdered(res).forEach((k) => {
    const g = res[k], s = g.all, l = s.lostPct, d = s.dmgBy;
    L.push("| " + NAME[g.enemy] + " | " + g.profile + " | " + g.size + " | " + fmt(l.brokenSkip) + " | " + fmt(l.brokenPush || 0) + " | " + fmt(l.pengendaliJarak || 0) + " | " + fmt(l.companion || 0) +
      " | " + [d.sora, d.comp, d.parry, d.assist, d.dot].map((x) => fmt(x || 0)).join(" · ") + " |");
  });
  return L.join("\n");
}

function traceTable(cari) {
  const L = ["| Tingkat | Damage Sora | Break dasar | HP tambahan | z | Sasaran tercapai | Jarak |", "|---|---|---|---|---|---|---|"];
  cari.trace.forEach((t) => L.push("| " + TIER_LBL[t.tier] + " | " + fmt(t.soraDmg) + " | " + t.x.brk + " | " + fmt(t.x.hp) + " | " + fmt(t.x.z) + " | " + t.sc.ok + "/" + t.sc.max + " | " + fmt(Math.round(t.sc.dist * 100) / 100) + " |"));
  return L.join("\n");
}

const parts = [];
const banding = load("banding.json"), akhir = load("akhir.json"), maks = load("maks.json"), cari = load("cari.json");
if (akhir) {
  parts.push("## Angka terpilih\n\n```\n" + JSON.stringify(akhir.picked) + "\n```");
  parts.push("## Stat lawan\n\n" + infoTable(akhir.info));
  parts.push("## Hasil V2 terpilih\n\n" + mainTable(akhir.v2, "V2 angka terpilih, " + akhir.runs + " laga per kondisi"));
  parts.push("## Hasil aturan sekarang (V0)\n\n" + mainTable(akhir.v0, "V0, profil dan benih sama"));
  parts.push("## Sasaran per kelompok (V2 terpilih)\n\n" + targetSummary(akhir.v2));
  parts.push("## Bahaya (V2 terpilih)\n\n" + dangerTable(akhir.v2, "V2 terpilih"));
  parts.push("## Bahaya (V0)\n\n" + dangerTable(akhir.v0, "V0"));
  parts.push("## Porsi target\n\n" + shareTable(akhir.v0, akhir.v2));
  parts.push("## Pengaman mob\n\n" + mobTable(akhir.v0, akhir.v2));
  parts.push("## Giliran bos hilang dan sumber damage (V2 terpilih)\n\n" + lostTable(akhir.v2));
}
if (maks) parts.push("## Semua tuas di batas\n\n" + mainTable(maks.v2, "damage Sora 0,90, HP x1,30, z 0,30, Break terpilih"));
if (banding) {
  parts.push("## V2 angka awal\n\n" + mainTable(banding.v2, "V2 awal: damage 1,00, Break dasar 4/5/6, HP x1,00, z 0"));
  parts.push("## Pengaman mob V2 awal\n\n" + mobTable(banding.v0, banding.v2));
}
if (cari) {
  parts.push("## Pengaman mob per pengali damage Sora\n\n```\n" + JSON.stringify(cari.mobSafe) + "\n```");
  parts.push("## Jejak pencarian\n\n" + traceTable(cari));
}
fs.writeFileSync(path.join(OUT, "tabel.md"), parts.join("\n\n") + "\n");
console.log("tabel.md: " + parts.length + " bagian");
