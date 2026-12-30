/* Uji otomatis AR-3c: mini bos dan Extra Boss terhadap Sora siap penuh (data saja, P0 v3.9).
 *  1. Profil patokan lewat API Sistem (P-L5a, P-L10a, P-L5b, P-L10b): stat, SP habis, set skill
 *  2. Data: MOB, ELITE, LABYRINTH_BOSS (tabel + boss_l10) tidak berubah; MINI_BOSS / EXTRA_BOSS hanya atk dan spdBase;
 *     di tempur: SPD MOB/ELITE = snapshot PE-8d, damage per jurus serigala dan boss_l10 = angka sebelum AR-3b/AR-3c
 *  3. Jangkar: boss_l10 vs P-L10a (rasa yang dianggap pas oleh pemilik)
 *  4. eboss_l5 vs P-L5a sebelum dan sesudah: damage, rasio giliran, beruntun dalam ±15% jangkar; median dilaporkan;
 *     (sejak PE-10b damage per jurus dibatasi angka terukur, bukan jangkar)
 *  5. Mini bos (Kepala Penjarah, Penjaga Batu Lonceng) vs P-L5a: jurus terkuat 56-78% eboss_l5 (PE-10b), lebih ringan, beruntun <= 3
 *  6. Parry penuh tetap mengurangi Break; telegraph tetap bisa dijawab (Sora dapat giliran sebelum jurus lepas)
 *  7. Uji pengaman P-L5b (dilaporkan, tidak disetel)
 *  8. Skill pemundur giliran (Pengendali Jarak, QTE PERFECT = AV musuh +25%): dilaporkan
 *  9. Konsol dan 404
 * Jalankan dari akar repo:  node tests/ar3c_uji.js   (Playwright + Chromium; data uji hanya di memori)
 * AR3C_RUNS = jalan per kombinasi (bawaan 100; minimal 50 sesuai tugas).
 */
"use strict";
const fs = require("fs");
const path = require("path");
const U = require("./ar3c_ukur.js");
const B3 = require("./ar3b_ukur.js");
require("../js/data_master.js");

const RUNS = Math.max(50, Number(process.env.AR3C_RUNS || 100));
const SNAP = JSON.parse(fs.readFileSync(path.join(__dirname, "pe8d_snapshot_sebelum.json"), "utf8"));
const OLD = { MINI_BOSS: { spdBase: 114, atk: 1.53 }, EXTRA_BOSS: { spdBase: 113, atk: 1.68 } }; // main sebelum AR-3c
const TOL = 0.15;
// RNG berbenih (tests/ar3c_ukur.js): angka sama tiap jalan uji. AR3C_SEED=asli memakai RNG asli.
const SEED = process.env.AR3C_SEED === "asli" ? {} : { seed: Number(process.env.AR3C_SEED || 1) };

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond, info });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + JSON.stringify(info)));
}
const within = (v, ref, tol) => v >= ref * (1 - tol) - 1e-9 && v <= ref * (1 + tol) + 1e-9;
const pctOf = (a, b) => Math.round(a / b * 1000) / 10;
const lineT = (r) => "  " + (r.grade + " " + (r.set === "razor" ? "Razor" : r.set === "gb" ? "GB" : "-")).padEnd(14) + " median " + String(r.median).padEnd(4) +
  " (" + r.range + ")  rata " + String(r.mean).padEnd(5) + " rasio " + String(r.ratio).padEnd(5) + " beruntun maks " + r.maxStreak + "  P3 " + r.p3 + "%";

(async () => {
  const g = await U.openAr3c();
  const page = g.page;

  // ---------------------------------------------------------------- 1. Profil
  console.log("1. Profil patokan (API Sistem)");
  const prof = {};
  for (const pk of ["P-L5a", "P-L10a", "P-L5b", "P-L10b"]) {
    prof[pk] = { razor: await U.profileStats(page, pk, "razor"), plain: await U.profileStats(page, pk, "plain"), gb: await U.profileStats(page, pk, "gb") };
    console.log("  " + pk + ": " + JSON.stringify(prof[pk].razor));
  }
  const a5 = prof["P-L5a"].razor, a10 = prof["P-L10a"].razor;
  check("P-L5a: Lv 8, MIGHT 16 / AGI 15, HP 309, ATK 135, DEF 69, SPD 129 (148 Solo Tempo)",
    a5.lv === 8 && a5.might === 16 && a5.agi === 15 && a5.hp === 309 && a5.atk === 135 && a5.def === 69 && a5.spd === 129 && a5.tempo === 148, a5);
  check("P-L5a: Uncommon di semua slot, nama resmi Zona 1", a5.equip.every((n) => Object.values(globalThis.AeternaData.GEAR_NAMES.z1).some((r) => r.UNCOMMON === n.replace(/ \[.*\]$/, ""))), a5.equip);
  check("P-L10a: Lv 11, MIGHT 20 / AGI 20, HP 364, ATK 168, DEF 80, SPD 142 (163 Solo Tempo)",
    a10.lv === 11 && a10.might === 20 && a10.agi === 20 && a10.hp === 364 && a10.atk === 168 && a10.def === 80 && a10.spd === 142 && a10.tempo === 163, a10);
  check("P-L10a: Rare hasil tempa di semua slot, nama resmi Zona 1", a10.equip.every((n) => Object.values(globalThis.AeternaData.GEAR_NAMES.z1).some((r) => r.RARE === n.replace(/ \[.*\]$/, ""))), a10.equip);
  check("P-L5b SPD 123 Solo Tempo, P-L10b SPD 125 Solo Tempo", prof["P-L5b"].razor.tempo === 123 && prof["P-L10b"].razor.tempo === 125, [prof["P-L5b"].razor, prof["P-L10b"].razor]);
  check("Set skill Lv 8: Pembelah 3, Tusukan 2, Counter Mastery 1, Razor Timing 3; SP 8 habis",
    JSON.stringify(a5.skills) === JSON.stringify({ sora_thrust: 2, sora_heavy: 3, sora_counter_mastery: 1, sora_razor_timing: 3 }) && a5.sp === 0 && a5.statPoints === 0, a5.skills);
  check("Set skill Lv 11: Pembelah 5, Tusukan 3, Counter Mastery 1, Razor Timing 3; SP 11 habis",
    JSON.stringify(a10.skills) === JSON.stringify({ sora_thrust: 3, sora_heavy: 5, sora_counter_mastery: 1, sora_razor_timing: 3 }) && a10.sp === 0 && a10.statPoints === 0, a10.skills);
  check("Varian tanpa Razor (4 SP tidak dipakai) dan varian GB (Pengendali Jarak) terpasang",
    prof["P-L5a"].plain.sp === 4 && !prof["P-L5a"].plain.skills.sora_razor_timing && prof["P-L5a"].gb.skills.sora_guardbreak === 1 && prof["P-L10a"].gb.skills.sora_guardbreak === 2 && prof["P-L10a"].gb.sp === 0,
    [prof["P-L5a"].plain, prof["P-L5a"].gb, prof["P-L10a"].gb]);
  const profErr = await page.evaluate(() => window.__ar3c.errors);
  check("Pemasangan profil tanpa penolakan API", profErr.length === 0, profErr);

  // ---------------------------------------------------------------- 2. Data
  console.log("2. Data yang tidak boleh berubah");
  const data = await page.evaluate(() => {
    const D = AeternaData, M = D.ENEMY_CLASS_MULTS, out = {};
    Object.keys(M).forEach((k) => { out[k] = JSON.stringify(M[k]); });
    out.l10 = JSON.stringify(D.LABYRINTH_BOSSES.boss_l10);
    out.e5 = JSON.stringify(D.EXTRA_BOSSES.eboss_l5);
    out.chief = JSON.stringify(D.MONSTER_SPECIES.mon_z1_raider_chief);
    out.sentinel = JSON.stringify(D.MONSTER_SPECIES.mon_z1_sentinel);
    return out;
  });
  // relicDropPct: Perbaikan 1A (D149).
  // PE-10a: Break dan slot pindah ke ENEMY_TIER_DEFAULTS (diuji di tests/pe8b_break_uji.js).
  const row = (o) => JSON.stringify(Object.assign({ hp: 0, atk: 0, def: 0, spdBase: 0, spdPerZone: 5, spdPerIndex: 3, expPerZone: 0, coinPerZone: 0 }, o));
  check("MOB: atk 1 -> 2 (PE-10b) -> 1,7 (FIX-5), expPerZone 40 -> 75 (FIX-3) -> 55 (FIX-4) -> 40 (PE-9c)", data.MOB === row({ hp: 1, atk: 1.7, def: 1, spdBase: 95, expPerZone: 40, coinPerZone: 30, relicDropPct: 0 }), data.MOB);
  check("ELITE: hanya atk (1,15 -> 2,3) dan matEDropPct 25 berubah (PE-10b), expPerZone 95 -> 180 (FIX-3) -> 130 (FIX-4) -> 95 (PE-9c)", data.ELITE === row({ hp: 2.1, atk: 2.3, def: 1.15, spdBase: 95, expPerZone: 95, coinPerZone: 65, matEDropPct: 25, relicDropPct: 35 }), data.ELITE);
  check("LABYRINTH_BOSS: hanya atk berubah (1,4 -> 2,45 PE-10b)", data.LABYRINTH_BOSS === row({ hp: 8.5, atk: 2.45, def: 1.3, spdBase: 116, expPerZone: 750, coinPerZone: 400, relicDropPct: 0 }), data.LABYRINTH_BOSS);
  check("MINI_BOSS: hanya atk (1,53 -> 1,58 -> 2,75 PE-10b), spdBase 114 -> 108, matEDropPct 50 (HP, DEF tetap)",
    data.MINI_BOSS === row({ hp: 4.2, atk: 2.75, def: 1.2, spdBase: 108, expPerZone: 220, coinPerZone: 130, matEDropPct: 50, relicDropPct: 100 }), data.MINI_BOSS);
  check("EXTRA_BOSS: hanya atk (1,68 -> 1,76 -> 3,4 PE-10b) dan spdBase 113 -> 109 (HP, DEF tetap)",
    data.EXTRA_BOSS === row({ hp: 6.5, atk: 3.4, def: 1.25, spdBase: 109, expPerZone: 420, coinPerZone: 240, relicDropPct: 0 }), data.EXTRA_BOSS);
  const l10 = JSON.parse(data.l10), e5d = JSON.parse(data.e5);
  check("boss_l10 data utuh (tanpa slot sendiri sejak PE-10a, Phase Gate 50, jurus sama, tanpa spd/hp/atk sendiri; Break 5 dan hpMult 1,3 Perbaikan 1A)",
    l10.slots === undefined && JSON.stringify(l10.phaseGates) === "[50]" && JSON.stringify(l10.moves) === JSON.stringify(["mv_boss_l10_rend", "mv_boss_l10_feint", "mv_boss_l10_storm", "mv_boss_l10_roar"]) &&
    ["spd", "hp", "atk"].every((k) => l10[k] === undefined) && l10.breakGauge === 5 && l10.hpMult === 1.3, l10);
  check("eboss_l5 tanpa penimpa per bos (slot 3 AR-3a dihapus PE-10a; tanpa spd/hp/atk; Break 4 dan hpMult 1,2 Perbaikan 1A)", e5d.slots === undefined && ["spd", "hp", "atk"].every((k) => e5d[k] === undefined) && e5d.breakGauge === 4 && e5d.hpMult === 1.2, e5d);
  const mobElite = await page.evaluate((enemySnap) => {
    const T = Tempur._test, bad = [];
    let n = 0;
    Object.keys(enemySnap).forEach((key) => {
      const p = key.split("|"), L = Number(p[p.length - 1]);
      let enemies = null;
      if (p[0] === "sp" && (p[2] === "MOB" || p[2] === "ELITE")) { const s = { speciesId: p[1], tier: p[2], level: L }; enemies = [s, Object.assign({}, s), Object.assign({}, s)]; }
      else if (p[0] === "arch") enemies = [{ archetypeId: p[1], level: L }, { archetypeId: p[1], level: L, isElite: true }];
      if (!enemies) return;
      Tempur.start({ devTest: true, canFlee: true, zone: 1, floor: 1, enemies: enemies }, () => {});
      T.manual(true);
      const now = T.B.enemies.map((e) => e.baseSpd).join(" ");
      Tempur.stop();
      n++;
      if (now !== enemySnap[key]) bad.push({ key, before: enemySnap[key], now });
    });
    return { n, bad };
  }, SNAP.enemy);
  check("SPD MOB/ELITE di tempur = snapshot PE-8d (" + mobElite.n + " susunan)", mobElite.n >= 40 && mobElite.bad.length === 0, mobElite.bad.slice(0, 5));
  // Damage per jurus (skenario AR-3b, Sora Lv 5 / Lv 10) = angka PE-10b (dulu ATK 39 / 45 / 84).
  const b3 = await B3.measureDamage(page, {}, ["wolf", "wolf_elite", "boss_l10", "boss_l10@10"]);
  const mt = (k) => { const r = b3.find((x) => x.key === k); return r.enemyAtk + "|" + r.enemySpd + "|" + r.enemyHp + "|" + r.moves.map((m) => m.id + "=" + m.total).join(","); };
  check("Serigala MOB: ATK 66, damage per jurus (FIX-5; dulu 78)", /^66\|/.test(mt("wolf")) && /mv_z1_wolf_bite=39,mv_z1_wolf_claw=46$/.test(mt("wolf")), mt("wolf"));
  check("Serigala ELITE: ATK 90 (PE-10b)", /^90\|/.test(mt("wolf_elite")), mt("wolf_elite"));
  check("boss_l10 (Sora Lv5): ATK 147, SPD 121, damage per jurus (PE-10b)",
    mt("boss_l10") === "147|121|" + b3.find((x) => x.key === "boss_l10").enemyHp + "|mv_boss_l10_rend=178,mv_boss_l10_feint=167,mv_boss_l10_storm=234,mv_boss_l10_roar=111,mv_boss_l10_charge=200", mt("boss_l10"));
  check("boss_l10 (Sora Lv10): damage per jurus (PE-10b)", /mv_boss_l10_rend=168,mv_boss_l10_feint=158,mv_boss_l10_storm=222,mv_boss_l10_roar=105,mv_boss_l10_charge=188$/.test(mt("boss_l10@10")), mt("boss_l10@10"));

  // ---------------------------------------------------------------- 3. Jangkar
  console.log("3. Jangkar: boss_l10 vs P-L10a (" + RUNS + " jalan per kombinasi)");
  const anc = await U.measureTurns(page, "boss_l10", "P-L10a", RUNS, {}, SEED);
  anc.forEach((r) => console.log(lineT(r)));
  const ancD = await U.measureDamage(page, "boss_l10", "P-L10a", {});
  const A = U.pool(anc);
  console.log("  gabungan: median " + A.median + " (" + A.medMin + "-" + A.medMax + "), rata " + A.mean + ", rasio " + A.ratio + ", beruntun maks " + A.maxStreak + ", P3 " + A.p3 + "%");
  console.log("  damage: ATK " + ancD.enemyAtk + ", jurus maks " + ancD.max + "% min " + ancD.min + "% rata " + ancD.avg + "% (" + ancD.moves.map((m) => m.name + " " + m.pct).join("; ") + ")");
  check("Jangkar: semua jalan Broken, bos tidak lebih dari 3 kali beruntun", anc.every((r) => r.broken) && A.maxStreak <= 3, anc);
  check("Damage boss_l10 vs P-L10a tanpa parry (TU-4c: maks 55,2%, rata 41,9%; PE-10b: 62,6% dan 45%)", ancD.max === 55.2 && ancD.avg === 41.9, ancD);

  // ---------------------------------------------------------------- 4. eboss_l5
  console.log("4. eboss_l5 vs P-L5a");
  const e5Old = await U.measureTurns(page, "eboss_l5", "P-L5a", RUNS, OLD, SEED);
  const e5New = await U.measureTurns(page, "eboss_l5", "P-L5a", RUNS, {}, SEED);
  const e5dOld = await U.measureDamage(page, "eboss_l5", "P-L5a", OLD);
  const e5dNew = await U.measureDamage(page, "eboss_l5", "P-L5a", {});
  const E0 = U.pool(e5Old), E = U.pool(e5New);
  console.log("  sebelum (spdBase 113, atk 1,68): SPD " + e5Old[0].bossSpd + ", ATK " + e5dOld.enemyAtk); e5Old.forEach((r) => console.log(lineT(r)));
  console.log("  sesudah (spdBase 109, atk 3,4 PE-10b): SPD " + e5New[0].bossSpd + ", ATK " + e5dNew.enemyAtk); e5New.forEach((r) => console.log(lineT(r)));
  console.log("  gabungan sebelum: median " + E0.median + ", rata " + E0.mean + ", rasio " + E0.ratio + ", P3 " + E0.p3 + "% | damage maks " + e5dOld.max + "% rata " + e5dOld.avg + "%");
  console.log("  gabungan sesudah: median " + E.median + ", rata " + E.mean + ", rasio " + E.ratio + ", P3 " + E.p3 + "% | damage maks " + e5dNew.max + "% rata " + e5dNew.avg + "%");
  check("eboss_l5: SPD 114 (109 + 5), ATK 133 (PE-10b; dulu 69), slot solo 2 (PE-10a)", e5New[0].bossSpd === 114 && e5dNew.enemyAtk === 133 && e5New[0].slots === 2, [e5New[0].bossSpd, e5dNew.enemyAtk]);
  // PE-10b: atk 3,4 dan 2,45 tidak lagi menyamakan persen per jurus (dulu ±15% jangkar). Batas = angka terukur ±10%;
  // bahaya per laga diukur di tests/pe10b_ukur.js.
  check("eboss_l5: jurus terkuat 61-75% HP P-L5a (" + e5dNew.max + "%)", e5dNew.max >= 61 && e5dNew.max <= 75, e5dNew.moves);
  check("eboss_l5: rata-rata jurus 40-48% HP P-L5a (" + e5dNew.avg + "%)", e5dNew.avg >= 40 && e5dNew.avg <= 48, e5dNew.moves);
  // PE-10a: rasio diukur pada 20 giliran Sora. Rasio sampai Broken pertama (2-4 giliran Sora) ditentukan oleh siapa yang
  // mulai lebih dulu, bukan oleh SPD (Sora k = 0, P0 10.13 butir 2), jadi hanya dicatat.
  const longRatio = async (ek, pk) => U.pool(await U.measureTurns(page, ek, pk, 40, {}, Object.assign({ sets: ["razor"], run: { soraTurns: 20 } }, SEED))).ratio;
  const AL = await longRatio("boss_l10", "P-L10a"), EL = await longRatio("eboss_l5", "P-L5a");
  console.log("  CATATAN rasio sampai Broken pertama: eboss_l5 " + E.ratio + ", jangkar " + A.ratio);
  check("eboss_l5: giliran bos per giliran Sora dalam ±15% jangkar, 20 giliran Sora (" + EL + " vs " + AL + ")", within(EL, AL, TOL), [EL, AL]);
  check("eboss_l5: beruntun maks <= 3 dan = jangkar (" + E.maxStreak + "), tanpa 4 beruntun", E.maxStreak <= 3 && E.maxStreak === A.maxStreak && E.p4 === 0, E);
  check("eboss_l5: peluang 3 beruntun per laga dalam ±15 poin jangkar (" + E.p3 + "% vs " + A.p3 + "%)", Math.abs(E.p3 - A.p3) <= 15, [E.p3, A.p3]);
  check("eboss_l5: semua jalan Broken", e5New.every((r) => r.broken), e5New);
  console.log("  CATATAN median serangan sebelum Broken: eboss_l5 " + E.median + " (rata " + E.mean + ") vs jangkar " + A.median + " (rata " + A.mean + "): " +
    "Break solo 5 vs 7 (PE-10a).");
  check("eboss_l5: median gabungan >= 2 (dilaporkan; sasaran jangkar tidak tercapai dengan SPD/ATK)", E.median >= 2, E);
  // Nilai terkecil: satu langkah di bawah tidak memenuhi.
  const e5Low = U.pool(await U.measureTurns(page, "eboss_l5", "P-L5a", RUNS * 2, { EXTRA_BOSS: { spdBase: 108 } }, SEED));
  // PE-10a: dulu "spdBase 108 -> rasio di bawah toleransi" (3 slot, urutan awal lama). Slot solo 2 mengubah rasionya; jadi catatan.
  console.log("  CATATAN EXTRA_BOSS spdBase 108: rasio " + e5Low.ratio + " (jangkar " + A.ratio + "); syarat 'nilai terkecil' AR-3c tidak berlaku sejak PE-10a.");

  // ---------------------------------------------------------------- 5. Mini bos
  console.log("5. Mini bos vs P-L5a");
  const minis = {};
  for (const ek of ["chief5", "sentinel5", "chief9", "sentinel9"]) {
    minis[ek] = { old: await U.measureTurns(page, ek, "P-L5a", RUNS, OLD, SEED), now: await U.measureTurns(page, ek, "P-L5a", RUNS, {}, SEED),
      dOld: await U.measureDamage(page, ek, "P-L5a", OLD), dNow: await U.measureDamage(page, ek, "P-L5a", {}) };
    const m = minis[ek], P0 = U.pool(m.old), P1 = U.pool(m.now);
    console.log("  " + U.ENEMIES[ek].label + ": sebelum SPD " + m.old[0].bossSpd + " ATK " + m.dOld.enemyAtk + " | median " + m.old.map((r) => r.median).join("/") + " rata " + P0.mean + " rasio " + P0.ratio +
      " beruntun " + P0.maxStreak + " | maks " + m.dOld.max + "% (" + pctOf(m.dOld.bestTotal, e5dOld.bestTotal) + "% eboss) rata " + m.dOld.avg + "%");
    console.log("  " + " ".repeat(U.ENEMIES[ek].label.length) + "  sesudah SPD " + m.now[0].bossSpd + " ATK " + m.dNow.enemyAtk + " | median " + m.now.map((r) => r.median).join("/") + " rata " + P1.mean + " rasio " + P1.ratio +
      " beruntun " + P1.maxStreak + " tewas<Broken " + Math.max.apply(null, m.now.map((r) => r.killedPct)) + "% | maks " + m.dNow.max + "% (" + pctOf(m.dNow.bestTotal, e5dNew.bestTotal) + "% eboss) rata " + m.dNow.avg + "% KO " + m.dNow.toKo + "x");
  }
  console.log("  eboss_l5 per kombinasi (PERFECT-, PERFECT Razor, GOOD-, GOOD Razor): " + e5New.map((r) => r.median).join("/"));
  for (const ek of ["chief5", "sentinel5"]) {
    const ratio = await longRatio(ek, "P-L5a");
    const m = minis[ek], P1 = U.pool(m.now), share = m.dNow.bestTotal / e5dNew.bestTotal;
    check(U.ENEMIES[ek].label + ": jurus terkuat 56-78% eboss_l5 (PE-10b; dulu 75-85%) (" + pctOf(m.dNow.bestTotal, e5dNew.bestTotal) + "%)", share >= 0.56 && share <= 0.78, [m.dNow.bestTotal, e5dNew.bestTotal]);
    // PE-10a: serangan sebelum Broken bukan lagi ukuran ringan/berat (Break hanya turun lewat skill, eboss_l5 lemah SLASH,
    // mini bos tidak), jadi dilaporkan saja. Ukuran penggantinya, panjang laga, ada di tests/pe10a_uji.js.
    console.log("  CATATAN " + U.ENEMIES[ek].label + ": serangan sebelum Broken rata " + P1.mean + " (eboss_l5 " + E.mean + "), rasio " + P1.ratio + " (eboss_l5 " + E.ratio + ")");
    check(U.ENEMIES[ek].label + ": giliran bos per giliran Sora tidak lebih dari eboss_l5, 20 giliran Sora (" + ratio + " vs " + EL + ")", ratio <= EL, [ratio, EL]);
    check(U.ENEMIES[ek].label + ": beruntun tidak lebih dari 3 (" + P1.maxStreak + "), semua jalan Broken (atau bos tewas lebih dulu)", P1.maxStreak <= 3 && m.now.every((r) => r.broken), P1);
  }
  console.log("  CATATAN median gabungan mini bos " + U.pool(minis.chief5.now).median + "/" + U.pool(minis.sentinel5.now).median + " vs eboss_l5 " + E.median +
    ": '1 lebih rendah' di median gabungan hanya tercapai di spdBase <= 50-60 (bos lebih lambat dari setengah Sora); spdBase 95-112 datar.");
  // PE-10b: syarat "nilai terkecil" atk 1,75 (EXTRA_BOSS) dan 1,57 (MINI_BOSS) dari AR-3c tidak berlaku lagi dan dihapus.

  // ---------------------------------------------------------------- 6. Parry dan telegraph
  console.log("6. Parry penuh tidak mengurangi Break (PE-10a); telegraph");
  const parryOk = (rows) => rows.every((r) => r.fullPerRun > 0 && r.parryBreakPerRun === 0);
  check("Parry penuh tidak pernah mengurangi Break pada eboss_l5 dan mini bos (PE-10a; dulu -1 tiap parry penuh)",
    parryOk(e5New) && parryOk(minis.chief5.now) && parryOk(minis.sentinel5.now), e5New.map((r) => [r.fullPerRun, r.parryBreakPerRun]));
  const win = { soraTurns: 20 };
  const telA = await U.measureTurns(page, "boss_l10", "P-L10a", 40, {}, Object.assign({ sets: ["razor"], run: win }, SEED));
  const telE = await U.measureTurns(page, "eboss_l5", "P-L5a", 40, {}, Object.assign({ sets: ["razor"], run: win }, SEED));
  const rate = (rows) => { const t = rows.reduce((a, r) => a + r.telTotal, 0), k = rows.reduce((a, r) => a + r.telRead, 0); return { t, k, pct: Math.round(k / Math.max(1, t) * 100) }; };
  const ta = rate(telA), te = rate(telE);
  console.log("  telegraph dengan giliran Sora sebelum jurus lepas (20 giliran Sora): jangkar " + ta.pct + "% (" + ta.k + "/" + ta.t + "), eboss_l5 " + te.pct + "% (" + te.k + "/" + te.t + ")");
  check("Telegraph eboss_l5 tetap bisa dijawab sesering jangkar (selisih <= 15 poin)", te.t > 0 && te.pct >= ta.pct - 15, [ta, te]);
  check("Jendela 20 giliran Sora: beruntun maks <= 3 (eboss_l5 dan jangkar)", telE.every((r) => r.maxStreak <= 3) && telA.every((r) => r.maxStreak <= 3), [telE.map((r) => r.maxStreak), telA.map((r) => r.maxStreak)]);

  // ---------------------------------------------------------------- 7. Pengaman (b)
  console.log("7. Uji pengaman P-L5b (dilaporkan, tidak disetel)");
  for (const ek of ["eboss_l5", "chief5", "sentinel5", "chief9", "sentinel9"]) {
    const rows = await U.measureTurns(page, ek, "P-L5b", RUNS, {}, SEED);
    const P = U.pool(rows), d = await U.measureDamage(page, ek, "P-L5b", {});
    const flags = [];
    if (P.ratio > 1.5) flags.push("RASIO > 1,5");
    if (d.bestTotal * 2 >= d.soraHp) flags.push("KO DALAM 2 JURUS");
    console.log("  " + U.ENEMIES[ek].label.padEnd(26) + " Sora SPD " + rows[0].soraSpd + " HP " + d.soraHp + " | median " + P.median + " rata " + P.mean + " rasio " + P.ratio + " beruntun " + P.maxStreak + " P3 " + P.p3 +
      "% | jurus maks " + d.max + "% (" + d.bestTotal + ") KO " + d.toKo + "x | tewas sebelum Broken " + Math.max.apply(null, rows.map((r) => r.killedPct)) + "%" + (flags.length ? "  << " + flags.join(", ") : ""));
    check("Pengaman " + ek + ": terukur (Broken atau tewas), bos tidak lebih dari 3 kali beruntun", rows.every((r) => r.broken) && P.maxStreak <= 3, P);
  }

  // ---------------------------------------------------------------- 8. Skill pemundur giliran
  console.log("8. Skill pemundur giliran musuh (jendela 20 giliran Sora)");
  console.log("  Skill Sora: Pengendali Jarak (sora_guardbreak, QTE PERFECT: AV musuh +25%). Tanpa DEBUFF SPD di skill Sora.");
  console.log("  Majukan diri (bukan pemundur musuh): Tebasan Sapuan (PERFECT AV diri -15%), Keystone Deflect Impact (parry penuh AV diri -15%),");
  console.log("  Tebasan Silang Tahap II (AV diri -15%), Aliran Dua Bilah (crit AV diri -6%/Lv); Break sendiri: AV musuh +15% (PE-10a).");
  for (const [ek, pk] of [["eboss_l5", "P-L5a"], ["boss_l10", "P-L10a"]]) {
    const rows = await U.measureTurns(page, ek, pk, 40, {}, Object.assign({ sets: ["razor", "gb"], run: win }, SEED));
    rows.forEach((r) => console.log("  " + (ek + " " + r.grade + " " + (r.set === "gb" ? "GB" : "Razor")).padEnd(26) + " rasio " + r.ratio + " beruntun maks " + r.maxStreak + " P3 " + r.p3 + "% GB dipakai " + r.gbPerRun + "/20"));
    const base = rows.find((r) => r.grade === "PERFECT" && r.set === "razor"), gb = rows.find((r) => r.grade === "PERFECT" && r.set === "gb");
    check(ek + ": Pengendali Jarak PERFECT menurunkan giliran bos per giliran Sora (" + base.ratio + " -> " + gb.ratio + "), bos tetap bergerak (>= 1)", gb.ratio < base.ratio && gb.ratio >= 1, [base, gb]);
  }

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
