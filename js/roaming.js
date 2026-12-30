/**
 * ============================================================================
 * js/roaming.js — Modul Eksplorasi 2.5D Canvas (60 FPS)
 * Proyek  : Menara Aeterna PWA (v3.1)
 * Kontrak : P0_Kontrak_Teknis_v3.1.md (Bab 3.3, Bab 4, Bab 5)
 * Fitur   : 3 Skala Peta (TOWN 28x28, FLOOR 48x48, DUNGEON 38x38),
 *           Parser Aset 4x5 & 6x4 + Hapus Hitam Prop, Minimap Adaptif,
 *           Pencahayaan Lentera & Obor, Partikel Sea-of-Stars, Joystick & Ketuk Tujuan
 *           + Tap-to-Move, serta Standalone Test & Integrasi Tombol TES.
 * ============================================================================
 */
(function (global) {
  'use strict';

  // Nama font tulisan isi: --sans di style.css (P0 5.9h), dibaca sekali. Tanpa style.css: font halaman.
  let sansName = '';
  function sansFont(style) {
    if (!sansName) {
      sansName = global.getComputedStyle(document.documentElement).getPropertyValue('--sans').trim() ||
        global.getComputedStyle(document.body).fontFamily;
    }
    return style + ' ' + sansName;
  }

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
            id: 'sora', name: 'Sora', alive: true, recruited: true,
            lv: 3, exp: 0, hp: 140, maxHp: 140, fp: 8, maxFp: 8,
            stats: { might: 6, agi: 6, end: 5, ins: 8, res: 5 }
          },
          shiori: { id: 'shiori', name: 'Shiori', alive: true, recruited: true, hp: 110, maxHp: 110, fp: 8, maxFp: 8 },
          toma: { id: 'toma', name: 'Toma', alive: true, recruited: true, hp: 130, maxHp: 130, fp: 8, maxFp: 8 }
        },
        inventory: {
          pouch: { potion: 4, high_potion: 0, antidote: 2, bandage: 2, smoke_bomb: 1, revive_item: 1 },
          bag: { potion: 6, high_potion: 0, antidote: 2, bandage: 2, smoke_bomb: 1, revive_item: 0 },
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
        const pouch = (global.AeternaData && global.AeternaData.BAG_LIMITS && global.AeternaData.BAG_LIMITS.pouch) || {};
        return {
          maxHp: (ch && ch.maxHp) || 120,
          maxFp: (ch && ch.maxFp) || 8,
          atk: 26, def: 15, spd: 105, crit: 10, eva: 8, res: 5,
          lanternRadius: 135 + ins * 9,
          pouchPotMax: pouch.potion || 0, pouchMedMax: pouch.med || 0, pouchReviveMax: pouch.revive || 0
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

  // ID peta resmi (PE-6a) untuk markObjectUsed & posisi: town_z<Z>, village_<F>, floor_<F>,
  // dungeon_l<F>, labyrinth_l<F>, md_z<Z>_<N>, test_<nama>. Format lama "<TIPE>:<lantai>:<id|->"
  // tidak dibuat lagi; save lama dikonversi oleh Sistem saat dimuat.
  function getMapKey() {
    if (state.engine === 'TIERED' && tiered.map) return tiered.map.id;
    switch (state.mapType) {
      case 'TOWN': return state.customMapId || ('town_z' + state.zone);
      case 'VILLAGE': return state.customMapId || ('village_' + state.floor);
      case 'DUNGEON_L5': return 'dungeon_l' + state.floor;
      case 'LABYRINTH': return 'labyrinth_l' + state.floor;
      // Tanpa AeternaData (uji mandiri) tidak ada ID resmi: cadangan lama md_z<Z>_f<F>.
      case 'MINI_DUNGEON': return state.mdMapId || state.customMapId || ('md_z' + state.zone + '_f' + state.floor);
      default: return 'floor_' + state.floor;
    }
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
    if (s === 'village_9_hall') {
      return Object.assign(getSafeMapInfo('village_9'), { mapId: s, parentMapId: 'village_9', name: 'Aula Desa Lantai 9' });
    }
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
    if (state.engine === 'TIERED' && tiered.map) {
      return {
        mapType: state.mapType,
        floor: state.floor,
        zone: state.zone,
        mapId: tiered.map.id,
        col: tiered.player.c,
        row: tiered.player.r,
        dir: tiered.player.dir || 'DOWN'
      };
    }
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
    // Peta uji (test_*): posisi tidak pernah menjadi titik lanjut (Lanjutkan = titik awal kota).
    const pos = isTestMapId(getMapKey()) ? null : currentPosition();
    if (callSistem('setPlayerPosition', pos) === null) return;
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
      if (res && res.ok) { Roaming.start(cfg); return; }
      partyRejectedToast(res);
      resumeIfVisible(); // batal atau ditolak: tetap di peta sekarang
    });
  }

  // Party dungeon ditolak Sistem (mis. tanpa companion): tampilkan alasannya. Batal biasa tanpa pesan.
  function partyRejectedToast(res) {
    if (res && !res.ok && res.message) uiToast(res.message, 'warn');
  }

  // Isian musuh per objek peta / gelombang yang diteruskan apa adanya ke Tempur (urutan sumber: isian ini,
  // data bos, ENEMY_TIER_DEFAULTS).
  const ENEMY_OVERRIDE_KEYS = ['breakGauge', 'slotsByParty', 'hpMult', 'armorPct'];
  function copyEnemyOverrides(src, enemy) {
    ENEMY_OVERRIDE_KEYS.forEach(function (k) {
      if (src && src[k] !== undefined && src[k] !== null) enemy[k] = src[k];
    });
    return enemy;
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
        fontFamily: 'var(--sans)', fontSize: '13px', fontWeight: '600',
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

  // B7 (PE-6b): BGM peta hanya saat permainan aktif dan bukan di layar judul.
  function playBGM(track) {
    if (!isRunLive()) return;
    if (global.UI && typeof global.UI.getScreen === 'function' && global.UI.getScreen() === 'TITLE') return;
    if (global.AudioFX && typeof global.AudioFX.playBGM === 'function') {
      try { global.AudioFX.playBGM(track); } catch (_) {}
    }
  }

  // Suara suasana (D130): tingkat menurut peta dan suasana yang digambar (state.mood). Semua angka dari
  // AeternaData.AMBIENCE. INDOOR dan DUNGEON tidak ada di levels = hening.
  function ambienceLevels() {
    const A = (global.AeternaData && global.AeternaData.AMBIENCE) || {};
    const base = (!isDungeonScale(state.mapType) && A.levels && A.levels[state.mood]) || {};
    const mult = (A.windyMaps || []).indexOf(getMapKey()) !== -1 ? A.windyMult || {} : {};
    const out = {};
    Object.keys(base).forEach(function (id) {
      out[id] = Math.min(1, base[id] * (mult[id] === undefined ? 1 : mult[id]));
    });
    return out;
  }

  // Hanya saat peta (atau menu di atasnya) tampil. Tempur, adegan, judul, dan layar Mundur dihentikan ui.js.
  function syncAmbience() {
    if (!state.active || !isRunLive() || isDefeatNoticeUp()) return;
    const screen = global.UI && typeof global.UI.getScreen === 'function' ? global.UI.getScreen() : 'ROAMING';
    if (screen !== 'ROAMING' && screen !== 'MENU') return;
    if (global.AudioFX && typeof global.AudioFX.setAmbience === 'function') {
      try { global.AudioFX.setAmbience(ambienceLevels()); } catch (_) {}
    }
  }

  // Permainan masih berjalan? Sistem asli dengan state null = run Ironman/Aeterna berakhir.
  function isRunLive() {
    const S = global.Sistem;
    return !S || Boolean(S._isDummy) || Boolean(S.state);
  }

  // ==========================================================================
  // 2b. KENDALI PEMAIN (PE-6b): tahan saat pemicu/tempur, lepas SETELAH done
  // --------------------------------------------------------------------------
  // holdControl: Roaming dijeda dan Roaming.resume (mis. dari UI.switchScreen("ROAMING")) ditolak.
  // returnControl: Cerita.checkQuestTriggers(done) lalu releaseControl (B5). Tidak pernah bersarang:
  // permintaan saat pemeriksaan masih berjalan ditunda dan diulang sekali sesudahnya.
  // releaseControl: hitung ulang objek & NPC (B3), lalu lanjut bila layar ROAMING tampil.
  // ==========================================================================
  const control = { questBusy: false, questPending: false, questChecks: 0, questNested: 0, events: [] };

  function holdControl() {
    state.hold = true;
    Roaming.pause();
  }

  function releaseControl() {
    state.hold = false;
    if (!state.active) return;
    syncTimeOfDay();
    syncAmbience();
    refreshObjects();
    resumeIfVisible();
    if (!state.paused) checkHiddenNearby();
  }

  // Catatan urutan pemicu (hanya untuk uji): { t: jenis, ... } maks. 60 entri.
  function logControl(kind, extra) {
    const e = Object.assign({ t: kind, s: state.sessionId }, extra || {});
    control.events.push(e);
    if (control.events.length > 60) control.events.shift();
  }

  function returnControl() {
    if (!state.active) return;
    const C = global.Cerita;
    if (!C || typeof C.checkQuestTriggers !== 'function' || !isRunLive()) {
      releaseControl();
      return;
    }
    if (control.questBusy) {
      // Pemeriksaan quest masih berjalan (adegan diputar): jangan panggil lagi, ulang sesudahnya.
      control.questPending = true;
      holdControl();
      return;
    }
    control.questBusy = true;
    control.questChecks++;
    logControl('QUEST_CHECK');
    holdControl();
    const session = state.sessionId;
    try {
      C.checkQuestTriggers(function (info) {
        control.questBusy = false;
        if (stopIfRunEnded(info)) { control.questPending = false; return; }
        // Ada yang meminta kendali selama pemeriksaan berjalan (mis. peta baru dari goto): periksa sekali lagi.
        if (control.questPending) {
          control.questPending = false;
          returnControl();
          return;
        }
        if ((info && info.relocated) || session !== state.sessionId) return;
        releaseControl();
      });
    } catch (err) {
      console.error('[Roaming] Cerita.checkQuestTriggers gagal:', err);
      control.questBusy = false;
      releaseControl();
    }
  }

  // Objek menurut ID: entri yang sedang tampil, atau entri pertama bila tidak ada yang tampil.
  function objectById(id) {
    const same = state.objects.filter(function (o) { return o.id === id; });
    return same.find(function (o) { return o._visible !== false; }) || same[0] || null;
  }

  // Daftar tanpa entri tersembunyi yang ID-nya sudah diwakili entri lain (lihat objectById).
  function shownEntries(list) {
    return list.filter(function (o) { return o._visible !== false || objectById(o.id) === o; });
  }

  // Ringkasan satu objek untuk getMapInfo (uji). solid = null di mesin lama.
  function objectInfo(o, solid) {
    return {
      id: o.id, type: o.type, c: o.c, r: o.r, foot: { w: o.fw || 1, h: o.fh || 1 }, opened: Boolean(o.opened),
      visible: o._visible !== false, solid: solid, story: Boolean(o._story),
      state: {
        isOpen: o.isOpen, switchOn: o.switchOn, defeated: o.defeated, triggered: o.triggered,
        gateState: o.gateState, discovered: o.discovered, revealed: Boolean(o._revealed),
        cover: isMdCover(o), coverHint: isCoverHintOn(o), scroll: hasScrollMark(o), label: actionLabel(o)
      }
    };
  }

  // ---------- Awal & akhir sesi peta (PE-6b) ----------
  // Bersihkan jejak peta sebelumnya saat pindah peta: checkpoint Labirin, party dungeon, dan tanda
  // objek peta uji (test_*). Hanya lewat fungsi Sistem.
  function leaveMapCleanup(prev, next) {
    if (!prev || !next || prev.id === next.id) return;
    const S = getSistem();
    const w = S.state && S.state.world;
    if (!w) return;
    const prevTest = isTestMapId(prev.id);
    if (w.checkpoint && w.checkpoint.mapId === prev.id && (prev.mapType === 'LABYRINTH' || prevTest)) {
      callSistem('clearCheckpoint');
    }
    if ((isPartyDungeonMap(prev.mapType) || prevTest) && !isPartyDungeonMap(next.mapType) &&
        w.partyContext === 'DUNGEON') {
      callSistem('resetParty');
    }
    if (prevTest) callSistem('forgetTestMapObjects', prev.id);
  }

  // Masuk peta uji dari peta lain: mulai bersih (tanda objek & checkpoint uji lama dibuang), dan
  // ingat lantai/zona sebelumnya untuk tombol "Ke kota".
  function enterTestMapCleanup(prev, mapId) {
    if (!isTestMapId(mapId) || (prev && prev.id === mapId)) return;
    const S = getSistem();
    const w = S.state && S.state.world;
    if (!w) return;
    if (!prev || !isTestMapId(prev.id)) state.testReturn = { floor: w.floor || 1, zone: w.zone || 1 };
    callSistem('forgetTestMapObjects', mapId);
    if (w.checkpoint && w.checkpoint.mapId === mapId) callSistem('clearCheckpoint');
  }

  // Akhir Roaming.start (kedua mesin): bersihkan peta lama, hitung ulang objek, lalu ENTER_MAP.
  // Kendali ditahan sampai done + Cerita.checkQuestTriggers selesai (B5). Peta uji tanpa ENTER_MAP.
  // Pintu kedatangan (P0 8.10): selama ditahan, peta boleh dimulai dan digambar, tetapi kendali dan adegan
  // ENTER_MAP menunggu. Mengembalikan fungsi pelepas (aman dipanggil lebih dari sekali).
  const arrival = { gate: 0, next: null };

  function holdArrival() {
    const gate = ++arrival.gate;
    return function () {
      if (arrival.gate !== gate) return;
      arrival.gate = 0;
      const next = arrival.next;
      arrival.next = null;
      if (next) next();
    };
  }

  function finishMapStart(prevMap) {
    if (!state.active) return;
    const cur = { id: getMapKey(), mapType: state.mapType };
    leaveMapCleanup(prevMap, cur);
    state.lastMap = cur;
    syncAmbience();
    if (global.UI && typeof global.UI.clearLootLabels === 'function') global.UI.clearLootLabels();
    refreshObjects();
    updateDangerUI();
    updatePlaceUI();
    const session = state.sessionId;
    holdControl();
    if (isMapCovered()) renderBehindCover();
    if (arrival.gate) arrival.next = function () { if (state.active && session === state.sessionId) announceArrival(cur, session); };
    else announceArrival(cur, session);
  }

  // Pesan "Memasuki ...": tidak perlu bila kartu tempat sudah menampilkan namanya.
  function moveToast(text, kind) {
    if (!global.UI || typeof global.UI.transitionsOn !== 'function' || !global.UI.transitionsOn()) uiToast(text, kind);
  }

  function isDefeatNoticeUp() {
    return Boolean(global.UI && typeof global.UI.isDefeatNoticeUp === 'function' && global.UI.isDefeatNoticeUp());
  }

  // Layar Mundur atau kartu tempat (P0 5.10 B) masih menutup peta.
  function isMapCovered() {
    return isDefeatNoticeUp() || Boolean(global.UI && typeof global.UI.isPlaceCardUp === 'function' && global.UI.isPlaceCardUp());
  }

  // Peta baru tetap digambar di balik layar yang membuka perlahan; kendali masih ditahan (state.hold).
  function renderBehindCover() {
    state.flashAlpha = 0;
    state.paused = false;
    state.lastTime = 0;
    resizeCanvas();
    if (!state.rafId) state.rafId = global.requestAnimationFrame(loop);
  }

  function announceArrival(cur, session) {
    holdControl();
    if (isTestMapId(cur.id)) {
      returnControl();
      return;
    }
    const enterEvent = { type: 'ENTER_MAP', floor: state.floor, mapType: state.mapType };
    if (state.engine === 'TIERED' && tiered.map) enterEvent.mapId = tiered.map.id;
    else if (state.customMapId) enterEvent.mapId = state.customMapId;
    sendStoryEvent(enterEvent, function (info) {
      if (storyFlowEnded(info, session)) return;
      returnControl();
    });
  }

  // Run berakhir (adegan atau tempur): Roaming berhenti total, tanpa aksi lanjutan dan tanpa BGM peta.
  function stopIfRunEnded(info) {
    if ((info && info.runEnded) || !isRunLive()) {
      stopForRunEnd();
      return true;
    }
    return false;
  }

  function stopForRunEnd() {
    closeTalkBalloon();
    state.hold = false;
    Roaming.pause();
    state.active = false;
    control.questPending = false;
    if (global.AudioFX && typeof global.AudioFX.stopBGM === 'function') {
      try { global.AudioFX.stopBGM(); } catch (_) {}
    }
    logControl('RUN_ENDED');
  }

  function startBattleWithFallback(encounter, onFinish) {
    if (global.Tempur && typeof global.Tempur.start === 'function') {
      // Tempur yang memindah layar, di balik transisi masuk laga (P0 5.10 C). Hasil sudah diterapkan oleh Tempur lewat Sistem.applyBattleResult (K2); di sini hanya diteruskan.
      global.Tempur.start(encounter, function (result, applied) {
        if (global.UI && typeof global.UI.switchScreen === 'function') {
          // DEFEAT: pemanggil yang memindahkan. RETRY: pemanggil langsung memulai laga lagi.
          if (!result || (result.outcome !== 'DEFEAT' && result.outcome !== 'RETRY')) {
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
      fontFamily: 'var(--sans)', color: '#e2e8f0'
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
    logControl('EVENT', { type: event.type, objectId: event.objectId, outcome: event.outcome });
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

  // Baris bicara NPC tanpa adegan: isian talk [teks, ...], selain itu fallbackText.
  function npcTalkLines(obj, emptyText) {
    const lines = Array.isArray(obj.talk) ? obj.talk.filter(function (t) { return typeof t === 'string' && t; }) : [];
    return lines.length ? lines : [obj.fallbackText || emptyText || '...'];
  }

  // ---------- Balon obrolan NPC (FIX-3) ----------
  // Balon di atas NPC yang bicara: satu baris per ketukan (atau Spasi/Enter). Lapisannya menutupi seluruh
  // layar peta, dan kendali tetap ditahan (holdControl) sampai baris terakhir ditutup. Balon dijepit di antara
  // bagian atas layar (minimap & baris tujuan) dan tombol Periksa.
  const TALK_GUARD_MS = 250; // ketukan yang membuka balon tidak sekaligus melewati baris pertama
  const talk = { layer: null, obj: null, lines: [], index: 0, done: null, openedAt: 0 };

  function nowMs() {
    return (global.performance && performance.now) ? performance.now() : Date.now();
  }

  // Titik NPC di layar (piksel CSS kanvas): x tengah, puncak kepala, dan kaki.
  function screenPointOf(o) {
    if (state.engine === 'TIERED' && tiered.map) {
      const k = Math.max(1, state.dom.canvas.clientWidth || 360) / LOGICAL_W;
      const x = o.x;
      const foot = o.footY;
      return { x: (x - tiered.cam.x) * k, head: (foot - 100 - tiered.cam.y) * k, foot: (foot - tiered.cam.y) * k };
    }
    const foot = (o.r + 0.5) * TILE_H - state.camera.y + 8;
    return { x: (o.c + 0.5) * TILE_W - state.camera.x, head: foot - 52, foot: foot };
  }

  // Batas atas dan bawah balon di dalam layar peta.
  function talkBounds(host) {
    const h = host.getBoundingClientRect();
    let top = 6;
    let bottom = h.height - 6;
    ['minimap', 'quest-line'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el && !el.hidden && el.offsetParent) top = Math.max(top, el.getBoundingClientRect().bottom - h.top + 6);
    });
    const act = document.getElementById('btn-roam-act');
    if (act && act.offsetParent) bottom = Math.min(bottom, act.getBoundingClientRect().top - h.top - 6);
    return { w: h.width, top: top, bottom: bottom };
  }

  function placeTalkBalloon() {
    if (!talk.layer || !talk.obj) return;
    const box = talk.layer.firstChild;
    const b = talkBounds(talk.layer);
    const p = screenPointOf(talk.obj);
    const w = box.offsetWidth;
    const h = box.offsetHeight;
    const left = clamp(p.x - w / 2, 8, Math.max(8, b.w - 8 - w));
    let top = p.head - 12 - h;
    let below = false;
    if (top < b.top) {
      // Tidak muat di atas kepala: taruh di bawah kaki, atau jepit di batas atas.
      if (p.foot + 12 + h <= b.bottom) {
        top = p.foot + 12;
        below = true;
      } else {
        top = b.top;
      }
    }
    top = clamp(top, b.top, Math.max(b.top, b.bottom - h));
    box.classList.toggle('below', below);
    box.style.left = Math.round(left) + 'px';
    box.style.top = Math.round(top) + 'px';
    box.style.setProperty('--tail', Math.round(clamp(p.x - left, 16, Math.max(16, w - 16))) + 'px');
  }

  function showTalkLine() {
    const box = talk.layer.firstChild;
    box.querySelector('p').textContent = talk.lines[talk.index];
    box.querySelector('small').textContent = talk.index < talk.lines.length - 1 ? 'Ketuk untuk lanjut' : 'Ketuk untuk tutup';
    placeTalkBalloon();
  }

  // Tutup tanpa memanggil done (peta berganti atau run berakhir).
  function closeTalkBalloon() {
    if (talk.layer && talk.layer.parentNode) talk.layer.parentNode.removeChild(talk.layer);
    talk.layer = null;
    talk.obj = null;
    talk.lines = [];
    talk.done = null;
  }

  function advanceTalkBalloon() {
    if (!talk.layer || nowMs() - talk.openedAt < TALK_GUARD_MS) return false;
    if (talk.index < talk.lines.length - 1) {
      talk.index++;
      talk.openedAt = nowMs();
      showTalkLine();
      return true;
    }
    const done = talk.done;
    closeTalkBalloon();
    if (done) done();
    return true;
  }

  function openTalkBalloon(obj, lines, done) {
    closeTalkBalloon();
    const screen = document.getElementById('screen-roaming') || document.body;
    const layer = document.createElement('div');
    layer.id = 'talk-layer';
    const box = document.createElement('div');
    box.id = 'talk-balloon';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-live', 'polite');
    const name = document.createElement('strong');
    name.textContent = obj.name || '';
    name.hidden = !obj.name;
    box.appendChild(name);
    box.appendChild(document.createElement('p'));
    box.appendChild(document.createElement('small'));
    layer.appendChild(box);
    layer.addEventListener('click', function (e) {
      e.stopPropagation();
      advanceTalkBalloon();
    });
    screen.appendChild(layer);
    talk.layer = layer;
    talk.obj = obj;
    talk.lines = lines;
    talk.index = 0;
    talk.done = done;
    talk.openedAt = nowMs();
    renderFrame();
    showTalkLine();
  }

  // Kotak quest (ui.js) sedang menahan permainan: gerak, aksi, dan Danger Gauge berhenti.
  function uiBlocking() {
    return Boolean(global.UI && typeof global.UI.isQuestBoxBlocking === 'function' && global.UI.isQuestBoxBlocking());
  }

  // ---------- Tutorial (P0 5.9g) ----------
  // Paling banyak satu pelajaran tiap kendali kembali (peta mulai, laga, adegan, panel, atau kotak quest selesai).
  // turn = jatah kendali ini belum dipakai; bag = ramuan/obat pertama sudah diambil, pelajarannya menunggu.
  // session, from = peta sekarang dan petak kendali pertamanya (pelajaran Layanan Bangunan menunggu pemain bergerak).
  const tutor = { turn: false, bag: false, session: -1, from: '' };
  const FACILITY_LESSON_CELLS = 4;

  function tutorialDue(id) {
    const UI = global.UI;
    return Boolean(UI && typeof UI.isTutorialDue === 'function' && UI.isTutorialDue(id));
  }

  // Dipanggil tiap bingkai saat pemain memegang kendali. true = satu pelajaran tampil dan peta berhenti.
  function takeTutorialTurn() {
    const UI = global.UI;
    if (!UI || typeof UI.showTutorial !== 'function') return false;
    if (!tutor.turn) return takeFacilityLesson();
    if (getMapKey() === 'town_z1' && tutorialDue('move')) UI.showTutorial('move', { rects: [playerSpot()] });
    else if (UI.showMapTutorial(['stats'])) { /* pelajaran milik UI */ }
    else if (tutor.bag) {
      if (UI.hasLootLabels()) return false; // sesudah label barangnya selesai tampil
      tutor.bag = false;
      UI.showTutorial('bag');
    } else if (!takeFacilityLesson()) {
      if (UI.hasLootLabels()) return false; // gear yang baru diambil: sesudah labelnya
      UI.showMapTutorial(['pouch', 'equip']);
    }
    tutor.turn = false;
    return UI.isTutorialUp();
  }

  // Layanan Bangunan: pasar, tempa, atau penginapan dalam 4 petak, sesudah pemain berpindah petak di peta ini.
  function takeFacilityLesson() {
    if (!tutorialDue('facility')) return false;
    const p = state.engine === 'TIERED' ? tiered.player
      : { c: Math.floor(state.player.x / TILE_W), r: Math.floor(state.player.y / TILE_H) };
    const at = p.c + ',' + p.r;
    if (tutor.session !== state.sessionId) {
      tutor.session = state.sessionId;
      tutor.from = at;
    }
    if (at === tutor.from) return false;
    const far = function (o) { return Math.max(Math.abs(o.c - p.c), Math.abs(o.r - p.r)); };
    const near = state.objects.filter(function (o) {
      return o.type === 'FACILITY' && o._visible !== false && (o.panel === 'market' || o.facility === 'inn') && far(o) <= FACILITY_LESSON_CELLS;
    }).sort(function (a, b) { return far(a) - far(b); })[0];
    if (!near) return false;
    tutor.from = '';
    global.UI.showTutorial('facility', { rects: [facilitySpot(near)] });
    return global.UI.isTutorialUp();
  }

  // Kotak bangunan di layar (piksel).
  function facilitySpot(o) {
    const host = state.dom.canvas.getBoundingClientRect();
    const at = screenPointOf(o);
    const k = state.engine === 'TIERED' ? host.width / LOGICAL_W : 1;
    const w = 192 * k, h = 200 * k;
    return { x: host.left + at.x - w / 2, y: host.top + at.foot - h, w: w, h: h };
  }

  // Ramuan atau obat di antara barang yang baru diambil.
  function noteBagTutorial(labels) {
    const C = (global.AeternaData && global.AeternaData.CONSUMABLES) || {};
    const found = labels.some(function (l) { return l.kind === 'item' && C[l.icon] && /^(potion|med)$/.test(C[l.icon].pouchGroup); });
    if (found && tutorialDue('bag')) tutor.bag = true;
  }

  // Kotak Sora di layar (piksel).
  function playerSpot() {
    const at = playerScreenPoint(), host = state.dom.canvas.getBoundingClientRect();
    const h = at.foot - at.head;
    return { x: host.left + at.x - h / 2, y: host.top + at.head, w: h, h: h };
  }

  // NPC: TALK_NPC; tanpa adegan yang cocok, tampilkan talk / fallbackText milik roaming (P0 Bab 4.3 poin 4).
  // PE-6b: kendali ditahan selama adegan atau balon; lepas setelah done + checkQuestTriggers (B5).
  function talkToNpc(obj) {
    holdControl();
    obj._barkLeft = 0;
    const session = state.sessionId;
    sendStoryEvent({ type: 'TALK_NPC', npcId: obj.id, floor: state.floor, mapType: state.mapType }, function (info) {
      if (stopIfRunEnded(info)) return;
      if ((info && info.relocated) || session !== state.sessionId) return;
      if (info && info.played) { returnControl(); return; }
      const service = npcService(obj);
      const after = service ? function () { openNpcService(service); } : returnControl;
      if (service && !obj.fallbackText && !(Array.isArray(obj.talk) && obj.talk.length)) after();
      else openTalkBalloon(obj, npcTalkLines(obj), after);
    });
  }

  // Layanan yang dibuka NPC (isian opens): SERVICES. null = tidak punya, atau tidak tersedia di sini (balon saja).
  function npcService(obj) {
    const sv = SERVICES[obj.opens];
    if (!sv || !isUiPanelAvailable(sv.panel) || !callSistem('isServiceAvailable', obj.opens)) return null;
    return sv.townOnly && !callSistem('isForgeLocation') ? null : sv;
  }

  function openNpcService(sv) {
    if (panelHandoff(function () { openUiPanel(sv.panel, sv.tab, sv.label); }) !== HANDOFF) returnControl();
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
    Roaming.start({ mapId: mapId, spawn: 'default', openScreen: true });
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
      // PE-9b: peta Labirin final juga punya Penjaga Gerbang; yang diuji bos ber-bossId.
      const boss = state.objects.find(function (o) { return o.type === 'BOSS' && o.bossId && !o.defeated; });
      if (!boss) {
        uiToast('Bos L10 sudah dikalahkan di save ini.', 'warn');
        return;
      }
      // PE-6b: tunggu kendali kembali (ENTER_MAP / pemeriksaan quest) sebelum menyentuh bos.
      (function tryUse(n) {
        if ((state.hold || state.paused) && n > 0) {
          setTimeout(function () { tryUse(n - 1); }, 150);
          return;
        }
        state.nearbyObj = boss;
        executeContextAction();
      })(40);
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
      noCard: true,
      onExitTown: state.config.onExitTown
    });
    uiToast('Tes Peta: ' + mapType + ' (' + state.cols + 'x' + state.rows + ') Z' + zone + ' L' + floor, 'info');
  }

  // ==========================================================================
  // 3. PARSER ASET BAKU (SPRITE 4x5, MONSTER 4x4, TILESET 6x4 + HAPUS HITAM)
  // ==========================================================================
  const spriteCache = new Map();
  const tilesetCache = new Map();

  // Janji: selesai saat gambar siap digambar atau gagal dimuat (penyiapan peta di balik kartu tempat).
  function settled(img) {
    return new Promise(function (resolve) {
      img.addEventListener('error', resolve);
      img.addEventListener('load', function () { img.decode().then(resolve, resolve); });
    });
  }

  function getSpriteEntry(key, src) {
    if (spriteCache.has(key)) return spriteCache.get(key);
    const entry = { status: 'loading', img: null, cellW: 0, cellH: 0 };
    spriteCache.set(key, entry);

    const img = new Image();
    entry.ready = settled(img);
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
    entry.ready = settled(img);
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
    engine: 'LEGACY', // PE-6a: 'LEGACY' (penggambar lama) | 'TIERED' (peta AeternaMaps bertingkat)
    mdMapId: null,    // ID resmi mini dungeon aktif (md_z<Z>_<N>) untuk peta MINI_DUNGEON lama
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
      joystick: null
    },
    lightCanvas: null,
    lightCtx: null,
    listenersBound: false,

    cols: 48,
    rows: 48,
    grid: [],
    decoSeed: [],
    explored: [],
    explore: null, // Kartu Jelajah: petak minimap Zona Lantai { mapId, cols, rows, pw, open }, null di peta lain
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
    lastCell: -1,     // sel terakhir di mesin lama (pemeriksaan rahasia per langkah)
    wasInVillage: false,
    flashAlpha: 0,
    flashColor: '#ffffff',

    nearbyObj: null,
    spawns: {},

    hold: false,      // PE-6b: kendali ditahan (pemicu cerita / tempur dari objek atau gauge)
    sessionId: 0,     // PE-6b: naik di tiap Roaming.start (callback lama dari peta lain diabaikan)
    lastMap: null,    // PE-6b: { id, mapType } peta terakhir yang dimulai (pembersihan saat keluar)
    timeOfDay: 'DAY', // waktu dunia yang terakhir dibaca (syncTimeOfDay)
    mood: 'DAY',      // suasana yang digambar: DAY | DUSK | NIGHT | DUNGEON | INDOOR
    testReturn: null, // PE-6b: { floor, zone } sebelum peta uji dibuka (tombol Ke kota)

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

  // Isi bicara NPC kota dan desa Zona 1 (isian talk). NPC tanpa isian di sini memakai fallbackText.
  const SAFE_NPC_TALK = {
    npc_merchant_town1: [
      'Cari perbekalan sebelum naik lantai? Semua barang di sini pilihan terbaik.',
      'Jangan pelit membawa ramuan, perjalanan di Dataran Mula sering tak terduga.',
      'Silakan lihat-lihat dulu, tidak usah terburu-buru.'
    ],
    npc_blacksmith_town1: [
      'Bilah yang tumpul hanya akan merepotkanmu di luar gerbang kota.',
      'Kalau senjatamu terasa kurang mantap, bawa saja ke mejaku untuk ditempa.',
      'Besi yang bagus butuh perawatan, sama seperti tekad petualang.'
    ],
    npc_innkeeper_town1: [
      'Selamat datang di penginapan Firstbell. Silakan istirahat jika tubuhmu mulai lelah.',
      'Banyak petualang singgah di sini sekadar melepas penat dari bisingnya pasar.',
      'Kamar kami selalu rapi dan siap kapan pun kamu butuh tempat tenang.'
    ],
    npc_guard_town1_1: [
      'Gerbang Firstbell selalu dijaga ketat, jadi kamu bisa beristirahat tenang di dalam.',
      'Di luar sana jalannya masih panjang. Pastikan perlengkapanmu tidak ada yang tertinggal.'
    ],
    npc_guard_town1_2: [
      'Banyak wajah baru lewat gerbang ini, semuanya membawa tekad masing-masing.',
      'Jangan memaksakan diri kalau tenaga sudah habis. Kota ini selalu terbuka untukmu kembali.'
    ],
    npc_innkeeper_f2: [
      'Debu bukit gersang ini memang bikin tenggorokan kering. Masuklah, ada air bersih di dalam.',
      'Tempat kami sederhana, tapi cukup sejuk untuk berteduh dari terik dataran ini.'
    ],
    npc_innkeeper_f3: [
      'Kabut di hutan luar sana sering bikin arah jadi samar. Syukurlah kamu sampai ke desa.',
      'Gantungkan jubah lembapmu di dekat perapian, lalu istirahatlah sejenak.'
    ],
    npc_innkeeper_f4: [
      'Mendaki jalur tebing pasti menguras tenaga. Kakimu butuh istirahat di tempat yang datar.',
      'Dinding penginapan ini kokoh menahan angin tebing, jadi kamu bisa tidur nyenyak.'
    ],
    npc_innkeeper_f6: [
      'Udara dataran tinggi ini memang tipis dan sejuk. Silakan hangatkan badan di dalam.',
      'Banyak pelancong mampir setelah melintasi pilar warp di dekat sini.'
    ],
    npc_innkeeper_f7: [
      'Syukurlah kamu tiba dengan selamat. Jalur perbukitan di luar sana memang rawan gangguan.',
      'Di dalam desa ini aman. Taruh tasmu dan lepaskan lelahmu dulu.'
    ],
    npc_innkeeper_f8: [
      'Tutup pintunya rapat-rapat, angin punggung bukit ini kencang sekali menerpa wajah.',
      'Minumlah teh hangat di dalam, biar tubuhmu tidak kaku kena embusan angin.'
    ],
    npc_innkeeper_f9: [
      'Dataran seluas ini kadang bikin langkah terasa tak ada ujungnya. Singgahlah sebentar.',
      'Penginapan ini tempat terakhir yang tenang sebelum kamu melangkah lebih jauh lagi.'
    ],
    npc_elder_f2: [
      'Tanah di bukit ini memang kering, tapi rumput liar tetap sanggup tumbuh di sela batu.',
      'Begitu pula petualang. Selama langkahmu mantap, medan gersang bukan halangan.'
    ],
    npc_elder_f3: [
      'Jangan tergesa-gesa saat melangkah di hutan berkabut. Dengarkan sekelilingmu baik-baik.',
      'Kabut tidak pernah berniat jahat, ia hanya menguji seberapa tenang pikiranmu.'
    ],
    npc_elder_f4: [
      'Dari tepi tebing ini, Dataran Mula terlihat begitu luas dan dalam.',
      'Setiap pijakan di jalur sempit mengajarkan kita untuk tidak meremehkan langkah kecil.'
    ],
    npc_elder_f6: [
      'Pilar warp di dataran tinggi ini sudah berdiri jauh sebelum desa kami ramai.',
      'Ia memudahkan perjalanan, tapi tetap saja kaki sendiri yang menentukan seberapa jauh kita pergi.'
    ],
    npc_elder_f7: [
      'Perbukitan ini dulunya tenang, sebelum banyak pengacau berkeliaran di jalur utama.',
      'Tetap waspada di jalan, anak muda. Jangan mudah lengah di tempat yang sepi.'
    ],
    npc_elder_f8: [
      'Angin di punggung bukit ini tak pernah berhenti bertiup, membawa kabar dari kejauhan.',
      'Kalau kamu melawannya dengan kaku, kamu cepat lelah. Ikuti saja iramanya.'
    ],
    npc_elder_f9: [
      'Hamparan luas di lantai ini membuat langit terasa begitu dekat dengan tanah.',
      'Banyak yang terpesona oleh lapangnya pandangan, hingga lupa memeriksa bekal di punggungnya.'
    ]
  };

  function applySafeNpcTalk(objects) {
    objects.forEach(function (o) {
      if (o.type !== 'NPC' || !SAFE_NPC_TALK[o.id]) return;
      o.talk = SAFE_NPC_TALK[o.id];
      delete o.fallbackText;
    });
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
        fallbackText: 'Selamat datang! Ramuan dan perlengkapan ada di Pasar.', opens: 'market',
        label: 'Bicara: Pedagang'
      },
      {
        id: 'npc_blacksmith_town' + z, type: 'NPC', charId: 'npc_merchant', name: 'Pandai Besi',
        c: 19, r: 9, dir: 'DOWN',
        fallbackText: 'Bawa material, nanti kutempa jadi senjata yang layak.', opens: 'forge',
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

    applySafeNpcTalk(data.objects);

    // Seluruh peta kota langsung terlihat di minimap (kota aman)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        data.explored[r][c] = 1;
      }
    }

    // Titik muncul bernama: default (alun-alun selatan), from_town (kembali dari lantai, depan gerbang),
    // from_floor (turun lewat STAIRS_DOWN, titik yang sama), from_warp (di samping kristal warp).
    data.startTile = { c: 13, r: 21 };
    data.spawns = {
      from_floor: { c: 13, r: 4, dir: 'DOWN' },
      from_town: { c: 13, r: 4, dir: 'DOWN' },
      from_warp: { c: 15, r: 16, dir: 'DOWN' }
    };
    return data;
  }

  // ---------- SKALA 1b: VILLAGE (DESA AMAN, ID resmi village_<F> — 24x24) ----------
  // Desa (danger false) hanya berisi penginapan, Pasar, Papan Quest, pintu keluar ke lantai, Tetua (Zona 1:
  // Sesepuh), pemilik penginapan, satu warga (bukan Zona 1), dan (lantai warp saja) kristal warp. Tanpa Tempa.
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

    const elderName = zone === 1 ? 'Sesepuh Desa' : 'Tetua Desa';
    data.objects.push(
      {
        id: 'obj_fac_inn_v' + floor, type: 'FACILITY', facility: 'inn',
        c: 6, r: 7, label: 'Menginap di Penginapan Desa', markerColor: '#facc15'
      },
      // D82: Pasar dan Papan Quest di sisi kanan lapangan, di luar jalan.
      {
        id: 'obj_fac_market_v' + floor, type: 'FACILITY', panel: 'market', tab: 'PASAR',
        c: 15, r: 11, label: 'Masuk Pasar', markerColor: '#38bdf8'
      },
      {
        id: 'obj_fac_quest_v' + floor, type: 'FACILITY', panel: 'quest', tab: null,
        c: 15, r: 13, label: 'Buka Papan Quest', markerColor: '#22c55e'
      },
      {
        id: 'obj_vexit_' + floor, type: 'VILLAGE_EXIT', targetFloor: floor,
        c: 11, r: 21, label: 'Keluar ke Lantai ' + floor
      },
      {
        id: 'npc_elder_f' + floor, type: 'NPC', charId: 'npc_elder', name: elderName,
        c: 17, r: 8, dir: 'DOWN',
        fallbackText: 'Selamat datang di desa Lantai ' + floor + '. Beristirahatlah sebelum melanjutkan.',
        label: 'Bicara: ' + elderName
      },
      {
        id: 'npc_innkeeper_f' + floor, type: 'NPC', charId: 'npc_villager', name: 'Pemilik Penginapan',
        c: 8, r: 8, dir: 'DOWN',
        fallbackText: 'Kamar kecil, tapi hangat. Mau menginap?',
        label: 'Bicara: Pemilik Penginapan'
      }
    );
    if (zone !== 1) {
      data.objects.push({
        id: 'npc_villager_f' + floor, type: 'NPC', charId: 'npc_villager', name: 'Warga Desa',
        c: 15, r: 15, dir: 'LEFT',
        fallbackText: 'Jalan keluar desa ada di selatan.',
        label: 'Bicara: Warga'
      });
    }

    // Desa Lantai 2: dua pemain beristirahat, hanya antara malam di desa dan pagi hari ke-2.
    if (floor === 2) {
      data.objects.push(
        {
          id: 'npc_player_f2_1', type: 'NPC', charId: 'npc_player', name: 'Pemain Bertombak',
          c: 8, r: 11, dir: 'RIGHT', reqFlag: 'SEEN_z1_f2_village_night', hideFlag: 'SEEN_z1_f2_day2_players',
          talk: ['Bukit gersang ini ternyata lebih melelahkan dari bayanganku, aku mau istirahat sebentar.'],
          label: 'Bicara: Pemain Bertombak'
        },
        {
          id: 'npc_player_f2_2', type: 'NPC', charId: 'npc_player', name: 'Pemain Berpedang',
          c: 9, r: 11, dir: 'LEFT', reqFlag: 'SEEN_z1_f2_village_night', hideFlag: 'SEEN_z1_f2_day2_players',
          talk: ['Kalau sudah sampai desa ini, rasanya lega sekali bisa duduk tanpa khawatir ada monster.'],
          label: 'Bicara: Pemain Berpedang'
        }
      );
    }

    // Desa Lantai 8 dan 9: tokoh cerita Arc 2 (AR-2b Bagian 2), di sisi kiri lapangan supaya jalan tetap kosong.
    if (floor === 8) {
      data.objects.push({
        id: 'masaru', type: 'NPC', charId: 'npc_player', name: 'Masaru',
        c: 8, r: 12, dir: 'RIGHT', hideFlag: 'F8_DUEL_WON',
        talk: [
          'Jangan cuma lewat di pinggir alun-alun. Kalau kau tidak menyembunyikan apa pun, bicara langsung di depanku.',
          'Seluruh desa ini menunggu jawabanmu.'
        ],
        label: 'Bicara: Masaru'
      });
    }
    // Kensei baru hilang di akhir rapat besar: bila aplikasi ditutup di tengahnya, rapat bisa diulang.
    if (floor === 9) {
      data.objects.push({
        id: 'kensei', type: 'NPC', charId: 'kensei', name: 'Kensei',
        c: 8, r: 12, dir: 'RIGHT', hideFlag: 'F9_READY_L10',
        talk: ['Celah Timur ada di sisi kanan dataran Lantai 9. Tolong bantu Toma dan Makoto membawa tiga perintis itu pulang.'],
        label: 'Bicara: Kensei'
      });
    }

    applySafeNpcTalk(data.objects);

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
        // Zona 1: tanpa petunjuk pintu dungeon (P0 v3.11, rahasia peta).
        fallbackText: 'Jalur utara menuju tangga naik' + (zone === 1 ? '.' : ', sementara barat dan timur menyimpan peti serta pintu dungeon.'),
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
    const isNextL5 = ascendGoesToDungeonL5(nextFloor);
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
      // Tampil atau tidaknya diputuskan refreshObjects (Sistem.isMiniDungeonVisible).
      data.objects.push({
        id: 'gate_md', type: 'MINI_DUNGEON_GATE',
        c: westGlade.cx, r: westGlade.cy,
        mdId: mdId,
        discovered: false,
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
        label: 'Ambil'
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
    // PE-6b: titik depan gerbang dungeon (keluar portal / kalah di Dungeon L5 muncul di sini).
    data.spawns = { from_dungeon: { c: westGlade.cx, r: westGlade.cy + 1, dir: 'DOWN' } };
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
      // Mode data resmi: penjaga = bossSpeciesId & archetypeId dari MINI_DUNGEONS; namanya nama spesies itu
      // (peta tetap memakai customName objek BOSS di petanya).
      const guardId = officialMd ? officialMd.archetypeId : guardianArch.id;
      const guardArch = ((global.AeternaData || {}).MONSTER_ARCHETYPES || {})[guardId] || guardianArch;
      const guardName = (officialMd && (getSpeciesDef(officialMd.bossSpeciesId) || {}).name) || 'Penjaga ' + guardArch.name;

      if (!isCleared) {
        data.objects.push({
          id: 'mini_boss', type: 'MINIBOSS', c: midX, r: 7,
          mdId: mdId, archId: guardId, speciesId: (officialMd && officialMd.bossSpeciesId) || null,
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
        label: 'Ambil'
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
    // Zona 1 di luar dungeon: daun dan kunang-kunang digambar gerak alam (bagian 13c).
    if (theme.particleType === 'LEAF_FIREFLY' && !isDungeonScale(state.mapType)) return;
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
      if (isLegacyTrapShown(o, ins)) blockedTrap[o.r * cols + o.c] = 1;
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

  function isLegacyTrapShown(o, ins) {
    if (o.type !== 'TRAP') return false;
    return o.trapKind ? !o.triggered && !o.disarmed && ins >= o.insThreshold : isTrapShown(o);
  }

  function legacyTrapShownAt(c, r, ins) {
    return state.objects.some(function (o) { return o.c === c && o.r === r && isLegacyTrapShown(o, ins); });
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
        const stepX = dx * 0.24;
        const stepY = dy * 0.24;
        comp.x += stepX;
        comp.y += stepY;
        comp.isMoving = true;
        // Fase langkah mengikuti jarak yang benar-benar ditempuh (faktor sama dengan Sora)
        comp.walkPhase += Math.hypot(stepX, stepY) * 0.06;
        if (Math.abs(dx) > Math.abs(dy)) comp.dir = dx > 0 ? 'RIGHT' : 'LEFT';
        else comp.dir = dy > 0 ? 'DOWN' : 'UP';
      } else {
        comp.isMoving = false;
      }
    }
  }

  function updateFogOfWar() {
    if (state.explore) return; // Zona Lantai: petak 4x4 (exploreAround), tanpa lentera
    const pc = Math.floor(state.player.x / TILE_W);
    const pr = Math.floor(state.player.y / TILE_H);
    const baseRadius = getLanternRadius();
    const radiusPx = isSafeMapType(state.mapType) ? Math.max(baseRadius * 1.4, 240) : baseRadius;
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
  }

  // ---------- Kartu Jelajah (P0 v3.12): minimap Zona Lantai terungkap per petak 4x4 sel ----------
  // Catatan tersimpan di Sistem (world.exploredMaps). Peta uji test_* hanya selama sesi petanya.
  const EXPLORE_PATCH = 4;
  const EXPLORE_RADIUS = 6; // sel; Insight dan lentera tidak berpengaruh
  const HOLE_MAX = 4;       // lubang tertutup sampai 4 sel digambar sebagai lantai

  function beginExplore(mapId, mapType, cols, rows) {
    state.explore = null;
    if (mapType !== 'FLOOR') return;
    const pw = Math.ceil(cols / EXPLORE_PATCH);
    const ex = { mapId: mapId, cols: cols, rows: rows, pw: pw, open: new Uint8Array(pw * Math.ceil(rows / EXPLORE_PATCH)) };
    (callSistem('getExplored', mapId) || []).forEach(function (n) { ex.open[n] = 1; });
    state.explore = ex;
  }

  function isCellExplored(c, r) {
    const ex = state.explore;
    return ex.open[Math.floor(r / EXPLORE_PATCH) * ex.pw + Math.floor(c / EXPLORE_PATCH)] === 1;
  }

  // Awal peta dan tiap selesai satu langkah: buka semua petak yang punya sel dalam radius dari pemain.
  function exploreAround(c, r) {
    const ex = state.explore;
    if (!ex) return;
    const near = [];
    let changed = false;
    for (let n = 0; n < ex.open.length; n++) {
      const c0 = (n % ex.pw) * EXPLORE_PATCH, r0 = Math.floor(n / ex.pw) * EXPLORE_PATCH;
      const dc = c - clamp(c, c0, Math.min(c0 + EXPLORE_PATCH, ex.cols) - 1);
      const dr = r - clamp(r, r0, Math.min(r0 + EXPLORE_PATCH, ex.rows) - 1);
      if (dc * dc + dr * dr > EXPLORE_RADIUS * EXPLORE_RADIUS) continue;
      near.push(n);
      if (!ex.open[n]) { ex.open[n] = 1; changed = true; }
    }
    if (!changed) return;
    if (tiered.map) tiered.map.minimapDirty = true;
    if (!isTestMapId(ex.mapId)) callSistem('markExplored', ex.mapId, near);
  }

  // Bentuk minimap Zona Lantai (D84): 1 = bisa diinjak, 2 = lubang kecil yang diisi, 0 = gelap (hutan, batu,
  // tebing, air, benda solid). Lubang = kelompok sel bersisian yang tidak menyentuh tepi peta.
  function minimapShape(cols, rows, passable) {
    const n = cols * rows;
    const shape = new Uint8Array(n);
    const seen = new Uint8Array(n);
    for (let i = 0; i < n; i++) if (passable(i)) shape[i] = seen[i] = 1;
    for (let i = 0; i < n; i++) {
      if (seen[i]) continue;
      const group = [i];
      let edge = false;
      seen[i] = 1;
      for (let k = 0; k < group.length; k++) {
        const j = group[k], c = j % cols, r = (j - c) / cols;
        if (c === 0 || r === 0 || c === cols - 1 || r === rows - 1) edge = true;
        [c > 0 ? j - 1 : -1, c < cols - 1 ? j + 1 : -1, j - cols, j + cols].forEach(function (x) {
          if (x < 0 || x >= n || seen[x]) return;
          seen[x] = 1;
          group.push(x);
        });
      }
      if (!edge && group.length <= HOLE_MAX) group.forEach(function (j) { shape[j] = 2; });
    }
    return shape;
  }

  // Objek boleh tampil di minimap? Zona Lantai: petaknya terungkap, kecuali gerbang desa dan sasaran cerita
  // ("!") yang selalu tampil. Peta bertingkat lain: selalu. Peta lama lain: selnya sudah terlihat.
  function isOnMinimap(o) {
    if (o._visible === false || isMdCover(o)) return false;
    if (state.explore) return o.type === 'VILLAGE_GATE' || Boolean(o._story) || isCellExplored(o.c, o.r);
    return state.engine === 'TIERED' || state.explored[o.r][o.c] !== 0;
  }

  // ---------- Rahasia peta (P0 v3.11): jebakan ber-insightReq ----------
  // Gerbang mini dungeon HIDDEN tidak muncul sendiri: tertutup batu besar sampai diperiksa (examineMdCover).
  const REVEAL_RADIUS = 5; // sel
  const REVEAL_TEXT = 'Ada yang ganjil di sekitar sini.';

  // Rujukan Sistem.canReveal untuk objek yang masih tersembunyi, atau null (bukan rahasia / sudah tampil /
  // tidak ada di peta karena showFlag/hideFlag).
  function hiddenRefOf(o, mapId) {
    if (!objectFlagsOk(o)) return null;
    if (o.type !== 'TRAP' || o.trapKind || o.triggered || o._revealed || o.visible === true || isChestTrap(o)) return null;
    if (o.insightReq === undefined || o.insightReq === null) return null;
    return { mapId: mapId, objectId: o.id, insightReq: o.insightReq };
  }

  // Dipanggil setiap selesai satu langkah dan setiap kendali kembali ke pemain.
  function checkHiddenNearby() {
    const S = getSistem();
    if (!state.active || !S.state || typeof S.canReveal !== 'function' || typeof S.revealHidden !== 'function') return;
    const here = currentPosition();
    let found = false;
    for (let i = 0; i < state.objects.length; i++) {
      const o = state.objects[i];
      const ref = hiddenRefOf(o, here.mapId);
      if (!ref || Math.hypot(o.c - here.col, o.r - here.row) > REVEAL_RADIUS || !S.canReveal(ref)) continue;
      const res = S.revealHidden(ref);
      if (res && res.ok) found = true;
    }
    if (!found) return;
    refreshObjects();
    playSFX('ui_click');
    uiToast(REVEAL_TEXT, 'info');
  }

  // ==========================================================================
  // 9. DANGER GAUGE, DESA SINGGAH AUTO-REFILL, JEBAKAN & TEMPUR
  // ==========================================================================
  function updateDangerUI() {
    const el = state.dom.dangerFill;
    if (!el) return;
    // Peta tanpa Danger Gauge: bar tidak tampil sama sekali.
    if (el.parentElement) el.parentElement.hidden = !isDangerMap();
    const pct = isDangerMap() ? clamp(state.danger, 0, 100) : 0;
    el.style.width = pct.toFixed(1) + '%';

    let color = '#22c55e';
    if (pct >= 80) color = '#ef4444';
    else if (pct >= 50) color = '#eab308';

    el.style.backgroundColor = color;
    el.style.background = color;
    el.style.boxShadow = pct >= 80 ? '0 0 10px rgba(239,68,68,0.85)' : 'none';
  }

  // P0 5.9c: nama tempat dan waktu di bawah minimap (hanya menampilkan).
  const TIME_LABEL = { DAY: 'Siang', DUSK: 'Senja', NIGHT: 'Malam' };
  function placeName() {
    if (state.engine === 'TIERED' && tiered.map && tiered.map.name) return tiered.map.name;
    const info = getSafeMapInfo(state.customMapId);
    if (info && info.name) return info.name;
    const md = state.mdMapId ? getMiniDungeon(state.zone, state.floor, state.customMapId) : null;
    if (md && md.name) return md.name;
    if (state.mapType === 'LABYRINTH') return 'Labirin Lantai ' + state.floor;
    if (state.mapType === 'DUNGEON_L5') return 'Dungeon Lantai ' + state.floor;
    return 'Lantai ' + state.floor;
  }

  function updatePlaceUI() {
    const el = document.getElementById('roam-place');
    if (!el || !el.firstElementChild) return;
    el.firstElementChild.textContent = placeName().replace(' · ', ' ');
    el.lastElementChild.textContent = TIME_LABEL[state.timeOfDay] || '';
  }

  // PE-8a: kumpulan musuh Danger Gauge = spesies MOB zona (helpers.getZoneSpecies). Zona tanpa spesies:
  // arketipe zona, speciesId lewat helpers.resolveSpecies bila tepat satu calon.
  function getEncounterPool(zone) {
    const D = global.AeternaData;
    const H = D && D.helpers;
    if (H && typeof H.getZoneSpecies === 'function') {
      const ids = H.getZoneSpecies(zone, 'MOB') || [];
      const list = ids.map(function (id) {
        const sp = getSpeciesDef(id);
        return { id: id, speciesId: id, archetypeId: (sp && sp.archetypeId) || null, name: (sp && sp.name) || id };
      });
      if (list.length) return list;
    }
    return getZoneArchetypes(zone).map(function (a) {
      const sid = H && typeof H.resolveSpecies === 'function' ? H.resolveSpecies(a.id, zone, 'MOB') : null;
      const sp = sid ? getSpeciesDef(sid) : null;
      return { id: sid || a.id, speciesId: sid || null, archetypeId: a.id, name: (sp && sp.name) || a.name || a.id };
    });
  }

  // Kumpulan musuh acak per lantai (Zona Lantai Zona 1) dan per mini dungeon (ID peta). Yang tidak ditulis =
  // semua spesies zona.
  const FLOOR_ENCOUNTER_RULES = {
    1: { species: ['mon_z1_wolf'], elite: false },
    2: { species: ['mon_z1_wolf', 'mon_z1_raider', 'mon_z1_slime'], elite: true }
  };

  const MD_ENCOUNTER_RULES = {
    md_z1_1: { species: ['mon_z1_wolf', 'mon_z1_raider'], elite: true }
  };

  function getFloorEncounterRule() {
    if (state.mapType === 'MINI_DUNGEON') return MD_ENCOUNTER_RULES[getMapKey()] || null;
    return (state.mapType === 'FLOOR' && state.zone === 1 && FLOOR_ENCOUNTER_RULES[state.floor]) || null;
  }

  function poolEnemy(entry, level, extra) {
    const e = { level: level };
    if (entry.speciesId) e.speciesId = entry.speciesId;
    if (entry.archetypeId) e.archetypeId = entry.archetypeId;
    return Object.assign(e, extra || {});
  }

  // Nama arena yang sah (assets/arenas): z<zona>_plains | _forest | _dungeon | _boss. Lainnya (mis. nilai
  // lama "arena_z1_field") dianggap tidak ada.
  function validArenaId(id) {
    return typeof id === 'string' && /^z([1-9]|10)_(plains|forest|dungeon|boss)$/.test(id) ? id : null;
  }

  // arenaId encounter (PE-8a): (1) arenaId objek BOSS, (2) field arenaId peta, (3) bawaan: bos (eboss_/boss_)
  // = z<Z>_boss; mini dungeon, Dungeon L5, Labirin = z<Z>_dungeon; Zona 1 lantai 2-3 = z1_forest; lainnya z<Z>_plains.
  function pickEncounterArena(obj, isBossFight) {
    const fromObj = validArenaId(obj && obj.arenaId);
    if (fromObj) return fromObj;
    const fromMap = state.engine === 'TIERED' && tiered.map ? validArenaId(tiered.map.arenaId) : null;
    if (fromMap) return fromMap;
    const z = clamp(state.zone || 1, 1, 10);
    if (isBossFight) return 'z' + z + '_boss';
    if (isDungeonScale(state.mapType)) return 'z' + z + '_dungeon';
    if (state.mapType === 'FLOOR' && z === 1 && (state.floor === 2 || state.floor === 3)) return 'z1_forest';
    return 'z' + z + '_plains';
  }

  function buildRandomEncounterPayload() {
    const rule = getFloorEncounterRule();
    let pool = getEncounterPool(state.zone);
    if (rule) {
      const allowed = pool.filter(function (e) { return rule.species.indexOf(e.speciesId) !== -1; });
      if (allowed.length) pool = allowed;
    }
    function pick() { return pool[Math.floor(Math.random() * pool.length)]; }
    const enemies = [];

    // Komposisi dari ENCOUNTER_WEIGHTS (MOB, MOB_ALT, ELITE)
    let weights = getEncounterWeights();
    if (rule && !rule.elite) {
      const noElite = weights.filter(function (w) { return (w.composition || []).indexOf('ELITE') === -1; });
      weights = noElite.length ? noElite : [{ id: 'LIGHT', weight: 1, composition: ['MOB', 'MOB'] }];
    }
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
        enemies.push(poolEnemy(elite, state.floor + 1, {
          tier: 'ELITE',
          isElite: true,
          customName: (elite.name || elite.id) + ' (Elite)'
        }));
        return;
      }
      if (!m1) m1 = pick();
      if (code === 'MOB_ALT') {
        let m2 = pick();
        if (pool.length > 1) {
          let guard = 0;
          while (m2.id === m1.id && guard++ < 8) m2 = pick();
        }
        enemies.push(poolEnemy(m2, state.floor));
        return;
      }
      enemies.push(poolEnemy(m1, state.floor));
    });

    // C9 / PE-8a: Zona Lantai false/false/false/true/false; Mini Dungeon false/false/true/true/false;
    // Labirin (dan Dungeon L5) false/false/true/true/true (isBoss/isRaid/isDungeon/canFlee/supportGauge).
    const payload = {
      isBoss: false,
      isRaid: false,
      isDungeon: isDungeonScale(state.mapType),
      canFlee: true,
      supportGauge: mapHasSupportGauge(),
      zone: state.zone,
      floor: state.floor,
      arenaId: pickEncounterArena(null, false),
      enemies: enemies
    };
    attachAssists(payload);
    return payload;
  }

  // Support Gauge mengikuti peta: true hanya di Dungeon L5 dan Labirin (C6, C9).
  function mapHasSupportGauge() {
    return state.mapType === 'DUNGEON_L5' || state.mapType === 'LABYRINTH';
  }

  // assists = Sistem.getAvailableAssists() (PE-8a) bila supportGauge true. Tanpa fungsi itu (uji mandiri),
  // isian assists tidak diisi dan Tempur memakai daftar bawaannya.
  function attachAssists(encounter) {
    if (!encounter.supportGauge) return encounter;
    const S = getSistem();
    if (S && S.state && typeof S.getAvailableAssists === 'function') {
      try {
        const list = S.getAvailableAssists();
        if (Array.isArray(list)) encounter.assists = list.slice();
      } catch (err) {
        console.error('[Roaming] Sistem.getAvailableAssists gagal:', err);
      }
    }
    return encounter;
  }

  // ---------- Danger Gauge bersama (kedua mesin) ----------
  // Bawaan per jenis peta (C9): Zona Lantai ya, kota & desa tidak, Dungeon L5 tidak di Zona 1, Labirin ya,
  // Mini Dungeon ya. Peta bertingkat: isian danger di data peta menimpa bawaan.
  function defaultDanger(mapType, zone) {
    if (mapType === 'FLOOR' || mapType === 'LABYRINTH' || mapType === 'MINI_DUNGEON') return true;
    if (mapType === 'DUNGEON_L5') return zone > 1;
    return false;
  }

  function isDangerMap() {
    if (isSafeMapType(state.mapType)) return false;
    if (state.engine === 'TIERED' && tiered.map) return tiered.map.danger;
    return defaultDanger(state.mapType, state.zone);
  }

  // Checkpoint Safe Spot aktif di peta ini (C3): Danger Gauge berhenti bertambah.
  function isCheckpointHere() {
    const S = getSistem();
    const cp = S.state && S.state.world && S.state.world.checkpoint;
    return Boolean(cp && cp.mapId && cp.mapId === getMapKey());
  }

  // Laju pengisian (per piksel gerak mesin lama): Dungeon L5 0,032, Lantai 0,041, lainnya 0,055
  // (FIX-4: 1,5x lebih lambat dari laju sebelum FIX-3).
  function dangerRate() {
    return state.mapType === 'DUNGEON_L5' ? 0.032 : (state.mapType === 'FLOOR' ? 0.041 : 0.055);
  }

  // Tambah Danger sesuai jarak gerak (satuan piksel mesin lama). true = encounter dimulai.
  function addDanger(movedDist) {
    if (!isDangerMap() || isCheckpointHere() || state.graceSteps > 0) return false;
    state.danger = Math.min(100, state.danger + movedDist * dangerRate());
    updateDangerUI();
    if (state.danger >= 100) {
      triggerRandomEncounter();
      return true;
    }
    return false;
  }

  function triggerRandomEncounter() {
    state.danger = 0;
    updateDangerUI();
    playSFX('hit');

    holdControl();
    const payload = buildRandomEncounterPayload();
    logControl('BATTLE', { source: 'GAUGE', enc: encounterSummary(payload) });

    startBattleWithFallback(payload, function (result, applied) {
      handleBattleResult(result, null, applied);
    });
  }

  // `applied` = nilai balik Sistem.applyBattleResult (sudah diterapkan oleh Tempur).
  // Fungsi ini TIDAK menerapkan EXP/koin/drop/bos lagi; hanya pesan & alur layar.
  function handleBattleResult(result, sourceObj, applied) {
    const sistem = getSistem();
    const outcome = (result && result.outcome) || 'WIN';

    if ((applied && applied.gameOver) || !isRunLive()) {
      // Mode Ironman/Aeterna: save sudah dihapus Sistem; Roaming berhenti total, ke layar judul.
      stopForRunEnd();
      if (global.UI && typeof global.UI.switchScreen === 'function') {
        global.UI.switchScreen('TITLE');
      }
      return;
    }

    if (outcome === 'DEFEAT') {
      if (!applied) uiToast('Party tumbang! Mundur ke Kota Aman...', 'danger');
      applyDefeatConsequence();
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
        }
        // Objek BOSS (PE-6b) memakai afterObjectBattle (BATTLE_END), bukan fungsi ini.
      } else if (applied && applied.message) {
        if (!applied.summary) uiToast(applied.message, 'success'); // isinya sudah di panel hasil
      } else if (result && (result.expTotal || result.coinsTotal)) {
        uiToast('Menang! +' + (result.expTotal || 0) + ' EXP, +' + (result.coinsTotal || 0) + ' Koin', 'success');
      }
    } else if (outcome === 'FLEE') {
      uiToast((applied && applied.message) || 'Berhasil melarikan diri dari pertempuran.', 'warn');
    }

    state.graceSteps = 2.4;
    if (typeof sistem.save === 'function') sistem.save();
    uiUpdateHUD();
    playMapBGM();
    returnControl();
  }

  function playMapBGM() {
    if (state.engine === 'TIERED' && tiered.map && tiered.map.bgm) playBGM(tiered.map.bgm);
    else playBGM(isSafeMapType(state.mapType) ? 'town' : 'explore');
  }

  // Konfigurasi Roaming.start dari Sistem.getDefeatPoint. Lantai memakai floorStartCfg: peta lama tanpa
  // sumber bertingkat tidak boleh menerima mapId (customMapId = benih peta lama).
  function defeatStartCfg(p) {
    if (p.mapType === 'FLOOR' && !isTestMapId(p.mapId)) return floorStartCfg(p.floor, p.spawn || 'default');
    return {
      mapType: p.mapType, floor: p.floor, zone: p.zone, mapId: p.mapId,
      spawn: p.spawn || 'default', onExitTown: state.config.onExitTown
    };
  }

  // Akibat kalah biasa (D52; Sistem.applyBattleResult sudah memulihkan party 50%). Dipanggil setelah
  // BATTLE_END (bila ada) tanpa relocated. Pindah ke Sistem.getDefeatPoint(): kota/desa lewat
  // Sistem.enterSafeMap (di Roaming.start), keluar Dungeon L5 / Labirin = resetParty + clearCheckpoint.
  // Urutannya P0 8.10: layar hitam (UI.showDefeatNotice), lalu di baliknya pindah dan save, dan baru sesudah
  // layar itu selesai kendali serta adegan ENTER_MAP jalan.
  // Trap Zone, penghadang, dan mini bos tidak ditandai; quest tetap aktif. Dungeon L5 -> floor_<F> from_dungeon.
  function applyDefeatConsequence() {
    state.hold = false;
    const S = getSistem();
    const fromKey = getMapKey();
    const fromType = state.mapType;
    let point = null;
    if (S && S.state && typeof S.getDefeatPoint === 'function') {
      try {
        point = S.getDefeatPoint(fromKey);
      } catch (err) {
        console.error('[Roaming] Sistem.getDefeatPoint gagal:', err);
        point = null;
      }
    }
    if (point && point.mapType) {
      logControl('DEFEAT_POINT', { from: fromKey, to: point.mapId, spawn: point.spawn });
      const release = holdArrival();
      if (global.UI && typeof global.UI.showDefeatNotice === 'function') global.UI.showDefeatNotice(point, release);
      else release();
      if (point.mapId !== fromKey && isPartyDungeonMap(fromType)) {
        callSistem('resetParty');
        callSistem('clearCheckpoint');
      }
      if (global.UI && typeof global.UI.switchScreen === 'function') global.UI.switchScreen('ROAMING');
      Roaming.start(defeatStartCfg(point));
      callSistem('save');
      return;
    }
    // Tanpa Sistem asli (uji mandiri): sesi peta berakhir, ke Kota Aman (perilaku lama).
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
  }

  // Jebakan diinjak (mesin lama). Semua jebakan mengirim OBJECT_USED lebih dulu (B4) lewat lapisan
  // perilaku objek: jebakan lama (trapKind) memakai efek lama, TRAP baru (C6) memakai mode WAVE/HP.
  // true = alur dijeda (kendali ditahan sampai efek selesai).
  function checkTrapStep() {
    const pc = Math.floor(state.player.x / TILE_W);
    const pr = Math.floor(state.player.y / TILE_H);

    for (let i = 0; i < state.objects.length; i++) {
      const obj = state.objects[i];
      if (obj.type !== 'TRAP' || obj.triggered || obj.disarmed || obj._visible === false) continue;
      if (obj.c === pc && obj.r === pr) {
        useObject(obj, { stepped: true });
        return true;
      }
    }
    return false;
  }

  // Efek jebakan lama saat diinjak (SPIKE: HP lewat Sistem.adjustHp; ALARM: Danger +35).
  function legacyTrapStepEffect(obj) {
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

  // ==========================================================================
  // 10. INTERAKSI OBJEK KONTEKSTUAL (#btn-roam-act)
  // --------------------------------------------------------------------------
  // PE-6b: SATU lapisan perilaku objek untuk KEDUA mesin (lama & bertingkat). Kedua mesin berbagi
  // state.objects (bentuk { id, type, c, r, ... }); yang beda per mesin hanya gambar, sel solid, dan
  // pemicu injak (checkTrapStep / onTieredArrive). PE-9a cukup memindahkan data peta.
  // Alur tiap objek (B4): tahan kendali -> OBJECT_USED { objectId, floor, mapType } -> di dalam done:
  // run berakhir = berhenti total; relocated = tidak berbuat apa pun; selain itu fungsi objek jalan,
  // lalu kendali kembali lewat returnControl (checkQuestTriggers, B5).
  // ==========================================================================
  const HANDOFF = 'HANDOFF'; // fungsi objek menyerahkan alur (pindah peta, tempur, panel)

  function sysHasFlag(key) {
    const S = getSistem();
    if (!key || !S || !S.state || typeof S.hasFlag !== 'function') return false;
    return Boolean(S.hasFlag(key));
  }

  function isTestMapId(id) {
    return /^test_/.test(String(id || ''));
  }

  // Tingkat musuh objek BOSS/BLOCKER (mesin bertingkat menyimpannya di enemyTier).
  function enemyTierOf(o) {
    if (o.enemyTier) return o.enemyTier;
    return typeof o.tier === 'string' ? o.tier.toUpperCase() : '';
  }

  function getSpeciesDef(speciesId) {
    const D = global.AeternaData;
    const t = D && D.MONSTER_SPECIES;
    return (t && speciesId && t[speciesId]) || null;
  }

  // Gerbang mini dungeon. MINI_DUNGEON_GATE = nama lama MD_GATE.
  function isMdGate(o) {
    return o.type === 'MD_GATE' || o.type === 'MINI_DUNGEON_GATE';
  }

  // ---------- Batu penutup Hidden Dungeon (P0 8.11 butir 5) ----------
  const COVER_PROP = 'z1_rock_l';
  const COVER_HINT_RADIUS = 2; // sel
  const COVER_PLAIN_TEXT = 'Batu besar berlumut. Tidak ada yang istimewa.';
  const COVER_FOUND_TEXT = 'Ada celah di balik batu ini. Batunya bisa digeser.';

  // Gerbang mini dungeon berakses HIDDEN (isian access kosong = HIDDEN) yang belum ditemukan.
  function isMdCover(o) {
    if (!isMdGate(o) || o.discovered) return false;
    const D = global.AeternaData;
    const md = D && D.MINI_DUNGEONS && D.MINI_DUNGEONS[o.mdId];
    return Boolean(md) && String(md.access || 'HIDDEN').toUpperCase() === 'HIDDEN';
  }

  // Cahaya samar di celah batu: Insight cukup (dihitung di refreshObjects) dan pemain dalam 2 sel.
  function isCoverHintOn(o) {
    if (!o._coverHint || !isMdCover(o)) return false;
    const here = currentPosition();
    return Math.hypot(o.c - here.col, o.r - here.row) <= COVER_HINT_RADIUS;
  }

  // Batu diperiksa, tanpa OBJECT_USED: gerbangnya sendiri baru dipakai pada pemeriksaan berikutnya. Batu berganti
  // gerbang saat balon ditutup (refreshObjects).
  function examineMdCover(obj) {
    const ref = { mdId: obj.mdId };
    let found = false;
    holdControl();
    if (callSistem('canReveal', ref) === true) {
      const res = callSistem('revealHidden', ref);
      found = Boolean(res && res.ok);
    }
    logControl('COVER', { objectId: obj.id, found: found });
    openTalkBalloon(obj, [found ? COVER_FOUND_TEXT : COVER_PLAIN_TEXT], returnControl);
  }

  // Teks tombol dan label aksi. Batu penutup tidak menyebut nama mini dungeon.
  function actionLabel(o) {
    return (isMdCover(o) ? null : o.label) || 'Periksa';
  }

  // ---------- Peti jebakan (P0 8.4): TRAP mode WAVE ber-chestId = id CHEST di peta yang sama ----------
  const CHEST_TRAP_BARK = 'Banyak jejak di sekitar peti itu.';
  const CHEST_TRAP_CONFIRM = 'Banyak jejak monster di sekitar peti ini. Jika dibuka, beberapa gelombang akan menyerang, tanpa bisa kabur. Buka?';

  // Jebakan milik peti: tidak pernah tampil, terpicu saat diinjak, atau ditemukan. Hanya lewat petinya.
  function isChestTrap(o) {
    return o.type === 'TRAP' && !o.trapKind && Boolean(o.chestId) && trapMode(o) === 'WAVE';
  }

  // Jebakan yang masih aktif di peti yang belum dibuka, atau null (= peti biasa).
  function chestTrapOf(chest) {
    if (chest.type !== 'CHEST' || chest.opened) return null;
    return state.objects.find(function (t) {
      return isChestTrap(t) && t.chestId === chest.id && !t.triggered && objectFlagsOk(t);
    }) || null;
  }

  // Tas diperiksa dulu, lalu konfirmasi. Batal = tidak terjadi apa-apa. Ya = gelombang; petinya dibuka sesudah menang.
  function askChestTrap(chest, trap) {
    if (callSistem('canCarry', chestLoot(chest)) === false) {
      showBagFull();
      return;
    }
    const session = state.sessionId;
    const text = trap.confirmText || CHEST_TRAP_CONFIRM;
    holdControl();
    logControl('TRAP_CONFIRM', { objectId: trap.id });
    const answer = function (yes) {
      if (session !== state.sessionId || !state.active) return;
      if (yes) runTrapZone(trap);
      else releaseControl();
    };
    const UI = global.UI;
    if (UI && typeof UI.confirm === 'function') UI.confirm(text, answer);
    else answer(false);
  }

  // Jebakan (TRAP baru) yang tandanya tampil di lantai: visible true, atau tersembunyi yang sudah ditemukan.
  function isTrapShown(o) {
    return o.type === 'TRAP' && !o.trapKind && !o.triggered && o._visible !== false && (o.visible === true || Boolean(o._revealed));
  }

  // Teks konfirmasi sebelum menginjak jebakan yang tampil; null = langsung terpicu.
  const TRAP_WAVE_CONFIRM = 'Kepungan monster menunggu di sini: beberapa gelombang berturut-turut, tanpa bisa kabur. Lanjutkan?';
  function trapConfirmText(o) {
    if (!isTrapShown(o)) return null;
    if (o.visible === true) return o.confirmText || null;
    return trapMode(o) === 'WAVE' ? TRAP_WAVE_CONFIRM : null;
  }

  function trapMode(o) {
    return String(o.mode || 'WAVE').toUpperCase();
  }

  // Objek yang bisa dipakai lewat tombol aksi / ketuk / Enter.
  function isObjectInteractable(obj, ins) {
    if (obj && obj.type === 'MONSTER' && monstersHarmless()) return false; // TES: ketuk dan tombol aksi juga tidak memicu tempur
    if (obj._visible === false) return false;
    if (obj.opened || obj.gathered || obj.defeated || obj.disarmed || obj.triggered) return false;
    if (isMdGate(obj) && !obj.discovered) return isMdCover(obj);
    // TRAP lama: dijinakkan bila Insight cukup. TRAP baru (C6): hanya dipicu saat diinjak.
    if (obj.type === 'TRAP') return Boolean(obj.trapKind) && ins >= obj.insThreshold;
    if (obj.type === 'DOOR' && obj.isOpen) return false;
    if (obj.type === 'SWITCH' && obj.switchOn) return false;
    return true;
  }

  // ---------- Tampil / tidak (B1, B2, B3) ----------
  // Syarat flag saja: NPC memakai reqFlag/hideFlag, objek lain showFlag/hideFlag. PE-9b: showCleared = ID bos
  // yang harus sudah ada di world.clearedDungeons (portal keluar ruang bos Labirin).
  function objectFlagsOk(o) {
    const need = o.type === 'NPC' ? o.reqFlag : o.showFlag;
    if (need && !sysHasFlag(need)) return false;
    if (o.showCleared && !isBossCleared(o.showCleared)) return false;
    return !(o.hideFlag && sysHasFlag(o.hideFlag));
  }

  // Entri ber-ID sama (orang yang berganti teks atau letak per suasana): paling banyak satu yang tampil. Bila syarat
  // dua entri menyala bersamaan (mis. flag dari tombol TES), yang ditulis belakangan yang dipakai.
  function isEntryShown(o) {
    return objectFlagsOk(o) && !(o._later && o._later.some(objectFlagsOk));
  }

  function computeObjectVisible(o) {
    if (!isEntryShown(o)) return false;
    if (isMdGate(o) && !o.discovered) return isMdCover(o);
    if (isChestTrap(o)) return false;
    if (o.type === 'MATERIAL' && o.gathered) return false;
    if (o.type === 'BOSS' && o.defeated) return false;
    // Kawanan yang kalah hilang sampai peta dimuat lagi. Labirin: hilang setelah checkpoint Safe Spot aktif.
    if (o.type === 'MONSTER' && (o.defeated || (state.mapType === 'LABYRINTH' && isCheckpointHere()))) return false;
    if (o.type === 'TRAP' && !o.trapKind && o.triggered) return false;
    return true;
  }

  // Tanda "sudah terpakai" dari save (Sistem.isObjectUsed) per jenis objek.
  function applyUsedMark(o) {
    if (o.type === 'CHEST') o.opened = true;
    else if (o.type === 'MATERIAL') o.gathered = true;
    else if (o.type === 'TRAP') { if (o.trapKind) o.disarmed = true; else o.triggered = true; }
    else if (o.type === 'BOSS') o.defeated = true;
    else if (o.type === 'SWITCH') o.switchOn = true;
  }

  // Objek yang solid saat ini (mesin bertingkat). Objek tak tampil TIDAK solid (B1).
  function isObjectSolidNow(o) {
    if (o._visible === false || o.solid === false) return false;
    if (o.type === 'TRAP' && !o.trapKind) return false;
    if (o.type === 'DOOR') return !o.isOpen;
    return true;
  }

  // ---------- Tanda "!" (FIX-3): sasaran pemicu cerita yang sedang siap ----------
  // Hanya membaca (Cerita.hasReadyTrigger, flag, isObjectUsed). Jebakan tersembunyi, peti, material, gerbang mini
  // dungeon, dan objek tersembunyi tidak pernah ditandai. TRAP visible: ditandai selama belum dipakai.
  const STORY_MARK_TYPES = ['NPC', 'FACILITY', 'BLOCKER', 'BOSS', 'INSCRIPTION', 'DOOR', 'SWITCH', 'WARP',
    'STAIRS', 'STAIRS_NEXT', 'DUNGEON_GATE', 'VILLAGE_GATE', 'VILLAGE_EXIT', 'TOWN_GATE', 'ROOM_DOOR'];
  const safeObjectCache = {};

  function storyReady(o, floor, mapType) {
    if (STORY_MARK_TYPES.indexOf(o.type) === -1 || o.defeated || o.opened) return false;
    const C = global.Cerita;
    if (!C || typeof C.hasReadyTrigger !== 'function') return false;
    const ev = o.type === 'NPC'
      ? { type: 'TALK_NPC', npcId: o.id, floor: floor, mapType: mapType }
      : { type: 'OBJECT_USED', objectId: o.id, floor: floor, mapType: mapType };
    if (o.type !== 'NPC' && o.bossId) ev.bossId = o.bossId;
    return C.hasReadyTrigger(ev);
  }

  // Objek dan orang di peta aman info (tanpa memulai peta): data AeternaMaps, atau pembangun peta lama (Zona 2-10).
  function safeMapObjects(info) {
    if (!safeObjectCache[info.mapId]) {
      const src = getTieredSource(info.mapId);
      safeObjectCache[info.mapId] = src
        ? (src.npcs || []).map(function (n) { return Object.assign({}, n, { type: 'NPC' }); })
          .concat((src.objects || []).map(function (o) { return Object.assign({}, o, { type: o.type || o.kind }); }))
        : generateMap(info.zone, info.floor, info.mapType, info.mapId, info).objects;
    }
    return safeObjectCache[info.mapId];
  }

  // Ada pemicu siap di peta aman ini? Pintu ke ruangan ikut dihitung (ruangan = bagian dari desanya).
  function safeMapHasStory(mapId) {
    const info = getSafeMapInfo(mapId);
    if (!info) return false;
    const S = getSistem();
    return safeMapObjects(info).some(function (o) {
      if (!objectFlagsOk(o)) return false;
      if (S.state && typeof S.isObjectUsed === 'function' && S.isObjectUsed(info.mapId, o.id)) return false;
      return storyReady(o, info.floor, info.mapType) || (!info.parentMapId && roomHasStory(o));
    });
  }

  // Pintu ke ruangan dalam (bukan pintu keluarnya) yang isinya sedang menunggu pemain.
  function roomHasStory(o) {
    const id = o.type === 'ROOM_DOOR' && o.target && o.target.mapId;
    const room = id ? getSafeMapInfo(id) : null;
    return Boolean(room && room.parentMapId && safeMapHasStory(id));
  }

  // Hitung ulang objek & NPC dari save: isObjectUsed, flag (showFlag/hideFlag/reqFlag NPC), pintu,
  // status gerbang. Dipanggil setiap kendali kembali ke pemain (releaseControl, Roaming.resume) dan
  // saat peta dibangun. Hanya membaca Sistem.
  function refreshObjects() {
    const S = getSistem();
    const live = Boolean(S && S.state);
    const mapId = getMapKey();
    const isTiered = state.engine === 'TIERED' && tiered.map;
    for (let i = 0; i < state.objects.length; i++) {
      const o = state.objects[i];
      if (live && o.type !== 'MONSTER' && typeof S.isObjectUsed === 'function' && S.isObjectUsed(mapId, o.id)) applyUsedMark(o);
      if (o.type === 'DOOR') o.isOpen = Boolean(o.openFlag) && sysHasFlag(o.openFlag);
      if (o.type === 'DUNGEON_GATE' && o.targetMapType !== 'LABYRINTH') {
        o.gateState = live && typeof S.getDungeonGateState === 'function'
          ? S.getDungeonGateState(o.floor || state.floor) : 'OPEN';
      }
      if (o.type === 'TRAP' && !o.trapKind && !o._revealed) {
        o._revealed = live && typeof S.isObjectRevealed === 'function' && S.isObjectRevealed(mapId, o.id);
      }
      if (isMdGate(o)) {
        o.discovered = live && typeof S.isMiniDungeonVisible === 'function' ? Boolean(S.isMiniDungeonVisible(o.mdId)) : true;
        o._coverHint = isMdCover(o) && callSistem('canReveal', { mdId: o.mdId }) === true;
      }
      o._visible = computeObjectVisible(o);
      o._story = live && o._visible && (storyReady(o, state.floor, state.mapType) ||
        (o.type === 'TRAP' && o.visible === true && isTrapShown(o)));
      if (live && o._visible && o.type === 'VILLAGE_GATE' && !isTestMapId(mapId)) {
        o._story = o._story || safeMapHasStory('village_' + state.floor);
      }
      if (live && o._visible && !isTestMapId(mapId)) o._story = o._story || roomHasStory(o);
    }
    if (isTiered) {
      sendWalkersHome(tiered.map);
      rebuildTieredBlock(tiered.map);
    }
    if (state.nearbyObj) {
      if (!isObjectInteractable(state.nearbyObj, getSoraInsight())) state.nearbyObj = null;
      updateActionButton(); // labelnya bisa berubah (batu menjadi gerbang)
    }
  }

  // Dipakai saat peta dibangun ulang (nama lama dipertahankan).
  function applyUsedObjectMarks() {
    refreshObjects();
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
      btn.textContent = actionLabel(state.nearbyObj);
      btn.classList.add('active', 'has-target');
    } else {
      btn.disabled = true;
      btn.textContent = 'Periksa';
      btn.classList.remove('active', 'has-target');
    }
  }

  function executeContextAction() {
    if (!state.active || state.paused || state.hold || uiBlocking()) return;
    const obj = state.nearbyObj;
    if (!obj || obj._visible === false) return;
    playSFX('ui_click');

    if (obj.type === 'NPC') {
      talkToNpc(obj);
      return;
    }

    // Mini bos peta uji test_big (PE-6a): hanya penanda, tidak diubah.
    if (obj.type === 'TEST_BOSS') {
      uiToast('Uji: belum aktif (PE-6b)', 'info');
      return;
    }

    useObject(obj);
  }

  // B4: OBJECT_USED lebih dulu, fungsi objek di dalam done.
  function useObject(obj, ctx) {
    if (obj.type === 'MONSTER') {
      startMonsterBattle(obj); // tanpa OBJECT_USED
      return;
    }
    if (isMdCover(obj)) {
      examineMdCover(obj);
      return;
    }
    const chestTrap = obj.locked ? null : chestTrapOf(obj);
    if (chestTrap) {
      askChestTrap(obj, chestTrap);
      return;
    }
    const context = ctx || {};
    const session = state.sessionId;
    holdControl();
    logControl('USE', { objectId: obj.id, type: obj.type });
    const ev = { type: 'OBJECT_USED', objectId: obj.id, floor: state.floor, mapType: state.mapType };
    if (obj.bossId) ev.bossId = obj.bossId;
    sendStoryEvent(ev, function (info) {
      if (storyFlowEnded(info, session)) return;
      let res;
      try {
        res = runObjectBehavior(obj, info || { played: false }, context);
      } catch (err) {
        console.error('[Roaming] Fungsi objek gagal:', obj.id, err);
        res = undefined;
      }
      if (res !== HANDOFF && session === state.sessionId) returnControl();
    });
  }

  // Hasil done pemicu cerita: true = alur Roaming berhenti di sini.
  // runEnded = berhenti total; relocated = adegan sudah memindah layar (goto), Roaming tidak memindah
  // lagi; defeated = tempur di adegan kalah (Cerita memindah ke kota); sesi peta sudah berganti.
  function storyFlowEnded(info, session) {
    if (stopIfRunEnded(info)) return true;
    if (info && info.relocated) {
      if (session === state.sessionId) state.hold = false;
      return true;
    }
    if (info && info.defeated) {
      state.hold = false;
      return true;
    }
    return session !== state.sessionId || !state.active;
  }

  function runObjectBehavior(obj, info, ctx) {
    // B1: reqFlag objek = tetap tampil, fungsi tidak jalan bila flag belum aktif (lockedText).
    if (obj.reqFlag && !sysHasFlag(obj.reqFlag)) {
      uiToast(obj.lockedText || 'Belum bisa dipakai.', 'warn');
      return undefined;
    }
    const fn = OBJECT_BEHAVIORS[obj.type];
    if (!fn) {
      if (!info.played) uiToast(obj.fallbackText || 'Tidak terjadi apa-apa.', 'info');
      return undefined;
    }
    return fn(obj, info, ctx);
  }

  // Panel UI (pasar, penginapan, warp): kendali diserahkan ke panel bila modal benar-benar terbuka.
  function panelHandoff(openFn) {
    state.hold = false;
    openFn();
    const root = document.getElementById('modal-root');
    return root && !root.hidden ? HANDOFF : undefined;
  }

  // Konfigurasi Roaming.start ke lantai F. mapId floor_<F> hanya dikirim bila peta bertingkatnya ada
  // (peta lama memakai customMapId sebagai seed: ID tambahan akan mengubah peta).
  function floorStartCfg(f, spawn) {
    const cfg = { floor: f, zone: Math.ceil(f / 10), mapType: 'FLOOR', spawn: spawn, onExitTown: state.config.onExitTown };
    if (getTieredSource('floor_' + f)) cfg.mapId = 'floor_' + f;
    return cfg;
  }

  // Lantai berakhiran 5: tangga naik menuju Zona Lantai floor_<F>; Dungeon L5 hanya lewat DUNGEON_GATE.
  // Selama peta floor_<F> belum ada, alur generator lama dipertahankan (tangga langsung ke Dungeon L5).
  function ascendGoesToDungeonL5(f) {
    return f % 10 === 5 && f <= 90 && !getTieredSource('floor_' + f);
  }

  // Naik lantai (tangga terbuka): sama dengan STAIRS lama. Zona Lantai: titik from_below.
  function ascendStairs() {
    const sistem = getSistem();
    const nextFloor = Math.min(100, state.floor + 1);
    const nextZone = Math.ceil(nextFloor / 10);
    if (sistem.state && sistem.state.world) {
      callSistem('reachFloor', nextFloor);
      if (nextZone > (sistem.state.world.zone || 1)) callSistem('enterZone', nextZone);
      callSistem('setLocation', { floor: nextFloor, zone: nextZone });
    }

    let nextMapType = 'FLOOR';
    if (nextFloor % 10 === 0) nextMapType = 'LABYRINTH';
    else if (ascendGoesToDungeonL5(nextFloor)) nextMapType = 'DUNGEON_L5';

    moveToast('Menaiki Lantai ' + nextFloor + ' (Zona ' + nextZone + ')...', 'success');
    if (typeof sistem.save === 'function') sistem.save();
    uiUpdateHUD();

    state.hold = false;
    startWithDungeonParty(nextMapType === 'FLOOR' ? floorStartCfg(nextFloor, 'from_below') : {
      floor: nextFloor,
      zone: nextZone,
      mapType: nextMapType,
      onExitTown: state.config.onExitTown
    });
    return HANDOFF;
  }

  // Turun lantai (STAIRS_DOWN), tanpa syarat: lantai berakhiran 1 -> kota zona, selain itu floor_<F-1>.
  function descendStairs() {
    const f = state.floor;
    if (state.mapType !== 'FLOOR') {
      uiToast('Tangga turun hanya ada di zona lantai.', 'info');
      return undefined;
    }
    state.hold = false;
    if (f % 10 === 1) {
      const town = getSafeMapInfo('town_z' + state.zone);
      moveToast('Turun ke ' + town.name + '...', 'info');
      Roaming.start({ mapId: town.mapId, spawn: 'from_floor', onExitTown: state.config.onExitTown });
    } else {
      moveToast('Turun ke Lantai ' + (f - 1) + '...', 'info');
      Roaming.start(floorStartCfg(f - 1, 'from_above'));
    }
    return HANDOFF;
  }

  // Gerbang desa di Zona Lantai: masuk village_<F> titik from_village.
  function enterVillage() {
    const v = getSafeMapInfo('village_' + state.floor);
    if (!v) {
      uiToast('Tidak ada desa di lantai ini.', 'info');
      return undefined;
    }
    state.hold = false;
    moveToast('Memasuki ' + v.name + '...', 'info');
    Roaming.start({ mapId: v.mapId, spawn: 'from_village', onExitTown: state.config.onExitTown });
    return HANDOFF;
  }

  // Pintu ruangan dalam: gelap, pindah peta, terang lagi (seluruhnya sekitar 0,3 detik). Kendali tetap ditahan
  // sampai peta baru mulai. viaRoom = masih di desa yang sama: pouch tidak diisi lagi.
  const ROOM_FADE_MS = 150;

  function enterRoom(obj) {
    const t = obj.target && typeof obj.target === 'object' ? obj.target : null;
    if (!t || !getTieredSource(t.mapId)) {
      uiToast('Pintunya terkunci.', 'info');
      return undefined;
    }
    const session = state.sessionId;
    const cover = document.createElement('div');
    cover.className = 'roam-room-fade';
    Object.assign(cover.style, {
      position: 'absolute', inset: '0', zIndex: '60', background: '#000', opacity: '0',
      transition: 'opacity ' + ROOM_FADE_MS + 'ms linear'
    });
    (document.getElementById('screen-roaming') || document.body).appendChild(cover);
    void cover.offsetWidth; // mulai peralihan dari 0
    cover.style.opacity = '1';
    setTimeout(function () {
      if (session === state.sessionId && state.active) {
        state.hold = false;
        Roaming.start({ mapId: t.mapId, spawn: t.spawn || 'default', viaRoom: true, onExitTown: state.config.onExitTown });
      }
      cover.style.opacity = '0';
      setTimeout(function () { cover.remove(); }, ROOM_FADE_MS);
    }, ROOM_FADE_MS);
    return HANDOFF;
  }

  // Label barang di atas kepala Sora (P0 5.9f). Nama, jumlah, dan ikon dari Sistem.grantLoot; UI yang menyusun.
  function showLoot(labels, chest) {
    if (labels && labels.length && global.UI && typeof global.UI.lootLabels === 'function') global.UI.lootLabels(labels, { chest: chest });
    noteBagTutorial(labels || []);
  }

  function showBagFull() {
    if (global.UI && typeof global.UI.bagFullLabel === 'function') global.UI.bagFullLabel();
  }

  // Sora di layar peta: x tengah, puncak kepala, dan kaki.
  function playerScreenPoint() {
    if (state.engine === 'TIERED' && tiered.map) {
      const foot = tieredPlayerFoot();
      return screenPointOf({ x: foot.x, footY: foot.y });
    }
    const y = state.player.y - state.camera.y;
    return { x: state.player.x - state.camera.x, head: y - 44, foot: y + 8 };
  }

  // Tiap bingkai: label mengikuti Sora, di dalam batas yang tidak menutupi minimap dan tujuan quest.
  function placeLootLabels() {
    if (!global.UI || typeof global.UI.placeLootLabels !== 'function' || !global.UI.hasLootLabels()) return;
    const at = playerScreenPoint();
    global.UI.placeLootLabels({ x: at.x, y: at.head }, talkBounds(state.dom.canvas));
  }

  // Peti ber-isian loot (format Sistem.grantLoot). Tas penuh = tetap tertutup, tidak ada yang diambil.
  function openLootChest(obj) {
    const got = callSistem('grantLoot', chestLoot(obj), 'CHEST');
    if (!got || !got.ok) {
      if (got && got.bagFull) showBagFull();
      else uiToast((got && got.message) || 'Peti tidak bisa dibuka.', 'warn');
      return;
    }
    obj.opened = true;
    callSistem('markObjectUsed', getMapKey(), obj.id);
    if (got.labels && got.labels.length) showLoot(got.labels, true);
    else uiToast('Peti ini kosong.', 'info');
    callSistem('save');
    uiUpdateHUD();
  }

  // Keluar dungeon lewat portal (EXIT_PORTAL lama & PORTAL_EXIT): ke floor_<F> titik from_dungeon (depan
  // gerbang asal), atau target { mapId, spawn } bila diisi data peta. Party & checkpoint dibersihkan di
  // Roaming.start (leaveMapCleanup).
  function leaveByPortal(obj) {
    const t = obj.target && typeof obj.target === 'object' ? obj.target : null;
    state.hold = false;
    if (t && t.mapId) {
      moveToast('Keluar dari ' + (state.engine === 'TIERED' && tiered.map ? tiered.map.name : 'dungeon') + '...', 'info');
      Roaming.start({ mapId: t.mapId, spawn: t.spawn || 'default', onExitTown: state.config.onExitTown });
      return HANDOFF;
    }
    moveToast('Kembali ke Lantai ' + state.floor, 'info');
    Roaming.start(floorStartCfg(state.floor, 'from_dungeon'));
    return HANDOFF;
  }

  // C8: Gerbang Dungeon L5 dari Sistem.getDungeonGateState(floor). OPEN = pilih party lalu masuk.
  function enterDungeonL5(f) {
    const cfg = {
      mapId: 'dungeon_l' + f, floor: f, zone: Math.ceil(f / 10), mapType: 'DUNGEON_L5',
      onExitTown: state.config.onExitTown
    };
    if (!getTieredSource(cfg.mapId)) delete cfg.mapId;
    state.hold = false;
    const UI = global.UI;
    if (!UI || typeof UI.pickParty !== 'function') {
      Roaming.start(cfg);
      return;
    }
    Roaming.pause();
    const session = state.sessionId;
    // UI.pickParty mengonfirmasi ids lalu memanggil Sistem.setActiveParty(ids, "DUNGEON") sendiri.
    UI.pickParty({ context: 'DUNGEON', mapType: 'DUNGEON_L5', floor: f }, function (res) {
      if (session !== state.sessionId) return;
      if (res && res.ok) {
        moveToast('Memasuki Dungeon L' + f + '...', 'info');
        Roaming.start(cfg);
      } else {
        partyRejectedToast(res);
        resumeIfVisible(); // batal atau ditolak: party tidak berubah, tetap di depan gerbang
      }
    });
  }

  // Isi peti: isian loot, selain itu menurut rarity.
  function chestLoot(obj) {
    if (obj.loot && typeof obj.loot === 'object') return obj.loot;
    const z = state.zone;
    const loot = { coins: (obj.rarity === 'LEGEND_MAT' ? 140 : (obj.rarity === 'RARE' ? 85 : 45)) * z };
    if (obj.rarity === 'LEGEND_MAT') loot.materials = [{ id: 'mat_z' + z + '_l', qty: 1 }];
    else if (obj.rarity === 'MATERIAL_E' || obj.rarity === 'RARE') loot.materials = [{ id: 'mat_z' + z + '_e', qty: 1 }];
    // Isi peti masuk tas (bukan pouch): pouch hanya terisi dari tas di zona aman (D34).
    else loot.items = [{ id: 'potion', qty: 1 }];
    return loot;
  }

  const OBJECT_BEHAVIORS = {
    FACILITY: function (obj) {
      return panelHandoff(function () {
        if (obj.facility === 'inn') useInn(obj);
        else openUiPanel(obj.panel, obj.tab, obj.label);
      });
    },

    WARP: function (obj) {
      return panelHandoff(function () { useWarpPoint(obj); });
    },

    // Prasasti tanpa adegan: lockedText di balon, tiap "\n" = satu ketukan. Tanpa lockedText: talk / fallbackText.
    INSCRIPTION: function (obj, info) {
      if (info.played) return undefined;
      const lines = String(obj.lockedText || '').split('\n').map(function (t) { return t.trim(); }).filter(Boolean);
      openTalkBalloon(obj, lines.length ? lines : npcTalkLines(obj, 'Tulisan di prasasti sudah pudar.'), returnControl);
      return HANDOFF;
    },

    CAMP: function (obj) { return campBehavior(obj); },

    // Gerbang kota: langsung ke lantai kota itu (Zona 1: floor_1) titik from_town, tanpa panel dan syarat.
    // Gerbang desa: kembali ke lantai desa itu, titik from_village (depan gerbang desa).
    // Titik bernama yang belum ada di peta lantai jatuh ke spawns.default tanpa galat.
    TOWN_GATE: function (obj) {
      const targetFloor = obj.targetFloor || state.floor;
      moveToast('Memasuki Lantai ' + targetFloor + '...', 'info');
      state.hold = false;
      Roaming.start(floorStartCfg(targetFloor, obj.type === 'TOWN_GATE' ? 'from_town' : 'from_village'));
      return HANDOFF;
    },

    // Pintu ruangan dalam (P0 Bab 8.2g): layar gelap sebentar, lalu peta target. Bisa dipakai berulang.
    ROOM_DOOR: function (obj) { return enterRoom(obj); },

    // Peta uji (test_*): seperti STAIRS_NEXT, pindah lantai dimatikan.
    VILLAGE_GATE: function () {
      if (isTestMapId(getMapKey())) {
        uiToast('Uji: gerbang desa (masuk desa dinonaktifkan di peta uji).', 'success');
        return;
      }
      return enterVillage();
    },

    STAIRS_DOWN: function () {
      if (isTestMapId(getMapKey())) {
        uiToast('Uji: tangga turun (turun lantai dinonaktifkan di peta uji).', 'success');
        return;
      }
      return descendStairs();
    },

    CHEST: function (obj) {
      if (obj.locked) {
        uiToast('Peti ini masih dijaga musuh kuat!', 'warn');
        return;
      }
      return openLootChest(obj);
    },

    // Kilauan: isian loot (format Sistem.grantLoot), materialId + qty, atau titik lama bertingkat "u"/"e".
    // Loot yang tidak muat = kilauan tetap di tempatnya. Material dan koin selalu muat.
    MATERIAL: function (obj) {
      let loot = obj.loot && typeof obj.loot === 'object' ? obj.loot : null;
      if (!loot && obj.materialId) {
        loot = { materials: [{ id: obj.materialId, qty: Math.max(1, Math.floor(Number(obj.qty) || 1)) }] };
      } else if (!loot) {
        // Di peta bertingkat obj.tier = tinggi tanah; tingkat material dari data tersimpan di enemyTier.
        const tier = (state.engine === 'TIERED' ? String(obj.enemyTier || 'u') : obj.tier).toLowerCase();
        loot = { materials: [{ id: 'mat_z' + state.zone + '_' + tier, qty: tier === 'e' ? 1 : 2 }] };
      }
      if (callSistem('canCarry', loot) === false) {
        showBagFull();
        return;
      }
      const got = callSistem('grantLoot', loot, 'MATERIAL');
      if (!got || !got.ok) {
        uiToast((got && got.message) || 'Tidak bisa diambil.', 'warn');
        return;
      }
      obj.gathered = true;
      callSistem('markObjectUsed', getMapKey(), obj.id);
      if (got.labels && got.labels.length) showLoot(got.labels, false);
      else uiToast('Tidak ada yang bisa diambil.', 'info');
      callSistem('save');
      uiUpdateHUD();
    },

    TRAP: function (obj, info, ctx) {
      if (obj.trapKind) {
        if (ctx.stepped) {
          legacyTrapStepEffect(obj);
          return;
        }
        obj.disarmed = true;
        callSistem('markObjectUsed', getMapKey(), obj.id);
        addFloatingText(obj.c, obj.r, 'Jebakan Dijinakkan!', '#4ade80');
        uiToast('Jebakan berhasil dijinakkan.', 'success');
        return;
      }
      if (!ctx.stepped) return;
      return runTrapZone(obj);
    },

    ALCOVE: function (obj) {
      const sistem = getSistem();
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
    },

    SEAL: function (obj, info) {
      obj.activated = true;
      obj.label = 'Prasasti Aktif';
      if (!info.played) {
        uiToast('Prasasti Labirin: Prasasti Labirin beresonansi... Aura Boss terasa kuat di sanctum utara.', 'info');
      }
    },

    // Pintu mini dungeon: OBJECT_USED dulu (adegan bila ada), baru masuk peta (ENTER_MAP dikirim Roaming.start).
    // Lantai dan zona dari MINI_DUNGEONS (isian mdId). Mini dungeon selalu solo.
    MD_GATE: function (obj) {
      const D = global.AeternaData;
      const md = (D && D.MINI_DUNGEONS && D.MINI_DUNGEONS[obj.mdId]) || null;
      moveToast(md ? 'Memasuki ' + md.name + '...' : 'Memasuki MINI DUNGEON...', 'info');
      state.hold = false;
      startWithDungeonParty({
        floor: (md && md.floor) || state.floor,
        zone: (md && md.zone) || state.zone,
        mapType: 'MINI_DUNGEON',
        customMapId: obj.mdId || null,
        mapId: obj.mdId || null,
        onExitTown: state.config.onExitTown
      });
      return HANDOFF;
    },

    // C8: gerbang Dungeon L5 memakai Sistem.getDungeonGateState (logika syarat lama dihapus).
    // Gerbang Labirin lama (targetMapType LABYRINTH) tetap seperti sebelumnya.
    DUNGEON_GATE: function (obj) {
      if (obj.targetMapType === 'LABYRINTH') {
        moveToast('Memasuki LABYRINTH...', 'info');
        state.hold = false;
        startWithDungeonParty({
          floor: state.floor, zone: state.zone, mapType: 'LABYRINTH', onExitTown: state.config.onExitTown
        });
        return HANDOFF;
      }
      const f = obj.floor || state.floor;
      const S = getSistem();
      const gate = S.state && typeof S.getDungeonGateState === 'function' ? S.getDungeonGateState(f) : 'OPEN';
      obj.gateState = gate;
      if (gate === 'SEALED') {
        uiToast(obj.sealedText || 'Gerbang Dungeon L' + f + ' sudah tertutup. Penjaganya telah dikalahkan.', 'info');
        return;
      }
      if (gate !== 'OPEN') {
        uiToast(obj.lockedText || 'Gerbang Dungeon L' + f + ' terkunci.', 'warn');
        return;
      }
      enterDungeonL5(f);
      return HANDOFF;
    },

    EXIT_PORTAL: function (obj) { return leaveByPortal(obj); },
    PORTAL_EXIT: function (obj) { return leaveByPortal(obj); },

    STAIRS: function (obj) {
      if (obj.locked) {
        uiToast('Kalahkan Boss penjaga terlebih dahulu untuk membuka jalur naik!', 'warn');
        return;
      }
      return ascendStairs();
    },

    // C7: reqFlag belum aktif sudah ditolak di runObjectBehavior (lockedText).
    STAIRS_NEXT: function () {
      if (isTestMapId(getMapKey())) {
        uiToast('Uji: tangga terbuka (naik lantai dinonaktifkan di peta uji).', 'success');
        return;
      }
      return ascendStairs();
    },

    MINIBOSS: function (obj) {
      // Mini bos mini dungeon (mesin lama): hasil lewat handleBattleResult. PE-8a: isian mini bos
      // (speciesId MINI_DUNGEONS.bossSpeciesId, tier MINI_BOSS, tanpa kabur, tanpa Support Gauge).
      let encounter;
      if (obj.speciesId) {
        encounter = buildMiniBossEncounter(obj, obj.speciesId, 'MINI_BOSS');
      } else {
        encounter = {
          isBoss: false, isRaid: false, isDungeon: isDungeonScale(state.mapType), canFlee: false, supportGauge: false,
          zone: state.zone, floor: state.floor, arenaId: pickEncounterArena(obj, false),
          enemies: [copyEnemyOverrides(obj, { archetypeId: obj.archId, tier: 'MINI_BOSS', level: obj.level || state.floor + 2, isMiniBoss: true, customName: obj.customName || obj.bossName })]
        };
      }
      logControl('BATTLE', { objectId: obj.id, enc: encounterSummary(encounter) });
      startBattleWithFallback(encounter, function (result, applied) {
        handleBattleResult(result, obj, applied);
      });
      return HANDOFF;
    },

    BOSS: function (obj, info) { return bossBehavior(obj, info); },

    // C1: pintu tertutup = lockedText. Pintu terbuka tidak bisa dipakai (tidak solid).
    DOOR: function (obj) {
      if (obj.isOpen) return;
      uiToast(obj.lockedText || 'Pintu terkunci.', 'warn');
    },

    // C2: tuas sekali pakai.
    SWITCH: function (obj) {
      if (obj.switchOn || callSistem('isObjectUsed', getMapKey(), obj.id)) {
        obj.switchOn = true;
        uiToast('Tuas sudah menyala.', 'info');
        return;
      }
      if (obj.setFlag) callSistem('setFlag', obj.setFlag, true);
      callSistem('markObjectUsed', getMapKey(), obj.id);
      obj.switchOn = true;
      playSFX('ui_click');
      addFloatingText(obj.c, obj.r, 'Tuas menyala!', '#facc15');
      uiToast(obj.useText || 'Tuas ditarik. Sesuatu terbuka di kejauhan...', 'success');
    },

    SAFE_SPOT: function (obj) { return safeSpotBehavior(obj); },

    // C4: penghadang cerita. Hanya OBJECT_USED (tempurnya di naskah); tanpa adegan = lockedText.
    BLOCKER: function (obj, info) {
      if (!info.played) uiToast(obj.lockedText || 'Jalan ini dihadang.', 'warn');
    }
  };
  OBJECT_BEHAVIORS.VILLAGE_EXIT = OBJECT_BEHAVIORS.TOWN_GATE;
  OBJECT_BEHAVIORS.MINI_DUNGEON_GATE = OBJECT_BEHAVIORS.MD_GATE;

  // ---------- C3: Safe Spot (Labirin) ----------
  function safeSpotBehavior(obj) {
    if (state.mapType !== 'LABYRINTH') {
      uiToast('Safe Spot hanya aktif di Labirin.', 'info');
      return undefined;
    }
    const mapId = getMapKey();
    logControl('SAFE_SPOT', { objectId: obj.id });
    callSistem('restoreParty', { hpPct: 100, fpFull: true, cleanse: true });
    const refill = callSistem('autoRefillPouch');
    callSistem('setCheckpoint', mapId, 'safe_spot');
    callSistem('setPlayerPosition', Roaming.getPosition());
    callSistem('save');
    // autoRefillPouch ditolak di luar zona aman: setelah checkpoint & posisi tercatat, peta ini zona aman.
    if (refill && refill.notSafeZone) callSistem('autoRefillPouch');
    // Peta uji: posisi tidak pernah dipakai sebagai titik lanjut (titik awal kota).
    if (isTestMapId(mapId)) {
      callSistem('setPlayerPosition', null);
      callSistem('save');
    }
    updateDangerUI();
    addFloatingText(obj.c, obj.r, 'Safe Spot aktif!', '#5eead4');
    uiToast('Safe Spot: HP & FP penuh, pouch terisi, checkpoint aktif.', 'success');
    uiUpdateHUD();

    const UI = global.UI;
    if (!UI || typeof UI.pickParty !== 'function') return undefined;
    const session = state.sessionId;
    // Pilih ulang party (opsional): UI.pickParty -> Sistem.setActiveParty(ids, "DUNGEON"). Batal = tetap.
    UI.pickParty({ context: 'DUNGEON', mapType: state.mapType, floor: state.floor }, function (res) {
      if (session !== state.sessionId) return;
      if (res && res.ok) uiToast('Party diperbarui.', 'info');
      else partyRejectedToast(res);
      returnControl();
    });
    return HANDOFF;
  }

  // ---------- CAMP (pos istirahat): pouch diisi gratis, lalu tawaran istirahat berbayar ----------
  // Bukan checkpoint dan tidak sekali pakai. Semua perubahan lewat Sistem.refillAtCamp / restAtCamp.
  function campBehavior(obj) {
    const refill = callSistem('refillAtCamp');
    // Sistem sudah memberi pesan sendiri saat ada barang yang pindah.
    if (refill && !(refill.ok && refill.totalMoved)) uiToast(refill.message, refill.ok ? 'info' : 'warn');
    uiUpdateHUD();
    const quote = refill && refill.ok ? callSistem('getInnQuote') : null;
    if (!quote || !quote.available) return undefined;
    if (!quote.canAfford) {
      uiToast('Koin tidak cukup untuk beristirahat (butuh ' + quote.cost + ' Koin).', 'warn');
      return undefined;
    }
    const session = state.sessionId;
    const answer = function (yes) {
      if (session !== state.sessionId || !state.active) return;
      if (yes) {
        const res = callSistem('restAtCamp');
        if (res) {
          if (res.ok) addFloatingText(obj.c, obj.r, 'HP & FP pulih!', '#4ade80');
          uiToast(res.message, res.ok ? 'success' : 'warn');
        }
        uiUpdateHUD();
      }
      returnControl();
    };
    const text = 'Beristirahat di sini? Biaya ' + quote.cost + ' Koin (koin kamu ' + quote.coins + '). HP dan FP penuh, ailment hilang, hari tidak berganti.';
    const UI = global.UI;
    if (UI && typeof UI.confirm === 'function') UI.confirm(text, answer);
    else answer(false);
    return HANDOFF;
  }

  // ---------- MONSTER: tempur melawan satu kawanan di peta ----------
  // Tanpa OBJECT_USED dan BATTLE_END, tidak dicatat di save. Hasil diterapkan Tempur seperti encounter biasa.
  function buildMonsterEncounter(obj) {
    return attachAssists({
      isBoss: false, isRaid: false,
      isDungeon: state.mapType === 'MINI_DUNGEON' || state.mapType === 'LABYRINTH',
      canFlee: true, supportGauge: state.mapType === 'LABYRINTH', retry: 'SELF',
      zone: state.zone, floor: state.floor, arenaId: pickEncounterArena(obj, false),
      enemies: obj.enemies.map(function (e) {
        const elite = String(e.tier || '').toUpperCase() === 'ELITE';
        const enemy = trapWaveEnemy(Object.assign({}, e, { level: e.level || state.floor + (elite ? 1 : 0) }));
        if (elite) {
          enemy.isElite = true;
          if (!e.customName) enemy.customName += ' (Elite)';
        }
        return enemy;
      })
    });
  }

  function startMonsterBattle(obj) {
    if (state.hold || obj.defeated || obj._visible === false) return;
    const session = state.sessionId;
    settleTieredPlayer();
    holdControl();
    playSFX('hit');
    const enc = buildMonsterEncounter(obj);
    logControl('BATTLE', { source: 'MONSTER', objectId: obj.id, enc: encounterSummary(enc) });
    startBattleWithFallback(enc, function (result, applied) {
      const outcome = (result && result.outcome) || 'WIN';
      if (session === state.sessionId) {
        if (outcome === 'WIN') obj.defeated = true;
        else if (outcome === 'FLEE') {
          obj.mode = 'RETURN';
          obj.calm = MON.calm;
        }
      }
      handleBattleResult(result, null, applied);
    });
  }

  // ---------- C5: BOSS (mini bos, ELITE, Extra Boss, Bos Labirin) ----------
  function isBossCleared(bossId) {
    const S = getSistem();
    const list = (S.state && S.state.world && S.state.world.clearedDungeons) || [];
    return list.indexOf(bossId) !== -1;
  }

  function bossBehavior(obj, info) {
    // Naskah lama (arc1 L5): adegan OBJECT_USED memulai tempurnya sendiri. Bos yang sudah tercatat kalah
    // oleh tempur adegan itu tidak dilawan dua kali.
    if (obj.bossId && isBossCleared(obj.bossId)) {
      markBossDefeated(obj);
      playMapBGM();
      return undefined;
    }
    if (info.fled) return undefined;
    const enc = buildBossEncounter(obj);
    if (!enc) {
      uiToast('Data bos tidak lengkap.', 'warn');
      return undefined;
    }
    startObjectBattle(obj, enc);
    return HANDOFF;
  }

  function buildBossEncounter(obj) {
    const z = state.zone;
    const f = state.floor;
    let speciesId = obj.speciesId || null;
    let tier = enemyTierOf(obj);
    obj._mdId = null;
    if (obj.bossId) {
      const bossId = String(obj.bossId);
      const isLab = bossId.indexOf('boss_') === 0;
      const enemy = { bossId: bossId, level: obj.level || f };
      if (obj.customName || obj.bossName) enemy.customName = obj.customName || obj.bossName;
      copyEnemyOverrides(obj, enemy);
      // Extra Boss (eboss_*) true/false/true/false/true; Bos Labirin (boss_*) true/true/true/false/true.
      const enc = {
        isBoss: true, isRaid: isLab, isDungeon: true, canFlee: false, supportGauge: true,
        zone: z, floor: f, arenaId: pickEncounterArena(obj, true), enemies: [enemy]
      };
      enc.onPhaseGate = makeBossPhaseGate(bossId);
      return attachAssists(enc);
    }
    if (state.mapType === 'MINI_DUNGEON') {
      const md = getMiniDungeon(z, f, getMapKey());
      if (md && !speciesId && md.bossSpeciesId) {
        speciesId = md.bossSpeciesId;
        tier = 'MINI_BOSS';
      }
      if (md && speciesId && speciesId === md.bossSpeciesId) obj._mdId = md.id;
    }
    if (!speciesId) return null;
    if (tier !== 'ELITE') tier = 'MINI_BOSS';
    return buildMiniBossEncounter(obj, speciesId, tier);
  }

  // Mini bos (objek BOSS bertier MINI_BOSS / ELITE, penjaga mini dungeon): false/false/ikut peta/false/false.
  // Level: isian level objek selalu menang; kosong = level monster lantai itu + 2 (cadangan).
  function buildMiniBossEncounter(obj, speciesId, tier) {
    const f = state.floor;
    const sp = getSpeciesDef(speciesId);
    const lv = Math.floor(Number(obj.level));
    const enemy = {
      speciesId: speciesId, tier: tier,
      level: lv > 0 ? lv : f + 2,
      customName: obj.customName || obj.bossName || (sp && sp.name) || speciesId
    };
    if (sp && sp.archetypeId) enemy.archetypeId = sp.archetypeId;
    else if (obj.archId) enemy.archetypeId = obj.archId;
    copyEnemyOverrides(obj, enemy);
    return {
      isBoss: false, isRaid: false, isDungeon: isDungeonScale(state.mapType), canFlee: false, supportGauge: false,
      zone: state.zone, floor: f, arenaId: pickEncounterArena(obj, false), enemies: [enemy]
    };
  }

  // Menang: sekali per save (markObjectUsed), objek hilang. Mini bos mini dungeon dicatat Sistem.
  function markBossDefeated(obj) {
    obj.defeated = true;
    callSistem('markObjectUsed', getMapKey(), obj.id);
    if (obj._mdId) callSistem('markDungeonCleared', obj._mdId);
    // Peta lama: tangga naik terbuka setelah bos.
    const stairs = state.objects.find(function (o) { return o.type === 'STAIRS'; });
    if (stairs && obj.bossId) {
      stairs.locked = false;
      stairs.label = 'Naik ke Lantai ' + (state.floor + 1);
    }
    refreshObjects();
  }

  function encounterSummary(enc) {
    return {
      isBoss: enc.isBoss, isRaid: enc.isRaid, isDungeon: enc.isDungeon, canFlee: enc.canFlee,
      supportGauge: enc.supportGauge, hasAssists: Array.isArray(enc.assists),
      assists: Array.isArray(enc.assists) ? enc.assists.slice() : null, arenaId: enc.arenaId || null,
      hasPhaseGate: typeof enc.onPhaseGate === 'function',
      enemies: (enc.enemies || []).map(function (e) {
        return copyEnemyOverrides(e, { speciesId: e.speciesId, bossId: e.bossId, tier: e.tier, level: e.level, customName: e.customName, archetypeId: e.archetypeId });
      })
    };
  }

  // Tempur dari objek BOSS: onFinish(result, applied) -> BATTLE_END (B6) -> akibat (di dalam done).
  // Roaming tidak menerapkan hasil lagi (Tempur sudah memanggil Sistem.applyBattleResult sekali).
  function startObjectBattle(obj, enc) {
    const session = state.sessionId;
    holdControl();
    logControl('BATTLE', { objectId: obj.id, enc: encounterSummary(enc) });
    startBattleWithFallback(enc, function (result, applied) {
      afterObjectBattle(obj, result, applied, session);
    });
  }

  function afterObjectBattle(obj, result, applied, session) {
    if ((applied && applied.gameOver) || !isRunLive()) {
      // Ironman berakhir: BATTLE_END TIDAK dikirim; Roaming berhenti total.
      stopForRunEnd();
      if (global.UI && typeof global.UI.switchScreen === 'function') global.UI.switchScreen('TITLE');
      return;
    }
    if (session !== state.sessionId) return;
    const outcome = (result && result.outcome) || 'WIN';
    const finish = function (info) {
      if (info && storyFlowEnded(info, session)) return;
      if (session !== state.sessionId || !state.active) return;
      applyBossOutcome(obj, outcome, applied);
    };
    if (outcome === 'WIN' || outcome === 'DEFEAT') {
      const ev = { type: 'BATTLE_END', objectId: obj.id, outcome: outcome, floor: state.floor, mapType: state.mapType };
      if (obj.bossId) ev.bossId = obj.bossId;
      sendStoryEvent(ev, finish);
    } else {
      finish(null);
    }
  }

  function applyBossOutcome(obj, outcome, applied) {
    if (outcome === 'DEFEAT') {
      if (!applied) uiToast('Party tumbang!', 'danger');
      applyDefeatConsequence();
      return;
    }
    if (outcome === 'WIN') {
      markBossDefeated(obj);
      const name = obj.customName || obj.bossName || (getSpeciesDef(obj.speciesId) || {}).name || 'Penjaga';
      if (!applied || !applied.summary) uiToast((applied && applied.message) || (name + ' dikalahkan!'), 'success');
    } else {
      uiToast('Pertempuran dibatalkan.', 'warn');
    }
    state.graceSteps = 2.4;
    callSistem('save');
    uiUpdateHUD();
    playMapBGM();
    returnControl();
  }

  // ---------- C6: TRAP baru (Trap Zone WAVE / jebakan HP), dipicu saat diinjak ----------
  function runTrapZone(obj) {
    const mode = trapMode(obj);
    playSFX('hit');
    if (mode === 'HP') {
      state.flashColor = '#f97316';
      state.flashAlpha = 0.45;
      const S = getSistem();
      const sora = S.state && S.state.roster && S.state.roster.sora;
      const dmg = Number(obj.damage) > 0 ? Math.round(Number(obj.damage))
        : Math.max(8, Math.round((sora ? sora.maxHp : 120) * 0.08));
      callSistem('adjustHp', 'sora', -dmg); // HP tidak pernah di bawah 1
      obj.triggered = true;
      callSistem('markObjectUsed', getMapKey(), obj.id);
      addFloatingText(obj.c, obj.r, '-' + dmg + ' HP (Jebakan!)', '#f87171');
      uiToast(obj.text || ('Terkena jebakan! Sora kehilangan ' + dmg + ' HP.'), 'danger');
      uiUpdateHUD();
      return undefined;
    }
    let waves = Array.isArray(obj.waves) ? obj.waves.filter(function (w) { return Array.isArray(w) && w.length; }) : [];
    if (!waves.length) {
      // Tanpa isian waves: satu gelombang dengan komposisi encounter biasa (ENCOUNTER_WEIGHTS).
      waves = [buildRandomEncounterPayload().enemies];
    }
    uiToast('Trap Zone! ' + waves.length + ' gelombang musuh.', 'danger');
    startTrapWaves(obj, waves, state.sessionId, callSistem('takeBattleSnapshot') || null);
    return HANDOFF;
  }

  function trapWaveEnemy(e) {
    if (!e || typeof e !== 'object') e = { archetypeId: 'arch_beast' };
    if (!e.speciesId) {
      // Isian lama tanpa speciesId: spesies dari keluarga (archetypeId) + zona + tier bila tepat satu calon.
      const out = Object.assign({ level: state.floor }, e);
      const H = global.AeternaData && global.AeternaData.helpers;
      const sid = H && typeof H.resolveSpecies === 'function' && e.archetypeId
        ? H.resolveSpecies(e.archetypeId, state.zone, e.tier || (e.isElite ? 'ELITE' : 'MOB')) : null;
      if (sid) out.speciesId = sid;
      return out;
    }
    const sp = getSpeciesDef(e.speciesId);
    const out = { speciesId: e.speciesId, level: e.level || state.floor, customName: e.customName || (sp && sp.name) || e.speciesId };
    if (e.tier) out.tier = String(e.tier).toUpperCase();
    if (sp && sp.archetypeId) out.archetypeId = sp.archetypeId;
    return copyEnemyOverrides(e, out);
  }

  // Satu percobaan Trap Zone dari gelombang pertama. snap = keadaan party saat jebakan dipicu; held = hasil gelombang
  // yang sudah menang, baru diterapkan (berurutan) setelah semua gelombang menang.
  function startTrapWaves(obj, waves, session, snap) {
    runTrapWave(obj, waves, 0, session, { snap: snap, held: [], settled: null });
  }

  // Semua gelombang menang: hasilnya diterapkan berurutan, jebakan ditandai terpakai dan save ditulis sebelum
  // panel hasil tampil. Mengembalikan { summary } gabungan semua gelombang. Aman dipanggil dua kali.
  function settleTrap(obj, run, last) {
    if (run.settled) return run.settled;
    if (last && last.held) run.held.push(last);
    const list = [];
    run.held.forEach(function (r) {
      const done = callSistem('applyBattleResult', r);
      if (done && done.summary) list.push(done.summary);
    });
    obj.triggered = true;
    callSistem('markObjectUsed', getMapKey(), obj.id);
    if (obj.setFlag) callSistem('setFlag', obj.setFlag, true);
    callSistem('save');
    run.settled = { ok: true, summary: list.length ? callSistem('mergeBattleSummaries', list) : null };
    return run.settled;
  }

  // Gelombang berurutan: satu Tempur.start per gelombang; HP, FP, dan pouch terbawa (tanpa pemulihan).
  // Gelombang Trap Zone: false/false/ikut peta/false/ikut peta (Support Gauge hanya Dungeon L5 & Labirin).
  function runTrapWave(obj, waves, idx, session, run) {
    const enc = {
      retry: run.snap ? 'CALLER' : 'NONE', holdResult: true,
      silentWin: idx + 1 < waves.length, // jingle menang hanya di gelombang terakhir
      skipStartFp: idx > 0, // FP Awal gear hanya di gelombang pertama
      isBoss: false, isRaid: false, isDungeon: isDungeonScale(state.mapType), canFlee: false,
      supportGauge: mapHasSupportGauge(), zone: state.zone, floor: state.floor,
      arenaId: pickEncounterArena(null, false),
      enemies: waves[idx].map(trapWaveEnemy)
    };
    if (idx > 0) enc.intro = 'NONE'; // transisi masuk laga hanya di gelombang pertama
    attachAssists(enc);
    if (idx + 1 === waves.length) {
      enc.settle = function (last) { return settleTrap(obj, run, last); };
      enc.bigWin = waves.some(function (w) { return w.some(function (e) { return e && /BOSS/.test(String(e.tier || '')); }); });
    }
    holdControl();
    logControl('BATTLE', { objectId: obj.id, wave: idx + 1, waves: waves.length, enc: encounterSummary(enc) });
    startBattleWithFallback(enc, function (result, applied) {
      if ((applied && applied.gameOver) || !isRunLive()) {
        stopForRunEnd();
        if (global.UI && typeof global.UI.switchScreen === 'function') global.UI.switchScreen('TITLE');
        return;
      }
      if (session !== state.sessionId) return;
      const outcome = (result && result.outcome) || 'WIN';
      if (outcome === 'RETRY') {
        callSistem('restoreBattleSnapshot', run.snap);
        startTrapWaves(obj, waves, session, run.snap);
        return;
      }
      if (outcome === 'WIN' && idx + 1 < waves.length) {
        if (result && result.held) run.held.push(result);
        uiToast('Gelombang ' + (idx + 2) + '/' + waves.length + '!', 'warn');
        runTrapWave(obj, waves, idx + 1, session, run);
        return;
      }
      let chest = null;
      if (outcome === 'WIN') {
        settleTrap(obj, run, result); // biasanya sudah dikerjakan Tempur sebelum panel hasil
        uiToast('Trap Zone ditaklukkan!', 'success');
        if (isChestTrap(obj)) chest = state.objects.find(function (o) { return o.type === 'CHEST' && o.id === obj.chestId; }) || null;
      } else if (outcome === 'DEFEAT') {
        applyDefeatConsequence(); // Trap Zone tetap aktif
        return;
      } else {
        uiToast('Trap Zone masih aktif.', 'warn');
      }
      state.graceSteps = 2.4;
      callSistem('save');
      uiUpdateHUD();
      playMapBGM();
      // Peti jebakan langsung dibuka seperti peti biasa; tas yang penuh oleh drop = tetap tertutup, tanpa laga lagi.
      if (chest) {
        chest._barkLeft = 0;
        useObject(chest);
        return;
      }
      returnControl();
    });
  }

  function addFloatingText(c, r, text, color) {
    if (state.engine === 'TIERED' && tiered.map) {
      const ti = tIdx(tiered.map, c, r);
      const tier = ti >= 0 ? tiered.map.height[ti] : 0;
      state.floatingTexts.push({
        x: c * TT + TT / 2, y: r * TT - tier * TL - 40,
        text: text, color: color || '#ffffff', life: 1.7, maxLife: 1.7
      });
      return;
    }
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
      ctx.font = sansFont('bold 9px');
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
      ctx.font = sansFont('bold 10px');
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
      ctx.font = sansFont('bold 11px');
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
      ctx.font = sansFont('bold 11px');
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
      ctx.font = sansFont('bold 10px');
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
        ctx.font = sansFont('bold 12px');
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

    if (isMdGate(obj) || obj.type === 'DUNGEON_GATE') {
      if (isMdCover(obj)) {
        const img = kindImage('prop', obj.cover || COVER_PROP);
        drawSoftShadow(ctx, x, y + 4, 18, 8);
        if (img) ctx.drawImage(img, x - 28, y - 48, 56, 56);
        else {
          ctx.fillStyle = '#7d7460';
          ctx.beginPath();
          ctx.ellipse(x, y - 14, 24, 20, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        if (isCoverHintOn(obj)) drawCoverHint(ctx, x, y + 8, 56 / 128);
        return;
      }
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
      drawGlint(ctx, x, y + 7, 0.75, obj);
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
      if (obj._visible === false) continue;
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
      if (obj._visible === false) continue;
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

    if (nature.on && natureFull()) {
      for (let r = startR; r <= endR; r++) {
        const row = r;
        if (nature.tuftRows[r] && nature.tuftRows[r].length) {
          renderQueue.push({ y: (r + 0.5) * TILE_H, draw: function () { drawTuftRow(ctx, row, camX - TILE_W, camX + vw + TILE_W); } });
        }
        forSittingBirds(r, function (b) { renderQueue.push({ y: b.footY, draw: function () { drawBird(ctx, b); } }); });
      }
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

    // Rumpun rumput sudah di antrean; di atas dunia: awan, burung terbang, daun, lalu malam yang merata. Label, "!",
    // dan teks digambar sesudahnya agar tidak ikut gelap.
    ctx.restore();
    const cam = legacyCam();
    drawNatureAir(ctx, cam);
    if (state.mood === 'NIGHT') {
      fillNightTint(ctx, vw, vh);
      if (natureFull()) drawLampGlows(ctx, legacyLamps(cam), vw, vh, 60);
    }
    ctx.save();
    ctx.translate(-camX, -camY);

    // Lapisan 5: Sorotan label interaksi kontekstual di atas target
    if (state.nearbyObj) {
      const ox = Math.round((state.nearbyObj.c + 0.5) * TILE_W);
      const oy = Math.round((state.nearbyObj.r + 0.5) * TILE_H - 34 - pulse * 4);
      const label = actionLabel(state.nearbyObj);
      ctx.font = sansFont('bold 11px');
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

    // Gulungan di atas prasasti, dan tanda "!" di atas sasaran cerita (di atas gulungan bila keduanya ada).
    for (let i = 0; i < state.objects.length; i++) {
      const o = state.objects[i];
      if (o._visible === false) continue;
      let lift = state.nearbyObj === o ? 66 : 50;
      if (hasScrollMark(o)) {
        const up = state.nearbyObj === o ? 65 : 34;
        drawScrollMark(ctx, (o.c + 0.5) * TILE_W, (o.r + 0.5) * TILE_H - up - (natureFull() ? pulse * 3 : 0), 0.62);
        lift = up + 24;
      }
      if (!o._story) continue;
      drawStoryMark(ctx, (o.c + 0.5) * TILE_W, (o.r + 0.5) * TILE_H - lift - pulse * 3, 9);
    }

    // Lapisan 6: Teks mengambang
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      const alpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = sansFont('bold 12px');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000000';
      ctx.fillText(ft.text, ft.x + 1, ft.y - (1 - alpha) * 28 + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y - (1 - alpha) * 28);
      ctx.restore();
    }

    ctx.restore();

    // Lapisan 7: Pencahayaan Lentera Sora & Obor Desa/Dungeon
    // Malam: lapisan rata di atas, tanpa lentera. Senja: warna senja dan lampu seperti mesin bertingkat; tidak ditumpuk
    // dengan lentera lama karena gambarnya menjadi pucat.
    if (state.mood === 'DUSK') {
      drawDusk(ctx, vw, vh);
      if (natureFull()) drawLampGlows(ctx, legacyLamps(cam), vw, vh, 60);
    } else if (state.mood !== 'NIGHT') {
      renderLightingOverlay(ctx, vw, vh, camX, camY, theme);
    }
    drawFireflies(ctx, cam);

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
    ctx.font = sansFont('600 11px');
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

  function legacyCam() {
    const canvas = state.dom.canvas;
    return { x: Math.round(state.camera.x), y: Math.round(state.camera.y), w: (canvas && canvas.clientWidth) || 360, h: (canvas && canvas.clientHeight) || 420 };
  }

  // Obor dan lampu peta lama di koordinat layar.
  function legacyLamps(cam) {
    return state.torches.map(function (t) { return { x: (t.c + 0.5) * TILE_W - cam.x, y: (t.r + 0.5) * TILE_H - cam.y - 26 }; });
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
    const ex = state.explore;
    if (ex && !ex.shape) {
      ex.shape = minimapShape(state.cols, state.rows, function (i) { return isWalkableTile(i % state.cols, Math.floor(i / state.cols)); });
    }

    for (let r = 0; r < state.rows; r++) {
      const py = Math.floor(offY + r * scale);
      for (let c = 0; c < state.cols; c++) {
        const form = ex ? ex.shape[r * state.cols + c] : 0;
        const vis = !ex ? state.explored[r][c] : (form && isCellExplored(c, r) ? 2 : 0);
        if (vis === 0) continue;

        const t = form === 2 ? TILE.FLOOR : state.grid[r][c];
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
      if (obj.opened || obj.gathered || obj.defeated || obj.disarmed || !isOnMinimap(obj)) continue;
      // Zona Lantai: peti, kilauan, dan jebakan tidak pernah ditandai.
      if (ex && (obj.type === 'CHEST' || obj.type === 'MATERIAL' || obj.type === 'TRAP')) continue;
      if (obj.type === 'MINI_DUNGEON_GATE' && !obj.discovered) continue;
      if (obj.type === 'TRAP' && ins < obj.insThreshold && !obj.triggered) continue;
      // FIX-3: jalan keluar (mis. pintu desa) memakai bentuk dan warna yang sama dengan peta bertingkat.
      if (MINIMAP_MARKS[obj.type]) {
        drawMinimapMark(mctx, MINIMAP_MARKS[obj.type], clamp(offX + (obj.c + 0.5) * scale, ox + 5, ox + mw - 5),
          clamp(offY + (obj.r + 0.5) * scale, oy + 5, oy + mh - 5), 4.5);
        continue;
      }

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

    for (let i = 0; i < state.objects.length; i++) {
      const obj = state.objects[i];
      if (!obj._story || !isOnMinimap(obj)) continue;
      drawStoryMark(mctx, clamp(offX + (obj.c + 0.5) * scale, ox + 6, ox + mw - 6),
        clamp(offY + (obj.r + 0.5) * scale, oy + 6, oy + mh - 6), 5);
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
    updateNature(dt, state.player.x, state.player.y, legacyCam());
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
          const tc = Math.floor(state.player.x / TILE_W), tr = Math.floor(state.player.y / TILE_H);
          if (isObjectInteractable(targetObj, getSoraInsight()) &&
              Math.hypot(targetObj.c - tc, targetObj.r - tr) <= 1.55) {
            state.player.isMoving = false;
            state.nearbyObj = targetObj;
            updateActionButton();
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

    // Satu langkah di mesin lama = pindah sel.
    const cellKey = pr * state.cols + pc;
    if (cellKey !== state.lastCell) {
      state.lastCell = cellKey;
      exploreAround(pc, pr);
      checkHiddenNearby();
    }

    if (movedDist > 0.1 && !isSafeMapType(state.mapType)) {
      if (checkTrapStep()) return;
      // Danger Gauge bersama (C9): Dungeon L5 Zona 1 tanpa gauge; berhenti setelah checkpoint Safe Spot.
      if (!onSafeTile && addDanger(movedDist)) return;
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
    // rafId dikosongkan di awal bingkai: jeda+lanjut di dalam bingkai ini tidak membuat dua rantai rAF.
    state.rafId = null;
    if (!state.active || state.paused) return;
    const resumed = !state.lastTime;
    const realDt = resumed ? 0.016 : (now - state.lastTime) / 1000;
    const dt = Math.min(realDt, 0.05);
    state.lastTime = now;
    updateFpsCounter(realDt);
    countStressFrame(realDt, resumed);

    // PE-6a jalur ganda: peta AeternaMaps memakai mesin bertingkat, peta lain penggambar lama.
    const isTiered = state.engine === 'TIERED' && tiered.map;
    tiered.lastDt = dt;
    if (uiBlocking() || isMapCovered()) {
      dropInputs();
      if (!(global.UI && typeof global.UI.isTutorialUp === 'function' && global.UI.isTutorialUp())) tutor.turn = true; // kotak quest: kendali kembali sesudahnya
    } else if (state.hold) { holdControl(); return; } // layar penutup selesai, giliran adegan atau releaseControl
    else if (takeTutorialTurn()) dropInputs();
    else if (isTiered) updateTiered(dt);
    else update(dt);

    if (!state.paused && state.active) {
      renderFrame();
      placeLootLabels();
      if (stress.loadMs === null && onStressMap()) {
        stress.loadMs = nowMs() - stress.t0 - stress.genMs;
        drawStressHud();
      }
      if (!state.rafId) state.rafId = global.requestAnimationFrame(loop);
    }
  }

  function renderFrame() {
    if (state.engine === 'TIERED' && tiered.map) {
      renderTiered();
      renderTieredMinimap();
    } else if (state.dom.ctx) {
      renderMainCanvas();
      renderMinimap();
    }
  }

  // Buang arah yang ditekan, jalur ketuk, dan tujuan otomatis (jeda, atau kotak quest terbuka).
  function dropInputs() {
    state.inputDirs = { UP: false, DOWN: false, LEFT: false, RIGHT: false };
    releaseJoystick();
    state.movePath = [];
    state.tapMarker = null;
    state.autoInteractTarget = null;
    state.player.isMoving = false;
    stopTapWalk();
  }

  // ==========================================================================
  // 12b. CARA GERAK (P0 8.6): joystick mengambang / ketuk tujuan
  // --------------------------------------------------------------------------
  // Pengaturan perangkat "aeterna_pwa_settings".moveControl, dibaca tiap sentuhan (berlaku tanpa muat ulang).
  // ==========================================================================
  const JOY_DEAD = 12;   // px: di bawah ini belum ada arah (ketukan biasa)
  const JOY_RADIUS = 52; // px: jari-jari alas
  const JOY_TRAVEL = 36; // px: jarak terjauh tuas dari titik sentuh
  const JOY_SCALE = { S: 0.8, M: 1, L: 1.3 }; // Pengaturan joySize; ukuran gambarnya dari --joy (style.css, ui.js)
  const joy = { id: null, x: 0, y: 0, dragged: false, dir: null, from: null };

  function getMoveControl() {
    return String(readPwaSettings().moveControl || '').toUpperCase() === 'TAP' ? 'TAP' : 'JOYSTICK';
  }

  function joystickElement() {
    let el = state.dom.joystick;
    if (el && el.isConnected) return el;
    el = document.createElement('div');
    el.id = 'joystick';
    el.hidden = true;
    el.setAttribute('aria-hidden', 'true');
    el.appendChild(document.createElement('i'));
    (document.getElementById('screen-roaming') || document.body).appendChild(el);
    state.dom.joystick = el;
    return el;
  }

  // Alas digambar di titik sentuh, digeser seperlunya agar tidak menutupi minimap atau baris tujuan.
  function showJoystick(dx, dy) {
    const el = joystickElement();
    const host = el.parentNode.getBoundingClientRect();
    const b = talkBounds(el.parentNode);
    const scale = JOY_SCALE[readPwaSettings().joySize] || 1;
    const radius = JOY_RADIUS * scale;
    const top = b.top + radius;
    el.style.left = Math.round(clamp(joy.x - host.left, radius, Math.max(radius, host.width - radius))) + 'px';
    el.style.top = Math.round(clamp(joy.y - host.top, top, Math.max(top, host.height - radius))) + 'px';
    const k = Math.min(1, JOY_TRAVEL * scale / Math.max(1, Math.hypot(dx, dy)));
    el.firstChild.style.transform = 'translate(' + Math.round(dx * k) + 'px,' + Math.round(dy * k) + 'px)';
    el.hidden = false;
  }

  function setJoystickDir(dir) {
    if (dir === joy.dir) return;
    joy.dir = dir;
    state.inputDirs = { UP: false, DOWN: false, LEFT: false, RIGHT: false };
    if (!dir) return;
    state.inputDirs[dir] = true;
    tiered.queuedDir = dir; // geser singkat tetap jadi satu langkah
    if (!joy.from) joy.from = { x: state.player.x, y: state.player.y, dir: dir };
    joy.from.dir = dir;
  }

  function moveJoystick(e) {
    const dx = e.clientX - joy.x, dy = e.clientY - joy.y;
    const far = Math.hypot(dx, dy) >= JOY_DEAD;
    if (!far && !joy.dragged) return;
    joy.dragged = true;
    showJoystick(dx, dy);
    setJoystickDir(!far ? null : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP'));
  }

  function releaseJoystick() {
    if (state.dom.joystick) state.dom.joystick.hidden = true;
    if (joy.id === null) return;
    joy.id = null;
    joy.from = null;
    setJoystickDir(null);
  }

  // Mesin lama bergerak per piksel: geser singkat diselesaikan sampai satu sel.
  function finishLegacyStep(from) {
    if (!from || Math.hypot(state.player.x - from.x, state.player.y - from.y) >= TILE_H / 2) return;
    const v = DIR_VEC[from.dir];
    const c = Math.floor(from.x / TILE_W) + v[0], r = Math.floor(from.y / TILE_H) + v[1];
    if (!isWalkableTile(c, r)) return;
    state.movePath = [{ x: (c + 0.5) * TILE_W, y: (r + 0.5) * TILE_H }];
    state.autoInteractTarget = null;
  }

  function isTapWalking() {
    return state.engine === 'TIERED' ? tiered.tapWalking : state.movePath.length > 0;
  }

  function stopAllTapWalk() {
    stopTapWalk();
    state.movePath = [];
    state.autoInteractTarget = null;
    state.tapMarker = null;
  }

  // ==========================================================================
  // 13. PENGIKATAN DOM, SENTUHAN PETA & KEYBOARD
  // ==========================================================================
  function ensureFallbackControlsIfMissing() {
    if (document.getElementById('btn-roam-act')) return;
    const wrap = document.createElement('div');
    wrap.id = 'roaming-controls';
    Object.assign(wrap.style, {
      position: 'fixed', bottom: '18px', right: '16px', zIndex: '9980'
    });
    wrap.innerHTML =
      '<button id="btn-roam-act" style="padding:12px 16px;border-radius:10px;border:1px solid #facc15;background:rgba(15,23,42,0.75);color:#fef08a;font-weight:700;">Periksa</button>';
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
    state.dom.screen = document.getElementById('screen-roaming') || document;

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

    let swallowPointerId = null; // sentuhan yang hanya menghentikan jalan otomatis
    let swallowClick = false;
    let actByPointerAt = -1e9;

    // Mode ketuk: menyentuh layar saat berjalan otomatis menghentikannya, tanpa aksi lain.
    global.addEventListener('pointerdown', function (e) {
      swallowPointerId = null;
      swallowClick = false;
      if (!state.active || state.paused || getMoveControl() !== 'TAP' || !isTapWalking()) return;
      stopAllTapWalk();
      swallowPointerId = e.pointerId;
      swallowClick = Boolean(state.dom.btnAct && state.dom.btnAct.contains(e.target));
    }, true);

    canvas.addEventListener('pointerdown', function (e) {
      if (!state.active || state.paused || uiBlocking()) return;
      if ((e.button && e.button !== 0) || e.pointerId === swallowPointerId) return;
      if (getMoveControl() === 'TAP') {
        tapMap(e, false);
        return;
      }
      // Jari kedua di peta diabaikan; sentuhan utama baru berarti yang lama sudah lepas.
      if (joy.id !== null && !e.isPrimary) return;
      releaseJoystick();
      joy.id = e.pointerId;
      joy.x = e.clientX;
      joy.y = e.clientY;
      joy.dragged = false;
    });

    global.addEventListener('pointermove', function (e) {
      if (e.pointerId === joy.id) moveJoystick(e);
    });

    global.addEventListener('pointerup', function (e) {
      if (e.pointerId !== joy.id) return;
      moveJoystick(e);
      const dragged = joy.dragged, from = joy.from;
      releaseJoystick();
      if (!state.active || state.paused || uiBlocking()) return;
      if (!dragged) tapMap(e, true);
      else if (state.engine !== 'TIERED') finishLegacyStep(from);
    });
    global.addEventListener('pointercancel', function (e) {
      if (e.pointerId === joy.id) releaseJoystick();
    });

    state.dom.screen.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    // useOnly (mode joystick): hanya memakai benda atau orang di sel tetangga, tanpa berjalan otomatis.
    function tapMap(e, useOnly) {
      if (state.engine === 'TIERED' && tiered.map) {
        tieredTap(e, useOnly);
        return;
      }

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
      if (useOnly) return;

      let dest = null, path = [];
      if (tappedObj && tappedObj.type !== 'TRAP') {
        // Benda: berhenti di tetangga terdekat menurut panjang jalur.
        [[0, 1], [0, -1], [-1, 0], [1, 0]].forEach(function (v) {
          const c = goalC + v[0], r = goalR + v[1];
          if (!isWalkableTile(c, r) || legacyTrapShownAt(c, r, ins)) return;
          const p = computeTilePath(startC, startR, c, r);
          if (p.length && (!dest || p.length < path.length)) { dest = { c: c, r: r }; path = p; }
        });
      } else {
        dest = findNearestWalkableAround(goalC, goalR, startC, startR);
        if (dest) path = computeTilePath(startC, startR, dest.c, dest.r);
      }
      if (path.length > 0) {
        state.movePath = path;
        state.autoInteractTarget = tappedObj || null;
        state.tapMarker = { x: (dest.c + 0.5) * TILE_W, y: (dest.r + 0.5) * TILE_H, life: 0.9 };
      }
    }

    if (state.dom.btnAct) {
      // Jari kedua (saat joystick ditahan) tidak menghasilkan "click": ditangani dari pointerup.
      state.dom.btnAct.addEventListener('pointerup', function (e) {
        if (e.isPrimary || e.pointerId === swallowPointerId) return;
        const b = state.dom.btnAct.getBoundingClientRect();
        if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) return;
        actByPointerAt = nowMs();
        executeContextAction();
      });
      state.dom.btnAct.addEventListener('click', function () {
        if (swallowClick) { swallowClick = false; return; }
        if (nowMs() - actByPointerAt < 500) return;
        executeContextAction();
      });
    }

    global.addEventListener('keydown', function (e) {
      if (!talk.layer || (e.code !== 'Space' && e.code !== 'Enter' && e.code !== 'NumpadEnter')) return;
      e.preventDefault();
      if (!e.repeat) advanceTalkBalloon();
    });

    const keyMap = {
      ArrowUp: 'UP', KeyW: 'UP',
      ArrowDown: 'DOWN', KeyS: 'DOWN',
      ArrowLeft: 'LEFT', KeyA: 'LEFT',
      ArrowRight: 'RIGHT', KeyD: 'RIGHT'
    };
    global.addEventListener('keydown', function (e) {
      if (!state.active || state.paused) return;
      if (keyMap[e.code]) {
        if (!e.repeat) tiered.queuedDir = keyMap[e.code]; // ketukan singkat tetap jadi satu langkah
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
      if (!state.active) return;
      resizeCanvas();
      if (talk.layer) {
        renderFrame();
        placeTalkBalloon();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        dropInputs();
        state.lastTime = 0;
      }
    });

    return true;
  }

  // ==========================================================================
  // 13b. MESIN PETA BERTINGKAT (PE-6a) — HANYA untuk peta berformat AeternaMaps
  // --------------------------------------------------------------------------
  // Jalur ganda sementara: peta lama (kota, desa, lantai, dungeon hasil generator di atas) tetap
  // memakai penggambar lama. Peta yang ada di window.AeternaMaps (js/peta_z1.js) dan peta uji
  // test_big (generator berseed di bawah) memakai mesin ini. PE-9a memindahkan peta final ke sini.
  // Satuan logis: ubin TT = 64, tingkat TL = 64, lebar layar logis 720 (tinggi mengikuti kanvas).
  // ==========================================================================
  const TT = 64;
  const TL = 64;
  const LOGICAL_W = 720;
  const MAX_TIER = 2;
  const MAX_MAP_SIDE = 64;        // P0 8.1: batas resmi sisi peta (sel)
  const MAX_FLOOR_SIDE = 96;      // jenis FLOOR (keputusan pemilik 24 Des); sama dengan MAX_FLOOR_SIDE di sistem.js
  const MAX_TEST_MAP_SIDE = 160;  // hanya peta uji test_* (Stress Test Peta)
  const VIEW_MARGIN = 2;
  const NORTH_OVERSCROLL = 4 * TT;
  const SETTINGS_KEY = 'aeterna_pwa_settings';
  const SPRITE_SCALE = 0.75;      // sel sprite 128 digambar 96 logis
  const STEP_TIME = 0.18;
  const STAIR_STEP_TIME = 0.26;
  const TOP_FADE_ALPHA = 0.4;
  const PROP_LIGHT_RADIUS = 96;
  const TILT_BAND = 0.15;
  const MAP_TYPES_KNOWN = ['TOWN', 'VILLAGE', 'FLOOR', 'LABYRINTH', 'MINI_DUNGEON', 'DUNGEON_L5'];
  const DIR_VEC = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] };
  const SPRITE_DIR_ROW = { DOWN: 0, LEFT: 1, RIGHT: 2, UP: 3 }; // baris 1..4 lembar sprite
  const EDGE_N = 1, EDGE_S = 2, EDGE_W = 4, EDGE_E = 8;
  const FACE_MID = 1, FACE_L = 2, FACE_R = 3, FACE_LR = 4;

  // Prop yang dikenal: berkas _top (selalu di atas tokoh), cahaya, dan ukuran siluet cadangan.
  const PROP_DEFS = {
    z1_tree_a: { top: 'z1_tree_a_top', split: 112, fallbackH: 176, color: '#2c4526' },
    z1_tree_b: { top: 'z1_tree_b_top', split: 124, fallbackH: 176, color: '#2c4526' },
    z1_arch: { top: 'z1_arch_top', split: 62, fallbackH: 176, color: '#8d8270' },
    z1_house_a: { fallbackH: 176, color: '#6f5443' },
    z1_stairs_next: { fallbackH: 96, color: '#8d8270' },
    z1_stairs_down: { fallbackH: 96, color: '#8d8270' },
    z1_bush: { fallbackH: 40, color: '#3c5a2c' },
    z1_rock_s: { fallbackH: 36, color: '#6b6b66' },
    torch: { light: true, lightY: 112, fallbackH: 110, color: '#6b4226' },
    lamp_post: { light: true, lightY: 120, fallbackH: 128, color: '#334155' },
    z1_campfire: { light: true, lightY: 52, fallbackH: 64, color: '#6b4226' },
    z1_fireplace: { light: true, lightY: 48, fallbackH: 160, color: '#6b6b66' },
    // wall = menempel di muka dinding di selnya: tidak menghalangi, tanpa bayangan di tanah.
    z1_wall_lamp: { light: true, lightY: 62, wall: true, fallbackH: 64, color: '#334155' },
    chest_closed: { fallbackH: 48, color: '#7a5230' },
    chest_open: { fallbackH: 48, color: '#7a5230' }
  };

  const TILE_FALLBACK = {
    z1_grass_a: '#4e7a3c', z1_dirt: '#8a6a44', z1_path: '#c2ab7f', z1_cobble: '#8d8c86',
    z1_cliff: '#6d5c4a', z1_cliff_l: '#66563f', z1_cliff_r: '#66563f', z1_stairs: '#a99a7e'
  };

  const tiered = {
    map: null,
    player: {
      c: 0, r: 0, tier: 0, dir: 'DOWN', moving: false,
      fromC: 0, fromR: 0, fromT: 0, toC: 0, toR: 0, toT: 0, t: 0, dur: STEP_TIME,
      walkPhase: 0, steps: 0
    },
    queuedDir: null,
    path: [],
    autoTarget: null,
    tapWalking: false, // sedang berjalan karena ketukan (termasuk langkah terakhirnya)
    tapMarker: null,
    lastBump: -10,
    cam: { x: 0, y: 0 },
    view: { k: 1, vw: LOGICAL_W, vh: 1280, cssW: 360, cssH: 640, devW: 720, devH: 1280 },
    visualFx: 'FULL',
    showFps: false,
    fps: { frames: 0, acc: 0, value: 0, renderMs: 0 },
    stats: {
      cellsDrawn: 0, cellsTotal: 0, propsDrawn: 0, propsTotal: 0, entitiesDrawn: 0, entitiesTotal: 0,
      topsDrawn: 0, lightsDrawn: 0, tiltBands: 0, skyDrawn: 0, playerTopAlpha: 1, frames: 0
    },
    caches: { shadow: null, glow: null, lightKey: '', light: null, tilt: null, dark: null, ao: [], shadeW: [], shaded: new Map() }
  };

  // ---------- Pengaturan Efek visual (localStorage "aeterna_pwa_settings") ----------
  function readPwaSettings() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(SETTINGS_KEY);
      const obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : {};
    } catch (_) {
      return {};
    }
  }

  function getVisualFx() {
    return String(readPwaSettings().visualFx || 'FULL').toUpperCase() === 'LITE' ? 'LITE' : 'FULL';
  }

  // Hanya kunci visualFx yang ditulis; kunci lain di pengaturan dibiarkan apa adanya.
  function setVisualFx(mode) {
    const value = String(mode || '').toUpperCase() === 'LITE' ? 'LITE' : 'FULL';
    const obj = readPwaSettings();
    obj.visualFx = value;
    try {
      if (global.localStorage) global.localStorage.setItem(SETTINGS_KEY, JSON.stringify(obj));
    } catch (_) {}
    tiered.visualFx = value;
    return value;
  }

  // ---------- Pemuat gambar malas: status per nama berkas, berkas gagal tidak diminta lagi ----------
  const imageEntries = new Map();
  function imageEntry(path) {
    let e = imageEntries.get(path);
    if (e) return e;
    e = { status: 'loading', img: null };
    imageEntries.set(path, e);
    const img = new Image();
    img.decoding = 'async';
    e.ready = settled(img);
    img.onload = function () {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        e.status = 'loaded';
        e.img = img;
      } else {
        e.status = 'failed';
      }
    };
    img.onerror = function () { e.status = 'failed'; e.img = null; };
    img.src = path;
    return e;
  }

  const kindEntries = { tile: new Map(), prop: new Map(), bd: new Map(), sprite: new Map() };
  const KIND_PATH = {
    tile: function (n) { return 'assets/tilesets/' + n + '.webp'; },
    prop: function (n) { return 'assets/props/' + n + '.webp'; },
    bd: function (n) { return 'assets/backdrops/' + n + '.webp'; },
    sprite: function (n) { return 'assets/sprites/' + n + '.png'; }
  };
  // Gambar siap atau null (memicu unduh pertama kali dibutuhkan).
  function kindImage(kind, name) {
    if (!name) return null;
    const m = kindEntries[kind];
    let e = m.get(name);
    if (!e) {
      e = imageEntry(KIND_PATH[kind](name));
      m.set(name, e);
    }
    return e.status === 'loaded' ? e.img : null;
  }

  function kindReady(kind, name) {
    kindImage(kind, name);
    return kindEntries[kind].get(name).ready;
  }

  function kindFailed(kind, name) {
    const e = name ? kindEntries[kind].get(name) : null;
    return Boolean(e && e.status === 'failed');
  }

  const fallbackColorCache = new Map();
  function tileFallbackColor(name) {
    if (TILE_FALLBACK[name]) return TILE_FALLBACK[name];
    let col = fallbackColorCache.get(name);
    if (!col) {
      col = 'hsl(' + (hashString(String(name)) % 360) + ',22%,38%)';
      fallbackColorCache.set(name, col);
    }
    return col;
  }

  // Layanan (P0 Bab 8.2f): FACILITY { serviceId }. Panelnya sama dengan peta lama. Tempa hanya di kota (D82).
  const SERVICES = {
    market: { panel: 'market', tab: 'PASAR', prop: 'z1_fac_market', label: 'Masuk Pasar' },
    forge: { panel: 'market', tab: 'TEMPA', prop: 'z1_fac_forge', label: 'Masuk Bengkel Tempa', townOnly: true },
    quest_board: { panel: 'quest', tab: null, prop: 'z1_fac_quest', label: 'Buka Papan Quest' },
    inn: { facility: 'inn', prop: 'z1_fac_inn', label: 'Menginap di Penginapan' }
  };

  // Lengkapi objek FACILITY dari serviceId. false = layanan tidak tersedia di peta ini: tidak dipasang, tidak digambar.
  function prepareService(tm, obj) {
    const sv = SERVICES[obj.serviceId];
    if (!sv || (sv.townOnly && tm.mapType !== 'TOWN')) {
      warnMap(tm, obj.id + ': layanan ' + obj.serviceId + ' tidak tersedia di peta ini.');
      return false;
    }
    if (sv.facility) obj.facility = sv.facility;
    else { obj.panel = sv.panel; obj.tab = sv.tab; }
    obj.prop = obj.prop || sv.prop;
    obj.label = obj.label || sv.label;
    obj.foot = obj.foot || { w: 3, h: 2 };
    return true;
  }

  // ---------- Peta: sumber data & penguraian ----------
  function getAeternaMaps() {
    return global.AeternaMaps && typeof global.AeternaMaps === 'object' ? global.AeternaMaps : null;
  }

  function getTieredSource(mapId) {
    if (typeof mapId !== 'string' || !mapId) return null;
    if (mapId === 'test_big') return getTestBigSource();
    if (isStressMapId(mapId)) return getStressSource(mapId);
    const M = getAeternaMaps();
    const src = M && Object.prototype.hasOwnProperty.call(M, mapId) ? M[mapId] : null;
    return src && Array.isArray(src.tiles) && Array.isArray(src.heights) ? src : null;
  }

  // ID peta resmi tanpa cfg.mapId/customMapId (goto naskah, panel Eksplorasi, Lanjutkan): dari jenis + lantai.
  function impliedMapId(cfg) {
    if (cfg.mapId || cfg.customMapId) return null;
    const prefix = { FLOOR: 'floor_', DUNGEON_L5: 'dungeon_l', LABYRINTH: 'labyrinth_l' }[cfg.mapType || 'FLOOR'];
    const w = getSistem().state && getSistem().state.world;
    return prefix ? prefix + (cfg.floor || (w && w.floor) || 1) : null;
  }

  function resolveTieredMapId(cfg) {
    const ids = [cfg.mapId, cfg.customMapId, impliedMapId(cfg)];
    for (let i = 0; i < ids.length; i++) {
      if (getTieredSource(ids[i])) return ids[i];
    }
    // Kota/desa tanpa ID (save lama, tombol TES): kota zona atau desa lantai itu bila petanya sudah ada.
    if (isSafeMapType(cfg.mapType)) {
      const w = getSistem().state && getSistem().state.world;
      const floor = clamp(cfg.floor || (w && w.floor) || 1, 1, 100);
      const safe = resolveSafeMap(cfg, floor, clamp(cfg.zone || Math.ceil(floor / 10), 1, 10));
      if (safe && getTieredSource(safe.mapId)) return safe.mapId;
    }
    return null;
  }

  function tIdx(tm, c, r) {
    return (c < 0 || r < 0 || c >= tm.w || r >= tm.h) ? -1 : r * tm.w + c;
  }

  // Sel bisa dilewati: walk, bukan kosong, tidak ada prop solid / NPC / objek solid.
  function tPassable(tm, i) {
    return i >= 0 && tm.walk[i] === 1 && tm.isVoid[i] === 0 && tm.block[i] === 0;
  }

  // Satu langkah ke sel tetangga: tingkat sama, atau melewati tangga (naik ke utara / turun ke selatan).
  function tCanStep(tm, c, r, nc, nr) {
    const i0 = tIdx(tm, c, r);
    const i1 = tIdx(tm, nc, nr);
    if (i0 < 0 || !tPassable(tm, i1)) return false;
    if (Math.abs(nc - c) + Math.abs(nr - r) !== 1) return false;
    const h0 = tm.height[i0];
    const h1 = tm.height[i1];
    if (h0 === h1) return true;
    if (nc !== c) return false;
    if (nr === r - 1 && tm.stairBottom[i0] && h1 === h0 + 1) return true;
    if (nr === r + 1 && tm.stairBottom[i1] && h0 === h1 + 1) return true;
    return false;
  }

  function warnMap(tm, msg) {
    if (global.console) console.warn('[Roaming] Peta ' + tm.id + ': ' + msg);
  }

  function parseTieredMap(src) {
    const M = getAeternaMaps() || {};
    const legends = M.LEGEND || {};
    const zone = clamp(Math.floor(Number(src.zone)) || 1, 1, 10);
    const legend = legends[src.legend || ('z' + zone)] || legends.z1 || {};
    const light = ['DAY', 'DUSK', 'DUNGEON', 'INDOOR'].indexOf(String(src.light || '').toUpperCase()) !== -1
      ? String(src.light).toUpperCase() : 'DAY';
    const mapType = MAP_TYPES_KNOWN.indexOf(src.mapType) !== -1 ? src.mapType : 'FLOOR';
    const maxSide = isTestMapId(src.id) ? MAX_TEST_MAP_SIDE : mapType === 'FLOOR' ? MAX_FLOOR_SIDE : MAX_MAP_SIDE;
    const w = clamp(Math.floor(Number(src.w)) || 1, 1, maxSide);
    const h = clamp(Math.floor(Number(src.h)) || 1, 1, maxSide);
    const n = w * h;
    const tm = {
      id: String(src.id || 'test_tanpa_id'),
      mapType: mapType,
      zone: zone,
      floor: clamp(Math.floor(Number(src.floor)) || 1, 1, 100),
      name: src.name || String(src.id || ''),
      w: w, h: h, light: light,
      // C9: isian danger peta menimpa bawaan jenis peta.
      danger: typeof src.danger === 'boolean' ? src.danger : defaultDanger(mapType, zone),
      bgm: src.bgm || null, arenaId: src.arenaId || null,
      backdrop: src.backdrop && typeof src.backdrop === 'object' ? src.backdrop : null,
      tile: new Array(n), faceName: new Array(n),
      walk: new Uint8Array(n), isVoid: new Uint8Array(n), voidRow: new Uint8Array(h), height: new Int8Array(n), block: new Uint8Array(n),
      staticBlock: null,
      wide: [], // objek bertapak lebih dari satu sel
      noGo: new Uint8Array(n), blockRev: 0, actors: [], // sel terlarang untuk monster & orang yang berjalan
      stairBottom: new Uint8Array(n), stairTop: new Uint8Array(n),
      edge: new Uint8Array(n), face: new Uint8Array(n), faceKind: new Uint8Array(n), ao: new Uint8Array(n),
      shadeW: new Uint8Array(n),
      explored: new Uint8Array(n),
      stairs: [], props: [], propsByRow: [], entsByRow: [], objects: [], lights: [], spawns: {},
      minimap: null, minimapDirty: true, reach: null
    };
    for (let r = 0; r < h; r++) { tm.propsByRow.push([]); tm.entsByRow.push([]); }

    const unknown = {};
    for (let r = 0; r < h; r++) {
      const line = String(src.tiles[r] || '');
      const hline = String((src.heights && src.heights[r]) || '');
      for (let c = 0; c < w; c++) {
        const i = r * w + c;
        const ch = line.charAt(c) || '.';
        const hv = parseInt(hline.charAt(c), 10);
        tm.height[i] = clamp(Number.isFinite(hv) ? hv : 0, 0, MAX_TIER);
        if (ch === '.') { tm.isVoid[i] = 1; tm.voidRow[r] = 1; tm.tile[i] = null; continue; }
        const def = legend[ch];
        if (!def) {
          unknown[ch] = true;
          tm.tile[i] = '?' + ch;
          tm.faceName[i] = 'z1_cliff';
          continue;
        }
        if (!def.tile) { tm.isVoid[i] = 1; tm.voidRow[r] = 1; tm.tile[i] = null; continue; }
        tm.tile[i] = def.tile;
        tm.walk[i] = def.walk ? 1 : 0;
        tm.faceName[i] = def.face || 'z1_cliff';
      }
    }
    Object.keys(unknown).forEach(function (ch) { warnMap(tm, "huruf '" + ch + "' tidak ada di LEGEND (dianggap tidak bisa dilewati)."); });

    markBlendCells(tm);

    // Tangga: sel BAWAH (col,row), naik satu tingkat ke utara (row-1).
    (Array.isArray(src.stairs) ? src.stairs : []).forEach(function (s) {
      const c = Math.floor(Number(s && s.col));
      const r = Math.floor(Number(s && s.row));
      const ib = tIdx(tm, c, r);
      const it = tIdx(tm, c, r - 1);
      if (ib < 0 || it < 0 || tm.isVoid[ib] || tm.isVoid[it] || !tm.walk[ib] || !tm.walk[it] ||
          tm.height[it] !== tm.height[ib] + 1) {
        warnMap(tm, 'tangga (' + c + ',' + r + ') tidak sah, diabaikan.');
        return;
      }
      tm.stairBottom[ib] = 1;
      tm.stairTop[it] = 1;
      tm.stairs.push({ c: c, r: r });
    });

    // Hiasan tepi, muka tebing (selisih tingkat ke selatan; sel kosong = tingkat -1), bayangan kontak.
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const i = r * w + c;
        if (tm.isVoid[i]) continue;
        const t = tm.height[i];
        let em = 0;
        const iN = tIdx(tm, c, r - 1), iS = tIdx(tm, c, r + 1), iW = tIdx(tm, c - 1, r), iE = tIdx(tm, c + 1, r);
        if (iN >= 0 && (tm.isVoid[iN] || tm.height[iN] < t)) em |= EDGE_N;
        if (iS >= 0 && (tm.isVoid[iS] || tm.height[iS] < t)) em |= EDGE_S;
        if (iW >= 0 && (tm.isVoid[iW] || tm.height[iW] < t)) em |= EDGE_W;
        if (iE >= 0 && (tm.isVoid[iE] || tm.height[iE] < t)) em |= EDGE_E;
        tm.edge[i] = em;
        if (iN >= 0 && !tm.isVoid[iN] && tm.height[iN] > t) tm.ao[i] = 1;
        // Cahaya dari kiri atas: sel di timur sel yang lebih tinggi mendapat bayangan di sisi kirinya.
        if (iW >= 0 && !tm.isVoid[iW] && tm.height[iW] > t) tm.shadeW[i] = 1;
        const southT = iS < 0 ? t : (tm.isVoid[iS] ? -1 : tm.height[iS]);
        tm.face[i] = southT < t ? t - southT : 0;
      }
    }
    for (let i = 0; i < n; i++) {
      if (!tm.face[i]) continue;
      const c = i % w;
      const iW = c > 0 ? i - 1 : -1;
      const iE = c < w - 1 ? i + 1 : -1;
      // Tepi peta dianggap bersambung (tanpa ujung tebing).
      const contW = iW < 0 || (!tm.isVoid[iW] && tm.face[iW] && tm.height[iW] === tm.height[i]);
      const contE = iE < 0 || (!tm.isVoid[iE] && tm.face[iE] && tm.height[iE] === tm.height[i]);
      tm.faceKind[i] = (!contW && !contE) ? FACE_LR : (!contW ? FACE_L : (!contE ? FACE_R : FACE_MID));
    }

    // Prop: (col,row) = sel kiri-atas tapak; tapak foot w x h (bawaan 1x1); solid bawaan true.
    (Array.isArray(src.props) ? src.props : []).forEach(function (p) {
      if (!p || !p.prop) return;
      const fw = clamp(Math.floor(Number(p.foot && p.foot.w)) || 1, 1, 8);
      const fh = clamp(Math.floor(Number(p.foot && p.foot.h)) || 1, 1, 8);
      const c = Math.floor(Number(p.col));
      const r = Math.floor(Number(p.row));
      const footRow = r + fh - 1;
      const ia = tIdx(tm, c, footRow);
      if (ia < 0) { warnMap(tm, 'prop ' + p.prop + ' di luar peta, diabaikan.'); return; }
      const def = PROP_DEFS[p.prop] || {};
      const tier = tm.isVoid[ia] ? 0 : tm.height[ia];
      const item = {
        kind: 'PROP', name: String(p.prop), c: c, r: r, fw: fw, fh: fh, footRow: footRow, tier: tier,
        x: (c + fw / 2) * TT, footY: (footRow + 1) * TT - tier * TL,
        solid: p.solid !== false && !def.wall, top: def.top || null, split: def.split || 0,
        light: Boolean(def.light), lightY: def.lightY || 96, topAlpha: 1, def: def
      };
      if (def.wall) {
        // Muka dinding berakhir di permukaan sel selatannya.
        const is = tIdx(tm, c, footRow + 1);
        item.footY = (footRow + 1) * TT - (is < 0 || tm.isVoid[is] ? 0 : tm.height[is]) * TL - 6;
      }
      if (item.solid) {
        for (let rr = r; rr <= footRow; rr++) {
          for (let cc = c; cc < c + fw; cc++) {
            const ii = tIdx(tm, cc, rr);
            if (ii >= 0) tm.block[ii] = 1;
          }
        }
      }
      tm.props.push(item);
      tm.propsByRow[footRow].push(item);
      if (item.light) tm.lights.push(item);
    });

    // Sel solid tetap (prop). Sel solid NPC/objek dihitung ulang tiap refreshObjects (tampil/pintu).
    tm.staticBlock = tm.block.slice();

    // NPC & objek (pakai bentuk objek Roaming lama: c, r, type, label) agar aksi peti/NPC yang ada dipakai ulang.
    function addEntity(obj, col, row) {
      const c = Math.floor(Number(col));
      const r = Math.floor(Number(row));
      const i = tIdx(tm, c, r);
      if (i < 0) { warnMap(tm, (obj.id || obj.type) + ' di luar peta, diabaikan.'); return; }
      obj.c = c;
      obj.r = r;
      obj.tier = tm.isVoid[i] ? 0 : tm.height[i];
      obj.footY = (r + 1) * TT - obj.tier * TL;
      // Tapak lebar (foot, untuk benda dan bangunan): (col,row) = titik pijak, tengah bawah gambarnya.
      obj.fw = clamp(Math.floor(Number(obj.foot && obj.foot.w)) || 1, 1, 8);
      obj.fh = clamp(Math.floor(Number(obj.foot && obj.foot.h)) || 1, 1, 8);
      obj.fc = c - Math.floor(obj.fw / 2);
      obj.x = (obj.fc + obj.fw / 2) * TT;
      if (obj.fw * obj.fh > 1) tm.wide.push(obj);
      const pd = obj.type !== 'NPC' && PROP_DEFS[obj.prop];
      if (pd && pd.light) tm.lights.push({ x: obj.x, footY: obj.footY, lightY: pd.lightY || 96 });
      tm.objects.push(obj);
      tm.entsByRow[r].push(obj);
    }
    (Array.isArray(src.npcs) ? src.npcs : []).forEach(function (npc) {
      if (!npc || !npc.id) return;
      const dir = String(npc.dir || 'DOWN').toUpperCase();
      addEntity({
        id: String(npc.id), type: 'NPC', charId: npc.charId || 'npc_villager',
        dir: DIR_VEC[dir] ? dir : 'DOWN', name: npc.name || 'Warga',
        fallbackText: npc.fallbackText || npc.text || (npc.opens ? '' : '...'), talk: npc.talk || SAFE_NPC_TALK[npc.id],
        opens: npc.opens || null,
        reqFlag: npc.reqFlag || null, hideFlag: npc.hideFlag || null,
        bark: (Array.isArray(npc.bark) ? npc.bark : []).filter(function (t) { return typeof t === 'string' && t; }),
        roam: clamp(Math.floor(Number(npc.roam)) || 0, 0, 3),
        label: 'Bicara: ' + (npc.name || 'Warga'), solid: true
      }, npc.col, npc.row);
    });
    (Array.isArray(src.objects) ? src.objects : []).forEach(function (o) {
      const type = o && (o.type || o.kind); // "kind" = nama lain isian "type"
      if (!o || !o.id || !type) return;
      const obj = Object.assign({}, o, { id: String(o.id), type: String(type), solid: o.solid !== false });
      delete obj.kind;
      delete obj.col;
      delete obj.row;
      // "tier" di data objek = tingkat musuh (MINI_BOSS/ELITE); di mesin bertingkat obj.tier = tingkat tanah.
      if (typeof o.tier === 'string') obj.enemyTier = o.tier.toUpperCase();
      if (obj.type === 'FACILITY' && obj.serviceId && !prepareService(tm, obj)) return;
      if (obj.type === 'WARP' && !obj.warpFloor) obj.warpFloor = tm.floor;
      if (obj.type === 'CHEST') {
        obj.opened = false;
        obj.locked = Boolean(o.locked);
        obj.label = o.label || 'Buka Peti';
      } else if (obj.type === 'TEST_BOSS') {
        obj.label = o.label || 'Periksa ' + (o.name || 'Mini Bos');
      } else if (!obj.label && isMdGate(obj)) {
        const D = global.AeternaData;
        const md = D && D.MINI_DUNGEONS && D.MINI_DUNGEONS[obj.mdId];
        obj.label = 'Masuk ' + ((md && md.name) || 'Mini Dungeon');
      } else if (!obj.label) {
        obj.label = (obj.mark !== false && TIERED_OBJECT_LABELS[obj.type]) || 'Periksa';
      }
      // Prasasti ber-prop tinggi (pohon, gapura): berkas _top-nya digambar seperti milik prop peta.
      const insDef = obj.type === 'INSCRIPTION' && PROP_DEFS[obj.prop];
      if (insDef && insDef.top) { obj.top = insDef.top; obj.split = insDef.split || 0; obj.topAlpha = 1; obj.def = insDef; }
      if (obj.type === 'TRAP') obj.solid = false; // jebakan diinjak, tidak pernah menghalangi
      if (obj.type === 'MONSTER' && !prepareMonster(tm, obj)) return;
      addEntity(obj, o.col, o.row);
    });

    // Peti jebakan: balon pendek di atas petinya (bark milik TRAP: teks atau daftar teks).
    tm.objects.forEach(function (t) {
      if (t.type !== 'TRAP' || !t.chestId) return;
      const chest = isChestTrap(t) && tm.objects.find(function (o) { return o.type === 'CHEST' && o.id === t.chestId; });
      const lines = [].concat(t.bark || []).filter(function (x) { return typeof x === 'string' && x; });
      delete t.bark;
      if (chest) chest.bark = lines.length ? lines : [CHEST_TRAP_BARK];
      else warnMap(tm, t.id + ': chestId butuh mode WAVE dan CHEST ber-id itu di peta yang sama.');
    });

    // Orang yang sama di beberapa suasana (ID sama): tiap entri tahu entri sesudahnya (isEntryShown).
    const byId = {};
    tm.objects.forEach(function (o) {
      (byId[o.id] || []).forEach(function (p) { (p._later = p._later || []).push(o); });
      (byId[o.id] = byId[o.id] || []).push(o);
    });

    // Uji keterjangkauan memakai sel solid tanpa penghalang yang bisa hilang (pintu, penghadang, bos). Kota dan desa:
    // per suasana, hanya yang tampil menurut flag sekarang.
    tm.block.set(tm.staticBlock);
    tm.objects.forEach(function (o) {
      if (!o.solid || TIERED_GATE_TYPES.indexOf(o.type) !== -1 || !countsForReach(tm, o)) return;
      forFootCells(tm, o, function (i) { tm.block[i] = 1; });
    });

    // Titik muncul { c, r, dir }. default wajib; tidak sah = sel pertama yang bisa dilewati.
    const rawSpawns = src.spawns && typeof src.spawns === 'object' ? src.spawns : {};
    Object.keys(rawSpawns).forEach(function (name) {
      const s = rawSpawns[name];
      const c = Math.floor(Number(s && s.col));
      const r = Math.floor(Number(s && s.row));
      const dir = String((s && s.dir) || 'UP').toUpperCase();
      if (tPassable(tm, tIdx(tm, c, r))) tm.spawns[name] = { c: c, r: r, dir: DIR_VEC[dir] ? dir : 'UP' };
    });
    if (!tm.spawns.default) {
      for (let i = 0; i < n; i++) {
        if (tPassable(tm, i)) { tm.spawns.default = { c: i % w, r: Math.floor(i / w), dir: 'UP' }; break; }
      }
      warnMap(tm, 'spawns.default tidak sah, memakai sel pertama yang bisa dilewati.');
    }
    if (!tm.spawns.default) tm.spawns.default = { c: 0, r: 0, dir: 'UP' };

    tm.actors = tm.objects.filter(function (o) { return o.type === 'MONSTER' || o.roam || (o.bark && o.bark.length); });
    tm.actors.forEach(function (o) { initActor(o); });

    tm.reach = checkTieredReachability(tm);
    if (!tm.reach.ok) warnMap(tm, 'uji keterjangkauan gagal: ' + JSON.stringify(tm.reach.summary));
    rebuildTieredBlock(tm);
    return tm;
  }

  // Penghalang yang bisa hilang/terbuka: tidak dihitung menutup jalan pada uji keterjangkauan.
  const TIERED_GATE_TYPES = ['DOOR', 'BLOCKER', 'BOSS'];
  const TIERED_OBJECT_LABELS = {
    DOOR: 'Periksa Pintu', SWITCH: 'Tarik Tuas', SAFE_SPOT: 'Istirahat (Safe Spot)', BLOCKER: 'Periksa',
    BOSS: 'Hadapi', STAIRS_NEXT: 'Naik Tangga', PORTAL_EXIT: 'Keluar', DUNGEON_GATE: 'Gerbang Dungeon',
    INSCRIPTION: 'Baca Prasasti', STAIRS_DOWN: 'Turun Tangga', VILLAGE_GATE: 'Masuk Desa', VILLAGE_EXIT: 'Keluar Desa',
    TOWN_GATE: 'Keluar Kota', MATERIAL: 'Ambil', CAMP: 'Pos Istirahat', MONSTER: 'Hadapi',
    WARP: 'Sentuh Kristal Warp', ROOM_DOOR: 'Masuk'
  };

  // ---------- Tapak objek ----------
  function forFootCells(tm, o, fn) {
    for (let r = o.r - (o.fh || 1) + 1; r <= o.r; r++) {
      for (let c = o.fw > 1 ? o.fc : o.c, k = 0; k < (o.fw || 1); k++) {
        const i = tIdx(tm, c + k, r);
        if (i >= 0) fn(i, c + k, r);
      }
    }
  }

  function coversCell(o, c, r) {
    const left = o.fw > 1 ? o.fc : o.c;
    return c >= left && c < left + (o.fw || 1) && r <= o.r && r > o.r - (o.fh || 1);
  }

  // Sel yang menempel pada tapak objek dan setingkat dengannya: dari sini objek bisa dipakai.
  function forTouchCells(tm, o, fn) {
    const tier = tm.height[tIdx(tm, o.c, o.r)];
    forFootCells(tm, o, function (i, c, r) {
      STEPS4.forEach(function (d) {
        const j = tIdx(tm, c + d[0], r + d[1]);
        if (j >= 0 && !coversCell(o, c + d[0], r + d[1]) && tm.height[j] === tier) fn(j);
      });
    });
  }

  // Arah dari sel (c, r) ke objek yang menempel, atau null. first = arah yang diutamakan.
  function dirToObject(o, c, r, first) {
    return [first, 'UP', 'DOWN', 'LEFT', 'RIGHT'].find(function (d) {
      return d && coversCell(o, c + DIR_VEC[d][0], r + DIR_VEC[d][1]);
    }) || null;
  }

  function countsForReach(tm, o) {
    return !isSafeMapType(tm.mapType) || isEntryShown(o);
  }

  const KEEP_CLEAR_TYPES = ['FACILITY', 'WARP', 'ROOM_DOOR', 'TOWN_GATE', 'VILLAGE_EXIT'];

  // Sel solid = prop + NPC/objek yang tampil dan solid saat ini (B1: objek tak tampil tidak solid).
  function rebuildTieredBlock(tm) {
    if (!tm || !tm.staticBlock) return;
    const before = tm.block.slice();
    tm.block.set(tm.staticBlock);
    for (let i = 0; i < tm.noGo.length; i++) tm.noGo[i] = tm.stairBottom[i] || tm.stairTop[i];
    for (let k = 0; k < tm.objects.length; k++) {
      const o = tm.objects[k];
      const i = tIdx(tm, o.c, o.r);
      if (i < 0 || o.type === 'MONSTER') continue; // monster tidak menghalangi: disentuh = tempur
      const solid = isObjectSolidNow(o);
      if ((o._visible !== false || isMdGate(o)) && !(o.type === 'DOOR' && o.isOpen)) forFootCells(tm, o, function (j) { tm.noGo[j] = 1; });
      if (solid) forFootCells(tm, o, function (j) { tm.block[j] = 1; });
      // Kota dan desa: orang yang berjalan tidak berhenti di depan pintu, layanan, warp, atau gerbang.
      if (o._visible !== false && isSafeMapType(tm.mapType) && KEEP_CLEAR_TYPES.indexOf(o.type) !== -1) {
        forTouchCells(tm, o, function (j) { tm.noGo[j] = 1; });
      }
    }
    tm.blockRev++;
    // Minimap menggambar sel solid: gambar ulang hanya bila ada yang berubah.
    if (before.some(function (v, i) { return v !== tm.block[i]; })) tm.minimapDirty = true;
  }

  // ---------- Uji keterjangkauan ----------
  function tieredFlood(tm, sc, sr) {
    const n = tm.w * tm.h;
    const seen = new Uint8Array(n);
    const queue = new Int32Array(n);
    const start = tIdx(tm, sc, sr);
    if (start < 0) return seen;
    let head = 0, tail = 0;
    seen[start] = 1;
    queue[tail++] = start;
    while (head < tail) {
      const cur = queue[head++];
      const c = cur % tm.w;
      const r = (cur - c) / tm.w;
      for (let d = 0; d < 4; d++) {
        const nc = c + (d === 2 ? -1 : d === 3 ? 1 : 0);
        const nr = r + (d === 0 ? -1 : d === 1 ? 1 : 0);
        const ni = tIdx(tm, nc, nr);
        if (ni < 0 || seen[ni] || !tCanStep(tm, c, r, nc, nr)) continue;
        seen[ni] = 1;
        queue[tail++] = ni;
      }
    }
    return seen;
  }

  // Semua sel yang bisa dilewati terhubung ke spawns.default; semua tangga dan objek bisa dicapai
  // (objek solid: ada sel tetangga setingkat yang tercapai).
  function checkTieredReachability(tm) {
    const sp = tm.spawns.default;
    const seen = tieredFlood(tm, sp.c, sp.r);
    let passable = 0, reached = 0;
    const unreachable = [];
    for (let i = 0; i < seen.length; i++) {
      if (!tPassable(tm, i)) continue;
      passable++;
      if (seen[i]) reached++;
      else if (unreachable.length < 20) unreachable.push({ c: i % tm.w, r: Math.floor(i / tm.w) });
    }
    const stairsBad = tm.stairs.filter(function (s) {
      return !seen[tIdx(tm, s.c, s.r)] || !seen[tIdx(tm, s.c, s.r - 1)];
    });
    const objectsBad = tm.objects.filter(function (o) {
      if (isChestTrap(o)) return false; // tidak diinjak: selnya bebas, boleh sama dengan petinya
      if (!countsForReach(tm, o)) return false;
      if (!o.solid) return !seen[tIdx(tm, o.c, o.r)];
      let touched = false;
      forTouchCells(tm, o, function (j) { if (seen[j]) touched = true; });
      return !touched;
    }).map(function (o) { return o.id; });
    const ok = passable > 0 && reached === passable && stairsBad.length === 0 && objectsBad.length === 0;
    return {
      ok: ok, passable: passable, reached: reached, unreachable: unreachable,
      stairsBad: stairsBad, objectsBad: objectsBad,
      summary: { passable: passable, reached: reached, stairsBad: stairsBad.length, objectsBad: objectsBad }
    };
  }

  // ---------- Generator peta uji test_big (64x64, seed tetap) ----------
  let testBigSource = null;
  function getTestBigSource() {
    if (!testBigSource) testBigSource = generateTestBig();
    return testBigSource;
  }

  function generateTestBig() {
    const W = 64, H = 64;
    const rng = createRNG(hashString('test_big:pe6a:v1'));
    function ri(a, b) { return a + Math.floor(rng() * (b - a + 1)); }
    const tiles = [], hts = [];
    for (let r = 0; r < H; r++) { tiles.push(new Array(W).fill('g')); hts.push(new Array(W).fill(0)); }
    for (let c = 0; c < W; c++) tiles[0][c] = '.'; // tepi langit utara

    const spawn = { col: 32, row: 60, dir: 'UP' };
    const boss = { col: 32, row: 39 };
    const reserved = [{ x0: 27, y0: 55, x1: 37, y1: 62 }, { x0: 27, y0: 35, x1: 37, y1: 44 }];
    function overlaps(a, b, gap) {
      return !(a.x1 + gap < b.x0 || b.x1 + gap < a.x0 || a.y1 + gap < b.y0 || b.y1 + gap < a.y0);
    }

    // Dataran tinggi tingkat 1 (dipisah min. 3 sel tanah), sebagian berisi tingkat 2. Tiap dataran satu tangga.
    const plateaus = [];
    const stairs = [];
    for (let tries = 0; tries < 500 && plateaus.length < 14; tries++) {
      const pw = ri(6, 12), ph = ri(5, 9);
      const x0 = ri(2, W - 3 - pw), y0 = ri(3, H - 10 - ph);
      const p = { x0: x0, y0: y0, x1: x0 + pw - 1, y1: y0 + ph - 1 };
      if (plateaus.some(function (q) { return overlaps(p, q, 3); })) continue;
      if (reserved.some(function (q) { return overlaps(p, q, 2); })) continue;
      plateaus.push(p);
    }
    plateaus.forEach(function (p) {
      for (let r = p.y0; r <= p.y1; r++) {
        for (let c = p.x0; c <= p.x1; c++) { hts[r][c] = 1; tiles[r][c] = rng() < 0.12 ? 'd' : 'g'; }
      }
      const sx = ri(p.x0 + 1, p.x1 - 1);
      stairs.push({ col: sx, row: p.y1 + 1 });
      p.stair = { c: sx, r: p.y1 + 1 };
      const pw = p.x1 - p.x0 + 1, ph = p.y1 - p.y0 + 1;
      if (pw >= 8 && ph >= 7 && rng() < 0.75) {
        const iw = ri(3, pw - 4), ih = ri(2, ph - 5);
        const ix0 = ri(p.x0 + 2, p.x1 - 1 - iw), iy0 = p.y0 + 2;
        const ix1 = ix0 + iw - 1, iy1 = iy0 + ih - 1;
        for (let r = iy0; r <= iy1; r++) {
          for (let c = ix0; c <= ix1; c++) { hts[r][c] = 2; tiles[r][c] = 'g'; }
        }
        const isx = ri(ix0, ix1);
        stairs.push({ col: isx, row: iy1 + 1 });
        tiles[iy1 + 1][isx] = 'd';
      }
    });

    // Jalan setapak dari titik awal ke kaki tiap tangga dataran (hiasan; hanya di tanah tingkat 0).
    function paint(c, r, ch) { if (hts[r][c] === 0 && tiles[r][c] !== '.') tiles[r][c] = ch; }
    plateaus.forEach(function (p) {
      let c = spawn.col, r = spawn.row;
      while (r !== p.stair.r) { paint(c, r, 'p'); r += r > p.stair.r ? -1 : 1; }
      while (c !== p.stair.c) { paint(c, r, 'p'); c += c > p.stair.c ? -1 : 1; }
      paint(c, r, 'p');
    });
    for (let r = 57; r <= 62; r++) for (let c = 29; c <= 35; c++) paint(c, r, 'c');
    for (let r = 36; r <= 43; r++) for (let c = 29; c <= 35; c++) paint(c, r, 'd');

    // Status sel untuk uji keterjangkauan bertahap (penempatan yang memutus jalur dibatalkan).
    const blocked = new Uint8Array(W * H);
    const stairCells = new Uint8Array(W * H);
    const stairBottomSet = new Uint8Array(W * H);
    stairs.forEach(function (s) {
      stairBottomSet[s.row * W + s.col] = 1;
      for (let dr = -2; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = s.row + dr, cc = s.col + dc;
          if (rr >= 0 && rr < H && cc >= 0 && cc < W) stairCells[rr * W + cc] = 1;
        }
      }
    });
    function passable(i) { return tiles[Math.floor(i / W)][i % W] !== '.' && !blocked[i]; }
    function canStep(c, r, nc, nr) {
      if (nc < 0 || nr < 0 || nc >= W || nr >= H) return false;
      const i1 = nr * W + nc;
      if (!passable(i1)) return false;
      const h0 = hts[r][c], h1 = hts[nr][nc];
      if (h0 === h1) return true;
      if (nc !== c) return false;
      if (nr === r - 1 && stairBottomSet[r * W + c] && h1 === h0 + 1) return true;
      if (nr === r + 1 && stairBottomSet[nr * W + nc] && h0 === h1 + 1) return true;
      return false;
    }
    function connected() {
      const seen = new Uint8Array(W * H);
      const q = new Int32Array(W * H);
      let head = 0, tail = 0, count = 0;
      const s = spawn.row * W + spawn.col;
      if (!passable(s)) return false;
      seen[s] = 1; q[tail++] = s;
      while (head < tail) {
        const cur = q[head++];
        count++;
        const c = cur % W, r = (cur - c) / W;
        const nbs = [[c, r - 1], [c, r + 1], [c - 1, r], [c + 1, r]];
        for (let k = 0; k < 4; k++) {
          const nc = nbs[k][0], nr = nbs[k][1];
          if (nc < 0 || nr < 0 || nc >= W || nr >= H) continue;
          const ni = nr * W + nc;
          if (seen[ni] || !canStep(c, r, nc, nr)) continue;
          seen[ni] = 1; q[tail++] = ni;
        }
      }
      let total = 0;
      for (let i = 0; i < W * H; i++) if (passable(i)) total++;
      return count === total;
    }
    function freeCell(c, r, tier) {
      if (c < 1 || r < 1 || c >= W - 1 || r >= H - 1) return false;
      const i = r * W + c;
      if (tiles[r][c] === '.' || blocked[i] || stairCells[i]) return false;
      if (tier !== undefined && hts[r][c] !== tier) return false;
      if (r === spawn.row && c === spawn.col) return false;
      return true;
    }
    function hasOpenNeighbor(c, r) {
      const nbs = [[c, r - 1], [c, r + 1], [c - 1, r], [c + 1, r]];
      return nbs.some(function (p) {
        const nc = p[0], nr = p[1];
        return nc >= 0 && nr >= 0 && nc < W && nr < H && passable(nr * W + nc) && hts[nr][nc] === hts[r][c];
      });
    }
    // Tempatkan penghalang di sel-sel; batalkan bila peta jadi tidak terhubung.
    function tryBlock(cells, needNeighbor) {
      for (let k = 0; k < cells.length; k++) blocked[cells[k][1] * W + cells[k][0]] = 1;
      let ok = connected();
      if (ok && needNeighbor) ok = hasOpenNeighbor(cells[0][0], cells[0][1]);
      if (!ok) for (let k = 0; k < cells.length; k++) blocked[cells[k][1] * W + cells[k][0]] = 0;
      return ok;
    }

    const props = [], objects = [], npcs = [];
    // Mini bos uji di lokasi tetap (objek solid).
    if (tryBlock([[boss.col, boss.row]], true)) {
      objects.push({
        id: 'test_big_miniboss', type: 'TEST_BOSS', col: boss.col, row: boss.row,
        monster: 'mon_z1_raider_chief', name: 'Kepala Penjarah (uji)'
      });
    }

    // Celah langit 2x2 di tanah.
    for (let tries = 0, made = 0; tries < 200 && made < 6; tries++) {
      const x0 = ri(3, W - 5), y0 = ri(3, H - 12);
      const v = { x0: x0, y0: y0, x1: x0 + 1, y1: y0 + 1 };
      if (plateaus.some(function (q) { return overlaps(v, q, 2); })) continue;
      if (reserved.some(function (q) { return overlaps(v, q, 2); })) continue;
      let clear = true;
      for (let r = y0 - 1; r <= y0 + 2 && clear; r++) {
        for (let c = x0 - 1; c <= x0 + 2; c++) if (stairCells[r * W + c] || tiles[r][c] === '.') clear = false;
      }
      if (!clear) continue;
      const saved = [];
      for (let r = y0; r <= y0 + 1; r++) for (let c = x0; c <= x0 + 1; c++) { saved.push([c, r, tiles[r][c]]); tiles[r][c] = '.'; }
      if (connected()) made++;
      else saved.forEach(function (s) { tiles[s[1]][s[0]] = s[2]; });
    }

    function placeProp(name, count, opts) {
      const o = opts || {};
      const fw = o.fw || 1, fh = o.fh || 1;
      let placed = 0;
      for (let tries = 0; tries < count * 12 && placed < count; tries++) {
        const c = ri(1, W - 1 - fw), r = ri(2, H - 1 - fh);
        const tier = hts[r + fh - 1][c];
        if (o.tier !== undefined && tier !== o.tier) continue;
        const cells = [];
        let ok = true;
        for (let rr = r; rr < r + fh && ok; rr++) {
          for (let cc = c; cc < c + fw; cc++) {
            if (!freeCell(cc, rr, tier)) { ok = false; break; }
            cells.push([cc, rr]);
          }
        }
        if (!ok) continue;
        if (reserved.some(function (q) { return overlaps({ x0: c, y0: r, x1: c + fw - 1, y1: r + fh - 1 }, q, 0); })) continue;
        if (!tryBlock(cells, false)) continue;
        const entry = { prop: name, col: c, row: r };
        if (fw > 1 || fh > 1) entry.foot = { w: fw, h: fh };
        props.push(entry);
        placed++;
        if (o.cobble) {
          for (let cc = c - 1; cc <= c + fw; cc++) {
            const rr = r + fh;
            if (rr < H && cc >= 0 && cc < W && hts[rr][cc] === 0 && tiles[rr][cc] !== '.') tiles[rr][cc] = 'c';
          }
        }
      }
    }
    placeProp('z1_house_a', 8, { fw: 3, fh: 2, tier: 0, cobble: true });
    placeProp('z1_tree_a', 150);
    placeProp('torch', 18);
    placeProp('z1_bush', 50);
    placeProp('z1_rock_s', 40);
    placeProp('z1_stairs_next', 1, { fw: 2, fh: 1, tier: 0 });

    // Peti dan NPC: solid, harus punya tetangga setingkat yang tercapai.
    for (let tries = 0, made = 0; tries < 400 && made < 10; tries++) {
      const c = ri(2, W - 3), r = ri(2, H - 3);
      if (!freeCell(c, r)) continue;
      if (!tryBlock([[c, r]], true)) continue;
      made++;
      objects.push({ id: 'chest_test_big_' + made, type: 'CHEST', col: c, row: r, rarity: made % 3 === 0 ? 'RARE' : 'COMMON' });
    }
    for (let tries = 0, made = 0; tries < 200 && made < 3; tries++) {
      const c = ri(2, W - 3), r = ri(2, H - 3);
      if (!freeCell(c, r, 0)) continue;
      if (!tryBlock([[c, r]], true)) continue;
      made++;
      npcs.push({
        id: 'npc_test_big_' + made, col: c, row: r, charId: made === 2 ? 'npc_guard' : 'npc_villager',
        dir: 'DOWN', name: 'Warga Uji ' + made, fallbackText: 'Peta ini dibuat generator berseed.'
      });
    }

    return {
      id: 'test_big', mapType: 'FLOOR', zone: 1, floor: 1, name: 'Peta Uji Besar 64x64',
      w: W, h: H, danger: false, legend: 'z1',
      tiles: tiles.map(function (row) { return row.join(''); }),
      heights: hts.map(function (row) { return row.join(''); }),
      stairs: stairs, props: props, npcs: npcs, objects: objects,
      spawns: { default: spawn },
      arenaId: 'arena_z1_field', bgm: 'explore',
      backdrop: { sky: 'z1_sky', far: 'z1_far', fg: ['z1_fg_branch_l'] },
      light: 'DAY'
    };
  }

  // ---------- Stress Test Peta: test_96, test_128, test_160 (generator, seed tetap) ----------
  // Kepadatan disamakan dengan floor_2: tiap angka di STRESS_PER_64 = jumlah per 64x64 sel, dikali luas.
  // Bentuk: kisi petak 16x16, satu ruangan per petak, lorong selebar 3 sel, sisanya tebing 'D' satu tingkat lebih tinggi.
  const STRESS_MAPS = {
    test_96: { side: 96, monsters: 22, npcs: 9 },
    test_128: { side: 128, monsters: 40, npcs: 16 },
    test_160: { side: 160, monsters: 62, npcs: 25 }
  };
  const STRESS_PER_64 = {
    stairs: 10, chests: 3, glints: 6, inscriptions: 3,
    wallProps: [['z1_rock_l', 11], ['z1_tree_b', 70], ['z1_bush', 191], ['z1_rock_s', 349]],
    floorProps: [['z1_tree_b', 16], ['z1_fence', 6], ['torch', 3], ['lamp_post', 2], ['z1_crate', 1], ['z1_rock_s', 53], ['z1_bush', 46]]
  };
  const stressSources = {};
  const stress = {
    calm: false,         // TES "monster tidak memicu tempur"
    t0: 0, genMs: 0, loadMs: null, // lama memuat: dari Roaming.start sampai bingkai pertama selesai digambar
    fx: '', warm: 0, frames: 0, time: 0, winFrames: 0, winTime: 0, now: 0, min: 0
  };

  function isStressMapId(id) {
    return Object.prototype.hasOwnProperty.call(STRESS_MAPS, String(id || ''));
  }

  function getStressSource(mapId) {
    if (!stressSources[mapId]) {
      const t = nowMs();
      stressSources[mapId] = generateStressMap(mapId, STRESS_MAPS[mapId]);
      stress.genMs += nowMs() - t; // peta cerita berupa data jadi: waktu generator tidak dihitung sebagai muat
    }
    return stressSources[mapId];
  }

  function generateStressMap(mapId, cfg) {
    const N = cfg.side, CELL = 16, B = N / CELL, area = (N * N) / 4096;
    const rng = createRNG(hashString(mapId + ':stres:v1'));
    function ri(a, b) { return a + Math.floor(rng() * (b - a + 1)); }
    function quota(n) { return Math.round(n * area); }
    const n = N * N;
    const floor = new Uint8Array(n), level = new Uint8Array(n), stairZone = new Uint8Array(n), used = new Uint8Array(n);
    const tile = new Array(n).fill('d');
    const at = function (c, r) { return r * N + c; };
    function carve(c, r, lv) { const i = at(c, r); if (!floor[i]) { floor[i] = 1; level[i] = lv; } }

    // Ruangan. Tiap kolom petak: tingkat 1 di utara, tingkat 0 di selatan (batasnya berbeda per kolom).
    const upper = [];
    for (let j = 0; j < B; j++) upper.push(ri(Math.floor(B / 4), Math.floor(B * 0.4)));
    const rooms = [];
    for (let i = 0; i < B; i++) {
      rooms.push([]);
      for (let j = 0; j < B; j++) {
        const w = ri(11, 13), h = ri(10, 12);
        const x0 = j * CELL + ri(1, 15 - w), y0 = i * CELL + (i ? ri(1, 15 - h) : 3);
        const R = { x0: x0, y0: y0, x1: x0 + w - 1, y1: y0 + h - 1, cx: x0 + (w >> 1), cy: y0 + (h >> 1), lv: i < upper[j] ? 1 : 0 };
        rooms[i].push(R);
        for (let r = R.y0; r <= R.y1; r++) {
          for (let c = R.x0; c <= R.x1; c++) {
            const ex = c === R.x0 || c === R.x1, ey = r === R.y0 || r === R.y1;
            if ((ex && ey) || ((ex || ey) && rng() < 0.4)) continue; // tepi tidak rata
            carve(c, r, R.lv);
          }
        }
      }
    }
    // Lorong. Tegak: selalu ada; beda tingkat = tangga. Mendatar: hanya ruangan setingkat.
    const stairs = [], trails = [];
    function addStairs(c, r, wide) {
      for (let k = 0; k < wide; k++) stairs.push({ col: c + k, row: r });
      for (let rr = r - 2; rr <= r + 1; rr++) for (let cc = c - 1; cc <= c + wide; cc++) stairZone[at(cc, rr)] = 1;
    }
    for (let i = 0; i < B; i++) {
      for (let j = 0; j < B; j++) {
        const R = rooms[i][j], S = rooms[i + 1] && rooms[i + 1][j], E = rooms[i][j + 1];
        if (S) {
          const c = ri(Math.max(R.x0, S.x0) + 1, Math.min(R.x1, S.x1) - 3);
          for (let r = R.cy; r <= S.cy; r++) for (let k = 0; k < 3; k++) carve(c + k, r, r < S.y0 ? R.lv : S.lv);
          if (R.lv !== S.lv) addStairs(c, S.y0, 2);
          for (let r = R.cy; r <= S.cy; r++) trails.push([c, r], [c + 1, r]);
          for (let x = Math.min(c, R.cx); x <= Math.max(c, R.cx); x++) trails.push([x, R.cy]);
          for (let x = Math.min(c, S.cx); x <= Math.max(c, S.cx); x++) trails.push([x, S.cy]);
        }
        if (E && E.lv === R.lv && (i === 0 || i === B - 1 || rng() < 0.5)) {
          const r = ri(Math.max(R.y0, E.y0) + 1, Math.min(R.y1, E.y1) - 3);
          for (let c = R.cx; c <= E.cx; c++) for (let k = 0; k < 3; k++) carve(c, r + k, R.lv);
          if (rng() < 0.3) for (let c = R.cx; c <= E.cx; c++) trails.push([c, r + 1]);
        }
      }
    }
    const start = rooms[B - 1][B >> 1];
    const spawn = { col: start.cx, row: start.cy, dir: 'UP' };
    const nearSpawn = function (c, r, d) { return Math.hypot(c - spawn.col, r - spawn.row) < d; };

    trails.forEach(function (p) { const i = at(p[0], p[1]); if (floor[i]) tile[i] = 'p'; });
    function patch(ch, count, share) {
      for (let made = 0, tries = 0; made < count && tries < count * 60; tries++) {
        const c = ri(2, N - 3), r = ri(3, N - 3), rad = 1.2 + rng() * 1.4;
        if (!floor[at(c, r)] || tile[at(c, r)] !== 'd') continue;
        for (let rr = Math.floor(r - rad); rr <= r + rad; rr++) {
          for (let cc = Math.floor(c - rad); cc <= c + rad; cc++) {
            const i = rr > 0 && cc > 0 && rr < N && cc < N ? at(cc, rr) : -1;
            if (i < 0 || !floor[i] || Math.hypot(cc - c, rr - r) > rad || (tile[i] === 'p' && !share)) continue;
            tile[i] = ch;
            if (++made >= count) return;
          }
        }
      }
    }
    patch('b', quota(148), false);
    patch('c', quota(24), true);

    // Dataran kecil di dalam ruangan (satu tingkat lebih tinggi, tangga di selatan) sampai jumlah tangga terpenuhi.
    const wantStairs = quota(STRESS_PER_64.stairs);
    for (let tries = 0; tries < 20000 && stairs.length < wantStairs; tries++) {
      const pw = ri(4, 6), ph = ri(3, 4), c = ri(2, N - 9), r = ri(4, N - 8);
      const lv = level[at(c, r)];
      let ok = !nearSpawn(c + 2, r + 2, 9);
      // Seluruh tapak dan sekelilingnya harus lantai setingkat: jalan memutar selalu ada.
      for (let rr = r - 1; rr <= r + ph + 1 && ok; rr++) {
        for (let cc = c - 1; cc <= c + pw; cc++) {
          const i = at(cc, rr);
          if (!floor[i] || level[i] !== lv || stairZone[i]) { ok = false; break; }
        }
      }
      if (!ok) continue;
      for (let rr = r; rr < r + ph; rr++) for (let cc = c; cc < c + pw; cc++) { level[at(cc, rr)] = lv + 1; tile[at(cc, rr)] = 'd'; }
      const wide = Math.min(2, wantStairs - stairs.length);
      addStairs(ri(c, c + pw - wide), r + ph, wide);
    }

    // Tebing: satu tingkat di atas lantai terdekat.
    const high = new Uint8Array(n), seen = new Uint8Array(n), queue = [];
    for (let i = 0; i < n; i++) if (floor[i]) { seen[i] = 1; high[i] = level[i]; queue.push(i); }
    for (let head = 0; head < queue.length; head++) {
      const i = queue[head], c = i % N, r = (i - c) / N;
      const up = floor[i] ? Math.min(MAX_TIER, level[i] + 1) : high[i];
      [c > 0 ? i - 1 : -1, c < N - 1 ? i + 1 : -1, r > 0 ? i - N : -1, r < N - 1 ? i + N : -1].forEach(function (k) {
        if (k < 0 || seen[k]) return;
        seen[k] = 1;
        high[k] = up;
        queue.push(k);
      });
    }

    // Sel lantai c,r boleh ditutup? Lantai setingkat di sekelilingnya harus tetap tersambung satu sama lain.
    const RING = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
    function canClose(c, r) {
      const i = at(c, r);
      if (!floor[i] || used[i] || stairZone[i] || nearSpawn(c, r, 3)) return false;
      const open = RING.map(function (d) {
        const k = at(c + d[0], r + d[1]);
        return floor[k] === 1 && level[k] === level[i] && used[k] !== 2;
      });
      let cuts = 0, sides = 0;
      for (let k = 0; k < 8; k++) {
        if (k % 2 === 0) continue;
        if (!open[k]) continue;
        sides++;
        // Sisi berikutnya tersambung lewat sudut di antaranya?
        if (!(open[(k + 1) % 8] && open[(k + 2) % 8])) cuts++;
      }
      return sides > 0 && cuts <= 1;
    }
    // used: 1 = ada isinya tetapi bisa dilewati, 2 = tertutup benda solid.
    function pickFloor(test) {
      for (let tries = 0; tries < 4000; tries++) {
        const c = ri(2, N - 3), r = ri(3, N - 3);
        if (test(c, r)) return { col: c, row: r };
      }
      return null;
    }
    const objects = [], npcs = [], props = [];
    function put(list, count, solid, minGap, make) {
      const mine = [];
      for (let k = 1; k <= count; k++) {
        const p = pickFloor(function (c, r) {
          if (nearSpawn(c, r, 8) || mine.some(function (q) { return Math.hypot(q.col - c, q.row - r) < minGap; })) return false;
          return solid ? canClose(c, r) : Boolean(floor[at(c, r)]) && !used[at(c, r)] && !stairZone[at(c, r)];
        });
        if (!p) continue;
        mine.push(p);
        used[at(p.col, p.row)] = solid ? 2 : 1;
        list.push(Object.assign({ id: mapId + '_' }, p, make(k)));
      }
    }
    const TEAMS = [['wolf', 'wolf'], ['raider', 'raider'], ['slime', 'slime'], ['wolf', 'wolf', 'slime'], ['raider', 'raider', 'wolf']];
    put(objects, cfg.monsters, false, 6, function (k) {
      const elite = k % 5 === 0; // floor_2: 2 dari 10 kawanan ber-ELITE
      const team = elite ? TEAMS[k % 2] : TEAMS[k % TEAMS.length];
      return {
        id: mapId + '_mon_' + k, type: 'MONSTER',
        enemies: team.map(function (s, e) { return Object.assign({ speciesId: 'mon_z1_' + s }, elite && e === 0 ? { tier: 'ELITE' } : {}); })
      };
    });
    put(npcs, cfg.npcs, true, 8, function (k) {
      return {
        id: mapId + '_npc_' + k, charId: ['npc_villager', 'npc_guard', 'npc_player'][k % 3], dir: 'DOWN',
        name: 'Orang Uji ' + k, roam: 1 + (k % 2), bark: ['Orang uji nomor ' + k + '.'], talk: ['Peta ini hanya untuk uji beban.']
      };
    });
    put(objects, 1, true, 0, function () { return { id: mapId + '_stairs', type: 'STAIRS_NEXT' }; });
    put(objects, 1, true, 0, function () { return { id: mapId + '_down', type: 'STAIRS_DOWN' }; });
    put(objects, quota(STRESS_PER_64.chests), true, 8, function (k) { return { id: mapId + '_chest_' + k, type: 'CHEST', loot: { coins: 1 } }; });
    put(objects, quota(STRESS_PER_64.glints), true, 8, function (k) { return { id: mapId + '_glint_' + k, type: 'MATERIAL', loot: { coins: 1 } }; });
    put(objects, quota(STRESS_PER_64.inscriptions), true, 8, function (k) {
      return { id: mapId + '_insc_' + k, type: 'INSCRIPTION', prop: ['z1_fence', 'z1_crate', 'z1_rock_s'][k % 3], lockedText: 'Prasasti uji ' + k + '.' };
    });

    STRESS_PER_64.floorProps.forEach(function (d) {
      for (let k = quota(d[1]); k > 0; k--) {
        const p = pickFloor(canClose);
        if (!p) break;
        used[at(p.col, p.row)] = 2;
        props.push({ prop: d[0], col: p.col, row: p.row });
      }
    });
    STRESS_PER_64.wallProps.forEach(function (d) {
      const wide = d[0] === 'z1_rock_l' ? 2 : 1;
      for (let k = quota(d[1]), tries = 0; k > 0 && tries < n * 4; tries++) {
        const c = ri(0, N - wide), r = ri(1, N - 1), i = at(c, r), j = i + wide - 1;
        if (floor[i] || used[i] || floor[j] || used[j] || high[i] !== high[j]) continue;
        used[i] = used[j] = 2;
        props.push(wide > 1 ? { prop: d[0], col: c, row: r, foot: { w: 2, h: 1 } } : { prop: d[0], col: c, row: r });
        k--;
      }
    });

    const tiles = [], heights = [];
    for (let r = 0; r < N; r++) {
      let t = '', h = '';
      for (let c = 0; c < N; c++) {
        const i = at(c, r);
        t += r === 0 ? '.' : floor[i] ? tile[i] : 'D'; // baris 0 = tepi langit, seperti floor_2
        h += high[i];
      }
      tiles.push(t);
      heights.push(h);
    }
    return {
      id: mapId, mapType: 'FLOOR', zone: 1, floor: 1, name: 'Stress Test ' + N + 'x' + N,
      w: N, h: N, danger: false, legend: 'z1', tiles: tiles, heights: heights,
      stairs: stairs, props: props, npcs: npcs, objects: objects, spawns: { default: spawn },
      arenaId: 'arena_z1_field', bgm: 'explore',
      backdrop: { sky: 'z1_sky', far: 'z1_far', fg: ['z1_fg_branch_l', 'z1_fg_branch_r', 'z1_fg_grass'] },
      light: 'DAY'
    };
  }

  // ---------- Stress Test Peta: hitungan di layar ----------
  const STRESS_WARM = 1;     // detik pertama sesudah muat, ulang, atau kembali dari layar lain tidak dihitung
  const STRESS_WINDOW = 0.5; // FPS sekarang dan terendah = rata-rata tiap jendela setengah detik

  function onStressMap() {
    return state.engine === 'TIERED' && Boolean(tiered.map) && isStressMapId(tiered.map.id);
  }

  // TES "monster tidak memicu tempur": hanya berlaku di test_96/128/160.
  function monstersHarmless() {
    return stress.calm && onStressMap();
  }

  function resetStressCount() {
    stress.warm = STRESS_WARM;
    stress.frames = stress.time = stress.winFrames = stress.winTime = stress.now = stress.min = 0;
    stress.fx = tiered.visualFx;
    drawStressHud();
  }

  // Dipanggil tiap bingkai. resumed = bingkai pertama sesudah jeda (tempur, menu, app di belakang).
  function countStressFrame(realDt, resumed) {
    if (!onStressMap()) return;
    if (stress.fx !== tiered.visualFx) resetStressCount(); // FULL dan LITE tidak dicampur
    if (resumed) {
      stress.warm = STRESS_WARM;
      stress.winFrames = stress.winTime = 0;
      return;
    }
    if (stress.warm > 0) { stress.warm -= realDt; return; }
    stress.frames++;
    stress.time += realDt;
    stress.winFrames++;
    stress.winTime += realDt;
    if (stress.winTime < STRESS_WINDOW) return;
    stress.now = stress.winFrames / stress.winTime;
    stress.min = stress.min ? Math.min(stress.min, stress.now) : stress.now;
    stress.winFrames = stress.winTime = 0;
    drawStressHud();
  }

  function stressStats() {
    return {
      now: stress.now, avg: stress.time ? stress.frames / stress.time : 0, min: stress.min,
      loadMs: stress.loadMs, seconds: stress.time, calm: stress.calm
    };
  }

  function drawStressHud() {
    let el = document.getElementById('roam-stress');
    if (!onStressMap()) {
      if (el) el.hidden = true;
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = 'roam-stress';
      Object.assign(el.style, {
        position: 'absolute', right: '8px', top: '58px', zIndex: '55', padding: '4px 8px', borderRadius: '6px',
        background: 'rgba(0,0,0,0.7)', color: '#86efac', font: '600 12px/1.45 var(--sans)',
        textAlign: 'right', whiteSpace: 'pre', pointerEvents: 'none'
      });
      (document.getElementById('screen-roaming') || document.body).appendChild(el);
    }
    const s = stressStats(), num = function (v) { return v ? v.toFixed(1) : '...'; };
    el.hidden = false;
    el.textContent = 'FPS sekarang ' + num(s.now) + '\nrata-rata ' + num(s.avg) + '\nterendah ' + num(s.min) +
      '\nmuat ' + (s.loadMs === null ? '...' : Math.round(s.loadMs) + ' ms') +
      '\n' + tiered.map.w + 'x' + tiered.map.h + ' ' + tiered.visualFx + '\ntempur ' + (s.calm ? 'MATI' : 'nyala');
  }

  // ---------- Gerak per sel ----------
  function tieredPlayerFoot() {
    const p = tiered.player;
    let c = p.c, r = p.r, t = p.tier;
    if (p.moving) {
      const f = clamp(p.t, 0, 1);
      c = p.fromC + (p.toC - p.fromC) * f;
      r = p.fromR + (p.toR - p.fromR) * f;
      t = p.fromT + (p.toT - p.fromT) * f;
    }
    return {
      x: c * TT + TT / 2,
      y: (r + 1) * TT - t * TL,
      sortRow: p.moving ? Math.max(p.fromR, p.toR) : p.r
    };
  }

  function tieredObjectAt(c, r) {
    const tm = tiered.map;
    if (!tm || r < 0 || r >= tm.h) return null;
    const list = tm.entsByRow[r];
    for (let i = 0; i < list.length; i++) if (list[i].c === c && list[i].r === r && list[i]._visible !== false) return list[i];
    // Yang sedang melangkah ke utara masih digambar di baris asalnya.
    return tm.actors.find(function (o) { return o.c === c && o.r === r && o._visible !== false; }) ||
      tm.wide.find(function (o) { return o._visible !== false && coversCell(o, c, r); }) || null;
  }

  // Jebakan TRAP baru yang masih aktif di sel ini (tampil maupun tersembunyi).
  function tieredTrapAt(c, r) {
    return tiered.map.entsByRow[r].find(function (o) {
      return o.c === c && o.type === 'TRAP' && !o.trapKind && !o.triggered && o._visible !== false;
    }) || null;
  }

  // Jebakan yang butuh konfirmasi: tanya SEBELUM pemain masuk ke selnya. Batal = tetap di sel sekarang,
  // tanpa event. Ya = melangkah, lalu jebakan terpicu seperti biasa saat tiba (OBJECT_USED -> gelombang).
  function askTrapStep(trap, text, dir) {
    const session = state.sessionId;
    holdControl();
    logControl('TRAP_CONFIRM', { objectId: trap.id });
    const answer = function (yes) {
      if (session !== state.sessionId || !state.active) return;
      releaseControl();
      if (yes && !state.paused) tieredTryStep(dir, true);
    };
    const UI = global.UI;
    if (UI && typeof UI.confirm === 'function') UI.confirm(text, answer);
    else answer(false);
  }

  function tieredTryStep(dir, trapConfirmed) {
    const tm = tiered.map;
    const p = tiered.player;
    const v = DIR_VEC[dir];
    if (!v) return false;
    p.dir = dir;
    const nc = p.c + v[0], nr = p.r + v[1];
    if (tCanStep(tm, p.c, p.r, nc, nr)) {
      const mon = monstersHarmless() ? null : monsterAt(tm, nc, nr);
      if (mon) {
        startMonsterBattle(mon);
        return false;
      }
      const trap = trapConfirmed ? null : tieredTrapAt(nc, nr);
      const confirmText = trap ? trapConfirmText(trap) : null;
      if (confirmText) {
        askTrapStep(trap, confirmText, dir);
        return false;
      }
      const ni = tIdx(tm, nc, nr);
      p.moving = true;
      p.fromC = p.c; p.fromR = p.r; p.fromT = p.tier;
      p.toC = nc; p.toR = nr; p.toT = tm.height[ni];
      p.t = 0;
      p.dur = p.toT !== p.fromT ? STAIR_STEP_TIME : STEP_TIME;
      return true;
    }
    // Menabrak mini bos uji: hanya toast (PE-6b mengaktifkannya).
    const o = tieredObjectAt(nc, nr);
    if (o && o.type === 'TEST_BOSS' && state.elapsed - tiered.lastBump > 1.2) {
      tiered.lastBump = state.elapsed;
      uiToast('Uji: belum aktif (PE-6b)', 'info');
    }
    return false;
  }

  function markExploredAround(tm, c, r) {
    const radTiles = Math.max(2, Math.ceil(getLanternRadius() / TT));
    for (let rr = r - radTiles; rr <= r + radTiles; rr++) {
      for (let cc = c - radTiles; cc <= c + radTiles; cc++) {
        const i = tIdx(tm, cc, rr);
        if (i >= 0 && (cc - c) * (cc - c) + (rr - r) * (rr - r) <= radTiles * radTiles && !tm.explored[i]) {
          tm.explored[i] = 1;
          tm.minimapDirty = true;
        }
      }
    }
  }

  function onTieredArrive() {
    const p = tiered.player;
    const tm = tiered.map;
    p.c = p.toC; p.r = p.toR; p.tier = p.toT;
    p.moving = false;
    p.steps++;
    if (p.steps % 2 === 0) playSFX('step');
    if (tm.light === 'DUNGEON') markExploredAround(tm, p.c, p.r);
    exploreAround(p.c, p.r);
    // PE-6b: TRAP diinjak (C6) lalu Danger Gauge (C9). Satu sel = jarak gerak mesin lama (TILE_W / TILE_H).
    const trap = tieredTrapAt(p.c, p.r);
    if (trap) {
      useObject(trap, { stepped: true });
      return true;
    }
    checkHiddenNearby();
    if (!isSafeMapType(tm.mapType)) {
      const dist = p.fromR !== p.r ? TILE_H : TILE_W;
      if (addDanger(dist)) return true;
    }
    return false;
  }

  function heldDir() {
    const d = state.inputDirs;
    if (d.UP) return 'UP';
    if (d.DOWN) return 'DOWN';
    if (d.LEFT) return 'LEFT';
    if (d.RIGHT) return 'RIGHT';
    return null;
  }

  // Jalur BFS dengan aturan langkah bertingkat ke sel tujuan (atau ke sel di sebelah objek, setingkat).
  // Monster dihindari berikut sel di sebelahnya; tanpa jalan seperti itu, hanya selnya.
  function tieredPathTo(goalC, goalR, obj) {
    return tieredPathAvoiding(goalC, goalR, obj, 1) || tieredPathAvoiding(goalC, goalR, obj, 0);
  }

  function tieredPathAvoiding(goalC, goalR, obj, monGap) {
    const tm = tiered.map;
    const n = tm.w * tm.h;
    const goal = new Uint8Array(n);
    // Jebakan yang tampil dihindari, kecuali selnya sendiri yang diketuk.
    const avoid = new Uint8Array(n);
    tm.objects.forEach(function (o) {
      if (isTrapShown(o) && (obj || o.c !== goalC || o.r !== goalR)) avoid[tIdx(tm, o.c, o.r)] = 1;
      if (o.type !== 'MONSTER' || o === obj || o._visible === false || monstersHarmless()) return;
      for (let dr = -monGap; dr <= monGap; dr++) {
        for (let dc = -monGap; dc <= monGap; dc++) {
          const j = Math.abs(dc) + Math.abs(dr) <= monGap ? tIdx(tm, o.c + dc, o.r + dr) : -1;
          if (j >= 0) avoid[j] = 1;
        }
      }
    });
    if (obj) {
      forTouchCells(tm, obj, function (j) { goal[j] = 1; });
    } else {
      const gi = tIdx(tm, goalC, goalR);
      if (gi < 0) return null;
      goal[gi] = 1;
    }
    const at = playerCell(); // sedang melangkah: jalur dari sel tujuan langkahnya
    const start = tIdx(tm, at.c, at.r);
    if (goal[start]) return [];
    const from = new Int32Array(n).fill(-1);
    const q = new Int32Array(n);
    let head = 0, tail = 0, found = -1;
    from[start] = start;
    q[tail++] = start;
    while (head < tail) {
      const cur = q[head++];
      if (goal[cur]) { found = cur; break; }
      const c = cur % tm.w, r = (cur - c) / tm.w;
      const nbs = [[c, r - 1], [c, r + 1], [c - 1, r], [c + 1, r]];
      for (let k = 0; k < 4; k++) {
        const ni = tIdx(tm, nbs[k][0], nbs[k][1]);
        if (ni < 0 || from[ni] !== -1 || avoid[ni] || !tCanStep(tm, c, r, nbs[k][0], nbs[k][1])) continue;
        from[ni] = cur;
        q[tail++] = ni;
      }
    }
    if (found < 0) return null;
    const path = [];
    let cur = found;
    while (cur !== start) {
      path.push({ c: cur % tm.w, r: Math.floor(cur / tm.w) });
      cur = from[cur];
    }
    return path.reverse();
  }

  function tieredFindNearby() {
    const tm = tiered.map;
    const p = tiered.player;
    if (p.moving) return null;
    const ins = getSoraInsight();
    const here = tIdx(tm, p.c, p.r);
    const order = [p.dir, 'UP', 'DOWN', 'LEFT', 'RIGHT'];
    for (let k = 0; k < order.length; k++) {
      const v = DIR_VEC[order[k]];
      const o = tieredObjectAt(p.c + v[0], p.r + v[1]);
      if (!o || !isObjectInteractable(o, ins)) continue;
      if (tm.height[tIdx(tm, o.c, o.r)] !== tm.height[here]) continue;
      return o;
    }
    return null;
  }

  // Kota dan desa: orang yang berjalan baru saja menempati jalur ketuk. Cari jalan memutar ke tujuan yang sama.
  function detourTapWalk(tm, next) {
    if (!isSafeMapType(tm.mapType)) return false;
    const target = tiered.autoTarget;
    const goal = tiered.path.length ? tiered.path[tiered.path.length - 1] : next;
    const path = target ? tieredPathTo(target.c, target.r, target) : tieredPathTo(goal.c, goal.r, null);
    if (!path || (!path.length && !target)) return false;
    tiered.path = path;
    return true;
  }

  function updateTiered(dt) {
    const tm = tiered.map;
    const p = tiered.player;
    state.elapsed += dt;
    const foot = tieredPlayerFoot();
    updateNature(dt, foot.x, foot.y, { x: tiered.cam.x, y: tiered.cam.y, w: tiered.view.vw, h: tiered.view.vh });
    if (state.graceSteps > 0) state.graceSteps = Math.max(0, state.graceSteps - dt);
    if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - dt * 1.8);
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      state.floatingTexts[i].life -= dt;
      if (state.floatingTexts[i].life <= 0) state.floatingTexts.splice(i, 1);
    }
    if (tiered.tapMarker) {
      tiered.tapMarker.life -= dt;
      if (tiered.tapMarker.life <= 0) tiered.tapMarker = null;
    }

    if (p.moving) {
      p.t += dt / p.dur;
      p.walkPhase += dt * 9;
      if (p.t >= 1 && onTieredArrive()) return;
    }

    if (!p.moving) {
      const input = tiered.queuedDir || heldDir();
      tiered.queuedDir = null;
      if (input) {
        tiered.path = [];
        tiered.autoTarget = null;
        tiered.tapWalking = false;
        tieredTryStep(input);
      } else if (tiered.path.length) {
        const next = tiered.path.shift();
        const blocked = !monstersHarmless() && monsterAt(tm, next.c, next.r); // monster menghadang jalur ketuk: berhenti
        const dir = next.r < p.r ? 'UP' : next.r > p.r ? 'DOWN' : next.c < p.c ? 'LEFT' : 'RIGHT';
        if (blocked || (!tieredTryStep(dir) && !detourTapWalk(tm, next))) stopTapWalk();
      } else if (tiered.autoTarget) {
        const target = tiered.autoTarget;
        tiered.autoTarget = null;
        const dir = dirToObject(target, p.c, p.r, p.dir);
        if (dir) {
          p.dir = dir;
          state.nearbyObj = target;
          updateActionButton();
          executeContextAction();
          return;
        }
      } else {
        tiered.tapWalking = false;
      }
    }

    updateActors(tm, dt);
    updateTieredCamera(dt, false);

    const near = tieredFindNearby();
    if (near !== state.nearbyObj) {
      state.nearbyObj = near;
      updateActionButton();
    }
  }

  // ---------- Monster & orang yang berjalan ----------
  // Semua dipanggil dari updateTiered: ikut berhenti saat adegan, tempur, menu, kotak quest, atau balon obrolan.
  // Jarak "langkah" = jumlah langkah BFS di sel yang boleh dimasuki monster; jarak "sel" = garis lurus.
  const MON = {
    chase: 4,      // mulai mengejar: pemain tercapai dalam sekian langkah
    giveUp: 7,     // pulang: pemain lebih jauh dari sekian langkah
    leash: 8,      // pulang: tempatnya lebih jauh dari sekian langkah
    wander: 3,     // jari-jari mondar-mandir (sel)
    chaseStep: 0.24, walkStep: 0.5, // detik per sel
    calm: 3,       // detik tidak mengejar (sesudah Kabur, atau Lanjutkan di dekatnya)
    resumeNear: 4, // sel
    size: 112, activeRange: 14 // di luar jarak ini (sel) tidak mondar-mandir
  };
  const BARK = { near: 3, rearm: 6, time: 3 };
  const NPC_WALK_STEP = 0.55, NPC_YIELD = 4; // detik per sel; detik berdiri diam saat pemain di sebelahnya
  const STEPS4 = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  const actorRng = createRNG(Date.now() % 1000003); // tidak memakai Math.random permainan

  // Isian enemies yang sah: 1-3 musuh ber-speciesId yang ada di data. false = objek diabaikan.
  function prepareMonster(tm, obj) {
    const known = global.AeternaData && global.AeternaData.MONSTER_SPECIES;
    const list = (Array.isArray(obj.enemies) ? obj.enemies : []).filter(function (e) {
      return e && e.speciesId && (!known || known[e.speciesId]);
    });
    if (!list.length || list.length !== obj.enemies.length || list.length > 3) warnMap(tm, obj.id + ': isian enemies tidak sah.');
    if (!list.length) return false;
    obj.enemies = list.slice(0, 3);
    const elite = obj.enemies.find(function (e) { return String(e.tier || '').toUpperCase() === 'ELITE'; });
    obj.speciesId = (elite || obj.enemies[0]).speciesId; // yang digambar
    obj.enemyTier = elite ? 'ELITE' : 'MOB';
    obj.solid = false;
    return true;
  }

  function initActor(o) {
    o.homeC = o.c;
    o.homeR = o.r;
    o.step = null;   // { fc, fr, t, dur } langkah yang sedang berjalan; o.c, o.r sudah sel tujuan
    o.wait = 0.4 + actorRng() * 1.6;
    if (o.type === 'MONSTER') {
      o.mode = 'IDLE'; // IDLE | CHASE | RETURN
      o.calm = 0;
      o.faceRight = false;
    }
    o._barkReady = true;
    o._barkLeft = 0;
    o._barkNext = 0;
  }

  function monsterAt(tm, c, r) {
    return tm.actors.find(function (o) { return o.type === 'MONSTER' && o.c === c && o.r === r && o._visible !== false; }) || null;
  }

  // Sel pemain untuk monster: tujuan langkah yang sedang berjalan.
  function playerCell() {
    const p = tiered.player;
    return p.moving ? { c: p.toC, r: p.toR } : { c: p.c, r: p.r };
  }

  function isPlayerOn(c, r) {
    const p = tiered.player;
    return (p.c === c && p.r === r) || (p.moving && p.toC === c && p.toR === r);
  }

  function stopTapWalk() {
    tiered.path = [];
    tiered.autoTarget = null;
    tiered.tapMarker = null;
    tiered.tapWalking = false;
  }

  // Tempur mulai di tengah langkah: pemain langsung berada di sel tujuannya.
  function settleTieredPlayer() {
    const p = tiered.player;
    stopTapWalk();
    if (!p.moving) return;
    p.c = p.toC; p.r = p.toR; p.tier = p.toT;
    p.moving = false;
    p.steps++;
    if (tiered.map.light === 'DUNGEON') markExploredAround(tiered.map, p.c, p.r);
    exploreAround(p.c, p.r);
  }

  // Jarak langkah dari (c, r) sampai maxDepth; -1 = tidak tercapai. avoid(c, r) opsional.
  function walkField(tm, c, r, maxDepth, avoid) {
    const dist = new Int16Array(tm.w * tm.h).fill(-1);
    const queue = [tIdx(tm, c, r)];
    dist[queue[0]] = 0;
    for (let head = 0; head < queue.length; head++) {
      const cur = queue[head];
      if (dist[cur] >= maxDepth) break;
      const cc = cur % tm.w, cr = (cur - cc) / tm.w;
      for (let k = 0; k < 4; k++) {
        const nc = cc + STEPS4[k][0], nr = cr + STEPS4[k][1];
        const ni = tIdx(tm, nc, nr);
        if (ni < 0 || dist[ni] !== -1 || tm.noGo[ni] || !tCanStep(tm, cc, cr, nc, nr) || (avoid && avoid(nc, nr))) continue;
        dist[ni] = dist[cur] + 1;
        queue.push(ni);
      }
    }
    return dist;
  }

  // Jarak langkah ke pemain: dihitung ulang hanya bila sel pemain atau penghalang berubah.
  function playerField(tm) {
    const at = playerCell();
    const key = at.c + ',' + at.r + ',' + tm.blockRev;
    if (tm.playerFieldKey !== key) {
      tm.playerFieldKey = key;
      tm.playerField = walkField(tm, at.c, at.r, MON.giveUp, null);
    }
    return tm.playerField;
  }

  function moveEntityRow(tm, o, row) {
    if (o._row === undefined) o._row = o.r;
    if (o._row === row) return;
    const list = tm.entsByRow[o._row];
    list.splice(list.indexOf(o), 1);
    tm.entsByRow[row].push(o);
    o._row = row;
  }

  function beginActorStep(tm, o, nc, nr, dur) {
    const fc = o.c, fr = o.r;
    if (o._row === undefined) o._row = fr;
    o.step = { fc: fc, fr: fr, t: 0, dur: dur };
    o.c = nc;
    o.r = nr;
    if (nc !== fc) o.faceRight = nc > fc;
    o.dir = nr < fr ? 'UP' : nr > fr ? 'DOWN' : nc < fc ? 'LEFT' : 'RIGHT';
    moveEntityRow(tm, o, Math.max(fr, nr)); // digambar di baris selatan selama melangkah
    if (o.type === 'NPC') rebuildTieredBlock(tm);
  }

  // Majukan langkah; true = masih melangkah. Tingkat tanah selalu sama (sel tangga terlarang).
  function advanceActorStep(tm, o, dt) {
    const s = o.step;
    if (!s) return false;
    s.t = Math.min(1, s.t + dt / s.dur);
    o.x = (s.fc + (o.c - s.fc) * s.t + 0.5) * TT;
    o.footY = (s.fr + (o.r - s.fr) * s.t + 1) * TT - o.tier * TL;
    if (s.t < 1) return true;
    o.step = null;
    moveEntityRow(tm, o, o.r);
    return false;
  }

  // Kota dan desa: saat ada orang yang baru tampil atau hilang, yang berjalan kembali ke tempatnya, supaya orang baru
  // tidak muncul di sel yang sedang dipakai.
  function sendWalkersHome(tm) {
    if (!isSafeMapType(tm.mapType)) return;
    const shown = tm.objects.map(function (o) { return o._visible === false ? '0' : '1'; }).join('');
    const changed = tm.shownKey !== undefined && tm.shownKey !== shown;
    tm.shownKey = shown;
    if (!changed) return;
    tm.actors.forEach(function (o) {
      if (o.type !== 'NPC' || !o.roam || isPlayerOn(o.homeC, o.homeR)) return;
      o.step = null;
      o.c = o.homeC;
      o.r = o.homeR;
      o.x = (o.c + 0.5) * TT;
      o.footY = (o.r + 1) * TT - o.tier * TL;
      moveEntityRow(tm, o, o.r);
    });
  }

  function canActorEnter(tm, o, nc, nr) {
    const i = tIdx(tm, nc, nr);
    return i >= 0 && !tm.noGo[i] && tCanStep(tm, o.c, o.r, nc, nr) && !monsterAt(tm, nc, nr);
  }

  // Satu langkah acak di dalam jari-jari (sel) dari tempatnya.
  function wanderStep(tm, o, radius, dur) {
    const options = STEPS4.map(function (d) { return [o.c + d[0], o.r + d[1]]; }).filter(function (n) {
      return Math.hypot(n[0] - o.homeC, n[1] - o.homeR) <= radius && !isPlayerOn(n[0], n[1]) && canActorEnter(tm, o, n[0], n[1]);
    });
    o.wait = 0.5 + actorRng() * 1.8;
    if (!options.length) return;
    const n = options[Math.floor(actorRng() * options.length)];
    beginActorStep(tm, o, n[0], n[1], dur);
  }

  // Langkah ke tetangga yang nilainya satu lebih kecil di peta jarak. false = terhalang.
  function descendField(tm, o, field, dur) {
    const d = field[tIdx(tm, o.c, o.r)];
    for (let k = 0; k < 4 && d > 0; k++) {
      const nc = o.c + STEPS4[k][0], nr = o.r + STEPS4[k][1];
      const ni = tIdx(tm, nc, nr);
      if (ni < 0 || field[ni] !== d - 1 || isPlayerOn(nc, nr) || !canActorEnter(tm, o, nc, nr)) continue;
      beginActorStep(tm, o, nc, nr, dur);
      return true;
    }
    return false;
  }

  function startChase(tm, o) {
    o.mode = 'CHASE';
    o.wait = 0;
    o.homeField = walkField(tm, o.homeC, o.homeR, MON.leash, null);
    if (o.step) o.step.dur = Math.min(o.step.dur, MON.chaseStep);
    if (!monstersHarmless()) stopTapWalk(); // mode ketuk berhenti saat ada yang mulai mengejar
  }

  // true = tempur dimulai.
  function updateMonster(tm, o, dt) {
    if (o.calm > 0) o.calm -= dt;
    if (o.wait > 0) o.wait -= dt;
    const at = playerCell();
    const here = tIdx(tm, o.c, o.r);
    const d = playerField(tm)[here];
    if (o.mode === 'IDLE' && !(o.calm > 0) && d >= 0 && d <= MON.chase) startChase(tm, o);
    if (o.mode === 'CHASE' && (d < 0 || o.homeField[here] < 0)) {
      o.mode = 'RETURN';
      o.wait = 0;
    }
    if (advanceActorStep(tm, o, dt) || o.wait > 0) return false;
    if (o.mode === 'CHASE') {
      if (d <= 1) {
        // Pemain di sel terlarang (gerbang, tangga, jebakan): monster menunggu di luarnya.
        if (tm.noGo[tIdx(tm, at.c, at.r)]) return false;
        if (at.c !== o.c) o.faceRight = at.c > o.c;
        if (monstersHarmless()) return false; // tetap menempel dan mengejar
        startMonsterBattle(o);
        return true;
      }
      if (!descendField(tm, o, playerField(tm), MON.chaseStep)) o.wait = 0.15;
    } else if (o.mode === 'RETURN') {
      if (o.c === o.homeC && o.r === o.homeR) {
        o.mode = 'IDLE';
        o.wait = 0.8;
        return false;
      }
      // Memutari pemain dan kawanan lain; terhalang = coba lagi sebentar kemudian.
      const home = walkField(tm, o.homeC, o.homeR, 24, function (c, r) {
        return (c !== o.c || r !== o.r) && (isPlayerOn(c, r) || Boolean(monsterAt(tm, c, r)));
      });
      if (!descendField(tm, o, home, MON.chaseStep)) o.wait = 0.4;
    } else if (!o.guard && Math.hypot(o.c - at.c, o.r - at.r) <= MON.activeRange) {
      wanderStep(tm, o, MON.wander, MON.walkStep);
    }
    return false;
  }

  function updateBark(o, dist, dt) {
    if (o._barkLeft > 0) o._barkLeft -= dt;
    if (dist > BARK.rearm) o._barkReady = true;
    else if (dist <= BARK.near && o._barkReady) {
      o._barkReady = false;
      o._barkLeft = BARK.time;
      o._barkText = o.bark[o._barkNext++ % o.bark.length];
    }
  }

  function updateNpcActor(tm, o, dt) {
    const at = playerCell();
    const dist = Math.hypot(o.c - at.c, o.r - at.r);
    if (o.bark.length) updateBark(o, dist, dt);
    if (!o.roam || advanceActorStep(tm, o, dt)) return;
    // Berdiri sebentar bagi pemain yang di sebelahnya atau sedang menuju ke sini (mode ketuk).
    o._near = dist <= 1 ? (o._near || 0) + dt : 0;
    if (tiered.autoTarget === o || (o._near > 0 && o._near < NPC_YIELD)) return;
    o.wait -= dt;
    if (o.wait <= 0 && dist <= MON.activeRange) wanderStep(tm, o, o.roam, NPC_WALK_STEP);
  }

  function updateActors(tm, dt) {
    if (state.hold || state.paused) return;
    for (let i = 0; i < tm.actors.length; i++) {
      const o = tm.actors[i];
      if (o._visible === false) continue;
      if (o.type === 'CHEST' && !chestTrapOf(o)) {
        o._barkLeft = 0;
        continue;
      }
      if (o.type !== 'MONSTER') updateNpcActor(tm, o, dt);
      else if (updateMonster(tm, o, dt)) return;
    }
  }

  // Lanjutkan menaruh pemain di dekat tempat kawanan: tidak langsung mengejar.
  function calmMonstersNearResume(tm) {
    const p = tiered.player;
    tm.actors.forEach(function (o) {
      if (o.type === 'MONSTER' && Math.hypot(o.homeC - p.c, o.homeR - p.r) <= MON.resumeNear) o.calm = MON.calm;
    });
  }

  // Balon pendek di atas orang dan peti jebakan (kanvas, satu baris, tidak menahan kendali).
  function drawBarks(ctx, tm, camX, vw) {
    for (let i = 0; i < tm.actors.length; i++) {
      const o = tm.actors[i];
      if (!(o._barkLeft > 0) || o._visible === false || talk.obj === o) continue;
      ctx.font = sansFont('600 24px');
      ctx.textAlign = 'center';
      let text = o._barkText;
      while (text.length > 4 && ctx.measureText(text).width > vw - 56) text = text.replace(/.…?$/, '…');
      const w = Math.ceil(ctx.measureText(text).width) + 28;
      // Peti lebih pendek dari orang; saat pemain di sebelahnya, balon di atas label aksi.
      const y = o.footY - (o._story ? 196 : o.type === 'CHEST' && state.nearbyObj !== o ? 108 : 158);
      const x = clamp(o.x, camX + w / 2 + 12, Math.max(camX + w / 2 + 12, camX + vw - w / 2 - 12));
      ctx.globalAlpha = clamp(o._barkLeft / 0.4, 0, 1);
      ctx.fillStyle = 'rgba(250,246,235,0.95)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x - w / 2, y - 22, w, 42, 12);
      else ctx.rect(x - w / 2, y - 22, w, 42);
      ctx.moveTo(o.x + 8, y + 19);
      ctx.lineTo(o.x, y + 31);
      ctx.lineTo(o.x - 8, y + 19);
      ctx.fill();
      ctx.fillStyle = '#1e1b16';
      ctx.fillText(text, x, y + 8);
      ctx.globalAlpha = 1;
    }
  }

  // ---------- Tampilan & kamera ----------
  function computeTieredView() {
    const canvas = state.dom.canvas;
    const v = tiered.view;
    v.cssW = Math.max(1, canvas.clientWidth || 360);
    v.cssH = Math.max(1, canvas.clientHeight || 640);
    v.devW = canvas.width || Math.round(v.cssW);
    v.devH = canvas.height || Math.round(v.cssH);
    v.k = v.devW / LOGICAL_W;
    v.vw = LOGICAL_W;
    v.vh = v.devH / v.k;
  }

  function updateTieredCamera(dt, snap) {
    const tm = tiered.map;
    const v = tiered.view;
    const foot = tieredPlayerFoot();
    const mapW = tm.w * TT, mapH = tm.h * TT;
    let tx = foot.x - v.vw / 2;
    let ty = foot.y - 48 - v.vh / 2;
    tx = mapW <= v.vw ? (mapW - v.vw) / 2 : clamp(tx, 0, mapW - v.vw);
    const minY = -NORTH_OVERSCROLL;
    ty = clamp(ty, minY, Math.max(minY, mapH - v.vh));
    if (snap) {
      tiered.cam.x = tx;
      tiered.cam.y = ty;
    } else {
      const a = Math.min(1, dt * 9);
      tiered.cam.x += (tx - tiered.cam.x) * a;
      tiered.cam.y += (ty - tiered.cam.y) * a;
    }
  }

  // ---------- Sprite cadangan (bayangan, cahaya) dibuat sekali ----------
  function getShadowSprite() {
    if (tiered.caches.shadow) return tiered.caches.shadow;
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 32;
    const g = cv.getContext('2d');
    const grad = g.createRadialGradient(32, 16, 2, 32, 16, 32);
    grad.addColorStop(0, 'rgba(0,0,0,0.25)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0.18)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.setTransform(1, 0, 0, 0.5, 0, 8);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(32, 16, 32, 0, Math.PI * 2);
    g.fill();
    tiered.caches.shadow = cv;
    return cv;
  }

  function getGlowSprite() {
    if (tiered.caches.glow) return tiered.caches.glow;
    const cv = document.createElement('canvas');
    cv.width = 96; cv.height = 96;
    const g = cv.getContext('2d');
    const grad = g.createRadialGradient(48, 48, 2, 48, 48, 48);
    grad.addColorStop(0, 'rgba(255,214,120,0.55)');
    grad.addColorStop(0.45, 'rgba(255,190,90,0.22)');
    grad.addColorStop(1, 'rgba(255,170,70,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 96, 96);
    tiered.caches.glow = cv;
    return cv;
  }

  // Lapisan hangat dari kiri atas & sejuk di kanan bawah (resolusi rendah, diregangkan; murah).
  function getLightOverlay(light) {
    const key = light;
    if (tiered.caches.lightKey === key && tiered.caches.light) return tiered.caches.light;
    const cv = tiered.caches.light || document.createElement('canvas');
    cv.width = 72; cv.height = 128;
    const g = cv.getContext('2d');
    g.clearRect(0, 0, 72, 128);
    const dusk = light === 'DUSK';
    if (dusk) {
      g.fillStyle = 'rgba(120,60,40,0.16)';
      g.fillRect(0, 0, 72, 128);
    }
    const warm = g.createRadialGradient(0, 0, 4, 0, 0, 120);
    warm.addColorStop(0, dusk ? 'rgba(255,160,80,0.30)' : 'rgba(255,220,150,0.20)');
    warm.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = warm;
    g.fillRect(0, 0, 72, 128);
    const cool = g.createRadialGradient(72, 128, 4, 72, 128, 120);
    cool.addColorStop(0, dusk ? 'rgba(50,60,130,0.30)' : 'rgba(90,130,210,0.16)');
    cool.addColorStop(1, 'rgba(90,130,210,0)');
    g.fillStyle = cool;
    g.fillRect(0, 0, 72, 128);
    tiered.caches.light = cv;
    tiered.caches.lightKey = key;
    return cv;
  }

  // Warna senja selebar layar: gradasi (FULL) atau warna rata (LITE).
  function drawDusk(ctx, w, h) {
    if (natureFull()) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(getLightOverlay('DUSK'), 0, 0, w, h);
    } else {
      ctx.fillStyle = DUSK_TINT_LITE;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function drawShadow(ctx, x, y, rw) {
    const s = getShadowSprite();
    const rh = Math.max(5, rw * 0.32);
    ctx.drawImage(s, x - rw + 6, y - rh * 2 + 2, rw * 2, rh * 2);
  }

  // ---------- Penggambar lapisan dunia ----------
  function drawTileImage(ctx, name, x, y, ov) {
    const img = kindImage('tile', name);
    if (img) {
      ctx.drawImage(img, x, y, TT + ov, TT + ov);
    } else {
      ctx.fillStyle = tileFallbackColor(name);
      ctx.fillRect(x, y, TT + ov, TT + ov);
    }
  }

  // ---------- PE-6b A1: bayangan lembut ----------
  // Muka tebing digelapkan DI DALAM gambarnya (source-atop, disimpan sekali per ubin & varian), jadi
  // bagian transparan di ujung tebing / samping tangga tidak ikut tertutup kotak gelap.
  // Varian: m = muka (gelap 0,10), b = muka bagian dasar (+ gradasi gelap di bawah),
  // s = muka di belakang tangga (0,12), o = gambar tangga (hanya gradasi dasar), t = puncak dinding dungeon.
  const SHADE_VARIANTS = {
    m: { flat: 0.10, bottom: 0 },
    b: { flat: 0.10, bottom: 0.16 },
    s: { flat: 0.12, bottom: 0 },
    o: { flat: 0, bottom: 0.16 },
    t: { flat: 0.55, bottom: 0 }
  };

  function getShadedImage(name, img, variant) {
    const key = name + '|' + variant + '|' + img.width;
    const cache = tiered.caches.shaded;
    let cv = cache.get(key);
    if (cv) return cv;
    const sv = SHADE_VARIANTS[variant];
    cv = document.createElement('canvas');
    cv.width = img.width;
    cv.height = img.height;
    const g = cv.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    if (sv.flat) {
      g.fillStyle = 'rgba(0,0,0,' + sv.flat + ')';
      g.fillRect(0, 0, cv.width, cv.height);
    }
    if (sv.bottom) {
      const bh = Math.max(4, Math.round(cv.height * 16 / 64));
      const grad = g.createLinearGradient(0, cv.height - bh, 0, cv.height);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,' + sv.bottom + ')');
      g.fillStyle = grad;
      g.fillRect(0, cv.height - bh, cv.width, bh);
    }
    cache.set(key, cv);
    return cv;
  }

  // Ubin dengan varian gelap; berkas belum ada = blok warna cadangan dengan gelap yang sama.
  function drawTileShaded(ctx, name, x, y, ov, variant) {
    const img = kindImage('tile', name);
    if (img) {
      ctx.drawImage(getShadedImage(name, img, variant), x, y, TT + ov, TT + ov);
      return;
    }
    ctx.fillStyle = tileFallbackColor(name);
    ctx.fillRect(x, y, TT + ov, TT + ov);
    const sv = SHADE_VARIANTS[variant];
    if (sv.flat) {
      ctx.fillStyle = 'rgba(0,0,0,' + sv.flat + ')';
      ctx.fillRect(x, y, TT + ov, TT + ov);
    }
    if (sv.bottom) {
      ctx.fillStyle = 'rgba(0,0,0,' + (sv.bottom * 0.6) + ')';
      ctx.fillRect(x, y + TT - 12, TT + ov, 12);
    }
  }

  // Sprite bayangan kontak (AO) di kaki tebing: gradasi turun, ujung kiri/kanan memudar (bit 1 = kiri,
  // bit 2 = kanan). Bayangan sisi barat (shadeW): gradasi ke kanan, ujung atas/bawah memudar (1 = atas, 2 = bawah).
  function smoothFade(t) {
    const u = clamp(t, 0, 1);
    return u * u * (3 - 2 * u);
  }

  function makeShadowSprite(w, h, alphaAt) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d');
    const data = g.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        data.data[(y * w + x) * 4 + 3] = Math.round(255 * alphaAt(x + 0.5, y + 0.5));
      }
    }
    g.putImageData(data, 0, 0);
    return cv;
  }

  const AO_H = 24, AO_FADE = 26, SHW_W = 18, SHW_FADE = 22;
  function getAoSprite(mask) {
    const list = tiered.caches.ao;
    if (!list[mask]) {
      list[mask] = makeShadowSprite(TT, AO_H, function (x, y) {
        const v = 0.30 * Math.pow(1 - y / AO_H, 1.6);
        let hz = 1;
        if (mask & 1) hz *= smoothFade(x / AO_FADE);
        if (mask & 2) hz *= smoothFade((TT - x) / AO_FADE);
        return v * hz;
      });
    }
    return list[mask];
  }

  function getShadeWSprite(mask) {
    const list = tiered.caches.shadeW;
    if (!list[mask]) {
      list[mask] = makeShadowSprite(SHW_W, TT, function (x, y) {
        const v = 0.17 * Math.pow(1 - x / SHW_W, 1.4);
        let vt = 1;
        if (mask & 1) vt *= smoothFade(y / SHW_FADE);
        if (mask & 2) vt *= smoothFade((TT - y) / SHW_FADE);
        return v * vt;
      });
    }
    return list[mask];
  }

  // Bit pudar AO sel i: ujung tebing di utara (FACE_L/R/LR) atau tetangga barat/timur tanpa AO.
  function aoFadeMask(tm, i, c) {
    let mask = 0;
    const kN = tm.faceKind[i - tm.w];
    if (kN === FACE_L || kN === FACE_LR) mask |= 1;
    if (kN === FACE_R || kN === FACE_LR) mask |= 2;
    if (c === 0 || !tm.ao[i - 1] || tm.height[i - 1] !== tm.height[i]) mask |= 1;
    if (c === tm.w - 1 || !tm.ao[i + 1] || tm.height[i + 1] !== tm.height[i]) mask |= 2;
    return mask;
  }

  function shadeWFadeMask(tm, i, r) {
    let mask = 0;
    if (r === 0 || !tm.shadeW[i - tm.w] || tm.height[i - tm.w] !== tm.height[i]) mask |= 1;
    if (r === tm.h - 1 || !tm.shadeW[i + tm.w] || tm.height[i + tm.w] !== tm.height[i]) mask |= 2;
    return mask;
  }

  const CLIFF_FACE = 'z1_cliff';
  function drawFaceSegment(ctx, tm, i, x, y, ov, variant) {
    const base = tm.faceName[i] || 'z1_cliff';
    // Hanya tebing yang punya gambar ujung (_l, _r); dinding dungeon satu gambar untuk semua posisi.
    const kind = base === CLIFF_FACE ? tm.faceKind[i] : FACE_MID;
    const vt = variant || 'm';
    if (kind === FACE_LR) {
      const l = kindImage('tile', base + '_l');
      const r = kindImage('tile', base + '_r');
      if (l && r) {
        const ls = getShadedImage(base + '_l', l, vt);
        const rs = getShadedImage(base + '_r', r, vt);
        ctx.drawImage(ls, 0, 0, ls.width / 2, ls.height, x, y, TT / 2 + ov, TT + ov);
        ctx.drawImage(rs, rs.width / 2, 0, rs.width / 2, rs.height, x + TT / 2, y, TT / 2 + ov, TT + ov);
        return;
      }
      drawTileShaded(ctx, base, x, y, ov, vt);
      return;
    }
    drawTileShaded(ctx, kind === FACE_L ? base + '_l' : kind === FACE_R ? base + '_r' : base, x, y, ov, vt);
  }

  function drawTieredCell(ctx, tm, i, c, r, ov) {
    const t = tm.height[i];
    const x = c * TT;
    const y = r * TT - t * TL;
    const name = tm.tile[i];
    if (name && name.charAt(0) === '?') {
      ctx.fillStyle = '#5b4f5f';
      ctx.fillRect(x, y, TT + ov, TT + ov);
    } else if (t > 0 && tm.faceName[i] !== CLIFF_FACE) {
      drawTileShaded(ctx, name, x, y, ov, 't'); // puncak dinding dungeon: digelapkan agar beda dari lantai
    } else if (!tm.blend[i] || !drawBlendCell(ctx, tm, i, c, r, x, y, ov)) {
      drawTileImage(ctx, name, x, y, ov);
    }
    // A1: bayangan lembut (gradasi, ujung memudar), tanpa kotak bersudut di ujung tebing / tangga.
    if (tm.ao[i] && !tm.stairTop[i - tm.w]) {
      ctx.drawImage(getAoSprite(aoFadeMask(tm, i, c)), x, y, TT + ov, AO_H);
    }
    if (tm.shadeW[i]) {
      ctx.drawImage(getShadeWSprite(shadeWFadeMask(tm, i, r)), x, y, SHW_W, TT + ov);
    }
    const em = tm.faceName[i] === CLIFF_FACE ? tm.edge[i] : 0; // hiasan tepi berumput hanya untuk tebing
    if (em) {
      if (em & EDGE_N) { const im = kindImage('tile', 'z1_edge_n'); if (im) ctx.drawImage(im, x, y, TT, TT); }
      if (em & EDGE_S) { const im = kindImage('tile', 'z1_edge_s'); if (im) ctx.drawImage(im, x, y, TT, TT); }
      if (em & EDGE_W) { const im = kindImage('tile', 'z1_edge_w'); if (im) ctx.drawImage(im, x, y, TT, TT); }
      if (em & EDGE_E) { const im = kindImage('tile', 'z1_edge_e'); if (im) ctx.drawImage(im, x, y, TT, TT); }
    }
    const ft = tm.face[i];
    if (ft) {
      const kind = tm.faceKind[i];
      const iS = r + 1 < tm.h ? i + tm.w : -1;
      // Ujung tebing berlubang transparan: di belakangnya tampak permukaan sel selatan (lebih rendah).
      const under = (kind !== FACE_MID && iS >= 0 && !tm.isVoid[iS]) ? tm.tile[iS] : null;
      const stairs = tm.stairTop[i] && ft === 1;
      for (let k = 0; k < ft; k++) {
        const fy = y + TT + k * TL;
        if (under && under.charAt(0) !== '?') drawTileImage(ctx, under, x, fy, ov);
        if (stairs) {
          drawTileShaded(ctx, tm.faceName[i] || 'z1_cliff', x, fy, ov, 's');
          drawTileShaded(ctx, 'z1_stairs', x, fy, ov, 'o');
        } else {
          // Muka tebing sedikit lebih gelap dari permukaan (cahaya dari atas), dasarnya paling gelap.
          drawFaceSegment(ctx, tm, i, x, fy, ov, k === ft - 1 ? 'b' : 'm');
        }
      }
    }
  }

  function drawPropSilhouette(ctx, item, height) {
    const w = Math.max(28, item.fw * TT * 0.8);
    ctx.fillStyle = (item.def && item.def.color) || '#2f3a2e';
    ctx.globalAlpha = 0.9;
    ctx.fillRect(Math.round(item.x - w / 2), Math.round(item.footY - height), Math.round(w), Math.round(height));
    ctx.globalAlpha = 1;
  }

  function drawTieredProp(ctx, item) {
    const img = kindImage('prop', item.name);
    if (!item.def || !item.def.wall) drawShadow(ctx, item.x, item.footY, Math.max(18, item.fw * TT * 0.38));
    const shear = item.name === 'z1_bush' ? bushShear(item.x, item.footY) : 0;
    if (img && shear) {
      ctx.save();
      ctx.transform(1, 0, shear, 1, -shear * item.footY, 0);
      ctx.drawImage(img, Math.round(item.x - img.width / 2), Math.round(item.footY - img.height));
      ctx.restore();
    } else if (img) {
      ctx.drawImage(img, Math.round(item.x - img.width / 2), Math.round(item.footY - img.height));
    } else {
      const fh = (item.def && item.def.fallbackH) || 48;
      drawPropSilhouette(ctx, item, item.top ? Math.min(fh, 80) : fh);
    }
  }

  function drawCharSprite(ctx, charId, x, footY, dir, frame) {
    const img = kindImage('sprite', 'char_' + charId);
    if (img) {
      const cw = img.width / CHAR_SHEET_COLS;
      const ch = img.height / CHAR_SHEET_ROWS;
      const dw = Math.round(cw * SPRITE_SCALE), dh = Math.round(ch * SPRITE_SCALE);
      const row = SPRITE_DIR_ROW[dir] || 0;
      ctx.drawImage(img, Math.floor(frame * cw), Math.floor(row * ch), Math.floor(cw), Math.floor(ch),
        Math.round(x - dw / 2), Math.round(footY - 4 - dh * (120 / 128)), dw, dh);
      return;
    }
    ctx.save();
    ctx.translate(Math.round(x), Math.round(footY - 14));
    ctx.scale(2, 2);
    drawProceduralCharacter(ctx, 0, 0, charId, dir, 0, false, false);
    ctx.restore();
  }

  function drawTieredEntity(ctx, o) {
    if (o.type === 'NPC') {
      drawShadow(ctx, o.x, o.footY, 24);
      drawCharSprite(ctx, o.charId, o.x, o.footY, o.dir, o.step ? Math.floor(state.elapsed * 6) % CHAR_SHEET_COLS : 0);
      return;
    }
    if (o.type === 'CHEST') {
      const name = o.opened ? 'chest_open' : 'chest_closed';
      const img = kindImage('prop', name);
      drawShadow(ctx, o.x, o.footY, 26);
      if (img) ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.footY - img.height - 2));
      else drawPropSilhouette(ctx, { x: o.x, footY: o.footY, fw: 1, def: PROP_DEFS.chest_closed }, 44);
      return;
    }
    if (o.type === 'TEST_BOSS') {
      drawShadow(ctx, o.x, o.footY, 40);
      const img = o.monster ? kindImage('sprite', o.monster) : null;
      if (img) {
        const cw = img.width / MON_SHEET_COLS, ch = img.height / MON_SHEET_ROWS;
        const frame = Math.floor(state.elapsed * 4) % MON_SHEET_COLS;
        const size = 144;
        ctx.drawImage(img, Math.floor(frame * cw), 0, Math.floor(cw), Math.floor(ch),
          Math.round(o.x - size / 2), Math.round(o.footY - size), size, size);
      } else {
        // Siluet mini bos (berkas sprite belum ada).
        ctx.fillStyle = 'rgba(40,12,16,0.92)';
        ctx.beginPath();
        ctx.moveTo(o.x - 34, o.footY - 4);
        ctx.lineTo(o.x - 26, o.footY - 70);
        ctx.lineTo(o.x - 12, o.footY - 96);
        ctx.lineTo(o.x + 12, o.footY - 96);
        ctx.lineTo(o.x + 26, o.footY - 70);
        ctx.lineTo(o.x + 34, o.footY - 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f87171';
        ctx.fillRect(Math.round(o.x - 12), Math.round(o.footY - 80), 7, 5);
        ctx.fillRect(Math.round(o.x + 5), Math.round(o.footY - 80), 7, 5);
      }
      return;
    }
    if (o.noDraw) return; // menumpang di gambar lain (tangga, bara tempa, pintu aula)
    // Prasasti ber-prop: digambar seperti prop peta. Tanpa prop atau gambarnya belum/gagal dimuat: kotak di bawah.
    if (o.type === 'INSCRIPTION' && o.prop && kindImage('prop', o.prop)) {
      drawTieredProp(ctx, { name: o.prop, x: o.x, footY: o.footY, fw: o.fw, def: PROP_DEFS[o.prop] });
      return;
    }
    const fn = TIERED_ENTITY_DRAW[o.type];
    if (fn) {
      fn(ctx, o);
      return;
    }
    drawShadow(ctx, o.x, o.footY, 20);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(Math.round(o.x - 16), Math.round(o.footY - 40), 32, 36);
  }

  // ---------- Kilauan (objek MATERIAL): hanya cahaya dan bintang berkelip, tanpa gambar benda ----------
  const FX_RES = 2; // gambar dibuat dua kali ukuran tampilnya agar tajam di layar HP
  const GLINT_W = 76, GLINT_H = 76; // dasar kilauan di (38, 62)
  // Letak bintang terhadap dasar kilauan: [x, y, ukuran, fase, redup terendah].
  const GLINT_STARS = [[0, -24, 40, 0, 0.6], [17, -41, 24, 2.1, 0], [-17, -9, 20, 4.2, 0]];

  // Kanvas kecil berukuran tampil w x h.
  function makeFxSprite(w, h, paint) {
    const cv = document.createElement('canvas');
    cv.width = w * FX_RES; cv.height = h * FX_RES;
    const g = cv.getContext('2d');
    g.scale(FX_RES, FX_RES);
    paint(g);
    return cv;
  }

  // Dibuat sekali: glow = cahaya, star = satu bintang, lite = cahaya + bintang diam.
  function getGlintSprites() {
    if (tiered.caches.glint) return tiered.caches.glint;
    const star = makeFxSprite(40, 40, function (g) {
      g.beginPath();
      [[20, 1], [23, 17], [39, 20], [23, 23], [20, 39], [17, 23], [1, 20], [17, 17]].forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
      g.closePath();
      // Tepi cokelat tua: bintang putih tetap terbaca di setapak dan tanah terang.
      g.lineJoin = 'round';
      g.lineWidth = 3;
      g.strokeStyle = 'rgba(110,52,0,0.8)';
      g.stroke();
      g.fillStyle = '#ffffff';
      g.fill();
      const core = g.createRadialGradient(20, 20, 0, 20, 20, 8);
      core.addColorStop(0, 'rgba(255,255,255,1)');
      core.addColorStop(1, 'rgba(255,240,170,0)');
      g.fillStyle = core;
      g.fillRect(8, 8, 24, 24);
    });
    function paintGlow(g) {
      const grad = g.createRadialGradient(38, 38, 2, 38, 38, 37);
      grad.addColorStop(0, 'rgba(255,253,232,0.95)');
      grad.addColorStop(0.28, 'rgba(255,214,74,0.8)');
      grad.addColorStop(0.55, 'rgba(236,128,10,0.5)');
      grad.addColorStop(1, 'rgba(176,72,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, GLINT_W, GLINT_H);
    }
    tiered.caches.glint = {
      star: star,
      glow: makeFxSprite(GLINT_W, GLINT_H, paintGlow),
      lite: makeFxSprite(GLINT_W, GLINT_H, function (g) {
        paintGlow(g);
        GLINT_STARS.forEach(function (st) { g.drawImage(star, 38 + st[0] - st[2] / 2, 62 + st[1] - st[2] / 2, st[2], st[2]); });
      })
    };
    return tiered.caches.glint;
  }

  // Efek visual LITE: satu gambar diam. FULL: bintang berkelip bergantian.
  function drawGlint(ctx, x, footY, k, o) {
    const sp = getGlintSprites();
    const still = tiered.visualFx === 'LITE';
    ctx.drawImage(still ? sp.lite : sp.glow, Math.round(x - 38 * k), Math.round(footY - 62 * k), GLINT_W * k, GLINT_H * k);
    if (still) return;
    const t = state.elapsed * 2.6 + (o.c * 7 + o.r * 3) % 6;
    const alpha = ctx.globalAlpha;
    GLINT_STARS.forEach(function (st) {
      const v = Math.max(st[4], Math.sin(t + st[3]));
      if (v < 0.1) return;
      const d = st[2] * (0.6 + 0.4 * v) * k;
      ctx.globalAlpha = alpha * Math.min(1, v * 1.4);
      ctx.drawImage(sp.star, x + st[0] * k - d / 2, footY + st[1] * k - d / 2, d, d);
    });
    ctx.globalAlpha = alpha;
  }

  // ---------- Cahaya samar di celah batu penutup ----------
  // Celah z1_rock_l terhadap titik kaki (piksel logis).
  const COVER_CRACK = [[8, -71], [13, -57], [21, -47], [23, -34], [19, -17]];

  function drawCoverHint(ctx, x, footY, k) {
    if (!tiered.caches.coverGlow) {
      tiered.caches.coverGlow = makeFxSprite(80, 80, function (g) {
        const gr = g.createRadialGradient(40, 40, 0, 40, 40, 40);
        gr.addColorStop(0, 'rgba(255,226,150,0.6)');
        gr.addColorStop(1, 'rgba(255,226,150,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, 80, 80);
      });
    }
    ctx.save();
    ctx.globalAlpha *= tiered.visualFx === 'LITE' ? 0.6 : 0.6 + 0.2 * Math.sin(state.elapsed * 2.2);
    ctx.drawImage(tiered.caches.coverGlow, x + (17 - 40) * k, footY - (45 + 40) * k, 80 * k, 80 * k);
    ctx.strokeStyle = '#ffe9ad';
    ctx.lineWidth = 2.5 * k;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    COVER_CRACK.forEach(function (p, i) { if (i) ctx.lineTo(x + p[0] * k, footY + p[1] * k); else ctx.moveTo(x + p[0] * k, footY + p[1] * k); });
    ctx.stroke();
    ctx.restore();
  }

  // ---------- Penanda prasasti: gulungan kecil di atas objek INSCRIPTION, digambar kode ----------
  const SCROLL_W = 34, SCROLL_H = 32;

  function getScrollSprite() {
    if (tiered.caches.scroll) return tiered.caches.scroll;
    function bar(g, x, y, w, h, color) {
      g.beginPath();
      if (g.roundRect) g.roundRect(x, y, w, h, h / 2); else g.rect(x, y, w, h);
      g.fillStyle = color;
      g.fill();
      g.stroke();
    }
    tiered.caches.scroll = makeFxSprite(SCROLL_W, SCROLL_H, function (g) {
      g.lineWidth = 2;
      g.strokeStyle = '#3b2208';
      g.fillStyle = '#fdf0c8';
      g.fillRect(6, 6, 22, 20);
      g.strokeRect(6, 6, 22, 20);
      g.fillStyle = '#7c4a17';
      [[10, 12, 14], [10, 16, 14], [10, 20, 9]].forEach(function (l) { g.fillRect(l[0], l[1], l[2], 2); });
      bar(g, 2, 2, 30, 7, '#e8bf6a');
      bar(g, 2, 23, 30, 7, '#e8bf6a');
    });
    return tiered.caches.scroll;
  }

  // Prasasti ber-mark: false (mis. batu kosong) tidak diberi gulungan.
  function hasScrollMark(o) {
    return o.type === 'INSCRIPTION' && o.mark !== false;
  }

  // (x, y) = titik tengah. k = skala.
  function drawScrollMark(ctx, x, y, k) {
    ctx.drawImage(getScrollSprite(), x - SCROLL_W * k / 2, y - SCROLL_H * k / 2, SCROLL_W * k, SCROLL_H * k);
  }

  // ---------- PE-6b: gambar objek baru (berkas belum ada = blok warna / siluet, tanpa galat) ----------
  function drawPropOr(ctx, o, name, fallbackH, color, accent) {
    const img = kindImage('prop', name);
    if (img) {
      ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.footY - img.height));
      return;
    }
    const w = 44;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(o.x - w / 2), Math.round(o.footY - fallbackH), w, fallbackH);
    if (accent) {
      ctx.fillStyle = accent;
      ctx.fillRect(Math.round(o.x - w / 2), Math.round(o.footY - fallbackH), w, 6);
    }
  }

  // Sprite monster: berkas spesies (mon_z1_*.png), lalu berkas arketipe (mon_arch_*.png), lalu siluet.
  // Berkas arketipe hanya diminta bila berkas spesies GAGAL dimuat (bukan saat masih dimuat): tanpa 404.
  function monsterSpriteFor(o) {
    const sid = o.speciesId || o.monster || (o.bossId ? 'mon_' + o.bossId : null);
    let img = sid ? kindImage('sprite', sid) : null;
    if (!img && sid && kindFailed('sprite', sid)) {
      const sp = getSpeciesDef(sid);
      if (sp && sp.archetypeId) img = kindImage('sprite', 'mon_' + sp.archetypeId);
    }
    return img;
  }

  function drawMonsterOrSilhouette(ctx, o, row, size, eye) {
    const img = monsterSpriteFor(o);
    if (img) {
      const cw = img.width / MON_SHEET_COLS, ch = img.height / MON_SHEET_ROWS;
      const frame = Math.floor(state.elapsed * 4) % MON_SHEET_COLS;
      ctx.drawImage(img, Math.floor(frame * cw), Math.floor(row * ch), Math.floor(cw), Math.floor(ch),
        Math.round(o.x - size / 2), Math.round(o.footY - size), size, size);
      return;
    }
    const s = size / 144;
    ctx.fillStyle = 'rgba(40,12,16,0.92)';
    ctx.beginPath();
    ctx.moveTo(o.x - 34 * s, o.footY - 4);
    ctx.lineTo(o.x - 26 * s, o.footY - 70 * s);
    ctx.lineTo(o.x - 12 * s, o.footY - 96 * s);
    ctx.lineTo(o.x + 12 * s, o.footY - 96 * s);
    ctx.lineTo(o.x + 26 * s, o.footY - 70 * s);
    ctx.lineTo(o.x + 34 * s, o.footY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = eye || '#f87171';
    ctx.fillRect(Math.round(o.x - 12 * s), Math.round(o.footY - 80 * s), 7, 5);
    ctx.fillRect(Math.round(o.x + 5 * s), Math.round(o.footY - 80 * s), 7, 5);
  }

  // Aura ELITE: cincin merah keunguan berdenyut di kaki.
  function drawEliteAura(ctx, o, size) {
    const a = 0.35 + 0.2 * Math.sin(state.elapsed * 3);
    ctx.fillStyle = 'rgba(190,40,90,' + a.toFixed(3) + ')';
    ctx.beginPath();
    ctx.ellipse(o.x, o.footY - 6, size * 0.36, size * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const TIERED_ENTITY_DRAW = {
    DOOR: function (ctx, o) {
      if (o.isOpen) {
        drawPropOr(ctx, o, 'z1_door_open', 14, '#4a3524', '#2a1d12');
        return;
      }
      drawShadow(ctx, o.x, o.footY, 28);
      drawPropOr(ctx, o, 'z1_door', 92, '#6b4a2e', '#3b2716');
    },
    SWITCH: function (ctx, o) {
      drawShadow(ctx, o.x, o.footY, 16);
      const img = kindImage('prop', o.switchOn ? 'z1_switch_on' : 'z1_switch');
      if (img) {
        ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.footY - img.height));
        return;
      }
      ctx.fillStyle = '#57534e';
      ctx.fillRect(Math.round(o.x - 12), Math.round(o.footY - 22), 24, 18);
      ctx.strokeStyle = o.switchOn ? '#facc15' : '#a8a29e';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(o.x, o.footY - 18);
      ctx.lineTo(o.x + (o.switchOn ? 16 : -16), o.footY - 50);
      ctx.stroke();
    },
    SAFE_SPOT: function (ctx, o) {
      const img = kindImage('prop', 'z1_safe_spot');
      if (img) {
        ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.footY - img.height));
        return;
      }
      const glow = 0.55 + 0.25 * Math.sin(state.elapsed * 2.4);
      ctx.fillStyle = 'rgba(45,212,191,' + (0.28 * glow).toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(o.x, o.footY - 10, 28, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(Math.round(o.x - 10), Math.round(o.footY - 64), 20, 56);
      ctx.fillStyle = 'rgba(94,234,212,' + glow.toFixed(3) + ')';
      ctx.fillRect(Math.round(o.x - 6), Math.round(o.footY - 60), 12, 12);
    },
    BLOCKER: function (ctx, o) {
      drawShadow(ctx, o.x, o.footY, 30);
      drawMonsterOrSilhouette(ctx, o, 1, 112, '#fbbf24');
    },
    BOSS: function (ctx, o) {
      const elite = enemyTierOf(o) === 'ELITE';
      const size = elite ? Math.round(144 * 1.15) : 144;
      if (elite) drawEliteAura(ctx, o, size);
      drawShadow(ctx, o.x, o.footY, 40);
      drawMonsterOrSilhouette(ctx, o, 0, size, elite ? '#e879f9' : '#f87171');
    },
    MONSTER: function (ctx, o) {
      const elite = o.enemyTier === 'ELITE';
      const size = elite ? Math.round(MON.size * 1.15) : MON.size;
      if (elite) drawEliteAura(ctx, o, size);
      drawShadow(ctx, o.x, o.footY, 30);
      ctx.save();
      if (o.faceRight) {
        ctx.translate(2 * o.x, 0);
        ctx.scale(-1, 1);
      }
      drawMonsterOrSilhouette(ctx, o, 1, size, elite ? '#e879f9' : '#f87171');
      ctx.restore();
    },
    TRAP: function (ctx, o) {
      if (!isTrapShown(o)) return; // tersembunyi dan belum ditemukan
      ctx.fillStyle = 'rgba(127,29,29,0.55)';
      ctx.fillRect(Math.round(o.x - 26), Math.round(o.footY - TT + 10), 52, TT - 20);
      ctx.strokeStyle = 'rgba(248,113,113,0.8)';
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(o.x - 26), Math.round(o.footY - TT + 10), 52, TT - 20);
    },
    STAIRS_NEXT: function (ctx, o) {
      drawShadow(ctx, o.x, o.footY, 30);
      drawPropOr(ctx, o, 'z1_stairs_next', 96, '#8d8270', o.reqFlag && !sysHasFlag(o.reqFlag) ? '#7f1d1d' : '#facc15');
    },
    STAIRS_DOWN: function (ctx, o) {
      drawShadow(ctx, o.x, o.footY, 30);
      drawPropOr(ctx, o, 'z1_stairs_down', 96, '#8d8270', '#38bdf8');
    },
    VILLAGE_GATE: function (ctx, o) {
      drawShadow(ctx, o.x, o.footY, 34);
      drawPropOr(ctx, o, 'z1_village_gate', 104, '#6b4a2e', '#4ade80');
    },
    TOWN_GATE: function (ctx, o) {
      drawShadow(ctx, o.x, o.footY, 34);
      drawPropOr(ctx, o, 'z1_town_gate', 104, '#8d8270', '#facc15');
    },
    FACILITY: function (ctx, o) {
      drawShadow(ctx, o.x, o.footY, o.fw * TT * 0.38);
      drawPropOr(ctx, o, o.prop, 120, '#6f5443', '#facc15');
    },
    WARP: function (ctx, o) {
      drawPropOr(ctx, o, 'z1_warp', 24, '#5a6b86', '#67e8f9');
    },
    ROOM_DOOR: function (ctx, o) {
      if (!o.prop) return; // pintunya bagian dari gambar bangunan
      drawPropOr(ctx, o, o.prop, 92, '#6b4a2e', '#3b2716');
    },
    MD_GATE: function (ctx, o) {
      if (isMdCover(o)) {
        kindImage('prop', 'z1_md_gate'); // sudah termuat saat batunya bergeser
        drawTieredProp(ctx, { name: o.cover || COVER_PROP, x: o.x, footY: o.footY, fw: 1 });
        if (isCoverHintOn(o)) drawCoverHint(ctx, o.x, o.footY, 1);
        return;
      }
      drawShadow(ctx, o.x, o.footY, 34);
      drawPropOr(ctx, o, 'z1_md_gate', 96, '#3f2a4f', '#c084fc');
    },
    MATERIAL: function (ctx, o) {
      drawGlint(ctx, o.x, o.footY - 8, 1, o);
    },
    PORTAL_EXIT: function (ctx, o) {
      const img = kindImage('prop', 'z1_portal');
      if (img) {
        ctx.drawImage(img, Math.round(o.x - img.width / 2), Math.round(o.footY - img.height));
        return;
      }
      const a = 0.6 + 0.25 * Math.sin(state.elapsed * 3);
      ctx.fillStyle = 'rgba(129,140,248,' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(o.x, o.footY - 40, 22, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(224,231,255,0.8)';
      ctx.beginPath();
      ctx.ellipse(o.x, o.footY - 40, 9, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    },
    DUNGEON_GATE: function (ctx, o) {
      drawShadow(ctx, o.x, o.footY, 34);
      const g = o.gateState || 'OPEN';
      if (g === 'SEALED') drawPropOr(ctx, o, 'z1_dungeon_gate_sealed', 104, '#334155', '#94a3b8');
      else if (g === 'OPEN') drawPropOr(ctx, o, 'z1_dungeon_gate', 104, '#3f2a4f', '#c084fc');
      else drawPropOr(ctx, o, 'z1_dungeon_gate', 104, '#3f3f46', '#f87171');
    }
  };

  TIERED_ENTITY_DRAW.CAMP = TIERED_ENTITY_DRAW.SAFE_SPOT;
  TIERED_ENTITY_DRAW.VILLAGE_EXIT = TIERED_ENTITY_DRAW.VILLAGE_GATE;
  TIERED_ENTITY_DRAW.MINI_DUNGEON_GATE = TIERED_ENTITY_DRAW.MD_GATE;

  const rowItems = [];
  const topItems = [];
  function sortByFoot(a, b) { return a.footY - b.footY; }

  // Lingkaran "!" (dunia dan minimap). r = jari-jari.
  function drawStoryMark(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = '#ea580c';
    ctx.fill();
    ctx.lineWidth = Math.max(1, r * 0.2);
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - r * 0.16, y - r * 0.58, r * 0.32, r * 0.72);
    ctx.fillRect(x - r * 0.16, y + r * 0.3, r * 0.32, r * 0.3);
  }

  // Label "Desa Singgah" di atas gerbang desa, gulungan di atas prasasti, dan "!" di atas sasaran cerita (peta
  // bertingkat).
  function drawTieredMarks(ctx, tm) {
    const bob = Math.sin(state.elapsed * 4.2) * 3;
    for (let i = 0; i < tm.objects.length; i++) {
      const o = tm.objects[i];
      if (o._visible === false) continue;
      let lift = o.type === 'BOSS' ? 180 : o.type === 'FACILITY' ? 210 : o.type === 'TRAP' ? 90 : 122;
      if (o.type === 'VILLAGE_GATE') {
        const label = 'Desa Singgah';
        const ly = o.footY - 134;
        ctx.font = sansFont('bold 20px');
        const w = Math.ceil(ctx.measureText(label).width) + 20;
        ctx.fillStyle = 'rgba(6,32,22,0.88)';
        ctx.fillRect(o.x - w / 2, ly - 16, w, 30);
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2;
        ctx.strokeRect(o.x - w / 2, ly - 16, w, 30);
        ctx.fillStyle = '#dcfce7';
        ctx.textAlign = 'center';
        ctx.fillText(label, o.x, ly + 6);
        lift = 172;
      } else if (hasScrollMark(o)) {
        // Tetap tampil sesudah dibaca; di atas label aksi saat pemain di sebelahnya. "!" selalu di atas gulungan.
        const up = state.nearbyObj === o ? 142 : o.noDraw ? 44 : 88;
        drawScrollMark(ctx, o.x, o.footY - up + (natureFull() ? bob : 0), 1);
        lift = up + 42;
      } else if (state.nearbyObj === o && o.type !== 'BOSS') {
        lift = 142; // di atas label aksi ("Bicara", "Periksa", ...)
      }
      if (o._story) drawStoryMark(ctx, o.x, o.footY - lift + bob, 17);
    }
  }

  function renderTiered() {
    const ctx = state.dom.ctx;
    const canvas = state.dom.canvas;
    const tm = tiered.map;
    if (!ctx || !canvas || !tm) return;
    const t0 = (global.performance && performance.now) ? performance.now() : 0;
    computeTieredView();
    const v = tiered.view;
    const k = v.k;
    const full = tiered.visualFx === 'FULL';
    const camX = Math.round(tiered.cam.x * k) / k; // kamera dibulatkan ke piksel perangkat utuh
    const camY = Math.round(tiered.cam.y * k) / k;
    const ov = 1 / k; // tumpang 1 piksel perangkat: tanpa garis sambungan antar ubin
    const st = tiered.stats;
    st.cellsDrawn = 0; st.propsDrawn = 0; st.entitiesDrawn = 0; st.topsDrawn = 0; st.lightsDrawn = 0; st.tiltBands = 0;
    st.cellsTotal = tm.w * tm.h; st.propsTotal = tm.props.length; st.entitiesTotal = tm.objects.length + 1;
    st.frames++;
    const dark = tm.light === 'DUNGEON';
    const indoor = tm.light === 'INDOOR';
    const bd = indoor ? {} : tm.backdrop || {};

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = dark ? '#030304' : indoor ? '#0f0b09' : '#0b0f14';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(k, 0, 0, k, 0, 0);

    // (1) Langit, diam. Hanya bila ada celah langit di layar (tepi utara atau sel kosong);
    // selain itu tanah menutup seluruh layar dan langit dilewati (hemat isi piksel).
    let skyVisible = camY < TT * (MAX_TIER + 1);
    if (!skyVisible) {
      const vr0 = Math.max(0, Math.floor(camY / TT) - 1);
      const vr1 = Math.min(tm.h - 1, Math.floor((camY + v.vh) / TT) + MAX_TIER + 1);
      const vc0 = Math.max(0, Math.floor(camX / TT) - 1);
      const vc1 = Math.min(tm.w - 1, Math.floor((camX + v.vw) / TT) + 1);
      for (let r = vr0; r <= vr1 && !skyVisible; r++) {
        if (!tm.voidRow[r]) continue;
        for (let c = vc0; c <= vc1; c++) if (tm.isVoid[r * tm.w + c]) { skyVisible = true; break; }
      }
    }
    st.skyDrawn = 0;
    if (!dark && bd.sky && skyVisible) {
      st.skyDrawn = 1;
      const sky = kindImage('bd', bd.sky);
      if (sky) {
        const s = Math.max(v.vw / sky.width, v.vh / sky.height);
        ctx.drawImage(sky, (v.vw - sky.width * s) / 2, (v.vh - sky.height * s) / 2, sky.width * s, sky.height * s);
      } else {
        ctx.fillStyle = '#86b6dd';
        ctx.fillRect(0, 0, v.vw, v.vh);
      }
    }
    // (2) Latar jauh: 0,3x gerak mendatar kamera; dasar pegunungan di tepi utara peta.
    if (!dark && bd.far) {
      const far = kindImage('bd', bd.far);
      if (far) {
        const fy = Math.round(TT * 1.5 - far.height / 2 - camY);
        if (fy < v.vh && fy + far.height > 0) {
          let fx = -((camX * 0.3) % far.width);
          if (fx > 0) fx -= far.width;
          for (; fx < v.vw; fx += far.width) ctx.drawImage(far, Math.round(fx), fy);
        }
      }
    }

    // (3) Dunia, diurutkan per baris utara ke selatan; area layar + margin 2 sel.
    ctx.setTransform(k, 0, 0, k, -camX * k, -camY * k);
    const c0 = Math.max(0, Math.floor(camX / TT) - VIEW_MARGIN);
    const c1 = Math.min(tm.w - 1, Math.floor((camX + v.vw) / TT) + VIEW_MARGIN);
    // Sel bertingkat digambar naik sampai 2 tingkat; muka tebing turun sampai 3 tingkat.
    const r0 = Math.max(0, Math.floor(camY / TT) - VIEW_MARGIN - 3);
    const r1 = Math.min(tm.h - 1, Math.floor((camY + v.vh) / TT) + VIEW_MARGIN + MAX_TIER);
    const xMin = camX - VIEW_MARGIN * TT, xMax = camX + v.vw + VIEW_MARGIN * TT;
    const foot = tieredPlayerFoot();
    const p = tiered.player;
    const frame = p.moving ? (Math.floor(p.walkPhase) % CHAR_SHEET_COLS) : 0;
    const playerItem = { kind: 'PLAYER', footY: foot.y, x: foot.x };
    topItems.length = 0;
    tm.blendLeft = false;
    tm.blendUntil = t0 + (isMapCovered() ? BLEND_COVERED_MS : tm.blendFrames++ < 30 ? 12 : BLEND_BUDGET_MS);
    const w = tm.w;
    for (let r = r0; r <= r1; r++) {
      const base = r * w;
      for (let c = c0; c <= c1; c++) {
        const i = base + c;
        if (tm.isVoid[i]) continue;
        if (dark && !tm.explored[i]) continue;
        drawTieredCell(ctx, tm, i, c, r, ov);
        st.cellsDrawn++;
      }
      drawTuftRow(ctx, r, xMin, xMax);
      rowItems.length = 0;
      forSittingBirds(r, function (b) { if (b.x > xMin && b.x < xMax) rowItems.push(b); });
      const props = tm.propsByRow[r];
      for (let j = 0; j < props.length; j++) {
        const it = props[j];
        if (it.x + it.fw * TT < xMin || it.x - it.fw * TT > xMax) continue;
        if (dark && !tm.explored[tIdx(tm, it.c, it.footRow)]) continue;
        rowItems.push(it);
      }
      const ents = tm.entsByRow[r];
      for (let j = 0; j < ents.length; j++) {
        const o = ents[j];
        if (o._visible === false) continue;
        if (o.x < xMin || o.x > xMax) continue;
        if (dark && !tm.explored[tIdx(tm, o.c, o.r)]) continue;
        rowItems.push(o);
      }
      if (foot.sortRow === r) rowItems.push(playerItem);
      if (rowItems.length > 1) rowItems.sort(sortByFoot);
      for (let j = 0; j < rowItems.length; j++) {
        const it = rowItems[j];
        if (it.kind === 'PROP') {
          drawTieredProp(ctx, it);
          st.propsDrawn++;
          if (it.top) topItems.push(it);
        } else if (it.mode === 'SIT') {
          drawBird(ctx, it);
        } else if (it === playerItem) {
          drawShadow(ctx, foot.x, foot.y, 24);
          drawCharSprite(ctx, 'sora', foot.x, foot.y, p.dir, frame);
          st.entitiesDrawn++;
        } else {
          drawTieredEntity(ctx, it);
          st.entitiesDrawn++;
          if (it.type === 'INSCRIPTION' && it.top && kindImage('prop', it.prop)) topItems.push(it);
        }
      }
    }

    // Penanda ketuk.
    if (tiered.tapMarker) {
      const m = tiered.tapMarker;
      const ratio = clamp(m.life / 0.9, 0, 1);
      ctx.strokeStyle = 'rgba(250,204,21,' + ratio.toFixed(2) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(m.x, m.y - 14, 26 * (1.2 - ratio * 0.4), 12 * (1.2 - ratio * 0.4), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // (4) Semua berkas _top di atas tokoh; memudar ke 40% saat pemain di bawahnya.
    const bodyX = foot.x, bodyY = foot.y - 44;
    let playerTopAlpha = 1;
    const dtFade = Math.min(0.1, tiered.lastDt || 0.016) * 6;
    for (let j = 0; j < topItems.length; j++) {
      const it = topItems[j];
      const img = kindImage('prop', it.top);
      const tw = img ? img.width : 128, th = img ? img.height : 192;
      const split = it.split || th;
      const left = it.x - tw / 2, topY = it.footY - th;
      const under = bodyX > left + 12 && bodyX < left + tw - 12 && bodyY > topY && bodyY < topY + split;
      const target = under ? TOP_FADE_ALPHA : 1;
      it.topAlpha += (target - it.topAlpha) * Math.min(1, dtFade);
      if (Math.abs(target - it.topAlpha) < 0.01) it.topAlpha = target;
      if (under) playerTopAlpha = Math.min(playerTopAlpha, it.topAlpha);
      ctx.globalAlpha = it.topAlpha;
      if (img) {
        ctx.drawImage(img, Math.round(left), Math.round(topY));
      } else {
        ctx.fillStyle = (it.def && it.def.color) || '#2c4526';
        ctx.beginPath();
        ctx.ellipse(it.x, topY + split * 0.55, tw * 0.45, split * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      st.topsDrawn++;
    }
    ctx.globalAlpha = 1;
    st.playerTopAlpha = playerTopAlpha;

    // Koordinat layar: awan, burung terbang, daun, lalu malam yang merata dan lampunya. Label, "!", teks, nama peta,
    // HUD, minimap, dan balon obrolan digambar sesudahnya atau di luar kanvas: tidak ikut gelap.
    const night = state.mood === 'NIGHT';
    const cam = { x: camX, y: camY, w: v.vw, h: v.vh };
    const lampList = full && !dark ? tm.lights.map(function (L) { return { x: L.x - camX, y: L.footY - L.lightY - camY }; }) : [];
    ctx.setTransform(k, 0, 0, k, 0, 0);
    drawNatureAir(ctx, cam);
    if (night) {
      fillNightTint(ctx, v.vw, v.vh);
      st.lightsDrawn = drawLampGlows(ctx, lampList, v.vw, v.vh, PROP_LIGHT_RADIUS);
      drawFireflies(ctx, cam);
    }
    ctx.setTransform(k, 0, 0, k, -camX * k, -camY * k);

    // Label interaksi & teks mengambang (koordinat dunia).
    if (state.nearbyObj && state.nearbyObj.footY !== undefined) {
      const o = state.nearbyObj;
      const label = actionLabel(o);
      const ly = o.footY - (o.type === 'TEST_BOSS' ? 120 : 92) - ((Math.sin(state.elapsed * 4.2) + 1) * 3);
      ctx.font = sansFont('bold 20px');
      const lw = Math.ceil(ctx.measureText(label).width) + 24;
      ctx.fillStyle = 'rgba(15,23,42,0.88)';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(o.x - lw / 2, ly - 22, lw, 34, 8);
      else ctx.rect(o.x - lw / 2, ly - 22, lw, 34);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.fillText(label, o.x, ly + 2);
    }
    drawTieredMarks(ctx, tm);
    drawBarks(ctx, tm, camX, v.vw);
    for (let j = state.floatingTexts.length - 1; j >= 0; j--) {
      const ft = state.floatingTexts[j];
      const a = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.font = sansFont('bold 22px');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000000';
      ctx.fillText(ft.text, ft.x + 2, ft.y - (1 - a) * 48 + 2);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y - (1 - a) * 48);
    }
    ctx.globalAlpha = 1;

    // (5) Cahaya: layar (bukan dunia).
    ctx.setTransform(k, 0, 0, k, 0, 0);
    if (dark) {
      renderTieredDarkness(ctx, v, camX, camY, foot, full);
    } else if (indoor) {
      ctx.fillStyle = INDOOR_TINT[state.timeOfDay];
      ctx.fillRect(0, 0, v.vw, v.vh);
    } else if (state.mood === 'DUSK') {
      drawDusk(ctx, v.vw, v.vh);
    } else if (full && !night) {
      ctx.drawImage(getLightOverlay('DAY'), 0, 0, v.vw, v.vh);
    }
    if (!night) {
      st.lightsDrawn = drawLampGlows(ctx, lampList, v.vw, v.vh, PROP_LIGHT_RADIUS);
      drawFireflies(ctx, cam);
    }

    // (6) Siluet latar depan: hanya di tepi (lebar <= 20% layar per sisi), maks 85%.
    if (Array.isArray(bd.fg) && bd.fg.length) drawTieredForeground(ctx, v, camX, tm.w * TT, bd.fg);

    // Kilat layar.
    if (state.flashAlpha > 0.01) {
      ctx.globalAlpha = state.flashAlpha;
      ctx.fillStyle = state.flashColor;
      ctx.fillRect(0, 0, v.vw, v.vh);
      ctx.globalAlpha = 1;
    }

    // (7) Tilt-shift: pita 15% atas & bawah dikaburkan bertahap (perkecil-perbesar, tanpa filter blur).
    if (full && !indoor) applyTiltShift(ctx, canvas);
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    if (t0) {
      const ms = performance.now() - t0;
      tiered.fps.renderMs = tiered.fps.renderMs ? tiered.fps.renderMs * 0.9 + ms * 0.1 : ms;
    }
  }

  function renderTieredDarkness(ctx, v, camX, camY, foot, full) {
    let cv = tiered.caches.dark;
    if (!cv) { cv = document.createElement('canvas'); tiered.caches.dark = cv; }
    const dw = Math.ceil(v.vw / 4), dh = Math.ceil(v.vh / 4);
    if (cv.width !== dw || cv.height !== dh) { cv.width = dw; cv.height = dh; }
    const g = cv.getContext('2d');
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, dw, dh);
    g.fillStyle = 'rgba(4,5,12,0.93)';
    g.fillRect(0, 0, dw, dh);
    g.globalCompositeOperation = 'destination-out';
    const flick = Math.sin(state.elapsed * 7.2) * 3 + Math.cos(state.elapsed * 12.6) * 1.4;
    const rad = Math.max(80, getLanternRadius() + flick) / 4;
    const px = (foot.x - camX) / 4, py = (foot.y - 40 - camY) / 4;
    const grad = g.createRadialGradient(px, py, rad * 0.15, px, py, rad);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(px, py, rad, 0, Math.PI * 2);
    g.fill();
    if (full) {
      const tm = tiered.map;
      for (let j = 0; j < tm.lights.length; j++) {
        const L = tm.lights[j];
        const sx = (L.x - camX) / 4, sy = (L.footY - L.lightY - camY) / 4, lr = PROP_LIGHT_RADIUS / 4;
        if (sx < -lr || sx > dw + lr || sy < -lr || sy > dh + lr) continue;
        const lg = g.createRadialGradient(sx, sy, 1, sx, sy, lr);
        lg.addColorStop(0, 'rgba(0,0,0,0.95)');
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = lg;
        g.fillRect(sx - lr, sy - lr, lr * 2, lr * 2);
      }
    }
    g.globalCompositeOperation = 'source-over';
    ctx.drawImage(cv, 0, 0, v.vw, v.vh);
  }

  // A3 (PE-6b): dahan depan menempel tepi layar. Geser = fungsi monoton dari posisi kamera X terhadap
  // lebar peta (0 di tepi barat, maks. di tepi timur), dibatasi 1/4 lebar dahan; tidak bergoyang dan
  // tidak bergerak sendiri saat diam. Lebar dahan maks. 20% layar: 60% bagian tengah tidak pernah tertutup.
  function drawTieredForeground(ctx, v, camX, mapW, names) {
    const maxW = v.vw * 0.2;
    const maxShift = maxW * 0.25;
    const span = Math.max(1, mapW - v.vw);
    const sway = maxShift * clamp(camX / span, 0, 1);
    tiered.stats.fgOffset = sway;
    ctx.globalAlpha = 0.85;
    for (let j = 0; j < names.length; j++) {
      const name = String(names[j]);
      // Sisi dari akhiran nama: _r = kanan, _b dan z1_fg_grass (rumput) = bawah, selain itu kiri.
      const side = /_r$/.test(name) ? 'R' : (/_(b|grass)$/.test(name) ? 'B' : 'L');
      const img = kindImage('bd', name);
      if (side === 'B') {
        const bh = v.vh * 0.14;
        if (img) ctx.drawImage(img, -sway, v.vh - bh, v.vw + maxShift, bh);
        else if (kindFailed('bd', name)) { ctx.fillStyle = '#0b120c'; ctx.fillRect(0, v.vh - bh * 0.4, v.vw, bh * 0.4); }
        continue;
      }
      // Berkas _r sudah menghadap tepi kanan (tidak dicerminkan). Dahan kanan bergeser ke arah yang sama
      // di layar (makin tampil saat kamera ke timur).
      const x = side === 'R' ? v.vw - maxW + maxShift - sway : -sway;
      if (img) ctx.drawImage(img, x, 0, maxW, v.vh);
      else if (kindFailed('bd', name)) { ctx.fillStyle = '#0b120c'; ctx.fillRect(side === 'R' ? v.vw - maxW * 0.35 : 0, 0, maxW * 0.35, v.vh); }
    }
    ctx.globalAlpha = 1;
  }

  // Tilt-shift murah: satu salinan kecil (1/3) dari pita atas & bawah, lalu diperbesar kembali
  // dalam beberapa irisan dengan alfa menurun ke arah tengah (tanpa filter blur, tanpa masker penuh).
  const TILT_SLICES = 4;
  function applyTiltShift(ctx, canvas) {
    const W = canvas.width, H = canvas.height;
    const band = Math.max(4, Math.round(H * TILT_BAND));
    const f = 3; // perkecil 1/3 lalu perbesar = kabur ~3 px di tepi, memudar ke 0 di dalam pita
    let c = tiered.caches.tilt;
    if (!c || c.W !== W || c.H !== H) {
      c = { W: W, H: H, band: band, small: document.createElement('canvas') };
      c.sw = Math.max(1, Math.ceil(W / f));
      c.sh = Math.max(1, Math.ceil(band / f));
      c.small.width = c.sw;
      c.small.height = c.sh * 2;
      c.sctx = c.small.getContext('2d');
      tiered.caches.tilt = c;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = c.sctx;
    g.imageSmoothingEnabled = true;
    g.globalCompositeOperation = 'copy';
    g.drawImage(canvas, 0, 0, W, band, 0, 0, c.sw, c.sh);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(canvas, 0, H - band, W, band, 0, c.sh, c.sw, c.sh);
    ctx.imageSmoothingEnabled = true;
    const sliceSrc = c.sh / TILT_SLICES, sliceDst = band / TILT_SLICES;
    for (let i = 0; i < TILT_SLICES; i++) {
      ctx.globalAlpha = 1 - i / TILT_SLICES; // tepi luar 100%, memudar ke dalam
      // pita atas: irisan i dari tepi atas
      ctx.drawImage(c.small, 0, i * sliceSrc, c.sw, sliceSrc, 0, i * sliceDst, W, sliceDst);
      // pita bawah: irisan i dari tepi bawah
      ctx.drawImage(c.small, 0, c.sh * 2 - (i + 1) * sliceSrc, c.sw, sliceSrc, 0, H - (i + 1) * sliceDst, W, sliceDst);
    }
    ctx.globalAlpha = 1;
    tiered.stats.tiltBands = 2;
  }

  // Penanda jalan keluar di minimap bertingkat: bentuk dan warna berbeda per jenis (FIX-3).
  const MINIMAP_MARKS = {
    STAIRS_NEXT: { shape: 'UP', color: '#facc15' },
    STAIRS_DOWN: { shape: 'DOWN', color: '#38bdf8' },
    VILLAGE_GATE: { shape: 'HOUSE', color: '#4ade80' },
    VILLAGE_EXIT: { shape: 'HOUSE', color: '#4ade80' },
    TOWN_GATE: { shape: 'HOUSE', color: '#4ade80' },
    DUNGEON_GATE: { shape: 'DIAMOND', color: '#c084fc' },
    PORTAL_EXIT: { shape: 'RING', color: '#f472b6' }
  };
  const MARK_POINTS = {
    UP: [[0, -1], [1, 0.8], [-1, 0.8]],
    DOWN: [[0, 1], [1, -0.8], [-1, -0.8]],
    HOUSE: [[0, -1], [1, -0.1], [0.75, -0.1], [0.75, 0.9], [-0.75, 0.9], [-0.75, -0.1], [-1, -0.1]],
    DIAMOND: [[0, -1.1], [1, 0], [0, 1.1], [-1, 0]]
  };

  function drawMinimapMark(ctx, mark, x, y, r) {
    ctx.beginPath();
    if (mark.shape === 'RING') {
      ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#000000';
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = mark.color;
      ctx.stroke();
      return;
    }
    MARK_POINTS[mark.shape].forEach(function (p, i) {
      if (i) ctx.lineTo(x + p[0] * r, y + p[1] * r);
      else ctx.moveTo(x + p[0] * r, y + p[1] * r);
    });
    ctx.closePath();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
    ctx.fillStyle = mark.color;
    ctx.fill();
  }

  // Daftar penanda yang tampil: { id, kind: jenis objek | 'STORY', c, r } (jalan keluar dan sasaran cerita).
  function minimapMarks() {
    const out = [];
    state.objects.forEach(function (o) {
      if (!isOnMinimap(o)) return;
      if (MINIMAP_MARKS[o.type]) out.push({ id: o.id, kind: o.type, c: o.c, r: o.r });
      if (o._story) out.push({ id: o.id, kind: 'STORY', c: o.c, r: o.r });
    });
    return out;
  }

  // Mini-map peta bertingkat: satu piksel per sel, dibangun ulang hanya bila berubah.
  function renderTieredMinimap() {
    const tm = tiered.map;
    const mctx = state.dom.minimapCtx;
    const mm = state.dom.minimap;
    if (!tm || !mctx || !mm) return;
    if (!tm.minimap || tm.minimapDirty) {
      const cv = tm.minimap || document.createElement('canvas');
      cv.width = tm.w; cv.height = tm.h;
      const g = cv.getContext('2d');
      const data = g.createImageData(tm.w, tm.h);
      const dark = tm.light === 'DUNGEON';
      const shape = state.explore ? minimapShape(tm.w, tm.h, function (i) { return tPassable(tm, i); }) : null;
      const tone = function (h) { return h === 2 ? [150, 190, 110] : h === 1 ? [105, 150, 80] : [70, 110, 60]; };
      for (let i = 0; i < tm.w * tm.h; i++) {
        let col = null;
        if (shape && (!shape[i] || !isCellExplored(i % tm.w, Math.floor(i / tm.w)))) col = null;
        else if (shape && shape[i] === 2) {
          // Lubang kecil: warna lantai di sebelah kirinya.
          let j = i;
          while (shape[j] === 2) j--;
          col = tone(tm.height[j]);
        }
        else if (dark && !tm.explored[i]) col = null;
        else if (tm.isVoid[i]) col = [70, 110, 160];
        else if (tm.stairBottom[i] || tm.stairTop[i]) col = [168, 162, 148]; // netral: kuning dipakai STAIRS_NEXT
        else if (tm.block[i] || !tm.walk[i]) col = [40, 52, 40];
        else col = tone(tm.height[i]);
        const o = i * 4;
        if (col) { data.data[o] = col[0]; data.data[o + 1] = col[1]; data.data[o + 2] = col[2]; data.data[o + 3] = 255; }
      }
      g.putImageData(data, 0, 0);
      tm.minimap = cv;
      tm.minimapDirty = false;
    }
    const mw = mm.width, mh = mm.height;
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.imageSmoothingEnabled = false;
    mctx.fillStyle = '#070b14';
    mctx.fillRect(0, 0, mw, mh);
    // Pinggiran 3 piksel, kecuali bila tanpa pinggiran tiap sel dapat satu piksel utuh (peta 96 sel di minimap 96 piksel).
    const pad = Math.max(tm.w / mw, tm.h / mh) <= 1 && Math.min((mw - 6) / tm.w, (mh - 6) / tm.h) < 1 ? 0 : 6;
    const s = Math.min((mw - pad) / tm.w, (mh - pad) / tm.h);
    const ox = (mw - tm.w * s) / 2, oy = (mh - tm.h * s) / 2;
    if (s < 1) mctx.imageSmoothingEnabled = true; // peta uji > 96: kurang dari satu piksel per sel, jangan ada lorong hilang
    mctx.drawImage(tm.minimap, ox, oy, tm.w * s, tm.h * s);
    const marks = minimapMarks();
    // Jalan keluar dulu, "!" di atasnya (digeser ke atas bila menumpuk dengan penanda jalan keluar).
    marks.forEach(function (m) {
      if (m.kind === 'STORY') return;
      drawMinimapMark(mctx, MINIMAP_MARKS[m.kind], clamp(ox + (m.c + 0.5) * s, 6, mw - 6), clamp(oy + (m.r + 0.5) * s, 6, mh - 6), 4.5);
    });
    marks.forEach(function (m) {
      if (m.kind !== 'STORY') return;
      const stacked = marks.some(function (x) { return x !== m && x.id === m.id; });
      drawStoryMark(mctx, clamp(ox + (m.c + 0.5) * s + (stacked ? 6 : 0), 6, mw - 6),
        clamp(oy + (m.r + 0.5) * s - (stacked ? 6 : 0), 6, mh - 6), 5);
    });
    const p = tiered.player;
    mctx.fillStyle = '#38bdf8';
    mctx.beginPath();
    mctx.arc(ox + (p.c + 0.5) * s, oy + (p.r + 0.5) * s, 3, 0, Math.PI * 2);
    mctx.fill();
    mctx.strokeStyle = 'rgba(148,163,184,0.42)';
    mctx.strokeRect(0.5, 0.5, mw - 1, mh - 1);
  }

  // ---------- Ketuk untuk berjalan (peta bertingkat) ----------
  function tieredScreenToCell(clientX, clientY) {
    const tm = tiered.map;
    const canvas = state.dom.canvas;
    const rect = canvas.getBoundingClientRect();
    const scale = LOGICAL_W / Math.max(1, rect.width);
    const camX = tiered.cam.x, camY = tiered.cam.y;
    const lx = (clientX - rect.left) * scale + camX;
    const ly = (clientY - rect.top) * scale + camY;
    for (let t = MAX_TIER; t >= 0; t--) {
      const c = Math.floor(lx / TT);
      const r = Math.floor((ly + t * TL) / TT);
      const i = tIdx(tm, c, r);
      if (i >= 0 && !tm.isVoid[i] && tm.height[i] === t) return { c: c, r: r, x: lx, y: ly };
    }
    return null;
  }

  function personInFrontAt(tm, hit) {
    return tm.objects.find(function (o) {
      return o.type === 'NPC' && o._visible !== false && Math.abs(hit.x - o.x) <= 24 && hit.y <= o.footY && hit.y >= o.footY - 88;
    }) || null;
  }

  function tieredTap(e, useOnly) {
    const tm = tiered.map;
    const p = tiered.player;
    const hit = tieredScreenToCell(e.clientX, e.clientY);
    if (!hit) return;
    const ins = getSoraInsight();
    // Yang sedang melangkah juga bisa diketuk di sel asalnya.
    let obj = tieredObjectAt(hit.c, hit.r) || tm.actors.find(function (o) {
      return o.step && o._visible !== false && o.step.fc === hit.c && o.step.fr === hit.r;
    }) || null;
    // Orang di depan bangunan: kepala dan badannya menutupi sel bangunan. Yang diketuk = yang tampak.
    if (obj && obj.fw * obj.fh > 1) obj = personInFrontAt(tm, hit) || obj;
    const tappable = obj && isObjectInteractable(obj, ins) ? obj : null;
    const face = tappable && !p.moving && tm.height[tIdx(tm, tappable.c, tappable.r)] === tm.height[tIdx(tm, p.c, p.r)]
      ? dirToObject(tappable, p.c, p.r, p.dir) : null;
    if (face) {
      if (isSafeMapType(tm.mapType)) p.dir = face; // tombol aksi sesudahnya tetap menunjuk yang diketuk
      state.nearbyObj = tappable;
      executeContextAction();
      return;
    }
    if (useOnly) return;
    const path = tappable ? tieredPathTo(0, 0, tappable) : tieredPathTo(hit.c, hit.r, null);
    if (!path) return;
    tiered.path = path;
    tiered.autoTarget = tappable;
    tiered.tapWalking = true;
    const hi = tIdx(tm, hit.c, hit.r);
    tiered.tapMarker = { x: hit.c * TT + TT / 2, y: (hit.r + 1) * TT - tm.height[hi] * TL, life: 0.9 };
  }

  // ---------- FPS (tombol TES "Tampilkan FPS") ----------
  function updateFpsCounter(realDt) {
    const f = tiered.fps;
    f.frames++;
    f.acc += realDt;
    if (f.acc >= 0.5) {
      f.value = Math.round(f.frames / f.acc);
      f.frames = 0;
      f.acc = 0;
      if (tiered.showFps) {
        const el = getFpsElement();
        el.textContent = f.value + ' fps' + (state.engine === 'TIERED' ? ' · ' + tiered.fps.renderMs.toFixed(1) + ' ms · ' + tiered.visualFx : '');
      }
    }
  }

  function getFpsElement() {
    let el = document.getElementById('roam-fps');
    if (!el) {
      el = document.createElement('div');
      el.id = 'roam-fps';
      Object.assign(el.style, {
        position: 'absolute', right: '8px', top: '34px', zIndex: '55', padding: '2px 6px',
        borderRadius: '4px', background: 'rgba(0,0,0,0.65)', color: '#86efac',
        font: '600 12px var(--sans)', pointerEvents: 'none'
      });
      (document.getElementById('screen-roaming') || document.body).appendChild(el);
    }
    return el;
  }

  function setShowFps(on) {
    tiered.showFps = Boolean(on);
    const el = getFpsElement();
    el.hidden = !tiered.showFps;
    el.textContent = tiered.fps.value ? tiered.fps.value + ' fps' : '... fps';
    return tiered.showFps;
  }

  // ---------- Masuk peta bertingkat ----------
  function startTieredMap(cfg, mapId) {
    const sistem = getSistem();
    const tm = parseTieredMap(getTieredSource(mapId));
    state.engine = 'TIERED';
    tiered.map = tm;
    state.config = cfg;
    state.floor = tm.floor;
    state.zone = tm.zone;
    state.mapType = tm.mapType;
    state.customMapId = tm.id;
    state.mdMapId = null;

    const safeInfo = isSafeMapType(tm.mapType) ? getSafeMapInfo(tm.id) : null;
    if (safeInfo) {
      if (callSistem('enterSafeMap', tm.id, { keepPouch: Boolean(cfg.viaRoom) }) === null && typeof sistem.autoRefillPouch === 'function') sistem.autoRefillPouch();
    } else {
      callSistem('setLocation', { floor: tm.floor, zone: tm.zone, locationType: tm.mapType });
    }

    if (!bindDOM()) return;
    resizeCanvas();

    state.cols = tm.w;
    state.rows = tm.h;
    state.grid = [];
    state.objects = tm.objects;
    state.props = [];
    state.torches = [];
    state.spawns = tm.spawns;
    applyUsedObjectMarks();

    let sp = null;
    const sv = cfg.spawn;
    if (typeof sv === 'string' && tm.spawns[sv]) sp = tm.spawns[sv];
    else if (sv && typeof sv === 'object') {
      const c = Math.floor(Number(sv.col)), r = Math.floor(Number(sv.row));
      const d = String(sv.dir || 'UP').toUpperCase();
      // Zona Lantai, kota, dan desa: posisi save dari bentuk peta lama bisa jatuh di balik penghadang atau di tempat
      // terkurung; sel yang belum bisa dicapai dari titik masuk memakai spawns.default.
      const def = tm.spawns.default;
      const checked = tm.mapType === 'FLOOR' || isSafeMapType(tm.mapType);
      if (tPassable(tm, tIdx(tm, c, r)) && (!checked || tieredFlood(tm, def.c, def.r)[tIdx(tm, c, r)])) {
        sp = { c: c, r: r, dir: DIR_VEC[d] ? d : 'UP' };
      }
    }
    if (!sp) sp = tm.spawns.default;
    const p = tiered.player;
    p.c = sp.c; p.r = sp.r; p.tier = tm.height[tIdx(tm, sp.c, sp.r)];
    p.dir = sp.dir || 'UP';
    p.moving = false; p.t = 0; p.walkPhase = 0; p.steps = 0;
    tiered.queuedDir = null;
    tiered.path = [];
    tiered.autoTarget = null;
    tiered.tapMarker = null;
    tiered.visualFx = getVisualFx();
    tm.props.forEach(function (it) { it.topAlpha = 1; });
    if (cfg.resume) calmMonstersNearResume(tm);
    if (tm.light === 'DUNGEON') markExploredAround(tm, p.c, p.r);
    beginExplore(tm.id, tm.mapType, tm.w, tm.h);
    exploreAround(p.c, p.r); // sebelum recordPosition: ikut tersimpan

    state.inputDirs = { UP: false, DOWN: false, LEFT: false, RIGHT: false };
    state.movePath = [];
    state.tapMarker = null;
    state.autoInteractTarget = null;
    state.danger = 0;
    state.graceSteps = 1.6;
    state.wasInVillage = false;
    state.nearbyObj = null;
    state.floatingTexts = [];
    state.companions = [];
    state.particles = [];

    updateDangerUI();
    updateActionButton();
    computeTieredView();
    updateTieredCamera(0, true);
    beginNature();
    injectDevTools();
    uiUpdateHUD();
    playBGM(tm.bgm || (isSafeMapType(tm.mapType) ? 'town' : 'explore'));

    state.active = true;
    state.paused = false;
    state.lastTime = 0;
    if (state.rafId) global.cancelAnimationFrame(state.rafId);
    state.rafId = global.requestAnimationFrame(loop);

    recordPosition();
  }

  // Tombol TES: buka peta uji bertingkat (butuh permainan aktif, sama seperti tombol kota/desa).
  function openTieredTestMap(mapId) {
    if (!global.Sistem || !global.Sistem.state) {
      uiToast('Mulai game baru atau muat save dulu.', 'warn');
      return;
    }
    const panel = document.getElementById('dev-panel');
    if (panel) panel.hidden = true;
    if (global.UI && typeof global.UI.switchScreen === 'function') global.UI.switchScreen('ROAMING');
    Roaming.start({ mapId: mapId, spawn: 'default', noCard: true });
    const tm = tiered.map;
    if (tm && tm.id === mapId) {
      uiToast('Tes: ' + tm.name + ' (' + tm.w + 'x' + tm.h + ', ' + tiered.visualFx + ')', 'info');
    }
  }

  // PE-6b: peta uji objek (test_obj) selalu dibuka bersih: tanda objek & checkpoint uji dibuang,
  // party dungeon dibubarkan (Safe Spot memilih party sendiri).
  function openObjectTestMap() {
    if (!global.Sistem || !global.Sistem.state) {
      uiToast('Mulai game baru atau muat save dulu.', 'warn');
      return;
    }
    if (!getTieredSource('test_obj')) {
      uiToast('Peta uji test_obj belum dimuat (peta_z1.js).', 'warn');
      return;
    }
    callSistem('forgetTestMapObjects', 'test_obj');
    const w = global.Sistem.state.world;
    if (w.checkpoint && isTestMapId(w.checkpoint.mapId)) callSistem('clearCheckpoint');
    openTieredTestMap('test_obj');
  }

  const TEST_FLAGS = ['TEST_DOOR', 'TEST_BLOCK_CLEARED', 'TEST_TRAP_CLEARED', 'TEST_NPC_ON', 'TEST_NPC_OFF', 'TEST_STAIRS'];

  // Panel kecil flag uji: tiap tombol membalik flag lewat Sistem.setFlag (termasuk false).
  function openTestFlagPanel() {
    const S = global.Sistem;
    if (!S || !S.state || typeof S.setFlag !== 'function') {
      uiToast('Mulai game baru atau muat save dulu.', 'warn');
      return;
    }
    const panel = document.getElementById('dev-panel');
    if (panel) panel.hidden = true;
    let box = document.getElementById('roam-test-flags');
    if (box) box.remove();
    box = document.createElement('div');
    box.id = 'roam-test-flags';
    Object.assign(box.style, {
      position: 'fixed', left: '50%', top: '64px', transform: 'translateX(-50%)', zIndex: '9997',
      background: 'rgba(15,23,42,0.95)', border: '1px solid #475569', borderRadius: '10px',
      padding: '10px', display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '230px',
      font: '600 13px var(--sans)', color: '#e2e8f0'
    });
    function render() {
      box.innerHTML = '<div style="color:#facc15;font-size:11px;letter-spacing:1px">FLAG UJI (PE-6b)</div>';
      TEST_FLAGS.forEach(function (k) {
        const on = Boolean(S.hasFlag(k));
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.flag = k;
        b.textContent = (on ? 'ON  ' : 'OFF ') + k;
        Object.assign(b.style, {
          padding: '8px', borderRadius: '6px', border: 'none', cursor: 'pointer', textAlign: 'left',
          background: on ? '#166534' : '#334155', color: '#f8fafc', font: 'inherit'
        });
        b.onclick = function () {
          S.setFlag(k, !S.hasFlag(k));
          if (state.active) refreshObjects();
          render();
        };
        box.appendChild(b);
      });
      const close = document.createElement('button');
      close.type = 'button';
      close.dataset.close = '1';
      close.textContent = 'Tutup';
      Object.assign(close.style, { padding: '8px', borderRadius: '6px', border: '1px solid #64748b', background: 'transparent', color: '#cbd5e1', font: 'inherit' });
      close.onclick = function () { box.remove(); };
      box.appendChild(close);
    }
    render();
    document.body.appendChild(box);
  }

  // PE-9a-1: flag yang kelak dinyalakan naskah Arc 1, untuk menguji peta sebelum naskahnya ada.
  const STORY_TEST_FLAGS = ['SEEN_z1_f1_plains_adapt', 'SEEN_z1_f1_plains_rescue', 'SEEN_z1_f2_village_night',
    'F2_PASS_CLEARED', 'F3_PATH_CLEARED', 'F4_GATE_CLEARED', 'L5_GATEKEEPER_CLEARED', 'L5_BOSS_CLEARED'];

  // PE-9b: flag Arc 2 (Lantai 6-10) per tombol; naskahnya belum ada.
  const STORY_SKIP_BUTTONS = [
    ['Tes: lewati cerita L6', ['F6_RESCUE_STARTED']],
    ['Tes: lewati cerita L7', ['F7_MBOSS_CLEARED']],
    ['Tes: lewati cerita L8', ['F8_INN_RESTED']],
    ['Tes: lewati cerita L9', ['F9_CRISIS_CLEARED', 'F9_READY_L10']],
    ['Tes: buka pintu Labirin', ['L10_PUZZLE_CLEARED', 'L10_GATEKEEPER_CLEARED']]
  ];

  // Tombol TES yang mengubah save lewat Sistem; peta yang sedang dibuka langsung menyesuaikan.
  function storyDevAction(run) {
    return function () {
      const S = global.Sistem;
      if (!S || !S.state) {
        uiToast('Mulai game baru atau muat save dulu.', 'warn');
        return;
      }
      const msg = run(S);
      if (state.active) {
        refreshObjects();
        if (!state.hold && !state.paused) checkHiddenNearby();
      }
      uiUpdateHUD();
      uiToast(msg, 'info');
    };
  }

  function registerTieredDevActions() {
    if (!global.UI || typeof global.UI.registerDevAction !== 'function') return;
    global.UI.registerDevAction('Peta uji test_f1', function () { openTieredTestMap('test_f1'); });
    global.UI.registerDevAction('Peta uji test_big', function () { openTieredTestMap('test_big'); });
    Object.keys(STRESS_MAPS).forEach(function (id) {
      global.UI.registerDevAction('Stress test ' + id, function () { openTieredTestMap(id); });
    });
    global.UI.registerDevAction('Stress test: ulang hitungan FPS', function () {
      if (!onStressMap()) { uiToast('Buka test_96, test_128, atau test_160 dulu.', 'warn'); return; }
      resetStressCount();
      uiToast('Hitungan FPS diulang.', 'info');
    });
    global.UI.registerDevAction('Stress test: ganti FULL/LITE', function () {
      uiToast('Efek visual: ' + setVisualFx(getVisualFx() === 'FULL' ? 'LITE' : 'FULL'), 'info');
    });
    global.UI.registerDevAction('Stress test: monster tidak memicu tempur', function () {
      stress.calm = !stress.calm;
      drawStressHud();
      uiToast('Tempur di peta stress test: ' + (stress.calm ? 'MATI (monster tetap mengejar)' : 'nyala'), 'info');
    });
    global.UI.registerDevAction('Buka peta uji objek', openObjectTestMap);
    global.UI.registerDevAction('Nyalakan/Matikan flag uji TEST_*', openTestFlagPanel);
    global.UI.registerDevAction('Nyalakan flag cerita', storyDevAction(function (S) {
      STORY_TEST_FLAGS.forEach(function (k) { S.setFlag(k, true); });
      return STORY_TEST_FLAGS.length + ' flag cerita menyala.';
    }));
    STORY_SKIP_BUTTONS.forEach(function (b) {
      global.UI.registerDevAction(b[0], storyDevAction(function (S) {
        b[1].forEach(function (k) { S.setFlag(k, true); });
        return b[0] + ' (' + b[1].join(', ') + ' menyala).';
      }));
    });
    global.UI.registerDevAction('Buka gerbang md_z1_1 (khusus tes)', storyDevAction(function (S) {
      const res = S.devUnlockMiniDungeon('md_z1_1');
      return res.ok ? 'Tes: gerbang ' + res.name + ' (Lantai ' + res.floor + ') terbuka.' : res.message;
    }));
    global.UI.registerDevAction('Sora Insight +10 (khusus tes)', storyDevAction(function (S) {
      return 'Tes: Insight Sora sekarang ' + S.devAddInsight(10).ins + '.';
    }));
    global.UI.registerDevAction('Tampilkan FPS', function () {
      const on = setShowFps(!tiered.showFps);
      uiToast('FPS: ' + (on ? 'tampil' : 'sembunyi'), 'info');
    });
    global.UI.registerDevAction('Efek visual: Penuh/Ringan', function () {
      const v = setVisualFx(getVisualFx() === 'FULL' ? 'LITE' : 'FULL');
      uiToast('Efek visual: ' + (v === 'FULL' ? 'Penuh' : 'Ringan'), 'info');
    });
  }

  // ==========================================================================
  // 13c. WAKTU (P0 v3.12 D78, Bab 8.5b) DAN GERAK ALAM (Bab 8.2d, D88)
  // --------------------------------------------------------------------------
  // Waktu hanya DIBACA dari world.timeOfDay: saat peta dimulai dan setiap kali kendali kembali ke pemain.
  // state.mood = suasana yang digambar: DAY | DUSK | NIGHT | DUNGEON | INDOOR.
  // ==========================================================================
  // >>> SETELAN PEKAT MALAM (satu-satunya tempat): lapisan biru rata di atas peta. alpha 0 = seperti siang, 1 = biru penuh.
  const NIGHT_TINT = { r: 14, g: 28, b: 92, alpha: 0.42 };
  // Senja untuk efek visual LITE: warna rata (FULL memakai gradasi getLightOverlay).
  const DUSK_TINT_LITE = 'rgba(140,72,44,0.18)';
  // Cahaya lamp_post / torch: kekuatan dan jari-jari (kali jari-jari biasa). Malam lebih terang.
  const LAMP_GLOW = { alpha: 0.85, radius: 1 };
  const LAMP_GLOW_NIGHT = { alpha: 1, radius: 1.75 };

  // Field peta light = suasana bawaan; baris = light, kolom = waktu dunia.
  const LIGHT_MOOD = {
    DAY: { DAY: 'DAY', DUSK: 'DUSK', NIGHT: 'NIGHT' },
    DUSK: { DAY: 'DUSK', DUSK: 'DUSK', NIGHT: 'NIGHT' },
    DUNGEON: { DAY: 'DUNGEON', DUSK: 'DUNGEON', NIGHT: 'DUNGEON' },
    INDOOR: { DAY: 'INDOOR', DUSK: 'INDOOR', NIGHT: 'INDOOR' }
  };
  // Ruangan dalam: cahaya hangat rata (FULL dan LITE); senja dan malam hanya sedikit lebih pekat.
  const INDOOR_TINT = { DAY: 'rgba(255,176,96,0.10)', DUSK: 'rgba(214,118,52,0.16)', NIGHT: 'rgba(150,78,44,0.24)' };

  // Peta generator (mesin lama) tidak punya field light: dungeon = DUNGEON, selain itu DAY.
  function currentMapLight() {
    if (state.engine === 'TIERED' && tiered.map) return tiered.map.light;
    return isDungeonScale(state.mapType) ? 'DUNGEON' : 'DAY';
  }

  function syncTimeOfDay() {
    const S = getSistem();
    const t = S.state && S.state.world ? S.state.world.timeOfDay : null;
    state.timeOfDay = t === 'DUSK' || t === 'NIGHT' ? t : 'DAY';
    state.mood = LIGHT_MOOD[currentMapLight()][state.timeOfDay];
    updatePlaceUI();
  }

  // Malam: satu isian rata selebar layar (tanpa kabut, lentera, atau pengurangan jarak pandang).
  function fillNightTint(ctx, w, h) {
    ctx.fillStyle = 'rgba(' + NIGHT_TINT.r + ',' + NIGHT_TINT.g + ',' + NIGHT_TINT.b + ',' + NIGHT_TINT.alpha + ')';
    ctx.fillRect(0, 0, w, h);
  }

  // Cahaya lampu (koordinat layar). list = [{ x, y }] pusat nyala. Mengembalikan jumlah yang digambar.
  function drawLampGlows(ctx, list, w, h, baseRadius) {
    const cfg = state.mood === 'NIGHT' ? LAMP_GLOW_NIGHT : LAMP_GLOW;
    const glow = getGlowSprite();
    const flick = Math.sin(state.elapsed * 7.1) * 0.06 + Math.cos(state.elapsed * 11.3) * 0.04;
    const rad = baseRadius * cfg.radius * (1 + flick);
    let drawn = 0;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = cfg.alpha;
    for (let i = 0; i < list.length; i++) {
      const L = list[i];
      if (L.x < -rad || L.x > w + rad || L.y < -rad || L.y > h + rad) continue;
      ctx.drawImage(glow, L.x - rad, L.y - rad, rad * 2, rad * 2);
      drawn++;
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    return drawn;
  }

  // ---------- Gerak alam: hiasan di lantai, kota, dan desa ----------
  // Tidak bisa dipakai, tidak menghalangi, tidak masuk save. Acaknya sendiri (benih = ID peta), tidak pernah
  // memakai Math.random permainan. Waktunya (nature.t) hanya maju selama peta berjalan: tempur, adegan, kotak
  // quest, dan layar tidak aktif menghentikannya.
  const NATURE_LEAVES = 24, NATURE_FIREFLIES = 28, NATURE_CLOUDS = 2; // FULL; LITE = separuh daun dan kunang-kunang
  const TUFT_SHARE = 0.34, TUFT_SHARE_SMALL = 0.42; // bagian petak rumput berumpun; SMALL: peta < 80 petak rumput (kota, desa)
  const BIRD_SCARE = 2.6;       // sel: burung terbang bila pemain sedekat ini
  const BIRD_FLY_TIME = 1.5;
  const BIRD_AWAY_TIME = 8;     // detik sebelum burung boleh kembali (selalu di luar layar)
  const TUFT_FRAMES = 7, TUFT_KINDS = 3, TUFT_W = 40, TUFT_H = 30;
  const BIRD_W = 40, BIRD_H = 30;
  const GRASS_TILES = { z1_grass_a: true, z1_grass_b: true, z1_flowers: true };

  const nature = { on: false, t: 0, u: 1, cellW: 64, cellH: 64, tuftRows: [], birds: [], leaves: [], flies: [], clouds: [], art: null };

  function natureFull() { return tiered.visualFx !== 'LITE'; }

  function natureCanvas(w, h, paint) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    paint(cv.getContext('2d'));
    return cv;
  }

  // Gambar kecil dibuat sekali.
  function getNatureArt() {
    if (nature.art) return nature.art;
    const art = {};
    // Rumpun rumput: baris = bentuk, kolom = kemiringan (kiri ke kanan). Digambar 2x agar tajam.
    art.tuft = natureCanvas(TUFT_W * 2 * TUFT_FRAMES, TUFT_H * 2 * TUFT_KINDS, function (g) {
      const rng = createRNG(4711);
      // Lebih hijau dan segar daripada ubin grass di bawahnya, agar rumpunnya jelas.
      const greens = ['#3a7024', '#4c8c2a', '#65a834', '#8cc448'];
      g.scale(2, 2);
      g.lineCap = 'round';
      for (let k = 0; k < TUFT_KINDS; k++) {
        const blades = [];
        for (let b = 0; b < 8; b++) {
          blades.push({ x: 11 + rng() * 18, h: 10 + rng() * 12, lean: (rng() - 0.5) * 9, col: greens[Math.floor(rng() * 4)], w: 1.8 + rng() * 0.9 });
        }
        for (let f = 0; f < TUFT_FRAMES; f++) {
          const bend = (f / (TUFT_FRAMES - 1) - 0.5) * 9;
          const ox = f * TUFT_W, oy = k * TUFT_H + TUFT_H - 2;
          blades.forEach(function (b) {
            const tip = b.lean + bend * (b.h / 20);
            g.strokeStyle = b.col;
            g.lineWidth = b.w;
            g.beginPath();
            g.moveTo(ox + b.x, oy);
            g.quadraticCurveTo(ox + b.x + tip * 0.25, oy - b.h * 0.6, ox + b.x + tip, oy - b.h);
            g.stroke();
          });
        }
      }
    });
    art.leaf = natureCanvas(16 * 4, 16, function (g) {
      ['#8fae4a', '#c7a23c', '#b9792f', '#6f9a45'].forEach(function (col, i) {
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(i * 16 + 1.5, 8);
        g.quadraticCurveTo(i * 16 + 7, 1.5, i * 16 + 14.5, 8);
        g.quadraticCurveTo(i * 16 + 7, 14.5, i * 16 + 1.5, 8);
        g.fill();
        g.strokeStyle = 'rgba(40,40,16,0.45)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(i * 16 + 2, 8);
        g.lineTo(i * 16 + 13, 8);
        g.stroke();
      });
    });
    // Kunang-kunang: titik hijau redup tanpa bintang, tanpa bayangan (beda jelas dari kilauan).
    art.fly = natureCanvas(24, 24, function (g) {
      const grad = g.createRadialGradient(12, 12, 0.5, 12, 12, 11);
      grad.addColorStop(0, 'rgba(232,255,150,1)');
      grad.addColorStop(0.18, 'rgba(196,240,90,0.85)');
      grad.addColorStop(0.4, 'rgba(160,220,70,0.22)');
      grad.addColorStop(1, 'rgba(140,210,60,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 24, 24);
    });
    art.cloud = natureCanvas(140, 88, function (g) {
      [[44, 46, 40], [78, 36, 34], [98, 52, 38], [66, 56, 32]].forEach(function (b) {
        const grad = g.createRadialGradient(b[0], b[1], 2, b[0], b[1], b[2]);
        grad.addColorStop(0, 'rgba(12,18,36,0.11)');
        grad.addColorStop(0.55, 'rgba(12,18,36,0.08)');
        grad.addColorStop(1, 'rgba(12,18,36,0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 140, 88);
      });
    });
    // Burung kecil biru tua berdada terang menghadap kanan: diam, mematuk, sayap naik, sayap turun. Garis tepi
    // gelap dan bagian terang membuatnya terbaca di tanah, rumput, dan jalan. Warna pekat, tanpa cahaya.
    art.bird = natureCanvas(BIRD_W * 2 * 4, BIRD_H * 2, function (g) {
      const EDGE = '#0f1420', DARK = '#1f2a44', BODY = '#33466e', LIGHT = '#eee6d2', BEAK = '#e08a2c';
      g.scale(2, 2);
      g.lineJoin = 'round';
      g.lineCap = 'round';
      function body(ox, tilt, legs) {
        g.save();
        g.translate(ox + 20, 19);
        if (legs) {
          g.strokeStyle = EDGE;
          g.lineWidth = 1.6;
          g.beginPath(); g.moveTo(-2, 4); g.lineTo(-2, 10); g.moveTo(2, 4); g.lineTo(2, 10); g.stroke();
        }
        g.rotate(tilt);
        const tail = function () { g.beginPath(); g.moveTo(-7, -1); g.lineTo(-16, -3); g.lineTo(-15, 2); g.closePath(); };
        const torso = function () { g.beginPath(); g.ellipse(0, 0, 9, 6, 0, 0, Math.PI * 2); };
        const head = function () { g.beginPath(); g.arc(8, -5, 4.6, 0, Math.PI * 2); };
        const beak = function () { g.beginPath(); g.moveTo(12, -6.4); g.lineTo(17, -4.6); g.lineTo(12, -2.8); g.closePath(); };
        g.strokeStyle = EDGE; // garis tepi dulu, isian menutup garis bagian dalam
        g.lineWidth = 2.4;
        [tail, torso, head, beak].forEach(function (p) { p(); g.stroke(); });
        g.fillStyle = DARK; tail(); g.fill();
        g.fillStyle = BODY; torso(); g.fill();
        g.fillStyle = LIGHT;
        g.beginPath(); g.ellipse(1.8, 2.3, 6.6, 3.5, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = DARK; head(); g.fill();
        g.fillStyle = BEAK; beak(); g.fill();
        g.fillStyle = LIGHT;
        g.beginPath(); g.arc(8.8, -5.4, 1.8, 0, Math.PI * 2); g.fill();
        g.fillStyle = EDGE;
        g.beginPath(); g.arc(9.3, -5.5, 0.9, 0, Math.PI * 2); g.fill();
        g.restore();
      }
      function wing(ox, up) {
        g.strokeStyle = EDGE; g.lineWidth = 1.6; g.fillStyle = DARK;
        g.beginPath();
        g.moveTo(ox + 25, 18);
        g.quadraticCurveTo(ox + 18, up ? 6 : 26, ox + 8, up ? 2 : 29);
        g.quadraticCurveTo(ox + 12, up ? 12 : 22, ox + 15, 19);
        g.closePath();
        g.stroke();
        g.fill();
        g.strokeStyle = LIGHT; g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(ox + 21, 17.5);
        g.quadraticCurveTo(ox + 17, up ? 11 : 24, ox + 12, up ? 7 : 26);
        g.stroke();
      }
      function foldedWing() {
        g.strokeStyle = EDGE; g.lineWidth = 3.4;
        g.beginPath(); g.moveTo(13, 18); g.lineTo(21, 19); g.stroke();
        g.strokeStyle = DARK; g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(13, 18); g.lineTo(21, 19); g.stroke();
        g.strokeStyle = LIGHT; g.lineWidth = 1;
        g.beginPath(); g.moveTo(14.5, 19); g.lineTo(20, 19.8); g.stroke();
      }
      body(0, 0, true); foldedWing();
      body(BIRD_W, 0.6, true);
      body(BIRD_W * 2, -0.15, false); wing(BIRD_W * 2, true);
      body(BIRD_W * 3, -0.15, false); wing(BIRD_W * 3, false);
    });
    nature.art = art;
    return art;
  }

  // Sel untuk hiasan di kedua mesin: grass = tanah berumput tanpa benda, open = bisa diinjak dan kosong.
  function natureCell(c, r, busy) {
    if (state.engine === 'TIERED' && tiered.map) {
      const tm = tiered.map, i = tIdx(tm, c, r);
      if (i < 0 || tm.isVoid[i]) return null;
      const free = !tm.block[i] && !busy.has(i) && !tm.stairBottom[i] && !tm.stairTop[i];
      return { grass: free && GRASS_TILES[tm.tile[i]] === true, open: free && tm.walk[i] === 1, lift: tm.height[i] * TL };
    }
    if (c < 0 || r < 0 || c >= state.cols || r >= state.rows) return null;
    const free = !busy.has(r * state.cols + c);
    return { grass: free && state.zone === 1 && state.grid[r][c] === TILE.SAFE, open: free && isWalkableTile(c, r), lift: 0 };
  }

  // Dipanggil di akhir penyusunan peta (kedua mesin).
  function beginNature() {
    syncTimeOfDay();
    const isTiered = state.engine === 'TIERED' && tiered.map;
    nature.t = 0;
    nature.tuftRows = []; nature.birds = []; nature.leaves = []; nature.flies = []; nature.clouds = [];
    nature.on = state.mood !== 'DUNGEON' && state.mood !== 'INDOOR' && !isDungeonScale(state.mapType);
    if (!nature.on) return;
    nature.cellW = isTiered ? TT : TILE_W;
    nature.cellH = isTiered ? TT : TILE_H;
    nature.u = isTiered ? 1 : 0.6; // mesin lama memakai piksel CSS, mesin bertingkat lebar layar 720
    const u = nature.u, cw = nature.cellW, ch = nature.cellH, cols = state.cols, rows = state.rows;
    const rng = createRNG(hashString('alam:' + getMapKey()));

    const busy = new Set();
    state.objects.forEach(function (o) { busy.add(o.r * cols + o.c); });
    if (!isTiered) state.props.forEach(function (p) { busy.add(Math.round(p.r) * cols + Math.round(p.c)); });

    const open = [], grass = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = natureCell(c, r, busy);
        if (!cell) continue;
        if (cell.grass) grass.push({ c: c, r: r, lift: cell.lift });
        if (cell.open) open.push({ c: c, r: r, lift: cell.lift });
      }
      nature.tuftRows.push([]);
    }
    // Rumpun: bagian tetap dari petak rumput (bukan peluang per petak), jadi peta berumput sedikit tetap ramai.
    for (let i = 0, n = Math.round(grass.length * (grass.length < 80 ? TUFT_SHARE_SMALL : TUFT_SHARE)); i < n; i++) {
      const j = i + Math.floor(rng() * (grass.length - i)), p = grass[j];
      grass[j] = grass[i];
      nature.tuftRows[p.r].push({
        x: (p.c + 0.25 + rng() * 0.5) * cw, footY: (p.r + 0.5 + rng() * 0.4) * ch - p.lift,
        kind: Math.floor(rng() * TUFT_KINDS), size: (0.8 + rng() * 0.35) * u
      });
    }

    // Burung: kelompok 2-3 ekor di sel kosong, minimal 2 sel dari objek apa pun (termasuk kilauan).
    const farFromObjects = function (p) {
      return state.objects.every(function (o) { return Math.max(Math.abs(o.c - p.c), Math.abs(o.r - p.r)) > 2; });
    };
    const groups = clamp(Math.round(open.length / 75), 3, 16);
    const taken = [];
    for (let g = 0, tries = 0; g < groups && tries < 200 && open.length; tries++) {
      const p = open[Math.floor(rng() * open.length)];
      if (!farFromObjects(p) || taken.some(function (q) { return Math.hypot(q.c - p.c, q.r - p.r) < 6; })) continue;
      taken.push(p);
      g++;
      const n = 2 + Math.floor(rng() * 2);
      for (let k = 0; k < n; k++) {
        nature.birds.push({
          c: p.c, r: p.r, homeX: (p.c + 0.2 + (k + rng() * 0.5) * 0.26) * cw, homeY: (p.r + 0.45 + rng() * 0.5) * ch - p.lift,
          x: 0, footY: 0, vx: 0, vy: 0, side: rng() < 0.5 ? -1 : 1, seed: rng() * 10, mode: 'SIT', time: 0
        });
      }
    }
    nature.birds.forEach(function (b) { b.x = b.homeX; b.footY = b.homeY; });

    for (let i = 0; i < NATURE_LEAVES; i++) {
      nature.leaves.push({ x: rng() * 4000, y: rng() * 4000, vx: 16 + rng() * 22, vy: 20 + rng() * 22, ph: rng() * 6.28, spin: 0.7 + rng() * 1.2, col: i % 4, size: 17 + rng() * 7 });
    }
    for (let i = 0; i < NATURE_FIREFLIES; i++) {
      nature.flies.push({ x: rng() * 4000, y: rng() * 4000, ph: rng() * 6.28, sp: 0.5 + rng() * 0.6, size: 15 + rng() * 6 });
    }
    for (let i = 0; i < NATURE_CLOUDS; i++) {
      nature.clouds.push({ x: rng() * 4000, y: rng() * 4000, vx: 13 + rng() * 9, vy: 3 + rng() * 4, w: 560 + rng() * 160 });
    }
  }

  function wrap(v, span) { return ((v % span) + span) % span; }

  // cam = { x, y, w, h } bidang pandang; px, py = kaki pemain (satuan dunia).
  function updateNature(dt, px, py, cam) {
    if (!nature.on) return;
    nature.t += dt;
    if (!natureFull()) return;
    const u = nature.u;
    for (let i = 0; i < nature.birds.length; i++) {
      const b = nature.birds[i];
      if (b.mode === 'SIT') {
        const dx = (b.x - px) / nature.cellW, dy = (b.footY - py) / nature.cellH;
        if (dx * dx + dy * dy > BIRD_SCARE * BIRD_SCARE) continue;
        b.mode = 'FLY';
        b.time = 0;
        b.side = dx < 0 ? -1 : 1;
        b.vx = b.side * (130 + b.seed * 8) * u;
        b.vy = -(170 + b.seed * 9) * u;
      } else {
        b.time += dt;
        if (b.mode === 'FLY') {
          b.x += b.vx * dt;
          b.footY += b.vy * dt;
          if (b.time >= BIRD_FLY_TIME) { b.mode = 'AWAY'; b.time = 0; }
        } else if (b.time >= BIRD_AWAY_TIME) {
          const pad = 40 * u;
          if (b.homeX > cam.x - pad && b.homeX < cam.x + cam.w + pad && b.homeY > cam.y - pad && b.homeY < cam.y + cam.h + pad) continue;
          b.mode = 'SIT';
          b.x = b.homeX;
          b.footY = b.homeY;
        }
      }
    }
  }

  function windAt(x, y) {
    return Math.sin(nature.t * 1.7 + x * 0.011 + y * 0.006) * 0.7 + Math.sin(nature.t * 2.9 + x * 0.023) * 0.3; // -1..1
  }

  function drawTuftRow(ctx, r, xMin, xMax) {
    const row = nature.on && natureFull() ? nature.tuftRows[r] : null;
    if (!row) return;
    const art = getNatureArt().tuft;
    for (let i = 0; i < row.length; i++) {
      const t = row[i];
      if (t.x < xMin || t.x > xMax) continue;
      const f = Math.round((windAt(t.x, t.footY) * 0.5 + 0.5) * (TUFT_FRAMES - 1));
      const w = TUFT_W * t.size, h = TUFT_H * t.size;
      ctx.drawImage(art, f * TUFT_W * 2, t.kind * TUFT_H * 2, TUFT_W * 2, TUFT_H * 2, t.x - w / 2, t.footY - h, w, h);
    }
  }

  // Goyang semak: geser mendatar sebanding tinggi dari tanah. null = diam.
  function bushShear(x, y) {
    return nature.on && natureFull() ? windAt(x, y) * 0.07 : 0;
  }

  function drawBird(ctx, b) {
    const u = nature.u;
    let f = 0, alpha = 1;
    if (b.mode === 'FLY') {
      f = 2 + (Math.floor((nature.t + b.seed) * 14) % 2);
      alpha = clamp((BIRD_FLY_TIME - b.time) / 0.45, 0, 1);
    } else {
      if (wrap(nature.t * 0.8 + b.seed, 4) < 0.9) f = Math.floor(nature.t * 6 + b.seed) % 2;
      drawBirdShadow(ctx, b, u);
    }
    ctx.save();
    ctx.translate(b.x, b.footY);
    ctx.scale(b.side * u, u);
    ctx.globalAlpha *= alpha;
    ctx.drawImage(getNatureArt().bird, f * BIRD_W * 2, 0, BIRD_W * 2, BIRD_H * 2, -BIRD_W / 2, -BIRD_H, BIRD_W, BIRD_H);
    ctx.restore();
  }

  function drawBirdShadow(ctx, b, u) {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.footY - u, 10 * u, 3.4 * u, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Burung yang hinggap di baris r (urut kedalaman dengan prop); yang terbang digambar drawNatureAir.
  function forSittingBirds(r, fn) {
    if (!nature.on || !natureFull()) return;
    for (let i = 0; i < nature.birds.length; i++) {
      const b = nature.birds[i];
      if (b.mode === 'SIT' && b.r === r) fn(b);
    }
  }

  // Di atas dunia, koordinat layar: bayangan awan, burung terbang, daun.
  function drawNatureAir(ctx, cam) {
    if (!nature.on) return;
    const u = nature.u, art = getNatureArt(), full = natureFull();
    if (full && state.mood !== 'NIGHT') { // malam: lapisan biru harus rata, tanpa bayangan awan
      nature.clouds.forEach(function (c) {
        const w = c.w * u, h = w * 0.63;
        const x = wrap((c.x + c.vx * nature.t) * u - cam.x, cam.w + w * 1.4) - w;
        const y = wrap((c.y + c.vy * nature.t) * u - cam.y, cam.h + h * 1.4) - h;
        ctx.drawImage(art.cloud, x, y, w, h);
      });
    }
    if (full) {
      ctx.save();
      ctx.translate(-cam.x, -cam.y);
      nature.birds.forEach(function (b) { if (b.mode === 'FLY') drawBird(ctx, b); });
      ctx.restore();
    }
    const n = full ? NATURE_LEAVES : NATURE_LEAVES / 2;
    const pad = 30 * u;
    if (state.zone === 1) { // zona lain memakai partikel zonanya sendiri (serbuk, pasir, salju, ...)
      for (let i = 0; i < n; i++) {
        const L = nature.leaves[i], a = nature.t * L.spin + L.ph;
        const x = wrap((L.x + L.vx * nature.t + Math.sin(a * 1.3) * 26) * u - cam.x, cam.w + pad * 2) - pad;
        const y = wrap((L.y + L.vy * nature.t) * u - cam.y, cam.h + pad * 2) - pad;
        const s = L.size * u;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(a * 1.7)));
        ctx.drawImage(art.leaf, L.col * 16, 0, 16, 16, -s / 2, -s / 2, s, s);
        ctx.restore();
      }
    }
  }

  // Sesudah lapisan malam agar tetap menyala. Hanya senja dan malam.
  function drawFireflies(ctx, cam) {
    if (!nature.on || (state.mood !== 'DUSK' && state.mood !== 'NIGHT')) return;
    const u = nature.u, img = getNatureArt().fly, pad = 20 * u;
    const n = natureFull() ? NATURE_FIREFLIES : NATURE_FIREFLIES / 2;
    const base = ctx.globalAlpha;
    for (let i = 0; i < n; i++) {
      const F = nature.flies[i], a = nature.t * F.sp + F.ph;
      const glow = Math.sin(a * 2.1);
      if (glow <= 0.05) continue;
      const x = wrap((F.x + Math.sin(a) * 60 + Math.sin(a * 0.37) * 90) * u - cam.x, cam.w + pad * 2) - pad;
      const y = wrap((F.y + Math.cos(a * 0.8) * 44 + Math.sin(a * 0.29) * 70) * u - cam.y, cam.h + pad * 2) - pad;
      const s = F.size * u;
      ctx.globalAlpha = base * glow * 0.9;
      ctx.drawImage(img, x - s / 2, y - s / 2, s, s);
    }
    ctx.globalAlpha = base;
  }

  // ---------- Peralihan tanah (peta bertingkat) ----------
  // Tanah yang berbeda jenis di tingkat yang sama bertemu dengan tepi lembut tidak beraturan. Tiap sel tepi disusun
  // SEKALI dari ubin yang sudah ada (halaman cache 512 px per peta), lalu digambar seperti ubin biasa. Hanya gambar:
  // tidak mengubah sel yang bisa diinjak. Tebing, dinding, tangga, air, dan langit tidak ikut dilembutkan.
  // Angka = urutan tumpuk: yang lebih besar tumbuh di atas yang lebih kecil.
  const SOFT_TILES = { z1_dirt: 1, z1_path: 2, z1_cobble: 3, z1_grass_a: 4, z1_grass_b: 5, z1_flowers: 6 };
  const SOFT_NAMES = Object.keys(SOFT_TILES);
  const BLEND_PAGE = 512, BLEND_PER_ROW = BLEND_PAGE / TT, BLEND_PER_PAGE = BLEND_PER_ROW * BLEND_PER_ROW;
  const BLEND_MASK = 32;        // resolusi topeng per sel
  const BLEND_SOFT = 0.2;       // lebar peralihan (sekitar 6 piksel ubin)
  const BLEND_COVERED_MS = 40;  // selama kartu tempat menutup layar: bingkai yang lambat tidak terlihat
  const BLEND_BUDGET_MS = 5;    // waktu penyusunan paling lama per bingkai (12 di awal peta)

  // Tanda sel tepi (dipanggil parseTieredMap): 0 = biasa, -1 = perlu disusun, > 0 = nomor petak cache + 1.
  function markBlendCells(tm) {
    const n = tm.w * tm.h;
    tm.soft = new Uint8Array(n);
    tm.blend = new Int16Array(n);
    tm.blendPages = [];
    tm.blendCount = 0;
    tm.blendFrames = 0;
    for (let i = 0; i < n; i++) tm.soft[i] = tm.isVoid[i] ? 0 : (SOFT_TILES[tm.tile[i]] || 0);
    for (let r = 0; r < tm.h; r++) {
      for (let c = 0; c < tm.w; c++) {
        const i = r * tm.w + c;
        if (!tm.soft[i]) continue;
        for (let k = 0; k < 9 && !tm.blend[i]; k++) {
          const s = softAt(tm, c + (k % 3) - 1, r + Math.floor(k / 3) - 1, tm.height[i]);
          if (s && s !== tm.soft[i]) tm.blend[i] = -1;
        }
      }
    }
  }

  // Jenis tanah lembut di sel itu bila tingkatnya sama; 0 = batas (tingkat lain, air, dinding, langit, tepi peta).
  function softAt(tm, c, r, height) {
    const i = tIdx(tm, c, r);
    return i >= 0 && tm.height[i] === height ? tm.soft[i] : 0;
  }

  // Derau halus 0..1, sambung antar sel (dihitung dari koordinat dunia).
  function latticeNoise(ix, iy) {
    let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function smoothNoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = smoothFade(x - ix), fy = smoothFade(y - iy);
    const a = latticeNoise(ix, iy), b = latticeNoise(ix + 1, iy);
    const c = latticeNoise(ix, iy + 1), d = latticeNoise(ix + 1, iy + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }

  let blendTools = null;
  function getBlendTools() {
    if (!blendTools) {
      const mk = function (s) {
        const cv = document.createElement('canvas');
        cv.width = s; cv.height = s;
        return cv.getContext('2d', { willReadFrequently: true });
      };
      blendTools = { mask: mk(BLEND_MASK), cell: mk(TT) };
      blendTools.data = blendTools.mask.createImageData(BLEND_MASK, BLEND_MASK);
    }
    return blendTools;
  }

  // Bobot tiap jenis tanah di setiap titik sel: jenis sel sekitar dirata-ratakan di posisi yang digeser derau.
  function composeBlendCell(tm, i, c, r) {
    const h = tm.height[i];
    const near = new Uint8Array(9);
    const kinds = [];
    for (let k = 0; k < 9; k++) {
      near[k] = softAt(tm, c + (k % 3) - 1, r + Math.floor(k / 3) - 1, h);
      if (near[k] && kinds.indexOf(near[k]) === -1) kinds.push(near[k]);
    }
    kinds.sort(function (a, b) { return a - b; });
    const imgs = kinds.map(function (s) { return kindImage('tile', SOFT_NAMES[s - 1]); });
    if (imgs.some(function (im) { return !im; })) {
      if (kinds.some(function (s) { return kindFailed('tile', SOFT_NAMES[s - 1]); })) tm.blend[i] = 0;
      return false; // berkas belum siap: sementara ubin biasa
    }

    const N = BLEND_MASK, step = TT / N;
    const weights = kinds.map(function () { return new Float32Array(N * N); });
    const at = new Int8Array(7).fill(-1);
    kinds.forEach(function (s, k) { at[s] = k; });
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const wx = c * TT + (x + 0.5) * step, wy = r * TT + (y + 0.5) * step;
        const sx = (x + 0.5) * step + (smoothNoise(wx / 37, wy / 37) - 0.5) * 24 + (smoothNoise(wx / 11 + 50, wy / 11) - 0.5) * 8;
        const sy = (y + 0.5) * step + (smoothNoise(wx / 37 + 90, wy / 37 + 40) - 0.5) * 24 + (smoothNoise(wx / 11, wy / 11 + 70) - 0.5) * 8;
        // Empat pusat sel terdekat; pusat yang berupa batas memakai jenis pasangannya di tingkat yang sama.
        const gx = sx / TT + 0.5, gy = sy / TT + 0.5;
        const cx = Math.floor(gx), cy = Math.floor(gy), fx = gx - cx, fy = gy - cy;
        const q = cy * 3 + cx;
        const a = near[q], b = near[q + 1], d = near[q + 3], e = near[q + 4];
        const p = y * N + x;
        weights[at[a || d || b || e]][p] += (1 - fx) * (1 - fy);
        weights[at[b || e || a || d]][p] += fx * (1 - fy);
        weights[at[d || a || e || b]][p] += (1 - fx) * fy;
        weights[at[e || b || d || a]][p] += fx * fy;
      }
    }

    const slot = tm.blendCount++;
    const page = Math.floor(slot / BLEND_PER_PAGE);
    if (!tm.blendPages[page]) {
      const cv = document.createElement('canvas');
      cv.width = BLEND_PAGE; cv.height = BLEND_PAGE;
      tm.blendPages[page] = cv;
    }
    const pg = tm.blendPages[page].getContext('2d');
    const s = slot % BLEND_PER_PAGE;
    const px = (s % BLEND_PER_ROW) * TT, py = Math.floor(s / BLEND_PER_ROW) * TT;
    pg.drawImage(imgs[0], px, py, TT, TT);
    const tools = getBlendTools();
    const low = weights[0]; // bobot tertinggi di antara jenis yang lebih rendah
    for (let k = 1; k < kinds.length; k++) {
      const w = weights[k], data = tools.data.data;
      for (let p = 0; p < N * N; p++) {
        data[p * 4 + 3] = Math.round(255 * smoothFade((w[p] - low[p]) / BLEND_SOFT + 0.5));
        if (w[p] > low[p]) low[p] = w[p];
      }
      tools.mask.putImageData(tools.data, 0, 0);
      const g = tools.cell;
      g.globalCompositeOperation = 'copy';
      g.drawImage(imgs[k], 0, 0, TT, TT);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(tools.mask.canvas, 0, 0, TT, TT);
      pg.drawImage(g.canvas, px, py);
    }
    tm.blend[i] = slot + 1;
    return true;
  }

  // Gambar sel tepi dari cache. false = belum siap atau bukan sel tepi (pemanggil menggambar ubin biasa).
  function drawBlendCell(ctx, tm, i, c, r, x, y, ov) {
    if (tm.blend[i] < 0) {
      if (nowMs() > tm.blendUntil || !composeBlendCell(tm, i, c, r)) { tm.blendLeft = true; return false; }
    }
    if (!tm.blend[i]) return false;
    const slot = tm.blend[i] - 1, s = slot % BLEND_PER_PAGE;
    ctx.drawImage(tm.blendPages[Math.floor(slot / BLEND_PER_PAGE)], (s % BLEND_PER_ROW) * TT, Math.floor(s / BLEND_PER_ROW) * TT, TT, TT,
      x, y, TT + ov, TT + ov);
    return true;
  }

  // ==========================================================================
  // 14. API PUBLIK BAKU P0 BAB 3.3 (window.Roaming)
  // ==========================================================================
  // ---------- Kartu tempat dan penyiapan peta (P0 5.10 B) ----------
  // Nama tempat dan baris kecilnya untuk peta tujuan (peta lama masih terpasang saat ini dipanggil).
  function placeCardInfo(cfg) {
    const w = getSistem().state.world || {};
    const tieredId = resolveTieredMapId(cfg);
    const src = tieredId ? getTieredSource(tieredId) : null;
    const floor = clamp(cfg.floor || w.floor || 1, 1, 100);
    const zone = clamp(cfg.zone || Math.ceil(floor / 10), 1, 10);
    const safe = tieredId ? null : resolveSafeMap(cfg, floor, zone);
    const mapType = src ? src.mapType : safe ? safe.mapType : (cfg.mapType || 'FLOOR');
    const mapId = tieredId || (safe && safe.mapId) || cfg.mapId || cfg.customMapId || '';
    let name = src ? src.name : safe ? safe.name : '';
    if (!name && mapType === 'MINI_DUNGEON') name = (getMiniDungeon(zone, floor, mapId) || {}).name;
    if (!name) name = mapType === 'DUNGEON_L5' ? 'Dungeon Lantai ' + floor : mapType === 'LABYRINTH' ? 'Labirin Lantai ' + floor : 'Lantai ' + floor;
    const time = TIME_LABEL[w.timeOfDay] || TIME_LABEL.DAY;
    return {
      mapId: mapId,
      name: String(name).replace(' · ', ' '),
      line: isDungeonScale(mapType) ? '' : isSafeMapType(mapType) ? time + ' · Tempat aman' : time
    };
  }

  // Gambar objek menurut jenisnya (lihat TIERED_ENTITY_DRAW).
  const OBJECT_PROPS = {
    DOOR: ['z1_door', 'z1_door_open'], SWITCH: ['z1_switch', 'z1_switch_on'], SAFE_SPOT: ['z1_safe_spot'], CAMP: ['z1_safe_spot'],
    STAIRS_NEXT: ['z1_stairs_next'], STAIRS_DOWN: ['z1_stairs_down'], VILLAGE_GATE: ['z1_village_gate'], VILLAGE_EXIT: ['z1_village_gate'],
    TOWN_GATE: ['z1_town_gate'], WARP: ['z1_warp'], MD_GATE: ['z1_md_gate'], MINI_DUNGEON_GATE: ['z1_md_gate'], PORTAL_EXIT: ['z1_portal'],
    CHEST: ['chest_closed', 'chest_open']
  };

  // Semua gambar yang dipakai peta bertingkat itu: { tile, prop, bd, sprite } berisi nama tanpa kembar.
  function tieredImageNames(tm) {
    const names = { tile: new Set(), prop: new Set(), bd: new Set(), sprite: new Set(['char_sora']) };
    const addProp = function (name) {
      if (!name) return;
      names.prop.add(name);
      if (PROP_DEFS[name] && PROP_DEFS[name].top) names.prop.add(PROP_DEFS[name].top);
    };
    for (let i = 0; i < tm.w * tm.h; i++) {
      const tile = tm.tile[i];
      if (tile && tile.charAt(0) !== '?') names.tile.add(tile);
      if (tm.blend[i]) names.tile.add(SOFT_NAMES[tm.soft[i] - 1]);
      if (!tm.face[i]) continue;
      const face = tm.faceName[i] || CLIFF_FACE;
      names.tile.add(face);
      if (face !== CLIFF_FACE) continue;
      const kind = tm.faceKind[i], edge = tm.edge[i];
      if (kind === FACE_L || kind === FACE_LR) names.tile.add(face + '_l');
      if (kind === FACE_R || kind === FACE_LR) names.tile.add(face + '_r');
      if (edge & EDGE_N) names.tile.add('z1_edge_n');
      if (edge & EDGE_S) names.tile.add('z1_edge_s');
      if (edge & EDGE_W) names.tile.add('z1_edge_w');
      if (edge & EDGE_E) names.tile.add('z1_edge_e');
    }
    if (tm.stairs.length) names.tile.add('z1_stairs');
    tm.props.forEach(function (it) { addProp(it.name); });
    tm.objects.forEach(function (o) {
      if (o.type === 'NPC') names.sprite.add('char_' + o.charId);
      if (o.type === 'MONSTER' || o.type === 'BOSS' || o.type === 'BLOCKER') {
        const sid = o.speciesId || o.monster || (o.bossId ? 'mon_' + o.bossId : null);
        if (sid) names.sprite.add(sid);
      }
      if (o.noDraw) return;
      if (o.type === 'INSCRIPTION' || o.type === 'FACILITY' || o.type === 'ROOM_DOOR') addProp(o.prop);
      if (o.type === 'DUNGEON_GATE') addProp(o.gateState === 'SEALED' ? 'z1_dungeon_gate_sealed' : 'z1_dungeon_gate');
      if (isMdCover(o)) addProp(o.cover || COVER_PROP);
      (OBJECT_PROPS[o.type] || []).forEach(addProp);
    });
    const bd = tm.light === 'DUNGEON' || tm.light === 'INDOOR' ? {} : tm.backdrop || {};
    [bd.sky, bd.far].concat(bd.fg || []).forEach(function (n) { if (n) names.bd.add(n); });
    return names;
  }

  // Laga yang bisa terjadi di peta ini, untuk Tempur.prepare: musuh acak, monster di peta, Trap Zone, dan bos.
  function possibleEncounters() {
    const list = [];
    if (isDangerMap()) {
      const rule = getFloorEncounterRule();
      const pool = getEncounterPool(state.zone).filter(function (e) { return !rule || rule.species.indexOf(e.speciesId) !== -1; });
      list.push({ arenaId: pickEncounterArena(null, false), enemies: pool.map(function (e) { return poolEnemy(e, state.floor); }) });
    }
    state.objects.forEach(function (o) {
      if (o.defeated || o.triggered) return;
      if (o.type === 'MONSTER' && Array.isArray(o.enemies)) list.push(buildMonsterEncounter(o));
      else if (o.type === 'BOSS') {
        const enc = buildBossEncounter(o);
        if (enc) list.push(enc);
      } else if (o.type === 'TRAP' && Array.isArray(o.waves)) {
        o.waves.forEach(function (w) {
          if (Array.isArray(w)) list.push({ arenaId: pickEncounterArena(null, false), enemies: w.map(trapWaveEnemy) });
        });
      }
    });
    return list;
  }

  // Muat semua yang dibutuhkan peta yang baru dipasang: gambarnya, gambar laga yang bisa muncul, musik, dan suara
  // suasana. report(0..1) = kemajuan sebenarnya. Janji selesai sesudah semuanya siap atau gagal.
  function prepareMap(report) {
    const jobs = [];
    if (state.engine === 'TIERED' && tiered.map) {
      const names = tieredImageNames(tiered.map);
      Object.keys(names).forEach(function (kind) {
        names[kind].forEach(function (n) { jobs.push(kindReady(kind, n)); });
      });
    } else {
      jobs.push(getTilesetEntry(state.zone).ready);
      ['sora'].concat(state.companions.map(function (c) { return c.id; })).forEach(function (id) {
        if (id) jobs.push(getSpriteEntry('char_' + id, 'assets/sprites/char_' + id + '.png').ready);
      });
    }
    if (global.Tempur && typeof global.Tempur.prepare === 'function') {
      try {
        jobs.push.apply(jobs, global.Tempur.prepare(possibleEncounters(), state.zone, state.floor));
      } catch (err) {
        console.error('[Roaming] Penyiapan laga gagal:', err);
      }
    }
    if (global.AudioFX && typeof global.AudioFX.whenMapReady === 'function') jobs.push(global.AudioFX.whenMapReady());
    let ready = 0;
    const count = function () { if (report) report(++ready / (jobs.length + 1)); }; // + 1 = peralihan tanah
    jobs.forEach(function (job) { job.then(count); });
    return Promise.all(jobs).then(blendSettled).then(count);
  }

  // Janji: peralihan tanah yang terlihat di layar sudah tersusun (peta digambar terus di balik kartu).
  function blendSettled() {
    const tm = state.engine === 'TIERED' ? tiered.map : null;
    if (!tm || state.paused) return null;
    tm.blendLeft = true;
    return new Promise(function (resolve) {
      (function look() {
        if (tiered.map !== tm || state.paused || !tm.blendLeft) resolve();
        else global.requestAnimationFrame(look);
      })();
    });
  }

  // Pasang peta baru (isi Roaming.start sesudah layar tertutup).
  function beginMap(cfg) {
    const sistem = getSistem();
    const prevMap = state.lastMap;
    state.hold = false;

    // PE-6a: peta berformat AeternaMaps (dan test_big) memakai mesin peta bertingkat.
    stress.t0 = nowMs();
    stress.genMs = 0;
    stress.loadMs = null;
    const tieredId = resolveTieredMapId(cfg);
    if (tieredId) {
      enterTestMapCleanup(prevMap, tieredId);
      startTieredMap(cfg, tieredId);
      finishMapStart(prevMap);
      resetStressCount();
      return;
    }
    state.engine = 'LEGACY';
    tiered.map = null;
    drawStressHud(); // sembunyikan

    state.config = cfg;
    state.floor = clamp(cfg.floor || (sistem.state.world && sistem.state.world.floor) || 1, 1, 100);
    state.zone = clamp(cfg.zone || Math.ceil(state.floor / 10), 1, 10);
    state.mapType = cfg.mapType || 'FLOOR';
    state.customMapId = cfg.customMapId || cfg.mapId || null;
    state.mdMapId = null;
    if (state.mapType === 'MINI_DUNGEON') {
      const md = getMiniDungeon(state.zone, state.floor, state.customMapId);
      state.mdMapId = md ? md.id : null;
    }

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
    state.movePath = [];
    state.tapMarker = null;
    state.autoInteractTarget = null;
    state.danger = 0;
    state.graceSteps = 1.6;
    state.lastCell = -1;
    state.wasInVillage = (state.mapType === 'FLOOR');
    state.nearbyObj = null;
    state.floatingTexts = [];

    if (state.mapType === 'FLOOR' && typeof sistem.autoRefillPouch === 'function') {
      sistem.autoRefillPouch();
    }

    updateDangerUI();
    updateActionButton();

    const vw = state.dom.canvas.clientWidth || 360;
    const vh = state.dom.canvas.clientHeight || 420;
    const mapW = state.cols * TILE_W;
    const mapH = state.rows * TILE_H;
    state.camera.x = mapW <= vw ? -(vw - mapW) / 2 : clamp(state.player.x - vw / 2, 0, mapW - vw);
    state.camera.y = mapH <= vh ? -(vh - mapH) / 2 : clamp(state.player.y - vh / 2, -WALL_EXTRUDE, mapH - vh);

    tiered.visualFx = getVisualFx(); // kilauan
    beginExplore(getMapKey(), state.mapType, state.cols, state.rows);
    exploreAround(spawnTile.c, spawnTile.r); // sebelum recordPosition: ikut tersimpan
    updateFogOfWar();
    initAmbientParticles();
    beginNature();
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

    finishMapStart(prevMap);
  }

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

      // PE-6b: sesi peta baru. Callback dari peta sebelumnya (sesi lama) diabaikan.
      const session = ++state.sessionId;
      closeTalkBalloon();
      Roaming.pause();
      const begin = function () {
        if (cfg.openScreen && global.UI && typeof global.UI.switchScreen === 'function') global.UI.switchScreen('ROAMING');
        beginMap(cfg);
      };
      // Kartu tempat (P0 5.10 B), kecuali pintu ruangan (gelap singkat), peta uji, dan Mundur (layar hitam D106,
      // penyiapan berjalan di baliknya).
      if (cfg.viaRoom || cfg.noCard || isDefeatNoticeUp() || !global.UI || typeof global.UI.showPlaceCard !== 'function') {
        begin();
        if (isDefeatNoticeUp()) prepareMap(null);
        return;
      }
      state.hold = true; // peta lama tidak bergerak lagi selama kartu menutup layar
      const release = holdArrival();
      global.UI.showPlaceCard(placeCardInfo(cfg), function (report) {
        if (session !== state.sessionId || !getSistem().state) return null;
        begin();
        return report && state.active ? prepareMap(report) : null;
      }, release);
    },

    /**
     * FIX-3: tinggalkan peta aktif ke kota zona (bekas tombol "Ke kota"; hanya dipakai panel TES,
     * P0 Bab 3.1). false bila tidak ada peta aktif.
     */
    exitToTown: function () {
      if (!state.active) return false;
      Roaming.pause();
      closeTalkBalloon();
      state.active = false;
      state.hold = false;
      const sistem = getSistem();
      const loc = { locationType: 'TOWN' };
      if (state.lastMap && isTestMapId(state.lastMap.id) && state.testReturn) {
        // Keluar dari peta uji: lantai/zona kembali seperti sebelum peta uji dibuka.
        loc.floor = state.testReturn.floor;
        loc.zone = state.testReturn.zone;
      }
      leaveMapCleanup(state.lastMap, { id: 'town_exit', mapType: 'TOWN' });
      state.lastMap = null;
      callSistem('setLocation', loc);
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
      return true;
    },

    /** FIX-3 (uji): balon obrolan { name, text, index, total } | null. */
    getTalkBalloon: function () {
      if (!talk.layer) return null;
      return { name: talk.obj.name || '', text: talk.lines[talk.index], index: talk.index, total: talk.lines.length };
    },

    /** FIX-3 (uji): penanda minimap yang benar-benar tampil [{ id, kind: jenis objek | 'STORY', c, r }]. */
    getMinimapMarks: minimapMarks,

    /** Menjeda loop 60 FPS secara bersih saat masuk Battle, Story, atau Menu. */
    pause: function () {
      state.paused = true;
      dropInputs();
      if (state.rafId) {
        global.cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
    },

    /** Melanjutkan loop 60 FPS setelah kembali dari Battle, Story, atau Menu. */
    resume: function () {
      if (!state.active) return;
      // PE-6b: kendali sedang ditahan (adegan, tempur objek, pemeriksaan quest): lanjut lewat releaseControl.
      if (state.hold) return;
      if (!state.paused && state.rafId) return;
      syncTimeOfDay();
      syncAmbience();
      refreshObjects();
      checkHiddenNearby();
      state.paused = false;
      state.lastTime = 0;
      tutor.turn = true;
      resizeCanvas();
      syncPartyCompanions();
      updateActionButton();
      if (state.rafId) global.cancelAnimationFrame(state.rafId);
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
      if (state.engine === 'TIERED' && tiered.map) {
        const tm = tiered.map;
        const tSpawns = {};
        Object.keys(tm.spawns).forEach(function (k) { tSpawns[k] = { c: tm.spawns[k].c, r: tm.spawns[k].r }; });
        const tWalk = [], tHeights = [];
        for (let r = 0; r < tm.h; r++) {
          let line = '', hl = '';
          for (let c = 0; c < tm.w; c++) {
            const i = r * tm.w + c;
            line += tPassable(tm, i) ? '.' : '#';
            hl += tm.isVoid[i] ? ' ' : String(tm.height[i]);
          }
          tWalk.push(line);
          tHeights.push(hl);
        }
        return {
          engine: 'TIERED', mapId: tm.id, mapType: tm.mapType, floor: tm.floor, zone: tm.zone,
          customMapId: tm.id, w: tm.w, h: tm.h, light: tm.light,
          objects: shownEntries(tm.objects).map(function (o) { return objectInfo(o, tm.block[tIdx(tm, o.c, o.r)] === 1); }),
          props: tm.props.map(function (it) { return { prop: it.name, c: it.c, r: it.r, w: it.fw, h: it.fh, tier: it.tier, solid: it.solid }; }),
          stairs: tm.stairs.map(function (st) { return { c: st.c, r: st.r }; }),
          spawns: tSpawns, walkable: tWalk, heights: tHeights
        };
      }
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
        engine: 'LEGACY',
        mapId: getMapKey(),
        mapType: state.mapType,
        floor: state.floor,
        zone: state.zone,
        customMapId: state.customMapId,
        objects: state.objects.map(function (o) {
          const info = objectInfo(o, null);
          info.used = Boolean(o.opened || o.gathered || o.disarmed);
          return info;
        }),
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
        engine: state.engine,
        camera: state.engine === 'TIERED' ? { x: tiered.cam.x, y: tiered.cam.y } : { x: state.camera.x, y: state.camera.y },
        size: state.cols + 'x' + state.rows,
        danger: Math.round(state.danger),
        dangerActive: isDangerMap() && !isCheckpointHere(),
        hold: state.hold,
        mapId: state.active ? getMapKey() : null,
        timeOfDay: state.timeOfDay,
        mood: state.mood,
        lanternRadius: getLanternRadius()
      };
    },

    /**
     * PE-8a (uji): pemicu internal tanpa harus berjalan di peta. Tidak dipakai permainan.
     * triggerEncounter = encounter Danger Gauge; useObject(id, ctx?) = pakai objek peta (alur OBJECT_USED biasa;
     * ctx { stepped: true } = diinjak, untuk Trap Zone);
     * buildEncounter() = isian encounter Danger Gauge tanpa tempur; bossEncounter(id, extra?) = isian objek BOSS
     * (extra = isian objek tambahan); miniBossEncounter(obj) dan waveEnemy(e) = isian mini bos dan musuh gelombang.
     */
    _test: {
      triggerEncounter: function () { triggerRandomEncounter(); },
      useObject: function (id, ctx) {
        const obj = objectById(id);
        if (!obj) return false;
        useObject(obj, ctx);
        return true;
      },
      buildEncounter: function () { return encounterSummary(buildRandomEncounterPayload()); },
      bossEncounter: function (id, extra) {
        const obj = objectById(id);
        const enc = obj ? buildBossEncounter(extra ? Object.assign({}, obj, extra) : obj) : null;
        return enc ? encounterSummary(enc) : null;
      },
      miniBossEncounter: function (obj) { return encounterSummary(buildMiniBossEncounter(obj, obj.speciesId, 'MINI_BOSS')); },
      waveEnemy: function (e) { return trapWaveEnemy(e); },
      validArenaId: validArenaId,
      monsterEncounter: function (id) {
        const obj = state.objects.find(function (o) { return o.id === id && o.type === 'MONSTER'; });
        return obj ? Object.assign(encounterSummary(buildMonsterEncounter(obj)), { retry: 'SELF' }) : null;
      },
      // Monster dan orang yang berjalan (hanya membaca). steps = langkah ke pemain, -1 = tidak tercapai.
      actors: function () {
        const tm = tiered.map;
        return tm ? shownEntries(tm.actors).map(function (o) {
          return {
            id: o.id, type: o.type, c: o.c, r: o.r, homeC: o.homeC, homeR: o.homeR, x: o.x, footY: o.footY, moving: Boolean(o.step),
            mode: o.mode || null, calm: o.calm || 0, visible: o._visible !== false, speciesId: o.speciesId || null, tier: o.enemyTier || null,
            faceRight: Boolean(o.faceRight), steps: o.type === 'MONSTER' ? playerField(tm)[tIdx(tm, o.c, o.r)] : null,
            bark: o._barkLeft > 0 ? o._barkText : null, story: Boolean(o._story)
          };
        }) : [];
      },
      tapPath: function (c, r) { return tieredPathTo(c, r, null); },
      field: function (c, r, depth) { return Array.from(walkField(tiered.map, c, r, depth, null)); },
      // Gerak alam dan peralihan tanah (hanya membaca).
      nature: function () {
        return {
          on: nature.on, t: nature.t, leaves: nature.leaves.length, fireflies: nature.flies.length, clouds: nature.clouds.length,
          tufts: nature.tuftRows.reduce(function (a, r) { return a + r.length; }, 0),
          birds: nature.birds.map(function (b) { return { c: b.c, r: b.r, mode: b.mode }; })
        };
      },
      blend: function () {
        const tm = tiered.map;
        if (!tm) return null;
        let edge = 0;
        for (let i = 0; i < tm.blend.length; i++) if (tm.blend[i]) edge++;
        return { edge: edge, ready: tm.blendCount, pages: tm.blendPages.length };
      },
      nightTint: Object.assign({}, NIGHT_TINT)
    },

    /**
     * PE-6b (uji): catatan urutan kendali (EVENT/USE/BATTLE/QUEST_CHECK/SAFE_SPOT/RUN_ENDED), jumlah
     * pemeriksaan quest, dan apakah pemeriksaan sedang berjalan. Hanya membaca.
     */
    getControlLog: function () {
      return {
        events: control.events.map(function (e) { return Object.assign({}, e); }),
        questChecks: control.questChecks,
        questBusy: control.questBusy
      };
    },

    /**
     * PE-6a (uji & panel TES): statistik penggambar peta bertingkat. Hanya membaca.
     * { engine, mapId, cellsDrawn, cellsTotal, propsDrawn, propsTotal, entitiesDrawn, topsDrawn,
     *   playerTopAlpha, fps, renderMs, visualFx, player: { c, r, tier, dir, moving }, camera }
     */
    getRenderStats: function () {
      const st = tiered.stats;
      const p = tiered.player;
      return {
        engine: state.engine,
        mapId: tiered.map ? tiered.map.id : null,
        cellsDrawn: st.cellsDrawn, cellsTotal: st.cellsTotal,
        propsDrawn: st.propsDrawn, propsTotal: st.propsTotal,
        entitiesDrawn: st.entitiesDrawn, entitiesTotal: st.entitiesTotal,
        topsDrawn: st.topsDrawn, lightsDrawn: st.lightsDrawn, tiltBands: st.tiltBands, skyDrawn: st.skyDrawn,
        playerTopAlpha: st.playerTopAlpha, frames: st.frames,
        fgOffset: st.fgOffset === undefined ? null : st.fgOffset,
        fps: tiered.fps.value, renderMs: Math.round(tiered.fps.renderMs * 100) / 100,
        visualFx: tiered.visualFx,
        player: { c: p.c, r: p.r, tier: p.tier, dir: p.dir, moving: p.moving },
        camera: { x: tiered.cam.x, y: tiered.cam.y, vw: tiered.view.vw, vh: tiered.view.vh, k: tiered.view.k }
      };
    },

    /** PE-6a: hasil uji keterjangkauan peta bertingkat aktif (atau mapId tertentu). null bila bukan peta bertingkat. */
    checkReachability: function (mapId) {
      // Peta aktif juga diurai ulang: uji memakai sel solid tetap (pintu/penghadang/bos tidak dihitung).
      const src = getTieredSource(mapId || (tiered.map && tiered.map.id));
      const tm = src ? parseTieredMap(src) : tiered.map;
      if (!tm) return null;
      const res = tm.reach || checkTieredReachability(tm);
      return { ok: res.ok, passable: res.passable, reached: res.reached, unreachable: res.unreachable,
        stairs: tm.stairs.length, stairsBad: res.stairsBad, objects: tm.objects.length, objectsBad: res.objectsBad };
    },

    /** PE-6a: Efek visual "FULL" | "LITE" (localStorage aeterna_pwa_settings, hanya kunci visualFx). */
    getVisualFx: getVisualFx,
    setVisualFx: setVisualFx,
    /** PE-6a: angka FPS di sudut layar (tombol TES "Tampilkan FPS"). */
    setShowFps: setShowFps,
    /** Stress Test Peta (uji): data peta buatan generator, dan hitungan FPS { now, avg, min, loadMs, seconds, calm }. */
    getStressSource: function (mapId) { return isStressMapId(mapId) ? getStressSource(mapId) : null; },
    getStressStats: stressStats
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectDevTools);
  } else {
    injectDevTools();
  }

  // ui.js dimuat setelah roaming.js; daftarkan tombol uji setelah semua script siap.
  if (document.readyState === 'complete') {
    registerBossTestAction();
    registerTieredDevActions();
  } else {
    document.addEventListener('DOMContentLoaded', registerBossTestAction);
    document.addEventListener('DOMContentLoaded', registerTieredDevActions);
  }

  global.Roaming = Roaming;
})(window);
