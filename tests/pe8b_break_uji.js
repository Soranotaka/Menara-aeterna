/* Uji otomatis PE-8b (susulan): Break Gauge, slot, dan Broken sesuai P0 v3.9 Bab 10.12.
 * Sumber Break/slot (isian encounter > data bos/duelist > tabel tingkat ENEMY_CLASS_MULTS), nilai per tingkat,
 * tanpa angka Break di kode, jalur pengurang (parry penuh, serangan dasar, skill, assist, Exposed, batas per aksi),
 * Broken (bangkit, +40% selama Broken saja, telegraph, token mundur), Phase Gate tidak mengisi Break,
 * dan ukur sekali jalan: serangan boss_l10 sebelum Broken pertama.
 * Jalankan dari akar repo:  node tests/pe8b_break_uji.js
 * Butuh Playwright + Chromium. Data uji di halaman saja (dikembalikan); data resmi tidak diubah.
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
      const f = path.join(ROOT, u === "/" ? "index.html" : u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("404"); return; }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve(srv));
  });
}

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond, info });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + JSON.stringify(info)));
}

(async () => {
  const srv = await startServer();
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const consoleErrors = [];
  const bad = [];
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
  page.on("response", (r) => { if (r.status() >= 400) bad.push(r.status() + " " + r.url().replace(base, "")); });
  page.on("requestfailed", (r) => bad.push("FAILED " + r.url().replace(base, "")));

  await page.goto(base + "index.html");
  await page.waitForFunction(() => window.Sistem && window.Tempur && window.AeternaData);
  await page.click("#btn-new-standard"); // Permainan baru, Mode Standar
  await page.waitForFunction(() => window.Sistem.state && window.Sistem.state.world);

  await page.evaluate(() => {
    const realGRV = crypto.getRandomValues.bind(crypto);
    window.__brk = {
      start(enemies, party, extra) {
        const st = Sistem.state;
        if (!window.__brk.saved) window.__brk.saved = { party: st.world.activeParty.slice(), zone: st.world.zone };
        st.world.activeParty = party || ["sora"];
        const enc = Object.assign({ devTest: true, canFlee: true, zone: 1, floor: 1, enemies: enemies }, extra || {});
        Tempur.start(enc, () => {});
        Tempur._test.manual(true);
        const B = Tempur._test.B;
        B.allies.forEach((a) => { a.baseEva = 0; a.maxHp = 99999; a.hp = a.maxHp; a.fp = 20; a.stance = null; a.skills = {}; });
        B.enemies.forEach((e) => { e.baseEva = 0; });
        return B;
      },
      rng(r) {
        if (r === null || r === undefined) { crypto.getRandomValues = realGRV; return; }
        crypto.getRandomValues = (buf) => { buf[0] = Math.floor(r * 4294967295); return buf; };
      },
      // Tangkis semua ketukan serangan yang sedang berjalan (tepat sebelum detik kena).
      parryAll() {
        const T = Tempur._test, B = T.B, P = B.parry;
        if (!P) return null;
        if (!P.unparryable) {
          for (let i = 0; i < P.beats.length; i++) {
            if (!B.parry) break;
            T.stepParryTo(P.beats[i].strikeAt - 30);
            T.input();
          }
        }
        return T.finishParry();
      },
      restore() {
        const s = window.__brk.saved;
        if (s) { Sistem.state.world.activeParty = s.party; Sistem.state.world.zone = s.zone; }
        window.__brk.rng(null);
      }
    };
  });

  // ---------------------------------------------------------------- 1. Sumber Break dan slot
  console.log("1. Sumber Break dan slot");
  const src = await page.evaluate(() => {
    const D = AeternaData;
    const T = Tempur._test;
    const out = {};
    const one = (spec, extra) => {
      const B = __brk.start([spec], ["sora"], extra);
      const e = B.enemies[0];
      const r = { tier: e.tier, brk: e.maxBreak, gauge: e.breakGauge, slots: e.slots, bs: e.breakSrc, ss: e.slotSrc,
        tokens: B.ctbTokens.filter((t) => t.unit === e).length };
      Tempur.stop();
      return r;
    };
    out.mob = one({ speciesId: "mon_z1_wolf", level: 1 });
    out.mobHi = one({ speciesId: "mon_z1_wolf", level: 9 });
    out.elite = one({ speciesId: "mon_z1_wolf", tier: "ELITE", level: 3 });
    out.mini = one({ speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 5 });
    out.miniMob = one({ speciesId: "mon_z1_wolf", tier: "MINI_BOSS", level: 5 }); // spesies MOB dipasang mini bos
    out.eboss = one({ bossId: "eboss_l5", level: 5 }, { isBoss: true, canFlee: false });
    out.boss = one({ bossId: "boss_l10", level: 10 }, { isBoss: true, canFlee: false });
    out.extraHiLv = one({ speciesId: "mon_z1_wolf", tier: "EXTRA_BOSS", level: 95 }); // tanpa aturan "zona >= 9 jadi 5"
    // (1) isian encounter menang atas data bos dan tabel
    out.encOverride = one({ bossId: "boss_l10", level: 10, breakGauge: 7, slots: 4 }, { isBoss: true, canFlee: false });
    out.encMob = one({ speciesId: "mon_z1_wolf", level: 1, breakGauge: 5 });
    // (2) data bos yang masih punya angka (Zona 2) menang atas tabel
    out.bossData = one({ bossId: "boss_l20", level: 20 }, { isBoss: true, canFlee: false, zone: 2 });
    out.bossDataRaw = D.LABYRINTH_BOSSES.boss_l20.breakGauge;
    // (2) duelist: tanpa angka = tabel MINI_BOSS; dengan angka = data duelist
    const hadDuelists = Object.prototype.hasOwnProperty.call(D, "DUELISTS");
    const prev = D.DUELISTS;
    D.DUELISTS = Object.assign({}, prev || {}, {
      duel_brk_a: { id: "duel_brk_a", name: "Uji A", archetypeId: "arch_skirmisher", moves: ["mv_z1_raider_stab"] },
      duel_brk_b: { id: "duel_brk_b", name: "Uji B", archetypeId: "arch_skirmisher", moves: ["mv_z1_raider_stab"], breakGauge: 4, slots: 1 }
    });
    out.duelTable = one({ duelistId: "duel_brk_a", level: 3 });
    out.duelData = one({ duelistId: "duel_brk_b", level: 3 });
    out.duelEnc = one({ duelistId: "duel_brk_b", level: 3, breakGauge: 9 });
    if (hadDuelists) D.DUELISTS = prev; else delete D.DUELISTS;
    // breakPerZone: dibaca bila ada (Zona 2+), kosong di Zona 1
    // (zona tempur = Sistem.state.world.zone)
    const z0 = Sistem.state.world.zone;
    D.ENEMY_CLASS_MULTS.MOB.breakPerZone = 1;
    Sistem.state.world.zone = 1;
    out.perZone1 = one({ speciesId: "mon_z1_wolf", level: 1 });
    Sistem.state.world.zone = 3;
    out.perZone3 = one({ speciesId: "mon_z1_wolf", level: 1 });
    Sistem.state.world.zone = z0;
    delete D.ENEMY_CLASS_MULTS.MOB.breakPerZone;
    // Data
    const m = D.ENEMY_CLASS_MULTS;
    out.table = ["MOB", "ELITE", "MINI_BOSS", "EXTRA_BOSS", "LABYRINTH_BOSS"].map((k) => [k, m[k].breakGauge, m[k].slots, m[k].breakPerZone]);
    out.noTierDefaults = !Object.prototype.hasOwnProperty.call(D, "ENEMY_TIER_DEFAULTS");
    out.l10HasBreak = Object.prototype.hasOwnProperty.call(D.LABYRINTH_BOSSES.boss_l10, "breakGauge");
    out.l5HasBreak = Object.prototype.hasOwnProperty.call(D.EXTRA_BOSSES.eboss_l5, "breakGauge");
    out.rules = JSON.stringify(D.BREAK_RULES);
    out.breakOnFull = D.PARRY_CONFIG.breakOnFull;
    // helper data_master ikut tabel
    out.helperBoss = D.helpers.buildEnemyInstance({ bossId: "boss_l10" }).breakGauge;
    out.helperE90 = D.helpers.buildEnemyInstance({ classKey: "EXTRA_BOSS", level: 95 }).breakGauge;
    return out;
  });
  const eq = (r, brk, slots) => r.brk === brk && r.gauge === brk && r.slots === slots && r.tokens === slots;
  check("Tabel tingkat Zona 1 di ENEMY_CLASS_MULTS: MOB 2/1, ELITE 3/1, MINI_BOSS 6/2, EXTRA_BOSS 8/2, LABYRINTH_BOSS 10/2, breakPerZone kosong",
    JSON.stringify(src.table) === JSON.stringify([["MOB", 2, 1, null], ["ELITE", 3, 1, null], ["MINI_BOSS", 6, 2, null], ["EXTRA_BOSS", 8, 2, null], ["LABYRINTH_BOSS", 10, 2, null]]), src.table);
  check("Satu sumber: tidak ada ENEMY_TIER_DEFAULTS terpisah", src.noTierDefaults);
  check("Angka Break lama dihapus dari boss_l10 dan eboss_l5", !src.l10HasBreak && !src.l5HasBreak, src);
  check("MOB 2/1 (Lv 1 dan Lv 9 sama, tidak bergantung level)", eq(src.mob, 2, 1) && eq(src.mobHi, 2, 1) && src.mob.bs === "TIER", [src.mob, src.mobHi]);
  check("ELITE 3/1", eq(src.elite, 3, 1), src.elite);
  check("MINI_BOSS 6/2 (spesies mini bos dan spesies MOB yang dipasang mini bos)", eq(src.mini, 6, 2) && eq(src.miniMob, 6, 2), [src.mini, src.miniMob]);
  // AR-3a: slot eboss_l5 dan boss_l10 = 3 dari data bos (ss DEF); Break tetap dari tabel tingkat.
  check("eboss_l5 = EXTRA_BOSS Break 8 dari tabel, slot 3 dari data bos (AR-3a)", eq(src.eboss, 8, 3) && src.eboss.bs === "TIER" && src.eboss.ss === "DEF", src.eboss);
  check("boss_l10 = LABYRINTH_BOSS Break 10 dari tabel, slot 3 dari data bos (AR-3a)", eq(src.boss, 10, 3) && src.boss.bs === "TIER" && src.boss.ss === "DEF", src.boss);
  check("EXTRA_BOSS Lv 95 tetap 8 (aturan 'zona >= 9 jadi 5' dihapus)", src.extraHiLv.brk === 8, src.extraHiLv);
  check("Urutan (1): isian encounter breakGauge/slots menang atas data bos (slot 4 vs data 3, AR-3a)", eq(src.encOverride, 7, 4) && src.encOverride.bs === "ENCOUNTER" && src.encOverride.ss === "ENCOUNTER", src.encOverride);
  check("Urutan (1): isian encounter menang atas tabel", src.encMob.brk === 5 && src.encMob.bs === "ENCOUNTER", src.encMob);
  check("Urutan (2): data bos (boss_l20) menang atas tabel", src.bossData.brk === src.bossDataRaw && src.bossData.bs === "DEF", src.bossData);
  check("Duelist tanpa angka = tabel MINI_BOSS 6/2", eq(src.duelTable, 6, 2) && src.duelTable.tier === "MINI_BOSS", src.duelTable);
  check("Duelist dengan angka = data duelist; isian encounter tetap menang", eq(src.duelData, 4, 1) && src.duelData.bs === "DEF" && src.duelEnc.brk === 9, [src.duelData, src.duelEnc]);
  check("breakPerZone dibaca bila diisi (Zona 3 = +2), Zona 1 tanpa tambahan", src.perZone1.brk === 2 && src.perZone3.brk === 4, [src.perZone1, src.perZone3]);
  check("BREAK_RULES di data; PARRY_CONFIG.breakOnFull = 1", src.rules === '{"maxPerAction":3,"weakBonus":1,"exposedBonus":1,"basicAttackPerfect":1}' && src.breakOnFull === 1, src);
  check("Helper data_master.buildEnemyInstance ikut tabel (boss_l10 10, EXTRA_BOSS Lv95 8)", src.helperBoss === 10 && src.helperE90 === 8, src);

  // Sumber kode: tidak ada angka Break tertulis
  const code = fs.readFileSync(path.join(ROOT, "js", "tempur.js"), "utf8");
  const dm = fs.readFileSync(path.join(ROOT, "js", "data_master.js"), "utf8");
  const noFallback = code.replace(/const FALLBACK_[A-Z_]+ = \{[\s\S]*?\n {2}\};\n/g, "");
  const literalBreakField = noFallback.match(/breakGauge\s*:\s*\d|maxBreak\s*[:=]\s*\d|slots\s*:\s*\d/g) || [];
  const zoneRule = /Z\s*>=\s*9\s*\?\s*5|zone\s*>=\s*9\s*\?\s*5/.test(code) || /zone\s*>=\s*9\s*\?\s*5/.test(dm);
  const callLines = code.split("\n").filter((l) => /applyBreakDamage\(\s*[^,()]+,\s*\d+\s*[,)]/.test(l) && !/function applyBreakDamage/.test(l));
  const unflagged = callLines.filter((l) => !/PE-8b-2/.test(l));
  check("Tidak ada angka Break/slot tertulis di kode tempur (di luar data cadangan)", literalBreakField.length === 0, literalBreakField);
  check("Aturan 'EXTRA_BOSS zona >= 9 jadi 5' tidak ada lagi (tempur.js dan helper data)", !zoneRule);
  check("Pengurang Break berangka di kode hanya efek lama bertanda PE-8b-2", unflagged.length === 0, unflagged);

  // ---------------------------------------------------------------- 2. Pengurang Break
  console.log("2. Pengurang Break");
  const red = await page.evaluate(() => {
    const T = Tempur._test;
    const D = AeternaData;
    const out = {};
    __brk.rng(0.99); // tanpa crit / luput
    const boss = (extra) => __brk.start([{ bossId: "boss_l10", level: 10 }], ["sora"], Object.assign({ isBoss: true, canFlee: false }, extra || {}));
    const drop = (B, fn, i) => { const e = B.enemies[i || 0]; const b0 = e.breakGauge; fn(); return b0 - e.breakGauge; };

    // Serangan dasar: tanpa QTE = 0 (juga ke kelemahan)
    let B = boss();
    out.basic = drop(B, () => T.basicAttack("sora", 0));
    out.basicWeak = B.enemies[0].weak.indexOf(B.allies[0].dmgType) >= 0;
    out.basicGrades = { perfect: T.getBasicAttackBreak("PERFECT", false), good: T.getBasicAttackBreak("GOOD", false),
      miss: T.getBasicAttackBreak("MISS", false), auto: T.getBasicAttackBreak("PERFECT", true), none: T.getBasicAttackBreak(null, false) };
    Tempur.stop();

    // Skill BREAK ke kelemahan (sora_heavy SLASH vs boss_l10 lemah SLASH)
    const skill = (grade, bossSpec, skillId) => {
      const BB = __brk.start([bossSpec || { bossId: "boss_l10", level: 10 }], ["sora"], { isBoss: true, canFlee: false });
      const e = BB.enemies[0];
      const hp0 = e.hp;
      const d = drop(BB, () => T.skillGraded("sora", skillId || "sora_heavy", 0, grade));
      const r = { d: d, dmg: hp0 - e.hp, weak: e.weak.slice(), resist: e.resist.slice() };
      Tempur.stop();
      return r;
    };
    out.heavyPerfect = skill("PERFECT");
    out.heavyGood = skill("GOOD");
    out.heavyMiss = skill("MISS");
    out.heavyAuto = skill("AUTO");
    // Tanpa kelemahan: eboss_l15 (lemah BLUNT) dengan skill SLASH
    out.heavyNoWeak = skill("GOOD", { bossId: "eboss_l15", level: 15 });
    // resist tidak mengubah Break: sora_guardbreak (BLUNT, BREAK 2) ke boss_l10 (resist BLUNT) vs ke eboss_l15 (netral BLUNT? lemah BLUNT)
    out.gbResist = skill("GOOD", null, "sora_guardbreak");
    // Pembanding damage tanpa resist (sama level, tier, rng) untuk memastikan resist memang mengurangi damage saja
    const D0 = D.LABYRINTH_BOSSES.boss_l10.resist;
    D.LABYRINTH_BOSSES.boss_l10.resist = [];
    out.gbNeutral = skill("GOOD", null, "sora_guardbreak");
    D.LABYRINTH_BOSSES.boss_l10.resist = D0;

    // Exposed (+1 pada aksi yang mengurangi Break; tidak pada aksi yang tidak mengurangi)
    B = boss();
    B.enemies[0].exposedTurns = 2;
    out.exposedBasic = drop(B, () => T.basicAttack("sora", 0));
    out.exposedSkillGood = drop(B, () => T.skillGraded("sora", "sora_heavy", 0, "GOOD"));
    Tempur.stop();
    B = boss();
    B.enemies[0].buffs.push({ stat: "EXPOSED", pct: 0, turns: 3, tag: "uji" }); // debuff EXPOSED dari data skill
    out.exposedDebuffPerfect = drop(B, () => T.skillGraded("sora", "sora_heavy", 0, "PERFECT")); // 1+1+1+1 -> batas 3
    Tempur.stop();

    // Batas -3 per aksi: sora_dw_storm BREAK 3 (+perfect 1) ke kelemahan = 5 -> 3
    out.capStorm = skill("PERFECT", null, "sora_dw_storm");

    // Parry penuh: -breakOnFull, serangan balik tidak mengurangi Break, tanpa bonus kelemahan
    B = boss();
    let e = B.enemies[0];
    let b0 = e.breakGauge, hp0 = e.hp;
    let P = T.attack(0, "mv_boss_l10_rend", "sora");
    let done = __brk.parryAll();
    out.fullParry = { full: done.fullParry, d: b0 - e.breakGauge, riposteDmg: done.riposte ? done.riposte.dmg : 0, hpDrop: hp0 - e.hp,
      weakToRiposte: e.weak.indexOf(B.allies[0].dmgType) >= 0 };
    // Parry penuh + Exposed = -2
    e.exposedTurns = 2; b0 = e.breakGauge;
    T.attack(0, "mv_boss_l10_rend", "sora"); done = __brk.parryAll();
    out.fullParryExposed = { full: done.fullParry, d: b0 - e.breakGauge };
    e.exposedTurns = 0;
    // Parry tidak penuh: 0
    b0 = e.breakGauge;
    P = T.attack(0, "mv_boss_l10_rend", "sora");
    T.stepParryTo(P.beats[0].strikeAt - 30); T.input(); done = T.finishParry();
    out.partialParry = { full: done.fullParry, d: b0 - e.breakGauge };
    Tempur.stop();
    // Serangan balik saja (breakOnFull 0 sementara): Break tetap, damage serangan balik masuk
    const cfg = D.PARRY_CONFIG; const keep = cfg.breakOnFull;
    cfg.breakOnFull = 0;
    B = boss(); e = B.enemies[0]; b0 = e.breakGauge; hp0 = e.hp;
    T.attack(0, "mv_boss_l10_rend", "sora"); done = __brk.parryAll();
    out.riposteOnly = { full: done.fullParry, d: b0 - e.breakGauge, dmg: hp0 - e.hp };
    cfg.breakOnFull = keep;
    Tempur.stop();

    // Assist: -1 ke semua musuh, tanpa bonus kelemahan (elite serigala lemah SLASH, assist SLASH)
    B = __brk.start([{ speciesId: "mon_z1_wolf", tier: "ELITE", level: 3 }, { speciesId: "mon_z1_wolf", tier: "ELITE", level: 3 }], ["sora"],
      { supportGauge: true, assists: ["assist_squad"] });
    B.supportGauge = 100;
    const g0 = B.enemies.map((x) => x.breakGauge);
    T.assist("assist_squad");
    out.assist = { d: B.enemies.map((x, i) => g0[i] - x.breakGauge), weak: B.enemies[0].weak.slice() };
    Tempur.stop();
    __brk.rng(null);
    return out;
  });
  check("Serangan dasar tanpa QTE: Break 0 (juga ke kelemahan)", red.basic === 0 && red.basicWeak, red);
  check("Aturan serangan dasar: Perfect 1, Good 0, Meleset 0, autoTiming 0",
    red.basicGrades.perfect === 1 && red.basicGrades.good === 0 && red.basicGrades.miss === 0 && red.basicGrades.auto === 0 && red.basicGrades.none === 0, red.basicGrades);
  check("Tebasan Pembelah Perfect ke boss_l10 (lemah SLASH) = 1 + 1 + 1 = -3", red.heavyPerfect.d === 3, red.heavyPerfect);
  check("Tebasan Pembelah Good / Meleset / autoTiming ke kelemahan = -2", red.heavyGood.d === 2 && red.heavyMiss.d === 2 && red.heavyAuto.d === 2, [red.heavyGood, red.heavyMiss, red.heavyAuto]);
  check("Skill tanpa kelemahan (SLASH ke eboss_l15) = -1", red.heavyNoWeak.d === 1 && red.heavyNoWeak.weak.indexOf("SLASH") < 0, red.heavyNoWeak);
  check("resist tidak mengubah Break (BLUNT ke boss_l10 resist BLUNT = -2), hanya damage", red.gbResist.d === 2 && red.gbNeutral.d === 2 &&
    red.gbResist.resist.indexOf("BLUNT") >= 0 && red.gbResist.dmg < red.gbNeutral.dmg, [red.gbResist, red.gbNeutral]);
  check("Exposed tidak memberi Break pada serangan dasar (aksi tanpa pengurang)", red.exposedBasic === 0, red.exposedBasic);
  check("Exposed +1 pada skill (Good ke kelemahan = 1 + 1 + 1 = -3)", red.exposedSkillGood === 3, red.exposedSkillGood);
  check("Batas -3 per aksi: debuff EXPOSED + Perfect + kelemahan (4) -> 3", red.exposedDebuffPerfect === 3, red.exposedDebuffPerfect);
  check("Batas -3 per aksi: BREAK 3 + perfect 1 + kelemahan (5) -> 3", red.capStorm.d === 3, red.capStorm);
  check("Parry penuh = -breakOnFull (1), tanpa bonus kelemahan", red.fullParry.full && red.fullParry.d === 1 && red.fullParry.weakToRiposte, red.fullParry);
  check("Parry penuh + Exposed = -2", red.fullParryExposed.full && red.fullParryExposed.d === 2, red.fullParryExposed);
  check("Parry tidak penuh = 0", red.partialParry.full === false && red.partialParry.d === 0, red.partialParry);
  check("Serangan balik tidak mengurangi Break (breakOnFull 0: Break tetap, damage masuk)", red.riposteOnly.full && red.riposteOnly.d === 0 && red.riposteOnly.dmg > 0, red.riposteOnly);
  check("Assist -1 ke semua musuh, tanpa bonus kelemahan", JSON.stringify(red.assist.d) === "[1,1]" && red.assist.weak.indexOf("SLASH") >= 0, red.assist);

  // ---------------------------------------------------------------- 3. Broken dan Phase Gate
  console.log("3. Broken dan Phase Gate");
  const brk = await page.evaluate(() => {
    const T = Tempur._test;
    const out = {};
    __brk.rng(0.5);
    let B = __brk.start([{ bossId: "boss_l10", level: 10 }], ["sora"], { isBoss: true, canFlee: false });
    const e = B.enemies[0];
    const sora = B.allies[0];
    // Damage dasar (belum Broken)
    let hp0 = e.hp; T.basicAttack("sora", 0); const dmgNormal = hp0 - e.hp;
    // Telegraph palsu untuk melihat pembatalan
    e.telegraph = { moveId: "uji", turns: 1 };
    const av0 = B.ctbTokens.filter((t) => t.unit === e).map((t) => t.av);
    e.breakGauge = 1;
    T.applyBreakDamage(e, 1);
    const av1 = B.ctbTokens.filter((t) => t.unit === e).map((t) => t.av);
    out.broken = { broken: e.broken, gauge: e.breakGauge, telegraph: e.telegraph, tokens: av0.length,
      shifted: av1.every((v, i) => Math.abs((v - av0[i]) - (10000 / Math.max(10, e.baseSpd)) * 0.30) < 1) };
    // Break tambahan selama Broken diabaikan
    out.extraIgnored = T.applyBreakDamage(e, 2) === 0 && e.breakGauge === 0;
    hp0 = e.hp; T.basicAttack("sora", 0); const dmgBroken = hp0 - e.hp;
    out.ratio = dmgBroken / dmgNormal;
    // Phase Gate saat Broken: Broken tidak batal, Break tidak terisi, slot tidak bertambah
    const tok0 = B.ctbTokens.filter((t) => t.unit === e).length;
    T.damage(e, e.hp - Math.floor(e.maxHp * 0.5) + 5);
    out.gateWhileBroken = { phases: e.phaseTriggered.slice(), broken: e.broken, gauge: e.breakGauge,
      tokens: B.ctbTokens.filter((t) => t.unit === e).length, tok0: tok0 };
    // Bangkit: giliran berikutnya musuh dipakai untuk bangkit (tanpa serangan), Break penuh lagi
    let bossTurns = 0, attacksWhileBroken = 0, guard = 0;
    while (e.broken && guard++ < 40 && B.phase !== "ENDED") {
      T.nextTurn();
      if (B.parry) { if (B.activeUnit === e) attacksWhileBroken++; __brk.parryAll(); continue; }
      if (B.activeUnit === e) bossTurns++;
      if (B.phase === "PLAYER_INPUT") T.basicAttack("sora", 0);
    }
    out.recover = { broken: e.broken, gauge: e.breakGauge, max: e.maxBreak, bossTurns: bossTurns, attacksWhileBroken: attacksWhileBroken };
    hp0 = e.hp; T.basicAttack("sora", 0); const dmgAfter = hp0 - e.hp;
    out.ratioAfter = dmgAfter / dmgNormal;
    Tempur.stop();

    // Phase Gate tidak mengisi Break (tidak Broken)
    B = __brk.start([{ bossId: "boss_l10", level: 10 }], ["sora"], { isBoss: true, canFlee: false });
    const b = B.enemies[0];
    b.breakGauge = 4;
    const tk0 = B.ctbTokens.filter((t) => t.unit === b).length;
    T.damage(b, b.hp - Math.floor(b.maxHp * 0.5) + 5);
    out.gate = { phases: b.phaseTriggered.slice(), gauge: b.breakGauge, tokens: B.ctbTokens.filter((t) => t.unit === b).length, tk0: tk0 };
    Tempur.stop();
    __brk.rng(null);
    return out;
  });
  check("Break 0 = Broken: telegraph batal, semua token (3 slot, AR-3a) mundur 30%", brk.broken.broken && brk.broken.gauge === 0 && brk.broken.telegraph === null && brk.broken.tokens === 3 && brk.broken.shifted, brk.broken);
  check("Tambahan Break selama Broken diabaikan", brk.extraIgnored);
  check("Damage ke musuh Broken +40%", Math.abs(brk.ratio - 1.4) < 0.03, brk.ratio);
  check("Phase Gate tidak membatalkan Broken dan tidak mengisi Break; slot tetap", brk.gateWhileBroken.phases.length === 1 && brk.gateWhileBroken.broken && brk.gateWhileBroken.gauge === 0 &&
    brk.gateWhileBroken.tokens === brk.gateWhileBroken.tok0, brk.gateWhileBroken);
  check("Bangkit di giliran berikutnya musuh (tanpa serangan), Break penuh lagi (10)", !brk.recover.broken && brk.recover.gauge === 10 && brk.recover.max === 10 &&
    brk.recover.bossTurns === 1 && brk.recover.attacksWhileBroken === 0, brk.recover);
  check("Bonus +40% berakhir saat bangkit", Math.abs(brk.ratioAfter - 1) < 0.03, brk.ratioAfter);
  check("Phase Gate (tanpa Broken) tidak mengisi Break dan tidak menambah slot", brk.gate.phases.length === 1 && brk.gate.gauge === 4 && brk.gate.tokens === brk.gate.tk0 && brk.gate.tk0 === 3, brk.gate); // AR-3a: boss_l10 3 slot

  // ---------------------------------------------------------------- 4. Ukur: serangan boss_l10 sebelum Broken pertama
  console.log("4. Ukur boss_l10 (sekali jalan per mutu QTE)");
  const measure = await page.evaluate(() => {
    const T = Tempur._test;
    const run = (grade) => {
      const B = __brk.start([{ bossId: "boss_l10", level: 10 }], ["sora"], { isBoss: true, canFlee: false });
      const e = B.enemies[0];
      const sora = B.allies[0];
      sora.fp = 0; // mulai dari nol FP: skill bila FP cukup, selain itu serangan dasar
      const cost = AeternaData.SKILLS.sora_heavy.fpCost;
      let bossAttacks = 0, bossTurns = 0, skills = 0, basics = 0, fullParries = 0, guard = 0;
      while (!e.broken && guard++ < 200 && B.phase !== "ENDED") {
        T.nextTurn();
        if (B.activeUnit === e) bossTurns++;
        if (B.parry) {
          bossAttacks++;
          const done = __brk.parryAll();
          if (done && done.fullParry) fullParries++;
          continue;
        }
        if (B.phase === "PLAYER_INPUT" && B.activeUnit === sora) {
          if (sora.fp >= cost) { sora.fp -= cost; T.skillGraded("sora", "sora_heavy", 0, grade); skills++; }
          else { T.basicAttack("sora", 0); basics++; }
        }
      }
      const r = { grade: grade, broken: e.broken, bossAttacks: bossAttacks, bossTurns: bossTurns, fullParries: fullParries, soraSkills: skills, soraBasics: basics, maxBreak: e.maxBreak };
      Tempur.stop();
      return r;
    };
    return [run("PERFECT"), run("GOOD")];
  });
  measure.forEach((m) => console.log("  UKUR QTE " + m.grade + ": " + JSON.stringify(m)));
  check("Ukur selesai: boss_l10 mencapai Broken", measure.every((m) => m.broken), measure);

  // ---------------------------------------------------------------- 5. Konsol dan 404
  console.log("5. Konsol dan 404");
  await page.evaluate(() => {
    __brk.start([{ bossId: "boss_l10", level: 10 }], ["sora"], { isBoss: true, canFlee: false });
    Tempur._test.manual(false); Tempur._test.nextTurn();
  });
  await page.waitForTimeout(2500);
  await page.evaluate(() => { Tempur.stop(); __brk.restore(); });
  const unexpected = bad.filter((u) => !/assets\/(sfx|bgm)\//.test(u));
  const audio = Array.from(new Set(bad.filter((u) => /assets\/(sfx|bgm)\//.test(u)).map((u) => u.replace(/^\d+ /, ""))));
  check("Tidak ada galat konsol / pageerror", consoleErrors.length === 0, consoleErrors);
  check("Tidak ada 404 di luar audio (assets/sfx, assets/bgm belum ada di repo)", unexpected.length === 0, unexpected);
  console.log("  404 audio (berkas audio belum ada di repo):", audio.join(", "));

  await browser.close();
  srv.close();
  const failed = results.filter((r) => !r.ok);
  console.log("\nHasil: " + (results.length - failed.length) + "/" + results.length + " lulus.");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
