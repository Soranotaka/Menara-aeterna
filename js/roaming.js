/**
 * ============================================================================
 * js/roaming.js — Modul Eksplorasi 2.5D Canvas (60 FPS)
 * Proyek  : Menara Aeterna PWA (v3.1)
 * Kontrak : P0_Kontrak_Teknis_v3.1.md (Bab 3.3, Bab 4, Bab 5)
 * Fitur   : 3 Skala Peta (TOWN 28x28, FLOOR 48x48, DUNGEON 38x38),
 *           Parser Aset 4x5 & 6x4 + Hapus Hitam Prop, Minimap Adaptif,
 *           Pencahayaan Lentera & Obor, Partikel Sea-of-Stars, Mobile D-Pad
 *           + Tap-to-Move, serta Standalone Test & Integrasi Tombol TES.
 * ============================================================================
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. KONSTANTA PROYEKSI 2.5D, GRID ASET & TEMA 10 ZONA
  // ==========================================================================
  const TILE_W = 48;
  const TILE_H = 38;
  const WALL_EXTRUDE = 22;

  // Grid aset baku P0 Bab 5.1
  const CHAR_SHEET_COLS = 4;
  const CHAR_SHEET_ROWS = 5;
  const MON_SHEET_COLS = 4;
  const MON_SHEET_ROWS = 4;
  const TILESET_COLS = 6;
  const TILESET_ROWS = 4;
  const BLACK_KEY_THRESHOLD = 18; // r <= 18 && g <= 18 && b <= 18 -> alpha = 0

  const TILE = {
    VOID: 0,
    FLOOR: 1,
    WALL: 2,
    SAFE: 3,
    ROAD: 4,
    WATER: 5,
    BUILDING: 6
  };

  const ZONE_THEMES = {
    1: {
      name: 'Padang Firstbell',
      townName: 'Firstbell',
      bg: '#101c15',
      floorA: '#355c3c', floorB: '#2f5335', floorSeam: 'rgba(18,36,22,0.28)',
      roadA: '#8b775c', roadB: '#7d6a50',
      safeTile: '#3b6d5a', safeTrim: '#78e0b2',
      wallTop: '#24472c', wallFront: '#1a3320', wallTrim: '#5ea166',
      buildingWall: '#b9a68b', buildingRoof: '#8c3b34', buildingTrim: '#e5d5bc',
      waterA: '#235e7a', waterB: '#2d7696',
      accent: '#8be896',
      floorDarkness: 0.24, townDarkness: 0.14, dungeonDarkness: 0.80,
      lanternTint: 'rgba(255, 224, 148, ',
      particleType: 'LEAF_FIREFLY',
      particleColors: ['#8be896', '#b8f28a', '#5db868', '#fff099']
    },
    2: {
      name: 'Rawa Spora',
      townName: 'Pelabuhan Spora',
      bg: '#0c181a',
      floorA: '#254244', floorB: '#1f383a', floorSeam: 'rgba(12,26,28,0.32)',
      roadA: '#5f6b63', roadB: '#535e57',
      safeTile: '#2a5a63', safeTrim: '#63f2cf',
      wallTop: '#2d4d4b', wallFront: '#1d3434', wallTrim: '#57a89a',
      buildingWall: '#8ca39c', buildingRoof: '#356b6e', buildingTrim: '#bfe3d8',
      waterA: '#1d4d4f', waterB: '#286b68',
      accent: '#56f0c8',
      floorDarkness: 0.34, townDarkness: 0.18, dungeonDarkness: 0.82,
      lanternTint: 'rgba(205, 255, 218, ',
      particleType: 'SPORE',
      particleColors: ['#56f0c8', '#9cf68d', '#4fd1c5']
    },
    3: {
      name: 'Gurun Reruntuhan',
      townName: 'Oasis Emas',
      bg: '#1c140e',
      floorA: '#7a5c3d', floorB: '#6e5236', floorSeam: 'rgba(48,33,20,0.28)',
      roadA: '#a6875e', roadB: '#967952',
      safeTile: '#596e4b', safeTrim: '#f6c873',
      wallTop: '#9c7853', wallFront: '#6e5136', wallTrim: '#cfa87a',
      buildingWall: '#d1b58c', buildingRoof: '#9e5332', buildingTrim: '#f0dec0',
      waterA: '#2c778a', waterB: '#3893a8',
      accent: '#f6ad55',
      floorDarkness: 0.22, townDarkness: 0.12, dungeonDarkness: 0.78,
      lanternTint: 'rgba(255, 214, 138, ',
      particleType: 'SAND',
      particleColors: ['#f0cfa0', '#d6a469', '#f6e0b5']
    },
    4: {
      name: 'Menara Terbalik',
      townName: 'Suaka Kaca',
      bg: '#131122',
      floorA: '#353159', floorB: '#2d2a4d', floorSeam: 'rgba(18,16,36,0.34)',
      roadA: '#5f5887', roadB: '#524b78',
      safeTile: '#375878', safeTrim: '#c4a8ff',
      wallTop: '#5c558c', wallFront: '#3d3861', wallTrim: '#a896eb',
      buildingWall: '#9e97bf', buildingRoof: '#574385', buildingTrim: '#ded8f7',
      waterA: '#2d3b75', waterB: '#3f519c',
      accent: '#b794f4',
      floorDarkness: 0.36, townDarkness: 0.20, dungeonDarkness: 0.84,
      lanternTint: 'rgba(220, 200, 255, ',
      particleType: 'MOTE',
      particleColors: ['#b794f4', '#805ad5', '#e9d8fd']
    },
    5: {
      name: 'Kepulauan Awan',
      townName: 'Dermaga Angin',
      bg: '#142233',
      floorA: '#49637d', floorB: '#3f566e', floorSeam: 'rgba(24,38,54,0.28)',
      roadA: '#8da4ba', roadB: '#7d94ab',
      safeTile: '#3a7487', safeTrim: '#90cdf4',
      wallTop: '#7691ad', wallFront: '#516982', wallTrim: '#b8d4f2',
      buildingWall: '#d6e3f0', buildingRoof: '#356a9c', buildingTrim: '#f0f7ff',
      waterA: '#2a6f9c', waterB: '#3c8fc2',
      accent: '#63b3ed',
      floorDarkness: 0.18, townDarkness: 0.10, dungeonDarkness: 0.76,
      lanternTint: 'rgba(235, 246, 255, ',
      particleType: 'CLOUD',
      particleColors: ['rgba(255,255,255,0.45)', 'rgba(190,227,248,0.40)']
    },
    6: {
      name: 'Puncak Beku',
      townName: 'Perapian Utara',
      bg: '#0f1b29',
      floorA: '#4a6885', floorB: '#3f5a75', floorSeam: 'rgba(20,36,52,0.3)',
      roadA: '#7a93ab', roadB: '#6b8399',
      safeTile: '#34697d', safeTrim: '#bee3f8',
      wallTop: '#7b9ec2', wallFront: '#4f6e8f', wallTrim: '#cfe7fa',
      buildingWall: '#c2d4e3', buildingRoof: '#385675', buildingTrim: '#edf6fc',
      waterA: '#2b5d80', waterB: '#3e7da8',
      accent: '#90cdf4',
      floorDarkness: 0.28, townDarkness: 0.16, dungeonDarkness: 0.80,
      lanternTint: 'rgba(255, 232, 185, ',
      particleType: 'SNOW',
      particleColors: ['#ffffff', '#bee3f8', '#e2f1ff']
    },
    7: {
      name: 'Pabrik Roda Gigi',
      townName: 'Bengkel Tengah',
      bg: '#1c1512',
      floorA: '#473a34', floorB: '#3d322d', floorSeam: 'rgba(24,18,15,0.34)',
      roadA: '#6e5c50', roadB: '#615045',
      safeTile: '#3c5c52', safeTrim: '#f6ad55',
      wallTop: '#735d52', wallFront: '#52423a', wallTrim: '#d49557',
      buildingWall: '#9c8676', buildingRoof: '#75412b', buildingTrim: '#e0b98d',
      waterA: '#543c2c', waterB: '#6b4d38',
      accent: '#f6ad55',
      floorDarkness: 0.34, townDarkness: 0.20, dungeonDarkness: 0.82,
      lanternTint: 'rgba(255, 198, 120, ',
      particleType: 'SPARK',
      particleColors: ['#ff9e44', '#ffd166', '#ff595e']
    },
    8: {
      name: 'Lorong Gema',
      townName: 'Stasiun Gema',
      bg: '#120e1a',
      floorA: '#332945', floorB: '#2b223b', floorSeam: 'rgba(18,12,28,0.36)',
      roadA: '#54466b', roadB: '#483b5c',
      safeTile: '#314e66', safeTrim: '#e078b4',
      wallTop: '#56476e', wallFront: '#392e4d', wallTrim: '#9c7ecc',
      buildingWall: '#8f80a8', buildingRoof: '#5c2d5c', buildingTrim: '#d8c4f0',
      waterA: '#2a224d', waterB: '#3d316e',
      accent: '#d53f8c',
      floorDarkness: 0.40, townDarkness: 0.22, dungeonDarkness: 0.86,
      lanternTint: 'rgba(225, 190, 255, ',
      particleType: 'ASH',
      particleColors: ['#a092b8', '#d53f8c', '#cbd5e0']
    },
    9: {
      name: 'Cakrawala Sunyi',
      townName: 'Menara Senja',
      bg: '#1a1216',
      floorA: '#4a3841', floorB: '#3f2f37', floorSeam: 'rgba(24,16,20,0.32)',
      roadA: '#785d68', roadB: '#69505b',
      safeTile: '#445a69', safeTrim: '#feb2b2',
      wallTop: '#755a68', wallFront: '#54404a', wallTrim: '#e07989',
      buildingWall: '#b89ba6', buildingRoof: '#803444', buildingTrim: '#f2d5de',
      waterA: '#4d2b3c', waterB: '#693b52',
      accent: '#fc8181',
      floorDarkness: 0.34, townDarkness: 0.18, dungeonDarkness: 0.84,
      lanternTint: 'rgba(255, 204, 180, ',
      particleType: 'PETAL',
      particleColors: ['#fc8181', '#feb2b2', '#e53e3e']
    },
    10: {
      name: 'Takhta Aeterna',
      townName: 'Serambi Bintang',
      bg: '#101220',
      floorA: '#444661', floorB: '#393b52', floorSeam: 'rgba(18,20,38,0.34)',
      roadA: '#7a7da3', roadB: '#6c6f94',
      safeTile: '#40627d', safeTrim: '#faf089',
      wallTop: '#8487ab', wallFront: '#595c7a', wallTrim: '#f6e05e',
      buildingWall: '#d9dcf0', buildingRoof: '#4e5285', buildingTrim: '#fff5b8',
      waterA: '#29356b', waterB: '#3b4d96',
      accent: '#faf089',
      floorDarkness: 0.28, townDarkness: 0.14, dungeonDarkness: 0.78,
      lanternTint: 'rgba(255, 246, 188, ',
      particleType: 'STAR',
      particleColors: ['#faf089', '#ffffff', '#90cdf4']
    }
  };

  // Data cadangan di bawah ini hanya dipakai jika window.AeternaData tidak ada (mode uji mandiri).
  // Pengecualian: warna (color) arketipe dipakai untuk gambar prosedural (visual saja).
  const FALLBACK_ARCHETYPES = [
    { id: 'arch_beast', name: 'Serigala Predator', zones: [1, 3, 6, 9], color: '#c47a47' },
    { id: 'arch_skirmisher', name: 'Penjarah Menara', zones: [1, 2, 5], color: '#6ca859' },
    { id: 'arch_ooze', name: 'Lendir Rawa', zones: [1, 2, 4], color: '#45c7a8' },
    { id: 'arch_armored', name: 'Penjaga Berzirah', zones: [1, 3, 6, 7], color: '#8f9fb3' },
    { id: 'arch_insect', name: 'Kalajengking Menara', zones: [2, 3, 5], color: '#b89442' },
    { id: 'arch_undead', name: 'Penjaga Makam', zones: [2, 4, 8], color: '#a89fc2' },
    { id: 'arch_avian', name: 'Harpy Langit', zones: [3, 5, 9], color: '#6ba8d9' },
    { id: 'arch_brute', name: 'Raksasa Batu', zones: [3, 6, 9], color: '#8c725e' },
    { id: 'arch_mech', name: 'Automaton', zones: [4, 7, 10], color: '#d4944c' },
    { id: 'arch_phantom', name: 'Bayangan Rekaman', zones: [4, 8, 10], color: '#9c6ade' },
    { id: 'arch_pk', name: 'Crimson Chime', zones: [2, 5, 7, 8], color: '#d94c5c' },
    { id: 'arch_colossus', name: 'Wyvern Menara', zones: [5, 6, 9, 10], color: '#c95b42' }
  ];

  const FALLBACK_LABYRINTH_BOSSES = {
    1: { id: 'boss_l10', name: 'Alpha Padang', arch: 'arch_beast' },
    2: { id: 'boss_l20', name: 'Ratu Rawa', arch: 'arch_ooze' },
    3: { id: 'boss_l30', name: 'Penjaga Reruntuhan', arch: 'arch_armored' },
    4: { id: 'boss_l40', name: 'Arsitek Terbalik', arch: 'arch_phantom' },
    5: { id: 'boss_l50', name: 'Leviathan Langit', arch: 'arch_colossus' },
    6: { id: 'boss_l60', name: 'Raja Beku', arch: 'arch_brute' },
    7: { id: 'boss_l70', name: 'Mesin Pembelajar', arch: 'arch_mech' },
    8: { id: 'boss_l80', name: 'Rekaman Kagerou', arch: 'arch_phantom' },
    9: { id: 'boss_l90', name: 'Penjaga Sunyi', arch: 'arch_colossus' },
    10: { id: 'boss_l100', name: 'Penguasa Tower', arch: 'arch_colossus' }
  };

  const FALLBACK_L5_BOSSES = {
    1: { id: 'eboss_l5', name: 'Raja Serigala Lembah', arch: 'arch_beast' },
    2: { id: 'eboss_l15', name: 'Penjaga Sumur Lumpur', arch: 'arch_ooze' },
    3: { id: 'eboss_l25', name: 'Kalajengking Pasir Purba', arch: 'arch_insect' },
    4: { id: 'eboss_l35', name: 'Ksatria Jam Terbalik', arch: 'arch_armored' },
    5: { id: 'eboss_l45', name: 'Ratu Harpy Awan', arch: 'arch_avian' },
    6: { id: 'eboss_l55', name: 'Yeti Puncak Beku', arch: 'arch_brute' },
    7: { id: 'eboss_l65', name: 'Golem Inti Roda Gigi', arch: 'arch_mech' },
    8: { id: 'eboss_l75', name: 'Bayangan Regu Pertama', arch: 'arch_phantom' },
    9: { id: 'eboss_l85', name: 'Wyvern Cakrawala', arch: 'arch_colossus' }
  };

  const CHAR_PALETTES = {
    sora: { cloak: '#1d2436', trim: '#cbd5e1', hair: '#12151f', skin: '#f2d2b6', weapon: '#94a3b8', accent: '#38bdf8' },
    shiori: { cloak: '#1e4e5f', trim: '#6ee7b7', hair: '#2b2438', skin: '#f5d6c1', weapon: '#cbd5e1', accent: '#34d399' },
    toma: { cloak: '#7f232b', trim: '#f6ad55', hair: '#4a2e1b', skin: '#ecc29f', weapon: '#a0aec0', accent: '#f56565' },
    nata: { cloak: '#744210', trim: '#fbd38d', hair: '#3b2414', skin: '#e8bc96', weapon: '#d69e2e', accent: '#ed8936' },
    kensei: { cloak: '#1e3a5f', trim: '#e2e8f0', hair: '#1a202c', skin: '#f0cdb2', weapon: '#e2e8f0', accent: '#63b3ed' },
    aoi: { cloak: '#22543d', trim: '#9ae6b4', hair: '#1d352e', skin: '#f6d8c3', weapon: '#a7f3d0', accent: '#48bb78' },
    kite: { cloak: '#44337a', trim: '#d6bcfa', hair: '#2d3748', skin: '#f0ccb0', weapon: '#b794f4', accent: '#9f7aea' },
    bento: { cloak: '#6b4628', trim: '#ecc94b', hair: '#3d2817', skin: '#e5b892', weapon: '#cbd5e0', accent: '#ecc94b' },
    akane: { cloak: '#702459', trim: '#fbb6ce', hair: '#63171b', skin: '#f4d3bc', weapon: '#f6ad55', accent: '#ed64a6' },
    npc_villager: { cloak: '#4a6b4e', trim: '#d9caa3', hair: '#593e2b', skin: '#f0cba8', weapon: null, accent: '#86efac' },
    npc_merchant: { cloak: '#6b3e26', trim: '#facc15', hair: '#3b2618', skin: '#ecc29c', weapon: null, accent: '#fbbf24' },
    npc_guard: { cloak: '#334155', trim: '#93c5fd', hair: '#1e293b', skin: '#e8bf9a', weapon: '#cbd5e1', accent: '#60a5fa' },
    npc_elder: { cloak: '#3b3763', trim: '#e2e8f0', hair: '#cbd5e1', skin: '#e8c4a6', weapon: '#b48a5a', accent: '#c084fc' }
  };

  // ==========================================================================
  // 2. FALLBACK STANDALONE AMAN & INTEGRASI TOMBOL TES (P0 Bab 5.2)
  // ==========================================================================
  let _dummySistem = null;
  let _devToolsInjected = false;

  function createDummySistem() {
    return {
      _isDummy: true,
      state: {
        meta: { version: '3.1', mode: 'STANDARD', autoTiming: false },
        world: {
          day: 1, zone: 1, floor: 1, highestFloor: 1, locationType: 'FLOOR',
          population: 10000, coins: 250, stress: 0, activeArc: 'arc1',
          activeParty: ['sora', 'shiori', 'toma'],
          unlockedMiniDungeons: ['md_z1_f2'],
          clearedDungeons: []
        },
        roster: {
          sora: {
            id: 'sora', name: 'Soranotaka', alive: true, recruited: true,
            lv: 3, exp: 0, hp: 140, maxHp: 140, fp: 8, maxFp: 8,
            stats: { might: 6, agi: 6, end: 5, ins: 8, res: 5 }
          },
          shiori: { id: 'shiori', name: 'Shiori', alive: true, recruited: true, hp: 110, maxHp: 110, fp: 8, maxFp: 8 },
          toma: { id: 'toma', name: 'Toma', alive: true, recruited: true, hp: 130, maxHp: 130, fp: 8, maxFp: 8 }
        },
        inventory: {
          pouch: { potion: 4, high_potion: 0, antidote: 2, bandage: 2, smoke_bomb: 1 },
          bag: { potion: 6, high_potion: 0, antidote: 2, bandage: 2, smoke_bomb: 1 },
          materials: { mat_z1_u: 2, mat_z1_e: 0, mat_z1_l: 0 },
          gearBag: [],
          unappraised: []
        },
        quests: { active: [], completed: [] },
        flags: {}
      },
      getDerivedStats: function (charId) {
        const ch = (this.state.roster && this.state.roster[charId]) || this.state.roster.sora;
        const ins = (ch && ch.stats && ch.stats.ins) ? ch.stats.ins : 6;
        return {
          maxHp: (ch && ch.maxHp) || 120,
          maxFp: (ch && ch.maxFp) || 8,
          atk: 26, def: 15, spd: 105, crit: 10, eva: 8, res: 5,
          lanternRadius: 135 + ins * 9,
          pouchPotMax: 6, pouchMedMax: 4
        };
      },
      save: function () {},
      autoRefillPouch: function () { return true; },
      hasFlag: function (k) { return Boolean(this.state.flags[k]); },
      setFlag: function (k, v) { this.state.flags[k] = v; },
      enterZone: function (z) { this.state.world.zone = z; },
      reachFloor: function (f) {
        if (f > (this.state.world.highestFloor || 1)) this.state.world.highestFloor = f;
        return { ok: true };
      }
    };
  }

  // Dummy HANYA untuk uji mandiri tanpa sistem.js (P0 Bab 5.2), tidak pernah menyimpan.
  // Bila sistem.js dimuat, Sistem asli selalu dipakai: state null = tidak ada permainan (roaming tidak dimulai).
  function getSistem() {
    if (global.Sistem) return global.Sistem;
    if (!_dummySistem) _dummySistem = createDummySistem();
    return _dummySistem;
  }

  // Panggil fungsi penulis milik Sistem bila ada (dummy uji mandiri tidak punya: tidak menulis apa pun).
  function callSistem(name) {
    const sistem = getSistem();
    if (!sistem.state || typeof sistem[name] !== 'function') return null;
    return sistem[name].apply(sistem, Array.prototype.slice.call(arguments, 1));
  }

  // ID peta untuk markObjectUsed & posisi: "<mapType>:<floor>:<customMapId|->". Kota/desa memakai
  // ID peta resmi sebagai customMapId (mis. "TOWN:1:town_z1", "VILLAGE:6:village_6").
  function getMapKey() {
    return state.mapType + ':' + state.floor + ':' + (state.customMapId || '-');
  }

  // Peta aman (PE-5a): kota (TOWN) dan desa (VILLAGE). Tanpa monster, Danger, peti, material, jebakan.
  function isSafeMapType(mapType) {
    return mapType === 'TOWN' || mapType === 'VILLAGE';
  }

  // Info peta kota/desa { mapId, mapType, zone, floor, name, hasWarp } dari ID resmi atau nomor lantai.
  // Sumber tunggal: Sistem.getSafeMapInfo. Tafsir lokal di bawah HANYA untuk uji mandiri tanpa sistem.js.
  function getSafeMapInfo(ref) {
    const sistem = getSistem();
    if (typeof sistem.getSafeMapInfo === 'function') return sistem.getSafeMapInfo(ref);
    const s = String(ref === undefined || ref === null ? '' : ref);
    let m = /^town_z(\d+)$/.exec(s);
    let floor = null;
    let mapType = null;
    if (m) { mapType = 'TOWN'; floor = (Number(m[1]) - 1) * 10 + 1; }
    else if ((m = /^village_(\d+)$/.exec(s))) { mapType = 'VILLAGE'; floor = Number(m[1]); }
    if (!mapType || !(floor >= 1 && floor <= 100) || floor % 10 === 0 || floor % 10 === 5) return null;
    if (mapType === 'VILLAGE' && floor % 10 === 1) return null;
    const zone = Math.ceil(floor / 10);
    return {
      mapId: mapType === 'TOWN' ? 'town_z' + zone : 'village_' + floor,
      mapType: mapType, zone: zone, floor: floor,
      name: mapType === 'TOWN' ? getTownName(zone) : 'Desa Lantai ' + floor,
      hasWarp: floor % 5 === 1
    };
  }

  // Peta kota/desa yang dituju cfg Roaming.start: ID resmi (cfg.mapId / cfg.customMapId), atau
  // TOWN/VILLAGE tanpa ID (save lama "TOWN:1:-", tombol uji lama) = kota zona / desa lantai itu.
  // null = bukan peta aman (lantai, dungeon).
  function resolveSafeMap(cfg, floor, zone) {
    const ref = cfg.mapId || cfg.customMapId || null;
    if (ref && (!cfg.mapType || isSafeMapType(cfg.mapType))) {
      const byId = getSafeMapInfo(ref);
      if (byId) return byId;
    }
    if (!isSafeMapType(cfg.mapType)) return null;
    if (cfg.mapType === 'VILLAGE') {
      const v = getSafeMapInfo('village_' + floor);
      if (v && v.mapType === 'VILLAGE') return v;
    }
    return getSafeMapInfo('town_z' + zone);
  }

  // Posisi pemain saat ini (P0 v3.6 Bab 2.4): { mapType, floor, zone, mapId, col, row, dir }.
  function currentPosition() {
    return {
      mapType: state.mapType,
      floor: state.floor,
      zone: state.zone,
      mapId: getMapKey(),
      col: Math.floor(state.player.x / TILE_W),
      row: Math.floor(state.player.y / TILE_H),
      dir: state.player.dir || 'DOWN'
    };
  }

  // Catat posisi ke Sistem (satu-satunya penulis world.position) lalu simpan.
  function recordPosition() {
    if (callSistem('setPlayerPosition', currentPosition()) === null) return;
    callSistem('save');
  }

  // Titik muncul: spawn { col, row, dir? } atau nama titik di map.spawns. Sel yang tidak bisa
  // dilewati (peta berubah) jatuh ke spawns.default tanpa error.
  function resolveSpawnTile(map, spawn) {
    const def = map.spawns.default;
    let pt = null;
    if (typeof spawn === 'string' && map.spawns[spawn]) pt = map.spawns[spawn];
    else if (spawn && typeof spawn === 'object') pt = { c: Math.floor(Number(spawn.col)), r: Math.floor(Number(spawn.row)), dir: spawn.dir };
    if (!pt || !Number.isFinite(pt.c) || !Number.isFinite(pt.r) || !isWalkableTile(pt.c, pt.r)) {
      return { c: def.c, r: def.r, dir: 'UP' };
    }
    const d = String(pt.dir || (spawn && spawn.dir) || 'UP').toUpperCase();
    return { c: pt.c, r: pt.r, dir: ['UP', 'DOWN', 'LEFT', 'RIGHT'].indexOf(d) !== -1 ? d : 'UP' };
  }

  // Party dungeon (Bab 9.1): masuk Dungeon L5 / Labirin memilih party lewat UI.pickParty.
  // Peta lain (kota, lantai, mini dungeon): Sora solo, langsung masuk.
  function isPartyDungeonMap(mapType) {
    return mapType === 'DUNGEON_L5' || mapType === 'LABYRINTH';
  }

  function startWithDungeonParty(cfg) {
    const sistem = getSistem();
    const w = sistem.state && sistem.state.world;
    if (!isPartyDungeonMap(cfg.mapType) || !w || w.partyContext === 'DUNGEON' ||
        !global.UI || typeof global.UI.pickParty !== 'function') {
      Roaming.start(cfg);
      return;
    }
    Roaming.pause();
    global.UI.pickParty({ context: 'DUNGEON', mapType: cfg.mapType, floor: cfg.floor }, function (res) {
      if (res && res.ok) Roaming.start(cfg);
      else resumeIfVisible(); // batal: tetap di peta sekarang
    });
  }

  // Objek yang sudah terpakai di save (Sistem.isObjectUsed) langsung tampil terpakai saat peta dibangun ulang.
  function applyUsedObjectMarks() {
    const sistem = getSistem();
    if (!sistem.state || typeof sistem.isObjectUsed !== 'function') return;
    const mapId = getMapKey();
    state.objects.forEach(function (o) {
      if (!sistem.isObjectUsed(mapId, o.id)) return;
      if (o.type === 'CHEST') o.opened = true;
      else if (o.type === 'MATERIAL') o.gathered = true;
      else if (o.type === 'TRAP') o.disarmed = true;
    });
  }

  function uiToast(msg, type) {
    if (global.UI && typeof global.UI.toast === 'function') {
      global.UI.toast(msg, type || 'info');
      return;
    }
    let host = document.getElementById('roaming-fallback-toast');
    if (!host) {
      host = document.createElement('div');
      host.id = 'roaming-fallback-toast';
      Object.assign(host.style, {
        position: 'fixed', top: '14px', left: '50%', transform: 'translateX(-50%)',
        zIndex: '9999', padding: '8px 14px', borderRadius: '8px',
        fontFamily: 'system-ui, sans-serif', fontSize: '13px', fontWeight: '600',
        color: '#f8fafc', background: 'rgba(15,23,42,0.92)',
        border: '1px solid rgba(148,163,184,0.35)', boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
        pointerEvents: 'none', transition: 'opacity 0.25s ease', maxWidth: '88vw', textAlign: 'center'
      });
      document.body.appendChild(host);
    }
    const colors = { info: '#38bdf8', success: '#4ade80', warn: '#facc15', danger: '#f87171' };
    host.style.borderColor = colors[type] || colors.info;
    host.textContent = msg;
    host.style.opacity = '1';
    clearTimeout(host._t);
    host._t = setTimeout(function () { host.style.opacity = '0'; }, 2500);
  }

  function uiUpdateHUD() {
    if (global.UI && typeof global.UI.updateHUD === 'function') {
      try { global.UI.updateHUD(); } catch (_) {}
    }
  }

  function playSFX(id) {
    if (global.AudioFX && typeof global.AudioFX.playSFX === 'function') {
      try { global.AudioFX.playSFX(id); } catch (_) {}
    }
  }

  function playBGM(track) {
    if (global.AudioFX && typeof global.AudioFX.playBGM === 'function') {
      try { global.AudioFX.playBGM(track); } catch (_) {}
    }
  }

  function startBattleWithFallback(encounter, onFinish) {
    if (global.Tempur && typeof global.Tempur.start === 'function') {
      if (global.UI && typeof global.UI.switchScreen === 'function') {
        global.UI.switchScreen('BATTLE');
      }
      // Hasil sudah diterapkan oleh Tempur lewat Sistem.applyBattleResult (K2); di sini hanya diteruskan.
      global.Tempur.start(encounter, function (result, applied) {
        if (global.UI && typeof global.UI.switchScreen === 'function') {
          if (!result || result.outcome !== 'DEFEAT') {
            global.UI.switchScreen('ROAMING');
          }
        }
        onFinish(result || { outcome: 'WIN', expTotal: 0, coinsTotal: 0, drops: [] }, applied || null);
      });
      return;
    }

    const names = (encounter.enemies || []).map(function (e) {
      return e.customName || e.bossId || e.archetypeId;
    }).join(', ');

    const overlay = document.createElement('div');
    Object.assign(overlay.style, {
      position: 'fixed', inset: '0', zIndex: '9998',
      background: 'rgba(8, 12, 22, 0.88)', display: 'flex',
      alignItems: 'center', justifyContent: 'center', padding: '16px',
      fontFamily: 'system-ui, sans-serif', color: '#e2e8f0'
    });
    const box = document.createElement('div');
    Object.assign(box.style, {
      background: '#1e293b', border: '1px solid #475569', borderRadius: '12px',
      padding: '18px', maxWidth: '340px', width: '100%', textAlign: 'center',
      boxShadow: '0 12px 30px rgba(0,0,0,0.65)'
    });
    const z = state.zone || 1;
    box.innerHTML =
      '<div style="font-size:11px;color:#facc15;letter-spacing:1px;margin-bottom:4px;">[STANDALONE BATTLE SIM]</div>' +
      '<div style="font-size:16px;font-weight:700;margin-bottom:8px;">' + (encounter.isBoss ? 'BOSS ENCOUNTER!' : 'MUSUH MENGHADANG!') + '</div>' +
      '<div style="font-size:13px;color:#cbd5e1;margin-bottom:14px;">' + names + '</div>' +
      '<div style="display:flex;gap:8px;justify-content:center;">' +
        '<button id="_sim_win" style="flex:1;padding:10px;border:none;border-radius:8px;background:#22c55e;color:#052e16;font-weight:700;cursor:pointer;">Menang</button>' +
        (encounter.canFlee ? '<button id="_sim_flee" style="flex:1;padding:10px;border:none;border-radius:8px;background:#eab308;color:#422006;font-weight:700;cursor:pointer;">Kabur</button>' : '') +
      '</div>';
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    const bossObj = (encounter.enemies || []).find(function (e) { return Boolean(e.bossId); });
    box.querySelector('#_sim_win').onclick = function () {
      overlay.remove();
      onFinish({
        outcome: 'WIN',
        expTotal: (encounter.isBoss ? 300 : 80) * z,
        coinsTotal: (encounter.isBoss ? 180 : 60) * z,
        drops: [{ type: 'material', id: 'mat_z' + z + '_u', qty: 1 }],
        bossClearedId: bossObj ? bossObj.bossId : undefined
      });
    };
    const btnFlee = box.querySelector('#_sim_flee');
    if (btnFlee) {
      btnFlee.onclick = function () {
        overlay.remove();
        onFinish({ outcome: 'FLEE', expTotal: 0, coinsTotal: 0, drops: [] });
      };
    }
  }

  // Pemicu cerita (P0 Bab 3.3 & 4.3, K3): Roaming hanya mengirim event ke Cerita.trigger.
  // Roaming dijeda selama adegan; `done` dipanggil sekali dengan info { played } lalu alur lanjut.
  function sendStoryEvent(event, done) {
    const finish = typeof done === 'function' ? done : function () {};
    if (!global.Cerita || typeof global.Cerita.trigger !== 'function') {
      finish({ played: false });
      return;
    }
    let called = false;
    try {
      global.Cerita.trigger(event, function (info) {
        if (called) return;
        called = true;
        finish(info || { played: false });
      });
    } catch (err) {
      console.error('[Roaming] Cerita.trigger gagal:', err);
      if (!called) {
        called = true;
        finish({ played: false });
      }
    }
  }

  // Lanjutkan loop roaming hanya bila layar ROAMING memang sedang tampil.
  function resumeIfVisible() {
    if (!state.active) return;
    if (global.UI && typeof global.UI.getScreen === 'function' && global.UI.getScreen() !== 'ROAMING') return;
    Roaming.resume();
  }

  // NPC: TALK_NPC; tanpa adegan yang cocok, tampilkan fallbackText milik roaming (P0 Bab 4.3 poin 4).
  function talkToNpc(obj) {
    Roaming.pause();
    sendStoryEvent({ type: 'TALK_NPC', npcId: obj.id, floor: state.floor, mapType: state.mapType }, function (info) {
      resumeIfVisible();
      if (!info || !info.played) {
        uiToast((obj.name ? obj.name + ': ' : '') + (obj.fallbackText || '...'), 'info');
      }
    });
  }

  // Panel UI dari objek peta (Pasar, Tempa, Quest): UI.openPanel yang sudah ada. Roaming dijeda selama
  // modal terbuka dan dilanjutkan saat modal ditutup. Tanpa ui.js (uji mandiri): hanya toast.
  function openUiPanel(panelName, tabName, label) {
    const UI = global.UI;
    if (!UI || typeof UI.openPanel !== 'function') {
      uiToast((label || panelName) + ' (mode standalone)', 'info');
      return;
    }
    const modalRoot = document.getElementById('modal-root');
    Roaming.pause();
    UI.openPanel(panelName, tabName);
    if (!modalRoot || modalRoot.hidden) {
      resumeIfVisible(); // panel tidak terbuka: kembali bergerak
      return;
    }
    if (typeof MutationObserver === 'function') {
      const obs = new MutationObserver(function () {
        if (modalRoot.hidden) {
          obs.disconnect();
          resumeIfVisible();
        }
      });
      obs.observe(modalRoot, { attributes: true, attributeFilter: ['hidden'] });
    }
  }

  // Panel UI dikenal (PE-5b: "warp" dan "inn")? Tanpa ui.js (uji mandiri) = false.
  function isUiPanelAvailable(name) {
    const UI = global.UI;
    if (!UI || typeof UI.openPanel !== 'function') return false;
    if (typeof UI.hasPanel === 'function') return Boolean(UI.hasPanel(name));
    return Boolean(document.getElementById('panel-' + name));
  }

  function isWarpPanelAvailable() {
    return isUiPanelAvailable('warp');
  }

  // Titik warp (hanya di kota/desa): sentuhan pertama mendaftarkan warp lewat Sistem.unlockWarp
  // (aman dipanggil berulang), lalu membuka panel "warp" bila sudah ada.
  function useWarpPoint(obj) {
    const res = callSistem('unlockWarp', obj.warpFloor);
    if (res && res.ok && res.added) {
      addFloatingText(obj.c, obj.r, 'Warp terbuka!', '#a5f3fc');
      uiToast(res.message, 'success');
    } else if (res && !res.ok) {
      uiToast(res.message || 'Warp gagal.', 'warn');
      return;
    }
    if (!isWarpPanelAvailable()) {
      uiToast('Panel warp belum tersedia', 'info');
      return;
    }
    openUiPanel('warp', null, 'Warp');
  }

  // Penginapan (P0 Bab 9.2, PE-5b): buka kotak konfirmasi UI (panel "inn": biaya dari Sistem, tombol
  // Menginap/Batal; Menginap = Sistem.restAtTown). Tanpa panel itu (uji mandiri): langsung restAtTown.
  // Harga & syarat sepenuhnya milik Sistem.
  function useInn(obj) {
    if (isUiPanelAvailable('inn')) {
      openUiPanel('inn', null, 'Penginapan');
      return;
    }
    const res = callSistem('restAtTown');
    if (!res) {
      uiToast('Penginapan (mode standalone)', 'info');
      return;
    }
    if (res.ok) addFloatingText(obj.c, obj.r, 'HP & FP pulih!', '#4ade80');
    uiToast(res.message || (res.ok ? 'Beristirahat di penginapan.' : 'Tidak bisa menginap.'), res.ok ? 'success' : 'warn');
    uiUpdateHUD();
  }

  function injectDevTools() {
    if (_devToolsInjected) return;
    _devToolsInjected = true;

    const devPanel = document.getElementById('dev-panel');
    const devToggle = document.getElementById('dev-toggle');

    // Jika index.html punya #dev-panel, tambahkan tombol uji Roaming 2.5D tanpa menimpa isi modul lain
    if (devPanel) {
      let group = devPanel.querySelector('#dev-roaming-group');
      if (!group) {
        group = document.createElement('div');
        group.id = 'dev-roaming-group';
        Object.assign(group.style, {
          display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px',
          paddingTop: '6px', borderTop: '1px solid rgba(148,163,184,0.28)'
        });

        const tests = [
          { label: 'TOWN', run: function () { launchTestMap('TOWN', 1, 1); } },
          { label: 'FLOOR 48', run: function () { launchTestMap('FLOOR', state.floor || 1, state.zone || 1); } },
          { label: 'DUNGEON 38', run: function () { launchTestMap('DUNGEON_L5', 5, state.zone || 1); } },
          { label: 'LABYRINTH', run: function () { launchTestMap('LABYRINTH', 10, state.zone || 1); } },
          { label: 'Z+1', run: function () {
            const nz = (state.zone % 10) + 1;
            launchTestMap(state.mapType === 'TOWN' ? 'TOWN' : 'FLOOR', (nz - 1) * 10 + 1, nz);
          }},
          { label: 'Battle', run: function () {
            if (state.active && !state.paused) triggerRandomEncounter();
          }}
        ];

        tests.forEach(function (t) {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = t.label;
          Object.assign(b.style, {
            padding: '4px 7px', fontSize: '11px', fontWeight: '700',
            borderRadius: '5px', border: '1px solid #475569',
            background: '#0f172a', color: '#7dd3fc', cursor: 'pointer'
          });
          b.addEventListener('click', function () {
            t.run();
            if (!global.UI) devPanel.hidden = true;
          });
          group.appendChild(b);
        });
        devPanel.appendChild(group);
      }

      // Bind #dev-toggle hanya jika window.UI belum ada (mode standalone) agar tidak double-toggle
      if (devToggle && !global.UI && !devToggle.dataset.roamingBound) {
        devToggle.dataset.roamingBound = '1';
        devToggle.addEventListener('click', function () {
          if (global.UI) return; // ui.js dimuat belakangan dan sudah memegang tombol TES
          devPanel.hidden = !devPanel.hidden;
        });
      }
      return;
    }

    // Jika dijalankan benar-benar tanpa index.html, buat tombol TES melayang di pojok
    if (!global.Sistem || !global.Tempur) {
      const btn = document.createElement('button');
      btn.id = 'roaming-standalone-test-btn';
      btn.type = 'button';
      btn.textContent = 'TES: Skala';
      Object.assign(btn.style, {
        position: 'fixed', top: '8px', right: '8px', zIndex: '9990',
        padding: '5px 10px', fontSize: '11px', fontWeight: '700',
        borderRadius: '6px', border: '1px solid #64748b',
        background: 'rgba(15, 23, 42, 0.85)', color: '#38bdf8', cursor: 'pointer'
      });
      const cycle = ['TOWN', 'FLOOR', 'MINI_DUNGEON', 'DUNGEON_L5', 'LABYRINTH'];
      btn.addEventListener('click', function () {
        const idx = (cycle.indexOf(state.mapType) + 1) % cycle.length;
        const nextType = cycle[idx];
        const f = nextType === 'DUNGEON_L5' ? 5 : (nextType === 'LABYRINTH' ? 10 : 1);
        launchTestMap(nextType, f, state.zone || 1);
      });
      document.body.appendChild(btn);
    }
  }

  // Gerbang fase bos (K4): adegan diputar lewat Cerita.trigger; resume tempur = done.
  function makeBossPhaseGate(bossId) {
    return function (phaseNum, resumeCb) {
      if (global.Cerita && typeof global.Cerita.trigger === 'function') {
        global.Cerita.trigger({ type: 'BOSS_PHASE', bossId: bossId, phase: phaseNum }, resumeCb);
      } else {
        resumeCb();
      }
    };
  }

  // Tombol uji panel TES (PE-5a): buka peta kota/desa resmi lewat Roaming.start(mapId + spawn).
  function openSafeMapForTest(mapId, label) {
    if (!global.Sistem || !global.Sistem.state) {
      uiToast('Mulai game baru atau muat save dulu.', 'warn');
      return;
    }
    const panel = document.getElementById('dev-panel');
    if (panel) panel.hidden = true;
    if (global.UI && typeof global.UI.switchScreen === 'function') global.UI.switchScreen('ROAMING');
    Roaming.start({ mapId: mapId, spawn: 'default' });
    uiToast('Tes: ' + label, 'info');
  }

  // Tombol uji panel TES (K4): langsung menghadapi Bos L10 lewat jalur encounter bos yang asli.
  function registerBossTestAction() {
    if (!global.UI || typeof global.UI.registerDevAction !== 'function') return;
    global.UI.registerDevAction('Buka Kota Firstbell', function () { openSafeMapForTest('town_z1', 'Kota Firstbell'); });
    global.UI.registerDevAction('Buka Desa L6', function () { openSafeMapForTest('village_6', 'Desa Lantai 6'); });
    global.UI.registerDevAction('Tes Bos L10', function () {
      if (!global.Sistem || !global.Sistem.state) {
        uiToast('Mulai game baru atau muat save dulu.', 'warn');
        return;
      }
      const panel = document.getElementById('dev-panel');
      if (panel) panel.hidden = true;
      launchTestMap('LABYRINTH', 10, 1);
      const boss = state.objects.find(function (o) { return o.type === 'BOSS' && !o.defeated; });
      if (!boss) {
        uiToast('Bos L10 sudah dikalahkan di save ini.', 'warn');
        return;
      }
      state.nearbyObj = boss;
      executeContextAction();
    });

    // Bos uji level rendah: salinan sementara Bos L10 di memori (gerbang fase sama: 50%),
    // gerbang fase dan Tempur.start sama dengan bos asli; tidak menulis state/save (encounter.devTest).
    global.UI.registerDevAction('Tes Bos Fase (level rendah)', function () {
      if (!global.Sistem || !global.Sistem.state || !global.Tempur || typeof global.Tempur.start !== 'function') {
        uiToast('Mulai game baru atau muat save dulu.', 'warn');
        return;
      }
      const panel = document.getElementById('dev-panel');
      if (panel) panel.hidden = true;
      const backTo = (typeof global.UI.getScreen === 'function' && global.UI.getScreen()) || 'TOWN';
      const testBossId = 'boss_uji_fase';
      const encounter = {
        isBoss: true,
        isRaid: false,
        isDungeon: true,
        canFlee: false,
        devTest: true,
        zone: 1,
        floor: 10,
        enemies: [{ bossId: testBossId, bossDefFrom: 'boss_l10', level: 1, customName: 'Alpha Padang (UJI)' }]
      };
      encounter.onPhaseGate = makeBossPhaseGate(testBossId);
      if (state.active) Roaming.pause();
      playBGM('boss');
      global.UI.switchScreen('BATTLE');
      global.Tempur.start(encounter, function (result) {
        uiToast('Tes bos fase selesai: ' + ((result && result.outcome) || '?') + ' (hasil tidak disimpan).', 'info');
        global.UI.switchScreen(backTo === 'BATTLE' || backTo === 'STORY' ? 'TOWN' : backTo);
      });
    });
  }

  function launchTestMap(mapType, floor, zone) {
    if (global.UI && typeof global.UI.switchScreen === 'function') {
      global.UI.switchScreen('ROAMING');
    } else {
      const sc = document.getElementById('screen-roaming');
      if (sc) {
        document.querySelectorAll('.screen.active').forEach(function (el) { el.classList.remove('active'); });
        sc.classList.add('active');
      }
    }
    Roaming.start({
      floor: floor,
      zone: zone,
      mapType: mapType,
      onExitTown: state.config.onExitTown
    });
    uiToast('Tes Peta: ' + mapType + ' (' + state.cols + 'x' + state.rows + ') Z' + zone + ' L' + floor, 'info');
  }

  // ==========================================================================
  // 3. PARSER ASET BAKU (SPRITE 4x5, MONSTER 4x4, TILESET 6x4 + HAPUS HITAM)
  // ==========================================================================
  const spriteCache = new Map();
  const tilesetCache = new Map();

  function getSpriteEntry(key, src) {
    if (spriteCache.has(key)) return spriteCache.get(key);
    const entry = { status: 'loading', img: null, cellW: 0, cellH: 0 };
    spriteCache.set(key, entry);

    const img = new Image();
    img.onload = function () {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        entry.status = 'ready';
        entry.img = img;
      } else {
        entry.status = 'fallback';
      }
    };
    img.onerror = function () {
      entry.status = 'fallback';
      entry.img = null;
    };
    img.src = src;
    return entry;
  }

  /**
   * Memuat assets/tilesets/zone<N>_tiles.png (grid 6x4) ke offscreen canvas
   * lalu mengubah piksel hitam (r<=18 && g<=18 && b<=18) pada baris indeks 2 & 3
   * menjadi transparan (alpha = 0) sesuai P0 Bab 5.1.
   */
  function getTilesetEntry(zone) {
    const z = clamp(zone || 1, 1, 10);
    const key = 'zone' + z;
    if (tilesetCache.has(key)) return tilesetCache.get(key);

    const entry = { status: 'loading', canvas: null, cellW: 0, cellH: 0 };
    tilesetCache.set(key, entry);

    const img = new Image();
    img.onload = function () {
      if (img.naturalWidth < TILESET_COLS || img.naturalHeight < TILESET_ROWS) {
        entry.status = 'fallback';
        return;
      }
      const off = document.createElement('canvas');
      off.width = img.naturalWidth;
      off.height = img.naturalHeight;
      const octx = off.getContext('2d', { willReadFrequently: true });
      octx.imageSmoothingEnabled = false;
      octx.drawImage(img, 0, 0);

      const cellW = img.naturalWidth / TILESET_COLS;
      const cellH = img.naturalHeight / TILESET_ROWS;
      const propStartY = Math.floor(cellH * 2); // Baris indeks 2 dan 3 (baris ke-3 & ke-4)
      const propHeight = off.height - propStartY;

      if (propHeight > 0) {
        try {
          const imgData = octx.getImageData(0, propStartY, off.width, propHeight);
          const data = imgData.data;
          for (let i = 0; i < data.length; i += 4) {
            if (data[i] <= BLACK_KEY_THRESHOLD &&
                data[i + 1] <= BLACK_KEY_THRESHOLD &&
                data[i + 2] <= BLACK_KEY_THRESHOLD) {
              data[i + 3] = 0;
            }
          }
          octx.putImageData(imgData, 0, propStartY);
        } catch (_) {
          // Abaikan gracefully bila dibuka lewat protokol file:// tanpa CORS
        }
      }

      entry.canvas = off;
      entry.cellW = cellW;
      entry.cellH = cellH;
      entry.status = 'ready';
    };
    img.onerror = function () {
      entry.status = 'fallback';
      entry.canvas = null;
    };
    img.src = 'assets/tilesets/zone' + z + '_tiles.png';
    return entry;
  }

  function drawTilesetCell(ctx, tsEntry, col, row, dx, dy, dw, dh) {
    if (!tsEntry || tsEntry.status !== 'ready' || !tsEntry.canvas) return false;
    const sx = Math.floor(col * tsEntry.cellW);
    const sy = Math.floor(row * tsEntry.cellH);
    const sw = Math.floor(tsEntry.cellW);
    const sh = Math.floor(tsEntry.cellH);
    ctx.drawImage(tsEntry.canvas, sx, sy, sw, sh, Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
    return true;
  }

  // ==========================================================================
  // 4. UTILITAS PRNG DETERMINISTIK & DATA MONSTER ZONA
  // ==========================================================================
  function createRNG(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function getTheme(zone) {
    return ZONE_THEMES[clamp(zone || 1, 1, 10)] || ZONE_THEMES[1];
  }

  function isDungeonScale(mapType) {
    return mapType === 'MINI_DUNGEON' || mapType === 'DUNGEON_L5' || mapType === 'LABYRINTH';
  }

  // --------------------------------------------------------------------------
  // Pencarian data resmi (window.AeternaData). Jika AeternaData ada, data
  // cadangan modul ini tidak dipakai sama sekali (tidak dicampur), termasuk
  // saat satu entri tidak ketemu: entri yang hilang dilaporkan di konsol.
  // --------------------------------------------------------------------------
  const FALLBACK_ENCOUNTER_WEIGHTS = [
    { id: 'LIGHT', weight: 0.45, composition: ['MOB', 'MOB'] },
    { id: 'MIXED', weight: 0.35, composition: ['MOB', 'MOB', 'MOB_ALT'] },
    { id: 'HEAVY', weight: 0.20, composition: ['ELITE', 'MOB'] }
  ];

  const missingReported = {};
  function reportMissingData(kind, id) {
    const key = kind + ':' + id;
    if (missingReported[key]) return;
    missingReported[key] = true;
    if (global.console) console.warn('[Roaming] ' + kind + " '" + id + "' tidak ada di AeternaData. Data cadangan tidak dipakai.");
  }

  function getZoneArchetypes(zone) {
    const z = clamp(zone || 1, 1, 10);
    const D = global.AeternaData;

    if (D) {
      const table = D.MONSTER_ARCHETYPES || {};
      const pool = Object.keys(table).map(function (k) { return table[k]; })
        .filter(function (m) { return m && Array.isArray(m.zones) && m.zones.indexOf(z) >= 0; });
      if (pool.length) return pool;
      reportMissingData('Arketipe Zona', String(z));
      // Konvensi AeternaData.helpers.getZoneArchetypes: zona kosong memakai arch_beast resmi.
      return table.arch_beast ? [table.arch_beast] : [{ id: 'arch_beast', name: 'arch_beast' }];
    }

    let pool = FALLBACK_ARCHETYPES.filter(function (m) { return m.zones.includes(z); });
    if (pool.length === 0) pool = FALLBACK_ARCHETYPES.slice(0, 4);
    return pool;
  }

  function getLabyrinthBoss(zone) {
    const z = clamp(zone || 1, 1, 10);
    const bId = 'boss_l' + (z * 10);
    const D = global.AeternaData;
    if (D) {
      const table = D.LABYRINTH_BOSSES || {};
      const b = table[bId] || Object.keys(table).map(function (k) { return table[k]; })
        .find(function (x) { return x && x.zone === z; });
      if (b) return { id: b.id || bId, name: b.name || bId, arch: b.archetypeId || 'arch_beast' };
      reportMissingData('Bos Labirin', bId);
      return { id: bId, name: bId, arch: 'arch_beast' };
    }
    return FALLBACK_LABYRINTH_BOSSES[z] || { id: 'boss_l10', name: 'Alpha Padang', arch: 'arch_beast' };
  }

  // Extra Boss dungeon L5/L15/.../L85 (kunci resmi eboss_l5 ... eboss_l85).
  function getL5Boss(zone) {
    const z = clamp(zone || 1, 1, 9);
    const bId = 'eboss_l' + (z * 10 - 5);
    const D = global.AeternaData;
    if (D) {
      const table = D.EXTRA_BOSSES || {};
      const b = table[bId] || Object.keys(table).map(function (k) { return table[k]; })
        .find(function (x) { return x && x.zone === z; });
      if (b) return { id: b.id || bId, name: b.name || bId, arch: b.archetypeId || 'arch_beast' };
      reportMissingData('Extra Boss', bId);
      return { id: bId, name: bId, arch: 'arch_beast' };
    }
    return FALLBACK_L5_BOSSES[z] || FALLBACK_L5_BOSSES[1];
  }

  // Mini dungeon resmi di lantai tertentu (MINI_DUNGEONS: md_z1_1, md_z1_2, ...). null jika tidak ada.
  function findMiniDungeonOnFloor(zone, floor) {
    const D = global.AeternaData;
    if (!D) return null;
    const table = D.MINI_DUNGEONS || {};
    const keys = Object.keys(table);
    for (let i = 0; i < keys.length; i++) {
      const md = table[keys[i]];
      if (md && md.zone === zone && md.floor === floor) return md;
    }
    return null;
  }

  // Mini dungeon resmi untuk peta MINI_DUNGEON: berdasarkan ID, lalu lantai, lalu mini dungeon pertama di zona.
  function getMiniDungeon(zone, floor, mdId) {
    const D = global.AeternaData;
    if (!D) return null;
    const table = D.MINI_DUNGEONS || {};
    if (mdId && table[mdId]) return table[mdId];
    if (mdId) reportMissingData('Mini Dungeon', mdId);
    const onFloor = findMiniDungeonOnFloor(zone, floor);
    if (onFloor) return onFloor;
    const keys = Object.keys(table);
    for (let i = 0; i < keys.length; i++) {
      if (table[keys[i]] && table[keys[i]].zone === zone) return table[keys[i]];
    }
    reportMissingData('Mini Dungeon Zona', String(zone));
    return null;
  }

  function getTownName(zone) {
    const z = clamp(zone || 1, 1, 10);
    const D = global.AeternaData;
    if (D) {
      const zd = D.ZONES && D.ZONES[String(z)];
      if (zd && zd.townName) return zd.townName;
      reportMissingData('Nama kota zona', String(z));
      return 'Kota Zona ' + z;
    }
    return getTheme(z).townName;
  }

  function getEncounterWeights() {
    const D = global.AeternaData;
    if (D) {
      if (Array.isArray(D.ENCOUNTER_WEIGHTS) && D.ENCOUNTER_WEIGHTS.length) return D.ENCOUNTER_WEIGHTS;
      reportMissingData('Bobot encounter', 'ENCOUNTER_WEIGHTS');
      return [{ id: 'LIGHT', weight: 1, composition: ['MOB', 'MOB'] }];
    }
    return FALLBACK_ENCOUNTER_WEIGHTS;
  }

  // ==========================================================================
  // 5. STATE INTERNAL MODUL ROAMING
  // ==========================================================================
  const state = {
    active: false,
    paused: false,
    rafId: null,
    lastTime: 0,
    elapsed: 0,

    floor: 1,
    zone: 1,
    mapType: 'FLOOR', // "TOWN" | "FLOOR" | "MINI_DUNGEON" | "DUNGEON_L5" | "LABYRINTH"
    customMapId: null,
    config: {},

    dom: {
      canvas: null,
      ctx: null,
      minimap: null,
      minimapCtx: null,
      dangerFill: null,
      btnAct: null,
      btnExit: null,
      screen: null,
      dpad: null
    },
    lightCanvas: null,
    lightCtx: null,
    listenersBound: false,
    dpadPointerId: null,

    cols: 48,
    rows: 48,
    grid: [],
    decoSeed: [],
    explored: [],
    objects: [],
    props: [],    // Prop visual non-interaktif (pohon, batu, obor, lampu, rumah)
    torches: [],  // Sumber cahaya hangat statis { c, r, radius }

    player: {
      x: 0, y: 0,
      dir: 'DOWN',
      isMoving: false,
      walkPhase: 0,
      speed: 150,
      radius: 11
    },
    pathHistory: [],
    companions: [],
    camera: { x: 0, y: 0 },

    inputDirs: { UP: false, DOWN: false, LEFT: false, RIGHT: false },
    movePath: [],
    tapMarker: null,
    autoInteractTarget: null,

    danger: 0,
    graceSteps: 0,
    stepAccum: 0,
    wasInVillage: false,
    flashAlpha: 0,
    flashColor: '#ffffff',

    nearbyObj: null,
    spawns: {},

    particles: [],
    floatingTexts: []
  };

  // ==========================================================================
  // 6. GENERATOR 3 SKALA PETA (TOWN 28x28, FLOOR 48x48, DUNGEON 38x38)
  // ==========================================================================
  function createEmptyMapData(cols, rows, fillTile, rng) {
    const grid = Array.from({ length: rows }, function () {
      return new Uint8Array(cols).fill(fillTile);
    });
    const decoSeed = Array.from({ length: rows }, function () {
      return Array.from({ length: cols }, function () { return rng(); });
    });
    const explored = Array.from({ length: rows }, function () {
      return new Uint8Array(cols);
    });
    return {
      cols: cols,
      rows: rows,
      grid: grid,
      decoSeed: decoSeed,
      explored: explored,
      objects: [],
      props: [],
      torches: [],
      startTile: { c: Math.floor(cols / 2), r: Math.floor(rows / 2) }
    };
  }

  function fillRectTile(grid, cols, rows, x, y, w, h, tileType) {
    for (let r = y; r < y + h; r++) {
      for (let c = x; c < x + w; c++) {
        if (r >= 0 && r < rows && c >= 0 && c < cols) {
          grid[r][c] = tileType;
        }
      }
    }
  }

  function carveWidePath(grid, cols, rows, x1, y1, x2, y2, width, tileType, rng) {
    const w = Math.max(2, width || 3);
    const half = Math.floor(w / 2);
    const t = tileType || TILE.FLOOR;
    let cx = x1;
    let cy = y1;
    const horizFirst = rng ? rng() > 0.5 : true;

    function stamp(px, py) {
      for (let dy = -half; dy < w - half; dy++) {
        for (let dx = -half; dx < w - half; dx++) {
          const tx = clamp(px + dx, 2, cols - 3);
          const ty = clamp(py + dy, 2, rows - 3);
          if (grid[ty][tx] !== TILE.SAFE) {
            grid[ty][tx] = t;
          }
        }
      }
    }

    if (horizFirst) {
      while (cx !== x2) { stamp(cx, cy); cx += cx < x2 ? 1 : -1; }
      while (cy !== y2) { stamp(cx, cy); cy += cy < y2 ? 1 : -1; }
    } else {
      while (cy !== y2) { stamp(cx, cy); cy += cy < y2 ? 1 : -1; }
      while (cx !== x2) { stamp(cx, cy); cx += cx < x2 ? 1 : -1; }
    }
    stamp(x2, y2);
  }

  // ---------- SKALA 1: TOWN (KOTA AMAN, ID resmi town_z<Z> — 28x28, maks 32x32) ----------
  // Kota aman (danger false): tanpa monster, peti, material, dan jebakan. ID objek & NPC resmi
  // memakai nomor zona (Zona 1: obj_warp_1, obj_tgate_1, npc_merchant_town1, ...).
  function generateTownMap(zone, floor, rng) {
    const cols = 28, rows = 28;
    const data = createEmptyMapData(cols, rows, TILE.FLOOR, rng);
    const grid = data.grid;
    const z = zone;
    const townName = getTownName(zone);

    // Tembok batas kota (2 petak)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r <= 1 || r >= rows - 2 || c <= 1 || c >= cols - 2) {
          grid[r][c] = TILE.WALL;
        }
      }
    }

    // Jalan raya salib (lebar 4 petak) & Alun-alun Lonceng Tengah
    fillRectTile(grid, cols, rows, 12, 2, 4, 24, TILE.ROAD);
    fillRectTile(grid, cols, rows, 3, 12, 22, 4, TILE.ROAD);
    fillRectTile(grid, cols, rows, 9, 9, 10, 10, TILE.SAFE);
    fillRectTile(grid, cols, rows, 10, 10, 8, 8, TILE.ROAD);

    // 4 Gedung fasilitas: Pasar (barat laut), Tempa (timur laut), Papan Quest (barat daya), Penginapan (tenggara)
    fillRectTile(grid, cols, rows, 4, 4, 6, 4, TILE.BUILDING);
    fillRectTile(grid, cols, rows, 18, 4, 6, 4, TILE.BUILDING);
    fillRectTile(grid, cols, rows, 4, 19, 6, 4, TILE.BUILDING);
    fillRectTile(grid, cols, rows, 18, 19, 6, 4, TILE.BUILDING);

    // Kolam air mancur mini di dua sisi taman selatan
    fillRectTile(grid, cols, rows, 6, 16, 2, 2, TILE.WATER);
    fillRectTile(grid, cols, rows, 20, 16, 2, 2, TILE.WATER);

    // Monumen Lonceng di tengah alun-alun
    data.props.push({ kind: 'BELL_MONUMENT', c: 13.5, r: 13.5, solid: false });

    const treeCoords = [
      [3, 3], [10, 3], [17, 3], [24, 3],
      [3, 10], [24, 10], [3, 17], [24, 17],
      [3, 24], [10, 24], [17, 24], [24, 24]
    ];
    treeCoords.forEach(function (pt) {
      data.props.push({ kind: 'TREE', c: pt[0], r: pt[1], solid: true });
      grid[pt[1]][pt[0]] = TILE.WALL;
    });

    const lampCoords = [
      [11, 5], [16, 5], [10, 10], [17, 10],
      [10, 17], [17, 17], [11, 22], [16, 22]
    ];
    lampCoords.forEach(function (pt) {
      data.props.push({ kind: 'LAMP', c: pt[0], r: pt[1], solid: false });
      data.torches.push({ c: pt[0], r: pt[1], radius: 112 });
    });

    // Fasilitas kota (Gudang sudah dihapus dari game, D34)
    data.objects.push(
      {
        id: 'obj_fac_market', type: 'FACILITY', panel: 'market', tab: 'PASAR',
        c: 7, r: 8, label: 'Masuk Pasar', markerColor: '#38bdf8'
      },
      {
        id: 'obj_fac_forge', type: 'FACILITY', panel: 'market', tab: 'TEMPA',
        c: 21, r: 8, label: 'Masuk Bengkel Tempa', markerColor: '#fb923c'
      },
      {
        id: 'obj_fac_quest', type: 'FACILITY', panel: 'quest', tab: null,
        c: 7, r: 23, label: 'Buka Papan Quest', markerColor: '#22c55e'
      },
      {
        id: 'obj_fac_inn', type: 'FACILITY', facility: 'inn',
        c: 21, r: 23, label: 'Menginap di Penginapan', markerColor: '#facc15'
      }
    );

    // Titik warp, gerbang ke lantai, dan prasasti lonceng
    data.objects.push(
      {
        id: 'obj_warp_' + floor, type: 'WARP', warpFloor: floor,
        c: 16, r: 15, label: 'Sentuh Kristal Warp'
      },
      {
        id: 'obj_tgate_' + floor, type: 'TOWN_GATE', targetFloor: floor,
        c: 13, r: 2, label: 'Keluar ke Lantai ' + floor
      },
      {
        id: 'obj_insc_town' + z + '_bell', type: 'INSCRIPTION',
        c: 13, r: 15, label: 'Baca Prasasti Lonceng',
        fallbackText: 'Prasasti Lonceng ' + townName + ': "Selama lonceng berdentang, kota ini tetap aman."'
      }
    );

    // NPC kota tanpa potret (bicara = TALK_NPC ke Cerita.trigger; tanpa adegan = fallbackText sementara)
    data.objects.push(
      {
        id: 'npc_merchant_town' + z, type: 'NPC', charId: 'npc_merchant', name: 'Pedagang',
        c: 9, r: 9, dir: 'DOWN',
        fallbackText: 'Selamat datang! Ramuan dan perlengkapan ada di Pasar.',
        label: 'Bicara: Pedagang'
      },
      {
        id: 'npc_blacksmith_town' + z, type: 'NPC', charId: 'npc_merchant', name: 'Pandai Besi',
        c: 19, r: 9, dir: 'DOWN',
        fallbackText: 'Bawa material, nanti kutempa jadi senjata yang layak.',
        label: 'Bicara: Pandai Besi'
      },
      {
        id: 'npc_innkeeper_town' + z, type: 'NPC', charId: 'npc_villager', name: 'Pemilik Penginapan',
        c: 22, r: 24, dir: 'DOWN',
        fallbackText: 'Kamar selalu siap. Istirahatlah sebelum naik lagi.',
        label: 'Bicara: Pemilik Penginapan'
      },
      {
        id: 'npc_guard_town' + z + '_1', type: 'NPC', charId: 'npc_guard', name: 'Penjaga Gerbang',
        c: 11, r: 3, dir: 'DOWN',
        fallbackText: 'Di balik gerbang ini Lantai ' + floor + '. Hati-hati di luar sana.',
        label: 'Bicara: Penjaga'
      },
      {
        id: 'npc_guard_town' + z + '_2', type: 'NPC', charId: 'npc_guard', name: 'Penjaga Gerbang',
        c: 16, r: 3, dir: 'DOWN',
        fallbackText: townName + ' aman selama kami berjaga.',
        label: 'Bicara: Penjaga'
      }
    );

    // Seluruh peta kota langsung terlihat di minimap (kota aman)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        data.explored[r][c] = 1;
      }
    }

    // Titik muncul bernama: default (alun-alun selatan), from_town (kembali dari lantai, depan gerbang),
    // from_warp (di samping kristal warp).
    data.startTile = { c: 13, r: 21 };
    data.spawns = {
      from_town: { c: 13, r: 4, dir: 'DOWN' },
      from_warp: { c: 15, r: 16, dir: 'DOWN' }
    };
    return data;
  }

  // ---------- SKALA 1b: VILLAGE (DESA AMAN, ID resmi village_<F> — 24x24) ----------
  // Desa (danger false) hanya berisi penginapan, pintu keluar ke lantai, Tetua, pemilik penginapan,
  // satu warga, dan (lantai warp saja) kristal warp.
  function generateVillageMap(zone, floor, hasWarp, rng) {
    const cols = 24, rows = 24;
    const data = createEmptyMapData(cols, rows, TILE.FLOOR, rng);
    const grid = data.grid;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r <= 1 || r >= rows - 2 || c <= 1 || c >= cols - 2) grid[r][c] = TILE.WALL;
      }
    }

    // Jalan desa utara-selatan, lapangan tengah, dan dua rumah (penginapan & rumah Tetua)
    fillRectTile(grid, cols, rows, 10, 2, 4, 20, TILE.ROAD);
    fillRectTile(grid, cols, rows, 7, 10, 10, 5, TILE.SAFE);
    fillRectTile(grid, cols, rows, 4, 4, 5, 3, TILE.BUILDING);
    fillRectTile(grid, cols, rows, 15, 4, 5, 3, TILE.BUILDING);
    fillRectTile(grid, cols, rows, 17, 16, 2, 2, TILE.WATER);

    [[3, 3], [20, 3], [3, 12], [20, 12], [3, 20], [20, 20], [6, 18]].forEach(function (pt) {
      data.props.push({ kind: 'TREE', c: pt[0], r: pt[1], solid: true });
      grid[pt[1]][pt[0]] = TILE.WALL;
    });
    [[9, 9], [14, 9], [9, 19], [14, 19]].forEach(function (pt) {
      data.props.push({ kind: 'TORCH', c: pt[0], r: pt[1], solid: false });
      data.torches.push({ c: pt[0], r: pt[1], radius: 120 });
    });

    data.objects.push(
      {
        id: 'obj_fac_inn_v' + floor, type: 'FACILITY', facility: 'inn',
        c: 6, r: 7, label: 'Menginap di Penginapan Desa', markerColor: '#facc15'
      },
      {
        id: 'obj_vexit_' + floor, type: 'VILLAGE_EXIT', targetFloor: floor,
        c: 11, r: 21, label: 'Keluar ke Lantai ' + floor
      },
      {
        id: 'npc_elder_f' + floor, type: 'NPC', charId: 'npc_elder', name: 'Tetua Desa',
        c: 17, r: 8, dir: 'DOWN',
        fallbackText: 'Selamat datang di desa Lantai ' + floor + '. Beristirahatlah sebelum melanjutkan.',
        label: 'Bicara: Tetua Desa'
      },
      {
        id: 'npc_innkeeper_f' + floor, type: 'NPC', charId: 'npc_villager', name: 'Pemilik Penginapan',
        c: 8, r: 8, dir: 'DOWN',
        fallbackText: 'Kamar kecil, tapi hangat. Mau menginap?',
        label: 'Bicara: Pemilik Penginapan'
      },
      {
        id: 'npc_villager_f' + floor, type: 'NPC', charId: 'npc_villager', name: 'Warga Desa',
        c: 15, r: 15, dir: 'LEFT',
        fallbackText: 'Jalan keluar desa ada di selatan.',
        label: 'Bicara: Warga'
      }
    );

    if (hasWarp) {
      data.objects.push({
        id: 'obj_warp_' + floor, type: 'WARP', warpFloor: floor,
        c: 13, r: 12, label: 'Sentuh Kristal Warp'
      });
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) data.explored[r][c] = 1;
    }

    // default = tengah desa, from_village = baru masuk dari lantai (dekat pintu keluar), from_warp = samping kristal.
    data.startTile = { c: 11, r: 13 };
    data.spawns = {
      from_village: { c: 11, r: 19, dir: 'UP' },
      from_warp: { c: 12, r: 13, dir: 'DOWN' }
    };
    return data;
  }

  // ---------- SKALA 2: FLOOR (LANTAI TERBUKA — 48x48) ----------
  function generateFloorMap(zone, floor, rng) {
    const cols = 48, rows = 48;
    const data = createEmptyMapData(cols, rows, TILE.FLOOR, rng);
    const grid = data.grid;
    const sistem = getSistem();
    const unlockedMDs = (sistem.state && sistem.state.world && sistem.state.world.unlockedMiniDungeons) || [];

    // Batas hutan / tebing alami di sekeliling peta (2 petak)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r <= 1 || r >= rows - 2 || c <= 1 || c >= cols - 2) {
          grid[r][c] = TILE.WALL;
        }
      }
    }

    // Titik-titik landmark utama di lapangan luas 48x48
    const village = { cx: 24, cy: 38 };
    const centerHub = { cx: 24, cy: 23 };
    const westGlade = { cx: 10, cy: 20 };
    const eastGlade = { cx: 38, cy: 21 };
    const northGate = { cx: 24, cy: 7 };

    // Desa Singgah (Zona Aman wajib di setiap lantai, 10x8 petak)
    fillRectTile(grid, cols, rows, village.cx - 5, village.cy - 4, 10, 8, TILE.SAFE);
    fillRectTile(grid, cols, rows, village.cx - 2, village.cy - 4, 4, 8, TILE.SAFE);

    // 2 Pondok Desa Singgah + Obor hangat di gerbang desa
    fillRectTile(grid, cols, rows, village.cx - 4, village.cy - 3, 2, 2, TILE.BUILDING);
    fillRectTile(grid, cols, rows, village.cx + 3, village.cy - 3, 2, 2, TILE.BUILDING);

    const villageTorches = [
      [village.cx - 2, village.cy - 4],
      [village.cx + 2, village.cy - 4],
      [village.cx, village.cy + 1]
    ];
    villageTorches.forEach(function (pt) {
      data.props.push({ kind: 'TORCH', c: pt[0], r: pt[1], solid: false });
      data.torches.push({ c: pt[0], r: pt[1], radius: 130 });
    });

    // Jalan utama lebar 3-4 petak menghubungkan Desa Singgah & seluruh landmark
    carveWidePath(grid, cols, rows, village.cx, village.cy - 4, centerHub.cx, centerHub.cy, 4, TILE.ROAD, rng);
    carveWidePath(grid, cols, rows, centerHub.cx, centerHub.cy, northGate.cx, northGate.cy, 4, TILE.ROAD, rng);
    carveWidePath(grid, cols, rows, centerHub.cx, centerHub.cy, westGlade.cx, westGlade.cy, 3, TILE.ROAD, rng);
    carveWidePath(grid, cols, rows, centerHub.cx, centerHub.cy, eastGlade.cx, eastGlade.cy, 3, TILE.ROAD, rng);
    carveWidePath(grid, cols, rows, westGlade.cx, westGlade.cy, northGate.cx - 4, northGate.cy + 3, 3, TILE.ROAD, rng);
    carveWidePath(grid, cols, rows, eastGlade.cx, eastGlade.cy, northGate.cx + 4, northGate.cy + 3, 3, TILE.ROAD, rng);

    const clearings = [
      { cx: village.cx, cy: village.cy, rad: 7 },
      { cx: centerHub.cx, cy: centerHub.cy, rad: 5 },
      { cx: westGlade.cx, cy: westGlade.cy, rad: 5 },
      { cx: eastGlade.cx, cy: eastGlade.cy, rad: 5 },
      { cx: northGate.cx, cy: northGate.cy, rad: 5 }
    ];

    function inAnyClearing(c, r) {
      for (let i = 0; i < clearings.length; i++) {
        const cl = clearings[i];
        if (Math.hypot(c - cl.cx, r - cl.cy) <= cl.rad) return true;
      }
      return false;
    }

    // Gugusan pohon/batu organik di ruang kosong luar jalan
    for (let r = 4; r < rows - 4; r += 5) {
      for (let c = 4; c < cols - 4; c += 5) {
        if (rng() > 0.56) continue;
        const oc = c + Math.floor(rng() * 2);
        const or = r + Math.floor(rng() * 2);
        const bw = 1 + (rng() > 0.55 ? 1 : 0);
        const bh = 1 + (rng() > 0.60 ? 1 : 0);

        let canPlace = true;
        for (let dy = -1; dy <= bh; dy++) {
          for (let dx = -1; dx <= bw; dx++) {
            const tc = oc + dx, tr = or + dy;
            if (tc <= 2 || tc >= cols - 3 || tr <= 2 || tr >= rows - 3) { canPlace = false; break; }
            if (grid[tr][tc] !== TILE.FLOOR || inAnyClearing(tc, tr)) { canPlace = false; break; }
          }
          if (!canPlace) break;
        }

        if (canPlace) {
          const propKind = rng() > 0.32 ? 'TREE' : 'ROCK';
          for (let dy = 0; dy < bh; dy++) {
            for (let dx = 0; dx < bw; dx++) {
              grid[or + dy][oc + dx] = TILE.WALL;
              data.props.push({ kind: propKind, c: oc + dx, r: or + dy, solid: true });
            }
          }
        }
      }
    }

    // NPC Desa Singgah & Pemberi Side Quest Lokal (wajib panggil z<Z>_f<F>_village)
    const villageSceneId = 'z' + zone + '_f' + floor + '_village';
    data.objects.push(
      {
        id: 'village_elder_sq', type: 'NPC', charId: 'npc_elder', name: 'Tetua Desa Singgah',
        c: village.cx - 2, r: village.cy, dir: 'DOWN',
        sceneId: villageSceneId,
        fallbackText: 'Selamat datang di Desa Singgah Lantai ' + floor + '. Istirahatlah, pouch-mu sudah kami isi ulang!',
        label: 'Bicara: Tetua Desa (Quest)'
      },
      {
        id: 'village_scout', type: 'NPC', charId: 'npc_villager', name: 'Pemandu Lantai',
        c: village.cx + 2, r: village.cy, dir: 'DOWN',
        sceneId: villageSceneId,
        fallbackText: 'Jalur utara menuju tangga naik, sementara barat dan timur menyimpan peti serta pintu dungeon.',
        label: 'Bicara: Pemandu Desa'
      }
    );

    // Safe Alcove di pertengahan utara-tengah
    data.objects.push({
      id: 'floor_alcove', type: 'ALCOVE',
      c: centerHub.cx, r: centerHub.cy,
      used: false, label: 'Safe Alcove (Pulih & Refill)'
    });
    data.torches.push({ c: centerHub.cx, r: centerHub.cy, radius: 105 });

    // Gerbang Naik Lantai / Pintu Dungeon Utama di Utara
    const nextFloor = Math.min(100, floor + 1);
    const isNextL5 = (nextFloor % 10 === 5 && zone <= 9);
    const isNextLab = (nextFloor % 10 === 0);
    data.objects.push({
      id: 'stairs_up', type: 'STAIRS',
      c: northGate.cx, r: northGate.cy,
      locked: false,
      label: isNextLab
        ? 'Masuk Labirin L' + nextFloor
        : (isNextL5 ? 'Masuk Dungeon L' + nextFloor : 'Naik ke Lantai ' + nextFloor)
    });
    data.torches.push({ c: northGate.cx - 2, r: northGate.cy + 1, radius: 95 });
    data.torches.push({ c: northGate.cx + 2, r: northGate.cy + 1, radius: 95 });

    // Pintu Mini Dungeon di West Glade
    const floorMod = floor % 10;
    // Mode data resmi: pintu mini dungeon hanya di lantai yang punya mini dungeon resmi.
    const officialMd = findMiniDungeonOnFloor(zone, floor);
    const hasMdGate = global.AeternaData ? !!officialMd : true;
    const mdId = officialMd ? officialMd.id : ('md_z' + zone + '_f' + floor);
    const isUnlockedIntel = unlockedMDs.includes(mdId);
    if (floorMod === 5 && zone <= 9) {
      data.objects.push({
        id: 'gate_l5_dungeon', type: 'DUNGEON_GATE', targetMapType: 'DUNGEON_L5',
        c: westGlade.cx, r: westGlade.cy,
        discovered: true, label: 'Masuk Dungeon L' + floor
      });
    } else if (floorMod === 0) {
      data.objects.push({
        id: 'gate_lab_dungeon', type: 'DUNGEON_GATE', targetMapType: 'LABYRINTH',
        c: westGlade.cx, r: westGlade.cy,
        discovered: true, label: 'Masuk Labirin L' + floor
      });
    } else if (hasMdGate) {
      const alwaysOpen = (floorMod === 2 || floorMod === 4 || floorMod === 7) || isUnlockedIntel;
      data.objects.push({
        id: 'gate_md', type: 'MINI_DUNGEON_GATE',
        c: westGlade.cx, r: westGlade.cy,
        mdId: mdId,
        unlockedByIntel: isUnlockedIntel,
        insReq: officialMd ? officialMd.insightReq : 5 + Math.floor(zone * 1.1),
        discovered: alwaysOpen,
        label: officialMd ? 'Masuk ' + officialMd.name : 'Masuk Mini Dungeon'
      });
    }

    // Peti Langka di East Glade
    data.objects.push({
      id: 'chest_east_glade', type: 'CHEST',
      c: eastGlade.cx, r: eastGlade.cy,
      rarity: 'RARE', opened: false, label: 'Buka Peti Harta'
    });

    // Sebaran Peti, Material, Jebakan
    const occupied = new Set(data.objects.map(function (o) { return o.c + ',' + o.r; }));
    const freeTiles = [];
    for (let r = 4; r < rows - 4; r++) {
      for (let c = 4; c < cols - 4; c++) {
        if (grid[r][c] === TILE.FLOOR && !occupied.has(c + ',' + r)) {
          if (Math.hypot(c - village.cx, r - village.cy) > 8) {
            freeTiles.push({ c: c, r: r });
          }
        }
      }
    }

    function pickTile() {
      if (freeTiles.length === 0) return null;
      const idx = Math.floor(rng() * freeTiles.length);
      return freeTiles.splice(idx, 1)[0];
    }

    for (let i = 0; i < 3; i++) {
      const p = pickTile();
      if (!p) break;
      data.objects.push({
        id: 'chest_f_' + i, type: 'CHEST', c: p.c, r: p.r,
        rarity: i === 0 ? 'RARE' : 'COMMON', opened: false, label: 'Buka Peti Harta'
      });
    }

    for (let i = 0; i < 7; i++) {
      const p = pickTile();
      if (!p) break;
      const tier = rng() > 0.72 ? 'e' : 'u';
      data.objects.push({
        id: 'mat_f_' + i, type: 'MATERIAL', c: p.c, r: p.r,
        tier: tier, gathered: false,
        label: tier === 'e' ? 'Ambil Material Elit' : 'Ambil Material Umum'
      });
    }

    for (let i = 0; i < 4; i++) {
      const p = pickTile();
      if (!p) break;
      data.objects.push({
        id: 'trap_f_' + i, type: 'TRAP', c: p.c, r: p.r,
        trapKind: rng() > 0.5 ? 'SPIKE' : 'ALARM',
        triggered: false, disarmed: false,
        insThreshold: 5 + Math.floor(zone * 0.9),
        label: 'Jinakkan Jebakan'
      });
    }

    data.startTile = { c: village.cx, r: village.cy + 2 };
    return data;
  }

  // ---------- SKALA 3: DUNGEON (MINI_DUNGEON / DUNGEON_L5 / LABYRINTH — 38x38) ----------
  function generateDungeonMap(zone, floor, mapType, customMapId, rng) {
    const cols = 38, rows = 38;
    const data = createEmptyMapData(cols, rows, TILE.WALL, rng);
    const grid = data.grid;
    const sistem = getSistem();
    const cleared = (sistem.state && sistem.state.world && sistem.state.world.clearedDungeons) || [];

    const midX = 19;

    function carveRoom(rx, ry, rw, rh, tileType) {
      fillRectTile(grid, cols, rows, rx, ry, rw, rh, tileType || TILE.FLOOR);
      if (rw >= 6 && rh >= 5) {
        data.props.push({ kind: 'TORCH', c: rx + 1, r: ry, solid: false });
        data.props.push({ kind: 'TORCH', c: rx + rw - 2, r: ry, solid: false });
        data.torches.push({ c: rx + 1, r: ry, radius: 108 });
        data.torches.push({ c: rx + rw - 2, r: ry, radius: 108 });
      }
    }

    // 1. Ruang Masuk Aman (Selatan)
    carveRoom(midX - 4, 30, 8, 5, TILE.SAFE);
    // 2. Aula Tengah Luas
    carveRoom(midX - 6, 17, 12, 8, TILE.FLOOR);
    // 3. Sayap Barat & Ruang Harta Barat
    carveRoom(4, 18, 7, 7, TILE.FLOOR);
    carveRoom(4, 7, 7, 6, TILE.FLOOR);
    // 4. Sayap Timur & Ruang Harta Timur
    carveRoom(27, 18, 7, 7, TILE.FLOOR);
    carveRoom(27, 7, 7, 6, TILE.FLOOR);
    // 5. Ruang Sanctum Boss (Utara)
    carveRoom(midX - 5, 3, 10, 8, TILE.FLOOR);

    // Koridor proporsional lebar 2-3 petak
    carveWidePath(grid, cols, rows, midX, 30, midX, 24, 3, TILE.FLOOR, rng);
    carveWidePath(grid, cols, rows, midX, 17, midX, 11, 3, TILE.FLOOR, rng);
    carveWidePath(grid, cols, rows, 10, 21, midX - 5, 21, 3, TILE.FLOOR, rng);
    carveWidePath(grid, cols, rows, midX + 5, 21, 27, 21, 3, TILE.FLOOR, rng);
    carveWidePath(grid, cols, rows, 7, 18, 7, 12, 3, TILE.FLOOR, rng);
    carveWidePath(grid, cols, rows, 30, 18, 30, 12, 3, TILE.FLOOR, rng);
    carveWidePath(grid, cols, rows, 10, 9, midX - 5, 9, 2, TILE.FLOOR, rng);
    carveWidePath(grid, cols, rows, midX + 5, 9, 27, 9, 2, TILE.FLOOR, rng);

    // Pilar simetris di Aula Tengah
    grid[19][midX - 3] = TILE.WALL;
    grid[19][midX + 3] = TILE.WALL;
    grid[23][midX - 3] = TILE.WALL;
    grid[23][midX + 3] = TILE.WALL;

    // Portal keluar kembali ke Lantai
    data.objects.push({
      id: 'dungeon_exit', type: 'EXIT_PORTAL',
      c: midX, r: 34,
      label: 'Keluar ke Lantai ' + floor
    });

    // Safe Alcove sebelum Sanctum Boss
    data.objects.push({
      id: 'alcove_preboss', type: 'ALCOVE',
      c: midX - 2, r: 18,
      used: false, label: 'Safe Alcove (Pulih & Refill)'
    });

    // Peti di Sayap Barat & Timur
    data.objects.push(
      {
        id: 'd_chest_west', type: 'CHEST', c: 6, r: 9,
        rarity: 'RARE', opened: false, label: 'Buka Peti Pasokan'
      },
      {
        id: 'd_chest_east', type: 'CHEST', c: 31, r: 9,
        rarity: 'MATERIAL_E', opened: false, label: 'Buka Peti Material'
      }
    );

    if (mapType === 'LABYRINTH') {
      data.objects.push({
        id: 'labyrinth_seal', type: 'SEAL', c: midX, r: 21,
        activated: false, label: 'Periksa Prasasti Labirin'
      });
    }

    // Entitas Boss / Mini-Boss & Reward Sanctum Utara
    if (mapType === 'MINI_DUNGEON') {
      const officialMd = getMiniDungeon(zone, floor, customMapId);
      const mdId = officialMd ? officialMd.id : (customMapId || ('md_z' + zone + '_f' + floor));
      const isCleared = cleared.includes(mdId);
      const zoneArchs = getZoneArchetypes(zone);
      const guardianArch = zoneArchs[Math.floor(rng() * zoneArchs.length)];
      // Mode data resmi: penjaga = miniBossName & archetypeId dari MINI_DUNGEONS.
      const guardId = officialMd ? officialMd.archetypeId : guardianArch.id;
      const guardName = officialMd ? officialMd.miniBossName : 'Penjaga ' + guardianArch.name;

      if (!isCleared) {
        data.objects.push({
          id: 'mini_boss', type: 'MINIBOSS', c: midX, r: 7,
          mdId: mdId, archId: guardId,
          bossName: guardName,
          defeated: false, label: 'Hadapi ' + (officialMd ? guardName : guardianArch.name)
        });
      }
      data.objects.push({
        id: 'md_rare_chest', type: 'CHEST', c: midX, r: 4,
        rarity: 'LEGEND_MAT', locked: !isCleared, opened: false,
        label: isCleared ? 'Buka Peti Langka' : 'Peti Terjaga Mini Boss'
      });
    } else {
      const bossInfo = mapType === 'LABYRINTH' ? getLabyrinthBoss(zone) : getL5Boss(zone);
      const isCleared = cleared.includes(bossInfo.id);
      if (!isCleared) {
        data.objects.push({
          id: 'boss_encounter', type: 'BOSS', c: midX, r: 7,
          bossId: bossInfo.id, bossName: bossInfo.name,
          archId: bossInfo.arch || 'arch_colossus',
          isLabyrinth: mapType === 'LABYRINTH',
          defeated: false, label: 'Hadapi ' + bossInfo.name
        });
      }
      data.objects.push({
        id: 'stairs_boss_clear', type: 'STAIRS', c: midX, r: 4,
        locked: !isCleared,
        label: isCleared ? 'Naik ke Lantai ' + (floor + 1) : 'Gerbang Tersegel (Kalahkan Boss)'
      });
    }

    // Titik Material & Jebakan di dalam Dungeon
    const occupied = new Set(data.objects.map(function (o) { return o.c + ',' + o.r; }));
    const freeTiles = [];
    for (let r = 12; r < 29; r++) {
      for (let c = 4; c < cols - 4; c++) {
        if (grid[r][c] === TILE.FLOOR && !occupied.has(c + ',' + r)) {
          freeTiles.push({ c: c, r: r });
        }
      }
    }
    function pickTile() {
      if (freeTiles.length === 0) return null;
      const idx = Math.floor(rng() * freeTiles.length);
      return freeTiles.splice(idx, 1)[0];
    }

    for (let i = 0; i < 4; i++) {
      const p = pickTile();
      if (!p) break;
      const tier = rng() > 0.55 ? 'e' : 'u';
      data.objects.push({
        id: 'd_mat_' + i, type: 'MATERIAL', c: p.c, r: p.r,
        tier: tier, gathered: false,
        label: tier === 'e' ? 'Ambil Material Elit' : 'Ambil Material Umum'
      });
    }

    for (let i = 0; i < 6; i++) {
      const p = pickTile();
      if (!p) break;
      data.objects.push({
        id: 'd_trap_' + i, type: 'TRAP', c: p.c, r: p.r,
        trapKind: rng() > 0.5 ? 'SPIKE' : 'ALARM',
        triggered: false, disarmed: false,
        insThreshold: 5 + Math.floor(zone * 0.9),
        label: 'Jinakkan Jebakan'
      });
    }

    data.startTile = { c: midX, r: 32 };
    return data;
  }

  function generateMap(zone, floor, mapType, customMapId, safeInfo) {
    const seedStr = [zone, floor, mapType, customMapId || 'default', 'v3.1'].join(':');
    const rng = createRNG(hashString(seedStr));

    if (mapType === 'TOWN') {
      return generateTownMap(zone, floor, rng);
    }
    if (mapType === 'VILLAGE') {
      return generateVillageMap(zone, floor, Boolean(safeInfo && safeInfo.hasWarp), rng);
    }
    if (isDungeonScale(mapType)) {
      return generateDungeonMap(zone, floor, mapType, customMapId, rng);
    }
    return generateFloorMap(zone, floor, rng);
  }

  // ==========================================================================
  // 7. PARTIKEL AMBIENT HALUS (GAYA SEA OF STARS — DEDAUNAN & KUNANG-KUNANG)
  // ==========================================================================
  function initAmbientParticles() {
    const theme = getTheme(state.zone);
    state.particles = [];
    const count = isDungeonScale(state.mapType) ? 20 : 30;
    for (let i = 0; i < count; i++) {
      state.particles.push(createParticle(theme, true, i));
    }
  }

  function createParticle(theme, randomY, index) {
    const w = (state.dom.canvas && state.dom.canvas.clientWidth) || 390;
    const h = (state.dom.canvas && state.dom.canvas.clientHeight) || 520;
    const colors = theme.particleColors;
    let type = theme.particleType;

    if (type === 'LEAF_FIREFLY') {
      type = (index % 2 === 0 || isDungeonScale(state.mapType)) ? 'FIREFLY' : 'LEAF';
    }

    const color = type === 'FIREFLY'
      ? (Math.random() > 0.4 ? '#fef08a' : '#bef264')
      : colors[Math.floor(Math.random() * Math.max(1, colors.length - 1))];

    let vx = (Math.random() - 0.5) * 16;
    let vy = 10 + Math.random() * 18;
    let size = 2.5 + Math.random() * 3;

    if (type === 'FIREFLY') {
      vx = (Math.random() - 0.5) * 14;
      vy = (Math.random() - 0.5) * 12;
      size = 2.2 + Math.random() * 2.2;
    } else if (type === 'SPORE' || type === 'MOTE' || type === 'SPARK' || type === 'STAR') {
      vy = -(8 + Math.random() * 16);
      vx = (Math.random() - 0.5) * 12;
    } else if (type === 'SAND') {
      vx = 45 + Math.random() * 34;
      vy = 7 + Math.random() * 10;
      size = 1.8 + Math.random() * 2;
    } else if (type === 'CLOUD') {
      vx = 10 + Math.random() * 14;
      vy = (Math.random() - 0.5) * 3;
      size = 18 + Math.random() * 24;
    } else if (type === 'LEAF' || type === 'PETAL') {
      vx = 10 + Math.random() * 15;
      vy = 12 + Math.random() * 14;
      size = 4 + Math.random() * 2.6;
    }

    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : (vy < 0 ? h + 10 : -10),
      vx: vx, vy: vy, size: size, color: color, type: type,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.5
    };
  }

  function updateAmbientParticles(dt) {
    const w = (state.dom.canvas && state.dom.canvas.clientWidth) || 390;
    const h = (state.dom.canvas && state.dom.canvas.clientHeight) || 520;
    const theme = getTheme(state.zone);

    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      p.phase += dt * (p.type === 'FIREFLY' ? 3.2 : 2.3);

      if (p.type === 'FIREFLY') {
        p.x += (p.vx + Math.sin(p.phase) * 12) * dt;
        p.y += (p.vy + Math.cos(p.phase * 0.8) * 10) * dt;
      } else {
        const sway = (p.type === 'LEAF' || p.type === 'PETAL' || p.type === 'SNOW')
          ? Math.sin(p.phase) * 18 * dt : 0;
        p.x += p.vx * dt + sway;
        p.y += p.vy * dt;
      }

      if (p.x > w + 36) p.x = -26;
      if (p.x < -36) p.x = w + 26;
      if (p.y > h + 30) {
        Object.assign(p, createParticle(theme, false, i));
        p.y = -12;
      } else if (p.y < -30) {
        Object.assign(p, createParticle(theme, false, i));
        p.y = h + 12;
      }
    }
  }

  // ==========================================================================
  // 8. GERAK, COLLISION, PATHFINDING CEPAT (48x48), PARTY TRAILING & FOW
  // ==========================================================================
  function isWalkableTile(c, r) {
    if (r < 0 || r >= state.rows || c < 0 || c >= state.cols) return false;
    const t = state.grid[r][c];
    return t === TILE.FLOOR || t === TILE.SAFE || t === TILE.ROAD;
  }

  function canStandAt(wx, wy) {
    const rad = state.player.radius;
    const pts = [
      [wx - rad, wy - rad * 0.55],
      [wx + rad, wy - rad * 0.55],
      [wx - rad, wy + rad * 0.65],
      [wx + rad, wy + rad * 0.65]
    ];
    for (let i = 0; i < pts.length; i++) {
      const c = Math.floor(pts[i][0] / TILE_W);
      const r = Math.floor(pts[i][1] / TILE_H);
      if (!isWalkableTile(c, r)) return false;
    }
    return true;
  }

  function getSoraInsight() {
    const sistem = getSistem();
    const sora = sistem.state && sistem.state.roster && sistem.state.roster.sora;
    return (sora && sora.stats && typeof sora.stats.ins === 'number') ? sora.stats.ins : 5;
  }

  function getLanternRadius() {
    const sistem = getSistem();
    if (typeof sistem.getDerivedStats === 'function') {
      try {
        const derived = sistem.getDerivedStats('sora');
        if (derived && typeof derived.lanternRadius === 'number' && derived.lanternRadius > 20) {
          return derived.lanternRadius;
        }
      } catch (_) {}
    }
    return 135 + getSoraInsight() * 9;
  }

  /** BFS berkinerja tinggi berbasis TypedArray (instan untuk peta 48x48) */
  function computeTilePath(startC, startR, goalC, goalR) {
    if (!isWalkableTile(goalC, goalR)) return [];
    if (startC === goalC && startR === goalR) return [];

    const cols = state.cols;
    const rows = state.rows;
    const total = cols * rows;
    const startIdx = startR * cols + startC;
    const goalIdx = goalR * cols + goalC;

    const ins = getSoraInsight();
    const blockedTrap = new Uint8Array(total);
    for (let i = 0; i < state.objects.length; i++) {
      const o = state.objects[i];
      if (o.type === 'TRAP' && !o.triggered && !o.disarmed && ins >= o.insThreshold) {
        blockedTrap[o.r * cols + o.c] = 1;
      }
    }

    const cameFrom = new Int32Array(total).fill(-1);
    const queue = new Int32Array(total);
    let head = 0, tail = 0;

    cameFrom[startIdx] = startIdx;
    queue[tail++] = startIdx;

    const dC = [0, 0, -1, 1];
    const dR = [-1, 1, 0, 0];
    let found = false;

    while (head < tail) {
      const curr = queue[head++];
      if (curr === goalIdx) {
        found = true;
        break;
      }
      const cc = curr % cols;
      const cr = (curr - cc) / cols;

      for (let i = 0; i < 4; i++) {
        const nc = cc + dC[i];
        const nr = cr + dR[i];
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const nIdx = nr * cols + nc;
        if (cameFrom[nIdx] !== -1) continue;
        if (!isWalkableTile(nc, nr)) continue;
        if (blockedTrap[nIdx] && nIdx !== goalIdx) continue;
        cameFrom[nIdx] = curr;
        queue[tail++] = nIdx;
      }
    }

    if (!found) return [];

    const path = [];
    let cur = goalIdx;
    while (cur !== startIdx && cur >= 0) {
      const c = cur % cols;
      const r = (cur - c) / cols;
      path.push({ x: (c + 0.5) * TILE_W, y: (r + 0.5) * TILE_H });
      cur = cameFrom[cur];
    }
    path.reverse();
    return path;
  }

  function findNearestWalkableAround(c, r, fromC, fromR) {
    if (isWalkableTile(c, r)) return { c: c, r: r };
    const candidates = [
      { c: c, r: r + 1 }, { c: c, r: r - 1 },
      { c: c - 1, r: r }, { c: c + 1, r: r }
    ];
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < candidates.length; i++) {
      const pt = candidates[i];
      if (!isWalkableTile(pt.c, pt.r)) continue;
      const d = Math.hypot(pt.c - fromC, pt.r - fromR);
      if (d < bestDist) {
        bestDist = d;
        best = pt;
      }
    }
    return best;
  }

  function syncPartyCompanions() {
    const sistem = getSistem();
    const party = (sistem.state && sistem.state.world && sistem.state.world.activeParty) || ['sora'];
    const followerIds = party.filter(function (id) { return id && id !== 'sora'; }).slice(0, 3);

    state.companions = followerIds.map(function (id, idx) {
      const existing = state.companions.find(function (c) { return c.id === id; });
      if (existing) return existing;
      return {
        id: id,
        x: state.player.x,
        y: state.player.y + (idx + 1) * 9,
        dir: state.player.dir,
        isMoving: false,
        walkPhase: 0
      };
    });
  }

  function updatePartyTrailing(movedDist) {
    syncPartyCompanions();
    if (movedDist > 0.2) {
      const last = state.pathHistory[0];
      if (!last || Math.hypot(state.player.x - last.x, state.player.y - last.y) >= 3) {
        state.pathHistory.unshift({ x: state.player.x, y: state.player.y, dir: state.player.dir });
        if (state.pathHistory.length > 160) state.pathHistory.pop();
      }
    }

    const stepOffset = 10;
    for (let i = 0; i < state.companions.length; i++) {
      const comp = state.companions[i];
      const histIdx = Math.min((i + 1) * stepOffset, state.pathHistory.length - 1);
      const target = state.pathHistory[histIdx];
      if (!target) continue;

      const dx = target.x - comp.x;
      const dy = target.y - comp.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1.3) {
        comp.x += dx * 0.24;
        comp.y += dy * 0.24;
        comp.isMoving = true;
        comp.walkPhase += dist * 0.14;
        if (Math.abs(dx) > Math.abs(dy)) comp.dir = dx > 0 ? 'RIGHT' : 'LEFT';
        else comp.dir = dy > 0 ? 'DOWN' : 'UP';
      } else {
        comp.isMoving = false;
      }
    }
  }

  function updateFogOfWar() {
    const pc = Math.floor(state.player.x / TILE_W);
    const pr = Math.floor(state.player.y / TILE_H);
    const baseRadius = getLanternRadius();
    const radiusPx = isSafeMapType(state.mapType)
      ? Math.max(baseRadius * 1.4, 240)
      : (state.mapType === 'FLOOR' ? Math.max(baseRadius * 1.2, 200) : baseRadius);
    const radTiles = Math.max(3, Math.ceil(radiusPx / TILE_W) + 1);

    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        if (state.explored[r][c] === 2) state.explored[r][c] = 1;
      }
    }

    for (let r = Math.max(0, pr - radTiles); r <= Math.min(state.rows - 1, pr + radTiles); r++) {
      for (let c = Math.max(0, pc - radTiles); c <= Math.min(state.cols - 1, pc + radTiles); c++) {
        const d = Math.hypot((c - pc) * TILE_W, (r - pr) * TILE_H);
        if (d <= radiusPx * 1.05) {
          state.explored[r][c] = 2;
        }
      }
    }

    const ins = getSoraInsight();
    for (let i = 0; i < state.objects.length; i++) {
      const obj = state.objects[i];
      if (obj.type === 'MINI_DUNGEON_GATE' && !obj.discovered) {
        const dist = Math.hypot((obj.c + 0.5) * TILE_W - state.player.x, (obj.r + 0.5) * TILE_H - state.player.y);
        if (dist <= radiusPx * 0.9 && (ins >= obj.insReq || obj.unlockedByIntel)) {
          obj.discovered = true;
          addFloatingText(obj.c, obj.r, 'Pintu Rahasia Terdeteksi!', '#c084fc');
          uiToast('Insight tinggi mendeteksi pintu Mini Dungeon!', 'info');
          playSFX('ui_click');
        }
      }
    }
  }

  // ==========================================================================
  // 9. DANGER GAUGE, DESA SINGGAH AUTO-REFILL, JEBAKAN & TEMPUR
  // ==========================================================================
  function updateDangerUI() {
    const el = state.dom.dangerFill;
    if (!el) return;
    const pct = isSafeMapType(state.mapType) ? 0 : clamp(state.danger, 0, 100);
    el.style.width = pct.toFixed(1) + '%';

    let color = '#22c55e';
    if (pct >= 80) color = '#ef4444';
    else if (pct >= 50) color = '#eab308';

    el.style.backgroundColor = color;
    el.style.background = color;
    el.style.boxShadow = pct >= 80 ? '0 0 10px rgba(239,68,68,0.85)' : 'none';
  }

  function buildRandomEncounterPayload() {
    const pool = getZoneArchetypes(state.zone);
    function pick() { return pool[Math.floor(Math.random() * pool.length)]; }
    const enemies = [];

    // Komposisi dari ENCOUNTER_WEIGHTS (MOB, MOB_ALT, ELITE)
    const weights = getEncounterWeights();
    const total = weights.reduce(function (acc, w) { return acc + (Number(w.weight) || 0); }, 0) || 1;
    let roll = Math.random() * total;
    let chosen = weights[weights.length - 1];
    for (let i = 0; i < weights.length; i++) {
      roll -= (Number(weights[i].weight) || 0);
      if (roll < 0) { chosen = weights[i]; break; }
    }

    let m1 = null;
    (chosen.composition || ['MOB']).forEach(function (code) {
      if (code === 'ELITE') {
        const elite = pick();
        enemies.push({
          archetypeId: elite.id,
          level: state.floor + 1,
          isElite: true,
          customName: (elite.name || elite.id) + ' (Elite)'
        });
        return;
      }
      if (!m1) m1 = pick();
      if (code === 'MOB_ALT') {
        let m2 = pick();
        if (pool.length > 1) {
          let guard = 0;
          while (m2.id === m1.id && guard++ < 8) m2 = pick();
        }
        enemies.push({ archetypeId: m2.id, level: state.floor });
        return;
      }
      enemies.push({ archetypeId: m1.id, level: state.floor });
    });

    return {
      isBoss: false,
      isRaid: false,
      isDungeon: isDungeonScale(state.mapType),
      canFlee: true,
      zone: state.zone,
      floor: state.floor,
      enemies: enemies
    };
  }

  function triggerRandomEncounter() {
    state.danger = 0;
    updateDangerUI();
    state.flashColor = '#ef4444';
    state.flashAlpha = 0.65;
    playSFX('hit');

    Roaming.pause();
    const payload = buildRandomEncounterPayload();

    startBattleWithFallback(payload, function (result, applied) {
      handleBattleResult(result, null, applied);
    });
  }

  // `applied` = nilai balik Sistem.applyBattleResult (sudah diterapkan oleh Tempur).
  // Fungsi ini TIDAK menerapkan EXP/koin/drop/bos lagi; hanya pesan & alur layar.
  function handleBattleResult(result, sourceObj, applied) {
    const sistem = getSistem();
    const outcome = (result && result.outcome) || 'WIN';

    if (applied && applied.gameOver) {
      // Mode Ironman/Aeterna: save sudah dihapus Sistem; kembali ke layar judul.
      if (global.UI && typeof global.UI.switchScreen === 'function') {
        global.UI.switchScreen('TITLE');
      }
      return;
    }

    if (outcome === 'DEFEAT') {
      if (!applied) uiToast('Party tumbang! Mundur ke Kota Aman...', 'danger');
      // Sesi peta berakhir (Sistem sudah memindah pemain ke kota dan membubarkan party dungeon).
      state.active = false;
      if (typeof state.config.onExitTown === 'function') {
        state.config.onExitTown();
      } else if (global.UI && typeof global.UI.switchScreen === 'function') {
        global.UI.switchScreen('TOWN');
      } else {
        Roaming.start({
          floor: 1, zone: state.zone, mapType: 'TOWN',
          onExitTown: state.config.onExitTown
        });
      }
      return;
    }

    if (outcome === 'WIN') {
      if (sourceObj) {
        if (sourceObj.type === 'MINIBOSS') {
          sourceObj.defeated = true;
          // Mini dungeon selesai dicatat Sistem (penjaga tidak muncul lagi, peti langka terbuka permanen).
          if (sourceObj.mdId) callSistem('markDungeonCleared', sourceObj.mdId);
          const rareChest = state.objects.find(function (o) { return o.id === 'md_rare_chest'; });
          if (rareChest) {
            rareChest.locked = false;
            rareChest.label = 'Buka Peti Langka';
          }
          uiToast('Mini Boss dikalahkan! Peti Langka kini terbuka.', 'success');
        } else if (sourceObj.type === 'BOSS') {
          sourceObj.defeated = true;
          // Bos selesai dicatat oleh Sistem.applyBattleResult (bossClearedId), tidak ditulis lagi di sini.
          const stairs = state.objects.find(function (o) { return o.type === 'STAIRS'; });
          if (stairs) {
            stairs.locked = false;
            stairs.label = 'Naik ke Lantai ' + (state.floor + 1);
          }
          uiToast(sourceObj.bossName + ' ditaklukkan! Jalur naik terbuka.', 'success');
        }
      } else if (applied && applied.message) {
        uiToast(applied.message, 'success');
      } else if (result && (result.expTotal || result.coinsTotal)) {
        uiToast('Menang! +' + (result.expTotal || 0) + ' EXP, +' + (result.coinsTotal || 0) + ' Koin', 'success');
      }
    } else if (outcome === 'FLEE') {
      uiToast((applied && applied.message) || 'Berhasil melarikan diri dari pertempuran.', 'warn');
    }

    state.graceSteps = 2.4;
    if (typeof sistem.save === 'function') sistem.save();
    uiUpdateHUD();
    playBGM(isSafeMapType(state.mapType) ? 'town' : 'explore');
    Roaming.resume();
  }

  function checkTrapStep() {
    const pc = Math.floor(state.player.x / TILE_W);
    const pr = Math.floor(state.player.y / TILE_H);

    for (let i = 0; i < state.objects.length; i++) {
      const obj = state.objects[i];
      if (obj.type !== 'TRAP' || obj.triggered || obj.disarmed) continue;
      if (obj.c === pc && obj.r === pr) {
        obj.triggered = true;
        playSFX('hit');
        state.flashColor = '#f97316';
        state.flashAlpha = 0.45;

        callSistem('markObjectUsed', getMapKey(), obj.id);
        if (obj.trapKind === 'SPIKE') {
          const sistem = getSistem();
          const sora = sistem.state && sistem.state.roster && sistem.state.roster.sora;
          const dmg = Math.max(8, Math.round((sora ? sora.maxHp : 120) * 0.08));
          // Jebakan HP lewat Sistem.adjustHp: HP tidak pernah di bawah 1.
          callSistem('adjustHp', 'sora', -dmg);
          addFloatingText(obj.c, obj.r, '-' + dmg + ' HP (Jebakan!)', '#f87171');
          uiToast('Terkena jebakan duri! Sora kehilangan ' + dmg + ' HP.', 'danger');
          uiUpdateHUD();
        } else {
          state.danger = Math.min(99, state.danger + 35);
          updateDangerUI();
          addFloatingText(obj.c, obj.r, 'Jebakan Alarm! Bahaya +35%', '#facc15');
          uiToast('Jebakan lonceng aktif! Monster sekitar waspada.', 'warn');
        }
      }
    }
  }

  // ==========================================================================
  // 10. INTERAKSI OBJEK KONTEKSTUAL (#btn-roam-act)
  // ==========================================================================
  function isObjectInteractable(obj, ins) {
    if (obj.opened || obj.gathered || obj.defeated || obj.disarmed || obj.triggered) return false;
    if (obj.type === 'MINI_DUNGEON_GATE' && !obj.discovered) return false;
    if (obj.type === 'TRAP' && ins < obj.insThreshold) return false;
    return true;
  }

  function findNearbyInteractable() {
    const px = state.player.x;
    const py = state.player.y;
    const ins = getSoraInsight();
    let best = null;
    let bestDist = 62;

    for (let i = 0; i < state.objects.length; i++) {
      const obj = state.objects[i];
      if (!isObjectInteractable(obj, ins)) continue;
      const ox = (obj.c + 0.5) * TILE_W;
      const oy = (obj.r + 0.5) * TILE_H;
      const dist = Math.hypot(ox - px, oy - py);
      if (dist < bestDist) {
        bestDist = dist;
        best = obj;
      }
    }
    return best;
  }

  function updateActionButton() {
    const btn = state.dom.btnAct;
    if (!btn) return;
    if (state.nearbyObj) {
      btn.disabled = false;
      btn.textContent = state.nearbyObj.label || 'Periksa';
      btn.classList.add('active', 'has-target');
    } else {
      btn.disabled = true;
      btn.textContent = 'Periksa';
      btn.classList.remove('active', 'has-target');
    }
  }

  function executeContextAction() {
    if (!state.active || state.paused) return;
    const obj = state.nearbyObj;
    if (!obj) return;

    const sistem = getSistem();
    const z = state.zone;
    playSFX('ui_click');

    if (obj.type === 'NPC') {
      talkToNpc(obj);
      return;
    }

    if (obj.type === 'FACILITY') {
      if (obj.facility === 'inn') useInn(obj);
      else openUiPanel(obj.panel, obj.tab, obj.label);
      return;
    }

    if (obj.type === 'WARP') {
      useWarpPoint(obj);
      return;
    }

    if (obj.type === 'INSCRIPTION') {
      Roaming.pause();
      sendStoryEvent({ type: 'OBJECT_USED', objectId: obj.id, floor: state.floor, mapType: state.mapType }, function (info) {
        resumeIfVisible();
        if (!info || !info.played) uiToast(obj.fallbackText || 'Tulisan di prasasti sudah pudar.', 'info');
      });
      return;
    }

    // Gerbang kota: langsung ke lantai kota itu (Zona 1: floor_1) titik from_town, tanpa panel dan syarat.
    // Gerbang desa: kembali ke lantai desa itu, titik from_village (depan gerbang desa).
    // Titik bernama yang belum ada di peta lantai jatuh ke spawns.default tanpa galat.
    if (obj.type === 'TOWN_GATE' || obj.type === 'VILLAGE_EXIT') {
      const targetFloor = obj.targetFloor || state.floor;
      uiToast('Memasuki Lantai ' + targetFloor + '...', 'info');
      Roaming.start({
        floor: targetFloor,
        zone: Math.ceil(targetFloor / 10),
        mapType: 'FLOOR',
        spawn: obj.type === 'TOWN_GATE' ? 'from_town' : 'from_village',
        onExitTown: state.config.onExitTown
      });
      return;
    }

    if (obj.type === 'CHEST') {
      if (obj.locked) {
        uiToast('Peti ini masih dijaga musuh kuat!', 'warn');
        return;
      }
      const coins = (obj.rarity === 'LEGEND_MAT' ? 140 : (obj.rarity === 'RARE' ? 85 : 45)) * z;
      const loot = { coins: coins };

      let extraMsg = '';
      if (obj.rarity === 'LEGEND_MAT') {
        loot.materials = [{ id: 'mat_z' + z + '_l', qty: 1 }];
        extraMsg = ' + 1 Material Langka (L)';
      } else if (obj.rarity === 'MATERIAL_E' || obj.rarity === 'RARE') {
        loot.materials = [{ id: 'mat_z' + z + '_e', qty: 1 }];
        extraMsg = ' + 1 Material Elit (E)';
      } else {
        // Isi peti masuk tas (bukan pouch): pouch hanya terisi dari tas di zona aman (D34).
        loot.items = [{ id: 'potion', qty: 1 }];
        extraMsg = ' + 1 Potion';
      }

      // Peti lewat Sistem.grantLoot sumber CHEST: tas tidak muat = peti tetap tertutup, tidak ada yang hilang.
      const got = callSistem('grantLoot', loot, 'CHEST');
      if (got && !got.ok) {
        uiToast(got.message || 'Tas penuh', 'warn');
        return;
      }
      obj.opened = true;
      callSistem('markObjectUsed', getMapKey(), obj.id);

      addFloatingText(obj.c, obj.r, '+' + coins + ' Koin' + extraMsg, '#facc15');
      uiToast('Peti dibuka: +' + coins + ' Koin' + extraMsg, 'success');
      if (typeof sistem.save === 'function') sistem.save();
      uiUpdateHUD();
      return;
    }

    if (obj.type === 'MATERIAL') {
      obj.gathered = true;
      const matKey = 'mat_z' + z + '_' + obj.tier;
      const qty = obj.tier === 'e' ? 1 : 2;
      // Kantong material tanpa batas: sumber MATERIAL selalu masuk.
      callSistem('grantLoot', { materials: [{ id: matKey, qty: qty }] }, 'MATERIAL');
      callSistem('markObjectUsed', getMapKey(), obj.id);
      const labelTier = obj.tier === 'e' ? 'Elit (E)' : 'Umum (U)';
      addFloatingText(obj.c, obj.r, '+' + qty + ' Mat ' + labelTier, '#38bdf8');
      uiToast('Mendapat ' + qty + '× Material ' + labelTier + ' Zona ' + z, 'info');
      if (typeof sistem.save === 'function') sistem.save();
      uiUpdateHUD();
      return;
    }

    if (obj.type === 'TRAP') {
      obj.disarmed = true;
      callSistem('markObjectUsed', getMapKey(), obj.id);
      addFloatingText(obj.c, obj.r, 'Jebakan Dijinakkan!', '#4ade80');
      uiToast('Insight tinggi membantumu menjinakkan jebakan dengan aman.', 'success');
      return;
    }

    if (obj.type === 'ALCOVE') {
      obj.used = true;
      state.danger = Math.max(0, state.danger - 45);
      updateDangerUI();
      if (typeof sistem.autoRefillPouch === 'function') sistem.autoRefillPouch();
      // HP +35% Max HP & FP penuh untuk party aktif yang hidup, lewat Sistem.restoreParty.
      callSistem('restoreParty', { hpPct: 35, fpFull: true });
      addFloatingText(obj.c, obj.r, 'Pulih & Refill Pouch!', '#38bdf8');
      uiToast('Safe Alcove: HP pulih 35%, FP penuh & Pouch terisi ulang.', 'success');
      if (typeof sistem.save === 'function') sistem.save();
      uiUpdateHUD();
      return;
    }

    if (obj.type === 'SEAL') {
      obj.activated = true;
      obj.label = 'Prasasti Aktif';
      Roaming.pause();
      sendStoryEvent({ type: 'OBJECT_USED', objectId: obj.id, floor: state.floor, mapType: state.mapType }, function (info) {
        resumeIfVisible();
        if (!info || !info.played) {
          uiToast('Prasasti Labirin: Prasasti Labirin beresonansi... Aura Boss terasa kuat di sanctum utara.', 'info');
        }
      });
      return;
    }

    if (obj.type === 'MINI_DUNGEON_GATE' || obj.type === 'DUNGEON_GATE') {
      const targetType = obj.targetMapType || 'MINI_DUNGEON';
      Roaming.pause();
      // Gerbang khusus: OBJECT_USED dulu (adegan bila ada), baru masuk peta (ENTER_MAP dikirim Roaming.start).
      sendStoryEvent({ type: 'OBJECT_USED', objectId: obj.id, floor: state.floor, mapType: state.mapType }, function () {
        uiToast('Memasuki ' + targetType.replace('_', ' ') + '...', 'info');
        startWithDungeonParty({
          floor: state.floor,
          zone: state.zone,
          mapType: targetType,
          customMapId: obj.mdId || null,
          onExitTown: state.config.onExitTown
        });
      });
      return;
    }

    if (obj.type === 'EXIT_PORTAL') {
      uiToast('Kembali ke Lantai ' + state.floor, 'info');
      Roaming.start({
        floor: state.floor,
        zone: state.zone,
        mapType: 'FLOOR',
        onExitTown: state.config.onExitTown
      });
      return;
    }

    if (obj.type === 'STAIRS') {
      if (obj.locked) {
        uiToast('Kalahkan Boss penjaga terlebih dahulu untuk membuka jalur naik!', 'warn');
        return;
      }
      const nextFloor = Math.min(100, state.floor + 1);
      const nextZone = Math.ceil(nextFloor / 10);
      if (sistem.state && sistem.state.world) {
        callSistem('reachFloor', nextFloor);
        if (nextZone > (sistem.state.world.zone || 1)) callSistem('enterZone', nextZone);
        callSistem('setLocation', { floor: nextFloor, zone: nextZone });
      }

      let nextMapType = 'FLOOR';
      if (nextFloor % 10 === 0) nextMapType = 'LABYRINTH';
      else if (nextFloor % 10 === 5 && nextZone <= 9) nextMapType = 'DUNGEON_L5';

      uiToast('Menaiki Lantai ' + nextFloor + ' (Zona ' + nextZone + ')...', 'success');
      if (typeof sistem.save === 'function') sistem.save();
      uiUpdateHUD();

      startWithDungeonParty({
        floor: nextFloor,
        zone: nextZone,
        mapType: nextMapType,
        onExitTown: state.config.onExitTown
      });
      return;
    }

    if (obj.type === 'MINIBOSS' || obj.type === 'BOSS') {
      Roaming.pause();

      const isLab = obj.type === 'BOSS' && obj.isLabyrinth;
      const encounter = {
        isBoss: true,
        isRaid: isLab && z >= 5,
        isDungeon: true,
        canFlee: obj.type === 'MINIBOSS',
        zone: z,
        floor: state.floor,
        enemies: [
          obj.type === 'BOSS'
            ? { bossId: obj.bossId, level: state.floor, customName: obj.bossName }
            : { archetypeId: obj.archId, level: state.floor + 1, isMiniBoss: true, customName: obj.bossName }
        ]
      };

      if (obj.type === 'BOSS') {
        encounter.onPhaseGate = makeBossPhaseGate(obj.bossId);
      }

      const startOwnBattle = function () {
        playBGM('boss');
        startBattleWithFallback(encounter, function (result, applied) {
          handleBattleResult(result, obj, applied);
        });
      };

      if (obj.type !== 'BOSS') {
        startOwnBattle();
        return;
      }

      // Ruang bos (K3): adegan bos diputar lebih dulu bila ada pemicu yang cocok. Adegan itu sendiri
      // memulai tempur lewat perintah battle (Tempur.start), jadi Roaming TIDAK memulai tempur kedua.
      sendStoryEvent({
        type: 'OBJECT_USED', objectId: obj.id, floor: state.floor, mapType: state.mapType, bossId: obj.bossId
      }, function (info) {
        if (!info || !info.played) {
          startOwnBattle();
          return;
        }
        const sis = getSistem();
        const clearedList = (sis.state && sis.state.world && sis.state.world.clearedDungeons) || [];
        if (clearedList.indexOf(obj.bossId) !== -1) {
          // Hasil tempur sudah diterapkan Tempur/Sistem; di sini hanya tampilan peta.
          obj.defeated = true;
          const stairs = state.objects.find(function (o) { return o.type === 'STAIRS'; });
          if (stairs) {
            stairs.locked = false;
            stairs.label = 'Naik ke Lantai ' + (state.floor + 1);
          }
        }
        playBGM(isSafeMapType(state.mapType) ? 'town' : 'explore');
        resumeIfVisible();
      });
    }
  }

  function addFloatingText(c, r, text, color) {
    state.floatingTexts.push({
      x: (c + 0.5) * TILE_W,
      y: r * TILE_H,
      text: text,
      color: color || '#ffffff',
      life: 1.7,
      maxLife: 1.7
    });
  }

  // ==========================================================================
  // 11. RENDERING 2.5D (GAYA SEA OF STARS, PIXEL CRISP, LENTERA & MINIMAP)
  // ==========================================================================
  function resizeCanvas() {
    const canvas = state.dom.canvas;
    if (!canvas) return;
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(280, Math.floor(rect.width || canvas.clientWidth || 360));
    const h = Math.max(240, Math.floor(rect.height || canvas.clientHeight || 420));

    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    state.dom.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    state.dom.ctx.imageSmoothingEnabled = false;

    if (!state.lightCanvas) {
      state.lightCanvas = document.createElement('canvas');
      state.lightCtx = state.lightCanvas.getContext('2d');
    }
    if (state.lightCanvas.width !== w || state.lightCanvas.height !== h) {
      state.lightCanvas.width = w;
      state.lightCanvas.height = h;
    }

    if (state.dom.minimap && state.dom.minimapCtx) {
      const mRect = state.dom.minimap.getBoundingClientRect();
      const mw = Math.max(96, Math.floor(mRect.width || state.dom.minimap.clientWidth || 96));
      const mh = Math.max(96, Math.floor(mRect.height || state.dom.minimap.clientHeight || 96));
      if (state.dom.minimap.width !== mw || state.dom.minimap.height !== mh) {
        state.dom.minimap.width = mw;
        state.dom.minimap.height = mh;
      }
      state.dom.minimapCtx.imageSmoothingEnabled = false;
    }
  }

  function drawSoftShadow(ctx, x, y, rx, ry) {
    ctx.save();
    ctx.fillStyle = 'rgba(6, 10, 18, 0.24)';
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y), rx + 3, ry + 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(6, 10, 18, 0.42)';
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawProceduralCharacter(ctx, x, y, charId, dir, walkPhase, isMoving, isLeader) {
    const pal = CHAR_PALETTES[charId] || CHAR_PALETTES.sora;
    const bob = isMoving ? Math.abs(Math.sin(walkPhase)) * 3.5 : Math.sin(state.elapsed * 2.6) * 0.9;
    const footSwing = isMoving ? Math.sin(walkPhase) * 3.5 : 0;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));

    drawSoftShadow(ctx, 0, 4, 11, 5.5);

    if (isLeader) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 4, 15, 7.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.translate(0, -Math.round(bob));

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-5, -2 + Math.round(footSwing * 0.4), 4, 6);
    ctx.fillRect(1, -2 - Math.round(footSwing * 0.4), 4, 6);

    if (pal.weapon) {
      ctx.strokeStyle = pal.weapon;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      if (dir === 'LEFT') {
        ctx.moveTo(5, -22); ctx.lineTo(-9, -4);
      } else if (dir === 'RIGHT') {
        ctx.moveTo(-5, -22); ctx.lineTo(9, -4);
      } else {
        ctx.moveTo(-9, -24); ctx.lineTo(8, -5);
      }
      ctx.stroke();
    }

    ctx.fillStyle = pal.cloak;
    ctx.beginPath();
    ctx.moveTo(-9, -2);
    ctx.lineTo(-7, -18);
    ctx.lineTo(7, -18);
    ctx.lineTo(9, -2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6, -16);
    ctx.lineTo(0, -11);
    ctx.lineTo(6, -16);
    ctx.stroke();

    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(0, -23, 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(0, -24.5, 7, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-6.5, -26, 13, 3.5);

    if (dir !== 'UP') {
      ctx.fillStyle = '#0f172a';
      const eyeOff = dir === 'LEFT' ? -2 : (dir === 'RIGHT' ? 2 : 0);
      ctx.fillRect(-3 + eyeOff, -23, 2, 2);
      ctx.fillRect(1 + eyeOff, -23, 2, 2);
    }

    if (isLeader) {
      const lx = dir === 'LEFT' ? -10 : 10;
      const ly = -11;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Merender karakter menggunakan sprite sheet baku 4x5 (assets/sprites/char_<id>.png)
   * dengan fallback prosedural otomatis bila gambar 404.
   */
  function drawCharacter(ctx, x, y, charId, dir, walkPhase, isMoving, isLeader) {
    const entry = getSpriteEntry('char_' + charId, 'assets/sprites/char_' + charId + '.png');
    if (entry.status === 'ready' && entry.img) {
      const img = entry.img;
      const cellW = img.naturalWidth / CHAR_SHEET_COLS;
      const cellH = img.naturalHeight / CHAR_SHEET_ROWS;
      const dirRow = { DOWN: 0, LEFT: 1, RIGHT: 2, UP: 3 }[dir] || 0;
      const frameCol = isMoving ? (Math.floor(walkPhase) % CHAR_SHEET_COLS) : 0;

      const drawH = 52;
      const drawW = Math.round(drawH * (cellW / cellH));
      const sx = Math.floor(frameCol * cellW);
      const sy = Math.floor(dirRow * cellH);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      drawSoftShadow(ctx, x, y + 4, 12, 6);
      if (isLeader) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(Math.round(x), Math.round(y + 4), 15, 7.2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.drawImage(
        img,
        sx, sy, Math.floor(cellW), Math.floor(cellH),
        Math.round(x - drawW / 2), Math.round(y - drawH + 8), drawW, drawH
      );
      ctx.restore();
    } else {
      drawProceduralCharacter(ctx, x, y, charId, dir, walkPhase, isMoving, isLeader);
    }
  }

  /** Merender monster Boss/Mini-Boss (grid 4x4 + fallback prosedural) */
  function drawMonsterEntity(ctx, x, y, archId, isBoss, pulse) {
    const entry = getSpriteEntry('mon_' + archId, 'assets/sprites/mon_' + archId + '.png');
    const scale = isBoss ? 1.45 : 1.12;

    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));

    drawSoftShadow(ctx, 0, 4, 15 * scale, 7 * scale);
    ctx.strokeStyle = isBoss ? 'rgba(239, 68, 68, 0.78)' : 'rgba(192, 132, 252, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 4, (16 + pulse * 3) * scale, (8 + pulse * 1.4) * scale, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (entry.status === 'ready' && entry.img) {
      const img = entry.img;
      const cellW = img.naturalWidth / MON_SHEET_COLS;
      const cellH = img.naturalHeight / MON_SHEET_ROWS;
      const frame = Math.floor(state.elapsed * 4) % MON_SHEET_COLS;
      const drawSize = Math.round(52 * scale);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        img,
        Math.floor(frame * cellW), 0, Math.floor(cellW), Math.floor(cellH),
        -Math.round(drawSize / 2), -drawSize + 8, drawSize, drawSize
      );
      ctx.restore();
      return;
    }

    const arch = FALLBACK_ARCHETYPES.find(function (a) { return a.id === archId; }) || FALLBACK_ARCHETYPES[0];
    const hover = Math.sin(state.elapsed * 3.5) * 3;
    ctx.translate(0, -Math.round(hover));
    ctx.scale(scale, scale);

    ctx.fillStyle = arch.color || '#dc2626';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(15, -18);
    ctx.lineTo(11, -2);
    ctx.lineTo(-11, -2);
    ctx.lineTo(-15, -18);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isBoss ? '#facc15' : '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-10, -26); ctx.lineTo(-16, -38); ctx.lineTo(-4, -30);
    ctx.moveTo(10, -26); ctx.lineTo(16, -38); ctx.lineTo(4, -30);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-6, -21, 4, 3);
    ctx.fillRect(2, -21, 4, 3);
    ctx.restore();
  }

  function drawStaticProp(ctx, prop, tsEntry, theme, pulse) {
    const x = Math.round((prop.c + 0.5) * TILE_W);
    const y = Math.round((prop.r + 0.5) * TILE_H);

    if (prop.kind === 'TREE') {
      drawSoftShadow(ctx, x, y + 6, 18, 9);
      if (drawTilesetCell(ctx, tsEntry, 0, 2, x - 26, y - 46, 52, 54)) return;

      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(x - 5, y - 14, 10, 18);
      ctx.fillStyle = theme.wallFront;
      ctx.beginPath();
      ctx.arc(x, y - 24, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.wallTop;
      ctx.beginPath();
      ctx.arc(x - 3, y - 28, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = theme.wallTrim;
      ctx.beginPath();
      ctx.arc(x - 6, y - 32, 8, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (prop.kind === 'ROCK') {
      drawSoftShadow(ctx, x, y + 4, 15, 7);
      if (drawTilesetCell(ctx, tsEntry, 1, 2, x - 22, y - 32, 44, 40)) return;

      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(x - 15, y + 3);
      ctx.lineTo(x - 10, y - 14);
      ctx.lineTo(x + 4, y - 17);
      ctx.lineTo(x + 15, y - 6);
      ctx.lineTo(x + 13, y + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x - 6, y - 13, 10, 4);
      return;
    }

    if (prop.kind === 'TORCH' || prop.kind === 'LAMP') {
      drawSoftShadow(ctx, x, y + 4, 7, 3.5);
      if (drawTilesetCell(ctx, tsEntry, 5, 2, x - 16, y - 36, 32, 40)) {
        ctx.fillStyle = 'rgba(253, 224, 71, ' + (0.65 + pulse * 0.3) + ')';
        ctx.beginPath();
        ctx.arc(x, y - 26, 4 + pulse * 1.5, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      ctx.fillStyle = prop.kind === 'LAMP' ? '#334155' : '#6b4226';
      ctx.fillRect(x - 2, y - 24, 4, 26);
      if (prop.kind === 'LAMP') {
        ctx.fillStyle = '#475569';
        ctx.fillRect(x - 6, y - 27, 12, 4);
      }
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(x, y - 27 - pulse, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(x, y - 28 - pulse, 3, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (prop.kind === 'BELL_MONUMENT') {
      drawSoftShadow(ctx, x, y + 8, 28, 12);
      if (drawTilesetCell(ctx, tsEntry, 3, 3, x - 28, y - 56, 56, 64)) return;

      ctx.fillStyle = '#64748b';
      ctx.fillRect(x - 20, y - 8, 40, 14);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x - 14, y - 44, 5, 36);
      ctx.fillRect(x + 9, y - 44, 5, 36);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x - 18, y - 48, 36, 6);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(x, y - 34, 9, Math.PI, 0);
      ctx.lineTo(x + 11, y - 22);
      ctx.lineTo(x - 11, y - 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x - 3, y - 38, 3, 12);
    }
  }

  function drawMapObject(ctx, obj, tsEntry, pulse) {
    const x = Math.round((obj.c + 0.5) * TILE_W);
    const y = Math.round((obj.r + 0.5) * TILE_H);
    const ins = getSoraInsight();

    if (obj.type === 'NPC') {
      drawCharacter(ctx, x, y, obj.charId || 'npc_villager', obj.dir || 'DOWN', 0, false, false);
      const isQuestNpc = obj.id && obj.id.indexOf('sq') !== -1;
      ctx.fillStyle = isQuestNpc ? '#facc15' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(x, y - 38 - Math.round(pulse * 3), 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isQuestNpc ? '!' : '·', x, y - 35 - Math.round(pulse * 3));
      return;
    }

    if (obj.type === 'FACILITY') {
      drawSoftShadow(ctx, x, y + 4, 15, 7);
      if (drawTilesetCell(ctx, tsEntry, 5, 3, x - 20, y - 34, 40, 40)) return;

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x - 14, y - 24, 28, 20);
      ctx.strokeStyle = obj.markerColor || '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 14, y - 24, 28, 20);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x - 2, y - 4, 4, 8);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const icon = obj.tab === 'TEMPA' ? '⚒' : (obj.panel === 'quest' ? '!' : (obj.facility === 'inn' ? '☾' : '★'));
      ctx.fillText(icon, x, y - 10);
      return;
    }

    if (obj.type === 'TOWN_GATE') {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(239, 68, 68, ' + (0.22 + pulse * 0.2) + ')';
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fecaca';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▲', 0, 4 - Math.round(pulse * 3));
      ctx.restore();
      return;
    }

    if (obj.type === 'VILLAGE_EXIT') {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(74, 222, 128, ' + (0.20 + pulse * 0.2) + ')';
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dcfce7';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▼', 0, 4 + Math.round(pulse * 3));
      ctx.restore();
      return;
    }

    if (obj.type === 'WARP') {
      drawSoftShadow(ctx, x, y + 4, 13, 6);
      ctx.save();
      ctx.translate(x, y - Math.round(pulse * 4));
      ctx.fillStyle = 'rgba(103, 232, 249, 0.85)';
      ctx.strokeStyle = '#ecfeff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(9, -14);
      ctx.lineTo(0, 0);
      ctx.lineTo(-9, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (obj.type === 'INSCRIPTION') {
      drawSoftShadow(ctx, x, y + 4, 12, 6);
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-10, -20, 20, 22);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-10, -20, 20, 22);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('≡', 0, -5);
      ctx.restore();
      return;
    }

    if (obj.type === 'TRAP') {
      if (obj.disarmed) return;
      const dist = Math.hypot(x - state.player.x, y - state.player.y);
      const visible = obj.triggered || ins >= obj.insThreshold;
      const faintHint = !visible && dist < 76;
      if (!visible && !faintHint) return;

      ctx.save();
      ctx.translate(x, y);
      if (obj.triggered) {
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(-10, -6, 20, 12);
      } else if (visible) {
        ctx.strokeStyle = 'rgba(248, 113, 113, ' + (0.65 + pulse * 0.35) + ')';
        ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
        ctx.lineWidth = 1.8;
        ctx.fillRect(-13, -9, 26, 18);
        ctx.strokeRect(-13, -9, 26, 18);
        ctx.fillStyle = '#fca5a5';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', 0, 4);
      } else {
        ctx.fillStyle = 'rgba(248, 113, 113, 0.18)';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (obj.type === 'MINI_DUNGEON_GATE' || obj.type === 'DUNGEON_GATE') {
      if (obj.type === 'MINI_DUNGEON_GATE' && !obj.discovered) return;
      drawSoftShadow(ctx, x, y + 4, 16, 8);
      if (drawTilesetCell(ctx, tsEntry, 2, 3, x - 24, y - 40, 48, 48)) return;

      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#3b0764';
      ctx.strokeStyle = obj.type === 'DUNGEON_GATE' ? '#ef4444' : '#c084fc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -14, 15, Math.PI, 0);
      ctx.lineTo(15, 4);
      ctx.lineTo(-15, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(192, 132, 252, ' + (0.45 + pulse * 0.35) + ')';
      ctx.beginPath();
      ctx.ellipse(0, -7, 8, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (obj.type === 'CHEST') {
      drawSoftShadow(ctx, x, y + 4, 14, 6);
      const colIdx = obj.opened ? 4 : 3;
      if (drawTilesetCell(ctx, tsEntry, colIdx, 2, x - 20, y - 30, 40, 38)) return;

      ctx.save();
      ctx.translate(x, y);
      const bodyColor = obj.rarity === 'LEGEND_MAT' ? '#7e22ce' : (obj.rarity === 'RARE' ? '#1d4ed8' : '#92400e');
      ctx.fillStyle = obj.opened ? '#475569' : bodyColor;
      ctx.fillRect(-12, -14, 24, 16);
      ctx.strokeStyle = obj.opened ? '#94a3b8' : '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(-12, -14, 24, 16);
      if (!obj.opened) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-3, -8, 6, 5);
      }
      ctx.restore();
      return;
    }

    if (obj.type === 'MATERIAL') {
      if (obj.gathered) return;
      drawSoftShadow(ctx, x, y + 4, 10, 5);
      if (drawTilesetCell(ctx, tsEntry, 0, 3, x - 18, y - 28, 36, 36)) return;

      ctx.save();
      ctx.translate(x, y);
      const col = obj.tier === 'e' ? '#c084fc' : '#facc15';
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, -16 - Math.round(pulse * 2));
      ctx.lineTo(8, -4);
      ctx.lineTo(0, 4);
      ctx.lineTo(-8, -4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (obj.type === 'STAIRS') {
      if (drawTilesetCell(ctx, tsEntry, 1, 3, x - 22, y - 24, 44, 38)) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = obj.locked ? '#334155' : '#7f1d1d';
      ctx.fillRect(-16, -14, 32, 24);
      ctx.strokeStyle = obj.locked ? '#94a3b8' : '#f87171';
      ctx.lineWidth = 2;
      ctx.strokeRect(-16, -14, 32, 24);
      ctx.fillStyle = obj.locked ? '#64748b' : '#fca5a5';
      for (let s = 0; s < 4; s++) {
        ctx.fillRect(-12 + s * 2, -10 + s * 5, 24 - s * 4, 3);
      }
      ctx.restore();
      return;
    }

    if (obj.type === 'ALCOVE') {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = 'rgba(56, 189, 248, ' + (0.55 + pulse * 0.35) + ')';
      ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.arc(0, -8 - pulse * 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (obj.type === 'EXIT_PORTAL') {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = '#34d399';
      ctx.fillStyle = 'rgba(52, 211, 153, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (obj.type === 'SEAL') {
      drawSoftShadow(ctx, x, y + 4, 12, 6);
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = obj.activated ? '#4c1d95' : '#334155';
      ctx.fillRect(-9, -24, 18, 26);
      ctx.strokeStyle = obj.activated ? '#e879f9' : '#94a3b8';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-9, -24, 18, 26);
      ctx.restore();
      return;
    }

    if ((obj.type === 'BOSS' || obj.type === 'MINIBOSS') && !obj.defeated) {
      drawMonsterEntity(ctx, x, y, obj.archId || 'arch_colossus', obj.type === 'BOSS', pulse);
    }
  }

  function renderMainCanvas() {
    const ctx = state.dom.ctx;
    const canvas = state.dom.canvas;
    if (!ctx || !canvas) return;

    ctx.imageSmoothingEnabled = false;
    const vw = canvas.clientWidth || 360;
    const vh = canvas.clientHeight || 420;
    const theme = getTheme(state.zone);
    const tsEntry = getTilesetEntry(state.zone);
    const pulse = (Math.sin(state.elapsed * 4.2) + 1) * 0.5;

    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, vw, vh);

    const camX = Math.round(state.camera.x);
    const camY = Math.round(state.camera.y);

    const startC = Math.max(0, Math.floor(camX / TILE_W) - 1);
    const endC = Math.min(state.cols - 1, Math.ceil((camX + vw) / TILE_W) + 1);
    const startR = Math.max(0, Math.floor(camY / TILE_H) - 1);
    const endR = Math.min(state.rows - 1, Math.ceil((camY + vh) / TILE_H) + 2);

    ctx.save();
    ctx.translate(-camX, -camY);

    // Lapisan 1: Ubin Lantai 2.5D (Tileset 6x4 baris 0 + fallback prosedural)
    for (let r = startR; r <= endR; r++) {
      for (let c = startC; c <= endC; c++) {
        const t = state.grid[r][c];
        const tx = c * TILE_W;
        const ty = r * TILE_H;
        const s = state.decoSeed[r][c];

        if (t === TILE.WATER) {
          if (!drawTilesetCell(ctx, tsEntry, 5, 0, tx, ty, TILE_W, TILE_H)) {
            ctx.fillStyle = ((c + r) % 2 === 0) ? theme.waterA : theme.waterB;
            ctx.fillRect(tx, ty, TILE_W, TILE_H);
            const shimmer = Math.sin(state.elapsed * 3 + c + r) * 3;
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.fillRect(tx + 10 + Math.round(shimmer), ty + 14, 14, 2);
          }
          continue;
        }

        if (t !== TILE.WALL && t !== TILE.BUILDING) {
          let tsCol = ((c + r) % 2 === 0) ? 0 : 1;
          if (t === TILE.ROAD) tsCol = 2;
          else if (t === TILE.SAFE) tsCol = 3;
          else if (s > 0.88) tsCol = 4;

          if (!drawTilesetCell(ctx, tsEntry, tsCol, 0, tx, ty, TILE_W, TILE_H)) {
            if (t === TILE.SAFE) {
              ctx.fillStyle = theme.safeTile;
            } else if (t === TILE.ROAD) {
              ctx.fillStyle = ((c + r) % 2 === 0) ? theme.roadA : theme.roadB;
            } else {
              ctx.fillStyle = ((c + r) % 2 === 0) ? theme.floorA : theme.floorB;
            }
            ctx.fillRect(tx, ty, TILE_W, TILE_H);

            ctx.strokeStyle = theme.floorSeam;
            ctx.lineWidth = 1;
            ctx.strokeRect(tx + 0.5, ty + 0.5, TILE_W - 1, TILE_H - 1);

            if (t === TILE.SAFE && s > 0.72) {
              ctx.fillStyle = 'rgba(120, 224, 178, 0.14)';
              ctx.fillRect(tx + 6, ty + 6, TILE_W - 12, TILE_H - 12);
            } else if (t === TILE.FLOOR) {
              if (s > 0.84) {
                ctx.fillStyle = 'rgba(168, 240, 140, 0.24)';
                ctx.fillRect(tx + 10, ty + 10, 4, 6);
                ctx.fillRect(tx + 15, ty + 12, 4, 5);
              } else if (s < 0.12) {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
                ctx.fillRect(tx + 24, ty + 20, 10, 4);
              }
            }
          }

          if (r > 0 && (state.grid[r - 1][c] === TILE.WALL || state.grid[r - 1][c] === TILE.BUILDING)) {
            ctx.fillStyle = 'rgba(8, 12, 20, 0.30)';
            ctx.fillRect(tx, ty, TILE_W, 9);
          }
        }
      }
    }

    // Lapisan 2: Penanda Tap-to-Move
    if (state.tapMarker && state.tapMarker.life > 0) {
      const m = state.tapMarker;
      const ratio = m.life / 0.9;
      ctx.strokeStyle = 'rgba(250, 204, 21, ' + ratio.toFixed(2) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(m.x, m.y, 14 * (1.25 - ratio * 0.45), 9 * (1.25 - ratio * 0.45), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Lapisan 3: Objek datar menempel lantai
    for (let i = 0; i < state.objects.length; i++) {
      const obj = state.objects[i];
      if (obj.type === 'TRAP' || obj.type === 'ALCOVE' || obj.type === 'EXIT_PORTAL' ||
          obj.type === 'STAIRS' || obj.type === 'TOWN_GATE') {
        drawMapObject(ctx, obj, tsEntry, pulse);
      }
    }

    // Lapisan 4: Y-Sort dinding/gedung 2.5D, prop tegak, NPC, objek & party
    const renderQueue = [];
    const propTiles = new Set();
    for (let i = 0; i < state.props.length; i++) {
      const pr = state.props[i];
      if (pr.solid) propTiles.add(pr.c + ',' + pr.r);
    }

    for (let r = startR; r <= endR; r++) {
      for (let c = startC; c <= endC; c++) {
        const t = state.grid[r][c];
        if (t === TILE.WALL && !propTiles.has(c + ',' + r)) {
          (function (wc, wr) {
            renderQueue.push({
              y: (wr + 1) * TILE_H,
              draw: function () {
                const tx = wc * TILE_W;
                const ty = wr * TILE_H;
                if (!drawTilesetCell(ctx, tsEntry, isDungeonScale(state.mapType) ? 2 : 1, 1, tx, ty - WALL_EXTRUDE, TILE_W, TILE_H + WALL_EXTRUDE)) {
                  ctx.fillStyle = theme.wallFront;
                  ctx.fillRect(tx, ty - WALL_EXTRUDE + TILE_H - 14, TILE_W, WALL_EXTRUDE + 14);
                  ctx.fillStyle = theme.wallTop;
                  ctx.fillRect(tx, ty - WALL_EXTRUDE, TILE_W, TILE_H - 12);
                  ctx.fillStyle = theme.wallTrim;
                  ctx.fillRect(tx, ty - WALL_EXTRUDE + TILE_H - 14, TILE_W, 2);
                }
              }
            });
          })(c, r);
        } else if (t === TILE.BUILDING) {
          (function (bc, br) {
            renderQueue.push({
              y: (br + 1) * TILE_H,
              draw: function () {
                const tx = bc * TILE_W;
                const ty = br * TILE_H;
                const isSouthEdge = br + 1 < state.rows && state.grid[br + 1][bc] !== TILE.BUILDING;
                if (!drawTilesetCell(ctx, tsEntry, isSouthEdge ? 3 : 4, 1, tx, ty - WALL_EXTRUDE, TILE_W, TILE_H + WALL_EXTRUDE)) {
                  ctx.fillStyle = theme.buildingWall;
                  ctx.fillRect(tx, ty - WALL_EXTRUDE + TILE_H - 12, TILE_W, WALL_EXTRUDE + 12);
                  ctx.fillStyle = theme.buildingRoof;
                  ctx.fillRect(tx, ty - WALL_EXTRUDE, TILE_W, TILE_H - 10);
                  ctx.fillStyle = theme.buildingTrim;
                  ctx.fillRect(tx, ty - WALL_EXTRUDE + TILE_H - 12, TILE_W, 2);
                  if (isSouthEdge) {
                    ctx.fillStyle = '#fde68a';
                    ctx.fillRect(tx + 16, ty + 4, 16, 10);
                    ctx.strokeStyle = '#5c3c24';
                    ctx.lineWidth = 1.5;
                    ctx.strokeRect(tx + 16, ty + 4, 16, 10);
                  }
                }
              }
            });
          })(c, r);
        }
      }
    }

    for (let i = 0; i < state.props.length; i++) {
      const pr = state.props[i];
      if (pr.c < startC - 1 || pr.c > endC + 1 || pr.r < startR - 1 || pr.r > endR + 1) continue;
      (function (item) {
        renderQueue.push({
          y: (item.r + 0.65) * TILE_H,
          draw: function () { drawStaticProp(ctx, item, tsEntry, theme, pulse); }
        });
      })(pr);
    }

    for (let i = 0; i < state.objects.length; i++) {
      const obj = state.objects[i];
      if (obj.type === 'TRAP' || obj.type === 'ALCOVE' || obj.type === 'EXIT_PORTAL' ||
          obj.type === 'STAIRS' || obj.type === 'TOWN_GATE') continue;
      if (obj.c < startC - 1 || obj.c > endC + 1 || obj.r < startR - 1 || obj.r > endR + 1) continue;
      (function (item) {
        renderQueue.push({
          y: (item.r + 0.6) * TILE_H,
          draw: function () { drawMapObject(ctx, item, tsEntry, pulse); }
        });
      })(obj);
    }

    for (let i = 0; i < state.companions.length; i++) {
      const comp = state.companions[i];
      (function (cm) {
        renderQueue.push({
          y: cm.y,
          draw: function () {
            drawCharacter(ctx, cm.x, cm.y, cm.id, cm.dir, cm.walkPhase, cm.isMoving, false);
          }
        });
      })(comp);
    }

    renderQueue.push({
      y: state.player.y,
      draw: function () {
        drawCharacter(ctx, state.player.x, state.player.y, 'sora', state.player.dir, state.player.walkPhase, state.player.isMoving, true);
      }
    });

    renderQueue.sort(function (a, b) { return a.y - b.y; });
    for (let i = 0; i < renderQueue.length; i++) {
      renderQueue[i].draw();
    }

    // Lapisan 5: Sorotan label interaksi kontekstual di atas target
    if (state.nearbyObj) {
      const ox = Math.round((state.nearbyObj.c + 0.5) * TILE_W);
      const oy = Math.round((state.nearbyObj.r + 0.5) * TILE_H - 34 - pulse * 4);
      const label = state.nearbyObj.label || 'Periksa';
      ctx.font = 'bold 11px system-ui, sans-serif';
      const tw = Math.ceil(ctx.measureText(label).width) + 16;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(ox - tw / 2, oy - 12, tw, 20, 6);
      else ctx.rect(ox - tw / 2, oy - 12, tw, 20);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.fillText(label, ox, oy + 2);
    }

    // Lapisan 6: Teks mengambang
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      const alpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000000';
      ctx.fillText(ft.text, ft.x + 1, ft.y - (1 - alpha) * 28 + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y - (1 - alpha) * 28);
      ctx.restore();
    }

    ctx.restore();

    // Lapisan 7: Pencahayaan Lentera Sora & Obor Desa/Dungeon
    renderLightingOverlay(ctx, vw, vh, camX, camY, theme);

    // Lapisan 8: Partikel Ambient Zona
    renderAmbientParticles(ctx);

    // Lapisan 9: Label Lokasi Ringkas di Pojok Kiri Atas
    ctx.save();
    const locTitle = state.mapType === 'TOWN'
      ? getTownName(state.zone) + ' · Kota Aman (L' + state.floor + ')'
      : state.mapType === 'VILLAGE'
      ? 'Desa Lantai ' + state.floor + ' · Zona Aman'
      : 'L' + state.floor + ' · Z' + state.zone + ' ' + theme.name +
        (state.mapType === 'FLOOR' ? '' : ' [' + state.mapType.replace('_', ' ') + ']');
    ctx.font = '600 11px system-ui, sans-serif';
    const boxW = Math.min(vw - 120, Math.ceil(ctx.measureText(locTitle).width) + 18);
    ctx.fillStyle = 'rgba(10, 15, 28, 0.68)';
    ctx.fillRect(8, 8, boxW, 24);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.30)';
    ctx.strokeRect(8, 8, boxW, 24);
    ctx.fillStyle = '#f1f5f9';
    ctx.textAlign = 'left';
    ctx.fillText(locTitle, 16, 24);
    ctx.restore();

    // Fallback Minimap di pojok kanan atas kanvas utama bila #minimap tidak ada di DOM
    if (!state.dom.minimapCtx) {
      renderMinimapOnContext(ctx, vw - 108, 10, 98, 98);
    }

    // Lapisan 10: Efek kilat layar
    if (state.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = state.flashAlpha;
      ctx.fillStyle = state.flashColor;
      ctx.fillRect(0, 0, vw, vh);
      ctx.restore();
    }
  }

  function renderLightingOverlay(ctx, vw, vh, camX, camY, theme) {
    const lctx = state.lightCtx;
    if (!lctx) return;

    const sx = state.player.x - camX;
    const sy = state.player.y - camY - 10;
    const flicker = Math.sin(state.elapsed * 7.2) * 3.2 + Math.cos(state.elapsed * 12.6) * 1.4;
    const radius = Math.max(90, getLanternRadius() + flicker);

    const darkness = isSafeMapType(state.mapType)
      ? theme.townDarkness
      : (isDungeonScale(state.mapType) ? theme.dungeonDarkness : theme.floorDarkness);

    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, vw, vh);
    lctx.fillStyle = 'rgba(6, 10, 20, ' + darkness + ')';
    lctx.fillRect(0, 0, vw, vh);

    lctx.globalCompositeOperation = 'destination-out';
    const grad = lctx.createRadialGradient(sx, sy, radius * 0.16, sx, sy, radius);
    grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    grad.addColorStop(0.68, 'rgba(0, 0, 0, 0.85)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    lctx.fillStyle = grad;
    lctx.beginPath();
    lctx.arc(sx, sy, radius, 0, Math.PI * 2);
    lctx.fill();

    for (let i = 0; i < state.torches.length; i++) {
      const t = state.torches[i];
      const tx = (t.c + 0.5) * TILE_W - camX;
      const ty = (t.r + 0.5) * TILE_H - camY - 12;
      const tr = (t.radius || 105) + flicker * 0.7;
      if (tx < -tr || tx > vw + tr || ty < -tr || ty > vh + tr) continue;
      const tg = lctx.createRadialGradient(tx, ty, tr * 0.15, tx, ty, tr);
      tg.addColorStop(0, 'rgba(0,0,0,0.95)');
      tg.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = tg;
      lctx.beginPath();
      lctx.arc(tx, ty, tr, 0, Math.PI * 2);
      lctx.fill();
    }

    ctx.drawImage(state.lightCanvas, 0, 0, vw, vh);

    ctx.save();
    const warm = ctx.createRadialGradient(sx, sy, 4, sx, sy, radius * 0.72);
    warm.addColorStop(0, theme.lanternTint + '0.20)');
    warm.addColorStop(0.55, theme.lanternTint + '0.07)');
    warm.addColorStop(1, theme.lanternTint + '0)');
    ctx.fillStyle = warm;
    ctx.beginPath();
    ctx.arc(sx, sy, radius * 0.72, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < state.torches.length; i++) {
      const t = state.torches[i];
      const tx = (t.c + 0.5) * TILE_W - camX;
      const ty = (t.r + 0.5) * TILE_H - camY - 14;
      const tr = (t.radius || 105) * 0.65;
      if (tx < -tr || tx > vw + tr || ty < -tr || ty > vh + tr) continue;
      const wg = ctx.createRadialGradient(tx, ty, 2, tx, ty, tr);
      wg.addColorStop(0, 'rgba(255, 200, 110, 0.24)');
      wg.addColorStop(1, 'rgba(255, 180, 90, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderAmbientParticles(ctx) {
    ctx.save();
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      if (p.type === 'FIREFLY') {
        const glow = 0.35 + (Math.sin(p.phase * 1.6) + 1) * 0.32;
        ctx.globalAlpha = glow * 0.45;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = glow;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'LEAF' || p.type === 'PETAL') {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.phase);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'CLOUD') {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * Merender minimap dengan skala otomatis (fit-contain + padding) untuk
   * TOWN (28x28), FLOOR (48x48), dan DUNGEON (38x38) tanpa terpotong atau meluber.
   */
  function renderMinimapOnContext(mctx, ox, oy, mw, mh) {
    mctx.save();
    mctx.imageSmoothingEnabled = false;

    mctx.beginPath();
    mctx.rect(ox, oy, mw, mh);
    mctx.clip();

    mctx.fillStyle = '#070b14';
    mctx.fillRect(ox, oy, mw, mh);

    const pad = 3;
    const innerW = Math.max(8, mw - pad * 2);
    const innerH = Math.max(8, mh - pad * 2);
    const scale = Math.min(innerW / state.cols, innerH / state.rows);
    const drawW = state.cols * scale;
    const drawH = state.rows * scale;
    const offX = ox + (mw - drawW) * 0.5;
    const offY = oy + (mh - drawH) * 0.5;
    const tileStep = Math.max(1, Math.ceil(scale));
    const ins = getSoraInsight();

    for (let r = 0; r < state.rows; r++) {
      const py = Math.floor(offY + r * scale);
      for (let c = 0; c < state.cols; c++) {
        const vis = state.explored[r][c];
        if (vis === 0) continue;

        const t = state.grid[r][c];
        if (t === TILE.WALL) {
          mctx.fillStyle = vis === 2 ? '#334155' : '#1e293b';
        } else if (t === TILE.BUILDING) {
          mctx.fillStyle = vis === 2 ? '#92400e' : '#5c2d16';
        } else if (t === TILE.WATER) {
          mctx.fillStyle = '#1d4ed8';
        } else if (t === TILE.SAFE) {
          mctx.fillStyle = vis === 2 ? '#22c55e' : '#15803d';
        } else if (t === TILE.ROAD) {
          mctx.fillStyle = vis === 2 ? '#cbd5e1' : '#64748b';
        } else {
          mctx.fillStyle = vis === 2 ? '#94a3b8' : '#475569';
        }
        mctx.fillRect(Math.floor(offX + c * scale), py, tileStep, tileStep);
      }
    }

    const dotSize = Math.max(2.6, Math.min(4.5, scale * 1.15));
    for (let i = 0; i < state.objects.length; i++) {
      const obj = state.objects[i];
      if (obj.opened || obj.gathered || obj.defeated || obj.disarmed) continue;
      if (state.explored[obj.r][obj.c] === 0) continue;
      if (obj.type === 'MINI_DUNGEON_GATE' && !obj.discovered) continue;
      if (obj.type === 'TRAP' && ins < obj.insThreshold && !obj.triggered) continue;

      let col = '#facc15';
      if (obj.type === 'NPC' || obj.type === 'FACILITY' || obj.type === 'ALCOVE') {
        col = obj.type === 'NPC' ? '#38bdf8' : '#22c55e';
      } else if (obj.type === 'STAIRS' || obj.type === 'TOWN_GATE' || obj.type === 'EXIT_PORTAL' ||
                 obj.type === 'BOSS' || obj.type === 'MINIBOSS' ||
                 obj.type === 'DUNGEON_GATE' || obj.type === 'MINI_DUNGEON_GATE') {
        col = '#ef4444';
      } else if (obj.type === 'TRAP') {
        col = '#fb923c';
      }

      const mx = clamp(offX + (obj.c + 0.5) * scale, ox + 2, ox + mw - 2);
      const my = clamp(offY + (obj.r + 0.5) * scale, oy + 2, oy + mh - 2);
      mctx.fillStyle = col;
      mctx.fillRect(Math.round(mx - dotSize * 0.5), Math.round(my - dotSize * 0.5), Math.ceil(dotSize), Math.ceil(dotSize));
    }

    const px = clamp(offX + (state.player.x / TILE_W) * scale, ox + 3, ox + mw - 3);
    const py = clamp(offY + (state.player.y / TILE_H) * scale, oy + 3, oy + mh - 3);
    mctx.fillStyle = '#38bdf8';
    mctx.beginPath();
    mctx.arc(px, py, 3.2, 0, Math.PI * 2);
    mctx.fill();
    mctx.fillStyle = '#ffffff';
    mctx.beginPath();
    mctx.arc(px, py, 1.9, 0, Math.PI * 2);
    mctx.fill();

    mctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
    mctx.lineWidth = 1;
    mctx.strokeRect(ox + 0.5, oy + 0.5, mw - 1, mh - 1);
    mctx.restore();
  }

  function renderMinimap() {
    if (!state.dom.minimapCtx || !state.dom.minimap) return;
    renderMinimapOnContext(state.dom.minimapCtx, 0, 0, state.dom.minimap.width, state.dom.minimap.height);
  }

  // ==========================================================================
  // 12. UPDATE LOOP 60 FPS
  // ==========================================================================
  function update(dt) {
    state.elapsed += dt;
    if (state.graceSteps > 0) state.graceSteps = Math.max(0, state.graceSteps - dt);
    if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - dt * 1.8);
    if (state.tapMarker) {
      state.tapMarker.life -= dt;
      if (state.tapMarker.life <= 0) state.tapMarker = null;
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      state.floatingTexts[i].life -= dt;
      if (state.floatingTexts[i].life <= 0) state.floatingTexts.splice(i, 1);
    }

    let dx = 0, dy = 0;
    if (state.inputDirs.LEFT) dx -= 1;
    if (state.inputDirs.RIGHT) dx += 1;
    if (state.inputDirs.UP) dy -= 1;
    if (state.inputDirs.DOWN) dy += 1;

    if (dx !== 0 || dy !== 0) {
      state.movePath = [];
      state.autoInteractTarget = null;
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    } else if (state.movePath.length > 0) {
      const wp = state.movePath[0];
      const wdx = wp.x - state.player.x;
      const wdy = wp.y - state.player.y;
      const dist = Math.hypot(wdx, wdy);
      if (dist < 6) {
        state.movePath.shift();
        if (state.movePath.length === 0 && state.autoInteractTarget) {
          const targetObj = state.autoInteractTarget;
          state.autoInteractTarget = null;
          state.nearbyObj = findNearbyInteractable() || targetObj;
          if (state.nearbyObj === targetObj) {
            executeContextAction();
            return;
          }
        }
      } else {
        dx = wdx / dist;
        dy = wdy / dist;
      }
    }

    let movedDist = 0;
    if (dx !== 0 || dy !== 0) {
      const stepX = dx * state.player.speed * dt;
      const stepY = dy * state.player.speed * dt;
      const oldX = state.player.x;
      const oldY = state.player.y;

      if (canStandAt(state.player.x + stepX, state.player.y)) {
        state.player.x += stepX;
      }
      if (canStandAt(state.player.x, state.player.y + stepY)) {
        state.player.y += stepY;
      }

      movedDist = Math.hypot(state.player.x - oldX, state.player.y - oldY);
      if (Math.abs(dx) > Math.abs(dy)) state.player.dir = dx > 0 ? 'RIGHT' : 'LEFT';
      else state.player.dir = dy > 0 ? 'DOWN' : 'UP';

      if (movedDist > 0.1) {
        state.player.isMoving = true;
        state.player.walkPhase += movedDist * 0.06;
        state.stepAccum += movedDist;
        if (state.stepAccum >= 46) {
          state.stepAccum = 0;
          playSFX('step');
        }
      } else {
        state.player.isMoving = false;
        if (state.movePath.length > 0) state.movePath = [];
      }
    } else {
      state.player.isMoving = false;
    }

    updatePartyTrailing(movedDist);
    updateFogOfWar();

    const pc = clamp(Math.floor(state.player.x / TILE_W), 0, state.cols - 1);
    const pr = clamp(Math.floor(state.player.y / TILE_H), 0, state.rows - 1);
    const onSafeTile = state.grid[pr] && state.grid[pr][pc] === TILE.SAFE;

    if (state.mapType === 'FLOOR') {
      if (onSafeTile && !state.wasInVillage) {
        state.wasInVillage = true;
        const sistem = getSistem();
        if (typeof sistem.autoRefillPouch === 'function') sistem.autoRefillPouch();
        state.danger = 0;
        updateDangerUI();
        uiUpdateHUD();
        addFloatingText(pc, pr, 'Desa Singgah · Pouch Refill!', '#4ade80');
        uiToast('Desa Singgah: Zona aman & Pouch otomatis diisi ulang.', 'success');
      } else if (!onSafeTile && state.wasInVillage) {
        state.wasInVillage = false;
      }
    }

    if (movedDist > 0.1 && !isSafeMapType(state.mapType)) {
      checkTrapStep();

      if (!onSafeTile && state.graceSteps <= 0) {
        const rate = state.mapType === 'DUNGEON_L5'
          ? 0.048
          : (state.mapType === 'FLOOR' ? 0.062 : 0.082);
        state.danger = Math.min(100, state.danger + movedDist * rate);
        updateDangerUI();

        if (state.danger >= 100) {
          triggerRandomEncounter();
          return;
        }
      }
    }

    const vw = (state.dom.canvas && state.dom.canvas.clientWidth) || 360;
    const vh = (state.dom.canvas && state.dom.canvas.clientHeight) || 420;
    const mapW = state.cols * TILE_W;
    const mapH = state.rows * TILE_H;
    const targetCamX = mapW <= vw ? -(vw - mapW) / 2 : clamp(state.player.x - vw / 2, 0, mapW - vw);
    const targetCamY = mapH <= vh ? -(vh - mapH) / 2 : clamp(state.player.y - vh / 2, -WALL_EXTRUDE, mapH - vh);

    state.camera.x += (targetCamX - state.camera.x) * Math.min(1, dt * 10);
    state.camera.y += (targetCamY - state.camera.y) * Math.min(1, dt * 10);

    const near = findNearbyInteractable();
    if (near !== state.nearbyObj) {
      state.nearbyObj = near;
      updateActionButton();
    }

    updateAmbientParticles(dt);
  }

  function loop(now) {
    if (!state.active || state.paused) {
      state.rafId = null;
      return;
    }
    const dt = state.lastTime ? Math.min((now - state.lastTime) / 1000, 0.05) : 0.016;
    state.lastTime = now;

    update(dt);

    if (!state.paused && state.active) {
      renderMainCanvas();
      renderMinimap();
      state.rafId = global.requestAnimationFrame(loop);
    } else {
      state.rafId = null;
    }
  }

  // ==========================================================================
  // 13. PENGIKATAN DOM, D-PAD MOBILE RESPONSIF & TAP-TO-MOVE
  // ==========================================================================
  function ensureFallbackControlsIfMissing() {
    if (document.getElementById('dpad')) return;
    const wrap = document.createElement('div');
    wrap.id = 'roaming-controls';
    Object.assign(wrap.style, {
      position: 'fixed', bottom: '18px', left: '16px', right: '16px',
      display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
      pointerEvents: 'none', zIndex: '9980'
    });
    wrap.innerHTML =
      '<div id="dpad" style="position:relative;width:132px;height:132px;pointer-events:auto;touch-action:none;">' +
        '<button data-dir="up" style="position:absolute;top:0;left:44px;width:44px;height:44px;border-radius:10px;border:1px solid rgba(255,255,255,0.28);background:rgba(15,23,42,0.52);color:#fff;font-size:16px;">▲</button>' +
        '<button data-dir="left" style="position:absolute;top:44px;left:0;width:44px;height:44px;border-radius:10px;border:1px solid rgba(255,255,255,0.28);background:rgba(15,23,42,0.52);color:#fff;font-size:16px;">◀</button>' +
        '<button data-dir="right" style="position:absolute;top:44px;left:88px;width:44px;height:44px;border-radius:10px;border:1px solid rgba(255,255,255,0.28);background:rgba(15,23,42,0.52);color:#fff;font-size:16px;">▶</button>' +
        '<button data-dir="down" style="position:absolute;top:88px;left:44px;width:44px;height:44px;border-radius:10px;border:1px solid rgba(255,255,255,0.28);background:rgba(15,23,42,0.52);color:#fff;font-size:16px;">▼</button>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;pointer-events:auto;">' +
        '<button id="btn-roam-act" style="padding:12px 16px;border-radius:10px;border:1px solid #facc15;background:rgba(15,23,42,0.75);color:#fef08a;font-weight:700;">Periksa</button>' +
        '<button id="btn-roam-exit" style="padding:8px 14px;border-radius:10px;border:1px solid #64748b;background:rgba(15,23,42,0.65);color:#cbd5e1;font-weight:600;">Ke kota</button>' +
      '</div>';
    document.body.appendChild(wrap);
  }

  function bindDOM() {
    let canvas = document.getElementById('roaming-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'roaming-canvas';
      Object.assign(canvas.style, {
        position: 'fixed', inset: '0', width: '100vw', height: '100vh', display: 'block'
      });
      document.body.appendChild(canvas);
      ensureFallbackControlsIfMissing();
    }

    canvas.style.touchAction = 'none';
    state.dom.canvas = canvas;
    state.dom.ctx = canvas.getContext('2d');
    state.dom.dangerFill = document.getElementById('danger-fill');
    state.dom.btnAct = document.getElementById('btn-roam-act');
    state.dom.btnExit = document.getElementById('btn-roam-exit');
    state.dom.dpad = document.getElementById('dpad');
    state.dom.screen = document.getElementById('screen-roaming') || document;

    if (state.dom.dpad) state.dom.dpad.style.touchAction = 'none';

    const mmEl = document.getElementById('minimap');
    if (mmEl) {
      if (mmEl.tagName === 'CANVAS') {
        state.dom.minimap = mmEl;
      } else {
        let inner = mmEl.querySelector('canvas');
        if (!inner) {
          inner = document.createElement('canvas');
          inner.style.width = '100%';
          inner.style.height = '100%';
          inner.style.display = 'block';
          mmEl.innerHTML = '';
          mmEl.appendChild(inner);
        }
        state.dom.minimap = inner;
      }
      state.dom.minimapCtx = state.dom.minimap.getContext('2d');
    }

    if (state.listenersBound) return true;
    state.listenersBound = true;

    const dpadRoot = state.dom.dpad || state.dom.screen;

    function clearAllDirs() {
      state.inputDirs.UP = false;
      state.inputDirs.DOWN = false;
      state.inputDirs.LEFT = false;
      state.inputDirs.RIGHT = false;
      state.dpadPointerId = null;
      const pressedBtns = dpadRoot.querySelectorAll('[data-dir].pressed');
      pressedBtns.forEach(function (b) { b.classList.remove('pressed'); });
    }

    function applyDirFromElement(el) {
      const btn = el && el.closest ? el.closest('[data-dir]') : null;
      if (!btn) return false;
      const dir = (btn.getAttribute('data-dir') || '').toUpperCase();
      if (!(dir in state.inputDirs)) return false;

      state.inputDirs.UP = dir === 'UP';
      state.inputDirs.DOWN = dir === 'DOWN';
      state.inputDirs.LEFT = dir === 'LEFT';
      state.inputDirs.RIGHT = dir === 'RIGHT';

      dpadRoot.querySelectorAll('[data-dir]').forEach(function (b) {
        b.classList.toggle('pressed', b === btn);
      });
      return true;
    }

    dpadRoot.addEventListener('pointerdown', function (e) {
      if (!state.active || state.paused) return;
      if (applyDirFromElement(e.target)) {
        state.dpadPointerId = e.pointerId;
        e.preventDefault();
      }
    });

    global.addEventListener('pointermove', function (e) {
      if (!state.active || state.paused) return;
      if (state.dpadPointerId === null || e.pointerId !== state.dpadPointerId) return;
      const elUnder = document.elementFromPoint(e.clientX, e.clientY);
      if (elUnder && dpadRoot.contains(elUnder)) {
        applyDirFromElement(elUnder);
      }
    });

    dpadRoot.addEventListener('contextmenu', function (e) {
      if (e.target && e.target.closest && e.target.closest('[data-dir]')) {
        e.preventDefault();
      }
    });

    global.addEventListener('pointerup', function (e) {
      if (state.dpadPointerId === null || e.pointerId === state.dpadPointerId) {
        clearAllDirs();
      }
    });
    global.addEventListener('pointercancel', clearAllDirs);

    canvas.addEventListener('pointerdown', function (e) {
      if (!state.active || state.paused) return;
      if (e.button && e.button !== 0) return;

      const rect = canvas.getBoundingClientRect();
      const tapX = e.clientX - rect.left + state.camera.x;
      const tapY = e.clientY - rect.top + state.camera.y;

      const goalC = clamp(Math.floor(tapX / TILE_W), 0, state.cols - 1);
      const goalR = clamp(Math.floor(tapY / TILE_H), 0, state.rows - 1);
      const startC = clamp(Math.floor(state.player.x / TILE_W), 0, state.cols - 1);
      const startR = clamp(Math.floor(state.player.y / TILE_H), 0, state.rows - 1);
      const ins = getSoraInsight();

      const tappedObj = state.objects.find(function (o) {
        return o.c === goalC && o.r === goalR && isObjectInteractable(o, ins);
      });

      if (tappedObj && Math.hypot(goalC - startC, goalR - startR) <= 1.55) {
        state.nearbyObj = tappedObj;
        executeContextAction();
        return;
      }

      const dest = findNearestWalkableAround(goalC, goalR, startC, startR);
      if (!dest) return;

      const path = computeTilePath(startC, startR, dest.c, dest.r);
      if (path.length > 0) {
        state.movePath = path;
        state.autoInteractTarget = tappedObj || null;
        state.tapMarker = { x: (dest.c + 0.5) * TILE_W, y: (dest.r + 0.5) * TILE_H, life: 0.9 };
      }
    });

    if (state.dom.btnAct) {
      state.dom.btnAct.addEventListener('click', function () {
        executeContextAction();
      });
    }

    if (state.dom.btnExit) {
      state.dom.btnExit.addEventListener('click', function () {
        if (!state.active) return;
        playSFX('ui_click');
        Roaming.pause();
        state.active = false;
        const sistem = getSistem();
        callSistem('setLocation', { locationType: 'TOWN' });
        if (typeof sistem.save === 'function') sistem.save();

        if (typeof state.config.onExitTown === 'function') {
          state.config.onExitTown();
        } else if (global.UI && typeof global.UI.switchScreen === 'function') {
          global.UI.switchScreen('TOWN');
        } else {
          Roaming.start({
            floor: state.floor, zone: state.zone, mapType: 'TOWN',
            onExitTown: state.config.onExitTown
          });
        }
      });
    }

    const keyMap = {
      ArrowUp: 'UP', KeyW: 'UP',
      ArrowDown: 'DOWN', KeyS: 'DOWN',
      ArrowLeft: 'LEFT', KeyA: 'LEFT',
      ArrowRight: 'RIGHT', KeyD: 'RIGHT'
    };
    global.addEventListener('keydown', function (e) {
      if (!state.active || state.paused) return;
      if (keyMap[e.code]) {
        state.inputDirs[keyMap[e.code]] = true;
        e.preventDefault();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        if (state.nearbyObj) {
          executeContextAction();
          e.preventDefault();
        }
      }
    });
    global.addEventListener('keyup', function (e) {
      if (keyMap[e.code]) state.inputDirs[keyMap[e.code]] = false;
    });

    global.addEventListener('resize', function () {
      if (state.active) resizeCanvas();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        clearAllDirs();
        state.lastTime = 0;
      }
    });

    return true;
  }

  // ==========================================================================
  // 14. API PUBLIK BAKU P0 BAB 3.3 (window.Roaming)
  // ==========================================================================
  const Roaming = {
    /**
     * Memulai sesi eksplorasi 2.5D.
     * @param {Object} config { floor, zone, mapType, customMapId?, spawn?, onExitTown? }
     *   spawn: { col, row, dir? } atau nama titik di spawns peta; tidak sah = spawns.default.
     * Mengirim ENTER_MAP ke Cerita.trigger di akhir start (K3).
     */
    start: function (config) {
      const cfg = config || {};
      const sistem = getSistem();
      if (!sistem.state) {
        // Sistem asli tanpa permainan aktif (belum mulai / run Aeterna berakhir): tidak ada roaming.
        uiToast('Mulai game baru atau muat save dulu.', 'warn');
        return;
      }

      state.config = cfg;
      state.floor = clamp(cfg.floor || (sistem.state.world && sistem.state.world.floor) || 1, 1, 100);
      state.zone = clamp(cfg.zone || Math.ceil(state.floor / 10), 1, 10);
      state.mapType = cfg.mapType || 'FLOOR';
      state.customMapId = cfg.customMapId || cfg.mapId || null;

      // Kota/desa (PE-5a): ID resmi menentukan jenis, lantai, dan zona peta.
      const safeMap = resolveSafeMap(cfg, state.floor, state.zone);
      if (safeMap) {
        state.mapType = safeMap.mapType;
        state.floor = safeMap.floor;
        state.zone = safeMap.zone;
        state.customMapId = safeMap.mapId;
        // Sistem: locationType = jenis peta, setLocation, lalu pouch diisi dari tas (zona aman).
        if (callSistem('enterSafeMap', safeMap.mapId) === null && typeof sistem.autoRefillPouch === 'function') {
          sistem.autoRefillPouch();
        }
      } else {
        callSistem('setLocation', { floor: state.floor, zone: state.zone, locationType: state.mapType });
      }

      if (!bindDOM()) return;
      resizeCanvas();

      getTilesetEntry(state.zone);

      const map = generateMap(state.zone, state.floor, state.mapType, state.customMapId, safeMap);
      state.cols = map.cols;
      state.rows = map.rows;
      state.grid = map.grid;
      state.decoSeed = map.decoSeed;
      state.explored = map.explored;
      state.objects = map.objects;
      state.props = map.props;
      state.torches = map.torches;
      applyUsedObjectMarks();

      // spawns.default = titik masuk peta. cfg.spawn (tombol Lanjutkan) = titik tersimpan.
      map.spawns = Object.assign({ default: { c: map.startTile.c, r: map.startTile.r } }, map.spawns || {});
      state.spawns = map.spawns;
      const spawnTile = resolveSpawnTile(map, cfg.spawn);
      state.player.x = (spawnTile.c + 0.5) * TILE_W;
      state.player.y = (spawnTile.r + 0.5) * TILE_H;
      state.player.dir = spawnTile.dir;
      state.player.isMoving = false;
      state.player.walkPhase = 0;

      state.pathHistory = [];
      for (let i = 0; i < 45; i++) {
        state.pathHistory.push({ x: state.player.x, y: state.player.y + i * 0.6, dir: state.player.dir });
      }
      state.companions = [];
      syncPartyCompanions();

      state.inputDirs = { UP: false, DOWN: false, LEFT: false, RIGHT: false };
      state.dpadPointerId = null;
      state.movePath = [];
      state.tapMarker = null;
      state.autoInteractTarget = null;
      state.danger = 0;
      state.graceSteps = 1.6;
      state.wasInVillage = (state.mapType === 'FLOOR');
      state.nearbyObj = null;
      state.floatingTexts = [];

      if (state.mapType === 'FLOOR' && typeof sistem.autoRefillPouch === 'function') {
        sistem.autoRefillPouch();
      }

      if (state.dom.btnExit) {
        state.dom.btnExit.textContent = state.mapType === 'TOWN' ? 'Menu Kota' : 'Ke kota';
      }

      updateDangerUI();
      updateActionButton();

      const vw = state.dom.canvas.clientWidth || 360;
      const vh = state.dom.canvas.clientHeight || 420;
      const mapW = state.cols * TILE_W;
      const mapH = state.rows * TILE_H;
      state.camera.x = mapW <= vw ? -(vw - mapW) / 2 : clamp(state.player.x - vw / 2, 0, mapW - vw);
      state.camera.y = mapH <= vh ? -(vh - mapH) / 2 : clamp(state.player.y - vh / 2, -WALL_EXTRUDE, mapH - vh);

      updateFogOfWar();
      initAmbientParticles();
      injectDevTools();
      uiUpdateHUD();
      playBGM(isSafeMapType(state.mapType) ? 'town' : 'explore');

      state.active = true;
      state.paused = false;
      state.lastTime = 0;
      if (state.rafId) global.cancelAnimationFrame(state.rafId);
      state.rafId = global.requestAnimationFrame(loop);

      // Selesai pindah peta: posisi = titik muncul di peta baru, lalu save ditulis (Bab 2.4).
      recordPosition();

      // Pemicu cerita ENTER_MAP di setiap start (P0 Bab 4.3, K3). Adegan menjeda roaming; lanjut di done.
      const enterEvent = { type: 'ENTER_MAP', floor: state.floor, mapType: state.mapType };
      if (state.customMapId) enterEvent.mapId = state.customMapId;
      const startSession = state.config;
      sendStoryEvent(enterEvent, function () {
        if (state.config !== startSession) return; // sudah pindah peta lain (mis. goto di dalam adegan)
        resumeIfVisible();
      });
    },

    /** Menjeda loop 60 FPS secara bersih saat masuk Battle, Story, atau Menu. */
    pause: function () {
      state.paused = true;
      state.inputDirs = { UP: false, DOWN: false, LEFT: false, RIGHT: false };
      state.dpadPointerId = null;
      state.movePath = [];
      state.autoInteractTarget = null;
      state.player.isMoving = false;
      if (state.rafId) {
        global.cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
    },

    /** Melanjutkan loop 60 FPS setelah kembali dari Battle, Story, atau Menu. */
    resume: function () {
      if (!state.active) return;
      if (!state.paused && state.rafId) return;
      state.paused = false;
      state.lastTime = 0;
      resizeCanvas();
      syncPartyCompanions();
      updateActionButton();
      state.rafId = global.requestAnimationFrame(loop);
    },

    /**
     * Posisi pemain di peta aktif: { mapType, floor, zone, mapId, col, row, dir }.
     * null bila tidak sedang di peta (mis. di layar kota atau sesi peta sudah berakhir).
     */
    getPosition: function () {
      if (!state.active) return null;
      return currentPosition();
    },

    /**
     * Isi peta aktif (hanya membaca, untuk uji & panel TES): { mapId, mapType, floor, zone, customMapId,
     * objects: [{ id, type, c, r }], spawns: { nama: { c, r } }, walkable: ["#.." per baris] }. null tanpa peta.
     */
    getMapInfo: function () {
      if (!state.active && !state.grid.length) return null;
      const spawns = {};
      Object.keys(state.spawns || {}).forEach(function (k) {
        spawns[k] = { c: state.spawns[k].c, r: state.spawns[k].r };
      });
      const walkable = [];
      for (let r = 0; r < state.rows; r++) {
        let line = '';
        for (let c = 0; c < state.cols; c++) line += isWalkableTile(c, r) ? '.' : '#';
        walkable.push(line);
      }
      return {
        mapId: getMapKey(),
        mapType: state.mapType,
        floor: state.floor,
        zone: state.zone,
        customMapId: state.customMapId,
        objects: state.objects.map(function (o) { return { id: o.id, type: o.type, c: o.c, r: o.r }; }),
        spawns: spawns,
        walkable: walkable
      };
    },

    /** Ringkasan state untuk debug / HUD. */
    getState: function () {
      return {
        active: state.active,
        paused: state.paused,
        floor: state.floor,
        zone: state.zone,
        mapType: state.mapType,
        size: state.cols + 'x' + state.rows,
        danger: Math.round(state.danger),
        lanternRadius: getLanternRadius()
      };
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectDevTools);
  } else {
    injectDevTools();
  }

  // ui.js dimuat setelah roaming.js; daftarkan tombol uji setelah semua script siap.
  if (document.readyState === 'complete') {
    registerBossTestAction();
  } else {
    document.addEventListener('DOMContentLoaded', registerBossTestAction);
  }

  global.Roaming = Roaming;
})(window);
