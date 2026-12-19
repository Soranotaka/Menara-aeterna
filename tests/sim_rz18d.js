/* SIM-RZ18d: verifikasi akhir RZ-18 (aturan V4), TANPA pencarian angka. HANYA MEMBACA kode game.
 *
 * Turunan tests/sim_rz18c.js (cabang claude/sim-rz18c). Angka SIM-RZ18c tetap (sim_rz18c_out/terpilih.json):
 * damage Sora x1,00; slot 2/2/3/3; mini bos Break 4 / HP x1,30 / z 0,20; Extra Boss 5 / x1,20 / 0,30;
 * Bos Labirin 7 / x1,10 / 0,30. V4 = V3 + lima butir (tests/sim_rz18d_halaman.js, params.v4):
 *   1. batas keras 3 aksi beruntun per musuh (token aksi ke-4 ditunda sampai anggota regu beraksi);
 *   2. token awal party tersebar seperti token bos (offset k x baseAv / n);
 *   3. Break dasar 5 untuk mini bos Lv9-10 (isian objek), Penjaga pintu D5 tetap 4;
 *   4. semua mundur giliran ke musuh menggeser satu token terdekat;
 *   5. kunci satu kali mundur dibuka tiap musuh itu beraksi; dorongan Broken ikut kunci.
 * Kait PATCHES = kait SIM-RZ18c + 5 kait baru (V4). Semua kait netral bila __SIM.v2/v4 = false (uji: sim_rz18d_uji.js).
 *
 *   node tests/sim_rz18d.js cek [n]        uji cepat
 *   node tests/sim_rz18d.js akhir [n]      V0 vs V3 (angka SIM-RZ18c) vs V4, bawaan 100 laga per kondisi
 * Hasil mentah: tests/sim_rz18d_out/akhir.json. Tabel: node tests/sim_rz18d_tabel.js
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(__dirname, "sim_rz18d_out");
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

// V4 butir 5: dorongan Broken ikut kunci satu kali mundur (lockBroken); slot bangkit tetap hilang.
const V4_PUSH_LOCK = [
  "      if (global.__SIM && global.__SIM.v2) {",
  "        if (!global.__SIM.v4 || global.__SIM.lockBroken(enemy)) {",
  "        let __tk = null;"
].join("\n");
// V4 butir 4: mundur giliran ke musuh hanya menggeser SATU token terdekat (av terkecil) milik musuh itu.
const V4_SHIFT_NEAR = [
  "  function __simShiftNear(target, pct) {",
  "    if (!target || !target.alive) return;",
  "    let tk = null;",
  "    for (let i = 0; i < B.ctbTokens.length; i++) {",
  "      const t = B.ctbTokens[i];",
  "      if (t.unit === target && (!tk || t.av < tk.av)) tk = t;",
  "    }",
  "    if (tk) { tk.av += (10000 / Math.max(10, getEffectiveStat(target, \"SPD\"))) * (pct / 100); global.__SIM.onShiftNear(target, pct); }",
  "    spawnFloat(target, \"DELAY +\" + Math.round(pct) + \"%\", \"#ffb969\", 12);",
  "    renderTimeline();",
  "  }",
  "  function shiftAV(target, pct) {"
].join("\n");

const PATCHES = [
  ["    let total = base;", V2_BREAK],
  ["    A.spent[key] = spent + total;", "    A.spent[key] = spent + total;\n    }"],
  ["      shiftAV(enemy, 30);     // AV +30%", V2_BROKEN_PUSH],
  // V4 (kait baru, berlaku di atas kait V2 di atas): kunci dorongan Broken.
  ["      if (global.__SIM && global.__SIM.v2) {\n        let __tk = null;", V4_PUSH_LOCK],
  ["global.__SIM.onShiftOne(enemy, 15); }\n        renderTimeline();",
    "global.__SIM.onShiftOne(enemy, 15); }\n        }\n        renderTimeline();"],
  ["  function shiftAV(target, pct) {", V4_SHIFT_NEAR],
  // V4 butir 1: batas 3 aksi beruntun (pickToken) dan hitungan aksi / buka kunci (onTurnStart).
  ["    const nextToken = B.ctbTokens[0];", "    const nextToken = global.__SIM && global.__SIM.v4 ? global.__SIM.pickToken(B.ctbTokens) : B.ctbTokens[0];"],
  ["    B.activeUnit = u;\n    B.turnCount++;", "    B.activeUnit = u;\n    if (global.__SIM) global.__SIM.onTurnStart(u, B);\n    B.turnCount++;"],
  // V4 butir 2: token awal party tersebar (initCTB, js/tempur.js:2364). trueRandom() tetap dipanggil sekali per token.
  ["        const offset = (s * (baseAv / slots)) + trueRandom() * 3;",
    "        const offset = (s * (baseAv / slots)) + trueRandom() * 3 + (global.__SIM && u.side === \"ALLY\" ? global.__SIM.allySpread(u, B.allies, baseAv) : 0);"],
  ["applyBreakDamage(tgt, val, { weak: weakHit });",
    "applyBreakDamage(tgt, val, { weak: weakHit, fromSkillBreak: !ctx.isAssist && !ef.__perfectBonus });"],
  ["for (let i = 0; i < pb.length; i++) effs.push(pb[i]);",
    "for (let i = 0; i < pb.length; i++) effs.push(global.__SIM && global.__SIM.v2 ? Object.assign({}, pb[i], { __perfectBonus: true }) : pb[i]);"],
  // Aturan 5: mundur giliran dari companion tidak menumpuk.
  ["for (let t = 0; t < targets.length; t++) shiftAV(targets[t], ef.pct || 0);",
    "for (let t = 0; t < targets.length; t++) { if (global.__SIM && !global.__SIM.allowAvShift(actor, targets[t], ef)) continue; " +
    "if (global.__SIM && global.__SIM.v4 && !global.__SIM.diagAllTok && targets[t].side === \"ENEMY\" && (ef.pct || 0) > 0) { __simShiftNear(targets[t], ef.pct || 0); continue; } shiftAV(targets[t], ef.pct || 0); }"],
  ["    const clampedPct = Math.max(-50, pct);",
    "    const clampedPct = Math.max(-50, pct);\n    if (global.__SIM) global.__SIM.onShift(target, clampedPct, B);"],
  // Tuas: pengali damage Sora, zirah z.
  ["    // Variansi RNG alami 0.95..1.05",
    "    if (global.__SIM && global.__SIM.v2 && attacker.side === \"ALLY\" && attacker.id === \"sora\") raw *= global.__SIM.soraDmg;\n    // Variansi RNG alami 0.95..1.05"],
  ["    let remain = dmg;", "    let remain = global.__SIM ? global.__SIM.armor(target, dmg) : dmg;"],
  ["    target.hp = newHp;", "    if (global.__SIM) global.__SIM.onDmg(target, remain);\n    target.hp = newHp;"],
  // Aturan 6: Break dan slot ikut ukuran regu.
  ["    const bs = resolveBreakAndSlots(spec, bossDef || duelist, tier, (bossDef && bossDef.zone) || B.zone || Z);",
    "    const bs = resolveBreakAndSlots(spec, bossDef || duelist, tier, (bossDef && bossDef.zone) || B.zone || Z);\n    if (global.__SIM) global.__SIM.scaleBS(bs, tier, partySize, spec);"],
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
    await page.addScriptTag({ path: path.join(__dirname, "sim_rz18d_halaman.js") });
    await page.waitForFunction(() => window.__rz18d);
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
    streakEq3: r1(res.filter((r) => r.maxStreak === 3).length / n * 100), streak4: r1(res.filter((r) => r.maxStreak >= 4).length / n * 100),
    capDelayMean: r1(res.reduce((a, r) => a + (r.capDelay || 0), 0) / n), pushBlockedMean: r1(res.reduce((a, r) => a + (r.pushBlocked || 0), 0) / n),
    capDelayGames: r1(res.filter((r) => (r.capDelay || 0) > 0).length / n * 100),
    dmgMed, dmgP90, soraMaxHp: res[0].soraMaxHp,
    soraHpLeftMed: Math.round(q(res.map((r) => r.soraHpLeft), 0.5)), soraHpLeftP10: Math.round(q(res.map((r) => r.soraHpLeft), 0.1)),
    soraDead: r1(res.filter((r) => !r.soraAlive).length / n * 100),
    compKo: r1(res.filter((r) => r.koComp.length > 0).length / n * 100),
    single: pctOf(single, singleN), singleN, single4: pctOf(single4, single4N), single4N, rand: pctOf(rand, randN), randN,
    maxSameSingle: Math.max(0, ...res.map((r) => r.maxSameSingle)),
    lostPct, dmgBy, assistsMed: q(res.map((r) => r.assists), 0.5),
    delayBlockedMean: r1(res.reduce((a, r) => a + (r.delayBlocked || 0), 0) / n), delayBlockedSoraMean: r1(res.reduce((a, r) => a + (r.delayBlockedSora || 0), 0) / n),
    compTurnsMed: q(res.map((r) => r.compTurns), 0.5),
    enemyHp: res[0].enemyMaxHp, enemySpd: res[0].enemySpd, slots: res[0].slots, maxBreak: res[0].maxBreak, soraSpd: res[0].soraSpd
  };
}

// ----------------------------------------------------------------------------- kondisi
const COMP_LV = { "P-L5a": 7, "P-L5b": 7, "P-L10a": 9 }; // Reserve EXP 75% (sama dengan SIM-RZ18b)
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
  chief5: "Kepala Penjarah Lv5 (md_z1_1)", chief9: "Kepala Penjarah Lv9 (floor_7, proksi raider_chief)", sentinel9: "Penjaga Batu Lonceng Lv9 (md_z1_2)",
  eboss_l5: "eboss_l5 Raja Serigala Lembah", boss_l10: "boss_l10 Alpha Padang"
};
// V3 butir 6: sasaran median aksi bos per lawan.
const TARGET_BOSS = { sentinel5: [8, 11], gate10: [8, 11], chief5: [6, 9], chief9: [6, 9], sentinel9: [6, 9], eboss_l5: [9, 12], boss_l10: [16, 20] };
// SIM-RZ18d: sasaran aksi bos per kelompok. Regu 3-4 = rentang TARGET_BOSS; regu 2 = minimal 75% batas bawah
// (dibulatkan: mini bos 6, eboss_l5 7, boss_l10 12, tanpa batas atas); solo Lv9 = 6-9; Kepala Penjarah Lv5 solo = laporan saja (null).
const REGU2_MIN = { sentinel5: 6, gate10: 6, eboss_l5: 7, boss_l10: 12 };
function targetV4(enemy, size) {
  if (enemy === "chief5") return null;
  if (size === 1) return TARGET_BOSS[enemy];
  if (size === 2) return [REGU2_MIN[enemy], Infinity];
  return TARGET_BOSS[enemy];
}
const tgtLabel = (t) => (!t ? "laporan" : t[1] === Infinity ? "≥" + t[0] : t[0] + "–" + t[1]);
// Sasaran V4 per kelompok: aksi bos, Broken pertama 35-60%, 4+ beruntun 0%, maks 2 Broken, Sora SINGLE 20-30% (4 anggota).
function checkV4(enemy, size, s) {
  const t = targetV4(enemy, size);
  return {
    aksi: t ? s.bossMed !== null && s.bossMed >= t[0] && s.bossMed <= t[1] : null,
    broken1: s.fbMed !== null && s.fbMed >= 35 && s.fbMed <= 60,
    beruntun4: s.streak4 === 0,
    maks2: s.brk[3] === 0,
    single: size === 4 ? (s.single4N > 0 && s.single4.sora >= 20 && s.single4.sora <= 30) : null
  };
}

// V3 butir 2: lawan L5 dungeon / L10 labirin wajib minimal 1 companion -> hanya regu 2, 3, 4 anggota.
function sizeGroups(enemy, profiles) {
  const g = [];
  profiles.forEach((pk) => [2, 3, 4].forEach((size) => {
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

const V0 = { v2: false };
// Angka SIM-RZ18c (tetap) dan V4 di atasnya. Break dasar per objek: mini bos Lv9-10.
const V3_FIXED = { v2: true, v3: true, soraDmg: 1, tier: { MINI_BOSS: { brk: 4, hp: 1.3, z: 0.2 }, EXTRA_BOSS: { brk: 5, hp: 1.2, z: 0.3 }, LABYRINTH_BOSS: { brk: 7, hp: 1.1, z: 0.3 } } };
const BRK_OBJ = { "mon_z1_sentinel@9": 5, "mon_z1_raider_chief@9": 5, "mon_z1_sentinel@10": 5 };
const V4 = Object.assign({}, V3_FIXED, { v4: true, brkObj: BRK_OBJ });
const V3_START = { v2: true, v3: true, soraDmg: 1, tier: { MINI_BOSS: { brk: 4, hp: 1, z: 0 }, EXTRA_BOSS: { brk: 3, hp: 1, z: 0 }, LABYRINTH_BOSS: { brk: 4, hp: 1, z: 0 } } };

// ----------------------------------------------------------------------------- eksekusi
function pageBatch(arg) { return window.__rz18d.runBatch(arg.conds, arg.params, arg.runs, arg.seedBase); }

async function runGroups(pool, groups, prm, runs, seedBase) {
  const jobs = [];
  groups.forEach((g) => g.conds.forEach((c, i) => {
    jobs.push(pool.run(pageBatch, { conds: [c], params: prm, runs, seedBase: seedBase || 1 }).then((r) => ({ g: g.key, i, out: r[0] })));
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

// Sasaran per kelompok: aksi bos di rentang lawan, Broken pertama 35-60%, 3+ beruntun <= 5%, maks 2 Broken.
function scoreGroup(enemy, s) {
  const [lo, hi] = TARGET_BOSS[enemy];
  const dist = (x, a, b, w) => (x === null ? 1 : x < a ? (a - x) / w : x > b ? (x - b) / w : 0);
  const d = [dist(s.bossMed, lo, hi, hi - lo + 1), dist(s.fbMed, 35, 60, 25), s.streak3 > 5 ? (s.streak3 - 5) / 20 : 0, s.brk[3] > 0 ? 1 : 0];
  return { ok: d.filter((x) => x === 0).length, dist: d.reduce((a, x) => a + x, 0), d };
}
function save(name, obj) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj, null, 1)); }
function load(name) { return JSON.parse(fs.readFileSync(path.join(OUT, name), "utf8")); }

const INFO_KEYS = ["chief5", "chief9", "sentinel9", "sentinel5", "gate10", "eboss_l5", "boss_l10"];
async function enemyInfo(pool, prm) {
  return pool.run((a) => a.ks.map((k) => [k, [1, 2, 3, 4].map((n) => window.__rz18d.enemyInfo(k, a.p, n))]), { ks: INFO_KEYS, p: prm });
}

async function main() {
  const mode = process.argv[2] || "cek";
  const nArg = Number(process.argv[3]) || 0;
  const t0 = Date.now();
  let pool = await openPool(Number(process.env.SIM_PAGES) || 4);
  const log = (...a) => console.log("[" + ((Date.now() - t0) / 1000).toFixed(0) + "s]", ...a);
  const ALL = [].concat(GROUPS.MINI_BOSS, GROUPS.EXTRA_BOSS, GROUPS.LABYRINTH_BOSS, MOBS);
  try {
    if (mode === "cek") {
      const prof = await pool.run((a) => ["P-L5a", "P-L5b", "P-L10a"].map((pk) => window.__rz18d.buildProfile(pk, a[pk]).summary), COMP_LV);
      console.log(JSON.stringify(prof.map((p) => p.sora)));
      console.log(JSON.stringify(await enemyInfo(pool, V4)));
      const t1 = Date.now();
      const sample = [GROUPS.EXTRA_BOSS[2], GROUPS.LABYRINTH_BOSS[1], GROUPS.MINI_BOSS[1], GROUPS.MINI_BOSS[9]];
      for (const [lbl, prm] of [["V3", V3_FIXED], ["V4", V4]]) {
        const r = await runGroups(pool, sample, prm, nArg || 10, 1);
        Object.entries(r).forEach(([k, v]) => console.log(lbl, k, JSON.stringify({ bossMed: v.all.bossMed, fbMed: v.all.fbMed, streak3: v.all.streak3, eq3: v.all.streakEq3, s4: v.all.streak4, max: v.all.maxStreak, cap: v.all.capDelayMean, pb: v.all.pushBlockedMean, brk: v.all.maxBreak, lost: v.all.lostPct })));
      }
      log("waktu laga " + ((Date.now() - t1) / 1000).toFixed(1) + " dtk");
      console.log("galat", JSON.stringify(await pool.run(() => window.__rz18d.errors)), pool.consoleErrors.slice(0, 5));
    } else if (mode === "akhir") {
      // V0 (aturan sekarang), V3 (angka SIM-RZ18c), V4 dengan benih sama; halaman dibuka ulang tiap set (memori).
      const runs = nArg || 100;
      const only = process.env.SIM_SETS ? process.env.SIM_SETS.split(",") : ["v4", "v3", "v0"];
      let prev = {};
      try { prev = load("akhir.json"); } catch (_) { prev = {}; }
      const profiles = await pool.run((a) => ["P-L5a", "P-L5b", "P-L10a"].map((pk) => [pk, window.__rz18d.buildProfile(pk, a[pk]).summary]), COMP_LV);
      const info = { V0: await enemyInfo(pool, V0), V3: await enemyInfo(pool, V3_FIXED), V4: await enemyInfo(pool, V4) };
      const out = Object.assign({}, prev, { runs, profiles, info, params: { V0, V3: V3_FIXED, V4 } });
      const PRM = { v0: V0, v3: V3_FIXED, v4: V4 };
      out.errors = out.errors || [];
      for (const set of only) {
        await pool.close(); pool = await openPool(Number(process.env.SIM_PAGES) || 4);
        out[set] = await runGroups(pool, ALL, PRM[set], runs, 1);
        out.errors = out.errors.concat(await pool.run(() => window.__rz18d.errors)).concat(pool.consoleErrors.slice(0, 20));
        save("akhir.json", out);
        log(set + " selesai");
      }
      log("tersimpan akhir.json");
    } else if (mode === "diag") {
      // Diagnosa (bukan aturan V4): V4 dengan penimpa SIM_DIAG (JSON {top, tier, sizes, enemies}).
      const runs = nArg || 100;
      const name = process.env.SIM_DIAG_NAME || "diag";
      const over = JSON.parse(process.env.SIM_DIAG || "{}");
      const prm = Object.assign({}, V4, over.top || {}, { tier: Object.assign({}, V4.tier, over.tier || {}) });
      const gs = [].concat(GROUPS.MINI_BOSS, GROUPS.EXTRA_BOSS, GROUPS.LABYRINTH_BOSS)
        .filter((g) => (!over.sizes || over.sizes.indexOf(g.size) >= 0) && (!over.enemies || over.enemies.indexOf(g.enemy) >= 0));
      const res = await runGroups(pool, gs, prm, runs, 1);
      save(name + ".json", { runs, prm, res });
      log("tersimpan " + name + ".json");
    }
  } finally {
    await pool.close();
  }
}

module.exports = { GROUPS, MOBS, TARGET_BOSS, ENEMY_NAME, ENEMY_TIER, COMBOS_BY_SIZE, scoreGroup, runGroups, COMP_LV, openPool, summarize, V0, V3_FIXED, V4, BRK_OBJ, targetV4, tgtLabel, checkV4, REGU2_MIN };
if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
