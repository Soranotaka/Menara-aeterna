/* Uji otomatis PE-8b (inti tempur): assist hanya dari encounter (D16), serangan balik AOE satu pelaku (D49),
 * FP serangan dasar (D50), pose baris 5 (D51a), duel, mini bos dari spesies MOB, tier bawaan, nomor fase,
 * parryAid dari pengaturan perangkat, jalur damage tunggal (revive/deathSave), companion KO tetap HP 0.
 * Jalankan dari akar repo:  node tests/pe8b_tempur_uji.js
 * Butuh Playwright + Chromium. Server statis kecil dijalankan sendiri (tanpa dependensi lain).
 * Data duel (DUELISTS) hanya data uji di halaman; data resmi tidak diubah.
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

  // Pembantu di halaman: tempur uji (devTest) dengan jam manual; RNG bisa dipaku untuk hasil pasti.
  await page.evaluate(() => {
    const realGRV = crypto.getRandomValues.bind(crypto);
    window.__pe8b = {
      start(enemies, party, extra, keep) {
        const st = Sistem.state;
        if (!window.__pe8b.saved) window.__pe8b.saved = { party: st.world.activeParty.slice(), zone: st.world.zone };
        st.world.activeParty = party || ["sora"];
        const enc = Object.assign({ devTest: true, canFlee: true, zone: 1, floor: 1, enemies: enemies }, extra || {});
        Tempur.start(enc, (p, a) => { window.__pe8b.lastPayload = p; window.__pe8b.lastApplied = a; });
        Tempur._test.manual(true);
        const B = Tempur._test.B;
        if (!keep) B.allies.forEach((a) => { a.baseEva = 0; a.hp = a.maxHp; a.fp = 2; });
        B.enemies.forEach((e) => { e.baseEva = 0; });
        return B;
      },
      // r = nilai tetap 0..1 untuk trueRandom (null = acak asli)
      rng(r) {
        if (r === null || r === undefined) { crypto.getRandomValues = realGRV; return; }
        crypto.getRandomValues = (buf) => { buf[0] = Math.floor(r * 4294967295); return buf; };
      },
      restore() {
        const s = window.__pe8b.saved;
        if (s) { Sistem.state.world.activeParty = s.party; Sistem.state.world.zone = s.zone; }
        window.__pe8b.rng(null);
      },
      wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
    };
  });

  // ---------------------------------------------------------------- 1. Assist hanya dari encounter (D16)
  console.log("1. Assist hanya dari encounter");
  const as = await page.evaluate(() => {
    const T = Tempur._test;
    const out = {};
    // a) Bos tanpa isian assists: tidak ada assist dan tidak ada Support Gauge (cadangan lama dihapus).
    let B = __pe8b.start([{ bossId: "boss_l10", level: 10 }], ["sora"], { isBoss: true, isRaid: true, canFlee: false });
    out.noField = { on: B.supportGaugeOn, assists: B.assists.slice() };
    T.basicAttack("sora", 0);
    out.noField.gauge = B.supportGauge;
    Tempur.stop();
    // b) supportGauge true + assists kosong: tanpa assist, tanpa gauge, tanpa galat.
    B = __pe8b.start([{ speciesId: "mon_z1_wolf", level: 1 }], ["sora"], { supportGauge: true, assists: [] });
    T.basicAttack("sora", 0);
    B.supportGauge = 100; // dipaksa: assist tetap ditolak karena gauge tidak aktif
    const hp0 = B.enemies[0].hp;
    T.assist("assist_squad");
    out.empty = { on: B.supportGaugeOn, assists: B.assists.slice(), enemyHpSame: B.enemies[0].hp === hp0 };
    Tempur.stop();
    // c) supportGauge false + assists berisi: tetap mati.
    B = __pe8b.start([{ speciesId: "mon_z1_wolf", level: 1 }], ["sora"], { supportGauge: false, assists: ["assist_squad"] });
    T.basicAttack("sora", 0);
    out.off = { on: B.supportGaugeOn, assists: B.assists.slice(), gauge: B.supportGauge };
    Tempur.stop();
    // d) supportGauge true + assists [assist_squad, id_asing]: hanya ID RAID_ASSISTS yang ada dipakai.
    __pe8b.rng(0.99); // tanpa crit, tanpa luput
    B = __pe8b.start([{ speciesId: "mon_z1_sentinel", level: 2 }, { speciesId: "mon_z1_sentinel", level: 2 }], ["sora"],
      { supportGauge: true, assists: ["assist_squad", "assist_tidak_ada"] });
    out.on = { on: B.supportGaugeOn, assists: B.assists.slice() };
    T.basicAttack("sora", 0);
    out.on.gaugeAfterAttack = B.supportGauge;
    // Isi lewat ketukan parry sukses
    const g0 = B.supportGauge;
    const P = T.attack(0, "mv_z1_sentinel_bash", "sora");
    T.stepParryTo(P.beats[0].strikeAt - 30); T.input(); T.finishParry();
    out.on.gaugeFromParry = B.supportGauge - g0;
    // Assist: 0 FP, instan, tanpa giliran, gauge kembali 0, efek data apa adanya (AoE 1.40 + BREAK 1).
    B.supportGauge = 100;
    B.enemies.forEach((e) => { e.broken = false; e.brokenTurns = 0; e.breakGauge = e.maxBreak; });
    const sora = B.allies[0];
    const fp0 = sora.fp, turn0 = B.turnCount;
    const e0 = B.enemies.map((e) => ({ hp: e.hp, br: e.breakGauge }));
    T.assist("assist_squad");
    out.on.after = {
      gauge: B.supportGauge, fpDelta: sora.fp - fp0, turnUsed: B.turnCount !== turn0,
      dmg: B.enemies.map((e, i) => e0[i].hp - e.hp), brk: B.enemies.map((e, i) => e0[i].br - e.breakGauge),
      last: B.lastAssist
    };
    out.def = JSON.stringify(AeternaData.RAID_ASSISTS.assist_squad.effects);
    Tempur.stop();
    __pe8b.rng(null);
    out.noFallbackInSource = !/FALLBACK_RAID_ASSISTS/.test(Tempur.start.toString());
    return out;
  });
  check("Bos tanpa encounter.assists: tanpa assist & tanpa Support Gauge", as.noField.on === false && as.noField.assists.length === 0 && as.noField.gauge === 0, as.noField);
  check("supportGauge true + assists kosong: tanpa assist/gauge, assist ditolak, tanpa galat", as.empty.on === false && as.empty.assists.length === 0 && as.empty.enemyHpSame, as.empty);
  check("supportGauge false: tanpa gauge walau assists berisi", as.off.on === false && as.off.assists.length === 0 && as.off.gauge === 0, as.off);
  check("Hanya ID RAID_ASSISTS dari encounter: [assist_squad]", as.on.on === true && JSON.stringify(as.on.assists) === '["assist_squad"]', as.on);
  check("Gauge terisi lewat serangan dan ketukan parry sukses", as.on.gaugeAfterAttack > 0 && as.on.gaugeFromParry > 0, as.on);
  check("Assist: 0 FP, tidak memakan giliran, gauge kembali 0", as.on.after.gauge === 0 && as.on.after.fpDelta === 0 && !as.on.after.turnUsed, as.on.after);
  check("assist_squad dari data: DMG SLASH AoE 1.40 ke semua musuh, tanpa BREAK (PE-10a)", as.def === '[{"tag":"DMG","scale":"MIGHT","dmgType":"SLASH","target":"AOE","hits":1,"power":1.4}]' &&
    as.on.after.dmg.every((d) => d > 0) && as.on.after.brk.every((b) => b === 0), as.on.after);

  // ---------------------------------------------------------------- 2. Serangan balik AOE (D49)
  console.log("2. Serangan balik setelah AOE");
  const rp = await page.evaluate(() => {
    const T = Tempur._test;
    const CFG = AeternaData.PARRY_CONFIG;
    function run(killed, bonusPct) {
      const savedBonus = CFG.riposteAoeBonusPct;
      if (typeof bonusPct === "number") CFG.riposteAoeBonusPct = bonusPct;
      const B = __pe8b.start([{ speciesId: "mon_z1_slime", tier: "ELITE", level: 2 }], ["sora", "toma", "nata"]);
      (killed || []).forEach((id) => { const u = B.allies.find((a) => a.id === id); u.alive = false; u.hp = 0; });
      const e = B.enemies[0];
      const hp0 = e.hp, br0 = e.breakGauge;
      const fp0 = B.allies.map((a) => a.fp);
      let riposteCalls = 0;
      const P = T.attack(0, "mv_z1_slime_burst", null);
      P.beats.forEach((b) => { T.stepParryTo(b.strikeAt - 30); T.input(); });
      const done = T.finishParry();
      CFG.riposteAoeBonusPct = savedBonus;
      const actor = done.riposte ? B.allies.find((a) => a.id === done.riposte.actorId) : null;
      const baseP = actor ? 1.2 * (1 + (actor.passives.ripostePct || 0) / 100) : null;
      return { full: done.fullParry, riposte: done.riposte || null, baseP, enemyDmg: hp0 - e.hp, breakDrop: br0 - e.breakGauge,
        fp: B.allies.map((a, i) => a.fp - fp0[i]), aliveIds: B.allies.filter((a) => a.alive).map((a) => a.id), slashes: B.slashes.length };
    }
    const out = { sora: run([]), soraDown: run(["sora"]), allDown: run(["sora", "toma", "nata"]), bonus: run([], 50), bonusSoraDown: run(["sora"], 50) };
    Tempur.stop();
    out.cfg = { aoe: CFG.riposteAoeBonusPct, fp: CFG.fpOnBasicAttack };
    return out;
  });
  check("PARRY_CONFIG: riposteAoeBonusPct 0, fpOnBasicAttack 1", rp.cfg.aoe === 0 && rp.cfg.fp === 1, rp.cfg);
  check("AOE semua sukses, Sora hidup: SATU serangan balik oleh Sora, power dasar (bonus 0)",
    rp.sora.full && rp.sora.riposte && rp.sora.riposte.actorId === "sora" && rp.sora.riposte.count === 1 && Math.abs(rp.sora.riposte.power - rp.sora.baseP) < 1e-9 && rp.sora.enemyDmg > 0, rp.sora);
  check("AOE: Break utuh (PE-10a; dulu -1), FP per ketukan ke setiap penangkis", rp.sora.breakDrop === 0 && rp.sora.fp.every((f) => f === 1), rp.sora);
  check("AOE, Sora tumbang: pelaku = anggota hidup pertama urutan party (toma)", rp.soraDown.full && rp.soraDown.riposte && rp.soraDown.riposte.actorId === "toma", rp.soraDown);
  check("AOE, semua tumbang: tidak ada serangan balik, tanpa galat", !rp.allDown.riposte && rp.allDown.enemyDmg === 0, rp.allDown);
  check("riposteAoeBonusPct 50, 3 kena: power x (1 + 0,5 x 2 lainnya) = x2",
    rp.bonus.riposte && Math.abs(rp.bonus.riposte.power - rp.bonus.baseP * 2) < 1e-9, { p: rp.bonus.riposte, base: rp.bonus.baseP });
  check("riposteAoeBonusPct 50, Sora tumbang: toma + 1 lainnya = x1,5",
    rp.bonusSoraDown.riposte && rp.bonusSoraDown.riposte.actorId === "toma" && Math.abs(rp.bonusSoraDown.riposte.power - rp.bonusSoraDown.baseP * 1.5) < 1e-9, rp.bonusSoraDown.riposte);

  // ---------------------------------------------------------------- 3. FP serangan dasar (D50)
  console.log("3. FP serangan dasar");
  const fp = await page.evaluate(() => {
    const T = Tempur._test;
    const out = {};
    // Kena (Sora dan companion): +1 FP
    __pe8b.rng(0.99);
    let B = __pe8b.start([{ speciesId: "mon_z1_sentinel", level: 3 }], ["sora", "toma"]);
    const hpA = B.enemies[0].hp;
    T.basicAttack("sora", 0);
    T.basicAttack("toma", 0);
    out.hit = { sora: B.allies[0].fp - 2, toma: B.allies[1].fp - 2, dmg: hpA - B.enemies[0].hp };
    // Batas maxFp
    B.allies[0].fp = B.allies[0].maxFp;
    T.basicAttack("sora", 0);
    out.cap = { fp: B.allies[0].fp, max: B.allies[0].maxFp };
    Tempur.stop();
    // Luput karena EVA: tanpa FP
    __pe8b.rng(0);
    B = __pe8b.start([{ speciesId: "mon_z1_sentinel", level: 3 }], ["sora"]);
    B.enemies[0].baseEva = 50;
    const hpB = B.enemies[0].hp;
    T.basicAttack("sora", 0);
    out.miss = { fp: B.allies[0].fp - 2, dmg: hpB - B.enemies[0].hp };
    // Luput karena BLIND (EVA musuh 0 + 25)
    B.enemies[0].baseEva = 0;
    B.allies[0].ailments.push({ type: "BLIND", turns: 2 });
    T.basicAttack("sora", 0);
    out.blind = { fp: B.allies[0].fp - 2 };
    Tempur.stop();
    __pe8b.rng(null);
    // Skill: biaya FP saja, tanpa FP serangan dasar (autoTiming agar tanpa QTE)
    const meta = Sistem.state.meta;
    const autoWas = meta.autoTiming;
    meta.autoTiming = true;
    B = __pe8b.start([{ speciesId: "mon_z1_sentinel", level: 3 }], ["sora"]);
    B.allies[0].skills = Object.assign({}, B.allies[0].skills, { sora_heavy: 1 });
    B.allies[0].fp = 5;
    T.useSkill("sora", "sora_heavy", 0);
    out.skill = { fp: B.allies[0].fp, cost: AeternaData.SKILLS.sora_heavy.fpCost };
    meta.autoTiming = autoWas;
    // Serangan balik: hanya FP per ketukan, tanpa FP serangan dasar
    B.allies[0].fp = 0;
    const P = T.attack(0, "mv_z1_sentinel_double", "sora");
    P.beats.forEach((b) => { T.stepParryTo(b.strikeAt - 30); T.input(); });
    const done = T.finishParry();
    out.riposte = { fp: B.allies[0].fp, beats: P.beats.length, hasRiposte: !!done.riposte };
    Tempur.stop();
    // Solo Tempo: tanpa bonus FP; serangan dasar Balanced tier lama (+2/+3) tidak dipakai lagi.
    return out;
  });
  check("Serangan dasar KENA: +fpOnBasicAttack (1) untuk Sora dan companion", fp.hit.sora === 1 && fp.hit.toma === 1 && fp.hit.dmg > 0, fp.hit);
  check("FP tidak melebihi maxFp", fp.cap.fp === fp.cap.max, fp.cap);
  check("Luput (EVA): tanpa FP, tanpa damage", fp.miss.fp === 0 && fp.miss.dmg === 0, fp.miss);
  check("Luput (BLIND): tanpa FP", fp.blind.fp === 0, fp.blind);
  check("Skill: hanya biaya FP, tanpa FP serangan dasar", fp.skill.fp === 5 - fp.skill.cost, fp.skill);
  check("Serangan balik tidak memberi FP (FP = fpPerBeat x ketukan saja)", fp.riposte.hasRiposte && fp.riposte.fp === fp.riposte.beats, fp.riposte);

  // ---------------------------------------------------------------- 4. Pose baris 5 (D51a)
  console.log("4. Pose baris 5");
  const pose = await page.evaluate(async () => {
    const T = Tempur._test;
    const out = {};
    __pe8b.rng(0.99);
    const B = __pe8b.start([{ speciesId: "mon_z1_wolf", level: 1 }], ["sora", "toma"]);
    const sora = B.allies[0], toma = B.allies[1];
    // Tunggu lembar char_sora (baris 5 berisi) dan char_npc_guard (baris 5 kosong) termuat.
    const guardUnit = { sheetKeys: ["char_npc_guard"] };
    for (let i = 0; i < 100; i++) {
      if (T.getUnitSheet(sora) && T.getUnitSheet(guardUnit)) break;
      await __pe8b.wait(50);
    }
    const sheet = T.getUnitSheet(sora);
    const guard = T.getUnitSheet(guardUnit);
    out.rowEmpty = { sora5: T.sheetRowEmpty(sheet, 4), guard5: T.sheetRowEmpty(guard, 4), guard3: T.sheetRowEmpty(guard, 2) };
    out.idle = T.unitFrame(sora, sheet);
    B.phase = "PLAYER_INPUT"; B.activeUnit = sora;
    out.choosing = T.unitFrame(sora, sheet);
    T.basicAttack("sora", 0);
    out.attack = T.unitFrame(sora, sheet);
    T.step(600, 10);
    out.afterAttack = T.unitFrame(sora, sheet);
    // Ketukan sukses = menangkis; ketukan gagal = terkena
    let P = T.attack(0, "mv_z1_wolf_bite", "sora");
    T.stepParryTo(P.beats[0].strikeAt - 30); T.input(); T.stepParryTo(P.beats[0].strikeAt + 1);
    out.parry = T.unitFrame(sora, sheet);
    T.finishParry();
    out.riposteAttack = T.unitFrame(sora, sheet);
    T.step(500, 10);
    P = T.attack(0, "mv_z1_wolf_bite", "toma");
    T.stepParryTo(P.beats[0].winEnd + 1);
    out.hurt = T.unitFrame(toma, T.getUnitSheet(toma));
    T.finishParry();
    // Terkena damage lain (DoT dsb.) = frame 4
    T.step(500, 10);
    T.damage(sora, 1);
    out.hurtOther = T.unitFrame(sora, sheet);
    // Skill = frame 2
    T.step(500, 10);
    Sistem.state.meta.autoTiming = true;
    sora.skills = Object.assign({}, sora.skills, { sora_heavy: 1 }); sora.fp = 5;
    T.useSkill("sora", "sora_heavy", 0);
    Sistem.state.meta.autoTiming = false;
    out.skill = T.unitFrame(sora, sheet);
    // Cadangan: baris 5 kosong -> pose diam baris 3 (indeks 2) untuk semua aksi
    sora.poseAct = { col: 1, until: B.time + 1 };
    out.fbAttack = T.unitFrame(sora, guard);
    sora.poseAct = { col: 2, until: B.time + 1 };
    out.fbParry = T.unitFrame(sora, guard);
    sora.poseAct = null;
    out.fbIdle = T.unitFrame(sora, guard);
    out.fbNull = T.allyFrame(sora, true);
    Tempur.stop();
    __pe8b.rng(null);
    return out;
  });
  const fr = (f) => f && f.row + ":" + f.col;
  check("Deteksi baris 5: char_sora berisi, char_npc_guard kosong", pose.rowEmpty.sora5 === false && pose.rowEmpty.guard5 === true && pose.rowEmpty.guard3 === false, pose.rowEmpty);
  check("Siaga & memilih perintah = baris 5 frame 1", fr(pose.idle) === "4:0" && fr(pose.choosing) === "4:0", [pose.idle, pose.choosing]);
  check("Serangan dasar, skill, serangan balik = frame 2", fr(pose.attack) === "4:1" && fr(pose.skill) === "4:1" && fr(pose.riposteAttack) === "4:1", [pose.attack, pose.skill, pose.riposteAttack]);
  check("Kembali siaga setelah aksi", fr(pose.afterAttack) === "4:0", pose.afterAttack);
  check("Ketukan sukses = frame 3 (menangkis)", fr(pose.parry) === "4:2", pose.parry);
  check("Ketukan gagal & damage lain = frame 4 (terkena)", fr(pose.hurt) === "4:3" && fr(pose.hurtOther) === "4:3", [pose.hurt, pose.hurtOther]);
  check("Baris 5 kosong: diam baris 3 (menghadap kanan) untuk semua aksi", [pose.fbAttack, pose.fbParry, pose.fbIdle, pose.fbNull].every((f) => fr(f) === "2:0"), [pose.fbAttack, pose.fbParry, pose.fbIdle]);

  // ---------------------------------------------------------------- 5. Duel
  console.log("5. Duel");
  const duel = await page.evaluate(async () => {
    const T = Tempur._test;
    const D = AeternaData;
    const hadDuelists = Object.prototype.hasOwnProperty.call(D, "DUELISTS");
    const prevDuelists = D.DUELISTS;
    // Data uji saja (tidak ada di data resmi): lembar char_toma yang ada di repo.
    D.DUELISTS = Object.assign({}, prevDuelists || {}, {
      duel_uji: { id: "duel_uji", name: "Lawan Uji", sprite: "char_toma", archetypeId: "arch_skirmisher", moves: ["mv_z1_raider_stab"], statMod: {} },
      duel_uji_lama: { id: "duel_uji_lama", name: "Lawan Lama", sprite: "char_npc_guard", moves: ["mv_z1_raider_stab"] }
    });
    const out = {};
    // a) Bentuk duel: party dipaksa solo, satu lawan, tanpa gauge/assist/kabur/item
    let B = __pe8b.start([{ duelistId: "duel_uji", level: 3 }, { speciesId: "mon_z1_wolf", level: 1 }], ["sora", "toma"],
      { duel: { limitPct: 30 }, supportGauge: true, assists: ["assist_squad"], canFlee: true });
    const sora = B.allies[0], foe = B.enemies[0];
    out.shape = { allies: B.allies.map((a) => a.id), enemies: B.enemies.length, tier: foe.tier, duelistId: foe.duelistId, name: foe.name,
      on: B.supportGaugeOn, assists: B.assists.length, sheet: foe.sheetKeys, size: foe.displaySize, limit: B.duel && B.duel.limitPct };
    // Pouch dikunci & kabur ditolak
    const pouch0 = JSON.stringify(B.devPouch || Sistem.state.inventory.pouch);
    sora.hp = Math.round(sora.maxHp * 0.8);
    const hpBefore = sora.hp;
    T.useItem("sora", "potion");
    out.pouch = { hpSame: sora.hp === hpBefore, pouchSame: JSON.stringify(B.devPouch || Sistem.state.inventory.pouch) === pouch0 };
    B.phase = "PLAYER_INPUT"; B.activeUnit = sora; B.submenu = "ROOT";
    T.renderActions();
    const btns = Array.from(document.querySelectorAll("#battle-actions button")).map((b) => ({ t: b.textContent, d: b.disabled }));
    out.buttons = btns;
    T.flee();
    out.fleeBlocked = B.active && B.phase !== "ENDED";
    // Pose lawan duel: baris 5 dibalik; serangan = frame 2 selama ancang-ancang sampai kena
    for (let i = 0; i < 100 && !T.getUnitSheet(foe); i++) await __pe8b.wait(50);
    const fs = T.getUnitSheet(foe);
    out.foeIdle = T.unitFrame(foe, fs);
    const P = T.attack(0, "mv_z1_raider_stab", "sora");
    T.stepParryTo(P.beats[0].start + 5);
    out.foeWindup = T.unitFrame(foe, fs);
    T.stepParryTo(P.beats[0].strikeAt);
    out.foeStrike = T.unitFrame(foe, fs);
    T.input(); T.finishParry();
    foe.poseAct = { col: 2, until: B.time + 1 };
    out.foeParry = T.unitFrame(foe, fs);
    foe.poseAct = { col: 3, until: B.time + 1 };
    out.foeHurt = T.unitFrame(foe, fs);
    foe.poseAct = null;
    out.foeFallback = T.duelistFrame(foe, true);
    // b) Batas HP: Sora tidak turun di bawah 30% -> DEFEAT
    const floor = Math.ceil(sora.maxHp * 0.3);
    const hpPre = sora.hp;
    const taken = T.damage(sora, 99999); // HP sesudah = hpPre - taken (lalu dikembalikan saat duel selesai)
    out.soraLimit = { hp: hpPre - taken, floor, alive: sora.alive, phase: B.phase };
    await __pe8b.wait(1100);
    out.soraPayload = __pe8b.lastPayload;
    // c) Lawan mencapai batas -> WIN
    B = __pe8b.start([{ duelistId: "duel_uji", level: 3 }], ["sora"], { duel: { limitPct: 25 } });
    const foe2 = B.enemies[0];
    const floor2 = Math.ceil(foe2.maxHp * 0.25);
    T.damage(foe2, 99999);
    out.foeLimit = { hp: foe2.hp, floor: floor2, alive: foe2.alive, phase: B.phase };
    await __pe8b.wait(1100);
    out.foePayload = __pe8b.lastPayload;
    // d) Lembar lawan tanpa baris 5 -> baris 2 (tanpa galat)
    B = __pe8b.start([{ duelistId: "duel_uji_lama", level: 3 }], ["sora"], { duel: { limitPct: 30 } });
    const foe3 = B.enemies[0];
    for (let i = 0; i < 100 && !T.getUnitSheet(foe3); i++) await __pe8b.wait(50);
    out.oldSheet = T.unitFrame(foe3, T.getUnitSheet(foe3));
    Tempur.stop();
    // e) Ujung ke ujung (Sistem asli, bukan devTest): HP/FP Sora kembali, result.duel, tanpa EXP/koin/drop
    const st = Sistem.state;
    const r = st.roster.sora;
    const d = Sistem.getDerivedStats("sora");
    r.hp = d.maxHp - 7; r.fp = 3;
    const before = { hp: r.hp, fp: r.fp, coins: st.world.coins, exp: r.exp, lv: r.lv };
    __pe8b.lastPayload = null; __pe8b.lastApplied = null;
    __pe8b.start([{ duelistId: "duel_uji", level: 3 }], ["sora"], { devTest: false, duel: { limitPct: 30 } }, true);
    const B2 = Tempur._test.B;
    T.basicAttack("sora", 0); // FP naik, HUD disinkronkan
    T.damage(B2.allies[0], 99999);
    out.e2eMid = { rosterHpDuring: r.hp };
    await __pe8b.wait(1200);
    out.e2e = { before, after: { hp: r.hp, fp: r.fp, coins: st.world.coins, exp: r.exp, lv: r.lv },
      payload: __pe8b.lastPayload, applied: __pe8b.lastApplied };
    if (hadDuelists) D.DUELISTS = prevDuelists; else delete D.DUELISTS;
    out.cleaned = !Object.prototype.hasOwnProperty.call(D, "DUELISTS") || D.DUELISTS === prevDuelists;
    __pe8b.restore();
    return out;
  });
  check("Duel: solo Sora, satu lawan, tier MINI_BOSS, nama dari DUELISTS",
    JSON.stringify(duel.shape.allies) === '["sora"]' && duel.shape.enemies === 1 && duel.shape.tier === "MINI_BOSS" && duel.shape.duelistId === "duel_uji" && duel.shape.name === "Lawan Uji", duel.shape);
  check("Duel: tanpa Support Gauge & assist walau encounter mengisinya", duel.shape.on === false && duel.shape.assists === 0, duel.shape);
  check("Duel: sprite = DUELISTS[id].sprite (char_toma, 192 px)", JSON.stringify(duel.shape.sheet) === '["char_toma"]' && duel.shape.size === 192, duel.shape);
  const itemBtn = duel.buttons.find((b) => /^Item/.test(b.t));
  const fleeBtn = duel.buttons.find((b) => /^Kabur/.test(b.t));
  check("Duel: pouch dikunci (tombol nonaktif, pemakaian ditolak)", itemBtn && itemBtn.d && duel.pouch.hpSame && duel.pouch.pouchSame, { itemBtn, pouch: duel.pouch });
  check("Duel: tidak bisa kabur, tanpa tombol Raid Assist", fleeBtn && fleeBtn.d && duel.fleeBlocked && !duel.buttons.some((b) => /RAID/.test(b.t)), duel.buttons);
  check("Duel: pose lawan baris 5 dibalik (diam 1, serangan 2 dari ancang-ancang sampai kena, tangkis 3, terkena 4)",
    fr(duel.foeIdle) === "4:0" && duel.foeIdle.flip && fr(duel.foeWindup) === "4:1" && fr(duel.foeStrike) === "4:1" && fr(duel.foeParry) === "4:2" && fr(duel.foeHurt) === "4:3",
    [duel.foeIdle, duel.foeWindup, duel.foeStrike, duel.foeParry, duel.foeHurt]);
  check("Duel: baris 5 kosong -> baris 2 (tanpa balik)", fr(duel.foeFallback) === "1:0" && !duel.foeFallback.flip && fr(duel.oldSheet) === "1:0", [duel.foeFallback, duel.oldSheet]);
  check("Duel: HP Sora berhenti di limitPct (30%) -> DEFEAT", duel.soraLimit.hp === duel.soraLimit.floor && duel.soraLimit.alive && duel.soraLimit.phase === "ENDED" &&
    duel.soraPayload && duel.soraPayload.outcome === "DEFEAT" && duel.soraPayload.duel === true, { lim: duel.soraLimit, p: duel.soraPayload });
  check("Duel: HP lawan berhenti di limitPct (25%) -> WIN, tanpa EXP/koin/drop", duel.foeLimit.hp === duel.foeLimit.floor && duel.foeLimit.alive &&
    duel.foePayload && duel.foePayload.outcome === "WIN" && duel.foePayload.duel === true && duel.foePayload.expTotal === 0 && duel.foePayload.coinsTotal === 0 && duel.foePayload.drops.length === 0, { lim: duel.foeLimit, p: duel.foePayload });
  check("Duel ujung ke ujung: HP & FP Sora kembali ke nilai sebelum duel, result.duel, Sistem duel",
    duel.e2e.after.hp === duel.e2e.before.hp && duel.e2e.after.fp === duel.e2e.before.fp && duel.e2e.payload && duel.e2e.payload.duel === true &&
    duel.e2e.applied && duel.e2e.applied.duel === true && duel.e2e.after.coins === duel.e2e.before.coins && duel.e2e.after.exp === duel.e2e.before.exp, duel.e2e);
  check("Data uji DUELISTS dibersihkan (data resmi tidak berubah)", duel.cleaned);

  // ---------------------------------------------------------------- 6. Mini bos dari spesies MOB & tier bawaan
  console.log("6. Mini bos dari spesies MOB, tier bawaan");
  const mb = await page.evaluate(() => {
    const T = Tempur._test;
    const D = AeternaData;
    const out = {};
    const L = 4, Z = 1;
    const M = Object.assign({}, D.ENEMY_CLASS_MULTS.MINI_BOSS);
    M.hp *= D.ENEMY_TIER_DEFAULTS.MINI_BOSS.hpMult; // PE-10a: HP tingkat x hpMult
    const baseHp = 75 + L * 28 + Z * Z * 18, baseAtk = 18 + L * 4.2, baseDef = 10 + L * 2.6;
    let B = __pe8b.start([{ speciesId: "mon_z1_wolf", tier: "MINI_BOSS", level: L }], ["sora"], { supportGauge: true, assists: ["assist_squad"] });
    let e = B.enemies[0];
    out.wolf = { hp: e.maxHp, atk: e.baseAtk, def: e.baseDef, lv: e.lv, name: e.name, moves: e.moveIds, size: e.displaySize, mini: e.isMiniBoss, tier: e.tier,
      expHp: Math.round(baseHp * M.hp * 1), expAtk: Math.round(baseAtk * M.atk), expDef: Math.round(baseDef * M.def), on: B.supportGaugeOn, assists: B.assists.length };
    Tempur.stop();
    // Skala gambar: lembar mon_z1_wolf 96 px -> 192 px (sel 128 x1,5); mob 144 px.
    B = __pe8b.start([{ speciesId: "mon_z1_wolf", level: L }], ["sora"]);
    out.mobSize = B.enemies[0].displaySize;
    Tempur.stop();
    // statMod spesies ikut dikalikan
    const sp = D.MONSTER_SPECIES.mon_z1_wolf;
    const prevMod = sp.statMod;
    sp.statMod = { hp: 2, atk: 1.5 };
    B = __pe8b.start([{ speciesId: "mon_z1_wolf", tier: "MINI_BOSS", level: L }], ["sora"]);
    out.mod = { hp: B.enemies[0].maxHp, atk: B.enemies[0].baseAtk, expHp: Math.round(baseHp * M.hp * 2), expAtk: Math.round(baseAtk * M.atk * 1.5) };
    sp.statMod = prevMod;
    Tempur.stop();
    // customName menang atas elite.name
    B = __pe8b.start([{ speciesId: "mon_z1_wolf", tier: "MINI_BOSS", level: L, customName: "Serigala Penjaga" }], ["sora"]);
    out.custom = B.enemies[0].name;
    Tempur.stop();
    out.tiers = {
      boss: T.resolveEnemyTier({ bossId: "boss_l10" }),
      eboss: T.resolveEnemyTier({ bossId: "eboss_l5" }),
      duel: T.resolveEnemyTier({ duelistId: "duel_x" }),
      mob: T.resolveEnemyTier({ speciesId: "mon_z1_wolf" }),
      given: T.resolveEnemyTier({ speciesId: "mon_z1_wolf", tier: "elite" })
    };
    out.expectedMoves = sp.moves.concat(sp.elite.addMoves);
    out.eliteName = sp.elite.name;
    return out;
  });
  check("Mini bos MOB: stat = ENEMY_CLASS_MULTS.MINI_BOSS x hpMult tingkat (PE-10a) x statMod (kosong = 1)", mb.wolf.hp === mb.wolf.expHp && mb.wolf.atk === mb.wolf.expAtk && mb.wolf.def === mb.wolf.expDef && mb.wolf.tier === "MINI_BOSS", mb.wolf);
  check("Mini bos: statMod spesies ikut dikalikan", mb.mod.hp === mb.mod.expHp && mb.mod.atk === mb.mod.expAtk, mb.mod);
  check("Mini bos: jurus = jurus spesies + elite.addMoves", JSON.stringify(mb.wolf.moves) === JSON.stringify(mb.expectedMoves), mb.wolf.moves);
  check("Mini bos: nama = elite.name bila customName kosong; customName menang", mb.wolf.name === mb.eliteName && mb.custom === "Serigala Penjaga", [mb.wolf.name, mb.custom]);
  check("Mini bos: lembar 96 px digambar 288 px (x2 dari mob 144, P0 5.2b), aura, level apa adanya", mb.wolf.size === 288 && mb.mobSize === 144 && Math.abs(mb.wolf.size / mb.mobSize - 2) < 1e-9 && mb.wolf.mini && mb.wolf.lv === 4, mb.wolf);
  check("Mini bos: tanpa Support Gauge & assist", mb.wolf.on === false && mb.wolf.assists === 0, mb.wolf);
  check("Tier bawaan: boss_ = LABYRINTH_BOSS, eboss_ = EXTRA_BOSS, duelistId = MINI_BOSS, lainnya MOB",
    mb.tiers.boss === "LABYRINTH_BOSS" && mb.tiers.eboss === "EXTRA_BOSS" && mb.tiers.duel === "MINI_BOSS" && mb.tiers.mob === "MOB" && mb.tiers.given === "ELITE", mb.tiers);

  // ---------------------------------------------------------------- 7. Nomor fase, parryAid, jalur damage, KO
  console.log("7. Nomor fase, parryAid, jalur damage, companion KO");
  const misc = await page.evaluate(async () => {
    const T = Tempur._test;
    const out = {};
    // Nomor fase mulai 1 (gerbang 50% boss_l10 = 1)
    const phases = [];
    let B = __pe8b.start([{ bossId: "boss_l10", level: 10 }], ["sora"], { isBoss: true, canFlee: false,
      onPhaseGate: (n, resume) => { phases.push(n); resume(); } });
    const boss = B.enemies[0];
    out.gates = boss.phaseGates.slice();
    T.damage(boss, boss.hp - Math.floor(boss.maxHp * 0.5) + 20);
    out.phases = phases.slice();
    out.bossHp = { hp: boss.hp, gate: Math.floor(boss.maxHp * 0.5) };
    Tempur.stop();
    // parryAid dari pengaturan perangkat
    const KEY = "aeterna_pwa_settings";
    const prev = localStorage.getItem(KEY);
    const meta = Sistem.state.meta;
    localStorage.setItem(KEY, JSON.stringify({ visualFx: "FULL", parryAid: false }));
    out.aidFalse = T.isParryAidOn();
    localStorage.setItem(KEY, JSON.stringify({ visualFx: "FULL" }));
    meta.parryAid = false; // meta tidak dibaca lagi
    out.aidNoField = T.isParryAidOn();
    delete meta.parryAid;
    localStorage.removeItem(KEY);
    out.aidNoKey = T.isParryAidOn();
    localStorage.setItem(KEY, JSON.stringify({ parryAid: true }));
    out.aidTrue = T.isParryAidOn();
    if (prev === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, prev);
    // revive & deathSave dicek sebelum HP 0
    B = __pe8b.start([{ speciesId: "mon_z1_wolf", level: 1 }], ["sora", "toma"]);
    const s = B.allies[0], t = B.allies[1];
    s.deathSave = { hp: 1 };
    T.damage(s, 99999);
    t.revive = { pct: 40 };
    T.damage(t, 99999);
    out.saves = { soraHp: s.hp, soraAlive: s.alive, tomaHp: t.hp, tomaExp: Math.max(1, Math.round(t.maxHp * 0.4)), tomaAlive: t.alive, used: !s.deathSave && !t.revive };
    Tempur.stop();
    // Companion KO tetap HP 0 setelah menang (Sistem asli) dan tidak ikut tempur berikutnya
    const st = Sistem.state;
    __pe8b.lastApplied = null; __pe8b.lastPayload = null;
    __pe8b.start([{ speciesId: "mon_z1_wolf", level: 1 }], ["sora", "toma"], { devTest: false });
    B = Tempur._test.B;
    T.damage(B.allies[1], 99999);
    T.killEnemies();
    for (let i = 0; i < 80 && !__pe8b.lastPayload; i++) await __pe8b.wait(100); // panel hasil (P0 5.9f) menutup sendiri sesudah 3 detik
    out.ko = { tomaHp: st.roster.toma.hp, tomaAlive: st.roster.toma.alive, outcome: __pe8b.lastPayload && __pe8b.lastPayload.outcome };
    __pe8b.start([{ speciesId: "mon_z1_wolf", level: 1 }], ["sora", "toma"], {}, true);
    out.ko.nextAllies = Tempur._test.B.allies.map((a) => a.id);
    Tempur.stop();
    out.ko.tomaHpAfterNext = st.roster.toma.hp;
    st.roster.toma.hp = 1;
    __pe8b.restore();
    return out;
  });
  check("phaseGates persen dikonversi ([50] -> 0,5)", JSON.stringify(misc.gates) === "[0.5]", misc.gates);
  check("onPhaseGate: gerbang 50% boss_l10 = fase 1", JSON.stringify(misc.phases) === "[1]" && misc.bossHp.hp === misc.bossHp.gate, misc);
  check("parryAid dari aeterna_pwa_settings (false dihormati)", misc.aidFalse === false, misc);
  check("parryAid: kunci/field tidak ada = true; meta.parryAid tidak dibaca", misc.aidNoField === true && misc.aidNoKey === true && misc.aidTrue === true, misc);
  check("deathSave & revive dicek sebelum HP 0 (sekali pakai)", misc.saves.soraHp === 1 && misc.saves.soraAlive && misc.saves.tomaHp === misc.saves.tomaExp && misc.saves.tomaAlive && misc.saves.used, misc.saves);
  check("Companion KO tetap HP 0 setelah menang, tidak dihidupkan di tempur berikutnya",
    misc.ko.outcome === "WIN" && misc.ko.tomaHp === 0 && JSON.stringify(misc.ko.nextAllies) === '["sora"]' && misc.ko.tomaHpAfterNext === 0, misc.ko);

  // ---------------------------------------------------------------- 8. Tempur nyata singkat & konsol
  console.log("8. Konsol dan 404");
  await page.evaluate(() => {
    __pe8b.start([{ speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 5 }], ["sora", "toma"], { supportGauge: false });
    Tempur._test.manual(false); Tempur._test.nextTurn();
  });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: path.join(process.env.PE8B_SHOT_DIR || require("os").tmpdir(), "pe8b_battle.png") }).catch(() => {});
  await page.evaluate(() => { Tempur.stop(); __pe8b.restore(); });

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
