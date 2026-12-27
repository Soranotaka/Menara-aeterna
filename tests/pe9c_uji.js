/* Uji otomatis PE-9c: peta Lantai 1, 3, 4, 5 yang digambar ulang, md_z1_1 dengan kawanan di peta, dan EXP monster.
 * Bagian A-G memeriksa data (aturan langkah sama dengan mesin); bagian H berjalan di halaman.
 * Jalankan dari akar repo:  node tests/pe9c_uji.js          (Playwright + Chromium)
 *                           node tests/pe9c_uji.js data     hanya data (tanpa halaman)
 *                           node tests/pe9c_uji.js data floor_3   satu peta
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".mp3": "audio/mpeg" };
const J = JSON.stringify;
global.window = global;
require(path.join(ROOT, "js/data_master.js"));
require(process.env.PETA || path.join(ROOT, "js/peta_z1.js"));
const MAPS = global.AeternaMaps, LEGEND = MAPS.LEGEND.z1, D = global.AeternaData, CLASS = D.ENEMY_CLASS_MULTS;
const ONLY = process.argv[3];

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info).slice(0, 900)));
}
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

// ---------------------------------------------------------------------------- Isi yang diminta kartu
const items = (...a) => a.map(([id, qty]) => ({ id, qty }));
const T2 = (a, b) => a + "\n" + b;
const ROCK_TEXT = "Batu besar berlumut. Tidak ada yang istimewa.";
const FLOORS = {
  floor_1: {
    maxW: 72, trips: [["from_town", "obj_stairs_1"]], starts: ["default"], must: ["obj_down_1", "obj_stairs_1", "obj_block_f1"],
    gates: ["obj_down_1", "obj_stairs_1"], spawns: ["default", "from_above", "from_town"], short: { from: ["default", "from_town"], to: "obj_stairs_1", text: "Pintu ini terkunci rapat dari sisi seberang. Tuas pembukanya ada dekat tangga." },
    guards: "L L", free: "L L M", species: ["wolf"],
    chests: { obj_chest_f1_1: { coins: 45, items: items(["potion", 1]), materials: items(["mat_z1_u", 1]) }, obj_chest_f1_2: { coins: 25, items: items(["bandage", 1]) }, obj_chest_f1_3: { materials: items(["mat_z1_u", 2]) } }, best: "obj_chest_f1_1",
    glints: 5, glintLoot: [{ coins: 15 }, { items: items(["potion", 1]) }, { items: items(["bandage", 1]) }], mats: { obj_mat_f1_1: "mat_z1_u", obj_mat_f1_2: "mat_z1_u" },
    hp: ["obj_trap_f1_1", 15, 8],
    npcs: [
      ["npc_guard_f1_1", "npc_guard", "Angin padang ini terasa cukup kencang.", ["Serigala Padang sering bergerak berkelompok di balik bukit rendah. Jangan lengah saat melintas.", "Kalau butuh istirahat atau mengisi perbekalan, Kota Firstbell masih dekat di arah selatan."]],
      ["npc_villager_f1_1", "npc_villager", "Rumput di sekitar jalan makin tinggi.", ["Aku biasa memetik herbal di dekat semak hijau sini, tapi tidak berani terlalu jauh ke utara.", "Jalan setapak ini selalu jadi jalur paling aman buat keluar masuk gerbang kota."]],
      ["npc_player_f1_4", "npc_player", "Padang rumputnya luas sekali, ya.", ["Dari atas bukit rendah ini, gerbang Kota Firstbell di selatan masih kelihatan jelas.", "Aku sedang mengatur napas sebentar sebelum lanjut menyusuri jalan setapak ke utara."]],
      ["npc_player_f1_5", "npc_player", "Gerak Serigala Padang cukup lincah.", ["Kalau cuma melihat semak hijau yang bergoyang, kadang susah menebak arah lompatan serigala.", "Lebih aman menjaga jarak dulu daripada langsung maju tanpa memperhatikan sekitar."]]
    ],
    insc: [
      ["obj_insc_f1_1", "z1_fence", T2("Pagar kayu tua berdiri di tepi jalan setapak yang berumput.", "Ada ukiran panah: selatan ke Kota Firstbell, utara ke tangga Lantai 2."), "road"],
      ["obj_insc_f1_2", "z1_barrel", T2("Sebuah tong kayu retak tergeletak di ujung jalur buntu ini.", "Rumput liar sudah tumbuh tinggi di sekelilingnya. Isinya kosong."), "end"],
      ["obj_insc_f1_3", "z1_rock_l", T2("Permukaan batu besar ini rata dan halus seperti sering diduduki pelintas.", "Dari sini, hamparan padang rumput dan semak hijau terlihat membentang luas."), "hill"]
    ], warn: []
  },
  floor_3: {
    maxW: 96, trips: [["from_below", "obj_vgate_3"], ["from_village", "obj_stairs_3"]], starts: ["default"], must: ["obj_down_3", "obj_stairs_3", "obj_vgate_3", "obj_mdgate_1", "obj_block_f3"],
    gates: ["obj_down_3", "obj_stairs_3", "obj_vgate_3", "obj_mdgate_1"], spawns: ["default", "from_above", "from_below", "from_dungeon", "from_village"], short: { from: ["default", "from_below"], to: "obj_stairs_3", text: "Pintu ini terkunci dari sisi seberang. Ada tuas pembuka di dekat tangga naik." },
    home: { doors: ["obj_door_f3_2", "obj_door_f3_3"], gate: "obj_vgate_3", max: 70, text: "Jalan ini masih terpalang dari sisi seberang." },
    block: "obj_block_f3", guards: "L M L M", free: "L L M M H H", species: ["wolf", "raider", "slime", "sentinel"], quest: "sq_z1_f3_sentinel",
    chests: { obj_chest_f3_1: { coins: 90, items: items(["potion", 1], ["bandage", 1]) }, obj_chest_f3_2: { materials: items(["mat_z1_e", 1]) }, obj_chest_f3_3: { coins: 50, items: items(["antidote", 1], ["revive_item", 1]) } }, best: "obj_chest_f3_2", trapChest: ["obj_trap_f3_1", "obj_chest_f3_2"],
    glints: 6, glintLoot: [{ coins: 25 }, { items: items(["potion", 1]) }, { items: items(["bandage", 1]) }], mats: { obj_mat_f3_1: "mat_z1_u", obj_mat_f3_2: "mat_z1_u", obj_mat_f3_3: "mat_z1_u" },
    hp: ["obj_trap_f3_2", 25, 10], ruin: "obj_ruin_f3_1",
    npcs: [
      ["npc_guard_f3_1", "npc_guard", "Kabut di hutan ini cepat menebal.", ["Akar besar di jalur ini sering tertutup lumut licin. Perhatikan pijakanmu saat melangkah.", "Kalau mendengar getaran berat dari balik kabut, besar kemungkinan Penjaga Batu Lonceng mendekat."]],
      ["npc_villager_f3_1", "npc_villager", "Lumut basah di akar ini licin sekali.", ["Udara hutan ini selalu lembap, jadi aku hanya mengambil lumut kering di dekat tepi jalan utama.", "Lendir Embun sering bersembunyi di sela akar lembap. Jangan sampai kakimu salah menginjaknya."]],
      ["npc_player_f3_1", "npc_player", "Jarak pandang di balik kabut pendek.", ["Pepohonan di lantai ini rapat sekali. Aku berhenti sebentar buat mengingat arah tangga di utara.", "Penjarah Padang kadang memanfaatkan kabut tipis untuk menyergap dari balik batang pohon."]],
      ["npc_player_f3_2", "npc_player", "Suara langkah di hutan ini bergema.", ["Aku membawa penawar racun tambahan sejak melihat banyak Lendir Embun di jalur lembap ini.", "Serigala Padang juga kadang menyelinap di semak. Di hutan begini, telinga harus tetap peka."]]
    ],
    insc: [
      ["obj_insc_f3_1", "z1_tree_b", T2("Batang pohon besar ini berlumut tebal, ada goresan panah mengarah ke utara.", "Akarnya yang melintang di tanah tampak basah dan licin oleh embun hutan."), "road"],
      ["obj_insc_f3_2", "z1_barrel", T2("Sebuah tong kayu tua yang lembap tergeletak miring di ujung jalan cabang ini.", "Isinya sudah kosong, hanya menyisakan bau kayu basah dan daun gugur."), "end"],
      ["obj_insc_f3_3", "z1_bush", T2("Rimbunan semak basah ini rebah ke tanah, tertimpa air dan daun gugur.", "Jejak lendir samar menempel di daunnya, tanda Lendir Embun pernah lewat."), "road"]
    ], warn: ["obj_insc_f3_3"]
  },
  floor_4: {
    maxW: 96, trips: [["from_below", "obj_vgate_4"], ["from_village", "obj_stairs_4"]], starts: ["default"], must: ["obj_down_4", "obj_stairs_4", "obj_vgate_4", "obj_block_f4"],
    gates: ["obj_down_4", "obj_stairs_4", "obj_vgate_4"], spawns: ["default", "from_above", "from_below", "from_village"], short: { from: ["default", "from_below"], to: "obj_stairs_4", text: "Pintu ini terkunci rapat dari sisi seberang. Ada tuas pengait di dekat tangga." },
    block: "obj_block_f4", guards: "L M L M", free: "L L M M H H", species: ["wolf", "raider", "slime", "sentinel"], quest: "sq_z1_f4_wolf",
    chests: { obj_chest_f4_1: { coins: 120, items: items(["smoke_bomb", 1], ["potion", 1]) }, obj_chest_f4_2: { gear: ["acc_z1_u_acc"] }, obj_chest_f4_3: { coins: 60, items: items(["bandage", 1]) } }, best: "obj_chest_f4_2", trapChest: ["obj_trap_f4_1", "obj_chest_f4_2"],
    glints: 6, glintLoot: [{ coins: 30 }, { items: items(["potion", 1]) }, { items: items(["antidote", 1]) }], mats: { obj_mat_f4_1: "mat_z1_u", obj_mat_f4_2: "mat_z1_u", obj_mat_f4_3: "mat_z1_e" },
    hp: ["obj_trap_f4_2", 30, 10], ruin: "obj_ruin_f4_1",
    npcs: [
      ["npc_guard_f4_1", "npc_guard", "Angin tebing di sini kencang sekali.", ["Jalur tebing ini sempit dan berangin. Jangan sampai terlalu mepet ke tepi saat menghindar.", "Penjaga Batu Lonceng sering berpatroli di sekitar pilar reruntuhan batu menuju utara."]],
      ["npc_villager_f4_1", "npc_villager", "Batu di pinggir tebing mudah rontok.", ["Embusan angin dari lembah kadang membawa debu batu. Aku selalu berjalan merapat ke dinding tebing.", "Serigala Padang kadang berlari cepat di jalur sempit ini, jadi tetap awas dengan sekelilingmu."]],
      ["npc_player_f4_1", "npc_player", "Zirah Penjaga Batu keras sekali.", ["Tebasan biasa sering memantul di tameng Penjaga Batu Lonceng. Lenganku sampai terasa pegal.", "Aku sedang mengatur napas di balik pilar reruntuhan ini sebelum lanjut menyusuri arah utara."]],
      ["npc_player_f4_2", "npc_player", "Pilar batu ini cocok buat berlindung.", ["Penjarah Padang suka mengintai dari balik pilar reruntuhan, lalu melempar asap di jalan sempit.", "Lendir Embun juga kadang menempel di sela batu lembap. Harus benar-benar cermat melihat pijakan."]]
    ],
    insc: [
      ["obj_insc_f4_1", "z1_arch", T2("Gapura batu tua ini berdiri kokoh di tengah jalur tebing yang terus berangin.", "Ukirannya sudah aus dimakan cuaca, menyisakan bekas goresan tameng batu."), "road"],
      ["obj_insc_f4_2", "z1_crate", T2("Sebuah peti kayu tua yang tutupnya sudah terlepas tergeletak di ujung cabang.", "Bagian dalamnya kosong dan berdebu, tampaknya bekas kotak bekal pelintas."), "end"],
      ["obj_insc_f4_3", "z1_fence", T2("Deretan pagar kayu pembatas tepi tebing ini tampak miring diterpa angin kuat.", "Beberapa pasaknya mulai longgar, menandakan pinggiran jalur ini tidak kokoh."), "road"]
    ], warn: []
  },
  floor_5: {
    maxW: 72, trips: [["from_below", "obj_dgate_5"]], starts: ["default"], must: ["obj_down_5", "obj_stairs_5", "obj_dgate_5", "obj_camp_5"], extra: [["from_dungeon", "obj_stairs_5"], ["from_below", "obj_stairs_5"]],
    gates: ["obj_down_5", "obj_stairs_5", "obj_dgate_5"], spawns: ["default", "from_above", "from_below", "from_dungeon"],
    guards: "L M", free: "L M H", species: ["wolf", "raider", "slime", "sentinel"],
    chests: { obj_chest_f5_1: { coins: 140, items: items(["potion", 1], ["bandage", 1], ["revive_item", 1]) }, obj_chest_f5_2: { materials: items(["mat_z1_u", 2]) }, obj_chest_f5_3: { coins: 70, items: items(["antidote", 1]) } }, best: "obj_chest_f5_1", trapChest: ["obj_trap_f5_1", "obj_chest_f5_1"],
    glints: 7, glintLoot: [{ coins: 35 }, { items: items(["potion", 1]) }, { items: items(["bandage", 1]) }, { materials: items(["mat_z1_u", 1]) }], mats: { obj_mat_f5_1: "mat_z1_u", obj_mat_f5_2: "mat_z1_u", obj_mat_f5_3: "mat_z1_e" },
    hp: ["obj_trap_f5_2", 35, 10], old: ["kensei", "shiori"], camp: "obj_camp_5",
    npcs: [
      ["npc_player_f5_1", "npc_player", "Tidak ada desa di lembah batu ini.", ["Lantai ini tidak punya penginapan. Untung ada pos istirahat dekat gerbang batu besar di utara.", "Aku memeriksa persediaan ramuan dulu di sini sebelum lanjut menyusuri jalur menuju tangga timur."]],
      ["npc_player_f5_2", "npc_player", "Kabut tipis lembah ini terasa dingin.", ["Penjaga Batu Lonceng di lembah sempit ini terasa berat. Lenganku masih pegal menahan pukulannya.", "Di celah batu begini, ruang menghindar tidak banyak. Lebih aman menjaga jarak sejak awal."]],
      ["npc_player_f5_3", "npc_player", "Gerbang batu di utara itu besar sekali.", ["Ukirannya tampak sangat tua. Dari arah gerbang batu besar itu, udaranya terasa jauh lebih dingin.", "Gerbang batu ada di utara, tangga ada di timur. Siapkan bekal sebelum memilih arah."]],
      ["npc_player_f5_4", "npc_player", "Jalur ke tangga timur cukup berliku.", ["Penjarah Padang dan Serigala Padang sering muncul di tikungan batu menuju arah timur.", "Lendir Embun juga kadang menempel di sudut lembap lembah. Jangan lengah meski kabutnya tipis."]]
    ],
    insc: [
      ["obj_insc_f5_1", "z1_rock_l", T2("Sebuah batu besar berdiri di tengah persimpangan lembah batu yang berkabut.", "Goresan kasar di sisinya menunjuk utara ke gerbang dan timur ke arah tangga."), "road"],
      ["obj_insc_f5_2", "z1_rock_s", T2("Tumpukan batu kecil tersusun rapi di ujung jalan cabang yang sepi ini.", "Tampaknya sengaja ditumpuk pelintas sebagai penanda agar tidak salah berbelok."), "end"],
      ["obj_insc_f5_3", "z1_barrel", T2("Sebuah tong kayu kosong diletakkan miring di tepi pos istirahat dekat gerbang.", "Permukaannya lembap dan dingin, berbintik embun dari kabut tipis lembah."), "camp"]
    ], warn: []
  }
};

// ---------------------------------------------------------------------------- Alat peta (aturan langkah mesin)
const typeOf = (o) => o.type || o.kind;
const key = (c, r) => c + "|" + r;
const STEPS = [[0, -1], [0, 1], [-1, 0], [1, 0]];
const dist = (a, b) => Math.hypot(a.col - b.col, a.row - b.row);
const GATE = ["BLOCKER", "BOSS"]; // penghadang dianggap kalah, pintu pintas TERTUTUP
const OPEN = ["BLOCKER", "BOSS", "DOOR"];
function tool(M, opt) { // opt.sisiTegak: penghadang juga boleh di lorong mendatar (diapit di atas dan bawahnya)
  const ALL = M.objects.concat(M.npcs.map((n) => Object.assign({ type: "NPC" }, n)));
  const Z = { M, ALL };
  Z.obj = (id) => ALL.find((o) => o.id === id);
  Z.spawn = (n) => [M.spawns[n].col, M.spawns[n].row];
  Z.propCells = new Set([].concat(...M.props.filter((p) => p.solid !== false).map((p) => { const f = p.foot || { w: 1, h: 1 }, l = []; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) l.push(key(p.col + x, p.row + y)); return l; })));
  Z.stairs = new Set(M.stairs.map((s) => key(s.col, s.row)));
  const H = Z.H = (c, r) => +M.heights[r][c];
  const land = Z.land = (c, r) => c >= 0 && r >= 0 && c < M.w && r < M.h && LEGEND[M.tiles[r][c]].walk;
  Z.step = (c, r, x, y) => { const a = H(c, r), b = H(x, y); return a === b || (y === r - 1 && b === a + 1 && Z.stairs.has(key(c, r))) || (y === r + 1 && a === b + 1 && Z.stairs.has(key(x, y))); };
  // gone = jenis atau ID objek yang dianggap hilang; ban(c, r) = sel ditutup; from = satu sel atau daftar sel.
  Z.field = (from, gone, ban) => {
    const solid = new Set(ALL.filter((o) => !["TRAP", "MONSTER"].includes(typeOf(o)) && !(gone || []).some((g) => g === typeOf(o) || g === o.id)).map((o) => key(o.col, o.row)));
    const list = Array.isArray(from[0]) ? from : [from], d = Array.from({ length: M.h }, () => Array(M.w).fill(-1)), q = list.slice(); list.forEach(([c, r]) => { d[r][c] = 0; });
    for (let i = 0; i < q.length; i++) {
      const [c, r] = q[i];
      for (const [dx, dy] of STEPS) {
        const x = c + dx, y = r + dy;
        if (!land(x, y) || d[y][x] >= 0 || Z.propCells.has(key(x, y)) || solid.has(key(x, y)) || (ban && ban(x, y)) || !Z.step(c, r, x, y)) continue;
        d[y][x] = d[r][c] + 1; q.push([x, y]);
      }
    }
    return d;
  };
  Z.beside = (d, o) => STEPS.map(([x, y]) => [o.col + x, o.row + y]).filter(([c, r]) => land(c, r) && d[r][c] >= 0 && H(c, r) === H(o.col, o.row)).map(([c, r]) => [c, r, d[r][c]]).sort((a, b) => a[2] - b[2])[0] || null;
  Z.steps = (from, to, gone, ban) => { const b = Z.beside(Z.field(Z.spawn(from), gone, ban), Z.obj(to)); return b ? b[2] : -1; };
  // Semua sel yang dilewati salah satu jalur terpendek: [c, r, langkah].
  Z.route = (from, to, gone) => {
    const a = Z.field(Z.spawn(from), gone), g = Z.beside(a, Z.obj(to)), out = []; if (!g) return out; const b = Z.field([g[0], g[1]], gone);
    for (let r = 0; r < M.h; r++) for (let c = 0; c < M.w; c++) if (a[r][c] >= 0 && b[r][c] >= 0 && a[r][c] + b[r][c] === g[2]) out.push([c, r, a[r][c]]);
    return out;
  };
  // Lebar di satu sel = bentang sel jalan, mendatar atau tegak (hiasan diabaikan, sama dengan lantai2_uji).
  Z.span = (c, r) => { let a = c, b = c; while (land(a - 1, r)) a--; while (land(b + 1, r)) b++; return b - a + 1; };
  Z.vspan = (c, r) => { let a = r, b = r; while (land(c, a - 1)) a--; while (land(c, b + 1)) b++; return b - a + 1; };
  Z.wide = (o) => Math.min(Z.span(o.col, o.row), Z.vspan(o.col, o.row));
  // Badan 3x3 setingkat (atau tepat di tangga 3 sel) bisa digeser dari satu benda ke benda lain, hiasan ikut dihitung.
  // Hiasan yang mengapit pintu pintas dan penghadang cerita dikecualikan (celah 1 sel memang di sana).
  const narrow = ALL.filter((o) => ["DOOR", "BLOCKER"].includes(typeOf(o)));
  const flank = (c, r) => narrow.some((o) => (o.row === r && Math.abs(o.col - c) <= 2) || (opt && opt.sisiTegak && o.col === c && Math.abs(o.row - r) <= 2));
  const body = (c, r) => {
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (!land(c + x, r + y) || (Z.propCells.has(key(c + x, r + y)) && !flank(c + x, r + y))) return false;
    for (let y = -1; y <= 1; y++) if (H(c - 1, r + y) !== H(c, r + y) || H(c + 1, r + y) !== H(c, r + y)) return false;
    for (let y = 0; y <= 1; y++) if (H(c, r + y) !== H(c, r + y - 1) && ![-1, 0, 1].every((x) => Z.stairs.has(key(c + x, r + y)))) return false;
    return true;
  };
  Z.fatField = (o) => {
    let a = null; for (let n = 0; n <= 4 && !a; n++) for (let y = -n; y <= n && !a; y++) for (let x = -n; x <= n; x++) if (land(o.col + x, o.row + y) && body(o.col + x, o.row + y)) { a = [o.col + x, o.row + y]; break; }
    const seen = new Set(); if (!a) return seen; seen.add(key(...a)); const q = [a];
    for (let i = 0; i < q.length; i++) for (const [x, y] of STEPS) { const n = [q[i][0] + x, q[i][1] + y]; if (!seen.has(key(...n)) && land(...n) && body(...n)) { seen.add(key(...n)); q.push(n); } }
    return seen;
  };
  Z.fatNear = (seen, o, n) => { for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) if (seen.has(key(o.col + x, o.row + y))) return true; return false; };
  return Z;
}
const shape = (o) => {
  const e = o.enemies, n = new Set(e.map((x) => x.speciesId)).size, elite = e.filter((x) => x.tier === "ELITE").length;
  if (e.some((x) => x.level !== undefined)) return "?";
  if (elite) return e.length === 2 && elite === 1 ? "H" : "?";
  return e.length === 2 && n === 1 ? "L" : e.length === 3 && n <= 2 ? "M" : "?";
};
const has = (m, s) => m.enemies.some((e) => e.speciesId === "mon_z1_" + s);
const NAMES = { wolf: /Serigala/, slime: /Lendir/, raider: /Penjarah/, sentinel: /Penjaga Batu/ };
const plans = {}; // jalur memutar untuk bagian H

function partFloor(id) {
  const C = FLOORS[id], M = MAPS[id], Z = tool(M), { obj, field, spawn, steps, beside, ALL } = Z, F = M.floor;
  const mons = M.objects.filter((o) => typeOf(o) === "MONSTER"), guards = mons.filter((o) => o.guard), free = mons.filter((o) => !o.guard);
  console.log("\n" + id + " (" + M.w + " x " + M.h + ")");
  // ---------------------------------------------------------------- A
  check("A1 danger false, ukuran " + M.w + "x" + M.h + ", semua baris lengkap", M.danger === false && M.w <= C.maxW && M.h <= 96 && M.tiles.length === M.h && M.heights.length === M.h && M.tiles.concat(M.heights).every((l) => l.length === M.w));
  check("Nama titik muncul lengkap, ID tidak ganda", J(Object.keys(M.spawns).sort()) === J(C.spawns) && new Set(ALL.map((o) => o.id)).size === ALL.length, Object.keys(M.spawns));
  const all = field(spawn("default"), OPEN), closed = field(spawn("default"), GATE), door = ALL.find((o) => typeOf(o) === "DOOR"), doorAt = new Set(ALL.filter((o) => typeOf(o) === "DOOR").map((o) => key(o.col, o.row))); let open = 0; const lost = [], lostClosed = [];
  const solid = new Set(ALL.filter((o) => !["TRAP", "MONSTER", "BLOCKER", "DOOR"].includes(typeOf(o))).map((o) => key(o.col, o.row)));
  for (let r = 0; r < M.h; r++) for (let c = 0; c < M.w; c++) if (Z.land(c, r) && !Z.propCells.has(key(c, r)) && !solid.has(key(c, r))) { open++; if (all[r][c] < 0) lost.push([c, r]); if (closed[r][c] < 0 && !doorAt.has(key(c, r))) lostClosed.push([c, r]); }
  check("A8 semua sel terhubung ke default, juga saat pintu pintas tertutup", !lost.length && !lostClosed.length, [lost.length, lost.slice(0, 9), lostClosed.length, lostClosed.slice(0, 9)]);
  const share = open / (M.w * M.h);
  check("A2 40-50% peta bisa diinjak (" + (share * 100).toFixed(1) + "%)", share >= 0.4 && share <= 0.505);
  const seen = new Set(), flat = [], levels = new Set();
  for (let r = 0; r < M.h; r++) for (let c = 0; c < M.w; c++) {
    if (!Z.land(c, r) || Z.propCells.has(key(c, r)) || seen.has(key(c, r))) continue; const h = Z.H(c, r), q = [[c, r]]; seen.add(key(c, r)); levels.add(h); let stair = false;
    for (let i = 0; i < q.length; i++) { const [a, b] = q[i]; if (Z.stairs.has(key(a, b + 1))) stair = true; STEPS.forEach(([x, y]) => { const n = [a + x, b + y]; if (Z.land(...n) && !Z.propCells.has(key(...n)) && Z.H(...n) === h && !seen.has(key(...n))) { seen.add(key(...n)); q.push(n); } }); }
    if (h > 0 && !stair) flat.push([c, r, q.length]);
  }
  check("A3 tingkat " + [...levels].sort().join(",") + "; tiap dataran tinggi punya tangga; semua tangga sah", levels.size >= 2 && !flat.length && M.stairs.every((s) => Z.land(s.col, s.row) && Z.land(s.col, s.row - 1) && Z.H(s.col, s.row - 1) === Z.H(s.col, s.row) + 1), flat);
  const hiddenCells = []; // sel jalan tidak tertutup tebing yang lebih tinggi di selatannya
  for (let r = 0; r < M.h; r++) for (let c = 0; c < M.w; c++) if (Z.land(c, r)) for (let k = 1; k <= 2 && r + k < M.h; k++) if (M.tiles[r + k][c] !== "." && Z.H(c, r + k) - Z.H(c, r) >= k) hiddenCells.push([c, r]);
  check("Tidak ada sel jalan yang tertutup tebing di selatannya", !hiddenCells.length, hiddenCells.slice(0, 9));

  const routes = C.trips.map(([a, b]) => Z.route(a, b, GATE)), len = C.trips.map(([a, b]) => steps(a, b, GATE)), main = [].concat(...routes);
  const toMain = (o) => Math.min(...main.map(([c, r]) => Math.hypot(c - o.col, r - o.row)));
  const fromMain = field(main.map(([c, r]) => [c, r]), GATE), offMain = (o) => { if (typeOf(o) === "MONSTER" || typeOf(o) === "TRAP") return fromMain[o.row][o.col]; const b = beside(fromMain, o); return b ? b[2] : -1; };
  C.trips.forEach(([a, b], i) => check("A4 perjalanan " + a + " -> " + b + ": " + len[i] + " langkah (150-190)", len[i] >= 150 && len[i] <= 190));
  const wide = routes.map((rt) => { const by = []; rt.forEach(([c, r, d]) => { by[d] = Math.max(by[d] || 0, Math.min(Z.span(c, r), Z.vspan(c, r))); }); let areas = 0, run = 0, thin = 0, worst = 0; by.forEach((w) => { if (w >= 12) { thin = 0; if (++run === 5) areas++; } else { run = 0; worst = Math.max(worst, ++thin); } }); return { areas, sempit: worst }; });
  check("A2 minimal 4 area luas, ruas sempit <= 12: " + J(wide), wide.every((w) => w.areas >= 4 && w.sempit <= 12), wide);
  const fatFrom = Z.fatField(obj(C.gates[0])), goals = ALL.filter((o) => ["CHEST", "INSCRIPTION", "STAIRS_NEXT", "STAIRS_DOWN", "VILLAGE_GATE", "DUNGEON_GATE", "MD_GATE", "MONSTER", "CAMP", "SWITCH", "NPC", "MATERIAL"].includes(typeOf(o)));
  const thinTo = goals.filter((o) => !Z.fatNear(fatFrom, o, 3)).map((o) => o.id), lean = []; M.tiles.forEach((l, r) => [...l].forEach((ch, c) => { if (Z.land(c, r) && (Z.span(c, r) < 3 || Z.vspan(c, r) < 3)) lean.push([c, r]); }));
  check("A2 leher jalan >= 3 sel (hiasan dan tingkat ikut dihitung) ke semua benda", !thinTo.length && !lean.length, [thinTo, lean.slice(0, 9)]);
  // A5: peta tanpa leher jalan (bentang <= 6 sel) terpisah menjadi ruang dan dataran; yang tidak dilewati jalur utama harus berisi sesuatu.
  const POI = ALL.filter((o) => ["CHEST", "MONSTER", "INSCRIPTION", "MD_GATE", "STAIRS_NEXT", "SWITCH", "NPC", "CAMP"].includes(typeOf(o))), inMain = new Set(main.map(([c, r]) => key(c, r))), seen5 = new Set(), empty = [], neck = (c, r) => Math.min(Z.span(c, r), Z.vspan(c, r)) <= 6; let side = 0;
  for (let r = 0; r < M.h; r++) for (let c = 0; c < M.w; c++) {
    if (!Z.land(c, r) || seen5.has(key(c, r))) continue; const k = neck(c, r), h = Z.H(c, r), q = [[c, r]]; seen5.add(key(c, r));
    for (let i = 0; i < q.length; i++) STEPS.forEach(([x, y]) => { const n = [q[i][0] + x, q[i][1] + y]; if (Z.land(...n) && neck(...n) === k && (k || Z.H(...n) === h) && !seen5.has(key(...n))) { seen5.add(key(...n)); q.push(n); } });
    if (q.some(([x, y]) => inMain.has(key(x, y)))) continue; side++;
    const joins = new Set(); if (k) q.forEach(([x, y]) => STEPS.forEach(([a, b]) => { if (Z.land(x + a, y + b) && !neck(x + a, y + b)) joins.add(a + "," + b); }));
    if (q.length >= 9 && !(k && joins.size >= 2) && !POI.some((o) => q.some(([x, y]) => Math.abs(x - o.col) + Math.abs(y - o.row) <= 1))) empty.push([c, r, q.length, k]);
  }
  check("A5 tiap cabang dan dataran (" + side + " di luar jalur utama) berisi peti, kawanan, jejak cerita, orang, atau batu", side >= 3 && !empty.length, empty);
  check("A8 semua gerbang, tangga, dan objek wajib tercapai saat pintu tertutup", C.must.concat(Object.keys(C.chests), C.ruin || [], C.insc.map((x) => x[0]), C.short ? ["obj_switch_f" + F + "_1"] : []).every((x) => obj(x) && steps("default", x, GATE) >= 0), C.must.filter((x) => steps("default", x, GATE) < 0));
  if (C.short) {
    const flag = "F" + F + "_SHORTCUT_OPEN", dr = obj("obj_door_f" + F + "_1"), sw = obj("obj_switch_f" + F + "_1");
    check("A6 pintu dan tuas: ID, flag, teks", dr && sw && typeOf(dr) === "DOOR" && dr.openFlag === flag && dr.lockedText === C.short.text && typeOf(sw) === "SWITCH" && sw.setFlag === flag);
    const cut = C.short.from.map((s) => [steps(s, C.short.to, OPEN), steps(s, C.short.to, GATE)]);
    check("A6 lewat pintas " + cut.map((x) => x[0]).join(" / ") + " langkah (maks 40); tertutup: jalan panjang", cut.every((x) => x[0] > 0 && x[0] <= 40 && x[1] >= 150), cut);
    check("A6 tuas di sisi tangga", steps("from_above", sw.id, GATE) >= 0 && steps("from_above", sw.id, GATE) <= 10 && steps("default", sw.id, GATE) >= 140);
    const lane = Z.route(C.short.from[1], C.short.to, OPEN);
    check("A6 pintas tanpa monster (tiap kawanan > 8 sel dari lorong)", mons.every((m) => lane.every(([c, r]) => Math.hypot(c - m.col, r - m.row) > 8)), mons.map((m) => [m.id, Math.min(...lane.map(([c, r]) => Math.round(Math.hypot(c - m.col, r - m.row))))]));
  } else check("A6 tanpa jalan pintas", !door && !ALL.some((o) => typeOf(o) === "SWITCH"));
  if (C.block) {
    const vil = C.trips[1][0], vg = C.trips[0][1];
    check("A7 penghadang menutup satu-satunya jalan ke tangga; desa tidak tertutup", steps(vil, C.block, []) > 0 && steps(vil, C.short.to, []) === -1 && steps("from_below", vg, []) === len[0] && steps("from_above", "obj_switch_f" + F + "_1", []) >= 0);
  }

  if (C.home) {
    // Pintas pulang: terbuka oleh flag penghadang saja. Tuas pintas lama (obj_door_f3_1) belum ditarik.
    const { doors, gate, max, text } = C.home, bl = obj(C.block), from = [bl.col, bl.row], to = (gone, ban) => { const b = beside(field(from, gone, ban), obj(gate)); return b ? b[2] : -1; };
    check("A9 pintu pulang " + doors.join(", ") + ": flag penghadang, teks, tanpa tuas", doors.every((i) => { const o = obj(i); return o && typeOf(o) === "DOOR" && o.openFlag === bl.hideFlag && o.lockedText === text; }) && !ALL.some((o) => typeOf(o) === "SWITCH" && o.setFlag === bl.hideFlag));
    const before = to(GATE), after = to(GATE.concat(doors));
    check("A9 penghadang -> " + gate + ": " + before + " langkah menjadi " + after + " (maks " + max + ")", before > max && after > 0 && after <= max, [before, after]);
    const chase = mons.map((m) => field([m.col, m.row], OPEN));
    check("A9 jalur pulang tidak masuk jarak kejar kawanan (4 langkah)", to(GATE.concat(doors), (c, r) => chase.some((d) => d[r][c] >= 0 && d[r][c] <= 4)) === after);
    const shutNow = field(spawn("default"), []), noDoor = field(spawn("default"), [], (c, r) => doors.some((i) => obj(i).col === c && obj(i).row === r)); // penghadang masih ada
    check("A9 sebelum penghadang kalah: pintu tertutup, tidak ada jalan baru; tangga dan sisi utara tetap tertutup", J(shutNow) === J(noDoor) && doors.every((i) => shutNow[obj(i).row][obj(i).col] < 0) && shutNow[M.spawns.from_above.row][M.spawns.from_above.col] < 0 && steps("from_below", gate, []) === len[0]);
  }

  // ---------------------------------------------------------------- B
  const sorted = (l) => l.map(shape).sort().join(" ");
  check("B kawanan di jalan " + C.guards + ", di cabang " + C.free, sorted(guards) === C.guards.split(" ").sort().join(" ") && sorted(free) === C.free.split(" ").sort().join(" "), mons.map((m) => [m.id, shape(m)]));
  const order = guards.map((m) => { for (let i = 0, base = 0; i < routes.length; base += len[i++] + 1) { const d = field([m.col, m.row], OPEN), hit = routes[i].filter(([c, r]) => d[r][c] >= 0 && d[r][c] <= 4).map((x) => x[2]); if (hit.length) return [base + Math.min(...hit), i, shape(m), m.id]; } return [1e9, -1, "?", m.id]; }).sort((a, b) => a[0] - b[0]);
  check("B urutan di jalan per perjalanan: " + order.map((x) => x[2]).join(" ") + " (tiap penjaga <= 4 langkah dari jalur utama)", order.map((x) => x[2]).join(" ") === C.guards && order.every((x, k) => x[1] === (routes.length === 1 ? 0 : Math.floor(k / 2))), order);
  const sp = new Set([].concat(...mons.map((m) => m.enemies.map((e) => e.speciesId.replace("mon_z1_", "")))));
  check("B spesies: " + C.species.join(", "), J([...sp].sort()) === J(C.species.slice().sort()));
  check("B M = 2 sejenis + 1 lain (Lantai 1 hanya punya serigala)", F === 1 || mons.filter((m) => shape(m) === "M").every((m) => new Set(m.enemies.map((e) => e.speciesId)).size === 2));
  if (C.quest) {
    const q = D.QUEST_CATALOG[C.quest], s = q.objective.speciesId, l = free.filter((m) => m.enemies.some((e) => e.speciesId === s)), n = l.reduce((a, m) => a + m.enemies.filter((e) => e.speciesId === s).length, 0);
    check("B " + C.quest + ": " + n + " target di cabang (butuh " + q.target + "), sebagian bersarang", n >= q.target && l.some((a) => l.some((b) => a !== b && dist(a, b) <= 7)), l.map((m) => m.id));
  }
  const near = mons.map((m) => field([m.col, m.row], OPEN)), near4 = (c, r) => near.some((d) => d[r][c] >= 0 && d[r][c] <= 4);
  const ways = []; C.trips.concat(C.extra || []).forEach(([a, b]) => ways.push([a, b])); C.starts.forEach((s) => ways.push([s, C.trips[0][1]])); if (C.block) ways.push([C.trips[1][0], C.gates[0]], ["from_above", C.trips[0][1]]); else ways.push(["from_above", C.gates[0]]);
  const round = ways.map(([a, b]) => [a + " -> " + b, steps(a, b, GATE), steps(a, b, GATE, near4)]);
  check("B semua kawanan ditutup sekaligus (4 langkah): tersambung, memutar maks +20: " + round.map((x) => x[2] - x[1]).join(", "), round.every((x) => x[1] > 0 && x[2] > 0 && x[2] - x[1] <= 20), round);
  const shut = mons.map((m, i) => { const f = field(spawn("default"), GATE, (c, r) => near[i][r][c] >= 0 && near[i][r][c] <= 4); return [m.id].concat(ALL.filter((o) => !["MONSTER", "TRAP", "BLOCKER", "DOOR"].includes(typeOf(o)) && !beside(f, o)).map((o) => o.id)); });
  check("B ditutup sendirian: hanya peti atau prasasti yang dijaganya yang ikut tertutup", shut.every((x) => x.slice(1).every((i) => /chest|insc|ruin/.test(i) && dist(obj(i), obj(x[0])) <= 7)), shut.filter((x) => x.length > 1));
  check("B tidak ada kawanan di leher jalan (sekitarnya >= 12 sel dua arah)", mons.every((m) => Z.wide(m) >= 12), mons.map((m) => [m.id, Z.span(m.col, m.row), Z.vspan(m.col, m.row)]).filter((x) => x[1] < 12 || x[2] < 12));
  check("B kawanan di cabang minimal 8 langkah dari jalur utama", free.every((m) => offMain(m) >= 8), free.map((m) => [m.id, offMain(m)]));
  const safe = Object.values(M.spawns).concat(C.gates.map(obj));
  check("B minimal 6 sel dari titik muncul, gerbang, dan tangga lantai", mons.every((m) => safe.every((s) => dist(m, s) >= 6)), mons.map((m) => [m.id, Math.min(...safe.map((s) => Math.round(dist(m, s) * 10) / 10))]).filter((x) => x[1] < 6));
  const bad = new Set([...Z.stairs, ...M.stairs.map((s) => key(s.col, s.row - 1)), ...Z.propCells, ...ALL.filter((o) => typeOf(o) !== "MONSTER").map((o) => key(o.col, o.row))]);
  check("B monster berdiri di sel yang sah, ID obj_mon_f" + F + "_1.." + mons.length, mons.every((m) => Z.land(m.col, m.row) && !bad.has(key(m.col, m.row))) && J(mons.map((m) => m.id).sort()) === J(mons.map((_, i) => "obj_mon_f" + F + "_" + (i + 1)).sort()));

  // ---------------------------------------------------------------- C
  const chests = M.objects.filter((o) => typeOf(o) === "CHEST"), glints = M.objects.filter((o) => typeOf(o) === "MATERIAL");
  check("C tiga peti dengan isi kartu", chests.length === 3 && Object.keys(C.chests).every((i) => obj(i) && J(obj(i).loot) === J(C.chests[i])), chests.map((o) => [o.id, o.loot]));
  check("C ketiga peti di cabang (>= 8 langkah dari jalur utama)", chests.every((o) => offMain(o) >= 8), chests.map((o) => [o.id, offMain(o)]));
  const guardOf = (o) => mons.filter((m) => dist(m, o) <= 7).reduce((a, m) => a + (shape(m) === "H" ? 3 : shape(m) === "M" ? 2 : 1), 0) + (C.trapChest && C.trapChest[1] === o.id ? 3 : 0);
  check("C peti terbaik (" + C.best + ") paling jauh atau paling dijaga", chests.every((o) => o.id === C.best || guardOf(o) < guardOf(obj(C.best)) || steps("default", o.id, GATE) < steps("default", C.best, GATE)), chests.map((o) => [o.id, guardOf(o), steps("default", o.id, GATE)]));
  check("C kilauan total " + C.glints + ", isi sesuai", glints.length === C.glints && Object.keys(C.mats).every((i) => obj(i).materialId === C.mats[i] && obj(i).qty === 1) && J(C.glintLoot) === J(C.glintLoot.map((_, i) => (obj("obj_glint_f" + F + "_" + (i + 1)) || {}).loot)), glints.map((o) => o.id));
  check("C semua kilauan di jalur utama (<= 2 sel)", glints.every((o) => toMain(o) <= 2), glints.map((o) => [o.id, Math.round(toMain(o) * 10) / 10]).filter((x) => x[1] > 2));
  // Persimpangan = sel jalur utama tempat cabang (peti, kawanan, prasasti jauh, gerbang) berpisah. Kilauan berikutnya harus di layar.
  const forks = new Map();
  ALL.filter((o) => ["CHEST", "MD_GATE", "INSCRIPTION", "DOOR"].includes(typeOf(o)) || (typeOf(o) === "MONSTER" && !o.guard) || (F === 5 && o.id === "obj_stairs_5")).forEach((o) => {
    const start = typeOf(o) === "MONSTER" ? [o.col, o.row] : (beside(fromMain, o) || []).slice(0, 2); if (!start.length || (offMain(o) < 8 && typeOf(o) !== "DOOR")) return;
    const back = field(start, OPEN); let best = null;
    routes.forEach((rt, i) => rt.forEach(([c, r, d]) => { const v = back[r][c]; if (v >= 0 && (!best || v < best[0])) best = [v, c, r, i, d]; })); if (best) forks.set(o.id, best);
  });
  const dark = []; forks.forEach(([, c, r, i, d], who) => {
    // Pemain di titik percabangan (atau 2 langkah di sekitarnya di jalur) melihat kilauan yang ada di depan.
    const spots = routes[i].filter(([x, y]) => Math.abs(x - c) + Math.abs(y - r) <= 2);
    const next = glints.filter((g) => { const at = routes[i].filter(([x, y]) => Math.hypot(x - g.col, y - g.row) <= 2); return at.length && Math.max(...at.map((x) => x[2])) > d; });
    if (!spots.some(([x, y]) => next.some((g) => Math.abs(g.col - x) <= 5 && Math.abs(g.row - y) <= 8))) dark.push([who, c, r, i, d]);
  });
  check("C dari tiap persimpangan (" + forks.size + " cabang) kilauan berikutnya terlihat di layar", forks.size >= 3 && !dark.length, dark);
  if (C.camp) {
    const camp = obj(C.camp), dg = obj("obj_dgate_5");
    check("C pos istirahat di depan gerbang dungeon, tanpa monster dalam 8 sel", camp && typeOf(camp) === "CAMP" && camp.prop === "z1_safe_spot" && dist(camp, dg) <= 6 && mons.every((m) => dist(m, camp) > 8), camp);
  }

  // ---------------------------------------------------------------- D
  if (C.trapChest) {
    const [t, c] = C.trapChest.map(obj);
    check("D peti jebakan: " + t.id + " -> " + c.id + ", tanpa insightReq, peti terbaik", t.chestId === c.id && !("insightReq" in t) && t.mode === "WAVE" && t.waves.length === 2 && c.id === C.best && t.col === c.col && t.row === c.row);
  }
  const hp = obj(C.hp[0]), isHp = (c, r) => c === hp.col && r === hp.row, noHp = field(spawn("default"), GATE, isHp); let stuck = 0; closed.forEach((l, r) => l.forEach((v, c) => { if (v >= 0 && noHp[r][c] < 0 && !isHp(c, r)) stuck++; }));
  check("D " + hp.id + " (HP " + C.hp[1] + ", insight " + C.hp[2] + ") di jalur samping yang bisa diputari", hp.mode === "HP" && hp.damage === C.hp[1] && hp.insightReq === C.hp[2] && stuck === 0 && offMain(hp) >= 4 && ALL.filter((o) => typeOf(o) === "TRAP" && !o.chestId).length === 1, [stuck, offMain(hp)]);
  if (C.ruin) { const o = obj(C.ruin); check("D batu kosong " + C.ruin + " di cabang", o && typeOf(o) === "INSCRIPTION" && o.prop === "z1_rock_l" && o.mark === false && o.lockedText === ROCK_TEXT && offMain(o) >= 8, o && offMain(o)); }

  // ---------------------------------------------------------------- E
  check("E empat orang: sosok, langkah, teks persis", C.npcs.every(([i, ch, bark, talk]) => { const n = obj(i); return n && n.charId === ch && (n.roam || 0) === (ch === "npc_player" ? 0 : 2) && J([].concat(n.bark)) === J([bark]) && J(n.talk) === J(talk); }) && M.npcs.length === 4 + (F === 1 ? 3 : (C.old || []).length), M.npcs.map((n) => n.id));
  const folk = C.npcs.map((x) => obj(x[0]));
  check("E orang di area luas dan tidak menutup jalan", folk.every((n) => Z.span(n.col, n.row) >= 12 && Z.vspan(n.col, n.row) >= 8 && ways.every(([a, b]) => steps(a, b, GATE, (c, r) => Math.hypot(c - n.col, r - n.row) <= (n.roam || 0)) > 0) && toMain(n) <= 8), folk.map((n) => [n.id, Z.span(n.col, n.row), Z.vspan(n.col, n.row), Math.round(toMain(n))]));

  // ---------------------------------------------------------------- F
  check("F jejak cerita: prop dan teks persis", C.insc.every(([i, prop, text]) => obj(i) && typeOf(obj(i)) === "INSCRIPTION" && obj(i).prop === prop && obj(i).lockedText === text && fs.existsSync(path.join(ROOT, "assets/props", prop + ".webp"))) && ALL.filter((o) => typeOf(o) === "INSCRIPTION").length === C.insc.length + (C.ruin ? 1 : 0));
  check("F letak: tepi jalur <= 4 sel, ujung cabang >= 8 langkah", C.insc.every(([i, , , where]) => (where === "road" ? toMain(obj(i)) <= 4 : where === "end" ? offMain(obj(i)) >= 8 : where === "hill" ? Z.H(obj(i).col, obj(i).row) > Math.min(...levels) : dist(obj(i), obj(C.camp)) <= 5)), C.insc.map(([i]) => [i, Math.round(toMain(obj(i))), offMain(obj(i))]));
  const layers = []; routes.forEach((rt) => { const by = []; rt.forEach(([c, r, d]) => (by[d] = by[d] || []).push([c, r])); layers.push(...by); });
  const zone4 = (l) => { const f = l.map((m) => field([m.col, m.row], OPEN)); return layers.findIndex((x) => x.some(([c, r]) => f.some((d) => d[r][c] >= 0 && d[r][c] <= 4))); };
  C.warn.forEach((i) => {
    const o = obj(i), k = Object.keys(NAMES).filter((n) => NAMES[n].test(o.lockedText)), b = beside(field(spawn("default"), GATE), o), d = field([b[0], b[1]], GATE);
    const list = mons.filter((m) => has(m, k[0])).map((m) => [d[m.row][m.col], m.id]).sort((x, y) => x[0] - y[0]);
    const zone = zone4(mons.filter((m) => has(m, k[0]))), at = layers.map((l) => Math.min(...l.map(([c, r]) => Math.hypot(c - o.col, r - o.row)))), step = at.indexOf(Math.min(...at));
    check("F " + i + " dibaca 6-15 langkah sebelum kawanan pertama " + k[0] + " (" + J(list[0]) + "; di jalur " + (zone - step) + " langkah sebelum jarak kejarnya)", list[0][0] >= 6 && list[0][0] <= 15 && zone - step >= 1, [list, step, zone]);
  });
  // Orang yang menyebut monster dilewati sebelum kawanan pertama spesies itu di jalur utama.
  const talkers = folk.map((n) => { const text = n.talk.join(" "), kinds = Object.keys(NAMES).filter((k) => NAMES[k].test(text) && mons.some((m) => has(m, k))); if (!kinds.length) return null; const at = layers.map((l) => Math.min(...l.map(([c, r]) => Math.hypot(c - n.col, r - n.row)))), step = at.indexOf(Math.min(...at)); return [n.id, kinds.join("+"), step, Math.min(...kinds.map((k) => { const z = zone4(guards.filter((m) => has(m, k))); return z < 0 ? 1e9 : z; }))]; }).filter(Boolean);
  // Lantai 5: npc_player_f5_4 memperingatkan jalur ke tangga timur, jadi dibandingkan dengan kawanan di jalur itu sesudah persimpangan.
  if (F === 5) {
    const i = talkers.findIndex((x) => x[0] === "npc_player_f5_4"), n = obj("npc_player_f5_4"), east = []; Z.route("from_below", "obj_stairs_5", GATE).forEach(([c, r, d]) => (east[d] = east[d] || []).push([c, r]));
    const at = east.map((l) => Math.min(...l.map(([c, r]) => Math.hypot(c - n.col, r - n.row)))), step = at.indexOf(Math.min(...at)), next = free.map((m) => { const d = field([m.col, m.row], OPEN); return [m, east.findIndex((l) => l.some(([c, r]) => d[r][c] >= 0 && d[r][c] <= 8))]; }).filter((x) => x[1] >= 0), kinds = ["raider", "wolf", "slime"];
    check("E/F npc_player_f5_4 berdiri sebelum kawanan jalur timur yang disebutnya", kinds.every((k) => next.some(([m, at]) => has(m, k) && at > step)) && next.every((x) => x[1] > step), [step, next.map((x) => [x[0].id, x[1]])]);
    talkers.splice(i, 1);
  }
  check("E/F orang yang menyebut monster ditemui sebelum kawanan jalan pertama spesies itu", talkers.every((x) => x[2] < x[3]), talkers);
  const chased = []; mons.forEach((m, i) => ALL.filter((o) => typeOf(o) === "INSCRIPTION" && o.mark !== false || typeOf(o) === "NPC").forEach((o) => { const b = beside(near[i], o); if (b && b[2] <= 4) chased.push([o.id, m.id, b[2]]); }));
  check("F tempat membaca dan orang di luar jarak kejar (4 langkah) semua kawanan", !chased.length, chased);
  const twin = ALL.filter((o) => Z.propCells.has(key(o.col, o.row)) || ALL.some((q) => q !== o && q.col === o.col && q.row === o.row && !(o.chestId === q.id || q.chestId === o.id))).map((o) => o.id);
  check("Tidak ada benda yang bertumpuk", !twin.length, twin);

  // Jalur memutar untuk dijalankan di mesin: di luar 4 langkah semua kawanan dan 7 langkah kawanan cabang.
  const calm = (c, r) => near4(c, r) || mons.some((m, i) => !m.guard && near[i][r][c] >= 0 && near[i][r][c] <= 7);
  plans[id] = C.trips.map(([a, b]) => {
    const f = field(spawn(a), GATE, calm), g = beside(f, obj(b)); if (!g) return null;
    const back = field([g[0], g[1]], GATE, calm), out = [spawn(a)]; let at = spawn(a), dir = null;
    while (back[at[1]][at[0]] > 0) { const ok = STEPS.filter(([x, y]) => Z.land(at[0] + x, at[1] + y) && back[at[1] + y][at[0] + x] === back[at[1]][at[0]] - 1 && Z.step(at[0], at[1], at[0] + x, at[1] + y)); dir = ok.find((d) => dir && d[0] === dir[0] && d[1] === dir[1]) || ok[0]; at = [at[0] + dir[0], at[1] + dir[1]]; out.push(at); }
    return out;
  });
  check("Ada jalur memutar di luar jangkauan mondar-mandir kawanan cabang", plans[id].every((p) => p && p.length > 100));
}

// ---------------------------------------------------------------------------- md_z1_1 (peta tidak digambar ulang)
function partMd() {
  const M = MAPS.md_z1_1, Z = tool(M), { obj, field, spawn, steps, beside } = Z, mons = M.objects.filter((o) => typeOf(o) === "MONSTER"), at = (i) => [obj(i).col, obj(i).row].join();
  console.log("\nmd_z1_1 (" + M.w + " x " + M.h + ")");
  check("md_z1_1: danger false, ukuran dan letak isi lama tetap", M.danger === false && M.w === 34 && M.h === 38 && J(["obj_portal_md1_in", "obj_portal_md1", "obj_mboss_md1", "obj_chest_md1_1", "obj_mat_md1_1", "obj_mat_md1_2", "obj_trap_md1_1", "obj_trap_md1_2"].map(at)) === J(["14,25", "20,3", "17,6", "15,3", "3,16", "30,7", "29,13", "5,18"]) && J(M.spawns) === J({ default: { col: 17, row: 27, dir: "UP" } }));
  check("md_z1_1: peti 120 koin + 1 mat_z1_l; kedua jebakan tetap insight 10", J(obj("obj_chest_md1_1").loot) === J({ coins: 120, materials: items(["mat_z1_l", 1]) }) && ["obj_trap_md1_1", "obj_trap_md1_2"].every((i) => obj(i).insightReq === 10 && !obj(i).chestId));
  const L = mons.filter((m) => shape(m) === "L"), X = mons.filter((m) => shape(m) === "M"), rt = Z.route("default", "obj_mboss_md1", GATE);
  check("md_z1_1: tepat dua kawanan, L dan M, penjarah", mons.length === 2 && L.length === 1 && X.length === 1 && L[0].enemies.every((e) => e.speciesId === "mon_z1_raider") && X[0].enemies.filter((e) => e.speciesId === "mon_z1_raider").length === 2, mons);
  const [l, m] = [L[0], X[0]], wall = (o, n) => (c, r) => Math.hypot(c - o.col, r - o.row) <= n;
  check("md_z1_1: L di lorong sempit; menutup sel dalam jarak 2 memutus perjalanan ke mini bos", Z.wide(l) <= 4 && rt.some(([c, r]) => c === l.col && r === l.row) && steps("default", "obj_mboss_md1", GATE) > 0 && steps("default", "obj_mboss_md1", GATE, wall(l, 2)) === -1, [Z.wide(l), steps("default", "obj_mboss_md1", GATE)]);
  const off = field(rt.map(([c, r]) => [c, r]), GATE)[m.row][m.col];
  check("md_z1_1: M di cabang (" + off + " langkah dari jalur) dan bisa diputari", off >= 8 && steps("default", "obj_mboss_md1", GATE, wall(m, 4)) === steps("default", "obj_mboss_md1", GATE));
  check("md_z1_1: kawanan minimal 6 sel dari titik muncul dan portal", mons.every((o) => [M.spawns.default, obj("obj_portal_md1_in"), obj("obj_portal_md1")].every((x) => dist(o, x) >= 6)));
  const w = obj("obj_insc_md1_1"), b = w && beside(field(spawn("default"), GATE), w), d = b && field([b[0], b[1]], GATE);
  check("md_z1_1: coretan 6-15 langkah sebelum L (" + (d && d[l.row][l.col]) + "), teks persis", w && typeOf(w) === "INSCRIPTION" && w.lockedText === 'Coretan kasar di batu: "Pergi saja. Sarang ini bukan buat pendatang."' && d[l.row][l.col] >= 6 && d[l.row][l.col] <= 15 && Math.min(...rt.map(([c, r]) => Math.hypot(c - w.col, r - w.row))) <= 4);
}

// ---------------------------------------------------------------------------- G
const EXP_WANT = [["MOB", 40], ["ELITE", 95], ["MINI_BOSS", 220], ["EXTRA_BOSS", 420], ["LABYRINTH_BOSS", 750]];
function partExp() {
  console.log("\nG. EXP monster");
  check("EXP per zona: MOB 40, ELITE 95; kelas lain tetap", J(Object.keys(CLASS).map((k) => [k, CLASS[k].expPerZone])) === J(EXP_WANT), Object.keys(CLASS).map((k) => [k, CLASS[k].expPerZone]));
}

// ---------------------------------------------------------------------------- H: di halaman (alatnya sama dengan lantai2_uji.js)
function installTools() {
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const P = window.__p = { scenes: [], toasts: [], sleep, wins: 0 };
  const toast = UI.toast; UI.toast = (m, t) => { P.toasts.push(String(m)); toast(m, t); };
  // Barang dari peta tampil sebagai label (P0 5.9f), bukan toast "Mendapat ...": P.loot = isi tiap kemunculan.
  P.loot = []; const loot = UI.lootLabels; UI.lootLabels = (l, o) => { P.loot.push(l.map((x) => x.name).join()); loot(l, o); };
  const start = Tempur.start; Tempur.start = function () { P.wins++; return start.apply(this, arguments); };
  Cerita.trigger = (e, done) => setTimeout(() => done && done({ played: false }), 0); // peta saja; alur cerita diuji tu5
  P.screen = () => UI.getScreen();
  P.box = () => document.getElementById("quest-box");
  async function fight() {
    const T = Tempur._test;
    if (!T.B || !T.B.active || T.B.phase === "ENDED") return;
    T.manual(true);
    for (let i = 0; i < 12 && T.B.active && T.B.phase !== "ENDED"; i++) { T.B.actionSeq++; T.killEnemies(); }
    await sleep(250);
  }
  // Jalankan cerita, tempur, balon, dan kotak quest sampai peta menunggu pemain.
  P.settle = async (opts) => {
    const o = opts || {}, t0 = Date.now();
    let calm = 0, lastKey = "";
    while (Date.now() - t0 < (o.ms || 90000)) {
      await sleep(25);
      if (o.stopAt && P.scenes.includes(o.stopAt)) return "stop";
      const scr = P.screen();
      if (P.box()) { if (o.stopOnBox) return "box"; calm = 0; document.getElementById("btn-quest-ok").click(); continue; }
      if (Roaming.getTalkBalloon()) { if (o.stopOnBalloon) return "balloon"; calm = 0; await sleep(260); if (Roaming.getTalkBalloon()) document.getElementById("talk-layer").click(); continue; }
      const modal = document.getElementById("modal-root");
      if (modal && !modal.hidden) { calm = 0; UI.closeModal(); continue; }
      if (scr === "STORY") {
        calm = 0;
        const btns = Array.from(document.querySelectorAll("#story-choices button")).filter((x) => !x.disabled);
        if (btns.length) btns[0].click(); else document.getElementById("story-box").click();
        continue;
      }
      // Panel hasil menang (P0 5.9f) diketuk seperti pemain; laga besar (mini bos, bos) menunggu ketukan.
      const won = document.getElementById("battle-result");
      if (won) { calm = 0; await sleep(120); won.click(); continue; }
      if (scr === "BATTLE") { calm = 0; await fight(); continue; }
      if (scr === "ROAMING") {
        const s = Roaming.getState(), still = s.engine !== "TIERED" || !Roaming.getRenderStats().player.moving;
        const pos = Roaming.getPosition(), key = pos ? pos.mapId + pos.col + "," + pos.row : "-";
        if (s.active && !s.hold && !s.paused && !UI.isQuestBoxBlocking() && still && key === lastKey) { if (++calm > 14) return "map"; } else calm = 0;
        lastKey = key;
        continue;
      }
      calm = 0;
    }
    throw new Error("tidak tenang: layar " + P.screen() + ", adegan " + P.scenes.slice(-3).join(",") + ", " + JSON.stringify(Roaming.getState()));
  };
  const info = () => Roaming.getMapInfo();
  P.find = (id) => info().objects.find((o) => o.id === id);
  P.tapCell = (c, r) => {
    const cv = document.getElementById("roaming-canvas"), b = cv.getBoundingClientRect(), m = info();
    let x, y;
    if (m.engine === "TIERED") {
      const cam = Roaming.getRenderStats().camera, k = b.width / 720, h = +m.heights[r][c] || 0;
      x = b.left + ((c + 0.5) * 64 - cam.x) * k; y = b.top + ((r + 0.5) * 64 - h * 64 - cam.y) * k;
    } else {
      const cam = Roaming.getState().camera;
      x = b.left + (c + 0.5) * 48 - cam.x; y = b.top + (r + 0.5) * 38 - cam.y;
    }
    cv.dispatchEvent(new PointerEvent("pointerdown", { clientX: x, clientY: y, bubbles: true, button: 0 }));
  };
  P.go = async (mapId, spawn) => { UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start(spawn ? { mapId, spawn } : { mapId }); return P.settle(); };
  P.fresh = (flags) => { Tempur.stop(); Sistem.newGame("STANDARD"); Sistem.state.roster.sora.lv = 30; (flags || []).forEach((f) => Sistem.setFlag(f, true)); P.toasts.length = 0; P.wins = 0; };
  P.at = () => { const p = Roaming.getPosition(); return [p.col, p.row]; };
  P.modalBtn = (t) => Array.from(document.querySelectorAll("#modal-root button")).find((b) => b.textContent.trim() === t && b.offsetParent);
  P.until = async (f, ms) => { const t0 = performance.now(); while (!f() && performance.now() - t0 < (ms || 5000)) await sleep(20); return Boolean(f()); };
  // Sel bebas di sebelah objek, setingkat.
  P.spot = (o) => { const m = info(); return [[0, 1], [0, -1], [-1, 0], [1, 0]].map(([x, y]) => [o.c + x, o.r + y]).find(([c, r]) => m.walkable[r][c] === "." && m.heights[r][c] === m.heights[o.r][o.c] && !m.objects.some((q) => q.c === c && q.r === r)); };
  // Ikuti jalur sel demi sel dengan ketukan (paling jauh 4 sel lurus ke depan); berhenti bila ada laga.
  P.follow = async (mapId, way) => {
    await P.go(mapId, { col: way[0][0], row: way[0][1] }); P.wins = 0;
    for (let i = 0; i < way.length - 1;) {
      const d = [way[i + 1][0] - way[i][0], way[i + 1][1] - way[i][1]]; let j = i + 1;
      while (j < way.length - 1 && way[j + 1][0] - way[j][0] === d[0] && way[j + 1][1] - way[j][1] === d[1]) j++;
      j = Math.min(j, i + 4); const t0 = performance.now(), there = () => P.at().join() === way[j].join();
      while (!there() && performance.now() - t0 < 8000 && !P.wins) { if (!Roaming.getRenderStats().player.moving) P.tapCell(way[j][0], way[j][1]); await sleep(16); }
      if (P.wins || !there()) return { ok: false, at: P.at(), want: way[j], wins: P.wins };
      i = j;
    }
    return { ok: true, wins: P.wins };
  };
}

async function partPage() {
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
  const ev = (f, a) => page.evaluate(f, a), ids = Object.keys(FLOORS), list = (id, t) => MAPS[id].objects.filter((o) => typeOf(o) === t);
  let r;

  const passed = (id) => list(id, "BLOCKER").map((o) => o.hideFlag); // penghadang sudah kalah

  console.log("\nH1. Mesin membaca peta");
  r = await ev(async (maps) => {
    const P = __p, out = {};
    for (const id of maps) { P.fresh(["F2_PASS_CLEARED"]); if (id === "md_z1_1") Sistem.devUnlockMiniDungeon("md_z1_1"); await P.go(id); const mons = Roaming.getMapInfo().objects.filter((o) => o.type === "MONSTER"); out[id] = { ok: Roaming.checkReachability(id).ok, danger: Roaming.getState().dangerActive, enc: mons.map((o) => [o.id, Roaming._test.monsterEncounter(o.id).enemies.map((e) => (e.tier || "MOB") + e.level)]) }; }
    return out;
  }, ids.concat("md_z1_1"));
  ids.concat("md_z1_1").forEach((id) => { const f = MAPS[id].floor, x = r[id]; check(id + ": semua sel dan objek terjangkau, tanpa Danger Gauge, level MOB " + f + " / ELITE " + (f + 1), x.ok && x.danger === false && x.enc.length === list(id, "MONSTER").length && x.enc.every((e) => e[1].every((v) => v === "MOB" + f || v === "ELITE" + (f + 1))), x); });

  console.log("\nH2. Jejak cerita dan batu kosong");
  r = await ev(async (all) => {
    const P = __p, out = {};
    for (const [map, insc] of all) { P.fresh(["F2_PASS_CLEARED"]); if (map === "md_z1_1") Sistem.devUnlockMiniDungeon("md_z1_1"); await P.go(map);
      for (const id of insc) { const o = P.find(id), s = P.spot(o), lines = []; await P.go(map, { col: s[0], row: s[1] }); const before = JSON.stringify([Sistem.state.inventory, Sistem.state.world.coins]); Roaming._test.useObject(id); await P.until(() => Roaming.getTalkBalloon());
        while (Roaming.getTalkBalloon() && lines.length < 6) { lines.push(Roaming.getTalkBalloon().text); await P.sleep(300); document.getElementById("talk-layer").click(); await P.sleep(30); }
        out[id] = { text: lines.join("\n"), hold: Roaming.getState().hold, same: before === JSON.stringify([Sistem.state.inventory, Sistem.state.world.coins]) }; } }
    return out;
  }, ids.concat("md_z1_1").map((m) => [m, list(m, "INSCRIPTION").map((o) => o.id)]));
  { const bad = ids.concat("md_z1_1").flatMap((m) => list(m, "INSCRIPTION")).filter((o) => !r[o.id] || r[o.id].text !== o.lockedText || r[o.id].hold || !r[o.id].same).map((o) => [o.id, r[o.id]]); check("Semua " + Object.keys(r).length + " bacaan tampil utuh, kendali kembali, tidak memberi barang", !bad.length && Object.keys(r).length === 15, bad); }
  // Pohon dan gapura: batang dan tajuknya digambar satu kali, sama letaknya dengan prop peta.
  r = await ev(async () => {
    const P = __p, C = CanvasRenderingContext2D.prototype, di = C.drawImage; let log = null; const out = {};
    C.drawImage = function (img, ...a) { const m = log && this.canvas.id === "roaming-canvas" && /props\/(\w+)\.webp/.exec(img.src || ""); if (m) log.push(m[1] + ":" + a[0] + ":" + a[1]); return di.apply(this, arguments); };
    try { for (const p of ["z1_tree_b", "z1_arch"]) {
      AeternaMaps.test_tajuk = { id: "test_tajuk", mapType: "FLOOR", zone: 1, floor: 2, name: "t", w: 12, h: 14, danger: false, legend: "z1", tiles: Array(14).fill("g".repeat(12)), heights: Array(14).fill("0".repeat(12)), stairs: [], npcs: [], props: [{ prop: p, col: 3, row: 5 }], objects: [{ id: "a", type: "INSCRIPTION", col: 7, row: 5, prop: p, lockedText: "x" }], spawns: { default: { col: 5, row: 9, dir: "DOWN" } } };
      await P.go("test_tajuk"); await P.sleep(400); log = []; await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); out[p] = [...new Set(log)].map((x) => x.split(":")).sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1]); log = null; } }
    finally { C.drawImage = di; delete AeternaMaps.test_tajuk; }
    return out;
  });
  check("Prasasti pohon dan gapura digambar utuh (batang + tajuk), sama dengan prop peta", ["z1_tree_b", "z1_arch"].every((p) => { const l = r[p]; return l.length === 4 && [0, 2].every((i) => l[i][0] === (i ? p + "_top" : p) && l[i + 1][0] === l[i][0] && l[i + 1][1] - l[i][1] === 256 && l[i][2] === l[i + 1][2]); }), r);

  console.log("\nH3. Peti jebakan");
  for (const id of ids) for (const t of list(id, "TRAP").filter((o) => o.chestId)) {
    const chest = MAPS[id].objects.find((o) => o.id === t.chestId);
    r = await ev(async ([map, chestId]) => {
      const P = __p, out = {}; P.fresh(["F2_PASS_CLEARED"]); await P.go(map); const o = P.find(chestId), s = P.spot(o); await P.go(map, { col: s[0], row: s[1] });
      out.bark = await P.until(() => { const a = Roaming._test.actors().find((x) => x.id === chestId); return a && a.bark; }, 3000);
      const coins = Sistem.state.world.coins; Roaming._test.useObject(chestId); await P.until(() => P.modalBtn("Batal")); P.modalBtn("Batal").click(); await P.sleep(300); out.cancel = [P.wins, P.find(chestId).opened || false, Roaming.getState().hold];
      Roaming._test.useObject(chestId); await P.until(() => P.modalBtn("Lanjutkan")); P.modalBtn("Lanjutkan").click(); await P.until(() => P.wins); await P.settle(); out.wins = P.wins; out.coins = Sistem.state.world.coins - coins;
      P.toasts.length = 0; await P.go(map); out.again = !!Roaming.getMapInfo().objects.find((x) => x.id === chestId && x.opened); return out;
    }, [id, t.chestId]);
    check(t.id + ": tanda di dekat peti, Batal aman, Lanjutkan = " + t.waves.length + " gelombang lalu peti terbuka", r.bark && J(r.cancel) === "[0,false,false]" && r.wins === t.waves.length && r.coins >= (chest.loot.coins || 0), r);
  }

  console.log("\nH4. Jalan pintas");
  for (const id of ids.filter((k) => MAPS[k].objects.some((o) => typeOf(o) === "DOOR"))) {
    const n = MAPS[id].floor, door = list(id, "DOOR")[0];
    r = await ev(async ([map, n, flags]) => {
      const P = __p, D = "obj_door_f" + n + "_1", S = "obj_switch_f" + n + "_1", out = {}, shut = () => P.find(D).solid; P.fresh(flags); await P.go(map); const m = Roaming.getMapInfo();
      Roaming._test.useObject(D); await P.settle(); out.text = P.toasts.slice(); out.shut = shut();
      const s = P.spot(P.find(S)); await P.go(map, "from_above"); const a = P.at(), toS = Roaming._test.tapPath(s[0], s[1]); out.toSwitch = toS && toS.length; await P.follow(map, [a].concat(toS.map((x) => Array.isArray(x) ? x : [x.c, x.r]))); out.w1 = P.wins;
      Roaming._test.useObject(S); await P.settle(); out.open = !shut(); out.flag = Sistem.hasFlag("F" + n + "_SHORTCUT_OPEN");
      const d = AeternaMaps[map].spawns.default, way = Roaming._test.tapPath(d.col, d.row); out.way = way && way.length; const from = P.at();
      out.walk = way && await P.follow(map, [from].concat(way.map((x) => Array.isArray(x) ? x : [x.c, x.r]))); await P.go(map); out.still = !shut(); return out;
    }, [id, n, passed(id)]);
    check(id + ": pintu tertutup memberi teksnya; tuas membuka; jalan dari tangga ke titik masuk (" + r.way + " langkah) tanpa laga; tetap terbuka", r.shut && r.text.includes(door.lockedText) && r.w1 === 0 && r.open && r.flag && r.way > 0 && r.way <= 45 && r.walk.ok && r.walk.wins === 0 && r.still, r);
  }

  console.log("\nH5. Kawanan: bisa diputari, tetap memicu tempur bila didekati");
  for (const id of ids) {
    r = await ev(async ([map, ways, flags]) => { const P = __p, out = []; for (const w of ways) { P.fresh(flags); out.push(await P.follow(map, w)); } return out; }, [id, plans[id], passed(id)]);
    check(id + ": berjalan memutar sampai tujuan (" + plans[id].map((p) => p.length - 1).join(" + ") + " langkah) tanpa satu pun laga", r.every((t) => t.ok && t.wins === 0), r);
  }
  for (const id of ids.concat("md_z1_1")) {
    const Z = tool(MAPS[id]), spots = list(id, "MONSTER").filter((o) => o.guard).map((m) => { const d = Z.field([m.col, m.row], ["BLOCKER", "DOOR"]); let p = null; d.forEach((l, y) => l.forEach((v, x) => { if (!p && v === (id === "md_z1_1" ? 3 : 4) && !MAPS[id].objects.concat(MAPS[id].npcs).some((o) => o.col === x && o.row === y)) p = [m.id, x, y]; })); return p; });
    r = await ev(async ([map, spots]) => { const P = __p, out = []; P.fresh(["F2_PASS_CLEARED"]); if (map === "md_z1_1") Sistem.devUnlockMiniDungeon("md_z1_1"); for (const [id, c, r] of spots) { UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start({ mapId: map, spawn: { col: c, row: r } }); P.wins = 0; await P.until(() => P.wins, 6000); out.push([id, P.wins]); if (P.wins) await P.settle(); } return out; }, [id, spots]);
    check(id + ": berdiri dekat tiap penjaga jalan berujung tempur", r.length === spots.length && r.length > 0 && r.every((x) => x[1] === 1), r);
  }

  console.log("\nH6. Pos istirahat dan kilauan");
  r = await ev(async (maps) => {
    const P = __p, out = { camp: {}, glint: {} };
    for (const [map, camp, glints] of maps) {
      P.fresh(["F2_PASS_CLEARED"]); await P.go(map);
      if (camp) { const s = P.spot(P.find(camp)); await P.go(map, { col: s[0], row: s[1] }); Sistem.state.world.coins = 9999; Sistem.state.roster.sora.hp = 5; Roaming._test.useObject(camp); await P.until(() => P.modalBtn("Lanjutkan"), 3000); const b = P.modalBtn("Lanjutkan"); if (b) b.click(); await P.sleep(400); out.camp[map] = [Boolean(b), Sistem.state.roster.sora.hp > 5, Sistem.state.world.coins < 9999, Roaming.getState().hold]; await P.settle(); }
      out.glint[map] = []; for (const id of glints) { const g = P.find(id), s = P.spot(g); await P.go(map, { col: s[0], row: s[1] }); P.loot.length = 0; Roaming._test.useObject(id); await P.settle(); out.glint[map].push([id, Sistem.isObjectUsed(map, id), P.loot.length]); }
      await P.go(map); P.loot.length = 0; for (const x of out.glint[map]) { const g = P.find(x[0]), s = g && P.spot(g); if (s) await P.go(map, { col: s[0], row: s[1] }); document.getElementById("btn-roam-act").click(); await P.settle(); } out.glint[map].push(["ulang", P.loot.length === 0, 1]);
    }
    return out;
  }, ids.map((id) => [id, (list(id, "CAMP")[0] || {}).id || null, list(id, "MATERIAL").map((o) => o.id)]));
  Object.keys(r.camp).forEach((id) => check(id + ": pos istirahat memulihkan HP dengan koin, kendali kembali", J(r.camp[id]) === "[true,true,true,false]", r.camp[id]));
  check("Pos istirahat ada di setiap peta yang datanya memuatnya", Object.keys(r.camp).length === ids.filter((id) => list(id, "CAMP").length).length && r.camp.floor_5, r.camp);
  check("Semua kilauan dan bahan diambil sekali dan tidak muncul lagi", ids.every((id) => r.glint[id].length && r.glint[id].every((x) => x[1] === true && x[2] === 1)), r.glint);

  console.log("\nH7. Beban gambar dibanding Lantai 2 (yang lolos uji HP)");
  r = await ev(async (maps) => {
    const P = __p, C = CanvasRenderingContext2D.prototype, di = C.drawImage; let n = 0; const out = {};
    C.drawImage = function () { if (this.canvas.id === "roaming-canvas") n++; return di.apply(this, arguments); };
    try { for (const [map, pts] of maps) { P.fresh(["F2_PASS_CLEARED"]); let max = 0; for (const [c, r] of pts) { UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start({ mapId: map, spawn: { col: c, row: r } }); await P.sleep(350); if (P.screen() !== "ROAMING") { await P.settle(); continue; } const f = Roaming.getRenderStats(); n = 0; await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); max = Math.max(max, f.cellsDrawn + f.propsDrawn + f.entitiesDrawn + (f.topsDrawn || 0)); } out[map] = max; } }
    finally { C.drawImage = di; }
    return out;
  }, [["floor_2", tool(MAPS.floor_2).route("from_below", "obj_vgate_2", GATE).concat(tool(MAPS.floor_2).route("from_village", "obj_stairs_2", GATE)).filter((x, i) => i % 12 === 0)]].concat(ids.map((id) => [id, plans[id].flat().filter((x, i) => i % 12 === 0)])));
  check("Benda yang digambar per layar tidak lebih dari 115% Lantai 2 (" + J(r) + ")", ids.every((id) => r[id] > 0 && r[id] <= r.floor_2 * 1.15), r);
  check("Tidak ada galat atau peringatan di konsol", !errors.length, errors);
  await browser.close(); srv.close();
}
module.exports = { tool, FLOORS, installTools, startServer };

if (require.main === module) (async () => {
  Object.keys(FLOORS).filter((k) => !ONLY || k === ONLY).forEach(partFloor);
  if (!ONLY || ONLY === "md_z1_1") partMd();
  if (!ONLY) partExp();
  if (process.argv[2] !== "data") await partPage();
  const fail = results.filter((r) => !r.ok).length;
  console.log("\nHasil: " + (results.length - fail) + "/" + results.length + " lulus.");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
