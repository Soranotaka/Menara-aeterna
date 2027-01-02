/* Uji kartu KB-2: Serangan Balik lalu Tangkisan Balas, berurutan (P0 r1, Bab 10.6 D160 dan 10.11).
 * Jam manual: jeda dihitung dalam waktu simulasi.
 * Jalankan dari akar repo:  node tests/kb2_uji.js
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webp": "image/webp", ".png": "image/png", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".mp4": "video/mp4"
};
const J = JSON.stringify;
let total = 0, fails = 0;

function check(name, ok, info) {
  total++;
  if (!ok) fails++;
  console.log((ok ? "  LULUS " : "  GAGAL ") + name + (ok || info === undefined ? "" : "  -> " + J(info).slice(0, 900)));
}

function serve() {
  const srv = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html"));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(r);
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok(srv)));
}

/* Alat di halaman (window.__k). */
function tools() {
  const real = crypto.getRandomValues.bind(crypto), T = Tempur._test, D = AeternaData;
  const K = window.__k = {
    T,
    wolf: D.MONSTER_SPECIES.mon_z1_wolf.moves.find((m) => (D.MONSTER_MOVES[m].target || "SINGLE") === "SINGLE"),
    // Undian berulang dari satu benih; null = undian asli.
    seed(n) {
      let s = n;
      crypto.getRandomValues = n === null ? real : (b) => { for (let i = 0; i < b.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; b[i] = s; } return b; };
    },
    ally: (id) => T.B.allies.find((a) => a.id === id),
    // Laga baru; stance = false: tanpa kuda-kuda Tangkisan Balas.
    fight(o) {
      o = o || {};
      Tempur.stop(); K.seed(o.seed || null); Sistem.newGame("STANDARD");
      const party = o.party || ["toma"];
      party.forEach((id) => Sistem.recruitCompanion(id));
      Sistem.setActiveParty(["sora"].concat(party), "DUNGEON");
      Sistem.state.roster.sora.skills.sora_parry_skill = 1;
      if (o.skills) o.skills(Sistem.state.roster);
      K.res = null;
      Tempur.start(Object.assign({ devTest: true, intro: "NONE", zone: 1, floor: 3, canFlee: true, enemies: [{ speciesId: "mon_z1_wolf", level: 3 }] }, o.enc || {}), (r) => { K.res = r; });
      T.manual(true);
      const B = T.B;
      B.allies.concat(B.enemies).forEach((u) => { u.maxHp = u.hp = 999999; u.baseEva = 0; u.phaseGates = []; u.shift = null; });
      B.allies.forEach((a) => { a.fp = 5; a.maxFp = 99; a.baseCrit = -1000; });
      B.activeUnit = K.ally("sora"); B.phase = "PLAYER_INPUT";
      if (o.stance !== false) T.skillGraded("sora", "sora_parry_skill", 0, "GOOD");
      B.manualPendingTurn = 0; B.hitStopMs = 0;
      return B;
    },
    // Serangan musuh; hits = ketukan yang ditangkis ("ALL" = semua). Berhenti sesudah ketukan terakhir.
    attack(move, target, hits) {
      const B = T.B;
      B.phase = "PLAYER_INPUT"; B.parry = null;
      T.attack(0, move, target);
      const P = B.parry;
      P.beats.forEach((b, i) => { if (hits === "ALL" || hits.includes(i)) { T.stepParryTo(b.strikeAt - 30); T.input(); } });
      return P;
    },
    // Maju sampai serangan musuh selesai (bingkai Serangan Balik).
    toEnd() { let g = 0; while (T.B.phase === "ENEMY_PARRY" && g++ < 20000) T.step(1); },
    texts: () => T.B.floats.map((f) => f.text),
    has: (s) => K.texts().some((t) => String(t).indexOf(s) >= 0),
    frames: (n) => new Promise((ok) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); })
  };
}

(async () => {
  const srv = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, serviceWorkers: "block" });
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text() + " " + (m.location().url || "")); });
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.addInitScript(() => localStorage.setItem("aeterna_pwa_settings", JSON.stringify({ tutorial: false })));
    await page.goto("http://127.0.0.1:" + srv.address().port + "/index.html");
    await page.waitForFunction(() => window.Sistem && window.Tempur && window.AeternaData && window.AeternaStory);
    await page.evaluate(tools);

    const data = await page.evaluate(() => AeternaData.BATTLE_MOTION);
    check("Data BATTLE_MOTION.riposteGapMs = 400", !!data && data.riposteGapMs === 400, data);

    // ---- Urutan dan jeda
    const seq = await page.evaluate(async () => {
      const K = __k, T = K.T, out = {};
      const B = K.fight(), e = B.enemies[0], s = K.ally("sora"), hp0 = e.hp;
      const P = K.attack(K.wolf, "sora", "ALL");
      K.toEnd();
      out.first = { dealt: P.riposte && P.riposte.dealt, lost: hp0 - e.hp, counter: !!P.skillCounter, float: [K.has("SERANGAN BALIK!"), K.has("TANGKISAN BALAS!")], pending: B.manualPendingTurn, phase: B.phase, last: B.lastParry === P };
      await K.frames(3); // gambar selama jeda
      T.step(200); s.animOffsetX = s.animOffsetY = 0;
      let ms = 200;
      while (!P.skillCounter && ms < 2000) {
        if (B.manualPendingTurn) out.early = true;
        T.step(1); ms++;
      }
      out.ms = ms;
      out.second = { dealt: P.skillCounter && P.skillCounter.dealt, lost: hp0 - e.hp, float: K.has("TANGKISAN BALAS!"), pending: B.manualPendingTurn, parry: B.parry, last: B.lastParry === P,
        lunge: Math.hypot(s.animOffsetX, s.animOffsetY), pose: [s.poseAct.col, s.poseAct.from === B.time || B.time - s.poseAct.from < 0.01] };
      await K.frames(2);
      return out;
    });
    check("Sesudah ketukan terakhir: damage Serangan Balik masuk, Tangkisan Balas belum",
      seq.first.dealt > 0 && seq.first.lost === seq.first.dealt && !seq.first.counter && seq.first.float[0] && !seq.first.float[1], seq.first);
    check("Sekitar 400 ms kemudian Tangkisan Balas masuk dengan tulisan dan damage-nya",
      Math.abs(seq.ms - 400) <= 2 && seq.second.dealt > 0 && seq.second.lost === seq.first.dealt + seq.second.dealt && seq.second.float, seq);
    check("Tangkisan Balas punya gerak maju dan pose menyerang sendiri", seq.second.lunge > 20 && seq.second.pose[0] === 1 && seq.second.pose[1], seq.second);
    check("Giliran berikutnya baru dijadwalkan sesudah balasan kedua",
      seq.first.pending === 0 && !seq.first.last && !seq.early && seq.second.pending === 580 && seq.second.parry === null && seq.second.last, seq);

    // ---- Hit-stop menahan jeda; finishParry kembali sesudah keduanya
    const stop = await page.evaluate(() => {
      const K = __k, T = K.T;
      let B = K.fight(), P = K.attack(K.wolf, "sora", "ALL");
      K.toEnd(); B.hitStopMs = 100; T.step(450);
      const before = !!P.skillCounter; T.step(55);
      const after = !!P.skillCounter;
      B = K.fight(); K.attack(K.wolf, "sora", "ALL");
      const Q = T.finishParry();
      return { before, after, both: !!Q.riposte && !!Q.skillCounter && B.parry === null && B.manualPendingTurn > 0 };
    });
    check("Hit-stop ikut menahan jeda", !stop.before && stop.after, stop);
    check("finishParry baru kembali sesudah kedua balasan", stop.both, stop);

    // ---- Selama jeda pemain tidak bisa bertindak
    const lock = await page.evaluate(() => {
      const K = __k, T = K.T, B = K.fight({ enc: { enemies: [{ speciesId: "mon_z1_raider", level: 3 }] } });
      const assist = Object.keys(AeternaData.RAID_ASSISTS)[0];
      const P = K.attack("mv_z1_raider_smoke", "sora", "ALL");
      K.toEnd();
      B.supportGaugeOn = true; B.supportGauge = 100; B.assists = [assist];
      const e = B.enemies[0], snap = () => JSON.stringify([e.hp, B.supportGauge, B.actionSeq, B.phase, B.manualPendingTurn, B.timers.length, B.allies.map((a) => a.fp)]);
      const s0 = snap();
      T.assist(assist); T.flee(); T.input(); const back = Tempur.back();
      dispatchEvent(new KeyboardEvent("keydown", { code: "Space" }));
      const out = { same: snap() === s0, phase: B.phase, back, waiting: B.parry === P && !P.skillCounter, btn: [B.elParry.hidden, B.elParry.disabled],
        actions: [...B.elActions.querySelectorAll("button")].filter((b) => !b.disabled && b.offsetParent).length,
        cue: [T.flyingObject(), T.pickFrame(K.ally("toma")) && B.phase === "ENEMY_PARRY"], aoe: P.mode };
      T.finishParry();
      out.done = !!P.skillCounter;
      // Sesudah jeda, Bantuan Regu kembali seperti biasa.
      B.phase = "PLAYER_INPUT"; B.activeUnit = K.ally("sora"); B.supportGauge = 100;
      T.assist(assist); out.assistAfter = B.supportGauge === 0;
      return out;
    });
    check("Selama jeda: Bantuan Regu, kabur, Kembali, dan input tangkis tidak berpengaruh",
      lock.same && !lock.back && lock.waiting && lock.phase === "ANIMATING" && lock.actions === 0 && lock.done && lock.assistAfter, lock);
    check("Selama jeda: tombol dan isyarat tangkisan tidak tampil", lock.btn[0] && lock.btn[1] && lock.cue[0] === null && !lock.cue[1], lock);
    check("Serangan AOE dengan Sora sebagai pelaku: berurutan juga", lock.aoe === "AOE" && lock.done, lock);

    // ---- RANDOM, Tangkis Bilah Ganda (serangan berketukan banyak), dan gerbang fase
    const kinds = await page.evaluate(() => {
      const K = __k, T = K.T, D = AeternaData, out = {};
      let B = K.fight();
      K.ally("toma").alive = false; // satu-satunya sasaran acak: Sora
      let P = K.attack(Object.assign({}, D.MONSTER_MOVES[K.wolf], { target: "RANDOM" }), null, "ALL");
      K.toEnd(); out.random = [P.mode, !!P.riposte, !!P.skillCounter]; T.finishParry(); out.random.push(!!P.skillCounter);

      B = K.fight({ enc: { enemies: [{ speciesId: "mon_z1_sentinel", tier: "ELITE", level: 3 }] } });
      P = K.attack("mv_z1_sentinel_toll", "sora", "ALL");
      K.toEnd(); out.multi = [P.beats.length, !!P.riposte, !!P.skillCounter]; T.finishParry(); out.multi.push(!!P.skillCounter);

      // Serangan balik melewati gerbang: HP tertahan, balasan kedua hangus, gerbang tetap menunggu.
      B = K.fight();
      const e = B.enemies[0]; e.phaseGates = [0.5]; e.phaseTriggered = []; e.hp = Math.floor(e.maxHp * 0.5) + 1;
      P = K.attack(K.wolf, "sora", "ALL"); T.finishParry();
      out.gate = { r: P.riposte.dealt, c: P.skillCounter && P.skillCounter.dealt, hp: e.hp === Math.floor(e.maxHp * 0.5), wait: !!B.pendingGate, next: B.manualPendingTurn };
      return out;
    });
    check("RANDOM dan serangan tiga ketukan: balasan kedua menyusul",
      JSON.stringify([kinds.random, kinds.multi]) === J([["RANDOM", true, false, true], [3, true, false, true]]), kinds);
    check("Gerbang fase yang terlewati Serangan Balik: HP tertahan, sisa damage hangus", kinds.gate.r === 1 && kinds.gate.c === 0 && kinds.gate.hp && kinds.gate.wait && kinds.gate.next > 0, kinds.gate);

    // ---- Musuh tumbang oleh pukulan pertama
    const dead = await page.evaluate(async () => {
      const K = __k, T = K.T, B = K.fight(), e = B.enemies[0];
      const P = K.attack(K.wolf, "sora", "ALL");
      e.hp = 1; K.toEnd();
      const out = { alive: e.alive, sync: B.parry === null && B.manualPendingTurn > 0 };
      T.step(900); out.counter = !!P.skillCounter; out.float = K.has("TANGKISAN BALAS!");
      T.nextTurn(); out.phase = B.phase;
      await new Promise((ok) => { let n = 0; const t = setInterval(() => { const b = document.querySelector("#battle-result button"); if (b) b.click(); if (K.res || n++ > 200) { clearInterval(t); ok(); } }, 20); });
      out.res = K.res && K.res.outcome;
      return out;
    });
    check("Musuh tumbang oleh Serangan Balik: tanpa balasan kedua, laga berakhir menang",
      !dead.alive && dead.sync && !dead.counter && !dead.float && dead.phase === "ENDED" && dead.res === "WIN", dead);

    // ---- Undian sama: hasil sama dengan urutan serentak (jeda 0 = alur lama)
    const same = await page.evaluate(() => {
      const K = __k, T = K.T, M = AeternaData.BATTLE_MOTION || {}, keep = M.riposteGapMs;
      const run = (gap) => {
        M.riposteGapMs = gap;
        const rows = [];
        for (let n = 1; n <= 12; n++) {
          const B = K.fight({ seed: n * 7919, party: ["toma", "nata"], skills: (r) => { r.sora.skills.sora_razor_timing = 3; r.nata.skills.nata_u_link = 1; } }), e = B.enemies[0];
          B.allies.forEach((a) => { a.baseCrit = 50; });
          K.seed(n * 104729);
          const P = K.attack(K.wolf, "sora", n % 4 ? "ALL" : []);
          T.finishParry();
          rows.push([999999 - e.hp, B.allies.map((a) => [a.hp, a.fp]), !!P.skillCounter, !!(P.fullParryFx && P.fullParryFx.nataLink), B.ctbTokens.map((t) => Math.round(t.av * 1000)), crypto.getRandomValues(new Uint32Array(1))[0]]);
          K.seed(null);
        }
        return rows;
      };
      const out = { gap: run(400), old: run(0) };
      M.riposteGapMs = keep;
      return out;
    });
    console.log("  (damage per undian: " + same.gap.map((r) => r[0]).join(" ") + "; FP Sora: " + same.gap.map((r) => r[1][0][1]).join(" ") + ")");
    check("Damage, FP, AV, dan undian berikutnya sama dengan urutan lama", J(same.gap) === J(same.old), same);
    check("Pembanding memuat balasan kedua, Ikatan Balasan, dan serangan gagal ditangkis",
      same.gap.some((r) => r[2] && r[3]) && same.gap.some((r) => !r[2]), same.gap);

    // ---- Tanpa kuda-kuda atau ketukan gagal
    const plain = await page.evaluate(() => {
      const K = __k, T = K.T, out = {};
      const see = (P) => { K.toEnd(); const r = [!!P.riposte, K.T.B.parry === null, K.T.B.manualPendingTurn]; T.step(900); return r.concat(!!P.skillCounter); };
      K.fight({ stance: false }); out.none = see(K.attack(K.wolf, "sora", "ALL"));
      K.fight(); out.miss = see(K.attack(K.wolf, "sora", []));
      K.fight(); out.other = see(K.attack(K.wolf, "toma", "ALL"));
      K.fight({ enc: { enemies: [{ speciesId: "mon_z1_sentinel", tier: "ELITE", level: 3 }] } }); out.half = see(K.attack("mv_z1_sentinel_toll", "sora", [0, 2]));
      return out;
    });
    check("Tanpa kuda-kuda, ketukan gagal, atau rekan yang menangkis: langsung selesai seperti semula",
      J(plain) === J({ none: [true, true, 580, false], miss: [false, true, 580, false], other: [true, true, 580, false], half: [false, true, 580, false] }), plain);

    // ---- Stop dan ulangi di tengah jeda
    const halt = await page.evaluate(async () => {
      const K = __k, T = K.T, out = {};
      let B = K.fight(), P = K.attack(K.wolf, "sora", "ALL");
      K.toEnd(); T.step(150); out.inGap = B.parry === P && !P.skillCounter;
      Tempur.stop(); T.step(900); out.stop = [!!P.skillCounter, B.parry, B.active, B.floats.length];

      B = K.fight(); P = K.attack(K.wolf, "sora", "ALL");
      K.toEnd(); T.step(150);
      const enc = B.encounter;
      Tempur.start(enc, () => {}); T.manual(true); // laga yang sama dari awal, seperti Ulangi
      const e = T.B.enemies[0], hp = e.hp;
      T.step(900); await K.frames(3);
      out.again = [!!P.skillCounter, e.hp === hp, K.has("TANGKISAN BALAS!"), T.B.active, T.B.parry];

      // Pelaku atau musuh tumbang selama jeda: tidak ada balasan, alur tetap selesai.
      out.fell = [0, 1].map((k) => {
        const C = K.fight(), Q = K.attack(K.wolf, "sora", "ALL");
        K.toEnd(); T.step(100);
        const u = k ? C.enemies[0] : K.ally("sora"); T.damage(u, u.hp + 1);
        T.finishParry();
        return [u.alive, !!Q.skillCounter, C.parry, C.manualPendingTurn];
      });
      Tempur.stop();
      return out;
    });
    check("Stop di tengah jeda: tidak ada balasan susulan", halt.inGap && J(halt.stop) === J([false, null, false, 0]), halt);
    check("Ulangi laga di tengah jeda: tidak ada balasan susulan", J(halt.again) === J([false, true, false, true, null]), halt);
    check("Pelaku atau musuh tumbang selama jeda: tanpa balasan, giliran tetap lanjut", J(halt.fell) === J([[false, false, null, 580], [false, false, null, 580]]), halt.fell);

    check("tanpa galat konsol/halaman", errors.length === 0, errors);
  } finally {
    await browser.close();
    srv.close();
  }

  console.log("Ringkasan KB-2: " + (total - fails) + "/" + total + " lulus.");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
