/* SIM-RZ18b: simulasi ulang RZ-18 dengan keputusan terbaru (aturan V2). HANYA MEMBACA kode game.
 *
 * Turunan tests/sim_rz18.js (cabang claude/sim-rz18). Mesin tempur asli (tempur.js, sistem.js, data_master.js)
 * dijalankan di Chromium uji. Berkas game tidak diubah: server uji di skrip ini melayani SALINAN tempur.js yang
 * diberi kait (PATCHES di bawah) di memori. Dengan window.__SIM.v2 = false semua kait netral (V0 = aturan
 * sekarang; kait V0 hanya mencatat). Aturan V2 hidup di tests/sim_rz18b_halaman.js (window.__SIM) dan di
 * penimpaan data AeternaData di memori halaman.
 *
 *   node tests/sim_rz18b.js cek            uji cepat (profil, stat lawan per ukuran regu, galat, waktu)
 *   node tests/sim_rz18b.js banding [n]    V0 vs V2 angka awal (n laga per kondisi, bawaan 100)
 *   node tests/sim_rz18b.js cari [n]       pencarian angka Bagian D (bawaan 40 laga per kondisi)
 *   node tests/sim_rz18b.js pilih [n]      uji ulang damage Sora 1,00 vs 0,90 dengan angka tingkat hasil cari (bawaan 100)
 *   node tests/sim_rz18b.js akhir [n]      V0 vs angka terpilih (tests/sim_rz18b_out/terpilih.json), bawaan 100
 *   node tests/sim_rz18b.js maks [n]       semua tuas di batas (pembanding kekurangan)
 *   node tests/sim_rz18b.js diag [n]       diagnosa: regu 2 anggota dengan 2 slot (bukan aturan V2)
 * Hasil mentah: tests/sim_rz18b_out/*.json. Tabel: node tests/sim_rz18b_tabel.js
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(__dirname, "sim_rz18b_out");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };

// ----------------------------------------------------------------------------- kait di salinan tempur.js
// Aturan 1-2 (Break hanya dari efek BREAK skill, -1 per target, +1 kelemahan, maks -2; kebal sesudah Broken ke-2).
const V2_BREAK = [
  "    let total = base;",
  "    const __S = global.__SIM;",
  "    if (__S && __S.v2) {",
  "      // SIM-RZ18b V2 butir 1: Break hanya dari efek BREAK skill: -1 per target per aksi, +1 kelemahan, maks -2.",
  "      let t1 = 0;",
  "      if (opts.fromSkillBreak && !enemy.__breakImmune) {",
  "        if (!A.v2Base) A.v2Base = {};",
  "        if (!A.v2Base[key]) { A.v2Base[key] = true; t1 += 1; }",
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

// Aturan 3: dorongan Broken 15% hanya untuk SATU token terdekat (av terkecil) milik musuh itu.
const V2_BROKEN_PUSH = [
  "      if (global.__SIM) { global.__SIM.onBroken(enemy); global.__SIM.shiftSrc = \"BROKEN\"; }",
  "      if (global.__SIM && global.__SIM.v2) {",
  "        let __tk = null;",
  "        for (let __i = 0; __i < B.ctbTokens.length; __i++) {",
  "          const __t = B.ctbTokens[__i];",
  "          if (__t.unit === enemy && (!__tk || __t.av < __tk.av)) __tk = __t;",
  "        }",
  "        if (__tk) { __tk.av += (10000 / Math.max(10, getEffectiveStat(enemy, \"SPD\"))) * 0.15; global.__SIM.onShiftOne(enemy, 15); }",
  "        renderTimeline();",
  "      } else {",
  "        shiftAV(enemy, 30);     // AV +30%",
  "      }",
  "      if (global.__SIM) global.__SIM.shiftSrc = null;"
].join("\n");

const PATCHES = [
  ["    let total = base;", V2_BREAK],
  ["    A.spent[key] = spent + total;", "    A.spent[key] = spent + total;\n    }"],
  ["      shiftAV(enemy, 30);     // AV +30%", V2_BROKEN_PUSH],
  ["applyBreakDamage(tgt, val, { weak: weakHit });",
    "applyBreakDamage(tgt, val, { weak: weakHit, fromSkillBreak: !ctx.isAssist && !ef.__perfectBonus });"],
  ["for (let i = 0; i < pb.length; i++) effs.push(pb[i]);",
    "for (let i = 0; i < pb.length; i++) effs.push(global.__SIM && global.__SIM.v2 ? Object.assign({}, pb[i], { __perfectBonus: true }) : pb[i]);"],
  // Aturan 5: mundur giliran dari companion tidak menumpuk.
  ["for (let t = 0; t < targets.length; t++) shiftAV(targets[t], ef.pct || 0);",
    "for (let t = 0; t < targets.length; t++) { if (global.__SIM && !global.__SIM.allowAvShift(actor, targets[t], ef)) continue; shiftAV(targets[t], ef.pct || 0); }"],
  ["    const clampedPct = Math.max(-50, pct);",
    "    const clampedPct = Math.max(-50, pct);\n    if (global.__SIM) global.__SIM.onShift(target, clampedPct, B);"],
  // Tuas: pengali damage Sora, zirah z.
  ["    // Variansi RNG alami 0.95..1.05",
    "    if (global.__SIM && global.__SIM.v2 && attacker.side === \"ALLY\" && attacker.id === \"sora\") raw *= global.__SIM.soraDmg;\n    // Variansi RNG alami 0.95..1.05"],
  ["    let remain = dmg;", "    let remain = global.__SIM ? global.__SIM.armor(target, dmg) : dmg;"],
  ["    target.hp = newHp;", "    if (global.__SIM) global.__SIM.onDmg(target, remain);\n    target.hp = newHp;"],
  // Aturan 6: Break dan slot ikut ukuran regu.
  ["    const bs = resolveBreakAndSlots(spec, bossDef || duelist, tier, (bossDef && bossDef.zone) || B.zone || Z);",
    "    const bs = resolveBreakAndSlots(spec, bossDef || duelist, tier, (bossDef && bossDef.zone) || B.zone || Z);\n    if (global.__SIM) global.__SIM.scaleBS(bs, tier, partySize);"],
  // Aturan 8: target SINGLE rata + pengaman beruntun (V2); pencatatan sasaran (V0 dan V2).
  ["    if (taunter) return taunter;\n\n    if (enemy.aiTags.indexOf(\"HP_LOW\") >= 0) {",
    "    if (taunter) return taunter;\n    if (global.__SIM && global.__SIM.v2) return global.__SIM.pickSingle(aliveAllies);\n\n    if (enemy.aiTags.indexOf(\"HP_LOW\") >= 0) {"],
  ["    // beats: [] (kosong) = jurus tidak bisa ditangkis; tanpa beats = 1 ketukan NORMAL sementara.",
    "    if (global.__SIM) global.__SIM.onEnemyAttack(enemy, primaryTarget, mode, B);\n    // beats: [] (kosong) = jurus tidak bisa ditangkis; tanpa beats = 1 ketukan NORMAL sementara."],
  ["      beat.targets = r ? [r] : [];", "      beat.targets = r ? [r] : [];\n      if (global.__SIM) global.__SIM.onRandomBeat(r);"]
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
    await page.addScriptTag({ path: path.join(__dirname, "sim_rz18b_halaman.js") });
    await page.waitForFunction(() => window.__rz18b);
    pages.push(page);
  }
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

function addTo(acc, obj) { Object.keys(obj || {}).forEach((k) => { acc[k] = (acc[k] || 0) + obj[k]; }); }
function pctOf(obj, tot) { const o = {}; Object.keys(obj).forEach((k) => { o[k] = r1(obj[k] / Math.max(1, tot) * 100); }); return o; }

function summarize(res) {
  res = res.filter((r) => !r.error);
  const n = res.length;
  if (!n) return { n: 0 };
  const brk = [0, 0, 0, 0];
  res.forEach((r) => { brk[Math.min(3, r.broken)]++; });
  const fbT = res.filter((r) => r.brokenAtAv.length && r.elapsedAvEnd > 0).map((r) => r.brokenAtAv[0] / r.elapsedAvEnd * 100);
  const fbS = res.filter((r) => r.brokenAt.length && r.soraTurns > 0).map((r) => r.brokenAt[0] / r.soraTurns * 100);
  // damage diterima per anggota (median atas laga yang memuat anggota itu)
  const members = {};
  res.forEach((r) => r.party.forEach((id) => { (members[id] = members[id] || []).push((r.dmgTo || {})[id] || 0); }));
  const dmgMed = {};
  Object.keys(members).forEach((id) => { dmgMed[id] = Math.round(q(members[id], 0.5)); });
  const dmgP90 = {};
  Object.keys(members).forEach((id) => { dmgP90[id] = Math.round(q(members[id], 0.9)); });
  const single = {}, single4 = {}, rand = {};
  let singleN = 0, single4N = 0, randN = 0;
  res.forEach((r) => { addTo(single, r.single); singleN += r.singleN; addTo(single4, r.single4); single4N += r.single4N; addTo(rand, r.rand); randN += r.randN; });
  const lost = {};
  let base = 0, skip = 0;
  res.forEach((r) => {
    skip += r.bossLost;
    base += r.bossActs + r.bossLost;
    Object.keys(r.lostTok).forEach((k) => { lost[k] = (lost[k] || 0) + r.lostTok[k]; base += r.lostTok[k]; });
  });
  const lostPct = { brokenSkip: r1(skip / Math.max(1, base) * 100) };
  Object.keys(lost).forEach((k) => { lostPct[k] = r1(lost[k] / Math.max(1, base) * 100); });
  const dmgBy = {};
  let dmgTot = 0;
  res.forEach((r) => Object.keys(r.dmgBy).forEach((k) => { dmgBy[k] = (dmgBy[k] || 0) + r.dmgBy[k]; dmgTot += r.dmgBy[k]; }));
  Object.keys(dmgBy).forEach((k) => { dmgBy[k] = r1(dmgBy[k] / Math.max(1, dmgTot) * 100); });
  return {
    n, win: r1(res.filter((r) => r.win).length / n * 100),
    bossMed: q(res.map((r) => r.bossActs), 0.5), bossP10: q(res.map((r) => r.bossActs), 0.1), bossP90: q(res.map((r) => r.bossActs), 0.9),
    bossMean: r1(res.reduce((a, r) => a + r.bossActs, 0) / n),
    turnsMed: q(res.map((r) => r.soraTurns), 0.5), turnsP10: q(res.map((r) => r.soraTurns), 0.1), turnsP90: q(res.map((r) => r.soraTurns), 0.9),
    brk: brk.map((x) => r1(x / n * 100)),
    fbMed: r1(q(fbT, 0.5)), fbP10: r1(q(fbT, 0.1)), fbP90: r1(q(fbT, 0.9)), fbN: fbT.length,
    fbSoraMed: r1(q(fbS, 0.5)),
    maxStreak: Math.max(0, ...res.map((r) => r.maxStreak)), streak3: r1(res.filter((r) => r.streak3).length / n * 100),
    dmgMed, dmgP90, soraMaxHp: res[0].soraMaxHp,
    soraHpLeftMed: Math.round(q(res.map((r) => r.soraHpLeft), 0.5)), soraHpLeftP10: Math.round(q(res.map((r) => r.soraHpLeft), 0.1)),
    soraDead: r1(res.filter((r) => !r.soraAlive).length / n * 100),
    compKo: r1(res.filter((r) => r.koComp.length > 0).length / n * 100),
    single: pctOf(single, singleN), singleN, single4: pctOf(single4, single4N), single4N, rand: pctOf(rand, randN), randN,
    maxSameSingle: Math.max(0, ...res.map((r) => r.maxSameSingle)),
    lostPct, dmgBy, assistsMed: q(res.map((r) => r.assists), 0.5),
    enemyHp: res[0].enemyMaxHp, enemySpd: res[0].enemySpd, slots: res[0].slots, maxBreak: res[0].maxBreak, soraSpd: res[0].soraSpd
  };
}

// ----------------------------------------------------------------------------- kondisi
const COMP_LV = { "P-L5a": 7, "P-L5b": 7, "P-L10a": 9 }; // Reserve EXP 75% (sama dengan SIM-RZ18)
const ALL_COMP = ["toma", "nata", "shiori", "kensei"];
function combos(k) {
  const out = [];
  const rec = (start, cur) => {
    if (cur.length === k) { out.push(cur.slice()); return; }
    for (let i = start; i < ALL_COMP.length; i++) { cur.push(ALL_COMP[i]); rec(i + 1, cur); cur.pop(); }
  };
  rec(0, []);
  return out;
}
const COMBOS_BY_SIZE = { 1: [[]], 2: combos(1), 3: combos(2), 4: combos(3) };
const cond = (enemy, profile, party) => ({ enemy, profile, compLv: COMP_LV[profile], party: party || [] });

const ENEMY_TIER = { sentinel5: "MINI_BOSS", gate10: "MINI_BOSS", chief5: "MINI_BOSS", chief9: "MINI_BOSS", sentinel9: "MINI_BOSS",
  eboss_l5: "EXTRA_BOSS", boss_l10: "LABYRINTH_BOSS" };
const ENEMY_NAME = {
  sentinel5: "Penjaga Batu Lonceng Lv5 (pintu D5)", gate10: "Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10)",
  chief5: "Kepala Penjarah Lv5 (md_z1_1)", chief9: "Kepala Penjarah Lv9 (floor_7)", sentinel9: "Penjaga Batu Lonceng Lv9 (md_z1_2)",
  eboss_l5: "eboss_l5 Raja Serigala Lembah", boss_l10: "boss_l10 Alpha Padang"
};

// Kelompok = lawan x profil x ukuran regu (kombinasi companion digabung).
function sizeGroups(enemy, profiles) {
  const g = [];
  profiles.forEach((pk) => [1, 2, 3, 4].forEach((size) => {
    g.push({ key: enemy + "|" + pk + "|" + size, enemy, profile: pk, size, tier: ENEMY_TIER[enemy],
      conds: COMBOS_BY_SIZE[size].map((c) => cond(enemy, pk, c)) });
  }));
  return g;
}
const soloGroup = (enemy, pk) => ({ key: enemy + "|" + pk + "|1", enemy, profile: pk, size: 1, tier: ENEMY_TIER[enemy], conds: [cond(enemy, pk)] });

const GROUPS = {
  MINI_BOSS: [].concat(sizeGroups("sentinel5", ["P-L5a", "P-L5b"]), sizeGroups("gate10", ["P-L10a"]),
    ["chief5", "chief9", "sentinel9"].reduce((a, e) => a.concat([soloGroup(e, "P-L5a"), soloGroup(e, "P-L5b")]), [])),
  EXTRA_BOSS: sizeGroups("eboss_l5", ["P-L5a", "P-L5b"]),
  LABYRINTH_BOSS: sizeGroups("boss_l10", ["P-L10a"])
};
const MOBS = [];
["wolf", "raider", "slime", "sentinel"].forEach((sp) => {
  [["P-L5a", 5], ["P-L10a", 10]].forEach(([pk, lv]) => {
    MOBS.push({ key: sp + "_mob" + lv + "|" + pk + "|1", enemy: sp + "_mob" + lv, profile: pk, size: 1, tier: "MOB", conds: [cond(sp + "_mob" + lv, pk)] });
    MOBS.push({ key: sp + "_elite" + lv + "|" + pk + "|1", enemy: sp + "_elite" + lv, profile: pk, size: 1, tier: "ELITE", conds: [cond(sp + "_elite" + lv, pk)] });
  });
});

const TARGET_BOSS = { MINI_BOSS: [8, 11], EXTRA_BOSS: [12, 15], LABYRINTH_BOSS: [16, 20] };
const V0 = { v2: false };
const V2_START = { v2: true, soraDmg: 1, tier: { MINI_BOSS: { brk: 4, hp: 1, z: 0 }, EXTRA_BOSS: { brk: 5, hp: 1, z: 0 }, LABYRINTH_BOSS: { brk: 6, hp: 1, z: 0 } } };

// ----------------------------------------------------------------------------- eksekusi
function pageBatch(arg) { return window.__rz18b.runBatch(arg.conds, arg.params, arg.runs, arg.seedBase); }

async function runGroups(pool, groups, params, runs, seedBase) {
  const jobs = [];
  groups.forEach((g) => g.conds.forEach((c, i) => {
    jobs.push(pool.run(pageBatch, { conds: [c], params, runs, seedBase: seedBase || 1 }).then((r) => ({ g: g.key, i, out: r[0] })));
  }));
  const done = await Promise.all(jobs);
  const out = {};
  groups.forEach((g) => {
    const parts = done.filter((d) => d.g === g.key).sort((a, b) => a.i - b.i).map((d) => d.out);
    const all = summarize(parts.reduce((a, x) => a.concat(x.res), []));
    const per = parts.map((p) => Object.assign({ party: p.cond.party.join("+") || "solo" }, summarize(p.res)));
    out[g.key] = { all, per, enemy: g.enemy, profile: g.profile, size: g.size, tier: g.tier };
  });
  return out;
}

function scoreGroup(tier, s) {
  const [lo, hi] = TARGET_BOSS[tier];
  const dist = (x, a, b, w) => (x === null ? 1 : x < a ? (a - x) / w : x > b ? (x - b) / w : 0);
  const d = [dist(s.bossMed, lo, hi, hi - lo + 1), dist(s.fbMed, 35, 60, 25), s.streak3 > 5 ? (s.streak3 - 5) / 20 : 0];
  return { ok: d.filter((x) => x === 0).length, dist: d.reduce((a, x) => a + x, 0), d };
}
function scoreTier(tier, res) {
  let ok = 0, dist = 0;
  GROUPS[tier].forEach((g) => { const s = scoreGroup(tier, res[g.key].all); ok += s.ok; dist += s.dist; });
  return { ok, dist, max: GROUPS[tier].length * 3 };
}

function save(name, obj) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1)); }
function load(name) { return JSON.parse(fs.readFileSync(path.join(OUT, name), "utf8")); }

const INFO_KEYS = ["chief5", "chief9", "sentinel9", "sentinel5", "gate10", "eboss_l5", "boss_l10"];
async function enemyInfo(pool, params) {
  return pool.run((a) => a.ks.map((k) => [k, [1, 2, 3, 4].map((n) => window.__rz18b.enemyInfo(k, a.p, n))]), { ks: INFO_KEYS, p: params });
}

async function main() {
  const mode = process.argv[2] || "cek";
  const nArg = Number(process.argv[3]) || 0;
  const t0 = Date.now();
  const pool = await openPool(Number(process.env.SIM_PAGES) || 4);
  const log = (...a) => console.log("[" + ((Date.now() - t0) / 1000).toFixed(0) + "s]", ...a);
  const ALL = [].concat(GROUPS.MINI_BOSS, GROUPS.EXTRA_BOSS, GROUPS.LABYRINTH_BOSS, MOBS);
  try {
    if (mode === "cek") {
      const prof = await pool.run((a) => ["P-L5a", "P-L5b", "P-L10a"].map((pk) => window.__rz18b.buildProfile(pk, a[pk]).summary), COMP_LV);
      console.log(JSON.stringify(prof.map((p) => p.sora)));
      console.log(JSON.stringify(await enemyInfo(pool, V2_START)));
      const t1 = Date.now();
      const sample = [GROUPS.EXTRA_BOSS[3], GROUPS.LABYRINTH_BOSS[0], GROUPS.MINI_BOSS[0]];
      const r = await runGroups(pool, sample, V2_START, nArg || 10, 1);
      log("waktu laga " + ((Date.now() - t1) / 1000).toFixed(1) + " dtk");
      Object.entries(r).forEach(([k, v]) => console.log(k, JSON.stringify(v.all)));
      console.log("galat", JSON.stringify(await pool.run(() => window.__rz18b.errors)), pool.consoleErrors.slice(0, 5));
    } else if (mode === "banding") {
      const runs = nArg || 100;
      const profiles = await pool.run((a) => ["P-L5a", "P-L5b", "P-L10a"].map((pk) => [pk, window.__rz18b.buildProfile(pk, a[pk]).summary]), COMP_LV);
      const info = { V0: await enemyInfo(pool, V0), V2: await enemyInfo(pool, V2_START) };
      const v0 = await runGroups(pool, ALL, V0, runs, 1); log("V0 selesai");
      const v2 = await runGroups(pool, ALL, V2_START, runs, 1); log("V2 awal selesai");
      save("banding.json", { runs, profiles, info, v0, v2, params: V2_START, errors: await pool.run(() => window.__rz18b.errors), console: pool.consoleErrors.slice(0, 20) });
      log("tersimpan banding.json");
    } else if (mode === "cari") {
      const runs = nArg || 40;
      const tiers = Object.keys(GROUPS);
      const trace = [];
      const BRK = [3, 4, 5, 6], HP = [1.0, 1.1, 1.2, 1.3], Z = [0, 0.1, 0.2, 0.3], DMG = [1.0, 0.95, 0.9];
      const evalTier = async (tier, soraDmg, x) => {
        const params = { v2: true, soraDmg, tier: { [tier]: x } };
        const res = await runGroups(pool, GROUPS[tier], params, runs, 1);
        const sc = scoreTier(tier, res);
        trace.push({ tier, soraDmg, x, sc, groups: Object.fromEntries(Object.entries(res).map(([k, v]) => [k, { bossMed: v.all.bossMed, fbMed: v.all.fbMed, streak3: v.all.streak3, win: v.all.win, brk: v.all.brk }])) });
        return { sc, res };
      };
      const better = (a, b) => (!b || a.sc.ok > b.sc.ok || (a.sc.ok === b.sc.ok && a.sc.dist < b.sc.dist - 1e-9));
      // Tahap 0: pengaman mob per pengali damage Sora (aturan V2 vs aturan sekarang, profil sama).
      const mobV0 = await runGroups(pool, MOBS, V0, 100, 1);
      const mobSafe = {};
      for (const d of DMG) {
        const mv = await runGroups(pool, MOBS, { v2: true, soraDmg: d }, 100, 1);
        const worst = Math.max(...MOBS.map((m) => mv[m.key].all.turnsMed - mobV0[m.key].all.turnsMed));
        mobSafe[d] = { ok: worst <= 1, worst };
        log("mob d=" + d + " kenaikan median terbesar " + worst);
      }
      // Tahap 1: damage Sora (sama untuk semua lawan) x Break dasar; HP 1, z 0.
      const stage1 = {};
      for (const d of DMG) {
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
        // Tahap 2: Break dasar (sudah di tahap 1). Tahap 3: HP tambahan x Break.
        for (const hp of HP.slice(1)) for (const brk of BRK) {
          const r = await evalTier(tier, soraDmg, { brk, hp, z: 0 });
          const cand = { x: { brk, hp, z: 0 }, sc: r.sc };
          if (better(cand, best)) best = cand;
        }
        log("tahap HP " + tier + " -> " + JSON.stringify(best));
        // Tahap 4: zirah z x Break (HP tetap).
        const hp = best.x.hp;
        for (const z of Z.slice(1)) for (const brk of BRK) {
          const r = await evalTier(tier, soraDmg, { brk, hp, z });
          const cand = { x: { brk, hp, z }, sc: r.sc };
          if (better(cand, best)) best = cand;
        }
        log("tahap z " + tier + " -> " + JSON.stringify(best));
        chosen[tier] = best;
      }
      const picked = { v2: true, soraDmg, tier: Object.fromEntries(Object.entries(chosen).map(([k, v]) => [k, v.x])) };
      save("cari.json", { runs, mobSafe, stage1, dBest, chosen, picked, trace });
      save("terpilih.json", picked);
      log("terpilih " + JSON.stringify(picked));
    } else if (mode === "pilih") {
      // Uji ulang pengali damage Sora dengan n laga (bawaan 100) pada angka tingkat hasil "cari":
      // pilihan tahap 1 bisa ditentukan selisih 1 sasaran (derau 30 laga).
      const runs = nArg || 100;
      const base = load("terpilih.json");
      const out = {};
      for (const d of [1.0, 0.9]) {
        const p = Object.assign({}, base, { soraDmg: d });
        let ok = 0, dist = 0;
        const per = {};
        for (const tier of Object.keys(GROUPS)) {
          const res = await runGroups(pool, GROUPS[tier], p, runs, 1);
          const sc = scoreTier(tier, res);
          per[tier] = sc; ok += sc.ok; dist += sc.dist;
        }
        out[d] = { ok, dist, per };
        log("d=" + d + " " + JSON.stringify(out[d]));
      }
      const best = out[0.9].ok > out[1].ok || (out[0.9].ok === out[1].ok && out[0.9].dist < out[1].dist) ? 0.9 : 1.0;
      save("pilih.json", { runs, base, out, best });
      save("terpilih.json", Object.assign({}, base, { soraDmg: best, soraDmgCari: base.soraDmgCari || base.soraDmg }));
      log("pengali damage Sora sesudah uji ulang " + best);
    } else if (mode === "diag") {
      // Diagnosa (bukan aturan V2, tidak dipakai untuk angka terpilih): regu 2 anggota dengan 2 slot.
      const runs = nArg || 100;
      const picked = load("terpilih.json");
      const g2 = [].concat(GROUPS.MINI_BOSS, GROUPS.EXTRA_BOSS, GROUPS.LABYRINTH_BOSS).filter((g) => g.size === 2);
      const res = await runGroups(pool, g2, Object.assign({}, picked, { diagSlot2: true }), runs, 1);
      save("diag_slot2.json", { runs, picked, res });
      log("tersimpan diag_slot2.json");
    } else if (mode === "akhir" || mode === "maks") {
      const runs = nArg || 100;
      let picked = load("terpilih.json");
      if (mode === "maks") picked = { v2: true, soraDmg: 0.9, tier: Object.fromEntries(Object.entries(picked.tier).map(([t, x]) => [t, { brk: x.brk, hp: 1.3, z: 0.3 }])) };
      const profiles = await pool.run((a) => ["P-L5a", "P-L5b", "P-L10a"].map((pk) => [pk, window.__rz18b.buildProfile(pk, a[pk]).summary]), COMP_LV);
      const info = { V0: await enemyInfo(pool, V0), V2: await enemyInfo(pool, picked) };
      const v2 = await runGroups(pool, ALL, picked, runs, 1); log("V2 selesai");
      const v0 = mode === "akhir" ? await runGroups(pool, ALL, V0, runs, 1) : null; if (v0) log("V0 selesai");
      save(mode + ".json", { runs, picked, profiles, info, v0, v2, errors: await pool.run(() => window.__rz18b.errors), console: pool.consoleErrors.slice(0, 20) });
      log("tersimpan " + mode + ".json");
    }
  } finally {
    await pool.close();
  }
}

module.exports = { GROUPS, MOBS, TARGET_BOSS, ENEMY_NAME, ENEMY_TIER, COMBOS_BY_SIZE, scoreGroup, scoreTier, runGroups, COMP_LV, openPool, summarize, V0, V2_START };
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
