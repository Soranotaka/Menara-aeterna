/* Uji otomatis KB-8: kawanan ber-ELITE di Lantai 3-9 minimal 15 langkah dari peti jebakan.
 * Hanya data (tanpa halaman). Jalankan dari akar repo: node tests/kb8_uji.js
 */
"use strict";

const { tool } = require("./pe9c_uji.js");

const MAPS = global.AeternaMaps;
const typeOf = (o) => o.type || o.kind;
const J = JSON.stringify;

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}

// 1. Jarak minimal 15 langkah dari setiap TRAP ber-chestId ke setiap MONSTER ber-ELITE di floor_3..floor_9
const FLOORS_TRAP = ["floor_3", "floor_4", "floor_5", "floor_6", "floor_7", "floor_8", "floor_9"];
for (const mapId of FLOORS_TRAP) {
  const M = MAPS[mapId];
  const Z = tool(M);
  const traps = M.objects.filter((o) => typeOf(o) === "TRAP" && o.chestId);
  const elites = M.objects.filter((o) => typeOf(o) === "MONSTER" && o.enemies.some((e) => e.tier === "ELITE"));
  const bad = [];
  for (const trap of traps) {
    const distField = Z.field([trap.col, trap.row], ["BLOCKER", "BOSS", "DOOR"]);
    for (const mon of elites) {
      const d = distField[mon.row][mon.col];
      if (d !== -1 && d < 15) bad.push([trap.id, mon.id, d]);
    }
  }
  check(
    `${mapId}: semua kawanan ELITE (${elites.length}) berjarak >= 15 langkah dari peti jebakan (${traps.length})`,
    traps.length > 0 && elites.length > 0 && bad.length === 0,
    bad
  );
}

// 2. Lima belas objek di tabel berada di posisi baru dan isi enemies-nya tidak berubah
const EXPECTED = [
  ["floor_3", "obj_mon_f3_8", 28, 51, [{ speciesId: "mon_z1_sentinel", tier: "ELITE" }, { speciesId: "mon_z1_sentinel" }]],
  ["floor_3", "obj_mon_f3_9", 34, 48, [{ speciesId: "mon_z1_sentinel" }, { speciesId: "mon_z1_sentinel" }, { speciesId: "mon_z1_slime" }]],
  ["floor_4", "obj_mon_f4_7", 68, 29, [{ speciesId: "mon_z1_sentinel", tier: "ELITE" }, { speciesId: "mon_z1_sentinel" }]],
  ["floor_4", "obj_mon_f4_8", 46, 29, [{ speciesId: "mon_z1_raider" }, { speciesId: "mon_z1_raider" }, { speciesId: "mon_z1_slime" }]],
  ["floor_5", "obj_mon_f5_5", 8, 23, [{ speciesId: "mon_z1_sentinel", tier: "ELITE" }, { speciesId: "mon_z1_raider" }]],
  ["floor_6", "obj_mon_f6_7", 16, 15, [{ speciesId: "mon_z1_raider", tier: "ELITE" }, { speciesId: "mon_z1_raider" }]],
  ["floor_6", "obj_mon_f6_5", 45, 59, [{ speciesId: "mon_z1_raider" }, { speciesId: "mon_z1_raider" }, { speciesId: "mon_z1_wolf" }]],
  ["floor_6", "obj_mon_f6_8", 88, 19, [{ speciesId: "mon_z1_sentinel", tier: "ELITE" }, { speciesId: "mon_z1_sentinel" }]],
  ["floor_6", "obj_mon_f6_10", 50, 54, [{ speciesId: "mon_z1_sentinel" }, { speciesId: "mon_z1_sentinel" }, { speciesId: "mon_z1_slime" }]],
  ["floor_7", "obj_mon_f7_7", 80, 8, [{ speciesId: "mon_z1_sentinel", tier: "ELITE" }, { speciesId: "mon_z1_sentinel" }]],
  ["floor_7", "obj_mon_f7_10", 54, 35, [{ speciesId: "mon_z1_slime" }, { speciesId: "mon_z1_slime" }, { speciesId: "mon_z1_wolf" }]],
  ["floor_8", "obj_mon_f8_7", 40, 41, [{ speciesId: "mon_z1_slime", tier: "ELITE" }, { speciesId: "mon_z1_slime" }]],
  ["floor_8", "obj_mon_f8_5", 37, 29, [{ speciesId: "mon_z1_slime" }, { speciesId: "mon_z1_slime" }, { speciesId: "mon_z1_raider" }]],
  ["floor_8", "obj_mon_f8_8", 66, 7, [{ speciesId: "mon_z1_raider", tier: "ELITE" }, { speciesId: "mon_z1_wolf" }]],
  ["floor_8", "obj_mon_f8_9", 30, 29, [{ speciesId: "mon_z1_sentinel" }, { speciesId: "mon_z1_sentinel" }]],
];

for (const [mapId, id, col, row, enemies] of EXPECTED) {
  const M = MAPS[mapId];
  const obj = M.objects.find((o) => o.id === id);
  check(
    `${mapId} ${id}: di (${col}, ${row}) dengan isi enemies tetap`,
    obj && typeOf(obj) === "MONSTER" && obj.col === col && obj.row === row && J(obj.enemies) === J(enemies),
    obj && [obj.col, obj.row, obj.enemies]
  );
}

// 3. Di tiap peta floor_3..floor_8: jumlah kawanan tetap dan ID tidak ganda
const MONSTER_COUNTS = {
  floor_3: 10,
  floor_4: 10,
  floor_5: 5,
  floor_6: 10,
  floor_7: 10,
  floor_8: 10,
};

for (const [mapId, expectedCount] of Object.entries(MONSTER_COUNTS)) {
  const M = MAPS[mapId];
  const mons = M.objects.filter((o) => typeOf(o) === "MONSTER");
  const allIds = M.objects.concat(M.npcs || []).map((o) => o.id);
  const dup = allIds.filter((id, i) => allIds.indexOf(id) !== i);
  check(
    `${mapId}: jumlah kawanan = ${expectedCount} dan ID tidak ganda`,
    mons.length === expectedCount && dup.length === 0,
    { count: mons.length, dup }
  );
}

const fail = results.filter((r) => !r.ok).length;
console.log(`\nHasil: ${results.length - fail}/${results.length} lulus.`);
process.exit(fail ? 1 : 0);
