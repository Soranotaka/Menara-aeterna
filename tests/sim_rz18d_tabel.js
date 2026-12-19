/* SIM-RZ18d: susun tabel markdown dari tests/sim_rz18d_out/akhir.json (+ diag*.json bila ada).
 *   node tests/sim_rz18d_tabel.js  -> tests/sim_rz18d_out/tabel.md
 * Turunan tests/sim_rz18c_tabel.js.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const sim = require("./sim_rz18d.js");
const OUT = path.join(__dirname, "sim_rz18d_out");
const load = (n) => (fs.existsSync(path.join(OUT, n)) ? JSON.parse(fs.readFileSync(path.join(OUT, n), "utf8")) : null);

const fmt = (x) => (x === null || x === undefined || Number.isNaN(x) ? "-" : String(Math.round(x * 10) / 10).replace(".", ","));
const rng = (m, a, b) => fmt(m) + " (" + fmt(a) + "–" + fmt(b) + ")";
const COMP = ["sora", "toma", "nata", "shiori", "kensei"];
const NAME = sim.ENEMY_NAME;
const ORDER = ["sentinel5", "gate10", "chief5", "chief9", "sentinel9", "eboss_l5", "boss_l10"];
const SCALE = [1, 1.55, 2.05, 2.5];
const sg = (x) => (x == null ? "-" : (x > 0 ? "+" : "") + fmt(x));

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
const mk = (v) => (v === null ? "·" : v ? "✓" : "✗");
function marks(enemy, size, s) { const c = sim.checkV4(enemy, size, s); return [c.aksi, c.broken1, c.beruntun4, c.maks2].map(mk).join(""); }

function paramTable(p) {
  const L = ["| Tingkat / objek | Break dasar | Break 1 / 2 / 3 / 4 anggota | HP tambahan | z | Slot 1 / 2 / 3 / 4 |", "|---|---|---|---|---|---|"];
  const lbl = { MINI_BOSS: "Mini bos (nilai tingkat)", EXTRA_BOSS: "Extra Boss", LABYRINTH_BOSS: "Bos Labirin" };
  Object.keys(p.tier).forEach((t) => {
    const x = p.tier[t];
    L.push("| " + lbl[t] + " | " + x.brk + " | " + SCALE.map((m) => Math.round(x.brk * m)).join(" / ") + " | ×" + x.hp.toFixed(2).replace(".", ",") + " | " + x.z.toFixed(2).replace(".", ",") + " | 2 / 2 / 3 / 3 |");
    if (t === "MINI_BOSS" && p.brkObj) Object.keys(p.brkObj).forEach((k) => {
      const b = p.brkObj[k];
      L.push("| ↳ isian objek `" + k + "` | **" + b + "** | " + SCALE.map((m) => Math.round(b * m)).join(" / ") + " | ×" + x.hp.toFixed(2).replace(".", ",") + " | " + x.z.toFixed(2).replace(".", ",") + " | 2 / 2 / 3 / 3 |");
    });
  });
  return L.join("\n");
}

function mainTable(res, withExtremes) {
  const L = ["| Lawan | Profil | Anggota | Baris | Menang % | Aksi bos / laga, median (p10–p90) | Sasaran | Giliran Sora | Broken 0 / 1 / 2 % | Broken pertama % laga, median (p10–p90) | % laga tepat 3 beruntun | % laga 4+ | aksi·Broken·4+·≤2 |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|---|"];
  groupsOrdered(res).forEach((k) => {
    const g = res[k];
    const row = (who, s) => "| " + NAME[g.enemy] + " | " + g.profile + " | " + g.size + " | " + who + " | " + fmt(s.win) + " | " + rng(s.bossMed, s.bossP10, s.bossP90) + " | " + sim.tgtLabel(sim.targetV4(g.enemy, g.size)) + " | " + fmt(s.turnsMed) +
      " | " + s.brk.slice(0, 3).map(fmt).join(" / ") + (s.brk[3] ? " (3+: " + fmt(s.brk[3]) + ")" : "") + " | " + (s.fbN ? rng(s.fbMed, s.fbP10, s.fbP90) + (s.fbN < s.n ? " [n=" + s.fbN + "]" : "") : "-") +
      " | " + fmt(s.streakEq3) + " | " + fmt(s.streak4) + " | " + marks(g.enemy, g.size, s) + " |";
    if (g.per.length > 1) {
      L.push(row("gabungan " + g.per.length + " kombinasi", g.all));
      if (withExtremes) { const ex = extremes(g.per); L.push(row("terkuat: " + ex.strong.party, ex.strong)); L.push(row("terlemah: " + ex.weak.party, ex.weak)); }
    } else L.push(row(g.size === 1 ? "solo" : g.per[0].party, g.all));
  });
  return L.join("\n");
}

function perComboTable(res) {
  const L = ["| Lawan | Profil | Anggota | Kombinasi | Aksi bos median (p10–p90) | Giliran Sora | Broken 0/1/2 | Broken pertama % | % tepat 3 beruntun | Aksi ke-4 ditunda / laga |", "|---|---|---|---|---|---|---|---|---|---|"];
  groupsOrdered(res).forEach((k) => {
    const g = res[k];
    if (g.per.length < 2) return;
    g.per.forEach((s) => L.push("| " + g.enemy + " | " + g.profile + " | " + g.size + " | " + s.party + " | " + rng(s.bossMed, s.bossP10, s.bossP90) + " | " + fmt(s.turnsMed) + " | " + s.brk.slice(0, 3).map(fmt).join("/") + " | " + fmt(s.fbMed) + " | " + fmt(s.streakEq3) + " | " + fmt(s.capDelayMean) + " |"));
  });
  return L.join("\n");
}

function compareTable(a) {
  const L = ["| Lawan | Profil | Anggota | Aksi bos: V0 → V3 → **V4** | Broken pertama %: V0 → V3 → V4 | Broken 2 %: V0 → V3 → V4 | % laga 3+ beruntun: V0 → V3 → V4 | % 4+: V0 → V3 → V4 | Giliran Sora: V0 → V3 → V4 |", "|---|---|---|---|---|---|---|---|---|"];
  groupsOrdered(a.v4).forEach((k) => {
    const o = a.v0[k].all, t = a.v3[k].all, n = a.v4[k].all, g = a.v4[k];
    L.push("| " + NAME[g.enemy] + " | " + g.profile + " | " + g.size + " | " + fmt(o.bossMed) + " → " + fmt(t.bossMed) + " → **" + fmt(n.bossMed) + "** | " + fmt(o.fbMed) + " → " + fmt(t.fbMed) + " → " + fmt(n.fbMed) +
      " | " + fmt(o.brk[2] + (o.brk[3] || 0)) + " → " + fmt(t.brk[2]) + " → " + fmt(n.brk[2]) + " | " + fmt(o.streak3) + " → " + fmt(t.streak3) + " → " + fmt(n.streak3) + " | " + fmt(o.streak4) + " → " + fmt(t.streak4) + " → " + fmt(n.streak4) +
      " | " + fmt(o.turnsMed) + " → " + fmt(t.turnsMed) + " → " + fmt(n.turnsMed) + " |");
  });
  return L.join("\n");
}

function dangerTable(res) {
  const L = ["| Lawan | Profil | Anggota | Damage diterima / laga, median (p90): Sora · Toma · Nata · Shiori · Kensei | Sora tumbang % | Companion KO % | HP Sora sisa median (p10) / maks |", "|---|---|---|---|---|---|---|"];
  groupsOrdered(res).forEach((k) => {
    const g = res[k], s = g.all;
    const d = COMP.map((id) => (s.dmgMed[id] === undefined ? "–" : fmt(s.dmgMed[id]) + " (" + fmt(s.dmgP90[id]) + ")")).join(" · ");
    L.push("| " + NAME[g.enemy] + " | " + g.profile + " | " + g.size + " | " + d + " | " + fmt(s.soraDead) + " | " + fmt(s.compKo) + " | " + fmt(s.soraHpLeftMed) + " (" + fmt(s.soraHpLeftP10) + ") / " + s.soraMaxHp + " |");
  });
  return L.join("\n");
}

function shareTable(a) {
  const L = ["| Lawan | Profil | Anggota | Sora % SINGLE saat 4 hidup: V0 → V3 → **V4** (n V4) | SINGLE V4: Sora · Toma · Nata · Shiori · Kensei (%) | RANDOM per ketukan V4: Sora · Toma · Nata · Shiori · Kensei (%) | Sasaran SINGLE sama beruntun maks V4 |", "|---|---|---|---|---|---|---|"];
  groupsOrdered(a.v4).forEach((k) => {
    const g = a.v4[k];
    if (g.size === 1) return;
    const o = a.v0[k].all, t = a.v3[k].all, s = g.all;
    const sh = (x) => COMP.map((id) => (x[id] === undefined ? "–" : fmt(x[id]))).join(" · ");
    L.push("| " + NAME[g.enemy] + " | " + g.profile + " | " + g.size + " | " + (s.single4N ? fmt(o.single4.sora || 0) + " → " + fmt(t.single4.sora || 0) + " → **" + fmt(s.single4.sora || 0) + "** (" + s.single4N + ")" : "–") + " | " + sh(s.single) + " | " + (s.randN ? sh(s.rand) : "-") + " | " + s.maxSameSingle + " |");
  });
  return L.join("\n");
}

function mobTable(a) {
  const L = ["| Lawan | Profil | Menang % V0 / V4 | Giliran Sora median (p10–p90): V0 | V3 | V4 | Selisih median V4 − V0 | Broken 0/1/2: V0 → V4 |", "|---|---|---|---|---|---|---|---|"];
  sim.MOBS.forEach((m) => {
    const o = a.v0[m.key].all, t = a.v3[m.key].all, n = a.v4[m.key].all;
    L.push("| " + m.enemy + " | " + m.profile + " | " + fmt(o.win) + " / " + fmt(n.win) + " | " + rng(o.turnsMed, o.turnsP10, o.turnsP90) + " | " + rng(t.turnsMed, t.turnsP10, t.turnsP90) + " | " + rng(n.turnsMed, n.turnsP10, n.turnsP90) +
      " | " + sg(n.turnsMed - o.turnsMed) + " | " + o.brk.slice(0, 3).map(fmt).join("/") + " → " + n.brk.slice(0, 3).map(fmt).join("/") + " |");
  });
  return L.join("\n");
}

function infoTable(info) {
  const L = ["| Lawan | Aturan | HP 1 / 2 / 3 / 4 anggota | Break 1 / 2 / 3 / 4 | Slot 1 / 2 / 3 / 4 | SPD | Lemah / tahan |", "|---|---|---|---|---|---|---|"];
  ["V0", "V3", "V4"].forEach((v) => (info[v] || []).forEach(([k, arr]) => {
    L.push("| " + NAME[k] + " | " + (v === "V0" ? "sekarang" : v) + " | " + arr.map((x) => x.hp).join(" / ") + " | " + arr.map((x) => x.brk).join(" / ") + " | " + arr.map((x) => x.slots).join(" / ") + " | " + arr[0].spd + " | " + arr[0].weak.join(",") + " / " + arr[0].resist.join(",") + " |");
  }));
  return L.join("\n");
}

function lostTable(res) {
  const L = ["| Lawan | Profil | Anggota | Slot bangkit hilang | Dorongan Broken | Pengendali Jarak | Companion | Mundur skill ditolak kunci / laga (Sora) | Dorongan Broken dilewati / laga | Aksi ke-4 ditunda / laga (% laga) | Damage: Sora · companion · tangkis/balas · assist · DoT (%) |", "|---|---|---|---|---|---|---|---|---|---|---|"];
  groupsOrdered(res).forEach((k) => {
    const g = res[k], s = g.all, l = s.lostPct, d = s.dmgBy;
    L.push("| " + NAME[g.enemy] + " | " + g.profile + " | " + g.size + " | " + fmt(l.brokenSkip) + " | " + fmt(l.brokenPush || 0) + " | " + fmt(l.pengendaliJarak || 0) + " | " + fmt(l.companion || 0) +
      " | " + fmt(s.delayBlockedMean) + " (" + fmt(s.delayBlockedSoraMean) + ") | " + fmt(s.pushBlockedMean) + " | " + fmt(s.capDelayMean) + " (" + fmt(s.capDelayGames) + ") | " + [d.sora, d.comp, d.parry, d.assist, d.dot].map((x) => fmt(x || 0)).join(" · ") + " |");
  });
  return L.join("\n");
}

const parts = [];
const a = load("akhir.json");
if (a && a.v4) {
  parts.push("## Angka V4\n\n" + paramTable(a.params.V4));
  parts.push("## Stat lawan\n\n" + infoTable(a.info));
  parts.push("## Hasil V4\n\n" + mainTable(a.v4, true));
  if (a.v3 && a.v0) parts.push("## V0 V3 V4\n\n" + compareTable(a));
  parts.push("## Hasil V4 per kombinasi\n\n" + perComboTable(a.v4));
  parts.push("## Bahaya V4\n\n" + dangerTable(a.v4));
  if (a.v3 && a.v0) { parts.push("## Porsi target\n\n" + shareTable(a)); parts.push("## Pengaman mob\n\n" + mobTable(a)); }
  parts.push("## Giliran bos hilang (V4)\n\n" + lostTable(a.v4));
  if (a.v3) parts.push("## Giliran bos hilang (V3)\n\n" + lostTable(a.v3));
  if (a.v3) parts.push("## Hasil V3\n\n" + mainTable(a.v3, false));
  if (a.v0) parts.push("## Hasil V0\n\n" + mainTable(a.v0, false));
}
fs.readdirSync(OUT).filter((f) => /^diag.*\.json$/.test(f)).forEach((f) => {
  const d = load(f);
  parts.push("## Diagnosa " + f.replace(".json", "") + "\n\nParameter: `" + JSON.stringify(d.prm) + "`\n\n" + mainTable(d.res, false));
});
fs.writeFileSync(path.join(OUT, "tabel.md"), parts.join("\n\n") + "\n");
console.log("tabel.md: " + parts.length + " bagian");
