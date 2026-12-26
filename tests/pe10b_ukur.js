/* PE-10b: tabel bahaya dan panjang laga Zona 1 terhadap sasaran kartu (P0 10.14). Kode asli, alat dari tests/pe10a_ukur.js.
 *
 *   node tests/pe10b_ukur.js wajar  [laga per susunan party = 240]   parry 85%: bahaya + panjang laga
 *   node tests/pe10b_ukur.js kurang [240]                            parry 70%: bahaya
 *   node tests/pe10b_ukur.js jimat  [240]                            Jimat Gema Sunyi (simulasi) lawan boss_l10 dan mini bos solo
 *   node tests/pe10b_ukur.js profil                                  isi profil uji
 *
 * Tiga bagian pertama boleh jalan bersamaan (PE10A_PAGES=2). OV='{"...":angka}' mencoba setelan lain di memori saja.
 * HANYA='eboss_l5.*(M-|K-)' membatasi susunan (cocok dengan lawan|profil|ukuran regu).
 * MASUK / MELESET dicetak, bukan LULUS / GAGAL: angka penyetelan hanya diubah pemilik.
 * Kalah = seluruh party tumbang (DEFEAT). Sisa HP Sora: tumbang = 0, laga kalah ikut dihitung.
 */
"use strict";
const U = require("./pe10a_ukur.js");

// ------------------------------------------------------------------ sasaran bahaya
const BAHAYA = {
  bos: { wajar: { soraHp: [65, 80], hpP10: [15, 40], lose: [0, 4.99] }, kurang: { lose: [5, 30] } },
  mini: { wajar: { soraHp: [65, 90], lose: [0, 4.99] }, kurang: { lose: [0, 29.99] } },
  mob: { wajar: { hpLoss: [1, 12], lose: [0, 0] }, kurang: { hpLoss: [3, 30], lose: [0, 1] } },
  kasual: { wajar: { lose: [0, 5] }, kurang: { lose: [15, 40] } }
};
const NAMA = { soraHp: "median", hpP10: "p10", lose: "kalah", hpLoss: "hilang" };
const G = U.GROUPS;
// [judul, kelompok, jenis sasaran (null = dilaporkan saja), ikut tabel panjang laga]
const BAGIAN = [
  ["Bos, tipe menengah", [].concat(G.eboss, G.labirin), "bos", true],
  ["Mini bos solo", G.mini.filter((g) => g.size === 1), "mini", true],
  ["obj_block_f9 (Sora + Toma)", G.blok, "mini", false],
  ["Mini bos regu (tanpa sasaran bahaya)", G.mini.filter((g) => g.size > 1), null, true],
  ["Sisa PE-10a", G.sisa, null, true],
  ["Mob dan elite per pertemuan", G.lantai, "mob", false],
  ["Mob dan elite satu lawan / kawanan (tanpa sasaran)", G.mob, null, false],
  ["Bos, tipe kasual", G.kasual.filter((g) => /^K-/.test(g.profile)), "kasual", false],
  ["Bos, tipe kasual dengan gear lebih rendah (tanpa sasaran)", G.kasual.filter((g) => /^Kg-/.test(g.profile)), null, false]
].map((b) => [b[0], b[1].filter((g) => new RegExp(process.env.HANYA || ".").test(g.key)), b[2], b[3]]).filter((b) => b[1].length);

function miss(s, target) {
  return Object.keys(target).filter((k) => s[k] < target[k][0] || s[k] > target[k][1]).map((k) => NAMA[k]);
}
function panjang(s) {
  const [lo, hi] = U.targetOf(s.foe, s.size), bad = [];
  if (s.acts < lo - 1 || s.acts > hi + 1) bad.push("aksi");
  if (s.fb < 33 || s.fb > 62) bad.push("Broken");
  if (s.maxBroken > 2) bad.push("jumlah Broken");
  if (s.maxStreak > 3) bad.push("beruntun");
  if (s.soraShare !== null && (s.soraShare < 20 || s.soraShare > 30)) bad.push("porsi Sora");
  return { t: (Math.round(lo * 100) / 100) + (hi === Infinity ? "+" : "-" + hi), bad };
}
const row = (c) => console.log("| " + c.join(" | ") + " |");
const head = (c) => { row(c); row(c.map(() => "---")); };
const verdict = (bad) => bad.length ? "MELESET: " + bad.join(", ") : "masuk";
const regu = (s) => s.size === 1 ? "solo" : "regu " + s.size;

async function bahaya(pool, runs, jenis) {
  const all = {}, missed = [];
  const groups = [].concat(...BAGIAN.map((b) => b[1])), seen = {};
  Object.assign(all, await U.measure(pool, groups.filter((g) => !seen[g.key] && (seen[g.key] = 1)), runs, { parry: jenis === "wajar" ? 0.85 : 0.7 }));
  console.log("\n## Bahaya, parry " + (jenis === "wajar" ? "85% (wajar)" : "70% (kurang mahir)") + ", " + runs + " laga per susunan party");
  BAGIAN.forEach(([judul, gs, sasaran]) => {
    const t = sasaran && BAHAYA[sasaran][jenis];
    console.log("\n" + judul + (t ? "; sasaran " + Object.keys(t).map((k) => NAMA[k] + " " + t[k].join("-") + "%").join(", ") : ""));
    head(["Lawan", "Profil", "Party", "Laga", "Median HP Sora", "p10", "Rata-rata hilang", "Kalah", "Sora tumbang", "Hasil"]);
    gs.forEach((g) => {
      const s = all[g.key], bad = t ? miss(s, t) : [];
      if (bad.length) missed.push(s.label + " " + s.profile + " " + regu(s) + ": " + bad.join(", "));
      row([s.label, s.profile, regu(s), s.n, s.soraHp + "%", s.hpP10 + "%", s.hpLoss + "%", s.lose + "%", s.ko + "%", t ? verdict(bad) : "-"]);
      (s.perComp || []).forEach((c) => row(["&nbsp;&nbsp;" + c.comp, "", "", c.n, c.soraHp + "%", c.hpP10 + "%", c.hpLoss + "%", c.lose + "%", c.ko + "%", "-"]));
    });
  });
  if (jenis === "wajar") {
    console.log("\n## Panjang laga (parry 85%); toleransi aksi +-1, Broken 35-60% +-2 poin");
    head(["Lawan", "Profil", "Party", "Aksi musuh median (p10-p90)", "Sasaran", "Broken pertama", "Broken maks", "Beruntun maks", "SINGLE ke Sora (4 hidup)", "Giliran Sora", "Hasil"]);
    BAGIAN.filter((b) => b[3]).forEach((b) => b[1].forEach((g) => {
      const s = all[g.key], p = panjang(s);
      if (p.bad.length) missed.push("[panjang] " + s.label + " " + s.profile + " " + regu(s) + ": " + p.bad.join(", "));
      row([s.label, s.profile, regu(s), s.acts + " (" + s.actsP10 + "-" + s.actsP90 + ")", p.t, s.fb + "%", s.maxBroken, s.maxStreak, s.soraShare === null ? "-" : s.soraShare + "%", s.sora, verdict(p.bad)]);
    }));
    if (BAGIAN.some((b) => b[0].indexOf("obj_block") === 0)) {
      console.log("\nobj_block_f9 (tanpa sasaran panjang laga)");
    head(["Isian", "Aksi semua musuh", "Aksi Kepala Penjarah", "Broken pertama", "Broken maks", "Beruntun maks", "Giliran Sora"]);
    G.blok.forEach((g) => { const s = all[g.key]; row([s.label, s.acts + " (" + s.actsP10 + "-" + s.actsP90 + ")", s.leadActs, s.fb + "%", s.maxBroken, s.maxStreak, s.sora]); });
    }
  }
  return missed;
}

async function jimat(pool, runs) {
  const gs = [].concat(G.labirin, G.mini.filter((g) => g.size === 1)), missed = [];
  const tanpa = await U.measure(pool, gs, runs, {}), pakai = await U.measure(pool, gs, runs, { jimat: true });
  console.log("\n## Jimat Gema Sunyi (simulasi: menggantikan aksesori Sora; SPD +12, RES +7, FP awal +2), parry 85%");
  head(["Lawan", "Profil", "Party", "Aksi musuh tanpa", "Aksi musuh dengan", "Batas bawah", "Broken pertama tanpa > dengan", "Median HP Sora tanpa > dengan", "Kalah tanpa > dengan", "Hasil"]);
  gs.forEach((g) => {
    const a = tanpa[g.key], b = pakai[g.key], lo = U.targetOf(g.foe, g.size)[0];
    const v = b.acts >= lo ? "masuk" : b.acts >= lo - 1 ? "masuk dengan toleransi 1" : "DI BAWAH BATAS" + (a.acts < lo - 1 ? " (sama tanpa jimat)" : "");
    if (b.acts < lo - 1) missed.push(b.label + " " + b.profile + " " + regu(b) + ": aksi " + b.acts + " (tanpa jimat " + a.acts + ")");
    row([b.label, b.profile, regu(b), a.acts, b.acts, lo, a.fb + "% > " + b.fb + "%", a.soraHp + "% > " + b.soraHp + "%", a.lose + "% > " + b.lose + "%", v]);
  });
  return missed;
}

async function profil(pool) {
  for (const pk of ["M-L5a", "M-L5b", "M-L10a", "K-L5a", "K-L5b", "K-L10a", "Kg-L5a", "Kg-L10a", "F1", "F3", "F7", "F9", "A-L5a", "A-L5b"]) {
    const d = await pool.run((k) => window.__pe10a.describe(k), pk);
    console.log("\n" + pk + " (gear " + d.grade + ")");
    Object.keys(d).filter((k) => k !== "grade").forEach((k) => { const c = d[k]; console.log("  " + k + " Lv " + c.lv + " | HP " + c.hp + " ATK " + c.atk + " DEF " + c.def + " SPD " + c.spd + " CRIT " + c.crit + " EVA " + c.eva + " FP " + c.fp + " | MIGHT " + c.stats.might + " AGI " + c.stats.agi + " END " + c.stats.end + " INS " + c.stats.ins + " | " + JSON.stringify(c.skills) + (c.sisaSp || c.sisaPoin ? " | sisa SP " + c.sisaSp + ", poin " + c.sisaPoin : "")); });
  }
  return [];
}

(async () => {
  const part = process.argv[2] || "wajar", runs = Number(process.argv[3]) || 240;
  const pool = await U.openPool(part === "profil" ? 1 : Number(process.env.PE10A_PAGES) || 4);
  const missed = part === "jimat" ? await jimat(pool, runs) : part === "profil" ? await profil(pool) : await bahaya(pool, runs, part);
  const err = await pool.errors();
  await pool.close();
  console.log("\nMeleset (" + missed.length + "):" + (missed.length ? "\n- " + missed.join("\n- ") : " tidak ada"));
  console.log("Galat: " + err.length + (err.length ? " " + JSON.stringify(err.slice(0, 5)) : ""));
  process.exit(err.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
