/**
 * ============================================================================
 * js/peta_z1.js — Data peta Zona 1 berformat AeternaMaps (PE-6a)
 * Proyek  : Menara Aeterna PWA
 * Isi     : HANYA data. Tanpa logika, tanpa menyentuh DOM. Dibaca oleh roaming.js
 *           (mesin peta bertingkat). Kota, desa, dan lantai final menyusul di PE-9a.
 *
 * Format peta AeternaMaps[mapId]:
 *   id, mapType, zone, floor, name, w, h, danger,
 *   tiles   : h baris teks, tiap baris w huruf menurut AeternaMaps.LEGEND.z1 ("." = kosong, langit)
 *   heights : h baris angka 0, 1, atau 2 (tingkat permukaan sel)
 *   stairs  : [{ col, row }] = sel BAWAH tangga; tangga naik satu tingkat ke UTARA (row - 1)
 *   props   : [{ prop, col, row, solid?, foot?: { w, h } }]; (col,row) = sel kiri-atas tapak,
 *             tapak w x h sel (bawaan 1x1), solid bawaan true
 *   npcs    : [{ id, col, row, charId, dir, name, fallbackText, talk?: [teks, ...] }]
 *   objects : [{ id, type, col, row, ... }] (PE-6a: CHEST; PE-6b: DOOR, SWITCH, SAFE_SPOT, BLOCKER,
 *             BOSS, TRAP, STAIRS_NEXT, PORTAL_EXIT, DUNGEON_GATE; showFlag/hideFlag/reqFlag)
 *             PE-9a-1: STAIRS_DOWN, VILLAGE_GATE, VILLAGE_EXIT; MD_GATE { mdId }; CHEST { loot: isi
 *             Sistem.grantLoot }; MATERIAL { materialId, qty }; TRAP { confirmText (hanya visible: true),
 *             insightReq (hanya yang tersembunyi) }
 *   spawns  : { default: { col, row, dir }, nama: {...} }
 *   arenaId, bgm, backdrop { sky?, far?, fg?: [nama] }, light "DAY" | "DUSK" | "DUNGEON"
 * Ukuran logis: ubin 64 px, satu tingkat 64 px. Peta uji besar test_big dibuat generator di roaming.js.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const AeternaMaps = global.AeternaMaps || {};

  // Satu huruf = { tile, walk, face? }. tile = nama berkas assets/tilesets/<tile>.webp.
  // face = muka tebing di bawah sel yang lebih tinggi dari sel selatannya (bawaan z1_cliff).
  AeternaMaps.LEGEND = AeternaMaps.LEGEND || {};
  AeternaMaps.LEGEND.z1 = {
    '.': { tile: null, walk: false },
    g: { tile: 'z1_grass_a', walk: true, face: 'z1_cliff' },
    d: { tile: 'z1_dirt', walk: true, face: 'z1_cliff' },
    p: { tile: 'z1_path', walk: true, face: 'z1_cliff' },
    c: { tile: 'z1_cobble', walk: true, face: 'z1_cliff' },
    x: { tile: 'z1_grass_a', walk: false, face: 'z1_cliff' }
  };

  // Peta uji Lantai 1 Zona 1: dua tingkat dataran tinggi, tiga tangga, rumah, obor, peti, NPC,
  // langit di tepi utara (baris 0 kosong) dan ceruk langit 2x2 di tepi utara timur (PE-6b A2:
  // dipindah dari tengah tanah agar tampil sebagai langit, bukan "kotak air").
  AeternaMaps.test_f1 = {
    id: 'test_f1',
    mapType: 'FLOOR',
    zone: 1,
    floor: 1,
    name: 'Peta Uji Lantai 1',
    w: 24,
    h: 32,
    danger: false,
    legend: 'z1',
    tiles: [
      "........................",
      "ggggggggggggggggg..ggggg",
      "gggggdggggggggggg..ggggg",
      "gggggdgggggggggggggggggg",
      "gggggdgggggggggggggggggg",
      "gggggdggggggggggggppppgg",
      "gggggddgggggggggggpggggg",
      "ggggggdgggggggggggpggggg",
      "ggggggddddddggggggpggggg",
      "ggggggdgggggggggggpggggg",
      "ggggggdgggggggggggpggggg",
      "ggggggdgggggggggggpggggg",
      "ggggggpggggpggggggpggggg",
      "ggggggpppppppppppppggggg",
      "ggggggggggggpggggggggggg",
      "ggggggggggggpggggggggggg",
      "ggggggggggggpggggggggggg",
      "ggggggggggggpggggggggggg",
      "ggggggggggggpggggggggggg",
      "ggggggggggggpggggggggggg",
      "ggggggggggggpccccccggggg",
      "ggggggggggggpccccccggggg",
      "ggggggggggggpggggggggggg",
      "ggggggggggggpggggggggggg",
      "ggggggggggggpggggggggggg",
      "ggggggggggggpggggggggggg",
      "ggggggggggggpggggggggggg",
      "ggggggggggggpggggggggggg",
      "ggggggggggggpggggggggggg",
      "ggggggggggggpggggggggggg",
      "ggggggggggggpggggggggggg",
      "gggggggggggggggggggggggg"
    ],
    heights: [
      "000000000000000000000000",
      "112222222111110000000000",
      "112222222111110000000000",
      "112222222111110000000000",
      "112222222111110000000000",
      "112222222111110000000000",
      "111111111111110000000000",
      "111111111111110000000000",
      "111111111111110000000000",
      "111111111111110000000000",
      "111111111111110000000000",
      "111111111111110000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000"
    ],
    stairs: [
      { col: 6, row: 12 },
      { col: 11, row: 12 },
      { col: 5, row: 6 }
    ],
    props: [
      { prop: 'z1_tree_a', col: 3, row: 2 },
      { prop: 'z1_tree_a', col: 7, row: 3 },
      { prop: 'z1_tree_a', col: 1, row: 8 },
      { prop: 'z1_tree_a', col: 12, row: 3 },
      { prop: 'z1_tree_a', col: 2, row: 16 },
      { prop: 'z1_tree_a', col: 4, row: 24 },
      { prop: 'z1_tree_a', col: 20, row: 26 },
      { prop: 'z1_tree_a', col: 22, row: 11 },
      { prop: 'z1_tree_a', col: 15, row: 9 },
      { prop: 'z1_house_a', col: 15, row: 18, foot: { w: 3, h: 2 } },
      { prop: 'z1_stairs_next', col: 19, row: 4, foot: { w: 2, h: 1 } },
      { prop: 'torch', col: 7, row: 13 },
      { prop: 'torch', col: 13, row: 19 },
      { prop: 'torch', col: 9, row: 9 },
      { prop: 'z1_bush', col: 9, row: 22 },
      { prop: 'z1_bush', col: 3, row: 20 },
      { prop: 'z1_bush', col: 21, row: 7 },
      { prop: 'z1_bush', col: 10, row: 4 },
      { prop: 'z1_rock_s', col: 5, row: 27 },
      { prop: 'z1_rock_s', col: 17, row: 24 },
      { prop: 'z1_rock_s', col: 10, row: 10 },
      { prop: 'z1_rock_s', col: 8, row: 2 }
    ],
    npcs: [
      {
        id: 'npc_test_f1_guide', col: 9, row: 16, charId: 'npc_villager', dir: 'DOWN',
        name: 'Pemandu Uji', fallbackText: 'Tangga di utara membawamu ke dataran tinggi.'
      }
    ],
    objects: [
      { id: 'chest_test_f1_a', type: 'CHEST', col: 12, row: 8, rarity: 'COMMON' }
    ],
    spawns: {
      default: { col: 12, row: 28, dir: 'UP' },
      plateau: { col: 6, row: 10, dir: 'UP' },
      summit: { col: 5, row: 4, dir: 'DOWN' }
    },
    arenaId: 'arena_z1_field',
    bgm: 'explore',
    backdrop: { sky: 'z1_sky', far: 'z1_far', fg: ['z1_fg_branch_l'] },
    light: 'DAY'
  };

  // PE-6b: peta uji objek (Labirin uji, Lantai 10). Dibuka dari tombol TES "Buka peta uji objek".
  // Selatan: tuas -> pintu (TEST_DOOR), Safe Spot, peti, dua NPC ber-flag, jebakan HP tersembunyi,
  // portal keluar, gerbang Dungeon L5. Utara (lewat pintu atau penghadang): Trap Zone dua gelombang,
  // mini bos, ELITE, tangga naik bersyarat TEST_STAIRS. Danger Gauge aktif sampai checkpoint Safe Spot.
  AeternaMaps.test_obj = {
    id: 'test_obj',
    mapType: 'LABYRINTH',
    zone: 1,
    floor: 10,
    name: 'Peta Uji Objek',
    w: 24,
    h: 32,
    danger: true,
    legend: 'z1',
    tiles: [
      "........................",
      "gggggggggggggggggggggggg",
      "gggggggggggggggggggggggg",
      "gggggggggggpgggggggggggg",
      "gggggggggggpgggggggggggg",
      "gggggggggggpgggggggggggg",
      "gggggggggggpgggggggggggg",
      "gggggggggggpgggggggggggg",
      "gggggggggggpgggggggggggg",
      "gggggggggggpgggggggggggg",
      "gggggggggggpgggggggggggg",
      "gggggggggggpgggggggggggg",
      "gggggggggggpgggggggggggg",
      "gggggggggggpgggggggggggg",
      "xxxxxxxxxxxgxxxxgxxxxxxx",
      "gggggggggggcgggggggggggg",
      "gggggggggggcgggggggggggg",
      "gggggggggggcgggggggggggg",
      "gggggggggggcgggggggggggg",
      "gggggggggggcgggggggggggg",
      "gggggggggggcgggggggggggg",
      "gggggggggggcgggggggggggg",
      "gggggggggggcgggggggggggg",
      "gggggggggggcgggggggggggg",
      "gggggggggggcgggggggggggg",
      "gggggggggggcgggggggggggg",
      "gggggggggggcgggggggggggg",
      "gggggggggggcgggggggggggg",
      "gggggggggggcgggggggggggg",
      "gggggggggggcgggggggggggg",
      "gggggggggggcgggggggggggg",
      "gggggggggggggggggggggggg"
    ],
    heights: [
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "111111111110111101111111",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000",
      "000000000000000000000000"
    ],
    stairs: [],
    props: [
      { prop: 'torch', col: 10, row: 15 },
      { prop: 'torch', col: 12, row: 15 },
      { prop: 'z1_rock_s', col: 2, row: 18 },
      { prop: 'z1_bush', col: 21, row: 18 },
      { prop: 'z1_tree_a', col: 21, row: 9 },
      { prop: 'z1_tree_a', col: 2, row: 11 }
    ],
    npcs: [
      {
        id: 'npc_test_obj_on', col: 14, row: 24, charId: 'npc_villager', dir: 'DOWN', reqFlag: 'TEST_NPC_ON',
        name: 'Penjaga Muncul', fallbackText: 'Aku hanya muncul bila TEST_NPC_ON menyala.'
      },
      {
        id: 'npc_test_obj_off', col: 16, row: 24, charId: 'npc_villager', dir: 'DOWN', hideFlag: 'TEST_NPC_OFF',
        name: 'Penjaga Pergi', fallbackText: 'Aku pergi bila TEST_NPC_OFF menyala.'
      }
    ],
    objects: [
      { id: 'door_test_obj', type: 'DOOR', col: 11, row: 14, openFlag: 'TEST_DOOR',
        lockedText: 'Pintu terkunci. Tarik tuas di barat daya.' },
      { id: 'blocker_test_obj', type: 'BLOCKER', col: 16, row: 14, speciesId: 'mon_z1_wolf', tier: 'MINI_BOSS',
        hideFlag: 'TEST_BLOCK_CLEARED', lockedText: 'Serigala menghadang celah ini.' },
      { id: 'switch_test_obj', type: 'SWITCH', col: 8, row: 20, setFlag: 'TEST_DOOR' },
      { id: 'safe_test_obj', type: 'SAFE_SPOT', col: 4, row: 24 },
      { id: 'chest_test_obj_a', type: 'CHEST', col: 19, row: 22, rarity: 'COMMON' },
      { id: 'trap_test_obj_hp', type: 'TRAP', col: 7, row: 27, mode: 'HP', damage: 10 },
      { id: 'portal_test_obj', type: 'PORTAL_EXIT', col: 2, row: 30, target: { mapId: 'town_z1', spawn: 'default' } },
      { id: 'gate_test_obj_l5', type: 'DUNGEON_GATE', col: 20, row: 30, floor: 5 },
      { id: 'trap_test_obj_wave', type: 'TRAP', col: 5, row: 8, mode: 'WAVE', visible: true,
        waves: [
          [{ speciesId: 'mon_z1_wolf', level: 1 }],
          [{ speciesId: 'mon_z1_wolf', level: 1 }, { speciesId: 'mon_z1_wolf', level: 1 }]
        ],
        setFlag: 'TEST_TRAP_CLEARED' },
      { id: 'boss_test_obj_mini', type: 'BOSS', col: 7, row: 4, speciesId: 'mon_z1_raider_chief', tier: 'MINI_BOSS' },
      { id: 'boss_test_obj_elite', type: 'BOSS', col: 16, row: 4, speciesId: 'mon_z1_sentinel', tier: 'ELITE' },
      { id: 'stairs_test_obj', type: 'STAIRS_NEXT', col: 11, row: 2, reqFlag: 'TEST_STAIRS',
        lockedText: 'Tangga tersegel. (Flag uji TEST_STAIRS belum menyala)' },
      // PE-9a-1
      { id: 'down_test_obj', type: 'STAIRS_DOWN', col: 22, row: 26 },
      { id: 'village_test_obj', type: 'VILLAGE_GATE', col: 22, row: 22 },
      { id: 'md_test_obj', type: 'MD_GATE', col: 1, row: 21, mdId: 'md_z1_1' },
      { id: 'chest_test_obj_loot', type: 'CHEST', col: 17, row: 20,
        loot: { coins: 60, items: [{ id: 'potion', qty: 1 }], materials: [{ id: 'mat_z1_e', qty: 1 }], gear: ['acc_z1_r_gema'] } },
      { id: 'mat_test_obj', type: 'MATERIAL', col: 14, row: 20, materialId: 'mat_z1_u', qty: 3 },
      { id: 'trap_test_obj_confirm', type: 'TRAP', col: 16, row: 27, mode: 'WAVE', visible: true,
        confirmText: 'Kepungan uji: satu gelombang serigala. Lanjutkan?',
        waves: [[{ speciesId: 'mon_z1_wolf', level: 1 }]] },
      { id: 'trap_test_obj_hidden', type: 'TRAP', col: 19, row: 17, mode: 'WAVE', insightReq: 12,
        waves: [[{ speciesId: 'mon_z1_wolf', level: 1 }]] }
    ],
    spawns: {
      default: { col: 11, row: 29, dir: 'UP' },
      safe_spot: { col: 5, row: 24, dir: 'DOWN' },
      north: { col: 11, row: 12, dir: 'UP' }
    },
    arenaId: 'arena_z1_field',
    bgm: 'explore',
    backdrop: { sky: 'z1_sky', far: 'z1_far' },
    light: 'DUSK'
  };

  global.AeternaMaps = AeternaMaps;
})(window);
