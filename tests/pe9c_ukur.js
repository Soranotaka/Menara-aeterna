/* Ukur PE-9c bagian G: perkiraan level Sora saat tiba di bos Dungeon L5. PE-9b: juga saat tiba di obj_block_f9 dan di
 * bos Labirin Lantai 10. Hanya menghitung dan mencetak.
 * Jalankan dari akar repo:  node tests/pe9c_ukur.js
 *
 * Tidak ada lagi pertemuan acak di Lantai 1-5 dan md_z1_1, jadi hitungannya pasti (tanpa undian). Semua laga dianggap
 * menang tanpa kabur, tiap kawanan dilawan sekali, dan Sora selalu di regu inti (EXP penuh). Kenaikan level: 200 x level.
 */
"use strict";
const path = require("path"), fs = require("fs");
const ROOT = path.resolve(__dirname, "..");
global.window = global;
require(path.join(ROOT, "js/data_master.js"));
require(path.join(ROOT, "js/peta_z1.js"));
const D = global.AeternaData, MAPS = global.AeternaMaps, X = (t) => D.ENEMY_CLASS_MULTS[t || "MOB"].expPerZone, Q = D.QUEST_CATALOG;
const sum = (a) => a.reduce((x, y) => x + y, 0), foes = (l) => sum(l.map((e) => X(e.tier)));
const type = (o) => o.type || o.kind, mons = (id) => MAPS[id].objects.filter((o) => type(o) === "MONSTER"), pack = (o) => foes(o.enemies);
const waves = (o) => sum(o.waves.map(foes)), trap = (id, i) => waves(MAPS[id].objects.find((o) => o.id === i));
const FLOORS = [1, 2, 3, 4, 5].map((f) => "floor_" + f);

// Laga naskah sampai Lantai 4 (penghadang termasuk): dihitung dari cerita_arc1.js.
const src = fs.readFileSync(path.join(ROOT, "js/cerita_arc1.js"), "utf8"), story = [];
src.split(/\n  "(?=z1_)/).forEach((s) => { const id = /^z1_f([1-4])_/.exec(s); if (id && /type: "battle"/.test(s) && !/bossId/.test(s)) story.push([s.slice(0, s.indexOf('"')), (s.match(/speciesId:/g) || []).length * X("MOB")]); });
const main = sum(["mq_z1_reach_f2_village", "mq_z1_f2_village_pulse", "mq_z1_f2_visit_elder", "mq_z1_f2_clear_pass", "mq_z1_f3_clear_north", "mq_z1_f4_clear_gate"].map((i) => Q[i].rewards.exp));
const dungeon = sum(MAPS.dungeon_l5.objects.filter((o) => type(o) === "TRAP").map(waves)) + X("MINI_BOSS");
const base = sum(story.map((s) => s[1])) + main + dungeon;
const guards = sum(FLOORS.map((id) => sum(mons(id).filter((o) => o.guard).map(pack)))), hunts = 2 * pack(mons("floor_1").find((o) => o.guard));
// Papan yang bisa diambil sebelum bos L5 (kota minFloor <= 5, desa Lantai 2-4).
const boards = Object.values(Q).filter((q) => q.type === "BOARD" && (q.board === "town_z1" ? (q.minFloor || 1) <= 5 : /^village_[234]$/.test(q.board)));
const board = sum(boards.map((q) => q.rewards.exp)), md = sum(mons("md_z1_1").filter((o) => o.guard).map(pack)) + X("MINI_BOSS");
// Kawanan cabang secukupnya untuk target quest desa (papan kota terpenuhi oleh laga di jalan).
const need = (id, qid) => { const s = Q[qid].objective.speciesId, n = (o) => o.enemies.filter((e) => e.speciesId === s).length; let left = Q[qid].target, exp = 0; const used = []; mons(id).filter((o) => !o.guard && n(o)).sort((a, b) => n(b) - n(a) || pack(a) - pack(b)).forEach((o) => { if (left > 0) { left -= n(o); exp += pack(o); used.push(o.id); } }); return [exp, used, left]; };
const village = [["floor_2", "sq_z1_f2_slime"], ["floor_3", "sq_z1_f3_sentinel"], ["floor_4", "sq_z1_f4_wolf"]].map((x) => need(...x));
const all = sum(FLOORS.map((id) => sum(mons(id).map(pack)))), mdAll = sum(mons("md_z1_1").map(pack)) + X("MINI_BOSS") + trap("md_z1_1", "obj_trap_md1_1");
const chests = trap("floor_3", "obj_trap_f3_1") + trap("floor_4", "obj_trap_f4_1") + trap("floor_5", "obj_trap_f5_1");
const level = (e) => { let lv = 1; while (e >= 200 * lv) { e -= 200 * lv; lv++; } return (lv + e / (200 * lv)).toFixed(1).replace(".", ","); };

console.log("EXP per musuh: MOB " + X() + ", ELITE " + X("ELITE") + ", MINI_BOSS " + X("MINI_BOSS"));
console.log("Laga naskah " + sum(story.map((s) => s[1])) + " (" + story.map((s) => s[0].replace("z1_", "") + " " + s[1]).join(", ") + ")");
console.log("Quest utama " + main + "; Dungeon L5 sebelum bos " + dungeon + "; kawanan pinggir jalan " + guards + "; semua kawanan Lantai 1-5 " + all);
console.log("Papan quest " + board + " (" + boards.map((q) => q.id + " " + q.rewards.exp).join(", ") + ")");
console.log("Kawanan cabang untuk quest desa: " + village.map((v) => v[1].join("+") + " " + v[0] + (v[2] > 0 ? " (kurang " + v[2] + ")" : "")).join(", ") + "; mini dungeon " + md + " (lengkap " + mdAll + "); peti jebakan " + chests);
const show = (name, exp, ref) => console.log("  " + name.padEnd(64) + String(exp).padStart(5) + " EXP  Lv " + level(exp) + "  (acuan " + ref + ")");
console.log("Level Sora saat tiba di bos L5:");
show("Pemutar semua kawanan (hanya 2 kawanan L1 yang wajib quest)", base + hunts, "sekitar 5");
show("Kasual: quest utama + kawanan pinggir jalan", base + guards, "6,3");
show("Menengah: kasual + side quest + mini dungeon", base + guards + board + md + sum(village.map((v) => v[0])), "7,8");
show("Penuntas: semua kawanan, quest, mini dungeon, peti jebakan", base + all + board + mdAll + chests, "8,9");

// ---------------------------------------------------------------- PE-9b: Lantai 6-9 dan Labirin Lantai 10
// Naskah Arc 2 belum ada. Yang dihitung hanya laga yang sudah tertulis di kartu PE-9b dan data: bos L5, jebakan obj_trap_f6,
// Kepala Penjarah di obj_block_f7 (tanpa anak buah, belum ditentukan), obj_block_f9 (kepala + 2 penjarah), dan Penjaga
// Gerbang Labirin. Duel Lantai 8 tidak dihitung EXP-nya (hanya hadiah questnya).
const UP = [6, 7, 8, 9].map((f) => "floor_" + f), LAB = "labyrinth_l10", exp = (i) => (Q[i] && Q[i].rewards && Q[i].rewards.exp) || 0;
const quest2 = ["mq_z1_dungeon_l5", "mq_z1_f6_rescue", "mq_z1_f7_clear_pass", "mq_z1_f8_duel", "mq_z1_f9_crisis"].map((i) => [i, exp(i)]);
const block9 = X("MINI_BOSS") + 2 * X(), fights = [["eboss_l5", X("EXTRA_BOSS")], ["obj_trap_f6", trap("floor_6", "obj_trap_f6")], ["obj_block_f7", X("MINI_BOSS")]];
const road = (l) => sum(l.map((id) => sum(mons(id).filter((o) => o.guard).map(pack)))), every = (l) => sum(l.map((id) => sum(mons(id).map(pack))));
const before9 = sum(fights.map((x) => x[1])) + sum(quest2.slice(0, 4).map((x) => x[1])), lab = road([LAB]) + X("MINI_BOSS"), to10 = block9 + quest2[4][1] + lab;
const board2 = Object.values(Q).filter((q) => q.type === "BOARD" && (/^village_[6-9]$/.test(q.board) || (q.board === "town_z1" && (q.minFloor || 1) > 5 && (q.minFloor || 1) <= 10)));
const village2 = [["floor_6", "sq_z1_f6_raider"], ["floor_7", "sq_z1_f7_sentinel"], ["floor_8", "sq_z1_f8_slime"]].map((x) => need(...x));
const md2 = road(["md_z1_2"]) + X("MINI_BOSS"), md2All = every(["md_z1_2"]) + X("MINI_BOSS") + trap("md_z1_2", "obj_trap_md2_1");
const chests2 = sum(UP.map((id) => sum(MAPS[id].objects.filter((o) => type(o) === "TRAP" && o.chestId).map(waves)))), labAll = every([LAB]) - road([LAB]) + trap(LAB, "obj_trap_l10_1") + trap(LAB, "obj_trap_l10_2");
const extra2 = sum(board2.map((q) => q.rewards.exp)) + md2 + sum(village2.map((v) => v[0])), full2 = sum(board2.map((q) => q.rewards.exp)) + md2All + chests2;
const five = { round: base + hunts, casual: base + guards, mid: base + guards + board + md + sum(village.map((v) => v[0])), all: base + all + board + mdAll + chests };

console.log("\nLantai 6-10. Quest utama " + quest2.map((x) => x.join(" ")).join(", ") + "; laga wajib " + fights.map((x) => x.join(" ")).join(", ") + ", obj_block_f9 " + block9 + ", Labirin sebelum bos " + lab);
console.log("Kawanan pinggir jalan Lantai 6-9 " + road(UP) + ", semua kawanan " + every(UP) + "; papan " + board2.map((q) => q.id + " " + q.rewards.exp).join(", ") + "; kawanan cabang untuk quest " + village2.map((v) => v[1].join("+") + " " + v[0] + (v[2] > 0 ? " (kurang " + v[2] + ")" : "")).join(", ") + "; md_z1_2 " + md2 + " (lengkap " + md2All + "); peti jebakan " + chests2 + "; cabang Labirin " + labAll);
const rows = [["Pemutar semua kawanan", five.round, 0, 0, "sekitar 8"], ["Kasual: quest utama + kawanan pinggir jalan", five.casual, road(UP), 0, "10"], ["Menengah: kasual + side quest + kedua mini dungeon", five.mid, road(UP) + extra2, 0, "11"], ["Penuntas: semua kawanan, quest, mini dungeon, jebakan", five.all, every(UP) + full2, labAll, "12"]];
console.log("Level Sora saat tiba di obj_block_f9:"); rows.forEach((r) => show(r[0], r[1] + before9 + r[2], "-"));
console.log("Level Sora saat tiba di bos L10:"); rows.forEach((r) => show(r[0], r[1] + before9 + r[2] + to10 + r[3], r[4]));
