/* Uji otomatis PE-8c: gerak skill (SKILLS[id].anim, P0 v3.13 6.2 dan 10.11).
 * Jalankan dari akar repo:  node tests/gerak_uji.js
 * Butuh Playwright + Chromium. Tempur uji (devTest): tidak menulis save.
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };

const ANIM = {
  LUNGE: "sora_thrust toma_iai shiori_lunge shiori_feint shiori_u_intercept shiori_u_key nata_u_key kensei_u_key aoi_cut kite_slash kite_venom kite_u_exploit",
  LEAP: "sora_heavy toma_u_shatter toma_u_key kensei_slam bento_crush akane_quake akane_u_shatter akane_u_key",
  DOUBLE: "sora_apex shiori_flurry",
  SPIN: "sora_cleave toma_sweep bento_u_spice aoi_smoke kite_snare kite_u_key",
  CHARGE: "sora_guardbreak sora_parry_skill toma_u_stand shiori_u_slow nata_taunt nata_u_rally kensei_wall kensei_u_advance kensei_u_formguard bento_u_feast bento_u_key aoi_u_stim aoi_u_triage aoi_u_key akane_brace"
};
const WANT = {};
Object.keys(ANIM).forEach((k) => ANIM[k].split(" ").forEach((id) => { WANT[id] = k; }));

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

let failed = 0, total = 0;
function check(name, cond, info) {
  total++;
  if (!cond) failed++;
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + JSON.stringify(info)));
}

(async () => {
  const srv = await startServer();
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));

  await page.goto(base + "index.html");
  await page.waitForFunction(() => window.Sistem && window.Tempur && window.AeternaData);
  await page.click("#btn-new-game");
  await page.click("#btn-new-standard");
  await page.waitForFunction(() => window.Sistem.state && window.Sistem.state.world);

  await page.evaluate(() => {
    window.__g = {
      start(owner, extra) {
        const T = Tempur._test;
        Tempur.stop();
        Sistem.state.world.activeParty = owner === "sora" ? ["sora"] : ["sora", owner];
        Tempur.start(Object.assign({ devTest: true, intro: "NONE", canFlee: true, enemies: [{ bossId: "boss_l10", level: 10 }] }, extra || {}), function () {});
        T.manual(true);
        const B = T.B;
        B.allies.concat(B.enemies).forEach((u) => { u.maxHp = u.hp = 999999; });
        B.allies.forEach((u) => { u.fp = u.maxFp = 99; u.stimLeft = 9; });
        return B;
      },
      unit(id) { return Tempur._test.B.allies.find((a) => a.id === id); },
      pose(u) { return [u.animOffsetX, u.animOffsetY, u.lift || 0, u.crouch || 0, u.spin ? 1 : 0]; },
      home(u) {
        return !u.motion && Math.abs(u.animOffsetX) < 1e-9 && Math.abs(u.animOffsetY) < 1e-9 && Math.abs(u.x - u.homeX) < 1e-9 &&
          Math.abs(u.y - u.homeY) < 1e-9 && !u.lift && !u.crouch && !u.spin;
      },
      // Rekam gerak tiap 1 ms sampai selesai (hit-stop ikut terhitung).
      record(u) {
        const T = Tempur._test, frames = [this.pose(u)];
        let ms = 0;
        while (u.motion && ms < 3000) { T.step(1); ms++; frames.push(this.pose(u)); }
        return { ms: ms, frames: frames };
      }
    };
  });

  console.log("1. Data anim");
  const data = await page.evaluate(() => Object.keys(AeternaData.SKILLS).reduce((o, id) => {
    const a = AeternaData.SKILLS[id].anim; if (a !== undefined) o[id] = a; return o;
  }, {}));
  const missing = Object.keys(WANT).filter((id) => data[id] !== WANT[id]);
  check("tiap ID di kartu ada di SKILLS dengan anim yang benar (" + Object.keys(WANT).length + ")", !missing.length, missing);
  const extra = Object.keys(data).filter((id) => !WANT[id]);
  check("skill lain tanpa field anim", !extra.length, extra);

  console.log("2. Durasi dan posisi kembali, semua skill ber-anim");
  const basic = await page.evaluate(() => {
    const T = Tempur._test, B = __g.start("sora"), u = __g.unit("sora");
    T.basicAttack("sora", 0);
    let ms = 0;
    while (Math.hypot(u.animOffsetX, u.animOffsetY) >= 1 && ms < 3000) { T.step(1); ms++; }
    return ms;
  });
  const all = await page.evaluate((ids) => ids.map((id) => {
    const owner = AeternaData.SKILLS[id].owner;
    __g.start(owner);
    const u = __g.unit(owner);
    Tempur._test.skillGraded(owner, id, 0, "MISS");
    const started = !!u.motion;
    const r = __g.record(u);
    const moved = r.frames.some((f) => Math.hypot(f[0], f[1]) > 1);
    return { id, started, ms: r.ms, moved, home: __g.home(u), dmg: AeternaData.SKILLS[id].effects.some((e) => e.tag === "DMG") };
  }), Object.keys(WANT));
  check("semua skill ber-anim bergerak", all.every((r) => r.started), all.filter((r) => !r.started));
  const longest = Math.max.apply(null, all.map((r) => r.ms));
  check("durasi <= serangan dasar (" + basic + " ms) + 300; terlama " + longest + " ms", longest <= basic + 300);
  check("sesudah gerak kembali tepat ke posisi", all.every((r) => r.home), all.filter((r) => !r.home));
  const chargeStill = all.filter((r) => WANT[r.id] === "CHARGE" && !r.dmg);
  check("CHARGE tanpa serangan tidak maju (" + chargeStill.length + ")", chargeStill.every((r) => !r.moved), chargeStill.filter((r) => r.moved));
  check("skill berdamage maju ke target", all.filter((r) => r.dmg).every((r) => r.moved), all.filter((r) => r.dmg && !r.moved));

  console.log("3. Lima gerak berbeda");
  const shape = await page.evaluate((ids) => ids.map((id) => {
    const owner = AeternaData.SKILLS[id].owner;
    const B = __g.start(owner), u = __g.unit(owner), foe = B.enemies[0];
    Tempur._test.skillGraded(owner, id, 0, "MISS");
    const r = __g.record(u);
    const full = Math.hypot(foe.homeX - u.homeX, foe.homeY - u.homeY);
    const dist = r.frames.map((f) => Math.hypot(f[0], f[1]) / full);
    let peaks = 0, up = false;
    dist.forEach((d) => { if (!up && d > 0.4) { up = true; peaks++; } else if (up && d < 0.1) up = false; });
    const firstMove = dist.findIndex((d) => d > 0.01);
    return {
      far: Math.max.apply(null, dist), peaks,
      reach: dist.findIndex((d) => d > 0.5),
      lift: Math.max.apply(null, r.frames.map((f) => f[2])),
      crouchFirst: r.frames.slice(0, Math.max(0, firstMove)).some((f) => f[3] >= 2),
      spins: r.frames.reduce((n, f, i) => n + (i && f[4] && !r.frames[i - 1][4] ? 1 : 0), 0),
      sig: [0.1, 0.25, 0.5, 0.75, 0.9].map((p) => r.frames[Math.round(p * r.ms)].map((v) => Math.round(v)).join(",")).join(";")
    };
  }), ["sora_thrust", "sora_heavy", "sora_apex", "sora_cleave", "sora_guardbreak"]);
  const [lunge, leap, dbl, spin, charge] = shape;
  check("LUNGE: jauh dan cepat", lunge.far > 0.75 && lunge.reach >= 0 && lunge.reach < 100 && !lunge.lift, lunge);
  check("LEAP: melambung", leap.lift > 80 && leap.peaks === 1, leap);
  check("DOUBLE: maju-mundur dua kali", dbl.peaks === 2 && !dbl.lift, dbl);
  check("SPIN: berbalik singkat", spin.spins === 2 && spin.far < 0.35, spin);
  check("CHARGE: merendah dulu, lalu lepas", charge.crouchFirst && charge.peaks === 1, charge);
  check("kelima lintasan berbeda", new Set(shape.map((s) => s.sig)).size === 5);

  console.log("4. Waktu QTE");
  const qte = await page.evaluate((ids) => ids.filter((id) => AeternaData.SKILLS[id].qte).map((id) => {
    const def = AeternaData.SKILLS[id], owner = def.owner;
    const B = __g.start(owner), u = __g.unit(owner);
    const auto = Sistem.state.meta.autoTiming;
    Sistem.state.meta.autoTiming = false;
    Tempur._test.useSkill(owner, id, 0);
    Sistem.state.meta.autoTiming = auto;
    const Q = B.qte, hold = def.qte.pattern === "HOLD_RELEASE";
    // Rumus sebelum kartu ini (main): cincin ke-i delay 140 + i x 560, dur 540 (tahan 750), jendela 78 / 170.
    const ok = !!Q && Q.perfectWin === 78 && Q.goodWin === 170 && Q.rings.length === (def.qte.hits || 1) &&
      Q.rings.every((r, i) => r.delay === 140 + i * 560 && r.dur === (hold ? 750 : 540)) && !u.motion && __g.home(u);
    return { id, ok };
  }), Object.keys(WANT));
  check("cincin dan jendela QTE sama; tanpa gerak selama QTE (" + qte.length + " skill ber-QTE)", qte.every((r) => r.ok), qte.filter((r) => !r.ok));

  console.log("5. Skill tanpa anim");
  const plain = await page.evaluate(() => ["toma_kesa", "nata_bash", "kensei_slash", "akane_strike", "bento_bonk"].map((id) => {
    const owner = AeternaData.SKILLS[id].owner;
    const B = __g.start(owner), u = __g.unit(owner), foe = B.enemies[0];
    Tempur._test.skillGraded(owner, id, 0, "MISS");
    const ok = !u.motion && Math.abs(u.animOffsetX - (foe.homeX - u.homeX) * 0.58) < 1e-6 &&
      Math.abs(u.animOffsetY - (foe.homeY - u.homeY) * 0.58) < 1e-6 && !u.lift && !u.crouch && !u.spin;
    return { id, ok };
  }));
  check("tanpa anim = maju seperti serangan dasar", plain.every((r) => r.ok), plain);

  console.log("6. Laga terputus di tengah gerak");
  const win = await page.evaluate(() => {
    const T = Tempur._test, B = __g.start("sora", { enemies: [{ archetypeId: "arch_beast", level: 4 }] }), u = __g.unit("sora");
    T.skillGraded("sora", "sora_heavy", 0, "MISS");
    T.step(200);
    const mid = u.lift > 0;
    T.killEnemies();
    const phase = B.phase;
    T.step(1500);
    return { mid, phase, home: __g.home(u) };
  });
  check("laga selesai di tengah gerak", win.mid && win.phase === "ENDED" && win.home, win);

  const flee = await page.evaluate(async () => {
    const T = Tempur._test;
    for (let n = 0; n < 40; n++) {
      const B = __g.start("sora"), u = __g.unit("sora");
      T.skillGraded("sora", "sora_heavy", 0, "MISS");
      T.step(200);
      const mid = u.lift > 0;
      T.flee();
      await new Promise((r) => setTimeout(r, 550));
      if (B.phase !== "ENDED") continue;
      T.step(1500);
      return { mid, home: __g.home(u) };
    }
    return null;
  });
  check("kabur di tengah gerak", flee && flee.mid && flee.home, flee);

  await page.evaluate(() => {
    const T = Tempur._test;
    __g.start("sora", { retry: "SELF" });
    T.skillGraded("sora", "sora_heavy", 0, "MISS");
    T.step(200);
    window.__g.old = __g.unit("sora");
    T.killAllies();
  });
  await page.waitForSelector("#battle-retry", { timeout: 5000 });
  await page.click("#battle-retry");
  const again = await page.evaluate(() => {
    Tempur._test.manual(true);
    const u = __g.unit("sora");
    Tempur._test.step(100);
    return { fresh: u !== __g.old, home: __g.home(u) };
  });
  check("Ulangi di tengah gerak", again.fresh && again.home, again);

  console.log("7. Konsol");
  await page.evaluate(() => Tempur.stop());
  check("tanpa galat konsol", !errors.length, errors);

  console.log("\n" + (total - failed) + "/" + total + " lulus");
  await browser.close();
  srv.close();
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
