/* Uji otomatis PE-7 + PE-7b (parry ketukan, fase maju, arena 4 lapis, sprite per sel, defeatedSpecies).
 * Jalankan dari akar repo:  node tests/pe7_tempur_uji.js
 * Butuh Playwright + Chromium. Server statis kecil dijalankan sendiri (tanpa dependensi lain).
 * Alur memakai Permainan baru (Mode Standar) dari layar judul; tempur uji memakai encounter.devTest
 * (tidak menulis save), kecuali uji defeatedSpecies ujung-ke-ujung.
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

  // Pembantu di halaman: mulai tempur uji dalam jam manual.
  await page.evaluate(() => {
    window.__pe7 = {
      start(enemies, party, extra) {
        const st = Sistem.state;
        if (!window.__pe7.saved) window.__pe7.saved = { party: st.world.activeParty.slice(), zone: st.world.zone };
        st.world.activeParty = party || ["sora"];
        let payload = null;
        const enc = Object.assign({ devTest: true, canFlee: true, zone: 1, floor: 1, enemies: enemies }, extra || {});
        Tempur.start(enc, (p) => { window.__pe7.lastPayload = p; });
        Tempur._test.manual(true);
        const B = Tempur._test.B;
        B.allies.forEach((a) => { a.baseEva = 0; a.hp = a.maxHp; a.fp = 2; }); // tanpa dodge acak
        return B;
      },
      restore() {
        const s = window.__pe7.saved;
        if (s) { Sistem.state.world.activeParty = s.party; Sistem.state.world.zone = s.zone; }
      }
    };
  });

  // ---------------------------------------------------------------- 1. Urutan & waktu ketukan
  console.log("1. Urutan ketukan dan waktu");
  const sched = await page.evaluate(() => {
    const T = Tempur._test;
    const claw = T.buildBeatSchedule(AeternaData.MONSTER_MOVES.mv_z1_wolf_claw.beats);
    const def = T.buildBeatSchedule([{}]);
    const over = T.buildBeatSchedule([{ tempo: "LAMBAT", windup: 100 }]);
    const fLo = T.buildBeatSchedule(AeternaData.MONSTER_MOVES.mv_z1_wolf_pounce.beats, { rand: () => 0 });
    const fHi = T.buildBeatSchedule(AeternaData.MONSTER_MOVES.mv_z1_wolf_pounce.beats, { rand: () => 0.999999 });
    const fR = []; for (let i = 0; i < 50; i++) fR.push(T.buildBeatSchedule(AeternaData.MONSTER_MOVES.mv_z1_wolf_pounce.beats)[0].hold);
    return { claw, def, over, fLo: fLo[0].hold, fHi: fHi[0].hold, fMin: Math.min.apply(null, fR), fMax: Math.max.apply(null, fR) };
  });
  check("Cakar Ganda: ketukan 1 CEPAT 300/90/170, detik kena 560", sched.claw[0].windup === 300 && sched.claw[0].hold === 90 && sched.claw[0].swing === 170 && sched.claw[0].strikeAt === 560, sched.claw[0]);
  check("Cakar Ganda: ketukan 2 mulai 560+gap 220=780, kena 1340", sched.claw[1].start === 780 && sched.claw[1].strikeAt === 1340, sched.claw[1]);
  check("Tempo bawaan NORMAL 360/150/200 (710), gap 260", sched.def[0].windup === 360 && sched.def[0].hold === 150 && sched.def[0].swing === 200 && sched.def[0].gap === 260 && sched.def[0].strikeAt === 710, sched.def[0]);
  check("windup diisi menimpa tempo LAMBAT", sched.over[0].windup === 100 && sched.over[0].hold === 220 && sched.over[0].swing === 260, sched.over[0]);
  check("Tipuan: tahan diacak antara hold 200 dan holdMax 550", sched.fLo === 200 && sched.fHi === 550 && sched.fMin >= 200 && sched.fMax <= 550, sched);

  const seq = await page.evaluate(() => {
    const B = __pe7.start([{ speciesId: "mon_z1_wolf", level: 1 }]);
    const T = Tempur._test;
    const P = T.attack(0, "mv_z1_wolf_claw", "sora");
    const atk = P.attacker;
    const A = P.approachMs;
    const snap = (t) => { T.stepParryTo(t); return { t, col: atk.pose.col, row: atk.pose.row, dx: Math.round(atk.animOffsetX), crouch: +(atk.crouch || 0).toFixed(2) }; };
    // Fase maju 0-400, ketukan 1: ancang 400-700, tahan 700-790, ayun 790-960, kena 960 (+150),
    // jeda 220 -> ketukan 2 mulai 1180: ancang 1180-1480, tahan 1480-1570, ayun 1570-1740.
    const out = [snap(1), snap(200), snap(A - 1), snap(A + 100), snap(A + 300), snap(A + 330), snap(A + 480), snap(A + 559), snap(A + 570), snap(A + 700), snap(A + 1100)];
    const sora = B.allies[0];
    const dist = Math.abs(sora.homeX - atk.homeX);
    const tx = (sora.homeX - atk.homeX) * 0.7;
    const ax = P.approach ? P.approach.toX : null;
    // Ketukan 2 tidak mengulang fase maju: tidak ada frame diam (baris 1) dari mulai ketukan 1 sampai kena terakhir.
    let idleDuring = 0;
    for (let t = A + 1110; t < P.beats[1].strikeAt; t += 10) { T.stepParryTo(t); if (atk.pose.row === 0) idleDuring++; }
    const finishAt = P.finishAt;
    const beats = P.beats.map((b) => ({ start: b.start, strikeAt: b.strikeAt, gap: b.gap }));
    const last = T.finishParry();
    return { out, A, dist, tx: Math.round(tx), ax: ax === null ? null : Math.round(ax), apx: P.approach, beats, idleDuring, finishAt, homeBack: atk.animOffsetX === 0 && !atk.scripted, phase: B.phase, glintSeen: last.beats.every((b) => b.glinted), pending: B.manualPendingTurn };
  });
  const s = seq.out;
  check("Fase maju: approachMs 400 & approachPct 45 dari PARRY_CONFIG", seq.A === 400 && seq.apx && seq.apx.ms === 400 && seq.apx.pct === 45, seq.apx);
  check("Fase maju = baris 1 (diam) sebelum ancang-ancang, bergerak halus ke target", s[0].row === 0 && s[1].row === 0 && s[2].row === 0 && s[0].dx <= 0 && s[1].dx < 0 && s[1].dx > seq.ax, s.slice(0, 3));
  check("Fase maju sampai 45% jarak (" + Math.round(seq.dist * 0.45) + " px di 720x1280) tepat sebelum ancang-ancang", Math.abs(seq.ax + seq.dist * 0.45) <= 1 && Math.abs(s[2].dx - seq.ax) <= 1, { ax: seq.ax, s2: s[2], dist: seq.dist });
  check("Urutan: fase maju lalu ancang-ancang (ketukan 1 mulai di t = approachMs)", seq.beats[0].start === 400 && seq.beats[0].strikeAt === 960 && s[3].row === 1 && s[3].col === 0, { b: seq.beats[0], s3: s[3] });
  check("Ancang-ancang = frame 1, mundur ~12 px dari posisi maju", s[4].dx === seq.ax + 12, s[4]);
  check("Tahan = frame 2 di posisi mundur", s[5].col === 1 && s[5].dx === seq.ax + 12, s[5]);
  check("Ayun = frame 3, tiba di 70% jarak total tepat di detik kena", s[6].col === 2 && Math.abs(s[7].dx - seq.tx) <= 3, { s6: s[6], s7: s[7], tx: seq.tx });
  check("Kena = frame 4 ditahan di titik 70%", s[8].col === 3 && s[8].dx === seq.tx && s[9].col === 3, [s[8], s[9]]);
  check("Ketukan 2 tanpa fase maju ulang: mulai 960+220=1180, ancang-ancang ke posisi maju - 12 px", seq.beats[1].start === 1180 && seq.beats[1].strikeAt === 1740 && s[10].col === 1 && s[10].dx === seq.ax + 12 && seq.idleDuring === 0, { b: seq.beats[1], s10: s[10], idle: seq.idleDuring });
  check("Posisi maju & ayun tidak melewati target", seq.ax < 0 && seq.tx > -seq.dist && Math.abs(seq.tx) < seq.dist, seq);
  check("Selesai = kena terakhir + 150 + 250 ms, lalu kembali ke tempat", seq.finishAt === 1740 + 150 + 250 && seq.homeBack && seq.phase === "ANIMATING", seq);
  check("Kilau di setiap detik kena", seq.glintSeen);

  // ---------------------------------------------------------------- 2. Jendela sukses / gagal
  console.log("2. Jendela sukses/gagal");
  const win = await page.evaluate(() => {
    const T = Tempur._test;
    const cfg = AeternaData.PARRY_CONFIG;
    const A = cfg.approachMs, S = A + 710; // detik kena ketukan NORMAL = fase maju + 360 + 150 + 200
    function one(times, prep, move) {
      const B = __pe7.start([{ speciesId: "mon_z1_slime", level: 1 }]);
      const sora = B.allies[0];
      if (prep) prep(sora);
      const fp0 = sora.fp, hp0 = sora.hp;
      const P = T.attack(0, move || { name: "Uji", target: "SINGLE", power: 1, dmgType: "BLUNT", beats: [{ tempo: "NORMAL" }] }, "sora");
      times.forEach((t) => { T.stepParryTo(t); T.input(); });
      const done = T.finishParry();
      const b = done.beats[0];
      return { ok: b.success, input: b.input, fp: sora.fp - fp0, dmg: hp0 - sora.hp, start: b.start, strikeAt: b.strikeAt, winStart: b.winStart, winEnd: b.winEnd, approach: done.approach, approachMs: done.approachMs, unparryable: done.unparryable };
    }
    // Pembanding: fase maju dimatikan sementara (approachMs 0) -> jendela relatif detik kena harus sama.
    const keep = cfg.approachMs;
    cfg.approachMs = 0;
    const noAp = one([710 - 140]);
    cfg.approachMs = keep;
    return {
      cfg, S, A, noAp,
      early: one([S - 140]), tooEarly: one([S - 141]), late: one([S + 70]), tooLate: one([S + 71]), none: one([]),
      twiceOk: one([S - 50, S - 10]), failThenOk: one([A + 300, S - 50]),
      duringApproach: one([200, S - 20]),
      bonus: one([S - 200], (u) => { u.tempParryMod = { windowMs: 60, turns: 1 }; }),
      bonusMiss: one([S - 201], (u) => { u.tempParryMod = { windowMs: 60, turns: 1 }; }),
      gear: one([S - 165], (u) => { u.gearParryWindow = 25; }),
      mitig: one([], (u) => { u.tempParryMod = { windowMs: 0, failMitigatePct: 100, turns: 1 }; }),
      noBeats: one([], null, { name: "Tanpa Ketukan", target: "SINGLE", power: 1, dmgType: "BLUNT", beats: [] })
    };
  });
  check("PARRY_CONFIG dibaca dari data (140/70/1/1.2/breakOnFull 0, approach 400 ms / 45%)", win.cfg.windowBeforeMs === 140 && win.cfg.windowAfterMs === 70 && win.cfg.fpPerBeat === 1 && win.cfg.riposteBasePower === 1.2 && win.cfg.breakOnFull === 0 && win.cfg.approachMs === 400 && win.cfg.approachPct === 45, win.cfg);
  check("Masukan 140 ms sebelum kena = SUKSES (0 damage, +1 FP)", win.early.ok && win.early.dmg === 0 && win.early.fp === 1, win.early);
  check("Masukan 141 ms sebelum kena = GAGAL (damage penuh)", !win.tooEarly.ok && win.tooEarly.dmg > 0 && win.tooEarly.fp === 0, win.tooEarly);
  check("Masukan 70 ms sesudah kena = SUKSES", win.late.ok && win.late.dmg === 0, win.late);
  check("Masukan 71 ms sesudah kena = GAGAL", !win.tooLate.ok && win.tooLate.dmg > 0, win.tooLate);
  check("Tanpa masukan = GAGAL", !win.none.ok && win.none.dmg > 0, win.none);
  check("Masukan kedua pada ketukan sama diabaikan (sukses tetap)", win.twiceOk.ok && win.twiceOk.input.t === win.S - 50, win.twiceOk);
  check("Masukan pertama di luar jendela mengunci GAGAL", !win.failThenOk.ok && win.failThenOk.input.t === win.A + 300, win.failThenOk);
  check("Fase maju tidak dihitung ke jendela: ketukan mulai di approachMs, jendela = kena-140..kena+70",
    win.early.start === win.A && win.early.strikeAt === win.S && win.early.winStart === win.S - 140 && win.early.winEnd === win.S + 70 &&
    win.noAp.start === 0 && win.noAp.strikeAt === 710 && (win.early.strikeAt - win.early.winStart) === (win.noAp.strikeAt - win.noAp.winStart) && win.noAp.ok, { ap: win.early, noAp: win.noAp });
  check("Masukan selama fase maju diabaikan (tidak mengunci gagal)", win.duringApproach.ok && win.duringApproach.input.t === win.S - 20, win.duringApproach);
  check("Jurus tanpa beats (beats: []) tanpa fase maju", win.noBeats.unparryable && win.noBeats.approach === null && win.noBeats.approachMs === 0 && win.noBeats.start === 0 && win.noBeats.dmg > 0, win.noBeats);
  check("PARRY_MOD.windowMs ditambahkan ke sisi sebelum (+60)", win.bonus.ok && !win.bonusMiss.ok && win.bonus.winEnd === win.S + 70, { b: win.bonus, m: win.bonusMiss });
  check("Efek gear Parry Window ditambahkan ke sisi sebelum (+25)", win.gear.ok && win.gear.winStart === win.S - 165, win.gear);
  check("PARRY_MOD.failMitigatePct mengurangi damage gagal", !win.mitig.ok && win.mitig.dmg === 1, win.mitig);

  // ---------------------------------------------------------------- 3. Tiga jenis target
  console.log("3. Target SINGLE / AOE / RANDOM");
  const tg = await page.evaluate(() => {
    const T = Tempur._test;
    const party = ["sora", "toma", "nata"];
    // SINGLE
    let B = __pe7.start([{ speciesId: "mon_z1_wolf", level: 1 }], party);
    let P = T.attack(0, "mv_z1_wolf_claw", "toma");
    let done = T.finishParry();
    const single = done.beats.map((b) => b.targets.map((u) => u.id));
    // AOE sukses
    B = __pe7.start([{ speciesId: "mon_z1_raider", level: 1 }], party);
    let fp0 = B.allies.map((a) => a.fp), hp0 = B.allies.map((a) => a.hp);
    P = T.attack(0, "mv_z1_raider_smoke", "sora");
    T.stepParryTo(P.beats[0].strikeAt - 20); T.input();
    done = T.finishParry();
    const aoeOk = { targets: done.beats[0].targets.map((u) => u.id), fp: B.allies.map((a, i) => a.fp - fp0[i]), dmg: B.allies.map((a, i) => hp0[i] - a.hp), riposte: done.riposte };
    // AOE gagal
    B = __pe7.start([{ speciesId: "mon_z1_raider", level: 1 }], party);
    fp0 = B.allies.map((a) => a.fp); hp0 = B.allies.map((a) => a.hp);
    P = T.attack(0, "mv_z1_raider_smoke", "sora");
    done = T.finishParry();
    const aoeFail = { fp: B.allies.map((a, i) => a.fp - fp0[i]), dmg: B.allies.map((a, i) => hp0[i] - a.hp) };
    // RANDOM: ketukan 1 dan 3 sukses, 2 gagal
    B = __pe7.start([{ bossId: "eboss_l5", level: 5 }], party, { isBoss: true, canFlee: false });
    fp0 = {}; hp0 = {}; B.allies.forEach((a) => { fp0[a.id] = a.fp; hp0[a.id] = a.hp; a.maxFp = 99; });
    P = T.attack(0, "mv_eboss_l5_pack", "sora");
    T.stepParryTo(P.beats[0].strikeAt - 10); T.input();
    T.stepParryTo(P.beats[2].strikeAt - 10); T.input();
    done = T.finishParry();
    const rnd = done.beats.map((b) => ({ id: b.targets.length === 1 ? b.targets[0].id : null, ok: b.success }));
    const fpGain = {}, dmg = {};
    B.allies.forEach((a) => { fpGain[a.id] = a.fp - fp0[a.id]; dmg[a.id] = hp0[a.id] - a.hp; });
    return { single, aoeOk, aoeFail, rnd, fpGain, dmg, full: done.fullParry };
  });
  check("SINGLE: satu target untuk semua ketukan", tg.single.length === 2 && tg.single.every((t) => t.length === 1 && t[0] === "toma"), tg.single);
  check("AOE sukses: semua 0 damage, masing-masing +1 FP", tg.aoeOk.targets.length === 3 && tg.aoeOk.fp.every((f) => f === 1) && tg.aoeOk.dmg.every((d) => d === 0), tg.aoeOk);
  check("AOE sukses: pelaku serangan balik = Sora", tg.aoeOk.riposte && tg.aoeOk.riposte.actorId === "sora", tg.aoeOk.riposte);
  check("AOE gagal: semua kena, tanpa FP", tg.aoeFail.dmg.every((d) => d > 0) && tg.aoeFail.fp.every((f) => f === 0), tg.aoeFail);
  const sumFp = (id) => tg.rnd.reduce((n, b) => n + (b.id === id && b.ok ? 1 : 0), 0);
  check("RANDOM: tiap ketukan satu target, dinilai untuk karakter itu",
    tg.rnd.length === 3 && tg.rnd.every((b) => b.id) && tg.rnd[0].ok && !tg.rnd[1].ok && tg.rnd[2].ok &&
    ["sora", "toma", "nata"].every((id) => tg.fpGain[id] === sumFp(id)) && tg.dmg[tg.rnd[1].id] > 0 && !tg.full, tg);

  // ---------------------------------------------------------------- 4. Serangan balik hanya jika semua sukses
  console.log("4. Serangan balik");
  const rp = await page.evaluate(() => {
    const T = Tempur._test;
    function run(hitBoth) {
      const B = __pe7.start([{ speciesId: "mon_z1_wolf", level: 1 }]);
      const e = B.enemies[0], sora = B.allies[0];
      const hp0 = e.hp, br0 = e.breakGauge, fp0 = sora.fp, turn0 = B.turnCount;
      const P = T.attack(0, "mv_z1_wolf_claw", "sora");
      T.stepParryTo(P.beats[0].strikeAt - 30); T.input();
      if (hitBoth) { T.stepParryTo(P.beats[1].strikeAt - 30); T.input(); }
      const done = T.finishParry();
      return { full: done.fullParry, riposte: done.riposte || null, enemyDmg: hp0 - e.hp, breakDrop: br0 - e.breakGauge, fp: sora.fp - fp0,
        expectPower: 1.2 * (1 + (sora.passives.ripostePct || 0) / 100), dmgType: sora.dmgType, turnUsed: B.turnCount !== turn0 };
    }
    return { all: run(true), one: run(false) };
  });
  check("Semua sukses: serangan balik (power 1.2 x (1+ripostePct), tipe senjata)", rp.all.full && rp.all.riposte && Math.abs(rp.all.riposte.power - rp.all.expectPower) < 1e-9 && rp.all.riposte.dmgType === rp.all.dmgType && rp.all.enemyDmg > 0, rp.all);
  check("Semua sukses: Break utuh (PE-10a; dulu -1), tidak memakan giliran", rp.all.breakDrop === 0 && !rp.all.turnUsed && rp.all.fp === 2, rp.all);
  check("Satu gagal: tanpa serangan balik, Break utuh, FP ketukan sukses tetap", !rp.one.full && !rp.one.riposte && rp.one.breakDrop === 0 && rp.one.enemyDmg === 0 && rp.one.fp === 1, rp.one);

  // ---------------------------------------------------------------- 5. Batas keadilan
  console.log("5. Batas keadilan");
  const fair = await page.evaluate(() => {
    const T = Tempur._test;
    const a = T.buildBeatSchedule([{ swing: 100, gap: 50 }, {}], { tempoMult: 0.5 });
    const b = T.buildBeatSchedule([{}, {}, {}, {}, {}, {}, {}]);
    const c = T.buildBeatSchedule([{ tempo: "CEPAT" }], { tempoMult: 0.85 });
    // Elite (0,9) x shift (0,85) + fase maju: batas tetap berlaku, fase maju tidak dikali tempo.
    const d = T.buildBeatSchedule(AeternaData.MONSTER_MOVES.mv_z1_wolf_claw.beats.concat([{}, {}, {}, {}]), { tempoMult: 0.9 * 0.85, startAt: AeternaData.PARRY_CONFIG.approachMs });
    const B = __pe7.start([{ speciesId: "mon_z1_raider", level: 1, isElite: true }]);
    const P = T.attack(0, "mv_z1_raider_stab", "sora");
    const el = { mult: B.enemies[0].tempoMult, beat: P.beats[0] };
    T.finishParry();
    return { a, b: b.length, c: c[0], d, el };
  });
  check("swing minimal 160 ms setelah pengali", fair.a[0].swing === 160 && fair.c.swing === 160, { a: fair.a[0], c: fair.c });
  check("gap minimal 200 ms", fair.a[0].gap === 200, fair.a[0]);
  check("maksimal 5 ketukan per jurus", fair.b === 5, fair.b);
  check("Pengali elite x shift (0,765) + fase maju: swing >= 160, gap >= 200, maks 5, mulai 400", fair.d.length === 5 && fair.d[0].start === 400 && fair.d.every((x) => x.swing >= 160) && fair.d.every((x) => x.gap >= 200) && fair.d[0].swing === 160 && fair.d[0].gap === 200, fair.d.map((x) => [x.start, x.swing, x.gap]));
  check("Pengali elite (tempoMult 0,9) dipakai: 324/135/180, mulai setelah fase maju", fair.el.mult === 0.9 && fair.el.beat.windup === 324 && fair.el.beat.hold === 135 && fair.el.beat.swing === 180 && fair.el.beat.start === 400, fair.el);

  // ---------------------------------------------------------------- 6. Solo Tempo
  console.log("6. Solo Tempo");
  const solo = await page.evaluate(() => {
    const T = Tempur._test;
    const d = Sistem.getDerivedStats("sora");
    let B = __pe7.start([{ speciesId: "mon_z1_slime", level: 1 }], ["sora"]);
    const soloSpd = B.allies[0].baseSpd, isSolo = B.isSolo;
    const fp0 = B.allies[0].fp;
    const P = T.attack(0, "mv_z1_slime_slam", "sora");
    T.stepParryTo(P.beats[0].strikeAt - 10); T.input(); T.finishParry();
    const soloFp = B.allies[0].fp - fp0;
    B = __pe7.start([{ speciesId: "mon_z1_slime", level: 1 }], ["sora", "toma"]);
    const duoSpd = B.allies[0].baseSpd;
    return { data: AeternaData.SOLO_TEMPO, soloSpd, duoSpd, isSolo, soloFp, pct: T.getSoloTempoSpdPct(), dSpd: d.spd };
  });
  check("SOLO_TEMPO = { spdPct: 15 } (tanpa extraFpOnPerfectParry)", JSON.stringify(solo.data) === '{"spdPct":15}', solo.data);
  check("Solo: SPD +15% saja", solo.isSolo && solo.soloSpd === Math.round(solo.duoSpd * 1.15) && solo.pct === 15, solo);
  check("Solo: tangkis sukses tetap +1 FP (tanpa FP ekstra)", solo.soloFp === 1, solo.soloFp);

  // ---------------------------------------------------------------- 7. Fallback arena & sprite
  console.log("7. Fallback arena dan sprite");
  const fb = await page.evaluate(async () => {
    const T = Tempur._test;
    const pick = (enc, z, f) => T.pickArenaId(enc, z, f);
    const cand = (enc, z, f) => T.resolveArenaCandidates(enc, z, f).candidates;
    const arena = {
      given: pick({ arenaId: "z1_dungeon" }, 1, 1), f1: pick({}, 1, 1), f2: pick({}, 1, 2), f3: pick({}, 1, 3), f4: pick({}, 1, 4),
      dungeon: pick({ isDungeon: true }, 1, 3), labKnight: pick({ isDungeon: true, enemies: [{ speciesId: "mon_z1_sentinel", tier: "ELITE" }] }, 1, 10),
      eboss: pick({ enemies: [{ bossId: "eboss_l5" }] }, 1, 5), boss: pick({ enemies: [{ bossId: "boss_l10" }] }, 1, 10),
      unknown: cand({ arenaId: "arena_z1_field" }, 1, 1), z3: cand({}, 3, 25)
    };
    let B = __pe7.start([{ speciesId: "mon_z1_wolf", level: 1 }, { archetypeId: "arch_skirmisher", level: 1, tier: "MINI_BOSS" }, { archetypeId: "arch_beast", level: 1, isElite: true }, { archetypeId: "arch_insect", level: 1 }], ["sora", "aoi"]);
    await new Promise((r) => setTimeout(r, 600));
    const sh = B.enemies.map((e) => ({ keys: e.sheetKeys, size: e.displaySize, sp: e.strikePoint, species: e.speciesId }));
    const chars = B.allies.map((a) => ({ id: a.id, keys: a.sheetKeys, sheet: !!T.getUnitSheet(a) }));
    const arenaUsed = Tempur.getState().arenaId;
    Sistem.state.world.zone = 3;
    B = __pe7.start([{ archetypeId: "arch_beast", level: 25 }, { archetypeId: "arch_ooze", level: 25 }]);
    const z3 = B.enemies.map((e) => ({ keys: e.sheetKeys, species: e.speciesId }));
    await new Promise((r) => setTimeout(r, 300));
    const z3Arena = Tempur.getState().arenaId;
    __pe7.restore();
    B = __pe7.start([{ bossId: "boss_l10", level: 10 }], ["sora"], { isBoss: true, isDungeon: true, canFlee: false });
    await new Promise((r) => setTimeout(r, 600));
    const boss = { keys: B.enemies[0].sheetKeys, sp: B.enemies[0].strikePoint, size: B.enemies[0].displaySize, arena: Tempur.getState().arenaId };
    return { arena, arenaUsed, sh, chars, z3, z3Arena, boss };
  });
  const a = fb.arena;
  check("Arena: encounter.arenaId dipakai bila ada", a.given === "z1_dungeon", a);
  check("Arena: lantai 2-3 hutan, lainnya padang", a.f1 === "z1_plains" && a.f2 === "z1_forest" && a.f3 === "z1_forest" && a.f4 === "z1_plains", a);
  check("Arena: dungeon/labirin (Ksatria L10) = z1_dungeon; eboss_l5/boss_l10 = z1_boss", a.dungeon === "z1_dungeon" && a.labKnight === "z1_dungeon" && a.eboss === "z1_boss" && a.boss === "z1_boss", a);
  check("Arena tidak ada -> z1_plains; zona tanpa arena -> gradien", JSON.stringify(a.unknown) === '["z1_plains"]' && a.z3.length === 0 && fb.z3Arena === null && fb.arenaUsed === "z1_plains", { u: a.unknown, z3: a.z3, used: fb.arenaUsed, z3a: fb.z3Arena });
  check("Sprite spesies: wolf 144 px, strikePoint 2/68", fb.sh[0].keys[0] === "mon_z1_wolf" && fb.sh[0].size === 144 && fb.sh[0].sp.xPct === 2 && fb.sh[0].sp.yPct === 68, fb.sh[0]);
  check("Mini bos (keluarga skirmisher) = raider_chief 288 px (P0 5.2b)", fb.sh[1].species === "mon_z1_raider_chief" && fb.sh[1].keys[0] === "mon_z1_raider_chief" && fb.sh[1].size === 288, fb.sh[1]);
  check("Elite 1,15x (166 px)", fb.sh[2].species === "mon_z1_wolf" && fb.sh[2].size === 166, fb.sh[2]);
  check("Tanpa spesies & tanpa lembar -> prosedural (tanpa permintaan file)", fb.sh[3].species === null && fb.sh[3].keys.length === 0, fb.sh[3]);
  check("Zona tanpa spesies: arch_beast -> mon_arch_beast (cadangan terakhir); ooze -> prosedural", fb.z3[0].species === null && JSON.stringify(fb.z3[0].keys) === '["mon_arch_beast"]' && fb.z3[1].keys.length === 0, fb.z3);
  check("Karakter: Sora lembar char_sora dimuat; Aoi tanpa lembar -> cadangan", fb.chars[0].keys[0] === "char_sora" && fb.chars[0].sheet && fb.chars[1].keys.length === 0 && !fb.chars[1].sheet, fb.chars);
  check("Bos L10: mon_boss_l10 384 px (Perbaikan 1A), strikePoint 0/73, arena z1_boss", fb.boss.keys[0] === "mon_boss_l10" && fb.boss.size === 384 && fb.boss.sp.xPct === 0 && fb.boss.sp.yPct === 73 && fb.boss.arena === "z1_boss", fb.boss);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(process.env.PE7_SHOT_DIR || require("os").tmpdir(), "pe7_boss.png") }).catch(() => {});

  // ---------------------------------------------------------------- 8. defeatedSpecies
  console.log("8. defeatedSpecies");
  const ds = await page.evaluate(async () => {
    const T = Tempur._test;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    __pe7.lastPayload = null;
    __pe7.start([{ archetypeId: "arch_beast", level: 1 }, { speciesId: "mon_z1_raider", level: 1 }]);
    T.killEnemies();
    await wait(1100);
    const p1 = __pe7.lastPayload;
    __pe7.lastPayload = null;
    __pe7.start([{ bossId: "eboss_l5", level: 5 }], ["sora"], { isBoss: true, canFlee: false });
    T.killEnemies();
    await wait(1100);
    const p2 = __pe7.lastPayload;
    // Sistem: defeatedSpecies dipakai; tebakan lama hanya bila defeatedSpecies tidak ada.
    Sistem.startQuest("mq_z1_intro_hunt");
    const prog = () => { const q = Sistem.state.quests.active.find((x) => x.id === "mq_z1_intro_hunt"); return q ? q.progress : (Sistem.state.quests.completed.includes("mq_z1_intro_hunt") ? "DONE" : "?"); };
    const p0 = prog();
    Sistem.applyBattleResult({ outcome: "WIN", expTotal: 0, coinsTotal: 0, drops: [], defeatedArchetypes: ["arch_beast"], defeatedSpecies: [null] });
    const pNull = prog();
    Sistem.applyBattleResult({ outcome: "WIN", expTotal: 0, coinsTotal: 0, drops: [], defeatedArchetypes: ["arch_beast"], defeatedSpecies: ["mon_z1_raider"] });
    const pRaider = prog();
    // Ujung ke ujung (bukan devTest): tempur nyata -> Tempur memanggil Sistem.applyBattleResult.
    __pe7.lastPayload = null;
    __pe7.start([{ archetypeId: "arch_beast", level: 1 }], ["sora"], { devTest: false });
    T.killEnemies();
    for (let i = 0; i < 80 && !__pe7.lastPayload; i++) await wait(100); // panel hasil (P0 5.9f) menutup sendiri sesudah 3 detik
    const p3 = __pe7.lastPayload;
    const pWolf = prog();
    __pe7.restore();
    return { p1, p2, p3, p0, pNull, pRaider, pWolf };
  });
  check("Payload mengirim defeatedSpecies sejajar defeatedArchetypes", JSON.stringify(ds.p1.defeatedSpecies) === '["mon_z1_wolf","mon_z1_raider"]' && JSON.stringify(ds.p1.defeatedArchetypes) === '["arch_beast","arch_skirmisher"]', ds.p1);
  check("Bos tanpa spesies: defeatedSpecies [null]", ds.p2 && JSON.stringify(ds.p2.defeatedSpecies) === "[null]", ds.p2);
  check("Sistem: defeatedSpecies ada -> tanpa tebakan (null & raider tidak menambah quest serigala)", ds.p0 === 0 && ds.pNull === 0 && ds.pRaider === 0, ds);
  check("Ujung ke ujung: serigala dari arketipe -> speciesId -> quest Pemanasan maju", ds.p3 && ds.p3.defeatedSpecies[0] === "mon_z1_wolf" && (ds.pWolf === 1 || ds.pWolf === "DONE"), { p3: ds.p3 && ds.p3.defeatedSpecies, pWolf: ds.pWolf });

  // ---------------------------------------------------------------- 9. Data & bersih
  console.log("9. Data dan konsol");
  const dataChk = await page.evaluate(() => {
    const D = AeternaData;
    const txt = JSON.stringify(D);
    return {
      noPatterns: !D.PARRY_PATTERNS && txt.indexOf("parryPattern") < 0 && txt.indexOf("extraFpOnPerfectParry") < 0,
      helpers: typeof D.helpers.getZoneSpecies === "function" && typeof D.helpers.resolveSpecies === "function",
      tempos: JSON.stringify(D.BEAT_TEMPOS),
      noBeats: Object.keys(D.MONSTER_MOVES).filter((k) => !Array.isArray(D.MONSTER_MOVES[k].beats))
    };
  });
  check("Data: PARRY_PATTERNS/parryPattern(s)/extraFpOnPerfectParry dihapus", dataChk.noPatterns);
  check("Data: helpers.getZoneSpecies & resolveSpecies", dataChk.helpers);
  check("BEAT_TEMPOS 380/220/260, 360/150/200, 300/90/170", dataChk.tempos === '{"LAMBAT":{"windup":380,"hold":220,"swing":260},"NORMAL":{"windup":360,"hold":150,"swing":200},"CEPAT":{"windup":300,"hold":90,"swing":170}}', dataChk.tempos);
  console.log("  Jurus MONSTER_MOVES tanpa beats:", dataChk.noBeats.length ? dataChk.noBeats.join(", ") : "(tidak ada)");

  // Satu tempur berjalan normal (jam nyata) beberapa detik: tidak boleh ada galat.
  await page.evaluate(() => { __pe7.start([{ speciesId: "mon_z1_sentinel", level: 2 }], ["sora", "toma"]); Tempur._test.manual(false); Tempur._test.nextTurn(); });
  await page.waitForTimeout(4000);
  await page.screenshot({ path: path.join(process.env.PE7_SHOT_DIR || require("os").tmpdir(), "pe7_battle.png") }).catch(() => {});
  await page.evaluate(() => { Tempur.stop(); __pe7.restore(); });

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
