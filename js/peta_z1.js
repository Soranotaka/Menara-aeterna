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
 *   npcs    : [{ id, col, row, charId, dir, name, fallbackText }]
 *   objects : [{ id, type, col, row, ... }] (PE-6a: CHEST)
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
  // langit di tepi utara (baris 0 kosong) dan celah langit 2x2 di tanah timur.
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
      "gggggggggggggggggggggggg",
      "gggggdgggggggggggggggggg",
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
      "ggggggggggggpgggggg..ggg",
      "ggggggggggggpgggggg..ggg",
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

  global.AeternaMaps = AeternaMaps;
})(window);
