/* Uji otomatis KARTU CONTOH LANTAI 2: floor_2 64x64 dengan monster di peta, jalan pintas, kilauan, jejak cerita, dan
 * INSCRIPTION yang membaca lockedText. Bagian 1-6 memeriksa data (aturan langkah sama dengan mesin); bagian 7-9 di halaman.
 * Jalankan dari akar repo:  node tests/lantai2_uji.js   (Playwright + Chromium)
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".mp3": "audio/mpeg" };
const J = JSON.stringify;
global.window = global;
require(path.join(ROOT, "js/data_master.js"));
require(path.join(ROOT, "js/peta_z1.js"));
const M = global.AeternaMaps.floor_2, LEGEND = global.AeternaMaps.LEGEND.z1, CLASS = global.AeternaData.ENEMY_CLASS_MULTS;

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

// ---------------------------------------------------------------------------- Alat peta (aturan langkah mesin)
const typeOf = (o) => o.type || o.kind;
const ALL = M.objects.concat(M.npcs.map((n) => Object.assign({ type: "NPC" }, n)));
const obj = (id) => ALL.find((o) => o.id === id);
const spawn = (n) => [M.spawns[n].col, M.spawns[n].row];
const key = (c, r) => c + "|" + r;
const STEPS = [[0, -1], [0, 1], [-1, 0], [1, 0]];
const propCells = new Set([].concat(...M.props.filter((p) => p.solid !== false).map((p) => {
  const f = p.foot || { w: 1, h: 1 }, l = []; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) l.push(key(p.col + x, p.row + y)); return l;
})));
const stairSet = new Set(M.stairs.map((s) => key(s.col, s.row)));
const H = (c, r) => +M.heights[r][c];
const land = (c, r) => c >= 0 && r >= 0 && c < M.w && r < M.h && LEGEND[M.tiles[r][c]].walk;
// gone = jenis atau ID objek yang dianggap hilang; ban(c, r) = sel ditutup.
function field(from, gone, ban) {
  const solid = new Set(ALL.filter((o) => !["TRAP", "MONSTER"].includes(typeOf(o)) && !(gone || []).some((g) => g === typeOf(o) || g === o.id)).map((o) => key(o.col, o.row)));
  const d = Array.from({ length: M.h }, () => Array(M.w).fill(-1)), q = [from]; d[from[1]][from[0]] = 0;
  for (let i = 0; i < q.length; i++) {
    const [c, r] = q[i];
    for (const [dx, dy] of STEPS) {
      const x = c + dx, y = r + dy;
      if (!land(x, y) || d[y][x] >= 0 || propCells.has(key(x, y)) || solid.has(key(x, y)) || (ban && ban(x, y))) continue;
      const a = H(c, r), b = H(x, y);
      if (a !== b && !(dy === -1 && b === a + 1 && stairSet.has(key(c, r))) && !(dy === 1 && a === b + 1 && stairSet.has(key(x, y)))) continue;
      d[y][x] = d[r][c] + 1; q.push([x, y]);
    }
  }
  return d;
}
// Sel di sebelah objek (setingkat) yang tercapai: [c, r, langkah], terdekat; null = tidak tercapai.
function beside(d, o) {
  return STEPS.map(([x, y]) => [o.col + x, o.row + y]).filter(([c, r]) => land(c, r) && d[r][c] >= 0 && H(c, r) === H(o.col, o.row))
    .map(([c, r]) => [c, r, d[r][c]]).sort((a, b) => a[2] - b[2])[0] || null;
}
const steps = (from, to, gone, ban) => { const b = beside(field(spawn(from), gone, ban), obj(to)); return b ? b[2] : -1; };
// Semua sel yang dilewati salah satu jalur terpendek.
function onRoute(from, to, gone) {
  const a = field(spawn(from), gone), g = beside(a, obj(to)), b = field([g[0], g[1]], gone), out = [];
  for (let r = 0; r < M.h; r++) for (let c = 0; c < M.w; c++) if (a[r][c] >= 0 && b[r][c] >= 0 && a[r][c] + b[r][c] === g[2]) out.push([c, r, a[r][c]]);
  return out;
}
const dist = (a, b) => Math.hypot(a.col - b.col, a.row - b.row);
const close = (m, n) => (c, r) => Math.hypot(c - m.col, r - m.row) <= n;
const GATE = ["BLOCKER"]; // jalan utama dihitung dengan penghadang sudah kalah dan pintu pintas TERTUTUP
const TRIPS = [["from_below", "obj_vgate_2"], ["from_village", "obj_stairs_2"]];

const items = (...a) => a.map(([id, qty]) => ({ id, qty }));
const PLAIN = ["wolf", "raider", "slime"].map((x) => "mon_z1_" + x);
const monsters = M.objects.filter((o) => typeOf(o) === "MONSTER"), guards = monsters.filter((o) => o.guard), free = monsters.filter((o) => !o.guard);
const shape = (o) => {
  const e = o.enemies, n = new Set(e.map((x) => x.speciesId)).size, elite = e.filter((x) => x.tier === "ELITE").length;
  if (elite) return e.length === 2 && elite === 1 ? "H" : "?";
  return e.length === 2 && n === 1 ? "L" : e.length === 3 && n === 2 ? "M" : "?";
};
const expOf = (list) => list.reduce((a, o) => a + o.enemies.reduce((b, e) => b + CLASS[e.tier || "MOB"].expPerZone, 0), 0);

function partData() {
  console.log("1. Ukuran dan keterjangkauan");
  check("BUILD v3.13-64, versi save tetap 3.12", fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").includes('const BUILD = "v3.13-64";') && /3\.12/.test(fs.readFileSync(path.join(ROOT, "js/sistem.js"), "utf8")));
  check("64 x 64, semua baris lengkap, danger false", M.w === 64 && M.h === 64 && M.tiles.length === 64 && M.heights.length === 64 && M.tiles.concat(M.heights).every((l) => l.length === 64) && M.danger === false);
  check("Nama, arena, bgm, backdrop, light tetap", J([M.name, M.arenaId, M.bgm, M.backdrop, M.light]) === J(["Lantai 2 · Bukit Gersang", "z1_forest", "explore", { sky: "z1_sky", far: "z1_far", fg: ["z1_fg_branch_l", "z1_fg_branch_r", "z1_fg_grass"] }, "DAY"]));
  const all = field(spawn("default"), ["BLOCKER", "DOOR"]), closed = field(spawn("default"), GATE); let open = 0, lost = [], lostClosed = [];
  const solid = new Set(ALL.filter((o) => !["TRAP", "MONSTER", "BLOCKER", "DOOR"].includes(typeOf(o))).map((o) => key(o.col, o.row)));
  for (let r = 0; r < 64; r++) for (let c = 0; c < 64; c++) if (land(c, r) && !propCells.has(key(c, r)) && !solid.has(key(c, r))) { open++; if (all[r][c] < 0) lost.push([c, r]); if (closed[r][c] < 0 && !(c === obj("obj_door_f2_1").col && r === obj("obj_door_f2_1").row)) lostClosed.push([c, r]); }
  check("Semua sel terhubung ke default, juga saat pintu pintas tertutup", !lost.length && !lostClosed.length, [lost, lostClosed]);
  check("40-50% peta bisa diinjak (" + (open / 40.96).toFixed(1) + "%)", open / 4096 >= 0.4 && open / 4096 <= 0.5);
  check("Tangga masuk di selatan, tangga naik di utara", obj("obj_down_2").row > 40 && obj("obj_stairs_2").row < 16);
  // Tiap dataran tinggi (gugus sel setingkat) punya tangga; tangga sah.
  const seen = new Set(), flat = []; const levels = new Set();
  for (let r = 0; r < 64; r++) for (let c = 0; c < 64; c++) {
    if (!land(c, r) || propCells.has(key(c, r)) || seen.has(key(c, r))) continue; const h = H(c, r), q = [[c, r]]; seen.add(key(c, r)); levels.add(h); let stair = false;
    for (let i = 0; i < q.length; i++) { const [a, b] = q[i]; if (stairSet.has(key(a, b + 1))) stair = true; STEPS.forEach(([x, y]) => { const n = [a + x, b + y]; if (land(...n) && !propCells.has(key(...n)) && H(...n) === h && !seen.has(key(...n))) { seen.add(key(...n)); q.push(n); } }); }
    if (h > 0 && !stair) flat.push([c, r, q.length]);
  }
  check("Minimal 2 tingkat; tiap dataran tinggi punya tangga; semua tangga sah", levels.size >= 2 && !flat.length && M.stairs.every((s) => land(s.col, s.row) && land(s.col, s.row - 1) && H(s.col, s.row - 1) === H(s.col, s.row) + 1), [[...levels], flat]);

  console.log("2. Dua perjalanan dan jalan pintas");
  const len = TRIPS.map(([a, b]) => steps(a, b, GATE));
  check("Perjalanan 1 (titik masuk -> desa) " + len[0] + " langkah, minimal 100", len[0] >= 100);
  check("Perjalanan 2 (desa -> tangga) " + len[1] + " langkah, minimal 100", len[1] >= 100);
  // Area luas: kotak 12 x 6 atau lebih tanpa dinding panjang; dihitung dari lebar bentang sel jalan (hiasan diabaikan).
  const span = (c, r) => { let a = c, b = c; while (land(a - 1, r)) a--; while (land(b + 1, r)) b++; return b - a + 1; };
  const wide = TRIPS.map(([a, b]) => { const rt = onRoute(a, b, GATE).sort((x, y) => x[2] - y[2]), by = []; rt.forEach(([c, r, d]) => { by[d] = Math.max(by[d] || 0, span(c, r)); }); let n = 0, run = 0; by.forEach((w) => { if (w >= 12) { if (++run === 5) n++; } else run = 0; }); return n; });
  check("Tiap perjalanan melewati sedikitnya dua ruas area luas (lebar >= 12 sel)", wide.every((n) => n >= 2), wide);
  const door = obj("obj_door_f2_1"), sw = obj("obj_switch_f2_1");
  check("Pintu dan tuas: flag dan teks", typeOf(door) === "DOOR" && door.openFlag === "F2_SHORTCUT_OPEN" && door.lockedText === "Jalan ini terpalang dari sisi seberang. Ada tuas pengait dekat tangga naik." && typeOf(sw) === "SWITCH" && sw.setFlag === "F2_SHORTCUT_OPEN");
  const cut = ["default", "from_below"].map((s) => [steps(s, "obj_stairs_2", ["DOOR"]), steps(s, "obj_stairs_2", GATE), steps(s, "obj_stairs_2", [])]);
  check("Pintas terbuka: titik masuk -> tangga " + cut.map((x) => x[0]).join(" / ") + " langkah, maksimal 40; tertutup: hanya jalan panjang, dan putus selama penghadang ada", cut.every((x) => x[0] > 0 && x[0] <= 40 && x[1] >= 200 && x[2] === -1), cut);
  check("Tuas di sisi tangga: dekat tangga naik, tidak tercapai sebelum penghadang kalah", steps("from_above", "obj_switch_f2_1", []) >= 0 && steps("from_above", "obj_switch_f2_1", []) <= 8 && steps("default", "obj_switch_f2_1", []) === -1 && steps("default", "obj_switch_f2_1", GATE) > 0);
  const lane = onRoute("from_below", "obj_stairs_2", ["DOOR"]);
  check("Pintas tanpa monster: tiap kawanan lebih dari 8 sel dari lorong", monsters.every((m) => lane.every(([c, r]) => Math.hypot(c - m.col, r - m.row) > 8)));
  const must = ["obj_down_2", "obj_vgate_2", "obj_stairs_2", "obj_switch_f2_1", "obj_chest_f2_1", "obj_chest_f2_2", "obj_chest_f2_3"];
  check("Pintu tertutup: semua tempat tetap tercapai", must.every((id) => steps("default", id, GATE) >= 0));

  console.log("3. Isi lama, peti, kilauan");
  const block = obj("obj_block_f2");
  check("Penghadang dekat desa dan menutup satu-satunya jalan ke tangga; desa tidak tertutup", steps("from_village", "obj_block_f2", []) <= 12 && steps("from_village", "obj_block_f2", []) > 0 && steps("from_village", "obj_stairs_2", []) === -1 && steps("from_below", "obj_vgate_2", []) === len[0] && block.hideFlag === "F2_PASS_CLEARED");
  const trap = obj("obj_trap_f2_1"), noTrap = (c, r) => c === trap.col && r === trap.row;
  const around = field(spawn("default"), ["BLOCKER", "DOOR"], noTrap); let stuck = 0; all.forEach((l, r) => l.forEach((v, c) => { if (v >= 0 && around[r][c] < 0 && !noTrap(c, r)) stuck++; }));
  check("Jebakan di jalur samping, semua sel lain punya jalan memutar", stuck === 0 && TRIPS.every(([a, b]) => !onRoute(a, b, GATE).some(([c, r]) => Math.hypot(c - trap.col, r - trap.row) < 3)), stuck);
  const chests = M.objects.filter((o) => typeOf(o) === "CHEST");
  const LOOT = { obj_chest_f2_1: { coins: 65, items: items(["antidote", 1]) }, obj_chest_f2_2: { gear: ["off_z1_c_shield"] }, obj_chest_f2_3: { coins: 40, items: items(["potion", 1]) } };
  check("Tiga peti dengan isi sesuai kartu", chests.length === 3 && Object.keys(LOOT).every((id) => J(obj(id).loot) === J(LOOT[id])));
  const routes = TRIPS.map(([a, b]) => onRoute(a, b, GATE)), main = [].concat(...routes), toMain = (o) => Math.min(...main.map(([c, r]) => Math.hypot(c - o.col, r - o.row)));
  const branch = chests.map((o) => { const b = beside(field(spawn("default"), GATE), o), d = field([b[0], b[1]], GATE); return Math.min(...main.map(([c, r]) => d[r][c]).filter((x) => x >= 0)); });
  check("Semua peti di cabang (minimal 8 langkah dari jalur utama)", branch.every((x) => x >= 8), branch);
  check("Perisai dijaga kawanan ELITE dan paling jauh dari titik masuk", free.some((m) => shape(m) === "H" && dist(m, obj("obj_chest_f2_2")) <= 4) && chests.every((o) => o.id === "obj_chest_f2_2" || steps("default", o.id, GATE) < steps("default", "obj_chest_f2_2", GATE)), chests.map((o) => [o.id, steps("default", o.id, GATE)]));
  const glints = M.objects.filter((o) => typeOf(o) === "MATERIAL");
  const GL = { obj_glint_f2_1: { coins: 20 }, obj_glint_f2_2: { items: items(["potion", 1]) }, obj_glint_f2_3: { items: items(["antidote", 1]) } };
  check("Enam kilauan: tiga material lama, tiga ber-loot", glints.length === 6 && [1, 2, 3].every((n) => obj("obj_mat_f2_" + n).materialId === "mat_z1_u" && obj("obj_mat_f2_" + n).qty === 1) && Object.keys(GL).every((id) => J(obj(id).loot) === J(GL[id])));
  check("Semua kilauan di jalur utama (paling jauh 2 sel)", glints.every((o) => toMain(o) <= 2), glints.map((o) => [o.id, toMain(o)]));
  // Persimpangan = sel jalur utama tempat cabang berpisah, dan kilauan berikutnya sesudahnya.
  const FORKS = [["titik masuk (pintas / barat)", 28, 46, "obj_mat_f2_1", 0], ["dataran barat laut", 12, 13, "obj_glint_f2_1", 0], ["lajur samping berjebakan", 7, 27, "obj_mat_f2_2", 0], ["sudut barat daya", 11, 52, "obj_glint_f2_2", 0], ["sarang lendir / peti tenggara", 49, 55, "obj_glint_f2_3", 1], ["dataran timur laut", 50, 15, "obj_mat_f2_3", 1]];
  const forkBad = FORKS.filter(([, c, r, id, trip]) => {
    const near = routes[trip].filter(([x, y]) => Math.abs(x - c) + Math.abs(y - r) <= 2), o = obj(id), next = routes[trip].filter(([x, y]) => Math.hypot(x - o.col, y - o.row) <= 2);
    return !near.length || Math.abs(o.col - c) > 5 || Math.abs(o.row - r) > 8 || !(Math.max(...next.map((x) => x[2])) > Math.min(...near.map((x) => x[2])));
  });
  check("Dari enam persimpangan jalur utama kilauan berikutnya ada di layar (<= 5 sel samping, <= 8 atas/bawah) dan di depan", !forkBad.length && new Set(FORKS.map((f) => f[3])).size === 6, forkBad);

  console.log("4. Monster");
  check("Sepuluh kawanan, ID 1-10, tanpa level, hanya tiga spesies", J(monsters.map((o) => o.id).sort()) === J(Array.from({ length: 10 }, (_, i) => "obj_mon_f2_" + (i + 1)).sort()) && monsters.every((o) => o.enemies.every((e) => PLAIN.includes(e.speciesId) && e.level === undefined)));
  check("Wajib: 1 L dan 1 M per perjalanan; bebas: L L M M H H", guards.length === 4 && J(free.map(shape).sort()) === J(["H", "H", "L", "L", "M", "M"]), monsters.map((o) => [o.id, shape(o)]));
  const cutBy = (m) => TRIPS.map(([a, b]) => steps(a, b, GATE, close(m, 2)) === -1);
  const g = guards.map((m) => [m.id, shape(m), cutBy(m)]);
  check("Leher jalan: menutup jarak 2 dari tiap monster wajib memutus tepat satu perjalanan, L dan M di masing-masing", [0, 1].every((t) => J(g.filter((x) => x[2][t] && !x[2][1 - t]).map((x) => x[1]).sort()) === '["L","M"]'), g);
  check("Menutup jarak 2 dari monster bebas tidak memutus apa pun", free.every((m) => !cutBy(m).some(Boolean)));
  // Bebas benar-benar bisa dihindari: mondar-mandir 3 + mengejar 4 langkah; jalur utama tidak bertambah panjang.
  const reach7 = free.map((m) => field([m.col, m.row], ["BLOCKER", "DOOR"]));
  const calm = TRIPS.map(([a, b]) => steps(a, b, GATE, (c, r) => reach7.some((d) => d[r][c] >= 0 && d[r][c] <= 7)));
  check("Jalur utama sama panjang tanpa masuk jangkauan monster bebas (7 langkah)", J(calm) === J(len), calm);
  check("Semua jalur terpendek (termasuk pilihan mode ketuk) minimal 8 langkah dari monster bebas", reach7.every((d) => main.every(([c, r]) => d[r][c] < 0 || d[r][c] >= 8)), reach7.map((d) => Math.min(...main.map(([c, r]) => d[r][c]).filter((x) => x >= 0))));
  const neck = guards.map((m) => { let a = m.col, b = m.col; while (land(a - 1, m.row)) a--; while (land(b + 1, m.row)) b++; return b - a + 1; });
  check("Monster wajib berdiri di leher selebar 3-4 sel", neck.every((n) => n >= 3 && n <= 4), neck);
  const safe = Object.values(M.spawns).concat(["obj_down_2", "obj_vgate_2", "obj_stairs_2"].map(obj));
  check("Minimal 6 sel dari titik muncul, gerbang, dan tangga lantai", monsters.every((m) => safe.every((s) => dist(m, s) >= 6)));
  // Tali 8 langkah: seluruh daerah gerak monster wajib tidak menyentuh tangga tingkat.
  check("Monster wajib tidak bisa dihindari lewat tangga tingkat: tak ada tangga dalam 8 langkah, dan leher tetap satu-satunya jalan", guards.every((m) => { const d = field([m.col, m.row], ["BLOCKER", "DOOR"]); return M.stairs.every((s) => [d[s.row][s.col], d[s.row - 1][s.col]].every((x) => x < 0 || x > 8)); }));
  const bad = new Set([...stairSet, ...M.stairs.map((s) => key(s.col, s.row - 1)), ...propCells, ...ALL.filter((o) => typeOf(o) !== "MONSTER").map((o) => key(o.col, o.row))]);
  check("Monster berdiri di sel yang sah", monsters.every((m) => land(m.col, m.row) && !bad.has(key(m.col, m.row))));
  const slimes = free.filter((m) => m.enemies.some((e) => /slime/.test(e.speciesId)));
  check("Lendir di kawanan bebas minimal 3, sebagian bersarang (dua kawanan <= 6 sel)", slimes.reduce((a, m) => a + m.enemies.filter((e) => /slime/.test(e.speciesId)).length, 0) >= 3 && slimes.some((a) => slimes.some((b) => a !== b && dist(a, b) <= 6)));

  console.log("5. Orang dan jejak cerita");
  const NPC = [
    ["npc_guard_f2_1", "npc_guard", 2, "Debu bukit ini bikin mata perih.", ["Serigala Padang sering bersembunyi di balik semak kering. Awasi semak yang bergerak.", "Jika tanah di depanmu tampak basah dan licin, besar kemungkinan ada Lendir Embun melintas."]],
    ["npc_villager_f2_1", "npc_villager", 2, "Ranting kering makin sulit dicari.", ["Aku cuma mengumpulkan ranting kering untuk perapian desa, jadi tidak berani jauh dari jalan utama.", "Batu di lereng bukit ini mudah lepas kalau diinjak terburu-buru. Jaga pijakanmu di tanah berdebu."]],
    ["npc_player_f2_3", "npc_player", 0, "Tebing batu ini lumayan buat berteduh.", ["Jalur berbatu di lantai ini jauh lebih curam daripada padang bawah. Kakiku sampai pegal.", "Aku istirahat sebentar di balik tebing ini sampai kakiku enteng lagi."]],
    ["npc_player_f2_4", "npc_player", 0, "Celah bukit di utara sempit sekali.", ["Penjarah Padang di lantai ini licik, ayunan mereka sering ditahan dulu lalu melempar asap.", "Lebih aman membaca gerak mereka baik-baik daripada maju tergesa di jalan sempit seperti itu."]]
  ];
  check("Empat orang: sosok, langkah, dan teks persis", M.npcs.length === 4 && NPC.every(([id, ch, roam, bark, talk]) => { const n = obj(id); return n && n.charId === ch && (n.roam || 0) === roam && J([].concat(n.bark)) === J([bark]) && J(n.talk) === J(talk); }));
  check("Orang di area luas (lebar >= 12), tidak menutup jalan di tempat mana pun mereka berdiri", M.npcs.every((n) => span(n.col, n.row) >= 12 && TRIPS.every(([a, b], i) => steps(a, b, GATE, close(n, n.roam || 0)) > 0)), M.npcs.map((n) => [n.id, span(n.col, n.row)]));
  const INSC = [
    ["obj_insc_f2_1", "z1_fence", "Pagar kayu tua yang pudar oleh debu bukit berdiri miring di tepi jalan.\nJalur utara menyempit di celah batu. Waspadai Penjarah Padang dan bom asap."],
    ["obj_insc_f2_2", "z1_crate", "Kotak kayu kosong dan sisa kayu bakar dingin tertinggal di ujung jalan ini.\nJejak cakar Serigala Padang di tanah berdebu tampak mengarah balik ke semak."],
    ["obj_insc_f2_3", "z1_rock_s", "Batu penanda jalur ini tertutup jejak lendir kehijauan yang mulai mengering.\nAroma tajam Lendir Embun masih samar tercium di antara semak kering sekitar."]
  ];
  check("Tiga jejak cerita: prop dan teks persis", M.objects.filter((o) => typeOf(o) === "INSCRIPTION").length === 3 && INSC.every(([id, prop, text]) => obj(id).prop === prop && obj(id).lockedText === text));
  check("Jejak: pagar di tepi jalur utara, kotak di ujung cabang serigala, batu di sarang lendir", toMain(obj("obj_insc_f2_1")) <= 3 && toMain(obj("obj_insc_f2_2")) > 5 && free.some((m) => /wolf/.test(m.enemies[0].speciesId) && dist(m, obj("obj_insc_f2_2")) <= 5) && slimes.some((m) => dist(m, obj("obj_insc_f2_3")) <= 5));

  // Semua peta: sel prasasti ber-prop tidak ditempati prop atau objek lain (tidak ada benda ganda).
  const twin = [];
  Object.keys(global.AeternaMaps).filter((k) => k !== "LEGEND").forEach((k) => {
    const m = global.AeternaMaps[k], ents = (m.objects || []).concat(m.npcs || []);
    ents.filter((o) => typeOf(o) === "INSCRIPTION").forEach((o) => {
      const onProp = (m.props || []).some((p) => { const f = p.foot || { w: 1, h: 1 }; return o.col >= p.col && o.col < p.col + f.w && o.row >= p.row && o.row < p.row + f.h; });
      if (onProp || ents.some((q) => q !== o && q.col === o.col && q.row === o.row)) twin.push(k + "." + o.id);
      if (o.prop && !fs.existsSync(path.join(ROOT, "assets/props", o.prop + ".webp"))) twin.push(o.prop);
    });
  });
  check("Sel prasasti tidak ditempati benda lain, dan gambar prop-nya ada", !twin.length, twin);

  console.log("6. Hitungan untuk laporan");
  const story = CLASS.MOB.expPerZone * 3;
  console.log("    lurus: 4 kawanan + penghadang = 5 laga, EXP " + (expOf(guards) + story) + " (kawanan " + expOf(guards) + " + penghadang " + story + ")");
  console.log("    dibersihkan: 10 kawanan + penghadang = 11 laga, EXP " + (expOf(monsters) + story) + " (kawanan " + expOf(monsters) + " + penghadang " + story + ")");
}

// ---------------------------------------------------------------------------- Alat di halaman (sama dengan fix3_uji)
function installTools() {
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const P = window.__p = { scenes: [], toasts: [], boxes: [], notices: [], events: [], sleep };
  const arc = window.AeternaStory.arc1;
  window.AeternaStory.arc1 = new Proxy(arc, { get(t, k) { if (typeof k === "string" && t[k] && P.scenes[P.scenes.length - 1] !== k) P.scenes.push(k); return t[k]; } });
  const trigger = Cerita.trigger;
  Cerita.trigger = function (e, done) { P.events.push(Object.assign({}, e)); return trigger.apply(this, arguments); };
  const toast = UI.toast;
  UI.toast = (m, t) => { P.toasts.push(String(m)); toast(m, t); };
  const notice = UI.questNotice;
  UI.questNotice = (kind, id) => { P.notices.push({ kind, id, playing: Cerita.isPlaying(), screen: UI.getScreen() }); notice(kind, id); };
  new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => {
    if (n.id === "quest-box") P.boxes.push({ kind: n.dataset.kind, id: n.dataset.quest, playing: Cerita.isPlaying(), screen: UI.getScreen(), text: n.textContent });
  }))).observe(document.getElementById("app"), { childList: true });
  // Catat teks yang digambar di kanvas peta (label "Desa Singgah").
  P.drawn = new Set();
  const fill = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t) { if (this.canvas.id === "roaming-canvas") P.drawn.add(String(t)); return fill.apply(this, arguments); };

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
  const used = (id, from) => P.events.slice(from).some((e) => (e.type === "OBJECT_USED" && e.objectId === id) || (e.type === "TALK_NPC" && e.npcId === id));
  P.walk = async (id, opts) => {
    await P.settle(opts);
    const from = P.events.length, map = Roaming.getState().mapId;
    for (let i = 0; i < 25; i++) {
      const o = P.find(id);
      if (!o) throw new Error("tidak ada " + id + " di " + map);
      P.tapCell(o.c, o.r);
      const r = await P.settle(opts);
      if (r !== "map" || used(id, from) || Roaming.getState().mapId !== map) return r;
    }
    throw new Error("tidak sampai ke " + id + " di " + map + " " + JSON.stringify({ pos: Roaming.getPosition(), obj: P.find(id), screen: P.screen(), engine: info().engine, cam: Roaming.getState().camera }));
  };
  P.hunt = async (done) => {
    for (let i = 0; i < 200; i++) {
      await P.settle();
      if (done()) return i;
      const m = info(), p = Roaming.getPosition();
      const free = (c, r) => m.walkable[r] && m.walkable[r][c] === "." && !m.objects.some((o) => o.c === c && o.r === r) && m.heights[r][c] === m.heights[p.row][p.col];
      const cells = [];
      for (let d = 4; d >= 1 && !cells.length; d--) [[d, 0], [-d, 0], [0, d], [0, -d]].forEach(([x, y]) => { if (free(p.col + x, p.row + y)) cells.push([p.col + x, p.row + y]); });
      const t = cells[i % cells.length];
      P.tapCell(t[0], t[1]);
    }
    throw new Error("syarat buruan tidak tercapai");
  };
  P.go = async (cfg) => { UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start(cfg); return P.settle(); };
  const rect = (el) => { if (!el || el.hidden || !el.offsetParent && el.id !== "quest-box") return null; const r = el.getBoundingClientRect(); return r.width && r.height ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
  P.rect = (sel) => rect(document.querySelector(sel));
  // Elemen yang bertumpuk dengan sel (selektor) lain.
  P.overlaps = (sel, others) => {
    const a = P.rect(sel);
    return others.filter((s) => { const b = P.rect(s); return a && b && a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5; });
  };
  P.inView = (sel) => { const a = P.rect(sel); return !!a && a.l >= 0 && a.t >= 0 && a.r <= innerWidth + 0.5 && a.b <= innerHeight + 0.5; };
  // Tekan arah, ketuk peta, dan tombol aksi: posisi dan Danger Gauge tidak boleh berubah.
  P.frozen = async () => {
    const snap = () => J2([Roaming.getPosition(), Roaming.getState().danger]);
    const J2 = JSON.stringify, before = snap(), p = Roaming.getPosition(), events = P.events.length;
    for (const code of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]) {
      window.dispatchEvent(new KeyboardEvent("keydown", { code }));
      await sleep(180);
      window.dispatchEvent(new KeyboardEvent("keyup", { code }));
    }
    P.tapCell(Math.max(0, p.col - 3), p.row);
    document.getElementById("btn-roam-act").click();
    await sleep(500);
    return { same: snap() === before && P.events.length === events, before, after: snap() };
  };
  P.marks = () => Roaming.getMinimapMarks();
}

// ---------------------------------------------------------------------------- Halaman
async function partPage() {
  const srv = await startServer(), browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/Service Worker/.test(m.text())) errors.push(m.text()); });
  await page.goto("http://127.0.0.1:" + srv.address().port + "/");
  await page.waitForFunction(() => window.Sistem && window.Roaming && window.UI && window.Cerita && window.Tempur && window.AeternaStory);
  await page.waitForTimeout(300);
  await page.evaluate(installTools);
  await page.evaluate(() => {
    __p.go = async (cfg) => { UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start(cfg); await __p.settle(); };
    __p.fresh = (flags) => { Tempur.stop(); Sistem.newGame("STANDARD"); Sistem.state.roster.sora.lv = 30; (flags || []).forEach((f) => Sistem.setFlag(f, true)); __p.events.length = 0; __p.scenes.length = 0; __p.toasts.length = 0; };
    __p.wins = 0; const start = Tempur.start; Tempur.start = function () { if (Roaming.getState().mapId === "floor_2") __p.wins++; return start.apply(this, arguments); };
  });
  const ev = (f, a) => page.evaluate(f, a);

  console.log("7. Mesin membaca peta");
  let r = await ev(async () => {
    const P = __p; P.fresh(["SEEN_z1_f2_dusk_arrival"]); await P.go({ mapId: "floor_2" });
    const out = { reach: Roaming.checkReachability("floor_2"), danger: Roaming.getState().dangerActive, mons: Roaming._test.actors().filter((a) => a.type === "MONSTER").length };
    out.enc = ["obj_mon_f2_1", "obj_mon_f2_9"].map((id) => { const e = Roaming._test.monsterEncounter(id); return e.enemies.map((x) => x.speciesId + ":" + x.level + ":" + (x.tier || "")); });
    return out;
  });
  check("Keterjangkauan menurut mesin, tanpa Danger Gauge, sepuluh kawanan", r.reach.ok && r.danger === false && r.mons === 10, r);
  check("Level dari mesin: MOB 2, ELITE 3", J(r.enc[0].map((x) => x.split(":")[1])) === '["2","2"]' && /:3:ELITE$/.test(r.enc[1][0]) && r.enc[1][1].split(":")[1] === "2", r.enc);

  console.log("8. Jejak cerita dan jalan pintas");
  r = await ev(async () => {
    const P = __p, out = { lines: {} };
    const read = async (id) => {
      const lines = []; Roaming._test.useObject(id); for (let i = 0; i < 100 && !Roaming.getTalkBalloon(); i++) await P.sleep(20);
      while (Roaming.getTalkBalloon() && lines.length < 6) { const b = Roaming.getTalkBalloon(); lines.push(b.text); await P.sleep(300); document.getElementById("talk-layer").click(); await P.sleep(30); }
      out.hold = Roaming.getState().hold; return lines;
    };
    for (const n of [1, 2, 3]) out.lines[n] = await read("obj_insc_f2_" + n);
    // Data lama: talk / fallbackText tetap jalan; baris kosong di lockedText dilewati.
    const g = "g".repeat(12); AeternaMaps.test_insc = { id: "test_insc", mapType: "FLOOR", zone: 1, floor: 2, name: "t", w: 12, h: 12, danger: false, legend: "z1", tiles: Array(12).fill(g), heights: Array(12).fill("0".repeat(12)), stairs: [], props: [], npcs: [], spawns: { default: { col: 1, row: 1, dir: "DOWN" } },
      objects: [{ id: "a", type: "INSCRIPTION", col: 3, row: 3, talk: ["Satu.", "Dua."] }, { id: "b", type: "INSCRIPTION", col: 5, row: 3, fallbackText: "Lama." }, { id: "c", type: "INSCRIPTION", col: 7, row: 3 }, { id: "d", type: "INSCRIPTION", col: 9, row: 3, lockedText: "A\n\nB\n", talk: ["bukan ini"] }] };
    await P.go({ mapId: "test_insc" }); out.old = [await read("a"), await read("b"), await read("c"), await read("d")]; delete AeternaMaps.test_insc;
    return out;
  });
  check("INSCRIPTION: lockedText di balon, satu ketukan per baris, kendali kembali", [1, 2, 3].every((n) => J(r.lines[n]) === J(obj("obj_insc_f2_" + n).lockedText.split("\n"))) && r.hold === false, r);
  check("Data lama (talk, fallbackText, kosong) tetap jalan; lockedText didahulukan", J(r.old) === J([["Satu.", "Dua."], ["Lama."], ["Tulisan di prasasti sudah pudar."], ["A", "B"]]), r.old);
  // Gambar prasasti: sama dengan prop peta (ukuran, pijakan); tanpa prop atau berkas rusak = kotak lama.
  await page.route("**/z1_uji_rusak.webp", (route) => route.fulfill({ status: 200, contentType: "image/webp", body: "rusak" }));
  r = await ev(async () => {
    const P = __p, C = CanvasRenderingContext2D.prototype, di = C.drawImage, fr = C.fillRect; let log = null;
    C.drawImage = function (img, ...a) { const m = log && this.canvas.id === "roaming-canvas" && /props\/(\w+)\.webp/.exec(img.src || ""); if (m) log.push([m[1], a.length, img.naturalWidth, img.naturalHeight, a[0], a[1]]); return di.apply(this, arguments); };
    C.fillRect = function (x, y, w, h) { if (log && this.fillStyle === "#94a3b8" && w === 32 && h === 36) log.push(["kotak", x, y]); return fr.apply(this, arguments); };
    const insc = (id, col, prop) => Object.assign({ id, type: "INSCRIPTION", col, row: 4, lockedText: "x" }, prop ? { prop } : {}), out = {};
    const frame = async (props, objects) => {
      AeternaMaps.test_gambar = { id: "test_gambar", mapType: "FLOOR", zone: 1, floor: 2, name: "t", w: 12, h: 14, danger: false, legend: "z1", tiles: Array(14).fill("g".repeat(12)), heights: Array(14).fill("0".repeat(12)), stairs: [], npcs: [], props, objects, spawns: { default: { col: 5, row: 8, dir: "DOWN" } } };
      await P.go({ mapId: "test_gambar" }); await P.sleep(300); log = []; await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      const seen = [...new Set(log.map((x) => JSON.stringify(x)))].map((x) => JSON.parse(x)); log = null; return seen;
    };
    try {
      for (const p of ["z1_fence", "z1_crate", "z1_rock_s"]) out[p] = await frame([{ prop: p, col: 3, row: 4 }], [insc("a", 5, p)]);
      out.box = await frame([], [insc("a", 5), insc("b", 7, "z1_uji_rusak")]);
    } finally { C.drawImage = di; C.fillRect = fr; delete AeternaMaps.test_gambar; }
    return out;
  });
  const pair = (l) => l.length === 2 && J(l[0].slice(0, 4)) === J(l[1].slice(0, 4)) && Math.abs(l[0][4] - l[1][4]) === 128 && l[0][5] === l[1][5];
  check("Prasasti ber-prop digambar satu kali, ukuran dan pijakan sama dengan prop peta, tanpa kotak", ["z1_fence", "z1_crate", "z1_rock_s"].every((p) => pair(r[p])), r);
  check("Tanpa prop atau gambar rusak: tetap kotak lama", r.box.length === 2 && r.box.every((x) => x[0] === "kotak") && r.box[1][1] - r.box[0][1] === 128, r.box);
  r = await ev(async () => {
    const P = __p, out = {}; P.fresh(["SEEN_z1_f2_dusk_arrival", "F2_PASS_CLEARED"]); await P.go({ mapId: "floor_2" });
    const door = () => P.find("obj_door_f2_1").solid; P.toasts.length = 0; Roaming._test.useObject("obj_door_f2_1"); await P.settle(); out.text = P.toasts.slice(); out.shut = door();
    // Dari tangga: tarik tuas, lalu berjalan (ketuk peta) sampai tangga turun tanpa satu pun laga.
    await P.go({ mapId: "floor_2", spawn: "from_above" }); await P.walk("obj_switch_f2_1"); out.open = !door(); out.flag = Sistem.hasFlag("F2_SHORTCUT_OPEN");
    P.wins = 0; const way = Roaming._test.tapPath(Roaming.getMapInfo().spawns.default.c, Roaming.getMapInfo().spawns.default.r); out.way = way && way.length;
    await P.walk("obj_down_2", { ms: 60000 }); out.map = Roaming.getState().mapId; out.fights = P.wins;
    await P.go({ mapId: "floor_2" }); out.still = !door();
    return out;
  });
  check("Pintu tertutup menampilkan lockedText", r.shut && r.text.includes(obj("obj_door_f2_1").lockedText), r);
  check("Tuas membuka pintu; jalan dari tangga ke titik masuk tanpa laga; tetap terbuka sesudah peta dimuat lagi", r.open && r.flag && r.way > 0 && r.way <= 45 && r.map === "floor_1" && r.fights === 0 && r.still, r);

  console.log("9. Penjaga leher jalan tidak bisa dilewati begitu saja");
  // Lari lurus lewat mode ketuk dari tiap lajur leher, dari selatan dan utara, sampai ke seberang.
  r = await ev(async (list) => {
    const P = __p, miss = []; let n = 0; P.fresh(["SEEN_z1_f2_dusk_arrival", "F2_PASS_CLEARED"]);
    for (const [id, col, row] of list) for (const side of [1, -1]) for (const dx of [-1, 0, 1]) {
      UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start({ mapId: "floor_2", spawn: { col: col + dx, row: row + side * 5 } });
      const m = Roaming.getMapInfo(), at = Roaming.getPosition(); if (at.col !== col + dx || at.row !== row + side * 5) continue; // lajur ini berbatu
      n++; P.wins = 0; await P.sleep(60); P.tapCell(col, row - side * 4);
      const t0 = performance.now(); while (!P.wins && performance.now() - t0 < 4000) await P.sleep(20);
      if (!P.wins) miss.push([id, side, dx, Roaming.getPosition().row]); else await P.settle();
    }
    return { n, miss };
  }, guards.map((m) => [m.id, m.col, m.row]));
  check("Lari lurus melewati tiap penjaga dari dua arah dan semua lajur selalu berujung tempur (" + r.n + " percobaan)", r.n >= 18 && !r.miss.length, r);

  console.log("10. Alur cerita Lantai 2");
  r = await ev(async () => {
    const P = __p, out = {}; P.fresh(["SEEN_z1_f1_plains_adapt", "SEEN_z1_f1_plains_rescue", "SEEN_z1_f2_dusk_arrival"]); Sistem.setLocation({ floor: 2, zone: 1 });
    await P.go({ mapId: "floor_2" }); P.wins = 0; await P.walk("obj_vgate_2", { ms: 90000 }); await P.settle(); out.village = Roaming.getState().mapId; out.trip1 = P.wins;
    Sistem.setFlag("SEEN_z1_f2_day2_players", true); Sistem.setFlag("SEEN_z1_f2_day2_elder", true);
    await P.walk("obj_vexit_2"); await P.settle(); out.before = P.find("obj_block_f2").visible;
    P.toasts.length = 0; Roaming._test.useObject("obj_stairs_2"); await P.settle(); out.locked = P.toasts.slice();
    await P.walk("obj_block_f2"); await P.settle(); out.scenes = P.scenes.filter((s) => /pass/.test(s)); out.flag = Sistem.hasFlag("F2_PASS_CLEARED"); out.after = P.find("obj_block_f2").visible;
    P.wins = 0; await P.walk("obj_stairs_2", { ms: 90000 }); await P.settle(); out.trip2 = P.wins; out.map = Roaming.getState().mapId;
    return out;
  });
  check("Berjalan (ketuk peta) dari titik masuk ke desa: tepat 2 laga wajib", r.village === "village_2" && r.trip1 === 2, r);
  check("Tangga terkunci dengan teksnya; penghadang memutar adegan, F2_PASS_CLEARED, lalu hilang", r.before && r.locked.includes(obj("obj_stairs_2").lockedText) && r.scenes.includes("z1_f2_clear_pass") && r.flag && !r.after, r);
  check("Berjalan dari desa ke tangga: tepat 2 laga wajib, sampai Lantai 3", r.map === "floor_3" && r.trip2 === 2, r);
  check("Tanpa galat atau peringatan konsol", !errors.length, errors.slice(0, 5));
  await browser.close();
  srv.close();
}

(async () => {
  partData();
  await partPage();
  const fail = results.filter((r) => !r.ok).length;
  console.log("\nHasil: " + (results.length - fail) + "/" + results.length + " lulus.");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
