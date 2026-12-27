/* AR-3a: alat ukur serangan bos sebelum Broken pertama (tempur sungguhan di Chromium, RNG asli).
 * Dipakai oleh tests/ar3a_uji.js dan bisa dijalankan sendiri untuk penyetelan:
 *   node tests/ar3a_ukur.js [jalan=20] [MINI_BOSS=spdBase] [EXTRA_BOSS=spdBase] [LABYRINTH_BOSS=spdBase] [slots=3]
 *   contoh: node tests/ar3a_ukur.js 20 MINI_BOSS=110 EXTRA_BOSS=115 LABYRINTH_BOSS=120 slots=3
 * Angka di argumen hanya ditimpa di memori halaman (data resmi tidak diubah). Tanpa argumen = data apa adanya.
 *
 * Skenario (keputusan AR-3a): Sora solo (Solo Tempo aktif), Lv sama dengan bos, gear awal, HP dibesarkan agar
 * laga tidak berakhir sebelum Broken. Tiap giliran Sora: Tebasan Pembelah (BREAK 1, SLASH) dengan nilai QTE
 * PERFECT atau GOOD bila FP cukup, selain itu serangan dasar (nilai QTE yang sama). Tiap serangan bos ditangkis
 * penuh (tiap ketukan 30 ms sebelum titik pukul). Varian Razor Timing Lv 3 (+ Counter Mastery 1, prasyarat):
 * total SP 5 = SP yang dimiliki Sora di Lv 5 (1 awal + 1 per naik level).
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };

const BOSSES = [
  { key: "mon_z1_raider_chief", label: "mini bos Kepala Penjarah Lv5", enemy: { speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 5 }, extra: { canFlee: false }, lv: 5 },
  { key: "eboss_l5", label: "eboss_l5 Lv5", enemy: { bossId: "eboss_l5", level: 5 }, extra: { isBoss: true, canFlee: false }, lv: 5 },
  { key: "boss_l10", label: "boss_l10 Lv10", enemy: { bossId: "boss_l10", level: 10 }, extra: { isBoss: true, canFlee: false }, lv: 10 }
];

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

// Pasang pembantu ukur di halaman (permainan baru sudah dimulai).
async function installHelpers(page) {
  await page.evaluate((BOSSES) => {
    const st = Sistem.state, T = Tempur._test, D = AeternaData;
    const savedRoster = JSON.parse(JSON.stringify(st.roster));
    const savedParty = st.world.activeParty.slice();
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
    const runOne = (boss, grade, razor, wantOrder) => {
      st.roster = JSON.parse(JSON.stringify(savedRoster));
      const c = st.roster.sora;
      c.lv = boss.lv;
      c.skills = razor ? { sora_heavy: 1, sora_counter_mastery: 1, sora_razor_timing: 3 } : { sora_heavy: 1 };
      st.world.activeParty = ["sora"];
      Tempur.start(Object.assign({ devTest: true, zone: 1, floor: boss.lv, enemies: [Object.assign({}, boss.enemy)] }, boss.extra), () => {});
      T.manual(true);
      const B = T.B, e = B.enemies[0], sora = B.allies[0];
      sora.maxHp = 99999; sora.hp = 99999;
      const sk = D.SKILLS.sora_heavy;
      let attacks = 0, bossTurns = 0, soraTurns = 0, guard = 0, full = 0;
      const order = [];
      while (!e.broken && e.alive && guard++ < 400 && B.phase !== "ENDED") {
        T.nextTurn();
        const who = B.activeUnit === sora ? "S" : "B";
        if (B.parry) {
          attacks++; bossTurns++;
          order.push("B");
          const r = parryAll();
          if (r && r.fullParry) full++;
          continue;
        }
        if (B.phase === "PLAYER_INPUT" && B.activeUnit === sora) {
          soraTurns++;
          order.push("S");
          if (sora.fp >= sk.fpCost && !(sora.cooldowns[sk.id] > 0)) {
            sora.fp -= sk.fpCost;
            T.skillGraded("sora", sk.id, 0, grade);
          } else {
            T.basicAttack("sora", 0, grade);
          }
        } else if (who === "B") {
          bossTurns++; // giliran bos tanpa serangan langsung (mis. mengisi Telegraph)
          order.push("b");
        }
      }
      // Deret giliran bos terpanjang tanpa giliran Sora di antaranya (sebelum Broken pertama)
      const maxStreak = order.join("").split("S").reduce((m, x) => Math.max(m, x.length), 0);
      const r = { maxStreak, broken: e.broken, attacks, bossTurns, soraTurns, full, bossSpd: e.baseSpd, slots: e.slots, soraSpd: sora.baseSpd, order: wantOrder ? order.join("") : "" };
      Tempur.stop();
      return r;
    };
    // Urutan giliran sampel (12 giliran pertama) tanpa berhenti di Broken.
    const orderSample = (boss, grade, n) => {
      st.roster = JSON.parse(JSON.stringify(savedRoster));
      const c = st.roster.sora; c.lv = boss.lv; c.skills = { sora_heavy: 1 };
      st.world.activeParty = ["sora"];
      Tempur.start(Object.assign({ devTest: true, zone: 1, floor: boss.lv, enemies: [Object.assign({}, boss.enemy)] }, boss.extra), () => {});
      T.manual(true);
      const B = T.B, e = B.enemies[0], sora = B.allies[0];
      sora.maxHp = 99999; sora.hp = 99999;
      const sk = D.SKILLS.sora_heavy, seq = [];
      let guard = 0;
      while (seq.length < n && guard++ < 200 && B.phase !== "ENDED") {
        T.nextTurn();
        if (B.parry) { seq.push("Bos"); parryAll(); continue; }
        if (B.phase === "PLAYER_INPUT" && B.activeUnit === sora) {
          let act = "Sora:dasar";
          if (sora.fp >= sk.fpCost) { sora.fp -= sk.fpCost; T.skillGraded("sora", sk.id, 0, grade); act = "Sora:Pembelah"; }
          else T.basicAttack("sora", 0, grade);
          seq.push(act + (e.broken ? "(BROKEN)" : ""));
        } else if (B.activeUnit === e) seq.push(e.broken ? "Bos:terhuyung" : "Bos:telegraph");
      }
      Tempur.stop();
      return seq;
    };
    const applyOverrides = (ov) => {
      const keep = { M: JSON.parse(JSON.stringify(D.ENEMY_CLASS_MULTS)), e5: D.EXTRA_BOSSES.eboss_l5.slots, l10: D.LABYRINTH_BOSSES.boss_l10.slots };
      Object.keys(ov.spdBase || {}).forEach((t) => { D.ENEMY_CLASS_MULTS[t].spdBase = ov.spdBase[t]; });
      if (ov.slots) { D.EXTRA_BOSSES.eboss_l5.slots = ov.slots; D.LABYRINTH_BOSSES.boss_l10.slots = ov.slots; }
      return () => {
        Object.keys(keep.M).forEach((k) => { D.ENEMY_CLASS_MULTS[k] = keep.M[k]; });
        D.EXTRA_BOSSES.eboss_l5.slots = keep.e5; D.LABYRINTH_BOSSES.boss_l10.slots = keep.l10;
      };
    };
    window.__ar3a = { BOSSES, runOne, orderSample, applyOverrides, reset() { st.roster = JSON.parse(JSON.stringify(savedRoster)); st.world.activeParty = savedParty.slice(); } };
  }, BOSSES);
}

function stats(arr) {
  const s = arr.slice().sort((a, b) => a - b);
  const n = s.length;
  const med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  return { med, min: s[0], max: s[n - 1] };
}

// Jalankan semua kombinasi: bos x QTE (PERFECT/GOOD) x Razor (tanpa/Lv3) x runs.
async function measure(page, runs, ov) {
  return page.evaluate(({ runs, ov }) => {
    const A = window.__ar3a;
    const restore = A.applyOverrides(ov || {});
    const out = [];
    try {
      A.BOSSES.forEach((b) => ["PERFECT", "GOOD"].forEach((g) => [false, true].forEach((rz) => {
        const res = [];
        for (let i = 0; i < runs; i++) res.push(A.runOne(b, g, rz, false));
        out.push({ boss: b.key, grade: g, razor: rz, attacks: res.map((r) => r.attacks), broken: res.every((r) => r.broken),
          bossSpd: res[0].bossSpd, slots: res[0].slots, soraSpd: res[0].soraSpd, full: res.reduce((a, r) => a + r.full, 0),
          maxStreak: res.reduce((m, r) => Math.max(m, r.maxStreak), 0) });
      })));
    } finally { restore(); A.reset(); }
    return out;
  }, { runs, ov });
}

async function sampleOrder(page, n, ov) {
  return page.evaluate(({ n, ov }) => {
    const A = window.__ar3a;
    const restore = A.applyOverrides(ov || {});
    try { return A.orderSample(A.BOSSES[2], "PERFECT", n); } finally { restore(); A.reset(); }
  }, { n, ov });
}

function table(rows) {
  return rows.map((r) => {
    const s = stats(r.attacks);
    return { boss: r.boss, qte: r.grade, razor: r.razor ? "Lv3" : "-", spd: r.bossSpd, slots: r.slots, soraSpd: r.soraSpd,
      median: s.med, range: s.min + "-" + s.max, streak: r.maxStreak, broken: r.broken };
  });
}

async function openGame() {
  const srv = await startServer();
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const consoleErrors = [], bad = [];
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
  page.on("response", (r) => { if (r.status() >= 400) bad.push(r.status() + " " + r.url().replace(base, "")); });
  page.on("requestfailed", (r) => bad.push("FAILED " + r.url().replace(base, "")));
  await page.goto(base + "index.html");
  await page.waitForFunction(() => window.Sistem && window.Tempur && window.AeternaData);
  await page.click("#btn-new-game"); await page.click('#new-tutorial [data-tutorial="OFF"]'); await page.click("#btn-new-standard");
  await page.waitForFunction(() => window.Sistem.state && window.Sistem.state.world);
  // Simulasi sinkron ribuan laga menumpuk simpul audio (belasan GB): suara dimatikan di halaman uji.
  await page.evaluate(() => { window.AudioFX = Object.assign({}, window.AudioFX, { playSFX() {}, playBGM() {} }); });
  await installHelpers(page);
  return { srv, browser, page, consoleErrors, bad, base };
}

module.exports = { openGame, measure, sampleOrder, table, stats, BOSSES };

if (require.main === module) {
  (async () => {
    const args = process.argv.slice(2);
    let runs = 20; const ov = { spdBase: {} };
    args.forEach((a) => {
      if (/^\d+$/.test(a)) runs = Number(a);
      else { const [k, v] = a.split("="); if (k === "slots") ov.slots = Number(v); else ov.spdBase[k] = Number(v); }
    });
    const g = await openGame();
    const t0 = Date.now();
    const rows = await measure(g.page, runs, ov);
    console.table(table(rows));
    console.log("Urutan boss_l10 (12 giliran):", (await sampleOrder(g.page, 12, ov)).join(" > "));
    console.log("waktu " + ((Date.now() - t0) / 1000).toFixed(1) + " dtk; galat konsol " + g.consoleErrors.length);
    await g.browser.close(); g.srv.close();
  })().catch((e) => { console.error(e); process.exit(1); });
}
