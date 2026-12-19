/* AR-3c: alat ukur mini bos dan Extra Boss terhadap Sora siap penuh (profil patokan pemilik, P0 v3.9).
 * Dipakai oleh tests/ar3c_uji.js dan bisa dijalankan sendiri untuk penyetelan:
 *   node tests/ar3c_ukur.js [jalan=50] [EXTRA_BOSS.spdBase=113] [EXTRA_BOSS.atk=1.68] [MINI_BOSS.spdBase=..] [MINI_BOSS.atk=..]
 * Angka di argumen hanya ditimpa di memori halaman (data resmi tidak diubah). Tanpa argumen = data apa adanya.
 *
 * Profil dipasang lewat API Sistem (addExp, allocateStat, learnOrUpgradeSkill, forgeGear, equipGear) pada
 * permainan baru di Chromium uji (localStorage peramban sementara; tidak menyentuh berkas simpanan nyata):
 *   P-L5a  Lv 8,  MIGHT 16 / AGI 15, gear Uncommon Tempaan Z1 hasil tempa di semua slot  -> HP 309, ATK 135, DEF 69, SPD 129 (148 Solo Tempo)
 *   P-L5b  Lv 8,  MIGHT 26 / AGI 5,  gear sama                                     -> SPD 123 Solo Tempo
 *   P-L10a Lv 11, MIGHT 20 / AGI 20, gear Rare Perintis Z1 hasil tempa di semua slot -> HP 364, ATK 168, DEF 80, SPD 142 (163)
 *   P-L10b Lv 11, MIGHT 35 / AGI 5,  gear sama                                     -> SPD 125 Solo Tempo
 * Efek unik Rare (acak saat tempa) dikunci ke efek yang tidak mengubah HP/ATK/DEF/SPD/Break/AV:
 *   senjata & perisai BLEED +20%, zirah Tahan BLEED/POISON ke-1, aksesori Radius Lentera +20%.
 *
 * Set skill (SP profil: 8 di Lv 8, 11 di Lv 11; Tusukan Presisi Lv 1 = skill awal, gratis):
 *   Lv 8:  Tebasan Pembelah 3 (BREAK, SLASH = kelemahan bos buas), Tusukan Presisi 2 (damage),
 *          Counter Mastery 1 + Razor Timing 3                                  = 3 + 1 + 1 + 3 = 8 SP
 *   Lv 11: Tebasan Pembelah 5 (Tahap II), Tusukan Presisi 3, Counter Mastery 1 + Razor Timing 3 = 5+2+1+3 = 11 SP
 *   Varian "tanpa Razor": sama tanpa Counter Mastery dan Razor Timing (4 SP tidak dipakai).
 *   Varian "GB" (langkah 4, skill pemundur giliran): Pengendali Jarak menggantikan naik level Tusukan
 *          (Lv 8: Pembelah 3, Pengendali Jarak 1, CM 1, Razor 3; Lv 11: Pembelah 5, Pengendali Jarak 2, CM 1, Razor 3).
 *
 * Giliran Sora (ukur Broken): Tebasan Pembelah bila FP cukup, selain itu serangan dasar; nilai QTE PERFECT
 * atau GOOD. Varian GB: Pengendali Jarak (QTE PERFECT = AV musuh +25%) tiap kali siap, lalu Pembelah, lalu dasar.
 * RNG: asli, atau berbenih (opts.seed, xorshift32 pada crypto.getRandomValues) agar uji bisa diulang dengan angka sama.
 * Tiap serangan bos ditangkis penuh (tiap ketukan 30 ms sebelum titik pukul), seperti AR-3a.
 * HP Sora dibesarkan selama ukur giliran (urutan giliran tidak bergantung HP).
 * Damage per jurus: jalur computeDamage asli, variansi dikunci di tengah, crit mati, semua ketukan kena (AR-3b).
 */
"use strict";
const { openGame, stats } = require("./ar3a_ukur.js");

const ENEMIES = {
  eboss_l5: { label: "eboss_l5 Lv5", enemy: { bossId: "eboss_l5", level: 5 }, extra: { isBoss: true, canFlee: false } },
  boss_l10: { label: "boss_l10 Lv10", enemy: { bossId: "boss_l10", level: 10 }, extra: { isBoss: true, canFlee: false } },
  chief5: { label: "Kepala Penjarah Lv5", enemy: { speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 5 }, extra: { canFlee: false } },
  chief9: { label: "Kepala Penjarah Lv9", enemy: { speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 9 }, extra: { canFlee: false } },
  sentinel5: { label: "Penjaga Batu Lonceng Lv5", enemy: { speciesId: "mon_z1_sentinel", tier: "MINI_BOSS", level: 5 }, extra: { canFlee: false } },
  sentinel9: { label: "Penjaga Batu Lonceng Lv9", enemy: { speciesId: "mon_z1_sentinel", tier: "MINI_BOSS", level: 9 }, extra: { canFlee: false } },
  wolf5: { label: "Serigala MOB Lv5", enemy: { speciesId: "mon_z1_wolf", level: 5 }, extra: {} },
  wolf_elite5: { label: "Serigala ELITE Lv5", enemy: { speciesId: "mon_z1_wolf", tier: "ELITE", level: 5 }, extra: {} }
};

const PROFILES = {
  "P-L5a": { lv: 8, might: 11, agi: 10, rare: false }, // rare: false = Uncommon Tempaan Z1
  "P-L5b": { lv: 8, might: 21, agi: 0, rare: false },
  "P-L10a": { lv: 11, might: 15, agi: 15, rare: true },
  "P-L10b": { lv: 11, might: 30, agi: 0, rare: true }
};

// Urutan belajar per set (tiap entri = satu kali learnOrUpgradeSkill = 1 SP).
const SETS = {
  8: {
    razor: ["sora_heavy", "sora_heavy", "sora_heavy", "sora_thrust", "sora_counter_mastery", "sora_razor_timing", "sora_razor_timing", "sora_razor_timing"],
    plain: ["sora_heavy", "sora_heavy", "sora_heavy", "sora_thrust"],
    gb: ["sora_heavy", "sora_heavy", "sora_heavy", "sora_guardbreak", "sora_counter_mastery", "sora_razor_timing", "sora_razor_timing", "sora_razor_timing"]
  },
  11: {
    razor: ["sora_heavy", "sora_heavy", "sora_heavy", "sora_heavy", "sora_heavy", "sora_thrust", "sora_thrust", "sora_counter_mastery", "sora_razor_timing", "sora_razor_timing", "sora_razor_timing"],
    plain: ["sora_heavy", "sora_heavy", "sora_heavy", "sora_heavy", "sora_heavy", "sora_thrust", "sora_thrust"],
    gb: ["sora_heavy", "sora_heavy", "sora_heavy", "sora_heavy", "sora_heavy", "sora_guardbreak", "sora_guardbreak", "sora_counter_mastery", "sora_razor_timing", "sora_razor_timing", "sora_razor_timing"]
  }
};

const RARE_UNIQUE = { weapon: "ue_wpn_bleed", offhand: "ue_wpn_bleed", armor: "ue_arm_immune1", acc: "ue_acc_lantern" };

async function install(page) {
  await page.evaluate(({ ENEMIES, PROFILES, SETS, RARE_UNIQUE }) => {
    const S = Sistem, T = Tempur._test, D = AeternaData;
    const st = S.state;
    const fresh = JSON.stringify({ roster: st.roster, inventory: st.inventory, world: st.world });
    const restoreFresh = () => {
      const f = JSON.parse(fresh);
      st.roster = f.roster; st.inventory = f.inventory; st.world = f.world;
    };
    const built = {};
    const errors = [];
    // Pasang profil lewat API Sistem; hasil: salinan roster.sora.
    const build = (pk, setKey) => {
      const P = PROFILES[pk];
      restoreFresh();
      st.world.activeParty = ["sora"];
      const c = st.roster.sora;
      let guard = 0;
      while (c.lv < P.lv && guard++ < 50) S.addExp(S.expToNextLevel(c.lv) - c.exp + 1, false, c.lv);
      if (P.might) S.allocateStat("sora", "might", P.might);
      if (P.agi) S.allocateStat("sora", "agi", P.agi);
      {
        // Gear: tempa (API Sistem) di semua slot. Gear awal permainan baru = Common, tanpa offhand/aksesori.
        st.world.coins = 99999;
        ["u", "e", "l"].forEach((k) => S.addMaterial(1, k, 50));
        const rnd = Math.random;
        try {
          [["weapon", "sword"], ["offhand", "shield"], ["armor", "armor"], ["acc", "acc"]].forEach(([slot, subtype]) => {
            const pool = D.UNIQUE_EFFECTS[slot === "armor" ? "armor" : (slot === "acc" ? "acc" : "weapon")];
            const idx = pool.findIndex((u) => u.id === RARE_UNIQUE[slot]);
            Math.random = () => (idx + 0.5) / pool.length;
            const f = S.forgeGear({ grade: P.rare ? "RARE" : "UNCOMMON", zone: 1, slot, subtype });
            Math.random = rnd;
            if (!f.ok) { errors.push(pk + " tempa " + slot + ": " + f.message); return; }
            const e = S.equipGear("sora", f.item.uid);
            if (!e.ok) errors.push(pk + " pakai " + slot + ": " + e.message);
          });
        } finally { Math.random = rnd; }
      }
      (SETS[P.lv][setKey] || []).forEach((id) => {
        const r = S.learnOrUpgradeSkill("sora", id);
        if (!r.ok) errors.push(pk + "/" + setKey + " " + id + ": " + r.message);
      });
      const d = S.getDerivedStats("sora");
      const out = { sora: JSON.parse(JSON.stringify(c)), stats: { lv: c.lv, might: c.stats.might, agi: c.stats.agi, hp: d.maxHp, atk: d.atk, def: d.def, spd: d.spd, tempo: d.soloTempoSpd, sp: c.sp, statPoints: c.statPoints, skills: Object.assign({}, c.skills), equip: ["weapon", "offhand", "armor", "acc"].map((s) => c.equip[s] && (c.equip[s].name + (c.equip[s].uniqueEffect ? " [" + c.equip[s].uniqueEffect + "]" : ""))) } };
      restoreFresh();
      return out;
    };
    const get = (pk, setKey) => {
      const k = pk + "|" + setKey;
      if (!built[k]) built[k] = build(pk, setKey);
      return built[k];
    };
    const useProfile = (pk, setKey) => {
      const snap = get(pk, setKey).sora; // bangun dulu: build() mengganti objek st.roster
      restoreFresh();
      st.roster.sora = JSON.parse(JSON.stringify(snap));
      st.world.activeParty = ["sora"];
    };
    const parryAll = () => {
      const P = T.B.parry;
      if (!P) return null;
      if (!P.unparryable) {
        for (let i = 0; i < P.beats.length; i++) {
          if (!T.B.parry) break;
          T.stepParryTo(P.beats[i].start + 1);
          T.stepParryTo(P.beats[i].strikeAt - 30); T.input();
        }
      }
      return T.finishParry();
    };
    const startBattle = (ek) => {
      const en = ENEMIES[ek];
      Tempur.start(Object.assign({ devTest: true, zone: 1, floor: en.enemy.level, enemies: [Object.assign({}, en.enemy)] }, en.extra), () => {});
      T.manual(true);
    };
    // Satu laga. opts.soraTurns: berhenti sesudah N giliran Sora (abaikan Broken); tanpa itu berhenti di Broken pertama.
    const runOne = (ek, pk, setKey, grade, opts) => {
      opts = opts || {};
      useProfile(pk, setKey);
      startBattle(ek);
      const B = T.B, e = B.enemies[0], sora = B.allies[0];
      sora.maxHp = 99999; sora.hp = 99999;
      // Mode jendela: HP musuh dibesarkan agar laga (dan Phase Gate 50%) tidak memotong jendela giliran.
      if (opts.soraTurns) { e.maxHp = 9999999; e.hp = 9999999; }
      const heavy = D.SKILLS.sora_heavy, gb = D.SKILLS.sora_guardbreak;
      let attacks = 0, guard = 0, full = 0, breakFromParry = 0, gbUsed = 0, brokenAt = -1, brokenCount = 0;
      const order = [];
      let telPending = false, telSora = false, telTotal = 0, telRead = 0;
      const stop = () => (opts.soraTurns ? order.filter((x) => x === "S").length >= opts.soraTurns : e.broken);
      while (!stop() && e.alive && guard++ < 600 && B.phase !== "ENDED") {
        const wasBroken = e.broken;
        T.nextTurn();
        if (B.parry) {
          order.push("B");
          if (telPending) { telTotal++; if (telSora) telRead++; telPending = false; }
          if (brokenAt < 0) attacks++;
          const g0 = e.breakGauge;
          const r = parryAll();
          if (r && r.fullParry) full++;
          if (e.breakGauge < g0 || (!wasBroken && e.broken)) breakFromParry++;
        } else if (B.phase === "PLAYER_INPUT" && B.activeUnit === sora) {
          order.push("S");
          if (telPending) telSora = true;
          if (setKey === "gb" && sora.fp >= gb.fpCost && !(sora.cooldowns[gb.id] > 0)) {
            sora.fp -= gb.fpCost; gbUsed++;
            T.skillGraded("sora", gb.id, 0, grade);
          } else if (sora.fp >= heavy.fpCost && !(sora.cooldowns[heavy.id] > 0)) {
            sora.fp -= heavy.fpCost;
            T.skillGraded("sora", heavy.id, 0, grade);
          } else {
            T.basicAttack("sora", 0, grade);
          }
        } else if (B.activeUnit === e) {
          order.push("b"); // giliran bos tanpa serangan langsung (telegraph / terhuyung)
          if (e.telegraph) { telPending = true; telSora = false; }
        }
        if (!wasBroken && e.broken) { brokenCount++; if (brokenAt < 0) brokenAt = order.length; }
      }
      const seq = order.join("");
      // Deret giliran bos di antara dua giliran Sora (giliran pertama laga sampai giliran Sora pertama ikut dihitung).
      const streaks = seq.split("S").map((x) => x.length);
      const soraTurns = order.filter((x) => x === "S").length;
      const bossTurns = order.length - soraTurns;
      const r = { attacks, broken: brokenAt >= 0, killed: brokenAt < 0 && !e.alive, brokenCount, soraTurns, bossTurns, maxStreak: Math.max.apply(null, streaks),
        streak3: streaks.some((n) => n >= 3), streak4: streaks.some((n) => n >= 4), gaps: streaks.length, gaps3: streaks.filter((n) => n >= 3).length,
        full, breakFromParry, gbUsed, telTotal, telRead, bossSpd: e.baseSpd, slots: e.slots, soraSpd: sora.baseSpd, bossAtk: e.baseAtk, seq: opts.wantSeq ? seq : "" };
      Tempur.stop();
      return r;
    };
    // Damage per jurus (AR-3b): Sora profil asli (HP/DEF), tanpa buff/stance, crit mati, variansi 1,00.
    const damage = (ek, pk) => {
      useProfile(pk, "razor");
      startBattle(ek);
      const B = T.B, e = B.enemies[0], sora = B.allies[0];
      sora.buffs = []; sora.stance = null; sora.guarding = false;
      e.buffs = []; e.baseCrit = 0;
      const ids = (e.moveIds || []).slice();
      if (e.shift && Array.isArray(e.shift.addMoves)) e.shift.addMoves.forEach((m) => { if (ids.indexOf(m) < 0) ids.push(m); });
      const realRV = crypto.getRandomValues.bind(crypto);
      let moves;
      try {
        crypto.getRandomValues = function (a) { a[0] = 2147483648; return a; };
        moves = ids.map((id) => {
          const m = D.MONSTER_MOVES[id];
          const beats = Math.min(Array.isArray(m.beats) ? m.beats.length : 1, 6);
          const r = T.computeDamage(e, sora, { power: typeof m.power === "number" ? m.power : 1, dmgType: m.dmgType || "SLASH", noMiss: true });
          const total = r.dmg * beats;
          return { id, name: m.name, power: m.power, beats, total, pct: Math.round(total / sora.maxHp * 1000) / 10, telegraph: !!(m.telegraph || m.isTelegraph || m.charge) };
        });
      } finally { crypto.getRandomValues = realRV; }
      const pcts = moves.map((m) => m.pct);
      const best = moves.reduce((a, m) => (m.total > a.total ? m : a), moves[0]);
      const out = { enemy: ek, profile: pk, enemyAtk: e.baseAtk, enemySpd: e.baseSpd, enemyHp: e.maxHp, enemyDef: e.baseDef, breakGauge: e.maxBreak, slots: e.slots,
        soraHp: sora.maxHp, soraDef: sora.baseDef, moves, max: Math.max.apply(null, pcts), min: Math.min.apply(null, pcts),
        avg: Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length * 10) / 10, bestTotal: best.total, bestName: best.name,
        toKo: Math.ceil(sora.maxHp / best.total) };
      Tempur.stop();
      return out;
    };
    const applyOverrides = (ov) => {
      const keep = JSON.parse(JSON.stringify(D.ENEMY_CLASS_MULTS));
      Object.keys(ov || {}).forEach((t) => Object.keys(ov[t]).forEach((f) => { D.ENEMY_CLASS_MULTS[t][f] = ov[t][f]; }));
      return () => { Object.keys(keep).forEach((k) => { D.ENEMY_CLASS_MULTS[k] = keep[k]; }); };
    };
    window.__ar3c = { get: (pk, sk) => get(pk, sk).stats, runOne, damage, applyOverrides, restoreFresh, errors };
  }, { ENEMIES, PROFILES, SETS, RARE_UNIQUE });
}

function summarize(res) {
  const s = stats(res.map((r) => r.attacks));
  const sumB = res.reduce((a, r) => a + r.bossTurns, 0), sumS = res.reduce((a, r) => a + r.soraTurns, 0);
  return { median: s.med, range: s.min + "-" + s.max, mean: Math.round(res.reduce((a, r) => a + r.attacks, 0) / res.length * 100) / 100, ratio: Math.round(sumB / Math.max(1, sumS) * 100) / 100,
    maxStreak: res.reduce((m, r) => Math.max(m, r.maxStreak), 0),
    p3: Math.round(res.filter((r) => r.streak3).length / res.length * 100),
    p4: Math.round(res.filter((r) => r.streak4).length / res.length * 100),
    gap3: Math.round(res.reduce((a, r) => a + r.gaps3, 0) / Math.max(1, res.reduce((a, r) => a + r.gaps, 0)) * 100),
    // Broken pertama tercapai, atau bos tewas lebih dulu (Sora kuat vs mini bos Lv 5; dihitung dan dilaporkan).
    broken: res.every((r) => r.broken || r.killed), killedPct: Math.round(res.filter((r) => r.killed).length / res.length * 100), fullPerRun: Math.round(res.reduce((a, r) => a + r.full, 0) / res.length * 10) / 10,
    parryBreakPerRun: Math.round(res.reduce((a, r) => a + r.breakFromParry, 0) / res.length * 10) / 10,
    telTotal: res.reduce((a, r) => a + r.telTotal, 0), telRead: res.reduce((a, r) => a + r.telRead, 0),
    gbPerRun: Math.round(res.reduce((a, r) => a + r.gbUsed, 0) / res.length * 10) / 10,
    bossSpd: res[0].bossSpd, slots: res[0].slots, soraSpd: res[0].soraSpd };
}

// Ukur giliran: kombinasi QTE (PERFECT/GOOD) x set (plain/razor). ov = { TIER: { spdBase, atk } }.
async function measureTurns(page, ek, pk, runs, ov, opts) {
  opts = opts || {};
  const raw = await page.evaluate(({ ek, pk, runs, ov, opts }) => {
    const A = window.__ar3c;
    const restore = A.applyOverrides(ov);
    const out = [];
    const realRV = crypto.getRandomValues.bind(crypto);
    try {
      (opts.grades || ["PERFECT", "GOOD"]).forEach((g) => (opts.sets || ["plain", "razor"]).forEach((sk) => {
        // RNG berbenih (opts.seed): urutan acak sama tiap jalan uji (sebaran seragam seperti RNG asli). Tanpa seed = RNG asli.
        if (opts.seed !== undefined) {
          let x = (Number(opts.seed) + g.length * 7919 + sk.length * 104729) >>> 0 || 1;
          crypto.getRandomValues = function (a) {
            for (let i = 0; i < a.length; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; a[i] = x; }
            return a;
          };
        }
        const res = [];
        for (let i = 0; i < runs; i++) res.push(A.runOne(ek, pk, sk, g, opts.run || {}));
        crypto.getRandomValues = realRV;
        out.push({ grade: g, set: sk, res });
      }));
    } finally { crypto.getRandomValues = realRV; restore(); A.restoreFresh(); }
    return out;
  }, { ek, pk, runs, ov: ov || {}, opts });
  return raw.map((x) => Object.assign({ enemy: ek, profile: pk, grade: x.grade, set: x.set }, summarize(x.res)));
}

// Gabungan semua kombinasi (median dari semua jalan, rasio total, beruntun maks).
function pool(rows) {
  const meds = rows.map((r) => r.median);
  return { median: stats(meds).med, mean: Math.round(rows.reduce((a, r) => a + r.mean, 0) / rows.length * 100) / 100, medMin: Math.min.apply(null, meds), medMax: Math.max.apply(null, meds),
    ratio: Math.round(rows.reduce((a, r) => a + r.ratio, 0) / rows.length * 100) / 100,
    maxStreak: Math.max.apply(null, rows.map((r) => r.maxStreak)),
    p3: Math.round(rows.reduce((a, r) => a + r.p3, 0) / rows.length), p4: Math.max.apply(null, rows.map((r) => r.p4)),
    gap3: Math.round(rows.reduce((a, r) => a + r.gap3, 0) / rows.length) };
}

async function measureDamage(page, ek, pk, ov) {
  return page.evaluate(({ ek, pk, ov }) => {
    const A = window.__ar3c;
    const restore = A.applyOverrides(ov);
    try { return A.damage(ek, pk); } finally { restore(); A.restoreFresh(); }
  }, { ek, pk, ov: ov || {} });
}

async function profileStats(page, pk, sk) {
  return page.evaluate(({ pk, sk }) => window.__ar3c.get(pk, sk), { pk, sk: sk || "razor" });
}

async function openAr3c() {
  const g = await openGame();
  await install(g.page);
  return g;
}

module.exports = { openAr3c, install, measureTurns, measureDamage, profileStats, pool, ENEMIES, PROFILES, SETS };

if (require.main === module) {
  (async () => {
    let runs = 50; const ov = {};
    process.argv.slice(2).forEach((a) => {
      if (/^\d+$/.test(a)) { runs = Number(a); return; }
      const [k, v] = a.split("="); const [t, f] = k.split(".");
      ov[t] = ov[t] || {}; ov[t][f] = Number(v);
    });
    const g = await openAr3c();
    const page = g.page;
    for (const pk of ["P-L5a", "P-L10a"]) console.log(pk, JSON.stringify(await profileStats(page, pk)));
    const plan = [["boss_l10", "P-L10a"], ["eboss_l5", "P-L5a"], ["chief5", "P-L5a"], ["sentinel5", "P-L5a"], ["chief9", "P-L5a"], ["sentinel9", "P-L5a"]];
    for (const [ek, pk] of plan) {
      const rows = await measureTurns(page, ek, pk, runs, ov);
      const d = await measureDamage(page, ek, pk, ov);
      const p = pool(rows);
      console.log(ek + " vs " + pk + ": SPD " + rows[0].bossSpd + " x" + rows[0].slots + " | ATK " + d.enemyAtk + " | median " + p.median + " (" + rows.map((r) => r.median + "[" + r.range + "]").join(" ") + ")" +
        " | rasio " + p.ratio + " | beruntun maks " + p.maxStreak + " P3 " + p.p3 + "% | jurus maks " + d.max + "% min " + d.min + "% rata " + d.avg + "% KO " + d.toKo + "x");
    }
    console.log("galat profil " + JSON.stringify(await page.evaluate(() => window.__ar3c.errors)) + "; galat konsol " + g.consoleErrors.length + (g.consoleErrors.length ? ": " + g.consoleErrors.slice(0, 3).join(" | ") : ""));
    await g.browser.close(); g.srv.close();
  })().catch((e) => { console.error(e); process.exit(1); });
}
