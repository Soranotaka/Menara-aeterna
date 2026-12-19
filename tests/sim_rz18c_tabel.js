/* SIM-RZ18c: susun tabel markdown dari tests/sim_rz18c_out/{cari,akhir,maks}.json.
 *   node tests/sim_rz18c_tabel.js  -> tests/sim_rz18c_out/tabel.md
 * Turunan tests/sim_rz18b_tabel.js.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const sim = require("./sim_rz18c.js");
const OUT = path.join(__dirname, "sim_rz18c_out");
const load = (n) => (fs.existsSync(path.join(OUT, n)) ? JSON.parse(fs.readFileSync(path.join(OUT, n), "utf8")) : null);

const fmt = (x) => (x === null || x === undefined || Number.isNaN(x) ? "-" : String(Math.round(x * 10) / 10).replace(".", ","));
const f2 = (x) => String(x).replace(".", ",");
const rng = (m, a, b) => fmt(m) + " (" + fmt(a) + "–" + fmt(b) + ")";
const TIER_LBL = { MINI_BOSS: "mini bos", EXTRA_BOSS: "Extra Boss", LABYRINTH_BOSS: "Bos Labirin" };
const COMP = ["sora", "toma", "nata", "shiori", "kensei"];
const NAME = sim.ENEMY_NAME;
const ORDER = ["sentinel5", "gate10", "chief5", "chief9", "sentinel9", "eboss_l5", "boss_l10"];
const SCALE = [1, 1.55, 2.05, 2.5];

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
function okMark(enemy, s) { return sim.scoreGroup(enemy, s).d.slice(0, 3).map((x) => (x === 0 ? "✓" : "✗")).join(""); }
const tgt = (e) => sim.TARGET_BOSS[e].join("–");

// Angka terpilih per tingkat.
function pickedTable(p) {
  const L = ["| Tingkat | Break dasar (SOLO) | Break 1 / 2 / 3 / 4 anggota | Pengali HP tambahan | Zirah z | Slot 1 / 2 / 3 / 4 anggota |", "|---|---|---|---|---|---|"];
  Object.keys(sim.GROUPS).forEach((t) => {
    const x = p.tier[t];
    L.push("| " + TIER_LBL[t] + " | **" + x.brk + "** | " + SCALE.map((m) => Math.round(x.brk * m)).join(" / ") + " | **×" + x.hp.toFixed(2).replace(".", ",") + "** | **" + x.z.toFixed(2).replace(".", ",") + "** | 2 / 2 / 3 / 3 |");
  });
  return L.join("\n");
}

// Tabel utama: lawan x ukuran regu x profil.
function mainTable(res, label, withExtremes) {
  const L = ["| Lawan | Profil | Anggota | Baris | Menang % | Aksi bos / laga, median (p10–p90) | Sasaran | Giliran Sora (median) | Broken 0 / 1 / 2 (% laga) | Broken pertama, % laga, median (p10–p90) | % laga 3+ aksi bos beruntun | aksi·Broken·beruntun |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|"];
  groupsOrdered(res).forEach((k) => {
    const g = res[k];
    const row = (who, s) => "| " + NAME[g.enemy] + " | " + g.profile + " | " + g.size + " | " + who + " | " + fmt(s.win) + " | " + rng(s.bossMed, s.bossP10, s.bossP90) + " | " + tgt(g.enemy) + " | " + fmt(s.turnsMed) +
      " | " + s.brk.slice(0, 3).map(fmt).join(" / ") + (s.brk[3] ? " (3+: " + fmt(s.brk[3]) + ")" : "") + " | " + (s.fbN ? rng(s.fbMed, s.fbP10, s.fbP90) + (s.fbN < s.n ? " [n=" + s.fbN + "]" : "") : "-") +
      " | " + fmt(s.streak3) + " | " + okMark(g.enemy, s) + " |";
    if (g.per.length > 1) {
      L.push(row("gabungan " + g.per.length + " kombinasi", g.all));
      if (withExtremes) {
        const ex = extremes(g.per);
        L.push(row("terkuat: " + ex.strong.party, ex.strong));
        L.push(row("terlemah: " + ex.weak.party, ex.weak));
      }
    } else L.push(row(g.size === 1 ? "solo" : g.per[0].party, g.all));
  });
  return (label ? "**" + label + "**\n\n" : "") + L.join("\n");
}

// Per kombinasi companion (lampiran).
function perComboTable(res) {
  const L = ["| Lawan | Profil | Anggota | Kombinasi | Menang % | Aksi bos median (p10–p90) | Giliran Sora | Broken 0/1/2 | Broken pertama % | % 3+ beruntun |", "|---|---|---|---|---|---|---|---|---|---|"];
  groupsOrdered(res).forEach((k) => {
    const g = res[k];
    if (g.per.length < 2) return;
    g.per.forEach((s) => L.push("| " + g.enemy + " | " + g.profile + " | " + g.size + " | " + s.party + " | " + fmt(s.win) + " | " + rng(s.bossMed, s.bossP10, s.bossP90) + " | " + fmt(s.turnsMed) + " | " + s.brk.slice(0, 3).map(fmt).join("/") + " | " + fmt(s.fbMed) + " | " + fmt(s.streak3) + " |"));
  });
  return L.join("\n");
}

function dangerTable(res, label) {
  const L = ["| Lawan | Profil | Anggota | Damage diterima / laga, median (p90): Sora · Toma · Nata · Shiori · Kensei | % laga Sora tumbang | % laga ada companion KO | HP Sora sisa, median (p10) / maks |",
    "|---|---|---|---|---|---|---|"];
  groupsOrdered(res).forEach((k) => {
    const g = res[k], s = g.all;
    const d = COMP.map((id) => (s.dmgMed[id] === undefined ? "–" : fmt(s.dmgMed[id]) + " (" + fmt(s.dmgP90[id]) + ")")).join(" · ");
    L.push("| " + NAME[g.enemy] + " | " + g.profile + " | " + g.size + " | " + d + " | " + fmt(s.soraDead) + " | " + fmt(s.compKo) + " | " + fmt(s.soraHpLeftMed) + " (" + fmt(s.soraHpLeftP10) + ") / " + s.soraMaxHp + " |");
  });
  return (label ? "**" + label + "**\n\n" : "") + L.join("\n");
}

function shareTable(v0, v3) {
  const L = ["| Lawan | Profil | Anggota | Aturan | Sora % SINGLE saat 4 hidup (n) | SINGLE: Sora · Toma · Nata · Shiori · Kensei (%) | RANDOM per ketukan: Sora · Toma · Nata · Shiori · Kensei (%) | Sasaran SINGLE sama beruntun, maks |",
    "|---|---|---|---|---|---|---|---|"];
  groupsOrdered(v3).forEach((k) => {
    const g = v3[k];
    if (g.size === 1) return;
    [["sekarang", v0 && v0[k]], ["V3", g]].forEach(([lbl, x]) => {
      if (!x) return;
      const s = x.all;
      const sh = (o) => COMP.map((id) => (o[id] === undefined ? "–" : fmt(o[id]))).join(" · ");
      L.push("| " + NAME[g.enemy] + " | " + g.profile + " | " + g.size + " | " + lbl + " | " + (s.single4N ? fmt(s.single4.sora || 0) + " (" + s.single4N + ")" : "-") + " | " + sh(s.single) + " | " + (s.randN ? sh(s.rand) : "-") + " | " + s.maxSameSingle + " |");
    });
  });
  return L.join("\n");
}

function mobTable(v0, v3) {
  const L = ["| Lawan | Profil | Menang % sekarang / V3 | Giliran Sora median (p10–p90) sekarang | V3 | Selisih median | Broken 0/1/2 sekarang | V3 |", "|---|---|---|---|---|---|---|---|"];
  sim.MOBS.forEach((m) => {
    const a = v0[m.key].all, b = v3[m.key].all;
    L.push("| " + m.enemy + " | " + m.profile + " | " + fmt(a.win) + " / " + fmt(b.win) + " | " + rng(a.turnsMed, a.turnsP10, a.turnsP90) + " | " + rng(b.turnsMed, b.turnsP10, b.turnsP90) + " | " + (b.turnsMed - a.turnsMed >= 0 ? "+" : "") + fmt(b.turnsMed - a.turnsMed) +
      " | " + a.brk.slice(0, 3).map(fmt).join("/") + " | " + b.brk.slice(0, 3).map(fmt).join("/") + " |");
  });
  return L.join("\n");
}

function infoTable(info) {
  const L = ["| Lawan | Aturan | HP 1 / 2 / 3 / 4 anggota | Break 1 / 2 / 3 / 4 | Slot 1 / 2 / 3 / 4 | SPD | Lemah / tahan |", "|---|---|---|---|---|---|---|"];
  ["V0", "V3"].forEach((v) => (info[v] || []).forEach(([k, arr]) => {
    L.push("| " + NAME[k] + " | " + (v === "V0" ? "sekarang" : "V3") + " | " + arr.map((x) => x.hp).join(" / ") + " | " + arr.map((x) => x.brk).join(" / ") + " | " + arr.map((x) => x.slots).join(" / ") + " | " + arr[0].spd + " | " + arr[0].weak.join(",") + " / " + arr[0].resist.join(",") + " |");
  }));
  return L.join("\n");
}

function lostTable(res) {
  const L = ["| Lawan | Profil | Anggota | Slot bangkit hilang | Dorongan Broken | Pengendali Jarak | Companion | Mundur ditolak / laga (dari Sora) | Damage: Sora · companion · tangkis/balas · assist · DoT (%) |", "|---|---|---|---|---|---|---|---|---|"];
  groupsOrdered(res).forEach((k) => {
    const g = res[k], s = g.all, l = s.lostPct, d = s.dmgBy;
    L.push("| " + NAME[g.enemy] + " | " + g.profile + " | " + g.size + " | " + fmt(l.brokenSkip) + " | " + fmt(l.brokenPush || 0) + " | " + fmt(l.pengendaliJarak || 0) + " | " + fmt(l.companion || 0) +
      " | " + fmt(s.delayBlockedMean) + " (" + fmt(s.delayBlockedSoraMean) + ") | " + [d.sora, d.comp, d.parry, d.assist, d.dot].map((x) => fmt(x || 0)).join(" · ") + " |");
  });
  return L.join("\n");
}

// Jejak kisi: semua titik per tingkat, urut sasaran tercapai.
function gridTable(cari, tier) {
  const grid = cari.grids[tier];
  const keys = sim.GROUPS[tier].map((g) => g.key);
  const L = ["| Break | HP | z | Sasaran | Jarak | " + keys.map((k) => k.replace(/\|/g, "·")).join(" | ") + " |", "|---|---|---|---|---|" + keys.map(() => "---|").join("")];
  grid.slice().sort((a, b) => b.sc.ok - a.sc.ok || a.sc.dist - b.sc.dist).forEach((t) => {
    L.push("| " + t.x.brk + " | " + f2(t.x.hp) + " | " + f2(t.x.z) + " | " + t.sc.ok + "/" + t.sc.max + " | " + fmt(Math.round(t.sc.dist * 100) / 100) + " | " +
      keys.map((k) => { const s = t.groups[k]; return fmt(s.bossMed) + " · " + fmt(s.fbMed) + " · " + fmt(s.streak3); }).join(" | ") + " |");
  });
  return "Sel kelompok: aksi bos median · Broken pertama % · % 3+ beruntun.\n\n" + L.join("\n");
}

// Pengaruh tuas: rata-rata perubahan (antar-kelompok, antar-titik kisi) bila satu tuas naik dari batas bawah ke batas atas,
// tuas lain tetap.
function leverTable(cari) {
  const L = ["| Tingkat | Tuas (dari → ke) | Δ aksi bos median | Δ Broken pertama % | Δ % 3+ beruntun | Δ giliran Sora | Δ sasaran tercapai |", "|---|---|---|---|---|---|---|"];
  Object.keys(cari.grids).forEach((tier) => {
    const grid = cari.grids[tier];
    const br = sim.BRK_RANGE[tier];
    const lev = [["Break dasar", "brk", br[0], br[br.length - 1]], ["HP tambahan", "hp", 1, 1.3], ["z", "z", 0, 0.3]];
    lev.forEach(([lbl, key, lo, hi]) => {
      const d = { b: [], f: [], s: [], t: [], ok: [] };
      grid.filter((t) => t.x[key] === lo).forEach((a) => {
        const b = grid.find((t) => t.x[key] === hi && ["brk", "hp", "z"].every((k) => k === key || t.x[k] === a.x[k]));
        if (!b) return;
        d.ok.push(b.sc.ok - a.sc.ok);
        Object.keys(a.groups).forEach((g) => {
          const A = a.groups[g], Bq = b.groups[g];
          d.b.push(Bq.bossMed - A.bossMed);
          if (A.fbMed != null && Bq.fbMed != null) d.f.push(Bq.fbMed - A.fbMed);
          d.s.push(Bq.streak3 - A.streak3); d.t.push(Bq.turnsMed - A.turnsMed);
        });
      });
      const m = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
      const sg = (x) => (x == null ? "-" : (x >= 0 ? "+" : "") + fmt(x));
      L.push("| " + TIER_LBL[tier] + " | " + lbl + " " + f2(lo) + " → " + f2(hi) + " | " + sg(m(d.b)) + " | " + sg(m(d.f)) + " | " + sg(m(d.s)) + " | " + sg(m(d.t)) + " | " + sg(m(d.ok)) + " |");
    });
  });
  return L.join("\n");
}

function stagedTable(cari) {
  const L = ["| Tingkat | Tahap | Break | HP | z | Sasaran tercapai | Jarak |", "|---|---|---|---|---|---|---|"];
  Object.keys(cari.staged).forEach((t) => {
    cari.staged[t].steps.forEach((s) => L.push("| " + TIER_LBL[t] + " | " + s.stage + " | " + s.x.brk + " | " + f2(s.x.hp) + " | " + f2(s.x.z) + " | " + s.sc.ok + "/" + s.sc.max + " | " + fmt(Math.round(s.sc.dist * 100) / 100) + " |"));
    const g = cari.gbest[t];
    L.push("| " + TIER_LBL[t] + " | terbaik di kisi | " + g.x.brk + " | " + f2(g.x.hp) + " | " + f2(g.x.z) + " | " + g.sc.ok + "/" + g.sc.max + " | " + fmt(Math.round(g.sc.dist * 100) / 100) + " |");
  });
  return L.join("\n");
}

const parts = [];
const akhir = load("akhir.json"), maks = load("maks.json"), cari = load("cari.json");
if (akhir) {
  parts.push("## Angka terpilih\n\n" + pickedTable(akhir.picked));
  parts.push("## Stat lawan\n\n" + infoTable(akhir.info));
  parts.push("## Hasil V3 terpilih\n\n" + mainTable(akhir.v3, "", true));
  parts.push("## Hasil V3 per kombinasi\n\n" + perComboTable(akhir.v3));
  parts.push("## Hasil aturan sekarang (V0)\n\n" + mainTable(akhir.v0, "", false));
  parts.push("## Bahaya (V3 terpilih)\n\n" + dangerTable(akhir.v3));
  parts.push("## Bahaya (V0)\n\n" + dangerTable(akhir.v0));
  parts.push("## Porsi target\n\n" + shareTable(akhir.v0, akhir.v3));
  parts.push("## Pengaman mob\n\n" + mobTable(akhir.v0, akhir.v3));
  parts.push("## Giliran bos hilang dan sumber damage (V3 terpilih)\n\n" + lostTable(akhir.v3));
}
if (maks) parts.push("## Tuas di batas\n\n" + mainTable(maks.v3, "", false));
if (cari && cari.staged) {
  parts.push("## Pilihan bertahap\n\n" + stagedTable(cari));
  parts.push("## Pengaruh tuas\n\n" + leverTable(cari));
  Object.keys(cari.grids).forEach((t) => parts.push("## Kisi " + TIER_LBL[t] + "\n\n" + gridTable(cari, t)));
}
fs.writeFileSync(path.join(OUT, "tabel.md"), parts.join("\n\n") + "\n");
console.log("tabel.md: " + parts.length + " bagian");
