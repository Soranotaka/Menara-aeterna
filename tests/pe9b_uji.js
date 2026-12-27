/* Uji otomatis PE-9b: peta Lantai 6-9, md_z1_2, dan labyrinth_l10.
 * Bagian data memakai aturan langkah mesin (alat dari pe9c_uji.js); bagian halaman berjalan di Chromium.
 * Jalankan dari akar repo:  node tests/pe9b_uji.js               (Playwright + Chromium)
 *                           node tests/pe9b_uji.js data          hanya data (tanpa halaman)
 *                           node tests/pe9b_uji.js data floor_6  satu peta ("semua" sebagai ganti data = dengan halaman)
 *
 * Istilah: area = ruang terbuka di antara leher jalan. Inti = sel yang kotak 7x7 di sekitarnya (jarak < 4 sel) bebas
 * tepi: dinding, tebing, air, dan sel kosong. Area = inti yang tersambung + sel jalan sampai 4 langkah darinya.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");
const J = JSON.stringify;
const { tool, installTools, startServer } = require("./pe9c_uji.js"); // memuat data_master.js dan peta_z1.js (atau berkas PETA)
const MAPS = global.AeternaMaps, D = global.AeternaData, ONLY = process.argv[3];

let results = [], quiet = false;
function check(name, cond, info) {
  results.push({ name, ok: !!cond, info });
  if (!quiet) console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info).slice(0, 900)));
}

// ---------------------------------------------------------------------------- Isi yang diminta kartu
const items = (...a) => a.map(([id, qty]) => ({ id, qty }));
const mat = (...a) => items(...a);
const T2 = (a, b) => a + "\n" + b;
const ROCK_TEXT = "Batu besar berlumut. Tidak ada yang istimewa.";
const SPECIES = ["wolf", "raider", "slime", "sentinel"];
const E = (s, level, tier) => Object.assign({ speciesId: "mon_z1_" + s, level }, tier ? { tier } : {});
const FLOORS = {
  floor_6: {
    trips: [["from_below", "obj_vgate_6"], ["from_village", "obj_stairs_6"]], guards: "L M L M", free: "L L M M H H", quest: ["sq_z1_f6_raider", "raider"], arena: "z1_forest", report: "obj_trap_f6",
    must: ["obj_down_6", "obj_stairs_6", "obj_vgate_6", "obj_trap_f6"], gates: ["obj_down_6", "obj_stairs_6", "obj_vgate_6"], spawns: ["default", "from_above", "from_below", "from_village"],
    door: "Pintu ini terkunci dari seberang. Tuasnya ada di dekat tangga naik.",
    stairs: ["F6_TRAP_CLEARED", "Kawanan monster masih berkeliaran rapat di cekungan utara. Belum aman memaksa naik ke Lantai 7 sekarang."],
    chests: { obj_chest_f6_1: { coins: 150, items: items(["potion", 2], ["antidote", 1]) }, obj_chest_f6_2: { materials: mat(["mat_z1_u", 2]) }, obj_chest_f6_3: { coins: 80, items: items(["bandage", 1]) } }, best: "obj_chest_f6_1",
    trapChests: [["obj_trap_f6_1", "obj_chest_f6_1", [[E("slime", 6), E("slime", 6)], [E("wolf", 6), E("sentinel", 6)]]]],
    glint: [40, "antidote"], hp: ["obj_trap_f6_2", 40], ruin: "obj_ruin_f6_1",
    npcs: [
      ["npc_guard_f6_1", 2, "Angin dataran ini kencang sekali.", ["Di dataran tinggi ini, angin sering menyamarkan bunyi langkah monster dari arah samping.", "Serigala Padang dan Penjarah Padang kerap melintas di sepanjang jalur reruntuhan batu ini."]],
      ["npc_villager_f6_2", 0, "Reruntuhan rendah ini menahan angin.", ["Dinding batu rendah di tepi jalur membantu meredam embusan angin dataran tinggi.", "Hati-hati pada pijakan di cekungan batu, Lendir Embun kadang meninggalkan jejak licin."]],
      ["npc_player_f6_3", 0, "Kuda-kuda gampang goyah di sini.", ["Tanah berbatu dan angin samping di dataran ini membuat langkah mudah goyah saat bertarung.", "Berhadapan dengan Penjaga Batu Lonceng di padang lapang begini butuh pijakan yang mantap."]],
      ["npc_player_f6_4", 0, "Cekungan batunya cukup curam.", ["Jarak pandang di dataran ini memang luas, tapi cekungan batu di beberapa sisi cukup dalam.", "Aku berhenti sebentar buat merapikan tali sepatu dan memeriksa isi kantong ramuan."]]
    ],
    extraNpcs: [
      ["npc_player_f6_1", ["Tolong... kami terkepung di cekungan utara! Kawanan monster itu menutup jalan keluar!", "Hati-hati kalau mau turun ke sana, jumlah mereka dua gelombang sekaligus!"]],
      ["npc_player_f6_2", ["Bar HP-ku hampir habis... tolong jangan tinggalkan kami di sini!", "Pastikan persediaan potion-mu penuh dulu sebelum melangkah ke tengah cekungan!"]]
    ],
    insc: [
      ["obj_insc_f6_1", ["z1_arch"], T2("Tiang gapura batu rendah ini retak oleh angin dan lumut tipis di pangkalnya.", "Ukiran garis penunjuk arah di ambangnya sudah aus termakan cuaca."), "road"],
      ["obj_insc_f6_2", ["z1_crate"], T2("Peti kayu perbekalan yang kosong tergeletak miring di sudut cekungan batu.", "Di sisi tutupnya ada bekas ikatan tali dan debu halus yang terbawa angin."), "end"],
      ["obj_insc_f6_3", ["z1_rock_l"], T2("Batu besar di pinggir jalur ini dipenuhi goresan bilah di salah satu sisinya.", "Sejumlah pendaki tampaknya sering menjadikannya patokan arah di dataran ini."), "road"]
    ]
  },
  floor_7: {
    trips: [["from_below", "obj_vgate_7"], ["from_village", "obj_stairs_7"]], guards: "L M L M", free: "L L M M H H", quest: ["sq_z1_f7_sentinel", "sentinel"], arena: "z1_forest", block: "obj_block_f7", report: "obj_block_f7",
    blocker: ["F7_MBOSS_CLEARED", "Kepala Penjarah Bukit menguasai celah utara. Temui Kensei di Desa Singgah dan istirahat dulu sebelum menerobos."],
    must: ["obj_down_7", "obj_stairs_7", "obj_vgate_7", "obj_mdgate_2"], gates: ["obj_down_7", "obj_stairs_7", "obj_vgate_7", "obj_mdgate_2"], spawns: ["default", "from_above", "from_below", "from_dungeon", "from_village"],
    door: "Pintu ini terkunci dari sisi seberang. Tuasnya ada di dekat tangga naik.",
    stairs: ["F7_MBOSS_CLEARED", "Tangga menuju Lantai 8 masih terhalang Kepala Penjarah Bukit di jalur utara."],
    chests: { obj_chest_f7_1: { coins: 170, items: items(["potion", 2], ["bandage", 1]) }, obj_chest_f7_2: { gear: ["wpn_z1_u_sword"] }, obj_chest_f7_3: { coins: 90, items: items(["antidote", 1]) } }, best: "obj_chest_f7_2",
    trapChests: [["obj_trap_f7_1", "obj_chest_f7_2", [[E("raider", 7), E("raider", 7)], [E("sentinel", 7, "ELITE"), E("raider", 7)]]]],
    glint: [45, "bandage"], hp: ["obj_trap_f7_2", 45], md: "obj_mdgate_2",
    npcs: [
      ["npc_guard_f7_1", 2, "Angin dingin lereng ini menusuk.", ["Jalan batu kelabu di lereng ini sepi, jadi bunyi langkah Penjaga Batu Lonceng terdengar jelas.", "Jangan terlalu mepet ke tepi tebing saat menghindar dari sergapan Penjarah Padang."]],
      ["npc_villager_f7_1", 2, "Lereng batu ini terasa sepi sekali.", ["Angin dingin dari arah tebing sering membuat tangan cepat kaku kalau lupa mengenakan sarung tangan.", "Batu kelabu di tepi lereng mudah licin jika terkena jejak Lendir Embun. Jaga pijakanmu."]],
      ["npc_player_f7_2", 0, "Suasana di lereng ini dingin sekali.", ["Serigala Padang di lantai ini bergerak cepat menyusuri lereng batu kelabu yang lengang.", "Aku berhenti sebentar di dekat tebing untuk mengatur napas dan merapikan pegangan pedang."]],
      ["npc_player_f7_3", 0, "Jalan batu kelabu ini cukup menanjak.", ["Menahan ayunan Penjaga Batu Lonceng di jalan miring bikin bahu cepat pegal dan kaku.", "Di lereng sepi begini, lebih baik selalu memastikan persediaan ramuan sebelum melangkah jauh."]]
    ],
    insc: [
      ["obj_insc_f7_1", ["z1_fence"], T2("Deretan pagar kayu tua berdiri di tepi tebing, kayunya kusam oleh angin dingin.", "Seutas kain penanda yang pudar masih terikat erat pada salah satu tiangnya."), "edge"],
      ["obj_insc_f7_2", ["z1_barrel"], T2("Sebuah tong kayu kosong tergeletak miring di ujung jalan cabang berbatu ini.", "Simpai besinya mulai berkarat, hanya ada debu kelabu yang menumpuk di dalamnya."), "end"],
      ["obj_insc_f7_3", ["z1_rock_s"], T2("Tumpukan batu kecil tersusun rapi di pinggir jalan batu kelabu yang lengang.", "Susunannya tampak seperti penanda jalur yang ditinggalkan para pelintas."), "road"]
    ]
  },
  floor_8: {
    trips: [["from_below", "obj_vgate_8"], ["from_village", "obj_stairs_8"]], guards: "L M L M", free: "L L M M H H", quest: ["sq_z1_f8_slime", "slime"], arena: "z1_plains",
    must: ["obj_down_8", "obj_stairs_8", "obj_vgate_8"], gates: ["obj_down_8", "obj_stairs_8", "obj_vgate_8"], spawns: ["default", "from_above", "from_below", "from_village"],
    door: "Pintu ini terkunci rapat dari sisi seberang. Tuasnya ada di dekat tangga naik.",
    stairs: ["F8_INN_RESTED", "Ketegangan di Desa Lantai 8 masih memanas. Selesaikan urusan di desa dan beristirahatlah di penginapan sebelum naik ke Lantai 9."],
    chests: { obj_chest_f8_1: { coins: 190, items: items(["potion", 2], ["smoke_bomb", 1]) }, obj_chest_f8_2: { materials: mat(["mat_z1_e", 1], ["mat_z1_u", 1]) }, obj_chest_f8_3: { coins: 100, items: items(["bandage", 1], ["revive_item", 1]) } }, best: "obj_chest_f8_2",
    trapChests: [["obj_trap_f8_1", "obj_chest_f8_2", [[E("wolf", 8), E("wolf", 8)], [E("slime", 8, "ELITE"), E("sentinel", 8)]]]],
    glint: [50, "antidote"], hp: ["obj_trap_f8_2", 50], ruin: "obj_ruin_f8_1",
    npcs: [
      ["npc_guard_f8_2", 2, "Angin punggung bukit ini kencang.", ["Embusan angin di punggung bukit ini kencang sekali. Jaga keseimbanganmu saat melangkah di tepi.", "Penjarah Padang dan Serigala Padang kerap melintas di sepanjang jalur berbatu yang lapang ini."]],
      ["npc_villager_f8_1", 2, "Rumput pucatnya rebah ditiup angin.", ["Di ketinggian ini, hanya rumput pucat yang sanggup bertahan menahan dinginnya angin tebing.", "Batu di punggung bukit mudah licin kalau dilewati Lendir Embun. Perhatikan pijakanmu."]],
      ["npc_player_f8_1", 0, "Berdiri di tepi tebing bikin goyah.", ["Angin samping dari tepi tebing membuat ayunan pedang terasa lebih berat daripada di lantai bawah.", "Aku berhenti sebentar merapikan tali zirah sebelum melanjutkan perjalanan di punggung bukit ini."]],
      ["npc_player_f8_2", 0, "Jalur berbatu ini menguras tenaga.", ["Menghadapi Penjaga Batu Lonceng di tanah berbatu begini membuat bahu dan kaki cepat pegal.", "Lebih baik mengatur napas dulu di dekat dinding batu daripada memaksa maju saat tenaga menipis."]]
    ],
    insc: [
      ["obj_insc_f8_1", ["z1_bush"], T2("Rumpun semak berdaun pucat ini miring permanen mengikuti arah angin kencang.", "Rantingnya yang kering bergesekan pelan tiap kali embusan dari tebing lewat."), "road"],
      ["obj_insc_f8_2", ["z1_crate"], T2("Sebuah peti kayu tua yang sudah kosong tertinggal di ujung jalan cabang ini.", "Engselnya berkarat dan bagian dalamnya hanya dipenuhi debu serta rumput kering."), "end"],
      ["obj_insc_f8_3", ["z1_tree_a", "z1_tree_b"], T2("Sebatang pohon kerdil tumbuh kokoh di sela batu keras dekat tepi tebing.", "Kulit batangnya terkelupas sebagian oleh angin dingin yang bertiup terus."), "edge"]
    ]
  },
  floor_9: {
    trips: [["from_below", "obj_vgate_9"]], length: [190, 230], guards: "L M M", free: "L M H H", quest: ["sq_z1_f9_clear", null], arena: "z1_plains", block: "obj_block_f9", report: "obj_block_f9", sideBlock: true,
    blocker: ["F9_CRISIS_CLEARED", "Celah batu di depan dipenuhi geraman monster. Sebaiknya temui Kensei di aula Desa Lantai 9 dulu."],
    must: ["obj_down_9", "obj_stairs_9", "obj_vgate_9"], gates: ["obj_down_9", "obj_stairs_9", "obj_vgate_9"], spawns: ["before_stairs", "default", "from_above", "from_below", "from_village"],
    door: "Pintu ini terkunci dari sisi seberang. Tuas pembukanya ada dekat tangga naik.",
    stairs: ["F9_READY_L10", "Tangga menuju Labirin Lantai 10. Selesaikan rapat besar di Desa Lantai 9 dulu."],
    chests: { obj_chest_f9_1: { coins: 220, items: items(["potion", 2], ["bandage", 1], ["antidote", 1]) }, obj_chest_f9_2: { gear: ["arm_z1_u_armor"] }, obj_chest_f9_3: { coins: 110, items: items(["potion", 1]) } }, best: "obj_chest_f9_2",
    trapChests: [["obj_trap_f9_1", "obj_chest_f9_1", [[E("raider", 9), E("raider", 9)], [E("wolf", 9, "ELITE"), E("slime", 9)]]], ["obj_trap_f9_2", "obj_chest_f9_2", [[E("sentinel", 9), E("wolf", 9)], [E("sentinel", 9, "ELITE"), E("raider", 9)]]]],
    glint: [55, "bandage"], hp: ["obj_trap_f9_3", 55], ruin: "obj_ruin_f9_1",
    npcs: [
      ["npc_guard_f9_1", 2, "Tembok batu di utara tinggi sekali.", ["Angin di padang perbatasan ini terasa sangat dingin. Jaga kuda-kudamu saat melintas.", "Penjaga Batu Lonceng dan Penjarah Padang kerap berkeliaran di sekitar celah batu padang ini."]],
      ["npc_villager_f9_2", 2, "Angin padang ini bertiup tanpa henti.", ["Tembok batu kelabu di cakrawala utara selalu membuat padang ini terasa begitu luas dan sunyi.", "Hati-hati bila melintas di dekat celah batu, jejak Lendir Embun kadang membuat pijakan licin."]],
      ["npc_player_f9_2", 0, "Padang perbatasan ini terasa lengang.", ["Serigala Padang di dataran ini bergerak lebih agresif. Aku berhenti sebentar untuk mengatur napas.", "Di padang terbuka seperti ini, ruang pandang memang luas, tapi anginnya cepat menguras tenaga."]],
      ["npc_player_f9_3", 0, "Celah batu di sini cukup menyempit.", ["Aku sedang memeriksa isi kantong ramuan dan pegangan pedang sebelum melangkah lebih jauh.", "Menghadapi Penjarah Padang di antara celah batu butuh kewaspadaan tinggi agar tidak terdesak."]]
    ],
    insc: [
      ["obj_insc_f9_1", ["z1_rock_l"], T2("Batu besar kelabu ini menghadap lurus ke tembok raksasa di cakrawala utara.", "Permukaannya licin tergerus angin padang yang bertiup kencang sepanjang waktu."), "road"],
      ["obj_insc_f9_2", ["z1_barrel"], T2("Sebuah tong kayu tua yang kosong tergeletak miring di ujung celah batu ini.", "Kayunya kering dan retak, hanya menyisakan debu halus dari padang perbatasan."), "end"],
      ["obj_insc_f9_3", ["z1_fence"], T2("Deretan pagar kayu penanda jalur berdiri miring menahan embusan angin padang.", "Beberapa pasaknya tampak aus, menandakan jalan ini sering dilewati pendaki."), "road"]
    ]
  }
};

// ---------------------------------------------------------------------------- Alat
const typeOf = (o) => o.type || o.kind;
const key = (c, r) => c + "|" + r;
const STEPS = [[0, -1], [0, 1], [-1, 0], [1, 0]];
const dist = (a, b) => Math.hypot(a.col - b.col, a.row - b.row);
const GATE = ["BLOCKER", "BOSS"], OPEN = ["BLOCKER", "BOSS", "DOOR"];
const shape = (o) => {
  const e = o.enemies, n = new Set(e.map((x) => x.speciesId)).size, elite = e.filter((x) => x.tier === "ELITE").length;
  if (e.some((x) => x.level !== undefined || (x.tier && x.tier !== "ELITE"))) return "?";
  if (elite) return e.length === 2 && elite === 1 ? "H" : "?";
  return e.length === 2 && n === 1 ? "L" : e.length === 3 && n === 2 ? "M" : "?";
};
const has = (m, s) => m.enemies.some((e) => e.speciesId === "mon_z1_" + s);
const NAMES = { wolf: /Serigala/, slime: /Lendir/, raider: /Penjarah/, sentinel: /Penjaga Batu/ };

// Area terbuka (lihat catatan di atas). Tiap area: { cells: Set, w, h, kind: LAPANG | SEDANG | KECIL | "?" }.
function areasOf(M, Z) {
  const same = (c, r, h) => Z.land(c, r) && Z.H(c, r) === h, core = new Set();
  for (let r = 0; r < M.h; r++) for (let c = 0; c < M.w; c++) {
    if (!Z.land(c, r)) continue; const h = Z.H(c, r); let ok = true;
    for (let y = -3; y <= 3 && ok; y++) for (let x = -3; x <= 3; x++) if (!same(c + x, r + y, h)) { ok = false; break; }
    if (ok) core.add(key(c, r));
  }
  const seen = new Set(), out = [];
  core.forEach((k) => {
    if (seen.has(k)) return; const q = [k.split("|").map(Number)], cells = new Map([[k, 0]]); seen.add(k);
    for (let i = 0; i < q.length; i++) STEPS.forEach(([x, y]) => { const n = [q[i][0] + x, q[i][1] + y], m = key(...n); if (core.has(m) && !seen.has(m)) { seen.add(m); cells.set(m, 0); q.push(n); } });
    const size = q.length;
    for (let i = 0; i < q.length; i++) { const d = cells.get(key(...q[i])); if (d >= 4) continue; STEPS.forEach(([x, y]) => { const n = [q[i][0] + x, q[i][1] + y], m = key(...n); if (Z.land(...n) && Z.H(...n) === Z.H(...q[i]) && !cells.has(m)) { cells.set(m, d + 1); q.push(n); } }); }
    const cs = q.map((x) => x[0]), rs = q.map((x) => x[1]), a = { cells: new Set(cells.keys()), core: size, c0: Math.min(...cs), r0: Math.min(...rs), w: Math.max(...cs) - Math.min(...cs) + 1, h: Math.max(...rs) - Math.min(...rs) + 1 };
    a.col = a.c0 + (a.w - 1) / 2; a.row = a.r0 + (a.h - 1) / 2;
    let box = false; for (let r = a.r0; r <= a.r0 + a.h - 17 && !box; r++) for (let c = a.c0; c <= a.c0 + a.w - 17 && !box; c++) { box = true; for (let y = 0; y < 17 && box; y++) for (let x = 0; x < 17; x++) if (!a.cells.has(key(c + x, r + y)) && !(Z.land(c + x, r + y) && Z.H(c + x, r + y) === Z.H(q[0][0], q[0][1]))) { box = false; break; } }
    a.kind = a.w >= 24 && a.h >= 20 && box ? "LAPANG" : a.w >= 12 && a.w <= 19 && a.h >= 12 && a.h <= 19 ? "SEDANG" : a.w >= 8 && a.w <= 11 && a.h >= 8 && a.h <= 11 ? "KECIL" : "?";
    out.push(a);
  });
  return out;
}
const CONTENT = (o) => ["CHEST", "MATERIAL", "MONSTER", "NPC", "INSCRIPTION", "STAIRS_NEXT", "STAIRS_DOWN", "VILLAGE_GATE", "SWITCH", "MD_GATE"].includes(typeOf(o)); // tanpa pintu, penghadang, jebakan, hiasan
const plans = {}; // jalur memutar untuk bagian halaman

function partFloor(id, only) { // only: berhenti sesudah denah (dipakai saat menggambar peta)
  const C = FLOORS[id], M = MAPS[id], Z = tool(M, { sisiTegak: true }), { obj, field, spawn, steps, beside, ALL } = Z, F = M.floor;
  const mons = M.objects.filter((o) => typeOf(o) === "MONSTER"), guards = mons.filter((o) => o.guard), free = mons.filter((o) => !o.guard), [lo, hi] = C.length || [150, 190];
  // ---------------------------------------------------------------- Bentuk
  check("1.1 danger false, " + M.w + "x" + M.h + ", semua baris lengkap", M.danger === false && M.w <= 96 && M.h <= 96 && M.tiles.length === M.h && M.heights.length === M.h && M.tiles.concat(M.heights).every((l) => l.length === M.w));
  check("1.7 titik muncul lengkap, ID tidak ganda, jenis peta, suasana, arena " + C.arena, J(Object.keys(M.spawns).sort()) === J(C.spawns) && new Set(ALL.map((o) => o.id)).size === ALL.length && M.mapType === "FLOOR" && F === +id.slice(6) && M.light === "DAY" && M.arenaId === C.arena, [Object.keys(M.spawns), M.light, M.arenaId]);
  const doors = ALL.filter((o) => typeOf(o) === "DOOR"), doorAt = new Set(doors.map((o) => key(o.col, o.row)));
  const all = field(spawn("default"), OPEN), closed = field(spawn("default"), GATE); let open = 0; const lost = [], lostClosed = [];
  const solid = new Set(ALL.filter((o) => !["TRAP", "MONSTER", "BLOCKER", "DOOR"].includes(typeOf(o))).map((o) => key(o.col, o.row)));
  for (let r = 0; r < M.h; r++) for (let c = 0; c < M.w; c++) if (Z.land(c, r) && !Z.propCells.has(key(c, r)) && !solid.has(key(c, r))) { open++; if (all[r][c] < 0) lost.push([c, r]); if (closed[r][c] < 0 && !doorAt.has(key(c, r))) lostClosed.push([c, r]); }
  check("1.6 semua sel terhubung ke default, juga saat pintu pintas tertutup", !lost.length && !lostClosed.length, [lost.length, lost.slice(0, 9), lostClosed.length, lostClosed.slice(0, 9)]);
  const share = open / (M.w * M.h); check("1b 35-50% peta bisa diinjak (" + (share * 100).toFixed(1) + "%)", share >= 0.35 && share <= 0.5);
  const seen = new Set(), flat = [], levels = new Set();
  for (let r = 0; r < M.h; r++) for (let c = 0; c < M.w; c++) {
    if (!Z.land(c, r) || Z.propCells.has(key(c, r)) || seen.has(key(c, r))) continue; const h = Z.H(c, r), q = [[c, r]]; seen.add(key(c, r)); levels.add(h); let stair = false;
    for (let i = 0; i < q.length; i++) { const [a, b] = q[i]; if (Z.stairs.has(key(a, b + 1))) stair = true; STEPS.forEach(([x, y]) => { const n = [a + x, b + y]; if (Z.land(...n) && !Z.propCells.has(key(...n)) && Z.H(...n) === h && !seen.has(key(...n))) { seen.add(key(...n)); q.push(n); } }); }
    if (h > 0 && !stair) flat.push([c, r, q.length]);
  }
  check("1.1 tingkat " + [...levels].sort().join(",") + "; tiap dataran tinggi punya tangga; semua tangga sah", levels.size >= 2 && !flat.length && M.stairs.every((s) => Z.land(s.col, s.row) && Z.land(s.col, s.row - 1) && Z.H(s.col, s.row - 1) === Z.H(s.col, s.row) + 1), flat);
  const covered = []; for (let r = 0; r < M.h; r++) for (let c = 0; c < M.w; c++) if (Z.land(c, r)) for (let k = 1; k <= 2 && r + k < M.h; k++) if (M.tiles[r + k][c] !== "." && Z.H(c, r + k) - Z.H(c, r) >= k) covered.push([c, r]);
  check("Tidak ada sel jalan yang tertutup tebing di selatannya", !covered.length, covered.slice(0, 9));

  const routes = C.trips.map(([a, b]) => Z.route(a, b, GATE)), len = C.trips.map(([a, b]) => steps(a, b, GATE)), main = [].concat(...routes);
  const toMain = (o) => Math.min(...main.map(([c, r]) => Math.hypot(c - o.col, r - o.row)));
  const fromMain = field(main.map(([c, r]) => [c, r]), GATE), offMain = (o) => { if (["MONSTER", "TRAP"].includes(typeOf(o))) return fromMain[o.row][o.col]; const b = beside(fromMain, o); return b ? b[2] : -1; };
  C.trips.forEach(([a, b], i) => check("1.3 perjalanan " + a + " -> " + b + ": " + len[i] + " langkah (" + lo + "-" + hi + ")", len[i] >= lo && len[i] <= hi));
  const layersOf = (rt) => { const by = []; rt.forEach(([c, r, d]) => (by[d] = by[d] || []).push([c, r])); return by; };
  const thin = routes.map((rt) => { let run = 0, worst = 0; layersOf(rt).forEach((l) => { if (l.some(([c, r]) => Math.min(Z.span(c, r), Z.vspan(c, r)) >= 8)) run = 0; else worst = Math.max(worst, ++run); }); return worst; });
  check("1.2 ruas sempit paling panjang 12 langkah: " + J(thin), thin.every((x) => x <= 12), thin);
  const lean = []; M.tiles.forEach((l, r) => [...l].forEach((ch, c) => { if (Z.land(c, r) && (Z.span(c, r) < 3 || Z.vspan(c, r) < 3)) lean.push([c, r]); }));
  const fat = Z.fatField(obj(C.gates[0])), thinTo = ALL.filter((o) => (CONTENT(o) || typeOf(o) === "TRAP") && !Z.fatNear(fat, o, 3)).map((o) => o.id);
  check("1.2 leher jalan >= 3 sel ke semua benda (hiasan dan tingkat dihitung); celah 1 sel hanya di penghadang dan pintu", !thinTo.length && !lean.length, [thinTo, lean.slice(0, 9)]);

  // ---------------------------------------------------------------- Area
  const areas = areasOf(M, Z), by = (k) => areas.filter((a) => a.kind === k), L = by("LAPANG"), S = by("SEDANG"), K = by("KECIL"), areaAt = (c, r) => areas.findIndex((a) => a.cells.has(key(c, r)));
  const say = (a) => a.kind + " " + a.w + "x" + a.h + " @" + a.c0 + "," + a.r0;
  check("1b " + areas.length + " area (14-18): lapang " + L.length + " (2), sedang " + S.length + " (7-9), kecil " + K.length + " (5-7)", areas.length >= 14 && areas.length <= 18 && L.length === 2 && S.length >= 7 && S.length <= 9 && K.length >= 5 && K.length <= 7 && !by("?").length, areas.map(say));
  // Tetangga area: dua area yang tersambung lewat sel di luar area mana pun (atau bersentuhan).
  const link = areas.map(() => new Set()), done = new Set();
  for (let r = 0; r < M.h; r++) for (let c = 0; c < M.w; c++) {
    if (!Z.land(c, r)) continue; const here = areaAt(c, r);
    if (here >= 0) { [[1, 0], [0, 1]].forEach(([x, y]) => { if (!Z.land(c + x, r + y)) return; areas.forEach((a, i) => { if (i !== here && a.cells.has(key(c + x, r + y))) { link[here].add(i); link[i].add(here); } }); }); continue; }
    if (done.has(key(c, r))) continue; const q = [[c, r]], near = new Set(); done.add(key(c, r));
    for (let i = 0; i < q.length; i++) STEPS.forEach(([x, y]) => { const n = [q[i][0] + x, q[i][1] + y]; if (!Z.land(...n)) return; const a = areaAt(...n); if (a >= 0) near.add(a); else if (!done.has(key(...n))) { done.add(key(...n)); q.push(n); } });
    near.forEach((a) => near.forEach((b) => { if (a !== b) link[a].add(b); }));
  }
  if (L.length === 2) { const [a, b] = L.map((x) => areas.indexOf(x)), d = { [a]: 0 }, q = [a]; for (let i = 0; i < q.length; i++) link[q[i]].forEach((n) => { if (d[n] === undefined) { d[n] = d[q[i]] + 1; q.push(n); } }); check("1b dua area lapang tidak bersebelahan (" + (d[b] - 1) + " area di antaranya, minimal 2)", d[b] >= 3, d[b]); }
  const walkOrder = routes.map((rt) => { const out = []; layersOf(rt).forEach((l) => { const n = {}; l.forEach(([c, r]) => { const a = areaAt(c, r); if (a >= 0) n[a] = 1; }); Object.keys(n).forEach((a) => { if (!out.includes(+a)) out.push(+a); }); }); return out; });
  check("1b tiap perjalanan lewat area lapang, minimal 4 area sedang/lapang, maksimal 2 area kecil dan tidak berurutan: " + walkOrder.map((o) => o.map((i) => areas[i].kind[0]).join("")).join(" | "), walkOrder.every((o) => { const s = o.map((i) => areas[i].kind[0]).join(""); return s.includes("L") && (s.match(/[LS]/g) || []).length >= 4 && (s.match(/K/g) || []).length <= 2 && !s.includes("KK"); }));
  const line = (f) => Math.max(...areas.map((a) => areas.filter((b) => Math.abs(b[f] - a[f]) <= 0.5).length));
  check("1b letak area tidak berjajar seperti kisi (paling banyak " + line("col") + " setajuk kolom, " + line("row") + " sebaris; maksimal 4)", line("col") <= 4 && line("row") <= 4);
  if (only) return { areas, routes, main, fromMain, Z, len, thin };
  const inside = areas.map((a) => ALL.filter((o) => CONTENT(o) && a.cells.has(key(o.col, o.row))));
  const list = areas.map((a, i) => say(a) + ": " + inside[i].map((o) => o.id).join(", ")); if (!quiet) console.log(list.map((x) => "        " + x).join("\n"));
  check("1b tiap area berisi minimal satu", inside.every((l) => l.length), list.filter((x, i) => !inside[i].length));
  check("1b area lapang berisi minimal dua, berjarak >= 8 sel", areas.every((a, i) => a.kind !== "LAPANG" || inside[i].some((x) => inside[i].some((y) => dist(x, y) >= 8))));
  const out = ALL.filter((o) => ["MONSTER", "NPC"].includes(typeOf(o)) && !areas.some((a) => ["LAPANG", "SEDANG"].includes(a.kind) && a.cells.has(key(o.col, o.row)))).map((o) => o.id);
  check("1b kawanan dan orang hanya di area sedang dan lapang", !out.length, out);
  const glints = M.objects.filter((o) => typeOf(o) === "MATERIAL"), exits = [];
  walkOrder.forEach((o, t) => o.forEach((i) => { if (areas[i].kind !== "LAPANG") return; const ls = layersOf(routes[t]); let last = -1; ls.forEach((l, d) => { if (l.some(([c, r]) => areas[i].cells.has(key(c, r)))) last = d; }); const near = Math.min(...ls[last].map(([c, r]) => Math.min(...glints.map((g) => Math.hypot(g.col - c, g.row - r))))); if (near > 8) exits.push([say(areas[i]), ls[last][0], near]); }));
  check("1b di area lapang, kilauan dekat jalan keluar yang benar (<= 8 sel)", !exits.length, exits);

  // ---------------------------------------------------------------- Tujuan, pintu pintas, penghadang
  check("1.6 semua tempat wajib tercapai saat pintu tertutup", C.must.concat(Object.keys(C.chests), C.ruin || [], C.insc.map((x) => x[0]), "obj_switch_f" + F + "_1").every((x) => obj(x) && (typeOf(obj(x)) === "TRAP" ? closed[obj(x).row][obj(x).col] >= 0 : steps("default", x, GATE) >= 0)), C.must.filter((x) => !obj(x) || steps("default", x, GATE) < 0));
  const st = "obj_stairs_" + F, flag = "F" + F + "_SHORTCUT_OPEN", dr = obj("obj_door_f" + F + "_1"), sw = obj("obj_switch_f" + F + "_1");
  check("1.6 pintu dan tuas: ID, flag, teks", dr && sw && typeOf(dr) === "DOOR" && dr.openFlag === flag && dr.lockedText === C.door && typeOf(sw) === "SWITCH" && sw.setFlag === flag);
  const cut = ["default", "from_below"].map((s) => [steps(s, st, OPEN), steps(s, st, GATE)]);
  check("1.6 lewat pintas " + cut.map((x) => x[0]).join(" / ") + " langkah (maks 40); tertutup: jalan panjang", cut.every((x) => x[0] > 0 && x[0] <= 40 && x[1] >= 150), cut);
  check("1.6 tuas di sisi tangga", steps("from_above", sw.id, GATE) >= 0 && steps("from_above", sw.id, GATE) <= 10 && steps("default", sw.id, GATE) >= 140, [steps("from_above", sw.id, GATE), steps("default", sw.id, GATE)]);
  const lane = Z.route("from_below", st, OPEN);
  check("1.6 pintas tanpa monster (tiap kawanan > 8 sel dari lorong)", mons.every((m) => lane.every(([c, r]) => Math.hypot(c - m.col, r - m.row) > 8)), mons.map((m) => [m.id, Math.min(...lane.map(([c, r]) => Math.round(Math.hypot(c - m.col, r - m.row))))]).filter((x) => x[1] <= 8));
  const beforeStairs = M.spawns.from_above, sObj = obj(st), front = (s, o) => s.col === o.col && s.row === o.row + 1, dn = obj("obj_down_" + F);
  check("1.7 tangga turun tanpa syarat dekat from_below; from_above, from_village, dan from_below di depan tangga dan gerbangnya", dn && typeOf(dn) === "STAIRS_DOWN" && !dn.reqFlag && front(M.spawns.from_below, dn) && front(beforeStairs, sObj) && front(M.spawns.from_village, obj("obj_vgate_" + F)) && dist(M.spawns.default, dn) <= 8);
  check("5 tangga naik: syarat dan teks", typeOf(sObj) === "STAIRS_NEXT" && sObj.reqFlag === C.stairs[0] && sObj.lockedText === C.stairs[1], sObj);
  if (C.block) {
    const b = obj(C.block);
    check("5 " + C.block + ": Kepala Penjarah MINI_BOSS, hideFlag, teks, tanpa reqFlag", typeOf(b) === "BLOCKER" && b.speciesId === "mon_z1_raider_chief" && b.tier === "MINI_BOSS" && b.hideFlag === C.blocker[0] && b.lockedText === C.blocker[1] && !("reqFlag" in b), b);
    if (!C.sideBlock) check("5 penghadang menutup satu-satunya jalan ke tangga; desa tidak tertutup", steps("from_village", C.block, []) > 0 && steps("from_village", st, []) === -1 && steps("from_below", C.trips[0][1], []) === len[0] && steps("from_above", sw.id, []) >= 0);
  }
  if (C.report) { // tempat lapor = desa
    const b = obj(C.report), f = field([b.col, b.row], GATE), v = beside(f, obj("obj_vgate_" + F))[2], home = obj("obj_door_f" + F + "_2");
    check("1.6 " + C.report + " -> desa " + v + " langkah (maks 100 tanpa pintu pulang)", v > 0 && v <= 100 && !home, v);
  }
  if (F === 9) {
    const g = steps("from_village", C.block, GATE), s = steps("from_village", st, GATE), bs = M.spawns.before_stairs, way = Z.route("from_village", st, GATE);
    check("1.4 Celah Timur di cabang timur, " + g + " langkah dari desa (40-70), di luar jalur utama", g >= 40 && g <= 70 && offMain(obj(C.block)) >= 4 && obj(C.block).col > M.w / 2, [g, offMain(obj(C.block))]);
    check("1.4 tangga " + s + " langkah dari gerbang desa (10-15); before_stairs tepat di selatannya menghadap UP", s >= 10 && s <= 15 && bs.col === sObj.col && bs.row === sObj.row + 1 && bs.dir === "UP", [s, bs]);
    check("1.4 tanpa monster di antara gerbang desa dan tangga (> 8 sel)", mons.every((m) => way.every(([c, r]) => Math.hypot(c - m.col, r - m.row) > 8)));
    const back = field(spawn("default"), ["BOSS"], undefined), hid = []; ALL.forEach((o) => { if (CONTENT(o) && !beside(back, o) && typeOf(o) !== "MONSTER") hid.push(o.id); });
    check("1.5 di balik Celah Timur ada isi: " + hid.join(", "), hid.length >= 1, hid);
  }
  const vg = obj("obj_vgate_" + F); check("5 gerbang desa ke village_" + F, typeOf(vg) === "VILLAGE_GATE");

  // ---------------------------------------------------------------- Monster
  const sorted = (l) => l.map(shape).sort().join(" ");
  check("2 kawanan di jalan " + C.guards + ", di cabang " + C.free, sorted(guards) === C.guards.split(" ").sort().join(" ") && sorted(free) === C.free.split(" ").sort().join(" "), mons.map((m) => [m.id, shape(m)]));
  const order = guards.map((m) => { for (let i = 0, base = 0; i < routes.length; base += len[i++] + 1) { const d = field([m.col, m.row], OPEN), hit = routes[i].filter(([c, r]) => d[r][c] >= 0 && d[r][c] <= 4).map((x) => x[2]); if (hit.length) return [base + Math.min(...hit), i, shape(m), m.id]; } return [1e9, -1, "?", m.id]; }).sort((a, b) => a[0] - b[0]);
  check("2 urutan di jalan per perjalanan: " + order.map((x) => x[2]).join(" ") + " (tiap penjaga <= 4 langkah dari jalur utama)", order.map((x) => x[2]).join(" ") === C.guards && order.every((x, k) => x[1] === (routes.length === 1 ? 0 : Math.floor(k / 2))), order);
  const sp = new Set([].concat(...mons.map((m) => m.enemies.map((e) => e.speciesId.replace("mon_z1_", "")))));
  check("2 spesies: " + SPECIES.join(", "), J([...sp].sort()) === J(SPECIES.slice().sort()));
  { const q = D.QUEST_CATALOG[C.quest[0]], s = C.quest[1], hit = (e) => !s || e.speciesId === "mon_z1_" + s, l = free.filter((m) => m.enemies.some(hit)), n = l.reduce((a, m) => a + m.enemies.filter(hit).length, 0);
    check("2 " + C.quest[0] + ": " + n + " target di cabang (butuh " + q.target + "), sebagian bersarang", (s ? q.objective.speciesId === "mon_z1_" + s : q.objective.zone === 1) && n >= q.target && l.some((a) => l.some((b) => a !== b && dist(a, b) <= 8)), l.map((m) => m.id)); }
  const near = mons.map((m) => field([m.col, m.row], OPEN)), near4 = (c, r) => near.some((d) => d[r][c] >= 0 && d[r][c] <= 4);
  const ways = C.trips.concat([["default", C.trips[0][1]], ["from_village", C.gates[0]], ["from_above", C.trips[0][1]], ["from_below", st], ["from_village", st]]);
  const round = ways.map(([a, b]) => [a + " -> " + b, steps(a, b, GATE), steps(a, b, GATE, near4)]);
  check("2 semua kawanan ditutup sekaligus (4 langkah): tersambung, memutar maks +20: " + round.map((x) => x[2] - x[1]).join(", "), round.every((x) => x[1] >= 0 && x[2] >= 0 && x[2] - x[1] <= 20), round);
  const shut = mons.map((m, i) => { const f = field(spawn("default"), GATE, (c, r) => near[i][r][c] >= 0 && near[i][r][c] <= 4); return [m.id].concat(ALL.filter((o) => !["MONSTER", "TRAP", "BLOCKER", "DOOR"].includes(typeOf(o)) && !beside(f, o)).map((o) => o.id)); });
  check("2 ditutup sendirian: hanya peti atau prasasti yang dijaganya yang ikut tertutup", shut.every((x) => x.slice(1).every((i) => /chest|insc|ruin/.test(i) && dist(obj(i), obj(x[0])) <= 7)), shut.filter((x) => x.length > 1));
  check("2 tidak ada kawanan di leher jalan (sekitarnya >= 12 sel dua arah)", mons.every((m) => Z.wide(m) >= 12), mons.map((m) => [m.id, Z.span(m.col, m.row), Z.vspan(m.col, m.row)]).filter((x) => x[1] < 12 || x[2] < 12));
  check("2 kawanan di cabang minimal 8 langkah dari jalur utama", free.every((m) => offMain(m) >= 8), free.map((m) => [m.id, offMain(m)]));
  const safe = Object.values(M.spawns).concat(C.gates.map(obj));
  check("2 minimal 6 sel dari titik muncul, gerbang, dan tangga", mons.every((m) => safe.every((s) => dist(m, s) >= 6)), mons.map((m) => [m.id, Math.min(...safe.map((s) => Math.round(dist(m, s) * 10) / 10))]).filter((x) => x[1] < 6));
  const bad = new Set([...Z.stairs, ...M.stairs.map((s) => key(s.col, s.row - 1)), ...Z.propCells, ...ALL.filter((o) => typeOf(o) !== "MONSTER").map((o) => key(o.col, o.row))]);
  check("2 monster berdiri di sel yang sah, ID obj_mon_f" + F + "_1.." + mons.length, mons.every((m) => Z.land(m.col, m.row) && !bad.has(key(m.col, m.row))) && J(mons.map((m) => m.id).sort()) === J(mons.map((_, i) => "obj_mon_f" + F + "_" + (i + 1)).sort()));

  // ---------------------------------------------------------------- Peti dan kilauan
  const chests = M.objects.filter((o) => typeOf(o) === "CHEST");
  check("3 tiga peti dengan isi kartu, tanpa gear Rare", chests.length === 3 && Object.keys(C.chests).every((i) => obj(i) && J(obj(i).loot) === J(C.chests[i])) && chests.every((o) => (o.loot.gear || []).every((g) => /_u_/.test(g) && D.helpers.getGearNameByBaseId(g))), chests.map((o) => [o.id, o.loot]));
  check("3 ketiga peti di cabang (>= 8 langkah dari jalur utama)", chests.every((o) => offMain(o) >= 8), chests.map((o) => [o.id, offMain(o)]));
  const trapped = C.trapChests.map((x) => x[1]), guardOf = (o) => mons.filter((m) => dist(m, o) <= 7).reduce((a, m) => a + (shape(m) === "H" ? 3 : shape(m) === "M" ? 2 : 1), 0) + (trapped.includes(o.id) ? 3 : 0);
  check("3 peti terbaik (" + C.best + ") paling jauh atau paling dijaga", chests.every((o) => o.id === C.best || guardOf(o) < guardOf(obj(C.best)) || steps("default", o.id, GATE) < steps("default", C.best, GATE)), chests.map((o) => [o.id, guardOf(o), steps("default", o.id, GATE)]));
  const loots = [{ coins: C.glint[0] }, { items: items(["potion", 1]) }, { items: items([C.glint[1], 1]) }, { materials: mat(["mat_z1_u", 1]) }];
  check("3 kilauan total 7, isi sesuai", glints.length === 7 && [1, 2, 3].every((n) => { const o = obj("obj_mat_f" + F + "_" + n); return o && o.materialId === "mat_z1_u" && o.qty === 1; }) && loots.every((l, i) => J((obj("obj_glint_f" + F + "_" + (i + 1)) || {}).loot) === J(l)), glints.map((o) => o.id));
  check("3 semua kilauan di jalur utama (<= 2 sel)", glints.every((o) => toMain(o) <= 2), glints.map((o) => [o.id, Math.round(toMain(o) * 10) / 10]).filter((x) => x[1] > 2));
  const forks = new Map(); // persimpangan = sel jalur utama tempat cabang berpisah (di desa: dihitung sebagai awal perjalanan kedua)
  ALL.filter((o) => ["CHEST", "INSCRIPTION", "DOOR", "MD_GATE"].includes(typeOf(o)) || (typeOf(o) === "MONSTER" && !o.guard)).forEach((o) => {
    const start = typeOf(o) === "MONSTER" ? [o.col, o.row] : (beside(fromMain, o) || []).slice(0, 2); if (!start.length || (offMain(o) < 8 && typeOf(o) !== "DOOR")) return;
    const back = field(start, OPEN); let best = null;
    routes.forEach((rt, i) => rt.forEach(([c, r, d]) => { const v = back[r][c]; if (v >= 0 && (!best || v < best[0] || (v === best[0] && i > best[3]))) best = [v, c, r, i, d]; })); if (best) forks.set(o.id, best);
  });
  const dark = []; forks.forEach(([, c, r, i, d], who) => {
    const spots = routes[i].filter(([x, y]) => Math.abs(x - c) + Math.abs(y - r) <= 2);
    const next = glints.filter((g) => { const at = routes[i].filter(([x, y]) => Math.hypot(x - g.col, y - g.row) <= 2); return at.length && Math.max(...at.map((x) => x[2])) > d; });
    if (!spots.some(([x, y]) => next.some((g) => Math.abs(g.col - x) <= 5 && Math.abs(g.row - y) <= 8))) dark.push([who, c, r, i, d]);
  });
  check("3 dari tiap persimpangan (" + forks.size + " cabang) kilauan berikutnya terlihat di layar", forks.size >= 3 && !dark.length, dark);

  // ---------------------------------------------------------------- Jebakan
  C.trapChests.forEach(([ti, ci, waves]) => { const t = obj(ti), c = obj(ci); check("4 peti jebakan: " + ti + " -> " + ci + ", gelombang sesuai, tanpa insightReq", t && typeOf(t) === "TRAP" && t.mode === "WAVE" && t.chestId === ci && !("insightReq" in t) && J(t.waves) === J(waves) && t.col === c.col && t.row === c.row, t); });
  const hp = obj(C.hp[0]), isHp = (c, r) => c === hp.col && r === hp.row, noHp = field(spawn("default"), GATE, isHp); let stuck = 0; closed.forEach((l, r) => l.forEach((v, c) => { if (v >= 0 && noHp[r][c] < 0 && !isHp(c, r)) stuck++; }));
  check("4 " + hp.id + " (HP " + C.hp[1] + ", insight 12) di jalur samping yang bisa diputari", hp.mode === "HP" && hp.damage === C.hp[1] && hp.insightReq === 12 && !hp.visible && stuck === 0 && offMain(hp) >= 4 && (F !== 9 || dist(hp, sObj) >= 30) && ALL.filter((o) => typeOf(o) === "TRAP" && !o.chestId).length === (F === 6 ? 2 : 1), [stuck, offMain(hp)]);
  if (F === 6) {
    const t = obj("obj_trap_f6"), ar = areas.find((a) => a.cells.has(key(t.col, t.row))), waves = [[E("wolf", 6), E("wolf", 6), E("raider", 6)], [E("raider", 6, "ELITE"), E("wolf", 6), E("wolf", 6)]];
    const text = "Peringatan: Di depan terdapat kepungan 2 gelombang monster berturut-turut (solo, tanpa kabur, tanpa pemulihan antar-gelombang). Pastikan Pouch Potion terisi penuh sebelum masuk. Lanjutkan?";
    check("5 obj_trap_f6: tampil, flag, arena, teks, gelombang", t.mode === "WAVE" && t.visible === true && t.showFlag === "F6_RESCUE_STARTED" && t.setFlag === "F6_TRAP_CLEARED" && t.arenaId === "z1_plains" && t.confirmText === text && J(t.waves) === J(waves), t);
    // Cekungan: areanya lebih rendah dari dinding di barat, utara, dan timurnya.
    const rim = [0, 0]; ar.cells.forEach((k) => { const [c, r] = k.split("|").map(Number); [[0, -1], [-1, 0], [1, 0]].forEach(([x, y]) => { if (!Z.land(c + x, r + y) && M.tiles[r + y][c + x] !== ".") { rim[1]++; if (Z.H(c + x, r + y) > Z.H(c, r)) rim[0]++; } }); });
    check("5 letaknya di cekungan utara (" + rim[0] + " dari " + rim[1] + " sel tepinya lebih tinggi)", t.row < M.h / 3 && rim[0] >= rim[1] * 0.8 && !ar.cells.has(key(obj("obj_insc_f6_2").col, obj("obj_insc_f6_2").row)));
    check("5 dua pemain terkepung di dekatnya: flag dan teks", C.extraNpcs.every(([i, talk]) => { const n = obj(i); return n && n.reqFlag === "F6_RESCUE_STARTED" && n.hideFlag === "F6_TRAP_CLEARED" && J(n.talk) === J(talk) && dist(n, t) <= 8; }));
  }
  if (C.ruin) { const o = obj(C.ruin); check("5 batu kosong " + C.ruin + " di cabang", o && typeOf(o) === "INSCRIPTION" && o.prop === "z1_rock_l" && o.mark === false && o.lockedText === ROCK_TEXT && offMain(o) >= 8, o && offMain(o)); }
  else check("5 tanpa batu kosong di lantai ini", !ALL.some((o) => o.lockedText === ROCK_TEXT));
  if (C.md) {
    const g = obj(C.md), b = beside(field(spawn("default"), GATE), g), f = field([b[0], b[1]], GATE), walkTo = (o) => { const x = beside(f, o); return x ? x[2] : 1e9; }, md = D.MINI_DUNGEONS[g.mdId], laneAt = Math.min(...lane.map(([c, r]) => f[r][c]).filter((v) => v >= 0));
    const far = chests.concat(ALL.filter((o) => typeOf(o) === "INSCRIPTION")).map((o) => [o.id, walkTo(o)]).sort((x, y) => x[1] - y[1])[0], gl = glints.map((o) => walkTo(o)).sort((x, y) => x - y)[0];
    check("5 obj_mdgate_2: md_z1_2 tersembunyi (Insight 14), batu z1_rock_l; jalur utama " + offMain(g) + ", pintas " + laneAt + ", terdekat " + J(far) + " langkah (>= 25); kilauan " + gl, typeOf(g) === "MD_GATE" && g.mdId === "md_z1_2" && md.insightReq === 14 && md.access === "HIDDEN" && g.cover === "z1_rock_l" && offMain(g) >= 25 && laneAt >= 25 && far[1] >= 25 && gl >= 25);
    check("5 keluar mini dungeon di depan gerbangnya (from_dungeon)", Math.abs(M.spawns.from_dungeon.col - g.col) + Math.abs(M.spawns.from_dungeon.row - g.row) === 1);
  }

  // ---------------------------------------------------------------- Orang dan jejak cerita
  const folk = C.npcs.map((x) => obj(x[0]));
  check("8 empat orang: sosok, langkah, teks persis", C.npcs.every(([i, roam, bark, talk]) => { const n = obj(i); return n && n.charId === /^npc_[a-z]+/.exec(i)[0] && (n.roam || 0) === roam && J([].concat(n.bark)) === J([bark]) && J(n.talk) === J(talk); }) && M.npcs.length === 4 + (C.extraNpcs || []).length, M.npcs.map((n) => n.id));
  check("8 orang di area luas dekat jalur dan tidak menutup jalan", folk.every((n) => ways.every(([a, b]) => steps(a, b, GATE, (c, r) => Math.hypot(c - n.col, r - n.row) <= (n.roam || 0)) >= 0) && toMain(n) <= 8), folk.map((n) => [n.id, Math.round(toMain(n))]));
  check("9 jejak cerita: prop dan teks persis", C.insc.every(([i, prop, text]) => obj(i) && typeOf(obj(i)) === "INSCRIPTION" && prop.includes(obj(i).prop) && obj(i).lockedText === text && fs.existsSync(path.join(ROOT, "assets/props", obj(i).prop + ".webp"))) && ALL.filter((o) => typeOf(o) === "INSCRIPTION").length === C.insc.length + (C.ruin ? 1 : 0));
  const cliff = (o) => { for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const c = o.col + x, r = o.row + y; if (c < 0 || r < 0 || c >= M.w || r >= M.h || M.tiles[r][c] === "." || (Z.H(c, r) < Z.H(o.col, o.row))) return true; } return false; };
  check("9 letak: tepi jalur <= 4 sel, ujung cabang >= 8 langkah, tepi tebing <= 3 sel dari tebing", C.insc.every(([i, , , where]) => (where === "road" ? toMain(obj(i)) <= 4 : where === "edge" ? cliff(obj(i)) : offMain(obj(i)) >= 8)), C.insc.map(([i, , , w]) => [i, w, Math.round(toMain(obj(i))), offMain(obj(i)), cliff(obj(i))]));
  // Orang yang menyebut monster dilewati sebelum kawanan jalan pertama spesies itu (cara pe9c).
  const layers = [].concat(...routes.map(layersOf)), zone4 = (l) => { const f = l.map((m) => field([m.col, m.row], OPEN)); return layers.findIndex((x) => x.some(([c, r]) => f.some((d) => d[r][c] >= 0 && d[r][c] <= 4))); };
  const talkers = folk.map((n) => { const text = n.talk.join(" "), kinds = Object.keys(NAMES).filter((k) => NAMES[k].test(text) && guards.some((m) => has(m, k))); if (!kinds.length) return null; const at = layers.map((l) => Math.min(...l.map(([c, r]) => Math.hypot(c - n.col, r - n.row)))), step = at.indexOf(Math.min(...at)); return [n.id, kinds.join("+"), step, Math.min(...kinds.map((k) => { const z = zone4(guards.filter((m) => has(m, k))); return z < 0 ? 1e9 : z; }))]; }).filter(Boolean);
  check("8 orang yang menyebut monster ditemui sebelum kawanan jalan pertama spesies itu", talkers.every((x) => x[2] < x[3]), talkers);
  const chased = []; mons.forEach((m, i) => ALL.filter((o) => (typeOf(o) === "INSCRIPTION" && o.mark !== false) || typeOf(o) === "NPC").forEach((o) => { const b = beside(near[i], o); if (b && b[2] <= 4) chased.push([o.id, m.id, b[2]]); }));
  check("8/9 orang dan tempat membaca di luar jarak kejar (4 langkah) semua kawanan", !chased.length, chased);
  const twin = ALL.filter((o) => Z.propCells.has(key(o.col, o.row)) || ALL.some((q) => q !== o && q.col === o.col && q.row === o.row && !(o.chestId === q.id || q.chestId === o.id))).map((o) => o.id);
  check("Tidak ada benda yang bertumpuk", !twin.length, twin);

  const calm = (c, r) => near4(c, r) || mons.some((m, i) => !m.guard && near[i][r][c] >= 0 && near[i][r][c] <= 7);
  plans[id] = C.trips.map(([a, b]) => {
    const f = field(spawn(a), GATE, calm), g = beside(f, obj(b)); if (!g) return null;
    const back = field([g[0], g[1]], GATE, calm), out = [spawn(a)]; let at = spawn(a), dir = null;
    while (back[at[1]][at[0]] > 0) { const ok = STEPS.filter(([x, y]) => Z.land(at[0] + x, at[1] + y) && back[at[1] + y][at[0] + x] === back[at[1]][at[0]] - 1 && Z.step(at[0], at[1], at[0] + x, at[1] + y)); dir = ok.find((d) => dir && d[0] === dir[0] && d[1] === dir[1]) || ok[0]; at = [at[0] + dir[0], at[1] + dir[1]]; out.push(at); }
    return out;
  });
  check("Ada jalur memutar di luar jangkauan mondar-mandir kawanan cabang", plans[id].every((p) => p && p.length > 100));
  return { areas, routes, main, fromMain, Z, len, thin, forks, dark };
}
// ---------------------------------------------------------------------------- md_z1_2 dan labyrinth_l10
const G = (l) => l.map((w) => w.map((x) => [x.speciesId.replace("mon_z1_", ""), x.level].concat(x.tier || []).join(" ")).join("+")).join(" > ");
// Aturan bersama ruang bawah tanah: ukuran, suasana, dinding menutupi baris lantai di utaranya.
function dungeonBase(M, Z, max, type, floor) {
  check("Jenis " + type + ", Lantai " + floor + ", ukuran " + M.w + "x" + M.h + " (maks " + max + "), tanpa Danger Gauge, DUNGEON, bgm dungeon, arena z1_dungeon", M.mapType === type && M.floor === floor && M.zone === 1 && M.w <= max && M.h <= max && M.danger === false && M.light === "DUNGEON" && M.bgm === "dungeon" && M.arenaId === "z1_dungeon");
  const hid = M.objects.concat(Object.entries(M.spawns).map(([id, s]) => Object.assign({ id }, s))).filter((o) => (M.tiles[o.row + 1] || "")[o.col] !== "k").map((o) => o.id);
  check("Tidak ada objek di baris lantai yang tertutup dinding", !hid.length, hid);
  const cells = M.objects.filter((o) => !(typeOf(o) === "TRAP" && o.chestId)).map((o) => key(o.col, o.row)).concat(M.props.map((p) => key(p.col, p.row)));
  check("Objek dan hiasan tidak bertumpuk, semuanya di lantai", new Set(cells).size === cells.length && cells.every((k) => { const [c, r] = k.split("|").map(Number); return M.tiles[r][c] === "k"; }));
  const d = Z.field(Z.spawn("default"), OPEN), far = M.objects.filter((o) => !["TRAP", "DOOR", "BLOCKER", "BOSS"].includes(typeOf(o)) && !Z.beside(d, o)).map((o) => o.id);
  const lost = []; for (let r = 0; r < M.h; r++) for (let c = 0; c < M.w; c++) if (Z.land(c, r) && d[r][c] < 0 && !M.objects.concat(M.props).some((o) => o.col === c && o.row === r)) lost.push([c, r]);
  check("Semua isi dan sel lantai tercapai setelah bos dan pintu terbuka", !far.length && !lost.length, [far, lost]);
  const starts = Object.values(M.spawns).concat(M.objects.filter((o) => ["PORTAL_EXIT", "SAFE_SPOT", "STAIRS_NEXT"].includes(typeOf(o)))), close = M.objects.filter((o) => typeOf(o) === "MONSTER" && starts.some((s) => dist(o, s) < 6)).map((o) => o.id);
  check("Kawanan minimal 6 sel dari titik muncul dan portal", !close.length, close);
}
const wallAt = (o, n) => (c, r) => Math.hypot(c - o.col, r - o.row) <= n;
function partMd2() {
  const M = MAPS.md_z1_2, Z = tool(M), { obj, field, spawn, steps, beside } = Z, mons = M.objects.filter((o) => typeOf(o) === "MONSTER"), info = D.MINI_DUNGEONS.md_z1_2;
  dungeonBase(M, Z, 38, "MINI_DUNGEON", 7);
  check("6 nama sama dengan data; HIDDEN, Insight 14, tanpa miniBossName di semua MINI_DUNGEONS", M.name === "Ruang Bawah Tanah Suaka" && info.name === M.name && info.access === "HIDDEN" && info.insightReq === 14 && Object.values(D.MINI_DUNGEONS).every((m) => !("miniBossName" in m)));
  const b = obj("obj_mboss_md2");
  check("6 mini bos: Penjaga Altar Batu, sentinel Lv9, breakGauge 5", J([typeOf(b), b.speciesId, b.tier, b.level, b.breakGauge, b.customName]) === J(["BOSS", "mon_z1_sentinel", "MINI_BOSS", 9, 5, "Penjaga Altar Batu"]));
  check("3 peti: 180 koin, 1 mat_z1_l, acc_z1_r_gema (satu-satunya gear Rare di peta)", J(obj("obj_chest_md2_1").loot) === J({ coins: 180, materials: items(["mat_z1_l", 1]), gear: ["acc_z1_r_gema"] }) && Object.keys(MAPS).filter((k) => MAPS[k].objects && !/^test/.test(k)).every((k) => MAPS[k].objects.every((o) => o.id === "obj_chest_md2_1" || !(o.loot && o.loot.gear || []).some((g) => /_r_/.test(g)))));
  check("6 peti dan portal dalam di belakang mini bos; portal masuk dekat default", ["obj_chest_md2_1", "obj_portal_md2"].every((i) => steps("default", i, []) === -1 && steps("default", i, GATE) > 0) && steps("default", "obj_portal_md2_in", GATE) >= 0 && steps("default", "obj_portal_md2_in", GATE) <= 6 && !obj("obj_portal_md2").target && !obj("obj_portal_md2_in").target);
  check("6 prasasti: teks persis", obj("obj_insc_md2_1").lockedText === "Gema lonceng tetap tinggal di batu, jauh setelah suaranya mereda." && steps("default", "obj_insc_md2_1", GATE) > 0);
  const l = mons.find((m) => m.guard), m = mons.find((x) => !x.guard), rt = Z.route("default", "obj_mboss_md2", []);
  check("2 dua kawanan: L = 2 sentinel, M = 2 sentinel + 1 raider", mons.length === 2 && shape(l) === "L" && l.enemies.every((e) => e.speciesId === "mon_z1_sentinel") && shape(m) === "M" && m.enemies.filter((e) => e.speciesId === "mon_z1_sentinel").length === 2 && has(m, "raider"));
  check("2 L wajib: di lorong sempit, menutup sel <= 2 memutus perjalanan", Z.wide(l) <= 4 && rt.some(([c, r]) => c === l.col && r === l.row) && steps("default", b.id, []) > 0 && steps("default", b.id, [], wallAt(l, 2)) === -1, [Z.wide(l), steps("default", b.id, [])]);
  const main = field(rt.map(([c, r]) => [c, r]), GATE); check("2 M di cabang (" + main[m.row][m.col] + " langkah), tidak menutup jalan", main[m.row][m.col] >= 8 && steps("default", b.id, [], wallAt(m, 4)) === steps("default", b.id, []));
  const [t1, t2] = [obj("obj_trap_md2_1"), obj("obj_trap_md2_2")];
  check("4 jebakan: WAVE dan HP 45, Insight 12, di jalur samping", t1.mode === "WAVE" && G(t1.waves) === "raider 7+raider 7 > sentinel 7+raider 7" && t2.mode === "HP" && t2.damage === 45 && [t1, t2].every((t) => t.insightReq === 12 && !t.visible && !t.chestId && main[t.row][t.col] >= 4), [G(t1.waves), main[t1.row][t1.col], main[t2.row][t2.col]]);
  check("3 dua titik bahan mat_z1_u", [1, 2].every((n) => { const o = obj("obj_mat_md2_" + n); return o.materialId === "mat_z1_u" && o.qty === 1; }) && M.objects.filter((o) => typeOf(o) === "MATERIAL").length === 2);
}
function partLab() {
  const M = MAPS.labyrinth_l10, Z = tool(M), { obj, field, spawn, steps, beside } = Z, mons = M.objects.filter((o) => typeOf(o) === "MONSTER"), get = (id, ...k) => J([typeOf(obj(id))].concat(k.map((x) => obj(id)[x])));
  dungeonBase(M, Z, 64, "LABYRINTH", 10);
  const DOOR = { obj_door_l10_side: ["L10_SIDE_DOOR_OPEN", "Pintu kisi besi ini tertutup rapat oleh rantai berkarat. Pasti ada tuas penggeraknya di sekitar lorong timur."], obj_door_l10_1: ["L10_PUZZLE_CLEARED", "Gerbang batu raksasa ini tertutup rapat. Periksa prasasti empat lambang di sisinya untuk membuka poros kunci."], obj_door_l10_2: ["L10_GATEKEEPER_CLEARED", "Gerbang menuju ruang dalam masih tertutup rapat. Ksatria Penjaga di depan aula ini harus ditumbangkan lebih dulu."] };
  check("7 tiga pintu: flag dan teks persis", Object.entries(DOOR).every(([i, [f, t]]) => get(i, "openFlag", "lockedText") === J(["DOOR", f, t])));
  check("7 tuas, tiga prasasti (barat dan timur tanpa lockedText, utama tanpa reqFlag)", get("obj_switch_l10_1", "setFlag") === J(["SWITCH", "L10_SIDE_DOOR_OPEN"]) && ["west", "east"].every((k) => typeOf(obj("obj_insc_l10_" + k)) === "INSCRIPTION" && !("lockedText" in obj("obj_insc_l10_" + k))) && obj("obj_insc_l10_main").lockedText === "Pelat empat lambang sudah turun ke dalam dinding batu. Poros gerbang utama kini terbuka." && !obj("obj_insc_l10_main").reqFlag);
  check("7 Penjaga Gerbang, bos, dan tangga Zona 2", get("obj_mboss_l10", "speciesId", "tier", "level", "breakGauge", "customName") === J(["BOSS", "mon_z1_sentinel", "MINI_BOSS", 10, 5, "Ksatria Penjaga"]) && get("obj_boss_l10", "bossId", "arenaId") === J(["BOSS", "boss_l10", "z1_boss"]) && get("obj_stairs_10", "lockedText") === J(["STAIRS_NEXT", "Tangga menuju lantai berikutnya tertutup rapat. Zona 2 belum terbuka."]) && !!obj("obj_stairs_10").reqFlag);
  const back = { mapId: "floor_9", spawn: "before_stairs" }; check("7 kedua portal ke floor_9 before_stairs; portal ruang bos menunggu boss_l10", J(obj("obj_portal_l10").target) === J(back) && J(obj("obj_portal_l10_out").target) === J(back) && obj("obj_portal_l10_out").showCleared === "boss_l10" && obj("obj_portal_l10").row > M.h * 0.8);
  // Urutan wajib: tiap penutup memutus isi sesudahnya.
  const list = ["obj_door_l10_1", "obj_mboss_l10", "obj_door_l10_2", "obj_safe_10", "obj_boss_l10", "obj_portal_l10_out"], shut = (i) => { const o = obj(i); return (c, r) => c === o.col && r === o.row; };
  const cuts = list.filter((i) => i !== "obj_safe_10" && i !== "obj_portal_l10_out").map((i) => [i, list.slice(0, list.indexOf(i)).every((x) => steps("default", x, OPEN, shut(i)) >= 0), list.slice(list.indexOf(i) + 1).every((x) => steps("default", x, OPEN, shut(i)) === -1)]);
  check("7 urutan masuk -> pintu 1 -> Penjaga Gerbang -> pintu 2 -> Safe Spot -> bos -> portal dan tangga", cuts.every((x) => x[1] && x[2]) && steps("default", "obj_stairs_10", OPEN, shut("obj_boss_l10")) === -1, cuts);
  const s = M.spawns.safe_spot, safe = obj("obj_safe_10"); check("7 titik safe_spot tepat di sebelah Safe Spot", s && Math.abs(s.col - safe.col) + Math.abs(s.row - safe.row) === 1);
  const open = field(spawn("default"), []), out = (i) => !!beside(open, obj(i));
  check("7 tahap 1 tanpa membuka apa pun: prasasti barat, tuas, dan prasasti utama tercapai; prasasti timur di balik pintu kisi", ["obj_insc_l10_west", "obj_switch_l10_1", "obj_insc_l10_main", "obj_door_l10_side", "obj_door_l10_1"].every(out) && !out("obj_insc_l10_east") && steps("default", "obj_insc_l10_east", OPEN, shut("obj_door_l10_1")) > 0 && dist(obj("obj_insc_l10_main"), obj("obj_door_l10_1")) <= 5);
  check("7 letak: prasasti barat di barat, tuas dan pintu kisi di timur", obj("obj_insc_l10_west").col < M.w / 2 && obj("obj_switch_l10_1").col > M.w / 2 && obj("obj_door_l10_side").col > M.w / 2);
  const rt = Z.route("default", "obj_door_l10_1", []), len = steps("default", "obj_door_l10_1", []), main = field(rt.map(([c, r]) => [c, r]), OPEN), guard = mons.filter((m) => m.guard), free = mons.filter((m) => !m.guard);
  const order = guard.map((g) => [Math.min(...rt.filter(([c, r]) => Math.hypot(c - g.col, r - g.row) <= 2).map((x) => x[2])), shape(g)]).sort((a, b) => a[0] - b[0]);
  check("2 wajib M M H di lorong sempit; menutup sel <= 2 memutus jalan ke gerbang (" + len + " langkah)", order.map((x) => x[1]).join(" ") === "M M H" && order.every((x) => x[0] < 1e9) && guard.every((g) => Z.wide(g) <= 4 && steps("default", "obj_door_l10_1", [], wallAt(g, 2)) === -1), [order, guard.map((g) => Z.wide(g))]);
  check("2 cabang L M H, >= 8 langkah dari jalur, tidak menutup jalan", free.map(shape).sort().join(" ") === "H L M" && free.every((m) => main[m.row][m.col] >= 8 && steps("default", "obj_door_l10_1", [], wallAt(m, 4)) === len), free.map((m) => main[m.row][m.col]));
  check("7 tidak ada kawanan setelah gerbang utama; keempat spesies ada", mons.every((m) => m.row > obj("obj_door_l10_1").row) && SPECIES.every((x) => mons.some((m) => has(m, x))));
  check("3 dua peti di cabang", J(obj("obj_chest_l10_1").loot) === J({ coins: 250, items: items(["potion", 3], ["bandage", 1], ["antidote", 1]) }) && J(obj("obj_chest_l10_2").loot) === J({ materials: mat(["mat_z1_e", 1], ["mat_z1_u", 2]) }) && [1, 2].every((n) => { const b = beside(main, obj("obj_chest_l10_" + n)); return b && b[2] >= 8; }));
  const T = [1, 2, 3].map((n) => obj("obj_trap_l10_" + n)); check("4 tiga jebakan Insight 14 di cabang tahap 1", G(T[0].waves) === "wolf 10+wolf 10+raider 10 > wolf 10 ELITE+slime 10" && G(T[1].waves) === "sentinel 10+sentinel 10 > sentinel 10 ELITE+raider 10" && T[2].mode === "HP" && T[2].damage === 60 && T.every((t) => t.insightReq === 14 && !t.visible && !t.chestId && main[t.row][t.col] >= 2 && t.row > obj("obj_door_l10_1").row), T.map((t) => main[t.row][t.col]));
  check("3 dua titik bahan mat_z1_u", [1, 2].every((n) => { const o = obj("obj_mat_l10_" + n); return o.materialId === "mat_z1_u" && o.qty === 1; }) && M.objects.filter((o) => typeOf(o) === "MATERIAL").length === 2);
}
const EXTRA = { md_z1_2: partMd2, labyrinth_l10: partLab };

// ---------------------------------------------------------------------------- Bagian halaman
const listOf = (id, ...t) => MAPS[id].objects.filter((o) => t.includes(typeOf(o)));
const flagsOf = (id) => (FLOORS[id] && FLOORS[id].blocker ? [FLOORS[id].blocker[0]] : []);
async function partPage(ids) {
  const { chromium } = require("playwright");
  const srv = await startServer(), browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" }), errors = [];
  await require("./bantu_uji_umum.js").kendaliKetuk(page);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/Service Worker/.test(m.text())) errors.push(m.text()); });
  await page.goto("http://127.0.0.1:" + srv.address().port + "/");
  await page.waitForFunction(() => window.Sistem && window.Roaming && window.UI && window.Cerita && window.Tempur && window.AeternaStory);
  await page.waitForTimeout(300);
  await page.evaluate(installTools);
  await page.evaluate(() => {
    const P = __p;
    UI.pickParty = (o, cb) => setTimeout(() => cb({ ok: true }), 0);
    P.land = (sp) => { const m = Roaming.getMapInfo(), p = Roaming.getPosition(), s = m.spawns[sp]; return m.mapId + ":" + (s && p.col === s.c && p.row === s.r ? sp : p.col + "," + p.row); };
    P.use = async (id) => { if (!Roaming._test.useObject(id)) throw new Error("objek tidak ada: " + id); await P.sleep(60); return P.settle(); };
    P.near = async (map, id) => { const s = P.spot(P.find(id)); await P.go(map, { col: s[0], row: s[1] }); };
    P.open = async (map, flags) => { P.fresh(flags); if (/^md_/.test(map)) Sistem.devUnlockMiniDungeon(map); await P.go(map); };
    P.tes = (label) => { const p = document.getElementById("dev-panel"); p.hidden = true; document.getElementById("dev-toggle").click(); const b = Array.from(p.querySelectorAll("button")).find((x) => x.textContent === label); if (!b) throw new Error("tombol TES tidak ada: " + label); b.click(); p.hidden = true; };
    P.press = async (t) => { await P.until(() => P.modalBtn(t)); P.modalBtn(t).click(); };
  });
  const ev = (f, a) => page.evaluate(f, a), floors = ids.filter((k) => FLOORS[k]);
  let r;

  console.log("\nH1. Mesin membaca peta");
  for (const id of ids) {
    r = await ev(async ([id, flags]) => { const P = __p; await P.open(id, flags); const s = Roaming.getState(), mons = Roaming.getMapInfo().objects.filter((o) => o.type === "MONSTER"); return { engine: s.engine, ok: Roaming.checkReachability(id).ok, danger: s.dangerActive, enc: mons.map((o) => [o.id, Roaming._test.monsterEncounter(o.id).enemies.map((e) => (e.tier || "MOB") + e.level)]) }; }, [id, flagsOf(id)]);
    const f = MAPS[id].floor; check(id + ": terbaca mesin bertingkat, semua terjangkau, tanpa Danger Gauge, level MOB " + f + " / ELITE " + (f + 1), r.engine === "TIERED" && r.ok && r.danger === false && r.enc.length === listOf(id, "MONSTER").length && r.enc.every((e) => e[1].every((v) => v === "MOB" + f || v === "ELITE" + (f + 1))), r);
  }

  console.log("\nH2. Bacaan");
  for (const id of ids) {
    const l = listOf(id, "INSCRIPTION").filter((o) => o.lockedText);
    r = await ev(async ([map, insc]) => { const P = __p, out = {}; for (const id of insc) { await P.open(map, []); await P.near(map, id); const inv = () => JSON.stringify([Sistem.state.inventory, Sistem.state.world.coins]), before = inv(), lines = []; Roaming._test.useObject(id); await P.until(() => Roaming.getTalkBalloon());
      while (Roaming.getTalkBalloon() && lines.length < 6) { lines.push(Roaming.getTalkBalloon().text); await P.sleep(300); document.getElementById("talk-layer").click(); await P.sleep(30); } for (let i = 0; i < 40 && Roaming.getState().hold; i++) await P.sleep(25); /* kendali wajib kembali dalam 1 detik */ out[id] = [lines.join("\n"), Roaming.getState().hold, before === inv()]; } return out; }, [id, l.map((o) => o.id)]);
    const bad = l.filter((o) => J(r[o.id]) !== J([o.lockedText, false, true])).map((o) => [o.id, r[o.id]]); check(id + ": " + l.length + " bacaan tampil utuh, kendali kembali, tidak memberi barang", !bad.length, bad);
  }

  console.log("\nH3. Jebakan");
  for (const id of floors) for (const t of listOf(id, "TRAP").filter((o) => o.chestId)) {
    const chest = MAPS[id].objects.find((o) => o.id === t.chestId);
    r = await ev(async ([map, flags, chestId]) => { const P = __p, out = {}; await P.open(map, flags); await P.near(map, chestId); out.bark = await P.until(() => { const a = Roaming._test.actors().find((x) => x.id === chestId); return a && a.bark; }, 3000); const coins = Sistem.state.world.coins, gear = Sistem.state.inventory.gearBag.length;
      Roaming._test.useObject(chestId); await P.press("Batal"); await P.sleep(300); out.cancel = [P.wins, P.find(chestId).opened || false, Roaming.getState().hold]; Roaming._test.useObject(chestId); await P.press("Lanjutkan"); await P.until(() => P.wins); await P.settle(); out.wins = P.wins; out.coins = Sistem.state.world.coins - coins; out.gear = Sistem.state.inventory.gearBag.slice(gear).map((g) => g.baseId); await P.go(map); out.again = !!P.find(chestId) && !P.find(chestId).opened; return out; }, [id, flagsOf(id), t.chestId]);
    check(t.id + ": tanda di dekat peti, Batal aman, Lanjutkan = " + t.waves.length + " gelombang lalu isi peti masuk", r.bark && J(r.cancel) === "[0,false,false]" && r.wins === t.waves.length && r.coins >= (chest.loot.coins || 0) && J(r.gear) === J(chest.loot.gear || []) && !r.again, r);
  }
  if (floors.includes("floor_6")) {
    r = await ev(async () => { const P = __p, out = {}, seen = () => ["obj_trap_f6", "npc_player_f6_1", "npc_player_f6_2"].map((i) => { const o = P.find(i) || Roaming._test.actors().find((a) => a.id === i); return !!o && o.visible !== false; }); await P.open("floor_6", []); out.a = seen(); Sistem.setFlag("F6_RESCUE_STARTED", true); await P.near("floor_6", "obj_trap_f6"); const step = () => { const o = P.find("obj_trap_f6"); P.tapCell(o.c, o.r); }; out.b = seen(); step(); await P.until(() => P.modalBtn("Batal")); out.text = document.getElementById("modal-root").textContent; await P.press("Batal"); await P.sleep(200); out.c = [P.wins, Sistem.hasFlag("F6_TRAP_CLEARED")]; step(); await P.press("Lanjutkan"); await P.until(() => P.wins); await P.settle(); out.d = [P.wins, Sistem.hasFlag("F6_TRAP_CLEARED")]; await P.go("floor_6"); out.e = seen(); return out; });
    check("obj_trap_f6 dan dua pemain terkepung hanya tampil di antara dua flag; peringatan, Batal, dua gelombang, flag menyala", J(r.a) === "[false,false,false]" && J(r.b) === "[true,true,true]" && r.text.includes("kepungan 2 gelombang monster berturut-turut") && J(r.c) === "[0,false]" && J(r.d) === "[2,true]" && J(r.e) === "[false,false,false]", r);
  }

  console.log("\nH4. Jalan pintas");
  for (const id of floors) {
    const n = MAPS[id].floor, door = listOf(id, "DOOR")[0];
    r = await ev(async ([map, n, flags]) => {
      const P = __p, D = "obj_door_f" + n + "_1", S = "obj_switch_f" + n + "_1", out = {}, shut = () => P.find(D).solid, path = (w) => w.map((x) => (Array.isArray(x) ? x : [x.c, x.r])); await P.open(map, flags);
      Roaming._test.useObject(D); await P.settle(); out.text = P.toasts.slice(); out.shut = shut();
      const s = P.spot(P.find(S)); await P.go(map, "from_above"); await P.follow(map, [P.at()].concat(path(Roaming._test.tapPath(s[0], s[1])))); out.w1 = P.wins;
      Roaming._test.useObject(S); await P.settle(); out.open = !shut(); out.flag = Sistem.hasFlag("F" + n + "_SHORTCUT_OPEN");
      const d = AeternaMaps[map].spawns.from_below, way = Roaming._test.tapPath(d.col, d.row); out.way = way && way.length; out.walk = way && await P.follow(map, [P.at()].concat(path(way))); await P.go(map); out.still = !shut(); return out;
    }, [id, n, flagsOf(id)]);
    check(id + ": pintu tertutup memberi teksnya; tuas membuka; tangga ke titik masuk (" + r.way + " langkah) tanpa laga; tetap terbuka", r.shut && r.text.includes(door.lockedText) && r.w1 === 0 && r.open && r.flag && r.way > 0 && r.way <= 40 && r.walk.ok && r.walk.wins === 0 && r.still, r);
  }

  console.log("\nH5. Kawanan");
  for (const id of floors) {
    r = await ev(async ([map, ways, flags]) => { const P = __p, out = []; for (const w of ways) { P.fresh(flags); out.push(await P.follow(map, w)); } return out; }, [id, plans[id], flagsOf(id)]);
    check(id + ": berjalan memutar sampai tujuan (" + plans[id].map((p) => p.length - 1).join(" + ") + " langkah) tanpa satu pun laga", r.every((t) => t.ok && t.wins === 0), r);
    const Z = tool(MAPS[id], { sisiTegak: true }), spots = listOf(id, "MONSTER").map((m) => { const d = Z.field([m.col, m.row], ["BLOCKER", "DOOR"]); let p = null; d.forEach((l, y) => l.forEach((v, x) => { if (!p && v === 4 && !MAPS[id].objects.concat(MAPS[id].npcs).some((o) => o.col === x && o.row === y)) p = [m.id, x, y]; })); return p; });
    r = await ev(async ([map, spots, flags]) => { const P = __p, out = []; for (const [id, c, r] of spots) { P.fresh(flags); UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start({ mapId: map, spawn: { col: c, row: r } }); P.wins = 0; await P.until(() => P.wins, 6000); out.push([id, P.wins]); if (P.wins) await P.settle(); } return out; }, [id, spots, flagsOf(id)]);
    check(id + ": berdiri 4 langkah dari tiap kawanan berujung tempur", r.length === spots.length && r.every((x) => x[1] === 1), r);
  }

  console.log("\nH6. Kilauan dan bahan");
  for (const id of ids) {
    r = await ev(async ([map, flags, l]) => { const P = __p, out = []; await P.open(map, flags); for (const id of l) { await P.near(map, id); P.loot.length = 0; Roaming._test.useObject(id); await P.settle(); out.push([id, Sistem.isObjectUsed(map, id), P.loot.length]); } return out; }, [id, flagsOf(id), listOf(id, "MATERIAL").map((o) => o.id)]);
    check(id + ": " + r.length + " titik diambil sekali", r.length === (FLOORS[id] ? 7 : 2) && r.every((x) => x[1] === true && x[2] === 1), r);
  }

  console.log("\nH7. Sambungan dan syarat");
  for (const id of floors) {
    const f = MAPS[id].floor, C = FLOORS[id];
    r = await ev(async ([map, f, C, up]) => {
      const P = __p, out = {}; await P.open(map, C.blocker ? [C.blocker[0]].filter((x) => x !== C.stairs[0]) : []); await P.use("obj_stairs_" + f); out.locked = [Roaming.getState().mapId, P.toasts.includes(C.stairs[1])];
      if (C.block) { P.fresh([]); await P.go(map); P.toasts.length = 0; await P.use(C.block); out.block = [P.toasts.includes(C.blocker[1]), P.find(C.block).visible !== false]; Sistem.setFlag(C.blocker[0], true); await P.go(map); const b = P.find(C.block); out.gone = !b || b.visible === false; }
      P.fresh([]); await P.go(map); await P.use("obj_vgate_" + f); out.village = Roaming.getState().mapId; await P.use("obj_vexit_" + f); out.back = P.land("from_village");
      await P.use("obj_down_" + f); out.down = [Roaming.getState().mapId, P.land("from_above")]; Sistem.setFlag(C.stairs[0], true); if (C.blocker) Sistem.setFlag(C.blocker[0], true);
      await P.go(map); await P.use("obj_stairs_" + f); out.up = P.land(f === 9 ? "default" : "from_below"); return out;
    }, [id, f, { stairs: C.stairs, block: C.block, blocker: C.blocker }, null]);
    check(id + ": tangga terkunci memberi teksnya, desa pulang pergi, turun ke Lantai " + (f - 1) + ", naik setelah " + C.stairs[0], J(r.locked) === J([id, true]) && r.village === "village_" + f && r.back === id + ":from_village" && r.down[0] === "floor_" + (f - 1) && (!MAPS["floor_" + (f - 1)] || r.down[1] === "floor_" + (f - 1) + ":from_above") && (f === 9 ? r.up === "labyrinth_l10:default" || !MAPS.labyrinth_l10 : r.up === "floor_" + (f + 1) + ":from_below" || !MAPS["floor_" + (f + 1)]), r);
    if (C.block) check(id + ": penghadang memberi teksnya dan hilang setelah " + C.blocker[0], J(r.block) === "[true,true]" && r.gone, r);
  }

  console.log("\nH8. Save lama di peta baru");
  for (const id of ids.filter((k) => !/^md_/.test(k))) {
    r = await ev(async (id) => {
      const P = __p, M = AeternaMaps[id], out = { n: 0, bad: [], kept: 0 }; P.fresh([]); const KEY = Object.keys(localStorage).find((k) => /save/.test(k)); Sistem.save(); const base = localStorage.getItem(KEY);
      for (const [col, row] of [[0, 0], [2, 2], [5, 5], [9, 9], [12, 30], [16, 17], [20, 10], [24, 3], [28, 13], [30, 21], [36, 20], [40, 40], [47, 47], [63, 63], [90, 12]]) {
        const raw = JSON.parse(base); raw.meta.version = "3.13"; Object.assign(raw.world, { floor: M.floor, highestFloor: M.floor, zone: 1, position: { mapType: M.mapType, floor: M.floor, zone: 1, mapId: id, col, row, dir: "UP" } });
        localStorage.setItem(KEY, JSON.stringify(raw)); Sistem.load(); const rp = Sistem.getResumePoint(); out.n++; UI.switchScreen("ROAMING"); await P.settle(); Roaming.start({ floor: rp.floor, zone: rp.zone, mapType: rp.mapType, customMapId: rp.customMapId, spawn: rp.spawn }); await P.settle();
        const m = Roaming.getMapInfo(), p = Roaming.getPosition(), s = m.spawns.default; if (m.mapId !== id) { out.bad.push([col, row, m.mapId]); continue; }
        if (p.col === col && p.row === row) { out.kept++; if (!Roaming._test.tapPath(s.c, s.r)) out.bad.push([col, row, "terjebak"]); } else if (p.col !== s.c || p.row !== s.r) out.bad.push([col, row, p.col, p.row]);
      } return out;
    }, id);
    check(id + ": posisi lama yang tidak sah pindah ke titik default, tidak ada yang terjebak (" + r.kept + "/" + r.n + " dipertahankan)", !r.bad.length, r.bad);
  }

  if (ids.includes("md_z1_2")) {
    console.log("\nH9. md_z1_2");
    r = await ev(async () => {
      const P = __p, out = {}, ins = (n) => { Sistem.state.roster.sora.stats.ins = n; }; await P.open("floor_7", []); const at = () => P.find("obj_mdgate_2"), hid = () => !at().discovered;
      ins(13); await P.near("floor_7", "obj_mdgate_2"); await P.use("obj_mdgate_2"); out.a = [Roaming.getState().mapId, Sistem.isMiniDungeonVisible("md_z1_2")];
      ins(14); await P.near("floor_7", "obj_mdgate_2"); await P.use("obj_mdgate_2"); out.b = Sistem.isMiniDungeonVisible("md_z1_2"); if (Roaming.getState().mapId === "floor_7") await P.use("obj_mdgate_2"); out.in = P.land("default");
      await P.use("obj_portal_md2_in"); out.back = P.land("from_dungeon"); await P.use("obj_mdgate_2"); const log = []; const st = Tempur.start; Tempur.start = function (enc) { log.push(enc.enemies.map((x) => [x.customName || x.speciesId, x.level, x.tier])); return st.apply(this, arguments); };
      const coins = Sistem.state.world.coins; await P.near("md_z1_2", "obj_mboss_md2"); await P.use("obj_mboss_md2"); Tempur.start = st; out.boss = log[log.length - 1]; out.cleared = Sistem.state.world.clearedDungeons.includes("md_z1_2");
      const g = Sistem.state.inventory.gearBag.length; await P.near("md_z1_2", "obj_chest_md2_1"); await P.use("obj_chest_md2_1"); out.gear = Sistem.state.inventory.gearBag.slice(g).map((x) => x.baseId); await P.use("obj_portal_md2"); out.end = P.land("from_dungeon"); return out;
    });
    check("Gerbang tertutup batu sampai diperiksa dengan Insight 14; masuk di default; portal masuk dan portal dalam ke from_dungeon", J(r.a) === J(["floor_7", false]) && r.b === true && r.in === "md_z1_2:default" && r.back === "floor_7:from_dungeon" && r.end === "floor_7:from_dungeon", r);
    check("Penjaga Altar Batu Lv9 dikalahkan: md_z1_2 tercatat, peti memberi acc_z1_r_gema", J(r.boss) === J([["Penjaga Altar Batu", 9, "MINI_BOSS"]]) && r.cleared && J(r.gear) === J(["acc_z1_r_gema"]), r);
    r = await ev(async () => { const P = __p, out = []; for (const id of ["obj_trap_md2_1", "obj_trap_md2_2"]) { await P.open("md_z1_2", []); await P.near("md_z1_2", id); const hp = Sistem.state.roster.sora.hp, t = P.find(id); P.tapCell(t.c, t.r); await P.until(() => P.wins || Sistem.state.roster.sora.hp < hp, 4000); await P.sleep(200); await P.settle(); out.push([P.wins, hp - Sistem.state.roster.sora.hp]); } return out; });
    check("Kedua jebakan md_z1_2 terpicu saat diinjak: dua gelombang; HP -45", r[0][0] === 2 && r[1][0] === 0 && r[1][1] === 45, r);
  }
  if (ids.includes("labyrinth_l10")) {
    console.log("\nH9. labyrinth_l10");
    const tx = (id) => MAPS.labyrinth_l10.objects.find((o) => o.id === id).lockedText, L = "labyrinth_l10";
    r = await ev(async (L) => {
      const P = __p, out = {}, solid = (i) => !!P.find(i).solid, vis = (i) => { const o = P.find(i); return !!o && o.visible !== false; }, said = async (i) => { P.toasts.length = 0; Roaming._test.useObject(i); await P.sleep(80); const b = Roaming.getTalkBalloon(); const t = b ? b.text : P.toasts[0]; await P.settle(); return t; }, mons = () => Roaming.getMapInfo().objects.filter((o) => o.type === "MONSTER" && o.visible !== false).length;
      P.fresh(["F9_READY_L10", "F9_CRISIS_CLEARED"]); await P.go("floor_9"); await P.use("obj_stairs_9"); out.in = P.land("default"); out.boss = vis("obj_portal_l10_out"); out.mons = mons();
      out.d1 = await said("obj_door_l10_1"); out.ds = await said("obj_door_l10_side"); out.d2 = await said("obj_door_l10_2"); out.main = await said("obj_insc_l10_main"); out.shut = ["obj_door_l10_1", "obj_door_l10_side", "obj_door_l10_2"].map(solid);
      for (const i of ["west", "east"]) await P.use("obj_insc_l10_" + i); out.free = Roaming.getState().hold;
      await P.use("obj_switch_l10_1"); out.side = [solid("obj_door_l10_side"), Sistem.hasFlag("L10_SIDE_DOOR_OPEN")];
      await P.use("obj_portal_l10"); out.back = [P.land("before_stairs"), Sistem.state.world.checkpoint || null]; await P.use("obj_stairs_9");
      P.tes("Tes: buka pintu Labirin"); await P.sleep(100); out.open = ["obj_door_l10_1", "obj_door_l10_2"].map(solid); await P.near(L, "obj_mboss_l10"); await P.use("obj_mboss_l10"); out.m = P.wins; out.mGone = !vis("obj_mboss_l10");
      await P.near(L, "obj_safe_10"); Sistem.state.roster.sora.hp = 5; Roaming._test.useObject("obj_safe_10"); await P.sleep(300); const ok = P.modalBtn("Lanjutkan") || P.modalBtn("Istirahat"); if (ok) ok.click(); await P.settle(); out.cp = Sistem.state.world.checkpoint; out.calm = mons(); out.hp = Sistem.state.roster.sora.hp > 5;
      Sistem.save(); Sistem.load(); const rp = Sistem.getResumePoint(); await P.go(L, rp.spawn); out.resume = P.land("safe_spot"); out.calm2 = mons();
      const w = P.wins; await P.near(L, "obj_boss_l10"); await P.use("obj_boss_l10"); out.b = [P.wins - w, Sistem.state.world.clearedDungeons.includes("boss_l10"), vis("obj_portal_l10_out")]; if (Roaming.getState().mapId !== L) await P.go(L); out.after = vis("obj_portal_l10_out"); out.st = await said("obj_stairs_10"); out.still = Roaming.getState().mapId;
      await P.go(L); await P.near(L, "obj_portal_l10_out"); await P.use("obj_portal_l10_out"); out.exit = [P.land("before_stairs"), Sistem.state.world.checkpoint || null]; return out;
    }, L);
    check("Masuk dari tangga Lantai 9 di default; ketiga pintu tertutup dan memberi teksnya; prasasti utama memberi teksnya", r.in === L + ":default" && J(r.shut) === "[true,true,true]" && r.d1 === tx("obj_door_l10_1") && r.ds === tx("obj_door_l10_side") && r.d2 === tx("obj_door_l10_2") && r.main === tx("obj_insc_l10_main") && r.free === false && r.mons === 6, r);
    check("Tuas membuka pintu kisi; portal selatan kembali ke floor_9 before_stairs tanpa checkpoint", J(r.side) === "[false,true]" && J(r.back) === J(["floor_9:before_stairs", null]), r);
    check("Tombol TES membuka kedua gerbang; Ksatria Penjaga dilawan dan hilang", J(r.open) === "[false,false]" && r.m >= 1 && r.mGone, r);
    check("Safe Spot mencatat checkpoint, memulihkan HP, kawanan berhenti muncul; memuat save kembali ke safe_spot", r.cp && r.cp.mapId === L && r.calm === 0 && r.calm2 === 0 && r.hp && r.resume === L + ":safe_spot", r);
    check("Portal ruang bos hanya aktif setelah boss_l10 kalah; tangga Zona 2 hanya memberi teks; keluar ke before_stairs", r.boss === false && r.b[0] >= 1 && r.b[1] && r.after && r.st === tx("obj_stairs_10") && r.still === L && J(r.exit) === J(["floor_9:before_stairs", null]), r);
    r = await ev(async () => { const P = __p, out = []; for (const id of ["obj_trap_l10_1", "obj_trap_l10_2", "obj_trap_l10_3"]) { await P.open("labyrinth_l10", []); await P.near("labyrinth_l10", id); const hp = Sistem.state.roster.sora.hp, t = P.find(id); P.tapCell(t.c, t.r); await P.until(() => P.wins || Sistem.state.roster.sora.hp < hp, 4000); await P.sleep(200); await P.settle(); out.push([P.wins, hp - Sistem.state.roster.sora.hp]); } return out; });
    check("Tiga jebakan Labirin terpicu saat diinjak: dua gelombang, dua gelombang, HP -60", r[0][0] === 2 && r[1][0] === 2 && r[2][0] === 0 && r[2][1] === 60, r);
    r = await ev(async () => {
      const P = __p, out = { flags: [] }, press = P.tes;
      for (const [t, l] of [["Tes: lewati cerita L6", ["F6_RESCUE_STARTED"]], ["Tes: lewati cerita L7", ["F7_MBOSS_CLEARED"]], ["Tes: lewati cerita L8", ["F8_INN_RESTED"]], ["Tes: lewati cerita L9", ["F9_CRISIS_CLEARED", "F9_READY_L10"]], ["Tes: buka pintu Labirin", ["L10_PUZZLE_CLEARED", "L10_GATEKEEPER_CLEARED"]]]) { P.fresh([]); const a = Object.keys(Sistem.state.flags).filter((k) => Sistem.hasFlag(k)); press(t); const b = Object.keys(Sistem.state.flags).filter((k) => Sistem.hasFlag(k)); out.flags.push(JSON.stringify(b.filter((k) => !a.includes(k)).sort()) === JSON.stringify(l.slice().sort())); }
      const log = [], st = Tempur.start; Tempur.start = function (e) { log.push([e.enemies[0].bossId, e.enemies.length]); return st.apply(this, arguments); };
      try { P.fresh([]); press("Tes Bos L10"); await P.until(() => log.length, 15000); await P.settle(); P.fresh([]); await P.go("floor_6"); press("Tes Bos Fase (level rendah)"); await P.until(() => log.length > 1, 8000); await P.sleep(300); Tempur.stop(); UI.switchScreen("ROAMING"); } finally { Tempur.start = st; } out.log = log; return out;
    });
    check("Lima tombol TES baru menyalakan tepat flag-nya", r.flags.length === 5 && r.flags.every(Boolean), r.flags);
    check("Tombol lama Tes Bos L10 dan Tes Bos Fase tetap jalan dengan Labirin final", r.log.length >= 2 && r.log[0][0] === "boss_l10" && r.log[r.log.length - 1][0] === "boss_uji_fase", r.log);
  }
  console.log("\nH10. Beban gambar dibanding Lantai 2 (yang lolos uji HP)");
  const thirds = (l) => l.filter((x, i) => i % 12 === 0), open2 = tool(MAPS.floor_2);
  r = await ev(async (maps) => {
    const P = __p, out = {};
    for (const [map, pts] of maps) { await P.open(map, ["F2_PASS_CLEARED"]); let max = 0; for (const [c, r] of pts) { UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start({ mapId: map, spawn: { col: c, row: r } }); await P.sleep(350); if (P.screen() !== "ROAMING") { await P.settle(); continue; } const f = Roaming.getRenderStats(); max = Math.max(max, f.cellsDrawn + f.propsDrawn + f.entitiesDrawn + (f.topsDrawn || 0)); } out[map] = max; }
    return out;
  }, [["floor_2", thirds(open2.route("from_below", "obj_vgate_2", GATE).concat(open2.route("from_village", "obj_stairs_2", GATE)))]].concat(ids.map((id) => [id, FLOORS[id] ? thirds(plans[id].flat()) : Object.values(MAPS[id].spawns).map((s) => [s.col, s.row]).concat(MAPS[id].objects.filter((o) => typeOf(o) === "MATERIAL").map((o) => [o.col, o.row]))])));
  check("Benda yang digambar per layar tidak lebih dari 115% Lantai 2 (" + J(r) + ")", ids.every((id) => r[id] > 0 && r[id] <= r.floor_2 * 1.15), r);
  check("Tidak ada galat atau peringatan di konsol", !errors.length, errors);
  await browser.close(); srv.close();
}
module.exports = { FLOORS, partFloor, areasOf, tool, setQuiet: (v) => { quiet = v; }, take: () => { const r = results; results = []; return r; } };

if (require.main === module) (async () => {
  const want = Object.keys(FLOORS).concat("md_z1_2", "labyrinth_l10").filter((k) => !ONLY || k === ONLY), ids = want.filter((k) => MAPS[k]);
  check("Peta ada: " + want.join(", "), ids.length === want.length, ids);
  ids.forEach((id) => { console.log("\n" + id + " (" + MAPS[id].w + " x " + MAPS[id].h + ")"); (FLOORS[id] ? partFloor : EXTRA[id])(id); });
  if (process.argv[2] !== "data") await partPage(ids);
  const fail = results.filter((r) => !r.ok).length;
  console.log("\nHasil: " + (results.length - fail) + "/" + results.length + " lulus.");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
