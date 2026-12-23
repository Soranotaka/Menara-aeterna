/* Uji otomatis PE-10a bagian A (P0 v3.10): Break, giliran, target, data, efek pengganti, isian musuh, dan ukuran laga.
 * Semua uji menjalankan kode asli (js/*.js). Ukuran laga memakai tests/pe10a_ukur.js (profil PE-10b: Sora Lv 7 di lantai 5, Lv 11 di lantai 10).
 *
 *   node tests/pe10a_uji.js            uji aturan + ukur 40 laga per susunan
 *   PE10A_RUNS=100 node tests/pe10a_uji.js
 *
 * Aturan keras = LULUS/GAGAL. Sasaran panjang laga dan letak Broken pertama dicetak sebagai SASARAN MASUK/MELESET:
 * nilainya bergantung pada angka P0 yang tidak boleh diubah di sini, jadi meleset tidak membuat uji gagal.
 */
"use strict";
const U = require("./pe10a_ukur.js");
const RUNS = Number(process.env.PE10A_RUNS) || 40;

// Median giliran Sora sebelum PE-10a (main dde2de5), diukur dengan tests/pe10a_ukur.js 60 mob dan PE10A_ROOT kode lama.
// PE-10b: diukur ulang dengan profil Lv 7 / Lv 11 pada dde2de5, hasilnya sama.
const MOB_SEBELUM = {"wolf_mob5": 1, "wolf_elite5": 2, "wolf_mob10": 1, "wolf_elite10": 2, "raider_mob5": 2, "raider_elite5": 2, "raider_mob10": 2, "raider_elite10": 2, "slime_mob5": 2, "slime_elite5": 3, "slime_mob10": 2, "slime_elite10": 4, "sentinel_mob5": 2, "sentinel_elite5": 3, "sentinel_mob10": 2, "sentinel_elite10": 4, "kawanan5": 3, "kawanan10": 3};

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + JSON.stringify(info)));
}
const J = JSON.stringify;

// Pembantu di halaman: laga uji (devTest) dengan RNG tetap bila diminta.
function helpers() {
  const real = crypto.getRandomValues.bind(crypto), st = Sistem.state;
  ["toma", "nata", "shiori", "kensei"].forEach((id) => { if (!st.roster[id].recruited) Sistem.recruitCompanion(id); });
  window.__t = {
    rng(r) { crypto.getRandomValues = r === null ? real : (b) => { for (let i = 0; i < b.length; i++) b[i] = Math.floor(r * 4294967295); return b; }; },
    start(enemies, party, prep, extra) {
      st.world.activeParty = party || ["sora"];
      Tempur.start(Object.assign({ devTest: true, canFlee: false, zone: 1, floor: 5, enemies }, extra || {}), () => {});
      Tempur._test.manual(true);
      const B = Tempur._test.B;
      B.allies.forEach((a) => { a.baseEva = 0; a.baseCrit = 0; a.maxHp = a.hp = 999999; a.fp = 20; a.stance = null; a.skills = {}; });
      B.enemies.forEach((e) => { e.baseEva = 0; });
      if (prep) prep(B);
      return B;
    },
    av(u) { return Tempur._test.B.ctbTokens.filter((t) => t.unit === u).map((t) => t.av); },
    parry(mask) {
      const T = Tempur._test, P = T.B.parry;
      P.beats.forEach((b, i) => { if (T.B.parry === P && (!mask || mask[i])) { T.stepParryTo(b.strikeAt - 30); T.input(); } });
      return T.finishParry();
    },
    chief: { speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 5 },
    l10: { bossId: "boss_l10", level: 10 }
  };
}

async function rules(pool) {
  const ev = (fn) => pool.run(fn, null);
  await ev(helpers);

  console.log("A1. Pengurang Break");
  const a1 = await ev(() => {
    const T = Tempur._test, D = AeternaData, out = {};
    const all = Object.values(D.SKILLS);
    const list = (s) => [].concat(s.effects || [], (s.milestoneLv5 && s.milestoneLv5.extraEffects) || []);
    out.vals = Array.from(new Set([].concat(...all.map((s) => list(s).filter((e) => e.tag === "BREAK").map((e) => e.val)))));
    out.perfect = all.filter((s) => s.qte && (s.qte.perfectBonus || []).some((e) => e.tag === "BREAK")).map((s) => s.id);
    out.assist = Object.values(D.RAID_ASSISTS).filter((a) => (a.effects || []).some((e) => e.tag === "BREAK")).map((a) => a.id);
    __t.rng(0.5);
    // Milestone Lv5: Tangkisan Balas mengurangi Break hanya mulai Lv5.
    out.mile = [4, 5].map((lv) => {
      const B = __t.start([__t.chief], ["sora"], (B) => { B.allies[0].skills = { sora_parry_skill: lv }; });
      const b0 = B.enemies[0].breakGauge; B.selectedEnemyUid = B.enemies[0].uid;
      T.skillGraded("sora", "sora_parry_skill", 0, "GOOD");
      const d = b0 - B.enemies[0].breakGauge; Tempur.stop(); return d;
    });
    const drop = (id, foe) => { const B = __t.start([foe], ["sora"]); const e = B.enemies[0], b0 = e.breakGauge; T.skillGraded("sora", id, 0, "PERFECT"); const d = b0 - e.breakGauge; Tempur.stop(); return d; };
    out.thrust = [drop("sora_thrust", __t.l10), drop("sora_thrust", __t.chief)];
    // Broken: 2x per laga, lalu kebal; skill tetap memberi damage.
    let B = __t.start([__t.chief], ["sora"]);
    let e = B.enemies[0];
    out.first = T.forceBroken(e);
    const recover = () => { let g = 0; while (e.broken && g++ < 50) { T.nextTurn(); if (B.parry) __t.parry(); } };
    recover(); out.refill = e.breakGauge === e.maxBreak;
    out.second = T.forceBroken(e); recover();
    const hp0 = e.hp, g0 = e.breakGauge;
    T.skillGraded("sora", "sora_heavy", 0, "PERFECT");
    out.immune = { immune: T.isBreakImmune(e), d: g0 - e.breakGauge, dmg: hp0 - e.hp, third: T.forceBroken(e), count: e.brokenCount };
    out.armorAfterImmune = (() => { const h = e.hp; T.damage(e, 100, { armor: true }); return h - e.hp; })();
    Tempur.stop();
    B = __t.start([__t.chief], ["sora"]);
    out.fresh = [B.enemies[0].brokenCount, T.isBreakImmune(B.enemies[0])];
    Tempur.stop(); __t.rng(null);
    return out;
  });
  check("Data: semua BREAK bernilai 1; tidak ada BREAK di qte.perfectBonus dan assist", J(a1.vals) === "[1]" && !a1.perfect.length && !a1.assist.length, a1);
  check("BREAK di milestoneLv5 hanya aktif mulai Lv5 (Tangkisan Balas Lv4 = 0, Lv5 = -1)", J(a1.mile) === "[0,1]", a1.mile);
  check("Tusukan Presisi Perfect: -1 ke boss_l10, -2 ke Kepala Penjarah (lemah PIERCE)", J(a1.thrust) === "[1,2]", a1.thrust);
  check("Broken dua kali per laga, Break penuh saat bangkit, lalu kebal; skill tetap memberi damage", a1.first && a1.refill && a1.second && a1.immune.immune && a1.immune.d === 0 && a1.immune.dmg > 0 && !a1.immune.third && a1.immune.count === 2, a1);
  check("Zirah berlaku lagi setelah kebal (100 -> 80); laga baru mulai dari 0 Broken", a1.armorAfterImmune === 80 && J(a1.fresh) === "[0,false]", a1);

  console.log("A2. Tingkat dan skala regu");
  const a2 = await ev(() => {
    const T = Tempur._test, out = {}, team = ["sora", "toma", "nata", "shiori"];
    const hp = (spec, n) => { const B = __t.start([spec], team.slice(0, n)); const h = B.enemies[0].maxHp; Tempur.stop(); return h; };
    const wolf = { speciesId: "mon_z1_wolf", level: 5 }, boss = { bossId: "eboss_l5", level: 5 };
    out.wolf = [1, 2, 3, 4].map((n) => hp(wolf, n)); out.boss = [1, 2, 3, 4].map((n) => hp(boss, n));
    const M = AeternaData.ENEMY_CLASS_MULTS, base = 75 + 5 * 28 + 18;
    out.expBoss = [1, 1.55, 2.05, 2.5].map((k) => Math.round(base * M.EXTRA_BOSS.hp * k * 1.2));
    out.expWolf = [1, 1.55, 2.05, 2.5].map((k) => Math.round(base * k * 2)); // FIX-4: hpMult MOB 1,5; FIX-5: 2,5; FIX-6: 2
    out.chief = [hp(__t.chief, 1), Math.round(base * M.MINI_BOSS.hp * 1.3 * 1.8)];
    let B = __t.start([Object.assign({}, __t.chief, { breakGauge: 5, slotsByParty: [1, 2, 2, 4], hpMult: 2, armorPct: 50, customName: "Uji" })], team);
    const e = B.enemies[0];
    out.over = [e.maxBreak, e.slots, e.armorPct, e.maxHp, Math.round(base * M.MINI_BOSS.hp * 2.5 * 2 * 1.8), e.name];
    const h = e.hp; T.damage(e, 100, { armor: true }); out.dmgArmor = h - e.hp;
    T.forceBroken(e); const h2 = e.hp; T.damage(e, 100, { armor: true }); out.dmgBroken = h2 - e.hp;
    Tempur.stop();
    return out;
  });
  check("HP = kelas dan level x k x hpMult (serigala dan eboss_l5, regu 1-4)", J(a2.wolf) === J(a2.expWolf) && J(a2.boss) === J(a2.expBoss), a2);
  check("Kepala Penjarah: statMod hp 1,8 ikut dikalikan", a2.chief[0] === a2.chief[1], a2.chief);
  check("Isian musuh breakGauge/slotsByParty/hpMult/armorPct/customName menang (Break 5 x 2,5 = 13, slot 4)", a2.over[0] === 13 && a2.over[1] === 4 && a2.over[2] === 50 && a2.over[3] === a2.over[4] && a2.over[5] === "Uji", a2.over);
  check("Zirah 50%: 100 -> 50 selama Break utuh, 100 saat Broken", a2.dmgArmor === 50 && a2.dmgBroken === 100, a2);

  console.log("A3-A4. Token awal dan giliran");
  const a3 = await ev(() => {
    const T = Tempur._test, out = {};
    __t.rng(0);
    let B = __t.start([__t.chief], ["sora", "toma", "nata", "shiori"]);
    const off = (a) => { const base = 10000 / Math.max(10, T.getEffectiveStat(a, "SPD")); return Math.round((__t.av(a)[0] / base - 0.5) * 100) / 100; };
    out.init = B.allies.map(off);
    out.order = B.allies.map((a) => a.id);
    let e = B.enemies[0];
    out.enemyInit = __t.av(e).map((x) => Math.round(x / (10000 / e.baseSpd) * 100) / 100);
    Tempur.stop(); B = __t.start([__t.chief], ["nata", "sora", "toma"]); out.mixed = B.allies.map((a) => [a.id, off(a)]);
    Tempur.stop(); B = __t.start([__t.chief], ["sora"]); out.soloInit = B.allies.map(off);
    Tempur.stop(); __t.rng(0.5);
    // Kunci mundur: Pengendali Jarak Perfect menggeser semua token sama jauh, sekali di antara dua aksi musuh.
    B = __t.start([__t.l10], ["sora", "toma", "nata"]); e = B.enemies[0];
    const diff = (fn) => { const a = __t.av(e); fn(); return __t.av(e).map((x, i) => Math.round((x - a[i]) / (10000 / e.baseSpd) * 100)); };
    out.push1 = diff(() => T.skillGraded("sora", "sora_guardbreak", 0, "PERFECT"));
    out.push2 = diff(() => T.skillGraded("sora", "sora_guardbreak", 0, "PERFECT"));
    out.lockedBroken = diff(() => T.forceBroken(e)); out.broken = e.broken;
    // Bangkit bukan aksi: kunci tetap; aksi musuh membuka kunci.
    B.ctbTokens.forEach((t) => { t.av = t.unit === e ? 1 : 500; });
    T.nextTurn(); out.afterRecover = [e.broken, e.pushLocked, e.actionStreak];
    B.ctbTokens.forEach((t) => { t.av = t.unit === e ? 1 : 500; });
    T.nextTurn(); if (B.parry) __t.parry();
    out.afterAct = e.pushLocked;
    out.push3 = diff(() => T.skillGraded("sora", "sora_guardbreak", 0, "PERFECT"));
    Tempur.stop();
    B = __t.start([__t.l10], ["sora"]); e = B.enemies[0];
    out.freeBroken = diff(() => T.forceBroken(e));
    Tempur.stop();
    // Efek maju party tidak dibatasi
    B = __t.start([__t.chief], ["sora"]); const s = B.allies[0]; B.ctbTokens.find((t) => t.unit === s).av = 90;
    out.ally = [T.shiftAV(s, -10), T.shiftAV(s, -10), T.shiftAV(s, -10)];
    Tempur.stop();
    // Penurunan SPD dari skill yang sama tidak menumpuk
    const slow = AeternaData.SKILLS.kite_snare;
    if (slow) {
      Sistem.recruitCompanion("kite");
      B = __t.start([__t.chief], ["sora", "kite"]); e = B.enemies[0];
      T.skillGraded(slow.owner, slow.id, 0, "PERFECT"); const s1 = T.getEffectiveStat(e, "SPD"); T.skillGraded(slow.owner, slow.id, 0, "PERFECT");
      out.slow = [slow.id, e.baseSpd, s1, T.getEffectiveStat(e, "SPD"), e.buffs.filter((b) => b.stat === "SPD").length];
      Tempur.stop();
    }
    // Maks 3 aksi beruntun: musuh jauh lebih cepat dari party
    B = __t.start([__t.chief], ["sora", "toma"]); e = B.enemies[0]; e.baseSpd = 2000;
    B.ctbTokens.forEach((t) => { t.av = t.unit === e ? 1 : 100; });
    let seq = "";
    for (let i = 0; i < 24; i++) { T.nextTurn(); seq += B.activeUnit === e ? "B" : "S"; if (B.parry) __t.parry(); }
    out.seq = seq; Tempur.stop(); __t.rng(null);
    return out;
  });
  check("Token awal: Sora k=0, lalu 1/4, 2/4, 3/4 menurut urutan activeParty (Sora tetap k=0 walau bukan urutan pertama; solo tanpa tambahan); musuh tetap", J(a3.init) === "[0,0.25,0.5,0.75]" && J(a3.mixed) === '[["nata",0.33],["sora",0],["toma",0.67]]' && J(a3.soloInit) === "[0]" && J(a3.enemyInit) === "[0.5,0.83,1.17]", a3);
  check("Pengendali Jarak Perfect: ketiga token musuh mundur sama jauh (+25%), dorongan kedua ditolak", J(a3.push1) === "[25,25,25]" && J(a3.push2) === "[0,0,0]", a3);
  check("Kunci terpakai: dorongan Broken dilewati, tetap Broken; tanpa kunci mundur 15%", a3.broken && J(a3.lockedBroken) === "[0,0,0]" && J(a3.freeBroken) === "[15,15]", a3);
  check("Bangkit bukan aksi (kunci tetap, hitungan beruntun 0); aksi musuh membuka kunci", J(a3.afterRecover) === "[false,true,0]" && a3.afterAct === false && J(a3.push3) === "[25,25,25]", a3);
  check("Efek memajukan giliran party tidak dibatasi", a3.ally.every(Boolean), a3.ally);
  check("Penurunan SPD dari skill yang sama tidak menumpuk (" + (a3.slow && a3.slow[0]) + ")", a3.slow && a3.slow[2] < a3.slow[1] && a3.slow[3] === a3.slow[2] && a3.slow[4] === 1, a3.slow);
  check("Musuh sangat cepat: paling banyak 3 aksi beruntun (" + a3.seq + ")", /BBB/.test(a3.seq) && !/BBBB/.test(a3.seq) && /S/.test(a3.seq), a3.seq);

  console.log("A5. Target");
  const a5 = await ev(() => {
    const T = Tempur._test, out = {}, team = ["sora", "toma", "nata", "shiori"];
    const mv = (o) => Object.assign({ id: "uji", name: "Uji", power: 0.5, target: "SINGLE", dmgType: "SLASH", beats: [{ tempo: "NORMAL" }] }, o);
    let B = __t.start([__t.chief, __t.chief], team);
    const cnt = {}; let run = 0, last = null, max = 0;
    for (let i = 0; i < 2000; i++) { // dua musuh bergantian: hitungan bersama
      const P = T.attack(i % 2, mv()); const id = P.primary.id; cnt[id] = (cnt[id] || 0) + 1;
      run = id === last ? run + 1 : 1; last = id; max = Math.max(max, run);
      if (i % 7 === 0) { T.B.parry = null; T.attack(0, mv({ target: "AOE" })); } // AOE tidak mengubah hitungan
      T.B.parry = null;
    }
    out.share = team.map((id) => Math.round(cnt[id] / 20)); out.max = max;
    const rnd = {}; for (let i = 0; i < 400; i++) { const P = T.attack(0, mv({ target: "RANDOM", beats: Array(4).fill({ tempo: "NORMAL" }) })); P.beats.forEach((b) => { T.stepParryTo(b.start + 1); const id = b.targets[0].id; rnd[id] = (rnd[id] || 0) + 1; }); T.finishParry(); }
    out.rnd = team.map((id) => Math.round(rnd[id] / 16));
    const e = B.enemies[0];
    B.allies[2].hp = 100000; B.allies[1].hp = 200000;
    const uniq = (rule) => Array.from(new Set(Array.from({ length: 60 }, () => T.chooseEnemyTarget(e, mv({ targetRule: rule })).id)));
    out.low = uniq("LOWEST_HP");
    B.allies[1].hp = 100000; out.lowTie = uniq("LOWEST_HP").sort();
    out.sora = uniq("SORA"); B.allies[0].alive = false; B.allies[0].hp = 0; B.singleStreak = { uid: null, count: 0 }; out.soraDown = uniq("SORA").sort();
    Tempur.stop();
    // Telegraph: target dari pengumuman; diundi ulang hanya bila KO
    const tel = Object.values(AeternaData.MONSTER_MOVES).find((m) => m.telegraph && String(m.target || "SINGLE").toUpperCase() === "SINGLE");
    out.telMove = tel && tel.id;
    const telRun = (ko) => {
      B = __t.start([__t.chief], team); const x = B.enemies[0]; x.moveIds = [tel.id];
      T.runEnemyTurn(x); const t = x.telegraph.target; if (ko) { t.alive = false; t.hp = 0; }
      T.runEnemyTurn(x); const r = [t.id, B.parry.primary.id]; Tempur.stop(); return r;
    };
    out.tel = Array.from({ length: 20 }, () => telRun(false)); out.telKo = Array.from({ length: 10 }, () => telRun(true));
    return out;
  });
  check("SINGLE EVEN: undian rata 25% per anggota (" + a5.share.join("/") + "), maksimal 2 beruntun lintas dua musuh", a5.share.every((x) => x >= 20 && x <= 30) && a5.max === 2, a5);
  check("RANDOM: undian rata per ketukan (" + a5.rnd.join("/") + ")", a5.rnd.every((x) => x >= 20 && x <= 30), a5.rnd);
  check("LOWEST_HP (seri diundi) dan SORA (tumbang = undian rata) didukung mesin", J(a5.low) === '["nata"]' && J(a5.lowTie) === '["nata","toma"]' && J(a5.sora) === '["sora"]' && J(a5.soraDown) === '["nata","shiori","toma"]', a5);
  check("Telegraph SINGLE (" + a5.telMove + "): target tetap sejak diumumkan, diundi ulang hanya jika KO", a5.tel.every((x) => x[0] === x[1]) && a5.telKo.every((x) => x[0] !== x[1]), [a5.tel, a5.telKo]);

  console.log("A6-A7. Data skill dan efek pengganti");
  const a7 = await ev(() => {
    const T = Tempur._test, D = AeternaData, S = D.SKILLS, out = {};
    out.desc = [S.sora_parry_skill, S.sora_guardbreak, S.sora_apex].map((s) => s.milestoneLv5.desc);
    out.left = [S.nata_u_link, S.kite_u_scan, S.kite_u_key, S.sora_razor_timing].map((s) => J2(s)).filter((s) => /breakVal|breakBonus|breakChance/.test(s)).length;
    function J2(x) { return JSON.stringify(x); }
    out.apexMile = JSON.stringify(S.sora_apex.milestoneLv5 || {}).indexOf('"BREAK"');
    __t.rng(0.5);
    // Efek batal Telegraph tetap jalan tanpa BREAK (juga saat musuh kebal Break)
    const cancel = (id, grade) => { const B = __t.start([__t.chief], ["sora"]); const e = B.enemies[0]; e.brokenCount = 2; e.telegraph = { move: { name: "x" }, turns: 1 }; T.skillGraded("sora", id, 0, grade); const r = e.telegraph === null; Tempur.stop(); return r; };
    out.cancel = [cancel("sora_dw_connect", "PERFECT"), cancel("sora_dw_storm", "PERFECT"), cancel("sora_dw_storm", "MISS")];
    // Assault II / III
    const st = (tier) => D.STANCES.ASSAULT.tiers[String(tier)];
    out.assault = [st(2).ignoreDefPct, st(2).critBreakBonus, st(3).avShiftSelfOnCritPct, st(3).critBreakBonus, st(3).ignoreFlank !== undefined];
    const crit = (tier, critOn) => {
      const B = __t.start([__t.chief], ["sora"], (B) => { const s = B.allies[0]; s.stance = "ASSAULT"; s.stanceTier = tier; s.baseCrit = critOn ? 100 : -100; });
      const s = B.allies[0]; const tok = B.ctbTokens.find((t) => t.unit === s); tok.av = 80; const a = tok.av; T.basicAttack("sora", 0);
      const d = Math.round((tok.av - a) / (10000 / T.getEffectiveStat(s, "SPD")) * 100); Tempur.stop(); return d;
    };
    out.crit = [crit(3, true), crit(3, false), crit(2, true)];
    const dmg = (tier) => { const B = __t.start([__t.chief], ["sora"], (B) => { const s = B.allies[0]; s.stance = "ASSAULT"; s.stanceTier = tier; B.enemies[0].baseDef = 400; }); const s = B.allies[0]; const r = T.computeDamage(s, B.enemies[0], { power: 5, noMiss: true }).dmg; Tempur.stop(); return r; };
    out.dmg = [dmg(1), dmg(2)];
    // Efek gear "Dmg ke Broken +15%"
    const ue = D.UNIQUE_EFFECTS.weapon.find((x) => x.id === "ue_wpn_break1"); out.ue = [ue.label, ue.mod];
    const c = Sistem.state.roster.sora, keep = c.equip.weapon;
    const gearDmg = (on) => {
      c.equip.weapon = { uid: "t_w", baseId: "t_w", slot: "weapon", subtype: "sword", zone: 1, grade: "COMMON", reinforce: 0, uniqueEffect: on ? "ue_wpn_break1" : null };
      const B = __t.start([__t.chief], ["sora"]); const s = B.allies[0], e = B.enemies[0];
      const a = T.computeDamage(s, e, { power: 5, noMiss: true }).dmg; T.forceBroken(e); const b = T.computeDamage(s, e, { power: 5, noMiss: true }).dmg; Tempur.stop(); return [a, b];
    };
    out.gear = [gearDmg(false), gearDmg(true)]; c.equip.weapon = keep;
    __t.rng(null);
    return out;
  });
  check("Teks skill: Tangkisan Balas dan Pengendali Jarak menyebut mengurangi Break (FIX-3, tanpa kode), Apex tanpa BREAK", /mengurangi Break/.test(a7.desc[0]) && /mengurangi Break/.test(a7.desc[1]) && !/BREAK/.test(a7.desc[2]) && a7.apexMile < 0, a7.desc);
  check("breakVal/breakBonus/breakChance terhapus dari Nata, Kite, Razor", a7.left === 0, a7.left);
  check("Aliran Dua Bilah Perfect tetap membatalkan Telegraph walau musuh kebal Break; tanpa Perfect tidak", J(a7.cancel) === "[true,true,false]", a7.cancel);
  check("Assault II ignoreDefPct 10; Assault III crit memajukan giliran 10%, ignoreFlank tetap", J(a7.assault) === "[10,null,-10,null,true]" && J(a7.crit) === "[-10,0,0]" && a7.dmg[1] > a7.dmg[0], a7);
  check("ue_wpn_break1: damage ke Broken x1,15, ke musuh utuh tetap", a7.ue[0] === "Dmg ke Broken +15%" && J(a7.ue[1]) === '{"dmgVsBrokenPct":15}' && a7.gear[0][0] === a7.gear[1][0] && Math.abs(a7.gear[1][1] / a7.gear[0][1] - 1.15) < 0.01, a7.gear);

  console.log("A8-A9. Data musuh, penerusan isian, party dungeon, versi save");
  const a8 = await ev(() => {
    const D = AeternaData, out = {}, A = D.MONSTER_ARCHETYPES, L = D.LABYRINTH_BOSSES, X = D.EXTRA_BOSSES;
    out.weak = [D.MONSTER_SPECIES.mon_z1_sentinel, A.arch_armored, A.arch_mech, L.boss_l30, L.boss_l70, X.eboss_l65, A.arch_colossus, X.eboss_l85].map((x) => (x.weak || []).join("+"));
    __t.rng(0.5);
    const B = __t.start([{ speciesId: "mon_z1_sentinel", tier: "MINI_BOSS", level: 9 }], ["sora"]);
    const sp = D.MONSTER_SPECIES.mon_z1_sentinel;
    out.moves = [B.enemies[0].moveIds, sp.moves.concat((sp.elite && sp.elite.addMoves) || []), B.enemies[0].tier, B.enemies[0].armorPct];
    Tempur.stop(); __t.rng(null);
    const w = Sistem.state.world; w.activeParty = ["sora"]; w.partyContext = null;
    const r = Sistem.setActiveParty(["sora"], "DUNGEON");
    out.solo = [r.ok, typeof r.message, J(w.activeParty), w.partyContext];
    const r2 = Sistem.setActiveParty(["sora", "toma"], "DUNGEON"); out.duo = [r2.ok, J(w.activeParty), w.partyContext];
    function J(x) { return JSON.stringify(x); }
    Sistem.setActiveParty(["sora"], null);
    out.version = Sistem.state.meta.version;
    const KEY = "aeterna_pwa_save_v3"; Sistem.save();
    const raw = JSON.parse(localStorage.getItem(KEY));
    out.load = ["3.8", "3.9", "3.10", "3.11", "3.12"].map((v) => { raw.meta.version = v; raw.world.coins = 777; localStorage.setItem(KEY, JSON.stringify(raw)); Sistem.load(); return Sistem.state.meta.version + "/" + Sistem.state.world.coins; });
    return out;
  });
  check("Kelemahan satu jenis (6x BLUNT, 2x PIERCE)", J(a8.weak) === J(["BLUNT", "BLUNT", "BLUNT", "BLUNT", "BLUNT", "BLUNT", "PIERCE", "PIERCE"]), a8.weak);
  check("Penjaga Batu Lonceng sebagai MINI_BOSS: jurus + elite.addMoves, zirah 20", J(a8.moves[0]) === J(a8.moves[1]) && a8.moves[2] === "MINI_BOSS" && a8.moves[3] === 20, a8.moves);
  check("setActiveParty DUNGEON tanpa companion ditolak (ok:false + pesan, party tidak berubah); dengan companion diterima", J(a8.solo) === J([false, "string", '["sora"]', null]) && J(a8.duo) === J([true, '["sora","toma"]', "DUNGEON"]), a8);
  check("meta.version 3.12; save 3.8 sampai 3.12 dimuat dengan data utuh", a8.version === "3.12" && a8.load.every((x) => x === "3.12/777"), a8);

  const a9 = await ev(async () => {
    const out = {}, wait = (f) => new Promise((ok, no) => { let n = 0; const t = setInterval(() => { if (f()) { clearInterval(t); ok(); } else if (n++ > 160) { clearInterval(t); no(new Error("lama")); } }, 50); });
    Cerita.trigger = (ev, done) => setTimeout(() => done({ played: false }), 0);
    Cerita.checkQuestTriggers = (done) => setTimeout(() => done({ played: false }), 0);
    const free = () => wait(() => { const s = Roaming.getState(); return s.active && !s.hold; });
    Sistem.recruitCompanion("toma"); Sistem.setActiveParty(["sora", "toma"], "DUNGEON");
    UI.switchScreen("ROAMING"); Roaming.start({ zone: 1, mapType: "DUNGEON_L5", floor: 5 }); await free();
    const isi = { breakGauge: 6, slotsByParty: [1, 1, 2, 2], hpMult: 3, armorPct: 45, level: 6, customName: "Raja Uji" };
    const pick = (e) => JSON.stringify(Object.keys(isi).map((k) => e[k]));
    out.want = pick(isi);
    out.boss = pick(Roaming._test.bossEncounter("obj_boss_d5", isi).enemies[0]);
    out.mini = pick(Roaming._test.miniBossEncounter(Object.assign({ id: "x", speciesId: "mon_z1_sentinel" }, isi)).enemies[0]);
    out.wave = pick(Roaming._test.waveEnemy(Object.assign({ speciesId: "mon_z1_wolf" }, isi)));
    out.plain = Object.keys(Roaming._test.bossEncounter("obj_boss_d5").enemies[0]).filter((k) => ["breakGauge", "slotsByParty", "hpMult", "armorPct"].indexOf(k) >= 0);
    // Pilih party tanpa companion lewat UI: ditolak, tetap di peta, pesan tampil
    Sistem.devSetDungeonGate(5, "OPEN");
    Sistem.setActiveParty(["sora"], null); Roaming.start({ zone: 1, mapType: "FLOOR", floor: 5 }); await free();
    const before = Roaming.getState().mapId, toasts = [], toast = UI.toast, pick0 = UI.pickParty;
    UI.toast = function (m) { toasts.push(String(m)); };
    UI.pickParty = (o, done) => done(Sistem.setActiveParty(["sora"], "DUNGEON"));
    out.used = Roaming._test.useObject("obj_dgate_5") && (await new Promise((ok) => setTimeout(ok, 400)), true);
    out.reject = { used: out.used, toasts, map: Roaming.getState().mapId === before };
    UI.toast = toast; UI.pickParty = pick0;
    return out;
  });
  check("Isian objek (level, customName, breakGauge, slotsByParty, hpMult, armorPct) diteruskan untuk bos, mini bos, dan gelombang; tanpa isian = tidak ditulis",
    [a9.boss, a9.mini, a9.wave].every((x) => x === a9.want) && !a9.plain.length, a9);
  check("Masuk Dungeon L5 tanpa companion: ditolak, tetap di peta, pesan Sistem tampil", a9.reject.map && a9.reject.toasts.some((x) => /companion/.test(x)), a9.reject);
}

async function sizes(pool) {
  console.log("Ukuran laga (" + RUNS + " laga per susunan party, kode asli)");
  const G = U.GROUPS, boss = [].concat(G.mini, G.eboss, G.labirin), r = await U.measure(pool, boss, RUNS);
  const miss = [];
  boss.forEach((g) => {
    const s = r[g.key], [lo, hi] = U.targetOf(g.foe, g.size);
    const okA = s.acts >= lo - 1 && s.acts <= hi + 1, okB = s.fb >= 33 && s.fb <= 62;
    if (!okA || !okB) miss.push(g.key);
    console.log("  " + (okA && okB ? "SASARAN MASUK   " : "SASARAN MELESET ") + U.line(s) + "  [aksi " + lo + "-" + hi + (okA ? "" : " MELESET") + ", Broken 35-60" + (okB ? "" : " MELESET") + "]");
  });
  const all = boss.map((g) => r[g.key]);
  check("Maksimal 2 Broken per laga di semua ukuran", all.every((s) => s.maxBroken <= 2), all.map((s) => s.maxBroken));
  check("Aksi musuh beruntun 4+ = 0%", all.every((s) => s.maxStreak <= 3), all.map((s) => s.maxStreak));
  // TU-4c: eboss_l5 punya jurus LOWEST_HP (tanpa pengaman beruntun), jadi di sana hanya jurus EVEN yang dibatasi.
  check("SINGLE ke anggota yang sama maksimal 2 beruntun (eboss_l5: jurus EVEN saja)", all.every((s) => (s.foe === "eboss_l5" ? s.maxSameEven : s.maxSame) <= 2), all.map((s) => [s.foe, s.maxSame, s.maxSameEven]));
  const four = all.filter((s) => s.soraShare !== null);
  check("Porsi target SINGLE ke Sora dengan 4 hidup 20-30% (" + four.map((s) => s.soraShare).join(", ") + ")", four.length >= 4 && four.every((s) => s.soraShare >= 20 && s.soraShare <= 30), four.map((s) => s.soraShare));
  const m = await U.measure(pool, G.mob, RUNS);
  const naik = G.mob.map((g) => ({ foe: g.foe, dulu: MOB_SEBELUM[g.foe], kini: m[g.key].sora }));
  console.log("  Mob dan elite, median giliran Sora (dulu > kini): " + naik.map((x) => x.foe + " " + x.dulu + ">" + x.kini).join(", "));
  check("Mob dan elite: median giliran Sora naik paling banyak 2 (FIX-5: dulu 1; laga mob sengaja lebih panjang)", naik.every((x) => x.kini - x.dulu <= 2), naik.filter((x) => x.kini - x.dulu > 2));
  return { miss, n: boss.length };
}

(async () => {
  const one = await U.openPool(1);
  await rules(one);
  const e1 = await one.errors(); await one.close();
  const pool = await U.openPool(3);
  const s = await sizes(pool);
  const e2 = await pool.errors(); await pool.close();
  check("Tanpa galat konsol, galat profil, atau laga macet", !e1.length && !e2.length, e1.concat(e2).slice(0, 5));
  const fail = results.filter((r) => !r.ok).length;
  console.log("\nHasil: " + (results.length - fail) + "/" + results.length + " lulus. Sasaran ukuran laga: " + (s.n - s.miss.length) + "/" + s.n + " masuk" + (s.miss.length ? "; meleset: " + s.miss.join(", ") : "") + ".");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
