/* Uji otomatis PE-8b-2: efek parry per ketukan (ON_PARRY_BEAT) dan parry penuh (ON_FULL_PARRY) dari SKILLS
 * (P0 v3.9 Lampiran D), shift bos (Bab 6.5), gerbang fase, aturan bos dari data, dan ukur sekali jalan:
 * serangan boss_l10 dan eboss_l5 sebelum Broken pertama, dengan dan tanpa Razor Timing Lv 3.
 * Jalankan dari akar repo:  node tests/pe8b2_uji.js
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

  // Sumber tempur.js & data (untuk cek sisa istilah lama)
  const src = fs.readFileSync(path.join(ROOT, "js", "tempur.js"), "utf8");

  await page.evaluate(() => {
    const realGRV = crypto.getRandomValues.bind(crypto);
    window.__u = {
      payload: null,
      // Mulai tempur uji (devTest) dengan jam manual. prep(B) dipanggil setelah unit dibangun.
      start(enemies, party, extra, prep) {
        const st = Sistem.state;
        if (!window.__u.saved) window.__u.saved = { party: st.world.activeParty.slice(), zone: st.world.zone, dossier: st.world.activeDossier || null };
        st.world.activeParty = party || ["sora"];
        const enc = Object.assign({ devTest: true, canFlee: true, zone: 1, floor: 1, enemies: enemies }, extra || {});
        window.__u.payload = null;
        Tempur.start(enc, (p) => { window.__u.payload = p; });
        Tempur._test.manual(true);
        const B = Tempur._test.B;
        B.allies.forEach((a) => { a.baseEva = 0; a.maxHp = 99999; a.hp = a.maxHp; a.fp = 0; a.maxFp = 99; a.stance = null; a.skills = {}; a.leftHand = "FREE_HAND"; });
        B.enemies.forEach((e) => { e.baseEva = 0; });
        if (prep) prep(B);
        return B;
      },
      rng(r) {
        if (r === null || r === undefined) { crypto.getRandomValues = realGRV; return; }
        crypto.getRandomValues = (buf) => { buf[0] = Math.floor(r * 4294967295); return buf; };
      },
      // Tangkis ketukan sesuai mask (true = tangkis tepat 30 ms sebelum detik kena). Tanpa mask = semua.
      parry(mask) {
        const T = Tempur._test, B = T.B, P = B.parry;
        if (!P) return null;
        if (!P.unparryable) {
          for (let i = 0; i < P.beats.length; i++) {
            if (!B.parry) break;
            T.stepParryTo(P.beats[i].start + 1); // ketukan dimulai (target, jendela, perlambatan tipuan)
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
      restore() {
        const s = window.__u.saved;
        if (s) { Sistem.state.world.activeParty = s.party; Sistem.state.world.zone = s.zone; Sistem.state.world.activeDossier = s.dossier; }
        window.__u.rng(null);
      }
    };
  });

  // ---------------------------------------------------------------- 1. Efek parry
  console.log("1. Efek parry (ON_PARRY_BEAT / ON_FULL_PARRY)");
  const px = await page.evaluate(() => {
    const T = Tempur._test, D = AeternaData;
    const out = {};
    __u.rng(0.5);
    const boss = [{ bossId: "boss_l10", level: 10 }];
    const bossEnc = { isBoss: true, canFlee: false };
    const big = (B) => { B.enemies.forEach((e) => { e.maxBreak = 99; e.breakGauge = 99; }); };

    // Razor Timing per level (PE-10a): parry penuh = ATK +8/14/20% selama 1 giliran Sora, tanpa Break
    out.razor = [1, 2, 3].map((lv) => {
      const B = __u.start(boss, ["sora"], bossEnc, (B) => { big(B); B.allies[0].skills = { sora_razor_timing: lv }; });
      const e = B.enemies[0], s = B.allies[0];
      const g0 = e.breakGauge;
      T.attack(0, __u.move(1), "sora");
      const P = __u.parry();
      const r = { lv, full: P.fullParry, d: g0 - e.breakGauge, crit: s.critNextTurn, fx: P.fullParryFx.atkBuffs, buff: s.buffs.filter((b) => b.stat === "ATK").map((b) => [b.pct, b.turns]) };
      Tempur.stop();
      return r;
    });
    out.razorData = D.SKILLS.sora_razor_timing.effects[0];
    // Razor tidak terpicu tanpa parry penuh; tidak per ketukan (3 ketukan penuh = satu kali)
    let B = __u.start(boss, ["sora"], bossEnc, (B) => { big(B); B.allies[0].skills = { sora_razor_timing: 3 }; });
    let e = B.enemies[0];
    let g0 = e.breakGauge;
    T.attack(0, __u.move(2), "sora");
    let P = __u.parry([true, false]);
    out.razorPartial = { full: P.fullParry, d: g0 - e.breakGauge, crit: B.allies[0].critNextTurn, buffs: B.allies[0].buffs.length };
    g0 = e.breakGauge;
    T.attack(0, __u.move(3), "sora");
    P = __u.parry();
    out.razor3beats = { full: P.fullParry, d: g0 - e.breakGauge, buff: B.allies[0].buffs.filter((b) => b.stat === "ATK").map((b) => b.pct) };
    Tempur.stop();

    // Crit pasti di giliran Sora berikutnya (Lv 3), lalu habis
    B = __u.start(boss, ["sora"], bossEnc, (B) => { big(B); B.allies[0].skills = { sora_razor_timing: 3 }; });
    e = B.enemies[0];
    const s = B.allies[0];
    T.attack(0, __u.move(1), "sora");
    __u.parry();
    const flagAfter = s.critNextTurn;
    s.skills = {}; // tanpa Razor lagi: giliran berikut tanpa crit pasti
    const toSoraTurn = () => {
      let guard = 0;
      while (guard++ < 30) {
        T.nextTurn();
        if (B.parry) { __u.parry(); continue; }
        if (B.phase === "PLAYER_INPUT" && B.activeUnit === s) return true;
      }
      return false;
    };
    __u.rng(0.99); // tanpa crit alami
    toSoraTurn();
    const armed = s.guaranteedCritTurn === B.turnCount;
    const buffTurn1 = s.buffs.filter((b) => b.stat === "ATK").length;
    s.buffs = []; // ukur crit saja, tanpa ATK dari Razor
    let hp0 = e.hp; T.basicAttack("sora", 0); const dCrit = hp0 - e.hp;
    toSoraTurn();
    hp0 = e.hp; T.basicAttack("sora", 0); const dNorm = hp0 - e.hp;
    out.critNext = { flagAfter, armed, buffTurn1, used: s.guaranteedCritTurn === -1, ratio: dCrit / dNorm };
    Tempur.stop();
    __u.rng(0.5);

    // PE-10a: parry penuh + Razor + Vanguard III + Exposed + Ikatan Balasan = Break tetap
    B = __u.start(boss, ["sora", "nata"], bossEnc, (B) => {
      big(B);
      const so = B.allies[0], na = B.allies[1];
      so.skills = { sora_razor_timing: 3 }; so.stance = "VANGUARD"; so.stanceTier = 3;
      na.skills = { nata_u_link: 1 };
      B.enemies[0].buffs.push({ stat: "EXPOSED", pct: 0, turns: 2, tag: "exposed", critBonusPct: 20 });
    });
    e = B.enemies[0];
    g0 = e.breakGauge;
    T.attack(0, __u.move(1), "sora");
    P = __u.parry();
    out.cap = { full: P.fullParry, d: g0 - e.breakGauge, nata: P.fullParryFx.nataLink };
    Tempur.stop();

    // Vanguard III (PE-10a): pantulkan 15% damage ketukan yang ditangkis (BLUNT), Break tetap; Vanguard II tidak
    const vg = (tier) => {
      const B = __u.start(boss, ["sora"], bossEnc, (B) => { big(B); B.allies[0].stance = "VANGUARD"; B.allies[0].stanceTier = tier; });
      const e = B.enemies[0]; const g = e.breakGauge;
      T.attack(0, __u.move(2), "sora"); const P = __u.parry([true, false]);
      const r = { d: g - e.breakGauge, refl: (P.reflects || []).map((x) => [x.pct, x.dmg === Math.max(1, Math.round(x.beatDmg * x.pct / 100))]) }; Tempur.stop(); return r;
    };
    out.vanguard = { t3: vg(3), t2: vg(2), data: D.STANCES.VANGUARD.tiers["3"] };

    // Deflect Impact: pantul 25% per ketukan sukses (BLUNT), AV diri -15% hanya saat parry penuh
    const dfl = (mask, skills) => {
      const B = __u.start(boss, ["sora"], bossEnc, (B) => { big(B); B.allies[0].skills = skills; });
      const e = B.enemies[0], so = B.allies[0];
      const tok = B.ctbTokens.find((t) => t.unit === so);
      const av0 = tok.av, hp0 = e.hp;
      T.attack(0, __u.move(mask.length), "sora");
      const P = __u.parry(mask);
      const r = { full: P.fullParry, reflects: (P.reflects || []).map((x) => ({ pct: x.pct, ok: x.dmg === Math.max(1, Math.round(x.beatDmg * x.pct / 100)) })),
        enemyDmg: hp0 - e.hp, avDelta: Math.round(tok.av - av0), avExp: Math.round(-(10000 / Math.max(10, so.baseSpd)) * 0.15), avSelf: P.fullParryFx ? P.fullParryFx.avSelf : null };
      Tempur.stop(); return r;
    };
    out.deflectPartial = dfl([true, false], { sora_deflect_impact: 1 });
    out.deflectFull = dfl([true, true], { sora_deflect_impact: 1 });
    out.deflectNone = dfl([true], {});
    const ddef = D.SKILLS.sora_deflect_impact;
    out.deflectKind = { kind: ddef.kind, fp: ddef.fpCost, reflect: ddef.effects[0].reflectPct, type: ddef.effects[0].reflectDmgType };
    // Nilai dibaca dari SKILLS (bukan angka di kode): reflectPct uji 40
    const keepR = ddef.effects[0].reflectPct;
    ddef.effects[0].reflectPct = 40;
    out.deflect40 = dfl([true], { sora_deflect_impact: 1 });
    ddef.effects[0].reflectPct = keepR;

    // Ikatan Balasan Nata: follow-up saat Sora parry penuh (power per level dari SKILLS)
    const link = (mask, target, lv) => {
      const B = __u.start(boss, ["sora", "nata"], bossEnc, (B) => { big(B); B.allies[1].skills = { nata_u_link: lv }; });
      T.attack(0, __u.move(mask.length), target);
      const P = __u.parry(mask);
      const r = { full: P.fullParry, link: P.fullParryFx ? P.fullParryFx.nataLink : null };
      Tempur.stop(); return r;
    };
    out.linkFull = link([true], "sora", 2);
    out.linkPartial = link([true, false], "sora", 2);
    out.linkOnNata = link([true], "nata", 2);
    out.linkPow = D.SKILLS.nata_u_link.effects[0].followUpPowerByLv;

    // Garis Takdir (shiori_u_key): serangan berikutnya ke Shiori otomatis sukses penuh -> serangan balik
    B = __u.start(boss, ["sora", "shiori"], bossEnc, (B) => { big(B); });
    const sh = B.allies[1];
    T.skillGraded("shiori", "shiori_u_key", 0, "MISS");
    const charges = sh.autoFullParry;
    // AOE tidak dihitung "serangan ke Shiori": tanpa auto, muatan tetap
    T.attack(0, __u.move(1, { target: "AOE" }), "sora");
    P = __u.parry([false]);
    const aoe = { auto: P.beats[0].auto, charges: sh.autoFullParry };
    let shp = sh.hp;
    T.attack(0, __u.move(3), "shiori");
    P = __u.parry([false, false, false]); // tanpa masukan sama sekali
    out.key = { charges, aoe, full: P.fullParry, auto: P.beats.map((b) => b.auto), riposte: P.riposte && P.riposte.actorId, dmg: shp - sh.hp, left: sh.autoFullParry, autoParry: P.autoParry };
    shp = sh.hp;
    T.attack(0, __u.move(1), "shiori");
    P = __u.parry([false]);
    out.keyAfter = { full: P.fullParry, dmg: shp - sh.hp };
    out.keyData = D.SKILLS.shiori_u_key.effects[1];
    Tempur.stop();

    // Gaya Perisai: ketukan gagal -10/20/30% (failMitigatePctByLv), hanya tangan kiri SHIELD
    const shield = (lv, hand) => {
      const B = __u.start(boss, ["sora"], bossEnc, (B) => { big(B); const so = B.allies[0]; so.leftHand = hand; if (lv) so.skills = { sora_style_shield: lv }; });
      const so = B.allies[0]; const hp0 = so.hp;
      T.attack(0, __u.move(1), "sora"); __u.parry([false]);
      const d = hp0 - so.hp; Tempur.stop(); return d;
    };
    const d0 = shield(0, "SHIELD");
    out.shield = { d0, l1: shield(1, "SHIELD"), l2: shield(2, "SHIELD"), l3: shield(3, "SHIELD"), freeHand: shield(3, "FREE_HAND"),
      exp: [10, 20, 30].map((p) => Math.max(1, Math.round(d0 * (1 - p / 100)))), data: D.SKILLS.sora_style_shield.effects[1] };

    // Balanced II/III: serangan dasar yang kena +1 FP tambahan (total +2); meleset = 0
    const bal = (tier, miss) => {
      __u.rng(miss ? 0.01 : 0.5);
      const B = __u.start(boss, ["sora"], bossEnc, (B) => { const so = B.allies[0]; so.stance = "BALANCED"; so.stanceTier = tier; if (miss) B.enemies[0].baseEva = 99; });
      const so = B.allies[0]; const fp0 = so.fp;
      T.basicAttack("sora", 0);
      const d = so.fp - fp0; Tempur.stop(); __u.rng(0.5); return d;
    };
    out.balanced = { t1: bal(1, false), t2: bal(2, false), t3: bal(3, false), t2miss: bal(2, true) };
    out.balancedData = { t1: D.STANCES.BALANCED.tiers["1"].basicFpGain, t2: D.STANCES.BALANCED.tiers["2"].basicFpGain, t3: D.STANCES.BALANCED.tiers["3"].basicFpGain };
    // Balanced III: satu ketukan gagal tanpa damage, sekali per laga
    B = __u.start(boss, ["sora"], bossEnc, (B) => { big(B); B.allies[0].stance = "BALANCED"; B.allies[0].stanceTier = 3; });
    const so3 = B.allies[0];
    let h0 = so3.hp;
    T.attack(0, __u.move(2), "sora"); P = __u.parry([false, false]);
    const first = { dmg: h0 - so3.hp, nd: P.failNoDamage };
    h0 = so3.hp;
    T.attack(0, __u.move(1), "sora"); __u.parry([false]);
    out.balanced3 = { first, second: h0 - so3.hp };
    Tempur.stop();

    // PARRY_MOD: feintSlowPct (ketukan tipuan diperlambat), fpOnParry, dari efek aktif & pasif
    const feint = (prep) => {
      const B = __u.start(boss, ["sora"], bossEnc, (B) => { big(B); if (prep) prep(B.allies[0]); });
      T.attack(0, __u.move(0, { beats: [{ tempo: "NORMAL", holdMax: 400 }, { tempo: "NORMAL" }] }), "sora");
      const P = B.parry;
      T.stepParryTo(P.beats[0].start + 1);
      const r = { swing: P.beats[0].swing, strike: P.beats[0].strikeAt, next: P.beats[1].start, slow: P.beats[0].feintSlowPct || 0, winEnd: P.beats[0].winEnd };
      __u.parry(); Tempur.stop(); return r;
    };
    out.feintBase = feint(null);
    out.feintTemp = feint((so) => { so.tempParryMod = { feintSlowPct: 35, turns: 1 }; });
    out.feintPassive = feint((so) => { so.skills = { sora_feint_read: 2 }; });
    out.swingNormal = D.BEAT_TEMPOS.NORMAL.swing;
    // shiori_u_slow (aktif, ALL_ALLIES) memasang feintSlowPct dari SKILLS
    B = __u.start(boss, ["sora", "shiori"], bossEnc, big);
    T.skillGraded("shiori", "shiori_u_slow", 0, "MISS");
    out.slowSkill = { sora: B.allies[0].tempParryMod && B.allies[0].tempParryMod.feintSlowPct, data: D.SKILLS.shiori_u_slow.effects[0].feintSlowPct };
    Tempur.stop();
    const fpp = (prep) => {
      const B = __u.start(boss, ["sora"], bossEnc, (B) => { big(B); if (prep) prep(B.allies[0]); });
      const so = B.allies[0]; const f0 = so.fp;
      T.attack(0, __u.move(2), "sora"); __u.parry([true, false]);
      const d = so.fp - f0; Tempur.stop(); return d;
    };
    out.fpOnParry = { base: fpp(null), temp: fpp((so) => { so.tempParryMod = { fpOnParry: 2, turns: 1 }; }) };
    // failMitigatePct sementara + pasif dijumlah (maks 100)
    out.failMitTemp = shield(0, "SHIELD");
    __u.rng(null);
    return out;
  });
  check("Razor Timing (PE-10a): atkPctByLv 8/14/20 di data, trigger ON_FULL_PARRY, breakChanceByLv dan breakVal terhapus",
    px.razorData.trigger === "ON_FULL_PARRY" && JSON.stringify(px.razorData.atkPctByLv) === "[8,14,20]" && px.razorData.breakChanceByLv === undefined && px.razorData.breakVal === undefined, px.razorData);
  check("Razor Timing (PE-10a): parry penuh = ATK +8/14/20% 1 giliran, Break tetap",
    px.razor.every((r, i) => r.full && r.d === 0 && r.fx.length === 1 && JSON.stringify(r.buff) === JSON.stringify([[[8, 14, 20][i], 1]])), px.razor);
  check("Razor Timing Lv 3: crit pasti di giliran Sora berikutnya (Lv 1/2 tidak)", px.razor[2].crit === true && px.razor[0].crit === false && px.razor[1].crit === false, px.razor.map((r) => r.crit));
  check("Razor Timing: parry tidak penuh = tanpa efek; 3 ketukan penuh = satu kali (+20%)",
    !px.razorPartial.full && px.razorPartial.d === 0 && !px.razorPartial.crit && px.razorPartial.buffs === 0 && px.razor3beats.full && px.razor3beats.d === 0 && JSON.stringify(px.razor3beats.buff) === "[20]", [px.razorPartial, px.razor3beats]);
  check("Crit pasti terpakai di giliran Sora berikutnya (x1,5), lalu habis",
    px.critNext.flagAfter && px.critNext.armed && px.critNext.buffTurn1 === 1 && px.critNext.used && Math.abs(px.critNext.ratio - 1.5) < 0.03, px.critNext);
  check("PE-10a: parry penuh + Razor + Vanguard III + Exposed + Ikatan Balasan = Break tetap, follow-up Nata tetap memberi damage",
    px.cap.full && px.cap.d === 0 && px.cap.nata && px.cap.nata.dmg > 0, px.cap);
  check("Vanguard III (PE-10a): pantul 15% tiap ketukan yang ditangkis, Break tetap; Vanguard II tidak; breakOnFullParry terhapus",
    JSON.stringify(px.vanguard.t3) === '{"d":0,"refl":[[15,true]]}' && JSON.stringify(px.vanguard.t2) === '{"d":0,"refl":[]}' && px.vanguard.data.breakOnFullParry === undefined && px.vanguard.data.reflectPct === 15, px.vanguard);
  check("Deflect Impact: pantul 25% per ketukan sukses (ON_PARRY_BEAT), AV tidak bergeser bila tidak penuh",
    px.deflectPartial.reflects.length === 1 && px.deflectPartial.reflects[0].pct === 25 && px.deflectPartial.reflects[0].ok && px.deflectPartial.avDelta === 0 && px.deflectPartial.enemyDmg > 0, px.deflectPartial);
  check("Deflect Impact: parry penuh = 2 pantulan + AV diri -15% (avShiftSelfPct, ON_FULL_PARRY)",
    px.deflectFull.full && px.deflectFull.reflects.length === 2 && Math.abs(px.deflectFull.avDelta - px.deflectFull.avExp) <= 1 &&
    JSON.stringify(px.deflectFull.avSelf) === '[{"id":"sora","pct":-15}]', px.deflectFull);
  check("Deflect Impact: KEYSTONE tanpa FP, nilai dari SKILLS (uji 40% terbaca); tanpa skill = tanpa pantulan",
    px.deflectKind.kind === "KEYSTONE" && px.deflectKind.fp === undefined && px.deflectKind.type === "BLUNT" &&
    px.deflect40.reflects.length === 1 && px.deflect40.reflects[0].pct === 40 && px.deflectNone.reflects.length === 0, { k: px.deflectKind, r40: px.deflect40.reflects, none: px.deflectNone.reflects });
  check("Ikatan Balasan: follow-up Nata saat Sora parry penuh (power Lv2 dari SKILLS)",
    px.linkFull.full && px.linkFull.link && px.linkFull.link.power === px.linkPow[1] && px.linkFull.link.dmg > 0, px.linkFull);
  check("Ikatan Balasan: tidak saat parry tidak penuh / saat Nata yang ditangkis", !px.linkPartial.link && px.linkOnNata.full && !px.linkOnNata.link, [px.linkPartial, px.linkOnNata]);
  check("Garis Takdir: semua ketukan ke Shiori otomatis sukses, dihitung parry penuh + serangan balik, muatan habis",
    px.keyData.autoFullParryCharges === 1 && px.key.charges === 1 && px.key.full && px.key.auto.every(Boolean) && px.key.riposte === "shiori" &&
    px.key.dmg === 0 && px.key.left === 0 && JSON.stringify(px.key.autoParry) === '["shiori"]', px.key);
  check("Garis Takdir: AOE tidak memakai muatan; serangan sesudahnya normal (gagal = damage)",
    px.key.aoe.auto === false && px.key.aoe.charges === 1 && !px.keyAfter.full && px.keyAfter.dmg > 0, { aoe: px.key.aoe, after: px.keyAfter });
  check("Gaya Perisai: ketukan gagal -10/20/30% (failMitigatePctByLv), tanpa efek bila bukan SHIELD",
    JSON.stringify(px.shield.data.failMitigatePctByLv) === "[10,20,30]" && px.shield.l1 === px.shield.exp[0] && px.shield.l2 === px.shield.exp[1] &&
    px.shield.l3 === px.shield.exp[2] && px.shield.freeHand === px.shield.d0, px.shield);
  check("Balanced II/III: serangan dasar kena +2 FP (I = +1), meleset 0; basicFpGain lama terhapus",
    px.balanced.t1 === 1 && px.balanced.t2 === 2 && px.balanced.t3 === 2 && px.balanced.t2miss === 0 &&
    px.balancedData.t1 === undefined && px.balancedData.t2 === undefined && px.balancedData.t3 === undefined, [px.balanced, px.balancedData]);
  check("Balanced III: satu ketukan gagal tanpa damage, sekali per laga",
    px.balanced3.first.dmg > 0 && JSON.stringify(px.balanced3.first.nd) === '["sora"]' && px.balanced3.second > 0, px.balanced3);
  check("PARRY_MOD.feintSlowPct: ayunan ketukan tipuan diperlambat (aktif 35%, pasif Bacaan Feint Lv2 20%), ketukan sesudahnya ikut bergeser",
    px.feintBase.swing === px.swingNormal && px.feintTemp.swing === Math.round(px.swingNormal * 1.35) && px.feintTemp.strike - px.feintBase.strike === px.feintTemp.swing - px.feintBase.swing &&
    px.feintTemp.next - px.feintBase.next === px.feintTemp.swing - px.feintBase.swing && px.feintPassive.swing === Math.round(px.swingNormal * 1.2) && px.feintPassive.slow === 20, [px.feintBase, px.feintTemp, px.feintPassive]);
  check("shiori_u_slow memasang feintSlowPct dari SKILLS ke seluruh party", px.slowSkill.sora === px.slowSkill.data && px.slowSkill.data === 35, px.slowSkill);
  check("PARRY_MOD.fpOnParry: FP tambahan per ketukan sukses", px.fpOnParry.base === 1 && px.fpOnParry.temp === 3, px.fpOnParry);
  check("Sisa istilah/angka lama parry tidak ada di tempur.js (ON_PERFECT_PARRY, goodMit, razorLv, applyLegacyParryHooks, basicFpGain)",
    !/ON_PERFECT_PARRY|goodMit|razorLv|nataLinkLv|applyLegacyParryHooks|basicFpGain|autoPerfectParry|reflectPct \+= 25/.test(src));
  const dataSrc = fs.readFileSync(path.join(ROOT, "js", "data_master.js"), "utf8");
  check("Data: tanpa ON_PERFECT_PARRY / ON_SORA_PERFECT_PARRY / goodGuardMitigate / autoPerfectParryCharges / freeZeroGuardOnce",
    !/ON_PERFECT_PARRY|ON_SORA_PERFECT_PARRY|goodGuardMitigate|autoPerfectParryCharges|freeZeroGuardOnce|basicFpGain/.test(dataSrc));

  // ---------------------------------------------------------------- 2. Shift
  console.log("2. Shift musuh");
  const sh = await page.evaluate(() => {
    const T = Tempur._test, D = AeternaData, R = T.rules;
    const out = {};
    __u.rng(0.5);
    const fair = (beats) => beats.every((b) => b.swing >= R.minSwingMs && b.gap >= R.minGapMs);
    const sched = (u) => (u.moveIds || []).map((id) => T.buildBeatSchedule(D.MONSTER_MOVES[id].beats, { tempoMult: u.tempoMult })).filter(Boolean);
    // AFTER_BROKEN, tempo x0,85, sekali saja. Sejak TU-4c tidak ada bos resmi yang memakainya: bos uji di memori.
    D.EXTRA_BOSSES.eboss_uji_broken = Object.assign({}, D.EXTRA_BOSSES.eboss_l5, { id: "eboss_uji_broken", shift: { on: "AFTER_BROKEN", tempoMult: 0.85 } });
    let B = __u.start([{ bossId: "eboss_uji_broken", level: 5 }], ["sora"], { isBoss: true, canFlee: false });
    let e = B.enemies[0];
    const before = { tempo: e.tempoMult, done: e.shiftDone };
    e.breakGauge = 1; T.applyBreakDamage(e, 1);
    const whileBroken = { tempo: e.tempoMult, done: e.shiftDone, broken: e.broken };
    let guard = 0;
    while (e.broken && guard++ < 30) { T.nextTurn(); if (B.parry) __u.parry(); }
    const after = { tempo: e.tempoMult, done: e.shiftDone, broken: e.broken, banner: (B.banner && B.banner.text) || "", queue: B.bannerQueue.map((x) => x.text) };
    // Broken kedua: tidak terpicu lagi
    e.breakGauge = 1; T.applyBreakDamage(e, 1);
    guard = 0;
    while (e.broken && guard++ < 30) { T.nextTurn(); if (B.parry) __u.parry(); }
    T.attack(0, "mv_eboss_l5_pounce", "sora");
    const P = B.parry;
    const tp = D.BEAT_TEMPOS[String(D.MONSTER_MOVES.mv_eboss_l5_pounce.beats[0].tempo || "NORMAL").toUpperCase()] || D.BEAT_TEMPOS.NORMAL;
    const bw = D.MONSTER_MOVES.mv_eboss_l5_pounce.beats[0];
    const expW = Math.round((typeof bw.windup === "number" ? bw.windup : tp.windup) * 0.85);
    out.eboss = { before, whileBroken, after, log: B.shiftLog.length, tempo2: e.tempoMult, w: P.beats[0].windup, expW, fair: sched(e).every(fair), data: D.EXTRA_BOSSES.eboss_uji_broken.shift };
    __u.parry();
    Tempur.stop();
    delete D.EXTRA_BOSSES.eboss_uji_broken;

    // eboss_l5 (data resmi TU-4c): HP_BELOW 50 -> tambah mv_eboss_l5_hunt, tempo x0,9
    B = __u.start([{ bossId: "eboss_l5", level: 5 }], ["sora"], { isBoss: true, canFlee: false });
    e = B.enemies[0];
    const h0 = { has: e.moveIds.indexOf("mv_eboss_l5_hunt") >= 0, tempo: e.tempoMult };
    T.damage(e, e.hp - Math.floor(e.maxHp * 0.6));
    const h60 = { done: e.shiftDone };
    B.actionSeq++;
    T.damage(e, e.hp - Math.floor(e.maxHp * 0.4));
    out.e5 = { h0, h60, done: e.shiftDone, has: e.moveIds.indexOf("mv_eboss_l5_hunt") >= 0, tempo: e.tempoMult, moves: e.moveIds.slice(),
      fair: sched(e).every(fair), data: D.EXTRA_BOSSES.eboss_l5.shift, gates: D.EXTRA_BOSSES.eboss_l5.phaseGates };
    Tempur.stop();

    // boss_l10: HP_BELOW 50 -> tambah mv_boss_l10_charge, buang mv_boss_l10_roar, tempo x0,9, sekali
    B = __u.start([{ bossId: "boss_l10", level: 10 }], ["sora"], { isBoss: true, canFlee: false });
    e = B.enemies[0];
    const b0 = { has: e.moveIds.indexOf("mv_boss_l10_charge") >= 0, tempo: e.tempoMult };
    T.damage(e, e.hp - Math.floor(e.maxHp * 0.6));
    const at60 = { done: e.shiftDone };
    B.actionSeq++;
    T.damage(e, e.hp); // tertahan di gerbang 50%
    const atGate = { hp: e.hp, gate: Math.floor(e.maxHp * 0.5), done: e.shiftDone };
    B.actionSeq++;
    T.damage(e, 5); // di bawah 50%
    const below = { done: e.shiftDone, has: e.moveIds.indexOf("mv_boss_l10_charge") >= 0, tempo: e.tempoMult, moves: e.moveIds.slice() };
    B.actionSeq++;
    T.damage(e, 5);
    out.l10 = { b0, at60, atGate, below, log: B.shiftLog.length, fair: sched(e).every(fair), data: D.LABYRINTH_BOSSES.boss_l10.shift };
    Tempur.stop();

    // mon_z1_raider_chief (mini bos): HP_BELOW 50 -> tempo x0,85, batas keadilan tetap
    B = __u.start([{ speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 5 }], ["sora"]);
    e = B.enemies[0];
    const c0 = e.tempoMult;
    T.damage(e, e.hp - Math.floor(e.maxHp * 0.5)); // tepat di 50%: belum di bawah
    const cAt = e.shiftDone;
    T.damage(e, 2);
    out.chief = { c0, cAt, tempo: e.tempoMult, done: e.shiftDone, fair: sched(e).every(fair) };
    Tempur.stop();

    // Elite: tempoMult sendiri x shift, batas setelah semua pengali (spesies uji di memori)
    D.MONSTER_SPECIES.mon_uji_shift = { id: "mon_uji_shift", archetypeId: "arch_beast", zone: 1, role: "MOB", name: "Uji Shift",
      weak: ["SLASH"], resist: [], statMod: {}, moves: ["mv_z1_wolf_bite", "mv_z1_wolf_claw"],
      elite: { name: "Uji Shift Elite", tempoMult: 0.9, statMod: { hp: 1.5, atk: 2 }, addMoves: ["mv_z1_wolf_pounce"] },
      shift: { on: "HP_BELOW", hpPct: 50, tempoMult: 0.5, removeMoves: ["mv_z1_wolf_bite"] } };
    B = __u.start([{ speciesId: "mon_uji_shift", tier: "ELITE", level: 3 }], ["sora"]);
    e = B.enemies[0];
    const el0 = { tempo: e.tempoMult, moves: e.moveIds.slice() };
    T.damage(e, e.hp - Math.floor(e.maxHp * 0.4));
    T.attack(0, "mv_z1_wolf_claw", "sora");
    const Pb = B.parry.beats.map((b) => ({ swing: b.swing, gap: b.gap, windup: b.windup }));
    __u.parry();
    out.eliteShift = { el0, tempo: e.tempoMult, moves: e.moveIds.slice(), beats: Pb, fair: sched(e).every(fair) };
    Tempur.stop();
    delete D.MONSTER_SPECIES.mon_uji_shift;

    // elite.statMod & elite.addMoves (data resmi: Lendir Embun Pekat hp x1,2 + mv_z1_slime_burst)
    const L = 3, Z = 1;
    const M = D.ENEMY_CLASS_MULTS.ELITE;
    const sc = D.DYNAMIC_SCALING["1"];
    const baseHp = 75 + L * 28 + Z * Z * 18;
    B = __u.start([{ speciesId: "mon_z1_slime", tier: "ELITE", level: L }], ["sora"]);
    const se = { hp: B.enemies[0].maxHp, moves: B.enemies[0].moveIds.slice() };
    Tempur.stop();
    B = __u.start([{ speciesId: "mon_z1_slime", level: L }], ["sora"]);
    const sm = { moves: B.enemies[0].moveIds.slice() };
    Tempur.stop();
    B = __u.start([{ speciesId: "mon_z1_slime", tier: "MINI_BOSS", level: L }], ["sora"]);
    const smb = { hp: B.enemies[0].maxHp, exp: Math.round(baseHp * D.ENEMY_CLASS_MULTS.MINI_BOSS.hp * D.ENEMY_TIER_DEFAULTS.MINI_BOSS.hpMult * sc) }; // PE-10a: x hpMult tingkat
    Tempur.stop();
    out.eliteMod = { hp: se.hp, exp: Math.round(baseHp * M.hp * D.ENEMY_TIER_DEFAULTS.ELITE.hpMult * 1.2 * sc), data: D.MONSTER_SPECIES.mon_z1_slime.elite,
      eliteHasBurst: se.moves.indexOf("mv_z1_slime_burst") >= 0, mobHasBurst: sm.moves.indexOf("mv_z1_slime_burst") >= 0, smb };
    __u.rng(null);
    return out;
  });
  check("eboss_l5 (HP_BELOW 50, TU-4c): belum di 60%; di bawah 50% -> tambah mv_eboss_l5_hunt, tempo x0,9, tanpa phaseGates",
    sh.e5.data.on === "HP_BELOW" && sh.e5.data.hpPct === 50 && !sh.e5.gates && !sh.e5.h0.has && sh.e5.h0.tempo === 1 && !sh.e5.h60.done && sh.e5.done && sh.e5.has &&
    sh.e5.moves.length === 5 && Math.abs(sh.e5.tempo - 0.9) < 1e-9 && sh.e5.fair, sh.e5);
  check("AFTER_BROKEN (bos uji): tidak berubah sebelum/selama Broken; bangkit dari Broken pertama -> tempo x0,85",
    sh.eboss.data.on === "AFTER_BROKEN" && sh.eboss.before.tempo === 1 && !sh.eboss.before.done && sh.eboss.whileBroken.broken && !sh.eboss.whileBroken.done &&
    !sh.eboss.after.broken && sh.eboss.after.done && Math.abs(sh.eboss.after.tempo - 0.85) < 1e-9, sh.eboss);
  check("Shift sekali saja (Broken kedua tidak memicu lagi); jurus berikut memakai tempo baru",
    sh.eboss.log === 1 && Math.abs(sh.eboss.tempo2 - 0.85) < 1e-9 && sh.eboss.w === sh.eboss.expW, sh.eboss);
  check("Banner shift tampil", /BERUBAH POLA/.test(sh.eboss.after.banner) || sh.eboss.after.queue.some((t) => /BERUBAH POLA/.test(t)), sh.eboss.after);
  // PE-8b-3: gerbang yang tertahan di ambang 50% dihitung "sudah di bawah" -> shift berlaku tepat di gerbang.
  check("boss_l10 (HP_BELOW 50): belum di 60%; tepat di gerbang (tertahan di ambang) -> tambah mv_boss_l10_charge, buang roar, tempo x0,9, sekali",
    !sh.l10.b0.has && !sh.l10.at60.done && sh.l10.atGate.hp === sh.l10.atGate.gate && sh.l10.atGate.done &&
    sh.l10.below.done && sh.l10.below.has && Math.abs(sh.l10.below.tempo - 0.9) < 1e-9 && sh.l10.log === 1 &&
    sh.l10.below.moves.indexOf("mv_boss_l10_roar") < 0, sh.l10);
  check("mon_z1_raider_chief (HP_BELOW 50): tempo x0,85", sh.chief.c0 === 1 && !sh.chief.cAt && sh.chief.done && Math.abs(sh.chief.tempo - 0.85) < 1e-9, sh.chief);
  check("Batas keadilan setelah shift: swing >= 160, gap >= 200 (eboss_l5, boss_l10, raider_chief)", sh.eboss.fair && sh.l10.fair && sh.chief.fair, [sh.eboss.fair, sh.l10.fair, sh.chief.fair]);
  check("Elite x shift: elite.tempoMult 0,9 x shift 0,5 = 0,45; removeMoves dihapus; swing/gap tetap di batas",
    Math.abs(sh.eliteShift.el0.tempo - 0.9) < 1e-9 && Math.abs(sh.eliteShift.tempo - 0.45) < 1e-9 && sh.eliteShift.moves.indexOf("mv_z1_wolf_bite") < 0 &&
    sh.eliteShift.el0.moves.indexOf("mv_z1_wolf_pounce") >= 0 && sh.eliteShift.beats.every((b) => b.swing >= 160 && b.gap >= 200) && sh.eliteShift.fair, sh.eliteShift);
  check("elite.statMod dibaca (Lendir Embun Pekat hp x1,2), hanya tier ELITE (FIX-6: x hpMult ELITE 1,25)", sh.eliteMod.hp === sh.eliteMod.exp && sh.eliteMod.data.statMod.hp === 1.2 && sh.eliteMod.smb.hp === sh.eliteMod.smb.exp, sh.eliteMod);
  check("elite.addMoves dibaca (ELITE punya mv_z1_slime_burst, MOB tidak)", sh.eliteMod.eliteHasBurst && !sh.eliteMod.mobHasBurst, sh.eliteMod);

  // ---------------------------------------------------------------- 3. Gerbang fase
  console.log("3. Gerbang fase");
  const pg = await page.evaluate(() => {
    const T = Tempur._test, D = AeternaData;
    const out = {};
    __u.rng(0.5);
    // boss_l10 dengan onPhaseGate: phaseNum 1, info, HP ditahan, jeda sampai resume
    const calls = [];
    let resumeFn = null;
    let B = __u.start([{ bossId: "boss_l10", level: 10 }], ["sora"], { isBoss: true, canFlee: false,
      onPhaseGate: (n, resume, info) => { calls.push({ n, info }); resumeFn = resume; } });
    let e = B.enemies[0];
    e.breakGauge = 4;
    const gateHp = Math.floor(e.maxHp * 0.5);
    T.damage(e, e.hp - gateHp + 500);
    const sameAction = T.damage(e, 300); // sisa aksi yang sama hangus
    const held = { hp: e.hp, gateHp, gauge: e.breakGauge, phase: B.phase, paused: B.paused, sameAction };
    const tc0 = B.turnCount;
    T.nextTurn(); // ditahan selama jeda
    held.turnHeld = B.turnCount === tc0 && B.heldTurn === true;
    resumeFn();
    held.afterResume = { paused: B.paused, phase: B.phase, pending: B.manualPendingTurn > 0 };
    T.nextTurn(); if (B.parry) __u.parry();
    B.actionSeq++;
    T.damage(e, 200); // aksi baru: damage kembali masuk, gerbang tidak dipanggil lagi
    held.later = { hp: e.hp, below: e.hp < gateHp };
    out.l10 = { calls, held, triggered: e.phaseTriggered.slice() };
    Tempur.stop();

    // Bos uji gerbang [33, 66] (tidak urut di data) -> 66 = fase 1, 33 = fase 2; sekali per gerbang
    D.LABYRINTH_BOSSES.boss_uji_pg = { id: "boss_uji_pg", zone: 1, name: "Bos Uji Gerbang", archetypeId: "arch_beast", weak: ["SLASH"], resist: [],
      breakGauge: 6, slots: 2, phaseGates: [33, 66], blindFight: false, specialRules: [] };
    const calls2 = [];
    B = __u.start([{ bossId: "boss_uji_pg", level: 10 }], ["sora"], { isBoss: true, canFlee: false,
      onPhaseGate: (n, resume, info) => { calls2.push({ n, pct: info.gatePct }); resume(); } });
    e = B.enemies[0];
    T.damage(e, e.hp); // lewat 66 dan 33 sekaligus: berhenti di 66
    const at66 = e.hp === Math.floor(e.maxHp * 0.66);
    B.actionSeq++;
    T.damage(e, e.hp);
    const at33 = e.hp === Math.floor(e.maxHp * 0.33);
    B.actionSeq++;
    T.damage(e, 10);
    B.actionSeq++;
    T.damage(e, 10);
    out.two = { calls: calls2, at66, at33, gates: e.phaseGates.slice() };
    // Broken saat gerbang: tidak batal, Break tidak terisi
    Tempur.stop();
    B = __u.start([{ bossId: "boss_uji_pg", level: 10 }], ["sora"], { isBoss: true, canFlee: false, onPhaseGate: (n, r) => r() });
    e = B.enemies[0];
    e.breakGauge = 1; T.applyBreakDamage(e, 1);
    B.actionSeq++;
    T.damage(e, e.hp);
    out.broken = { broken: e.broken, gauge: e.breakGauge, phases: e.phaseTriggered.length };
    Tempur.stop();

    // Tanpa onPhaseGate (bos uji / panel TES): banner saja, langsung lanjut
    B = __u.start([{ bossId: "boss_uji_pg", level: 10 }], ["sora"], { isBoss: true, canFlee: false });
    e = B.enemies[0];
    T.damage(e, e.hp);
    out.noCb = { paused: B.paused, phase: B.phase, banner: B.banner && B.banner.text, log: B.phaseGateLog.map((x) => ({ n: x.phaseNum, called: x.called })) };
    T.nextTurn();
    out.noCb.advanced = B.turnCount === 1;
    Tempur.stop();
    delete D.LABYRINTH_BOSSES.boss_uji_pg;
    __u.rng(null);
    return out;
  });
  check("onPhaseGate: boss_l10 gerbang 50% = phaseNum 1, info gatePct 50 + adegan HOLLOW, dipanggil sekali",
    pg.l10.calls.length === 1 && pg.l10.calls[0].n === 1 && pg.l10.calls[0].info.gatePct === 50 && pg.l10.calls[0].info.cutscene === "HOLLOW" && JSON.stringify(pg.l10.triggered) === "[0]", pg.l10.calls);
  check("HP ditahan di ambang; sisa damage aksi yang sama hangus; Break tidak terisi", pg.l10.held.hp === pg.l10.held.gateHp && pg.l10.held.sameAction === 0 && pg.l10.held.gauge === 4, pg.l10.held);
  check("Tempur menunggu resume(): jeda PHASE_PAUSE, giliran ditahan, lanjut sesudah resume",
    pg.l10.held.phase === "PHASE_PAUSE" && pg.l10.held.paused && pg.l10.held.turnHeld && !pg.l10.held.afterResume.paused && pg.l10.held.afterResume.pending, pg.l10.held);
  check("Aksi berikutnya: damage masuk lagi, gerbang tidak terpanggil dua kali", pg.l10.held.later.below && pg.l10.calls.length === 1, pg.l10.held.later);
  check("Gerbang [33, 66] diurutkan: 66 = fase 1, 33 = fase 2, masing-masing sekali, HP ditahan di tiap ambang",
    JSON.stringify(pg.two.calls) === '[{"n":1,"pct":66},{"n":2,"pct":33}]' && pg.two.at66 && pg.two.at33 && JSON.stringify(pg.two.gates) === "[0.66,0.33]", pg.two);
  check("Gerbang saat Broken: Broken tidak batal, Break tidak terisi", pg.broken.broken && pg.broken.gauge === 0 && pg.broken.phases === 1, pg.broken);
  check("Tanpa onPhaseGate: banner saja, langsung lanjut", !pg.noCb.paused && pg.noCb.phase !== "PHASE_PAUSE" && /BABAK 2/.test(pg.noCb.banner || "") &&
    JSON.stringify(pg.noCb.log) === '[{"n":1,"called":false}]' && pg.noCb.advanced, pg.noCb);

  // ---------------------------------------------------------------- 4. Aturan bos (data uji)
  console.log("4. Aturan bos (data uji)");
  const rules = await page.evaluate(async () => {
    const T = Tempur._test, D = AeternaData;
    const out = {};
    __u.rng(0.5);
    const mk = (id, extra) => { D.LABYRINTH_BOSSES[id] = Object.assign({ id, zone: 1, name: id, archetypeId: "arch_beast", weak: ["SLASH"], resist: [], breakGauge: 6, slots: 2, phaseGates: [], blindFight: false, specialRules: [] }, extra); };
    const enc = { isBoss: true, canFlee: false };
    // ISOLATION_1V1_AT_50: gerbang [66, 50, 33] -> di gerbang 50 (fase 2), bukan 66
    mk("boss_uji_iso", { phaseGates: [66, 50, 33], specialRules: ["ISOLATION_1V1_AT_50"] });
    let calls = [];
    let B = __u.start([{ bossId: "boss_uji_iso", level: 10 }], ["sora", "toma"], Object.assign({ onPhaseGate: (n, r, i) => { calls.push([n, i.gatePct, i.isolation]); r(); } }, enc));
    let e = B.enemies[0];
    T.damage(e, e.hp); const iso66 = B.isolated1v1;
    B.actionSeq++; T.damage(e, e.hp); const iso50 = { iso: B.isolated1v1, allies: B.allies.map((a) => a.id), bench: B.benchedAllies.map((a) => a.id) };
    out.iso = { iso66, iso50, calls };
    Tempur.stop();
    // Data Zona 9 resmi [66, 33] tanpa gerbang 50: aturan di gerbang pertama di bawah 50 (33), bukan 66
    mk("boss_uji_iso2", { phaseGates: D.LABYRINTH_BOSSES.boss_l90.phaseGates.slice(), specialRules: ["ISOLATION_1V1_AT_50"] });
    calls = [];
    B = __u.start([{ bossId: "boss_uji_iso2", level: 10 }], ["sora", "toma"], Object.assign({ onPhaseGate: (n, r, i) => { calls.push([n, i.gatePct, i.isolation]); r(); } }, enc));
    e = B.enemies[0];
    T.damage(e, e.hp); const a66 = B.isolated1v1;
    B.actionSeq++; T.damage(e, e.hp); const a33 = B.isolated1v1;
    out.iso2 = { a66, a33, calls, gates: D.LABYRINTH_BOSSES.boss_l90.phaseGates.slice(), rules: D.LABYRINTH_BOSSES.boss_l90.specialRules.slice() };
    Tempur.stop();
    // PHASE_CUTSCENE_50 (Zona 6 resmi: gerbang 66/33): adegan di gerbang 33; PHASE_CUTSCENE_33 di 33
    mk("boss_uji_cut", { phaseGates: D.LABYRINTH_BOSSES.boss_l60.phaseGates.slice(), specialRules: ["PHASE_CUTSCENE_50_ZEROSUM"] });
    calls = [];
    B = __u.start([{ bossId: "boss_uji_cut", level: 10 }], ["sora"], Object.assign({ onPhaseGate: (n, r, i) => { calls.push([n, i.gatePct, i.cutscene]); r(); } }, enc));
    e = B.enemies[0];
    T.damage(e, e.hp); B.actionSeq++; T.damage(e, e.hp);
    out.cut = { calls, l60: { gates: D.LABYRINTH_BOSSES.boss_l60.phaseGates.slice(), rules: D.LABYRINTH_BOSSES.boss_l60.specialRules.slice() } };
    Tempur.stop();
    mk("boss_uji_cut33", { phaseGates: [66, 33], specialRules: ["PHASE_CUTSCENE_33_KAGEROU"] });
    calls = [];
    B = __u.start([{ bossId: "boss_uji_cut33", level: 10 }], ["sora"], Object.assign({ onPhaseGate: (n, r, i) => { calls.push([n, i.gatePct, i.cutscene]); r(); } }, enc));
    e = B.enemies[0];
    T.damage(e, e.hp); B.actionSeq++; T.damage(e, e.hp);
    out.cut33 = calls;
    Tempur.stop();

    // RAID_PRESSURE_DIVE: ketukan AOE gagal -> damage tekanan pressurePct % Max HP lewat dealDamageToUnit
    mk("boss_uji_raid", { specialRules: ["RAID_PRESSURE_DIVE"], pressurePct: 10 });
    B = __u.start([{ bossId: "boss_uji_raid", level: 10 }], ["sora", "toma"], enc);
    const toma = B.allies[1];
    toma.shield = 999999; toma.shieldTurns = 5; // tekanan juga diserap Shield = jalur damage yang sama
    T.attack(0, __u.move(1, { target: "AOE" }), "sora");
    let P = __u.parry([false]);
    out.raidFail = { pressure: P.pressure, exp: Math.round(99999 * 0.1), tomaHp: toma.hp };
    T.attack(0, __u.move(1, { target: "AOE" }), "sora");
    P = __u.parry([true]);
    out.raidOk = P.pressure || [];
    T.attack(0, __u.move(1), "sora");
    P = __u.parry([false]);
    out.raidSingle = P.pressure || [];
    Tempur.stop();
    // Tanpa angka di data (seperti boss_l50 resmi): aturan tidak aktif
    mk("boss_uji_raid0", { specialRules: ["RAID_PRESSURE_DIVE"] });
    B = __u.start([{ bossId: "boss_uji_raid0", level: 10 }], ["sora"], enc);
    out.raidNoNum = B.enemies[0].pressure;
    T.attack(0, __u.move(1, { target: "AOE" }), "sora");
    P = __u.parry([false]);
    out.raidNoNumP = P.pressure || [];
    Tempur.stop();
    out.l50 = { rules: D.LABYRINTH_BOSSES.boss_l50.specialRules.slice(), pressurePct: D.LABYRINTH_BOSSES.boss_l50.pressurePct };
    // APEX_PRESSURE: hazard zona (ZONES["10"]), angka hazardPct uji di memori
    const z10 = D.ZONES["10"];
    const keepH = z10.hazardPct;
    z10.hazardPct = 5;
    mk("boss_uji_apex", { zone: 10 });
    B = __u.start([{ bossId: "boss_uji_apex", level: 10 }], ["sora"], enc);
    T.attack(0, __u.move(1, { target: "AOE" }), "sora");
    P = __u.parry([false]);
    out.apex = { rule: B.enemies[0].pressure, p: P.pressure };
    Tempur.stop();
    if (keepH === undefined) delete z10.hazardPct; else z10.hazardPct = keepH;
    out.apexHazard = z10.hazard;

    // BLIND_FIGHT: Dossier tidak dipakai
    mk("boss_uji_blind", { blindFight: true, specialRules: ["BLIND_FIGHT"] });
    mk("boss_uji_seen", {});
    Sistem.state.world.activeDossier = { bossId: "boss_uji_blind", effect: "DEF_DOWN" };
    B = __u.start([{ bossId: "boss_uji_blind", level: 10 }], ["sora"], enc);
    const blind = { buffs: B.enemies[0].buffs.length, blindFight: B.enemies[0].blindFight };
    Tempur.stop();
    Sistem.state.world.activeDossier = { bossId: "boss_uji_seen", effect: "DEF_DOWN" };
    B = __u.start([{ bossId: "boss_uji_seen", level: 10 }], ["sora"], enc);
    const seen = { buffs: B.enemies[0].buffs.length };
    Tempur.stop();
    Sistem.state.world.activeDossier = { bossId: "boss_uji_blind", effect: "BREAK_DOWN" };
    B = __u.start([{ bossId: "boss_uji_blind", level: 10 }], ["sora"], enc);
    blind.brk = B.enemies[0].maxBreak;
    Tempur.stop();
    Sistem.state.world.activeDossier = __u.saved.dossier;
    out.blind = { blind, seen };

    // NO_RESPAWN: diteruskan ke hasil tempur
    mk("boss_uji_norespawn", { specialRules: ["NO_RESPAWN"] });
    __u.start([{ bossId: "boss_uji_norespawn", level: 10 }], ["sora"], enc);
    T.killEnemies();
    await new Promise((r) => setTimeout(r, 1200));
    out.noRespawn = __u.payload && __u.payload.noRespawn;
    __u.start([{ bossId: "boss_uji_seen", level: 10 }], ["sora"], enc);
    T.killEnemies();
    await new Promise((r) => setTimeout(r, 1200));
    out.noRespawnOther = __u.payload && __u.payload.noRespawn;

    // Zona 1 tidak memuat aturan bos Zona 2+
    const z2 = ["RAID_PRESSURE_DIVE", "APEX_PRESSURE", "BLIND_FIGHT", "NO_RESPAWN", "ISOLATION_1V1_AT_50"];
    const z1 = Object.values(D.LABYRINTH_BOSSES).concat(Object.values(D.EXTRA_BOSSES)).filter((b) => b.zone === 1 && b.id.indexOf("uji") < 0);
    out.zone1 = z1.map((b) => ({ id: b.id, rules: (b.specialRules || []).filter((r) => z2.indexOf(r) >= 0), blind: !!b.blindFight }));
    ["boss_uji_iso", "boss_uji_iso2", "boss_uji_cut", "boss_uji_cut33", "boss_uji_raid", "boss_uji_raid0", "boss_uji_apex", "boss_uji_blind", "boss_uji_seen", "boss_uji_norespawn"].forEach((k) => { delete D.LABYRINTH_BOSSES[k]; });
    __u.rng(null);
    return out;
  });
  check("ISOLATION_1V1_AT_50: terpicu di gerbang 50 (fase 2), bukan di gerbang 66",
    !rules.iso.iso66 && rules.iso.iso50.iso && JSON.stringify(rules.iso.iso50.allies) === '["sora"]' && JSON.stringify(rules.iso.iso50.bench) === '["toma"]' &&
    JSON.stringify(rules.iso.calls) === '[[1,66,false],[2,50,true]]', rules.iso);
  check("ISOLATION_1V1_AT_50 dengan gerbang Zona 9 resmi [66, 33]: tidak di 66; di gerbang pertama di bawah 50 (33)",
    JSON.stringify(rules.iso2.gates) === "[66,33]" && !rules.iso2.a66 && rules.iso2.a33 && JSON.stringify(rules.iso2.calls) === '[[1,66,false],[2,33,true]]', rules.iso2);
  check("PHASE_CUTSCENE_50 dengan gerbang Zona 6 resmi [66, 33]: tidak memakai 50; adegan di gerbang 33",
    JSON.stringify(rules.cut.l60.gates) === "[66,33]" && JSON.stringify(rules.cut.calls) === '[[1,66,null],[2,33,"ZEROSUM"]]', rules.cut);
  check("PHASE_CUTSCENE_33: adegan di gerbang 33", JSON.stringify(rules.cut33) === '[[1,66,null],[2,33,"KAGEROU"]]', rules.cut33);
  check("RAID_PRESSURE_DIVE: ketukan AOE gagal -> tekanan pressurePct % Max HP per target lewat dealDamageToUnit (Shield ikut menyerap)",
    Array.isArray(rules.raidFail.pressure) && rules.raidFail.pressure.length === 2 && rules.raidFail.pressure[0].dmg === rules.raidFail.exp &&
    rules.raidFail.pressure[1].dmg === 0 && rules.raidFail.tomaHp === 99999 && rules.raidFail.pressure[0].rule === "RAID_PRESSURE_DIVE", rules.raidFail);
  check("RAID_PRESSURE_DIVE: tanpa tekanan saat ketukan sukses / jurus SINGLE", rules.raidOk.length === 0 && rules.raidSingle.length === 0, [rules.raidOk, rules.raidSingle]);
  check("RAID_PRESSURE_DIVE tanpa angka di data = tidak aktif (boss_l50 resmi belum punya angka)",
    rules.raidNoNum.rule === "RAID_PRESSURE_DIVE" && rules.raidNoNum.pct === 0 && rules.raidNoNumP.length === 0 && rules.l50.rules.indexOf("RAID_PRESSURE_DIVE") >= 0 && rules.l50.pressurePct === undefined, rules);
  check("APEX_PRESSURE (hazard Zona 10) lewat jalur yang sama", rules.apexHazard === "APEX_PRESSURE" && rules.apex.rule.rule === "APEX_PRESSURE" && rules.apex.p && rules.apex.p.length === 1 && rules.apex.p[0].dmg === Math.round(99999 * 0.05), rules.apex);
  check("BLIND_FIGHT: Dossier (DEF_DOWN / BREAK_DOWN) tidak dipakai; bos biasa tetap", rules.blind.blind.blindFight && rules.blind.blind.buffs === 0 && rules.blind.blind.brk === 6 && rules.blind.seen.buffs === 1, rules.blind);
  check("NO_RESPAWN: hasil tempur membawa noRespawn; bos lain tidak", rules.noRespawn === true && rules.noRespawnOther === undefined, [rules.noRespawn, rules.noRespawnOther]);
  check("Bos Zona 1 tidak memuat aturan Zona 2+", rules.zone1.length >= 2 && rules.zone1.every((b) => b.rules.length === 0 && !b.blind), rules.zone1);

  // ---------------------------------------------------------------- 5. Ukur
  console.log("5. Ukur: serangan bos sebelum Broken pertama (tanpa / dengan Razor Timing Lv 3)");
  const measure = await page.evaluate(() => {
    const T = Tempur._test;
    const run = (bossId, level, razor, grade) => {
      const B = __u.start([{ bossId: bossId, level: level }], ["sora"], { isBoss: true, canFlee: false }, (B) => {
        if (razor) B.allies[0].skills = { sora_razor_timing: 3 };
      });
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
          if (sora.fp >= cost) { sora.fp -= cost; T.skillGraded("sora", "sora_heavy", 0, grade); skills++; }
          else { T.basicAttack("sora", 0); basics++; }
        }
      }
      const r = { boss: bossId, razor: razor ? 3 : 0, grade, broken: e.broken, bossAttacks, fullParries, soraSkills: skills, soraBasics: basics, maxBreak: e.maxBreak };
      Tempur.stop();
      return r;
    };
    const out = [];
    ["boss_l10", "eboss_l5"].forEach((id) => {
      const lv = id === "boss_l10" ? 10 : 5;
      ["PERFECT", "GOOD"].forEach((g) => { out.push(run(id, lv, false, g)); out.push(run(id, lv, true, g)); });
    });
    return out;
  });
  measure.forEach((m) => console.log("  UKUR " + JSON.stringify(m)));
  check("Ukur selesai: boss_l10 dan eboss_l5 mencapai Broken", measure.every((m) => m.broken), measure);

  // ---------------------------------------------------------------- 6. Konsol dan 404
  console.log("6. Konsol dan 404");
  await page.evaluate(() => {
    __u.start([{ bossId: "boss_l10", level: 10 }], ["sora"], { isBoss: true, canFlee: false });
    Tempur._test.manual(false); Tempur._test.nextTurn();
  });
  await page.waitForTimeout(2500);
  await page.evaluate(() => { Tempur.stop(); __u.restore(); });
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
