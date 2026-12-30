/* Ukur Perbaikan 1A: perputaran koin Zona 1 sekali jalan (P0 v3.13, D149). Hanya menghitung dan mencetak.
 *   node tests/perbaikan1a_ukur.js [ulangan = 3000]     OV='{"ENEMY_CLASS_MULTS.ELITE.relicDropPct":50}' mencoba angka lain di memori
 *
 * Sasaran: pemain menengah memegang paling banyak 1/3 dari semua koin yang pernah didapat saat Zona 1 tamat.
 * Jalan pemain menengah = tests/pe9c_ukur.js: laga naskah, quest utama, kawanan pinggir jalan, semua papan (sekali), kedua mini
 * dungeon, kawanan untuk quest desa, Dungeon L5, Labirin. Peti tanpa jebakan dan semua benda di tanah diambil; peti berjebakan
 * dilewati (sama dengan pe9c). Semua laga menang. Undian: material, relik, penilaian.
 * Belanja (tidak ada barang yang dijual): ANGGAPAN di bawah, lalu gear sampai profil patokan menengah tests/pe10a_ukur.js:
 *   sebelum bos L5  Sora + 3 rekan semua kotak Uncommon (rekan datang dengan senjata dan zirah Uncommon),
 *   sebelum bos L10 regu 4 semua kotak Rare. Gear lama yang diganti dan relik yang tidak dipakai dilebur.
 * E yang kurang dibuat dengan Lebur. Belanja berhenti bila koin atau material habis. Tiga gaya belanja dihitung:
 *   patokan   persis seperti di atas, tanpa Reinforce
 *   +perkuat  patokan, lalu semua gear Sora Reinforce +2 sebelum bos L10
 *   hemat     hanya gear Sora; rekan tetap memakai gear bawaan dan relik
 */
"use strict";
const path = require("path"), ROOT = path.resolve(__dirname, "..");
global.window = global;
["data_master", "peta_z1", "cerita_arc1", "cerita_arc2"].forEach((f) => require(path.join(ROOT, "js/" + f + ".js")));
const D = global.AeternaData, MAPS = global.AeternaMaps, Q = D.QUEST_CATALOG, RUNS = Number(process.argv[2]) || 3000;
if (process.env.OV) { const ov = JSON.parse(process.env.OV); Object.keys(ov).forEach((k) => { const ks = k.split("."), last = ks.pop(); ks.reduce((x, y) => x[y], D)[last] = ov[k]; }); }

const ANGGAPAN = { inap: 10, potion: 10, bangkit: 1 }; // 1 malam per lantai 2-9 + sebelum kedua bos; 10 Potion; 1 Barang Kebangkitan
const REGU = { sora: ["weapon", "offhand", "armor", "acc"], toma: ["weapon", "armor", "acc"], nata: ["weapon", "offhand", "armor", "acc"], shiori: ["weapon", "armor", "acc"] };
const JENIS = { sora: "sword", toma: "katana", nata: "sword", shiori: "rapier" };

// ------------------------------------------------------------------ laga, dibagi dua bagian: sampai bos L5, lalu sampai bos L10
const objs = (id) => MAPS[id].objects.map((o) => Object.assign({}, o, { type: o.type || o.kind })), tierOf = (e) => e.tier || (e.bossId ? (/^eboss/.test(e.bossId) ? "EXTRA_BOSS" : "LABYRINTH_BOSS") : "MOB");
const mult = (t) => D.ENEMY_CLASS_MULTS[t], coin = (tiers) => Math.max(...tiers.map((t) => mult(t).coinPerZone));
const fight = (name, enemies) => ({ name, tiers: enemies.map(tierOf) });
const road = (id) => objs(id).filter((o) => o.type === "MONSTER" && o.guard).map((o) => fight(id, o.enemies));
const boss = (id) => objs(id).filter((o) => o.type === "BOSS").map((o) => fight(o.id, [o]));
const trap = (id, only) => [].concat(...objs(id).filter((o) => o.type === "TRAP" && o.waves && (!only || o.id === only)).map((o) => o.waves.map((w) => fight(o.id, w))));
const need = (id, qid) => { const s = Q[qid].objective.speciesId, n = (o) => o.enemies.filter((e) => e.speciesId === s).length, out = []; let left = Q[qid].target; objs(id).filter((o) => o.type === "MONSTER" && !o.guard && n(o)).sort((a, b) => n(b) - n(a) || a.enemies.length - b.enemies.length).forEach((o) => { if (left > 0) { left -= n(o); out.push(fight(id + " quest", o.enemies)); } }); return out; };
const story = (arc) => { const out = []; (function walk(x) { if (!x || typeof x !== "object") return; if (x.type === "battle" && !(x.encounter || {}).duel) out.push(fight("naskah", x.encounter.enemies)); Object.keys(x).forEach((k) => walk(x[k])); })(global.AeternaStory[arc]); return out; };
const F = (a, b) => { const r = []; for (let i = a; i <= b; i++) r.push("floor_" + i); return r; };
const flat = (l) => [].concat(...l);
const BAGIAN = [
  { maps: F(1, 5).concat("md_z1_1", "dungeon_l5"), quests: Object.values(Q).filter((q) => /^mq_z1_f?_?(reach_f2|f[1-5]_|dungeon_l5)/.test(q.id) || (q.type === "BOARD" && (q.board === "town_z1" ? (q.minFloor || 1) <= 5 : /^village_[2-4]$/.test(q.board)))),
    fights: flat([story("arc1"), flat(F(1, 5).concat("md_z1_1").map(road)), boss("md_z1_1"), need("floor_2", "sq_z1_f2_slime"), need("floor_3", "sq_z1_f3_sentinel"), need("floor_4", "sq_z1_f4_wolf"), trap("dungeon_l5"), boss("dungeon_l5")]) },
  { maps: F(6, 9).concat("md_z1_2", "labyrinth_l10"), fights: flat([story("arc2"), flat(F(6, 9).concat("md_z1_2", "labyrinth_l10").map(road)), boss("md_z1_2"), need("floor_6", "sq_z1_f6_raider"), need("floor_7", "sq_z1_f7_sentinel"), need("floor_8", "sq_z1_f8_slime"), trap("floor_6", "obj_trap_f6"), boss("labyrinth_l10")]) }
];
BAGIAN[1].quests = Object.values(Q).filter((q) => q.id.indexOf("_z1_") > 0 && q.rewards && BAGIAN[0].quests.indexOf(q) < 0);
BAGIAN.forEach((b) => {
  b.loot = { coins: 0, U: 0, E: 0, L: 0, gear: [], potion: 0 };
  const add = (r) => { b.loot.coins += r.coins || 0; b.loot.gear.push(...(r.gear || [])); const m = r.materials || []; (Array.isArray(m) ? m : Object.keys(m).map((id) => ({ id, qty: m[id] }))).forEach((x) => { b.loot[x.id.slice(-1).toUpperCase()] += x.qty || 1; }); (r.items || []).forEach((x) => { if (/potion/.test(x.id)) b.loot.potion += x.qty; }); };
  b.chests = 0; b.questCoins = 0;
  b.maps.forEach((id) => { const jebak = objs(id).filter((o) => o.type === "TRAP" && o.chestId).map((o) => o.chestId);
    objs(id).forEach((o) => { if ((o.type === "CHEST" && !jebak.includes(o.id)) || o.type === "MATERIAL") { add(o.loot || { materials: [{ id: o.materialId, qty: o.qty }] }); b.chests += (o.loot && o.loot.coins) || 0; } }); });
  b.quests.forEach((q) => { if (q.rewards) { add(q.rewards); b.questCoins += q.rewards.coins || 0; } });
  b.fightCoins = b.fights.reduce((n, f) => n + coin(f.tiers), 0);
  b.lama = b.fights.reduce((n, f) => n + f.tiers.reduce((m, t) => m + mult(t).coinPerZone, 0), 0); // cara lama: per musuh
});

// ------------------------------------------------------------------ satu kali jalan
const G = D.GEAR_GRADES, M = D.MELT_CONFIG, R = Math.random, slotOf = (id) => ({ wpn: "weapon", off: "offhand", arm: "armor", acc: "acc" })[id.slice(0, 3)], gradeOf = (id) => ({ c: "COMMON", u: "UNCOMMON", r: "RARE" })[id.split("_")[2]];
function jalan(gaya) {
  const s = { coins: 0, got: 0, U: 0, E: 0, out: { inap: 0, persediaan: 0, nilai: 0, tempa: 0, perkuat: 0, lebur: 0 }, relik: 0, lebur: 0, rare: 0 };
  const worn = {}; Object.keys(REGU).forEach((c) => { worn[c] = {}; if (c !== "sora") { worn[c].weapon = worn[c].armor = "UNCOMMON"; } }); worn.sora.weapon = worn.sora.armor = "COMMON";
  const earn = (n) => { s.coins += n; s.got += n; }, pay = (k, n) => { s.coins -= n; s.out[k] += n; };
  const melt = (grade) => { const m = M.gear[grade]; if (m) { s.U += m.U || 0; s.E += m.E || 0; } }, rank = (g) => (g ? G[g].rank : 0);
  // Pasang gear ke anggota pertama yang kotaknya lebih rendah; yang diganti dilebur, yang tidak terpakai juga.
  const wear = (slot, grade, type) => { const c = Object.keys(REGU).find((id) => REGU[id].includes(slot) && (slot !== "weapon" || !type || JENIS[id] === type) && rank(worn[id][slot]) < rank(grade)); if (!c) return melt(grade); if (worn[c][slot]) melt(worn[c][slot]); worn[c][slot] = grade; };
  // Bayar koin dan material; E yang kurang dilebur dari U. false = tidak cukup, tidak ada yang terpakai.
  const bayar = (untuk, mats, koin) => {
    const k = Math.max(0, (mats.E || 0) - s.E);
    if (s.U < mats.U + k * M.material.needQty || s.coins < koin + k * M.material.coinPerZone) return false;
    if (k) { s.U -= k * M.material.needQty; s.E += k; pay("lebur", k * M.material.coinPerZone); s.lebur += k; }
    s.U -= mats.U; s.E -= mats.E || 0; pay(untuk, koin);
    return true;
  };
  const beli = (goal) => { // satu tingkat untuk semua kotak; Sora dulu
    for (const c of gaya === "hemat" ? ["sora"] : Object.keys(REGU)) for (const slot of REGU[c]) {
      if (rank(worn[c][slot]) >= rank(goal)) continue;
      if (!bayar("tempa", G[goal].materials, G[goal].forgeFeeMult)) return;
      if (worn[c][slot]) melt(worn[c][slot]);
      worn[c][slot] = goal;
    }
  };
  BAGIAN.forEach((b, i) => {
    const last = b.fights[b.fights.length - 1], relics = [];
    const run = (f) => { earn(coin(f.tiers)); f.tiers.forEach((t) => { const c = mult(t); if (t === "MOB") { if (R() < 0.45) s.U++; } else if (R() * 100 < (c.matEDropPct || 0)) s.E++; if (R() * 100 < (c.relicDropPct || 0)) relics.push(1); }); };
    b.fights.slice(0, -1).forEach(run);
    const endQuest = b.quests.find((q) => q.id === (i ? "mq_z1_labyrinth_l10" : "mq_z1_dungeon_l5")).rewards;
    earn(b.loot.coins - endQuest.coins); s.U += b.loot.U; s.E += b.loot.E;
    b.loot.gear.filter((id) => !endQuest.gear.includes(id)).forEach((id) => wear(slotOf(id), gradeOf(id)));
    pay("inap", ANGGAPAN.inap / 2 * D.TOWN_SERVICES.inn.cost);
    pay("persediaan", ANGGAPAN.potion / 2 * D.CONSUMABLES.potion.pricePerZone + (i ? ANGGAPAN.bangkit * D.CONSUMABLES.revive_item.pricePerZone : 0));
    const nilai = () => { s.relik += relics.length; while (relics.length) { relics.pop(); pay("nilai", 60); const slot = ["weapon", "armor", "acc"][Math.floor(R() * 3)], type = ["sword", "katana", "rapier"][Math.floor(R() * 3)]; wear(slot, R() < 0.2 ? "RARE" : "UNCOMMON", slot === "weapon" ? type : null); } };
    nilai();
    beli(i ? "RARE" : "UNCOMMON");
    if (i && gaya === "+perkuat") [1, 2].forEach((lv) => REGU.sora.forEach(() => { const c = D.REINFORCE_CONFIG[lv]; if (bayar("perkuat", c.materials, c.coinPerZone)) s.plus = (s.plus || 0) + 1; }));
    run(last); earn(endQuest.coins); endQuest.gear.forEach((id) => wear(slotOf(id), gradeOf(id)));
    nilai();
  });
  Object.keys(REGU).forEach((c) => REGU[c].forEach((x) => { if (worn[c][x] === "RARE") s.rare++; }));
  s.pct = s.coins / s.got * 100;
  return s;
}
BAGIAN.forEach((b, i) => { const n = (t) => b.fights.filter((f) => f.tiers.includes(t)).length, m = (t) => b.fights.reduce((k, f) => k + f.tiers.filter((x) => x === t).length, 0);
  console.log((i ? "Lantai 6-10" : "Lantai 1-5 ") + ": " + b.fights.length + " laga (naskah " + b.fights.filter((f) => f.name === "naskah").length + ", mini bos " + n("MINI_BOSS") + "; " + m("ELITE") + " elite) = " + b.fightCoins + " koin (cara lama per musuh " + b.lama + "), peti " + b.chests + ", quest " + b.questCoins + "; Potion didapat " + b.loot.potion); });
console.log("\nPemain menengah, " + RUNS + " kali jalan per gaya belanja (rata-rata). Sasaran: dipegang saat tamat <= 33,3%");
["patokan", "+perkuat", "hemat"].forEach((gaya) => {
  const all = Array.from({ length: RUNS }, () => jalan(gaya)), avg = (f) => Math.round(all.reduce((n, r) => n + f(r), 0) / RUNS * 10) / 10, q = (p) => Math.round(all.map((r) => r.pct).sort((x, y) => x - y)[Math.floor((RUNS - 1) * p)]);
  console.log(gaya + ": dipegang " + avg((r) => r.coins) + " dari " + avg((r) => r.got) + " = " + avg((r) => r.pct) + "% (p10 " + q(0.1) + "%, p90 " + q(0.9) + "%) " + (avg((r) => r.pct) <= 33.4 ? "masuk" : "MELESET"));
  console.log("  dipakai: " + Object.keys(all[0].out).map((k) => k + " " + avg((r) => r.out[k])).join(", "));
  console.log("  relik " + avg((r) => r.relik) + ", Lebur material " + avg((r) => r.lebur) + " kali, kotak Rare " + avg((r) => r.rare) + " dari 14, langkah Reinforce " + avg((r) => r.plus || 0) + ", sisa U " + avg((r) => r.U) + " E " + avg((r) => r.E));
});
