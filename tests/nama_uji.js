/* Uji otomatis nama barang, gear, dan material Zona 1 (D120, P0 v3.13 Bab 6.8).
 * Bagian 1-3 di Node (data_master + sistem asli); bagian 4 di browser (laga asli lewat tombol #battle-actions).
 * Jalankan dari akar repo:  node tests/nama_uji.js
 */
"use strict";
const path = require("path");
const U = require("./pe10a_ukur.js");
const ROOT = path.resolve(__dirname, "..");
const J = JSON.stringify;

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}
const eq = (name, got, want) => check(name, J(got) === J(want), { got, want });

const store = {};
global.window = global;
global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
require(path.join(ROOT, "js/data_master.js"));
require(path.join(ROOT, "js/sistem.js"));
const D = window.AeternaData, H = D.helpers, S = window.Sistem;

const GEAR = {
  sword: ["Pedang Rintis Padang", "Pedang Tempa Cadas", "Pedang Taring Lembah"],
  rapier: ["Rapier Duri Ilalang", "Rapier Sepuh Embun", "Rapier Penembus Kabut"],
  katana: ["Katana Rantau Bukit", "Katana Lipat Abu", "Katana Pembelah Angin"],
  shield: ["Perisai Papan Gerbang", "Perisai Lapis Perunggu", "Perisai Benteng Lonceng"],
  armor: ["Zirah Samak Lembah", "Zirah Sisik Kelabu", "Zirah Dentang Lembah"],
  acc: ["Bros Timah Firstbell", "Liontin Serpih Batu", "Bandul Lidah Lonceng"]
};
const GRADES = ["COMMON", "UNCOMMON", "RARE"];
const ITEMS = { potion: "Ramuan Embun Padang", high_potion: "Ramuan Embun Pekat", antidote: "Penawar Kabut Padang",
  bandage: "Perban Kain Padang", smoke_bomb: "Bom Asap Padang", revive_item: "Garam Sadar Firstbell" };
const MATS = { mat_z1_u: "Bijih Besi Padang", mat_z1_e: "Pecahan Batu Lonceng", mat_z1_l: "Inti Taring Padang" };
const STARTER = { wpn_z1_c_sword: "Pedang Uji Firstbell", arm_z1_c_vest: "Rompi Kelana Firstbell" };
const FIRST = { sword: "Pedang", rapier: "Rapier", katana: "Katana", shield: "Perisai", armor: "Zirah" };

console.log("1. Tabel nama");
eq("GEAR_NAMES Zona 1", Object.keys(GEAR).map((k) => GRADES.map((g) => D.GEAR_NAMES.z1[k][g])), Object.values(GEAR));
eq("MATERIAL_NAMES", D.MATERIAL_NAMES, MATS);
Object.keys(ITEMS).forEach((id) => eq("Nama " + id, D.CONSUMABLES[id].name, ITEMS[id]));
Object.keys(STARTER).forEach((id) => eq("Nama " + id, D.STARTER_GEAR[id].name, STARTER[id]));
const all = [].concat(...Object.values(D.GEAR_NAMES.z1).map(Object.values), Object.values(D.MATERIAL_NAMES),
  Object.values(D.CONSUMABLES).map((c) => c.name), Object.values(D.STARTER_GEAR).map((g) => g.name));
eq("Maksimal 24 karakter", all.filter((n) => n.length > 24), []);
eq("Tidak kembar", all.filter((n, i) => all.indexOf(n) !== i), []);
eq("Tanpa kode zona atau nama tingkat", all.filter((n) => /\bZ\d|\bzona\b|\b(common|uncommon|rare|epic|unique|master|legend|myth|umum|elit|langka|legenda)\b/i.test(n)), []);
eq("Kata depan senjata dan pelindung", Object.keys(FIRST).filter((k) => !Object.values(D.GEAR_NAMES.z1[k]).every((n) => n.split(" ")[0] === FIRST[k])), []);
check("Kata depan gear awal: Pedang dan Rompi", /^Pedang /.test(D.STARTER_GEAR.wpn_z1_c_sword.name) && /^Rompi /.test(D.STARTER_GEAR.arm_z1_c_vest.name));
eq("desc barang pakai maksimal 100 karakter", Object.values(D.CONSUMABLES).filter((c) => !c.desc || c.desc.length > 100).map((c) => [c.id, c.desc.length]), []);
eq("desc Sabuk Logistik dan Tangan Cekatan memakai ramuan dan obat", ["sora_pouch_exp", "sora_quick_med"].map((id) => /ramuan/.test(D.SKILLS[id].desc) && /obat/.test(D.SKILLS[id].desc) && !/Potion|Med\b/.test(D.SKILLS[id].desc)), [true, true]);
eq("Gear bernama tidak berubah", D.NAMED_GEAR.acc_z1_r_gema.name, "Jimat Gema Sunyi");

console.log("2. Barang yang bisa didapat di Zona 1");
const official = new Set(all.concat("Jimat Gema Sunyi"));
const bad = (list) => list.filter((n) => !official.has(n));
S.newGame("STANDARD");
S.state.world.coins = 100000;
Object.keys(MATS).forEach((id) => { S.state.inventory.materials[id] = 99; });
const cat = S.getShopCatalog(1);
eq("Pasar: barang pakai", bad(cat.consumables.map((c) => c.name)), []);
eq("Pasar: pratinjau gear", bad(cat.gearOffers.map((g) => g.previewName)), []);
const bought = cat.gearOffers.map((g) => { S.state.inventory.gearBag.length = 0; const r = S.buyShopGear(g.slot, g.subtype, g.grade); return r.ok ? [r.item.name, g.previewName] : [r.message, g.previewName]; });
eq("Pasar: barang dibeli = pratinjau", bought.filter((p) => p[0] !== p[1]), []);
const forged = [];
[["weapon", "sword"], ["offhand", "shield"], ["armor", "armor"], ["acc", "acc"]].forEach(([slot, subtype]) => GRADES.forEach((grade) => {
  S.state.inventory.gearBag.length = 0;
  const r = S.forgeGear({ slot, subtype, grade });
  if (r.ok) forged.push(r.item.name);
}));
check("Tempa: minimal COMMON-RARE menghasilkan nama resmi", forged.length >= 8 && !bad(forged).length, forged);
S.state.inventory.gearBag.length = 0;
["toma", "nata", "shiori", "kensei"].forEach((id) => S.recruitCompanion(id));
const worn = [];
Object.values(S.state.roster).filter((c) => c.recruited).forEach((c) => Object.values(c.equip).forEach((e) => {
  if (e) worn.push(typeof e === "string" ? D.STARTER_GEAR[e].name : e.name);
}));
eq("Perlengkapan Sora dan teman Zona 1", bad(worn), []);
const loot = ["wpn_z1_r_sword", "arm_z1_r_armor", "off_z1_c_shield", "acc_z1_u_acc", "acc_z1_r_gema", "wpn_z1_c_sword", "arm_z1_c_vest"];
S.state.inventory.gearBag.length = 0;
S.grantLoot({ gear: loot }, "SCRIPT");
eq("Gear hadiah dan peti", S.state.inventory.gearBag.map((g) => g.name), ["Pedang Taring Lembah", "Zirah Dentang Lembah", "Perisai Papan Gerbang",
  "Liontin Serpih Batu", "Jimat Gema Sunyi", "Pedang Uji Firstbell", "Rompi Kelana Firstbell"]);
eq("getGearNameByBaseId sama dengan barang yang dibuat", loot.map((id) => H.getGearNameByBaseId(id)), S.state.inventory.gearBag.map((g) => g.name));

console.log("3. Pola lama, pesan material, dan save lama");
eq("getGearName zona tanpa tabel", H.getGearName(2, "sword", "UNCOMMON"), "Pedang Tempaan");
eq("getGearName jenis tanpa tabel", H.getGearName(1, "dagger", "COMMON"), "Belati Besi");
eq("getMaterialName tanpa tabel", ["mat_z2_u", "mat_z3_e", "mat_z4_l"].map(H.getMaterialName), ["Material Umum Z2", "Material Elit Z3", "Material Langka Z4"]);
S.newGame("STANDARD");
S.state.world.coins = 100000;
const forge = S.forgeGear({ slot: "weapon", subtype: "sword", grade: "UNCOMMON" });
check("Material kurang menyebut nama material", !forge.ok && /Bijih Besi Padang/.test(forge.message) && !/\dU\b/.test(forge.message), forge.message);

const gear = (uid, baseId, name, slot, subtype, grade, zone) => ({ uid, baseId, name, slot, subtype, zone: zone || 1, grade, reinforce: 1, uniqueEffect: null });
S.state.inventory.gearBag.push(
  gear("g1", "wea_z1_c_sword", "Pedang Besi Z1", "weapon", "sword", "COMMON"),
  gear("g2", "off_z1_u_shield", "Perisai Guild", "offhand", "shield", "UNCOMMON"),
  gear("g3", "wpn_z1_c_sword", "Pedang Latihan Besi", "weapon", "sword", "COMMON"),
  gear("g4", "acc_z1_r_gema", "Jimat Gema Sunyi", "acc", "acc", "RARE"),
  gear("g5", "wea_z2_r_sword", "Pedang Perintis", "weapon", "sword", "RARE", 2));
S.state.roster.sora.equip.armor = gear("g6", "arm_z1_r_armor", "Zirah Perintis", "armor", "armor", "RARE");
S.save();
const key = Object.keys(store).find((k) => /"gearBag"/.test(store[k]));
const before = JSON.parse(store[key]);
S.load();
const after = S.state;
const named = (st) => st.inventory.gearBag.concat(st.roster.sora.equip.armor);
eq("Save lama: nama disusun ulang", named(after).map((g) => g.name), ["Pedang Rintis Padang", "Perisai Lapis Perunggu", "Pedang Uji Firstbell",
  "Jimat Gema Sunyi", "Pedang Perintis", "Zirah Dentang Lembah"]);
const strip = (g) => { const c = Object.assign({}, g); delete c.name; return c; };
eq("Save lama: field lain tidak berubah", named(after).map(strip), named(before).map(strip));
eq("Save lama: tas pakai dan material tetap", [after.inventory.pouch, after.inventory.materials, after.world.coins], [before.inventory.pouch, before.inventory.materials, before.world.coins]);

(async () => {
  console.log("4. Laga: nama di tombol dan log, perban");
  const pool = await U.openPool(1);
  const r = await pool.run(async () => {
    const T = Tempur._test, B = T.B, out = {};
    Cerita.trigger = (ev, done) => { setTimeout(() => done({ played: false }), 0); };
    Sistem.newGame("STANDARD");
    Tempur.start({ zone: 1, floor: 3, canFlee: true, enemies: [{ speciesId: "mon_z1_wolf", level: 3 }] }, () => {});
    T.manual(true);
    const sora = B.allies.find((a) => a.id === "sora");
    const turn = () => { B.ctbTokens.forEach((t) => { t.av = t.unit === sora ? 0 : 500; }); T.nextTurn(); };
    const btns = () => [...document.querySelectorAll("#battle-actions button")];
    const press = (re) => { const b = btns().find((x) => re.test(x.textContent)); if (!b) throw new Error("tidak ada " + re + ": " + btns().map((x) => x.textContent).join("|") + " fase " + B.phase); b.click(); };
    const log = () => document.getElementById("battle-log").textContent;
    turn(); press(/^Item/); out.menu = btns().map((b) => b.textContent);
    out.cut = btns().filter((b) => b.scrollWidth > b.clientWidth).map((b) => b.textContent);
    sora.ailments = [{ type: "WOUNDED", turns: 5 }, { type: "BLEED", turns: 3 }, { type: "POISON", turns: 3 }];
    sora.hp = 1; press(/^Perban/);
    out.bandage = [sora.ailments.map((a) => a.type), sora.hp - 1, Math.round(sora.maxHp * 0.1), log()];
    sora.ailments = []; sora.hp = Math.round(sora.maxHp / 2); B.medCd = 0; B.potCd = 0; turn(); press(/^Item/); press(/^Ramuan Embun Padang/); out.potion = log();
    turn(); press(/^Item/); out.cd = btns().map((b) => b.textContent);
    T.useItem("sora", "potion"); out.cdLog = log();
    Tempur.stop();
    return out;
  }, null);
  eq("Tombol Item memakai nama data", r.menu.slice(0, -1).map((t) => t.replace(/\s*x\d+.*$/, "")), Object.values(ITEMS));
  eq("Tidak ada tombol terpotong", r.cut, []);
  eq("Perban menghapus BLEED dan WOUNDED saja", r.bandage[0], ["POISON"]);
  check("Perban tetap memulihkan 10%", r.bandage[1] === r.bandage[2], r.bandage);
  check("Log perban", /membalut luka/.test(r.bandage[3]), r.bandage[3]);
  check("Log ramuan memakai nama data", /memakai Ramuan Embun Padang pada Sora/.test(r.potion), r.potion);
  check("Log jeda: \"Ramuan masih jeda N giliran\"", /Ramuan masih jeda [1-9]\d* giliran/.test(r.cdLog), r.cdLog);
  check("CONSUMABLES.bandage.cures", J(D.CONSUMABLES.bandage.cures) === J(["BLEED", "WOUNDED"]));
  eq("Tanpa galat konsol", await pool.errors(), []);
  await pool.close();

  const fail = results.filter((x) => !x.ok).length;
  console.log("\n" + (results.length - fail) + "/" + results.length + " lulus");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
