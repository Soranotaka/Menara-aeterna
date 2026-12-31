/* Ukur PE-9a-2: perkiraan pertemuan acak di jalur wajib Lantai 1-5 dan md_z1_1, serta level Sora saat tiba di bos L5.
 * Hanya mengukur dan mencetak (tidak ada lulus/gagal). Jalankan dari akar repo:  node tests/pe9a2_ukur.js [ulangan]
 *
 * Cara hitung: jalur terpendek di peta asli (BFS aturan langkah mesin), lalu simulasi Danger Gauge per langkah:
 * 48 (mendatar) atau 38 (tegak) x laju peta, mulai lagi dari 0 sesudah tiap laga, masa tenang 1,6 dtk di awal peta dan
 * 2,4 dtk sesudah laga. Angka EXP dari data_master.js. Danger Gauge dihapus di AR-4: bobot, laju,
 * dan aturannya disimpan di berkas ini. Semua laga dianggap menang tanpa kabur.
 * Laga di penghadang belum ada naskahnya: dianggap 3 MOB (120 EXP) masing-masing.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");
global.window = global;
require(path.join(ROOT, "js/data_master.js"));
require(path.join(ROOT, "js/peta_z1.js"));
const D = global.AeternaData, MAPS = global.AeternaMaps, RUNS = Number(process.argv[2]) || 4000;

const src = fs.readFileSync(path.join(ROOT, "js/roaming.js"), "utf8");
const num = (re) => { const m = re.exec(src); if (!m) throw new Error("tidak ketemu di roaming.js: " + re); return m.slice(1).map(Number); };
const [STEP] = num(/const STEP_TIME = ([\d.]+)/);
// Aturan Danger Gauge terakhir sebelum dihapus (AR-4): jarak per langkah, laju per jenis peta, bobot komposisi.
const TW = 48, TH = 38, RATE_L5 = 0.032, RATE_FLOOR = 0.041, RATE_MD = 0.055;
const ENCOUNTER_WEIGHTS = [{ weight: 0.45, composition: ["MOB", "MOB"] }, { weight: 0.35, composition: ["MOB", "MOB", "MOB_ALT"] }, { weight: 0.2, composition: ["ELITE", "MOB"] }];
const EXP = {}; ["MOB", "ELITE", "MINI_BOSS"].forEach((t) => { EXP[t] = D.ENEMY_CLASS_MULTS[t].expPerZone; });
const compExp = (c) => c.reduce((a, x) => a + (x === "ELITE" ? EXP.ELITE : EXP.MOB), 0);

function grid(m) {
  const L = MAPS.LEGEND[m.legend || "z1"], open = m.tiles.map((l) => l.split("").map((x) => L[x].walk));
  m.props.forEach((p) => { if (p.solid === false) return; const f = p.foot || { w: 1, h: 1 }; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (open[p.row + y]) open[p.row + y][p.col + x] = false; });
  m.objects.concat(m.npcs).forEach((o) => { if (!["TRAP", "BLOCKER", "BOSS", "DOOR"].includes(o.type) && !/^npc_player/.test(o.id)) open[o.row][o.col] = false; });
  if (m.mapType !== "DUNGEON_L5") m.objects.forEach((o) => { if (o.type === "TRAP") open[o.row][o.col] = false; }); // dihindari
  return open;
}
// Jalur dari sel ke sebelah objek (atau ke selnya bila bisa diinjak): daftar jarak gerak per langkah.
function route(m, open, from, goal) {
  const st = new Set(m.stairs.map((s) => s.col + "|" + s.row)), key = (c, r) => r * m.w + c, prev = new Map([[key(...from), null]]), q = [from];
  const walkGoal = open[goal[1]][goal[0]], h = (c, r) => +m.heights[r][c];
  for (let i = 0; i < q.length; i++) {
    const [c, r] = q[i];
    if (walkGoal ? c === goal[0] && r === goal[1] : Math.abs(c - goal[0]) + Math.abs(r - goal[1]) === 1 && h(c, r) === h(...goal)) {
      const cells = []; for (let k = key(c, r); k !== null; k = prev.get(k)) cells.unshift([k % m.w, Math.floor(k / m.w)]);
      return { end: [c, r], steps: cells.slice(1).map((x, j) => (x[1] !== cells[j][1] ? TH : TW)) };
    }
    for (const [x, y] of [[c, r - 1], [c, r + 1], [c - 1, r], [c + 1, r]]) {
      if (!open[y] || !open[y][x] || prev.has(key(x, y))) continue;
      const a = h(c, r), b = h(x, y);
      if (a !== b && !(y === r - 1 && b === a + 1 && st.has(c + "|" + r)) && !(y === r + 1 && a === b + 1 && st.has(x + "|" + y))) continue;
      prev.set(key(x, y), key(c, r)); q.push([x, y]);
    }
  }
  throw new Error("tidak tercapai " + m.id + " " + goal);
}
const at = (m, n) => { const o = m.spawns[n] || m.objects.find((x) => x.id === n); return [o.col, o.row]; };
// legs = [[titik awal, tujuan...], ...]; awal baru = masuk peta lagi (Danger Gauge dari 0).
function plan(id, legs) {
  const m = MAPS[id], open = grid(m);
  return { id, m, legs: legs.map((leg) => { let p = at(m, leg[0]), steps = []; leg.slice(1).forEach((g) => { const r = route(m, open, p, at(m, g)); steps = steps.concat(r.steps); p = r.end; }); return steps; }) };
}
// Jalur samping: semua peti dan material di peta, tujuan terdekat dulu, lalu ke tujuan akhir.
function tour(id, from, last) {
  const m = MAPS[id], open = grid(m), rest = m.objects.filter((o) => ["CHEST", "MATERIAL"].includes(o.kind)).map((o) => o.id); let p = at(m, from); const leg = [from];
  while (rest.length) { const best = rest.map((g) => [g, route(m, open, p, at(m, g))]).sort((a, b) => a[1].steps.length - b[1].steps.length)[0]; leg.push(best[0]); p = best[1].end; rest.splice(rest.indexOf(best[0]), 1); }
  return leg.concat(last);
}
// stray = pengali panjang jalur (1,3 = 30% langkah berputar, diulang dari awal jalur).
function simulate(p, stray) {
  const rate = p.m.mapType === "FLOOR" ? RATE_FLOOR : p.m.mapType === "DUNGEON_L5" ? RATE_L5 : RATE_MD;
  let w = ENCOUNTER_WEIGHTS; if (p.id === "floor_1") w = w.filter((x) => !x.composition.includes("ELITE"));
  const tot = w.reduce((a, x) => a + x.weight, 0); let n = 0, exp = 0;
  if (p.m.danger) p.legs.forEach((steps) => {
    let danger = 0, grace = 1.6;
    const n0 = steps.length, all = steps.concat(steps.slice(0, Math.round(n0 * ((stray || 1) - 1))));
    all.forEach((d) => {
      grace = Math.max(0, grace - STEP); if (grace > 0) return; danger += d * rate; if (danger < 100) return;
      n++; danger = 0; grace = 2.4; let r = Math.random() * tot, c = w[w.length - 1]; for (const x of w) { r -= x.weight; if (r < 0) { c = x; break; } } exp += compExp(c.composition);
    });
  });
  // Kawanan di peta (MONSTER): jalur wajib melawan yang guard saja, penjelajah semuanya.
  (p.packs || []).forEach((o) => { n++; exp += compExp(o.enemies.map((e) => e.tier || "MOB")); });
  return { n, exp };
}
const packs = (p, all) => Object.assign(p, { packs: p.m.objects.filter((o) => (o.type || o.kind) === "MONSTER" && (all || o.guard)) });
const levelOf = (exp) => { let lv = 1; while (exp >= 200 * lv) { exp -= 200 * lv; lv++; } return lv + exp / (200 * lv); };

const WAJIB = [
  plan("floor_1", [["from_town", "obj_block_f1", "obj_stairs_1"]]),
  packs(plan("floor_2", [["from_below", "obj_vgate_2"], ["from_village", "obj_block_f2", "obj_vgate_2"], ["from_village", "obj_stairs_2"]])), // kembali melapor ke Sesepuh
  plan("floor_3", [["from_below", "obj_vgate_3"], ["from_village", "obj_block_f3", "obj_stairs_3"]]),
  plan("floor_4", [["from_below", "obj_vgate_4"], ["from_village", "obj_block_f4", "obj_stairs_4"]]),
  plan("floor_5", [["from_below", "obj_dgate_5"]])
];
const MD = [plan("floor_3", [["from_village", "obj_mdgate_1"], ["from_dungeon", "obj_vgate_3"]]), plan("md_z1_1", [["default", "obj_mboss_md1", "obj_portal_md1"]])];
const SEMUA = [
  plan("floor_1", [tour("floor_1", "from_town", ["obj_block_f1", "obj_stairs_1"])]),
  packs(plan("floor_2", [["from_below", "obj_vgate_2"], tour("floor_2", "from_village", ["obj_block_f2", "obj_vgate_2"]), ["from_village", "obj_stairs_2"]]), true),
  plan("floor_3", [["from_below", "obj_vgate_3"], tour("floor_3", "from_village", ["obj_block_f3", "obj_stairs_3"])]),
  plan("floor_4", [["from_below", "obj_vgate_4"], tour("floor_4", "from_village", ["obj_block_f4", "obj_stairs_4"])]),
  plan("floor_5", [tour("floor_5", "from_below", ["obj_dgate_5"])])
];
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const pct = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];
function table(title, plans) {
  console.log(title);
  plans.forEach((p) => { const r = Array.from({ length: RUNS }, () => simulate(p)); console.log("  " + p.id.padEnd(9) + String(p.legs.reduce((a, l) => a + l.length, 0)).padStart(5) + " langkah | pertemuan " + mean(r.map((x) => x.n)).toFixed(1) + " | EXP acak " + Math.round(mean(r.map((x) => x.exp)))); });
}
console.log("Langkah " + STEP + " dtk; laju lantai " + RATE_FLOOR + ", mini dungeon " + RATE_MD + "; EXP MOB/ELITE/MINI_BOSS " + [EXP.MOB, EXP.ELITE, EXP.MINI_BOSS].join("/"));
table("Jalur wajib (penghadang, desa, lalu tangga):", WAJIB);
table("Tambahan mini dungeon (pulang pergi dari desa Lantai 3):", MD);
table("Semua peti dan material (tanpa menginjak jebakan):", SEMUA);

// EXP tetap: 4 penghadang (perkiraan 3 MOB), quest MAIN sampai Lantai 5, Trap Zone dan mini bos dungeon_l5.
const q = D.QUEST_CATALOG, questExp = ["mq_z1_reach_f2_village", "mq_z1_f2_village_pulse", "mq_z1_f2_visit_elder", "mq_z1_f2_clear_pass"].reduce((a, id) => a + ((q[id] && q[id].rewards.exp) || 0), 0);
const waveExp = MAPS.dungeon_l5.objects.filter((o) => o.kind === "TRAP").reduce((a, o) => a + o.waves.reduce((x, wv) => x + compExp(wv.map((e) => e.tier || "MOB")), 0), 0);
const board = ["brd_z1_hunt", "brd_z1_herb"].reduce((a, id) => a + ((q[id] && q[id].rewards.exp) || 0), 0), block = 4 * 3 * EXP.MOB, d5 = waveExp + EXP.MINI_BOSS;
console.log("EXP tetap: penghadang ~" + block + ", quest utama " + questExp + ", dungeon_l5 sebelum bos " + d5 + " (Trap Zone " + waveExp + " + mini bos " + EXP.MINI_BOSS + "); papan quest " + board);
function levels(title, plans, stray, extra) {
  const lv = Array.from({ length: RUNS }, () => { let e = block + questExp + d5 + (extra || 0); plans.forEach((p) => { e += simulate(p, stray).exp; }); return levelOf(e); });
  console.log("  " + title.padEnd(66) + " Lv " + mean(lv).toFixed(1) + " (P10-P90 " + pct(lv, 0.1).toFixed(1) + "-" + pct(lv, 0.9).toFixed(1) + ")");
}
console.log("Level Sora saat tiba di bos L5 (patokan pemain kasual 6, +-1):");
levels("Langsung lewat jalur wajib", WAJIB, 1);
levels("Kasual: jalur wajib + 30% langkah berputar", WAJIB, 1.3);
levels("Kasual + mini dungeon (mini bos menang)", WAJIB.concat(MD), 1.3, EXP.MINI_BOSS);
levels("Penjelajah: semua peti dan material + mini dungeon + dua papan quest", SEMUA.concat(MD), 1, EXP.MINI_BOSS + board);
