/* Uji otomatis AR-3a: penyetelan kecepatan dan slot bos (data saja, P0 v3.9).
 *  1. MOB dan ELITE tidak berubah (tabel + SPD di tempur = snapshot PE-8d)
 *  2. Slot: eboss_l5 = 3, boss_l10 = 3 (data bos), mini bos = 2 (tabel); token CTB di tempur ikut
 *  3. Break (2/3/6/8/10, batas -3 per aksi) dan HP tingkat tidak berubah
 *  4. SPD baru per tingkat (MINI_BOSS 114, EXTRA_BOSS 113, LABYRINTH_BOSS 116) dan SPD di tempur
 *  5. Ukur (tests/ar3a_ukur.js, RNG asli): serangan bos sebelum Broken pertama, sebelum vs sesudah, sasaran
 *  6. Keadilan: deret giliran bos tanpa giliran Sora tidak melebihi jumlah slot (eboss_l5, boss_l10);
 *     urutan giliran sampel boss_l10
 *  7. Konsol dan 404
 * AR-3c: spdBase MINI_BOSS 114 -> 108 dan EXTRA_BOSS 113 -> 109 (disetel terhadap profil patokan P-L5a, tests/ar3c_uji.js).
 * Harapan yang langsung bergantung angka itu diubah (bagian 4, dan sasaran median AR-3a untuk eboss_l5 / mini bos di
 * bagian 5 yang memakai skenario lama Sora Lv 5 gear awal); boss_l10 (data tidak berubah) tetap pada sasaran AR-3a.
 * Jalankan dari akar repo:  node tests/ar3a_uji.js   (Playwright + Chromium; data uji hanya di memori)
 */
"use strict";
const fs = require("fs");
const path = require("path");
const U = require("./ar3a_ukur.js");

const SNAP = JSON.parse(fs.readFileSync(path.join(__dirname, "pe8d_snapshot_sebelum.json"), "utf8"));
const RUNS = Number(process.env.AR3A_RUNS || 200);
const OLD = { spdBase: { MINI_BOSS: 95, EXTRA_BOSS: 95, LABYRINTH_BOSS: 103 }, slots: 2 };

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond, info });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + JSON.stringify(info)));
}

(async () => {
  const g = await U.openGame();
  const page = g.page;

  // ---------------------------------------------------------------- 1. MOB dan ELITE tetap
  console.log("1. MOB dan ELITE tidak berubah");
  const data = await page.evaluate(() => {
    const D = AeternaData, M = D.ENEMY_CLASS_MULTS;
    const TD = D.ENEMY_TIER_DEFAULTS; // PE-10a: Break dan slot pindah dari ENEMY_CLASS_MULTS
    const row = (k) => [k, M[k].hp, M[k].atk, M[k].def, TD[k].breakGauge, TD[k].slotsByParty.join("/"), M[k].spdBase, M[k].spdPerZone, M[k].spdPerIndex].join(":");
    return { rows: Object.keys(M).map(row), rules: D.BREAK_RULES,
      e5: { slots: D.EXTRA_BOSSES.eboss_l5.slots, spd: D.EXTRA_BOSSES.eboss_l5.spd, bg: D.EXTRA_BOSSES.eboss_l5.breakGauge, hp: D.EXTRA_BOSSES.eboss_l5.hp },
      l10: { slots: D.LABYRINTH_BOSSES.boss_l10.slots, spd: D.LABYRINTH_BOSSES.boss_l10.spd, bg: D.LABYRINTH_BOSSES.boss_l10.breakGauge, hp: D.LABYRINTH_BOSSES.boss_l10.hp, gates: D.LABYRINTH_BOSSES.boss_l10.phaseGates },
      chief: { slots: D.MONSTER_SPECIES.mon_z1_raider_chief.slots, spd: D.MONSTER_SPECIES.mon_z1_raider_chief.spd, sm: D.MONSTER_SPECIES.mon_z1_raider_chief.statMod } };
  });
  check("ENEMY_CLASS_MULTS MOB: hanya atk berubah (PE-10b: 1 -> 2; FIX-5: 1,7) (hp 1, def 1, Break 2, slot 1, SPD 95/5/3)", data.rows[0] === "MOB:1:1.7:1:2:1/1/1/1:95:5:3", data.rows[0]);
  check("ENEMY_CLASS_MULTS ELITE: hanya atk berubah (PE-10b: 1,15 -> 2,3) (hp 2,1, def 1,15, Break 3, slot 1, SPD 95/5/3)", data.rows[1] === "ELITE:2.1:2.3:1.15:3:1/1/1/1:95:5:3", data.rows[1]);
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
  check("SPD MOB/ELITE di tempur sama persis dengan snapshot PE-8d (" + mobElite.n + " susunan: spesies MOB/ELITE Lv 1/5/10, arketipe biasa + elite)",
    mobElite.n >= 40 && mobElite.bad.length === 0, mobElite.bad.slice(0, 5));

  // ---------------------------------------------------------------- 2. Slot
  console.log("2. Slot giliran");
  check("Data (PE-10a): eboss_l5 dan boss_l10 tanpa slot sendiri", data.e5.slots === undefined && data.l10.slots === undefined, [data.e5, data.l10]);
  check("Data (PE-10a): slot mini bos dan bos 2/2/3/3 menurut jumlah anggota, Kepala Penjarah tanpa slot sendiri", data.rows.slice(2).every((r) => r.split(":")[5] === "2/2/3/3") && data.chief.slots === undefined, [data.rows[2], data.chief]);
  const inBattle = await page.evaluate(() => {
    const T = Tempur._test;
    const one = (enemy, extra, lv) => {
      Tempur.start(Object.assign({ devTest: true, zone: 1, floor: lv, enemies: [enemy] }, extra), () => {});
      T.manual(true);
      const e = T.B.enemies[0];
      const r = { slots: e.slots, tokens: T.B.ctbTokens.filter((t) => t.unit === e).length, spd: e.baseSpd, src: e.spdSrc, brk: e.maxBreak, hp: e.maxHp };
      Tempur.stop();
      return r;
    };
    return {
      chief: one({ speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 5 }, { canFlee: false }, 5),
      e5: one({ bossId: "eboss_l5", level: 5 }, { isBoss: true, canFlee: false }, 5),
      l10: one({ bossId: "boss_l10", level: 10 }, { isBoss: true, canFlee: false }, 10)
    };
  });
  check("Tempur solo (PE-10a): eboss_l5, boss_l10, Kepala Penjarah 2 slot / 2 token",
    inBattle.e5.slots === 2 && inBattle.e5.tokens === 2 && inBattle.l10.slots === 2 && inBattle.l10.tokens === 2 &&
    inBattle.chief.slots === 2 && inBattle.chief.tokens === 2, inBattle);
  check("Phase Gate boss_l10 tetap satu (50%) — slot tidak ditambah gerbang (lihat pe8b_break_uji)", JSON.stringify(data.l10.gates) === "[50]", data.l10.gates);

  // ---------------------------------------------------------------- 3. Break dan HP
  console.log("3. Break dan HP tidak berubah");
  const bg = data.rows.map((r) => r.split(":")[4]).join(" ");
  check("Break per tingkat 2/3/4/5/7; batas -2 per aksi (PE-10a)", bg === "2 3 4 5 7" && data.rules.maxPerAction === 2, { bg, rules: data.rules });
  const hp = data.rows.map((r) => r.split(":")[1]).join(" ");
  check("HP tingkat tetap 1 / 2,1 / 4,2 / 6,5 / 8,5; bos tanpa isian hp sendiri, Break eboss_l5 4 dan boss_l10 5 (Perbaikan 1A)", hp === "1 2.1 4.2 6.5 8.5" &&
    data.e5.hp === undefined && data.l10.hp === undefined && data.e5.bg === 4 && data.l10.bg === 5, { hp, e5: data.e5, l10: data.l10 });
  check("Tempur solo: Break maks Kepala Penjarah 4, eboss_l5 4, boss_l10 5 (Perbaikan 1A)", inBattle.chief.brk === 4 && inBattle.e5.brk === 4 && inBattle.l10.brk === 5, inBattle);

  // ---------------------------------------------------------------- 4. SPD baru
  console.log("4. SPD baru per tingkat");
  check("spdBase MINI_BOSS 108, EXTRA_BOSS 109 (AR-3c), LABYRINTH_BOSS 116 (spdPerZone 5, spdPerIndex 3 tetap)",
    JSON.stringify(data.rows.slice(2).map((r) => r.split(":").slice(6).join("/"))) === JSON.stringify(["108/5/3", "109/5/3", "116/5/3"]), data.rows);
  check("Tempur: SPD Kepala Penjarah Lv5 = 113, eboss_l5 Lv5 = 114 (AR-3c), boss_l10 Lv10 = 121 (sumber TIER, tanpa isian bos)",
    inBattle.chief.spd === 113 && inBattle.e5.spd === 114 && inBattle.l10.spd === 121 &&
    [inBattle.chief.src, inBattle.e5.src, inBattle.l10.src].every((s) => s === "TIER") && data.e5.spd === undefined && data.l10.spd === undefined, inBattle);

  // ---------------------------------------------------------------- 5. Ukur
  console.log("5. Ukur serangan bos sebelum Broken pertama (" + RUNS + " jalan per kombinasi, RNG asli)");
  const before = U.table(await U.measure(page, RUNS, OLD));
  const afterRows = await U.measure(page, RUNS, null);
  const after = U.table(afterRows);
  const key = (r) => r.boss + "|" + r.qte + "|" + r.razor;
  const bMap = {}; before.forEach((r) => { bMap[key(r)] = r; });
  console.log("  bos                  QTE     Razor | sebelum: SPD slot median (rentang) | sesudah: SPD slot median (rentang) streak");
  after.forEach((r) => {
    const b = bMap[key(r)];
    console.log("  " + r.boss.padEnd(20) + " " + r.qte.padEnd(7) + " " + r.razor.padEnd(5) + " | " +
      b.spd + " " + b.slots + " " + b.median + " (" + b.range + ")" + "  |  " + r.spd + " " + r.slots + " " + r.median + " (" + r.range + ") " + r.streak);
  });
  const get = (boss, qte, rz) => after.find((r) => r.boss === boss && r.qte === qte && r.razor === rz);
  check("Semua jalan mencapai Broken", afterRows.every((r) => r.broken), after.filter((r) => !r.broken));
  // PE-10a: batas atas (4-5; mini bos 2-4) dicabut, karena parry penuh dan serangan dasar tidak lagi mengurangi Break.
  // Sasaran panjang laga dan letak Broken pertama ada di tests/pe10a_uji.js.
  check("boss_l10 tanpa Razor: median PERFECT dan GOOD >= 4 (PE-10a; dulu 4-5)",
    [get("boss_l10", "PERFECT", "-"), get("boss_l10", "GOOD", "-")].every((r) => r.median >= 4), [get("boss_l10", "PERFECT", "-"), get("boss_l10", "GOOD", "-")]);
  // Sora k = 0 (P0 10.13 butir 2): Sora bertindak lebih dulu, jadi satu serangan bos lebih sedikit sebelum Broken.
  // Perbaikan 1A (D140): Break eboss_l5 5 -> 4, jadi Broken satu serangan lebih cepat lagi.
  check("eboss_l5 tanpa Razor, GOOD: median di 2-5 (Break 4 sejak Perbaikan 1A; dulu 3-5)", get("eboss_l5", "GOOD", "-").median >= 2 && get("eboss_l5", "GOOD", "-").median <= 5, get("eboss_l5", "GOOD", "-"));
  const e5p = get("eboss_l5", "PERFECT", "-");
  // AR-3c: sasaran AR-3a ">= 3" untuk eboss_l5 PERFECT dan Razor diganti (SPD disetel ke profil patokan; skenario
  // lama Sora Lv 5 gear awal memberi median 2-3). Sasaran baru ada di tests/ar3c_uji.js.
  check("eboss_l5 tanpa Razor, PERFECT: median >= 2 (AR-3c; dulu >= 3)", e5p.median >= 2, e5p);
  console.log("  CATATAN eboss_l5 PERFECT tanpa Razor: median " + e5p.median + " (" + e5p.range + "); setelan AR-3c memakai profil patokan P-L5a.");
  check("Razor Timing Lv3: median boss_l10 >= 3, eboss_l5 >= 2 (AR-3c; dulu >= 3) (PERFECT dan GOOD)",
    ["PERFECT", "GOOD"].every((q) => get("boss_l10", q, "Lv3").median >= 3 && get("eboss_l5", q, "Lv3").median >= 2),
    after.filter((r) => r.razor === "Lv3" && r.boss !== "mon_z1_raider_chief"));
  check("Mini bos tanpa Razor: median PERFECT dan GOOD >= 2 (PE-10a; dulu 2-4)",
    ["PERFECT", "GOOD"].every((q) => { const r = get("mon_z1_raider_chief", q, "-"); return r.median >= 2; }),
    after.filter((r) => r.boss === "mon_z1_raider_chief"));
  check("Tidak ada kombinasi yang turun dibanding SPD sebelum AR-3a (95/95/103)", after.every((r) => r.median >= bMap[key(r)].median), after.map((r) => key(r) + " " + bMap[key(r)].median + "->" + r.median));

  // ---------------------------------------------------------------- 6. Keadilan
  console.log("6. Keadilan urutan giliran");
  check("eboss_l5 dan boss_l10: bos tidak pernah bertindak lebih dari 3 kali (BREAK_RULES.maxEnemyStreak, PE-10a) berturut-turut tanpa giliran Sora",
    after.filter((r) => r.boss !== "mon_z1_raider_chief").every((r) => r.streak <= data.rules.maxEnemyStreak), after.map((r) => r.boss + " " + r.streak));
  const chiefStreak = after.filter((r) => r.boss === "mon_z1_raider_chief").map((r) => r.streak);
  console.log("  CATATAN mini bos (2 slot, SPD 113, Sora Lv5 118): deret terpanjang " + Math.max.apply(null, chiefStreak) + " (kadang 3; bukan pola tetap).");
  check("Mini bos: deret terpanjang <= 3", chiefStreak.every((s) => s <= 3), chiefStreak);
  const order = await U.sampleOrder(page, 12, null);
  console.log("  Urutan sampel boss_l10 (12 giliran): " + order.join(" > "));
  check("Urutan sampel boss_l10 berisi 12 giliran, Sora bertindak minimal 3 kali", order.length === 12 && order.filter((x) => /^Sora/.test(x)).length >= 3, order);

  // ---------------------------------------------------------------- 7. Konsol
  console.log("7. Konsol dan 404");
  const unexpected = g.bad.filter((u) => !/assets\/(sfx|bgm)\//.test(u));
  check("Tanpa galat konsol / pageerror", g.consoleErrors.length === 0, g.consoleErrors.slice(0, 5));
  check("Tidak ada 404 di luar audio (assets/sfx, assets/bgm belum ada di repo)", unexpected.length === 0, unexpected);

  await g.browser.close();
  g.srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log("\nHasil: " + (results.length - fail) + "/" + results.length + " lulus.");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
