/* Uji otomatis AR-3b: damage mini bos dan Extra Boss (data saja, P0 v3.9).
 *  1. Tabel ENEMY_CLASS_MULTS: hanya atk MINI_BOSS (1,53) dan EXTRA_BOSS (1,68) berubah; MOB, ELITE, LABYRINTH_BOSS utuh
 *  2. MOB/ELITE/LABYRINTH_BOSS di tempur tidak berubah (stat + damage per jurus = angka sebelum AR-3b)
 *  3. Mini bos dan eboss_l5: HP, DEF, SPD, slot, Break sama dengan pengali lama; hanya ATK naik
 *  4. Sasaran (Sora Lv5 solo, HP 231, DEF 47, tanpa buff, crit mati, semua ketukan kena)
 *  5. Pengali terkecil: 0,01 di bawahnya sasaran tidak tercapai
 *  6. Urutan kekuatan: mini bos < eboss_l5 < boss_l10 (TU-4c: eboss vs boss_l10 lewat ATK dan rata-rata)
 *  7. Duelist (tingkat MINI_BOSS) ikut naik
 *  8. Ukur ulang AR-3a (serangan bos sebelum Broken pertama) dengan pengali lama vs baru
 *  9. Konsol dan 404
 * AR-3c: atk MINI_BOSS 1,53 -> 1,58 dan EXTRA_BOSS 1,68 -> 1,76, spdBase 114 -> 108 dan 113 -> 109 (bagian 1 dan 8
 * disesuaikan; bagian 5 tetap menguji batas AR-3b 1,53 / 1,68 terhadap Sora Lv 5 sebagai angka sejarah).
 * Jalankan dari akar repo:  node tests/ar3b_uji.js   (Playwright + Chromium; data uji hanya di memori)
 */
"use strict";
const A = require("./ar3a_ukur.js");
const U = require("./ar3b_ukur.js");

const OLD = { MINI_BOSS: 1.25, EXTRA_BOSS: 1.35 };
const AR3B = { MINI_BOSS: 1.53, EXTRA_BOSS: 1.68 }; // angka AR-3b (Sora Lv 5); dipakai bagian 5
const NEW = { MINI_BOSS: 2.75, EXTRA_BOSS: 3.4 };  // PE-10b (AR-3c: 1,58 dan 1,76)
const RUNS = Number(process.env.AR3B_RUNS || 40);

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond, info });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + JSON.stringify(info)));
}
const pick = (rows, k) => rows.find((r) => r.key === k);
const moveTotals = (r) => r.moves.map((m) => m.id + "=" + m.total).join(",");

(async () => {
  const g = await A.openGame();
  const page = g.page;

  // ---------------------------------------------------------------- 1. Tabel
  console.log("1. Tabel ENEMY_CLASS_MULTS");
  const rows = await page.evaluate(() => {
    const M = AeternaData.ENEMY_CLASS_MULTS, out = {};
    Object.keys(M).forEach((k) => { out[k] = JSON.stringify(M[k]); });
    return out;
  });
  // relicDropPct: Perbaikan 1A (D149).
  // PE-10a: Break dan slot pindah ke ENEMY_TIER_DEFAULTS (diuji di tests/pe8b_break_uji.js).
  const row = (o) => JSON.stringify(Object.assign({ hp: 0, atk: 0, def: 0, spdBase: 0, spdPerZone: 5, spdPerIndex: 3, expPerZone: 0, coinPerZone: 0 }, o));
  check("MOB: atk 1 -> 2 (PE-10b) -> 1,7 (FIX-5), expPerZone 40 -> 75 (FIX-3) -> 55 (FIX-4) -> 40 (PE-9c)", rows.MOB === row({ hp: 1, atk: 1.7, def: 1, spdBase: 95, expPerZone: 40, coinPerZone: 30, relicDropPct: 0 }), rows.MOB);
  check("ELITE: hanya atk (1,15 -> 2,3) dan matEDropPct 25 berubah (PE-10b), expPerZone 95 -> 180 (FIX-3) -> 130 (FIX-4) -> 95 (PE-9c)", rows.ELITE === row({ hp: 2.1, atk: 2.3, def: 1.15, spdBase: 95, expPerZone: 95, coinPerZone: 65, matEDropPct: 25, relicDropPct: 35 }), rows.ELITE);
  check("LABYRINTH_BOSS: hanya atk berubah (1,4 -> 2,45 PE-10b)", rows.LABYRINTH_BOSS === row({ hp: 8.5, atk: 2.45, def: 1.3, spdBase: 116, expPerZone: 750, coinPerZone: 400, relicDropPct: 0 }), rows.LABYRINTH_BOSS);
  check("MINI_BOSS: hanya atk dan spdBase berubah (atk 1,25 -> 1,53 AR-3b -> 1,58 AR-3c -> 2,75 PE-10b; spdBase 108 AR-3c; matEDropPct 50 PE-10b)", rows.MINI_BOSS === row({ hp: 4.2, atk: 2.75, def: 1.2, spdBase: 108, expPerZone: 220, coinPerZone: 130, matEDropPct: 50, relicDropPct: 100 }), rows.MINI_BOSS);
  check("EXTRA_BOSS: hanya atk dan spdBase berubah (atk 1,35 -> 1,68 AR-3b -> 1,76 AR-3c -> 3,4 PE-10b; spdBase 109 AR-3c)", rows.EXTRA_BOSS === row({ hp: 6.5, atk: 3.4, def: 1.25, spdBase: 109, expPerZone: 420, coinPerZone: 240, relicDropPct: 0 }), rows.EXTRA_BOSS);

  const now = await U.measureDamage(page, {});
  const old = await U.measureDamage(page, OLD);
  U.print(now);

  // ---------------------------------------------------------------- 2. MOB/ELITE/LABYRINTH_BOSS
  console.log("2. MOB, ELITE, LABYRINTH_BOSS di tempur");
  // Angka PE-10b (atk 2 / 2,3 / 2,45), diukur dengan tests/ar3b_ukur.js. Sebelum PE-10b: ATK 39 / 45 / 84.
  const BEFORE = {
    wolf: { atk: 66, moves: "mv_z1_wolf_bite=39,mv_z1_wolf_claw=46" }, // FIX-5: atk MOB 1,7 (dulu 78; 49 / 58)
    wolf_elite: { atk: 90 },
    boss_l10: { atk: 147, moves: "mv_boss_l10_rend=178,mv_boss_l10_feint=167,mv_boss_l10_storm=234,mv_boss_l10_roar=111,mv_boss_l10_charge=200" },
    "boss_l10@10": { atk: 147, moves: "mv_boss_l10_rend=168,mv_boss_l10_feint=158,mv_boss_l10_storm=222,mv_boss_l10_roar=105,mv_boss_l10_charge=188" }
  };
  ["wolf", "wolf_elite", "boss_l10", "boss_l10@10"].forEach((k) => {
    const a = pick(now, k), b = pick(old, k);
    const same = ["enemyAtk", "enemyHp", "enemyDef", "enemySpd", "slots", "breakGauge"].every((f) => a[f] === b[f]) && moveTotals(a) === moveTotals(b);
    check(k + ": stat dan damage per jurus sama dengan pengali lama", same, { now: a, old: b });
    check(k + ": ATK " + BEFORE[k].atk + " (PE-10b)", a.enemyAtk === BEFORE[k].atk, a.enemyAtk);
    if (BEFORE[k].moves) check(k + ": damage per jurus = angka PE-10b", moveTotals(a) === BEFORE[k].moves, moveTotals(a));
  });

  // ---------------------------------------------------------------- 3. Stat lain mini bos / eboss
  console.log("3. Mini bos dan eboss_l5: hanya ATK naik");
  ["raider_chief", "sentinel", "eboss_l5", "duel_uji@5"].forEach((k) => {
    const a = pick(now, k), b = pick(old, k);
    check(k + ": HP/DEF/SPD/slot/Break sama, ATK naik (" + b.enemyAtk + " -> " + a.enemyAtk + ")",
      ["enemyHp", "enemyDef", "enemySpd", "slots", "breakGauge"].every((f) => a[f] === b[f]) && a.enemyAtk > b.enemyAtk, { now: a, old: b });
  });

  // ---------------------------------------------------------------- 4. Sasaran
  // Batas persen PE-10b = angka terukur dengan atk baru (±10%). Sasaran bahaya yang berlaku diukur per laga di
  // tests/pe10b_ukur.js; persen per jurus di sini hanya penjaga agar ATK tidak berubah tanpa sengaja.
  console.log("4. Damage per jurus tanpa parry (Sora Lv5 solo)");
  const chief = pick(now, "raider_chief"), sent = pick(now, "sentinel"), e5 = pick(now, "eboss_l5");
  check("Sora Lv5: HP maks 231, DEF 47", chief.soraHp === 231 && chief.soraDef === 47, { hp: chief.soraHp, def: chief.soraDef });
  [chief, sent].forEach((r) => check(r.label + ": jurus terkuat 60-85% (PE-10b; dulu 30-40%) (" + r.max + "%)", r.max >= 60 && r.max <= 85, r.moves));
  check("Penjaga Batu Lonceng: jurus terlemah >= 10% (" + sent.min + "%)", sent.min >= 10, sent.moves);
  const smoke = chief.moves.find((m) => m.id === "mv_z1_raider_smoke");
  const chiefDmg = chief.moves.filter((m) => m.id !== "mv_z1_raider_smoke");
  check("Kepala Penjarah: jurus terlemah selain Bom Asap >= 10%", chiefDmg.every((m) => m.pct >= 10), chief.moves);
  console.log("  CATATAN Bom Asap (power 0,4, AOE + BLIND) " + smoke.pct + "%.");
  check("eboss_l5: jurus terkuat 92-113% (PE-10b; dulu 40-50%) (" + e5.max + "%)", e5.max >= 92 && e5.max <= 113, e5.moves);
  check("eboss_l5: rata-rata jurus 59-73% (PE-10b; dulu 25-35%) (" + e5.avg + "%)", e5.avg >= 59 && e5.avg <= 73, e5.moves);

  // ---------------------------------------------------------------- 5. Pengali terkecil
  console.log("5. Pengali terkecil");
  const lower = await U.measureDamage(page, { MINI_BOSS: AR3B.MINI_BOSS - 0.01, EXTRA_BOSS: AR3B.EXTRA_BOSS - 0.01 }, ["raider_chief", "eboss_l5"]);
  const lc = pick(lower, "raider_chief"), le = pick(lower, "eboss_l5");
  check("MINI_BOSS 1,52: Kepala Penjarah < 30% (" + lc.max + "%)", lc.max < 30, lc.moves);
  check("EXTRA_BOSS 1,67: eboss_l5 jurus terkuat < 40% (" + le.max + "%)", le.max < 40, le.moves);

  // ---------------------------------------------------------------- 6. Urutan kekuatan
  console.log("6. Mini bos < eboss_l5 < boss_l10");
  const l10 = pick(now, "boss_l10"), l10w = pick(now, "boss_l10@10");
  const bestTotal = (r) => Math.max.apply(null, r.moves.map((m) => m.total));
  check("Mini bos < eboss_l5 (ATK, jurus terkuat, rata-rata; Sora Lv5)",
    [chief, sent].every((r) => r.enemyAtk < e5.enemyAtk && r.max < e5.max && bestTotal(r) <= bestTotal(e5) && r.avg < e5.avg), { chief, sent, e5 });
  // TU-4c: urutan "jurus terkuat" eboss_l5 < boss_l10 dulu hanya dipenuhi Taring Hampa (dihapus). Sekarang Serbuan
  // Kawanan (bila ketiga ketukan acak kena Sora) melewati jurus terkuat boss_l10. Yang masih berlaku: ATK dan
  // rata-rata jurus; jurus terkuat dipaku pada angka terukur agar perubahannya tetap tertangkap.
  check("eboss_l5 < boss_l10 pada Sora Lv5 (ATK, rata-rata jurus)", e5.enemyAtk < l10.enemyAtk && e5.avg < l10.avg, { e5: [e5.enemyAtk, e5.avg], l10: [l10.enemyAtk, l10.avg] });
  check("Jurus terkuat (TU-4c): eboss_l5 Lv5 ATK 133 = 237, boss_l10 Lv10 ATK 147 = 222; Sora Lv5: 102,6% dan 101,3%",
    e5.enemyAtk === 133 && l10w.enemyAtk === 147 && bestTotal(e5) === 237 && bestTotal(l10w) === 222 && e5.max === 102.6 && l10.max === 101.3,
    { e5: [e5.enemyAtk, bestTotal(e5), e5.max], l10: [l10w.enemyAtk, bestTotal(l10w), l10.max] });
  console.log("  CATATAN persen jurus terkuat di Lv wajar masing-masing: eboss_l5 " + e5.max + "% vs boss_l10 " + l10w.max + "%.");

  // ---------------------------------------------------------------- 7. Duelist
  console.log("7. Duelist (tingkat MINI_BOSS)");
  ["duel_uji@3", "duel_uji@5"].forEach((k) => {
    const a = pick(now, k), b = pick(old, k);
    console.log("  " + k + ": ATK " + b.enemyAtk + " -> " + a.enemyAtk + ", Tusukan Karat " + b.max + "% -> " + a.max + "% HP Sora");
    check(k + ": tier MINI_BOSS, damage naik, satu jurus < 35% HP Sora (PE-10b; dulu < 20%)", a.tier === "MINI_BOSS" && a.max > b.max && a.max < 35, { now: a.max, old: b.max });
  });

  // ---------------------------------------------------------------- 8. Ukur ulang AR-3a
  console.log("8. Ukur ulang AR-3a (" + RUNS + " jalan per kombinasi)");
  const setAtk = (ov) => page.evaluate((ov) => { Object.keys(ov).forEach((k) => { AeternaData.ENEMY_CLASS_MULTS[k].atk = ov[k]; }); }, ov);
  await setAtk(OLD);
  const aOld = A.table(await A.measure(page, RUNS, null));
  await setAtk(NEW);
  const aNew = A.table(await A.measure(page, RUNS, null));
  const diffs = aNew.map((r, i) => r.boss + " " + r.qte + " " + r.razor + ": " + aOld[i].median + " -> " + r.median);
  diffs.forEach((d) => console.log("  " + d));
  check("Semua jalan mencapai Broken", aNew.every((r) => r.broken), aNew);
  // AR-3c: dengan SPD baru median eboss_l5 berada di batas 2/3, jadi derau RNG bisa 1 (dulu batas 0,5).
  check("Mini bos dan eboss_l5: median serangan sebelum Broken sama (selisih <= 1; ATK tidak mengubah giliran; RNG asli)",
    aNew.every((r, i) => r.boss === "boss_l10" || Math.abs(r.median - aOld[i].median) <= 1), diffs);
  check("boss_l10: median dalam derau RNG (selisih <= 1)",
    aNew.every((r, i) => r.boss !== "boss_l10" || Math.abs(r.median - aOld[i].median) <= 1), diffs);

  // ---------------------------------------------------------------- 9. Konsol
  console.log("9. Konsol dan 404");
  const unexpected = g.bad.filter((u) => !/assets\/(sfx|bgm)\//.test(u));
  check("Tanpa galat konsol / pageerror", g.consoleErrors.length === 0, g.consoleErrors.slice(0, 5));
  check("Tidak ada 404 di luar audio (assets/sfx, assets/bgm belum ada di repo)", unexpected.length === 0, unexpected);

  await g.browser.close();
  g.srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log("\nHasil: " + (results.length - fail) + "/" + results.length + " lulus.");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
