/* ==========================================================================
 * Menara Aeterna PWA (v3.0) — js/tempur.js
 * Combat & Game Feel Engine (Vanilla JS, Canvas 2D 60 FPS, No Dependencies)
 * Kontrak: P0 Bab 3.4 & 5.1-5.2, P2 (15 Tag Modular + QTE), P3 (Dynamic Scaling)
 * PE-7: parry ketukan (MONSTER_MOVES.beats, BEAT_TEMPOS, PARRY_CONFIG), arena 4 lapis, sprite per sel
 * PE-7b: fase maju (PARRY_CONFIG.approachMs/approachPct) sebelum ketukan pertama; tempo & jendela dari data.
 * PE-8b: assist hanya dari encounter (D16), serangan balik AOE satu pelaku (D49), FP serangan dasar (D50),
 *        pose baris 5 (D51a), duel, mini bos dari spesies, fase mulai 1, jalur damage tunggal.
 * PE-8b-2: efek parry per ketukan (ON_PARRY_BEAT) dan parry penuh (ON_FULL_PARRY) dari SKILLS (Lampiran D),
 *        shift musuh (Bab 6.5), gerbang fase (HP ditahan, onPhaseGate sekali per gerbang), aturan bos dari data.
 * PE-8d: stat dasar party = Sistem.getDerivedStats (pasif stat dihitung sekali di sana); di sini hanya
 *        pengubah tempur. SPD musuh dari isian encounter > data bos/duelist > ENEMY_CLASS_MULTS[tier].
 * PE-10a (P0 v3.10): Break Gauge, slot, hpMult, zirah dari isian encounter > data bos/duelist >
 *        ENEMY_TIER_DEFAULTS[tier]. Break hanya dikurangi skill ber-efek BREAK (-1, +1 bila kelemahan),
 *        maks 2 Broken per laga per musuh, kunci mundur, batas aksi beruntun, undian target rata.
 * Ekspor global: window.Tempur
 * ========================================================================== */
(function (global) {
  "use strict";

  // Nama font tulisan isi: --sans di style.css (P0 5.9h), dibaca sekali. Tanpa style.css: font halaman.
  let sansName = "";
  function sansFont(style) {
    if (!sansName) {
      sansName = global.getComputedStyle(document.documentElement).getPropertyValue("--sans").trim() ||
        global.getComputedStyle(document.body).fontFamily;
    }
    return style + " " + sansName;
  }

  // =========================================================================
  // 1. KONSTANTA, PALET ZONA & DATA FALLBACK RINGAN (P0, P2, P3)
  // =========================================================================
  const ZONE_THEMES = {
    1: { bgTop: "#141c24", bgBot: "#1e2e24", floor: "#283d2e", line: "rgba(154,210,165,0.16)", tint: "#7bc96f", accent: "#a8e6cf" },
    2: { bgTop: "#121a1a", bgBot: "#1d2a22", floor: "#263329", line: "rgba(120,185,140,0.16)", tint: "#6ba37a", accent: "#9ed69e" },
    3: { bgTop: "#241913", bgBot: "#38261a", floor: "#473122", line: "rgba(225,175,115,0.18)", tint: "#d99b52", accent: "#f2c57c" },
    4: { bgTop: "#191526", bgBot: "#261f3b", floor: "#302847", line: "rgba(175,150,235,0.18)", tint: "#a182e8", accent: "#c7b3ff" },
    5: { bgTop: "#152336", bgBot: "#233954", floor: "#2d4869", line: "rgba(165,215,255,0.20)", tint: "#75b8eb", accent: "#b5e0ff" },
    6: { bgTop: "#111e2b", bgBot: "#1f3447", floor: "#2b465c", line: "rgba(195,235,255,0.22)", tint: "#9ad6f0", accent: "#d9f4ff" },
    7: { bgTop: "#1f1814", bgBot: "#30241c", floor: "#3d2f24", line: "rgba(220,160,95,0.18)", tint: "#cc864b", accent: "#f0b475" },
    8: { bgTop: "#1a1118", bgBot: "#291824", floor: "#331f2e", line: "rgba(215,120,160,0.18)", tint: "#c75d85", accent: "#f099b8" },
    9: { bgTop: "#12121a", bgBot: "#1e1f2c", floor: "#272938", line: "rgba(190,195,230,0.18)", tint: "#9ea4c7", accent: "#d5daff" },
    10: { bgTop: "#0c0910", bgBot: "#1a1221", floor: "#24192e", line: "rgba(235,190,120,0.20)", tint: "#e3b366", accent: "#ffe1a8" }
  };

  // -------------------------------------------------------------------------
  // DATA CADANGAN (MODE UJI MANDIRI SAJA)
  // Dipakai HANYA jika window.AeternaData tidak ada sama sekali. Jika data resmi
  // ada, seluruh pencarian membaca AeternaData dan data di bawah ini diabaikan
  // (tidak pernah dicampur). Skema & nama field mengikuti data_master.js.
  // -------------------------------------------------------------------------
  const FALLBACK_DYNAMIC_SCALING = { "1": 1.0, "2": 1.55, "3": 2.05, "4": 2.5 };

  const FALLBACK_CLASS_MULTS = {
    MOB:            { hp: 1.0, atk: 1.70, def: 1.0,  spdBase: 95,  spdPerZone: 5, spdPerIndex: 3, expPerZone: 40,  coinPerZone: 30  },
    ELITE:          { hp: 2.1, atk: 2.30, def: 1.15, spdBase: 95,  spdPerZone: 5, spdPerIndex: 3, expPerZone: 95,  coinPerZone: 65,  matEDropPct: 25, relicDropPct: 35 },
    MINI_BOSS:      { hp: 4.2, atk: 2.75, def: 1.20, spdBase: 95,  spdPerZone: 5, spdPerIndex: 3, expPerZone: 220, coinPerZone: 130, matEDropPct: 50, relicDropPct: 100 },
    EXTRA_BOSS:     { hp: 6.5, atk: 3.40, def: 1.25, spdBase: 95,  spdPerZone: 5, spdPerIndex: 3, expPerZone: 420, coinPerZone: 240 },
    LABYRINTH_BOSS: { hp: 8.5, atk: 2.45, def: 1.30, spdBase: 103, spdPerZone: 5, spdPerIndex: 3, expPerZone: 750, coinPerZone: 400 }
  };

  // Aturan Break, dorongan, dan giliran beruntun (P0 v3.10), salinan AeternaData.BREAK_RULES. Angka per tingkat
  // (ENEMY_TIER_DEFAULTS) sengaja TIDAK disalin ke sini: tanpa data = tanpa Break Gauge, 1 slot, tanpa zirah.
  const FALLBACK_BREAK_RULES = { maxPerAction: 2, weakBonus: 1, maxBrokenPerBattle: 2, brokenPushPct: 15, brokenDamagePct: 40, maxEnemyStreak: 3, maxSingleTargetStreak: 2 };

  // Cadangan uji mandiri saja (tanpa AeternaData): angka resmi di GUARD_CONFIG, STANCES, dan AILMENTS.
  const FALLBACK_GUARD_CONFIG = { dmgTakenMult: 0.60, windowMs: 25, fp: 1 };
  const FALLBACK_STANCES = {
    BALANCED: { tiers: { "1": { dmgMult: 1, dmgTakenMult: 1 } } },
    VANGUARD: { tiers: { "1": { dmgMult: 0.85, dmgTakenMult: 0.75 } } },
    ASSAULT: { tiers: { "1": { dmgMult: 1.3, dmgTakenMult: 1.35 } } },
    TEMPEST: { tiers: { "1": { dmgTakenOnFailParryMult: 1.15, critChainGain: 2, chainDmgBonus: [0, 0.15, 0.25, 0.35] } } }
  };
  const FALLBACK_AILMENTS = {
    BLEED: { dotPct: 0.08, bossDotPct: 0.03, maxTurns: 3, blockRegen: true },
    POISON: { dotPct: 0.07, bossDotPct: 0.03, defPct: -0.1, maxTurns: 3 },
    BLIND: { missPct: 25, maxTurns: 2 },
    WOUNDED: { atkPct: -0.15, healRecvPct: -0.25, maxTurns: 2 }
  };

  const FALLBACK_ARCHETYPES = {
    arch_beast:      { id: "arch_beast",      name: "Serigala Liar",     weak: ["SLASH"],                 resist: ["BLUNT"],           aiTags: ["AGGRO_HIGH", "BLEED"] },
    arch_skirmisher: { id: "arch_skirmisher", name: "Penjarah Goblin",   weak: ["PIERCE"],                resist: ["SLASH"],           aiTags: ["HP_LOW", "BLIND"] },
    arch_ooze:       { id: "arch_ooze",       name: "Lendir Rawa",       weak: ["BLUNT"],                 resist: ["PIERCE"],          aiTags: ["AOE_3T", "POISON"] },
    arch_armored:    { id: "arch_armored",    name: "Penjaga Berzirah",  weak: ["BLUNT"],  resist: ["SLASH", "PIERCE"], aiTags: ["AGGRO_HIGH", "DEF_PLUS_25"], defBonusPct: 25 },
    arch_insect:     { id: "arch_insect",     name: "Kalajengking",      weak: ["BLUNT"],                 resist: ["SLASH"],           aiTags: ["HP_LOW", "POISON"] },
    arch_undead:     { id: "arch_undead",     name: "Penjaga Makam",     weak: ["BLUNT"],                 resist: ["PIERCE"],          aiTags: ["AGGRO_HIGH", "WOUNDED"] },
    arch_avian:      { id: "arch_avian",      name: "Harpy Langit",      weak: ["PIERCE"],                resist: ["BLUNT"],           aiTags: ["EVA_PLUS_15", "AOE_3T"],     evaBonusPct: 15 },
    arch_brute:      { id: "arch_brute",      name: "Raksasa Batu",      weak: ["PIERCE"],                resist: ["BLUNT"],           aiTags: ["TELEGRAPH_3T", "WOUNDED"] },
    arch_mech:       { id: "arch_mech",       name: "Automaton",         weak: ["BLUNT"],  resist: ["SLASH"],           aiTags: ["ADAPT_DEF", "AOE_3T"] },
    arch_phantom:    { id: "arch_phantom",    name: "Bayangan Rekaman",  weak: ["SLASH", "PIERCE"],       resist: ["BLUNT"],           aiTags: ["HP_LOW", "DRAIN_FP"] },
    arch_pk:         { id: "arch_pk",         name: "Pemburu Crimson",   weak: ["PIERCE"],                resist: ["SLASH"],           aiTags: ["HP_LOW", "BLEED", "POISON"] },
    arch_colossus:   { id: "arch_colossus",   name: "Wyvern Darat",      weak: ["PIERCE"], resist: ["SLASH"],           aiTags: ["TELEGRAPH_3T", "AOE_3T"] }
  };

  const FALLBACK_BOSSES = {
    boss_l10:  { id: "boss_l10",  name: "Alpha Padang",       zone: 1,  archetypeId: "arch_beast",    weak: ["SLASH"],                resist: ["BLUNT"],  phaseGates: [50],         specialRules: ["PHASE_CUTSCENE_50_HOLLOW"] },
    boss_l20:  { id: "boss_l20",  name: "Ratu Rawa",          zone: 2,  archetypeId: "arch_ooze",     weak: ["SLASH", "BLUNT"],       resist: ["PIERCE"], phaseGates: [50],        specialRules: ["POISON_MIST_AOE_3T"],           breakGauge: 4, slots: 2 },
    boss_l30:  { id: "boss_l30",  name: "Penjaga Reruntuhan", zone: 3,  archetypeId: "arch_armored",  weak: ["BLUNT"], resist: ["SLASH"],  phaseGates: [50],       specialRules: ["MONOLITH_SEALS_3"],             breakGauge: 5, slots: 2 },
    boss_l40:  { id: "boss_l40",  name: "Arsitek Terbalik",   zone: 4,  archetypeId: "arch_phantom",  weak: ["PIERCE"],               resist: ["BLUNT"],  phaseGates: [50],        specialRules: ["ARENA_FLIP_AV_3T"],             breakGauge: 5, slots: 2 },
    boss_l50:  { id: "boss_l50",  name: "Leviathan Langit",   zone: 5,  archetypeId: "arch_colossus", weak: ["PIERCE"],               resist: ["SLASH"],  phaseGates: [66, 33],         specialRules: ["RAID_PRESSURE_DIVE"],           breakGauge: 5, slots: 2 },
    boss_l60:  { id: "boss_l60",  name: "Raja Beku",          zone: 6,  archetypeId: "arch_brute",    weak: ["BLUNT", "SLASH"],       resist: ["PIERCE"], phaseGates: [66, 33],        specialRules: ["BLIZZARD_DMG_PLUS_10"],         breakGauge: 5, slots: 2 },
    boss_l70:  { id: "boss_l70",  name: "Mesin Pembelajar",   zone: 7,  archetypeId: "arch_mech",     weak: ["BLUNT"], resist: ["SLASH"],  phaseGates: [66, 33],       specialRules: ["ADAPTIVE_DEF_REPEAT_SKILL"],    breakGauge: 5, slots: 2 },
    boss_l80:  { id: "boss_l80",  name: "Rekaman Kagerou",    zone: 8,  archetypeId: "arch_phantom",  weak: ["SLASH", "PIERCE"],      resist: ["BLUNT"],  phaseGates: [66, 33], specialRules: ["MIMIC_COPY"],                   breakGauge: 5, slots: 2 },
    boss_l90:  { id: "boss_l90",  name: "Penjaga Sunyi",      zone: 9,  archetypeId: "arch_pk",       weak: ["SLASH"],                resist: ["BLUNT"],  phaseGates: [66, 33],    specialRules: ["ISOLATION_1V1_AT_50"],          breakGauge: 6, slots: 2 },
    boss_l100: { id: "boss_l100", name: "Penguasa Tower",     zone: 10, archetypeId: "arch_colossus", weak: ["SLASH"],                resist: [],         phaseGates: [66, 33], specialRules: ["WEAKNESS_ROTATION_PER_PHASE"],  breakGauge: 6, slots: 3 }
  };

  const FALLBACK_SKILLS = {
    // --- SORA: Ranting 1 (Seni Pedang) ---
    sora_heavy: {
      id: "sora_heavy", owner: "sora", name: "Tebasan Pembelah", kind: "ACTIVE", fpCost: 2, cd: 0,
      effects: [{ tag: "DMG", scale: "MIGHT", dmgType: "SLASH", target: "SINGLE", hits: 1, power: 1.35 }, { tag: "BREAK", val: 1 }],
      milestoneLv5: { extraEffects: [{ tag: "DEBUFF", stat: "DEF", pct: -15, turns: 2, target: "ENEMY" }] },
      qte: { hits: 1, pattern: "SINGLE", perfectBonus: [] }
    },
    sora_cleave: {
      id: "sora_cleave", owner: "sora", name: "Tebasan Sapuan", kind: "ACTIVE", fpCost: 2, cd: 1,
      effects: [{ tag: "DMG", scale: "MIGHT", dmgType: "SLASH", target: "AOE", hits: 1, power: 1.15, flags: ["ANTI_FLANK"] }],
      milestoneLv5: { extraEffects: [{ tag: "BREAK", val: 1, target: "ALL_ENEMIES" }] },
      qte: { hits: 2, pattern: "DOUBLE", perfectBonus: [{ tag: "AV_SHIFT", target: "SELF", pct: -15 }] }
    },
    sora_parry_skill: {
      id: "sora_parry_skill", owner: "sora", name: "Tangkisan Balas", kind: "ACTIVE", fpCost: 2, cd: 2,
      effects: [{ tag: "COUNTER", turns: 1, power: 1.30, dmgType: "SLASH" }, { tag: "PARRY_MOD", windowMs: 60, turns: 1 }],
      milestoneLv5: { extraEffects: [{ tag: "BREAK", val: 1 }, { tag: "RESOURCE", type: "FP", delta: 1 }] },
      qte: { hits: 1, pattern: "SINGLE", perfectBonus: [{ tag: "BUFF", stat: "CRIT", pct: 100, turns: 1, target: "SELF" }] }
    },
    sora_thrust: {
      id: "sora_thrust", owner: "sora", name: "Tusukan Presisi", kind: "ACTIVE", fpCost: 2, cd: 0,
      effects: [{ tag: "DMG", scale: "AGI", dmgType: "PIERCE", target: "SINGLE", hits: 1, power: 1.30, ignoreDefPct: 15, critBonusPct: 15 }, { tag: "BREAK", val: 1 }],
      milestoneLv5: { extraEffects: [{ tag: "AILMENT", type: "BLEED", chance: 70, turns: 3, target: "ENEMY" }] },
      qte: { hits: 1, pattern: "SINGLE", perfectBonus: [{ tag: "AILMENT", type: "BLEED", chance: 100, turns: 3, target: "ENEMY" }] }
    },
    sora_guardbreak: {
      id: "sora_guardbreak", owner: "sora", name: "Pengendali Jarak", kind: "ACTIVE", fpCost: 2, cd: 1,
      effects: [{ tag: "DMG", scale: "MIGHT", dmgType: "BLUNT", target: "SINGLE", hits: 1, power: 1.20, flags: ["GUARD_BREAK"] }, { tag: "BREAK", val: 1 }, { tag: "DISPEL", target: "ENEMY", count: 1 }],
      milestoneLv5: { extraEffects: [{ tag: "BREAK", val: 1, target: "ALL_ENEMIES" }] },
      qte: { hits: 1, pattern: "HOLD_RELEASE", perfectBonus: [{ tag: "AV_SHIFT", target: "ENEMY", pct: 25 }] }
    },
    sora_apex: {
      id: "sora_apex", owner: "sora", name: "Teknik Puncak Pedang", kind: "ACTIVE", fpCost: 3, cd: 2,
      effects: [{ tag: "DMG", scale: "MIGHT", dmgType: "SLASH", target: "SINGLE", hits: 1, power: 1.95 }, { tag: "BREAK", val: 1 }],
      qte: { hits: 2, pattern: "DOUBLE", perfectBonus: [{ tag: "RESOURCE", type: "FP", delta: 1 }] }
    },
    // --- SORA: Ranting 4 (Dual Wielder) ---
    sora_dw_cross: {
      id: "sora_dw_cross", owner: "sora", name: "Tebasan Silang", kind: "ACTIVE", fpCost: 2, cd: 1, activeWhenLeftHand: "DUAL",
      effects: [{ tag: "DMG", scale: "AGI", dmgType: "SLASH", target: "MULTI", hits: 2, power: 0.80 }, { tag: "RESOURCE", type: "CHAIN", delta: 2 }],
      milestoneLv5: { extraEffects: [{ tag: "AV_SHIFT", target: "SELF", pct: -15 }] },
      qte: { hits: 2, pattern: "DOUBLE", perfectBonus: [] }
    },
    sora_dw_connect: {
      id: "sora_dw_connect", owner: "sora", name: "Double Connect", kind: "ACTIVE", fpCost: 3, cd: 2, activeWhenLeftHand: "DUAL", reqChain: 3, consumeChain: true,
      effects: [{ tag: "DMG", scale: "AGI", dmgType: "SLASH", target: "MULTI", hits: 2, power: 1.25 }, { tag: "BREAK", val: 1 }],
      qte: { hits: 2, pattern: "DOUBLE", perfectBonus: [{ tag: "CANCEL_TELEGRAPH", cancelNonUltTelegraph: true }] }
    },
    sora_dw_deflect: {
      id: "sora_dw_deflect", owner: "sora", name: "Tangkis Bilah Ganda", kind: "ACTIVE", fpCost: 2, cd: 2, activeWhenLeftHand: "DUAL",
      effects: [{ tag: "COUNTER", turns: 1, power: 1.35, dmgType: "SLASH" }, { tag: "RESOURCE", type: "CHAIN", delta: 1 }, { tag: "PARRY_MOD", windowMs: 70, turns: 1 }],
      qte: { hits: 2, pattern: "DOUBLE", perfectBonus: [{ tag: "RESOURCE", type: "FP", delta: 1 }] }
    },
    sora_dw_storm: {
      id: "sora_dw_storm", owner: "sora", name: "Tebasan Badai", kind: "ULTIMATE", fpCost: 6, cd: 99, activeWhenLeftHand: "DUAL", reqChain: 3, consumeChain: true,
      effects: [{ tag: "DMG", scale: "AGI", dmgType: "SLASH", target: "MULTI", hits: 4, power: 0.95 }, { tag: "BREAK", val: 1 }, { tag: "DISPEL", target: "ENEMY", count: 9 }],
      qte: { hits: 3, pattern: "TRIPLE", perfectBonus: [{ tag: "CANCEL_TELEGRAPH", cancelAllTelegraph: true }] }
    },
    // --- COMPANION (perwakilan, mode uji mandiri) ---
    shiori_lunge: {
      id: "shiori_lunge", owner: "shiori", name: "Tusukan Kilat", kind: "ACTIVE", fpCost: 2, cd: 0,
      effects: [{ tag: "DMG", scale: "AGI", dmgType: "PIERCE", target: "SINGLE", hits: 1, power: 1.30 }, { tag: "AV_SHIFT", target: "SELF", pct: -10 }],
      qte: { hits: 1, pattern: "SINGLE", perfectBonus: [{ tag: "BUFF", stat: "CRIT", pct: 30, turns: 1, target: "SELF" }] }
    },
    shiori_feint: {
      id: "shiori_feint", owner: "shiori", name: "Tusukan Penembus", kind: "ACTIVE", fpCost: 2, cd: 1,
      effects: [{ tag: "DMG", scale: "AGI", dmgType: "PIERCE", target: "SINGLE", hits: 1, power: 1.40, ignoreDefPct: 25 }, { tag: "BREAK", val: 1 }],
      qte: { hits: 2, pattern: "DOUBLE", perfectBonus: [{ tag: "DEBUFF", stat: "DEF", pct: -20, turns: 2, target: "ENEMY" }] }
    },
    shiori_u_slow: {
      id: "shiori_u_slow", owner: "shiori", name: "Bacaan Prediksi", kind: "ACTIVE", fpCost: 3, cd: 2,
      effects: [{ tag: "PARRY_MOD", feintSlowPct: 35, windowMs: 60, turns: 2, target: "ALL_ALLIES" }],
      qte: { hits: 1, pattern: "SINGLE", perfectBonus: [{ tag: "BUFF", stat: "CRIT", pct: 20, turns: 2, target: "ALL_ALLIES" }] }
    },
    toma_kesa: {
      id: "toma_kesa", owner: "toma", name: "Tebasan Kesa", kind: "ACTIVE", fpCost: 2, cd: 0,
      effects: [{ tag: "DMG", scale: "MIGHT", dmgType: "SLASH", target: "SINGLE", hits: 1, power: 1.40 }, { tag: "BREAK", val: 1 }],
      qte: { hits: 1, pattern: "SINGLE", perfectBonus: [] }
    },
    toma_sweep: {
      id: "toma_sweep", owner: "toma", name: "Sapuan Lebar", kind: "ACTIVE", fpCost: 2, cd: 1,
      effects: [{ tag: "DMG", scale: "MIGHT", dmgType: "SLASH", target: "AOE", hits: 1, power: 1.25, flags: ["ANTI_FLANK"] }],
      qte: { hits: 1, pattern: "SINGLE", perfectBonus: [{ tag: "AILMENT", type: "WOUNDED", chance: 70, turns: 2, target: "ALL_ENEMIES" }] }
    },
    nata_bash: {
      id: "nata_bash", owner: "nata", name: "Hantam Perisai", kind: "ACTIVE", fpCost: 2, cd: 0,
      effects: [{ tag: "DMG", scale: "MIGHT", dmgType: "BLUNT", target: "SINGLE", hits: 1, power: 1.20 }, { tag: "BREAK", val: 1 }],
      qte: { hits: 1, pattern: "SINGLE", perfectBonus: [{ tag: "AV_SHIFT", target: "ENEMY", pct: 15 }] }
    },
    nata_taunt: {
      id: "nata_taunt", owner: "nata", name: "Tahan Garis", kind: "ACTIVE", fpCost: 2, cd: 2,
      effects: [{ tag: "GUARD_COVER", mode: "TAUNT", turns: 2 }, { tag: "SHIELD", target: "SELF", scale: "END", power: 1.40, turns: 2 }],
      qte: { hits: 1, pattern: "SINGLE", perfectBonus: [{ tag: "BUFF", stat: "DEF", pct: 25, turns: 2, target: "SELF" }] }
    },
    kensei_slash: {
      id: "kensei_slash", owner: "kensei", name: "Tebasan Barisan", kind: "ACTIVE", fpCost: 2, cd: 0,
      effects: [{ tag: "DMG", scale: "MIGHT", dmgType: "SLASH", target: "SINGLE", hits: 1, power: 1.30 }, { tag: "RESOURCE", type: "SUPPORT_GAUGE", delta: 12 }],
      qte: { hits: 1, pattern: "SINGLE", perfectBonus: [] }
    },
    kensei_u_formguard: {
      id: "kensei_u_formguard", owner: "kensei", name: "Formasi Tahan Gempur", kind: "ACTIVE", fpCost: 3, cd: 3,
      effects: [{ tag: "GUARD_COVER", mode: "FORMATION_GUARD", mitigatePct: 40, turns: 1 }, { tag: "SHIELD", target: "ALL_ALLIES", scale: "END", power: 1.0, turns: 2 }],
      qte: { hits: 1, pattern: "SINGLE", perfectBonus: [{ tag: "CLEANSE", target: "ALL_ALLIES", count: 1 }] }
    },
    aoi_bandage: {
      id: "aoi_bandage", owner: "aoi", name: "Perban Darurat", kind: "ACTIVE", fpCost: 2, cd: 1,
      effects: [{ tag: "HEAL", target: "ALLY", pctMaxHp: 28, source: "FIELD_STIM" }, { tag: "CLEANSE", target: "ALLY", count: 1 }],
      qte: { hits: 1, pattern: "SINGLE", perfectBonus: [{ tag: "HEAL", target: "ALLY", pctMaxHp: 10, source: "FIELD_STIM" }] }
    },
    aoi_cut: {
      id: "aoi_cut", owner: "aoi", name: "Sayatan Nadi", kind: "ACTIVE", fpCost: 2, cd: 0,
      effects: [{ tag: "DMG", scale: "AGI", dmgType: "PIERCE", target: "SINGLE", hits: 1, power: 1.20 }, { tag: "AILMENT", type: "BLEED", chance: 70, turns: 3, target: "ENEMY" }],
      qte: { hits: 2, pattern: "DOUBLE", perfectBonus: [{ tag: "DEBUFF", stat: "ATK", pct: -15, turns: 2, target: "ENEMY" }] }
    },
    kite_slash: {
      id: "kite_slash", owner: "kite", name: "Tebasan Ringan", kind: "ACTIVE", fpCost: 2, cd: 0,
      effects: [{ tag: "DMG", scale: "AGI", dmgType: "SLASH", target: "SINGLE", hits: 1, power: 1.30 }, { tag: "AV_SHIFT", target: "SELF", pct: -15 }],
      qte: { hits: 1, pattern: "SINGLE", perfectBonus: [{ tag: "BUFF", stat: "CRIT", pct: 25, turns: 1, target: "SELF" }] }
    },
    bento_bonk: {
      id: "bento_bonk", owner: "bento", name: "Hantaman Gada", kind: "ACTIVE", fpCost: 2, cd: 0,
      effects: [{ tag: "DMG", scale: "MIGHT", dmgType: "BLUNT", target: "SINGLE", hits: 1, power: 1.30 }, { tag: "BREAK", val: 1 }],
      qte: { hits: 1, pattern: "SINGLE", perfectBonus: [{ tag: "AILMENT", type: "WOUNDED", chance: 60, turns: 2, target: "ENEMY" }] }
    },
    akane_strike: {
      id: "akane_strike", owner: "akane", name: "Pukulan Landasan", kind: "ACTIVE", fpCost: 2, cd: 0,
      effects: [{ tag: "DMG", scale: "MIGHT", dmgType: "BLUNT", target: "SINGLE", hits: 1, power: 1.40, flags: ["GUARD_BREAK"] }, { tag: "BREAK", val: 1 }],
      qte: { hits: 1, pattern: "HOLD_RELEASE", perfectBonus: [] }
    }
  };

  // PE-8b (D16): tidak ada daftar assist cadangan. Assist hanya dari encounter.assists (ID RAID_ASSISTS
  // yang diisi pemanggil) dan definisinya hanya dari AeternaData.RAID_ASSISTS.

  // Bentuk gambar prosedural per arketipe (visual saja, bukan aturan tempur).
  const ARCH_SHAPES = {
    arch_beast: "beast", arch_skirmisher: "humanoid", arch_ooze: "ooze", arch_armored: "knight",
    arch_insect: "insect", arch_undead: "humanoid", arch_avian: "avian", arch_brute: "brute",
    arch_mech: "mech", arch_phantom: "phantom", arch_pk: "humanoid", arch_colossus: "colossus"
  };

  // Aset yang benar-benar ada (PE-7). Hanya file di daftar ini yang diminta, agar tidak ada 404:
  // arena tanpa file -> z<zona>_plains -> gradien; lembar sprite tanpa file -> cadangan berikutnya.
  const KNOWN_ARENAS = { z1_plains: true, z1_forest: true, z1_dungeon: true, z1_boss: true };
  const KNOWN_MONSTER_SHEETS = {
    mon_z1_wolf: true, mon_z1_raider: true, mon_z1_slime: true, mon_z1_sentinel: true,
    mon_z1_raider_chief: true, mon_eboss_l5: true, mon_boss_l10: true
  };
  const KNOWN_CHAR_SHEETS = {
    sora: true, toma: true, nata: true, shiori: true, kensei: true,
    // Lembar NPC yang ada di repo (bisa dipakai lawan duel lewat DUELISTS[id].sprite).
    npc_blacksmith: true, npc_elder: true, npc_guard: true, npc_innkeeper: true, npc_merchant: true, npc_player: true, npc_villager: true
  };
  // Lembar tempur dan lembar jurus ada di AeternaData.BATTLE_SHEETS (P0 5.2d). Baris lembar tempur, indeks 0:
  // karakter (4 baris) dan bos (3 baris).
  const CHAR_ROW = { IDLE: 0, ATTACK: 1, GUARD: 2, HURT: 3 };
  const BOSS_ROW = { IDLE: 0, HURT: 1, DOWN: 2 };
  const RISE_FRAME = { row: 3, col: 3 };
  const DOWN_FRAME = { row: 3, col: 2 };
  const DOWN_FADE_ALPHA = 0.4; // tanpa lembar tempur: gambar lama dipudarkan (D129)
  const RISE_SEC = 0.9;
  // Ukuran tampil (dunia 720x1280): sel 96 x1,5 = 144, sel 128 x1,5 = 192; elite x1,15. Bos: displayPx di data.
  const MONSTER_PX = 144;
  const MONSTER_BOSS_PX = 192;
  const CHAR_DISPLAY_PX = 192;
  const ELITE_SCALE = 1.15;
  const FOOT_PCT = 0.0625; // titik kaki: bagian sel dari bawah, sama di semua lembar
  const DEFAULT_STRIKE_POINT = { xPct: 20, yPct: 55 };
  // Efek (P0 5.2e): ukuran = kelipatan displaySize pemiliknya; lama dalam ms, hanya tampilan.
  const FX_RULES = { ms: 180, longMs: { smoke: 460 }, scale: 0.75, critMult: 1.4, flyScale: { spit: 1.6 } };
  const FX_BY_DMG = { SLASH: "slash", PIERCE: "thrust", BLUNT: "blunt" };
  const FX_IN_LITE = { hit: true, parry: true, smoke: true }; // benda terbang selalu tampil
  const FALLBACK_SOLO_TEMPO = { spdPct: 15 };

  // name, healPct, cures, baseCd di sini hanya cadangan uji mandiri; nama tampil dan angka dibaca dari AeternaData.CONSUMABLES (getItemData).
  const ITEM_DEFS = {
    potion:      { id: "potion",      name: "Potion",      cat: "POT", desc: "Pulih 30% HP",            target: "ALLY", healPct: 30, baseCd: 3 },
    high_potion: { id: "high_potion", name: "High Potion", cat: "POT", desc: "Pulih 50% HP",            target: "ALLY", healPct: 50, baseCd: 3 },
    antidote:    { id: "antidote",    name: "Antidote",    cat: "MED", desc: "Hapus Poison & Blind",    target: "ALLY", cures: ["POISON", "BLIND"], baseCd: 2 },
    bandage:     { id: "bandage",     name: "Bandage",     cat: "MED", desc: "Hapus Bleed & +10% HP",   target: "ALLY", cures: ["BLEED", "WOUNDED"], healPct: 10, baseCd: 2 },
    smoke_bomb:  { id: "smoke_bomb",  name: "Smoke Bomb",  cat: "UTIL",desc: "Kabur 100% (non-Boss)",   target: "NONE" },
    // revivePct resmi juga dibaca dari AeternaData.CONSUMABLES.
    revive_item: { id: "revive_item", name: "Barang Kebangkitan", cat: "REVIVE", desc: "Rekan tumbang pulih 30% HP", target: "FALLEN", revivePct: 30 }
  };

  // =========================================================================
  // 2. UTILITAS TRUE RNG, FALLBACK AUDIO & FALLBACK SISTEM (P0 BAB 5.1-5.2)
  // =========================================================================
  function trueRandom() {
    if (global.crypto && global.crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      global.crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    }
    return Math.random();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  // Fallback Web Audio prosedural jika window.AudioFX belum dimuat
  let fallbackAudioCtx = null;
  function playSFX(id) {
    if (global.AudioFX && typeof global.AudioFX.playSFX === "function") {
      try { global.AudioFX.playSFX(id); return; } catch (_) {}
    }
    try {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      if (!fallbackAudioCtx) fallbackAudioCtx = new AC();
      if (fallbackAudioCtx.state === "suspended") fallbackAudioCtx.resume();
      const now = fallbackAudioCtx.currentTime;
      const osc = fallbackAudioCtx.createOscillator();
      const gain = fallbackAudioCtx.createGain();
      const presets = {
        slash:         { f1: 520, f2: 140, dur: 0.11, type: "sawtooth", vol: 0.12 },
        parry_perfect: { f1: 1180,f2: 1760,dur: 0.18, type: "triangle", vol: 0.18 },
        parry_guard:   { f1: 380, f2: 210, dur: 0.12, type: "square",   vol: 0.11 },
        crit:          { f1: 880, f2: 260, dur: 0.16, type: "sawtooth", vol: 0.16 },
        break:         { f1: 220, f2: 65,  dur: 0.28, type: "sawtooth", vol: 0.20 },
        hit:           { f1: 190, f2: 75,  dur: 0.10, type: "square",   vol: 0.12 },
        ui_click:      { f1: 640, f2: 740, dur: 0.05, type: "sine",     vol: 0.07 }
      };
      const p = presets[id] || presets.ui_click;
      osc.type = p.type;
      osc.frequency.setValueAtTime(p.f1, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, p.f2), now + p.dur);
      gain.gain.setValueAtTime(p.vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + p.dur);
      osc.connect(gain);
      gain.connect(fallbackAudioCtx.destination);
      osc.start(now);
      osc.stop(now + p.dur);
    } catch (_) {}
  }

  function playBGM(track) {
    if (global.AudioFX && typeof global.AudioFX.playBGM === "function") {
      try { global.AudioFX.playBGM(track); } catch (_) {}
    }
  }

  function playJingle(id) {
    if (global.AudioFX && typeof global.AudioFX.playJingle === "function") {
      try { global.AudioFX.playJingle(id); } catch (_) {}
    }
  }

  // Sistem dummy ringan HANYA untuk uji mandiri tanpa sistem.js (P0 Bab 5.2). Bila sistem.js dimuat,
  // Sistem asli selalu dipakai (state null = tidak ada permainan; tempur tidak dimulai). Dummy tidak menyimpan.
  function getSistemBridge() {
    if (global.Sistem) return global.Sistem;
    if (!global.__aeternaDummySistem) {
      const dummyState = {
        meta: { version: "3.0", mode: "STANDARD", autoTiming: false, savedAt: Date.now() },
        world: {
          day: 1, zone: 1, floor: 5, highestFloor: 10, locationType: "FLOOR",
          population: 10000, coins: 250, stress: 0, activeArc: "arc1",
          activeParty: ["sora"], activeDossier: null, unlockedMiniDungeons: [], clearedDungeons: []
        },
        roster: {
          sora: {
            id: "sora", name: "Sora", alive: true, recruited: true,
            lv: 5, exp: 0, statPoints: 0, sp: 2, hp: 165, maxHp: 165, fp: 8, maxFp: 8,
            stance: "BALANCED", leftHand: "FREE_HAND",
            stats: { might: 9, agi: 10, end: 8, ins: 7, res: 6 },
            skills: { sora_heavy: 2, sora_thrust: 2, sora_cleave: 1, sora_guardbreak: 1, sora_parry_skill: 1, sora_counter_mastery: 1 },
            equip: { weapon: "wpn_z1_u_sword", offhand: null, armor: "arm_z1_u_vest", acc: null }
          },
          shiori: {
            id: "shiori", name: "Shiori", alive: true, recruited: true, trust: 2,
            lv: 5, exp: 0, statPoints: 0, sp: 1, hp: 140, maxHp: 140, fp: 8, maxFp: 8,
            stats: { might: 6, agi: 12, end: 6, ins: 10, res: 7 },
            skills: { shiori_lunge: 2, shiori_feint: 1, shiori_u_slow: 1 },
            equip: { weapon: null, offhand: null, armor: null, acc: null }
          },
          toma: {
            id: "toma", name: "Toma", alive: true, recruited: true, trust: 2,
            lv: 5, exp: 0, statPoints: 0, sp: 1, hp: 175, maxHp: 175, fp: 8, maxFp: 8,
            stats: { might: 12, agi: 7, end: 10, ins: 5, res: 7 },
            skills: { toma_kesa: 2, toma_sweep: 1 },
            equip: { weapon: null, offhand: null, armor: null, acc: null }
          },
          nata: {
            id: "nata", name: "Nata", alive: true, recruited: true, trust: 2,
            lv: 5, exp: 0, statPoints: 0, sp: 1, hp: 190, maxHp: 190, fp: 8, maxFp: 8,
            stats: { might: 8, agi: 6, end: 12, ins: 6, res: 9 },
            skills: { nata_bash: 2, nata_taunt: 1 },
            equip: { weapon: null, offhand: null, armor: null, acc: null }
          }
        },
        inventory: {
          pouch: { potion: 6, high_potion: 2, antidote: 2, bandage: 2, smoke_bomb: 2, revive_item: 1 },
          storage: {}, materials: {}, gearBag: [], unappraised: []
        },
        flags: { UNIQUE_AWAKENED: true, DUAL_WIELDER: false }
      };
      global.__aeternaDummySistem = {
        _isDummy: true,
        state: dummyState,
        getDerivedStats: function (charId) {
          const c = dummyState.roster[charId] || dummyState.roster.sora;
          const s = c.stats || { might: 5, agi: 5, end: 5, ins: 5, res: 5 };
          const lv = c.lv || 1;
          const pouch = dataTable("BAG_LIMITS", {}).pouch || {};
          return {
            maxHp: c.maxHp || (100 + lv * 14 + s.end * 8),
            maxFp: c.maxFp || 8,
            atk: Math.round(28 + lv * 4 + s.might * 3.2 + s.agi * 1.4),
            def: Math.round(14 + lv * 2.2 + s.end * 2.5),
            spd: Math.round(102 + s.agi * 3.2),
            crit: Math.min(60, 8 + Math.round(s.agi * 0.8 + s.ins * 0.6)),
            eva: Math.min(45, 5 + Math.round(s.agi * 0.6)),
            res: Math.min(80, 10 + Math.round(s.res * 2.2)),
            pouchPotMax: pouch.potion || 0,
            pouchMedMax: pouch.med || 0,
            pouchReviveMax: pouch.revive || 0
          };
        },
        hasFlag: function (k) { return !!dummyState.flags[k]; },
        setFlag: function (k, v) { dummyState.flags[k] = v; }
      };
    }
    return global.__aeternaDummySistem;
  }

  // -------------------------------------------------------------------------
  // Pintu tunggal data tempur. Jika window.AeternaData ada, SEMUA pencarian
  // membaca kunci resmi (SKILLS, MONSTER_ARCHETYPES, LABYRINTH_BOSSES,
  // EXTRA_BOSSES, ENEMY_CLASS_MULTS, DYNAMIC_SCALING, RAID_ASSISTS) dan data
  // cadangan tidak pernah dipakai, termasuk saat satu entri tidak ketemu.
  // Data cadangan hanya aktif jika AeternaData tidak ada (mode uji mandiri).
  // -------------------------------------------------------------------------
  function hasOfficialData() {
    return !!global.AeternaData;
  }

  function dataTable(officialKey, fallbackTable) {
    const D = global.AeternaData;
    if (D) return D[officialKey] || {};
    return fallbackTable;
  }

  const missingReported = {};
  function reportMissing(kind, id) {
    if (!hasOfficialData()) return;
    const key = kind + ":" + id;
    if (missingReported[key]) return;
    missingReported[key] = true;
    if (global.console) console.warn("[Tempur] " + kind + " '" + id + "' tidak ada di AeternaData. Data cadangan tidak dipakai.");
  }

  function getSkillDef(skillId) {
    const def = dataTable("SKILLS", FALLBACK_SKILLS)[skillId] || null;
    if (!def) reportMissing("Skill", skillId);
    return def;
  }

  function getItemData(itemId) {
    return dataTable("CONSUMABLES", ITEM_DEFS)[itemId] || ITEM_DEFS[itemId] || {};
  }

  function getArchetypeDef(archId) {
    const table = dataTable("MONSTER_ARCHETYPES", FALLBACK_ARCHETYPES);
    if (table[archId]) return table[archId];
    reportMissing("Arketipe", archId);
    // Sama seperti AeternaData.helpers.buildEnemyInstance: ID tak dikenal memakai
    // arch_beast dari tabel yang sedang aktif (bukan dari data cadangan).
    return table.arch_beast || { id: archId, name: archId, weak: [], resist: [], aiTags: [] };
  }

  function getBossDef(bossId) {
    if (!bossId) return null;
    let def = null;
    if (hasOfficialData()) {
      const D = global.AeternaData;
      def = (D.LABYRINTH_BOSSES && D.LABYRINTH_BOSSES[bossId]) || (D.EXTRA_BOSSES && D.EXTRA_BOSSES[bossId]) || null;
    } else {
      def = FALLBACK_BOSSES[bossId] || null;
    }
    return def;
  }

  function getClassMult(classKey) {
    const table = dataTable("ENEMY_CLASS_MULTS", FALLBACK_CLASS_MULTS);
    if (table[classKey]) return table[classKey];
    reportMissing("Kelas musuh", classKey);
    return table.MOB || { hp: 1, atk: 1, def: 1, expPerZone: 0, coinPerZone: 0 };
  }

  // Break Gauge, slot, hpMult, zirah (P0 v3.10) dengan urutan sumber per nilai:
  // (1) isian musuh di encounter / objek peta, (2) data bos / duelist, (3) ENEMY_TIER_DEFAULTS[tier].
  // n = jumlah anggota party saat laga mulai, k = DYNAMIC_SCALING[n]. Break MINI_BOSS / EXTRA_BOSS /
  // LABYRINTH_BOSS = round(dasar x k); MOB dan ELITE tidak diskalakan. Slot = slotsByParty[n - 1]; isian lama
  // `slots` (satu angka, data bos Zona 2+) dibaca sebagai angka yang sama untuk semua ukuran party.
  // Tanpa angka sendiri di kode.
  const SCALED_BREAK_TIERS = { MINI_BOSS: 1, EXTRA_BOSS: 1, LABYRINTH_BOSS: 1 };
  function resolveBreakAndSlots(spec, def, tier, partySize) {
    const n = clamp(Math.floor(numOr(partySize, 1)), 1, 4);
    const tierDef = dataTable("ENEMY_TIER_DEFAULTS", {})[tier] || null;
    if (!tierDef) reportMissing("Bawaan tingkat (ENEMY_TIER_DEFAULTS)", tier);
    const sources = [["ENCOUNTER", spec], ["DEF", def], ["TIER", tierDef]];
    const pick = function (read, none) {
      for (let i = 0; i < sources.length; i++) {
        const v = sources[i][1] ? read(sources[i][1]) : null;
        if (v !== null) return { v: v, src: sources[i][0] };
      }
      return { v: none, src: "NONE" };
    };
    const num = function (key, min) {
      return function (o) { return typeof o[key] === "number" && isFinite(o[key]) && o[key] >= min ? o[key] : null; };
    };
    const g = pick(num("breakGauge", 1), 0); // tanpa data = tanpa Break Gauge (tidak bisa Broken)
    const s = pick(function (o) {
      const a = o.slotsByParty;
      if (Array.isArray(a) && a.length) {
        const v = a[Math.min(n, a.length) - 1];
        if (typeof v === "number" && v >= 1) return Math.floor(v);
      }
      return typeof o.slots === "number" && o.slots >= 1 ? Math.floor(o.slots) : null;
    }, 1);
    const hp = pick(function (o) { return typeof o.hpMult === "number" && o.hpMult > 0 ? o.hpMult : null; }, 1);
    const ar = pick(num("armorPct", 0), 0);
    return {
      breakGauge: SCALED_BREAK_TIERS[tier] ? Math.round(g.v * getDynamicScale(n)) : g.v,
      slots: s.v,
      hpMult: hp.v,
      armorPct: clamp(ar.v, 0, 100),
      breakSrc: g.src, slotSrc: s.src, hpMultSrc: hp.src, armorSrc: ar.src
    };
  }

  // Ukuran tampil musuh (P0 5.2b): isian encounter > data bos > spesies > ENEMY_TIER_DEFAULTS[tier].displayPx.
  // Tanpa isian: bos 192, mob 144, elite x1,15.
  function resolveDisplayPx(spec, bossDef, species, tier) {
    const own = [spec, bossDef, species, dataTable("ENEMY_TIER_DEFAULTS", {})[tier]].find(function (d) { return d && d.displayPx > 0; });
    if (own) return Math.round(own.displayPx);
    return Math.round((bossDef || BOSS_TIERS[tier] ? MONSTER_BOSS_PX : MONSTER_PX) * (tier === "ELITE" ? ELITE_SCALE : 1));
  }

  // SPD dasar musuh (PE-8d) dengan urutan sumber sama seperti Break (P0 Bab 10.12):
  // (1) isian spd musuh di encounter, (2) data bos / duelist (spd), (3) tabel per tingkat
  // ENEMY_CLASS_MULTS[tier]: spdBase + spdPerZone x zona laga (B.zone).
  // Sesudahnya (di buildEnemyUnit): + spdPerIndex x urutan musuh, lalu x statMod.spd spesies / duelist
  // dan x elite.statMod.spd. Tanpa angka SPD sendiri di kode.
  function resolveEnemySpd(spec, def, tier, zone) {
    const pickNum = function (v) { return typeof v === "number" && v > 0 ? v : null; };
    const mult = getClassMult(tier);
    const perIndex = typeof mult.spdPerIndex === "number" ? mult.spdPerIndex : 0;
    let spd = pickNum(spec && spec.spd);
    let spdSrc = "ENCOUNTER";
    if (spd === null && def) { spd = pickNum(def.spd); spdSrc = "DEF"; }
    if (spd === null) {
      spdSrc = "TIER";
      const baseS = pickNum(mult.spdBase);
      if (baseS !== null) {
        const perZone = typeof mult.spdPerZone === "number" ? mult.spdPerZone : 0;
        spd = baseS + perZone * Math.max(1, zone || 1);
      } else {
        reportMissing("SPD tingkat", tier);
        spd = 0; // tanpa data: SPD minimum (lihat getEffectiveStat), tanda data hilang
      }
    }
    return { spd: spd, spdPerIndex: perIndex, spdSrc: spdSrc };
  }

  function getBreakRules() {
    return dataTable("BREAK_RULES", FALLBACK_BREAK_RULES) || {};
  }

  function getGuardConfig() {
    return dataTable("GUARD_CONFIG", FALLBACK_GUARD_CONFIG) || {};
  }

  function getAilmentDef(type) {
    return dataTable("AILMENTS", FALLBACK_AILMENTS)[type] || {};
  }

  function getDynamicScale(partySize) {
    const v = dataTable("DYNAMIC_SCALING", FALLBACK_DYNAMIC_SCALING)[String(clamp(partySize, 1, 4))];
    return typeof v === "number" ? v : 1.0;
  }

  // Solo Tempo: SPD +spdPct% (bilangan bulat persen di data, dibagi 100 saat dipakai).
  function getSoloTempoSpdPct() {
    const st = dataTable("SOLO_TEMPO", FALLBACK_SOLO_TEMPO);
    return typeof st.spdPct === "number" ? st.spdPct : 0;
  }

  function getRaidAssistDef(assistId) {
    const def = dataTable("RAID_ASSISTS", {})[assistId] || null;
    if (!def) reportMissing("Raid Assist", assistId);
    return def;
  }

  function getRaidAssistName(def) {
    if (!def) return "";
    if (def.name) return def.name;
    const owners = Array.isArray(def.owners) && def.owners.length ? " (" + def.owners.join("/") + ")" : "";
    return (def.uniqueSkill || def.id) + owners;
  }

  // Tier musuh = kunci ENEMY_CLASS_MULTS. Tier kosong: boss_* = LABYRINTH_BOSS,
  // eboss_* = EXTRA_BOSS, duelistId = MINI_BOSS; penanda lama isMiniBoss / isElite = MINI_BOSS / ELITE;
  // selain itu MOB.
  function resolveEnemyTier(spec) {
    const table = dataTable("ENEMY_CLASS_MULTS", FALLBACK_CLASS_MULTS);
    if (spec.tier) {
      const key = String(spec.tier).toUpperCase();
      if (table[key]) return key;
    }
    const bid = spec.bossId ? String(spec.bossId) : "";
    if (bid.indexOf("boss_") === 0) return "LABYRINTH_BOSS";
    if (bid.indexOf("eboss_") === 0) return "EXTRA_BOSS";
    if (spec.duelistId) return "MINI_BOSS";
    if (spec.isMiniBoss) return "MINI_BOSS";
    if (spec.isElite) return "ELITE";
    return "MOB";
  }

  // Skill yang boleh tampil di menu tempur: punya biaya FP dan bukan PASSIVE / STANCE.
  function isBattleSkill(def) {
    return !!def && def.kind !== "PASSIVE" && def.kind !== "STANCE" &&
      typeof def.fpCost === "number" && Array.isArray(def.effects) && def.effects.length > 0;
  }

  // Jenis target skill diturunkan dari daftar efek dasarnya (data resmi tidak punya targetType).
  function getSkillTargetType(def) {
    const effs = (def && def.effects) || [];
    const singleEnemy = { SINGLE: 1, MULTI: 1, ENEMY: 1 };
    const needsEnemy = effs.some(function (e) {
      if (e.tag === "DMG") return !e.target || !!singleEnemy[e.target];
      if (e.tag === "BREAK") return !e.target || e.target === "ENEMY";
      return e.target === "ENEMY";
    });
    if (needsEnemy) return "ENEMY";
    if (effs.some(function (e) { return e.target === "ALLY"; })) return "ALLY";
    if (effs.some(function (e) { return e.target === "AOE" || e.target === "ALL_ENEMIES"; })) return "AOE";
    return "SELF";
  }

  // Biaya stimulan tambahan (stimCost) dari data skill; 0 bila tidak ada.
  function getSkillStimCost(def) {
    return Math.max(0, Math.round(numOr(def && def.stimCost, 0)));
  }

  function getSkillFpCost(actor, def) {
    // Tempest II: Double Connect 2 FP (aturan lama tempur, tidak diubah)
    if (def.id === "sora_dw_connect" && actor.skills && actor.skills.sora_dw_tempest >= 2) return 2;
    return def.fpCost || 0;
  }

  // Efek skill sesuai level. Power & ignoreDef efek utama (DMG/COUNTER pertama) dihitung HANYA oleh
  // Sistem.getSkillPower (PE-3a, N24: overridePower Lv5 = power akhir). Lv5 menambah extraEffects.
  // Salinan baru; data asli tidak diubah.
  function buildSkillEffects(def, skillLv) {
    const effs = (def.effects || []).map(function (e) { return Object.assign({}, e); });
    const main = effs.find(function (e) { return e.tag === "DMG" || e.tag === "COUNTER"; });
    const sis = global.Sistem;
    const sp = (main && sis && typeof sis.getSkillPower === "function") ? sis.getSkillPower(def.id, skillLv) : null;
    if (main && sp) {
      main.power = sp.power;
      main.ignoreDefPct = sp.ignoreDefPct;
    }
    const m = def.milestoneLv5;
    if (skillLv >= 5 && m) {
      (m.extraEffects || []).forEach(function (e) { effs.push(Object.assign({}, e)); });
    }
    return effs;
  }

  // Tekanan raid (aturan bos RAID_PRESSURE_DIVE; hazard zona APEX_PRESSURE untuk bos di zona itu):
  // ketukan AOE yang gagal memberi damage tekanan lewat dealDamageToUnit. Angka hanya dari data
  // (bos: pressurePct, zona: hazardPct, persen Max HP target); tanpa angka = aturan tidak aktif.
  const pressureReported = {};
  function resolvePressure(bossDef, rules) {
    if (!bossDef) return null;
    let rule = null, pct = null;
    if (rules.indexOf("RAID_PRESSURE_DIVE") >= 0) {
      rule = "RAID_PRESSURE_DIVE";
      pct = bossDef.pressurePct;
    } else {
      const z = dataTable("ZONES", {})[String(bossDef.zone || B.zone)];
      if (z && z.hazard === "APEX_PRESSURE") { rule = "APEX_PRESSURE"; pct = z.hazardPct; }
    }
    if (!rule) return null;
    if (typeof pct === "number" && pct > 0) return { rule: rule, pct: pct };
    if (!pressureReported[rule] && global.console && hasOfficialData()) {
      pressureReported[rule] = true;
      console.info("[Tempur] " + rule + ": angka tekanan belum ada di data; aturan tidak aktif.");
    }
    return { rule: rule, pct: 0 };
  }

  function hasRule(u, rule) {
    return !!(u && u.specialRules && u.specialRules.indexOf(rule) >= 0);
  }

  // Tempur uji (encounter.devTest, hanya dari panel TES): jalur tempur sama,
  // tetapi tidak menulis Sistem.state dan tidak menerapkan hasil ke save.
  function isDevTest() {
    return Boolean(B.encounter && B.encounter.devTest);
  }

  function getBattlePouch(sis) {
    if (!sis || !sis.state) return null;
    if (isDevTest()) {
      if (!B.devPouch) {
        const src = (sis.state.inventory && sis.state.inventory.pouch) || {};
        B.devPouch = Object.assign({}, src);
      }
      return B.devPouch;
    }
    return sis.state.inventory && sis.state.inventory.pouch;
  }

  // =========================================================================
  // 3. MANAJER SPRITE DENGAN PROCEDURAL FALLBACK (P0 BAB 5.1)
  // =========================================================================
  const spriteCache = {};
  function getSprite(key, path) {
    if (!spriteCache[key]) {
      const entry = { img: new Image(), loaded: false, failed: false, ready: null };
      // ready: selesai saat gambar siap digambar atau gagal (penyiapan di balik kartu tempat).
      entry.ready = new Promise(function (resolve) {
        entry.img.onload = function () {
          entry.loaded = true;
          entry.img.decode().then(resolve, resolve);
        };
        entry.img.onerror = function () { entry.failed = true; resolve(); };
      });
      entry.img.src = path;
      spriteCache[key] = entry;
    }
    return spriteCache[key];
  }

  // =========================================================================
  // 4. STATE ENGINE TEMPUR (SINGLETON TERISOLASI)
  // =========================================================================
  const B = {
    active: false,
    paused: false,
    sessionId: 0,
    rafId: 0,
    turnTimerId: 0,
    finishTimerId: 0,
    timers: [],
    lastTs: 0,
    time: 0,
    hitStopMs: 0,
    shakeTime: 0,
    shakeMag: 0,

    canvas: null,
    ctx: null,
    elTimeline: null,
    elLog: null,
    elActions: null,
    elParry: null,
    elPanel: null,
    elParty: null,
    partySig: "",
    hudRects: [], // letak bilah dan nama di layar pada bingkai terakhir (untuk nama musuh dan uji)

    encounter: null,
    onFinish: null,
    zone: 1,
    floor: 1,
    isSolo: false,
    supportGauge: 0,
    supportGaugeOn: false, // PE-8b: hanya bila encounter.supportGauge true dan assists tidak kosong
    assists: [],
    turnCount: 0,
    // Duel (PE-8b): { limitPct } dari encounter.duel; duelVitals = HP/FP Sora sebelum duel.
    duel: null,
    duelVitals: null,
    lastAssist: null,

    allies: [],
    enemies: [],
    ctbTokens: [], // { uid, unit, av, slotIndex }
    activeUnit: null,
    selectedEnemyUid: null,

    phase: "IDLE", // IDLE | PLAYER_INPUT | QTE_RUN | ANIMATING | ENEMY_PARRY | PHASE_PAUSE | ENDED
    // Jeda gerbang fase bos (K4)
    pendingGate: null, // gerbang fase yang terlewati, menunggu aksi pemicunya selesai: { boss, phaseNum, gateIdx }
    heldTurn: false,
    tickedToken: null, // token bos yang awal gilirannya (DoT) sudah dihitung sebelum tertahan gerbang fase
    devPouch: null,
    soraTurns: 0,     // giliran Sora yang sudah dimulai di laga ini (tutorial)
    tutorHold: false, // tutorial sedang tampil: waktu laga berhenti
    heldFrameTs: 0,
    introHold: false, // transisi masuk laga masih tampil: waktu laga belum berjalan
    retrySnapshot: null, // Sistem.takeBattleSnapshot sebelum laga (encounter.retry SELF)
    retryChoice: null,   // { mode, payload, shown }: menunggu Ulangi / Mundur
    losing: false,       // layar kalah (P0 5.9f): arena kelabu, sorot ke Sora
    loseT: 0,
    resultShown: false,  // panel menang sedang tampil
    submenu: "ROOT", // ROOT | SKILL | ITEM | TARGET_ENEMY | TARGET_ALLY | STANCE | ASSIST
    turnLog: "",     // log giliran sebelum daftar pilihan dibuka, dikembalikan oleh "Kembali"
    pendingAction: null,

    // Parry ketukan (serangan musuh yang sedang berjalan) & hasil terakhir (uji)
    parry: null,
    lastParry: null,
    breakAction: null, // pencatat Break per aksi
    singleStreak: { uid: null, count: 0 }, // serangan SINGLE beruntun ke satu anggota (semua musuh)
    actionSeq: 0,      // nomor aksi berjalan (gerbang fase: sisa damage aksi yang sama hangus)
    phaseGateLog: [],  // gerbang fase yang terlewati (uji & laporan)
    shiftLog: [],      // shift musuh yang terpicu
    bannerQueue: [],
    dmgLog: [],          // hit efek DMG terakhir { target, dmg, bonusPct, isCrit }
    gameMode: "STANDARD", // STANDARD | IRONMAN (Mode Aeterna/Ironman): pilih revive atau deathSave
    scaleByZoneReported: false,
    lastSimTs: 0,
    manualClock: false, // uji: simulasi hanya maju lewat Tempur._test.step
    manualPendingTurn: 0,

    // Arena 4 lapis, tampilan & kamera
    arena: null,
    view: null,
    cam: { x: 0, y: 0, tx: 0, ty: 0 },
    // Active Skill QTE state
    qte: null,

    // Efek visual
    floats: [],
    particles: [],
    slashes: [],
    fx: [], // efek lembar fx_battle yang sedang tampil
    banner: null,

    // Logika khusus Boss / PK
    lastSoraSkillId: null,
    lastSoraSkillHits: 1,
    hazardChimeSnare: 0,
    blizzardActive: false,
    isolated1v1: false,
    benchedAllies: [],
    downed: [], // anggota yang sudah tumbang sebelum laga: hanya digambar, bukan bagian B.allies (D129)

    // Cooldown Pouch global per-battle
    potCd: 0,
    medCd: 0,

    // Rekap hadiah
    expTotal: 0,
    drops: [],
    bossClearedId: null,

    // Mode Aeterna (Ironman, P1 Bab 1.2): HP Sora 0 langsung mengakhiri tempur (DEFEAT)
    ironman: false,
    soraFellIronman: false
  };

  function clearAllTimers() {
    if (B.turnTimerId) {
      clearTimeout(B.turnTimerId);
      B.turnTimerId = 0;
    }
    if (B.finishTimerId) {
      clearTimeout(B.finishTimerId);
      B.finishTimerId = 0;
    }
    for (let i = 0; i < B.timers.length; i++) {
      clearTimeout(B.timers[i]);
    }
    B.timers.length = 0;
  }

  function scheduleTimer(fn, ms) {
    const sid = B.sessionId;
    const id = setTimeout(function () {
      const idx = B.timers.indexOf(id);
      if (idx >= 0) B.timers.splice(idx, 1);
      if (B.sessionId !== sid || !B.active) return;
      fn();
    }, ms);
    B.timers.push(id);
    return id;
  }

  function scheduleNextTurn(ms) {
    if (B.turnTimerId) {
      clearTimeout(B.turnTimerId);
      B.turnTimerId = 0;
    }
    if (B.manualClock) {
      // Mode uji: giliran berikut hanya dicatat, dijalankan lewat Tempur._test.nextTurn.
      B.manualPendingTurn = ms || 1;
      return 0;
    }
    const sid = B.sessionId;
    B.turnTimerId = setTimeout(function () {
      B.turnTimerId = 0;
      if (B.sessionId !== sid || !B.active) return;
      advanceTurn();
    }, ms);
    return B.turnTimerId;
  }

  function resetBattleState() {
    B.active = false;
    B.paused = false;
    B.lastTs = 0;
    B.time = 0;
    B.hitStopMs = 0;
    B.shakeTime = 0;
    B.shakeMag = 0;

    B.encounter = null;
    B.onFinish = null;
    B.isSolo = false;
    B.supportGauge = 0;
    B.supportGaugeOn = false;
    B.assists = [];
    B.turnCount = 0;
    B.duel = null;
    B.duelVitals = null;
    B.lastAssist = null;

    B.allies = [];
    B.enemies = [];
    B.ctbTokens = [];
    B.activeUnit = null;
    B.selectedEnemyUid = null;

    B.phase = "IDLE";
    B.pendingGate = null;
    B.heldTurn = false;
    B.tickedToken = null;
    B.devPouch = null;
    B.soraTurns = 0;
    B.tutorHold = false;
    B.introHold = false;
    B.heldFrameTs = 0;
    B.retrySnapshot = null;
    B.retryChoice = null;
    B.losing = false;
    B.loseT = 0;
    B.resultShown = false;
    B.submenu = "ROOT";
    B.pendingAction = null;
    B.parry = null;
    B.lastParry = null;
    B.breakAction = null;
    B.singleStreak = { uid: null, count: 0 };
    B.actionSeq = 0;
    B.phaseGateLog = [];
    B.shiftLog = [];
    B.bannerQueue = [];
    B.dmgLog = [];
    B.gameMode = "STANDARD";
    B.lastSimTs = 0;
    B.manualClock = false;
    B.manualPendingTurn = 0;
    B.qte = null;

    B.arena = null;
    B.view = null;
    B.cam = { x: 0, y: 0, tx: 0, ty: 0 };

    B.floats = [];
    B.particles = [];
    B.slashes = [];
    B.fx = [];
    B.banner = null;

    B.lastSoraSkillId = null;
    B.lastSoraSkillHits = 1;
    B.hazardChimeSnare = 0;
    B.blizzardActive = false;
    B.isolated1v1 = false;
    B.benchedAllies = [];
    B.downed = [];

    B.potCd = 0;
    B.medCd = 0;

    B.expTotal = 0;
    B.drops = [];
    B.bossClearedId = null;

    B.ironman = false;
    B.soraFellIronman = false;
  }

  function resetBattleDOM() {
    if (B.elTimeline) {
      B.elTimeline.innerHTML = "";
      B.elTimeline.hidden = false;
      B.elTimeline.style.display = "";
    }
    if (B.elLog) {
      B.elLog.textContent = "";
      B.elLog.hidden = false;
      B.elLog.style.display = "";
    }
    if (B.elActions) {
      B.elActions.innerHTML = "";
      B.elActions.hidden = false;
      B.elActions.style.display = "";
    }
    if (B.elParry) {
      B.elParry.hidden = true;
      B.elParry.disabled = true;
      B.elParry.textContent = "Tangkis";
    }
  }

  // =========================================================================
  // 5. KONSTRUKTOR UNIT PARTY & MUSUH (DYNAMIC SCALING & SOLO TEMPO)
  // =========================================================================
  function getWeaponDmgType(charId) {
    const map = {
      sora: "SLASH", shiori: "PIERCE", toma: "SLASH", nata: "BLUNT",
      kensei: "SLASH", aoi: "PIERCE", kite: "SLASH", bento: "BLUNT", akane: "BLUNT"
    };
    return map[charId] || "SLASH";
  }

  function buildPartyUnit(charId, idx, totalParty, sis) {
    const raw = sis.state.roster[charId];
    if (!raw || raw.alive === false) return null;
    const d = sis.getDerivedStats ? sis.getDerivedStats(charId) : {
      maxHp: raw.maxHp || 120, maxFp: raw.maxFp || 8, atk: 30, def: 15, spd: 100, crit: 10, eva: 5, res: 10
    };
    const skillsObj = raw.skills || {};
    const isSoloSora = (totalParty === 1 && charId === "sora");

    // Stat dasar (maxHp, ATK, DEF, SPD, CRIT, EVA, RES) = Sistem.getDerivedStats apa adanya: di sana
    // level, atribut, gear, efek unik gear, dan pasif STAT_MOD dihitung tepat sekali (PE-8d). Di sini
    // hanya pengubah yang berlaku selama tempur: Solo Tempo (di bawah); stance, buff/debuff, aura
    // PARTY_AURA, ON_LOW_HP_n, Exposed, dll. di getEffectiveStat dan saat dipakai.
    const soloSpdPct = isSoloSora ? getSoloTempoSpdPct() : 0; // Solo Tempo: SPD +spdPct% (bilangan bulat persen)
    // PE-8b-2: feintSlowPct, reflectPct, failMitigatePct, fpOnParry dan hook parry (ON_PARRY_BEAT /
    // ON_FULL_PARRY) dibaca dari SKILLS saat dipakai (getPassiveParryMod / getParryHooks), bukan di sini.
    let passiveWindowMs = 0;
    let passiveRipostePct = 0;
    let passiveIgnoreDef = 0;
    let stimQuota = 0;
    let passiveBluntPct = 0;
    let passiveDotReducePct = 0;
    let passiveHealEffPct = 0;

    // Pengubah tempur dari SKILLS milik karakter ini (Lv dari roster, activeWhenLeftHand dihormati), bukan
    // stat: STAT_MOD ignoreDefPct / bluntDmgPct / dotDmgReducePct, PARRY_MOD pasif (windowMs,
    // ripostePowerPct), FIELD_MOD (kuota stimulan, efektivitas Heal). Kunci stat STAT_MOD (atk/def/maxHp %,
    // spd/crit/eva/res, ins) tidak dibaca di sini: sudah di Sistem.getDerivedStats.
    forEachAlwaysOnEffect({ side: "ALLY", skills: skillsObj, leftHand: raw.leftHand }, function (e, lv, def) {
      if (def.owner && def.owner !== charId) return;
      if (e.tag === "PASSIVE_HOOK" && e.trigger === "STAT_MOD") {
        passiveIgnoreDef += lvValue(e, "ignoreDefPct", lv);
        passiveBluntPct += lvValue(e, "bluntDmgPct", lv);
        passiveDotReducePct += lvValue(e, "dotDmgReducePct", lv);
      } else if (e.tag === "PARRY_MOD") {
        passiveWindowMs += lvValue(e, "windowMs", lv);
        passiveRipostePct += lvValue(e, "ripostePowerPct", lv);
      } else if (e.tag === "FIELD_MOD") {
        stimQuota += lvValue(e, "fieldStimQuota", lv); // Tas Triage Khusus: kuota stimulan per laga
        passiveHealEffPct += lvValue(e, "healEffPct", lv); // efektivitas Heal yang dilakukan unit ini
      }
    });

    // Efek unik gear (Parry Window, Riposte, ignoreDef): nilai Sistem = pasif skill + gear, dan pasif skill
    // di atas dibaca dari SKILLS yang sama, jadi bagian skill dikurangkan agar gear dan skill masing-masing
    // terhitung tepat sekali.
    const gearParryWindow = Math.max(0, (Number(d.parryWindowBonus) || 0) - passiveWindowMs);
    const gearRipostePct = Math.max(0, (Number(d.riposteBonusPct) || 0) - passiveRipostePct);
    const gearIgnoreDefPct = Math.max(0, (Number(d.ignoreDefPct) || 0) - passiveIgnoreDef);

    const statBonus = d.statBonus || {};
    const stanceTier = skillsObj.sora_stance_3 ? 3 : (skillsObj.sora_stance_2 ? 2 : 1);
    const maxHp = Math.max(1, Math.round(d.maxHp));
    const curHp = raw.hp != null ? clamp(Math.round(raw.hp), 1, maxHp) : maxHp;
    const maxFp = d.maxFp || 8;
    const rawFp = raw.fp != null ? clamp(Math.round(raw.fp), 0, maxFp) : maxFp;
    // FP Awal gear (startFpBonus): ditambahkan tiap awal laga, maksimal maxFp. Encounter skipStartFp (gelombang
    // Trap Zone kedua dst.) melewatinya. Ulangi membangun unit lagi dari snapshot, jadi bonus tidak menumpuk.
    const startFp = B.encounter && B.encounter.skipStartFp ? 0 : Math.max(0, Math.round(Number(d.startFpBonus) || 0));
    const curFp = Math.min(maxFp, rawFp + startFp);

    return {
      uid: "ally_" + charId,
      id: charId,
      name: raw.name || charId,
      side: "ALLY",
      alive: true,
      lv: raw.lv || 1,
      hp: curHp,
      maxHp: maxHp,
      fp: curFp,
      maxFp: maxFp,
      shield: 0,
      shieldTurns: 0,
      chain: 0,
      stance: raw.stance || "BALANCED",
      stanceTier: stanceTier,
      leftHand: raw.leftHand || "FREE_HAND",
      dmgType: getWeaponDmgType(charId),
      stats: raw.stats || { might: 5, agi: 5, end: 5, ins: 5, res: 5 },
      baseAtk: Math.round(d.atk),
      baseDef: Math.round(d.def),
      baseSpd: Math.round(d.spd * (1 + soloSpdPct / 100)),
      baseCrit: d.crit,
      baseEva: d.eva,
      baseRes: d.res,
      skills: skillsObj,
      // Jeda skill per karakter per skill, hanya di memori tempur ini (tidak ke state/save).
      // cooldowns[id] = sisa giliran milik unit ini yang masih terkunci.
      // cooldownsFresh[id] = baru dipasang pada giliran ini; tidak dikurangi di awal
      // giliran berikutnya agar giliran itu benar-benar terkunci.
      cooldowns: {},
      cooldownsFresh: {},
      buffs: [],
      ailments: [],
      guarding: false,
      tauntTurns: 0,
      formationGuard: { turns: 0, pct: 0 },
      counter: null,
      tempParryMod: null,
      // Razor Timing Lv 3: crit pasti di giliran berikutnya (critNextTurn -> guaranteedCritTurn = nomor giliran).
      critNextTurn: false,
      guaranteedCritTurn: -1,
      // Garis Takdir (PARRY_MOD.autoFullParryCharges): serangan berikutnya ke unit ini otomatis tertangkis penuh.
      autoFullParry: 0,
      balanced3Used: false, // Balanced III: satu ketukan gagal tanpa damage, sekali per laga
      tempest2SaveUsed: false,
      soloTempo: isSoloSora,
      gearParryWindow: gearParryWindow,
      // Pose baris 5 (D51a): aksi terakhir { col, until } (1 menyerang, 2 menangkis, 3 terkena).
      poseAct: null,
      passives: {
        windowMs: passiveWindowMs,
        // Riposte dan ignoreDef = pasif skill + efek unik gear (ue_wpn_riposte, ue_wpn_ignoredef).
        ripostePct: passiveRipostePct + gearRipostePct,
        ignoreDef: passiveIgnoreDef + gearIgnoreDefPct,
        bluntDmgPct: passiveBluntPct,
        dotReducePct: passiveDotReducePct,
        healEffPct: passiveHealEffPct,
        // Efek unik gear ue_wpn_break1 (Sistem.getDerivedStats uniqueMods): damage ke musuh Broken.
        dmgVsBrokenPct: Math.max(0, Number(d.uniqueMods && d.uniqueMods.dmgVsBrokenPct) || 0),
        // ue_wpn_bleed (senjata + perisai dijumlahkan Sistem) dan ue_arm_regen.
        bleedChancePct: Math.max(0, Number(d.uniqueMods && d.uniqueMods.bleedChancePct) || 0),
        regenPct2t: Math.max(0, Number(d.uniqueMods && d.uniqueMods.regenPct2t) || 0),
        // Bonus stat P0 v3.13 (AeternaData.STAT_RULES, dihitung Sistem): Endurance, Resolve, Insight.
        endDmgPct: numOr(statBonus.hpDmgPct, 0),
        endMinHpPct: numOr(statBonus.hpDmgMinPct, 0),
        resRipostePct: numOr(statBonus.ripostePct, 0),
        basicFp: numOr(statBonus.basicFp, 0),
        critDmgPct: numOr(statBonus.critDmgPct, BASE_CRIT_DMG_PCT)
      },
      // ue_arm_immune1: menahan satu BLEED / POISON per laga. Ulangi membangun unit lagi, jadi kembali utuh.
      dotImmune: !!(d.uniqueMods && d.uniqueMods.immuneFirstDot),
      turnsTaken: 0, // giliran milik unit ini sejak laga mulai (ue_arm_regen: tiap giliran kedua)
      // Biaya stimulan (stimCost) per laga: kuota dari FIELD_MOD fieldStimQuota pasif milik unit ini.
      stimLeft: Math.max(0, Math.round(stimQuota)),
      oncePerBattleUsed: {},
      // Posisi visual & animasi
      homeX: 0, homeY: 0, x: 0, y: 0,
      animOffsetX: 0, animOffsetY: 0, flash: 0, hurtShake: 0,
      // Lembar 4x5 (sel 128), baris 5 = pose tempur. Karakter tanpa lembar: gambar prosedural.
      sheetKeys: KNOWN_CHAR_SHEETS[charId] ? ["char_" + charId] : [],
      displaySize: CHAR_DISPLAY_PX
    };
  }

  function buildEnemyUnit(spec, idx, partySize, sis) {
    let bossDef = spec.bossId ? getBossDef(spec.bossId) : null;
    if (!bossDef && spec.bossId && spec.bossDefFrom && isDevTest()) {
      // Bos uji sementara: salinan definisi bos resmi di memori (AeternaData tidak diubah).
      const src = getBossDef(spec.bossDefFrom);
      bossDef = src ? JSON.parse(JSON.stringify(src)) : null;
    }
    if (!bossDef && spec.bossId) reportMissing("Bos", spec.bossId);
    // Lawan duel (PE-8b): definisi dari AeternaData.DUELISTS[duelistId].
    const duelist = !bossDef && spec.duelistId ? getDuelistDef(spec.duelistId) : null;
    const specSpecies = !bossDef && !duelist && spec.speciesId ? getSpeciesDef(spec.speciesId) : null;
    if (!bossDef && !duelist && spec.speciesId && !specSpecies) reportMissing("Spesies", spec.speciesId);
    const archId = (bossDef && bossDef.archetypeId) || (duelist && duelist.archetypeId) || spec.archetypeId ||
      (specSpecies && specSpecies.archetypeId) || (duelist ? "arch_skirmisher" : "arch_beast");
    const arch = getArchetypeDef(archId);
    const L = Math.max(1, spec.level || sis.state.world.floor || 1);
    // Zona laga = zona lantai (B.zone), bukan level musuh: elite Lantai 10 berlevel 11 tetap Zona 1 (HP, SPD, EXP, drop).
    const Z = B.zone;

    const tier = resolveEnemyTier(spec);

    // Spesies (PE-7): speciesId dari encounter, atau keluarga (arketipe) + zona + tier lewat
    // AeternaData.helpers.resolveSpecies. Bos memakai definisinya sendiri (tanpa spesies).
    let speciesId = specSpecies ? spec.speciesId : null;
    if (!bossDef && !duelist && !speciesId) {
      const H = global.AeternaData && global.AeternaData.helpers;
      if (H && typeof H.resolveSpecies === "function") speciesId = H.resolveSpecies(archId, Z, tier) || null;
    }
    const species = speciesId ? getSpeciesDef(speciesId) : null;
    const isElite = tier === "ELITE";
    const isMiniBoss = tier === "MINI_BOSS";
    let moveIds = null;
    let tempoMult = 1;
    if (bossDef && Array.isArray(bossDef.moves) && bossDef.moves.length) {
      moveIds = bossDef.moves.slice();
    } else if (duelist && Array.isArray(duelist.moves) && duelist.moves.length) {
      moveIds = duelist.moves.slice();
    } else if (species && Array.isArray(species.moves) && species.moves.length) {
      moveIds = species.moves.slice();
      // Elite dan mini bos dari spesies: jurus spesies + elite.addMoves. tempoMult elite hanya untuk ELITE.
      if ((isElite || isMiniBoss) && species.elite && Array.isArray(species.elite.addMoves)) {
        moveIds = moveIds.concat(species.elite.addMoves.filter(function (m) { return moveIds.indexOf(m) < 0; }));
      }
      if (isElite && species.elite && species.elite.tempoMult > 0) tempoMult = species.elite.tempoMult;
    }
    // Shift (P0 Bab 6.5): dari data bos / duelist / spesies; berlaku sekali sampai tempur selesai.
    const shiftSrc = (bossDef && bossDef.shift) || (duelist && duelist.shift) || (species && species.shift) || null;
    const shiftDef = shiftSrc && typeof shiftSrc === "object" && (shiftSrc.on === "AFTER_BROKEN" || shiftSrc.on === "HP_BELOW")
      ? JSON.parse(JSON.stringify(shiftSrc)) : null;
    const isLabBoss = tier === "LABYRINTH_BOSS";
    const mult = getClassMult(tier);

    const baseHp = 75 + L * 28 + Z * Z * 18;
    const baseAtk = 18 + L * 4.2;
    const baseDef = 10 + L * 2.6;
    const spdInfo = resolveEnemySpd(spec, bossDef || duelist, tier, Z);

    // Stat = pengali ENEMY_CLASS_MULTS[tier] x statMod spesies / duelist (kosong = 1)
    // x elite.statMod (hanya tier ELITE, sama seperti elite.tempoMult).
    const statMod = (duelist && duelist.statMod) || (species && species.statMod) || {};
    const eliteMod = (isElite && species && species.elite && species.elite.statMod) || {};
    const sm = function (k) {
      const v = statMod[k], ev = eliteMod[k];
      return (typeof v === "number" && v > 0 ? v : 1) * (typeof ev === "number" && ev > 0 ? ev : 1);
    };
    const scaleN = getDynamicScale(partySize);
    const bs = resolveBreakAndSlots(spec, bossDef || duelist, tier, partySize);
    const maxHp = Math.round(baseHp * mult.hp * scaleN * bs.hpMult * sm("hp"));
    let atk = Math.round(baseAtk * mult.atk * sm("atk"));
    let def = Math.round(baseDef * mult.def * sm("def"));
    let spd = Math.round((spdInfo.spd + idx * spdInfo.spdPerIndex) * sm("spd"));
    let maxBreak = bs.breakGauge;
    const slots = bs.slots;

    const aiTags = (arch.aiTags || []).slice();
    if (arch.defBonusPct) def = Math.round(def * (1 + arch.defBonusPct / 100));

    // Dossier Boss aktif (P0 Bab 2 & P2 Bab 4.3). Blind Fight (blindFight / BLIND_FIGHT): tanpa Dossier.
    const blindFight = !!(bossDef && (bossDef.blindFight === true ||
      (Array.isArray(bossDef.specialRules) && bossDef.specialRules.indexOf("BLIND_FIGHT") >= 0)));
    const dossier = sis.state.world.activeDossier;
    let dossierDefDown = false;
    if (dossier && spec.bossId && dossier.bossId === spec.bossId && !blindFight) {
      if (dossier.effect === "DEF_DOWN") dossierDefDown = true;
      if (dossier.effect === "BREAK_DOWN" && maxBreak > 1) maxBreak -= 1;
    }

    // Nama: customName; kosong = nama bos / duelist / elite.name (ELITE & MINI_BOSS) / nama spesies.
    const eliteName = species && species.elite && species.elite.name;
    const baseName = duelist ? (duelist.name || spec.duelistId)
      : species ? (((isElite || isMiniBoss) && eliteName) || species.name || arch.name) : arch.name;
    const name = spec.customName || (bossDef ? bossDef.name
      : (duelist || isMiniBoss) ? baseName : baseName + (idx > 0 ? " " + String.fromCharCode(65 + idx) : ""));
    // phaseGates resmi berupa persen (50, 66, 33) -> pecahan HP untuk tempur, urut dari terbesar
    // (urutan dilewati). Nilai di luar 0..1 dibuang.
    const gates = (bossDef && Array.isArray(bossDef.phaseGates) ? bossDef.phaseGates : []).map(function (p) {
      const n = Number(p) || 0;
      return n > 1 ? n / 100 : n;
    }).filter(function (r, i, a) { return r > 0 && r < 1 && a.indexOf(r) === i; }).sort(function (a, b) { return b - a; });
    // Field kosong pada bos (mis. extra boss tanpa resist) diwarisi dari arketipenya; spesies memakai miliknya.
    const weak = (bossDef && bossDef.weak) || (duelist && duelist.weak) || (species && species.weak) || arch.weak || ["SLASH"];
    const resist = (bossDef && bossDef.resist) || (duelist && duelist.resist) || (species && species.resist) || arch.resist || [];
    const duelSheet = duelist ? duelistSheetKey(duelist) : null;
    const specialRules = (bossDef && bossDef.specialRules) ? bossDef.specialRules.slice() : [];

    const unit = {
      uid: "enemy_" + idx + "_" + Math.floor(trueRandom() * 9999),
      id: spec.bossId || (duelist ? spec.duelistId : archId),
      bossId: spec.bossId || null,
      duelistId: duelist ? spec.duelistId : null,
      isMiniBoss: isMiniBoss,
      archetypeId: archId,
      shape: ARCH_SHAPES[archId] || "beast",
      name: name,
      side: "ENEMY",
      tier: tier,
      isBoss: !!bossDef || isLabBoss || tier === "EXTRA_BOSS",
      unique: isUniqueSpec(spec),
      hpMult: bs.hpMult,
      armorPct: bs.armorPct, // damage diterima berkurang sekian persen selama tidak Broken
      alive: true,
      lv: L,
      zone: Z,
      hp: maxHp,
      maxHp: maxHp,
      shield: 0,
      breakGauge: maxBreak,
      maxBreak: maxBreak,
      breakSrc: bs.breakSrc,
      slotSrc: bs.slotSrc,
      broken: false,
      brokenTurns: 0,
      brokenCount: 0,      // berapa kali Broken di laga ini (batas BREAK_RULES.maxBrokenPerBattle)
      pushLocked: false,   // sudah dimundurkan sejak aksi terakhirnya
      actionStreak: 0,     // aksi beruntun sejak anggota party terakhir beraksi
      slots: slots,
      weak: weak.slice(),
      resist: resist.slice(),
      speciesId: speciesId,
      moveIds: moveIds,
      tempoMult: tempoMult,     // pengali tempo efektif (elite x shift)
      baseTempoMult: tempoMult, // pengali sebelum shift (elite.tempoMult atau 1)
      shift: shiftDef,
      shiftDone: false,
      shiftInfo: null,
      blindFight: blindFight,
      pressure: resolvePressure(bossDef, specialRules),
      gateLockAction: -1,
      lastMoveId: null,
      aiTags: aiTags,
      specialRules: specialRules,
      special: spec.special || null,
      ironBulwark: spec.special === "IRON_BULWARK",
      monolithSeals: specialRules.indexOf("MONOLITH_SEALS_3") >= 0 ? 3 : 0,
      lastPlayerSkillHit: null,
      adaptStacks: 0,
      baseAtk: atk,
      baseDef: def,
      baseSpd: spd,
      spdSrc: spdInfo.spdSrc,
      baseCrit: isLabBoss ? 12 : 6,
      baseEva: 4 + (arch.evaBonusPct || 0),
      baseRes: isLabBoss ? 35 : 12,
      buffs: dossierDefDown ? [{ stat: "DEF", pct: -15, turns: 99, tag: "dossier" }] : [],
      ailments: [],
      telegraph: null, // { name, move, target }
      turnCounter: 0,
      phaseGates: gates,
      phaseTriggered: [],
      expReward: Math.round(mult.expPerZone * Z),
      homeX: 0, homeY: 0, x: 0, y: 0,
      animOffsetX: 0, animOffsetY: 0, flash: 0, hurtShake: 0,
      // Lembar 4x4 menghadap kiri: spesies -> sprite bos -> sprite arketipe -> prosedural.
      // Lawan duel: lembar karakter DUELISTS[id].sprite (baris 5 dibalik menghadap kiri; cadangan baris 2).
      sheetKeys: duelist ? (duelSheet ? [duelSheet] : []) : [speciesId, bossDef && bossDef.sprite, arch.sprite].filter(function (k, i, a) {
        return k && KNOWN_MONSTER_SHEETS[k] && a.indexOf(k) === i;
      }),
      strikePoint: (bossDef && bossDef.strikePoint) || (duelist && duelist.strikePoint) || (species && species.strikePoint) || null,
      displaySize: duelist ? CHAR_DISPLAY_PX : resolveDisplayPx(spec, bossDef, species, tier),
      poseAct: null,
      isElite: isElite,
      idlePhase: Math.floor(trueRandom() * 4),
      deathT: 0,
      glint: 0,
      pose: null,
      crouch: 0,
      scripted: false
    };
    return unit;
  }

  // =========================================================================
  // 6. KALKULASI STAT EFEKTIF, BUFF, AILMENT & RUMUS RASIO P2
  // =========================================================================
  function getEffectiveStat(u, stat) {
    let base = 0;
    if (stat === "ATK") base = u.baseAtk;
    else if (stat === "DEF") base = u.baseDef;
    else if (stat === "SPD") base = u.baseSpd;
    else if (stat === "CRIT") base = u.baseCrit;
    else if (stat === "EVA") base = u.baseEva;
    else if (stat === "RES") base = u.baseRes;

    let pctSum = 0;
    let flatSum = 0;
    for (let i = 0; i < u.buffs.length; i++) {
      const b = u.buffs[i];
      if (b.stat === stat) {
        if (stat === "CRIT" || stat === "EVA" || stat === "RES") flatSum += b.pct;
        else pctSum += b.pct;
      }
    }

    // Aura party (PASSIVE_HOOK PARTY_AURA dari SKILLS milik anggota hidup: Aura Komandan, Mata Pengintai)
    if (u.side === "ALLY") {
      for (let i = 0; i < B.allies.length; i++) {
        const a = B.allies[i];
        if (!a.alive) continue;
        if (stat === "ATK") pctSum += sumAlwaysOn(a, "PASSIVE_HOOK", "PARTY_AURA", "atkPct");
        else if (stat === "DEF") pctSum += sumAlwaysOn(a, "PASSIVE_HOOK", "PARTY_AURA", "defPct");
        else if (stat === "EVA") flatSum += sumAlwaysOn(a, "PASSIVE_HOOK", "PARTY_AURA", "evaPct");
      }
      // Tempest: ATK per Chain (STANCES.TEMPEST chainDmgBonus). Kuda-kuda lain memakai dmgMult /
      // dmgTakenMult di computeDamage, bukan stat.
      if (stat === "ATK" && u.chain > 0) {
        const td = getStanceTierDef(u);
        const bonus = td && td.chainDmgBonus;
        if (Array.isArray(bonus) && bonus.length) pctSum += numOr(bonus[Math.min(u.chain, bonus.length - 1)], 0) * 100;
      }
      // PASSIVE_HOOK ON_LOW_HP_<n> (Unbroken Grit): HP < n% (angka dari nama trigger), atk/def per Lv dari SKILLS.
      if (stat === "ATK" || stat === "DEF") {
        forEachAlwaysOnEffect(u, function (e, lv) {
          if (e.tag !== "PASSIVE_HOOK") return;
          const m = /^ON_LOW_HP_(\d+)$/.exec(String(e.trigger || ""));
          if (!m || !(u.hp < u.maxHp * Number(m[1]) / 100)) return;
          pctSum += lvValue(e, stat === "ATK" ? "atkPct" : "defPct", lv);
        });
      }
    }

    // Ailments
    for (let i = 0; i < u.ailments.length; i++) {
      const ad = getAilmentDef(u.ailments[i].type);
      if (stat === "DEF") pctSum += numOr(ad.defPct, 0) * 100;
      else if (stat === "ATK") pctSum += numOr(ad.atkPct, 0) * 100;
    }

    // Boss L70 adaptStacks
    if (u.side === "ENEMY" && stat === "DEF" && u.adaptStacks > 0) {
      pctSum += Math.min(60, u.adaptStacks * 20);
    }

    if (stat === "CRIT" || stat === "EVA" || stat === "RES") {
      return clamp(Math.round(base + flatSum), 0, 100);
    }
    return Math.max(5, Math.round(base * (1 + pctSum / 100)));
  }

  function hasAilment(u, type) {
    return u.ailments.some(function (a) { return a.type === type; });
  }

  function applyBuff(target, stat, pct, turns, tag) {
    if (!target || !target.alive) return;
    // Maks 2 stack berbeda per stat (P2 Bab 1.2)
    // Penurun ATK (P0 10.16): giliran pertama korban sesudah terkena tidak mengurangi hitungan (fresh).
    const fresh = stat === "ATK" && pct < 0;
    const sameTag = target.buffs.find(function (b) { return b.stat === stat && b.tag === (tag || "std_" + (pct >= 0 ? "p" : "n")); });
    if (sameTag) {
      sameTag.pct = pct;
      sameTag.turns = Math.max(sameTag.turns, turns);
      if (fresh) sameTag.fresh = true;
      return;
    }
    const sameStat = target.buffs.filter(function (b) { return b.stat === stat; });
    if (sameStat.length >= 2) {
      const idx = target.buffs.indexOf(sameStat[0]);
      if (idx >= 0) target.buffs.splice(idx, 1);
    }
    const entry = { stat: stat, pct: pct, turns: turns, tag: tag || ("std_" + (pct >= 0 ? "p" : "n")) };
    if (fresh) entry.fresh = true;
    target.buffs.push(entry);
  }

  // Status EXPOSED (DEBUFF stat EXPOSED dari SKILLS): { critBonusPct, turns } dari data efek. Tidak mengubah Break.
  // Durasi turun di awal giliran target (tickStatusOnTurnStart, sama seperti buff lain).
  function applyExposed(target, ef) {
    if (!target || !target.alive) return null;
    const turns = Math.max(1, Math.round(numOr(ef.turns, 2))); // bawaan sama dengan DEBUFF lain
    const cc = Math.max(0, numOr(ef.critBonusPct, 0));
    let entry = target.buffs.find(function (b) { return b.stat === "EXPOSED" && b.tag === "exposed"; });
    if (entry) {
      entry.turns = Math.max(entry.turns, turns);
      entry.critBonusPct = Math.max(numOr(entry.critBonusPct, 0), cc);
    } else {
      entry = { stat: "EXPOSED", pct: 0, turns: turns, tag: "exposed", critBonusPct: cc };
      target.buffs.push(entry);
    }
    return entry;
  }

  // Teks melayang EXPOSED (tanpa angka kosong): "TERBUKA KRITIS +20% (3t)".
  // Istilah tampilan (P0 5.9c): semua berbahasa Indonesia.
  function dmgTypeLabel(t) {
    const d = dataTable("DMG_TYPES", {})[t];
    return d ? d.name : String(t || "");
  }
  function ailmentLabel(t) {
    const d = dataTable("AILMENTS", {})[t];
    return String((d && d.name) || t).toUpperCase();
  }
  const STANCE_LABEL = { BALANCED: "Seimbang", VANGUARD: "Kokoh", ASSAULT: "Menyerang", TEMPEST: "Badai" };
  function stanceLabel(id) {
    const d = dataTable("STANCES", {})[id];
    const own = d && d.name ? " (" + d.name.replace(/ Stance$/, "") + ")" : "";
    return (STANCE_LABEL[id] || id) + own;
  }

  function exposedLabel(entry) {
    const parts = ["TERBUKA"];
    if (numOr(entry.critBonusPct, 0) > 0) parts.push("KRITIS +" + entry.critBonusPct + "%");
    parts.push("(" + entry.turns + "t)");
    return parts.join(" ");
  }

  // opts.quiet: gagal karena RES tidak ditampilkan (undian efek gear pada tiap serangan).
  function applyAilment(target, type, chance, turns, opts) {
    if (!target || !target.alive) return false;
    const res = getEffectiveStat(target, "RES");
    const effChance = clamp(chance * (1 - res / 100), 5, 100);
    if (trueRandom() * 100 > effChance) {
      if (!(opts && opts.quiet)) spawnFloat(target, "TIDAK MEMPAN", "#9aa5b8", 13);
      return false;
    }
    // ue_arm_immune1: BLEED / POISON pertama yang lolos RES ditahan, sekali per laga.
    if (target.dotImmune && (type === "BLEED" || type === "POISON")) {
      target.dotImmune = false;
      spawnFloat(target, ailmentLabel(type) + " DITAHAN!", "#a8e6cf", 14);
      return false;
    }
    const existing = target.ailments.find(function (a) { return a.type === type; });
    const capTurns = Math.min(numOr(getAilmentDef(type).maxTurns, Infinity), turns);
    const entry = existing || { type: type, turns: capTurns };
    if (existing) existing.turns = Math.max(existing.turns, capTurns);
    else target.ailments.push(entry);
    // BLIND / WOUNDED (P0 10.16): sama dengan penurun ATK di applyBuff. BLEED / POISON tidak berubah.
    if (type === "BLIND" || type === "WOUNDED") entry.fresh = true;
    spawnFloat(target, ailmentLabel(type) + "!", "#f07575", 14);
    return true;
  }

  // Geser antrean giliran: SEMUA token milik target bergeser sama jauh (pct dari satu giliran penuh).
  // Musuh hanya bisa dimundurkan sekali di antara dua aksinya (pushLocked, dibuka di runEnemyTurn);
  // bangkit dari Broken bukan aksi. opts.noLock: pergeseran aturan arena, bukan efek mundur.
  // Memajukan giliran tidak dikunci. Mengembalikan true bila pergeseran terjadi.
  function shiftAV(target, pct, opts) {
    if (!target || !target.alive) return false;
    if (target.side === "ENEMY" && pct > 0 && !(opts && opts.noLock)) {
      if (target.pushLocked) {
        spawnFloat(target, "TAK TERGESER", "#adb5bd", 12);
        return false;
      }
      target.pushLocked = true;
    }
    // Anti-loop: cap maju maks -50% per giliran (P2 Bab 1.2)
    const clampedPct = Math.max(-50, pct);
    const spd = Math.max(10, getEffectiveStat(target, "SPD"));
    const baseAv = 10000 / spd;
    const delta = baseAv * (clampedPct / 100);
    for (let i = 0; i < B.ctbTokens.length; i++) {
      if (B.ctbTokens[i].unit === target) {
        B.ctbTokens[i].av = Math.max(0, B.ctbTokens[i].av + delta);
      }
    }
    spawnFloat(target, (clampedPct < 0 ? "GILIRAN MAJU " : "GILIRAN MUNDUR ") + Math.abs(Math.round(clampedPct)) + "%", clampedPct < 0 ? "#7de0ff" : "#ffb969", 12);
    renderTimeline();
    return true;
  }

  const BASE_CRIT_DMG_PCT = 50; // musuh dan uji mandiri; anggota regu memakai STAT_RULES lewat passives.critDmgPct
  function computeDamage(attacker, defender, opts) {
    const power = opts.power || 1.0;
    const dmgType = opts.dmgType || attacker.dmgType || "SLASH";
    const flags = opts.flags || [];
    const stTier = getStanceTierDef(attacker); // Assault II: ignoreDefPct dari STANCES
    const defTier = getStanceTierDef(defender);
    const ignoreDefPct = clamp((opts.ignoreDefPct || 0) + (attacker.passives ? attacker.passives.ignoreDef : 0) +
      numOr(stTier && stTier.ignoreDefPct, 0), 0, 85);

    // Cek akurasi / EVA (BLIND menambah peluang meleset: AILMENTS.BLIND.missPct poin)
    if (flags.indexOf("IGNORE_EVA") < 0 && !opts.noMiss && !defender.broken) {
      let eva = getEffectiveStat(defender, "EVA");
      if (hasAilment(attacker, "BLIND")) eva += numOr(getAilmentDef("BLIND").missPct, 0);
      if (trueRandom() * 100 < clamp(eva, 0, 70)) {
        return { missed: true, dmg: 0, isCrit: false, isWeak: false, isResist: false };
      }
    }

    let atk = getEffectiveStat(attacker, "ATK");
    // MIGHT_AGI: data tidak menulis rumus gabungan -> stat yang lebih tinggi (seri = MIGHT).
    let scale = opts.scale;
    if (scale === "MIGHT_AGI") {
      const st = attacker.stats || {};
      scale = numOr(st.agi, 0) > numOr(st.might, 0) ? "AGI" : "MIGHT";
    }
    if (scale === "AGI" && attacker.stats) atk = Math.round(atk * (0.92 + attacker.stats.agi * 0.01));
    if (scale === "END" && attacker.stats) atk = Math.round(atk * (0.85 + attacker.stats.end * 0.015));

    const defRaw = getEffectiveStat(defender, "DEF");
    const defEff = Math.max(1, defRaw * (1 - ignoreDefPct / 100));

    // Rumus Rasio Baku P2: Power * (ATK^2 / (ATK + DEF))
    let raw = power * ((atk * atk) / (atk + defEff));

    // Matriks 3 Tipe Fisik (SLASH / PIERCE / BLUNT)
    let isWeak = false;
    let isResist = false;
    if (defender.side === "ENEMY") {
      if (defender.weak.indexOf(dmgType) >= 0) {
        isWeak = true;
        raw *= 1.25;
      } else if (defender.resist.indexOf(dmgType) >= 0) {
        isResist = true;
        raw *= 0.75;
      }
    }

    // Broken: damage diterima +brokenDamagePct% (BREAK_RULES), ditambah efek gear dmgVsBrokenPct.
    if (defender.broken) {
      raw *= 1 + numOr(getBreakRules().brokenDamagePct, 0) / 100;
      if (attacker.side === "ALLY" && attacker.passives && attacker.passives.dmgVsBrokenPct > 0) {
        raw *= 1 + attacker.passives.dmgVsBrokenPct / 100;
      }
    }

    // Bonus damage bersyarat efek skill (bonusVs..., ON_BROKEN_TARGET), persen dari data efek.
    if (opts.bonusPct) raw *= 1 + opts.bonusPct / 100;
    // Lengan Pandai Besi (STAT_MOD bluntDmgPct, SKILLS): damage BLUNT pelaku party.
    if (attacker.side === "ALLY" && dmgType === "BLUNT" && attacker.passives && attacker.passives.bluntDmgPct > 0) {
      raw *= 1 + attacker.passives.bluntDmgPct / 100;
    }

    // Iron Bulwark (Mugen): -40% dmg hingga GUARD_BREAK atau BROKEN
    if (defender.ironBulwark && !defender.broken) {
      if (flags.indexOf("GUARD_BREAK") >= 0) {
        defender.ironBulwark = false;
        spawnFloat(defender, "BENTENG PECAH!", "#ffd166", 14);
      } else {
        raw *= 0.60;
      }
    }

    // Badai salju Raja Beku (+10% dmg masuk ke party)
    if (B.blizzardActive && defender.side === "ALLY") raw *= 1.10;

    // Flank kawanan (jika musuh hidup >= 3 & tidak ANTI_FLANK)
    if (attacker.side === "ENEMY" && B.enemies.filter(function (e) { return e.alive; }).length >= 3) {
      if (!(defTier && defTier.ignoreFlank)) {
        raw *= 1.12;
      }
    }

    // QTE Multiplier
    if (opts.qteMult) raw *= opts.qteMult;

    // Crit
    let critChance = getEffectiveStat(attacker, "CRIT") + (opts.bonusCrit || 0);
    // Exposed: serangan party ke target itu mendapat CRIT% sesuai data efek (critBonusPct).
    if (attacker.side === "ALLY") {
      const exInfo = getExposedInfo(defender);
      if (exInfo) critChance += exInfo.critBonusPct;
    }
    // Crit pasti (Razor Timing Lv 3) hanya pada giliran unit itu sendiri; dipakai oleh serangan pertama.
    const forcedCrit = attacker.guaranteedCritTurn === B.turnCount && B.activeUnit === attacker;
    if (forcedCrit) attacker.guaranteedCritTurn = -1;
    let isCrit = forcedCrit || (trueRandom() * 100 < critChance);
    const own = !opts.isAssist && attacker.side === "ALLY" ? attacker.passives : null; // Raid Assist bukan pukulan anggota ini
    // Insight companion: damage kritikal +4% per poin tambahan (STAT_RULES).
    if (isCrit) raw *= 1 + numOr(own && own.critDmgPct, BASE_CRIT_DMG_PCT) / 100;

    // Kuda-kuda Sora: dmgMult ke serangan dasar, skill, dan serangan balik (bukan Raid Assist).
    if (!opts.isAssist) raw *= numOr(stTier && stTier.dmgMult, 1);
    // Endurance: damage +1% per poin tambahan selama HP penyerang >= 40% saat damage dihitung (STAT_RULES).
    if (own && own.endDmgPct > 0 && attacker.hp * 100 >= attacker.maxHp * own.endMinHpPct) raw *= 1 + own.endDmgPct / 100;

    // Damage masuk ke Ally (Bertahan, kuda-kuda, Formation Guard, Tempest penalti)
    if (defender.side === "ALLY") {
      if (defender.guarding) raw *= numOr(getGuardConfig().dmgTakenMult, 1);
      raw *= numOr(defTier && defTier.dmgTakenMult, 1);
      if (opts.parryResult === "FAIL") raw *= numOr(defTier && defTier.dmgTakenOnFailParryMult, 1);
      if (opts.isAoe) {
        const fg = B.allies.find(function (a) { return a.alive && a.formationGuard.turns > 0; });
        if (fg) raw *= (1 - fg.formationGuard.pct / 100);
      }
      // Parry ketukan (PE-7): ketukan sukses tidak memanggil computeDamage (0 damage);
      // ketukan gagal = damage penuh (parryResult "FAIL"). Tidak ada lagi Good/Perfect/Miss.
    }

    // Variansi RNG alami 0.95..1.05
    if (raw > 0) raw *= (0.95 + trueRandom() * 0.10);

    return {
      missed: false,
      dmg: Math.max(1, Math.round(raw)),
      isCrit: isCrit,
      isWeak: isWeak,
      isResist: isResist,
      dmgType: dmgType
    };
  }

  // ---- Pengurang Break (P0 v3.10) ----
  // Hanya efek BREAK pada skill (effects, atau milestoneLv5 sesuai level) yang sampai ke sini. Selama satu
  // aksi, B.breakAction mencatat Break per target: dasar -1 sekali (nilai n pada BREAK[n] = 1), +weakBonus
  // sekali bila dmgType skill termasuk kelemahan, dan batas BREAK_RULES.maxPerAction.
  function beginBreakAction(kind) {
    B.breakAction = { kind: kind, spent: {}, baseUsed: {}, weakUsed: {}, immuneShown: {} };
    return B.breakAction;
  }

  function endBreakAction() {
    B.breakAction = null;
  }

  // Exposed: debuff stat EXPOSED dari data skill (critBonusPct terbesar). null = tidak Exposed.
  function getExposedInfo(u) {
    if (!u) return null;
    let info = null;
    const list = Array.isArray(u.buffs) ? u.buffs : [];
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.stat !== "EXPOSED" || !(b.turns > 0)) continue;
      const cc = Math.max(0, numOr(b.critBonusPct, 0));
      info = { critBonusPct: info ? Math.max(info.critBonusPct, cc) : cc };
    }
    return info;
  }

  function isExposed(u) {
    return !!getExposedInfo(u);
  }

  // Musuh yang sudah Broken maxBrokenPerBattle kali kebal Break sampai laga selesai.
  function isBreakImmune(u) {
    const max = getBreakRules().maxBrokenPerBattle;
    return !!u && typeof max === "number" && numOr(u.brokenCount, 0) >= max;
  }

  // opts.weak: dmgType skill termasuk kelemahan target. Mengembalikan Break yang benar-benar dikurangi.
  function applyBreakDamage(enemy, amount, opts) {
    opts = opts || {};
    if (!enemy || !enemy.alive || enemy.broken || !(enemy.maxBreak > 0)) return 0;
    if (!(numOr(amount, 0) > 0)) return 0;
    const R = getBreakRules();
    const own = !B.breakAction;
    const A = own ? beginBreakAction("SINGLE") : B.breakAction;
    if (own) endBreakAction();
    const key = enemy.uid;
    if (isBreakImmune(enemy)) {
      if (!A.immuneShown[key]) spawnFloat(enemy, "KEBAL BREAK", "#adb5bd", 12);
      A.immuneShown[key] = true;
      return 0;
    }
    let total = 0;
    if (!A.baseUsed[key]) {
      A.baseUsed[key] = true;
      total = 1;
    }
    if (opts.weak && !A.weakUsed[key]) {
      A.weakUsed[key] = true;
      total += Math.max(0, numOr(R.weakBonus, 0));
    }
    const cap = typeof R.maxPerAction === "number" ? R.maxPerAction : Infinity;
    const spent = A.spent[key] || 0;
    total = Math.min(total, Math.max(0, cap - spent), enemy.breakGauge);
    if (total <= 0) return 0;
    A.spent[key] = spent + total;

    enemy.breakGauge = Math.max(0, enemy.breakGauge - total);
    // Di bawah angka damage, supaya keduanya terbaca.
    spawnFloat(enemy, "Break −" + total, "#ffd166", total > 1 ? 17 : 15, 44);
    if (enemy.breakGauge === 0) {
      enemy.broken = true;
      enemy.brokenTurns = 1;
      enemy.brokenCount = numOr(enemy.brokenCount, 0) + 1;
      enemy.telegraph = null; // Batal Telegraph!
      // Dorongan Broken memakai kunci yang sama; bila terkunci hanya dorongannya yang dilewati.
      const push = numOr(R.brokenPushPct, 0);
      if (push > 0) shiftAV(enemy, push);
      addSupportGauge(15);
      playSFX("break");
      triggerHitStop(75);
      triggerShake(10, 260);
      spawnFloat(enemy, "HANCUR!", "#ffd166", 20);
      setLog(enemy.name + " hancur pertahanannya! Damage +" + numOr(R.brokenDamagePct, 0) + "% dan serangan besarnya batal!");

      // Boss L30: Segel Monolit
      if (enemy.monolithSeals > 0) {
        enemy.monolithSeals--;
        if (enemy.monolithSeals === 0) {
          applyBuff(enemy, "DEF", -30, 99, "monolith_broken");
          setLog("Seluruh Segel Monolit hancur! DEF " + enemy.name + " turun 30% permanen!");
        }
      }
    }
    return total;
  }

  // Mode Aeterna: Sora gugur = tempur berakhir. Satu titik cek karena SEMUA damage HP lewat fungsi ini.
  function isSoraFallenIronman(unit) {
    return B.ironman && unit && unit.side === "ALLY" && unit.id === "sora" && !unit.alive;
  }

  // N34: companion gugur dilaporkan ke Sistem; Sistem yang memutuskan permanen atau KO biasa
  // (Mode Aeterna + flag PERMADEATH_ANNOUNCED) dan yang menulis status. Tempur tidak menulis alive di roster.
  // Pesan gugur baru tampil di akhir laga (announceFallen): sampai saat itu rekan masih bisa dibangkitkan.
  function reportCompanionFallen(unit) {
    if (isDevTest() || !unit || unit.side !== "ALLY" || unit.id === "sora") return;
    const sis = global.Sistem;
    if (!sis || !sis.state || typeof sis.markCompanionFallen !== "function") return;
    try {
      const res = sis.markCompanionFallen(unit.id);
      if (res && res.permanent) unit.permaFallen = true;
    } catch (err) {
      if (global.console) console.error("[Tempur] markCompanionFallen gagal:", err);
    }
  }

  // Akhir laga: companion yang masih gugur permanen. Mengembalikan teks untuk #battle-log ("" bila tidak ada).
  function announceFallen() {
    const lines = B.allies.filter(function (a) { return a.permaFallen && !a.alive; })
      .map(function (a) { return a.name + " gugur dan tidak akan kembali."; });
    if (global.UI && typeof global.UI.toast === "function") {
      lines.forEach(function (t) { global.UI.toast(t, "danger"); });
    }
    return lines.join(" ");
  }

  // Anggota yang tumbang di laga ini. Yang sudah KO sebelum laga tidak pernah masuk B.allies.
  function getFallenAllies() {
    return B.allies.filter(function (a) { return !a.alive; });
  }

  // Bangkitkan anggota yang tumbang: HP pct % maksimal (tanpa WOUNDED / bonus Potion), FP tetap, efek dan
  // persiapan hilang, jeda skill dan catatan sekali per laga tetap, satu token baru satu giliran penuh lagi.
  function reviveFallenAlly(u, pct) {
    u.alive = true;
    u.permaFallen = false;
    u.hp = clamp(Math.round(u.maxHp * pct / 100), 1, u.maxHp);
    u.ailments = [];
    u.buffs = [];
    u.shield = 0;
    u.shieldTurns = 0;
    u.guarding = false;
    u.tauntTurns = 0;
    u.formationGuard = { turns: 0, pct: 0 };
    u.counter = null;
    u.tempParryMod = null;
    u.critNextTurn = false;
    u.guaranteedCritTurn = -1;
    u.autoFullParry = 0;
    u.revive = null;
    u.deathSave = null;
    u.poseAct = null;
    u.riseUntil = B.time + RISE_SEC;
    B.ctbTokens = B.ctbTokens.filter(function (t) { return t.unit !== u; });
    B.ctbTokens.push({ uid: u.uid + "_s0", unit: u, av: 10000 / Math.max(10, getEffectiveStat(u, "SPD")), slotIndex: 0 });
    playSFX("heal");
    spawnFloat(u, "BANGKIT!", "#69db7c", 16);
    renderTimeline();
  }

  // Batas HP duel: HP tidak turun di bawah limitPct % maxHp. 0 = tanpa duel.
  function duelFloorHp(u) {
    if (!B.duel || !u) return 0;
    return Math.ceil(u.maxHp * clamp(numOr(B.duel.limitPct, 0), 0, 100) / 100);
  }

  // Jalur damage tunggal (PE-8b): SEMUA pengurangan HP unit lewat sini (serangan, DoT, pantulan,
  // tekanan raid, efek bos). Urutan: zirah musuh -> Bond Cover -> Shield -> batas fase bos -> batas duel ->
  // revive / deathSave -> cek HP 0.
  function dealDamageToUnit(target, dmg, opts) {
    if (!target || !target.alive) return 0;
    if (B.phase === "ENDED") return 0;
    // Sora sudah gugur di Mode Aeterna: sisa aksi di tumpukan yang sama tidak boleh memberi damage lagi
    // (tanpa serangan balik, tanpa bos ikut tumbang, tanpa gerbang fase/adegan).
    if (B.soraFellIronman) return 0;
    opts = opts || {};
    // Gerbang fase baru terlewati: sisa damage aksi yang sama (sisa hit, pantulan, serangan balik) hangus.
    if (target.side === "ENEMY" && (target.gateLockAction === B.actionSeq || B.phase === "PHASE_PAUSE")) return 0;
    let remain = dmg;
    // Zirah (armorPct): selama musuh tidak Broken, damage diterima x (1 - armorPct / 100), sesudah semua
    // pengali lain. Berlaku juga setelah bangkit dan setelah kebal Break. opts.ignoreArmor: efek status dan kait uji.
    if (target.side === "ENEMY" && !target.broken && target.armorPct > 0 && remain > 0 && !opts.ignoreArmor) {
      remain = Math.max(1, Math.round(remain * (1 - target.armorPct / 100)));
    }

    // Perisai Ikatan (GUARD_COVER COVER_LOW_HP pasif, SKILLS): serangan mematikan ke rekan ber-HP di bawah
    // hpThresholdPct dialihkan ke pemilik, dikurangi mitigatePct per Lv.
    if (target.side === "ALLY" && remain >= target.hp) {
      const tgt0 = target;
      let cover = null;
      for (let i = 0; i < B.allies.length && !cover; i++) {
        const a = B.allies[i];
        if (!a.alive || a === tgt0) continue;
        const effs = getAlwaysOnEffects(a, "GUARD_COVER");
        for (let k = 0; k < effs.length; k++) {
          const e = effs[k].e;
          if (e.mode !== "COVER_LOW_HP") continue;
          if (!(tgt0.hp < tgt0.maxHp * numOr(e.hpThresholdPct, 0) / 100)) continue;
          cover = { unit: a, mit: clamp(lvValue(e, "mitigatePct", effs[k].lv), 0, 100) };
          break;
        }
      }
      if (cover) {
        const redirected = Math.max(1, Math.round(remain * (1 - cover.mit / 100)));
        spawnFloat(cover.unit, "PERISAI IKATAN!", "#80ed99", 14);
        target = cover.unit;
        remain = redirected;
      }
    }

    // Serap Shield terlebih dulu
    if (target.shield > 0 && remain > 0) {
      const absorbed = Math.min(target.shield, remain);
      target.shield -= absorbed;
      remain -= absorbed;
      if (absorbed > 0) spawnFloat(target, "PERISAI -" + absorbed, "#74c0fc", 12);
    }

    // Phase Gate (P3 Bab 3.1): HP ditahan di ambang gerbang pertama yang terlewati, sisa damage hangus.
    // Gerbang urut dari terbesar; tiap gerbang sekali. phaseNum = urutan gerbang yang dilewati (mulai 1).
    let triggeredPhase = null;
    let triggeredGate = -1;
    if (target.side === "ENEMY" && target.phaseGates && target.phaseGates.length > 0 && remain > 0) {
      for (let i = 0; i < target.phaseGates.length; i++) {
        const ratio = target.phaseGates[i];
        if (target.phaseTriggered.indexOf(i) >= 0) continue;
        const gateHp = Math.max(1, Math.floor(target.maxHp * ratio));
        if (target.hp > gateHp && (target.hp - remain) <= gateHp) {
          remain = target.hp - gateHp;
          target.phaseTriggered.push(i);
          triggeredPhase = target.phaseTriggered.length;
          triggeredGate = i;
          target.gateLockAction = B.actionSeq;
          break;
        }
      }
    }

    // Duel: HP berhenti di batas; unit yang mencapai batas mengakhiri duel (Sora = DEFEAT, lawan = WIN).
    let duelLimitHit = false;
    if (B.duel && remain > 0) {
      const floorHp = duelFloorHp(target);
      if (target.hp - remain <= floorHp) {
        remain = Math.max(0, target.hp - floorHp);
        duelLimitHit = true;
      }
    }

    let newHp = Math.max(0, target.hp - remain);
    // Revive & deathSave dicek SEBELUM cek HP 0. Field unit (diisi efek): deathSave = { hp } (sisa HP,
    // bawaan 1), revive = { pct } (% maxHp). Masing-masing sekali pakai.
    if (newHp <= 0 && !duelLimitHit) {
      if (target.deathSave) {
        const keep = Math.max(1, Math.round(numOr(target.deathSave.hp, 1)));
        target.deathSave = null;
        newHp = Math.min(target.maxHp, keep);
        remain = Math.max(0, target.hp - newHp);
        spawnFloat(target, "BERTAHAN!", "#ffe066", 15);
      } else if (target.revive) {
        const pct = clamp(numOr(target.revive.pct, 0), 1, 100);
        target.revive = null;
        newHp = Math.max(1, Math.round(target.maxHp * pct / 100));
        spawnFloat(target, "BANGKIT!", "#69db7c", 16);
      }
    }
    target.hp = newHp;
    target.flash = 1.0;
    target.hurtShake = 1.0;
    if (remain > 0) setPoseAct(target, 3, 0.32); // frame 4: terkena

    if (remain > 0) {
      const color = opts.isCrit ? "#ffe066" : (opts.isWeak ? "#ff922b" : (target.side === "ALLY" ? "#ff6b6b" : "#ffffff"));
      const size = opts.isCrit ? 20 : (opts.isWeak ? 17 : 15);
      const label = (opts.isCrit ? "KRITIS " : "") + remain + (opts.isWeak ? " LEMAH!" : (opts.isResist ? " tahan" : ""));
      spawnFloat(target, label, color, size);
      spawnHitParticles(target.x, target.y - 24, color, opts.isCrit ? 14 : 8);
      if (!opts.noSfx) spawnFx("hit", target.x, bodyY(target), target, opts.isCrit ? FX_RULES.critMult : 1);
      if (opts.isCrit) {
        playSFX("crit");
        triggerHitStop(55);
        triggerShake(7, 180);
      } else {
        // Bunyi hit hanya saat anggota party terluka; DoT (opts.noSfx) senyap.
        if (target.side === "ALLY" && !opts.noSfx) playSFX("hit");
        triggerShake(4, 110);
      }
    }

    if (target.hp <= 0) {
      target.alive = false;
      target.deathT = B.time;
      target.broken = false;
      target.telegraph = null;
      // Hapus token CTB
      B.ctbTokens = B.ctbTokens.filter(function (t) { return t.unit !== target; });
      if (target.side === "ENEMY") {
        B.expTotal += target.expReward;
        rollEnemyDrop(target);
        spawnFloat(target, "KALAH!", "#ffd166", 16);
      } else {
        spawnFloat(target, "TUMBANG!", "#ff4d4d", 16);
        getBattleSheet(target); // muat lebih awal untuk pose bangkit
        reportCompanionFallen(target);
      }
      renderTimeline();

      if (isSoraFallenIronman(target)) {
        // Langsung selesai: hentikan antrean giliran, parry/QTE, dan hasil DEFEAT diterapkan sekali.
        B.soraFellIronman = true;
        finishBattle("DEFEAT");
        return remain;
      }
    }

    if (duelLimitHit && target.alive) {
      target.duelLimitReached = true;
      spawnFloat(target, target.side === "ALLY" ? "MENYERAH" : "BATAS DUEL!", "#ffd166", 16);
      finishBattle(target.side === "ALLY" ? "DEFEAT" : "WIN");
      return remain;
    }

    if (triggeredPhase !== null && target.alive) {
      // Gerbangnya baru dijalankan sesudah aksi pemicu selesai (enterBossPhase).
      B.pendingGate = { boss: target, phaseNum: triggeredPhase, gateIdx: triggeredGate };
    }
    // Shift HP_BELOW: HP turun di bawah hpPct % (di bawah ambang HP yang sama dengan gerbang fase).
    if (target.side === "ENEMY" && target.alive && remain > 0 && target.shift && !target.shiftDone && target.shift.on === "HP_BELOW") {
      const thr = Math.floor(target.maxHp * clamp(numOr(target.shift.hpPct, 0), 0, 100) / 100);
      if (target.hp < thr) applyEnemyShift(target);
    }
    return remain;
  }

  // Pose aksi (D51a): col 1 menyerang, 2 menangkis, 3 terkena; berlaku sampai B.time + dur.
  // opts.skillId: skill yang dipakai (baris lembar skill); opts.counter: serangan balik.
  function setPoseAct(u, col, dur, opts) {
    if (!u) return;
    u.poseAct = Object.assign({ col: col, from: B.time, until: B.time + (dur || 0.32) }, opts);
  }

  function healUnit(target, amount) {
    if (!target || !target.alive) return 0;
    let val = Math.max(1, Math.round(amount));
    const recv = target.ailments.reduce(function (acc, a) { return acc + numOr(getAilmentDef(a.type).healRecvPct, 0); }, 0);
    if (recv !== 0) val = Math.max(1, Math.round(val * (1 + recv)));
    const before = target.hp;
    target.hp = Math.min(target.maxHp, target.hp + val);
    const healed = target.hp - before;
    spawnFloat(target, "+" + healed + " HP", "#69db7c", 15);
    return healed;
  }

  // Support Gauge hanya aktif bila encounter.supportGauge true dan assists tidak kosong (B.supportGaugeOn).
  function addSupportGauge(delta) {
    if (!B.supportGaugeOn || B.isolated1v1) return;
    // Aura Komandan: PARTY_AURA supportGaugeBonusPct dari SKILLS (terbesar di antara anggota hidup).
    let bonus = 0;
    B.allies.forEach(function (a) { if (a.alive) bonus = Math.max(bonus, sumAlwaysOn(a, "PASSIVE_HOOK", "PARTY_AURA", "supportGaugeBonusPct")); });
    const mult = 1 + bonus / 100;
    B.supportGauge = clamp(B.supportGauge + Math.round(delta * mult), 0, 100);
  }

  function rollEnemyDrop(enemy) {
    const z = enemy.zone;
    const r = trueRandom();
    if (enemy.isBoss) {
      B.drops.push({ type: "material", id: "mat_z" + z + "_l", qty: 1 });
      if (enemy.bossId) B.bossClearedId = enemy.bossId;
    } else if (enemy.tier === "ELITE" || enemy.tier === "MINI_BOSS") {
      const pct = numOr(getClassMult(enemy.tier).matEDropPct, 0); // peluang mat_z<Z>_e (persen) dari data
      if (r * 100 < pct) B.drops.push({ type: "material", id: "mat_z" + z + "_e", qty: 1 });
    } else if (r < 0.45) {
      B.drops.push({ type: "material", id: "mat_z" + z + "_u", qty: 1 });
    }
    // Relik (P0 v3.13, D149): peluang per musuh dari relicDropPct tingkatnya, zona laga. Relik mini bos selalu
    // masuk walau tas penuh (always, dibaca Sistem.applyBattleResult).
    const relicPct = numOr(getClassMult(enemy.tier).relicDropPct, 0);
    if (relicPct > 0 && trueRandom() * 100 < relicPct) {
      B.drops.push({ type: "unappraised", zone: B.zone, minGrade: "UNCOMMON", name: "Relik Samar Lembah Batu", always: enemy.tier === "MINI_BOSS" });
    }
  }

  // =========================================================================
  // 7. EKSEKUTOR 15 TAG EFEK MODULAR (P2 BAB 1.2)
  // =========================================================================
  // Musuh Boss / Unique (bonusVsBossOrUniquePct): tier MINI_BOSS, EXTRA_BOSS, LABYRINTH_BOSS, atau Unique
  // (encounter unique: true, atau special = tag pemegang Unique Skill di SPECIAL_ENEMY_TAGS).
  const BOSS_TIERS = { MINI_BOSS: true, EXTRA_BOSS: true, LABYRINTH_BOSS: true };
  function isBossOrUnique(u) {
    return !!u && u.side === "ENEMY" && (!!BOSS_TIERS[u.tier] || !!u.unique);
  }

  function isUniqueSpec(spec) {
    if (!spec) return false;
    if (spec.unique === true) return true;
    if (!spec.special) return false;
    const tags = dataTable("SPECIAL_ENEMY_TAGS", {});
    for (const k in tags) if (tags[k] && tags[k].tag === spec.special) return true;
    return false;
  }

  function hasDot(u) {
    return hasAilment(u, "POISON") || hasAilment(u, "BLEED");
  }

  // Bonus damage bersyarat per hit (persen, dijumlah) dari data efek DMG dan PASSIVE_HOOK skill yang sama:
  //  - bonusVsHighHpPct: target ber-HP penuh (data tidak menulis ambang "HP tinggi"; versi tersempit).
  //  - bonusVsBossOrUniquePct: isBossOrUnique.
  //  - bonusVsExposedOrDotPct: target Exposed atau terkena POISON / BLEED.
  //  - PASSIVE_HOOK ON_BROKEN_TARGET dmgBonusPct (mis. Teknik Puncak Pedang Lv5): target Broken.
  function conditionalDmgBonusPct(ef, tgt, skillHooks) {
    let pct = 0;
    if (numOr(ef.bonusVsHighHpPct, 0) > 0 && tgt.hp >= tgt.maxHp) pct += ef.bonusVsHighHpPct;
    if (numOr(ef.bonusVsBossOrUniquePct, 0) > 0 && isBossOrUnique(tgt)) pct += ef.bonusVsBossOrUniquePct;
    if (numOr(ef.bonusVsExposedOrDotPct, 0) > 0 && (isExposed(tgt) || hasDot(tgt))) pct += ef.bonusVsExposedOrDotPct;
    for (let i = 0; i < skillHooks.length; i++) {
      const h = skillHooks[i];
      if (h.trigger === "ON_BROKEN_TARGET" && tgt.broken) pct += numOr(h.dmgBonusPct, 0);
    }
    return pct;
  }

  // HEAL dengan reviveStandardPct / ironmanDeathSavePct (Keystone Adrenalin Darurat): Mode STANDARD memasang
  // revive { pct } (bangkit dengan pct % Max HP), Mode IRONMAN/AETERNA memasang deathSave { hp } (bertahan di
  // pct % Max HP). Dicek dealDamageToUnit sebelum HP 0; sekali pakai. Tanpa data = tidak ada.
  function healSaveSpec(ef) {
    if (B.gameMode === "IRONMAN") {
      const p = numOr(ef.ironmanDeathSavePct, 0);
      return p > 0 ? { kind: "deathSave", pct: p } : null;
    }
    const p = numOr(ef.reviveStandardPct, 0);
    return p > 0 ? { kind: "revive", pct: p } : null;
  }

  function resolveTargets(actor, targetSpec, primaryTarget) {
    const isAllyActor = actor.side === "ALLY";
    const friends = (isAllyActor ? B.allies : B.enemies).filter(function (u) { return u.alive; });
    const foes = (isAllyActor ? B.enemies : B.allies).filter(function (u) { return u.alive; });

    switch (targetSpec) {
      case "SELF": return [actor];
      case "ALLY": return primaryTarget && primaryTarget.side === actor.side && primaryTarget.alive ? [primaryTarget] : [actor];
      case "LOWEST_ALLY": {
        const sorted = friends.slice().sort(function (a, b) { return (a.hp / a.maxHp) - (b.hp / b.maxHp); });
        return sorted.length ? [sorted[0]] : [actor];
      }
      case "ALL_ALLIES": return friends;
      case "SELF_AND_SORA": {
        const sora = B.allies.find(function (a) { return a.id === "sora" && a.alive; });
        return sora && sora !== actor ? [actor, sora] : [actor];
      }
      case "SORA": {
        const sora = B.allies.find(function (a) { return a.id === "sora" && a.alive; });
        return sora ? [sora] : [actor];
      }
      case "AOE":
      case "ALL_BREAKABLE":
      case "ALL_ENEMIES": return foes;
      case "MULTI":
      case "SINGLE":
      case "ENEMY":
      default:
        if (primaryTarget && primaryTarget.alive && primaryTarget.side !== actor.side) return [primaryTarget];
        return foes.length ? [foes[0]] : [];
    }
  }

  // Assault III: tiap crit Sora (skill, serangan dasar, serangan balik) memajukan gilirannya sendiri
  // (STANCES.ASSAULT.tiers[3].avShiftSelfOnCritPct).
  function applyStanceCrit(actor) {
    const td = getStanceTierDef(actor);
    const pct = numOr(td && td.avShiftSelfOnCritPct, 0);
    if (pct !== 0) shiftAV(actor, pct);
  }

  // Nilai perisai skill dari Sistem.getSkillShield (angka yang sama dengan kartu skill); cadangan uji mandiri.
  function skillShieldValue(ef, baseStat) {
    const sis = global.Sistem;
    if (sis && typeof sis.getSkillShield === "function") return sis.getSkillShield(ef.scale, ef.power, baseStat);
    return Math.max(10, Math.round(baseStat * (ef.scale === "MAX_HP" ? 1 : 2.2) * (ef.power || 1)));
  }

  function executeModularEffects(actor, effects, primaryTarget, ctx) {
    ctx = ctx || {};
    const qteMult = ctx.qteMult || 1.0;
    // dmgType skill untuk bonus kelemahan Break = dmgType efek DMG / COUNTER pertama (cadangan dmgType pelaku).
    if (ctx.breakDmgType === undefined) {
      const dmgEf = effects.find(function (e) { return e && (e.tag === "DMG" || e.tag === "COUNTER"); });
      ctx.breakDmgType = dmgEf ? (dmgEf.dmgType || actor.dmgType || null) : null;
    }

    // PASSIVE_HOOK di daftar efek skill ini (Lv5 extraEffects / perfectBonus) berlaku untuk hit skill yang
    // sama walau tertulis sesudah DMG: ON_BROKEN_TARGET (dmgBonusPct), ON_HIT (ignoreDefPct).
    const skillHooks = effects.filter(function (e) { return e && e.tag === "PASSIVE_HOOK" && (e.trigger === "ON_BROKEN_TARGET" || e.trigger === "ON_HIT"); });
    const hookIgnoreDef = skillHooks.reduce(function (acc, h) { return acc + (h.trigger === "ON_HIT" ? numOr(h.ignoreDefPct, 0) : 0); }, 0);
    // scaleByZone (RAID_ASSISTS): data tidak memuat angka skala per zona -> nilai efek tidak diubah.
    if (effects.some(function (e) { return e && e.scaleByZone; }) && !B.scaleByZoneReported) {
      B.scaleByZoneReported = true;
      if (global.console && hasOfficialData()) console.info("[Tempur] scaleByZone: angka skala zona belum ada di data; nilai efek tidak diskalakan.");
    }

    for (let i = 0; i < effects.length; i++) {
      const ef = effects[i];
      if (!ef || !ef.tag) continue;

      switch (ef.tag) {
        case "DMG": {
          const targets = resolveTargets(actor, ef.target || "SINGLE", primaryTarget);
          const hits = ef.hits || 1;
          let extraMult = 1.0;
          if (ef.bonusIfPartyAvgHpBelow50Pct) {
            const avgHp = B.allies.reduce(function (acc, a) { return acc + (a.alive ? a.hp / a.maxHp : 0); }, 0) / Math.max(1, B.allies.length);
            if (avgHp < 0.5) extraMult += ef.bonusIfPartyAvgHpBelow50Pct / 100;
          }
          for (let tIdx = 0; tIdx < targets.length; tIdx++) {
            const tgt = targets[tIdx];
            if (!tgt.alive) continue;
            for (let h = 0; h < hits; h++) {
              if (!tgt.alive) break;
              const bonusPct = conditionalDmgBonusPct(ef, tgt, skillHooks);
              const res = computeDamage(actor, tgt, {
                power: (ef.power || 1.0) * extraMult, // power level sudah dari Sistem.getSkillPower
                scale: ef.scale,
                dmgType: ef.dmgType || actor.dmgType,
                ignoreDefPct: (ef.ignoreDefPct || 0) + hookIgnoreDef,
                bonusCrit: ef.critBonusPct || 0,
                bonusPct: bonusPct,
                flags: ef.flags || [],
                qteMult: qteMult,
                isAoe: ef.target === "AOE",
                isAssist: !!ctx.isAssist
              });
              if (!res.missed) {
                if (ctx.hitTargets && ctx.hitTargets.indexOf(tgt) < 0) ctx.hitTargets.push(tgt);
                // Catatan hit skill terakhir (uji & laporan), maks 50 entri.
                B.dmgLog.push({ target: tgt.uid, dmg: res.dmg, bonusPct: bonusPct, isCrit: res.isCrit });
                if (B.dmgLog.length > 50) B.dmgLog.shift();
              }
              spawnSlash(tgt, tgt.y - 26, ef.dmgType || actor.dmgType, actor, res.missed);
              if (res.missed) {
                spawnFloat(tgt, "MELESET", "#adb5bd", 14);
              } else {
                dealDamageToUnit(tgt, res.dmg, res);
                // Kelemahan menambah damage saja; Break hanya dari efek BREAK.
                if (res.isCrit && actor.side === "ALLY") {
                  // Passive hooks ON_CRIT
                  applyStanceCrit(actor);
                  if (actor.id === "sora" && actor.stance === "TEMPEST") {
                    actor.chain = clamp(actor.chain + numOr((getStanceTierDef(actor) || {}).critChainGain, 1), 0, 3);
                  }
                  // PASSIVE_HOOK ON_CRIT (Aliran Dua Bilah): AV diri avShiftSelfPct per Lv dari SKILLS.
                  const avCrit = sumAlwaysOn(actor, "PASSIVE_HOOK", "ON_CRIT", "avShiftSelfPct");
                  if (avCrit !== 0) shiftAV(actor, avCrit);
                }
                if (actor.side === "ALLY") addSupportGauge(6);
              }
            }
          }
          break;
        }
        case "BREAK": {
          if (ctx.isAssist) break; // assist tidak pernah mengurangi Break
          // Skill tanpa target musuh (Tangkisan Balas Lv5): musuh yang sedang dipilih pemain.
          const primary = primaryTarget && primaryTarget.side === "ENEMY" ? primaryTarget
            : B.enemies.find(function (e) { return e.alive && e.uid === B.selectedEnemyUid; }) || primaryTarget;
          const targets = resolveTargets(actor, ef.target || "ENEMY", primary);
          for (let t = 0; t < targets.length; t++) {
            const tgt = targets[t];
            if (tgt.side !== "ENEMY" || !tgt.alive) continue;
            const weakHit = !!ctx.breakDmgType && Array.isArray(tgt.weak) && tgt.weak.indexOf(ctx.breakDmgType) >= 0;
            applyBreakDamage(tgt, ef.val, { weak: weakHit });
          }
          break;
        }
        case "CANCEL_TELEGRAPH": {
          // Pembawa cancelNonUltTelegraph / cancelAllTelegraph (perfectBonus Double Connect & Tebasan Badai).
          const targets = resolveTargets(actor, ef.target || "ENEMY", primaryTarget);
          for (let t = 0; t < targets.length; t++) {
            if (!targets[t].alive || !targets[t].telegraph) continue;
            targets[t].telegraph = null;
            spawnFloat(targets[t], "SERANGAN BATAL!", "#74c0fc", 13);
          }
          break;
        }
        case "AV_SHIFT": {
          const targets = resolveTargets(actor, ef.target || "SELF", primaryTarget);
          for (let t = 0; t < targets.length; t++) shiftAV(targets[t], ef.pct || 0);
          break;
        }
        case "BUFF":
        case "DEBUFF": {
          const targets = resolveTargets(actor, ef.target || (ef.tag === "BUFF" ? "SELF" : "ENEMY"), primaryTarget);
          for (let t = 0; t < targets.length; t++) {
            if (ef.stat === "EXPOSED") {
              const ex = applyExposed(targets[t], ef);
              if (ex) spawnFloat(targets[t], exposedLabel(ex), "#ffa94d", 12);
              continue;
            }
            applyBuff(targets[t], ef.stat, ef.pct, ef.turns || 2);
            spawnFloat(targets[t], ef.stat + " " + (ef.pct > 0 ? "+" : "") + ef.pct + "%", ef.pct > 0 ? "#74c0fc" : "#ffa94d", 12);
          }
          break;
        }
        case "HEAL": {
          const targets = resolveTargets(actor, ef.target || "ALLY", primaryTarget);
          // Efektivitas Heal pelaku (FIELD_MOD healEffPct pasif, mis. Tas Triage Khusus).
          const healEff = 1 + Math.max(0, numOr(actor.passives && actor.passives.healEffPct, 0)) / 100;
          const save = healSaveSpec(ef);
          for (let t = 0; t < targets.length; t++) {
            const amt = ((ef.pctMaxHp ? targets[t].maxHp * (ef.pctMaxHp / 100) : 0) + (ef.flat || 0)) * healEff;
            if (amt > 0) healUnit(targets[t], amt);
            if (save && targets[t].alive) {
              if (save.kind === "revive") {
                targets[t].revive = { pct: save.pct };
                spawnFloat(targets[t], "BANGKIT SIAGA " + save.pct + "%", "#69db7c", 12);
              } else {
                targets[t].deathSave = { hp: Math.max(1, Math.round(targets[t].maxHp * save.pct / 100)) };
                spawnFloat(targets[t], "BERTAHAN SIAGA " + save.pct + "%", "#ffe066", 12);
              }
            }
          }
          break;
        }
        case "SHIELD": {
          const targets = resolveTargets(actor, ef.target || "SELF", primaryTarget);
          for (let t = 0; t < targets.length; t++) {
            const val = skillShieldValue(ef, ef.scale === "MAX_HP" ? targets[t].maxHp : actor.baseDef);
            targets[t].shield = Math.max(targets[t].shield, val);
            targets[t].shieldTurns = Math.max(targets[t].shieldTurns, ef.turns || 2);
            spawnFloat(targets[t], "PERISAI +" + val, "#74c0fc", 13);
          }
          break;
        }
        case "AILMENT": {
          const targets = resolveTargets(actor, ef.target || "ENEMY", primaryTarget);
          for (let t = 0; t < targets.length; t++) {
            applyAilment(targets[t], ef.type, ef.chance || 70, ef.turns || 2);
          }
          break;
        }
        case "CLEANSE": {
          const targets = resolveTargets(actor, ef.target || "ALLY", primaryTarget);
          // types: hanya ailment jenis yang ditulis (tanpa count = semua jenis itu; debuff stat tidak
          // tersentuh). Tanpa types: semua jenis ailment lalu debuff negatif, sebanyak count.
          const types = Array.isArray(ef.types) && ef.types.length ? ef.types : null;
          const cnt = ef.count || (types ? types.length : 1);
          for (let t = 0; t < targets.length; t++) {
            let removed = 0;
            if (types) {
              for (let k = targets[t].ailments.length - 1; k >= 0 && removed < cnt; k--) {
                if (types.indexOf(targets[t].ailments[k].type) >= 0) { targets[t].ailments.splice(k, 1); removed++; }
              }
              if (removed > 0) spawnFloat(targets[t], "EFEK BERSIH", "#a8e6cf", 13);
              continue;
            }
            while (removed < cnt && targets[t].ailments.length > 0) { targets[t].ailments.shift(); removed++; }
            if (removed < cnt) {
              const neg = targets[t].buffs.filter(function (b) { return b.pct < 0; });
              while (removed < cnt && neg.length > 0) {
                const rem = neg.shift();
                const idx = targets[t].buffs.indexOf(rem);
                if (idx >= 0) targets[t].buffs.splice(idx, 1);
                removed++;
              }
            }
            if (removed > 0) spawnFloat(targets[t], "EFEK BERSIH", "#a8e6cf", 13);
          }
          break;
        }
        case "DISPEL": {
          const targets = resolveTargets(actor, ef.target || "ENEMY", primaryTarget);
          const cnt = ef.count || 1;
          if (B.hazardChimeSnare > 0 && actor.side === "ALLY") {
            B.hazardChimeSnare = 0;
            setLog("Perangkap Lonceng dilumpuhkan!");
          }
          for (let t = 0; t < targets.length; t++) {
            const pos = targets[t].buffs.filter(function (b) { return b.pct > 0; });
            let removed = 0;
            while (removed < cnt && pos.length > 0) {
              const rem = pos.shift();
              const idx = targets[t].buffs.indexOf(rem);
              if (idx >= 0) targets[t].buffs.splice(idx, 1);
              removed++;
            }
            if (removed > 0) spawnFloat(targets[t], "EFEK DICABUT!", "#ffd166", 13);
          }
          break;
        }
        case "RESOURCE": {
          const targets = resolveTargets(actor, ef.target || "SELF", primaryTarget);
          for (let t = 0; t < targets.length; t++) {
            if (ef.type === "FP") {
              targets[t].fp = clamp(targets[t].fp + ef.delta, 0, targets[t].maxFp);
              spawnFloat(targets[t], (ef.delta >= 0 ? "+" : "") + ef.delta + " FP", "#4dabf7", 13);
            } else if (ef.type === "CHAIN") {
              targets[t].chain = clamp(targets[t].chain + ef.delta, 0, 3);
              spawnFloat(targets[t], "RANTAI " + targets[t].chain + "/3", "#e599f7", 13);
            } else if (ef.type === "SUPPORT_GAUGE") {
              addSupportGauge(ef.delta);
              spawnFloat(targets[t], "DUKUNGAN +" + ef.delta, "#ffd166", 13);
            }
          }
          break;
        }
        case "GUARD_COVER": {
          if (ef.mode === "TAUNT") {
            actor.tauntTurns = Math.max(actor.tauntTurns, ef.turns || 2);
            spawnFloat(actor, "PANCING!", "#ffd166", 13);
          } else if (ef.mode === "FORMATION_GUARD") {
            actor.formationGuard = { turns: ef.turns || 1, pct: ef.mitigatePct || 40 };
            spawnFloat(actor, "FORMASI -" + (ef.mitigatePct || 40) + "%", "#74c0fc", 14);
          }
          break;
        }
        case "COUNTER": {
          actor.counter = {
            turns: ef.turns || 1,
            power: ef.power || 1.30,
            scale: ef.scale || null,
            dmgType: ef.dmgType || actor.dmgType
          };
          spawnFloat(actor, "KUDA-KUDA BALAS", "#a8e6cf", 13);
          break;
        }
        case "PARRY_MOD": {
          const targets = resolveTargets(actor, ef.target || "SELF", primaryTarget);
          // Hanya efek yang memuat pengubah jendela/ketukan yang mengganti tempParryMod
          // (Garis Takdir hanya memberi muatan tangkis otomatis).
          const hasMod = ["windowMs", "feintSlowPct", "reflectPct", "failMitigatePct", "fpOnParry"].some(function (k) { return numOr(ef[k], 0) !== 0; });
          for (let t = 0; t < targets.length; t++) {
            if (hasMod) {
              targets[t].tempParryMod = {
                windowMs: ef.windowMs || 0,
                feintSlowPct: ef.feintSlowPct || 0,
                reflectPct: ef.reflectPct || 0,
                failMitigatePct: ef.failMitigatePct || 0,
                fpOnParry: ef.fpOnParry || 0,
                turns: ef.turns || 1
              };
            }
            // Garis Takdir (shiori_u_key): serangan berikutnya ke unit ini otomatis tertangkis penuh.
            const charges = Math.max(0, Math.round(numOr(ef.autoFullParryCharges, 0)));
            if (charges > 0) {
              targets[t].autoFullParry = Math.max(targets[t].autoFullParry || 0, charges);
              spawnFloat(targets[t], "GARIS TAKDIR", "#ffe066", 13);
            }
          }
          if (hasMod) spawnFloat(actor, "FOKUS TANGKIS", "#e5dbff", 13);
          break;
        }
        case "STANCE_STYLE": {
          if (ef.stance) actor.stance = ef.stance;
          if (ef.tier) actor.stanceTier = Math.max(actor.stanceTier, ef.tier);
          if (ef.style) actor.leftHand = ef.style;
          break;
        }
        case "FIELD_MOD":
        case "PASSIVE_HOOK":
          // Dikelola secara pasif saat konstruksi unit & hook event
          break;
      }
    }
  }

  // =========================================================================
  // 8. BOSS PHASE GATE & MEKANIK KHUSUS (P3 BAB 3.1)
  // =========================================================================
  // Angka persen pada nama aturan (ISOLATION_1V1_AT_50, PHASE_CUTSCENE_50_HOLLOW) -> indeks gerbang di data:
  // gerbang yang sama persis, atau bila tidak ada, gerbang pertama di bawah angka itu (HP baru berada di
  // bawah angka tersebut di gerbang itu). Tidak ada gerbang yang cocok = -1 (aturan tidak terpicu).
  function ruleGateIndex(boss, pct) {
    const g = boss.phaseGates || [];
    const r = numOr(pct, 0) / 100;
    for (let i = 0; i < g.length; i++) if (Math.abs(g[i] - r) < 1e-9) return i;
    for (let i = 0; i < g.length; i++) if (g[i] < r) return i;
    return -1;
  }

  function gateRuleMatches(boss, gateIdx, re) {
    const out = [];
    const rules = boss.specialRules || [];
    for (let i = 0; i < rules.length; i++) {
      const m = re.exec(String(rules[i]));
      if (m && ruleGateIndex(boss, Number(m[1])) === gateIdx) out.push({ rule: rules[i], pct: Number(m[1]), id: m[2] || null });
    }
    return out;
  }

  // Masuk fase bos (P0 5.10 D, 10.13). Aksi pemicunya sudah selesai; semua kembali ke tempat, jeda, adegan (bila ada,
  // pudar layarnya milik Cerita), keterangan fase, lalu party yang lebih dulu bertindak.
  // keepInput: gerbang terlewati oleh Bantuan Regu, yang tidak memakai giliran; anggota yang sama tetap memilih aksi.
  const PHASE_WAIT_MS = 600;
  const PHASE_SETTLE_MAX_MS = 1500;
  function enterBossPhase(keepInput) {
    const g = B.pendingGate;
    B.pendingGate = null;
    B.phase = "PHASE_PAUSE";
    renderActions();
    clearCameraFocus();
    if (B.manualClock) { runPhaseGate(g, keepInput); return; }
    const t0 = performance.now();
    const settle = function () {
      const moving = B.allies.concat(B.enemies).some(function (u) {
        return u.motion || Math.abs(u.animOffsetX) + Math.abs(u.animOffsetY) > 2;
      });
      if (B.tutorHold || (moving && performance.now() - t0 < PHASE_SETTLE_MAX_MS)) scheduleTimer(settle, 50);
      else scheduleTimer(function () { runPhaseGate(g, keepInput); }, PHASE_WAIT_MS);
    };
    settle();
  }

  // phaseNum mulai 1: gerbang pertama yang dilewati = 1 (mis. 50% boss_l10). Banner menampilkan babak
  // pertarungan yang dimulai (gerbang 1 = PHASE 2). Gerbang tidak mengisi Break dan tidak membatalkan Broken.
  // onPhaseGate(phaseNum, resume, info): info = { gatePct, cutscene, isolation } (tambahan, boleh diabaikan).
  function runPhaseGate(gate, keepInput) {
    const boss = gate.boss, phaseNum = gate.phaseNum, gateIdx = gate.gateIdx;
    const gatePct = Math.round((boss.phaseGates[gateIdx] || 0) * 100);

    // Shift HP_BELOW pada ambang yang sama dengan gerbang ini: HP yang tertahan di ambang dihitung "sudah di bawah",
    // jadi berlaku sebelum adegan; bannernya diantrekan sesudah banner fase.
    // Banner lama ditutup supaya antrean itu tidak tampil lebih dulu.
    B.banner = null;
    const S = boss.shift;
    if (S && !boss.shiftDone && S.on === "HP_BELOW" && Math.abs(gatePct - numOr(S.hpPct, -1)) < 1e-9) {
      applyEnemyShift(boss, { bannerAfter: true });
    }
    // Mekanik khusus per Boss (hanya aturan yang ada di data bos)
    if (hasRule(boss, "WEAKNESS_ROTATION_PER_PHASE")) {
      const order = [["SLASH"], ["PIERCE"], ["BLUNT"]];
      boss.weak = order[phaseNum % 3].slice();
      setLog(boss.name + " mengubah postur! Kelemahan baru: " + dmgTypeLabel(boss.weak[0]));
    }
    const iso = gateRuleMatches(boss, gateIdx, /^ISOLATION_1V1_AT_(\d+)$/);
    if (iso.length && !B.isolated1v1 && B.allies.length > 1) {
      B.isolated1v1 = true;
      B.benchedAllies = B.allies.filter(function (a) { return a.id !== "sora"; });
      B.allies = B.allies.filter(function (a) { return a.id === "sora"; });
      B.ctbTokens = B.ctbTokens.filter(function (t) { return t.unit.side === "ENEMY" || t.unit.id === "sora"; });
      layoutUnits();
      setLog("Satu lawan satu! Rekan dipaksa keluar arena. Sora melawan " + boss.name + "!");
    }
    if (hasRule(boss, "BLIZZARD_DMG_PLUS_10")) {
      B.blizzardActive = true;
    }
    const cut = gateRuleMatches(boss, gateIdx, /^PHASE_CUTSCENE_(\d+)_([A-Z0-9_]+)$/);
    const info = { gatePct: gatePct, cutscene: cut.length ? cut[0].id : null, isolation: iso.length > 0 };
    const entry = { uid: boss.uid, bossId: boss.bossId, phaseNum: phaseNum, gatePct: gatePct, cutscene: info.cutscene, isolation: info.isolation, hp: boss.hp, called: false };
    B.phaseGateLog.push(entry);

    const session = B.sessionId;
    let resumed = false;
    B.paused = true;
    // Boleh dipanggil kapan saja (langsung atau setelah adegan), efeknya hanya sekali.
    const resume = function () {
      if (resumed) return;
      resumed = true;
      if (B.sessionId !== session) return;
      B.paused = false;
      B.heldTurn = false;
      if (!B.active || B.phase === "ENDED") return;
      showBanner("BABAK " + (phaseNum + 1) + ": " + boss.name.toUpperCase(), "#ff8787");
      triggerShake(9, 320);
      const same = keepInput && B.activeUnit && B.activeUnit.alive && B.allies.indexOf(B.activeUnit) >= 0;
      B.phase = same ? "PLAYER_INPUT" : "ANIMATING";
      if (!same) partyActsFirst();
      renderActions();
      if (!same) scheduleNextTurn(PHASE_WAIT_MS);
    };
    if (!B.encounter || typeof B.encounter.onPhaseGate !== "function") { resume(); return; }
    entry.called = true;
    try {
      B.encounter.onPhaseGate(phaseNum, resume, info);
    } catch (err) {
      console.error("[Tempur] onPhaseGate gagal:", err);
      resume();
    }
  }

  // Token anggota party hidup yang terdekat dipindah ke depan semua token musuh; urutan lain tetap.
  function partyActsFirst() {
    const list = B.ctbTokens.filter(function (t) { return t.unit && t.unit.alive; })
      .sort(function (a, b) { return a.av - b.av; });
    const mine = list.find(function (t) { return t.unit.side === "ALLY"; });
    if (!mine) return;
    const foe = list.find(function (t) { return t.unit.side === "ENEMY"; });
    if (foe) mine.av = Math.min(mine.av, foe.av);
    // Nilai seri: yang lebih dulu di daftar yang bertindak (pengurutan stabil).
    B.ctbTokens = [mine].concat(B.ctbTokens.filter(function (t) { return t !== mine; }));
    B.ctbTokens.sort(function (a, b) { return a.av - b.av; });
    renderTimeline();
  }

  // Shift musuh (P0 Bab 6.5): sekali per tempur. addMoves / removeMoves mengubah daftar pilihan jurus;
  // tempoMult dikalikan ke pengali tempo musuh itu (elite x shift) untuk semua jurus sesudahnya. Batas
  // keadilan (swing >= 160 ms, gap >= 200 ms) tetap dipasang buildBeatSchedule setelah semua pengali.
  function applyEnemyShift(u, opts) {
    const S = u && u.shift;
    if (!S || u.shiftDone) return false;
    u.shiftDone = true;
    let ids = Array.isArray(u.moveIds) ? u.moveIds.slice() : [];
    if (Array.isArray(S.addMoves)) {
      S.addMoves.forEach(function (m) { if (typeof m === "string" && ids.indexOf(m) < 0 && getMoveDef(m)) ids.push(m); });
    }
    if (Array.isArray(S.removeMoves) && S.removeMoves.length) {
      const kept = ids.filter(function (m) { return S.removeMoves.indexOf(m) < 0; });
      if (kept.length) ids = kept;
      else if (global.console) console.warn("[Tempur] shift " + u.id + ": removeMoves menghapus semua jurus; daftar jurus dipertahankan.");
    }
    u.moveIds = ids.length ? ids : u.moveIds;
    const tm = numOr(S.tempoMult, 0);
    if (tm > 0) u.tempoMult = (u.baseTempoMult > 0 ? u.baseTempoMult : 1) * tm;
    u.shiftInfo = { on: S.on, turn: B.turnCount, hp: u.hp, moveIds: (u.moveIds || []).slice(), tempoMult: u.tempoMult };
    B.shiftLog.push({ uid: u.uid, id: u.id, on: S.on, turn: B.turnCount });
    if (opts && opts.bannerAfter) B.bannerQueue.push({ text: u.name.toUpperCase() + " BERUBAH POLA!", color: "#ffa94d" });
    else queueBanner(u.name.toUpperCase() + " BERUBAH POLA!", "#ffa94d");
    spawnFloat(u, "BERUBAH!", "#ffa94d", 16);
    setLog(u.name + " berubah pola serangan" + (tm > 0 && tm < 1 ? ", iramanya makin cepat!" : "!"));
    return true;
  }

  // =========================================================================
  // 9. ANTREAN CTB (AV = 10000 / SPD) & SIKLUS GILIRAN
  // =========================================================================
  // Token awal: setengah giliran + sebaran slot. Sora k = 0, anggota lain k = 1 sampai n-1 menurut urutan
  // activeParty; tambahan token = k / n giliran penuh.
  function initCTB() {
    B.ctbTokens = [];
    const order = B.allies.filter(function (a) { return a.id === "sora"; })
      .concat(B.allies.filter(function (a) { return a.id !== "sora"; }));
    const all = B.allies.concat(B.enemies);
    for (let i = 0; i < all.length; i++) {
      const u = all[i];
      if (!u.alive) continue;
      const spd = Math.max(10, getEffectiveStat(u, "SPD"));
      const baseAv = 10000 / spd;
      const slots = u.slots || 1;
      for (let s = 0; s < slots; s++) {
        // Sedikit jitter awal untuk menghindari tie identik
        const offset = (s * (baseAv / slots)) + trueRandom() * 3 +
          (u.side === "ALLY" ? baseAv * order.indexOf(u) / order.length : 0);
        B.ctbTokens.push({ uid: u.uid + "_s" + s, unit: u, av: baseAv * 0.5 + offset, slotIndex: s });
      }
    }
    B.ctbTokens.sort(function (a, b) { return a.av - b.av; });
  }

  // Pemilik hitungan jeda Potion dan obat: Sora; selama Sora tumbang, anggota hidup pertama menurut activeParty
  // (urutan B.allies).
  function getItemCdOwner() {
    return B.allies.find(function (a) { return a.alive && a.id === "sora"; }) ||
      B.allies.find(function (a) { return a.alive; }) || null;
  }

  // DoT efek status (P0 10.16), pecahan HP maks per giliran: bossDotPct untuk mini bos, Extra Boss, dan Bos
  // Labirin; mob, elite, lawan duel, dan regu memakai dotPct penuh.
  function ailmentDotPct(unit, def) {
    const boss = unit.side === "ENEMY" && !unit.duelistId && !!BOSS_TIERS[unit.tier];
    return Math.max(0, boss ? numOr(def.bossDotPct, numOr(def.dotPct, 0)) : numOr(def.dotPct, 0));
  }

  const DOT_COLORS = { BLEED: "#ff6b6b", POISON: "#b197fc" };

  function tickStatusOnTurnStart(unit) {
    const countsItemCd = unit === getItemCdOwner(); // ditentukan sebelum DoT bisa menumbangkannya
    let regenBlocked = false; // BLEED (blockRegen) aktif di awal giliran ini
    // DoT Ailments
    for (let i = unit.ailments.length - 1; i >= 0; i--) {
      const al = unit.ailments[i];
      // Saraf Baja (STAT_MOD dotDmgReducePct, SKILLS): DoT ke unit party dikurangi.
      const dotMult = 1 - clamp(numOr(unit.passives && unit.passives.dotReducePct, 0), 0, 100) / 100;
      const def = getAilmentDef(al.type);
      if (def.blockRegen) regenBlocked = true;
      const dotPct = ailmentDotPct(unit, def);
      if (dotPct > 0) {
        const dot = Math.max(1, Math.round(unit.maxHp * dotPct * dotMult));
        dealDamageToUnit(unit, dot, { noSfx: true, ignoreArmor: true }); // persen HP maks apa adanya, tanpa zirah
        spawnFloat(unit, ailmentLabel(al.type) + " -" + dot, DOT_COLORS[al.type] || "#ff6b6b", 13);
      }
      if (al.fresh) { al.fresh = false; continue; }
      al.turns--;
      if (al.turns <= 0) unit.ailments.splice(i, 1);
    }

    // ue_arm_regen: pulih di awal setiap giliran kedua pemakai, sesudah DoT. Hitungan giliran tetap jalan selama BLEED.
    if (unit.side === "ALLY") {
      unit.turnsTaken++;
      const regen = unit.passives.regenPct2t;
      if (regen > 0 && unit.turnsTaken % 2 === 0 && !regenBlocked && unit.alive && unit.hp < unit.maxHp && B.phase !== "ENDED") {
        healUnit(unit, unit.maxHp * regen / 100);
      }
    }

    // Turunkan durasi buff / shield / guard / cooldown
    for (let i = unit.buffs.length - 1; i >= 0; i--) {
      // fresh (Razor Timing, penurun ATK): buff yang didapat di giliran musuh dihitung mulai giliran ini, tidak hangus sebelum dipakai.
      if (unit.buffs[i].fresh) { unit.buffs[i].fresh = false; continue; }
      unit.buffs[i].turns--;
      if (unit.buffs[i].turns <= 0) unit.buffs.splice(i, 1);
    }
    if (unit.shieldTurns > 0) {
      unit.shieldTurns--;
      if (unit.shieldTurns <= 0) unit.shield = 0;
    }
    if (unit.side === "ALLY") {
      unit.guarding = false;
      if (unit.tauntTurns > 0) unit.tauntTurns--;
      if (unit.formationGuard.turns > 0) unit.formationGuard.turns--;
      if (unit.counter) {
        unit.counter.turns--;
        if (unit.counter.turns <= 0) unit.counter = null;
      }
      if (unit.tempParryMod) {
        unit.tempParryMod.turns--;
        if (unit.tempParryMod.turns <= 0) unit.tempParryMod = null;
      }
      for (const k in unit.cooldowns) {
        if (unit.cooldownsFresh[k]) {
          // Giliran ini adalah giliran pertama sesudah skill dipakai: tetap terkunci.
          delete unit.cooldownsFresh[k];
          continue;
        }
        if (unit.cooldowns[k] > 0) unit.cooldowns[k]--;
      }
      if (countsItemCd) {
        if (B.potCd > 0) B.potCd--;
        if (B.medCd > 0) B.medCd--;
      }
    }
  }

  function checkBattleEnd() {
    const alliesAlive = B.allies.some(function (a) { return a.alive; });
    const enemiesAlive = B.enemies.some(function (e) { return e.alive; });
    // Mode Aeterna: kematian Sora menang atas musuh yang ikut habis pada momen yang sama.
    if (B.soraFellIronman || B.allies.some(isSoraFallenIronman)) {
      B.soraFellIronman = true;
      finishBattle("DEFEAT");
      return true;
    }
    if (!enemiesAlive) {
      finishBattle("WIN");
      return true;
    }
    if (!alliesAlive) {
      finishBattle("DEFEAT");
      return true;
    }
    return false;
  }

  function advanceTurn() {
    if (!B.active || B.phase === "ENDED") return;
    if (B.paused) {
      // Selama adegan gerbang fase tidak ada giliran; resume menjadwalkan giliran berikutnya sendiri.
      B.heldTurn = true;
      return;
    }
    if (checkBattleEnd()) return;
    if (B.pendingGate) { enterBossPhase(); return; }

    B.ctbTokens = B.ctbTokens.filter(function (t) { return t.unit && t.unit.alive; });
    if (B.ctbTokens.length === 0) return;

    B.ctbTokens.sort(function (a, b) { return a.av - b.av; });
    // Satu musuh maksimal maxEnemyStreak aksi beruntun: token aksi berikutnya menunggu sampai satu anggota
    // party beraksi. Bangkit dari Broken bukan aksi, jadi tidak ditahan.
    const maxStreak = numOr(getBreakRules().maxEnemyStreak, Infinity);
    const nextToken = B.ctbTokens.find(function (t) {
      return t.unit.side !== "ENEMY" || t.unit.broken || t.unit.actionStreak < maxStreak;
    }) || B.ctbTokens[0];
    const dtAv = nextToken.av;
    for (let i = 0; i < B.ctbTokens.length; i++) {
      B.ctbTokens[i].av = Math.max(0, B.ctbTokens[i].av - dtAv);
    }

    const u = nextToken.unit;
    const spd = Math.max(10, getEffectiveStat(u, "SPD"));
    nextToken.av = 10000 / spd;

    B.activeUnit = u;
    B.turnCount++;
    B.actionSeq++; // awal giliran (DoT) = aksi baru
    renderTimeline();

    if (B.tickedToken === nextToken) B.tickedToken = null;
    else tickStatusOnTurnStart(u);
    if (!u.alive) {
      scheduleNextTurn(320);
      return;
    }
    if (checkBattleEnd()) return;
    if (B.pendingGate) {
      // DoT memicu gerbang fase di awal giliran bos: gilirannya dikembalikan, dijalankan sesudah party bertindak.
      nextToken.av = 0;
      B.tickedToken = nextToken;
      B.turnCount--;
      enterBossPhase();
      return;
    }
    runUnitTurn(u);
  }

  function runUnitTurn(u) {
    clearCameraFocus();
    // Jika musuh sedang BROKEN, pulih di akhir giliran terlewat
    if (u.side === "ENEMY" && u.broken) {
      u.brokenTurns--;
      if (u.brokenTurns <= 0) {
        u.broken = false;
        u.breakGauge = u.maxBreak;
        spawnFloat(u, "PULIH", "#ced4da", 14);
        setLog(u.name + " memulihkan pertahanannya" + (isBreakImmune(u) ? " dan kini kebal Break!" : "."));
        // Shift AFTER_BROKEN: terpicu saat bangkit dari Broken pertama.
        if (u.shift && !u.shiftDone && u.shift.on === "AFTER_BROKEN") applyEnemyShift(u);
      } else {
        setLog(u.name + " masih terhuyung!");
      }
      B.phase = "ANIMATING";
      scheduleNextTurn(520);
      return;
    }

    if (u.side === "ALLY") {
      // Razor Timing Lv 3: crit pasti di giliran ini (dari parry penuh sebelumnya).
      if (u.critNextTurn) {
        u.critNextTurn = false;
        u.guaranteedCritTurn = B.turnCount;
      }
      // Pilih target musuh hidup default
      if (!B.selectedEnemyUid || !B.enemies.some(function (e) { return e.alive && e.uid === B.selectedEnemyUid; })) {
        const firstAlive = B.enemies.find(function (e) { return e.alive; });
        B.selectedEnemyUid = firstAlive ? firstAlive.uid : null;
      }
      B.enemies.forEach(function (e) { e.actionStreak = 0; });
      B.phase = "PLAYER_INPUT";
      B.submenu = "ROOT";
      setLog("Giliran " + u.name + " (HP " + u.hp + "/" + u.maxHp + " · FP " + u.fp + "/" + u.maxFp + ")");
      renderActions();
      const lesson = u.id === "sora" && soraTurnLesson();
      if (!lesson && B.elActions.querySelector(".a-assist") && tutorialDue("support")) showLesson("support", function () { return []; });
    } else {
      B.phase = "ANIMATING";
      renderActions();
      runEnemyTurn(u);
    }
  }

  // =========================================================================
  // 10. AI MUSUH & PARRY KETUKAN (PE-7: tanpa cincin, isyarat dari gerak sprite)
  // =========================================================================
  // Batas keadilan (kontrak PE-7). Angka jendela/FP/riposte dibaca dari PARRY_CONFIG,
  // durasi ketukan dari BEAT_TEMPOS (data_master.js), tidak ditulis ulang di sini.
  const BEAT_RULES = {
    minSwingMs: 160,     // swing minimal setelah semua pengali
    minGapMs: 200,       // gap minimal
    maxBeats: 5,         // maksimal ketukan per jurus
    defaultGapMs: 260,   // gap bawaan
    hitHoldMs: 150,      // frame 4 (kena) ditahan
    returnMs: 250,       // kembali ke posisi awal setelah ketukan terakhir
    retreatPx: 12,       // ancang-ancang: mundur
    crouchPx: 6,         // ancang-ancang: merendah
    lungeFrac: 0.70,     // ayun: menerjang sampai 70% jarak total ke target
    minRemainPx: 56,     // jarak sisa minimal ke target (posisi maju/ayun tidak melewati sprite target)
    targetBodyPx: 58,    // setengah lebar tubuh target: titik kena Extra Boss dan Bos Labirin berhenti di depannya
    minFlightSwingMs: 650, // ayun minimal jurus berbenda terbang setelah semua pengali (P0 v3.13, D142)
    dartTimeFrac: 0.60,  // terbang DART: 60% waktu pertama...
    dartDistFrac: 0.35   // ...menempuh 35% jarak, sisanya melesat
  };

  // Fase maju (PE-7b): sebelum ketukan pertama penyerang bergeser approachPct % jarak ke target
  // selama approachMs (PARRY_CONFIG). Tidak termasuk waktu ketukan maupun jendela tangkis.
  function getApproachConfig(cfg) {
    const ms = Math.max(0, Math.round(numOr(cfg && cfg.approachMs, 0)));
    const pct = clamp(numOr(cfg && cfg.approachPct, 0), 0, 100);
    return { ms: ms, frac: pct / 100 };
  }

  // Titik sepanjang garis home -> target sejauh frac jarak, dibatasi jarak sisa minimal.
  function forwardOffset(dirX, dirY, frac, remainPx) {
    const len = Math.hypot(dirX, dirY);
    if (len < 1 || frac <= 0) return { x: 0, y: 0 };
    const dist = Math.max(0, Math.min(len * frac, len - (remainPx || BEAT_RULES.minRemainPx)));
    return { x: (dirX / len) * dist, y: (dirY / len) * dist };
  }

  // Pergeseran bos saat kena, dari tempatnya. Extra Boss dan Bos Labirin (P0 v3.13, D141) berhenti saat titik
  // kenanya tepat di depan tubuh target terdepan walau belum lungeFrac jarak, dan tidak pernah mundur.
  // tp = titik tuju, targets = anggota yang dituju (AOE dan RANDOM: semua yang bisa kena).
  const FRONT_STOP_TIERS = { EXTRA_BOSS: true, LABYRINTH_BOSS: true };
  function lungeOffset(u, move, tp, targets) {
    const dx = tp.x - u.homeX, dy = tp.y - u.homeY;
    if (!FRONT_STOP_TIERS[u.tier] || !(u.displaySize > MONSTER_BOSS_PX) || !targets.length) {
      return forwardOffset(dx, dy, BEAT_RULES.lungeFrac, strikeReach(u, move));
    }
    const front = targets.reduce(function (x, a) { return Math.max(x, a.homeX); }, -Infinity);
    const stopX = front + BEAT_RULES.targetBodyPx + (0.5 - strikePointOf(u, move).xPct / 100) * u.displaySize;
    const frac = dx < 0 ? clamp((stopX - u.homeX) / dx, 0, BEAT_RULES.lungeFrac) : 0;
    return { x: dx * frac, y: dy * frac };
  }

  // Jarak sisa ke target saat kena. Bos yang digambar lebih besar dari 192 px berhenti saat titik kenanya sampai di target.
  function strikeReach(u, move) {
    if (!(u.displaySize > MONSTER_BOSS_PX)) return BEAT_RULES.minRemainPx;
    return Math.max(BEAT_RULES.minRemainPx, (0.5 - strikePointOf(u, move).xPct / 100) * u.displaySize);
  }

  function getParryConfig() {
    const cfg = dataTable("PARRY_CONFIG", null);
    if (!cfg || typeof cfg.windowBeforeMs !== "number" || typeof cfg.windowAfterMs !== "number") {
      reportMissing("PARRY_CONFIG", "windowBeforeMs/windowAfterMs");
      return null;
    }
    return cfg;
  }

  function getMoveDef(moveId) {
    if (!moveId) return null;
    const def = dataTable("MONSTER_MOVES", {})[moveId] || null;
    if (!def) reportMissing("Jurus monster", moveId);
    return def;
  }

  function getSpeciesDef(speciesId) {
    if (!speciesId) return null;
    return dataTable("MONSTER_SPECIES", {})[speciesId] || null;
  }

  function getDuelistDef(duelistId) {
    if (!duelistId) return null;
    const def = dataTable("DUELISTS", {})[duelistId] || null;
    if (!def) reportMissing("Duelist", duelistId);
    return def;
  }

  // Kunci lembar karakter lawan duel ("char_x" atau "x"). Hanya lembar yang ada di repo diminta (tanpa 404).
  function duelistSheetKey(def) {
    const raw = def && def.sprite ? String(def.sprite).replace(/\.png$/, "") : "";
    if (!raw) return null;
    const key = raw.indexOf("char_") === 0 ? raw : "char_" + raw;
    return KNOWN_CHAR_SHEETS[key.slice(5)] ? key : null;
  }

  // Jurus tanpa daftar beats memakai satu ketukan NORMAL sementara (dicatat sekali di konsol).
  const TEMP_BEATS = [{ tempo: "NORMAL" }];
  const tempBeatsReported = {};
  function getMoveBeats(move) {
    if (move && Array.isArray(move.beats)) return move.beats;
    const key = (move && (move.id || move.name)) || "?";
    if (!tempBeatsReported[key]) {
      tempBeatsReported[key] = true;
      if (global.console && hasOfficialData()) console.info("[Tempur] Jurus '" + key + "' belum punya beats: memakai 1 ketukan NORMAL sementara.");
    }
    return TEMP_BEATS;
  }

  function numOr(v, d) {
    return typeof v === "number" && isFinite(v) ? v : d;
  }

  // Jadwal ketukan: { start, windup, hold, swing, strikeAt (= detik tangkis = akhir swing), gap }.
  // Ketukan berikutnya mulai di strikeAt + gap. Pengali tempo (mis. elite tempoMult) berlaku ke semua
  // durasi, lalu batas keadilan dipasang (opts.flying = jurus berbenda terbang). null = BEAT_TEMPOS tidak ada (jurus tidak bisa ditangkis).
  function buildBeatSchedule(beatList, opts) {
    opts = opts || {};
    const tempos = dataTable("BEAT_TEMPOS", null);
    if (!tempos || !tempos.NORMAL) {
      reportMissing("BEAT_TEMPOS", "NORMAL");
      return null;
    }
    const mult = opts.tempoMult > 0 ? opts.tempoMult : 1;
    const rand = typeof opts.rand === "function" ? opts.rand : trueRandom;
    const minSwing = opts.flying ? BEAT_RULES.minFlightSwingMs : BEAT_RULES.minSwingMs;
    const list = (beatList || []).slice(0, BEAT_RULES.maxBeats);
    const out = [];
    let t = Math.max(0, numOr(opts.startAt, 0)); // startAt = lama fase maju (tidak dikali tempo)
    for (let i = 0; i < list.length; i++) {
      const b = list[i] || {};
      const tempoKey = String(b.tempo || "NORMAL").toUpperCase();
      const tp = tempos[tempoKey] || tempos.NORMAL;
      const windup = numOr(b.windup, tp.windup);
      const holdMin = numOr(b.hold, tp.hold);
      let hold = holdMin;
      const isFeint = typeof b.holdMax === "number" && b.holdMax > holdMin;
      if (isFeint) hold = holdMin + rand() * (b.holdMax - holdMin);
      const swing = numOr(b.swing, tp.swing);
      const gap = numOr(b.gap, BEAT_RULES.defaultGapMs);
      const beat = {
        index: i,
        tempo: tempos[tempoKey] ? tempoKey : "NORMAL",
        feint: isFeint,
        start: t,
        windup: Math.max(0, Math.round(windup * mult)),
        hold: Math.max(0, Math.round(hold * mult)),
        swing: Math.max(minSwing, Math.round(swing * mult)),
        gap: Math.max(BEAT_RULES.minGapMs, Math.round(gap * mult))
      };
      beat.strikeAt = beat.start + beat.windup + beat.hold + beat.swing;
      out.push(beat);
      t = beat.strikeAt + beat.gap;
    }
    return out;
  }

  // Tambahan jendela (sisi sebelum): pasif PARRY_MOD, efek gear Parry Window, PARRY_MOD sementara, Guard.
  function getParryWindowBonus(u) {
    if (!u || u.side !== "ALLY") return 0;
    let b = (u.passives && u.passives.windowMs) || 0;
    b += u.gearParryWindow || 0;
    if (u.tempParryMod) b += u.tempParryMod.windowMs || 0;
    if (u.guarding) b += numOr(getGuardConfig().windowMs, 0);
    return b;
  }

  // ---- Efek parry dari SKILLS (P0 v3.9 Lampiran D) ----
  // Hook: ON_PARRY_BEAT = tiap ketukan sukses; ON_FULL_PARRY = semua ketukan satu serangan sukses.
  // Skill yang selalu aktif = PASSIVE / STANCE / KEYSTONE tanpa fpCost (mis. Deflect Impact), dengan
  // activeWhenLeftHand dihormati. Skill aktif memberi PARRY_MOD sementara (tempParryMod) saat dipakai.
  function isAlwaysOnSkill(def) {
    return !!def && def.kind !== "ACTIVE" && def.kind !== "ULTIMATE" && typeof def.fpCost !== "number";
  }

  function forEachAlwaysOnEffect(u, fn) {
    const skills = (u && u.skills) || {};
    const table = dataTable("SKILLS", FALLBACK_SKILLS);
    for (const sid in skills) {
      const lv = Number(skills[sid]) || 0;
      if (!(lv > 0)) continue;
      const def = table[sid];
      if (!isAlwaysOnSkill(def)) continue;
      if (def.activeWhenLeftHand && def.activeWhenLeftHand !== u.leftHand) continue;
      const effs = def.effects || [];
      for (let i = 0; i < effs.length; i++) if (effs[i]) fn(effs[i], lv, def);
    }
  }

  // Nilai efek per level: key + keyPerLv x lv + keyByLv[lv-1] (semua opsional).
  function lvValue(e, key, lv) {
    let v = numOr(e[key], 0) + numOr(e[key + "PerLv"], 0) * lv;
    const byLv = e[key + "ByLv"];
    if (Array.isArray(byLv) && byLv.length) v += numOr(byLv[clamp(lv, 1, byLv.length) - 1], 0);
    return v;
  }

  // Nilai bertingkat ambang: key + "Lv<n>" berlaku bila lv >= n (mis. potCdDeltaLv1, medCdDeltaLv2).
  function lvGateValue(e, key, lv) {
    let v = 0;
    const re = new RegExp("^" + key + "Lv(\\d+)$");
    for (const k in e) {
      const m = re.exec(k);
      if (m && lv >= Number(m[1])) v += numOr(e[k], 0);
    }
    return v;
  }

  // Efek skill selalu aktif milik unit dengan tag (dan trigger) tertentu: [{ e, lv, def }].
  function getAlwaysOnEffects(u, tag, trigger) {
    const out = [];
    forEachAlwaysOnEffect(u, function (e, lv, def) {
      if (e.tag !== tag) return;
      if (trigger && e.trigger !== trigger) return;
      out.push({ e: e, lv: lv, def: def });
    });
    return out;
  }

  // Jumlah nilai per level (lvValue) dari efek selalu aktif unit dengan tag/trigger tertentu.
  function sumAlwaysOn(u, tag, trigger, key) {
    let v = 0;
    forEachAlwaysOnEffect(u, function (e, lv) {
      if (e.tag !== tag || (trigger && e.trigger !== trigger)) return;
      v += lvValue(e, key, lv);
    });
    return v;
  }

  // PARRY_MOD pasif (dari SKILLS) untuk feintSlowPct, fpOnParry, failMitigatePct, reflectPct.
  function getPassiveParryMod(u) {
    const m = { feintSlowPct: 0, fpOnParry: 0, failMitigatePct: 0, reflectPct: 0, reflectDmgType: null };
    if (!u || u.side !== "ALLY") return m;
    forEachAlwaysOnEffect(u, function (e, lv) {
      if (e.tag !== "PARRY_MOD") return;
      m.feintSlowPct += lvValue(e, "feintSlowPct", lv);
      m.fpOnParry += lvValue(e, "fpOnParry", lv);
      m.failMitigatePct += lvValue(e, "failMitigatePct", lv);
      const r = lvValue(e, "reflectPct", lv);
      if (r > 0) { m.reflectPct += r; if (e.reflectDmgType) m.reflectDmgType = e.reflectDmgType; }
    });
    return m;
  }

  // Nilai PARRY_MOD aktif = pasif (SKILLS) + sementara (tempParryMod dari skill yang dipakai).
  function getParryModValue(u, key) {
    if (!u || u.side !== "ALLY") return 0;
    return numOr(getPassiveParryMod(u)[key], 0) + (u.tempParryMod ? numOr(u.tempParryMod[key], 0) : 0);
  }

  // PASSIVE_HOOK dengan trigger tertentu milik unit (skill selalu aktif): [{ e, lv, def }].
  function getParryHooks(u, trigger) {
    const out = [];
    forEachAlwaysOnEffect(u, function (e, lv, def) {
      if (e.tag === "PASSIVE_HOOK" && e.trigger === trigger) out.push({ e: e, lv: lv, def: def });
    });
    return out;
  }

  // Tingkat stance Sora dari STANCES[stance].tiers[stanceTier]; tingkat yang tidak ada di data memakai tingkat
  // tertinggi di bawahnya (TEMPEST hanya punya I dan II). null bila stance tidak ada.
  function getStanceTierDef(u) {
    if (!u || u.id !== "sora" || !u.stance) return null;
    const st = dataTable("STANCES", FALLBACK_STANCES)[u.stance];
    const tiers = st && st.tiers;
    if (!tiers) return null;
    for (let n = u.stanceTier || 1; n >= 1; n--) if (tiers[String(n)]) return tiers[String(n)];
    return null;
  }

  // Balanced II/III: FP tambahan serangan dasar yang kena (STANCES.BALANCED.tiers[n].basicFpBonus).
  function getStanceBasicFpBonus(u) {
    if (!u || u.stance !== "BALANCED") return 0;
    const td = getStanceTierDef(u);
    return Math.max(0, Math.round(numOr(td && td.basicFpBonus, 0)));
  }

  // Jumlah serangan SINGLE yang akan menimpa anggota ini bila dipilih sekarang: beruntun terakhir + jurus
  // Telegraph SINGLE yang sudah diumumkan ke dia (targetnya terkunci) + serangan ini.
  function singleLoadIfChosen(ally, enemy) {
    let n = B.singleStreak.uid === ally.uid ? B.singleStreak.count : 0;
    B.enemies.forEach(function (e) {
      if (e !== enemy && e.alive && e.telegraph && e.telegraph.target === ally) n++;
    });
    return n + 1;
  }

  // Target jurus SINGLE. Taunt tetap dipatuhi lebih dulu. move.targetRule:
  //  EVEN (bawaan)  undian rata; satu anggota maksimal maxSingleTargetStreak serangan SINGLE beruntun dari semua
  //                 musuh selama ada anggota lain yang hidup.
  //  LOWEST_HP      persen HP terendah (seri diundi), tanpa pengaman beruntun.
  //  SORA           Sora, tanpa pengaman beruntun; bila tumbang = EVEN.
  function chooseEnemyTarget(enemy, move) {
    const alive = B.allies.filter(function (a) { return a.alive; });
    if (!alive.length) return null;
    const draw = function (list) { return list[Math.floor(trueRandom() * list.length)]; };

    const taunter = alive.find(function (a) { return a.tauntTurns > 0; });
    if (taunter) return taunter;

    const rule = String((move && move.targetRule) || "EVEN").toUpperCase();
    if (rule === "LOWEST_HP") {
      const low = Math.min.apply(null, alive.map(function (a) { return a.hp / a.maxHp; }));
      return draw(alive.filter(function (a) { return a.hp / a.maxHp <= low; }));
    }
    if (rule === "SORA") {
      const sora = alive.find(function (a) { return a.id === "sora"; });
      if (sora) return sora;
    }
    const max = numOr(getBreakRules().maxSingleTargetStreak, Infinity);
    const free = alive.filter(function (a) { return singleLoadIfChosen(a, enemy) <= max; });
    if (free.length) return draw(free);
    // Semua anggota terikat Telegraph lain: minimal jangan menambah beruntun yang sudah penuh.
    const notLast = alive.filter(function (a) { return !(B.singleStreak.uid === a.uid && B.singleStreak.count >= max); });
    return draw(notLast.length ? notLast : alive);
  }

  function moveMode(move) {
    const t = String((move && move.target) || "SINGLE").toUpperCase();
    return t === "AOE" || t === "RANDOM" ? t : "SINGLE";
  }

  // Target RANDOM: undian rata per ketukan (Taunt tetap dipatuhi).
  function chooseRandomTarget() {
    const aliveAllies = B.allies.filter(function (a) { return a.alive; });
    if (!aliveAllies.length) return null;
    const taunter = aliveAllies.find(function (a) { return a.tauntTurns > 0; });
    if (taunter) return taunter;
    return aliveAllies[Math.floor(trueRandom() * aliveAllies.length)];
  }

  // Jurus generik untuk musuh tanpa daftar jurus (arketipe zona lain): tanpa beats -> ketukan sementara.
  function makeGenericMove(name, power, isAoe, ailment) {
    return { id: null, name: name, power: power, target: isAoe ? "AOE" : "SINGLE", dmgType: "SLASH", genericAilment: ailment || null };
  }

  function pickEnemyMove(enemy) {
    const ids = enemy.moveIds || [];
    const moves = [];
    for (let i = 0; i < ids.length; i++) {
      const m = getMoveDef(ids[i]);
      if (m) moves.push(m);
    }
    if (!moves.length) return null;
    // Jurus telegraph tidak dipilih dua kali berturut-turut.
    let pool = moves;
    if (enemy.lastMoveId) {
      const last = moves.find(function (m) { return m.id === enemy.lastMoveId; });
      if (last && last.telegraph && moves.length > 1) pool = moves.filter(function (m) { return !m.telegraph; });
    }
    return pool[Math.floor(trueRandom() * pool.length)];
  }

  // Target jurus SINGLE ditentukan saat Telegraph diumumkan dan terkunci sampai dilepas.
  function announceTelegraph(enemy, move) {
    const target = moveMode(move) === "SINGLE" ? chooseEnemyTarget(enemy, move) : null;
    enemy.telegraph = { name: move.name, move: move, target: target };
    spawnFloat(enemy, "BERSIAP!", "#ff8787", 16);
    setCameraFocus(enemy.homeX, enemy.homeY);
    setLog(enemy.name + " mengisi serangan besar (" + move.name + ")" + (target ? " ke " + target.name : "") + "! " +
      (isBreakImmune(enemy) ? "Bersiap menangkis!" : "Hancurkan pertahanannya untuk membatalkan!"));
    scheduleNextTurn(780);
  }

  // Aksi musuh: jurus dipilih dulu, baru target.
  function runEnemyTurn(enemy) {
    enemy.turnCounter++;
    enemy.actionStreak++;
    enemy.pushLocked = false; // aksi musuh ini membuka kunci mundur
    if (!B.allies.some(function (a) { return a.alive; })) { advanceTurn(); return; }
    const attack = function (move) { launchEnemyAttack(enemy, chooseEnemyTarget(enemy, move), move); };

    // Boss khusus: Arsitek Terbalik AV Scramble tiap 3t
    if (hasRule(enemy, "ARENA_FLIP_AV_3T") && enemy.turnCounter % 3 === 0) {
      setLog(enemy.name + " memutar pijakan arena! Urutan giliran bergeser!");
      B.allies.concat(B.enemies).forEach(function (u) {
        if (!u.alive) return;
        const delta = Math.round((trueRandom() * 30) - 15);
        shiftAV(u, delta, { noLock: true });
      });
    }

    // Telegraph dari giliran sebelumnya -> lepas jurus besar.
    if (enemy.telegraph) {
      const tel = enemy.telegraph;
      enemy.telegraph = null;
      // Target diundi ulang hanya bila sudah KO.
      launchEnemyAttack(enemy, tel.target && tel.target.alive ? tel.target : chooseEnemyTarget(enemy, tel.move), tel.move);
      return;
    }

    // Musuh dengan daftar jurus (spesies / bos dengan moves): jurus dari MONSTER_MOVES.
    const move = pickEnemyMove(enemy);
    if (move) {
      enemy.lastMoveId = move.id;
      if (move.telegraph) {
        announceTelegraph(enemy, move);
        return;
      }
      attack(move);
      return;
    }

    // --- Musuh tanpa daftar jurus (arketipe generik) ---
    // Persiapan Telegraph (tiap 3 giliran untuk Boss / TELEGRAPH_3T)
    if ((enemy.isBoss || enemy.aiTags.indexOf("TELEGRAPH_3T") >= 0) && enemy.turnCounter % 3 === 0) {
      const telMove = makeGenericMove(
        enemy.isBoss ? "Gempuran Puncak" : "Hantaman Berat",
        enemy.isBoss ? 1.55 : 1.40,
        enemy.isBoss || enemy.aiTags.indexOf("AOE_3T") >= 0,
        hasRule(enemy, "POISON_MIST_AOE_3T") ? "POISON" : null
      );
      announceTelegraph(enemy, telMove);
      return;
    }

    // Boss L80: Kagerou MIMIC_COPY (P2 Bab 4.1)
    if ((hasRule(enemy, "MIMIC_COPY") || enemy.special === "MIMIC_COPY") && B.lastSoraSkillId) {
      const copied = getSkillDef(B.lastSoraSkillId);
      attack(makeGenericMove("Mimic: " + (copied ? copied.name : "Tebasan"), 1.25, false, null));
      return;
    }

    const isAoe = (enemy.aiTags.indexOf("AOE_3T") >= 0 && enemy.turnCounter % 3 === 2);
    const ailment = enemy.aiTags.indexOf("BLEED") >= 0 ? "BLEED"
      : enemy.aiTags.indexOf("POISON") >= 0 ? "POISON"
      : enemy.aiTags.indexOf("WOUNDED") >= 0 ? "WOUNDED"
      : enemy.aiTags.indexOf("BLIND") >= 0 ? "BLIND" : null;

    // Sable PK: tanam Chime Snare
    if (enemy.special === "CHIME_SNARE" && B.hazardChimeSnare <= 0 && trueRandom() < 0.4) {
      B.hazardChimeSnare = 2;
      setLog(enemy.name + " menanam Perangkap Lonceng! Serangan biasa memicu pendarahan dan memundurkan giliran sampai perangkap dicabut.");
      scheduleNextTurn(650);
      return;
    }

    attack(makeGenericMove(isAoe ? "Serangan Area" : "Serangan", isAoe ? 0.95 : 1.05, isAoe, ailment));
  }

  // Mulai satu serangan musuh berketukan. move = jurus MONSTER_MOVES atau jurus generik.
  function launchEnemyAttack(enemy, primaryTarget, move) {
    const lesson = practiceMove(enemy, move);
    if (lesson) {
      move = lesson;
      enemy.lastMoveId = lesson.id || enemy.lastMoveId;
      primaryTarget = B.allies.find(function (a) { return a.alive && a.id === "sora"; }) || primaryTarget;
    }
    B.actionSeq++; // satu serangan musuh (semua ketukan, pantulan, serangan balik) = satu aksi
    const cfg = getParryConfig();
    const mode = moveMode(move);
    // Serangan SINGLE beruntun ke satu anggota, hitungan bersama semua musuh; AOE dan RANDOM tidak mengubahnya.
    if (mode === "SINGLE" && primaryTarget) {
      if (B.singleStreak.uid === primaryTarget.uid) B.singleStreak.count++;
      else B.singleStreak = { uid: primaryTarget.uid, count: 1 };
    }
    // beats: [] (kosong) = jurus tidak bisa ditangkis; tanpa beats = 1 ketukan NORMAL sementara.
    const explicitNone = Array.isArray(move.beats) && move.beats.length === 0;
    // Fase maju hanya untuk jurus berketukan (beats: [] kosong = tanpa fase maju).
    const ap = (cfg && !explicitNone) ? getApproachConfig(cfg) : { ms: 0, frac: 0 };
    let beats = cfg ? buildBeatSchedule(explicitNone ? TEMP_BEATS : getMoveBeats(move), { tempoMult: enemy.tempoMult || 1, startAt: ap.ms, flying: !!move.projectile }) : null;
    const unparryable = explicitNone || !beats || !cfg;
    if (!beats) beats = [{ index: 0, tempo: "NORMAL", feint: false, start: 0, windup: 300, hold: 150, swing: 200, gap: 260, strikeAt: 650 }];
    // Titik tuju fase maju: SINGLE = target jurus; AOE/RANDOM = tengah party.
    let approach = null;
    if (!unparryable && ap.ms > 0) {
      const tp = mode === "SINGLE" && primaryTarget ? { x: primaryTarget.homeX, y: primaryTarget.homeY } : partyCenter();
      const dx = tp.x - enemy.homeX, dy = tp.y - enemy.homeY;
      let off = forwardOffset(dx, dy, move.stay ? 0 : ap.frac); // jurus di tempat: waktunya sama, posisinya tetap
      if (enemy.displaySize > MONSTER_BOSS_PX) {
        // Posisi maju tetap di belakang titik terjang yang lebih pendek.
        const lunge = lungeOffset(enemy, move, tp, mode === "SINGLE" && primaryTarget ? [primaryTarget] : B.allies.filter(function (a) { return a.alive; }));
        const cut = ap.frac / BEAT_RULES.lungeFrac;
        if (Math.hypot(off.x, off.y) > Math.hypot(lunge.x, lunge.y) * cut) off = { x: lunge.x * cut, y: lunge.y * cut };
      }
      approach = { ms: ap.ms, pct: Math.round(ap.frac * 100), toX: off.x, toY: off.y };
    }

    for (let i = 0; i < beats.length; i++) {
      const b = beats[i];
      b.started = false;
      b.resolved = false;
      b.success = false;
      b.glinted = false;
      b.input = null;
      b.targets = [];
      b.winStart = b.strikeAt;
      b.winEnd = b.strikeAt;
    }
    const pristine = lesson ? JSON.stringify(beats) : ""; // sebelum ketukan dimulai: dipakai mengulang latihan

    B.phase = "ENEMY_PARRY";
    B.parry = {
      attacker: enemy,
      move: move,
      moveName: move.name || "Serangan",
      mode: mode,
      primary: primaryTarget,
      power: typeof move.power === "number" ? move.power : 1.0,
      dmgType: move.dmgType || "SLASH",
      beats: beats,
      cfg: cfg,
      unparryable: unparryable,
      elapsed: 0,
      finishAt: attackEnd(beats),
      aborted: false,
      ended: false,
      failedTargets: [],
      approach: approach,
      // Cara benda terbang melaju, diacak sekali tiap serangan (MONSTER_MOVES[].flight; kosong = EVEN).
      flight: Array.isArray(move.flight) && move.flight.length ? move.flight[Math.floor(trueRandom() * move.flight.length)] : "EVEN",
      approachMs: approach ? approach.ms : 0,
      anchorX: approach ? approach.toX : 0, // posisi maju (awal tiap ancang-ancang)
      anchorY: approach ? approach.toY : 0,
      posX: 0,
      posY: 0
    };
    enemy.scripted = true;
    enemy.animOffsetX = 0;
    enemy.animOffsetY = 0;

    const tgtLabel = mode === "AOE" ? "seluruh regu" : (mode === "RANDOM" ? "regu secara acak" : primaryTarget.name);
    setLog(enemy.name + " melancarkan " + B.parry.moveName + " ke " + tgtLabel + "!" + (unparryable ? " (tidak bisa ditangkis)" : " Siap menangkis!"));
    setCameraFocus(mode === "SINGLE" ? primaryTarget.homeX : partyCenter().x, mode === "SINGLE" ? primaryTarget.homeY : partyCenter().y);

    if (B.elParry) {
      B.elParry.hidden = !!unparryable;
      B.elParry.disabled = !!unparryable;
      B.elParry.textContent = "TANGKIS!";
    }
    renderActions();
    // Ketukan pertama ditetapkan sekarang; ancang-ancangnya mulai setelah fase maju (t = approachMs).
    startBeat(beats[0]);
    if (lesson) startPractice(B.parry, pristine);
  }

  function attackEnd(beats) {
    return beats[beats.length - 1].strikeAt + BEAT_RULES.hitHoldMs + BEAT_RULES.returnMs;
  }

  // ---- Pelajaran Skill dan Break (P0 5.9g B): paling banyak satu tiap giliran Sora dimulai, nomor kecil dulu ----
  // Laga dihitung per permainan yang sedang dimuat, tanpa duel; Ulangi pertarungan = laga yang sama. Sesudah aplikasi
  // dibuka lagi, laga pertama sudah lewat bila pelajaran Skill sudah tidak tertunda.
  const tutorFights = { state: null, count: 0, later: false, again: false };

  function countTutorFight(sis) {
    const F = tutorFights;
    const again = F.again;
    F.again = false;
    if (B.duel) return;
    if (F.state !== sis.state) F.count = 0;
    F.state = sis.state;
    if (again) return;
    F.count++;
    F.later = F.count > 1 || !tutorialDue("skill");
  }

  function hasBreakPips(e) {
    return e.alive && e.maxBreak > 0 && !isBreakImmune(e);
  }

  // true = satu pelajaran tampil.
  function soraTurnLesson() {
    B.soraTurns++;
    const later = tutorFights.later;
    if ((later || B.soraTurns >= 2) && tutorialDue("skill")) {
      showLesson("skill", function () { return []; });
    } else if (later && tutorialDue("break")) {
      showLesson("break", function () {
        const foe = B.enemies.find(function (e) { return e.uid === B.selectedEnemyUid && hasBreakPips(e); }) || B.enemies.find(hasBreakPips);
        return foe ? [unitSpot(foe, 20)] : [];
      });
    }
    return B.tutorHold;
  }

  // ---- Latihan menangkis (P0 5.9g C) ----
  // Serangan musuh pertama selama pelajaran "parry" belum dilihat. Ritme, jendela, dan isyaratnya asli; percobaan yang
  // gagal tidak mengubah apa pun dan serangan yang sama diulang di dalam giliran yang sama.
  const PRACTICE_REPEAT_MS = 800;
  const PRACTICE_LATE_MS = 400; // ketukan sesudah jendela tutup sampai sekian lama = "terlambat"

  function tutorialDue(id) {
    const UI = global.UI;
    return !B.duel && Boolean(UI && typeof UI.isTutorialDue === "function" && UI.isTutorialDue(id)) && UI.getScreen() === "BATTLE";
  }

  // Jurus latihan: jurus pertama penyerang yang SINGLE, satu ketukan, tanpa tipuan; tidak ada = jurus pertamanya.
  // null = bukan saatnya, atau jurusnya tidak bisa ditangkis (pelajaran menunggu serangan berikutnya).
  function practiceMove(enemy, move) {
    if (!tutorialDue("parry") || !getParryConfig()) return null;
    const own = (enemy.moveIds || []).map(getMoveDef).filter(Boolean);
    const pick = own.find(function (m) {
      const beats = getMoveBeats(m);
      return moveMode(m) === "SINGLE" && beats.length === 1 && typeof beats[0].holdMax !== "number";
    }) || own[0] || move;
    return getMoveBeats(pick).length ? pick : null;
  }

  // Tampilkan satu pelajaran; waktu laga berhenti sampai ditutup (atau sampai latihannya dimulai).
  // spots() = tokoh yang disorot, dihitung sesudah bingkai digambar.
  function showLesson(id, spots, practice, after) {
    const session = B.sessionId;
    renderFrame(); // panel regu, kamera, dan letak nama musuh sesuai keadaan sekarang
    B.tutorHold = true;
    const names = B.hudRects.filter(function (r) { return r.side === "ENEMY"; });
    global.UI.showTutorial(id, {
      rects: spots(),
      avoid: names.map(function (r) { return toPage(r.x, r.y, r.w, r.h); }),
      practice: practice
    }, function (res) {
      if (B.sessionId !== session) return;
      releaseLesson();
      if (after) after(res);
    });
  }

  function releaseLesson() {
    B.tutorHold = false;
    B.lastSimTs = 0;
  }

  function dropLesson() {
    if ((B.tutorHold || (B.parry && B.parry.practice)) && global.UI && typeof global.UI.cancelTutorial === "function") global.UI.cancelTutorial();
  }

  function toPage(x, y, w, h) {
    const c = B.canvas.getBoundingClientRect();
    return { x: c.left + x, y: c.top + y, w: w, h: h };
  }

  // Kotak satu tokoh di layar, dari segitiga bantuan di atas kepala sampai kaki. below = tambahan di bawah kaki.
  function unitSpot(u, below) {
    const head = worldToScreen(u.x, u.y - unitHeight(u) - (u.side === "ALLY" ? 30 : 0));
    const h = worldToScreen(u.x, u.y).y + (below || 0) - head.y;
    return toPage(head.x - h * 0.4, head.y, h * 0.8, h);
  }

  function practiceSpots(P) {
    return (P.mode === "SINGLE" && P.primary ? [P.primary] : B.allies.filter(function (a) { return a.alive; }))
      .concat(P.attacker).map(function (u) { return unitSpot(u); });
  }

  function startPractice(P, pristine) {
    P.practice = { pristine: pristine, ctl: null, failedAt: -1, said: false, early: false };
    showLesson("parry", function () { return practiceSpots(P); }, function (ctl) {
      P.practice.ctl = ctl;
      releaseLesson();
    }, function (res) {
      P.practice = null;
      if (res.skipped) resetAttack(P, pristine); // dilewati: serangannya berjalan biasa dari awal
    });
  }

  // Serangan yang sama dari awal, tanpa menghitung aksi atau sasaran beruntun lagi.
  function resetAttack(P, pristine) {
    P.beats = JSON.parse(pristine);
    P.elapsed = 0;
    P.finishAt = attackEnd(P.beats);
    P.aborted = false;
    P.returnFrom = null;
    P.posX = P.posY = 0;
    startBeat(P.beats[0]);
  }

  function practiceSay(P, kind) {
    const X = P.practice;
    if (X.said) return;
    X.said = true;
    X.ctl.fail(kind);
  }

  // Satu ketukan latihan selesai. true = belum berhasil seluruhnya: tidak ada damage, status, atau hadiah.
  function practiceBeat(P, beat) {
    if (!beat.success) {
      P.practice.failedAt = P.elapsed;
      if (P.beats.some(function (b) { return !b.resolved; })) P.aborted = true;
      return true;
    }
    if (P.beats.some(function (b) { return !b.success; })) {
      playSFX("parry_perfect");
      return true;
    }
    // Berhasil: ketukan sebelumnya baru dihitung sekarang, lalu serangan dilanjutkan sebagai tangkisan biasa.
    P.practice.ctl.done();
    P.beats.forEach(function (b) { if (b !== beat) rewardBeat(P, b); });
    return false;
  }

  function stepPractice(P) {
    const X = P.practice;
    if (X.failedAt < 0) return;
    const since = P.elapsed - X.failedAt;
    if (since >= PRACTICE_LATE_MS) practiceSay(P, X.early ? "EARLY" : "NONE");
    if (since < PRACTICE_REPEAT_MS) return;
    resetAttack(P, X.pristine);
    X.failedAt = -1;
    X.said = X.early = false;
  }

  function partyCenter() {
    const alive = B.allies.filter(function (a) { return a.alive; });
    if (!alive.length) return { x: 210, y: CAM_FOCUS_Y };
    let sx = 0, sy = 0;
    for (let i = 0; i < alive.length; i++) { sx += alive[i].homeX; sy += alive[i].homeY; }
    return { x: sx / alive.length, y: sy / alive.length };
  }

  function beatTargetPoint(beat) {
    const P = B.parry;
    if (P.mode === "AOE") return partyCenter();
    const t = beat.targets[0];
    return t ? { x: t.homeX, y: t.homeY } : partyCenter();
  }

  // Ketukan dimulai: target ditetapkan (RANDOM: diacak sekarang) dan jendela dihitung.
  function startBeat(beat) {
    const P = B.parry;
    if (!P || beat.started) return;
    beat.started = true;
    if (P.mode === "AOE") {
      beat.targets = B.allies.filter(function (a) { return a.alive; });
    } else if (P.mode === "RANDOM") {
      const r = chooseRandomTarget();
      beat.targets = r ? [r] : [];
    } else {
      beat.targets = P.primary && P.primary.alive ? [P.primary] : [];
    }
    // Garis Takdir: ketukan ke unit dengan autoFullParry (SINGLE / RANDOM) otomatis sukses.
    beat.auto = !P.unparryable && P.mode !== "AOE" && beat.targets.length === 1 && beat.targets[0].autoFullParry > 0;
    // feintSlowPct: ayunan ketukan tipuan (holdMax) diperlambat X% (terbesar di antara target);
    // detik kena dan ketukan sesudahnya ikut bergeser.
    if (beat.feint && !P.unparryable) {
      let slow = 0;
      for (let i = 0; i < beat.targets.length; i++) slow = Math.max(slow, getParryModValue(beat.targets[i], "feintSlowPct"));
      if (slow > 0) {
        const newSwing = Math.max(BEAT_RULES.minSwingMs, Math.round(beat.swing * (1 + slow / 100)));
        const d = newSwing - beat.swing;
        if (d > 0) {
          beat.swing = newSwing;
          beat.strikeAt += d;
          for (let k = beat.index + 1; k < P.beats.length; k++) { P.beats[k].start += d; P.beats[k].strikeAt += d; }
          P.finishAt += d;
        }
        beat.feintSlowPct = slow;
      }
    }
    let bonus = 0;
    for (let i = 0; i < beat.targets.length; i++) bonus = Math.max(bonus, getParryWindowBonus(beat.targets[i]));
    beat.windowBonus = bonus;
    if (P.unparryable) {
      beat.winStart = beat.strikeAt;
      beat.winEnd = beat.strikeAt;
    } else {
      beat.winStart = Math.max(beat.start, beat.strikeAt - (P.cfg.windowBeforeMs + bonus));
      beat.winEnd = beat.strikeAt + P.cfg.windowAfterMs;
    }
    // Posisi: ketukan 1 mulai dari posisi maju (hasil fase maju); ketukan berikutnya mulai dari
    // titik kena sebelumnya lalu ancang-ancang kembali ke posisi maju - 12 px (tanpa fase maju ulang).
    const atk = P.attacker;
    const prev = beat.index > 0 ? P.beats[beat.index - 1] : null;
    beat.fromX = prev && typeof prev.fwdX === "number" ? prev.fwdX : P.anchorX;
    beat.fromY = prev && typeof prev.fwdY === "number" ? prev.fwdY : P.anchorY;
    const tp = beatTargetPoint(beat);
    const dirX = tp.x - atk.homeX;
    const dirY = tp.y - atk.homeY;
    const len = Math.max(1, Math.hypot(dirX, dirY));
    beat.retreatX = P.anchorX - (dirX / len) * BEAT_RULES.retreatPx;
    beat.retreatY = P.anchorY - (dirY / len) * BEAT_RULES.retreatPx * 0.3;
    const fwd = lungeOffset(atk, P.move, tp, beat.targets);
    beat.fwdX = fwd.x;
    beat.fwdY = fwd.y;
    if (P.move.stay) beat.retreatX = beat.retreatY = beat.fwdX = beat.fwdY = 0;
  }

  // Waktu parry saat ini (ms sejak serangan dimulai), presisi di antara frame.
  function parryNow() {
    const P = B.parry;
    if (!P) return 0;
    if (B.manualClock || B.hitStopMs > 0 || B.paused || B.tutorHold || !B.lastSimTs) return P.elapsed;
    const now = (global.performance && performance.now) ? performance.now() : Date.now();
    return P.elapsed + clamp(now - B.lastSimTs, 0, 50);
  }

  function handleParryInput() {
    if (B.phase === "ENEMY_PARRY" && B.parry) {
      const P = B.parry;
      if (P.unparryable || P.ended || B.tutorHold) return;
      const X = P.practice;
      if (X && X.failedAt >= 0) { practiceSay(P, "LATE"); return; }
      const t = parryNow();
      // Satu masukan per ketukan: ketukan yang sedang berjalan (sudah mulai, jendela belum tutup).
      for (let i = 0; i < P.beats.length; i++) {
        const b = P.beats[i];
        if (b.resolved || b.input) continue;
        if (t < b.start) {                 // jeda sebelum ketukan berikut: diabaikan
          if (X) X.early = true;
          return;
        }
        if (t > b.winEnd) {                // jendela ketukan ini sudah lewat
          if (X) { practiceSay(P, "LATE"); return; }
          continue;
        }
        if (!b.started) startBeat(b);
        if (b.auto) return;                // ketukan otomatis (Garis Takdir): masukan diabaikan
        const ok = t >= b.winStart && t <= b.winEnd;
        b.input = { t: Math.round(t), ok: ok };
        if (!ok) {
          const lead = b.targets[0];
          if (X) practiceSay(P, "EARLY");
          else if (lead) spawnFloat(lead, "TERLALU CEPAT", "#adb5bd", 12);
        } else if (P.elapsed >= b.strikeAt) {
          resolveBeat(b, true);
          afterBeatResolved();
        }
        return;
      }
    } else if (B.phase === "QTE_RUN" && B.qte) {
      handleQteTap(false);
    }
  }

  // ON_PARRY_BEAT (tiap ketukan sukses): pantulan PARRY_MOD.reflectPct (Deflect Impact 25%, BLUNT)
  // ditambah reflectPct stance (Vanguard III, STANCES)
  // = persen damage ketukan itu ke penyerang, lewat jalur damage tunggal.
  function applyParryBeatHooks(t, atk, P, beat) {
    if (!atk.alive) return;
    const pm = getPassiveParryMod(t);
    const std = getStanceTierDef(t);
    const reflPct = pm.reflectPct + (t.tempParryMod ? numOr(t.tempParryMod.reflectPct, 0) : 0) + numOr(std && std.reflectPct, 0);
    if (reflPct > 0) {
      const rawPot = computeDamage(atk, t, { power: P.power, dmgType: P.dmgType, noMiss: true });
      const refDmg = Math.max(1, Math.round(rawPot.dmg * (reflPct / 100)));
      const dealt = dealDamageToUnit(atk, refDmg, { dmgType: pm.reflectDmgType || "BLUNT" });
      if (dealt > 0) spawnFloat(atk, "PANTUL -" + dealt, "#74c0fc", 13);
      (P.reflects || (P.reflects = [])).push({ beat: beat.index, by: t.id, pct: reflPct, beatDmg: rawPot.dmg, dmg: refDmg, dealt: dealt });
    }
  }

  // Ketukan sukses: FP, pantulan, Support Gauge.
  function rewardBeat(P, beat) {
    const atk = P.attacker;
    const targets = beat.targets.filter(function (u) { return u.alive; });
    const fpGain = Math.max(0, Math.round(numOr(P.cfg && P.cfg.fpPerBeat, 0)));
    playSFX("parry_perfect");
    triggerHitStop(45);
    triggerShake(4, 110);
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i];
      // FP per ketukan sukses = PARRY_CONFIG.fpPerBeat + PARRY_MOD.fpOnParry (pasif + sementara).
      const gain = fpGain + Math.max(0, Math.round(getParryModValue(t, "fpOnParry")));
      t.fp = clamp(t.fp + gain, 0, t.maxFp);
      setPoseAct(t, 2, 0.32); // frame 3: menangkis
      spawnFloat(t, (beat.auto ? "GARIS TAKDIR! +" : "TANGKIS! +") + gain + " FP", "#ffe066", 15);
      spawnHitParticles(t.x + 30, t.y - unitHeight(t) * 0.5, "#ffe066", 12);
      spawnFx("parry", t.x + 30, bodyY(t), t);
      applyParryBeatHooks(t, atk, P, beat);
    }
    addSupportGauge(10); // tanpa efek bila Support Gauge tidak aktif
  }

  function resolveBeat(beat, success) {
    const P = B.parry;
    if (!P || beat.resolved) return;
    beat.resolved = true;
    beat.success = !!success && !P.unparryable;
    const atk = P.attacker;
    const targets = beat.targets.filter(function (u) { return u.alive; });
    if (P.practice && practiceBeat(P, beat)) return;

    if (beat.success) {
      rewardBeat(P, beat);
    } else {
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        if (!t.alive) continue;
        // Tempest: Chain hilang saat ketukan gagal
        if (t.id === "sora" && t.stance === "TEMPEST" && t.chain > 0) {
          if (t.skills.sora_dw_tempest >= 2 && !t.tempest2SaveUsed) {
            t.tempest2SaveUsed = true;
            t.chain = Math.max(0, t.chain - 1);
          } else {
            t.chain = 0;
          }
        }
        const res = computeDamage(atk, t, {
          power: P.power,
          dmgType: P.dmgType,
          isAoe: P.mode === "AOE",
          parryResult: "FAIL"
        });
        if (res.missed) {
          spawnFloat(t, "HINDAR!", "#a8e6cf", 14);
          continue;
        }
        // Balanced III: sekali per laga satu ketukan gagal tidak memberi damage.
        const td = t.stance === "BALANCED" ? getStanceTierDef(t) : null;
        if (td && td.failNoDamageOnce && !t.balanced3Used) {
          t.balanced3Used = true;
          spawnFloat(t, "TERTAHAN!", "#a8e6cf", 14);
          (P.failNoDamage || (P.failNoDamage = [])).push(t.id);
          continue;
        }
        // PARRY_MOD.failMitigatePct (pasif, mis. Gaya Perisai 10/20/30%, + sementara), maks 100.
        const mit = clamp(getParryModValue(t, "failMitigatePct"), 0, 100);
        if (mit > 0) res.dmg = Math.max(1, Math.round(res.dmg * (1 - mit / 100)));
        dealDamageToUnit(t, res.dmg, res);
        // Tekanan raid: ketukan AOE yang gagal (RAID_PRESSURE_DIVE / APEX_PRESSURE), lewat jalur damage tunggal.
        if (P.mode === "AOE" && atk.pressure && atk.pressure.pct > 0 && t.alive && B.phase !== "ENDED") {
          const pDmg = Math.max(1, Math.round(t.maxHp * atk.pressure.pct / 100 * numOr((getStanceTierDef(t) || {}).dmgTakenMult, 1)));
          const pDealt = dealDamageToUnit(t, pDmg, { source: atk.pressure.rule });
          spawnFloat(t, "TEKANAN -" + pDealt, "#e599f7", 12);
          (P.pressure || (P.pressure = [])).push({ id: t.id, rule: atk.pressure.rule, dmg: pDealt });
        }
        if (P.failedTargets.indexOf(t) < 0) P.failedTargets.push(t);
        if (P.move.genericAilment && t.alive && trueRandom() < 0.35) applyAilment(t, P.move.genericAilment, 65, 2);
      }
    }
  }

  // Setelah satu ketukan selesai: hentikan sisa ketukan bila serangan tidak bisa dilanjutkan.
  function afterBeatResolved() {
    const P = B.parry;
    if (!P || P.aborted) return;
    const anyAllyAlive = B.allies.some(function (a) { return a.alive; });
    const primaryGone = P.mode === "SINGLE" && !(P.primary && P.primary.alive);
    if (!P.attacker.alive || !anyAllyAlive || primaryGone) {
      const pending = P.beats.some(function (b) { return !b.resolved; });
      if (pending) {
        P.aborted = true;
        P.finishAt = P.elapsed + BEAT_RULES.returnMs;
      }
    }
  }

  // Pose penyerang mengikuti jadwal: fase maju (baris 1 diam, sebelum ketukan pertama),
  // ancang-ancang (frame 1), tahan (frame 2), ayun (frame 3), kena (frame 4, 150 ms),
  // lalu kembali dalam 250 ms setelah ketukan terakhir. pose.stage dan pose.k dipakai lembar jurus (stageCol).
  function updateAttackerPose(P) {
    const atk = P.attacker;
    const t = P.elapsed;
    let cur = null;
    for (let i = 0; i < P.beats.length; i++) {
      if (P.beats[i].started && t >= P.beats[i].start) cur = P.beats[i];
    }
    let x = 0, y = 0, crouch = 0, col = 0, row = 1, stage = null, stageK = 0;
    const lastStrike = P.beats[P.beats.length - 1].strikeAt;
    if (P.aborted || (cur && cur.index === P.beats.length - 1 && t >= cur.strikeAt + BEAT_RULES.hitHoldMs) || (!cur && t > lastStrike)) {
      // Kembali ke posisi awal
      const from = P.returnFrom || { x: P.posX, y: P.posY, t: t };
      if (!P.returnFrom) P.returnFrom = from;
      const k = clamp((t - from.t) / BEAT_RULES.returnMs, 0, 1);
      const e = 1 - Math.pow(1 - k, 2);
      x = from.x * (1 - e);
      y = from.y * (1 - e);
      row = 0;
      col = Math.floor(B.time * 6) % 4;
    } else if (!cur && P.approach && t < P.beats[0].start) {
      // Fase maju: easing halus (ease-in-out) dari posisi awal ke posisi maju, frame diam.
      const k = clamp(t / Math.max(1, P.approach.ms), 0, 1);
      const e = k * k * (3 - 2 * k);
      x = P.approach.toX * e;
      y = P.approach.toY * e;
      row = 0;
      col = Math.floor(B.time * 6) % 4;
    } else if (cur) {
      const tWindEnd = cur.start + cur.windup;
      const tHoldEnd = tWindEnd + cur.hold;
      if (t < tWindEnd) {
        const k = cur.windup > 0 ? clamp((t - cur.start) / cur.windup, 0, 1) : 1;
        const e = 1 - Math.pow(1 - k, 2);
        x = cur.fromX + (cur.retreatX - cur.fromX) * e;
        y = cur.fromY + (cur.retreatY - cur.fromY) * e;
        crouch = e;
        col = 0;
        stage = "WINDUP";
        stageK = k;
      } else if (t < tHoldEnd) {
        x = cur.retreatX;
        y = cur.retreatY;
        crouch = 1;
        col = 1;
        stage = "HOLD";
      } else if (t < cur.strikeAt) {
        const k = clamp((t - tHoldEnd) / Math.max(1, cur.swing), 0, 1);
        const e = k * k; // ayun dipercepat, tiba tepat di detik kena
        x = cur.retreatX + (cur.fwdX - cur.retreatX) * e;
        y = cur.retreatY + (cur.fwdY - cur.retreatY) * e;
        crouch = 1 - k;
        col = 2;
        stage = "SWING";
        stageK = k;
      } else {
        x = cur.fwdX;
        y = cur.fwdY;
        col = 3;
        stage = "HIT";
      }
    }
    P.posX = x;
    P.posY = y;
    atk.animOffsetX = x;
    atk.animOffsetY = y;
    atk.crouch = P.move.stay ? 0 : crouch;
    atk.pose = { row: row, col: col, stage: stage, k: stageK, moveId: P.move.id || null };
  }

  function updateEnemyAttack(dtMs) {
    const P = B.parry;
    if (!P || P.ended) return;
    P.elapsed += dtMs;
    const t = P.elapsed;
    for (let i = 0; i < P.beats.length && !P.aborted; i++) {
      const b = P.beats[i];
      if (!b.started) {
        if (t < b.start) break;
        startBeat(b);
      }
      if (!b.glinted && t >= b.strikeAt) {
        b.glinted = true;
        P.attacker.glint = 0.15;
        P.attacker.glintAt = P.move.projectile ? beatBodyPoint(P, b) : null; // kilau di benda yang tiba
        playSFX("glint");
        spawnMoveFx(P, b);
      }
      if (!b.resolved) {
        if (b.auto) {
          if (t >= b.strikeAt) { resolveBeat(b, true); afterBeatResolved(); }
        } else if (b.input) {
          if (t >= b.strikeAt) { resolveBeat(b, b.input.ok); afterBeatResolved(); }
        } else if (t > b.winEnd || (P.unparryable && t >= b.strikeAt)) {
          resolveBeat(b, false);
          afterBeatResolved();
        }
      }
      if (!B.parry || B.parry !== P) return; // tempur berakhir di tengah (Mode Aeterna)
    }
    updateAttackerPose(P);
    if (P.practice) { stepPractice(P); return; }
    const allDone = P.beats.every(function (b) { return b.resolved; });
    if ((allDone || P.aborted) && t >= P.finishAt) finishEnemyParrySequence();
  }

  // Unit yang menjadi target ketukan serangan ini (urutan pertama kali kena), hidup.
  function parryParticipants(P) {
    const out = [];
    for (let i = 0; i < P.beats.length; i++) {
      const tg = P.beats[i].targets || [];
      for (let k = 0; k < tg.length; k++) if (out.indexOf(tg[k]) < 0) out.push(tg[k]);
    }
    return out.filter(function (u) { return u && u.alive; });
  }

  // ON_FULL_PARRY milik peserta parry penuh (tidak ada yang mengurangi Break):
  //  - atkPct per Lv selama atkTurns giliran (Razor Timing), guaranteedNextCritAtLv3,
  //    avShiftSelfPct (Deflect Impact).
  //  - Ikatan Balasan Nata: PASSIVE_HOOK ON_SORA_FULL_PARRY bila Sora ikut menangkis penuh.
  // Rincian dicatat di P.fullParryFx.
  function applyFullParryHooks(P) {
    const fx = { atkBuffs: [], critNext: [], avSelf: [], nataLink: null };
    const units = parryParticipants(P);
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      const hooks = getParryHooks(u, "ON_FULL_PARRY");
      for (let h = 0; h < hooks.length; h++) {
        const e = hooks[h].e, lv = hooks[h].lv;
        const atkPct = lvValue(e, "atkPct", lv);
        if (atkPct > 0) {
          // fresh: durasi mulai dihitung di giliran unit itu berikutnya (buff didapat di giliran musuh).
          const turns = Math.max(1, Math.round(numOr(e.atkTurns, 1)));
          applyBuff(u, "ATK", atkPct, turns, "full_parry");
          u.buffs.forEach(function (b) { if (b.stat === "ATK" && b.tag === "full_parry") { b.fresh = true; b.turns = turns; } });
          spawnFloat(u, "ATK +" + atkPct + "%", "#74c0fc", 12);
          fx.atkBuffs.push({ id: u.id, lv: lv, pct: atkPct, turns: turns });
        }
        if (e.guaranteedNextCritAtLv3 && lv >= 3) { u.critNextTurn = true; fx.critNext.push(u.id); }
        if (numOr(e.avShiftSelfPct, 0) !== 0) { shiftAV(u, e.avShiftSelfPct); fx.avSelf.push({ id: u.id, pct: e.avShiftSelfPct }); }
      }
    }
    P.fullParryFx = fx;
    return fx;
  }

  // Ikatan Balasan (nata_u_link): follow-up Nata saat Sora menangkis penuh. Nilai dari SKILLS.
  function applyNataLink(P, atk) {
    const sora = parryParticipants(P).find(function (u) { return u.id === "sora"; });
    if (!sora || !atk.alive) return;
    const nata = B.allies.find(function (a) { return a.alive && a.id === "nata"; });
    if (!nata) return;
    const hooks = getParryHooks(nata, "ON_SORA_FULL_PARRY");
    for (let h = 0; h < hooks.length && atk.alive; h++) {
      const e = hooks[h].e, lv = hooks[h].lv;
      const pw = Array.isArray(e.followUpPowerByLv) && e.followUpPowerByLv.length
        ? numOr(e.followUpPowerByLv[clamp(lv, 1, e.followUpPowerByLv.length) - 1], 0) : numOr(e.followUpPower, 0);
      if (!(pw > 0)) continue;
      const fRes = computeDamage(nata, atk, { power: pw, dmgType: e.dmgType || nata.dmgType, noMiss: true });
      playSFX("slash");
      const dealt = dealDamageToUnit(atk, fRes.dmg, fRes);
      spawnFloat(nata, "IKATAN BALASAN!", "#80ed99", 13);
      if (P.fullParryFx) P.fullParryFx.nataLink = { lv: lv, power: pw, dmg: dealt };
    }
  }

  // Pelaku serangan balik (D49): SINGLE/RANDOM = penangkis ketukan terakhir; AOE = Sora, atau anggota
  // hidup pertama menurut urutan party bila Sora tumbang; tanpa anggota hidup = tidak ada serangan balik.
  function pickRiposteActor(P) {
    if (P.mode === "AOE") {
      const sora = B.allies.find(function (a) { return a.alive && a.id === "sora"; });
      return sora || B.allies.find(function (a) { return a.alive; }) || null;
    }
    const lastBeat = P.beats[P.beats.length - 1];
    const u = lastBeat.targets[0];
    return u && u.alive ? u : null;
  }

  // Power serangan balik = riposteBasePower x (1 + ripostePowerPct pelaku / 100); AOE dikali lagi
  // (1 + riposteAoeBonusPct / 100 x jumlah anggota hidup selain pelaku yang terkena AOE itu). Bonus Resolve
  // (STAT_RULES) dan bonus kuda-kuda Vanguard dikalikan sesudah ripostePowerPct dan hanya di sini, jadi tidak ikut
  // ke Tangkisan Balas.
  function computeRipostePower(P, actor) {
    const cfg = P.cfg || {};
    let power = numOr(cfg.riposteBasePower, 1) * (1 + ((actor && actor.passives ? actor.passives.ripostePct : 0) || 0) / 100);
    power *= 1 + numOr(actor && actor.passives && actor.passives.resRipostePct, 0) / 100;
    // Vanguard II/III: kuda-kuda Sora sendiri memperkuat serangan baliknya (STANCES.VANGUARD.tiers[n].riposteBonusPct, pecahan).
    const stance = actor && actor.stance === "VANGUARD" ? getStanceTierDef(actor) : null;
    power *= 1 + numOr(stance && stance.riposteBonusPct, 0);
    if (P.mode === "AOE") {
      const hit = [];
      for (let i = 0; i < P.beats.length; i++) {
        const tg = P.beats[i].targets || [];
        for (let k = 0; k < tg.length; k++) if (hit.indexOf(tg[k]) < 0) hit.push(tg[k]);
      }
      const others = hit.filter(function (u) { return u !== actor && u.alive; }).length;
      power *= 1 + (numOr(cfg.riposteAoeBonusPct, 0) / 100) * others;
    }
    return power;
  }

  // Balasan skill COUNTER (Tangkisan Balas, P0 v3.13 D148): satu balasan TAMBAHAN sesudah serangan balik biasa,
  // tiap kali pelaku serangan balik memasang kuda-kuda itu. Kuda-kudanya tetap aktif sampai giliran berikutnya
  // (tickStatusOnTurnStart); ketukan gagal = tidak sampai ke sini. Kekuatan dari Sistem.getSkillPower
  // (buildSkillEffects), tanpa ripostePowerPct dan Resolve. Tidak mengurangi Break.
  function skillCounter(P, actor, atk) {
    const c = actor.counter;
    if (!c || !actor.alive || !atk.alive) return;
    const res = computeDamage(actor, atk, { power: c.power, scale: c.scale, dmgType: c.dmgType, noMiss: true });
    spawnSlash(atk, atk.y - unitHeight(atk) * 0.6, c.dmgType, actor);
    spawnFloat(actor, "TANGKISAN BALAS!", "#a8e6cf", 15);
    playSFX("slash");
    const dealt = dealDamageToUnit(atk, res.dmg, res);
    if (res.isCrit) applyStanceCrit(actor);
    P.skillCounter = { actorId: actor.id, power: c.power, dmg: res.dmg, dealt: dealt, dmgType: c.dmgType };
  }

  function finishEnemyParrySequence() {
    const P = B.parry;
    if (!P || P.ended) return;
    P.ended = true;
    if (B.elParry) {
      B.elParry.hidden = true;
      B.elParry.disabled = true;
    }
    B.phase = "ANIMATING";

    const atk = P.attacker;
    atk.scripted = false;
    atk.pose = null;
    atk.crouch = 0;
    atk.animOffsetX = 0;
    atk.animOffsetY = 0;

    const fullParry = !P.unparryable && !P.aborted && P.beats.length > 0 &&
      P.beats.every(function (b) { return b.resolved && b.success; });
    P.fullParry = fullParry;

    if (fullParry && atk.alive) {
      // Semua ketukan sukses: serangan balik gratis, lalu efek ON_FULL_PARRY. Tidak mengurangi Break.
      // Tetap SATU serangan balik (satu animasi), juga untuk AOE.
      const actor = pickRiposteActor(P);
      if (actor) {
        const power = computeRipostePower(P, actor);
        const rRes = computeDamage(actor, atk, { power: power, dmgType: actor.dmgType, noMiss: true });
        animateLunge(actor, atk);
        setPoseAct(actor, 1, 0.45, { counter: true });
        spawnSlash(atk, atk.y - unitHeight(atk) * 0.45, actor.dmgType, actor);
        spawnFloat(actor, "SERANGAN BALIK!", "#ffd166", 17);
        playSFX("slash");
        const rDealt = dealDamageToUnit(atk, rRes.dmg, rRes);
        if (rRes.isCrit) applyStanceCrit(actor);
        P.riposte = { actorId: actor.id, power: power, dmg: rRes.dmg, dealt: rDealt, dmgType: actor.dmgType, count: 1 };
        setLog(actor.name + " menangkis seluruh ketukan dan membalas (" + rDealt + " damage)!");
        if (B.phase !== "ENDED") skillCounter(P, actor, atk);
      }
      applyFullParryHooks(P);
      applyNataLink(P, atk);
    }

    // Garis Takdir: satu muatan habis per serangan yang ketukannya ditangkis otomatis.
    const autoUnits = [];
    P.beats.forEach(function (b) { if (b.auto && b.targets[0] && autoUnits.indexOf(b.targets[0]) < 0) autoUnits.push(b.targets[0]); });
    autoUnits.forEach(function (u) { u.autoFullParry = Math.max(0, (u.autoFullParry || 0) - 1); });
    P.autoParry = autoUnits.map(function (u) { return u.id; });

    // Efek jurus (ailment / debuff) hanya untuk karakter yang terkena ketukan gagal.
    const effs = (P.move && Array.isArray(P.move.effects)) ? P.move.effects : [];
    if (effs.length && atk.alive) {
      for (let i = 0; i < P.failedTargets.length; i++) {
        const t = P.failedTargets[i];
        if (!t.alive) continue;
        for (let k = 0; k < effs.length; k++) {
          const ef = effs[k];
          if (ef.tag === "AILMENT") applyAilment(t, ef.type, numOr(ef.chance, 70), numOr(ef.turns, 2));
          else if (ef.tag === "DEBUFF" || ef.tag === "BUFF") {
            applyBuff(t, ef.stat, ef.pct, numOr(ef.turns, 2));
            spawnFloat(t, ef.stat + " " + (ef.pct > 0 ? "+" : "") + ef.pct + "%", ef.pct > 0 ? "#74c0fc" : "#ffa94d", 12);
          }
        }
      }
    }

    // Yomi Phantom Step: AV -25% akhir giliran
    if (atk.alive && atk.special === "PHANTOM_STEP") {
      shiftAV(atk, -25);
    }

    B.lastParry = P;
    B.parry = null;
    updateHostHUD();
    scheduleNextTurn(580);
  }

  // =========================================================================
  // 11. ACTIVE SKILL QTE (GILIRAN PARTY — HORMATI autoTiming)
  // =========================================================================
  function startSkillExecution(actor, skillDef, target) {
    const sis = getSistemBridge();
    const autoTiming = !!(sis.state.meta && sis.state.meta.autoTiming);
    const skillLv = (actor.skills && actor.skills[skillDef.id]) || 1;

    // Tolak skill yang masih jeda (sama seperti cek CD Potion di doUseItem)
    const cdLeft = actor.cooldowns[skillDef.id] || 0;
    if (cdLeft > 0) { setLog(skillDef.name + " masih jeda " + cdLeft + " giliran."); renderActions(); return; }
    // oncePerBattle (data skill): sekali per laga.
    if (skillDef.oncePerBattle && actor.oncePerBattleUsed[skillDef.id]) { setLog(skillDef.name + " hanya sekali per laga."); renderActions(); return; }
    // stimCost (data skill): memakai stimulan dari kuota laga pelaku (FIELD_MOD fieldStimQuota pasif).
    const stimCost = getSkillStimCost(skillDef);
    if (stimCost > actor.stimLeft) { setLog("Stimulan habis untuk " + skillDef.name + "."); renderActions(); return; }
    actor.stimLeft -= stimCost;
    if (skillDef.oncePerBattle) actor.oncePerBattleUsed[skillDef.id] = true;

    // Potong FP & pasang Cooldown (cd dari data resmi; berlaku di semua level, termasuk Lv5)
    const effCost = getSkillFpCost(actor, skillDef);
    actor.fp = Math.max(0, actor.fp - effCost);
    if (skillDef.cd > 0) {
      actor.cooldowns[skillDef.id] = skillDef.cd;
      actor.cooldownsFresh[skillDef.id] = true;
    }

    // Catat untuk Kagerou MIMIC_COPY & Mesin Pembelajar ADAPT_SKILL
    if (actor.id === "sora") {
      B.lastSoraSkillId = skillDef.id;
      B.lastSoraSkillHits = (skillDef.qte && skillDef.qte.hits) || 1;
    }
    if (target && target.side === "ENEMY" && hasRule(target, "ADAPTIVE_DEF_REPEAT_SKILL")) {
      if (target.lastPlayerSkillHit === skillDef.id) {
        target.adaptStacks = Math.min(3, target.adaptStacks + 1);
        spawnFloat(target, "ADAPTASI DEF +20%!", "#ffa94d", 13);
      }
      target.lastPlayerSkillHit = skillDef.id;
    }

    const qte = skillDef.qte;
    if (!qte) {
      finalizeSkillExecution(actor, skillDef, target, skillLv, 1.0, false, "NONE");
      return;
    }

    // Hormati sakelar Sistem.state.meta.autoTiming (+10% datar, tanpa perfectBonus)
    if (autoTiming) {
      spawnFloat(actor, "OTOMATIS +10%", "#74c0fc", 13);
      finalizeSkillExecution(actor, skillDef, target, skillLv, 1.10, false, "AUTO");
      return;
    }

    // Jalankan Active Skill QTE interaktif
    const hits = qte.hits || 1;
    const isHold = qte.pattern === "HOLD_RELEASE";
    const rings = [];
    for (let i = 0; i < hits; i++) {
      rings.push({
        delay: 140 + i * 560,
        dur: isHold ? 750 : 540,
        resolved: false,
        grade: null
      });
    }

    setPoseAct(actor, 1, 2.5); // frame 2 selama QTE skill
    B.phase = "QTE_RUN";
    B.qte = {
      actor: actor,
      skillDef: skillDef,
      target: target,
      skillLv: skillLv,
      pattern: qte.pattern || "SINGLE",
      isHold: isHold,
      holding: false,
      rings: rings,
      elapsed: 0,
      perfectWin: 78,
      goodWin: 170,
      perfectCount: 0,
      goodCount: 0,
      resolvedCount: 0
    };

    setLog(actor.name + " menyiapkan " + skillDef.name + ". " + (isHold ? "Tahan, lalu lepas tepat di cincin!" : "Ketuk tepat di cincin!"));
    if (B.elParry) {
      B.elParry.hidden = false;
      B.elParry.disabled = false;
      B.elParry.textContent = isHold ? "TAHAN & LEPAS!" : "KETUK!";
    }
    renderActions();
  }

  function handleQteTap(isRelease) {
    const Q = B.qte;
    if (!Q || B.phase !== "QTE_RUN") return;
    if (Q.isHold && !isRelease) {
      Q.holding = true;
      return;
    }
    if (!Q.isHold && isRelease) return;

    let ring = null;
    for (let i = 0; i < Q.rings.length; i++) {
      if (!Q.rings[i].resolved && Q.elapsed >= Q.rings[i].delay - 40) {
        ring = Q.rings[i];
        break;
      }
    }
    if (!ring) return;

    const diff = Math.abs(Q.elapsed - (ring.delay + ring.dur));
    let grade = "MISS";
    if (diff <= Q.perfectWin) {
      grade = "PERFECT";
      Q.perfectCount++;
      playSFX("parry_perfect");
      spawnFloat(Q.actor, "SEMPURNA!", "#ffe066", 15);
    } else if (diff <= Q.goodWin) {
      grade = "GOOD";
      Q.goodCount++;
      playSFX("ui_click");
      spawnFloat(Q.actor, "BAGUS +15%", "#74c0fc", 14);
    } else {
      playSFX("ui_click");
      spawnFloat(Q.actor, "BIASA", "#ced4da", 13);
    }

    ring.resolved = true;
    ring.grade = grade;
    Q.resolvedCount++;

    if (Q.resolvedCount >= Q.rings.length) {
      completeQte();
    }
  }

  function completeQte() {
    const Q = B.qte;
    if (!Q) return;
    if (B.elParry) {
      B.elParry.hidden = true;
      B.elParry.disabled = true;
    }

    let mult = 1.0;
    let triggerPerfectBonus = false;
    let gradeLabel = "MISS";
    if (Q.perfectCount === Q.rings.length) {
      mult = 1.30;
      triggerPerfectBonus = true;
      gradeLabel = "PERFECT";
    } else if (Q.perfectCount + Q.goodCount > 0) {
      mult = 1.15;
      gradeLabel = "GOOD";
    }

    const { actor, skillDef, target, skillLv } = Q;
    B.qte = null;
    finalizeSkillExecution(actor, skillDef, target, skillLv, mult, triggerPerfectBonus, gradeLabel);
  }

  function finalizeSkillExecution(actor, skillDef, target, skillLv, qteMult, triggerPerfectBonus, gradeLabel) {
    B.actionSeq++;
    B.phase = "ANIMATING";
    startSkillMotion(actor, skillDef, target && target.side === "ENEMY" ? target : null);
    setPoseAct(actor, 1, 0.45, { skillId: skillDef.id }); // menyerang (skill tidak memberi FP dasar)
    playSFX("slash");

    const effs = buildSkillEffects(skillDef, skillLv);
    if (triggerPerfectBonus && skillDef.qte && skillDef.qte.perfectBonus) {
      const pb = Array.isArray(skillDef.qte.perfectBonus) ? skillDef.qte.perfectBonus : [skillDef.qte.perfectBonus];
      // Bonus QTE Perfect tidak pernah mengurangi Break.
      for (let i = 0; i < pb.length; i++) if (pb[i] && pb[i].tag !== "BREAK") effs.push(pb[i]);
    }

    const hitTargets = [];
    beginBreakAction("SKILL");
    try { executeModularEffects(actor, effs, target, { qteMult: qteMult, skillLv: skillLv, hitTargets: hitTargets }); } finally { endBreakAction(); }
    rollWeaponBleed(actor, hitTargets);
    // reqChain + consumeChain: Chain dipakai habis setelah efek (bonus Chain tetap berlaku untuk serangan ini)
    if (skillDef.consumeChain && skillDef.reqChain) {
      actor.chain = clamp(actor.chain - skillDef.reqChain, 0, 3);
      spawnFloat(actor, "RANTAI " + actor.chain + "/3", "#e599f7", 13);
    }
    addSupportGauge(8);

    const tagText = gradeLabel === "PERFECT" ? " [PERFECT +30%]" : gradeLabel === "GOOD" ? " [GOOD +15%]" : gradeLabel === "AUTO" ? " [AUTO +10%]" : "";
    setLog(actor.name + " memakai " + skillDef.name + tagText + "!");
    updateHostHUD();
    scheduleNextTurn(560);
  }

  // =========================================================================
  // 12. AKSI PARTY: ATTACK, GUARD, ITEM, STANCE, ASSIST, FLEE
  // =========================================================================
  // FP serangan dasar (D50): PARRY_CONFIG.fpOnBasicAttack, hanya bila serangan KENA.
  function getBasicAttackFp() {
    const cfg = dataTable("PARRY_CONFIG", null);
    return Math.max(0, Math.round(numOr(cfg && cfg.fpOnBasicAttack, 0)));
  }

  // ue_wpn_bleed: satu undian per aksi per target yang kena serangan dasar atau skill berdamage. Serangan balik
  // dan Raid Assist tidak lewat sini. Lama BLEED = mod.bleedTurns di UNIQUE_EFFECTS.
  function rollWeaponBleed(actor, targets) {
    const chance = actor.side === "ALLY" ? numOr(actor.passives && actor.passives.bleedChancePct, 0) : 0;
    if (!(chance > 0) || B.phase === "ENDED") return;
    const ue = (dataTable("UNIQUE_EFFECTS", {}).weapon || []).find(function (e) { return e.mod && e.mod.bleedChancePct; });
    const turns = numOr(ue && ue.mod.bleedTurns, 2);
    for (let i = 0; i < targets.length; i++) {
      if (targets[i].side === "ENEMY") applyAilment(targets[i], "BLEED", chance, turns, { quiet: true });
    }
  }

  function doBasicAttack(actor, target) {
    if (!target || !target.alive) return;
    B.actionSeq++;
    B.phase = "ANIMATING";
    renderActions();
    animateLunge(actor, target);
    setPoseAct(actor, 1, 0.45); // frame 2: menyerang
    playSFX("slash");

    // Sable Chime Snare Hazard (P2 Bab 4.3)
    if (B.hazardChimeSnare > 0) {
      const snareDmg = Math.max(1, Math.round(actor.maxHp * 0.10));
      dealDamageToUnit(actor, snareDmg, {});
      shiftAV(actor, 15);
      B.hazardChimeSnare--;
      spawnFloat(actor, "PERANGKAP LONCENG!", "#ff6b6b", 13);
      if (B.phase === "ENDED") return;
      if (!actor.alive) { scheduleNextTurn(500); return; }
    }

    const res = computeDamage(actor, target, { power: 1.0, dmgType: actor.dmgType });
    spawnSlash(target, target.y - 26, actor.dmgType, actor, res.missed);
    if (res.missed) {
      // Luput (EVA / BLIND): tanpa FP.
      spawnFloat(target, "MELESET", "#adb5bd", 14);
      if (target.duelistId) { // lawan duel menangkis
        setPoseAct(target, 2, 0.32);
        spawnFx("parry", target.x, bodyY(target), target);
      }
      setLog(actor.name + " menyerang " + target.name + ", namun meleset!");
    } else {
      // FP serangan dasar yang kena: PARRY_CONFIG.fpOnBasicAttack + Balanced II/III (basicFpBonus).
      // + kelipatan 10 Resolve (STAT_RULES).
      const fpGain = getBasicAttackFp() + getStanceBasicFpBonus(actor) + numOr(actor.passives && actor.passives.basicFp, 0);
      actor.fp = clamp(actor.fp + fpGain, 0, actor.maxFp);
      const dealt = dealDamageToUnit(target, res.dmg, res);
      if (B.phase === "ENDED") return; // duel berakhir pada serangan ini
      rollWeaponBleed(actor, [target]);
      // Serangan dasar tidak mengurangi Break.
      if (res.isCrit) applyStanceCrit(actor);
      if (actor.id === "sora" && actor.stance === "TEMPEST") {
        actor.chain = clamp(actor.chain + (res.isCrit ? numOr((getStanceTierDef(actor) || {}).critChainGain, 1) : 1), 0, 3);
      }
      addSupportGauge(6);
      setLog(actor.name + " menyerang " + target.name + " sebesar " + dealt + " damage (+" + fpGain + " FP).");
    }
    updateHostHUD();
    scheduleNextTurn(520);
  }

  function doGuard(actor) {
    B.phase = "ANIMATING";
    renderActions();
    actor.guarding = true;
    const fpGain = Math.max(0, Math.round(numOr(getGuardConfig().fp, 0)));
    actor.fp = clamp(actor.fp + fpGain, 0, actor.maxFp);
    playSFX("ui_click");
    spawnFloat(actor, "BERTAHAN +" + fpGain + " FP", "#74c0fc", 15);
    setLog(actor.name + " bersiap bertahan! Damage masuk berkurang & +" + fpGain + " FP.");
    updateHostHUD();
    scheduleNextTurn(440);
  }

  // Kurangi stok pouch: tempur uji = salinan lokal; Sistem asli = Sistem.consumePouchItem (menolak stok 0);
  // dummy uji mandiri = state dummy di memori (tidak pernah ke save).
  function consumeBattleItem(sis, itemId) {
    if (isDevTest() || sis._isDummy) {
      const pouch = getBattlePouch(sis);
      if (!pouch || !(pouch[itemId] > 0)) return false;
      pouch[itemId]--;
      return true;
    }
    if (typeof sis.consumePouchItem !== "function") return false;
    const res = sis.consumePouchItem(itemId);
    return Boolean(res && res.ok);
  }

  function doUseItem(actor, itemId, target) {
    if (B.duel) { setLog("Item tidak bisa dipakai saat duel."); return; }
    const sis = getSistemBridge();
    const pouch = getBattlePouch(sis);
    if (!pouch || !pouch[itemId] || pouch[itemId] <= 0) return;

    const item = ITEM_DEFS[itemId];
    if (!item) return;

    const data = getItemData(itemId);
    const itemName = data.name || item.name;

    // Cek CD Potion / Med (dimodifikasi oleh Tangan Cekatan Sora)
    // Tangan Cekatan (FIELD_MOD potCdDeltaLv1 / medCdDeltaLv2 / potEffPctLv2, SKILLS) milik Sora.
    const soraRaw = sis.state.roster.sora || {};
    let potCdDelta = 0, medCdDelta = 0, potEffPct = 0;
    forEachAlwaysOnEffect({ side: "ALLY", skills: soraRaw.skills || {}, leftHand: soraRaw.leftHand }, function (e, lv, def) {
      if (e.tag !== "FIELD_MOD" || (def.owner && def.owner !== "sora")) return;
      potCdDelta += lvGateValue(e, "potCdDelta", lv);
      medCdDelta += lvGateValue(e, "medCdDelta", lv);
      potEffPct += lvGateValue(e, "potEffPct", lv);
    });
    const baseCd = numOr(data.baseCd, 0); // jeda dasar dari CONSUMABLES
    const potBonus = 1 + potEffPct / 100;

    if (item.cat === "POT" && B.potCd > 0) { setLog("Ramuan masih jeda " + B.potCd + " giliran."); return; }
    if (item.cat === "MED" && B.medCd > 0) { setLog("Obat masih jeda " + B.medCd + " giliran."); return; }

    // Smoke Bomb dicek sebelum stok dikurangi (tidak ada pengembalian stok ke pouch).
    if (itemId === "smoke_bomb" && !canFleeBattle()) {
      setLog(itemName + " tidak mempan di pertarungan ini!");
      return;
    }
    // Barang Kebangkitan: hanya anggota yang tumbang di laga ini. Semua penolakan sebelum stok dikurangi.
    if (item.target === "FALLEN") {
      if (!actor.alive || getFallenAllies().indexOf(target) < 0) { setLog("Tidak ada rekan yang tumbang."); return; }
      if (target.permaFallen && !(typeof sis.undoCompanionFallen === "function" && sis.undoCompanionFallen(target.id).ok)) {
        setLog(target.name + " tidak bisa ditolong lagi.");
        return;
      }
    }
    if (!consumeBattleItem(sis, itemId)) {
      setLog("Stok " + itemName + " habis.");
      return;
    }

    B.phase = "ANIMATING";
    renderActions();

    if (itemId === "smoke_bomb") {
      setLog(actor.name + " melempar " + itemName + "! Seluruh regu berhasil kabur!");
      scheduleTimer(function () { finishBattle("FLEE"); }, 520);
      return;
    }

    const t = target || actor;
    if (item.cat === "POT") {
      B.potCd = Math.max(0, baseCd + potCdDelta);
      healUnit(t, t.maxHp * numOr(data.healPct, 0) / 100 * potBonus);
      setLog(actor.name + " memakai " + itemName + " pada " + t.name + ".");
    } else if (item.cat === "MED") {
      B.medCd = Math.max(0, baseCd + medCdDelta);
      const cures = Array.isArray(data.cures) ? data.cures : [];
      t.ailments = t.ailments.filter(function (a) { return cures.indexOf(a.type) < 0; });
      const healPct = numOr(data.healPct, 0);
      if (healPct > 0) healUnit(t, t.maxHp * healPct / 100);
      if (itemId === "antidote") spawnFloat(t, "PENAWAR", "#a8e6cf", 14);
      setLog(actor.name + (itemId === "antidote" ? " menetralkan racun/buta pada " : " membalut luka ") + t.name + ".");
    } else if (item.target === "FALLEN") {
      const wasPerma = t.permaFallen;
      reviveFallenAlly(t, getItemData(itemId).revivePct);
      setLog(actor.name + " menolong " + t.name + " bangkit kembali.");
      if (wasPerma) {
        // Save dari undoCompanionFallen ditulis ulang dengan HP dan isi pouch yang sebenarnya.
        updateHostHUD();
        sis.save();
      }
    }

    updateHostHUD();
    scheduleNextTurn(480);
  }

  function doRaidAssist(assistId) {
    if (!B.supportGaugeOn || B.supportGauge < 100 || B.isolated1v1) return;
    if (B.assists.indexOf(assistId) < 0) return; // hanya assist dari encounter
    const def = getRaidAssistDef(assistId);
    if (!def) return;

    B.supportGauge = 0;
    B.actionSeq++;
    const target = B.enemies.find(function (e) { return e.alive && e.uid === B.selectedEnemyUid; }) || B.enemies.find(function (e) { return e.alive; });
    const proxy = B.activeUnit || B.allies.find(function (a) { return a.alive; });
    showBanner("BANTUAN: " + getRaidAssistName(def).toUpperCase(), "#ffd166");
    playSFX("crit");
    triggerShake(8, 220);

    // Raid Assist = 0 FP, instan, tidak memakan giliran! (P2 Bab 4.2)
    // Efek dibaca dari RAID_ASSISTS apa adanya. Tidak memberi FP; gauge tetap 0 sesudahnya.
    executeModularEffects(proxy, def.effects, target, { qteMult: 1.0, skillLv: 1, isAssist: true });
    B.supportGauge = 0;
    B.lastAssist = { id: assistId };
    if (B.phase === "ENDED") return;
    setLog("Bantuan " + getRaidAssistName(def) + " dilancarkan!");
    B.submenu = "ROOT";
    if (checkBattleEnd()) return;
    if (B.pendingGate) enterBossPhase(true);
    else renderActions();
  }

  // Kabur: ditolak bila encounter.canFlee false atau duel.
  function canFleeBattle() {
    if (B.duel) return false;
    return !(B.encounter && B.encounter.canFlee === false);
  }

  function doFlee(actor) {
    if (!canFleeBattle()) {
      setLog("Tidak bisa kabur dari pertarungan ini!");
      return;
    }
    B.phase = "ANIMATING";
    renderActions();
    const avgAllySpd = B.allies.reduce(function (s, a) { return s + (a.alive ? getEffectiveStat(a, "SPD") : 0); }, 0) / Math.max(1, B.allies.filter(function (a) { return a.alive; }).length);
    const avgEnemySpd = B.enemies.reduce(function (s, e) { return s + (e.alive ? getEffectiveStat(e, "SPD") : 0); }, 0) / Math.max(1, B.enemies.filter(function (e) { return e.alive; }).length);
    const chance = clamp(0.55 + (avgAllySpd - avgEnemySpd) * 0.008, 0.25, 0.90);
    if (trueRandom() < chance) {
      setLog("Regu berhasil melarikan diri!");
      scheduleTimer(function () { finishBattle("FLEE"); }, 450);
    } else {
      setLog("Gagal kabur! Jalur mundur tertutup!");
      scheduleNextTurn(520);
    }
  }

  // =========================================================================
  // 13. RENDER DOM: TIMELINE, LOG & PANEL AKSI (#battle-*)
  // =========================================================================
  function setLog(text) {
    if (B.elLog) B.elLog.textContent = text;
  }

  function updateHostHUD() {
    const sis = getSistemBridge();
    // Sinkronkan HP/FP terkini lewat Sistem.syncBattleVitals agar HUD tetap akurat
    // (tidak untuk tempur uji, tidak untuk dummy uji mandiri).
    if (!isDevTest() && sis.state && typeof sis.syncBattleVitals === "function") {
      sis.syncBattleVitals(B.allies.map(function (a) {
        return { id: a.id, hp: a.hp, fp: a.fp, stance: a.stance };
      }));
    }
    if (global.UI && typeof global.UI.updateHUD === "function") {
      try { global.UI.updateHUD(); } catch (_) {}
    }
  }

  // Wajah kotak: companion = potret _normal, musuh = baris 1 sprite-nya, cadangan huruf pertama.
  function unitFaceEl(u) {
    if (u.side === "ALLY" && global.UI && typeof global.UI.faceEl === "function") return global.UI.faceEl({ id: u.id, name: u.name });
    const box = document.createElement("span");
    box.className = "face";
    box.setAttribute("aria-hidden", "true");
    const keys = u.side === "ENEMY" ? (u.sheetKeys || []) : [];
    let entry = null;
    for (let i = 0; i < keys.length && !entry; i++) {
      const e = getSprite(keys[i], "assets/sprites/" + keys[i] + ".png");
      if (!e.failed) entry = e;
    }
    if (!entry) { box.textContent = u.name.charAt(0); return box; }
    if (!entry.loaded) {
      box.textContent = u.name.charAt(0);
      const session = B.sessionId;
      const again = function () { if (B.active && session === B.sessionId) renderTimeline(); };
      entry.img.addEventListener("load", again, { once: true });
      entry.img.addEventListener("error", again, { once: true });
      return box;
    }
    // Sel pertama (baris 1, kolom 1) diperbesar sedikit; kaki sel = tepi bawah kotak.
    const zoom = 1.25;
    const img = document.createElement("img");
    img.alt = "";
    img.decoding = "sync";
    img.src = entry.img.src;
    img.style.cssText = "position:absolute;max-width:none;height:auto;width:" + 400 * zoom + "%;left:" + -(zoom - 1) * 50 + "%;top:" + -(zoom - 1) * 75 + "%";
    box.appendChild(img);
    return box;
  }

  // Urutan giliran (P0 5.9c): yang sedang bergiliran paling depan dan paling besar, lalu giliran berikutnya.
  const TIMELINE_MAX = 7;
  function renderTimeline() {
    if (!B.elTimeline) return;
    const next = B.ctbTokens.filter(function (t) { return t.unit && t.unit.alive; })
      .sort(function (a, b) { return a.av - b.av; })
      .map(function (t) { return t.unit; });
    const list = (B.activeUnit && B.activeUnit.alive ? [B.activeUnit] : []).concat(next).slice(0, TIMELINE_MAX);

    B.elTimeline.innerHTML = "";
    list.forEach(function (u, i) {
      const li = document.createElement("li");
      li.className = (u.side === "ALLY" ? "ally" : "foe") + (i === 0 ? " now" : "") + (u.broken ? " broken" : "");
      li.dataset.unit = u.uid;
      li.setAttribute("aria-label", u.name);
      li.appendChild(unitFaceEl(u));
      if (u.telegraph) {
        const m = document.createElement("b");
        m.textContent = "!";
        li.appendChild(m);
      }
      B.elTimeline.appendChild(li);
    });
  }

  // Panel regu (P0 5.9c): wajah, HP dengan angka, FP. Digambar ulang hanya bila ada yang berubah.
  function renderParty() {
    if (!B.elParty) return;
    const list = B.allies.concat(B.benchedAllies, B.downed).sort(function (a, b) { return a.partyIdx - b.partyIdx; });
    const sig = B.sessionId + "|" + list.map(function (u) {
      return [u.uid, u.hp, u.maxHp, u.fp, u.maxFp, u.shield || 0, u.alive ? 1 : 0, u === B.activeUnit ? 1 : 0, u.chain || 0, u.stance].join(",");
    }).join("|");
    if (sig === B.partySig) return;
    B.partySig = sig;
    B.elPanel.dataset.rows = list.length > 2 ? "2" : "1";
    B.elParty.dataset.n = String(list.length);
    B.elParty.innerHTML = "";
    const bar = function (kind, label, cur, max, extra) {
      const b = document.createElement("div");
      b.className = "bar " + kind;
      const fill = document.createElement("i");
      fill.style.width = clamp(cur / Math.max(1, max), 0, 1) * 100 + "%";
      const text = document.createElement("span");
      text.textContent = label + " " + cur + "/" + max + (extra || "");
      b.appendChild(fill);
      b.appendChild(text);
      return b;
    };
    list.forEach(function (u) {
      const cell = document.createElement("div");
      cell.className = "pm" + (u === B.activeUnit && u.alive ? " now" : "") + (u.alive ? "" : " down");
      cell.dataset.char = u.id;
      cell.setAttribute("aria-label", u.name);
      cell.appendChild(unitFaceEl(u));
      const info = document.createElement("div");
      info.appendChild(bar("hp", "HP", u.hp, u.maxHp, u.shield > 0 ? " +" + u.shield : ""));
      info.appendChild(bar("fp", "FP", u.fp, u.maxFp, u.id === "sora" && u.stance === "TEMPEST" ? " · Rantai " + u.chain + "/3" : ""));
      cell.appendChild(info);
      B.elParty.appendChild(cell);
    });
  }

  function spanEl(cls, text) {
    const el = document.createElement("span");
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }

  // Gambar kecil dari UI (ikon assets/icons/ui, penanda jenis damage); null pada uji mandiri tanpa ui.js.
  function uiArt(fn, id, label) {
    return global.UI && typeof global.UI[fn] === "function" ? global.UI[fn](id, label) : null;
  }

  // Ikon tombol dipakai ulang: menu digambar ulang tiap giliran, dan gambar baru tiap kali membuat permintaan muat
  // menumpuk serta bisa berkedip. Yang gagal dimuat (plain) dibuat lagi. Tiap ikon hanya dipakai satu tombol.
  const btnIcons = {};
  function btnIcon(id, label) {
    if (!btnIcons[id] || btnIcons[id].classList.contains("plain")) btnIcons[id] = uiArt("iconEl", id, label);
    return btnIcons[id];
  }

  // art = { icon, mark }: ikon di depan teks, penanda jenis damage di depan teks kecil.
  function makeBtn(label, cls, onClick, disabled, sub, art) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn " + (cls || "");
    const icon = art && art.icon ? btnIcon(art.icon, label) : null;
    if (icon) {
      b.classList.add("with-ico");
      b.appendChild(icon);
    }
    b.appendChild(icon ? spanEl("", label) : document.createTextNode(label));
    if (sub) {
      const small = document.createElement("small");
      const mark = art && art.mark ? uiArt("markEl", art.mark) : null;
      if (mark) small.appendChild(mark);
      small.appendChild(document.createTextNode(sub));
      b.appendChild(document.createTextNode(" "));
      b.appendChild(small);
    }
    b.disabled = !!disabled;
    b.addEventListener("click", function () {
      playSFX("ui_click");
      onClick();
    });
    return b;
  }

  // Kartu daftar pilihan (Skill, Item, Kuda-kuda, Bantuan): nama dan biaya, baris angka, satu kalimat kegunaan.
  // o = { name, cost, facts, desc, why, on, pick }. why = alasan tidak bisa dipakai (kartu redup, tidak bisa diketuk).
  function makeCard(o) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn card" + (o.on ? " on" : "") + (o.why ? " off" : "");
    const top = spanEl("card-top");
    top.appendChild(spanEl("card-name", o.name));
    if (o.cost) top.appendChild(spanEl("card-cost", o.cost));
    b.appendChild(top);
    if (o.facts && o.facts.length) {
      const row = spanEl("card-facts");
      if (global.UI && typeof global.UI.factsInto === "function") global.UI.factsInto(row, o.facts);
      else row.textContent = o.facts.map(function (f) { return f.text; }).join(" · ");
      b.appendChild(row);
    }
    if (o.desc) b.appendChild(spanEl("card-desc", o.desc));
    if (o.why) b.appendChild(spanEl("card-why", o.why));
    b.disabled = !!o.why;
    b.addEventListener("click", function () {
      playSFX("ui_click");
      o.pick();
    });
    return b;
  }

  // Daftar pilihan: log memberi petunjuk selama daftar terbuka; "Kembali" mengembalikan log giliran.
  function openList(name) {
    if (B.submenu === "ROOT") B.turnLog = B.elLog ? B.elLog.textContent : "";
    B.submenu = name;
    renderActions();
  }

  function backToRoot() {
    B.submenu = "ROOT";
    B.pendingAction = null;
    if (B.turnLog) setLog(B.turnLog);
    renderActions();
  }

  function weakText(u) {
    return u.weak.length ? " · " + u.name + " lemah " + u.weak.map(dmgTypeLabel).join(" dan ") : "";
  }

  // Penjelasan skill / bantuan dari Sistem (satu-satunya penyusun); tanpa Sistem asli: nama dan desc saja.
  function skillInfoOf(def, lv, u, foe) {
    const sis = global.Sistem;
    const info = sis && typeof sis.getSkillInfo === "function" ? sis.getSkillInfo(def.id, lv, { charId: u.id, target: foe }) : null;
    return info || { name: def.name, facts: [], desc: def.desc || "", cd: def.cd || 0 };
  }

  // Tombol utama: Serang (paling besar), Skill, Item, Bertahan; lalu Kuda-kuda, Bantuan, Kabur lebih kecil.
  // locked = bukan giliran pemain: tombol tetap di tempatnya, redup.
  function renderRootActions(u, aliveEnemies, selEnemy, locked) {
    const add = function (area, label, cls, onClick, disabled, sub, art) {
      const b = makeBtn(label, cls + " a-" + area, onClick, locked || disabled, sub, art);
      B.elActions.appendChild(b);
      return b;
    };
    const open = function (name) {
      return function () { openList(name); };
    };
    add("main", "Serang", "primary", function () {
      if (aliveEnemies.length > 1) {
        B.pendingAction = { type: "ATTACK" };
        openList("TARGET_ENEMY");
      } else {
        doBasicAttack(u, selEnemy);
      }
    }, false, u ? dmgTypeLabel(u.dmgType) : "", { icon: "ui_serang", mark: u ? u.dmgType : null });
    add("skill", "Skill", "", open("SKILL"), false, "", { icon: "ui_skill" });
    // Duel: pouch dikunci (tombol nonaktif; doUseItem juga menolak).
    add("item", "Item", "", function () { if (!B.duel) open("ITEM")(); }, !!B.duel, B.duel ? "terkunci" : "", { icon: "ui_tas" });
    add("guard", "Bertahan", "", function () { doGuard(u); }, false, "+" + Math.max(0, Math.round(numOr(getGuardConfig().fp, 0))) + " FP", { icon: "ui_bertahan" });
    if (!u || u.id === "sora") {
      add("low", "Kuda-kuda", "ghost", open("STANCE"), false, "", { icon: "ui_" + String((u && u.stance) || "BALANCED").toLowerCase() });
    }
    if (B.supportGaugeOn && B.supportGauge >= 100 && !B.isolated1v1 && B.assists.length > 0) {
      add("low", "Bantuan", "primary", open("ASSIST")).classList.add("a-assist");
    }
    add("low", "Kabur", "ghost", function () { doFlee(u); }, !canFleeBattle(), "", { icon: "ui_kabur" });
  }

  function renderActions() {
    if (!B.elActions) return;
    B.elActions.innerHTML = "";
    B.elActions.scrollTop = 0;
    if (B.elPanel) {
      B.elPanel.classList.remove("sub", "cards");
      B.elPanel.classList.toggle("lose", B.losing);
    }

    if (B.retryChoice) {
      renderRetryChoice();
      return;
    }
    if (!B.active || B.phase === "ENDED") return;
    B.elActions.hidden = false;
    B.elActions.style.display = "";
    if (B.phase !== "PLAYER_INPUT" || !B.activeUnit) {
      const who = B.activeUnit && B.activeUnit.side === "ALLY" ? B.activeUnit : B.allies.find(function (a) { return a.alive; });
      renderRootActions(who || null, [], null, true);
      return;
    }

    const u = B.activeUnit;
    const aliveEnemies = B.enemies.filter(function (e) { return e.alive; });
    const selEnemy = aliveEnemies.find(function (e) { return e.uid === B.selectedEnemyUid; }) || aliveEnemies[0];

    if (B.submenu === "ROOT") {
      renderRootActions(u, aliveEnemies, selEnemy, false);
      return;
    }
    if (B.elPanel) {
      B.elPanel.classList.add("sub"); // daftar pilihan memakai seluruh panel
      B.elPanel.classList.toggle("cards", ["SKILL", "ITEM", "STANCE", "ASSIST"].indexOf(B.submenu) >= 0);
    }
    const addBack = function (label) {
      B.elActions.appendChild(makeBtn(label || "Kembali", "ghost a-back", backToRoot));
    };

    if (B.submenu === "SKILL") {
      setLog("Pilih skill" + weakText(selEnemy));
      const skillIds = Object.keys(u.skills || {});
      let count = 0;
      for (let i = 0; i < skillIds.length; i++) {
        const sid = skillIds[i];
        const lv = u.skills[sid];
        if (!lv || lv <= 0) continue;
        const def = getSkillDef(sid);
        // Hanya skill aktif milik karakter ini: PASSIVE, STANCE, dan skill tanpa biaya FP tidak tampil.
        if (!isBattleSkill(def)) continue;
        if (def.owner && def.owner !== u.id) continue;

        const cdLeft = u.cooldowns[sid] || 0;
        const cost = getSkillFpCost(u, def);
        const lackFp = u.fp < cost;
        const lackDual = !!def.activeWhenLeftHand && u.leftHand !== def.activeWhenLeftHand;
        const lackChain = !!def.reqChain && u.chain < def.reqChain;
        const stimCost = getSkillStimCost(def);
        const lackStim = stimCost > (u.stimLeft || 0);
        const usedOnce = !!def.oncePerBattle && !!u.oncePerBattleUsed[sid];
        const targetType = getSkillTargetType(def);

        const why = usedOnce ? "Sudah dipakai di laga ini"
          : lackDual ? "Perlu " + ({ DUAL: "dua bilah", SHIELD: "perisai" }[def.activeWhenLeftHand] || def.activeWhenLeftHand)
          : cdLeft > 0 ? "Jeda " + cdLeft + " giliran lagi"
          : lackFp ? "FP kurang (punya " + u.fp + ")"
          : lackChain ? "Rantai kurang (" + u.chain + "/" + def.reqChain + ")"
          : lackStim ? "Stimulan kurang (" + (u.stimLeft || 0) + "/" + stimCost + ")" : "";
        const info = skillInfoOf(def, lv, u, selEnemy);
        const costText = cost + " FP" + (stimCost > 0 ? " + " + stimCost + " Stim" : "") +
          (info.once ? " · sekali per laga" : info.cd > 0 ? " · jeda " + info.cd : "");
        B.elActions.appendChild(makeCard({ name: info.name, cost: costText, facts: info.facts, desc: info.desc, why: why, pick: function () {
          if (targetType === "ENEMY" && aliveEnemies.length > 1) {
            B.pendingAction = { type: "SKILL", skillDef: def };
            B.submenu = "TARGET_ENEMY";
            renderActions();
          } else if (targetType === "ALLY" && B.allies.filter(function (a) { return a.alive; }).length > 1) {
            B.pendingAction = { type: "SKILL", skillDef: def };
            B.submenu = "TARGET_ALLY";
            renderActions();
          } else {
            const tgt = (targetType === "SELF" || targetType === "ALLY") ? u : selEnemy;
            startSkillExecution(u, def, tgt);
          }
        } }));
        count++;
      }
      if (count === 0) {
        B.elActions.appendChild(makeBtn("Belum ada skill aktif", "ghost", function () {}, true));
      }
      addBack();
      return;
    }

    if (B.submenu === "ITEM") {
      setLog("Pilih item dari Pouch");
      const sis = getSistemBridge();
      const pouch = getBattlePouch(sis) || {};
      const keys = Object.keys(ITEM_DEFS);
      for (let i = 0; i < keys.length; i++) {
        const id = keys[i];
        const qty = pouch[id] || 0;
        const item = ITEM_DEFS[id];
        const noTarget = item.target === "FALLEN" && !getFallenAllies().length;
        const onCd = (item.cat === "POT" && B.potCd > 0) || (item.cat === "MED" && B.medCd > 0);
        const cdNow = item.cat === "POT" ? B.potCd : B.medCd;
        const why = qty <= 0 ? "Habis" : onCd ? "Jeda " + cdNow + " giliran lagi" : noTarget ? "Tidak ada rekan yang tumbang" : "";
        const data = getItemData(id);
        B.elActions.appendChild(makeCard({ name: data.name || item.name, cost: "x" + qty, desc: data.desc || "", why: why, pick: function () {
          if (item.target === "FALLEN") {
            B.pendingAction = { type: "ITEM", itemId: id };
            B.submenu = "TARGET_FALLEN";
            renderActions();
          } else if (item.target === "ALLY" && B.allies.filter(function (a) { return a.alive; }).length > 1) {
            B.pendingAction = { type: "ITEM", itemId: id };
            B.submenu = "TARGET_ALLY";
            renderActions();
          } else {
            doUseItem(u, id, u);
          }
        } }));
      }
      addBack();
      return;
    }

    if (B.submenu === "STANCE") {
      setLog("Pilih kuda-kuda. Giliran Sora tidak terpakai.");
      const stances = ["BALANCED", "VANGUARD", "ASSAULT"];
      if (u.leftHand === "DUAL" || getSistemBridge().hasFlag("DUAL_WIELDER")) stances.push("TEMPEST");
      for (let i = 0; i < stances.length; i++) {
        const st = stances[i];
        const tier = getStanceTierDef({ id: u.id, stance: st, stanceTier: u.stanceTier });
        B.elActions.appendChild(makeCard({ name: stanceLabel(st), cost: u.stance === st ? "dipakai" : "", desc: tier && tier.desc, on: u.stance === st, pick: function () {
          u.stance = st;
          spawnFloat(u, "KUDA-KUDA " + (STANCE_LABEL[st] || st).toUpperCase(), "#ffe066", 13);
          setLog("Sora beralih ke kuda-kuda " + stanceLabel(st) + ". Gilirannya tidak terpakai.");
          B.submenu = "ROOT";
          renderActions();
        } }));
      }
      addBack();
      return;
    }

    if (B.submenu === "ASSIST") {
      setLog("Pilih Bantuan" + weakText(selEnemy));
      for (let i = 0; i < B.assists.length; i++) {
        const aid = B.assists[i];
        const def = getRaidAssistDef(aid);
        if (!def) continue;
        const sis = global.Sistem;
        const info = sis && typeof sis.getAssistInfo === "function" ? sis.getAssistInfo(aid, { target: selEnemy }) : { facts: [], desc: "" };
        B.elActions.appendChild(makeCard({ name: getRaidAssistName(def), cost: "Dukungan " + numOr(def.supportGaugeCost, 100), facts: info.facts, desc: info.desc, pick: function () {
          doRaidAssist(aid);
        } }));
      }
      addBack();
      return;
    }

    if (B.submenu === "TARGET_ENEMY") {
      for (let i = 0; i < aliveEnemies.length; i++) {
        const e = aliveEnemies[i];
        B.elActions.appendChild(makeBtn(e.name + " (" + Math.ceil((e.hp / e.maxHp) * 100) + "%)", "primary", function () {
          B.selectedEnemyUid = e.uid;
          const act = B.pendingAction;
          B.pendingAction = null;
          B.submenu = "ROOT";
          if (act.type === "ATTACK") doBasicAttack(u, e);
          else if (act.type === "SKILL") startSkillExecution(u, act.skillDef, e);
        }));
      }
      addBack("Batal");
      return;
    }

    if (B.submenu === "TARGET_FALLEN") {
      getFallenAllies().forEach(function (a) {
        B.elActions.appendChild(makeBtn(a.name + " (Tumbang)", "primary", function () {
          const act = B.pendingAction;
          B.pendingAction = null;
          B.submenu = "ROOT";
          doUseItem(u, act.itemId, a);
        }));
      });
      addBack("Batal");
      return;
    }

    if (B.submenu === "TARGET_ALLY") {
      const aliveAllies = B.allies.filter(function (a) { return a.alive; });
      for (let i = 0; i < aliveAllies.length; i++) {
        const a = aliveAllies[i];
        B.elActions.appendChild(makeBtn(a.name + " (" + a.hp + "/" + a.maxHp + ")", "primary", function () {
          const act = B.pendingAction;
          B.pendingAction = null;
          B.submenu = "ROOT";
          if (act.type === "ITEM") doUseItem(u, act.itemId, a);
          else if (act.type === "SKILL") startSkillExecution(u, act.skillDef, a);
        }));
      }
      addBack("Batal");
    }
  }

  // =========================================================================
  // 14. ARENA 4 LAPIS, KAMERA, SPRITE PER SEL & KANVAS 60 FPS (#battle-canvas)
  // =========================================================================
  // Dunia tempur 720x1280 (kaki unit di y 645-830, D99; y 900-1280 tidak tampil di layar potret).
  // Kanvas menampilkan potongan dunia ini: lebar 720 penuh bila muat, bawah di y 900.
  const WORLD_W = 720;
  const WORLD_H = 1280;
  const VIEW_BOTTOM = 900;
  const MIN_VIEW_H = 520;
  const ARENA_LAYERS = ["far", "mid", "play", "fg"];
  // Faktor parallax per lapis (lapis play = unit). Maks geser kamera x 0,90 = 21,6 px < margin 106% (21,6 px).
  const PARALLAX = { far: 0.30, mid: 0.55, play: 0.80, fg: 0.90 };
  const LAYER_SCALE = 1.06;
  const CAM_MAX_X = 24;
  const CAM_MAX_Y = 12;
  // Slot kaki unit [x, y]: party x 90-330 menghadap kanan, musuh x 390-650 menghadap kiri.
  // RU-2 (D99): dinaikkan supaya kaki dan bilah HP semua anggota di atas panel (360x760 dan 360x640).
  const ALLY_SLOTS = {
    1: [[230, 750]],
    2: [[290, 690], [150, 795]],
    3: [[310, 655], [140, 715], [260, 815]],
    4: [[316, 645], [180, 680], [265, 800], [100, 830]]
  };
  const ENEMY_SLOTS = {
    1: [[500, 750]],
    2: [[430, 690], [575, 790]],
    3: [[420, 655], [600, 715], [460, 805]],
    4: [[430, 645], [600, 685], [440, 765], [610, 820]]
  };
  // Bos tunggal (P0 5.2b): sejauh mungkin ke kanan selama ekornya tidak terpotong di pose mana pun (320 dan 384 px),
  // jadi ada ruang menerjang di depan regu.
  const SOLO_BOSS_SLOT = { EXTRA_BOSS: [580, 750], LABYRINTH_BOSS: [580, 750] };
  const CAM_FOCUS_Y = 735;

  function layoutUnits() {
    const place = function (list, slots) {
      const n = clamp(list.length, 1, 4);
      const table = slots[n];
      for (let i = 0; i < list.length; i++) {
        const p = table[Math.min(i, table.length - 1)];
        const u = list[i];
        u.homeX = p[0];
        u.homeY = p[1];
        u.x = u.homeX + (u.animOffsetX || 0);
        u.y = u.homeY + (u.animOffsetY || 0);
      }
    };
    // Yang tergeletak memegang tempatnya menurut urutan party (D129), juga bila rekannya di bangku Isolation.
    const party = B.allies.concat(B.benchedAllies.filter(isDownedAlly), B.downed).sort(function (a, b) { return a.partyIdx - b.partyIdx; });
    place(party, ALLY_SLOTS);
    // Bos besar bersama anak buah menempati tempat kedua (paling kanan di baris belakang), jauh dari regu.
    const foes = B.enemies.slice();
    const big = foes.findIndex(function (u) { return u.displaySize > MONSTER_BOSS_PX; });
    if (big >= 0 && foes.length > 1) foes.splice(1, 0, foes.splice(big, 1)[0]);
    place(foes, ENEMY_SLOTS);
    const solo = foes.length === 1 && big === 0 ? SOLO_BOSS_SLOT[foes[0].tier] : null;
    if (solo) {
      foes[0].homeX = foes[0].x = solo[0];
      foes[0].homeY = foes[0].y = solo[1];
    }
  }

  // Tinggi tampil unit (dunia), untuk posisi angka melayang, kilau, dan Bantuan parry.
  function unitHeight(u) {
    if (!u) return 120;
    if (u.side === "ALLY") return (u.displaySize || CHAR_DISPLAY_PX) * 0.78;
    return (u.displaySize || MONSTER_PX) * 0.72;
  }

  // Tengah badan (dunia): tempat efek di target dan tujuan benda terbang.
  function bodyY(u) {
    return u.y - unitHeight(u) * 0.5;
  }

  function setCameraFocus(wx, wy) {
    if (!B.cam) return;
    B.cam.tx = clamp((wx - WORLD_W / 2) * 0.25, -CAM_MAX_X, CAM_MAX_X);
    B.cam.ty = clamp((wy - CAM_FOCUS_Y) * 0.25, -CAM_MAX_Y, CAM_MAX_Y);
  }

  function clearCameraFocus() {
    if (!B.cam) return;
    B.cam.tx = 0;
    B.cam.ty = 0;
  }

  // ---- Gerak skill (PE-8c, D51): SKILLS[id].anim; kosong = animateLunge seperti serangan dasar. Hanya tampilan.
  // Lama tiap gerak (ms), tidak lebih lama dari jeda ke giliran berikut sesudah skill.
  const SKILL_MOTION_MS = { LUNGE: 420, LEAP: 540, DOUBLE: 560, SPIN: 400, CHARGE: 520 };

  // foe = musuh yang dituju; null = di tempat. CHARGE tanpa serangan (buff, pulih) tidak maju.
  function startSkillMotion(actor, def, foe) {
    const kind = def.anim;
    if (!SKILL_MOTION_MS[kind]) {
      if (foe) animateLunge(actor, foe);
      return;
    }
    const attacks = (def.effects || []).some(function (e) { return e && e.tag === "DMG"; });
    const to = foe && (attacks || kind !== "CHARGE") ? foe : null;
    stopSkillMotion(actor);
    actor.motion = {
      kind: kind,
      t: 0,
      ms: SKILL_MOTION_MS[kind],
      dx: to ? to.homeX - actor.homeX : 0,
      dy: to ? to.homeY - actor.homeY : 0
    };
    if (to) setCameraFocus(to.homeX, to.homeY);
  }

  function stopSkillMotion(u) {
    if (!u.motion) return;
    u.motion = null;
    u.animOffsetX = 0;
    u.animOffsetY = 0;
    u.lift = 0;
    u.crouch = 0;
    u.spin = false;
  }

  // f = bagian jarak rumah-ke-target; lift = tinggi lompatan; crouch = kelipatan BEAT_RULES.crouchPx.
  function updateSkillMotion(u, dtMs) {
    const m = u.motion;
    m.t += dtMs;
    const p = m.t / m.ms;
    if (p >= 1) { stopSkillMotion(u); return; }
    const easeOut = function (k) { return 1 - (1 - k) * (1 - k); };
    let f = 0, lift = 0, crouch = 0, spin = false;
    if (m.kind === "LUNGE") {
      f = 0.82 * (p < 0.18 ? easeOut(p / 0.18) : p < 0.5 ? 1 : 1 - easeOut((p - 0.5) / 0.5));
    } else if (m.kind === "LEAP") {
      f = 0.58 * (p < 0.55 ? p / 0.55 : p < 0.7 ? 1 : 1 - easeOut((p - 0.7) / 0.3));
      if (p < 0.55) lift = 110 * Math.sin(Math.PI * p / 0.55);
      else if (p < 0.7) crouch = 1.5;
    } else if (m.kind === "DOUBLE") {
      f = 0.58 * Math.pow(Math.sin(2 * Math.PI * p), 2);
    } else if (m.kind === "SPIN") {
      f = 0.25 * Math.sin(Math.PI * p);
      spin = Math.floor(p * 4) % 2 === 1;
    } else if (m.kind === "CHARGE") {
      if (p < 0.6) crouch = 2.5 * easeOut(p / 0.6);
      else {
        const k = Math.sin(Math.PI * (p - 0.6) / 0.4);
        f = 0.58 * k;
        lift = 18 * k;
      }
    }
    u.animOffsetX = m.dx * f;
    u.animOffsetY = m.dy * f;
    u.lift = lift;
    u.crouch = crouch;
    u.spin = spin;
  }

  function animateLunge(attacker, target) {
    if (!attacker || !target) return;
    stopSkillMotion(attacker);
    const dx = (target.homeX - attacker.homeX) * 0.58;
    const dy = (target.homeY - attacker.homeY) * 0.58;
    attacker.animOffsetX = dx;
    attacker.animOffsetY = dy;
    setCameraFocus(target.homeX, target.homeY);
  }

  function triggerHitStop(ms) {
    B.hitStopMs = Math.max(B.hitStopMs, ms);
  }

  function triggerShake(mag, ms) {
    B.shakeMag = Math.max(B.shakeMag, mag);
    B.shakeTime = Math.max(B.shakeTime, ms);
  }

  function showBanner(text, color) {
    B.banner = { text: text, color: color || "#ffe066", life: 1.5, maxLife: 1.5 };
  }

  // Banner antre (shift): tidak menimpa banner yang sedang tampil (mis. PHASE), tampil sesudahnya.
  function queueBanner(text, color) {
    if (B.banner) B.bannerQueue.push({ text: text, color: color });
    else showBanner(text, color);
  }

  // Posisi efek disimpan dalam koordinat dunia; digambar di lapis layar (ukuran tetap).
  // dy: geser ke bawah (dunia) bila dua teks muncul bersamaan.
  function spawnFloat(unit, text, color, size, dy) {
    if (!unit) return;
    B.floats.push({
      x: unit.x + (trueRandom() * 40 - 20),
      y: unit.y - unitHeight(unit) - 8 + (dy || 0),
      vy: -70,
      text: text,
      color: color || "#ffffff",
      size: size || 14,
      life: 0.95,
      maxLife: 0.95
    });
  }

  function spawnHitParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = trueRandom() * Math.PI * 2;
      const spd = 70 + trueRandom() * 190;
      B.particles.push({
        x: x, y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 2 + trueRandom() * 3,
        color: color,
        life: 0.35 + trueRandom() * 0.25,
        maxLife: 0.6
      });
    }
  }

  // Ayunan anggota regu ke target. BLUNT hanya tampil bila mendarat. B.slashes = gambar cadangan dari kode.
  function spawnSlash(target, y, dmgType, actor, missed) {
    B.slashes.push({
      x: target.x, y: y,
      dmgType: dmgType || "SLASH",
      angle: -0.65 + (trueRandom() * 0.5 - 0.25),
      life: 0.22,
      maxLife: 0.22
    });
    const kind = FX_BY_DMG[dmgType] || "slash";
    if (kind !== "blunt" || !missed) spawnFx(kind, target.x, bodyY(target), actor);
  }

  // ---- Efek lembar fx_battle (P0 5.2e). Hanya tampilan: tidak menambah waktu giliran, tidak memakai undian laga. ----
  function fxLite() {
    return Boolean(global.UI && typeof global.UI.motionOff === "function" && global.UI.motionOff());
  }

  function fxSheet() {
    const def = dataTable("BATTLE_FX", {});
    return def.file ? { def: def, entry: getSprite(def.file, "assets/fx/" + def.file) } : null;
  }

  // owner menentukan ukuran dan arah (musuh menghadap kiri). dust: y = garis kaki; lainnya: y = tengah efek.
  function spawnFx(kind, x, y, owner, mult) {
    if (fxLite() && !FX_IN_LITE[kind]) return;
    // Beberapa hit di detik yang sama cukup satu gambar.
    if (B.fx.some(function (f) { return f.kind === kind && f.age === 0 && Math.abs(f.x - x) < 1 && Math.abs(f.y - y) < 1; })) return;
    B.fx.push({
      kind: kind, x: x, y: y,
      size: owner.displaySize * FX_RULES.scale * (mult || 1),
      flip: owner.side === "ENEMY",
      age: 0,
      ms: FX_RULES.longMs[kind] || FX_RULES.ms
    });
  }

  // Titik tujuan satu ketukan: badan target, atau tengah regu untuk AOE.
  function beatBodyPoint(P, beat) {
    const t = P.mode === "AOE" ? null : beat.targets[0];
    if (t) return { x: t.homeX, y: t.homeY - unitHeight(t) * 0.5 };
    const c = partyCenter();
    return { x: c.x, y: c.y - CHAR_DISPLAY_PX * 0.39 };
  }

  // Efek jurus musuh, tepat di detik kena (juga bila ditangkis).
  function spawnMoveFx(P, beat) {
    const kind = P.move.fx || FX_BY_DMG[P.dmgType] || "slash";
    if (kind === "dust") {
      spawnFx(kind, P.attacker.homeX + beat.fwdX, P.attacker.homeY + beat.fwdY, P.attacker);
      return;
    }
    const at = beatBodyPoint(P, beat);
    spawnFx(kind, at.x, at.y, P.attacker);
  }

  // Bagian jarak yang sudah ditempuh benda terbang saat bagian waktu ayun = k (0..1). Keduanya tiba di k = 1.
  function flightProgress(flight, k) {
    if (flight !== "DART") return k;
    const t = BEAT_RULES.dartTimeFrac, d = BEAT_RULES.dartDistFrac;
    return k < t ? (k / t) * d : d + ((k - t) / (1 - t)) * (1 - d);
  }

  // Benda terbang jurus di tempat selama ayunan, atau null: { kind, x, y, k, p, size }. Tiba tepat di detik kena.
  function flyingObject() {
    const P = B.parry;
    if (B.phase !== "ENEMY_PARRY" || !P || !P.move.projectile || P.aborted) return null;
    const b = P.beats.find(function (o) { return o.started && P.elapsed >= o.strikeAt - o.swing && P.elapsed < o.strikeAt; });
    if (!b) return null;
    const k = (P.elapsed - (b.strikeAt - b.swing)) / b.swing;
    const from = strikeWorldPoint(P.attacker, P.move), to = beatBodyPoint(P, b);
    const p = flightProgress(P.flight, k);
    const arc = P.move.projectile === "blunt" ? 0 : 70 * Math.sin(Math.PI * p);
    return {
      kind: P.move.projectile, k: k, p: p,
      x: from.x + (to.x - from.x) * p,
      y: from.y + (to.y - from.y) * p - arc,
      size: P.attacker.displaySize * FX_RULES.scale * (FX_RULES.flyScale[P.move.projectile] || 1)
    };
  }

  // --- Arena: encounter.arenaId, atau aturan Zona 1; cadangan: z<zona>_plains, lalu gradien ---
  function pickArenaId(enc, zone, floor) {
    enc = enc || {};
    if (enc.arenaId) return String(enc.arenaId);
    const z = clamp(Number(zone) || 1, 1, 10);
    const f = Number(floor) || 1;
    const enemies = Array.isArray(enc.enemies) ? enc.enemies : [];
    const hasBoss = enemies.some(function (e) {
      const id = e && e.bossId ? String(e.bossId) : "";
      return id.indexOf("boss_") === 0 || id.indexOf("eboss_") === 0;
    });
    if (hasBoss) return "z" + z + "_boss";
    if (enc.isDungeon) return "z" + z + "_dungeon";
    if (z === 1 && f >= 2 && f <= 3) return "z1_forest";
    return "z" + z + "_plains";
  }

  // Urutan calon arena yang benar-benar ada di assets/arenas (tanpa permintaan ke file yang tidak ada).
  function resolveArenaCandidates(enc, zone, floor) {
    const z = clamp(Number(zone) || 1, 1, 10);
    const requested = pickArenaId(enc, z, floor);
    const list = [requested, "z" + z + "_plains"].filter(function (id, i, a) {
      return KNOWN_ARENAS[id] && a.indexOf(id) === i;
    });
    return { requested: requested, candidates: list };
  }

  function arenaLayerEntries(id) {
    return ARENA_LAYERS.map(function (layer) {
      return { layer: layer, entry: getSprite("arena_" + id + "_" + layer, "assets/arenas/" + id + "_" + layer + ".webp") };
    });
  }

  // Lapis arena yang dipakai saat ini: calon pertama yang belum gagal semua lapisnya. null = gradien.
  function getArenaLayers() {
    const A = B.arena;
    if (!A) return null;
    for (let i = 0; i < A.candidates.length; i++) {
      const id = A.candidates[i];
      const layers = arenaLayerEntries(id);
      const allFailed = layers.every(function (l) { return l.entry.failed; });
      if (allFailed) continue;
      A.activeId = id;
      return layers;
    }
    A.activeId = null;
    return null;
  }

  // --- Tampilan: skala & potongan dunia untuk ukuran kanvas saat ini ---
  function computeView(cw, ch) {
    let s = Math.max(cw / WORLD_W, ch / WORLD_H);
    if (ch / s < MIN_VIEW_H) s = ch / MIN_VIEW_H;
    const vw = cw / s;
    const vh = ch / s;
    const top = clamp(VIEW_BOTTOM - vh, 0, Math.max(0, WORLD_H - vh));
    const left = (WORLD_W - vw) / 2;
    return { s: s, left: left, top: top, vw: vw, vh: vh };
  }

  function playOffset() {
    const c = B.cam || { x: 0, y: 0 };
    return { x: -c.x * PARALLAX.play, y: -c.y * PARALLAX.play };
  }

  function worldToScreen(x, y) {
    const v = B.view || { s: 1, left: 0, top: 0 };
    const o = playOffset();
    return { x: (x + o.x - v.left) * v.s, y: (y + o.y - v.top) * v.s };
  }

  function screenToWorld(sx, sy) {
    const v = B.view || { s: 1, left: 0, top: 0 };
    const o = playOffset();
    return { x: sx / v.s + v.left - o.x, y: sy / v.s + v.top - o.y };
  }

  function resizeCanvas() {
    if (!B.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(280, B.canvas.clientWidth || 360);
    const h = Math.max(200, B.canvas.clientHeight || 260);
    if (B.canvas.width !== Math.round(w * dpr) || B.canvas.height !== Math.round(h * dpr)) {
      B.canvas.width = Math.round(w * dpr);
      B.canvas.height = Math.round(h * dpr);
      B.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  // Cadangan terakhir arena: gradien zona + lantai perspektif (dalam koordinat dunia).
  function drawArenaGradient(ctx) {
    const theme = ZONE_THEMES[B.zone] || ZONE_THEMES[1];
    const x0 = -WORLD_W, x1 = WORLD_W * 2;
    const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    grad.addColorStop(0, theme.bgTop);
    grad.addColorStop(0.42, theme.bgBot);
    grad.addColorStop(1, theme.floor);
    ctx.fillStyle = grad;
    ctx.fillRect(x0, -60, x1 - x0, WORLD_H + 120);
    const horizonY = 560;
    ctx.fillStyle = theme.floor;
    ctx.fillRect(x0, horizonY, x1 - x0, WORLD_H - horizonY + 60);
    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 2;
    const vpX = WORLD_W / 2;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(vpX + i * 50, horizonY);
      ctx.lineTo(vpX + i * 200, WORLD_H);
      ctx.stroke();
    }
    for (let r = 1; r <= 6; r++) {
      const y = horizonY + Math.pow(r / 6, 1.5) * (WORLD_H - horizonY);
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
      ctx.stroke();
    }
  }

  function drawArenaLayer(ctx, layerEntry) {
    const e = layerEntry.entry;
    if (!e.loaded || e.failed) return;
    const f = PARALLAX[layerEntry.layer] || 1;
    const c = B.cam || { x: 0, y: 0 };
    const dw = WORLD_W * LAYER_SCALE;
    const dh = WORLD_H * LAYER_SCALE;
    ctx.drawImage(e.img, (WORLD_W - dw) / 2 - c.x * f, (WORLD_H - dh) / 2 - c.y * f, dw, dh);
  }

  // Tepi bawah urutan giliran dan log yang mengambang di atas kanvas (piksel layar).
  function topInset() {
    const el = B.elLog;
    return el && el.offsetHeight ? el.offsetTop + el.offsetHeight - (B.canvas ? B.canvas.offsetTop : 0) + 6 : 6;
  }

  function drawGaugeHud(ctx, w) {
    // Bilah dukungan (hanya bila aktif) dan Tempo Solo, di bawah log (ruang layar)
    if (!B.supportGaugeOn && !B.isSolo) return;
    const y = topInset();
    ctx.font = sansFont("bold 12px");
    if (B.supportGaugeOn) {
      ctx.fillStyle = "rgba(8,26,48,0.8)";
      ctx.fillRect(8, y, 132, 20);
      ctx.fillStyle = B.supportGauge >= 100 ? "#b98f3d" : "#4d87c4";
      ctx.fillRect(10, y + 2, Math.round(128 * (B.supportGauge / 100)), 16);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";
      ctx.fillText("Dukungan " + B.supportGauge + "%", 15, y + 14);
    }

    if (B.isSolo) {
      ctx.fillStyle = "rgba(8,26,48,0.7)";
      ctx.fillRect(w - 124, y, 116, 20);
      ctx.fillStyle = "#ffe066";
      ctx.textAlign = "right";
      ctx.fillText("Tempo Solo +" + getSoloTempoSpdPct() + "%", w - 14, y + 14);
    }
  }

  // Procedural Sprite Fallback (P0 Bab 5.1), digambar dalam koordinat dunia (skala 2,6).
  function drawProceduralUnit(ctx, u, x, y) {
    const bob = Math.sin(B.time * 4 + (u.side === "ALLY" ? 0 : 2)) * 2.5;
    const theme = ZONE_THEMES[B.zone] || ZONE_THEMES[1];
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(2.6, 2.6);

    if (u.side === "ALLY") {
      const isSora = u.id === "sora";
      ctx.fillStyle = isSora ? "#1a1c24" : "#2c3e50";
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(-10, -32);
      ctx.lineTo(10, -32);
      ctx.lineTo(14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isSora ? "#74c0fc" : "#a8e6cf";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#f2d6c4";
      ctx.beginPath();
      ctx.arc(0, -38, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isSora ? "#14161f" : "#3b2f2f";
      ctx.beginPath();
      ctx.arc(0, -40, 8.5, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#e9ecef";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(10, -20);
      ctx.lineTo(28, -36);
      ctx.stroke();
      if (u.leftHand === "DUAL") {
        ctx.strokeStyle = "#74c0fc";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-10, -18);
        ctx.lineTo(-26, -34);
        ctx.stroke();
      } else if (u.leftHand === "SHIELD" || u.id === "nata" || u.id === "kensei") {
        ctx.fillStyle = "#5c677d";
        ctx.strokeStyle = "#dee2e6";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(-13, -18, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      const scale = (u.displaySize || MONSTER_PX) / MONSTER_PX;
      ctx.scale(scale, scale);
      ctx.fillStyle = u.broken ? "#6c757d" : theme.tint;
      ctx.strokeStyle = "#0b090d";
      ctx.lineWidth = 2;
      if (u.shape === "ooze") {
        ctx.beginPath();
        ctx.arc(0, -14, 18, Math.PI, 0);
        ctx.lineTo(20, 0);
        ctx.lineTo(-20, 0);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else if (u.shape === "beast" || u.shape === "colossus") {
        ctx.beginPath();
        ctx.ellipse(0, -16, 22, 13, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-24, -22);
        ctx.lineTo(-14, -34);
        ctx.lineTo(-6, -20);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else if (u.shape === "avian") {
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.lineTo(24, -20);
        ctx.lineTo(6, -12);
        ctx.lineTo(-6, -12);
        ctx.lineTo(-24, -20);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else if (u.shape === "mech" || u.shape === "knight" || u.shape === "brute") {
        ctx.fillRect(-16, -40, 32, 40);
        ctx.strokeRect(-16, -40, 32, 40);
        ctx.fillStyle = "#ff6b6b";
        ctx.fillRect(-10, -32, 8, 4);
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -42);
        ctx.lineTo(16, -16);
        ctx.lineTo(10, 0);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-16, -16);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = u.telegraph ? "#ff4d4d" : "#ffe066";
      ctx.beginPath();
      ctx.arc(-8, -26, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Lembar sprite unit: kunci pertama yang belum gagal dimuat. null = prosedural.
  function getUnitSheet(u) {
    const keys = u.sheetKeys || [];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const entry = getSprite(k, "assets/sprites/" + k + ".png");
      if (entry.failed) continue;
      return entry.loaded ? entry : null;
    }
    return null;
  }

  // Isian BATTLE_SHEETS milik lembar dasar unit, atau null.
  function battleSheetDef(u) {
    const key = u.sheetKeys ? u.sheetKeys[0] : u.side === "ALLY" ? "char_" + u.id : null;
    return (key && dataTable("BATTLE_SHEETS", {})[key]) || null;
  }

  function sheetEntry(def) {
    return getSprite(def.file, "assets/sprites/" + def.file);
  }

  // Lembar tempur unit bila terdaftar dan sudah termuat, atau null.
  function getBattleSheet(u) {
    const def = battleSheetDef(u);
    if (!def || !def.battle) return null;
    const entry = sheetEntry(def.battle);
    return entry.loaded ? entry : null;
  }

  // Baris jurus di lembar jurus unit, dicari lewat ID. null = tidak ada gambarnya, belum termuat, atau gagal.
  function skillRow(u, moveId) {
    const def = battleSheetDef(u);
    const row = def && def.skill && moveId ? def.skill.moves.indexOf(moveId) : -1;
    if (row < 0) return null;
    const entry = sheetEntry(def.skill);
    return entry.loaded ? { entry: entry, row: row, cols: def.skill.cols, strikePoint: (def.skill.strikePoints || {})[moveId] || null } : null;
  }

  // Lembar tempur dan lembar jurus yang akan dipakai unit ini; lembar jurus hanya bila ia punya jurus di dalamnya.
  function battleSheetEntries(u) {
    const def = battleSheetDef(u) || {};
    const out = def.battle ? [sheetEntry(def.battle)] : [];
    const own = u.side === "ALLY" ? Object.keys(u.skills || {}) : (u.moveIds || []).concat((u.shift && u.shift.addMoves) || []);
    if (def.skill && def.skill.moves.some(function (id) { return own.indexOf(id) >= 0; })) out.push(sheetEntry(def.skill));
    return out;
  }

  // Titik kena jurus (persen sel): lembar jurus, lalu MONSTER_MOVES, lalu spesies / bos.
  function strikePointOf(u, move) {
    const row = move ? skillRow(u, move.id) : null;
    return (row && row.strikePoint) || (move && move.strikePoint) || u.strikePoint || DEFAULT_STRIKE_POINT;
  }

  function strikeWorldPoint(u, move) {
    const sp = strikePointOf(u, move);
    const r = unitDrawRect(u);
    return { x: r.x + (sp.xPct / 100) * r.w, y: r.y + (sp.yPct / 100) * r.h };
  }

  // Pose tumbang (D129): anggota party yang HP-nya 0 tetap digambar di tempatnya, hanya tampilan.
  function isDownedAlly(u) {
    return u.side === "ALLY" && !u.alive;
  }

  // Semua anggota yang tergeletak: tumbang di laga ini, di bangku Isolation, atau sebelum laga.
  function downedUnits() {
    return B.allies.concat(B.benchedAllies).filter(isDownedAlly).concat(B.downed);
  }

  // Pose bangkit: sebentar sesudah dibangkitkan, sampai ada aksi lain. null = pose biasa.
  function getRiseSheet(u) {
    if (!(u.riseUntil > B.time) || (u.poseAct && u.poseAct.until > B.time)) return null;
    return getBattleSheet(u);
  }

  // Apakah satu baris lembar kosong (semua piksel transparan). Dicek sekali per lembar per baris
  // lewat kanvas kecil; gagal membaca piksel = dianggap berisi. Baris di luar tinggi lembar = kosong.
  function sheetRowEmpty(entry, row) {
    if (!entry || !entry.loaded) return false;
    const img = entry.img;
    const cell = img.naturalWidth / 4;
    const rows = Math.max(1, Math.round(img.naturalHeight / cell));
    if (row >= rows) return true;
    if (!entry.rowEmpty) entry.rowEmpty = {};
    if (entry.rowEmpty[row] !== undefined) return entry.rowEmpty[row];
    let empty = false;
    try {
      const c = document.createElement("canvas");
      const w = 128; // 4 sel diperkecil ke 128 x 32
      const h = 32;
      c.width = w;
      c.height = h;
      const cx = c.getContext("2d");
      cx.drawImage(img, 0, row * cell, img.naturalWidth, cell, 0, 0, w, h);
      const data = cx.getImageData(0, 0, w, h).data;
      empty = true;
      for (let i = 3; i < data.length; i += 4) { if (data[i] > 0) { empty = false; break; } }
    } catch (_) {
      empty = false;
    }
    entry.rowEmpty[row] = empty;
    return empty;
  }

  // Kolom pose tempur (D51a) dari aksi terakhir: 0 siaga, 1 menyerang, 2 menangkis, 3 terkena.
  function poseColumn(u) {
    if (u.poseAct && u.poseAct.until > B.time) return u.poseAct.col;
    if (B.phase === "QTE_RUN" && B.qte && B.qte.actor === u) return 1;
    return 0;
  }

  // Frame karakter party: baris 5 (indeks 4) kolom = pose. Baris 5 kosong (lembar lama) = pose diam
  // baris 3 (indeks 2, menghadap kanan) untuk semua aksi.
  function allyFrame(u, row5Empty) {
    if (row5Empty) return { row: 2, col: 0 };
    return { row: 4, col: poseColumn(u) };
  }

  // Frame lawan duel: baris 5 dibalik mendatar (menghadap kiri). Diam 0; serangan (ancang-ancang
  // sampai kena) 1; menangkis 2; terkena 3. Baris 5 kosong = baris 2 (indeks 1, menghadap kiri) diam.
  function duelistFrame(u, row5Empty) {
    if (row5Empty) return { row: 1, col: 0 };
    let col = 0;
    if (u.pose && u.pose.row === 1) col = 1;
    else if (u.poseAct && u.poseAct.until > B.time) col = u.poseAct.col;
    return { row: 4, col: col, flip: true };
  }

  // Kolom frame untuk tahap ketukan. 4 frame: ancang-ancang, tahan, ayun, kena. 6 frame (P0 5.2c): 1-2, 3, 4-5, 6.
  function stageCol(pose, cols) {
    const six = cols >= 6;
    if (pose.stage === "WINDUP") return six && pose.k >= 0.5 ? 1 : 0;
    if (pose.stage === "HOLD") return six ? 2 : 1;
    if (pose.stage === "SWING") return six ? (pose.k < 0.5 ? 3 : 4) : 2;
    return six ? 5 : 3;
  }

  // Unit yang sedang atau akan ditangkis serangannya: pose siap.
  function isBracing(u) {
    const P = B.parry;
    if (u.guarding) return true;
    if (B.phase !== "ENEMY_PARRY" || !P || P.ended || P.unparryable || P.aborted) return false;
    if (P.mode === "AOE") return true;
    if (P.mode === "SINGLE") return P.primary === u;
    return P.beats.some(function (b) { return b.started && !b.resolved && b.targets[0] === u; });
  }

  // Pose karakter di lembar tempur: { row, col, skillId }. skillId terisi = baris lembar skill bila ada.
  function charPose(u) {
    const foe = u.side === "ENEMY";
    if (!u.alive) return DOWN_FRAME;
    if (foe && u.pose && u.pose.stage) return { row: CHAR_ROW.ATTACK, col: stageCol(u.pose, 4) };
    const Q = B.phase === "QTE_RUN" && B.qte && B.qte.actor === u ? B.qte : null;
    if (Q) return { row: CHAR_ROW.ATTACK, col: Q.elapsed < 180 ? 0 : 1, skillId: Q.skillDef.id };
    const act = u.poseAct && u.poseAct.until > B.time ? u.poseAct : null;
    if (act) {
      const t = B.time - numOr(act.from, B.time);
      if (act.col === 2) return { row: CHAR_ROW.GUARD, col: 1 };
      if (act.col === 3) return { row: CHAR_ROW.HURT, col: t < 0.18 ? 0 : 1 };
      if (act.counter) return { row: CHAR_ROW.GUARD, col: t < 0.3 ? 2 : 3 };
      return { row: CHAR_ROW.ATTACK, col: t < 0.12 ? 2 : 3, skillId: act.skillId };
    }
    if (getRiseSheet(u)) return RISE_FRAME;
    if (foe && u.broken) return { row: CHAR_ROW.HURT, col: 1 };
    if (!foe && isBracing(u)) return { row: CHAR_ROW.GUARD, col: 0 };
    return { row: CHAR_ROW.IDLE, col: Math.floor(B.time * 3.5 + numOr(u.partyIdx, 0)) % 4 };
  }

  // Pose bos di lembar tempur; null = sedang menyerang (lembar tempur bos tidak punya baris serangan).
  function bossPose(u) {
    if (!u.alive) return { row: BOSS_ROW.DOWN, col: Math.min(3, Math.floor((B.time - u.deathT) / 0.12)) };
    if (u.pose) return u.pose.stage ? null : { row: BOSS_ROW.IDLE, col: u.pose.col };
    if (u.broken) return { row: BOSS_ROW.DOWN, col: 1 };
    if (u.hurtShake > 0.05) return { row: BOSS_ROW.HURT, col: Math.min(3, Math.floor((1 - u.hurtShake) * 4)) };
    return { row: BOSS_ROW.IDLE, col: (Math.floor(B.time * 6) + (u.idlePhase || 0)) % 4 };
  }

  // Gambar unit saat ini: { entry, cols, row, col, flip }. Urutan: baris jurus, lembar tempur, lembar lama.
  // null = belum ada lembar yang termuat (prosedural).
  function pickFrame(u) {
    const flip = Boolean(u.duelistId);
    const move = u.pose && u.pose.stage && u.alive ? skillRow(u, u.pose.moveId) : null;
    if (move) return { entry: move.entry, cols: move.cols, row: move.row, col: stageCol(u.pose, move.cols), flip: flip };
    const battle = getBattleSheet(u);
    if (battle) {
      const def = battleSheetDef(u).battle;
      const pose = def.rows > 3 ? charPose(u) : bossPose(u);
      const skill = pose ? skillRow(u, pose.skillId) : null;
      if (skill) return { entry: skill.entry, cols: skill.cols, row: skill.row, col: pose.col, flip: flip };
      if (pose) return { entry: battle, cols: def.cols, row: pose.row, col: pose.col, flip: flip };
    }
    const old = getUnitSheet(u);
    if (!old) return null;
    const fr = unitFrame(u, old);
    return { entry: old, cols: 4, row: fr.row, col: fr.col, flip: Boolean(fr.flip) };
  }

  // Frame { row, col } lembar lama (indeks 0). Monster: baris 1 diam, 2 serangan, 3 terkena, 4 Broken/tumbang.
  // Karakter: baris 5 (indeks 4) kolom 1 siaga, 2 menyerang, 3 menangkis, 4 terkena.
  function unitFrame(u, sheet) {
    if (u.side === "ALLY") return allyFrame(u, sheetRowEmpty(sheet, 4));
    if (u.duelistId) return duelistFrame(u, sheetRowEmpty(sheet, 4));
    if (!u.alive) return { row: 3, col: Math.min(3, Math.floor((B.time - u.deathT) / 0.12)) };
    if (u.pose) return u.pose;
    if (u.broken) return { row: 3, col: 1 };
    if (u.hurtShake > 0.05) return { row: 2, col: Math.min(3, Math.floor((1 - u.hurtShake) * 4)) };
    return { row: 0, col: (Math.floor(B.time * 6) + (u.idlePhase || 0)) % 4 };
  }

  // Urutan gambar unit, yang belakang lebih dulu: bos besar (agar tidak menutupi yang menyerang atau menangkisnya),
  // lalu yang tergeletak, lalu sisanya menurut y.
  function drawOrder() {
    const big = function (u) { return u.displaySize > MONSTER_BOSS_PX; };
    const up = B.allies.concat(B.enemies).filter(function (u) { return !isDownedAlly(u); }).sort(function (a, b) { return a.y - b.y; });
    return up.filter(big).concat(downedUnits(), up.filter(function (u) { return !big(u); }));
  }

  // Kotak gambar sel (dunia): titik kaki (FOOT_PCT dari bawah sel) tepat di u.x, u.y.
  function unitDrawRect(u) {
    const D = u.displaySize || (u.side === "ALLY" ? CHAR_DISPLAY_PX : MONSTER_PX);
    const shakeX = u.hurtShake > 0 ? (Math.sin(B.time * 60) * 5 * u.hurtShake) : 0;
    const crouch = (u.crouch || 0) * BEAT_RULES.crouchPx;
    return { x: u.x + shakeX - D / 2, y: u.y - D * (1 - FOOT_PCT) + crouch - (u.lift || 0), w: D, h: D };
  }

  function drawUnitBody(ctx, u) {
    const dying = u.side === "ENEMY" && !u.alive && u.deathT && (B.time - u.deathT) < 0.9;
    const down = isDownedAlly(u);
    if (!u.alive && !dying && !down) return;
    const D = u.displaySize || MONSTER_PX;
    const r = unitDrawRect(u);
    const footX = u.x;
    const footY = u.y;
    ctx.save();
    if (dying) ctx.globalAlpha = clamp(1 - Math.max(0, (B.time - u.deathT) - 0.5) / 0.4, 0, 1);

    // Bayangan lantai
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath();
    ctx.ellipse(footX, footY + 2, D * 0.28, D * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();

    // Penanda giliran aktif / target terpilih
    if (u.alive && u === B.activeUnit) {
      ctx.strokeStyle = "#ffe066";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(footX, footY + 2, D * 0.34, D * 0.09, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (u.alive && u.side === "ENEMY" && u.uid === B.selectedEnemyUid && B.phase === "PLAYER_INPUT") {
      ctx.strokeStyle = "#ff6b6b";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.ellipse(footX, footY + 2, D * 0.34, D * 0.09, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Aura elite & mini bos (mini bos: ungu)
    if ((u.isElite || (u.isMiniBoss && !u.duelistId)) && u.alive) {
      const pulse = 0.55 + Math.sin(B.time * 3) * 0.15;
      const g = ctx.createRadialGradient(footX, footY - D * 0.4, D * 0.1, footX, footY - D * 0.4, D * 0.62);
      if (u.isMiniBoss) {
        g.addColorStop(0, "rgba(205,150,255," + (0.85 * pulse) + ")");
        g.addColorStop(0.6, "rgba(165,100,245," + (0.4 * pulse) + ")");
        g.addColorStop(1, "rgba(140,80,230,0)");
      } else {
        g.addColorStop(0, "rgba(255,190,90," + (0.6 * pulse) + ")");
        g.addColorStop(1, "rgba(255,120,60,0)");
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(footX, footY - D * 0.4, D * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }

    if (down && !getBattleSheet(u)) ctx.globalAlpha = DOWN_FADE_ALPHA;
    const fr = pickFrame(u);
    if (fr) {
      const sheet = fr.entry;
      const cell = sheet.img.naturalWidth / fr.cols;
      const rows = Math.max(1, Math.round(sheet.img.naturalHeight / cell));
      const row = Math.min(fr.row, rows - 1);
      ctx.save();
      if (!fr.flip !== !u.spin) {
        // Dibalik mendatar terhadap sumbu tengah sel (lawan duel menghadap kiri).
        ctx.translate(r.x + r.w / 2, 0);
        ctx.scale(-1, 1);
        ctx.translate(-(r.x + r.w / 2), 0);
      }
      ctx.drawImage(sheet.img, fr.col * cell, row * cell, cell, cell, r.x, r.y, r.w, r.h);
      if (u.flash > 0.05) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.min(1, u.flash * 0.5) * (ctx.globalAlpha || 1);
        ctx.drawImage(sheet.img, fr.col * cell, row * cell, cell, cell, r.x, r.y, r.w, r.h);
      }
      ctx.restore();
    } else {
      ctx.save();
      if (u.spin) { ctx.translate(footX * 2, 0); ctx.scale(-1, 1); }
      drawProceduralUnit(ctx, u, r.x + D / 2, footY + (u.crouch || 0) * BEAT_RULES.crouchPx - (u.lift || 0));
      ctx.restore();
      if (u.flash > 0.05) {
        ctx.fillStyle = "rgba(255,255,255," + (u.flash * 0.45) + ")";
        ctx.beginPath();
        ctx.arc(footX, footY - D * 0.35, D * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Kilau di strikePoint tepat di detik kena (jurus di tempat: di benda yang tiba, lihat drawFx)
    if (u.glint > 0 && u.alive && !u.glintAt) drawGlint(ctx, strikeWorldPoint(u, B.parry && B.parry.attacker === u ? B.parry.move : null), u.glint);
    ctx.restore();
  }

  function drawGlint(ctx, at, glint) {
    const k = clamp(glint / 0.15, 0, 1);
    const len = 26 + 14 * k;
    ctx.save();
    ctx.globalAlpha = k;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(at.x - len, at.y); ctx.lineTo(at.x + len, at.y);
    ctx.moveTo(at.x, at.y - len); ctx.lineTo(at.x, at.y + len);
    ctx.stroke();
    ctx.fillStyle = "#fff6c8";
    ctx.beginPath();
    ctx.arc(at.x, at.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Efek dan benda terbang (koordinat dunia), di atas semua unit.
  function drawFx(ctx) {
    const sheet = fxSheet();
    const art = sheet && sheet.entry.loaded ? sheet : null;
    const stamp = function (kind, col, x, y, size, flip) {
      const cell = art.entry.img.naturalWidth / art.def.cols;
      ctx.save();
      ctx.translate(x, y);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(art.entry.img, col * cell, art.def.rows.indexOf(kind) * cell, cell, cell, -size / 2, -size / 2, size, size);
      ctx.restore();
    };
    const lite = fxLite();
    B.fx.forEach(function (f) {
      const p = clamp(f.age / f.ms, 0, 0.999);
      const y = f.kind === "dust" ? f.y - f.size * (0.5 - FOOT_PCT) : f.y;
      ctx.save();
      if (f.kind === "smoke" && lite) ctx.globalAlpha = 0.5;
      if (art) stamp(f.kind, Math.floor(p * art.def.cols), f.x, y, f.size, f.flip);
      else drawFxCode(ctx, f, y, p);
      ctx.restore();
    });
    const o = flyingObject();
    if (o && art) {
      // Gelombang lonceng memakai cincin pertamanya; bom dan ludah berputar lewat keempat frame.
      stamp(o.kind, o.kind === "blunt" ? 0 : Math.floor(o.k * 8) % art.def.cols, o.x, o.y, o.size, true);
    } else if (o) {
      const g = ctx.createRadialGradient(o.x, o.y, 2, o.x, o.y, o.size * 0.2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.4, "rgba(255,240,180,0.85)");
      g.addColorStop(1, "rgba(255,220,120,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.size * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    B.enemies.forEach(function (u) { if (u.glint > 0 && u.alive && u.glintAt) drawGlint(ctx, u.glintAt, u.glint); });
  }

  // Tanpa berkas efek: bentuk sederhana dari kode. Ayunan regu sudah digambar dari B.slashes.
  const FX_CODE_COLOR = { hit: "#ff9a4d", parry: "#ffe066", smoke: "#8a8d96", splash: "#3fd6b0", dust: "#c9b79a", blunt: "#ffe9b8" };
  function drawFxCode(ctx, f, y, p) {
    if (!f.flip && FX_BY_DMG[f.kind === "slash" ? "SLASH" : f.kind === "thrust" ? "PIERCE" : f.kind === "blunt" ? "BLUNT" : ""]) return;
    const r = f.size * 0.4 * (0.4 + 0.6 * p);
    ctx.globalAlpha *= 1 - p * p;
    ctx.fillStyle = ctx.strokeStyle = FX_CODE_COLOR[f.kind] || "#fff5d7";
    ctx.lineWidth = Math.max(3, f.size * 0.03);
    ctx.beginPath();
    if (f.kind === "smoke") {
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        ctx.moveTo(f.x + Math.cos(a) * r * 0.6 + r * 0.5, y + Math.sin(a) * r * 0.5);
        ctx.arc(f.x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.5, r * 0.5, 0, Math.PI * 2);
      }
      ctx.fill();
    } else if (f.kind === "dust") {
      ctx.ellipse(f.x, f.y, r, r * 0.25, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (f.kind === "slash" || f.kind === "claw" || f.kind === "bite") {
      ctx.arc(f.x, y, r, Math.PI - 0.9, Math.PI + 0.9);
      ctx.stroke();
    } else if (f.kind === "thrust") {
      ctx.moveTo(f.x - r, y);
      ctx.lineTo(f.x + r, y);
      ctx.stroke();
    } else {
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        ctx.moveTo(f.x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5);
        ctx.lineTo(f.x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      ctx.stroke();
    }
  }

  function hudText(ctx, text, x, y, color, font) {
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(5,10,18,0.9)";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  // Gambar kecil dari jalur SVG 24 x 24, berpusat di (cx, cy) dengan sisi px.
  const pathCache = {};
  function drawMarkPath(ctx, d, cx, cy, px, color) {
    if (!pathCache[d]) pathCache[d] = new Path2D(d);
    ctx.save();
    ctx.translate(cx - px / 2, cy - px / 2);
    ctx.scale(px / 24, px / 24);
    ctx.fillStyle = color;
    ctx.fill(pathCache[d], "evenodd");
    ctx.restore();
  }

  // Lebar bilah HP; mini bos dan bos (P0 5.9c) memakai bilah lebar dengan bilah Break berangka di bawahnya.
  function hasBreakBar(u) { return !!BOSS_TIERS[u.tier]; }
  const BREAK_NUM_W = 40;

  // HUD mini unit (layar): HP, Perisai, Break (titik; bilah berangka untuk mini bos dan bos) atau tanda "kebal",
  // ancang-ancang. Status: drawStatusRow. Nama musuh: drawEnemyNames; nama anggota regu ada di panel regu.
  // u.hudUnder = tepi bawah yang sudah terpakai, tempat deret status lalu nama.
  function drawUnitHud(ctx, u) {
    if (!u.alive) return;
    const foot = worldToScreen(u.x, u.y);
    const head = worldToScreen(u.x, u.y - unitHeight(u));
    const viewW = B.canvas.clientWidth || 360;
    const big = u.side === "ENEMY" && hasBreakBar(u);
    const barW = big ? 84 : 48;
    const groupW = big ? barW + BREAK_NUM_W : barW;
    const left = big ? clamp(foot.x - groupW / 2, 4, viewW - 4 - groupW) : foot.x - barW / 2;
    const barY = foot.y + 6;
    const immune = u.side === "ENEMY" && isBreakImmune(u);
    ctx.fillStyle = "rgba(0,0,0,0.72)";
    ctx.fillRect(left, barY, barW, 6);
    const hpRatio = clamp(u.hp / Math.max(1, u.maxHp), 0, 1);
    ctx.fillStyle = u.side === "ALLY" ? (hpRatio < 0.3 ? "#ff6b6b" : "#51cf66") : "#fa5252";
    ctx.fillRect(left + 1, barY + 1, Math.round((barW - 2) * hpRatio), 4);
    const h = u.side !== "ENEMY" ? 6 : immune ? 20 : big ? 19 : 12;
    B.hudRects.push({ uid: u.uid, side: u.side, kind: "bar", x: left, y: barY, w: big && !immune ? groupW : barW, h: h });
    u.hudUnder = barY + h + 2;
    if (u.shield > 0) {
      ctx.strokeStyle = "#74c0fc";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(left, barY, barW, 6);
    }
    if (u.side !== "ENEMY") return;
    if (immune) {
      hudText(ctx, "kebal", left + barW / 2, barY + 18, "#ced4da", sansFont("bold 12px"));
    } else if (big) {
      // Satu ruas per titik Break, dengan angka sisa / penuh di kanannya.
      const y = barY + 9, seg = barW / Math.max(1, u.maxBreak);
      ctx.fillStyle = "rgba(5,10,18,0.82)";
      ctx.fillRect(left - 1, y - 1, barW + 2, 10);
      for (let p = 0; p < u.maxBreak; p++) {
        ctx.fillStyle = p < u.breakGauge ? "#ffd166" : "rgba(255,255,255,0.2)";
        ctx.fillRect(left + p * seg + 1, y, seg - 2, 8);
      }
      hudText(ctx, u.breakGauge + "/" + u.maxBreak, left + barW + BREAK_NUM_W / 2 + 1, y + 9, "#ffd166", sansFont("bold 14px"));
    } else {
      const pipSize = 6;
      const startX = foot.x - ((u.maxBreak * (pipSize + 2)) / 2);
      for (let p = 0; p < u.maxBreak; p++) {
        ctx.fillStyle = p < u.breakGauge ? "#ffd166" : "rgba(255,255,255,0.18)";
        ctx.fillRect(startX + p * (pipSize + 2), barY + 8, pipSize, 4);
      }
    }
    const top = Math.max(head.y - 8, topInset() + 12);
    if (u.telegraph) hudText(ctx, "⚠ " + u.telegraph.name, clamp(head.x, 70, viewW - 70), top, "#ff8a8a", sansFont("bold 13px"));
    if (u.broken) hudText(ctx, "Hancur", head.x, top + (u.telegraph ? 16 : 0), "#ffd166", sansFont("bold 13px"));
  }

  // Simbol status tanpa gambar (24 x 24). ailment memakai gambar assets/icons/ui/ail_*.webp.
  const STATUS_MARK = {
    ATK: "M20 3.5L21 4.5L12 14.5L14.5 17L13 18.5L10.3 15.8L6.5 20L4 17.5L8.2 13.7L5.5 11L7 9.5L9.5 12Z",
    DEF: "M12 3L20 6V12C20 16.8 16.4 19.8 12 21.5C7.6 19.8 4 16.8 4 12V6Z",
    SPD: "M3 5H7L13 12L7 19H3L9 12ZM11 5H15L21 12L15 19H11L17 12Z",
    CRIT: "M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2Z",
    EVA: "M3 7H15A3 3 0 1 0 12 4H9.5A5.5 5.5 0 1 1 15 9.5H3ZM3 12H18A4 4 0 1 1 14 16H16.5A1.5 1.5 0 1 0 18 14.5H3Z",
    RES: "M12 2.5L20.5 12L12 21.5L3.5 12ZM12 7.5L8 12L12 16.5L16 12Z",
    EXPOSED: "M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM12 6A6 6 0 1 1 12 18A6 6 0 1 1 12 6ZM12 9.5A2.5 2.5 0 1 0 12 14.5A2.5 2.5 0 1 0 12 9.5Z",
    COUNTER: "M13 4L21 10L13 16V12.5H10A3 3 0 0 0 10 18.5H16V21.5H10A6 6 0 0 1 10 9.5H13V4Z",
    PARRY: "M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM12 6A6 6 0 1 1 12 18A6 6 0 1 1 12 6ZM11 7.5H13V11.5H16V13.5H11Z",
    TAUNT: "M10 3H14L13.3 14.5H10.7ZM10.2 17H13.8V20.6H10.2Z"
  };
  STATUS_MARK.FORMATION = STATUS_MARK.SHIELD = STATUS_MARK.DEF;
  const STATUS_MAX = 4;
  const STATUS_PX = 17;
  const STATUS_LONG = 90; // lama "sepanjang laga" (mis. Dossier 99 giliran): tanpa angka

  // Efek yang sedang menempel pada unit: ailment, penurun, penaik, lalu siaga dan pelindung.
  // { id, turns, dir }: id = "ail_*" atau kunci STATUS_MARK; dir 1 naik, -1 turun, 0 tanpa panah.
  function unitStatusList(u) {
    const list = u.ailments.map(function (a) { return { id: "ail_" + String(a.type).toLowerCase(), turns: a.turns, dir: 0 }; });
    const down = [], up = [];
    u.buffs.forEach(function (b) {
      if (!(b.turns > 0)) return;
      const bad = b.stat === "EXPOSED" || b.pct < 0;
      (bad ? down : up).push({ id: b.stat, turns: b.turns, dir: bad ? -1 : 1 });
    });
    if (u.counter) up.push({ id: "COUNTER", turns: u.counter.turns, dir: 1 });
    else if (u.tempParryMod) up.push({ id: "PARRY", turns: u.tempParryMod.turns, dir: 1 }); // bagian dari kuda-kuda balas yang sama
    if (u.tauntTurns > 0) up.push({ id: "TAUNT", turns: u.tauntTurns, dir: 0 });
    if (u.formationGuard && u.formationGuard.turns > 0) up.push({ id: "FORMATION", turns: u.formationGuard.turns, dir: 1 });
    if (u.shield > 0 && u.shieldTurns > 0) up.push({ id: "SHIELD", turns: u.shieldTurns, dir: 0 });
    return list.concat(down, up);
  }

  // Deret efek status di bawah bilah: paling banyak STATUS_MAX ikon dengan sisa giliran, lalu "+n".
  function drawStatusRow(ctx, u) {
    if (!u.alive) return;
    const list = unitStatusList(u);
    if (!list.length) return;
    const shown = list.slice(0, STATUS_MAX), more = list.length - shown.length;
    const bar = B.hudRects.find(function (r) { return r.uid === u.uid && r.kind === "bar"; });
    const w = shown.length * STATUS_PX + (more ? 18 : 0);
    const x = clamp(bar.x + bar.w / 2 - w / 2, 4, (B.canvas.clientWidth || 360) - 4 - w), y = u.hudUnder;
    B.hudRects.push({ uid: u.uid, side: u.side, kind: "status", x: x, y: y, w: w, h: STATUS_PX, ids: shown.map(function (e) { return e.id; }), more: more });
    shown.forEach(function (e, i) {
      const ix = x + i * STATUS_PX, size = STATUS_PX - 1;
      const color = e.id.indexOf("ail_") === 0 || e.dir < 0 ? "#ff9d66" : "#8fd3ff";
      ctx.fillStyle = "rgba(6,18,34,0.88)";
      ctx.fillRect(ix, y, size, size);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.strokeRect(ix + 0.5, y + 0.5, size - 1, size - 1);
      if (e.id.indexOf("ail_") === 0) {
        const art = getSprite("icon_" + e.id, "assets/icons/ui/" + e.id + ".webp");
        if (art.loaded) ctx.drawImage(art.img, ix + 1, y + 1, size - 2, size - 2);
        else hudText(ctx, ailmentLabel(e.id.slice(4).toUpperCase()).charAt(0), ix + size / 2, y + 12, color, sansFont("bold 12px"));
      } else {
        drawMarkPath(ctx, STATUS_MARK[e.id] || STATUS_MARK.RES, ix + 6.5, y + 7, 11, color);
        if (e.dir) {
          const ax = ix + size - 4, tip = e.dir > 0 ? y + 1.5 : y + 6.5, base = e.dir > 0 ? y + 6.5 : y + 1.5;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.moveTo(ax, tip);
          ctx.lineTo(ax + 3, base);
          ctx.lineTo(ax - 3, base);
          ctx.closePath();
          ctx.fill();
        }
      }
      if (e.turns < STATUS_LONG) hudText(ctx, String(e.turns), ix + size - 4, y + size + 1, "#ffffff", sansFont("bold 12px"));
    });
    if (more) hudText(ctx, "+" + more, x + shown.length * STATUS_PX + 9, y + 13, "#f1f3f5", sansFont("bold 12px"));
    u.hudUnder = y + STATUS_PX + 2;
  }

  // Penanda kelemahan: bulatan kecil per jenis yang melukai lebih, berpusat di (cx, cy).
  const WEAK_PX = 19;
  function drawWeakMark(ctx, type, cx, cy) {
    const d = dataTable("DMG_TYPES", {})[type];
    if (!d) return;
    ctx.beginPath();
    ctx.arc(cx, cy, WEAK_PX / 2 - 1, 0, Math.PI * 2);
    ctx.fillStyle = "#0b1a30";
    ctx.fill();
    ctx.strokeStyle = "#ffb066";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawMarkPath(ctx, d.mark, cx, cy, 13, "#ffe3c2");
  }

  // Nama musuh selalu utuh: dilipat paling lebar NAME_W, lalu ditaruh di tempat pertama yang tidak menabrak
  // bilah atau nama lain (bawah bilah, geser ke samping, atau di atas kepala). Penanda kelemahan di kiri baris
  // pertama ikut dihitung lebarnya.
  const NAME_W = 124;
  const NAME_LINE = 15;
  function wrapName(ctx, name) {
    const lines = [];
    String(name).split(" ").forEach(function (word) {
      const last = lines.length - 1;
      if (last >= 0 && ctx.measureText(lines[last] + " " + word).width <= NAME_W) lines[last] += " " + word;
      else lines.push(word);
    });
    return lines;
  }

  function drawEnemyNames(ctx, w, h) {
    const font = sansFont("bold 13px");
    ctx.font = font;
    B.enemies.filter(function (u) { return u.alive; }).sort(function (a, b) { return a.y - b.y; }).forEach(function (u) {
      ctx.font = font;
      const lines = wrapName(ctx, u.name);
      const marks = u.weak.length * (WEAK_PX + 1) + (u.weak.length ? 2 : 0);
      const tw = Math.max.apply(null, lines.map(function (t) { return ctx.measureText(t).width; })) + marks;
      const th = lines.length * NAME_LINE + 4;
      const foot = worldToScreen(u.x, u.y);
      const head = worldToScreen(u.x, u.y - unitHeight(u));
      const under = u.hudUnder;
      const spots = [[0, under], [26, under], [-26, under], [44, under], [-44, under], [0, head.y - th - 6], [0, foot.y - 4 - th]];
      const at = function (dx, y) {
        return { uid: u.uid, side: "ENEMY", kind: "name", text: lines.join(" "), weak: u.weak.slice(),
          x: clamp(foot.x + dx - tw / 2, 4, w - 4 - tw), y: y, w: tw, h: th };
      };
      let rect = null;
      for (let i = 0; i < spots.length; i++) {
        const c = at(spots[i][0], spots[i][1]);
        if (c.y + th > h - 2 || c.y < topInset()) continue;
        const hit = B.hudRects.some(function (o) {
          return c.x < o.x + o.w + 2 && o.x < c.x + c.w + 2 && c.y < o.y + o.h && o.y < c.y + c.h;
        });
        if (!hit) { rect = c; break; }
      }
      if (!rect) rect = at(0, Math.min(under, h - 2 - th));
      B.hudRects.push(rect);
      u.weak.forEach(function (type, i) { drawWeakMark(ctx, type, rect.x + WEAK_PX / 2 + i * (WEAK_PX + 1), rect.y + WEAK_PX / 2); });
      lines.forEach(function (t, i) { hudText(ctx, t, rect.x + marks + (tw - marks) / 2, rect.y + 2 + (i + 1) * NAME_LINE - 3, "#f1f3f5", font); });
    });
  }

  // Bantuan parry (parryAid, bawaan aktif): segitiga kecil di atas kepala target ketukan,
  // redup sejak ancang-ancang, terang tepat di detik kena. Ukuran tetap.
  // Dibaca dari pengaturan perangkat (localStorage "aeterna_pwa_settings".parryAid); kunci/field tidak ada = true.
  const PWA_SETTINGS_KEY = "aeterna_pwa_settings";
  function isParryAidOn() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(PWA_SETTINGS_KEY);
      if (!raw) return true;
      const obj = JSON.parse(raw);
      if (obj && typeof obj === "object" && obj.parryAid !== undefined && obj.parryAid !== null) return obj.parryAid !== false;
    } catch (_) {}
    return true;
  }

  function drawParryAid(ctx) {
    const P = B.parry;
    if (B.phase !== "ENEMY_PARRY" || !P || P.unparryable || P.ended || !isParryAidOn()) return;
    const t = P.elapsed;
    for (let i = 0; i < P.beats.length; i++) {
      const b = P.beats[i];
      if (!b.started || t < b.start || t > b.strikeAt + BEAT_RULES.hitHoldMs) continue;
      const bright = t >= b.strikeAt;
      for (let k = 0; k < b.targets.length; k++) {
        const u = b.targets[k];
        if (!u.alive) continue;
        const p = worldToScreen(u.x, u.y - unitHeight(u) - 18);
        ctx.save();
        ctx.globalAlpha = bright ? 1 : 0.35;
        ctx.fillStyle = bright ? "#ffe066" : "#f1f3f5";
        ctx.strokeStyle = "rgba(11,9,13,0.85)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x - 8, p.y - 10);
        ctx.lineTo(p.x + 8, p.y - 10);
        ctx.lineTo(p.x, p.y);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // Cincin Active Skill QTE (giliran party; tidak diubah PE-7)
  function drawQteRings(ctx) {
    if (B.phase !== "QTE_RUN" || !B.qte) return;
    const Q = B.qte;
    const c = worldToScreen(Q.actor.x, Q.actor.y - unitHeight(Q.actor) * 0.5);
    const targetR = 24;
    ctx.save();
    ctx.strokeStyle = "rgba(116,192,252,0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c.x, c.y, targetR, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < Q.rings.length; i++) {
      const r = Q.rings[i];
      if (r.resolved) continue;
      const local = Q.elapsed - r.delay;
      if (local < 0) continue;
      const prog = local / r.dur;
      if (prog > 1.35) continue;
      const rad = targetR + (1 - prog) * 58;
      if (rad < 4) continue;
      ctx.strokeStyle = Q.holding ? "#ffe066" : "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(c.x, c.y, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function updateSimulation(dtMs) {
    if (B.tutorHold) return;
    if (B.hitStopMs > 0) {
      B.hitStopMs = Math.max(0, B.hitStopMs - dtMs);
      return;
    }
    B.lastSimTs = (global.performance && performance.now) ? performance.now() : Date.now();
    const dt = dtMs / 1000;
    B.time += dt;

    if (B.shakeTime > 0) {
      B.shakeTime = Math.max(0, B.shakeTime - dtMs);
      if (B.shakeTime === 0) B.shakeMag = 0;
    }

    // Kamera mendekati titik fokus (maks +-24 / +-12 px)
    if (B.cam) {
      const k = Math.min(1, dt * 6);
      B.cam.x += (B.cam.tx - B.cam.x) * k;
      B.cam.y += (B.cam.ty - B.cam.y) * k;
    }

    // Serangan musuh berketukan (mengatur posisi penyerang sendiri)
    if (B.phase === "ENEMY_PARRY" && B.parry) updateEnemyAttack(dtMs);

    // Interpolasi lunge & recovery seluruh unit
    const all = B.allies.concat(B.enemies);
    for (let i = 0; i < all.length; i++) {
      const u = all[i];
      if (u.motion) {
        updateSkillMotion(u, dtMs);
      } else if (!u.scripted) {
        u.animOffsetX *= Math.pow(0.001, dt);
        u.animOffsetY *= Math.pow(0.001, dt);
      }
      u.x = u.homeX + u.animOffsetX;
      u.y = u.homeY + u.animOffsetY;
      if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 4.5);
      if (u.hurtShake > 0) u.hurtShake = Math.max(0, u.hurtShake - dt * 5.0);
      if (u.glint > 0) u.glint = Math.max(0, u.glint - dt);
    }

    // Update Active Skill QTE
    if (B.phase === "QTE_RUN" && B.qte) {
      const Q = B.qte;
      Q.elapsed += dtMs;
      for (let i = 0; i < Q.rings.length; i++) {
        const r = Q.rings[i];
        if (!r.resolved && Q.elapsed > (r.delay + r.dur + Q.goodWin)) {
          r.resolved = true;
          r.grade = "MISS";
          Q.resolvedCount++;
          spawnFloat(Q.actor, "MELESET", "#adb5bd", 13);
        }
      }
      if (Q.resolvedCount >= Q.rings.length) {
        completeQte();
      }
    }

    // Update FX
    for (let i = B.floats.length - 1; i >= 0; i--) {
      const f = B.floats[i];
      f.y += f.vy * dt;
      f.vy *= 0.94;
      f.life -= dt;
      if (f.life <= 0) B.floats.splice(i, 1);
    }
    for (let i = B.particles.length - 1; i >= 0; i--) {
      const p = B.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
      p.life -= dt;
      if (p.life <= 0) B.particles.splice(i, 1);
    }
    for (let i = B.fx.length - 1; i >= 0; i--) {
      B.fx[i].age += dtMs;
      if (B.fx[i].age >= B.fx[i].ms) B.fx.splice(i, 1);
    }
    for (let i = B.slashes.length - 1; i >= 0; i--) {
      B.slashes[i].life -= dt;
      if (B.slashes[i].life <= 0) B.slashes.splice(i, 1);
    }
    if (B.banner) {
      B.banner.life -= dt;
      if (B.banner.life <= 0) {
        B.banner = null;
        const nb = B.bannerQueue.shift();
        if (nb) showBanner(nb.text, nb.color);
      }
    }
  }

  function findSora() {
    return B.allies.concat(B.downed).find(function (u) { return u.id === "sora"; }) || null;
  }

  // Layar kalah (P0 5.9f): seluruh arena kelabu gelap, satu sorot dari atas ke Sora (satu-satunya yang berwarna).
  function drawLoseLight(ctx, sora, w, h) {
    const still = global.UI && typeof global.UI.motionOff === "function" && global.UI.motionOff();
    const k = still || B.manualClock ? 1 : clamp((B.time - B.loseT) / 0.6, 0, 1);
    const p = worldToScreen(sora.x, sora.y);
    const v = B.view;
    const rad = unitHeight(sora) * v.s * 0.72;
    ctx.save();
    ctx.globalAlpha = k;
    ctx.globalCompositeOperation = "saturation";
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(4,9,18,0.66)";
    ctx.fillRect(0, 0, w, h);
    const beam = ctx.createLinearGradient(0, 0, 0, p.y);
    beam.addColorStop(0, "rgba(190,224,245,0.05)");
    beam.addColorStop(1, "rgba(190,224,245,0.30)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(p.x - rad * 0.35, 0);
    ctx.lineTo(p.x + rad * 0.35, 0);
    ctx.lineTo(p.x + rad, p.y);
    ctx.ellipse(p.x, p.y, rad, rad * 0.26, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.scale(v.s, v.s);
    ctx.translate(-v.left, -v.top);
    const po = playOffset();
    ctx.translate(po.x, po.y);
    drawUnitBody(ctx, sora);
    ctx.restore();
  }

  function renderFrame() {
    renderParty();
    if (!B.canvas || !B.ctx) return;
    resizeCanvas();
    const ctx = B.ctx;
    const w = B.canvas.clientWidth || 360;
    const h = B.canvas.clientHeight || 260;
    // Tombol TANGKIS menutupi bagian bawah kanvas: y 900 dunia diletakkan di atas tombol.
    let effH = h;
    if (B.elParry && !B.elParry.hidden && B.elParry.getBoundingClientRect) {
      const cr = B.canvas.getBoundingClientRect();
      const br = B.elParry.getBoundingClientRect();
      if (br.height > 0 && br.top > cr.top && br.top < cr.bottom) effH = Math.max(200, br.top - cr.top - 6);
    }
    const target = computeView(w, effH);
    const sora = B.losing ? findSora() : null;
    if (sora && target.vw < WORLD_W) target.left = clamp(sora.homeX - target.vw / 2, 0, WORLD_W - target.vw);
    // Perubahan ukuran kanvas antar fase dihaluskan (tanpa lompatan).
    const prev = B.view;
    let v = target;
    if (prev && !B.manualClock && Math.abs(prev.s - target.s) + Math.abs(prev.top - target.top) > 0.5) {
      const s2 = prev.s + (target.s - prev.s) * 0.2;
      const top2 = prev.top + (target.top - prev.top) * 0.2;
      v = { s: s2, top: top2, vw: w / s2, vh: h / s2, left: (WORLD_W - w / s2) / 2 };
    } else {
      v = { s: target.s, top: target.top, vw: w / target.s, vh: h / target.s, left: (WORLD_W - w / target.s) / 2 };
    }
    if (sora) v.left = target.left;
    B.view = v;

    ctx.save();
    if (B.shakeTime > 0 && B.shakeMag > 0) {
      const sx = (trueRandom() * 2 - 1) * B.shakeMag;
      const sy = (trueRandom() * 2 - 1) * B.shakeMag;
      ctx.translate(sx, sy);
    }

    // --- Lapis dunia: far, mid, play, unit, fg ---
    const layers = getArenaLayers();
    ctx.save();
    ctx.scale(v.s, v.s);
    ctx.translate(-v.left, -v.top);
    // Gradien selalu di dasar: cadangan terakhir, juga mengisi tepi bila kanvas lebih lebar dari arena.
    drawArenaGradient(ctx);
    if (layers) {
      for (let i = 0; i < 3; i++) drawArenaLayer(ctx, layers[i]);
    }
    const po = playOffset();
    ctx.save();
    ctx.translate(po.x, po.y);
    drawOrder().forEach(function (u) { drawUnitBody(ctx, u); });
    ctx.restore();
    if (layers) drawArenaLayer(ctx, layers[3]);
    if (!sora && !B.resultShown) {
      ctx.translate(po.x, po.y);
      drawFx(ctx);
    }
    ctx.restore();

    if (sora) drawLoseLight(ctx, sora, w, h);
    // Layar kalah dan panel hasil: arena saja, tanpa bilah, angka, dan banner.
    if (sora || B.resultShown) {
      B.hudRects = [];
      ctx.restore();
      return;
    }

    // --- Lapis layar: HUD unit, efek, Bantuan parry, angka, banner ---
    B.hudRects = [];
    B.allies.concat(B.enemies).sort(function (a, b) { return a.y - b.y; }).forEach(function (u) { drawUnitHud(ctx, u); });
    B.allies.concat(B.enemies).forEach(function (u) { drawStatusRow(ctx, u); });
    drawEnemyNames(ctx, w, h);

    const fxArt = fxSheet();
    for (let i = 0; i < B.slashes.length && !(fxArt && fxArt.entry.loaded) && !fxLite(); i++) {
      const s = B.slashes[i];
      const p = worldToScreen(s.x, s.y);
      const alpha = clamp(s.life / s.maxLife, 0, 1);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(s.angle);
      ctx.strokeStyle = "rgba(255,245,215," + alpha + ")";
      ctx.lineWidth = s.dmgType === "BLUNT" ? 7 : 4;
      ctx.beginPath();
      if (s.dmgType === "BLUNT") {
        ctx.arc(0, 0, 26 * (1.2 - alpha), 0, Math.PI * 2);
      } else if (s.dmgType === "PIERCE") {
        ctx.moveTo(-34, 0);
        ctx.lineTo(34, 0);
      } else {
        ctx.arc(0, 0, 32, -0.9, 0.9);
      }
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < B.particles.length; i++) {
      const p = B.particles[i];
      const sp = worldToScreen(p.x, p.y);
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(sp.x - p.size / 2, sp.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    drawParryAid(ctx);
    drawQteRings(ctx);

    // Penjelasan tutorial tampil: tulisan yang melayang di kanvas tidak ikut di bawah teksnya.
    for (let i = 0; i < B.floats.length && !B.tutorHold; i++) {
      const f = B.floats[i];
      const fp = worldToScreen(f.x, f.y);
      ctx.save();
      ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
      ctx.font = sansFont("bold " + f.size + "px");
      ctx.textAlign = "center";
      ctx.strokeStyle = "#0b090d";
      ctx.lineWidth = 3;
      ctx.strokeText(f.text, fp.x, fp.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, fp.x, fp.y);
      ctx.restore();
    }

    const practice = B.parry && B.parry.practice;
    if (practice && practice.ctl) practice.ctl.rects(practiceSpots(B.parry)); // sorotan mengikuti penyerang
    if (!B.tutorHold && !practice) drawGaugeHud(ctx, w);

    if (B.banner && !B.tutorHold && !practice) {
      const alpha = clamp(B.banner.life / 0.35, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(10,8,14,0.82)";
      const by = topInset() + 26;
      ctx.fillRect(0, by, w, 34);
      ctx.fillStyle = B.banner.color;
      ctx.font = sansFont("bold 14px");
      ctx.textAlign = "center";
      ctx.fillText(B.banner.text, w / 2, by + 22, w - 16);
      ctx.restore();
    }

    ctx.restore();
  }

  const HELD_FRAME_MS = 100;
  function loop(ts) {
    if (!B.active) return;
    if (!B.lastTs) B.lastTs = ts;
    const dtMs = Math.min(50, ts - B.lastTs);
    B.lastTs = ts;

    if (!B.paused && !B.manualClock && !B.introHold) updateSimulation(dtMs);
    // Selama transisi masuk laga arenanya diam: cukup digambar sesekali (gambar yang baru termuat ikut tampil).
    if (!B.introHold || ts - B.heldFrameTs > HELD_FRAME_MS) {
      B.heldFrameTs = ts;
      renderFrame();
    }
    B.rafId = requestAnimationFrame(loop);
  }

  // =========================================================================
  // 15. PENGIKATAN DOM, INPUT SENTUH/KEYBOARD & LIFECYCLE API (window.Tempur)
  // =========================================================================
  let listenersBound = false;
  function bindDOM() {
    B.canvas = document.getElementById("battle-canvas");
    B.elTimeline = document.getElementById("battle-timeline");
    B.elLog = document.getElementById("battle-log");
    B.elActions = document.getElementById("battle-actions");
    B.elParry = document.getElementById("battle-parry");
    B.elPanel = document.getElementById("battle-panel");
    B.elParty = B.elPanel ? document.getElementById("battle-party") : null;
    if (B.canvas) B.ctx = B.canvas.getContext("2d");

    if (listenersBound) return;
    listenersBound = true;

    if (B.elParry) {
      B.elParry.addEventListener("pointerdown", function (ev) {
        ev.preventDefault();
        handleParryInput();
      });
      B.elParry.addEventListener("pointerup", function (ev) {
        if (B.phase === "QTE_RUN" && B.qte && B.qte.isHold) {
          ev.preventDefault();
          handleQteTap(true);
        }
      });
    }

    if (B.canvas) {
      B.canvas.addEventListener("pointerdown", function (ev) {
        if (B.phase === "ENEMY_PARRY" || B.phase === "QTE_RUN") {
          ev.preventDefault();
          handleParryInput();
          return;
        }
        // Pilih target musuh dengan mengetuk langsung di kanvas
        if (B.phase === "PLAYER_INPUT") {
          const rect = B.canvas.getBoundingClientRect();
          const wp = screenToWorld(ev.clientX - rect.left, ev.clientY - rect.top);
          let best = 1, picked = null; // bos besar tidak merebut ketukan ke anak buah di dekatnya
          for (let i = 0; i < B.enemies.length; i++) {
            const e = B.enemies[i];
            if (!e.alive) continue;
            const hh = unitHeight(e);
            const near = Math.hypot(wp.x - e.x, wp.y - (e.y - hh * 0.5)) / Math.max(60, hh * 0.6);
            if (near < best) { best = near; picked = e; }
          }
          if (picked) {
            B.selectedEnemyUid = picked.uid;
            playSFX("ui_click");
            // Kartu yang sedang terbuka mengikuti musuh terpilih, tanpa menggulir ulang daftarnya.
            if (B.submenu === "SKILL" || B.submenu === "ASSIST") {
              const top = B.elActions.scrollTop;
              renderActions();
              B.elActions.scrollTop = top;
            }
          }
        }
      });
      B.canvas.addEventListener("pointerup", function () {
        if (B.phase === "QTE_RUN" && B.qte && B.qte.isHold) handleQteTap(true);
      });
    }

    window.addEventListener("keydown", function (ev) {
      if (!B.active) return;
      if (ev.code === "Space" || ev.code === "Enter") {
        if (B.phase === "ENEMY_PARRY" || B.phase === "QTE_RUN") {
          ev.preventDefault();
          handleParryInput();
        }
      }
    });
    window.addEventListener("keyup", function (ev) {
      if (!B.active) return;
      if ((ev.code === "Space" || ev.code === "Enter") && B.phase === "QTE_RUN" && B.qte && B.qte.isHold) {
        handleQteTap(true);
      }
    });
  }

  // Koin per LAGA (P0 v3.13, D149): coinPerZone tingkat tertinggi di laga ini x zona laga, berapa pun musuhnya.
  function battleCoins() {
    return Math.round(B.enemies.reduce(function (m, e) { return Math.max(m, numOr(getClassMult(e.tier).coinPerZone, 0)); }, 0) * B.zone);
  }

  function finishBattle(outcome) {
    if (!B.active || B.phase === "ENDED") return;
    if (B.soraFellIronman) outcome = "DEFEAT";
    dropLesson();
    clearAllTimers();
    B.phase = "ENDED";
    B.paused = false;
    B.parry = null;
    B.qte = null;
    B.pendingAction = null;
    B.submenu = "ROOT";
    if (B.elParry) {
      B.elParry.hidden = true;
      B.elParry.disabled = true;
    }
    renderActions();

    // Pulihkan bench allies jika sempat Isolation 1v1
    if (B.benchedAllies.length > 0) {
      B.allies = B.allies.concat(B.benchedAllies);
      B.benchedAllies = [];
    }
    // Duel: HP & FP Sora kembali ke nilai sebelum duel (disinkronkan ke roster di bawah).
    if (B.duel && B.duelVitals) {
      const sora = B.allies.find(function (a) { return a.id === "sora"; });
      if (sora) {
        sora.hp = B.duelVitals.hp;
        sora.fp = B.duelVitals.fp;
      }
    }
    // Companion KO (HP 0) tetap HP 0 setelah menang: tidak ada yang dihidupkan di sini (pulih lewat istirahat).
    updateHostHUD();

    const msg = B.duel ? (outcome === "WIN" ? "Duel dimenangkan!" : outcome === "DEFEAT" ? "Duel berakhir: Sora mencapai batas." : "Duel berakhir.")
      : outcome === "WIN"
      ? "MENANG!"
      : outcome === "FLEE" ? "Berhasil melarikan diri."
      : B.soraFellIronman ? "KALAH! Sora gugur. Perjalanan Mode Aeterna berakhir." : "KALAH! Seluruh regu tumbang.";
    const fallenMsg = announceFallen();
    setLog(msg + (fallenMsg ? " " + fallenMsg : ""));
    showBanner(outcome === "WIN" ? "MENANG" : outcome === "FLEE" ? "KABUR" : "KALAH", outcome === "WIN" ? "#69db7c" : "#ff6b6b");
    // Jingle (D119). Tanpa jingle: kabur, gelombang bukan terakhir (silentWin), kalah duel, dan kalah lunak
    // (kecuali kalah lunak itu mengakhiri run).
    const encJ = B.encounter || {};
    if (outcome === "WIN") {
      if (!encJ.silentWin) playJingle("victory");
    } else if (outcome === "DEFEAT" && !B.duel && (!encJ.softLose || B.soraFellIronman)) {
      playJingle("defeat");
    }

    // Susun hasil tempur sesuai kontrak (K2)
    const enemyLevel = B.enemies.reduce(function (m, e) { return Math.max(m, e.lv || 0); }, 0) || B.floor || 1;
    const payload = {
      outcome: outcome,
      expTotal: outcome === "WIN" ? B.expTotal : 0,
      coinsTotal: outcome === "WIN" ? battleCoins() : 0,
      enemyLevel: enemyLevel,
      isPartyBattle: B.allies.length > 1,
      drops: outcome === "WIN" ? B.drops.slice() : [],
      defeatedArchetypes: B.enemies
        .filter(function (e) { return !e.alive; })
        .map(function (e) { return e.archetypeId; }),
      // PE-7: ID spesies per musuh kalah, urutan sama dengan defeatedArchetypes (null = tanpa spesies, mis. bos).
      defeatedSpecies: B.enemies
        .filter(function (e) { return !e.alive; })
        .map(function (e) { return e.speciesId || null; })
    };
    if (outcome === "WIN" && B.bossClearedId && !B.duel) payload.bossClearedId = B.bossClearedId;
    // Duel: tanpa EXP, koin, drop; result.duel = true (Sistem tidak menerapkan akibat kalah).
    if (B.duel) {
      payload.duel = true;
      payload.expTotal = 0;
      payload.coinsTotal = 0;
      payload.drops = [];
    }
    // NO_RESPAWN (aturan bos): diteruskan ke pemanggil; Tempur sendiri tidak punya respawn.
    if (B.enemies.some(function (e) { return hasRule(e, "NO_RESPAWN"); })) payload.noRespawn = true;
    // Kalah lunak (encounter.softLose): Sistem hanya menaikkan HP 0 menjadi 1, tanpa akibat kalah lain.
    if (outcome === "DEFEAT" && B.encounter && B.encounter.softLose) payload.softLose = true;

    // Kalah biasa: tawarkan Ulangi / Mundur. Sampai pemain memilih Mundur, tidak ada hasil yang diterapkan.
    const retry = outcome === "DEFEAT" ? getRetryMode() : "NONE";
    if (retry !== "NONE") {
      B.retryChoice = { mode: retry, payload: payload, shown: false };
      B.losing = true;
      B.loseT = B.time;
      B.banner = null;
      renderActions();
      B.finishTimerId = setTimeout(function () {
        B.finishTimerId = 0;
        if (!B.retryChoice) return;
        B.retryChoice.shown = true;
        renderActions();
      }, 950);
      return;
    }
    completeBattle(payload, 950);
  }

  // encounter.retry saat DEFEAT: "SELF" (bawaan, laga diulang di sini) | "CALLER" (pemanggil yang mengulang) | "NONE".
  // Tanpa pilihan: duel, kalah lunak, aturan gugur permanen aktif, dan tempur uji (kecuali isian retry ditulis).
  function getRetryMode() {
    const enc = B.encounter || {};
    const sis = getSistemBridge();
    // Dibaca lagi di sini: flag bisa menyala di tengah laga (adegan fase bos).
    const permadeath = B.ironman || (typeof sis.isCompanionPermadeathActive === "function" && sis.isCompanionPermadeathActive());
    if (B.duel || permadeath || enc.softLose || !B.elActions || !B.allies.length) return "NONE";
    if (isDevTest() && !enc.retry) return "NONE";
    const mode = String(enc.retry || "SELF").toUpperCase();
    if (mode === "CALLER") return "CALLER";
    return mode === "SELF" && (isDevTest() || B.retrySnapshot) ? "SELF" : "NONE";
  }

  // Layar kalah (P0 5.9f), di atas arena kelabu. Tombolnya redup dulu, baru aktif saat shown (±1 detik).
  function renderRetryChoice() {
    B.elActions.hidden = false;
    B.elActions.style.display = "";
    const add = function (tag, cls, text) {
      const el = document.createElement(tag);
      el.className = cls;
      el.textContent = text;
      B.elActions.appendChild(el);
    };
    add("h2", "lose-title", "Kalah");
    add("p", "lose-sub", "Seluruh regu tumbang");
    const ready = B.retryChoice.shown;
    const again = makeBtn("Ulangi pertarungan", "primary big", retryBattle, !ready);
    const leave = makeBtn("Mundur", "", askWithdraw, !ready);
    if (ready) {
      again.id = "battle-retry";
      leave.id = "battle-withdraw";
    }
    B.elActions.appendChild(again);
    B.elActions.appendChild(leave);
    add("p", "lose-note", "Mundur: kembali ke tempat aman, HP dan FP pulih 50%");
  }

  // Mundur ditanya sekali lagi; batal = tetap di layar kalah.
  function askWithdraw() {
    const choice = B.retryChoice;
    if (!choice || !choice.shown) return;
    if (!global.UI || typeof global.UI.confirm !== "function") { withdrawBattle(); return; }
    global.UI.confirm("Mundur ke tempat aman? HP dan FP pulih 50%, tanpa kehilangan barang.", function (yes) {
      if (yes && B.retryChoice === choice) withdrawBattle();
    });
  }

  // Ulangi: keadaan party sebelum laga dikembalikan, laga yang sama dibangun ulang dari awal. Percobaan yang gagal
  // tidak pernah sampai ke Sistem.applyBattleResult atau onFinish.
  function retryBattle() {
    const choice = B.retryChoice;
    if (!choice || !choice.shown) return;
    const enc = B.encounter, cb = B.onFinish, snap = B.retrySnapshot;
    B.retryChoice = null;
    tutorFights.again = true;
    if (choice.mode === "CALLER") {
      Tempur.stop();
      if (typeof cb === "function") cb({ outcome: "RETRY" }, null);
      return;
    }
    if (snap) getSistemBridge().restoreBattleSnapshot(snap);
    Tempur.start(enc, cb);
  }

  function withdrawBattle() {
    const choice = B.retryChoice;
    if (!choice || !choice.shown) return;
    B.retryChoice = null;
    renderActions();
    completeBattle(choice.payload, 0);
  }

  // Terapkan hasil ke Sistem TEPAT SATU KALI (finishBattle dijaga phase ENDED), tampilkan panel hasil bila menang
  // (P0 3.4), lalu beri tahu pemanggil.
  // encounter.holdResult (Trap Zone): hasil WIN tidak diterapkan di sini. Gelombang terakhir membawa
  // encounter.settle(payload): pemanggil menerapkan semua gelombang dan mengembalikan { summary } gabungannya.
  function completeBattle(payload, delayMs) {
    let applied = null;
    if (payload.outcome === "WIN" && B.encounter && B.encounter.holdResult) {
      payload.held = true;
      if (typeof B.encounter.settle === "function") applied = B.encounter.settle(payload) || null;
    } else if (isDevTest()) {
      applied = { ok: true, devTest: true, message: "Tempur uji: hasil tidak disimpan." };
    } else if (global.Sistem && global.Sistem.state && typeof global.Sistem.applyBattleResult === "function") {
      try {
        applied = global.Sistem.applyBattleResult(payload);
      } catch (err) {
        applied = { ok: false, message: "Gagal menerapkan hasil tempur." };
        if (global.console) console.error("[Tempur] applyBattleResult gagal:", err);
      }
    }

    const cb = B.onFinish;
    const capturedSession = B.sessionId;
    const enc = B.encounter || {};
    const big = !!enc.bigWin || B.enemies.some(function (e) { return !!BOSS_TIERS[e.tier]; });
    const close = function () {
      if (B.sessionId !== capturedSession) return;
      Tempur.stop();
      if (typeof cb === "function") cb(payload, applied);
    };
    B.finishTimerId = setTimeout(function () {
      B.finishTimerId = 0;
      if (B.sessionId !== capturedSession) return;
      const summary = payload.outcome === "WIN" && !payload.duel && applied ? applied.summary : null;
      if (summary && global.UI && typeof global.UI.battleResult === "function") {
        B.resultShown = true;
        global.UI.battleResult(summary, { big: big }, close);
      } else {
        close();
      }
    }, delayMs);
  }

  function showBattleScreen() {
    if (global.UI && typeof global.UI.switchScreen === "function") {
      try { global.UI.switchScreen("BATTLE"); } catch (_) {}
      return;
    }
    const screens = document.querySelectorAll(".screen");
    for (let i = 0; i < screens.length; i++) screens[i].classList.remove("active");
    const sb = document.getElementById("screen-battle");
    if (sb) sb.classList.add("active");
  }

  // Lembar untuk siluet bos: lembar tempur, lalu lembar dasar.
  function bossArtPaths(u) {
    const def = battleSheetDef(u);
    return (def && def.battle ? ["assets/sprites/" + def.battle.file] : [])
      .concat(u.sheetKeys.map(function (k) { return "assets/sprites/" + k + ".png"; }));
  }

  // Isi transisi masuk laga menurut musuhnya (P0 5.10 C), untuk UI.showBattleIntro.
  function battleIntroInfo(again) {
    const foes = B.enemies;
    const pick = function (test) { return foes.find(test); };
    const boss = pick(function (e) { return e.tier === "EXTRA_BOSS" || e.tier === "LABYRINTH_BOSS"; });
    const mini = pick(function (e) { return e.tier === "MINI_BOSS"; });
    const lead = (B.duel && foes[0]) || boss || mini || pick(function (e) { return e.isElite; }) || foes[0];
    const spec = (B.encounter.enemies || [])[foes.indexOf(lead)];
    const info = {
      kind: B.duel ? "PANEL" : boss ? "BOSS" : mini ? "ALERT" : "PANEL",
      name: spec && spec.customName ? lead.name : lead.name.replace(/ [B-Z]$/, ""), // "Serigala B" -> "Serigala"
      sub: B.duel ? "Duel" : foes.length + " musuh",
      level: lead.lv,
      again: again,
      canSkip: true
    };
    if (info.kind === "BOSS") {
      info.art = bossArtPaths(boss);
      info.metFlag = boss.bossId && !isDevTest() ? "MET_" + boss.bossId.toUpperCase() : null;
    }
    return info;
  }

  const Tempur = {
    start: function (encounter, onFinish) {
      // Hentikan sesi tempur lama, seluruh timer, RAF, dan reset total state sebelum mulai
      Tempur.stop();
      bindDOM();
      resetBattleDOM();

      const sis = getSistemBridge();
      if (!sis.state) {
        // Sistem asli tanpa permainan aktif (belum mulai / run Aeterna berakhir): tidak ada tempur.
        if (global.console) console.warn("[Tempur] Tidak ada permainan aktif; tempur dibatalkan.");
        return;
      }
      const enc = encounter || { isBoss: false, isRaid: false, isDungeon: false, canFlee: true, enemies: [{ archetypeId: "arch_beast", level: 1 }] };

      B.sessionId++;
      const session = B.sessionId;
      B.active = true;
      B.paused = false;
      B.introHold = true;
      B.phase = "IDLE";
      B.submenu = "ROOT";
      B.pendingAction = null;
      B.encounter = enc;
      B.onFinish = onFinish || null;
      if (!isDevTest() && typeof sis.takeBattleSnapshot === "function") B.retrySnapshot = sis.takeBattleSnapshot();
      // Sora gugur = tempur berakhir hanya bila aturan gugur permanen aktif (Aeterna + PERMADEATH_ANNOUNCED).
      // Sebelum flag, Mode Aeterna bertempur persis seperti Standar (PE-1 bagian B).
      B.ironman = typeof sis.isCompanionPermadeathActive === "function"
        ? !!sis.isCompanionPermadeathActive()
        : !!(sis.state.meta && sis.state.meta.mode === "IRONMAN");
      B.soraFellIronman = false;
      // Mode permainan (bukan aturan gugur): IRONMAN / AETERNA = deathSave, selain itu revive (aoi_u_key).
      const metaMode = String((sis.state.meta && sis.state.meta.mode) || "STANDARD").toUpperCase();
      B.gameMode = (metaMode === "IRONMAN" || metaMode === "AETERNA") ? "IRONMAN" : "STANDARD";
      B.floor = sis.state.world.floor || 1;
      B.zone = clamp(sis.state.world.zone || Math.ceil(B.floor / 10), 1, 10);
      // Duel (encounter.duel = { limitPct }): solo Sora, satu lawan, tanpa kabur/item/Support Gauge.
      B.duel = (enc.duel && typeof enc.duel === "object")
        ? { limitPct: clamp(numOr(Number(enc.duel.limitPct), 0), 0, 100) }
        : null;

      const again = tutorFights.again; // laga yang sama diulang

      // Bangun Party Aktif (1-4 karakter). Companion KO (HP 0) tidak ikut bertempur dan tetap HP 0.
      let partyIds = (sis.state.world.activeParty && sis.state.world.activeParty.length)
        ? sis.state.world.activeParty.slice(0, 4)
        : ["sora"];
      if (B.duel) partyIds = ["sora"];
      const fullParty = partyIds;
      partyIds = partyIds.filter(function (cid) {
        const raw = sis.state.roster && sis.state.roster[cid];
        if (!raw) return false;
        if (cid === "sora") return true;
        return !(raw.hp != null && Number(raw.hp) <= 0);
      });
      if (!partyIds.length && sis.state.roster && sis.state.roster.sora) partyIds = ["sora"];
      B.isSolo = partyIds.length === 1;
      B.allies = [];
      for (let i = 0; i < partyIds.length; i++) {
        const u = buildPartyUnit(partyIds[i], i, partyIds.length, sis);
        if (u) { u.partyIdx = fullParty.indexOf(u.id); B.allies.push(u); }
      }
      // Tumbang sebelum laga (D129): tergeletak di tempatnya, di luar B.allies (bukan sasaran, tanpa giliran).
      B.downed = [];
      fullParty.forEach(function (cid, i) {
        if (partyIds.indexOf(cid) >= 0) return;
        const u = buildPartyUnit(cid, i, fullParty.length, sis); // null: tidak ada di roster / gugur permanen
        if (!u) return;
        u.partyIdx = i;
        u.alive = false;
        u.hp = 0;
        getBattleSheet(u);
        B.downed.push(u);
      });
      if (B.allies.length === 0) {
        // Tempur tidak menghidupkan Sora sendiri (Bab 3.0: hanya hp/fp/stance). Jika tidak ada anggota
        // party yang hidup di Sistem asli, kekalahan langsung dilaporkan lewat Sistem.applyBattleResult.
        if (!sis._isDummy) {
          B.isSolo = true;
          showBattleScreen();
          countTutorFight(sis);
          finishBattle("DEFEAT");
          return;
        }
        // Hanya dummy uji mandiri (tanpa sistem.js): Sora cadangan di memori.
        const fallbackSora = buildPartyUnit("sora", 0, 1, sis);
        if (fallbackSora) B.allies.push(fallbackSora);
        B.isSolo = true;
      }

      // Ransum Bento pasif (FIELD_MOD preBattleRation, partyMaxHpPct per Lv dari SKILLS; terbesar)
      let rationPct = 0;
      B.allies.forEach(function (a) {
        getAlwaysOnEffects(a, "FIELD_MOD").forEach(function (h) {
          if (h.e.preBattleRation) rationPct = Math.max(rationPct, lvValue(h.e, "partyMaxHpPct", h.lv));
        });
      });
      if (rationPct > 0) {
        const bonus = 1 + rationPct / 100;
        B.allies.forEach(function (a) { a.maxHp = Math.round(a.maxHp * bonus); a.hp = Math.min(a.maxHp, Math.round(a.hp * bonus)); });
      }

      // Nilai HP/FP Sora sebelum duel (dikembalikan saat duel selesai).
      if (B.duel) {
        const rawSora = sis.state.roster.sora || {};
        const uS = B.allies.find(function (a) { return a.id === "sora"; });
        B.duelVitals = {
          hp: typeof rawSora.hp === "number" ? rawSora.hp : (uS ? uS.hp : 0),
          fp: typeof rawSora.fp === "number" ? rawSora.fp : (uS ? uS.fp : 0)
        };
      }

      // Bangun Musuh dengan Dynamic Scaling (1.00 / 1.55 / 2.05 / 2.50)
      let eSpecs = (enc.enemies && enc.enemies.length) ? enc.enemies : [{ archetypeId: "arch_beast", level: B.floor }];
      if (B.duel) {
        const dspec = eSpecs.find(function (e) { return e && e.duelistId; }) || eSpecs[0];
        eSpecs = [dspec];
      }
      B.enemies = [];
      for (let i = 0; i < eSpecs.length; i++) {
        const eu = buildEnemyUnit(eSpecs[i], i, B.allies.length, sis);
        B.enemies.push(eu);
        if (hasRule(eu, "BLIZZARD_DMG_PLUS_10")) B.blizzardActive = true;
      }

      // Support Gauge & assist (D16): hanya bila encounter.supportGauge true dan encounter.assists berisi
      // ID RAID_ASSISTS yang ada. Duel dan mini bos tidak pernah memakai keduanya. Kosong = tanpa galat.
      const assistTable = dataTable("RAID_ASSISTS", {});
      const encAssists = Array.isArray(enc.assists) ? enc.assists.filter(function (id, i, a) {
        return typeof id === "string" && !!assistTable[id] && a.indexOf(id) === i;
      }) : [];
      const hasMiniBoss = B.enemies.some(function (e) { return e.isMiniBoss; });
      B.supportGaugeOn = enc.supportGauge === true && !B.duel && !hasMiniBoss && encAssists.length > 0;
      B.assists = B.supportGaugeOn ? encAssists : [];
      B.supportGauge = 0;

      B.selectedEnemyUid = B.enemies[0] ? B.enemies[0].uid : null;

      // Arena 4 lapis (encounter.arenaId atau aturan lantai/jenis peta; cadangan z<zona>_plains -> gradien)
      const arenaPick = resolveArenaCandidates(enc, B.zone, enc.floor || B.floor);
      B.arena = { requested: arenaPick.requested, candidates: arenaPick.candidates, activeId: null };
      getArenaLayers();
      B.allies.concat(B.enemies).forEach(function (u) { getUnitSheet(u); battleSheetEntries(u); });
      fxSheet();

      // Transisi masuk laga (P0 5.10 C): open saat layar tertutup, music untuk BGM, begin sesudah arena terbuka.
      const info = battleIntroInfo(again);
      const met = !info.metFlag || (typeof sis.hasFlag === "function" && sis.hasFlag(info.metFlag));
      info.canSkip = met;
      const open = function () {
        if (B.sessionId !== session) return;
        showBattleScreen();
        countTutorFight(sis);
        resizeCanvas();
        layoutUnits();
        initCTB();
        renderTimeline();
        renderParty();
        renderActions();
        const scaleTxt = B.allies.length > 1 ? "HP musuh x" + getDynamicScale(B.allies.length).toFixed(2) + " (regu " + B.allies.length + ")." : "";
        setLog(("Pertarungan dimulai! " + scaleTxt + (B.isSolo ? "Bertarung sendiri: SPD +" + getSoloTempoSpdPct() + "%." : "")).trim());
        B.rafId = requestAnimationFrame(loop);
      };
      const music = function () {
        if (B.sessionId !== session) return;
        playBGM(enc.isBoss ? "boss" : "battle");
        // Sesudah playBGM: jingle laga sebelumnya berhenti dan yang langsung main adalah BGM laga ini.
        if (global.AudioFX && typeof global.AudioFX.stopJingle === "function") {
          try { global.AudioFX.stopJingle(); } catch (_) {}
        }
      };
      const begin = function (res) {
        if (B.sessionId !== session) return;
        B.introHold = false;
        if (res && res.shown && !met && typeof sis.setFlag === "function") sis.setFlag(info.metFlag, true);
        scheduleNextTurn(420);
      };
      if (enc.intro !== "NONE" && global.UI && typeof global.UI.showBattleIntro === "function") {
        info.onOpen = open;
        info.onMusic = music;
        global.UI.showBattleIntro(info, begin);
      } else {
        open();
        music();
        begin();
      }
    },

    // Siapkan gambar laga yang bisa terjadi di suatu peta (di balik kartu tempat). encounters = daftar encounter;
    // hasilnya daftar janji, selesai saat gambarnya termuat atau gagal.
    prepare: function (encounters, zone, floor) {
      if (B.active) return [];
      const sis = getSistemBridge();
      const seen = [];
      const add = function (entry) { if (seen.indexOf(entry) < 0) seen.push(entry); };
      B.zone = clamp(Number(zone) || 1, 1, 10);
      encounters.forEach(function (enc) {
        const arena = resolveArenaCandidates(enc, B.zone, enc.floor || floor).candidates[0];
        if (arena) arenaLayerEntries(arena).forEach(function (l) { add(l.entry); });
        (enc.enemies || []).forEach(function (spec) {
          const u = buildEnemyUnit(spec, 0, 1, sis);
          const k = u.sheetKeys[0];
          if (!k) return;
          add(getSprite(k, "assets/sprites/" + k + ".png"));
          battleSheetEntries(u).forEach(add);
        });
      });
      return seen.map(function (entry) { return entry.ready; });
    },

    stop: function () {
      B.sessionId++;
      dropLesson();
      clearAllTimers();
      if (B.rafId) {
        cancelAnimationFrame(B.rafId);
        B.rafId = 0;
      }
      resetBattleState();
      B.partySig = "";
      B.hudRects = [];
      if (B.elPanel) B.elPanel.classList.remove("sub", "cards", "lose");
      if (global.UI && typeof global.UI.closeBattleResult === "function") global.UI.closeBattleResult();
      if (B.elActions) B.elActions.innerHTML = "";
      if (B.elParry) {
        B.elParry.hidden = true;
        B.elParry.disabled = true;
        B.elParry.textContent = "Tangkis";
      }
    },

    // Tombol Kembali HP: tutup daftar pilihan yang terbuka pada giliran pemain, sama dengan tombol "Kembali" di
    // daftarnya. false = tidak ada yang ditutup, tanpa perubahan apa pun.
    back: function () {
      if (!B.active || B.retryChoice || B.phase !== "PLAYER_INPUT" || !B.activeUnit || B.submenu === "ROOT") return false;
      backToRoot();
      return true;
    },

    getState: function () {
      return {
        active: B.active,
        retryUp: Boolean(B.retryChoice), // pilihan Ulangi / Mundur sedang tampil
        sessionId: B.sessionId, // berganti tiap laga (Sistem.undoCompanionFallen)
        phase: B.phase,
        turnCount: B.turnCount,
        supportGauge: B.supportGauge,
        supportGaugeOn: B.supportGaugeOn,
        assists: B.assists.slice(),
        duel: B.duel ? { limitPct: B.duel.limitPct } : null,
        isSolo: B.isSolo,
        allies: B.allies.map(function (a) { return { id: a.id, hp: a.hp, maxHp: a.maxHp, fp: a.fp }; }),
        enemies: B.enemies.map(function (e) { return { id: e.id, speciesId: e.speciesId || null, duelistId: e.duelistId || null, tier: e.tier, name: e.name, hp: e.hp, maxHp: e.maxHp, breakGauge: e.breakGauge, maxBreak: e.maxBreak, broken: e.broken, brokenCount: e.brokenCount }; }),
        arenaId: B.arena ? B.arena.activeId : null
      };
    },

    // Kait uji otomatis PE-7 (tidak dipakai permainan). manual(true) menghentikan jam frame dan
    // timer giliran; waktu maju hanya lewat step/stepParryTo, sehingga ketukan bisa diuji tepat.
    _test: {
      get B() { return B; },
      manual: function (on) {
        B.manualClock = !!on;
        if (B.turnTimerId) { clearTimeout(B.turnTimerId); B.turnTimerId = 0; }
        B.manualPendingTurn = 0;
      },
      step: function (ms, stepMs) {
        const st = stepMs || 1;
        for (let t = 0; t < ms; t += st) updateSimulation(st);
      },
      // Maju sampai waktu serangan (elapsed) = t ms. Hit-stop ikut dihabiskan seperti di permainan.
      stepParryTo: function (t) {
        let guard = 0;
        while (B.parry && B.parry.elapsed < t && guard++ < 100000) updateSimulation(Math.min(1, t - B.parry.elapsed) || 1);
      },
      finishParry: function () {
        let guard = 0;
        while (B.parry && guard++ < 100000) updateSimulation(1);
        return B.lastParry;
      },
      input: function () { handleParryInput(); },
      attack: function (enemyIndex, move, targetId) {
        const e = B.enemies[enemyIndex || 0];
        const m = typeof move === "string" ? getMoveDef(move) : move;
        const t = targetId ? B.allies.find(function (a) { return a.id === targetId; }) : chooseEnemyTarget(e, m);
        B.manualPendingTurn = 0;
        launchEnemyAttack(e, t, m);
        return B.parry;
      },
      nextTurn: function () { B.manualPendingTurn = 0; advanceTurn(); },
      killEnemies: function () {
        B.enemies.forEach(function (e) { if (e.alive) dealDamageToUnit(e, e.hp + (e.shield || 0) + 1, { ignoreArmor: true }); });
        if (B.pendingGate) enterBossPhase();
        return checkBattleEnd();
      },
      killAllies: function () {
        B.allies.forEach(function (a) { if (a.alive) dealDamageToUnit(a, a.hp + (a.shield || 0) + 1, { ignoreArmor: true }); });
        return checkBattleEnd();
      },
      buildBeatSchedule: buildBeatSchedule,
      pickArenaId: pickArenaId,
      resolveArenaCandidates: resolveArenaCandidates,
      getUnitSheet: getUnitSheet,
      isParryAidOn: isParryAidOn,
      allyFrame: allyFrame,
      duelistFrame: duelistFrame,
      unitFrame: unitFrame,
      sheetRowEmpty: sheetRowEmpty,
      resolveEnemyTier: resolveEnemyTier,
      resolveBreakAndSlots: resolveBreakAndSlots,
      getBreakRules: getBreakRules,
      applyBreakDamage: applyBreakDamage,
      isBreakImmune: isBreakImmune,
      shiftAV: shiftAV,
      chooseEnemyTarget: chooseEnemyTarget,
      runEnemyTurn: runEnemyTurn,
      // Hancurkan Break sekarang juga (satu aksi per pengurangan).
      forceBroken: function (u) {
        let guard = 0;
        while (u && u.alive && !u.broken && u.breakGauge > 0 && !isBreakImmune(u) && guard++ < 200) applyBreakDamage(u, 1);
        return !!u && u.broken;
      },
      applyEnemyShift: applyEnemyShift,
      getPassiveParryMod: getPassiveParryMod,
      getParryModValue: getParryModValue,
      ruleGateIndex: ruleGateIndex,
      // Skill tanpa jendela QTE: grade "PERFECT" | "GOOD" | "MISS" | "AUTO" langsung ke finalize.
      skillGraded: function (allyId, skillId, enemyIndex, grade) {
        const a = B.allies.find(function (x) { return x.id === allyId; });
        const def = getSkillDef(skillId);
        const lv = (a.skills && a.skills[skillId]) || 1;
        const mult = grade === "PERFECT" ? 1.30 : grade === "GOOD" ? 1.15 : grade === "AUTO" ? 1.10 : 1.0;
        finalizeSkillExecution(a, def, B.enemies[enemyIndex || 0], lv, mult, grade === "PERFECT", grade);
      },
      computeRipostePower: computeRipostePower,
      computeDamage: computeDamage,
      getExposedInfo: getExposedInfo,
      isBossOrUnique: isBossOrUnique,
      basicAttack: function (allyId, enemyIndex) {
        const a = B.allies.find(function (x) { return x.id === allyId; }) || B.activeUnit;
        doBasicAttack(a, B.enemies[enemyIndex || 0]);
      },
      useSkill: function (allyId, skillId, enemyIndex) {
        const a = B.allies.find(function (x) { return x.id === allyId; });
        startSkillExecution(a, getSkillDef(skillId), B.enemies[enemyIndex || 0]);
      },
      useItem: function (allyId, itemId, targetId) {
        const a = B.allies.find(function (x) { return x.id === allyId; });
        doUseItem(a, itemId, targetId ? B.allies.find(function (x) { return x.id === targetId; }) : a);
      },
      getRiseSheet: getRiseSheet,
      pickFrame: pickFrame,
      strikePointOf: strikePointOf,
      strikeWorldPoint: strikeWorldPoint,
      beatBodyPoint: beatBodyPoint,
      flyingObject: flyingObject,
      unitDrawRect: unitDrawRect,
      drawOrder: drawOrder,
      assist: function (id) { doRaidAssist(id); },
      flee: function () { doFlee(B.activeUnit || B.allies[0]); },
      guard: function (allyId) { doGuard(B.allies.find(function (x) { return x.id === allyId; }) || B.activeUnit); },
      applyAilment: applyAilment,
      startTurn: tickStatusOnTurnStart, // awal giliran satu unit: DoT, pemulihan berkala, durasi
      getParryWindowBonus: getParryWindowBonus,
      renderActions: renderActions,
      // Damage langsung tanpa zirah; opts.armor = true untuk ikut menghitung zirah.
      // Bukan bagian sebuah serangan: gerbang fase yang terlewati langsung dijalankan.
      damage: function (u, dmg, opts) {
        const dealt = dealDamageToUnit(u, dmg, { ignoreArmor: !(opts && opts.armor) });
        if (B.pendingGate) enterBossPhase();
        return dealt;
      },
      getSoloTempoSpdPct: getSoloTempoSpdPct,
      getEffectiveStat: getEffectiveStat,
      resolveEnemySpd: resolveEnemySpd,
      worldToScreen: worldToScreen,
      rules: BEAT_RULES
    },

    // Helper uji standalone (P0 Bab 5.2)
    // Hanya untuk dummy uji mandiri (tanpa sistem.js); tidak pernah menulis state/save permainan asli.
    startDemo: function (preset) {
      const sis = getSistemBridge();
      if (!sis._isDummy) {
        if (global.console) console.warn("[Tempur] startDemo hanya untuk uji mandiri tanpa sistem.js.");
        return;
      }
      if (preset === "boss") {
        sis.state.world.activeParty = ["sora", "shiori", "toma", "nata"];
        sis.state.world.floor = 10;
        sis.state.world.zone = 1;
        Tempur.start({
          isBoss: true, isRaid: true, canFlee: false,
          enemies: [{ bossId: "boss_l10", level: 10 }],
          supportGauge: true,
          assists: ["assist_squad"],
          onPhaseGate: function (ph, resume) {
            setLog("CUTSCENE PHASE " + ph + ": Alpha Padang mengaum — julukan 'Hollow' lahir!");
            setTimeout(resume, 1100);
          }
        }, function (res) {
          console.log("[Tempur Demo Boss selesai]", res);
        });
      } else {
        sis.state.world.activeParty = ["sora"];
        sis.state.world.floor = 4;
        sis.state.world.zone = 1;
        Tempur.start({
          isBoss: false, canFlee: true,
          enemies: [{ archetypeId: "arch_beast", level: 4 }, { archetypeId: "arch_skirmisher", level: 4 }]
        }, function (res) {
          console.log("[Tempur Demo Solo selesai]", res);
        });
      }
    }
  };

  // Pasang tombol uji standalone di #dev-panel jika Sistem belum dimuat (P0 Bab 5.2)
  function initStandaloneDevHook() {
    if (global.Sistem) return;
    const panel = document.getElementById("dev-panel");
    const toggle = document.getElementById("dev-toggle");
    if (!panel) return;
    if (toggle && !toggle.__tempurHooked) {
      toggle.__tempurHooked = true;
      toggle.addEventListener("click", function () { panel.hidden = !panel.hidden; });
    }
    const btnSolo = document.createElement("button");
    btnSolo.className = "btn";
    btnSolo.textContent = "Tes Tempur Solo";
    btnSolo.onclick = function () { panel.hidden = true; Tempur.startDemo("solo"); };
    const btnBoss = document.createElement("button");
    btnBoss.className = "btn primary";
    btnBoss.textContent = "Tes Boss L10 (4p)";
    btnBoss.onclick = function () { panel.hidden = true; Tempur.startDemo("boss"); };
    panel.appendChild(btnSolo);
    panel.appendChild(btnBoss);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initStandaloneDevHook);
  } else {
    initStandaloneDevHook();
  }

  global.Tempur = Tempur;
})(window);
