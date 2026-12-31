/* PE-10a / PE-10b: alat ukur laga (dipakai tests/pe10a_uji.js dan tests/pe10b_uji.js). Menjalankan KODE ASLI: berkas game disajikan apa adanya,
 * tanpa kait dan tanpa aturan tiruan. Skrip halaman hanya bermain (parry, QTE, pilih skill) lewat Tempur._test
 * dan membaca keadaan laga. Turunan alat simulasi RZ-18d (cabang claude/sim-rz18d).
 *
 *   node tests/pe10a_ukur.js [laga per susunan] [kelompok,...]   cetak tabel (kelompok: lihat GROUPS)
 *   PARRY=0.7 JIMAT=1 node tests/pe10a_ukur.js 240 labirin    pemain kurang mahir, Sora memakai Jimat Gema Sunyi
 *   PE10A_ROOT=/folder/kode/lain node tests/pe10a_ukur.js 100 mob --simpan berkas.json   ukur kode di folder lain
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(process.env.PE10A_ROOT || path.join(__dirname, ".."));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp" };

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

// ------------------------------------------------------------------ kode yang berjalan di halaman game
function pageCode() {
  const S = window.Sistem, T = window.Tempur._test, D = window.AeternaData, st = S.state;
  const errors = [];
  // Simulasi sinkron ribuan laga menumpuk simpul audio yang tidak sempat dilepas: suara dimatikan di halaman uji.
  window.AudioFX = Object.assign({}, window.AudioFX, { playSFX() {}, playBGM() {}, playJingle() {}, stopJingle() {} });

  // RNG berbenih untuk mesin (crypto) dan untuk pemain (parry/QTE), terpisah.
  const xorshift = (seed) => { let x = (seed >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x; }; };
  const realRV = crypto.getRandomValues.bind(crypto);
  let engineGen = null;
  crypto.getRandomValues = function (a) {
    if (!engineGen) return realRV(a);
    for (let i = 0; i < a.length; i++) a[i] = engineGen();
    return a;
  };

  // Profil PE-10b. Selalu ada: Tebasan Pembelah, Tusukan Presisi (skill awal), Pengendali Jarak (kecuali F1).
  // M = tipe menengah, K = tipe kasual (level lebih rendah; Kg = juga gear lebih rendah: START = gear awal permainan), F = lantai biasa,
  // A = profil PE-10a (Lv 8) untuk uji ulang. a = MIGHT/AGI seimbang, b = MIGHT saja. Level companion: Sora - 1 di
  // lantai 5, Sora - 2 di lantai 9-10.
  const PROFILES = {
    "M-L5a": { lv: 7, might: 9, agi: 9, grade: "UNCOMMON", compLv: 6 },
    "M-L5b": { lv: 7, might: 18, agi: 0, grade: "UNCOMMON", compLv: 6 },
    "M-L10a": { lv: 11, might: 15, agi: 15, grade: "RARE", compLv: 9 },
    "K-L5a": { lv: 6, might: 8, agi: 7, grade: "UNCOMMON", compLv: 5 },
    "K-L5b": { lv: 6, might: 15, agi: 0, grade: "UNCOMMON", compLv: 5 },
    "K-L10a": { lv: 10, might: 14, agi: 13, grade: "RARE", compLv: 8 },
    "Kg-L5a": { lv: 6, might: 8, agi: 7, grade: "START", compLv: 5 },
    "Kg-L10a": { lv: 10, might: 14, agi: 13, grade: "UNCOMMON", compLv: 8 },
    "F1": { lv: 1, might: 0, agi: 0, grade: "START" },
    "F3": { lv: 4, might: 5, agi: 4, grade: "START" },
    "F7": { lv: 8, might: 11, agi: 10, grade: "UNCOMMON" },
    "F9": { lv: 10, might: 14, agi: 13, grade: "UNCOMMON", compLv: 8 },
    "A-L5a": { lv: 8, might: 11, agi: 10, grade: "UNCOMMON", compLv: 7 },
    "A-L5b": { lv: 8, might: 21, agi: 0, grade: "UNCOMMON", compLv: 7 },
    "D-L9": { lv: 9, might: 12, agi: 12, grade: "UNCOMMON", compLv: 7 },
    // PE-9b: level terukur saat tiba di obj_block_f9 (tests/pe9c_ukur.js): pemutar 7, kasual 9 (D-L9), menengah 10 (F9), penuntas 13.
    "B-L7": { lv: 7, might: 9, agi: 9, grade: "UNCOMMON", compLv: 5 },
    "B-L13": { lv: 13, might: 18, agi: 18, grade: "UNCOMMON", compLv: 11 }
  };
  const rep = (id, n) => Array(n).fill(id);
  // Urutan belajar; diambil sebanyak SP (= level). Lv 8 dan 11 sama dengan set PE-10a.
  const SORA_ORDER = ["sora_heavy", "sora_guardbreak", "sora_heavy", "sora_counter_mastery"].concat(rep("sora_razor_timing", 3), ["sora_thrust"], rep("sora_heavy", 3));
  const COMP = {
    toma: { weapon: "katana", alloc: { might: 2 / 3, agi: 1 / 3 },
      order: rep("toma_kesa", 4).concat(["toma_muscle", "toma_iai", "toma_muscle", "toma_muscle", "toma_sweep"]) },
    nata: { weapon: "sword", shield: true, alloc: { end: 1 / 2, might: 1 / 2 },
      order: rep("nata_bash", 4).concat(["nata_sturdy", "nata_twin", "nata_sturdy", "nata_sturdy", "nata_twin"]) },
    shiori: { weapon: "rapier", alloc: { agi: 2 / 3, ins: 1 / 3 },
      order: rep("shiori_feint", 5).concat(rep("shiori_keen", 3), ["shiori_flurry"]) },
    kensei: { weapon: "sword", shield: true, alloc: { might: 1 / 2, end: 1 / 2 },
      order: rep("kensei_slam", 4).concat(rep("kensei_plate", 3), ["kensei_slam", "kensei_slash"]) }
  };
  const RARE_UNIQUE = { weapon: "ue_wpn_bleed", offhand: "ue_wpn_bleed", armor: "ue_arm_immune1", acc: "ue_acc_lantern" };

  const fresh = JSON.stringify({ roster: st.roster, inventory: st.inventory, world: st.world, flags: st.flags });
  const restoreFresh = () => { Object.assign(st, JSON.parse(fresh)); };

  function forgeEquip(charId, grade, slot, subtype, tag) {
    const rnd = Math.random;
    try {
      st.world.coins = 999999;
      ["u", "e", "l"].forEach((k) => S.addMaterial(1, k, 50));
      const pool = D.UNIQUE_EFFECTS[slot === "armor" || slot === "acc" ? slot : "weapon"];
      const idx = pool.findIndex((u) => u.id === RARE_UNIQUE[slot]);
      Math.random = () => (idx + 0.5) / pool.length;
      const f = S.forgeGear({ grade, zone: 1, slot, subtype });
      Math.random = rnd;
      if (!f.ok) { errors.push(tag + " tempa " + slot + ": " + f.message); return; }
      const e = S.equipGear(charId, f.item.uid);
      if (!e.ok) errors.push(tag + " pakai " + slot + ": " + e.message);
      st.inventory.gearBag = [];
    } finally { Math.random = rnd; }
  }
  const must = (r, what) => { if (!r || !r.ok) errors.push(what + ": " + (r && r.message)); };

  const built = {};
  function buildProfile(pk) {
    if (built[pk]) return built[pk];
    const P = PROFILES[pk], grade = P.grade;
    restoreFresh();
    st.world.activeParty = ["sora"];
    const c = st.roster.sora;
    let guard = 0;
    while (c.lv < P.lv && guard++ < 50) S.addExp(S.expToNextLevel(c.lv) - c.exp + 1, false, 10);
    if (P.might) must(S.allocateStat("sora", "might", P.might), pk + " might");
    if (P.agi) must(S.allocateStat("sora", "agi", P.agi), pk + " agi");
    if (grade !== "START") [["weapon", "sword"], ["offhand", "shield"], ["armor", "armor"], ["acc", "acc"]].forEach((x) => forgeEquip("sora", grade, x[0], x[1], pk));
    SORA_ORDER.slice(0, P.lv).forEach((id) => must(S.learnOrUpgradeSkill("sora", id), pk + " " + id));
    // Companion dibangun sesudah Sora agar EXP Sora tidak membagi EXP cadangan.
    if (P.compLv) Object.keys(COMP).forEach((id) => {
      must(S.recruitCompanion(id), "rekrut " + id);
      const cc = st.roster[id], def = COMP[id], up = Math.max(0, P.compLv - cc.lv);
      cc.lv += up; cc.statPoints += 3 * up; cc.sp += up;
      const pts = cc.statPoints, keys = Object.keys(def.alloc);
      let left = pts;
      keys.forEach((k, i) => {
        const n = i === keys.length - 1 ? left : Math.round(pts * def.alloc[k]);
        left -= n;
        if (n > 0) must(S.allocateStat(id, k, n), id + " " + k);
      });
      def.order.slice(0, P.compLv).forEach((sid) => must(S.learnOrUpgradeSkill(id, sid), id + " " + sid));
      if (grade !== "START") [["weapon", def.weapon], ["armor", "armor"], ["acc", "acc"]].concat(def.shield ? [["offhand", "shield"]] : []).forEach((x) => forgeEquip(id, grade, x[0], x[1], pk + "/" + id));
    });
    const roster = JSON.parse(JSON.stringify(st.roster));
    Object.keys(roster).forEach((k) => { roster[k].hp = null; roster[k].fp = null; }); // mulai penuh
    restoreFresh();
    return (built[pk] = roster);
  }

  // ------------------------------------------------------------------ pemain
  const dmgEff = (def) => (def.effects || []).find((e) => e.tag === "DMG") || null;
  const hasBreak = (def) => (def.effects || []).some((e) => e.tag === "BREAK");
  const isSkill = (def) => !!def && def.kind !== "PASSIVE" && def.kind !== "STANCE" && typeof def.fpCost === "number" && Array.isArray(def.effects) && def.effects.length > 0;
  function estDmg(u, def, e) {
    const d = dmgEff(def);
    if (!d) return 0;
    let m = ((S.getSkillPower(def.id, u.skills[def.id] || 1) || {}).power || d.power || 1) * (d.hits || 1);
    const ty = d.dmgType || u.dmgType;
    if (e.weak.indexOf(ty) >= 0) m *= 1.25; else if (e.resist.indexOf(ty) >= 0) m *= 0.75;
    const sc = d.scale === "MIGHT_AGI" ? ((u.stats.agi || 0) > (u.stats.might || 0) ? "AGI" : "MIGHT") : d.scale;
    if (sc === "AGI") m *= 0.92 + (u.stats.agi || 0) * 0.01;
    if (sc === "END") m *= 0.85 + (u.stats.end || 0) * 0.015;
    return m * (1 + Math.min(85, d.ignoreDefPct || 0) / 200);
  }
  // Selama Break bisa dikurangi: skill ber-efek BREAK (kelemahan dulu, lalu damage terbesar). Selain itu damage terbesar.
  function chooseAction(u, e) {
    const weakOf = (id) => { const d = dmgEff(D.SKILLS[id]); return d && e.weak.indexOf(d.dmgType) >= 0 ? 1 : 0; };
    const byDmg = (a, b) => estDmg(u, D.SKILLS[b], e) - estDmg(u, D.SKILLS[a], e);
    const ids = Object.keys(u.skills || {}).filter((id) => {
      const def = D.SKILLS[id];
      return isSkill(def) && def.owner === u.id && !(u.cooldowns[id] > 0) && u.fp >= def.fpCost && (dmgEff(def) || hasBreak(def));
    });
    if (e.alive && !e.broken && e.maxBreak > 0 && !(T.isBreakImmune && T.isBreakImmune(e))) {
      const brk = ids.filter((id) => hasBreak(D.SKILLS[id])).sort((a, b) => weakOf(b) - weakOf(a) || byDmg(a, b));
      if (brk.length) return brk[0];
    }
    const dm = ids.filter((id) => dmgEff(D.SKILLS[id])).sort(byDmg);
    return dm.length && estDmg(u, D.SKILLS[dm[0]], e) > 1 ? dm[0] : null;
  }
  // Parry parryRate per ketukan (85% wajar, 70% kurang mahir), ditekan di dalam jendela lewat masukan asli.
  function playParry(rnd, parryRate) {
    const B = T.B, P = B.parry;
    let g = 0;
    if (!P.unparryable) {
      for (let i = 0; i < P.beats.length && B.parry === P; i++) {
        const b = P.beats[i];
        while (B.parry === P && P.elapsed < b.strikeAt - 40 && g++ < 20000) T.step(10, 10);
        if (B.parry === P && rnd() < parryRate) T.input();
      }
    }
    while (B.parry === P && g++ < 40000) T.step(10, 10);
  }

  // ------------------------------------------------------------------ satu laga
  // cond: { enemies: [isian musuh], profile, party: [companion], boss, sg, parry (0.85), focus: "LAST" = serang musuh
  // terakhir dulu, floorEnc: lantai (komposisi acak ENCOUNTER_WEIGHTS, dulu dipakai Danger Gauge), jimat: simulasi Jimat Gema Sunyi,
  // duel: encounter.duel ({ limitPct }); menang = lawan mencapai batas }
  // Bobot komposisi laga acak: disalin dari data_master.js sebelum dihapus di AR-4.
  const ENCOUNTER_WEIGHTS = [{ id: "LIGHT", weight: 0.45, composition: ["MOB", "MOB"] }, { id: "MIXED", weight: 0.35, composition: ["MOB", "MOB", "MOB_ALT"] }, { id: "HEAVY", weight: 0.2, composition: ["ELITE", "MOB"] }];
  const POOL = D.helpers.getZoneSpecies(1, "MOB");
  function floorEncounter(floor, rnd) {
    const pick = () => POOL[Math.floor(rnd() * POOL.length)], W = ENCOUNTER_WEIGHTS;
    let roll = rnd() * W.reduce((a, w) => a + w.weight, 0), w = W[W.length - 1];
    for (let i = 0; i < W.length; i++) { roll -= W[i].weight; if (roll < 0) { w = W[i]; break; } }
    let m1 = null;
    return { comp: w.id, enemies: w.composition.map((code) => {
      if (code === "ELITE") return { speciesId: pick(), level: floor + 1, tier: "ELITE" };
      if (!m1) m1 = pick();
      let id = m1;
      if (code === "MOB_ALT") while (id === m1) id = pick();
      return { speciesId: id, level: floor };
    }) };
  }
  // Jimat Gema Sunyi (hanya simulasi, belum ada di data): menggantikan aksesori Sora; SPD +12, RES +7, FP awal +2.
  const realDerived = S.getDerivedStats;
  function setJimat(on) {
    S.getDerivedStats = !on ? realDerived : function (id) {
      const d = realDerived.apply(S, arguments);
      return id === "sora" ? Object.assign(d, { spd: d.spd + 12, res: d.res + 7, startFpBonus: d.startFpBonus + 2 }) : d;
    };
  }
  function runOne(cond, seed) {
    const roster = buildProfile(cond.profile);
    restoreFresh();
    st.roster = JSON.parse(JSON.stringify(roster));
    st.world.activeParty = ["sora"].concat(cond.party || []);
    const g1 = xorshift(seed * 2654435761 + 97), rnd = () => g1() / 4294967296;
    const fe = cond.floorEnc ? floorEncounter(cond.floorEnc, rnd) : null, enemies = fe ? fe.enemies : cond.enemies;
    const floor = cond.floorEnc || enemies[0].level;
    st.world.floor = floor;
    if (cond.jimat) { st.roster.sora.equip.acc = null; setJimat(true); }
    engineGen = xorshift(seed);
    const enc = { devTest: true, zone: 1, floor, canFlee: false, isBoss: !!cond.boss, isDungeon: !!cond.boss,
      enemies: enemies.map((x) => Object.assign({}, x)), onPhaseGate: (ph, resume) => resume() };
    if (cond.duel) enc.duel = Object.assign({}, cond.duel);
    if (cond.sg) { enc.supportGauge = true; enc.assists = S.getAvailableAssists(); }
    const r = { comp: fe ? fe.comp : null, acts: 0, leadActs: 0, soraTurns: 0, compTurns: 0, brokenAt: [], recover: 0, single: {}, singleN: 0, single4: {}, single4N: 0, maxSame: 0, maxSameEven: 0 };
    let elapsed = 0, same = { id: null, n: 0 }, maxStreak = 0;
    const streak = {};
    try {
      Tempur.start(enc, () => {});
      T.manual(true);
      // Duel mengembalikan HP Sora saat selesai; dimatikan di sini agar sisa HP di akhir duel bisa diukur.
      if (cond.duel) T.B.duelVitals = null;
      const B = T.B, es = B.enemies, lead = es[0];
      const sora = B.allies.find((a) => a.id === "sora");
      Object.assign(r, { hp: lead.maxHp, maxBreak: lead.maxBreak, slots: lead.slots, armor: lead.armorPct || 0, soraMaxHp: sora.maxHp });
      const was = es.map(() => false);
      const noteBroken = () => es.forEach((e, i) => { if (e.broken && !was[i] && e === lead) r.brokenAt.push(elapsed); was[i] = e.broken; });
      let guard = 0;
      while (B.active && B.phase !== "ENDED" && guard++ < 2500) {
        const before = B.ctbTokens.map((t) => [t, t.av]);
        const brokenBefore = es.map((e) => e.broken);
        T.nextTurn();
        // Waktu maju = penurunan av token yang tidak bertindak.
        let dt = 0;
        before.forEach((x) => { if (x[1] - x[0].av > dt) dt = x[1] - x[0].av; });
        elapsed += dt;
        if (!B.active || B.phase === "ENDED") break;
        const u = B.activeUnit;
        if (u && u.side === "ENEMY") {
          if (brokenBefore[es.indexOf(u)] && !B.parry) { r.recover++; noteBroken(); continue; }
          if (!u.alive) continue; // tumbang oleh DoT
          r.acts++; if (u === lead) r.leadActs++;
          streak[u.uid] = (streak[u.uid] || 0) + 1;
          maxStreak = Math.max(maxStreak, streak[u.uid]);
          const P = B.parry;
          if (P) {
            if (P.mode === "SINGLE" && P.primary) {
              const id = P.primary.id;
              r.single[id] = (r.single[id] || 0) + 1; r.singleN++;
              if (B.allies.filter((a) => a.alive).length === 4) { r.single4[id] = (r.single4[id] || 0) + 1; r.single4N++; }
              same = same.id === id ? { id, n: same.n + 1 } : { id, n: 1 };
              if (B.allies.filter((a) => a.alive).length > 1) {
                r.maxSame = Math.max(r.maxSame, same.n);
                // Jurus bertargetRule (mis. LOWEST_HP) memang tanpa pengaman beruntun; batas 2 dicek pada jurus EVEN.
                if (!(P.move && P.move.targetRule)) r.maxSameEven = Math.max(r.maxSameEven, same.n);
              }
            }
            playParry(rnd, cond.parry || 0.85);
          }
        } else if (u && u.side === "ALLY" && B.phase === "PLAYER_INPUT") {
          Object.keys(streak).forEach((k) => { streak[k] = 0; });
          if (u.id === "sora") r.soraTurns++; else r.compTurns++;
          if (B.supportGaugeOn && B.supportGauge >= 100 && B.assists.length) {
            T.assist(B.assists[0]);
            if (!B.active || B.phase === "ENDED") break;
          }
          const e = (cond.focus === "LAST" ? es.slice().reverse() : es).find((x) => x.alive);
          if (!e) break;
          B.selectedEnemyUid = e.uid;
          const id = chooseAction(u, e);
          if (id) {
            const def = D.SKILLS[id];
            u.fp = Math.max(0, u.fp - def.fpCost);
            if (def.cd > 0) { u.cooldowns[id] = def.cd; u.cooldownsFresh[id] = true; }
            T.skillGraded(u.id, id, es.indexOf(e), rnd() < 0.5 ? "PERFECT" : "GOOD");
          } else T.basicAttack(u.id, es.indexOf(e));
        }
        noteBroken();
      }
      r.win = es.every((e) => !e.alive || e.duelLimitReached === true);
      r.elapsed = elapsed;
      r.maxStreak = maxStreak;
      r.soraHp = sora.alive ? sora.hp / sora.maxHp : 0;
      if (guard >= 2500) errors.push("laga tidak selesai: " + JSON.stringify(cond));
    } catch (err) {
      errors.push(JSON.stringify(enemies) + ": " + (err && err.stack || err));
      r.error = String(err);
    } finally {
      engineGen = null;
      if (cond.jimat) setJimat(false);
      try { Tempur.stop(); } catch (_) {}
      restoreFresh();
    }
    return r;
  }
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  // Isi profil untuk laporan: stat jadi, skill, dan gear Sora + stat companion.
  function describe(pk) {
    const roster = buildProfile(pk);
    restoreFresh();
    st.roster = JSON.parse(JSON.stringify(roster)); st.world.activeParty = ["sora"];
    const one = (id) => { const d = S.getDerivedStats(id), c = st.roster[id]; return { lv: c.lv, stats: c.stats, hp: d.maxHp, atk: d.atk, def: d.def, spd: d.spd, crit: d.crit, eva: d.eva, fp: d.maxFp, skills: c.skills, sisaSp: c.sp, sisaPoin: c.statPoints }; };
    const out = { sora: one("sora") };
    if (PROFILES[pk].compLv) Object.keys(COMP).forEach((id) => { out[id] = one(id); });
    out.grade = PROFILES[pk].grade;
    restoreFresh();
    return out;
  }
  window.__pe10a = {
    errors, buildProfile, describe,
    batch: (cond, runs) => { const h = hash(cond.tag), out = []; for (let i = 0; i < runs; i++) out.push(runOne(cond, (h + 1 + i * 7919) >>> 0)); return out; }
  };
}

async function openPool(n) {
  const srv = await startServer();
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const browser = await chromium.launch();
  const pages = [], consoleErrors = [];
  for (let i = 0; i < n; i++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
    page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) consoleErrors.push(m.text()); });
    await page.addInitScript(() => localStorage.setItem("aeterna_pwa_settings", JSON.stringify({ tutorial: false })));
    await page.goto(base + "index.html");
    await page.waitForFunction(() => window.Sistem && window.Tempur && window.AeternaData);
    await page.evaluate(() => { window.Sistem.newGame("STANDARD"); }); // tombolnya tersembunyi sejak RU-3
    await page.waitForFunction(() => window.Sistem.state && window.Sistem.state.world);
    await page.evaluate(pageCode);
    // OV='{"ENEMY_CLASS_MULTS.EXTRA_BOSS.atk":3.8}': menimpa angka di memori halaman uji untuk mencoba pilihan setelan.
    if (process.env.OV) await page.evaluate((ov) => Object.keys(ov).forEach((k) => {
      const ks = k.split("."), last = ks.pop(), o = ks.reduce((x, y) => x[y], window.AeternaData);
      o[last] = ov[k];
    }), JSON.parse(process.env.OV));
    pages.push(page);
  }
  const free = pages.slice(), queue = [];
  const pump = () => { while (free.length && queue.length) { const p = free.shift(), j = queue.shift(); p.evaluate(j.fn, j.arg).then((r) => { free.push(p); j.ok(r); pump(); }, (e) => { free.push(p); j.no(e); pump(); }); } };
  const run = (fn, arg) => new Promise((ok, no) => { queue.push({ fn, arg, ok, no }); pump(); });
  const setView = (w, h) => Promise.all(pages.map((p) => p.setViewportSize({ width: w, height: h })));
  return { run, setView, consoleErrors, errors: async () => [].concat(...await Promise.all(pages.map((p) => p.evaluate(() => window.__pe10a.errors)))).concat(consoleErrors),
    close: async () => { await browser.close(); srv.close(); } };
}

// ------------------------------------------------------------------ statistik
function q(arr, p) {
  if (!arr.length) return null;
  const s = arr.slice().sort((a, b) => a - b), i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
}
const r1 = (x) => (x === null || x === undefined || isNaN(x) ? null : Math.round(x * 10) / 10);
function summarize(res) {
  const ok = res.filter((r) => !r.error), n = Math.max(1, ok.length), w = ok.filter((r) => r.win);
  const single4 = {}; let s4 = 0;
  ok.forEach((r) => { Object.keys(r.single4).forEach((k) => { single4[k] = (single4[k] || 0) + r.single4[k]; }); s4 += r.single4N; });
  const fb = ok.filter((r) => r.brokenAt.length && r.elapsed > 0).map((r) => r.brokenAt[0] / r.elapsed * 100);
  return { n: ok.length, win: r1(w.length / n * 100), acts: q(ok.map((r) => r.acts), 0.5), actsP10: r1(q(ok.map((r) => r.acts), 0.1)), actsP90: r1(q(ok.map((r) => r.acts), 0.9)),
    sora: q(ok.map((r) => r.soraTurns), 0.5), fb: r1(q(fb, 0.5)), fbPct: r1(fb.length / n * 100), maxBroken: Math.max(...ok.map((r) => r.brokenAt.length)),
    maxStreak: Math.max(...ok.map((r) => r.maxStreak)), maxSame: Math.max(...ok.map((r) => r.maxSame)), maxSameEven: Math.max(...ok.map((r) => r.maxSameEven)),
    soraShare: s4 ? r1((single4.sora || 0) / s4 * 100) : null, single4N: s4, soraHp: r1(q(ok.map((r) => r.soraHp * 100), 0.5)),
    // Bahaya: sisa HP Sora (tumbang = 0; laga kalah ikut dihitung), laga kalah, Sora tumbang (termasuk saat party menang).
    hpP10: r1(q(ok.map((r) => r.soraHp * 100), 0.1)), hpLoss: r1(ok.reduce((a, r) => a + 1 - r.soraHp, 0) / n * 100),
    lose: r1((n - w.length) / n * 100), loseN: n - w.length, ko: r1(ok.filter((r) => r.soraHp <= 0).length / n * 100), leadActs: q(ok.map((r) => r.leadActs), 0.5),
    hp: ok[0].hp, brk: ok[0].maxBreak, slots: ok[0].slots, armor: ok[0].armor };
}

// ------------------------------------------------------------------ kelompok ukur
const ALL = ["toma", "nata", "shiori", "kensei"];
const combos = (k) => { const out = []; const rec = (s, c) => { if (c.length === k) { out.push(c); return; } for (let i = s; i < ALL.length; i++) rec(i + 1, c.concat(ALL[i])); }; rec(0, []); return out; };
const mini = (sp, level, extra) => [Object.assign({ speciesId: sp, tier: "MINI_BOSS", level }, extra)];
const FOES = {
  sentinel5: { label: "Penjaga Batu Lonceng Lv5", enemies: mini("mon_z1_sentinel", 5) },
  gate10: { label: "Penjaga Batu Lonceng Lv10", enemies: mini("mon_z1_sentinel", 10) },
  chief5: { label: "Kepala Penjarah Lv5", enemies: mini("mon_z1_raider_chief", 5) },
  chief9: { label: "Kepala Penjarah Lv9", enemies: mini("mon_z1_raider_chief", 9) },
  sentinel9: { label: "Penjaga Batu Lonceng Lv9", enemies: mini("mon_z1_sentinel", 9) },
  // Isian objek yang akan dipasang di peta (PE-9b): Break dasar 5 untuk mini bos Lv9-10.
  gate10_b5: { label: "Penjaga Batu Lonceng Lv10, isian Break 5", enemies: mini("mon_z1_sentinel", 10, { breakGauge: 5 }) },
  chief9_b5: { label: "Kepala Penjarah Lv9, isian Break 5", enemies: mini("mon_z1_raider_chief", 9, { breakGauge: 5 }) },
  sentinel9_b5: { label: "Penjaga Batu Lonceng Lv9, isian Break 5", enemies: mini("mon_z1_sentinel", 9, { breakGauge: 5 }) },
  eboss_l5: { label: "eboss_l5", enemies: [{ bossId: "eboss_l5", level: 5 }], boss: true },
  boss_l10: { label: "boss_l10", enemies: [{ bossId: "boss_l10", level: 10 }], boss: true, sg: true },
  duel_masaru: { label: "duel_masaru Lv10 (batas 40%)", enemies: [{ duelistId: "duel_masaru", level: 10 }], duel: { limitPct: 40 } }
};
// PE-10b. Penjaga pintu Dungeon L5 (peta belum ada) dan halangan lantai 9 (Break dasar 4 dan 5).
// Laga Lantai 9 datang dari naskah: diukur dengan regu setParty adegannya (Sora + Toma), Kepala hpMult 1 (P0 10.14).
Object.assign(FOES, {
  pintu_l5: { label: "Penjaga pintu Dungeon L5 (Lv6, Break 4)", enemies: mini("mon_z1_sentinel", 6, { breakGauge: 4 }) },
  block_f9_b4: { label: "obj_block_f9 (Break 4)", enemies: mini("mon_z1_raider_chief", 9, { breakGauge: 4, hpMult: 1 }).concat([{ speciesId: "mon_z1_raider", level: 8 }, { speciesId: "mon_z1_raider", level: 8 }]), party: ["toma"] },
  block_f9_b5: { label: "obj_block_f9 (Break 5)", enemies: mini("mon_z1_raider_chief", 9, { breakGauge: 5, hpMult: 1 }).concat([{ speciesId: "mon_z1_raider", level: 8 }, { speciesId: "mon_z1_raider", level: 8 }]), party: ["toma"] }
});
["block_f9_b4", "block_f9_b5"].forEach((k) => { FOES[k + "_mob"] = Object.assign({}, FOES[k], { label: FOES[k].label + ", anak buah dulu", focus: "LAST" }); });
[1, 3, 5, 7, 9].forEach((f) => { FOES["lantai" + f] = { label: "Pertemuan acak lantai " + f, enemies: [], floorEnc: f }; });
["wolf", "raider", "slime", "sentinel"].forEach((sp) => [5, 10].forEach((lv) => {
  FOES[sp + "_mob" + lv] = { label: sp + " MOB Lv" + lv, enemies: [{ speciesId: "mon_z1_" + sp, level: lv }] };
  FOES[sp + "_elite" + lv] = { label: sp + " ELITE Lv" + lv, enemies: [{ speciesId: "mon_z1_" + sp, tier: "ELITE", level: lv }] };
}));
[5, 10].forEach((lv) => {
  FOES["kawanan" + lv] = { label: "2 serigala + 1 penjarah Lv" + lv, enemies: [{ speciesId: "mon_z1_wolf", level: lv }, { speciesId: "mon_z1_wolf", level: lv }, { speciesId: "mon_z1_raider", level: lv }] };
});

const group = (foe, profile, size) => ({ key: foe + "|" + profile + "|" + size, foe, profile, size });
const bySize = (foe, profiles, sizes) => [].concat(...profiles.map((p) => sizes.map((s) => group(foe, p, s))));
const L5 = ["M-L5a", "M-L5b"], L10 = ["M-L10a"], F9 = ["F9"], R = [2, 3, 4];
const GROUPS = {
  mini: [].concat(bySize("pintu_l5", L5, R), bySize("gate10_b5", L10, R), bySize("chief5", L5, [1]), bySize("chief9", F9, [1]), bySize("chief9_b5", F9, [1]), bySize("sentinel9_b5", F9, [1])),
  eboss: bySize("eboss_l5", L5, R),
  labirin: bySize("boss_l10", L10, R),
  duel: bySize("duel_masaru", ["D-L9"], [1]),
  kasual: [].concat(bySize("eboss_l5", ["K-L5a", "K-L5b", "Kg-L5a"], R), bySize("boss_l10", ["K-L10a", "Kg-L10a"], R)),
  mob: Object.keys(FOES).filter((k) => /_mob\d|_elite|kawanan/.test(k)).map((k) => group(k, /10$/.test(k) ? "M-L10a" : "M-L5a", 1)),
  lantai: [["lantai1", "F1"], ["lantai3", "F3"], ["lantai5", "M-L5a"], ["lantai7", "F7"], ["lantai9", "F9"]].map((x) => group(x[0], x[1], 1)),
  // Uji ulang butir D: sisa PE-10a dengan profil PE-10a (Lv 8), dan halangan lantai 9.
  sisa: [].concat(bySize("chief5", ["A-L5a", "A-L5b"], [1]), bySize("chief9", ["A-L5a"], [1]), bySize("chief9_b5", ["A-L5a"], [1]), bySize("sentinel5", ["A-L5b", "M-L5b"], [3])),
  blok: ["block_f9_b4", "block_f9_b4_mob", "block_f9_b5", "block_f9_b5_mob"].map((k) => group(k, "F9", 2)),
  blok9: ["block_f9_b5", "block_f9_b5_mob"].flatMap((k) => ["B-L7", "D-L9", "F9", "B-L13"].map((p) => group(k, p, 2)))
};

// Sasaran kartu PE-10a: [aksi min, aksi maks]; regu 2 minimal 75% batas bawah; Kepala Penjarah Lv5 solo hanya dilaporkan
// terpisah oleh simulasi, di sini ikut sasaran mini bos solo.
function targetOf(foe, size) {
  if (foe === "eboss_l5") return size === 2 ? [9 * 0.75, Infinity] : [9, 12];
  if (foe === "boss_l10") return size === 2 ? [16 * 0.75, Infinity] : [16, 20];
  return size === 1 ? [6, 9] : size === 2 ? [8 * 0.75, Infinity] : [8, 11];
}

// opts: { parry, jimat }
async function measure(pool, groups, runs, opts) {
  const out = {};
  await Promise.all(groups.map(async (g) => {
    const F = FOES[g.foe], parties = F.party ? [F.party] : g.size === 1 ? [[]] : combos(g.size - 1);
    const parts = await Promise.all(parties.map((party) => pool.run((a) => window.__pe10a.batch(a.cond, a.runs),
      { cond: Object.assign({ tag: g.key + "|" + party.join("+"), enemies: F.enemies, boss: F.boss, sg: F.sg, focus: F.focus, floorEnc: F.floorEnc, duel: F.duel, profile: g.profile, party }, opts || {}), runs })));
    const all = [].concat(...parts);
    out[g.key] = Object.assign({ label: F.label, foe: g.foe, profile: g.profile, size: g.size }, summarize(all));
    out[g.key].perParty = parts.map((p, i) => ({ party: parties[i].join("+") || "solo", lose: r1(p.filter((r) => !r.win).length / p.length * 100), hp: r1(q(p.map((r) => r.soraHp * 100), 0.5)) }));
    if (F.floorEnc) out[g.key].perComp = ["LIGHT", "MIXED", "HEAVY"].map((c) => Object.assign({ comp: c }, summarize(all.filter((r) => r.comp === c))));
  }));
  return out;
}
const line = (s) => s.label.padEnd(42) + s.profile.padEnd(7) + " regu " + s.size + " | aksi " + s.acts + " (" + s.actsP10 + "-" + s.actsP90 + ") | Sora " + s.sora + " | Broken1 " + s.fb + "% (" + s.fbPct + "% laga) maks " + s.maxBroken +
  " | beruntun " + s.maxStreak + " | SINGLE sama " + s.maxSame + (s.soraShare !== null ? ", Sora " + s.soraShare + "% dari " + s.single4N : "") + " | menang " + s.win + "% (kalah " + s.lose + "%, Sora tumbang " + s.ko + "%) HP Sora " + s.soraHp + "% p10 " + s.hpP10 + "% rata hilang " + s.hpLoss + "% | HP " + s.hp + " Break " + s.brk + " slot " + s.slots + " zirah " + s.armor;

module.exports = { openPool, measure, summarize, targetOf, GROUPS, FOES, line };

if (require.main === module) {
  (async () => {
    const runs = Number(process.argv[2]) || 40, names = (process.argv[3] || Object.keys(GROUPS).join(",")).split(",");
    const opts = { parry: Number(process.env.PARRY) || 0.85, jimat: process.env.JIMAT === "1" };
    const pool = await openPool(Number(process.env.PE10A_PAGES) || 3);
    const all = {};
    for (const nm of names) {
      const r = await measure(pool, GROUPS[nm], runs, opts);
      GROUPS[nm].forEach((g) => console.log(line(r[g.key])));
      Object.assign(all, r);
    }
    const err = await pool.errors();
    console.log("galat " + err.length, err.slice(0, 5));
    const i = process.argv.indexOf("--simpan");
    if (i > 0) fs.writeFileSync(process.argv[i + 1], JSON.stringify({ runs, hasil: all }, null, 1) + "\n");
    await pool.close();
  })().catch((e) => { console.error(e); process.exit(1); });
}
