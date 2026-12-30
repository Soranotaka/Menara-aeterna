/* Uji otomatis PE-8b-3: efek skill resmi N18 (P0 v3.9) dan perbaikan kecil.
 *  1. Bonus damage bersyarat (HP penuh, Boss/Unique, Exposed/DoT, ON_BROKEN_TARGET, ON_HIT)
 *  2. Skala MIGHT_AGI (stat lebih tinggi)
 *  3. autoFullParryCharges untuk selain Shiori
 *  4. CLEANSE dengan dan tanpa types
 *  5. Revive / deathSave (aoi_u_key): Mode STANDARD vs IRONMAN, dicek sebelum HP 0
 *  6. stimCost, oncePerBattle
 *  7. Status EXPOSED (tampilan, Break +1, CRIT%, durasi)
 *  8. Nilai pasif dari SKILLS, menu tempur (KEYSTONE ber-FP tampil, PASSIVE tidak)
 *  9. Shift HP_BELOW boss_l10 tepat di gerbang fase; gerbang tidak mengisi Break
 * 10. Sisa istilah Good Guard (sistem.js)
 * 11. Ukur sekali jalan: serangan boss_l10 dan eboss_l5 sebelum Broken pertama
 * 12. Konsol dan 404
 * Jalankan dari akar repo:  node tests/pe8b3_uji.js
 * Butuh Playwright + Chromium. Data uji hanya di memori halaman (dikembalikan); data resmi tidak diubah.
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
const near = (a, b, eps) => Math.abs(a - b) <= (eps || 1e-9);

// Potret Aoi, Kite, dan Akane memang belum ada: ketiganya tidak bisa bergabung di Zona 1; kotak wajah memakai huruf pertama.
const POTRET_NANTI = /assets\/portraits\/(aoi|kite|akane)_normal\.webp$/;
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
  await page.click("#btn-new-game"); await page.click('#new-tutorial [data-tutorial="OFF"]'); await page.click("#btn-new-standard"); // Permainan baru, Mode Standar
  await page.waitForFunction(() => window.Sistem.state && window.Sistem.state.world);

  const tempurSrc = fs.readFileSync(path.join(ROOT, "js", "tempur.js"), "utf8");
  const sistemSrc = fs.readFileSync(path.join(ROOT, "js", "sistem.js"), "utf8");

  await page.evaluate(() => {
    const realGRV = crypto.getRandomValues.bind(crypto);
    window.__u = {
      payload: null,
      // Mulai tempur uji (devTest) dengan jam manual. rosterSkills: { charId: { skillId: lv } } dipasang ke
      // roster sebelum unit dibangun (pasif dari SKILLS), dikembalikan oleh restore. keep: unit tidak dikosongkan.
      start(enemies, party, extra, prep, opts) {
        opts = opts || {};
        const st = Sistem.state;
        if (!window.__u.saved) {
          window.__u.saved = { party: st.world.activeParty.slice(), zone: st.world.zone, mode: st.meta.mode, auto: st.meta.autoTiming,
            flags: Object.assign({}, st.flags), roster: {} };
        }
        const rs = opts.rosterSkills || {};
        Object.keys(rs).forEach((id) => {
          if (!(id in window.__u.saved.roster)) window.__u.saved.roster[id] = { skills: st.roster[id].skills, leftHand: st.roster[id].leftHand, stats: st.roster[id].stats };
          st.roster[id].skills = Object.assign({}, rs[id]);
        });
        if (opts.leftHand) Object.keys(opts.leftHand).forEach((id) => {
          if (!(id in window.__u.saved.roster)) window.__u.saved.roster[id] = { skills: st.roster[id].skills, leftHand: st.roster[id].leftHand, stats: st.roster[id].stats };
          st.roster[id].leftHand = opts.leftHand[id];
        });
        st.world.activeParty = party || ["sora"];
        const enc = Object.assign({ devTest: true, canFlee: true, zone: 1, floor: 1, enemies: enemies }, extra || {});
        window.__u.payload = null;
        Tempur.start(enc, (p) => { window.__u.payload = p; });
        Tempur._test.manual(true);
        const B = Tempur._test.B;
        if (!opts.keep) {
          B.allies.forEach((a) => { a.baseEva = 0; a.maxHp = 99999; a.hp = a.maxHp; a.fp = 0; a.maxFp = 99; a.stance = null; a.skills = {}; a.leftHand = "FREE_HAND"; });
        }
        B.enemies.forEach((e) => { e.baseEva = 0; });
        B.dmgLog.length = 0;
        if (prep) prep(B);
        return B;
      },
      rng(r) {
        if (r === null || r === undefined) { crypto.getRandomValues = realGRV; return; }
        crypto.getRandomValues = (buf) => { buf[0] = Math.floor(r * 4294967295); return buf; };
      },
      parry(mask) {
        const T = Tempur._test, B = T.B, P = B.parry;
        if (!P) return null;
        if (!P.unparryable) {
          for (let i = 0; i < P.beats.length; i++) {
            if (!B.parry) break;
            T.stepParryTo(P.beats[i].start + 1);
            if (!mask || mask[i]) { T.stepParryTo(P.beats[i].strikeAt - 30); T.input(); }
          }
        }
        return T.finishParry();
      },
      move(n, extra) {
        const beats = [];
        for (let i = 0; i < n; i++) beats.push({ tempo: "NORMAL" });
        return Object.assign({ name: "Uji", target: "SINGLE", power: 1, dmgType: "BLUNT", beats: beats }, extra || {});
      },
      ally(id) { return Tempur._test.B.allies.find((a) => a.id === id); },
      restore() {
        const s = window.__u.saved;
        if (s) {
          const st = Sistem.state;
          st.world.activeParty = s.party; st.world.zone = s.zone; st.meta.mode = s.mode; st.meta.autoTiming = s.auto; st.flags = s.flags;
          Object.keys(s.roster).forEach((id) => { st.roster[id].skills = s.roster[id].skills; st.roster[id].leftHand = s.roster[id].leftHand; st.roster[id].stats = s.roster[id].stats; });
          window.__u.saved = null;
        }
        window.__u.rng(null);
      }
    };
  });

  // ---------------------------------------------------------------- 0. Inventaris data
  console.log("0. Inventaris efek SKILLS");
  const inv = await page.evaluate(() => {
    const S = AeternaData.SKILLS;
    const tags = {};
    const add = (e) => { if (e && e.tag) tags[e.tag] = (tags[e.tag] || 0) + 1; };
    Object.keys(S).forEach((id) => {
      const s = S[id];
      (s.effects || []).forEach(add);
      if (s.milestoneLv5) (s.milestoneLv5.extraEffects || []).forEach(add);
      if (s.qte) (s.qte.perfectBonus || []).forEach(add);
    });
    return { tags, prims: AeternaData.EFFECT_PRIMITIVES, kiteScan: S.kite_u_scan.effects[0], aoiKey: S.aoi_u_key.effects[0], triage: S.aoi_u_triage.effects[1] };
  });
  check("Semua tag efek SKILLS termasuk EFFECT_PRIMITIVES", Object.keys(inv.tags).every((t) => inv.prims.indexOf(t) >= 0), inv.tags);
  check("Data efek yang diuji ada: EXPOSED (critBonusPct/turns; tanpa breakBonus sejak PE-10a), reviveStandardPct/ironmanDeathSavePct, CLEANSE.types",
    inv.kiteScan.stat === "EXPOSED" && inv.kiteScan.breakBonus === undefined && inv.kiteScan.critBonusPct === 20 && inv.kiteScan.turns === 3 &&
    inv.aoiKey.reviveStandardPct === 40 && inv.aoiKey.ironmanDeathSavePct === 25 && JSON.stringify(inv.triage.types) === '["BLEED","POISON"]', inv);

  // ---------------------------------------------------------------- 1. Bonus damage bersyarat
  console.log("1. Bonus damage bersyarat");
  const bonus = await page.evaluate(() => {
    const T = Tempur._test;
    const out = {};
    __u.rng(0.5);
    const mob = [{ archetypeId: "arch_beast", level: 5 }];
    const hit = (enemies, party, actor, skillId, lv, grade, prep) => {
      const B = __u.start(enemies, party, {}, (B) => {
        const a = __u.ally(actor); a.skills = {}; a.skills[skillId] = lv;
        B.enemies.forEach((e) => { e.maxHp = 999999; e.hp = e.maxHp; e.maxBreak = 99; e.breakGauge = 99; });
        if (prep) prep(B);
      });
      T.skillGraded(actor, skillId, 0, grade || "MISS");
      const r = B.dmgLog.slice();
      Tempur.stop();
      return r;
    };
    // Tarik Bilah Iai (bonusVsHighHpPct 25): HP penuh vs tidak; Lv 1 dan Lv 3
    out.iai = [1, 3].map((lv) => ({
      lv,
      full: hit(mob, ["sora", "toma"], "toma", "toma_iai", lv)[0],
      hurt: hit(mob, ["sora", "toma"], "toma", "toma_iai", lv, "MISS", (B) => { B.enemies[0].hp -= 1; })[0]
    }));
    // ON_HIT ignoreDefPct 30 (perfectBonus Iai): PERFECT / GOOD > 1,30 / 1,15
    out.iaiPerfect = hit(mob, ["sora", "toma"], "toma", "toma_iai", 1, "PERFECT")[0];
    out.iaiGood = hit(mob, ["sora", "toma"], "toma", "toma_iai", 1, "GOOD")[0];
    // Keystone Toma (bonusVsBossOrUniquePct 30): MOB / MINI_BOSS / LABYRINTH_BOSS / EXTRA_BOSS / Unique
    out.boss = {
      mob: hit(mob, ["sora", "toma"], "toma", "toma_u_key", 1)[0].bonusPct,
      elite: hit([{ archetypeId: "arch_beast", level: 5, tier: "ELITE" }], ["sora", "toma"], "toma", "toma_u_key", 1)[0].bonusPct,
      mini: hit([{ archetypeId: "arch_beast", level: 5, tier: "MINI_BOSS" }], ["sora", "toma"], "toma", "toma_u_key", 1)[0].bonusPct,
      lab: hit([{ bossId: "boss_l10", level: 10 }], ["sora", "toma"], "toma", "toma_u_key", 1)[0].bonusPct,
      extra: hit([{ bossId: "eboss_l5", level: 5 }], ["sora", "toma"], "toma", "toma_u_key", 1)[0].bonusPct,
      unique: hit([{ archetypeId: "arch_beast", level: 5, unique: true }], ["sora", "toma"], "toma", "toma_u_key", 1)[0].bonusPct,
      uniqueTag: hit([{ archetypeId: "arch_beast", level: 5, special: "MIMIC_COPY" }], ["sora", "toma"], "toma", "toma_u_key", 1)[0].bonusPct
    };
    // Tusukan Celah (bonusVsExposedOrDotPct 35): biasa / Exposed / POISON / BLEED / BLIND (bukan DoT)
    const exp = (prep) => hit(mob, ["sora", "kite"], "kite", "kite_u_exploit", 2, "MISS", prep)[0].bonusPct;
    out.exploit = {
      plain: exp(),
      exposed: exp((B) => { B.enemies[0].buffs.push({ stat: "EXPOSED", pct: 0, turns: 2, tag: "exposed", critBonusPct: 20 }); }),
      poison: exp((B) => { B.enemies[0].ailments.push({ type: "POISON", turns: 2 }); }),
      bleed: exp((B) => { B.enemies[0].ailments.push({ type: "BLEED", turns: 2 }); }),
      blind: exp((B) => { B.enemies[0].ailments.push({ type: "BLIND", turns: 2 }); })
    };
    // Teknik Puncak Pedang Lv5 (PASSIVE_HOOK ON_BROKEN_TARGET 25): Broken vs tidak; Lv4 tanpa hook
    const brk = (B) => { const e = B.enemies[0]; e.broken = true; e.brokenTurns = 1; };
    out.apex = {
      lv5Broken: hit(mob, ["sora"], "sora", "sora_apex", 5, "MISS", brk)[0].bonusPct,
      lv5Plain: hit(mob, ["sora"], "sora", "sora_apex", 5)[0].bonusPct,
      lv4Broken: hit(mob, ["sora"], "sora", "sora_apex", 4, "MISS", brk)[0].bonusPct
    };
    __u.rng(null);
    return out;
  });
  check("Iai: HP penuh +25% (Lv1 & Lv3), HP tidak penuh 0%; damage x1,25",
    bonus.iai.every((r) => r.full.bonusPct === 25 && r.hurt.bonusPct === 0 && near(r.full.dmg / r.hurt.dmg, 1.25, 0.03)), bonus.iai);
  check("Iai Lv3 lebih kuat dari Lv1 (power per level) dengan bonus yang sama", bonus.iai[1].full.dmg > bonus.iai[0].full.dmg, bonus.iai);
  check("Iai PERFECT: ON_HIT ignoreDefPct 30 dari perfectBonus berlaku untuk hit yang sama (rasio > 1,30/1,15)",
    bonus.iaiPerfect.dmg / bonus.iaiGood.dmg > 1.30 / 1.15 + 0.005, { p: bonus.iaiPerfect, g: bonus.iaiGood });
  check("Keystone Toma +30% vs MINI_BOSS / LABYRINTH_BOSS / EXTRA_BOSS / Unique; 0 vs MOB / ELITE",
    bonus.boss.mob === 0 && bonus.boss.elite === 0 && bonus.boss.mini === 30 && bonus.boss.lab === 30 && bonus.boss.extra === 30 && bonus.boss.unique === 30 && bonus.boss.uniqueTag === 30, bonus.boss);
  check("Tusukan Celah +35% vs Exposed / POISON / BLEED; 0 vs biasa / BLIND",
    bonus.exploit.plain === 0 && bonus.exploit.exposed === 35 && bonus.exploit.poison === 35 && bonus.exploit.bleed === 35 && bonus.exploit.blind === 0, bonus.exploit);
  check("Teknik Puncak Pedang Lv5 +25% vs Broken; tidak vs non-Broken; Lv4 tanpa hook", bonus.apex.lv5Broken === 25 && bonus.apex.lv5Plain === 0 && bonus.apex.lv4Broken === 0, bonus.apex);

  // ---------------------------------------------------------------- 2. MIGHT_AGI
  console.log("2. Skala MIGHT_AGI");
  const ma = await page.evaluate(() => {
    const T = Tempur._test;
    __u.rng(0.5);
    const B = __u.start([{ archetypeId: "arch_beast", level: 5 }], ["sora"]);
    const s = B.allies[0], e = B.enemies[0];
    const cd = (scale) => T.computeDamage(s, e, { power: 1, scale: scale, noMiss: true }).dmg;
    s.stats = { might: 5, agi: 30, end: 5, ins: 5, res: 5 };
    const agiHigh = { mix: cd("MIGHT_AGI"), agi: cd("AGI"), might: cd("MIGHT") };
    s.stats = { might: 30, agi: 5, end: 5, ins: 5, res: 5 };
    const mightHigh = { mix: cd("MIGHT_AGI"), agi: cd("AGI"), might: cd("MIGHT") };
    s.stats = { might: 10, agi: 10, end: 5, ins: 5, res: 5 };
    const tie = { mix: cd("MIGHT_AGI"), might: cd("MIGHT") };
    // Lewat skill (Tebasan Sapuan, scale MIGHT_AGI): AGI tinggi -> damage lebih besar daripada MIGHT tinggi
    s.skills = { sora_cleave: 1 }; e.maxHp = 999999; e.hp = e.maxHp;
    s.stats = { might: 5, agi: 30, end: 5, ins: 5, res: 5 }; B.dmgLog.length = 0; T.skillGraded("sora", "sora_cleave", 0, "MISS");
    const skAgi = B.dmgLog[0].dmg;
    s.stats = { might: 30, agi: 5, end: 5, ins: 5, res: 5 }; B.dmgLog.length = 0; T.skillGraded("sora", "sora_cleave", 0, "MISS");
    const skMight = B.dmgLog[0].dmg;
    Tempur.stop();
    __u.rng(null);
    return { agiHigh, mightHigh, tie, skAgi, skMight, data: AeternaData.SKILLS.sora_cleave.effects[0].scale };
  });
  check("MIGHT_AGI: AGI lebih tinggi = rumus AGI; MIGHT lebih tinggi / seri = MIGHT",
    ma.data === "MIGHT_AGI" && ma.agiHigh.mix === ma.agiHigh.agi && ma.mightHigh.mix === ma.mightHigh.might && ma.tie.mix === ma.tie.might && ma.agiHigh.agi !== ma.agiHigh.might, ma);
  check("Tebasan Sapuan (MIGHT_AGI) memakai stat lebih tinggi di jalur skill", ma.skAgi > ma.skMight, ma);

  // ---------------------------------------------------------------- 3. autoFullParryCharges
  console.log("3. autoFullParryCharges untuk selain Shiori");
  const ap = await page.evaluate(() => {
    const T = Tempur._test;
    const out = {};
    __u.rng(0.5);
    const boss = [{ bossId: "boss_l10", level: 10 }];
    let B = __u.start(boss, ["sora", "toma"], { isBoss: true, canFlee: false }, (B) => { B.enemies.forEach((e) => { e.maxBreak = 99; e.breakGauge = 99; }); });
    const s = __u.ally("sora"), t = __u.ally("toma");
    s.autoFullParry = 2; // dua muatan
    const run = (n, target, mask) => {
      const hp0 = { s: s.hp, t: t.hp };
      T.attack(0, __u.move(n), target);
      const P = __u.parry(mask);
      return { full: P.fullParry, auto: P.beats.map((b) => b.auto), riposte: P.riposte ? P.riposte.actorId : null, dS: hp0.s - s.hp, dT: hp0.t - t.hp, left: s.autoFullParry, autoParry: P.autoParry };
    };
    out.first = run(3, "sora", [false, false, false]);
    out.second = run(2, "sora", [false, false]);
    out.third = run(1, "sora", [false]);
    // Muatan pada Toma tidak menolong Sora
    t.autoFullParry = 1;
    out.other = run(1, "sora", [false]);
    out.otherLeft = t.autoFullParry;
    Tempur.stop();
    // Efek data (PARRY_MOD autoFullParryCharges, target SELF) dipakai oleh pemilik selain Shiori: efek yang sama
    // dijalankan lewat skill uji milik Sora (salinan di memori).
    const D = AeternaData;
    D.SKILLS.uji_garis = { id: "uji_garis", owner: "sora", kind: "ACTIVE", fpCost: 0, cd: 0, effects: [JSON.parse(JSON.stringify(D.SKILLS.shiori_u_key.effects[1]))] };
    B = __u.start(boss, ["sora"], { isBoss: true, canFlee: false });
    T.skillGraded("sora", "uji_garis", 0, "MISS");
    out.viaSkill = __u.ally("sora").autoFullParry;
    out.viaRun = run(1, "sora", [false]);
    Tempur.stop();
    delete D.SKILLS.uji_garis;
    __u.rng(null);
    return out;
  });
  check("Sora dengan 2 muatan: serangan 3 ketukan otomatis sukses = parry penuh + serangan balik, 0 damage, sisa 1",
    ap.first.full && ap.first.auto.every(Boolean) && ap.first.riposte === "sora" && ap.first.dS === 0 && ap.first.left === 1 && JSON.stringify(ap.first.autoParry) === '["sora"]', ap.first);
  check("Muatan kedua dipakai serangan berikutnya; sesudah habis ketukan gagal = damage",
    ap.second.full && ap.second.left === 0 && ap.second.dS === 0 && !ap.third.full && ap.third.dS > 0 && !ap.third.auto[0], { s: ap.second, t: ap.third });
  check("Muatan milik unit lain tidak menjamin ketukan ke Sora (muatan Toma tetap)", !ap.other.full && ap.other.dS > 0 && ap.otherLeft === 1, ap.other);
  check("Efek data autoFullParryCharges (target SELF) berlaku untuk pemilik selain Shiori", ap.viaSkill === 1 && ap.viaRun.full && ap.viaRun.left === 0, ap);

  // ---------------------------------------------------------------- 4. CLEANSE
  console.log("4. CLEANSE dengan dan tanpa types");
  const cl = await page.evaluate(() => {
    const T = Tempur._test;
    const out = {};
    __u.rng(0.5);
    const mob = [{ archetypeId: "arch_beast", level: 3 }];
    const setup = (B) => {
      B.allies.forEach((a) => {
        a.ailments = [{ type: "BLEED", turns: 3 }, { type: "BLIND", turns: 2 }, { type: "POISON", turns: 3 }, { type: "WOUNDED", turns: 2 }];
        a.buffs = [{ stat: "DEF", pct: -20, turns: 2, tag: "std_n" }, { stat: "ATK", pct: 20, turns: 2, tag: "std_p" }];
      });
    };
    const snap = (u) => ({ ail: u.ailments.map((a) => a.type).sort(), buffs: u.buffs.map((b) => b.stat + b.pct).sort() });
    let B = __u.start(mob, ["sora", "aoi"], {}, setup);
    T.skillGraded("aoi", "aoi_u_triage", 0, "MISS"); // types BLEED, POISON, ALL_ALLIES
    out.triage = { sora: snap(__u.ally("sora")), aoi: snap(__u.ally("aoi")) };
    Tempur.stop();
    B = __u.start(mob, ["sora", "aoi"], {}, setup);
    T.skillGraded("aoi", "aoi_bandage", 0, "MISS"); // tanpa types, count 1, ALLY (tanpa target = pelaku)
    out.bandage = snap(__u.ally("aoi"));
    Tempur.stop();
    B = __u.start(mob, ["sora", "aoi"], {}, setup);
    T.skillGraded("aoi", "aoi_u_stim", 0, "MISS"); // tanpa types, count 99
    out.stim = snap(__u.ally("aoi"));
    Tempur.stop();
    // types dengan count dari data uji: hanya sebanyak count, tetap hanya jenis tertulis
    AeternaData.SKILLS.uji_cleanse = { id: "uji_cleanse", owner: "aoi", kind: "ACTIVE", fpCost: 0, cd: 0, effects: [{ tag: "CLEANSE", target: "SELF", types: ["BLIND", "BLEED"], count: 1 }] };
    B = __u.start(mob, ["sora", "aoi"], {}, setup);
    T.skillGraded("aoi", "uji_cleanse", 0, "MISS");
    out.typesCount = snap(__u.ally("aoi"));
    Tempur.stop();
    delete AeternaData.SKILLS.uji_cleanse;
    __u.rng(null);
    return out;
  });
  check("CLEANSE types [BLEED, POISON] (Triage): hanya dua jenis itu hilang; BLIND, WOUNDED dan debuff tetap (semua sekutu)",
    ["sora", "aoi"].every((k) => JSON.stringify(cl.triage[k].ail) === '["BLIND","WOUNDED"]' && cl.triage[k].buffs.indexOf("DEF-20") >= 0), cl.triage);
  check("CLEANSE tanpa types count 1 (Perban): satu ailment pertama hilang (semua jenis boleh)",
    JSON.stringify(cl.bandage.ail) === '["BLIND","POISON","WOUNDED"]' && cl.bandage.buffs.indexOf("DEF-20") >= 0, cl.bandage);
  check("CLEANSE tanpa types count 99 (Injeksi Stimulan): semua ailment + debuff negatif hilang, buff positif tetap",
    cl.stim.ail.length === 0 && JSON.stringify(cl.stim.buffs) === '["ATK20","RES40"]', cl.stim); // RES +40 = BUFF skill itu sendiri
  check("CLEANSE types + count 1: hanya satu dari jenis tertulis", cl.typesCount.ail.length === 3 && cl.typesCount.ail.indexOf("POISON") >= 0 && cl.typesCount.ail.indexOf("WOUNDED") >= 0, cl.typesCount);

  // ---------------------------------------------------------------- 5. Revive / deathSave
  console.log("5. Revive / deathSave (aoi_u_key)");
  const rv = await page.evaluate(() => {
    const T = Tempur._test;
    const out = {};
    __u.rng(0.5);
    const mob = [{ archetypeId: "arch_beast", level: 3 }];
    const st = Sistem.state;
    const trial = (mode, permadeath, useKey) => {
      st.meta.mode = mode;
      st.flags = Object.assign({}, st.flags, { PERMADEATH_ANNOUNCED: !!permadeath });
      const B = __u.start(mob, ["sora", "aoi", "toma"], {}, (B) => { B.allies.forEach((a) => { a.maxHp = 1000; a.hp = 1000; }); });
      if (useKey) T.skillGraded("aoi", "aoi_u_key", 0, "MISS");
      const s = __u.ally("sora"), t = __u.ally("toma");
      const fields = { sRevive: s.revive || null, sSave: s.deathSave || null };
      const dS = T.damage(s, 5000);
      const dT = T.damage(t, 5000);
      const r = { mode: B.gameMode, ironman: B.ironman, fields, sora: { hp: s.hp, alive: s.alive }, toma: { hp: t.hp, alive: t.alive },
        dS, dT, phase: B.phase, used: !s.revive && !s.deathSave && !t.revive && !t.deathSave };
      // kedua kali: sekali pakai -> gugur (Sora di Ironman + gugur permanen = DEFEAT)
      r.second = { toma: T.damage(t, 5000) >= 0 && !t.alive };
      Tempur.stop();
      return r;
    };
    out.std = trial("STANDARD", false, true);
    out.iron = trial("IRONMAN", true, true);
    out.stdNoKey = trial("STANDARD", false, false);
    out.ironNoKey = trial("IRONMAN", true, false);
    st.meta.mode = "STANDARD";
    __u.rng(null);
    return out;
  });
  check("STANDARD: aoi_u_key memasang revive 40%; HP 0 -> bangkit 40% Max HP (sebelum cek HP 0), tanpa deathSave",
    rv.std.mode === "STANDARD" && rv.std.fields.sRevive && rv.std.fields.sRevive.pct === 40 && !rv.std.fields.sSave &&
    rv.std.sora.alive && rv.std.sora.hp === 400 && rv.std.toma.alive && rv.std.toma.hp === 400 && rv.std.used, rv.std);
  check("IRONMAN: deathSave 25% (bukan revive); Sora tidak gugur, tempur tidak berakhir",
    rv.iron.mode === "IRONMAN" && rv.iron.ironman && rv.iron.fields.sSave && rv.iron.fields.sSave.hp === 250 && !rv.iron.fields.sRevive &&
    rv.iron.sora.alive && rv.iron.sora.hp === 250 && rv.iron.toma.alive && rv.iron.toma.hp === 250 && rv.iron.phase !== "ENDED", rv.iron);
  check("Sekali pakai: serangan mematikan kedua menumbangkan", rv.std.second.toma && rv.iron.second.toma, [rv.std.second, rv.iron.second]);
  check("Tanpa skill itu: perilaku lama (HP 0 = gugur; Ironman Sora = DEFEAT)",
    !rv.stdNoKey.sora.alive && !rv.stdNoKey.toma.alive && !rv.ironNoKey.sora.alive && rv.ironNoKey.phase === "ENDED", { s: rv.stdNoKey, i: rv.ironNoKey });

  // ---------------------------------------------------------------- 6. stimCost & oncePerBattle
  console.log("6. stimCost dan oncePerBattle");
  const sc = await page.evaluate(() => {
    const T = Tempur._test, D = AeternaData;
    const out = {};
    __u.rng(0.5);
    const mob = [{ archetypeId: "arch_beast", level: 3 }];
    Sistem.state.meta.autoTiming = true; // tanpa jendela QTE
    const useN = (n, sid, who) => {
      const a = __u.ally(who), r = [];
      for (let i = 0; i < n; i++) {
        a.cooldowns = {}; a.cooldownsFresh = {}; a.fp = 99;
        const fp0 = a.fp;
        T.useSkill(who, sid, 0);
        r.push({ used: a.fp < fp0, stim: a.stimLeft });
      }
      return r;
    };
    [0, 1, 2].forEach((kit) => {
      const rs = { aoi: kit ? { aoi_u_kit: kit } : {} };
      __u.start(mob, ["sora", "aoi"], {}, null, { rosterSkills: rs });
      const quota = __u.ally("aoi").stimLeft;
      out["kit" + kit] = { quota, uses: useN(quota + 1, "aoi_u_stim", "aoi") };
      Tempur.stop();
    });
    out.kitData = D.SKILLS.aoi_u_kit.effects[0].fieldStimQuotaByLv;
    out.stimCost = [D.SKILLS.aoi_u_stim.stimCost, D.SKILLS.aoi_u_triage.stimCost, D.SKILLS.aoi_u_key.stimCost];
    // Menu: tanpa kuota -> tombol nonaktif dengan keterangan Stim
    let B = __u.start(mob, ["sora", "aoi"], {}, null, { rosterSkills: { aoi: {} } });
    const aoi = __u.ally("aoi"); aoi.skills = { aoi_u_stim: 1, aoi_bandage: 1 }; aoi.fp = 9;
    B.phase = "PLAYER_INPUT"; B.activeUnit = aoi; B.submenu = "SKILL"; T.renderActions();
    out.menu = Array.from(B.elActions.querySelectorAll("button")).map((b) => ({ t: b.textContent, d: b.disabled }));
    Tempur.stop();
    // oncePerBattle: Tebasan Badai (data oncePerBattle true)
    B = __u.start(mob, ["sora"], {});
    const s = B.allies[0]; s.skills = { sora_dw_storm: 1 }; s.leftHand = "DUAL"; s.chain = 3;
    out.storm = useN(2, "sora_dw_storm", "sora");
    s.chain = 3; B.phase = "PLAYER_INPUT"; B.activeUnit = s; B.submenu = "SKILL"; T.renderActions();
    out.stormMenu = Array.from(B.elActions.querySelectorAll("button")).map((b) => ({ t: b.textContent, d: b.disabled })).filter((b) => /Badai/.test(b.t));
    Tempur.stop();
    __u.restore();
    return out;
  });
  check("Kuota stimulan per laga dari fieldStimQuotaByLv (Lv1 = 3, Lv2 = 4; tanpa Tas = 0)",
    sc.kit0.quota === 0 && sc.kit1.quota === sc.kitData[0] && sc.kit2.quota === sc.kitData[1], { k0: sc.kit0.quota, k1: sc.kit1.quota, k2: sc.kit2.quota });
  check("stimCost 1: tiap pakai -1 stimulan; habis = ditolak (FP tidak terpotong)",
    JSON.stringify(sc.stimCost) === "[1,1,1]" &&
    sc.kit1.uses.slice(0, 3).every((u, i) => u.used && u.stim === 2 - i) && !sc.kit1.uses[3].used &&
    sc.kit2.uses.slice(0, 4).every((u) => u.used) && !sc.kit2.uses[4].used && !sc.kit0.uses[0].used, sc);
  check("Menu: skill ber-stimCost tanpa kuota nonaktif ('Stimulan kurang (0/1)'); skill tanpa stimCost aktif",
    sc.menu.some((b) => /Injeksi Stimulan/.test(b.t) && b.d && /Stimulan kurang \(0\/1\)/.test(b.t)) && sc.menu.some((b) => /Perban Darurat/.test(b.t) && !b.d), sc.menu);
  check("oncePerBattle (Tebasan Badai): pakai kedua ditolak, menu 'sudah dipakai'",
    sc.storm[0].used && !sc.storm[1].used && sc.stormMenu.length === 1 && sc.stormMenu[0].d && /Sudah dipakai di laga ini/.test(sc.stormMenu[0].t), { storm: sc.storm, menu: sc.stormMenu });

  // ---------------------------------------------------------------- 7. EXPOSED
  console.log("7. Status EXPOSED");
  const ex = await page.evaluate(() => {
    const T = Tempur._test;
    const out = {};
    __u.rng(0.5);
    const boss = [{ bossId: "boss_l10", level: 10 }];
    const enc = { isBoss: true, canFlee: false };
    // Tampilan + data
    let B = __u.start(boss, ["sora", "kite"], enc, (B) => { B.enemies[0].maxBreak = 99; B.enemies[0].breakGauge = 99; });
    let e = B.enemies[0];
    B.floats.length = 0;
    T.skillGraded("kite", "kite_u_scan", 0, "MISS");
    out.floats = B.floats.map((f) => f.text);
    out.info = T.getExposedInfo(e);
    out.entry = e.buffs.filter((b) => b.stat === "EXPOSED").map((b) => ({ turns: b.turns, cc: b.critBonusPct }));
    // Durasi: turun 1 tiap giliran musuh itu
    const turns = [];
    let guard = 0;
    while (guard++ < 40 && turns.length < 4) {
      T.nextTurn();
      if (B.activeUnit === e) turns.push(T.getExposedInfo(e) ? e.buffs.find((b) => b.stat === "EXPOSED").turns : 0);
      if (B.parry) __u.parry();
    }
    out.turns = turns;
    Tempur.stop();
    // Keystone Kite (ALL_ENEMIES, 2t) -> semua musuh; teks tanpa undefined
    B = __u.start([{ archetypeId: "arch_beast", level: 3 }, { archetypeId: "arch_beast", level: 3 }], ["sora", "kite"], {});
    B.floats.length = 0;
    T.skillGraded("kite", "kite_u_key", 0, "MISS");
    out.keyFloats = B.floats.map((f) => f.text);
    out.keyInfo = B.enemies.map((x) => (T.getExposedInfo(x) || {}).critBonusPct || 0);
    Tempur.stop();
    // Exposed tidak menambah Break (PE-10a)
    const brk = (exposed, fn) => {
      const B = __u.start([{ archetypeId: "arch_beast", level: 3 }], ["sora", "kite"], {}, (B) => { const e = B.enemies[0]; e.maxBreak = 99; e.breakGauge = 99; e.weak = []; e.resist = []; });
      const e = B.enemies[0];
      if (exposed) T.skillGraded("kite", "kite_u_scan", 0, "MISS");
      const g0 = e.breakGauge;
      fn(B);
      const d = g0 - e.breakGauge;
      Tempur.stop();
      return d;
    };
    out.heavyPlain = brk(false, () => T.skillGraded("sora", "sora_heavy", 0, "MISS"));
    out.heavyExposed = brk(true, () => T.skillGraded("sora", "sora_heavy", 0, "MISS"));
    out.basicExposed = brk(true, () => T.basicAttack("sora", 0));
    out.capExposed = brk(true, (B) => { B.allies[0].skills = { sora_guardbreak: 1 }; T.skillGraded("sora", "sora_guardbreak", 0, "PERFECT"); });
    // CRIT% sesuai data: crit dasar 0, rng 0,1 (10) -> crit hanya bila Exposed (+20)
    B = __u.start([{ archetypeId: "arch_beast", level: 3 }], ["sora", "kite"], {});
    e = B.enemies[0];
    const s = B.allies[0]; s.baseCrit = 0;
    __u.rng(0.1);
    out.critPlain = T.computeDamage(s, e, { power: 1, noMiss: true }).isCrit;
    __u.rng(0.5); T.skillGraded("kite", "kite_u_scan", 0, "MISS"); __u.rng(0.1);
    out.critExposed = T.computeDamage(s, e, { power: 1, noMiss: true }).isCrit;
    // Musuh menyerang sekutu: Exposed milik musuh tidak menambah crit musuh
    e.baseCrit = 0;
    out.enemyCrit = T.computeDamage(e, s, { power: 1, noMiss: true }).isCrit;
    Tempur.stop();
    __u.rng(null);
    return out;
  });
  const allFloats = ex.floats.concat(ex.keyFloats);
  check("Tampilan EXPOSED tanpa 'undefined' (Pindai Titik Lemah & Keystone Kite)",
    allFloats.some((t) => /^TERBUKA/.test(t)) && !allFloats.some((t) => /undefined|NaN/.test(t)), allFloats);
  check("Teks EXPOSED memuat nilai data: CRIT +20%, 3t (tanpa BREAK sejak PE-10a)", ex.floats.indexOf("TERBUKA KRITIS +20% (3t)") >= 0, ex.floats);
  check("Status EXPOSED dari data: critBonusPct 20, 3 giliran", ex.info && ex.info.breakBonus === undefined && ex.info.critBonusPct === 20 &&
    JSON.stringify(ex.entry) === '[{"turns":3,"cc":20}]', ex);
  check("Durasi EXPOSED turun 1 tiap giliran musuh itu (3 -> 2 -> 1 -> habis)", JSON.stringify(ex.turns.slice(0, 3)) === "[2,1,0]", ex.turns);
  check("Keystone Kite: semua musuh Exposed (CRIT +20)", JSON.stringify(ex.keyInfo) === "[20,20]", ex.keyInfo);
  check("Break: Exposed tidak menambah Break (PE-10a): skill BREAK tetap 1, serangan dasar 0, Perfect tetap 1",
    ex.heavyPlain === 1 && ex.heavyExposed === 1 && ex.basicExposed === 0 && ex.capExposed === 1, ex);
  check("CRIT: serangan party ke target Exposed +20% (rng 10: crit), tanpa Exposed tidak; serangan musuh tidak", !ex.critPlain && ex.critExposed && !ex.enemyCrit, ex);

  // ---------------------------------------------------------------- 8. Pasif dari SKILLS & menu
  console.log("8. Nilai pasif dari SKILLS, menu tempur");
  const pv = await page.evaluate(() => {
    const T = Tempur._test, D = AeternaData;
    const out = {};
    __u.rng(0.5);
    const mob = [{ archetypeId: "arch_beast", level: 3 }];
    const rs = { sora: { sora_style_free: 2, sora_counter_mastery: 1, sora_feint_read: 3, sora_lantern: 2 }, kensei: { kensei_u_aura: 2 } };
    let B = __u.start(mob, ["sora", "kensei"], {}, null, { rosterSkills: rs, leftHand: { sora: "FREE_HAND" }, keep: true });
    let s = __u.ally("sora");
    out.base = { win: s.passives.windowMs, rip: s.passives.ripostePct, ign: s.passives.ignoreDef, gearWin: s.gearParryWindow };
    Tempur.stop();
    // Data diubah di memori -> nilai mengikuti SKILLS
    const cm = D.SKILLS.sora_counter_mastery.effects[0];
    const old = cm.ripostePowerPctPerLv;
    cm.ripostePowerPctPerLv = 50;
    B = __u.start(mob, ["sora"], {}, null, { rosterSkills: rs, leftHand: { sora: "FREE_HAND" }, keep: true });
    out.mod = { rip: __u.ally("sora").passives.ripostePct };
    Tempur.stop();
    cm.ripostePowerPctPerLv = old;
    // Tangan kiri lain: Gaya Free-Hand tidak aktif
    B = __u.start(mob, ["sora"], {}, null, { rosterSkills: rs, leftHand: { sora: "SHIELD" }, keep: true });
    out.shield = { win: __u.ally("sora").passives.windowMs, rip: __u.ally("sora").passives.ripostePct };
    Tempur.stop();
    // Aura Komandan (PARTY_AURA atk/def per Lv, SKILLS): ATK efektif Sora naik 8% (Lv2), dan ikut data
    B = __u.start(mob, ["sora", "kensei"], {}, null, { keep: true });
    s = __u.ally("sora");
    const kk = __u.ally("kensei");
    kk.skills = { kensei_u_aura: 2 };
    // getEffectiveStat tidak diekspor: bandingkan damage dasar
    const sTarget = B.enemies[0];
    sTarget.baseDef = 1;
    const dmgWith = T.computeDamage(s, sTarget, { power: 1, noMiss: true }).dmg;
    kk.skills = {};
    const dmgWithout = T.computeDamage(s, sTarget, { power: 1, noMiss: true }).dmg;
    const auraE = D.SKILLS.kensei_u_aura.effects[0];
    const oldA = auraE.atkPctPerLv; auraE.atkPctPerLv = 25; kk.skills = { kensei_u_aura: 2 };
    const dmgData = T.computeDamage(s, sTarget, { power: 1, noMiss: true }).dmg;
    auraE.atkPctPerLv = oldA;
    out.auraDmg = { dmgWith, dmgWithout, dmgData };
    Tempur.stop();
    // Unbroken Grit (ON_LOW_HP_50): ATK +8%/Lv saat HP < 50%
    B = __u.start(mob, ["sora", "toma"], {}, null, { keep: true });
    const t = __u.ally("toma"), tgt = B.enemies[0]; tgt.baseDef = 1; t.skills = { toma_u_grit: 2 }; t.buffs = []; t.ailments = [];
    t.hp = t.maxHp; const gHigh = T.computeDamage(t, tgt, { power: 1, noMiss: true }).dmg;
    t.hp = Math.floor(t.maxHp * 0.4); const gLow = T.computeDamage(t, tgt, { power: 1, noMiss: true }).dmg;
    out.grit = { gHigh, gLow };
    Tempur.stop();
    // Perisai Ikatan (COVER_LOW_HP, hpThresholdPct 35, mitigatePctByLv): Lv2 = 35%
    B = __u.start(mob, ["sora", "nata"], {}, null, { keep: true });
    const n = __u.ally("nata"), so = __u.ally("sora");
    n.skills = { nata_u_cover: 2 }; n.maxHp = 99999; n.hp = 99999; so.maxHp = 1000; so.hp = 300; so.shield = 0; n.shield = 0;
    const nHp0 = n.hp;
    T.damage(so, 1000);
    out.cover = { soraHp: so.hp, nataLoss: nHp0 - n.hp };
    so.hp = 400; // di atas 35%: tidak dialihkan
    T.damage(so, 1000);
    out.cover.highAlive = so.alive;
    Tempur.stop();
    // Menu: KEYSTONE ber-FP tampil, PASSIVE / STANCE tidak
    B = __u.start(mob, ["sora", "toma"], {});
    const tm = __u.ally("toma"); tm.skills = { toma_u_key: 1, toma_muscle: 3, toma_iai: 1 }; tm.fp = 9;
    B.phase = "PLAYER_INPUT"; B.activeUnit = tm; B.submenu = "SKILL"; T.renderActions();
    out.menu = Array.from(B.elActions.querySelectorAll("button")).map((b) => b.textContent);
    Tempur.stop();
    __u.restore();
    __u.rng(null);
    out.data = { free: D.SKILLS.sora_style_free.effects, cm: D.SKILLS.sora_counter_mastery.effects[0].ripostePowerPctPerLv };
    return out;
  });
  check("Pasif Sora dari SKILLS: jendela 15x2 = 30, Riposte 8x2 + 20 = 36, ignoreDef 4x3 = 12",
    pv.base.win === 30 && pv.base.rip === 36 && pv.base.ign === 12, pv.base);
  check("Nilai mengikuti data SKILLS (ripostePowerPctPerLv 50 -> Riposte 16 + 50)", pv.mod.rip === 66, pv.mod);
  check("activeWhenLeftHand dihormati: Gaya Free-Hand tidak aktif saat SHIELD", pv.shield.win === 0 && pv.shield.rip === 20, pv.shield);
  check("Aura Komandan dari SKILLS: damage naik dengan aura, ikut data (atkPctPerLv)",
    pv.auraDmg.dmgWith > pv.auraDmg.dmgWithout && pv.auraDmg.dmgData > pv.auraDmg.dmgWith, pv.auraDmg);
  check("Unbroken Grit (ON_LOW_HP_50): damage lebih besar saat HP < 50%", pv.grit.gLow > pv.grit.gHigh, pv.grit);
  check("Perisai Ikatan Lv2: serangan mematikan ke rekan < 35% dialihkan ke Nata, dikurangi 35%",
    pv.cover.soraHp === 300 && pv.cover.nataLoss === 650 && !pv.cover.highAlive, pv.cover);
  check("Menu tempur: KEYSTONE ber-FP tampil, PASSIVE tidak", pv.menu.some((t) => /Tebasan Manusia Biasa/.test(t)) && pv.menu.some((t) => /Iai/.test(t)) &&
    !pv.menu.some((t) => /Otot|Muscle/i.test(t)), pv.menu);
  check("Tempur tanpa angka pasif lama (15 * , 20 * , kenseiAuraLv, nataCoverLv, bentoRationLv, dwFlowLv)",
    !/kenseiAuraLv|nataCoverLv|bentoRationLv|dwFlowLv|shioriPeekLv|15 \* skillsObj|20 \* skillsObj/.test(tempurSrc));

  // ---------------------------------------------------------------- 9. Shift di gerbang fase
  console.log("9. Shift HP_BELOW boss_l10 tepat di gerbang fase");
  const sh = await page.evaluate(() => {
    const T = Tempur._test;
    __u.rng(0.5);
    let atCall = null;
    const B = __u.start([{ bossId: "boss_l10", level: 10 }], ["sora"], { isBoss: true, canFlee: false,
      onPhaseGate: (n, resume, info) => {
        const e = Tempur._test.B.enemies[0];
        atCall = { n, cut: info.cutscene, charge: e.moveIds.indexOf("mv_boss_l10_charge") >= 0, done: e.shiftDone, tempo: e.tempoMult,
          before: Tempur._test.B.banner && Tempur._test.B.banner.text };
        resume();
        atCall.banner = Tempur._test.B.banner && Tempur._test.B.banner.text; atCall.queue = Tempur._test.B.bannerQueue.map((q) => q.text);
      } });
    const e = B.enemies[0];
    e.breakGauge = 3;
    const before = { charge: e.moveIds.indexOf("mv_boss_l10_charge") >= 0, done: e.shiftDone };
    T.damage(e, e.hp - Math.floor(e.maxHp * 0.6));
    const at60 = e.shiftDone;
    B.actionSeq++;
    T.damage(e, e.hp); // tertahan di 50%
    const after = { hp: e.hp, gate: Math.floor(e.maxHp * 0.5), gauge: e.breakGauge, log: B.shiftLog.length };
    B.actionSeq++;
    T.damage(e, 10);
    after.log2 = B.shiftLog.length;
    Tempur.stop();
    __u.rng(null);
    return { before, at60, atCall, after };
  });
  check("Sebelum gerbang: tanpa Terjangan; 60% belum shift", !sh.before.charge && !sh.before.done && !sh.at60, sh);
  check("Saat adegan gerbang (onPhaseGate HOLLOW): Terjangan Alpha sudah masuk daftar jurus, tempo x0,9",
    sh.atCall && sh.atCall.n === 1 && sh.atCall.cut === "HOLLOW" && sh.atCall.charge && sh.atCall.done && Math.abs(sh.atCall.tempo - 0.9) < 1e-9, sh.atCall);
  check("Sesudah adegan: banner fase tampil dulu, banner shift diantrekan sesudahnya", sh.atCall && !sh.atCall.before && /BABAK 2/.test(sh.atCall.banner || "") && sh.atCall.queue.some((t) => /BERUBAH POLA/.test(t)), sh.atCall);
  check("HP tertahan di ambang; gerbang tidak mengisi Break; shift sekali", sh.after.hp === sh.after.gate && sh.after.gauge === 3 && sh.after.log === 1 && sh.after.log2 === 1, sh.after);

  // ---------------------------------------------------------------- 10. Good Guard (sistem.js)
  console.log("10. Sisa istilah Good Guard (sistem.js)");
  const gg = await page.evaluate(() => {
    const st = Sistem.state;
    const c = st.roster.sora;
    const saved = { skills: c.skills, leftHand: c.leftHand };
    c.skills = Object.assign({}, c.skills, { sora_style_shield: 3 }); c.leftHand = "SHIELD";
    const d = Sistem.getDerivedStats("sora");
    c.skills = saved.skills; c.leftHand = saved.leftHand;
    return { has: Object.prototype.hasOwnProperty.call(d, "goodGuardMitigatePct"), def: d.def, keys: Object.keys(d).length,
      fail: AeternaData.SKILLS.sora_style_shield.effects[1].failMitigatePctByLv };
  });
  check("sistem.js tanpa goodGuardMitigatePct (tidak dibaca tempur); getDerivedStats tetap jalan", !gg.has && gg.def > 0 && !/goodGuardMitigatePct/.test(sistemSrc) && !/goodGuard/i.test(tempurSrc), gg);
  check("Mitigasi ketukan gagal tetap dari SKILLS (failMitigatePctByLv Gaya Perisai)", JSON.stringify(gg.fail) === "[10,20,30]", gg.fail);

  // ---------------------------------------------------------------- 11. Ukur
  console.log("11. Ukur: serangan bos sebelum Broken pertama (sekali jalan, tanpa penyetelan)");
  const measure = await page.evaluate(() => {
    const T = Tempur._test;
    const run = (bossId, level) => {
      const B = __u.start([{ bossId: bossId, level: level }], ["sora"], { isBoss: true, canFlee: false });
      const e = B.enemies[0];
      const sora = B.allies[0];
      const cost = AeternaData.SKILLS.sora_heavy.fpCost;
      let bossAttacks = 0, skills = 0, basics = 0, fullParries = 0, guard = 0;
      while (!e.broken && guard++ < 200 && B.phase !== "ENDED") {
        T.nextTurn();
        if (B.parry) {
          bossAttacks++;
          const done = __u.parry();
          if (done && done.fullParry) fullParries++;
          continue;
        }
        if (B.phase === "PLAYER_INPUT" && B.activeUnit === sora) {
          if (sora.fp >= cost) { sora.fp -= cost; T.skillGraded("sora", "sora_heavy", 0, "PERFECT"); skills++; }
          else { T.basicAttack("sora", 0); basics++; }
        }
      }
      const r = { boss: bossId, broken: e.broken, bossAttacks, fullParries, soraSkills: skills, soraBasics: basics, maxBreak: e.maxBreak };
      Tempur.stop();
      return r;
    };
    return [run("boss_l10", 10), run("eboss_l5", 5)];
  });
  measure.forEach((m) => console.log("  UKUR " + JSON.stringify(m)));
  check("Ukur selesai: boss_l10 dan eboss_l5 mencapai Broken", measure.every((m) => m.broken), measure);

  // ---------------------------------------------------------------- 12. Konsol dan 404
  console.log("12. Konsol dan 404");
  await page.evaluate(() => {
    __u.start([{ bossId: "boss_l10", level: 10 }], ["sora"], { isBoss: true, canFlee: false });
    Tempur._test.manual(false); Tempur._test.nextTurn();
  });
  await page.waitForTimeout(2500);
  await page.evaluate(() => { Tempur.stop(); __u.restore(); });
  const unexpected = bad.filter((u) => !/assets\/(sfx|bgm)\//.test(u) && !POTRET_NANTI.test(u));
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
