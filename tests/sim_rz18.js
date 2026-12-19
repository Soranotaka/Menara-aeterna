/* SIM-RZ18: simulasi untuk mengunci keputusan RZ-18 butir 1-4 (HANYA MEMBACA kode game).
 *
 * Mesin tempur asli (tempur.js, sistem.js, data_master.js) dijalankan di Chromium uji. Berkas game tidak
 * diubah: server uji di skrip ini melayani SALINAN tempur.js yang diberi kait (PATCHES di bawah) di memori.
 * Dengan window.__SIM.v1 = false semua kait netral (V0 = aturan sekarang). Aturan V1 hidup di
 * tests/sim_rz18_halaman.js (window.__SIM) dan di penimpaan AeternaData.ENEMY_CLASS_MULTS di memori halaman.
 *
 *   node tests/sim_rz18.js cek            uji cepat (profil, galat, waktu)
 *   node tests/sim_rz18.js banding [n]    V0 vs V1 angka awal (n laga per kondisi, bawaan 100)
 *   node tests/sim_rz18.js cari [n]       pencarian angka Bagian D (n laga per kondisi saat mencari, bawaan 40)
 *   node tests/sim_rz18.js akhir [n]      jalankan angka terpilih (dari tests/sim_rz18_terpilih.json) + pengaman mob
 * Hasil mentah: tests/sim_rz18_out/*.json; tabel: tests/sim_rz18_out/*.md
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(__dirname, "sim_rz18_out");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };

// ----------------------------------------------------------------------------- kait di salinan tempur.js
const V1_BREAK = [
  "    let total = base;",
  "    const __S = global.__SIM;",
  "    if (__S && __S.v1) {",
  "      // SIM-RZ18 V1 butir 1: Break hanya dari efek BREAK skill: -1 per target per aksi, +1 kelemahan, maks -2.",
  "      let t1 = 0;",
  "      if (opts.fromSkillBreak && !enemy.__breakImmune) {",
  "        if (!A.v1Base) A.v1Base = {};",
  "        if (!A.v1Base[key]) { A.v1Base[key] = true; t1 += 1; }",
  "        if (opts.weak && !A.weakUsed[key]) { A.weakUsed[key] = true; t1 += 1; }",
  "      }",
  "      const sp1 = A.spent[key] || 0;",
  "      t1 = Math.min(t1, Math.max(0, 2 - sp1));",
  "      if (own) endBreakAction();",
  "      if (t1 <= 0) return 0;",
  "      A.spent[key] = sp1 + t1;",
  "      total = t1;",
  "    } else {"
].join("\n");

const PATCHES = [
  ["    let total = base;", V1_BREAK],
  ["    A.spent[key] = spent + total;", "    A.spent[key] = spent + total;\n    }"],
  ["      shiftAV(enemy, 30);     // AV +30%",
    "      if (global.__SIM) { global.__SIM.onBroken(enemy); global.__SIM.shiftSrc = \"BROKEN\"; }\n" +
    "      shiftAV(enemy, global.__SIM ? global.__SIM.brokenPush : 30);\n" +
    "      if (global.__SIM) global.__SIM.shiftSrc = null;"],
  ["applyBreakDamage(tgt, val, { weak: weakHit });",
    "applyBreakDamage(tgt, val, { weak: weakHit, fromSkillBreak: !ctx.isAssist && !ef.__perfectBonus });"],
  ["for (let i = 0; i < pb.length; i++) effs.push(pb[i]);",
    "for (let i = 0; i < pb.length; i++) effs.push(Object.assign({}, pb[i], { __perfectBonus: true }));"],
  ["for (let t = 0; t < targets.length; t++) shiftAV(targets[t], ef.pct || 0);",
    "for (let t = 0; t < targets.length; t++) { if (global.__SIM && !global.__SIM.allowAvShift(actor, targets[t], ef)) continue; shiftAV(targets[t], ef.pct || 0); }"],
  ["    const clampedPct = Math.max(-50, pct);",
    "    const clampedPct = Math.max(-50, pct);\n    if (global.__SIM) global.__SIM.onShift(target, clampedPct, B);"],
  ["    // Variansi RNG alami 0.95..1.05",
    "    if (global.__SIM && attacker.side === \"ALLY\" && attacker.id === \"sora\") raw *= global.__SIM.soraDmg;\n    // Variansi RNG alami 0.95..1.05"],
  ["    let remain = dmg;", "    let remain = global.__SIM ? global.__SIM.armor(target, dmg) : dmg;"],
  ["    target.hp = newHp;", "    if (global.__SIM) global.__SIM.onDmg(target, remain);\n    target.hp = newHp;"]
];

function patchedTempur() {
  let src = fs.readFileSync(path.join(ROOT, "js/tempur.js"), "utf8");
  PATCHES.forEach(([a, b]) => {
    const n = src.split(a).length - 1;
    if (n !== 1) throw new Error("kait tidak cocok tepat sekali (" + n + "x): " + a);
    src = src.replace(a, () => b);
  });
  return src;
}

function startServer() {
  const tempur = patchedTempur();
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (u === "/js/tempur.js" && !process.env.SIM_NOPATCH) { res.writeHead(200, { "Content-Type": "text/javascript" }); res.end(tempur); return; }
      const f = path.join(ROOT, u === "/" ? "index.html" : u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("404"); return; }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve(srv));
  });
}

async function openPool(n) {
  const srv = await startServer();
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const browser = await chromium.launch();
  const pages = [];
  const consoleErrors = [];
  for (let i = 0; i < n; i++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
    page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) consoleErrors.push(m.text()); });
    await page.goto(base + "index.html");
    await page.waitForFunction(() => window.Sistem && window.Tempur && window.AeternaData);
    await page.click("#btn-new-standard");
    await page.waitForFunction(() => window.Sistem.state && window.Sistem.state.world);
    await page.addScriptTag({ path: path.join(__dirname, "sim_rz18_halaman.js") });
    await page.waitForFunction(() => window.__rz18);
    pages.push(page);
  }
  let busy = pages.map(() => Promise.resolve());
  let rr = 0;
  // Antrean sederhana: tiap pekerjaan ke halaman yang paling cepat bebas.
  const queue = [];
  const free = pages.slice();
  function pump() {
    while (free.length && queue.length) {
      const page = free.shift();
      const job = queue.shift();
      page.evaluate(job.fn, job.arg).then((r) => { free.push(page); job.resolve(r); pump(); }, (e) => { free.push(page); job.reject(e); pump(); });
    }
  }
  const run = (fn, arg) => new Promise((resolve, reject) => { queue.push({ fn, arg, resolve, reject }); pump(); });
  return { srv, browser, pages, run, consoleErrors, close: async () => { await browser.close(); srv.close(); } };
}

// ----------------------------------------------------------------------------- statistik
function q(arr, p) {
  if (!arr.length) return null;
  const s = arr.slice().sort((a, b) => a - b);
  const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
}
const r1 = (x) => (x === null || x === undefined || isNaN(x) ? null : Math.round(x * 10) / 10);
const r2 = (x) => (x === null || x === undefined || isNaN(x) ? null : Math.round(x * 100) / 100);

function summarize(res) {
  res = res.filter((r) => !r.error);
  const n = res.length;
  const sumB = res.reduce((a, r) => a + r.bossActs, 0), sumS = res.reduce((a, r) => a + r.soraTurns, 0);
  const brk = [0, 0, 0, 0];
  res.forEach((r) => { brk[Math.min(3, r.broken)]++; });
  const fb = res.filter((r) => r.brokenAt.length && r.soraTurns > 0).map((r) => r.brokenAt[0] / r.soraTurns * 100);
  const lost = {};
  let base = 0, skip = 0;
  res.forEach((r) => {
    skip += r.bossLost;
    base += r.bossActs + r.bossLost;
    Object.keys(r.lostTok).forEach((k) => { lost[k] = (lost[k] || 0) + r.lostTok[k]; base += r.lostTok[k]; });
  });
  const lostPct = { brokenSkip: r1(skip / base * 100) };
  Object.keys(lost).forEach((k) => { lostPct[k] = r1(lost[k] / base * 100); });
  const dmgBy = {};
  let dmgTot = 0;
  res.forEach((r) => Object.keys(r.dmgBy).forEach((k) => { dmgBy[k] = (dmgBy[k] || 0) + r.dmgBy[k]; dmgTot += r.dmgBy[k]; }));
  Object.keys(dmgBy).forEach((k) => { dmgBy[k] = r1(dmgBy[k] / dmgTot * 100); });
  return {
    n, win: r1(res.filter((r) => r.win).length / n * 100),
    turnsMed: q(res.map((r) => r.soraTurns), 0.5), turnsP10: q(res.map((r) => r.soraTurns), 0.1), turnsP90: q(res.map((r) => r.soraTurns), 0.9),
    turnsMedWin: q(res.filter((r) => r.win).map((r) => r.soraTurns), 0.5),
    ratio: r2(sumB / Math.max(1, sumS)),
    brk: brk.map((x) => r1(x / n * 100)), // % laga dengan 0 / 1 / 2 / 3+ Broken
    firstBrokenMed: r1(q(fb, 0.5)), firstBrokenP10: r1(q(fb, 0.1)), firstBrokenP90: r1(q(fb, 0.9)), firstBrokenN: fb.length,
    maxStreak: Math.max(0, ...res.map((r) => r.maxStreak)), streakMed: q(res.map((r) => r.maxStreak), 0.5),
    streak3: r1(res.filter((r) => r.streak3).length / n * 100),
    dmgToSoraMed: Math.round(q(res.map((r) => r.dmgToSora), 0.5)), soraMaxHp: res[0] ? res[0].soraMaxHp : null,
    soraHpLeftMed: Math.round(q(res.map((r) => r.soraHpLeft), 0.5)), soraDead: r1(res.filter((r) => !r.soraAlive).length / n * 100),
    compAliveMed: q(res.map((r) => r.compAlive), 0.5),
    lostPct, dmgBy, assistsMed: q(res.map((r) => r.assists), 0.5),
    enemyHp: res[0] ? res[0].enemyMaxHp : null, enemySpd: res[0] ? res[0].enemySpd : null, slots: res[0] ? res[0].slots : null,
    maxBreak: res[0] ? res[0].maxBreak : null, soraSpd: res[0] ? res[0].soraSpd : null,
    errors: 0
  };
}

function mergeRes(list) { return list.reduce((a, x) => a.concat(x.res), []); }

// ----------------------------------------------------------------------------- kondisi
const COMP_LV = { "P-L5a": 7, "P-L5b": 7, "P-L10a": 9 }; // Reserve EXP 75% (lihat laporan)
const COMBOS = [["toma", "nata", "shiori"], ["toma", "nata", "kensei"], ["toma", "shiori", "kensei"], ["nata", "shiori", "kensei"]];
const cond = (enemy, profile, party) => ({ enemy, profile, compLv: COMP_LV[profile], party: party || [] });

// Kelompok kondisi per tingkat (yang menjadi sasaran Bagian D) dan kondisi laporan tambahan.
const GROUPS = {
  MINI_BOSS: [
    { key: "chief5|P-L5a", conds: [cond("chief5", "P-L5a")] },
    { key: "chief5|P-L5b", conds: [cond("chief5", "P-L5b")] },
    { key: "sentinel9|P-L5a", conds: [cond("sentinel9", "P-L5a")] },
    { key: "sentinel9|P-L5b", conds: [cond("sentinel9", "P-L5b")] },
    { key: "sentinel5|regu-L5", conds: COMBOS.map((c) => cond("sentinel5", "P-L5a", c)), combo: true },
    { key: "gate10|regu-L10", conds: COMBOS.map((c) => cond("gate10", "P-L10a", c)), combo: true }
  ],
  EXTRA_BOSS: [
    { key: "eboss_l5|regu-L5", conds: COMBOS.map((c) => cond("eboss_l5", "P-L5a", c)), combo: true }
  ],
  LABYRINTH_BOSS: [
    { key: "boss_l10|regu-L10", conds: COMBOS.map((c) => cond("boss_l10", "P-L10a", c)), combo: true }
  ]
};
const EXTRA_SOLO = [
  { key: "eboss_l5|solo-P-L5a", tier: "EXTRA_BOSS", conds: [cond("eboss_l5", "P-L5a")] },
  { key: "eboss_l5|solo-P-L5b", tier: "EXTRA_BOSS", conds: [cond("eboss_l5", "P-L5b")] },
  { key: "boss_l10|solo-P-L10a", tier: "LABYRINTH_BOSS", conds: [cond("boss_l10", "P-L10a")] }
];
const MOBS = [];
["wolf", "raider", "slime", "sentinel"].forEach((sp) => {
  [["P-L5a", 5], ["P-L10a", 10]].forEach(([pk, lv]) => {
    MOBS.push({ key: sp + "_mob" + lv + "|" + pk, conds: [cond(sp + "_mob" + lv, pk)] });
    MOBS.push({ key: sp + "_elite" + lv + "|" + pk, conds: [cond(sp + "_elite" + lv, pk)] });
  });
});

const TARGET_TURNS = { MINI_BOSS: [5, 7], EXTRA_BOSS: [7, 9], LABYRINTH_BOSS: [9, 12] };
const V0 = { v1: false };
const V1_START = { v1: true, soraDmg: 1, tier: { MINI_BOSS: { brk: 4, hp: 1, z: 0 }, EXTRA_BOSS: { brk: 5, hp: 1, z: 0 }, LABYRINTH_BOSS: { brk: 6, hp: 1, z: 0 } } };

// ----------------------------------------------------------------------------- eksekusi
function pageBatch(arg) { return window.__rz18.runBatch(arg.conds, arg.params, arg.runs, arg.seedBase); }

async function runGroups(pool, groups, params, runs, seedBase) {
  // Satu pekerjaan per kondisi (paralel antar halaman).
  const jobs = [];
  groups.forEach((g) => g.conds.forEach((c, i) => {
    jobs.push(pool.run(pageBatch, { conds: [c], params, runs, seedBase: seedBase || 1 }).then((r) => ({ g: g.key, i, out: r[0] })));
  }));
  const done = await Promise.all(jobs);
  const out = {};
  groups.forEach((g) => {
    const parts = done.filter((d) => d.g === g.key).sort((a, b) => a.i - b.i).map((d) => d.out);
    const all = summarize(mergeRes(parts));
    const per = parts.map((p) => Object.assign({ party: p.cond.party.join("+") || "solo" }, summarize(p.res)));
    out[g.key] = { all, per, combo: !!g.combo };
  });
  return out;
}

function scoreGroup(tier, s) {
  // s = ringkasan gabungan; sasaran: giliran Sora, Broken pertama, Broken maks 2, rasio giliran bos.
  const [lo, hi] = TARGET_TURNS[tier];
  const dist = (x, a, b, w) => (x === null ? 1 : x < a ? (a - x) / w : x > b ? (x - b) / w : 0);
  const d = [dist(s.turnsMed, lo, hi, hi - lo + 1), dist(s.firstBrokenMed, 35, 60, 25), s.brk[3] > 0 ? s.brk[3] / 100 : 0, dist(s.ratio, 1.5, 1.9, 0.4)];
  return { ok: d.filter((x) => x === 0).length, dist: d.reduce((a, x) => a + x, 0), d };
}

function scoreTier(tier, res) {
  let ok = 0, dist = 0;
  GROUPS[tier].forEach((g) => { const s = scoreGroup(tier, res[g.key].all); ok += s.ok; dist += s.dist; });
  return { ok, dist };
}

function save(name, obj) {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1));
}
function load(name) { return JSON.parse(fs.readFileSync(path.join(OUT, name), "utf8")); }

async function main() {
  const mode = process.argv[2] || "cek";
  const nArg = Number(process.argv[3]) || 0;
  const t0 = Date.now();
  const pool = await openPool(Number(process.env.SIM_PAGES) || 4);
  const log = (...a) => console.log("[" + ((Date.now() - t0) / 1000).toFixed(0) + "s]", ...a);
  try {
    if (mode === "cek") {
      const prof = await pool.run((a) => ["P-L5a", "P-L5b", "P-L10a"].map((pk) => window.__rz18.buildProfile(pk, a[pk]).summary), COMP_LV);
      console.log(JSON.stringify(prof, null, 1));
      const t1 = Date.now();
      const r = await runGroups(pool, [GROUPS.EXTRA_BOSS[0], GROUPS.MINI_BOSS[0], EXTRA_SOLO[2]], V0, nArg || 10, 1);
      log("waktu laga " + ((Date.now() - t1) / 1000).toFixed(1) + " dtk");
      console.log(JSON.stringify(r, null, 1).slice(0, 4000));
      const r2_ = await runGroups(pool, [GROUPS.EXTRA_BOSS[0], GROUPS.MINI_BOSS[0]], V1_START, nArg || 10, 1);
      console.log(JSON.stringify(Object.fromEntries(Object.entries(r2_).map(([k, v]) => [k, v.all])), null, 1));
      console.log("galat", JSON.stringify(await pool.run(() => window.__rz18.errors)), pool.consoleErrors.slice(0, 5));
      const info = await pool.run((ks) => ks.map((k) => [k, window.__rz18.enemyInfo(k)]), ["chief5", "sentinel9", "sentinel5", "gate10", "eboss_l5", "boss_l10"]);
      console.log(JSON.stringify(info));
    } else if (mode === "banding") {
      const runs = nArg || 100;
      const all = [].concat(GROUPS.MINI_BOSS, GROUPS.EXTRA_BOSS, GROUPS.LABYRINTH_BOSS, EXTRA_SOLO, MOBS);
      const profiles = await pool.run((a) => ["P-L5a", "P-L5b", "P-L10a"].map((pk) => [pk, window.__rz18.buildProfile(pk, a[pk]).summary]), COMP_LV);
      const info = {};
      for (const [lbl, p] of [["V0", V0], ["V1", V1_START]]) {
        info[lbl] = await pool.run((a) => a.ks.map((k) => [k, window.__rz18.enemyInfo(k, a.p)]), { ks: ["chief5", "sentinel9", "sentinel5", "gate10", "eboss_l5", "boss_l10"], p });
      }
      const v0 = await runGroups(pool, all, V0, runs, 1); log("V0 selesai");
      const v1 = await runGroups(pool, all, V1_START, runs, 1); log("V1 selesai");
      save("banding.json", { runs, profiles, info, v0, v1, errors: await pool.run(() => window.__rz18.errors), console: pool.consoleErrors.slice(0, 20) });
      log("tersimpan banding.json");
    } else if (mode === "cari") {
      const runs = nArg || 40;
      const tiers = Object.keys(GROUPS);
      const trace = [];
      const BRK = [4, 5, 6, 7, 8, 9, 10];
      const evalTier = async (tier, soraDmg, x) => {
        const params = { v1: true, soraDmg, tier: { [tier]: x } };
        const res = await runGroups(pool, GROUPS[tier], params, runs, 1);
        const sc = scoreTier(tier, res);
        trace.push({ tier, soraDmg, x, sc, groups: Object.fromEntries(Object.entries(res).map(([k, v]) => [k, v.all])) });
        return { sc, res };
      };
      const better = (a, b) => (!b || a.sc.ok > b.sc.ok || (a.sc.ok === b.sc.ok && a.sc.dist < b.sc.dist - 1e-9));
      // Tahap 0: pengaman mob per pengali damage Sora.
      const mobV0 = await runGroups(pool, MOBS, V0, 100, 1);
      const mobSafe = {};
      for (const d of [1.0, 0.95, 0.9]) {
        const mv = await runGroups(pool, MOBS, { v1: true, soraDmg: d }, 100, 1);
        const worst = Math.max(...MOBS.map((m) => mv[m.key].all.turnsMed - mobV0[m.key].all.turnsMed));
        mobSafe[d] = { ok: worst <= 1, worst, res: mv };
        log("mob d=" + d + " kenaikan median terbesar " + worst);
      }
      // Tahap 1: pengali damage Sora (sama untuk semua lawan), Break per tingkat; HP 1, z 0.
      const stage1 = {};
      for (const d of [1.0, 0.95, 0.9]) {
        if (!mobSafe[d].ok) { log("d=" + d + " melanggar pengaman mob"); continue; }
        stage1[d] = {};
        for (const tier of tiers) {
          let best = null;
          for (const brk of BRK) {
            const r = await evalTier(tier, d, { brk, hp: 1, z: 0 });
            const cand = { x: { brk, hp: 1, z: 0 }, sc: r.sc };
            if (better(cand, best)) best = cand;
          }
          stage1[d][tier] = best;
          log("tahap1 d=" + d + " " + tier + " -> " + JSON.stringify(best));
        }
      }
      const tot = (m) => Object.values(m).reduce((a, b) => ({ ok: a.ok + b.sc.ok, dist: a.dist + b.sc.dist }), { ok: 0, dist: 0 });
      let dBest = null;
      Object.keys(stage1).map(Number).sort((a, b) => b - a).forEach((d) => {
        const t = tot(stage1[d]);
        if (!dBest || t.ok > dBest.t.ok || (t.ok === dBest.t.ok && t.dist < dBest.t.dist - 1e-9)) dBest = { d, t };
      });
      const soraDmg = dBest.d;
      log("pengali damage Sora terpilih " + soraDmg);
      const chosen = {};
      for (const tier of tiers) {
        let best = stage1[soraDmg][tier];
        // Tahap 2: HP per tingkat.
        for (const hp of [1.1, 1.2, 1.3]) for (const brk of BRK) {
          const r = await evalTier(tier, soraDmg, { brk, hp, z: 0 });
          const cand = { x: { brk, hp, z: 0 }, sc: r.sc };
          if (better(cand, best)) best = cand;
        }
        log("tahap2 " + tier + " -> " + JSON.stringify(best));
        // Tahap 3: zirah z per tingkat.
        const hp = best.x.hp;
        for (const z of [0.1, 0.2, 0.3]) for (const brk of BRK) {
          const r = await evalTier(tier, soraDmg, { brk, hp, z });
          const cand = { x: { brk, hp, z }, sc: r.sc };
          if (better(cand, best)) best = cand;
        }
        log("tahap3 " + tier + " -> " + JSON.stringify(best));
        chosen[tier] = best;
      }
      const picked = { v1: true, soraDmg, tier: Object.fromEntries(Object.entries(chosen).map(([k, v]) => [k, v.x])) };
      save("cari.json", { runs, mobSafe: Object.fromEntries(Object.entries(mobSafe).map(([k, v]) => [k, { ok: v.ok, worst: v.worst }])), stage1, dBest, chosen, picked, trace });
      save("terpilih.json", picked);
      log("terpilih " + JSON.stringify(picked));
    } else if (mode === "akhir" || mode === "maks") {
      const runs = nArg || 100;
      let picked = load("terpilih.json");
      // maks: semua tuas di batas (damage Sora 0,90, HP x1,30, z 0,30) dengan Break terpilih, untuk mengukur kekurangan.
      if (mode === "maks") picked = { v1: true, soraDmg: 0.9, tier: Object.fromEntries(Object.entries(picked.tier).map(([t, x]) => [t, { brk: x.brk, hp: 1.3, z: 0.3 }])) };
      const all = [].concat(GROUPS.MINI_BOSS, GROUPS.EXTRA_BOSS, GROUPS.LABYRINTH_BOSS, EXTRA_SOLO, MOBS);
      const res = await runGroups(pool, all, picked, runs, 1);
      const info = await pool.run((a) => a.ks.map((k) => [k, window.__rz18.enemyInfo(k, a.p)]), { ks: ["chief5", "sentinel9", "sentinel5", "gate10", "eboss_l5", "boss_l10"], p: picked });
      save(mode + ".json", { runs, picked, res, info, errors: await pool.run(() => window.__rz18.errors), console: pool.consoleErrors.slice(0, 20) });
      log("tersimpan " + mode + ".json");
    }
  } finally {
    await pool.close();
  }
}

module.exports = { GROUPS, EXTRA_SOLO, MOBS, TARGET_TURNS, scoreGroup, scoreTier, runGroups, COMBOS, COMP_LV, openPool, summarize };
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
