/* SIM-RZ18d: kode yang dijalankan DI HALAMAN game (Chromium uji), dipasang oleh tests/sim_rz18d.js.
 * Turunan tests/sim_rz18c_halaman.js (cabang claude/sim-rz18c). Tambahan V4 (params.v4 = true, di atas V3):
 *   1. batas keras: musuh yang sama paling banyak 3 aksi berturut-turut; token yang akan jadi aksi ke-4 ditunda
 *      sampai satu anggota regu beraksi (pickToken / onTurnStart);
 *   2. token awal party tersebar seperti token bos: anggota ke-k dari n mendapat offset k x baseAv / n (allySpread);
 *   3. Break dasar per objek (brkObj: "speciesId@level" -> Break dasar) menimpa nilai tingkat;
 *   4. semua efek mundur giliran ke musuh menggeser SATU token terdekat (AV_SHIFT dan dorongan Broken);
 *   5. kunci satu kali mundur dibuka tiap kali musuh itu BERAKSI (bukan giliran bangkit dari Broken);
 *      dorongan Broken ikut kunci (lockBroken), slot bangkit tetap hilang.
 * --- catatan asli SIM-RZ18c: ---
 * Turunan tests/sim_rz18b_halaman.js (cabang claude/sim-rz18b). Tambahan V3 (params.v3 = true, di atas V2):
 *   - slot bos: SOLO dan REGU 2 anggota = 2, REGU 3-4 anggota = 3 (scaleBS);
 *   - "tidak menumpuk" untuk SEMUA sumber (juga Sora, termasuk bonus Perfect Pengendali Jarak): satu musuh
 *     hanya bisa dimundurkan satu kali di antara dua gilirannya (allowAvShift). Hanya membaca kode game. Aturan V2 dipasang lewat window.__SIM (kait yang
 * disisipkan sim_rz18c.js ke SALINAN tempur.js di memori server uji) dan lewat penimpaan data AeternaData di
 * memori halaman (ENEMY_CLASS_MULTS.hp, SKILLS.sora_thrust, MONSTER_SPECIES.mon_z1_sentinel.weak).
 * V0 (__SIM.v2 = false) = perilaku tempur.js apa adanya; kait V0 hanya mencatat (tanpa memakai RNG).
 */
(function () {
  "use strict";
  const S = window.Sistem, T = window.Tempur._test, D = window.AeternaData;
  const st = S.state;
  const errors = [];

  // ------------------------------------------------------------------ RNG berbenih
  function xorshift(seed) {
    let x = (seed >>> 0) || 1;
    return function () { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x; };
  }
  const realRV = crypto.getRandomValues.bind(crypto);
  let engineGen = null;
  crypto.getRandomValues = function (a) {
    if (!engineGen) return realRV(a);
    for (let i = 0; i < a.length; i++) a[i] = engineGen();
    return a;
  };

  // ------------------------------------------------------------------ __SIM (kait aturan)
  const BOSS_TIERS = { MINI_BOSS: 1, EXTRA_BOSS: 1, LABYRINTH_BOSS: 1 };
  const V2_DEFAULT_BRK = { MINI_BOSS: 4, EXTRA_BOSS: 5, LABYRINTH_BOSS: 6 };
  // Angka acak untuk kait V2 lewat crypto (berbenih saat laga simulasi berjalan).
  function rnd01() { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] / 4294967296; }
  const SIM = window.__SIM = {
    v2: false, v4: false, brkObj: null, soraDmg: 1, armorZ: {}, brkBase: {}, // armorZ[tier] = z, brkBase[tier] = Break dasar SOLO
    streak: { unit: null, cnt: 0 },
    src: null, shiftSrc: null, run: null,
    // Break V1 dihitung di applyBreakDamage (kait). Di sini: hitung Broken & kebal sesudah Broken kedua.
    onBroken: function (enemy) {
      enemy.__brokenCount = (enemy.__brokenCount || 0) + 1;
      if (SIM.v2 && enemy.__brokenCount >= 2) enemy.__breakImmune = true;
      const R = SIM.run;
      if (R && enemy === R.enemy) {
        R.brokenAt.push(R.soraTurns);
        R.brokenAtAv.push(R.elapsedAv);
        R.brokenSrc.push(SIM.src || "?");
      }
    },
    // Aturan 5 (V2): mundur giliran dari companion ke satu musuh maksimal sekali di antara dua gilirannya.
    allowAvShift: function (actor, target, ef) {
      if (!SIM.v2) return true;
      // V3 butir 4: berlaku untuk semua sumber (Sora juga). V2: hanya companion.
      if (!SIM.v3 && (!actor || actor.side !== "ALLY" || actor.id === "sora")) return true;
      if (!target || target.side !== "ENEMY" || !((ef.pct || 0) > 0)) return true;
      if (target.__delayedOnce) {
        if (SIM.run) { SIM.run.delayBlocked++; if (actor && actor.id === "sora") SIM.run.delayBlockedSora++; }
        return false;
      }
      target.__delayedOnce = true;
      return true;
    },
    onShift: function (target, pct, B) {
      const R = SIM.run;
      if (!R || target !== R.enemy || !(pct > 0)) return;
      const n = B.ctbTokens.filter(function (t) { return t.unit === target; }).length;
      const lostTok = pct / 100 * n; // tiap token unit itu mundur pct% dari satu giliran penuh
      let k = "lain";
      const s = SIM.shiftSrc;
      if (s === "BROKEN") k = "brokenPush";
      else if (s && s.actor === "sora" && s.skill === "sora_guardbreak") k = "pengendaliJarak";
      else if (s && s.actor && s.actor !== "sora") k = "companion";
      R.lostTok[k] = (R.lostTok[k] || 0) + lostTok;
    },
    // Aturan 3 (V2): dorongan Broken 15% hanya untuk satu token (terdekat) musuh itu.
    onShiftOne: function (target, pct) {
      const R = SIM.run;
      if (!R || target !== R.enemy) return;
      R.lostTok.brokenPush = (R.lostTok.brokenPush || 0) + pct / 100;
    },
    // V4 butir 1: pilih token berikutnya dari antrean yang sudah urut AV. Token musuh (tidak Broken) yang sudah
    // 3 aksi beruntun tanpa aksi anggota regu di antaranya dilewati; token itu tetap di antrean (AV-nya jadi 0
    // sesudah waktu maju) dan bertindak sesudah anggota regu beraksi.
    pickToken: function (tokens) {
      for (let i = 0; i < tokens.length; i++) {
        const u = tokens[i].unit;
        if (u.side === "ENEMY" && !u.broken && (u.__streak || 0) >= 3) {
          if (SIM.run && u === SIM.run.enemy) SIM.run.capDelay++;
          continue;
        }
        return tokens[i];
      }
      return tokens[0];
    },
    // Awal giliran (sesudah token dipilih, sebelum DoT dan aksi). V4: hitung aksi beruntun per musuh dan buka kunci
    // mundur saat musuh itu beraksi. Giliran bangkit dari Broken bukan aksi: tidak dihitung, kunci tidak dibuka.
    onTurnStart: function (u, B) {
      if (!SIM.v4) return;
      if (u.side === "ALLY") { for (let i = 0; i < B.enemies.length; i++) B.enemies[i].__streak = 0; return; }
      if (u.broken) return;
      u.__streak = (u.__streak || 0) + 1;
      u.__delayedOnce = false;
    },
    // V4 butir 2: offset tambahan token awal anggota regu = k x baseAv / n (k = urutan di regu, n = jumlah anggota),
    // sama dengan offset slot ke-s token bos (s x baseAv / slots).
    allySpread: function (u, allies, baseAv) {
      if (!SIM.v4 || SIM.diagNoSpread) return 0; // diagNoSpread: diagnosa saja (butir 2 mati)
      const alive = allies.filter(function (a) { return a.alive; });
      const k = alive.indexOf(u);
      return k > 0 ? k * baseAv / alive.length : 0;
    },
    // V4 butir 5: dorongan Broken ikut kunci. false = kunci sudah terpakai, dorongan dilewati.
    lockBroken: function (enemy) {
      if (enemy.__delayedOnce) { if (SIM.run && enemy === SIM.run.enemy) SIM.run.pushBlocked++; return false; }
      enemy.__delayedOnce = true;
      return true;
    },
    // V4 butir 4: AV_SHIFT ke musuh hanya menggeser satu token terdekat (akuntansi token hilang = pct/100).
    onShiftNear: function (target, pct) {
      const R = SIM.run;
      if (!R || target !== R.enemy || !(pct > 0)) return;
      const s = curSkill;
      const k = s && s.actor === "sora" && s.skill === "sora_guardbreak" ? "pengendaliJarak" : (s && s.actor && s.actor !== "sora" ? "companion" : "lain");
      R.lostTok[k] = (R.lostTok[k] || 0) + pct / 100;
    },
    // Aturan 6 (V2): Break = Break dasar x pengali regu (dibulatkan), slot 2 (SOLO) / 3 (REGU).
    scaleBS: function (bs, tier, partySize, spec) {
      if (!SIM.v2 || !BOSS_TIERS[tier]) return;
      const n = Math.max(1, Math.min(4, partySize | 0));
      let base = typeof SIM.brkBase[tier] === "number" ? SIM.brkBase[tier] : V2_DEFAULT_BRK[tier];
      // V4 butir 3: isian objek (spesies@level) menimpa Break dasar tingkat.
      const ok = spec && SIM.v4 && SIM.brkObj ? (spec.speciesId || spec.bossId) + "@" + spec.level : null;
      if (ok && typeof SIM.brkObj[ok] === "number") base = SIM.brkObj[ok];
      const mult = Number(D.DYNAMIC_SCALING[String(n)]) || 1;
      bs.breakGauge = Math.max(1, Math.round(base * mult));
      // diagSlot2: diagnosa saja (bukan aturan V2): regu 2 anggota tetap 2 slot.
      // V3 butir 1: SOLO dan REGU 2 anggota = 2 slot, REGU 3-4 anggota = 3 slot. V2: SOLO 2, REGU 3.
      bs.slots = SIM.v3 ? (n >= 3 ? 3 : 2) : (n > 1 ? (n === 2 && SIM.diagSlot2 ? 2 : 3) : 2);
      // diagSlots: diagnosa saja (bukan aturan V3), mis. { "3": 2 } = regu 3 anggota 2 slot.
      if (SIM.diagSlots && typeof SIM.diagSlots[n] === "number") bs.slots = SIM.diagSlots[n];
    },
    // Aturan 8 (V2): target SINGLE diundi rata; anggota yang sudah 2x beruntun jadi sasaran SINGLE dikeluarkan.
    pickSingle: function (alive) {
      let cand = alive;
      const st = SIM.streak;
      if (alive.length > 1 && st.cnt >= 2 && alive.indexOf(st.unit) >= 0) cand = alive.filter(function (a) { return a !== st.unit; });
      return cand[Math.floor(rnd01() * cand.length)];
    },
    // Dipanggil di launchEnemyAttack (V0 dan V2): catat sasaran SINGLE dan hitungan beruntun (dipakai pickSingle di V2).
    onEnemyAttack: function (enemy, target, mode, B) {
      if (mode !== "SINGLE" || !target) return;
      const st = SIM.streak;
      if (st.unit === target) st.cnt++; else { st.unit = target; st.cnt = 1; }
      const R = SIM.run;
      if (!R || enemy !== R.enemy) return;
      const nAlive = B.allies.filter(function (a) { return a.alive; }).length;
      R.single[target.id] = (R.single[target.id] || 0) + 1;
      R.singleN++;
      if (nAlive === 4) { R.single4[target.id] = (R.single4[target.id] || 0) + 1; R.single4N++; }
      if (st.cnt > R.maxSameSingle) R.maxSameSingle = st.cnt;
    },
    onRandomBeat: function (r) {
      const R = SIM.run;
      if (!R || !r) return;
      R.rand[r.id] = (R.rand[r.id] || 0) + 1;
      R.randN++;
    },
    armor: function (target, dmg) {
      if (!target || target.side !== "ENEMY" || target.broken || !(dmg > 0)) return dmg;
      const z = SIM.armorZ[target.tier] || 0;
      if (!(z > 0) || !BOSS_TIERS[target.tier]) return dmg;
      return Math.max(1, Math.round(dmg * (1 - z)));
    },
    onDmg: function (target, remain) {
      const R = SIM.run;
      if (!R || !(remain > 0)) return;
      if (target.side === "ALLY") R.dmgTo[target.id] = (R.dmgTo[target.id] || 0) + remain;
      if (target.side === "ALLY" && target.id === "sora") R.dmgToSora += remain;
      else if (target.side === "ALLY") R.dmgToComp += remain;
      else if (target === R.enemy) { const k = SIM.src || "?"; R.dmgBy[k] = (R.dmgBy[k] || 0) + remain; }
    }
  };

  // ------------------------------------------------------------------ profil
  const PROFILES = {
    "P-L5a": { lv: 8, might: 11, agi: 10, rare: false },
    "P-L5b": { lv: 8, might: 21, agi: 0, rare: false },
    "P-L10a": { lv: 11, might: 15, agi: 15, rare: true }
  };
  // SIM-RZ18c: set skill WAJIB memuat Tebasan Pembelah, Tusukan Presisi, Pengendali Jarak (sora_guardbreak).
  // Sora mulai dengan Tusukan Presisi Lv1 (startSkills), jadi hasil akhirnya:
  // Lv8 (8 SP): Tebasan Pembelah 2, Tusukan Presisi 2, Pengendali Jarak 1, Counter Mastery 1, Razor Timing 3.
  // Lv11 (11 SP): Tebasan Pembelah 5, Tusukan Presisi 2, Pengendali Jarak 1, Counter Mastery 1, Razor Timing 3.
  const SORA_SKILLS = {
    8: ["sora_heavy", "sora_heavy", "sora_thrust", "sora_guardbreak", "sora_counter_mastery", "sora_razor_timing", "sora_razor_timing", "sora_razor_timing"],
    11: ["sora_heavy", "sora_heavy", "sora_heavy", "sora_heavy", "sora_heavy", "sora_thrust", "sora_guardbreak", "sora_counter_mastery", "sora_razor_timing", "sora_razor_timing", "sora_razor_timing"]
  };
  // Companion "siap penuh": level dari Reserve EXP 75% (dihitung di sim_rz18.js), poin stat & SP per peran.
  const COMP = {
    toma: { weapon: "katana", shield: false, alloc: { might: 2 / 3, agi: 1 / 3 },
      skills: { 7: ["toma_kesa", "toma_kesa", "toma_kesa", "toma_kesa", "toma_muscle", "toma_muscle", "toma_iai"],
        9: ["toma_kesa", "toma_kesa", "toma_kesa", "toma_kesa", "toma_muscle", "toma_muscle", "toma_muscle", "toma_iai", "toma_sweep"] } },
    nata: { weapon: "sword", shield: true, alloc: { end: 1 / 2, might: 1 / 2 },
      skills: { 7: ["nata_bash", "nata_bash", "nata_bash", "nata_bash", "nata_sturdy", "nata_sturdy", "nata_twin"],
        9: ["nata_bash", "nata_bash", "nata_bash", "nata_bash", "nata_sturdy", "nata_sturdy", "nata_sturdy", "nata_twin", "nata_twin"] } },
    shiori: { weapon: "rapier", shield: false, alloc: { agi: 2 / 3, ins: 1 / 3 },
      skills: { 7: ["shiori_feint", "shiori_feint", "shiori_feint", "shiori_feint", "shiori_feint", "shiori_keen", "shiori_keen"],
        9: ["shiori_feint", "shiori_feint", "shiori_feint", "shiori_feint", "shiori_feint", "shiori_keen", "shiori_keen", "shiori_keen", "shiori_flurry"] } },
    kensei: { weapon: "sword", shield: true, alloc: { might: 1 / 2, end: 1 / 2 },
      skills: { 7: ["kensei_slam", "kensei_slam", "kensei_slam", "kensei_slam", "kensei_plate", "kensei_plate", "kensei_plate"],
        9: ["kensei_slam", "kensei_slam", "kensei_slam", "kensei_slam", "kensei_slam", "kensei_plate", "kensei_plate", "kensei_plate", "kensei_slash"] } }
  };
  const RARE_UNIQUE = { weapon: "ue_wpn_bleed", offhand: "ue_wpn_bleed", armor: "ue_arm_immune1", acc: "ue_acc_lantern" };

  const fresh = JSON.stringify({ roster: st.roster, inventory: st.inventory, world: st.world, flags: st.flags });
  function restoreFresh() {
    const f = JSON.parse(fresh);
    st.roster = f.roster; st.inventory = f.inventory; st.world = f.world; st.flags = f.flags;
  }

  function forgeEquip(charId, grade, slot, subtype, tag) {
    const rnd = Math.random;
    try {
      st.world.coins = 999999;
      ["u", "e", "l"].forEach(function (k) { S.addMaterial(1, k, 50); });
      const pool = D.UNIQUE_EFFECTS[slot === "armor" ? "armor" : (slot === "acc" ? "acc" : "weapon")];
      const idx = pool.findIndex(function (u) { return u.id === RARE_UNIQUE[slot]; });
      Math.random = function () { return (idx + 0.5) / pool.length; };
      const f = S.forgeGear({ grade: grade, zone: 1, slot: slot, subtype: subtype });
      Math.random = rnd;
      if (!f.ok) { errors.push(tag + " tempa " + slot + ": " + f.message); return; }
      const e = S.equipGear(charId, f.item.uid);
      if (!e.ok) errors.push(tag + " pakai " + slot + ": " + e.message);
      st.inventory.gearBag = []; // gear lama tidak dipakai lagi (hindari tas penuh)
    } finally { Math.random = rnd; }
  }

  function gearOf(c) {
    return ["weapon", "offhand", "armor", "acc"].map(function (s) {
      const g = c.equip[s];
      return g ? (typeof g === "object" ? g.name + (g.uniqueEffect ? " [" + g.uniqueEffect + "]" : "") : g) : "-";
    });
  }

  // Bangun profil (Sora + companion) lewat API Sistem. Hasil: salinan roster + ringkasan stat.
  const built = {};
  function buildProfile(pk, compLv) {
    const key = pk + "|" + compLv;
    if (built[key]) return built[key];
    const P = PROFILES[pk];
    restoreFresh();
    st.world.activeParty = ["sora"];
    const c = st.roster.sora;
    let guard = 0;
    while (c.lv < P.lv && guard++ < 50) S.addExp(S.expToNextLevel(c.lv) - c.exp + 1, false, c.lv);
    if (P.might) { const r = S.allocateStat("sora", "might", P.might); if (!r.ok) errors.push(pk + " might: " + r.message); }
    if (P.agi) { const r = S.allocateStat("sora", "agi", P.agi); if (!r.ok) errors.push(pk + " agi: " + r.message); }
    const grade = P.rare ? "RARE" : "UNCOMMON";
    [["weapon", "sword"], ["offhand", "shield"], ["armor", "armor"], ["acc", "acc"]].forEach(function (x) { forgeEquip("sora", grade, x[0], x[1], pk); });
    SORA_SKILLS[P.lv].forEach(function (id) { const r = S.learnOrUpgradeSkill("sora", id); if (!r.ok) errors.push(pk + " " + id + ": " + r.message); });

    const summary = {};
    const ds = S.getDerivedStats("sora");
    summary.sora = { lv: c.lv, stats: Object.assign({}, c.stats), hp: ds.maxHp, atk: Math.round(ds.atk), def: Math.round(ds.def), spd: Math.round(ds.spd),
      skills: Object.assign({}, c.skills), gear: gearOf(c), statPointsLeft: c.statPoints, spLeft: c.sp };

    // Companion (dibangun sesudah Sora agar EXP Sora tidak membagi EXP cadangan).
    Object.keys(COMP).forEach(function (id) {
      const r0 = S.recruitCompanion(id);
      if (!r0.ok) { errors.push("rekrut " + id + ": " + r0.message); return; }
      const cc = st.roster[id];
      const def = COMP[id];
      const up = Math.max(0, compLv - cc.lv);
      cc.lv += up; cc.statPoints += 3 * up; cc.sp += up; // sama dengan naik level di Sistem (applyExpToChar)
      const pts = cc.statPoints;
      const keys = Object.keys(def.alloc);
      let left = pts;
      keys.forEach(function (k, i) {
        const n = i === keys.length - 1 ? left : Math.round(pts * def.alloc[k]);
        left -= n;
        if (n > 0) { const r = S.allocateStat(id, k, n); if (!r.ok) errors.push(id + " " + k + ": " + r.message); }
      });
      (def.skills[compLv] || []).forEach(function (sid) { const r = S.learnOrUpgradeSkill(id, sid); if (!r.ok) errors.push(id + " " + sid + ": " + r.message); });
      const slots = [["weapon", def.weapon], ["armor", "armor"], ["acc", "acc"]];
      if (def.shield) slots.push(["offhand", "shield"]);
      slots.forEach(function (x) { forgeEquip(id, grade, x[0], x[1], pk + "/" + id); });
      const d = S.getDerivedStats(id);
      summary[id] = { lv: cc.lv, stats: Object.assign({}, cc.stats), hp: d.maxHp, atk: Math.round(d.atk), def: Math.round(d.def), spd: Math.round(d.spd),
        skills: Object.assign({}, cc.skills), gear: gearOf(cc), statPointsLeft: cc.statPoints, spLeft: cc.sp };
    });
    const roster = JSON.parse(JSON.stringify(st.roster));
    Object.keys(roster).forEach(function (k) { roster[k].hp = null; roster[k].fp = null; }); // mulai penuh
    built[key] = { roster: roster, summary: summary };
    restoreFresh();
    return built[key];
  }

  // ------------------------------------------------------------------ lawan
  const ENEMIES = {
    chief5: { spec: { speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 5 } },
    chief9: { spec: { speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 9 } },
    sentinel9: { spec: { speciesId: "mon_z1_sentinel", tier: "MINI_BOSS", level: 9 } },
    sentinel5: { spec: { speciesId: "mon_z1_sentinel", tier: "MINI_BOSS", level: 5 } },
    gate10: { spec: { speciesId: "mon_z1_sentinel", tier: "MINI_BOSS", level: 10 } }, // proksi (tidak ada data)
    // eboss_l5 dilawan lewat adegan arc1 z1_f5_boss_fight (cerita_arc1.js): encounter tanpa supportGauge = tanpa assist.
    eboss_l5: { spec: { bossId: "eboss_l5", level: 5 }, boss: true, sg: false },
    // boss_l10 lewat objek BOSS peta (roaming.js buildBossEncounter): supportGauge true + Sistem.getAvailableAssists().
    boss_l10: { spec: { bossId: "boss_l10", level: 10 }, boss: true, sg: true }
  };
  ["wolf", "raider", "slime", "sentinel"].forEach(function (sp) {
    [5, 10].forEach(function (lv) {
      ENEMIES[sp + "_mob" + lv] = { spec: { speciesId: "mon_z1_" + sp, level: lv } };
      ENEMIES[sp + "_elite" + lv] = { spec: { speciesId: "mon_z1_" + sp, tier: "ELITE", level: lv } };
    });
  });

  // ------------------------------------------------------------------ parameter aturan
  const baseMults = JSON.parse(JSON.stringify(D.ENEMY_CLASS_MULTS));
  const thrustEffects0 = JSON.parse(JSON.stringify(D.SKILLS.sora_thrust.effects));
  const sentinelWeak0 = D.MONSTER_SPECIES.mon_z1_sentinel.weak.slice();
  // params: { v2, soraDmg, tier: { MINI_BOSS: { brk, hp, z }, ... } }
  //   brk = Break dasar SOLO (dikali pengali regu), hp = pengali HP tambahan di atas skala regu, z = zirah.
  function applyParams(p) {
    p = p || {};
    Object.keys(baseMults).forEach(function (t) { D.ENEMY_CLASS_MULTS[t] = Object.assign({}, baseMults[t]); });
    D.SKILLS.sora_thrust.effects = JSON.parse(JSON.stringify(thrustEffects0));
    D.MONSTER_SPECIES.mon_z1_sentinel.weak = sentinelWeak0.slice();
    SIM.v2 = !!p.v2;
    SIM.v3 = !!(p.v2 && p.v3);
    SIM.v4 = !!(p.v2 && p.v3 && p.v4);
    SIM.brkObj = SIM.v4 && p.brkObj ? p.brkObj : null;
    // Diagnosa saja (bukan aturan V4): matikan butir 2 (sebar) / butir 4 (satu token, AV_SHIFT skill kembali ke semua token).
    SIM.diagNoSpread = !!(SIM.v4 && p.diagNoSpread);
    SIM.diagAllTok = !!(SIM.v4 && p.diagAllTok);
    SIM.soraDmg = p.v2 ? (p.soraDmg || 1) : 1;
    SIM.armorZ = {};
    SIM.brkBase = {};
    SIM.diagSlot2 = !!(p.v2 && p.diagSlot2);
    SIM.diagSlots = p.v2 && p.diagSlots ? p.diagSlots : null;
    if (p.v2) {
      // Aturan 7: Tusukan Presisi mendapat BREAK[1]; Penjaga Batu Lonceng lemah hanya BLUNT.
      D.SKILLS.sora_thrust.effects.push({ tag: "BREAK", val: 1 });
      D.MONSTER_SPECIES.mon_z1_sentinel.weak = ["BLUNT"];
      const tiers = p.tier || {};
      Object.keys(tiers).forEach(function (t) {
        const x = tiers[t];
        if (typeof x.brk === "number") SIM.brkBase[t] = x.brk;
        if (typeof x.hp === "number") D.ENEMY_CLASS_MULTS[t].hp = baseMults[t].hp * x.hp;
        if (typeof x.z === "number") SIM.armorZ[t] = x.z;
      });
    }
  }

  // ------------------------------------------------------------------ kebijakan aksi
  function hasBreakEff(def) { return (def.effects || []).some(function (e) { return e.tag === "BREAK"; }); }
  function dmgEff(def) { return (def.effects || []).find(function (e) { return e.tag === "DMG"; }) || null; }
  function isBattleSkill(def) {
    return !!def && def.kind !== "PASSIVE" && def.kind !== "STANCE" && typeof def.fpCost === "number" && Array.isArray(def.effects) && def.effects.length > 0;
  }
  function estDmg(u, def, e) {
    const d = dmgEff(def);
    if (!d) return 0;
    const pw = (S.getSkillPower(def.id, u.skills[def.id] || 1) || {}).power || d.power || 1;
    let m = pw * (d.hits || 1);
    const ty = d.dmgType || u.dmgType;
    if (e.weak.indexOf(ty) >= 0) m *= 1.25; else if (e.resist.indexOf(ty) >= 0) m *= 0.75;
    const sc = d.scale === "MIGHT_AGI" ? ((u.stats.agi || 0) > (u.stats.might || 0) ? "AGI" : "MIGHT") : d.scale;
    if (sc === "AGI") m *= 0.92 + (u.stats.agi || 0) * 0.01;
    if (sc === "END") m *= 0.85 + (u.stats.end || 0) * 0.015;
    m *= 1 + Math.min(85, (d.ignoreDefPct || 0)) / 200;
    return m;
  }
  function breakable(e) { return e.alive && !e.broken && e.maxBreak > 0 && !(SIM.v2 && e.__breakImmune); }
  function chooseAction(u, e) {
    const ids = Object.keys(u.skills || {}).filter(function (id) {
      const def = D.SKILLS[id];
      if (!isBattleSkill(def) || def.owner !== u.id) return false;
      if ((u.cooldowns[id] || 0) > 0) return false;
      if (u.fp < (def.fpCost || 0)) return false;
      return !!dmgEff(def) || hasBreakEff(def); // skill utilitas (taunt/benteng) tidak dipakai
    });
    if (!ids.length) return null;
    if (breakable(e)) {
      const brk = ids.filter(function (id) { return hasBreakEff(D.SKILLS[id]); });
      if (brk.length) {
        brk.sort(function (a, b) {
          const da = D.SKILLS[a], db = D.SKILLS[b];
          const wa = dmgEff(da) && e.weak.indexOf(dmgEff(da).dmgType) >= 0 ? 1 : 0;
          const wb = dmgEff(db) && e.weak.indexOf(dmgEff(db).dmgType) >= 0 ? 1 : 0;
          if (wa !== wb) return wb - wa;
          return estDmg(u, db, e) - estDmg(u, da, e);
        });
        return brk[0];
      }
    }
    const dm = ids.filter(function (id) { return !!dmgEff(D.SKILLS[id]); });
    if (!dm.length) return null;
    dm.sort(function (a, b) { return estDmg(u, D.SKILLS[b], e) - estDmg(u, D.SKILLS[a], e); });
    // Serangan dasar (power 1, +1 FP) dipakai bila skill terbaik tidak lebih kuat.
    return estDmg(u, D.SKILLS[dm[0]], e) > 1.0 ? dm[0] : null;
  }
  function useSkill(u, id, grade) {
    const def = D.SKILLS[id];
    u.fp = Math.max(0, u.fp - (def.fpCost || 0));
    if (def.cd > 0) { u.cooldowns[id] = def.cd; u.cooldownsFresh[id] = true; }
    SIM.shiftSrcSkill = id;
    T.skillGraded(u.id, id, 0, grade);
  }

  // ------------------------------------------------------------------ satu laga
  function stepParry(pol) {
    const B = T.B;
    const P = B.parry;
    if (!P) return;
    let g = 0;
    if (!P.unparryable) {
      for (let i = 0; i < P.beats.length; i++) {
        if (B.parry !== P) break;
        const b = P.beats[i];
        while (B.parry === P && P.elapsed < b.strikeAt - 40 && g++ < 20000) T.step(10, 10);
        if (B.parry !== P) break;
        if (pol() < 0.85) T.input();
      }
    }
    while (B.parry === P && g++ < 40000) T.step(10, 10);
  }

  function runOne(cond, seed) {
    // cond: { enemy, profile, compLv, party: [ids] }
    const pr = buildProfile(cond.profile, cond.compLv);
    restoreFresh();
    st.roster = JSON.parse(JSON.stringify(pr.roster));
    st.world.activeParty = ["sora"].concat(cond.party || []);
    st.world.floor = ENEMIES[cond.enemy].spec.level;
    const g0 = xorshift(seed), g1 = xorshift(seed * 2654435761 + 97);
    const pol = function () { return g1() / 4294967296; };
    engineGen = g0;
    const en = ENEMIES[cond.enemy];
    const enc = { devTest: true, zone: 1, floor: en.spec.level, canFlee: false, isBoss: !!en.boss,
      enemies: [Object.assign({}, en.spec)], onPhaseGate: function (ph, resume) { resume(); } };
    if (en.boss) { enc.isDungeon = true; if (en.sg) { enc.supportGauge = true; enc.assists = S.getAvailableAssists(); } }
    const R = SIM.run = { enemy: null, soraTurns: 0, compTurns: 0, bossActs: 0, bossLost: 0, brokenAt: [], brokenAtAv: [], brokenSrc: [], lostTok: {},
      dmgToSora: 0, dmgToComp: 0, dmgTo: {}, dmgBy: {}, delayBlocked: 0, delayBlockedSora: 0, seq: [], assists: 0, elapsedAv: 0,
      single: {}, single4: {}, singleN: 0, single4N: 0, rand: {}, randN: 0, maxSameSingle: 0, capDelay: 0, pushBlocked: 0 };
    SIM.streak = { unit: null, cnt: 0 };
    let out = null;
    try {
      Tempur.start(enc, function () {});
      T.manual(true);
      const B = T.B;
      const e = B.enemies[0];
      R.enemy = e;
      const sora = B.allies.find(function (a) { return a.id === "sora"; });
      R.initAv = B.ctbTokens.map(function (t) { return [t.unit.id || t.unit.uid, Math.round(t.av * 10) / 10, Math.round(10000 / Math.max(10, t.unit.baseSpd) * 10) / 10]; });
      R.soraMaxHp = sora.maxHp; R.enemyMaxHp = e.maxHp; R.enemySpd = e.baseSpd; R.slots = e.slots; R.maxBreak = e.maxBreak; R.soraSpd = sora.baseSpd;
      let guard = 0;
      while (B.active && B.phase !== "ENDED" && guard++ < 2500) {
        let minAv = Infinity;
        for (let i = 0; i < B.ctbTokens.length; i++) if (B.ctbTokens[i].unit.alive && B.ctbTokens[i].av < minAv) minAv = B.ctbTokens[i].av;
        if (isFinite(minAv)) R.elapsedAv += minAv;
        const wasBroken = e.broken;
        SIM.src = "dot";
        T.nextTurn();
        if (!B.active || B.phase === "ENDED") break;
        const u = B.activeUnit;
        if (u === e) {
          if (!SIM.v4) e.__delayedOnce = false; // V4: dibuka di onTurnStart (hanya saat beraksi)
          if (B.parry) { R.bossActs++; R.seq.push("B"); SIM.src = "parry"; stepParry(pol); }
          else if (wasBroken) { R.bossLost++; R.seq.push("x"); }
          else { R.bossActs++; R.seq.push("B"); }
        } else if (u && u.side === "ALLY" && B.phase === "PLAYER_INPUT") {
          const isS = u.id === "sora";
          if (isS) R.soraTurns++; else R.compTurns++;
          R.seq.push(isS ? "S" : "C");
          if (B.supportGaugeOn && B.supportGauge >= 100 && !B.isolated1v1 && B.assists.length && e.alive) {
            SIM.src = "assist"; R.assists++; T.assist(B.assists[0]);
            if (!B.active || B.phase === "ENDED") break;
          }
          if (!e.alive) break;
          const id = chooseAction(u, e);
          SIM.src = isS ? "sora" : "comp";
          if (id) {
            SIM.shiftSrc = null;
            curSkill = { actor: u.id, skill: id };
            useSkill(u, id, pol() < 0.5 ? "PERFECT" : "GOOD");
            curSkill = null;
          } else {
            T.basicAttack(u.id, 0);
          }
        }
        SIM.src = null;
      }
      const win = !e.alive;
      const seq = R.seq.join("");
      // Gerak bos beruntun: giliran bos yang bertindak tanpa giliran anggota party di antaranya (x = slot hilang, diabaikan).
      const streaks = seq.replace(/x/g, "").split(/[SC]+/).map(function (s) { return s.length; });
      const maxStreak = Math.max.apply(null, streaks.concat([0]));
      const streakHist = {};
      streaks.forEach(function (n) { if (n > 0) streakHist[n] = (streakHist[n] || 0) + 1; });
      const koComp = B.allies.filter(function (a) { return a.id !== "sora" && !a.alive; }).map(function (a) { return a.id; });
      out = { win: win, party: B.allies.map(function (a) { return a.id; }), elapsedAvEnd: R.elapsedAv, brokenAtAv: R.brokenAtAv,
        dmgTo: R.dmgTo, koComp: koComp, single: R.single, singleN: R.singleN, single4: R.single4, single4N: R.single4N,
        rand: R.rand, randN: R.randN, maxSameSingle: R.maxSameSingle, soraTurns: R.soraTurns, compTurns: R.compTurns, bossActs: R.bossActs, bossLost: R.bossLost,
        broken: e.__brokenCount || 0, brokenAt: R.brokenAt, brokenSrc: R.brokenSrc, maxStreak: maxStreak, streak3: maxStreak >= 3, streakHist: streakHist,
        capDelay: R.capDelay, pushBlocked: R.pushBlocked, initAv: R.initAv,
        dmgToSora: R.dmgToSora, dmgToComp: R.dmgToComp, soraHpLeft: sora.alive ? sora.hp : 0, soraMaxHp: R.soraMaxHp, soraAlive: sora.alive,
        enemyHpLeft: e.alive ? e.hp : 0, enemyMaxHp: R.enemyMaxHp, enemySpd: R.enemySpd, slots: R.slots, maxBreak: R.maxBreak, soraSpd: R.soraSpd,
        lostTok: R.lostTok, elapsedAv: R.elapsedAv, dmgBy: R.dmgBy, delayBlocked: R.delayBlocked, delayBlockedSora: R.delayBlockedSora, assists: R.assists, guard: guard,
        compAlive: B.allies.filter(function (a) { return a.id !== "sora" && a.alive; }).length,
        seq: SIM.keepSeq ? seq : undefined, enemyHpEnd: e.hp };
    } catch (err) {
      errors.push(cond.enemy + "/" + cond.profile + ": " + (err && err.stack || err));
      out = { error: String(err) };
    } finally {
      SIM.run = null; engineGen = null;
      try { Tempur.stop(); } catch (_) {}
      restoreFresh();
    }
    return out;
  }

  // Sumber AV_SHIFT (siapa memakai skill apa) untuk akuntansi Pengendali Jarak / companion.
  let curSkill = null;
  const origOnShift = SIM.onShift;
  SIM.onShift = function (target, pct, B) {
    if (SIM.shiftSrc !== "BROKEN" && curSkill) SIM.shiftSrc = curSkill;
    origOnShift(target, pct, B);
    if (SIM.shiftSrc !== "BROKEN") SIM.shiftSrc = null;
  };

  function runBatch(conds, params, runs, seedBase) {
    applyParams(params);
    const out = [];
    try {
      conds.forEach(function (c) {
        const res = [];
        const h = hashStr(c.enemy + "|" + c.profile + "|" + (c.party || []).join(","));
        for (let i = 0; i < runs; i++) res.push(runOne(c, (seedBase + h + i * 7919) >>> 0));
        out.push({ cond: c, res: res });
      });
    } finally { applyParams({ v2: false }); }
    return out;
  }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  window.__rz18d = { runBatch: runBatch, runOne: runOne, buildProfile: buildProfile, errors: errors, ENEMIES: Object.keys(ENEMIES), applyParams: applyParams,
    SIM: SIM,
    enemyInfo: function (ek, params, partySize) {
      applyParams(params || { v2: false });
      try {
        restoreFresh();
        const en = ENEMIES[ek];
        const n = partySize || 1;
        ["toma", "nata", "shiori"].slice(0, n - 1).forEach(function (id) { if (!st.roster[id].recruited) S.recruitCompanion(id); });
        st.world.activeParty = ["sora", "toma", "nata", "shiori"].slice(0, n);
        Tempur.start({ devTest: true, zone: 1, floor: en.spec.level, enemies: [Object.assign({}, en.spec)] }, function () {});
        T.manual(true);
        const e = T.B.enemies[0];
        const r = { name: e.name, tier: e.tier, lv: e.lv, hp: e.maxHp, atk: e.baseAtk, def: e.baseDef, spd: e.baseSpd, slots: e.slots, brk: e.maxBreak, weak: e.weak, resist: e.resist };
        Tempur.stop();
        return r;
      } finally { applyParams({ v2: false }); restoreFresh(); }
    } };
})();
