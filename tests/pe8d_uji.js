/* Uji otomatis PE-8d: satu sumber stat (P0 v3.9).
 *  1. getDerivedStats: snapshot SEBELUM (main b01f39a) sama persis untuk semua karakter, Lv 1/5/10,
 *     tangan kiri, tiap pasif tiap Lv, semua pasif, efek unik gear (tests/pe8d_snapshot_sebelum.json)
 *  2. Aura PARTY_AURA tidak dihitung getDerivedStats (hanya Tempur)
 *  3. Unit tempur: stat dasar = getDerivedStats apa adanya (+ Solo Tempo untuk SPD)
 *  4. Tiap pasif stat terhitung tepat sekali (termasuk Saraf Baja, Lengan Pandai Besi, Tas Triage)
 *  5. Pasif gear terhitung tepat sekali (SPD, Riposte, ignoreDef, Parry Window)
 *  6. Aura party di tempur terhitung sekali; pasif bersyarat (ON_LOW_HP_n) tetap di tempur
 *  7. Nilai pasif mengikuti data SKILLS (satu sumber angka)
 *  8. SPD musuh: snapshot SEBELUM sama persis (spesies, elite, mini bos, bos, extra bos, duelist, Lv 1/5/10)
 *  9. SPD musuh: urutan sumber (encounter > data bos/duelist > tabel tingkat), data dibaca, tanpa angka di kode
 * 10. Ukur sekali jalan: serangan boss_l10 dan eboss_l5 sebelum Broken pertama (dilaporkan, tidak disetel)
 * 11. Konsol dan 404
 * Jalankan dari akar repo:  node tests/pe8d_uji.js
 * Butuh Playwright + Chromium. Data uji hanya di memori halaman (dikembalikan); data resmi tidak diubah.
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const SNAP = JSON.parse(fs.readFileSync(path.join(__dirname, "pe8d_snapshot_sebelum.json"), "utf8"));
// AR-4: stressGainMult (kolom terakhir snapshot) sudah dihapus dari game; kolom lain tetap dibandingkan persis.
if (SNAP.fields.pop() !== "stressGainMult") throw new Error("kolom terakhir snapshot bukan stressGainMult");
Object.keys(SNAP.derived).forEach((k) => { SNAP.derived[k] = SNAP.derived[k].split(" ").slice(0, SNAP.fields.length).join(" "); });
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

  const tempurSrc = fs.readFileSync(path.join(ROOT, "js", "tempur.js"), "utf8");
  const sistemSrc = fs.readFileSync(path.join(ROOT, "js", "sistem.js"), "utf8");

  // Pembantu di halaman: susunan roster dari kunci snapshot, gear uji, mulai tempur uji (devTest).
  await page.evaluate(() => {
    const D = AeternaData, st = Sistem.state;
    const savedRoster = JSON.parse(JSON.stringify(st.roster));
    const savedParty = st.world.activeParty.slice();
    const alwaysOn = (d) => d && d.kind !== "ACTIVE" && d.kind !== "ULTIMATE" && typeof d.fpCost !== "number";
    const gear = (slot, ue) => ({ uid: "t_" + slot + "_" + ue, baseId: "t_" + slot, slot: slot,
      subtype: slot === "acc" ? "acc" : slot === "armor" ? "armor" : "sword", zone: 1, grade: "COMMON", reinforce: 0, uniqueEffect: ue });
    window.__d = {
      reset() { st.roster = JSON.parse(JSON.stringify(savedRoster)); st.world.activeParty = savedParty.slice(); },
      ownSkills(cid) { return Object.keys(D.SKILLS).filter((k) => alwaysOn(D.SKILLS[k]) && D.SKILLS[k].owner === cid); },
      maxAll(cid) { const sk = {}; this.ownSkills(cid).forEach((sid) => { sk[sid] = D.SKILLS[sid].maxLv || 3; }); return sk; },
      gear: gear,
      slotOfUe(ue) { return Object.keys(D.UNIQUE_EFFECTS).find((s) => D.UNIQUE_EFFECTS[s].some((u) => u.id === ue)); },
      // Kunci snapshot: cid|lvN|HAND|none / sid@lv / ALL, atau cid|gear|ueId
      setupKey(key) {
        this.reset();
        const p = key.split("|"), cid = p[0], c = st.roster[cid];
        if (p[1] === "gear") {
          const slot = this.slotOfUe(p[2]);
          c.equip = Object.assign({}, c.equip, { [slot]: gear(slot, p[2]) });
          return cid;
        }
        c.lv = Number(p[1].slice(2)); c.leftHand = p[2];
        if (p[3] === "none") c.skills = {};
        else if (p[3] === "ALL") c.skills = this.maxAll(cid);
        else { const q = p[3].split("@"); c.skills = { [q[0]]: Number(q[1]) }; }
        return cid;
      },
      recruit(ids) { ids.forEach((m) => { st.roster[m].recruited = true; st.roster[m].alive = true; }); },
      battle(party, enemies, extra) {
        st.world.activeParty = party.slice();
        Tempur.start(Object.assign({ devTest: true, canFlee: true, zone: 1, floor: 1,
          enemies: enemies || [{ archetypeId: "arch_beast", level: 3 }] }, extra || {}), () => {});
        Tempur._test.manual(true);
        return Tempur._test.B;
      },
      unit(id) { return Tempur._test.B.allies.find((a) => a.id === id); },
      stop() { Tempur.stop(); }
    };
  });

  // ---------------------------------------------------------------- 1. Snapshot getDerivedStats
  console.log("1. getDerivedStats: snapshot sebelum PE-8d (tanpa aura party)");
  const snapD = await page.evaluate((snap) => {
    const bad = [];
    let shield = 0, keen = 0;
    const keys = Object.keys(snap.derived);
    keys.forEach((k) => {
      const cid = __d.setupKey(k);
      const d = Sistem.getDerivedStats(cid);
      const now = snap.fields.map((f) => d[f]).join(" ");
      // PE-10a: Gaya Perisai mendapat RES +6 per Lv (hanya tangan kiri SHIELD); selain itu harus sama persis dengan snapshot.
      const p = k.split("|"), lv = p[2] !== "SHIELD" || cid !== "sora" ? 0 : p[3] === "ALL" ? AeternaData.SKILLS.sora_style_shield.maxLv || 3 : /^sora_style_shield@/.test(p[3]) ? Number(p[3].split("@")[1]) : 0;
      const exp = snap.derived[k].split(" ");
      if (lv) { const i = snap.fields.indexOf("res"); exp[i] = String(Math.round((Number(exp[i]) + 6 * lv) * 100) / 100); shield++; }
      // Perbaikan 1A (D145): Insight dari Analis Celah (+2 per Lv) tidak lagi memberi CRIT x0,7, tetapi kelipatan 10 Insight memberi +5.
      const kl = cid !== "shiori" ? 0 : p[3] === "ALL" ? AeternaData.SKILLS.shiori_keen.maxLv || 3 : /^shiori_keen@/.test(p[3]) ? Number(p[3].split("@")[1]) : 0;
      if (kl) { const i = snap.fields.indexOf("crit"); exp[i] = String(Math.round((Number(exp[i]) - 1.4 * kl + 5 * Math.floor(Number(exp[snap.fields.indexOf("ins")]) / 10)) * 100) / 100); keen++; }
      if (now !== exp.join(" ")) bad.push({ k, before: exp.join(" "), now });
    });
    __d.reset();
    return { n: keys.length, bad: bad.slice(0, 8), nBad: bad.length, shield, keen };
  }, { derived: SNAP.derived, fields: SNAP.fields });
  check("Semua " + snapD.n + " susunan (9 karakter, Lv 1/5/10, tangan kiri, tiap pasif tiap Lv, semua pasif, 14 efek unik gear) sama persis (PE-10a: Gaya Perisai RES +6/Lv, " + snapD.shield + " susunan; Perbaikan 1A: CRIT Analis Celah, " + snapD.keen + " susunan)",
    snapD.n > 600 && snapD.nBad === 0 && snapD.shield > 0, snapD);

  // ---------------------------------------------------------------- 2. Aura tidak di getDerivedStats
  console.log("2. Aura PARTY_AURA hanya di Tempur");
  const aura = await page.evaluate((partyBefore) => {
    const st = Sistem.state;
    const PARTIES = [["sora", "shiori", "kensei", "kite"], ["sora", "bento", "kensei", "toma"], ["sora", "shiori"], ["sora"]];
    const out = { same: [], diffs: [], before: {} };
    PARTIES.forEach((pt, pi) => pt.forEach((cid) => {
      // Dengan aura (semua pasif maks)
      __d.reset();
      st.world.activeParty = pt.slice();
      __d.recruit(pt);
      pt.forEach((m) => { st.roster[m].skills = __d.maxAll(m); });
      const withAura = Sistem.getDerivedStats(cid);
      // Tanpa skill aura di anggota lain (skill sendiri tetap)
      pt.forEach((m) => { if (m !== cid) { delete st.roster[m].skills.shiori_u_peek; delete st.roster[m].skills.kensei_u_aura; } });
      const own = st.roster[cid].skills;
      const ownAura = { peek: own.shiori_u_peek, aura: own.kensei_u_aura };
      delete own.shiori_u_peek; delete own.kensei_u_aura;
      const noAura = Sistem.getDerivedStats(cid);
      const k = "party" + pi + "|" + cid;
      const a = [withAura.atk, withAura.def, withAura.eva].join(" "), b = [noAura.atk, noAura.def, noAura.eva].join(" ");
      if (a === b) out.same.push(k); else out.diffs.push({ k, a, b, ownAura });
      out.before[k] = { before: partyBefore[k], now: a };
    }));
    __d.reset();
    return out;
  }, SNAP.partyAura);
  check("getDerivedStats sama dengan atau tanpa Intip Jalur / Disiplin Formasi di party (11 susunan)",
    aura.same.length === 11 && aura.diffs.length === 0, aura.diffs);
  check("Snapshot sebelum memang memuat aura (party0|sora: ATK/DEF/EVA lebih besar dari sekarang)",
    aura.before["party0|sora"].before !== aura.before["party0|sora"].now, aura.before["party0|sora"]);
  check("sistem.js: getDerivedStats tanpa shiori_u_peek / kensei_u_aura (aura stat)", !/shiori_u_peek|kensei_u_aura/.test(sistemSrc));

  // ---------------------------------------------------------------- 3. Unit tempur = getDerivedStats
  console.log("3. Unit tempur memakai getDerivedStats apa adanya");
  const unit = await page.evaluate(() => {
    const st = Sistem.state, T = Tempur._test;
    const out = { mism: [], n: 0 };
    const PARTIES = [["sora", "shiori", "kensei", "kite"], ["sora", "bento", "kensei", "toma"], ["sora", "nata", "aoi", "akane"], ["sora"]];
    PARTIES.forEach((pt) => ["FREE_HAND", "SHIELD", "DUAL"].forEach((hand) => {
      __d.reset();
      __d.recruit(pt);
      pt.forEach((m) => { st.roster[m].skills = __d.maxAll(m); });
      st.roster.sora.leftHand = hand;
      st.world.activeParty = pt.slice();
      const ds = {};
      pt.forEach((m) => { ds[m] = Sistem.getDerivedStats(m); });
      const B = __d.battle(pt);
      const solo = B.isSolo ? T.getSoloTempoSpdPct() : 0;
      if (pt.indexOf("bento") >= 0 && hand === "FREE_HAND") out.ration = { d: ds.sora.maxHp, u: B.allies[0].maxHp, pct: ds.sora.preBattleRationPct };
      B.allies.forEach((a) => {
        const d = ds[a.id];
        out.n++;
        // Ransum Hangat (FIELD_MOD preBattleRation) = pengubah awal tempur atas maxHp, sekali (Sistem hanya
        // melaporkan preBattleRationPct, tidak memasukkannya ke maxHp).
        const exp = { maxHp: Math.round(Math.round(d.maxHp) * (1 + (d.preBattleRationPct || 0) / 100)), atk: Math.round(d.atk), def: Math.round(d.def), spd: Math.round(d.spd * (1 + solo / 100)), crit: d.crit, eva: d.eva, res: d.res };
        const got = { maxHp: a.maxHp, atk: a.baseAtk, def: a.baseDef, spd: a.baseSpd, crit: a.baseCrit, eva: a.baseEva, res: a.baseRes };
        if (JSON.stringify(exp) !== JSON.stringify(got)) out.mism.push({ id: a.id, hand, exp, got });
      });
      __d.stop();
    }));
    // Solo Tempo tetap: SPD Sora solo = round(d.spd x (1 + spdPct/100))
    __d.reset();
    st.roster.sora.skills = { sora_style_free: 2 }; st.roster.sora.leftHand = "FREE_HAND";
    st.world.activeParty = ["sora"];
    const dS = Sistem.getDerivedStats("sora");
    const B = __d.battle(["sora"]);
    out.solo = { spd: B.allies[0].baseSpd, d: dS.spd, pct: T.getSoloTempoSpdPct(), isSolo: B.isSolo };
    __d.stop();
    __d.reset();
    return out;
  });
  check("Semua unit party (" + unit.n + " unit, 4 susunan x 3 tangan kiri, semua pasif maks): maxHp/ATK/DEF/SPD/CRIT/EVA/RES = getDerivedStats",
    unit.n >= 30 && unit.mism.length === 0, unit.mism.slice(0, 4));
  check("Ransum Hangat Lv3 dipakai sekali di awal tempur (party Bento: maxHp x 1,20)", unit.ration && unit.ration.u === Math.round(unit.ration.d * 1.2), unit.ration);
  check("Solo Tempo tetap pengubah tempur: SPD = round(d.spd x 1,15)", unit.solo.isSolo && unit.solo.pct === 15 &&
    unit.solo.spd === Math.round(unit.solo.d * 1.15), unit.solo);
  check("tempur.js: buildPartyUnit tanpa hitungan pasif stat (passiveAtkPct/DefPct/SpdFlat/CritFlat/EvaFlat/ResFlat)",
    !/passiveAtkPct|passiveDefPct|passiveSpdFlat|passiveCritFlat|passiveEvaFlat|passiveResFlat/.test(tempurSrc));

  // ---------------------------------------------------------------- 4. Tiap pasif stat tepat sekali
  console.log("4. Tiap pasif stat terhitung tepat sekali (Sistem + Tempur)");
  const once = await page.evaluate(() => {
    const st = Sistem.state, D = AeternaData;
    const out = {};
    // Satu karakter, satu skill: selisih stat (dengan - tanpa) di Sistem dan di unit tempur.
    const delta = (cid, sk, hand, party) => {
      party = party || ["sora", cid].filter((x, i, a) => a.indexOf(x) === i);
      const run = (skills) => {
        __d.reset();
        __d.recruit(party);
        party.forEach((m) => { st.roster[m].skills = {}; });
        st.roster[cid].skills = skills;
        if (hand) st.roster[cid].leftHand = hand;
        st.world.activeParty = party.slice();
        const d = Sistem.getDerivedStats(cid);
        __d.battle(party);
        const u = __d.unit(cid);
        const r = { d, u: { maxHp: u.maxHp, atk: u.baseAtk, def: u.baseDef, spd: u.baseSpd, crit: u.baseCrit, eva: u.baseEva, res: u.baseRes },
          passives: Object.assign({}, u.passives), stimLeft: u.stimLeft };
        __d.stop();
        return r;
      };
      return { off: run({}), on: run(sk) };
    };
    // Gaya Free-Hand Lv2 (SPD +4/Lv): +8, sekali
    out.free = delta("sora", { sora_style_free: 2 }, "FREE_HAND", ["sora", "toma"]);
    // Gaya Perisai Lv3 (DEF +6%/Lv)
    out.shield = delta("sora", { sora_style_shield: 3 }, "SHIELD", ["sora", "toma"]);
    // Mata Penjelajah Lv2 (CRIT +2/Lv)
    out.lantern = delta("sora", { sora_lantern: 2 }, "FREE_HAND", ["sora", "toma"]);
    // Saraf Baja (sora_iron_nerve) Lv3: RES +10/Lv, DoT -20%/Lv
    out.nerve = delta("sora", { sora_iron_nerve: 3 }, "FREE_HAND", ["sora", "toma"]);
    // Lengan Pandai Besi (akane_arm) Lv2: ATK +5%/Lv, BLUNT +6%/Lv
    out.arm = delta("akane", { akane_arm: 2 });
    // Tas Triage Khusus (aoi_u_kit) Lv2: kuota stimulan 4, Heal +12%/Lv
    out.kit = delta("aoi", { aoi_u_kit: 2 });
    // Kaki Sunyi Lv3 (SPD +5/Lv, EVA +4/Lv), Tempaan Murni Lv1 (ATK +6%, maxHp +5%), Analis Celah Lv2 (CRIT +4/Lv, INS +2/Lv)
    out.kite = delta("kite", { kite_scout: 3 });
    out.toma = delta("toma", { toma_muscle: 1 });
    out.shiori = delta("shiori", { shiori_keen: 2 });
    out.data = {
      free: D.SKILLS.sora_style_free.effects[1].spdPerLv, shield: D.SKILLS.sora_style_shield.effects[0].defPctPerLv,
      lantern: D.SKILLS.sora_lantern.effects[1].critPctPerLv, nerve: D.SKILLS.sora_iron_nerve.effects[0],
      arm: D.SKILLS.akane_arm.effects[0], kit: D.SKILLS.aoi_u_kit.effects[0], kite: D.SKILLS.kite_scout.effects[0],
      toma: D.SKILLS.toma_muscle.effects[0], shiori: D.SKILLS.shiori_keen.effects[0]
    };
    __d.reset();
    return out;
  });
  const dd = (o, k) => o.on.d[k] - o.off.d[k];
  const du = (o, k) => o.on.u[k] - o.off.u[k];
  const pct = (o, k, p) => o.on.d[k] === Math.max(1, Math.round(o.off.d[k] * (1 + p / 100))) || Math.abs(o.on.d[k] - o.off.d[k] * (1 + p / 100)) <= 1;
  check("Gaya Free-Hand Lv2: SPD +8 di Sistem, unit tempur juga +8 (dulu +16)", dd(once.free, "spd") === 2 * once.data.free && du(once.free, "spd") === 2 * once.data.free, [dd(once.free, "spd"), du(once.free, "spd")]);
  check("Gaya Perisai Lv3: DEF +18% sekali (unit = Sistem)", pct(once.shield, "def", 18) && once.shield.on.u.def === once.shield.on.d.def, [once.shield.off.d.def, once.shield.on.d.def, once.shield.on.u.def]);
  check("Mata Penjelajah Lv2: CRIT +4 sekali", dd(once.lantern, "crit") === 4 && du(once.lantern, "crit") === 4, [dd(once.lantern, "crit"), du(once.lantern, "crit")]);
  check("Saraf Baja Lv3: RES +30 sekali; DoT -60% sekali (passives.dotReducePct 60, dotDmgMult Sistem 0,4)",
    Math.abs(dd(once.nerve, "res") - 30) < 1e-9 && Math.abs(du(once.nerve, "res") - 30) < 1e-9 && once.nerve.on.passives.dotReducePct === 60 && Math.abs(once.nerve.on.d.dotDmgMult - 0.4) < 1e-9,
    { d: dd(once.nerve, "res"), u: du(once.nerve, "res"), p: once.nerve.on.passives, m: once.nerve.on.d.dotDmgMult });
  check("Lengan Pandai Besi Lv2: ATK +10% sekali (unit = Sistem), BLUNT +12 sekali",
    pct(once.arm, "atk", 10) && once.arm.on.u.atk === once.arm.on.d.atk && once.arm.on.passives.bluntDmgPct === 12 && once.arm.on.d.bluntDmgBonusPct === 12,
    { off: once.arm.off.d.atk, on: once.arm.on.d.atk, u: once.arm.on.u.atk, p: once.arm.on.passives.bluntDmgPct });
  check("Tas Triage Khusus Lv2: kuota stimulan 4 dan Heal +24% di tempur (sekali); stat tidak berubah",
    once.kit.on.stimLeft === 4 && once.kit.on.passives.healEffPct === 24 && JSON.stringify(once.kit.on.u) === JSON.stringify(once.kit.off.u), once.kit.on);
  check("Kaki Sunyi Lv3: SPD +15 dan EVA +12 sekali", dd(once.kite, "spd") === 15 && du(once.kite, "spd") === 15 && Math.abs(du(once.kite, "eva") - 12) < 1e-9,
    [dd(once.kite, "spd"), du(once.kite, "spd"), du(once.kite, "eva")]);
  check("Tempaan Murni Lv1: ATK +6% dan maxHp +5% sekali (unit = Sistem)", pct(once.toma, "atk", 6) && pct(once.toma, "maxHp", 5) &&
    once.toma.on.u.atk === once.toma.on.d.atk && once.toma.on.u.maxHp === once.toma.on.d.maxHp, { off: once.toma.off.d, on: once.toma.on.u });
  check("Analis Celah Lv2: CRIT +8 dan Insight +4 (Insight 7 -> 11 = +5 CRIT kelipatan 10, Perbaikan 1A) sekali",
    Math.abs(dd(once.shiori, "crit") - (8 + 5)) < 0.051 && Math.abs(du(once.shiori, "crit") - dd(once.shiori, "crit")) < 1e-9 && dd(once.shiori, "ins") === 4,
    [dd(once.shiori, "crit"), du(once.shiori, "crit"), dd(once.shiori, "ins")]);

  // ---------------------------------------------------------------- 5. Pasif gear tepat sekali
  console.log("5. Pasif gear terhitung tepat sekali");
  const gr = await page.evaluate(() => {
    const st = Sistem.state;
    const run = (ue, skills) => {
      __d.reset();
      const c = st.roster.sora;
      c.skills = skills || {}; c.leftHand = "FREE_HAND";
      if (ue) { const slot = __d.slotOfUe(ue); c.equip = Object.assign({}, c.equip, { [slot]: __d.gear(slot, ue) }); }
      st.world.activeParty = ["sora", "toma"]; __d.recruit(["toma"]);
      const d = Sistem.getDerivedStats("sora");
      __d.battle(["sora", "toma"]);
      const u = __d.unit("sora");
      const r = { dSpd: d.spd, uSpd: u.baseSpd, dCrit: d.crit, uCrit: u.baseCrit, rip: u.passives.ripostePct, ign: u.passives.ignoreDef, win: u.passives.windowMs, gearWin: u.gearParryWindow };
      __d.stop();
      return r;
    };
    const plainAcc = run(null);
    // Pembanding SPD: aksesori yang sama tanpa efek unik
    __d.reset();
    const out = { plain: plainAcc, spd: run("ue_acc_spd"), crit: run("ue_wpn_crit"), rip: run("ue_wpn_riposte"), ign: run("ue_wpn_ignoredef"), par: run("ue_acc_parry"),
      ripSkill: run("ue_wpn_riposte", { sora_counter_mastery: 1, sora_style_free: 1 }), ignSkill: run("ue_wpn_ignoredef", { sora_feint_read: 2 }),
      parSkill: run("ue_acc_parry", { sora_style_free: 2 }) };
    __d.reset();
    st.roster.sora.equip = Object.assign({}, st.roster.sora.equip, { acc: Object.assign(__d.gear("acc", null), { uniqueEffect: null }) });
    out.accNoUe = Sistem.getDerivedStats("sora").spd;
    __d.reset();
    return out;
  });
  check("Efek unik SPD +8: Sistem +8 dari aksesori tanpa efek, unit tempur = Sistem", gr.spd.dSpd - gr.accNoUe === 8 && gr.spd.uSpd === gr.spd.dSpd, gr.spd);
  check("Efek unik CRIT +8: sekali (unit = Sistem)", gr.crit.dCrit - gr.plain.dCrit === 8 && gr.crit.uCrit === gr.crit.dCrit, gr.crit);
  check("Efek unik Riposte +15: sekali di tempur (tanpa skill 15; Counter Mastery 1 + Free-Hand 1: 20 + 8 + 15 = 43)",
    gr.rip.rip === 15 && gr.ripSkill.rip === 43 && gr.plain.rip === 0, [gr.rip.rip, gr.ripSkill.rip]);
  check("Efek unik ignoreDef +10: sekali di tempur (Bacaan Feint 2: 8 + 10 = 18)", gr.ign.ign === 10 && gr.ignSkill.ign === 18 && gr.plain.ign === 0, [gr.ign.ign, gr.ignSkill.ign]);
  check("Efek unik Parry Window +25: gearParryWindow 25, jendela skill tetap terpisah (Free-Hand 2: 30 + 25)",
    gr.par.gearWin === 25 && gr.par.win === 0 && gr.parSkill.gearWin === 25 && gr.parSkill.win === 30, [gr.par, gr.parSkill]);

  // ---------------------------------------------------------------- 6. Aura & pasif bersyarat di tempur
  console.log("6. Aura party dan pasif bersyarat: hanya di tempur, sekali");
  const au = await page.evaluate(() => {
    const st = Sistem.state, T = Tempur._test;
    __d.reset();
    __d.recruit(["kensei", "shiori"]);
    st.roster.sora.skills = {}; st.roster.kensei.skills = { kensei_u_aura: 2 }; st.roster.shiori.skills = { shiori_u_peek: 3 };
    st.world.activeParty = ["sora", "kensei", "shiori"];
    const d = Sistem.getDerivedStats("sora");
    const B = __d.battle(["sora", "kensei", "shiori"]);
    const s = __d.unit("sora"), k = __d.unit("kensei");
    s.buffs = []; s.ailments = []; s.stance = null;
    const out = { d: { atk: d.atk, def: d.def, eva: d.eva }, base: { atk: s.baseAtk, def: s.baseDef, eva: s.baseEva },
      eff: { atk: T.getEffectiveStat(s, "ATK"), def: T.getEffectiveStat(s, "DEF"), eva: T.getEffectiveStat(s, "EVA") } };
    k.alive = false; // aura ikut anggota yang hidup
    out.effDead = { atk: T.getEffectiveStat(s, "ATK"), def: T.getEffectiveStat(s, "DEF") };
    __d.stop();
    // Unbroken Grit (ON_LOW_HP_50) Toma: tidak di getDerivedStats, di tempur saat HP < 50%
    __d.reset();
    __d.recruit(["toma"]);
    st.roster.toma.skills = { toma_u_grit: 2 };
    st.world.activeParty = ["sora", "toma"];
    const dT = Sistem.getDerivedStats("toma");
    st.roster.toma.skills = {};
    const dT0 = Sistem.getDerivedStats("toma");
    st.roster.toma.skills = { toma_u_grit: 2 };
    __d.battle(["sora", "toma"]);
    const t = __d.unit("toma"); t.buffs = []; t.ailments = [];
    t.hp = t.maxHp; const hi = T.getEffectiveStat(t, "ATK");
    t.hp = Math.floor(t.maxHp * 0.4); const lo = T.getEffectiveStat(t, "ATK");
    out.grit = { dAtk: dT.atk, dAtk0: dT0.atk, base: t.baseAtk, hi, lo };
    __d.stop();
    __d.reset();
    return out;
  });
  check("Aura di getDerivedStats: tidak ada (unit dasar = Sistem tanpa aura)", au.base.atk === au.d.atk && au.base.def === au.d.def && au.base.eva === au.d.eva, au);
  check("Disiplin Formasi Lv2 di tempur: ATK/DEF efektif = round(dasar x 1,08), sekali",
    au.eff.atk === Math.max(5, Math.round(au.base.atk * 1.08)) && au.eff.def === Math.max(5, Math.round(au.base.def * 1.08)), au);
  check("Intip Jalur Lv3 di tempur: EVA efektif = dasar + 12, sekali", au.eff.eva === Math.round(au.base.eva + 12), au);
  check("Aura hilang bila Kensei tumbang (bergantung anggota hidup)", au.effDead.atk === au.base.atk && au.effDead.def === au.base.def, au.effDead);
  check("Unbroken Grit (ON_LOW_HP_50): tidak di getDerivedStats; di tempur hanya saat HP < 50% (+16%)",
    au.grit.dAtk === au.grit.dAtk0 && au.grit.base === au.grit.dAtk && au.grit.hi === au.grit.base && au.grit.lo === Math.round(au.grit.base * 1.16), au.grit);

  // ---------------------------------------------------------------- 7. Nilai pasif mengikuti data SKILLS
  console.log("7. Nilai pasif mengikuti data SKILLS");
  const dataFollow = await page.evaluate(() => {
    const st = Sistem.state, D = AeternaData;
    const e = D.SKILLS.akane_arm.effects[0], old = e.atkPctPerLv;
    __d.reset();
    st.roster.akane.skills = { akane_arm: 1 };
    const a0 = Sistem.getDerivedStats("akane").atk;
    e.atkPctPerLv = 50;
    const a1 = Sistem.getDerivedStats("akane").atk;
    st.roster.akane.skills = {};
    const aNone = Sistem.getDerivedStats("akane").atk;
    __d.recruit(["akane"]);
    st.roster.akane.skills = { akane_arm: 1 };
    __d.battle(["sora", "akane"]);
    const u = __d.unit("akane").baseAtk;
    __d.stop();
    e.atkPctPerLv = old;
    const s = D.SKILLS.sora_iron_nerve.effects[0], oldS = s.resPctPerLv;
    st.roster.sora.skills = { sora_iron_nerve: 1 };
    const r0 = Sistem.getDerivedStats("sora").res;
    s.resPctPerLv = 33;
    const r1 = Sistem.getDerivedStats("sora").res;
    s.resPctPerLv = oldS;
    __d.reset();
    return { a0, a1, aNone, u, r0, r1 };
  });
  check("Lengan Pandai Besi atkPctPerLv 50 (di memori): ATK Sistem = round(tanpa x 1,5), unit tempur ikut",
    dataFollow.a1 === Math.round(dataFollow.aNone * 1.5) && dataFollow.u === dataFollow.a1 && dataFollow.a0 < dataFollow.a1, dataFollow);
  check("Saraf Baja resPctPerLv 33 (di memori): RES Sistem naik 23", Math.abs(dataFollow.r1 - dataFollow.r0 - 23) < 1e-9, dataFollow);

  // ---------------------------------------------------------------- 8. Snapshot SPD musuh
  console.log("8. SPD musuh: snapshot sebelum PE-8d");
  const sp = await page.evaluate((enemySnap) => {
    const D = AeternaData, T = Tempur._test;
    const bad = [];
    // AR-3a menaikkan spdBase MINI_BOSS/EXTRA_BOSS/LABYRINTH_BOSS (data). Snapshot ini menguji rumus SPD
    // tidak berubah, jadi angka tabel lama (95/95/103) dipasang di memori selama perbandingan, lalu dikembalikan.
    const M = D.ENEMY_CLASS_MULTS, keepBase = {};
    const OLD_BASE = { MINI_BOSS: 95, EXTRA_BOSS: 95, LABYRINTH_BOSS: 103 };
    Object.keys(OLD_BASE).forEach((k) => { keepBase[k] = M[k].spdBase; M[k].spdBase = OLD_BASE[k]; });
    // Zona dari zona lantai laga (Perbaikan 1B), bukan level musuh: musuh berlevel L dilawan di Lantai L.
    const run = (key, enemies, extra) => {
      const L = enemies[0].level;
      Object.assign(Sistem.state.world, { floor: L, zone: Math.ceil(L / 10) });
      Tempur.start(Object.assign({ devTest: true, canFlee: true, floor: L, enemies: enemies }, extra || {}), () => {});
      T.manual(true);
      const now = T.B.enemies.map((e) => e.baseSpd).join(" ");
      const src = T.B.enemies.map((e) => e.spdSrc);
      Tempur.stop();
      if (now !== enemySnap[key]) bad.push({ key, before: enemySnap[key], now });
      return src;
    };
    const had = Object.prototype.hasOwnProperty.call(D, "DUELISTS"), prev = D.DUELISTS;
    D.DUELISTS = Object.assign({}, prev || {}, {
      duel_spd_a: { id: "duel_spd_a", name: "Uji A", archetypeId: "arch_skirmisher", moves: ["mv_z1_raider_stab"] },
      duel_spd_b: { id: "duel_spd_b", name: "Uji B", archetypeId: "arch_skirmisher", moves: ["mv_z1_raider_stab"], statMod: { spd: 1.2, atk: 1.1 } }
    });
    const sw = D.MONSTER_SPECIES.mon_z1_wolf, oldSm = sw.statMod, hadEl = Object.prototype.hasOwnProperty.call(sw, "elite"), oldEl = sw.elite;
    const srcs = {};
    Object.keys(enemySnap).forEach((key) => {
      const p = key.split("|"), L = Number(p[p.length - 1]);
      let src;
      if (p[0] === "sp") { const s = { speciesId: p[1], tier: p[2], level: L }; src = run(key, [s, Object.assign({}, s), Object.assign({}, s)]); }
      else if (p[0] === "arch") src = run(key, [{ archetypeId: p[1], level: L }, { archetypeId: p[1], level: L, isElite: true }]);
      else if (p[0] === "archZ") src = run(key, [{ archetypeId: p[1], level: L }, { archetypeId: p[1], level: L, tier: "MINI_BOSS" }, { archetypeId: p[1], level: L, tier: "EXTRA_BOSS" }]);
      else if (p[0] === "boss") src = run(key, [{ bossId: p[1], level: L }], { isBoss: true, canFlee: false });
      else if (p[0] === "duel") src = run(key, [{ duelistId: p[1], level: L }], { canFlee: false });
      else if (p[0] === "spmod") {
        sw.statMod = { spd: 1.1 }; sw.elite = Object.assign({}, oldEl || {}, { statMod: { spd: 1.2 } });
        const s = { speciesId: p[1], tier: p[2], level: L };
        src = run(key, [s, Object.assign({}, s), Object.assign({}, s)]);
        sw.statMod = oldSm; if (hadEl) sw.elite = oldEl; else delete sw.elite;
      } else bad.push({ key, unknown: true });
      (src || []).forEach((s) => { srcs[s] = (srcs[s] || 0) + 1; });
    });
    if (had) D.DUELISTS = prev; else delete D.DUELISTS;
    Object.keys(keepBase).forEach((k) => { M[k].spdBase = keepBase[k]; });
    const kinds = {};
    Object.keys(enemySnap).forEach((k) => { const p = k.split("|"); kinds[p[0] === "sp" || p[0] === "spmod" ? p[0] + ":" + p[2] : p[0] === "boss" ? p[1] : p[0]] = 1; });
    return { n: Object.keys(enemySnap).length, bad: bad.slice(0, 8), nBad: bad.length, srcs, kinds: Object.keys(kinds) };
  }, SNAP.enemy);
  check("Rumus SPD sama persis (dengan spdBase tingkat lama di memori, AR-3a) di " + sp.n + " susunan (5 spesies x MOB/ELITE/MINI_BOSS x Lv 1/5/10, 12 arketipe, 10 bos labirin, 9 extra bos, 2 duelist, zona 2-10, statMod.spd spesies dan elite)",
    sp.n >= 170 && sp.nBad === 0, sp.bad);
  check("Cakupan snapshot: eboss_l5, boss_l10, ELITE, MINI_BOSS, duelist, statMod elite", ["eboss_l5", "boss_l10", "sp:ELITE", "sp:MINI_BOSS", "duel", "spmod:ELITE"].every((k) => sp.kinds.indexOf(k) >= 0), sp.kinds);
  check("Semua SPD itu dari tabel tingkat (spdSrc TIER; data bos/duelist resmi belum punya spd)", Object.keys(sp.srcs).length === 1 && sp.srcs.TIER > 300, sp.srcs);

  // ---------------------------------------------------------------- 9. Urutan sumber SPD, data dibaca
  console.log("9. SPD musuh: urutan sumber dan data");
  const so = await page.evaluate(() => {
    const D = AeternaData, T = Tempur._test;
    const one = (enemies, extra) => {
      const L = enemies[0].level;
      Object.assign(Sistem.state.world, { floor: L, zone: Math.ceil(L / 10) });
      Tempur.start(Object.assign({ devTest: true, canFlee: true, floor: L, enemies: enemies }, extra || {}), () => {});
      T.manual(true);
      const r = T.B.enemies.map((e) => ({ spd: e.baseSpd, src: e.spdSrc }));
      Tempur.stop();
      return r;
    };
    const out = {};
    // (1) isian encounter menang atas data bos dan tabel; spdPerIndex dan statMod tetap sesudahnya
    out.encBoss = one([{ bossId: "boss_l10", level: 10, spd: 130 }], { isBoss: true, canFlee: false });
    out.encMob = one([{ speciesId: "mon_z1_wolf", level: 1, spd: 90 }, { speciesId: "mon_z1_wolf", level: 1, spd: 90 }]);
    // (2) data bos (salinan uji di memori) dan duelist dengan spd menang atas tabel
    const b10 = D.LABYRINTH_BOSSES.boss_l10;
    b10.spd = 120;
    out.defBoss = one([{ bossId: "boss_l10", level: 10 }], { isBoss: true, canFlee: false });
    out.defBossEnc = one([{ bossId: "boss_l10", level: 10, spd: 99 }], { isBoss: true, canFlee: false });
    delete b10.spd;
    const had = Object.prototype.hasOwnProperty.call(D, "DUELISTS"), prev = D.DUELISTS;
    D.DUELISTS = Object.assign({}, prev || {}, {
      duel_spd_c: { id: "duel_spd_c", name: "Uji C", archetypeId: "arch_skirmisher", moves: ["mv_z1_raider_stab"], spd: 110, statMod: { spd: 1.2 } }
    });
    out.duel = one([{ duelistId: "duel_spd_c", level: 3 }], { canFlee: false });
    if (had) D.DUELISTS = prev; else delete D.DUELISTS;
    // (3) tabel tingkat dibaca dari data (di memori)
    const M = D.ENEMY_CLASS_MULTS, keep = JSON.parse(JSON.stringify(M));
    M.MOB.spdBase = 80; M.MOB.spdPerZone = 10; M.MOB.spdPerIndex = 7;
    out.tableMob = one([{ archetypeId: "arch_beast", level: 25 }, { archetypeId: "arch_beast", level: 25 }]);
    M.LABYRINTH_BOSS.spdBase = 200;
    out.tableBoss = one([{ bossId: "boss_l10", level: 10 }], { isBoss: true, canFlee: false });
    Object.keys(keep).forEach((k) => { M[k] = keep[k]; });
    out.restored = one([{ archetypeId: "arch_beast", level: 1 }]);
    out.table = Object.keys(M).map((k) => [k, M[k].spdBase, M[k].spdPerZone, M[k].spdPerIndex].join(":"));
    return out;
  });
  check("(1) Isian encounter: boss_l10 spd 130 -> 130 (ENCOUNTER), menang atas tabel", so.encBoss[0].spd === 130 && so.encBoss[0].src === "ENCOUNTER", so.encBoss);
  check("(1) Isian encounter + spdPerIndex: 90, 93", so.encMob[0].spd === 90 && so.encMob[1].spd === 93 && so.encMob[1].src === "ENCOUNTER", so.encMob);
  check("(2) Data bos spd 120 menang atas tabel (DEF); isian encounter 99 menang atas data bos",
    so.defBoss[0].spd === 120 && so.defBoss[0].src === "DEF" && so.defBossEnc[0].spd === 99 && so.defBossEnc[0].src === "ENCOUNTER", [so.defBoss, so.defBossEnc]);
  check("(2) Duelist spd 110 x statMod.spd 1,2 = 132 (DEF)", so.duel[0].spd === 132 && so.duel[0].src === "DEF", so.duel);
  check("(3) Tabel tingkat dari data: MOB spdBase 80 + 10 x zona 3 = 110, urutan +7 = 117", so.tableMob[0].spd === 110 && so.tableMob[1].spd === 117 && so.tableMob[0].src === "TIER", so.tableMob);
  check("(3) LABYRINTH_BOSS spdBase 200 -> boss_l10 205; data dikembalikan (100)", so.tableBoss[0].spd === 205 && so.restored[0].spd === 100, [so.tableBoss, so.restored]);
  // AR-3a: spdBase MINI_BOSS 114, EXTRA_BOSS 113, LABYRINTH_BOSS 116 (dulu 95/95/103); MOB dan ELITE tetap.
  // AR-3c (profil patokan): MINI_BOSS 108, EXTRA_BOSS 109 (lihat tests/ar3c_uji.js).
  check("ENEMY_CLASS_MULTS berisi spdBase/spdPerZone/spdPerIndex (MOB/ELITE 95/5/3, MINI_BOSS 108, EXTRA_BOSS 109, LABYRINTH_BOSS 116)",
    JSON.stringify(so.table) === JSON.stringify(["MOB:95:5:3", "ELITE:95:5:3", "MINI_BOSS:108:5:3", "EXTRA_BOSS:109:5:3", "LABYRINTH_BOSS:116:5:3"]), so.table);
  check("tempur.js tanpa rumus SPD lama (95 + Z * 5, isLabBoss ? 8, idx * 3)",
    !/95 \+ Z \* 5|isLabBoss \? 8|idx \* 3\b/.test(tempurSrc), null);

  // ---------------------------------------------------------------- 10. Ukur
  console.log("10. Ukur: serangan bos sebelum Broken pertama (sekali jalan, tanpa penyetelan)");
  const measure = await page.evaluate(() => {
    const T = Tempur._test, st = Sistem.state;
    const realGRV = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (buf) => { buf[0] = Math.floor(0.5 * 4294967295); return buf; };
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
    // Sora permainan baru (Lv 1, gear starter, stat asli hasil getDerivedStats), solo; HP dibuat besar
    // agar laga tidak berakhir sebelum Broken. Sora: skill Tebasan Berat (PERFECT) bila FP cukup.
    const run = (bossId, level) => {
      __d.reset();
      const B = __d.battle(["sora"], [{ bossId: bossId, level: level }], { isBoss: true, canFlee: false });
      const e = B.enemies[0], sora = B.allies[0];
      sora.maxHp = 99999; sora.hp = 99999;
      const cost = AeternaData.SKILLS.sora_heavy.fpCost;
      let bossAttacks = 0, skills = 0, basics = 0, fullParries = 0, guard = 0;
      while (!e.broken && guard++ < 200 && B.phase !== "ENDED") {
        T.nextTurn();
        if (B.parry) {
          bossAttacks++;
          const done = parryAll();
          if (done && done.fullParry) fullParries++;
          continue;
        }
        if (B.phase === "PLAYER_INPUT" && B.activeUnit === sora) {
          if (sora.fp >= cost) { sora.fp -= cost; T.skillGraded("sora", "sora_heavy", 0, "PERFECT"); skills++; }
          else { T.basicAttack("sora", 0); basics++; }
        }
      }
      const r = { boss: bossId, broken: e.broken, bossAttacks, fullParries, soraSkills: skills, soraBasics: basics,
        maxBreak: e.maxBreak, bossSpd: e.baseSpd, soraSpd: sora.baseSpd, soraAtk: sora.baseAtk };
      Tempur.stop();
      return r;
    };
    const out = [run("boss_l10", 10), run("eboss_l5", 5)];
    crypto.getRandomValues = realGRV;
    __d.reset();
    return out;
  });
  measure.forEach((m) => console.log("  UKUR " + JSON.stringify(m)));
  check("Ukur selesai: boss_l10 dan eboss_l5 mencapai Broken", measure.every((m) => m.broken), measure);

  // ---------------------------------------------------------------- 11. Konsol
  console.log("11. Konsol dan 404");
  const unexpected = bad.filter((u) => !/assets\/(sfx|bgm)\//.test(u) && !POTRET_NANTI.test(u));
  const audio = Array.from(new Set(bad.filter((u) => /assets\/(sfx|bgm)\//.test(u)).map((u) => u.replace(/^\d+ /, ""))));
  check("Tanpa galat konsol / pageerror", consoleErrors.length === 0, consoleErrors.slice(0, 5));
  check("Tidak ada 404 di luar audio (assets/sfx, assets/bgm belum ada di repo)", unexpected.length === 0, unexpected);
  console.log("  404 audio (berkas audio belum ada di repo):", audio.join(", "));

  await browser.close();
  srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log("\nHasil: " + (results.length - fail) + "/" + results.length + " lulus.");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
