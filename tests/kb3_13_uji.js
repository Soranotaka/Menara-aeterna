/* Uji kartu KB-3 + KB-13: penurunan SHIELD.power tiga skill perisai & layar notice pembuka z1_f5_interlude (v3.13-108).
 * Jalankan dari akar repo:  node tests/kb3_13_uji.js
 */
"use strict";
const path = require("path");
const V = require("./bantu_uji_umum.js");

const ROOT = path.resolve(__dirname, "..");
const J = JSON.stringify;
let total = 0, fails = 0;

function check(name, ok, info) {
  total++;
  if (!ok) fails++;
  console.log((ok ? "  LULUS " : "  GAGAL ") + name + (ok || info === undefined ? "" : "  -> " + J(info)));
}

global.window = global;
require(path.join(ROOT, "js/data_master.js"));
require(path.join(ROOT, "js/cerita_arc1.js"));

const SKILLS = window.AeternaData && window.AeternaData.SKILLS;
const ARC1 = window.AeternaStory && window.AeternaStory.arc1;
const TRIGGERS = window.AeternaStory && window.AeternaStory.triggers;

console.log("KB-3 + KB-13 (BUILD " + V.BUILD + ")");
check("BUILD sw.js minimal v3.13-108", V.buildMin(108), { build: V.BUILD });

// Bagian A (KB-3): SHIELD.power tiga skill perisai
const EXPECTED_SHIELDS = [
  ["nata_taunt", 1.0],
  ["kensei_wall", 1.2],
  ["nata_twin", 0.65]
];

EXPECTED_SHIELDS.forEach(([id, wantPower]) => {
  const sk = SKILLS && SKILLS[id];
  const shieldEffects = sk && Array.isArray(sk.effects) ? sk.effects.filter((e) => e.tag === "SHIELD") : [];
  check(
    id + " SHIELD.power === " + wantPower,
    shieldEffects.length === 1 && shieldEffects[0].power === wantPower,
    { got: shieldEffects.map((e) => e.power), want: wantPower }
  );
});

// Pastikan field lain pada tiga skill tidak ikut berubah
check("nata_taunt cd/fpCost/GUARD_COVER tetap",
  SKILLS.nata_taunt.cd === 2 && SKILLS.nata_taunt.fpCost === 2 &&
  SKILLS.nata_taunt.effects.some((e) => e.tag === "GUARD_COVER" && e.mode === "TAUNT" && e.turns === 2),
  SKILLS.nata_taunt);
check("kensei_wall cd/fpCost/GUARD_COVER tetap",
  SKILLS.kensei_wall.cd === 2 && SKILLS.kensei_wall.fpCost === 2 &&
  SKILLS.kensei_wall.effects.some((e) => e.tag === "GUARD_COVER" && e.mode === "TAUNT" && e.turns === 2),
  SKILLS.kensei_wall);
check("nata_twin cd/fpCost/DMG.power tetap",
  SKILLS.nata_twin.cd === 1 && SKILLS.nata_twin.fpCost === 2 &&
  SKILLS.nata_twin.effects.some((e) => e.tag === "DMG" && e.power === 1.35),
  SKILLS.nata_twin);

// Bagian B (KB-13): perintah pertama z1_f5_interlude adalah notice dengan teks persis
const scene = ARC1 && ARC1.z1_f5_interlude;
const first = Array.isArray(scene) ? scene[0] : null;
const wantFirst = { type: "notice", title: "Interlude", text: "Sementara itu, di Firstbell…" };

check("z1_f5_interlude ada dan perintah pertama adalah notice dengan teks persis",
  !!first &&
  first.type === wantFirst.type &&
  first.title === wantFirst.title &&
  first.text === wantFirst.text &&
  Object.keys(first).length === 3,
  { got: first, want: wantFirst }
);

check("z1_f5_interlude perintah kedua tetap bgm town dan total narasi/dialog tetap 22",
  Array.isArray(scene) &&
  scene[1] && scene[1].type === "bgm" && scene[1].track === "town" &&
  scene.filter((c) => c.type === "narasi" || c.type === "dialog").length === 22 &&
  scene.length === 28,
  { second: scene && scene[1], len: scene && scene.length }
);

const trig = Array.isArray(TRIGGERS) && TRIGGERS.find((t) => t.sceneId === "z1_f5_interlude");
check("Pemicu z1_f5_interlude tidak berubah",
  !!trig && trig.arc === "arc1" && trig.event === "OBJECT_USED" &&
  trig.match && trig.match.objectId === "obj_stairs_5" && trig.match.floor === 5 &&
  trig.reqFlag === "SEEN_z1_f5_aftermath",
  trig
);

console.log("\nRingkasan: " + (total - fails) + "/" + total + " lulus.");
if (fails > 0) process.exit(1);
