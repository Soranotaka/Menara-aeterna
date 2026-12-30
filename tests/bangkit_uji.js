/* Uji otomatis Barang Kebangkitan dan pouch 7/5/3 (D116). Sistem, Tempur, UI, Roaming, dan data asli; hanya pemicu
 * adegan peta yang dimatikan. Laga dijalankan lewat Tempur._test dan tombol #battle-actions yang asli.
 * Jalankan dari akar repo:  node tests/bangkit_uji.js
 */
"use strict";
const fs = require("fs");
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

function helpers() {
  const T = Tempur._test, KEY = "aeterna_pwa_save_v3", st = () => Sistem.state;
  const wait = (f, what) => new Promise((ok, no) => { let n = 0; const t = setInterval(() => { if (f()) { clearInterval(t); ok(); } else if (n++ > 400) { clearInterval(t); no(new Error("lama: " + what)); } }, 25); });
  const H = window.__k = { T, st, wait, finished: [], toasts: [] };
  Cerita.trigger = (ev, done) => { setTimeout(() => done({ played: false }), 0); };
  Cerita.checkQuestTriggers = (done) => { setTimeout(() => done({ played: false }), 0); };
  const toast = UI.toast; UI.toast = function (m) { H.toasts.push(String(m)); return toast.apply(this, arguments); };
  H.sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  H.saved = () => JSON.parse(localStorage.getItem(KEY));
  H.inv = () => { const i = st().inventory; return [i.pouch.revive_item, i.bag.revive_item]; };
  H.fresh = (mode, party) => {
    Tempur.stop(); Sistem.newGame(mode || "STANDARD");
    const ids = party || ["sora", "toma", "nata"];
    ids.forEach((id) => { if (id !== "sora") Sistem.recruitCompanion(id); });
    if (ids.length > 1) Sistem.setActiveParty(ids, "DUNGEON");
    H.finished.length = 0; H.toasts.length = 0;
  };
  // Aturan gugur permanen: Mode Aeterna, sesudah pengumuman, Zona 2.
  H.perma = () => { H.fresh("IRONMAN"); Sistem.setFlag("PERMADEATH_ANNOUNCED", true); st().world.zone = 2; Sistem.save(); };
  H.fight = (extra) => {
    Tempur.start(Object.assign({ zone: 1, floor: 3, canFlee: true, enemies: [{ speciesId: "mon_z1_wolf", level: 3 }, { speciesId: "mon_z1_wolf", level: 3 }] }, extra || {}),
      (r, a) => H.finished.push({ outcome: r && r.outcome, applied: a }));
    T.manual(true);
  };
  H.a = (id) => T.B.allies.find((x) => x.id === id);
  H.kill = (...ids) => ids.forEach((id) => { T.damage(H.a(id), 9999999); });
  // Giliran unit ini sekarang juga; token lain jauh di belakang.
  H.turn = (id) => { T.B.ctbTokens.forEach((t) => { t.av = t.unit.id === id ? 0 : 500; }); T.nextTurn(); };
  H.btns = () => [...document.querySelectorAll("#battle-actions button")];
  H.btn = (re) => H.btns().find((b) => re.test(b.textContent));
  H.press = (re) => { const b = H.btn(re); if (!b) throw new Error("tidak ada tombol " + re + " di " + H.btns().map((x) => x.textContent).join("|")); b.click(); };
  // Pakai lewat tombol: Item -> barang -> nama yang tumbang.
  H.use = (name) => { H.press(/^Item/); H.press(/^Garam Sadar Firstbell/); H.press(new RegExp("^" + name)); };
  H.log = () => document.getElementById("battle-log").textContent;
  H.floats = () => T.B.floats.map((f) => f.text);
  H.win = () => { for (let i = 0; i < 12 && T.B.active && T.B.phase !== "ENDED"; i++) { T.B.actionSeq++; T.killEnemies(); } };
  H.done = () => wait(() => H.finished.length, "onFinish");
}

(async () => {
  const pool = await U.openPool(1), ev = (fn, a) => pool.run(fn, a === undefined ? null : a);
  await ev(helpers);
  const src = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

  console.log("1. Data dan batas pouch");
  check("BUILD sah, minimal v3.13-81, versi save tetap 3.12", require("./bantu_uji_umum.js").buildMin(81) && /SAVE_VERSION = "3\.12"/.test(src("js/sistem.js")));
  const s1 = await ev(() => {
    const H = __k, D = AeternaData, out = { limits: D.BAG_LIMITS, item: Object.assign({}, D.CONSUMABLES.revive_item), belt: [] };
    out.text = [typeof out.item.name, typeof out.item.desc]; delete out.item.name; delete out.item.desc;
    H.fresh();
    for (let lv = 0; lv <= 3; lv++) {
      H.st().roster.sora.skills.sora_pouch_exp = lv;
      const d = Sistem.getDerivedStats("sora"), p = Sistem.getPouchStatus();
      out.belt.push([d.pouchPotMax, d.pouchMedMax, d.pouchReviveMax, p.potMax, p.medMax, p.reviveMax]);
    }
    const keep = D.BAG_LIMITS.pouch; H.st().roster.sora.skills.sora_pouch_exp = 0;
    D.BAG_LIMITS.pouch = { potion: 9, med: 8, revive: 2 };
    const d = Sistem.getDerivedStats("sora"); out.src = [d.pouchPotMax, d.pouchMedMax, d.pouchReviveMax]; D.BAG_LIMITS.pouch = keep;
    return out;
  });
  eq("BAG_LIMITS", s1.limits, { perConsumable: 10, gearSlots: 12, pouch: { potion: 7, med: 5, revive: 3 } });
  eq("CONSUMABLES.revive_item", s1.item, { id: "revive_item", pouchGroup: "revive", minZone: 1, pricePerZone: 200, baseCd: 0, revivePct: 30 });
  eq("Batas pouch per Lv Sabuk Logistik (Lv 0-3)", s1.belt, [[7, 5, 3, 7, 5, 3], [9, 6, 3, 9, 6, 3], [11, 7, 3, 11, 7, 3], [13, 8, 3, 13, 8, 3]]);
  eq("Batas awal hanya dari BAG_LIMITS.pouch", s1.src, [9, 8, 2]);
  const fixed = ["js/sistem.js", "js/roaming.js", "js/tempur.js", "js/ui.js"].filter((f) => /pouch(Pot|Med|Revive)Max\s*[:=]\s*\d/.test(src(f)));
  eq("Tanpa angka tetap batas pouch di sistem, roaming, tempur, ui", fixed, []);

  console.log("2. Permainan baru dan save lama");
  const s2 = await ev(() => {
    const H = __k, out = {};
    H.fresh("STANDARD", ["sora"]); const i = H.st().inventory; out.pouch = Object.assign({}, i.pouch); out.bag = Object.assign({}, i.bag); out.status = Sistem.getPouchStatus();
    const raw = H.saved(); delete raw.inventory.pouch.revive_item; delete raw.inventory.bag.revive_item; raw.inventory.pouch.potion = 6;
    localStorage.setItem("aeterna_pwa_save_v3", JSON.stringify(raw));
    out.load = !!Sistem.load(); out.old = H.inv(); out.oldPot = H.st().inventory.pouch.potion; out.oldStatus = Sistem.getPouchStatus().reviveUsed;
    return out;
  });
  eq("Permainan baru: pouch", s2.pouch, { potion: 4, high_potion: 0, antidote: 2, bandage: 2, smoke_bomb: 0, revive_item: 1 });
  eq("Permainan baru: tas", s2.bag, { potion: 0, high_potion: 0, antidote: 0, bandage: 0, smoke_bomb: 0, revive_item: 0 });
  eq("getPouchStatus", s2.status, { potUsed: 4, potMax: 7, medUsed: 4, medMax: 5, reviveUsed: 1, reviveMax: 3 });
  check("Save lama tanpa revive_item: 0 di pouch dan tas, barang lain tetap", s2.load && J(s2.old) === "[0,0]" && s2.oldPot === 6 && s2.oldStatus === 0, s2);

  console.log("3. Beli, jual, isi otomatis, pindah, buang");
  const s3 = await ev(() => {
    const H = __k, out = {}, st = H.st, w = () => st().world, i = () => st().inventory;
    H.fresh("STANDARD", ["sora"]); w().coins = 10000;
    const cat = Sistem.getShopCatalog().consumables.find((c) => c.id === "revive_item"); out.cat = [cat.price, cat.sellPrice, cat.pouchGroup];
    out.zones = [1, 2, 5, 10].map((z) => Sistem.getShopCatalog(z).consumables.some((c) => c.id === "revive_item"));
    const b1 = Sistem.buyConsumable("revive_item", 4); out.buy = [b1.ok, b1.spent, b1.toPouch, w().coins, H.inv()]; // 1 + 2 = 3 di pouch, sisa 2 di tas
    out.over = Sistem.buyConsumable("revive_item", 9).bagFull === true; const b2 = Sistem.buyConsumable("revive_item", 8); out.full = [b2.ok, H.inv()];
    const s = Sistem.sellConsumable("revive_item", 11); out.sell = [s.ok, s.earned, s.fromBag, s.fromPouch, H.inv()];
    out.toBag = [Sistem.transferConsumable("revive_item", 1, "TO_BAG").ok, H.inv()];
    i().bag.revive_item = 5; out.noFit = [Sistem.transferConsumable("revive_item", 3, "TO_POUCH").ok, H.inv()];
    out.toPouch = [Sistem.transferConsumable("revive_item", 2, "TO_POUCH").ok, H.inv()];
    out.drop = [Sistem.discardItem({ kind: "consumable", id: "revive_item", qty: 1 }).ok, H.inv()];
    // Isi otomatis: tiap kantong sampai batasnya sendiri.
    Object.assign(i().pouch, { potion: 0, high_potion: 0, antidote: 0, bandage: 0, smoke_bomb: 0, revive_item: 0 });
    Object.assign(i().bag, { potion: 10, high_potion: 0, antidote: 10, bandage: 10, smoke_bomb: 10, revive_item: 10 });
    const r = Sistem.autoRefillPouch(), p = Sistem.getPouchStatus(); out.refill = [r.ok, r.totalMoved, r.refilled.revive_item, r.short, p.potUsed, p.medUsed, p.reviveUsed, i().bag.revive_item];
    // Di luar zona aman: tetap di tas.
    H.fresh("STANDARD", ["sora"]); w().coins = 1000; Sistem.setLocation({ locationType: "FLOOR", floor: 1, zone: 1 });
    const b3 = Sistem.buyConsumable("revive_item", 1); out.wild = [b3.ok, b3.toPouch, H.inv(), Sistem.transferConsumable("revive_item", 1, "TO_POUCH").notSafeZone];
    return out;
  });
  eq("Pasar Zona 1: beli 200, jual 100, kantong revive", s3.cat, [200, 100, "revive"]);
  eq("Dijual di semua Pasar", s3.zones, [true, true, true, true]);
  eq("Beli 4: 800 koin, pouch terisi sampai 3, sisanya di tas", s3.buy, [true, 800, 2, 9200, [3, 2]]);
  check("Batas tas 10", s3.over && J(s3.full) === "[true,[3,10]]", s3);
  eq("Jual: dari tas dulu, lalu pouch", s3.sell, [true, 1100, 10, 1, [2, 0]]);
  eq("Pindah pouch ke tas", s3.toBag, [true, [1, 1]]);
  eq("Pindah ke pouch ditolak bila melebihi 3", s3.noFit, [false, [1, 5]]);
  eq("Pindah tas ke pouch", s3.toPouch, [true, [3, 3]]);
  eq("Buang dari tas", s3.drop, [true, [3, 2]]);
  eq("Isi otomatis: 7 Potion, 5 obat, 3 Kebangkitan", s3.refill, [true, 15, 3, false, 7, 5, 3, 7]);
  eq("Di luar zona aman: beli masuk tas, pindah ditolak", s3.wild, [true, 0, [1, 1], true]);

  const s3b = await ev(async () => {
    const H = __k, out = {}; H.fresh("STANDARD", ["sora"]); H.st().world.coins = 5000; UI.switchScreen("TOWN"); UI.openPanel("gear"); await H.sleep(150);
    out.text = document.getElementById("pouch-list").textContent; return out;
  });
  check("Layar Tas: tiga kantong dengan batasnya", ["Pouch Ramuan 4/7", "Pouch Obat 4/5", "Pouch Kebangkitan 1/3", "Garam Sadar Firstbell"].every((t) => s3b.text.includes(t)), s3b);
  await ev(() => UI.closeModal());

  console.log("4. Pemakaian di laga");
  const s4 = await ev(async () => {
    const H = __k, T = H.T, B = T.B, out = {};
    H.fresh(); H.st().inventory.pouch.revive_item = 3; H.fight();
    // Tidak ada yang tumbang: tombol mati, stok tetap.
    H.turn("sora"); H.press(/^Item/); const b = H.btn(/^Garam Sadar Firstbell/); out.off = [b.disabled, b.textContent]; b.click();
    T.useItem("sora", "revive_item", "toma"); T.useItem("sora", "revive_item"); out.offStock = [H.inv()[0], B.phase];
    // Toma: penuh efek, lalu tumbang.
    const t = H.a("toma"), n = H.a("nata"), e = B.enemies.map((x) => [x.maxHp, x.maxBreak, x.breakGauge, x.slots]);
    Object.assign(t, { fp: 5, shield: 0, guarding: true, counter: { turns: 2 }, tauntTurns: 2, critNextTurn: true, autoFullParry: 1, tempParryMod: { turns: 2 }, formationGuard: { turns: 2, pct: 30 } });
    t.ailments = [{ type: "WOUNDED", turns: 5 }, { type: "BLEED", turns: 3 }]; t.buffs = [{ stat: "SPD", pct: -50, turns: 3, tag: "a" }, { stat: "ATK", pct: 20, turns: 3, tag: "b" }];
    t.cooldowns = { toma_kesa: 2 }; t.oncePerBattleUsed = { x: true }; t.balanced3Used = true; t.stimLeft = 1;
    H.kill("toma"); t.shield = 20; t.shieldTurns = 2; out.fallFloat = H.floats().slice(-1)[0];
    out.dead = [t.alive, B.ctbTokens.some((k) => k.unit === t)];
    H.st().roster.sora.skills.sora_quick_med = 2; // bonus Potion tidak boleh ikut
    // Pemakai: Nata, di gilirannya.
    H.turn("nata"); H.press(/^Item/); const b2 = H.btn(/^Garam Sadar Firstbell/); out.on = [b2.disabled, b2.textContent]; b2.click();
    out.list = H.btns().map((x) => x.textContent);
    B.manualPendingTurn = 0; H.press(/^Toma/);
    out.hp = [t.alive, t.hp, Math.max(1, Math.round(t.maxHp * 0.3)), H.st().roster.toma.hp === t.hp];
    out.fp = t.fp; out.lost = [t.ailments, t.buffs, t.shield, t.shieldTurns, t.guarding, t.counter, t.tauntTurns, t.critNextTurn, t.autoFullParry, t.tempParryMod, t.formationGuard];
    out.kept = JSON.parse(JSON.stringify([t.cooldowns, t.oncePerBattleUsed, t.balanced3Used, t.stimLeft]));
    const tk = B.ctbTokens.filter((k) => k.unit === t); out.token = [tk.length, Math.abs(tk[0].av - 10000 / T.getEffectiveStat(t, "SPD")) < 1e-6];
    out.spent = [H.inv()[0], B.phase, B.manualPendingTurn > 0, B.activeUnit.id]; out.float = H.floats().includes("BANGKIT!"); out.log = H.log();
    out.scale = JSON.stringify(e) === JSON.stringify(B.enemies.map((x) => [x.maxHp, x.maxBreak, x.breakGauge, x.slots])) && !B.isSolo;
    // Pose: lembar tempur baris 4 frame 4, sampai ada aksi lain.
    await H.wait(() => T.getRiseSheet(t), "lembar tempur"); out.pose = [T.getRiseSheet(t).img.src.split("/").pop()]; t.poseAct = { col: 3, until: B.time + 1 }; out.pose.push(T.getRiseSheet(t)); t.poseAct = null;
    T.step(1000, 10); out.pose.push(T.getRiseSheet(t)); out.noSheet = T.getRiseSheet({ side: "ALLY", id: "aoi", riseUntil: B.time + 5 });
    // Tanpa jeda pakai: giliran berikutnya langsung bisa lagi. Yang bangkit bisa bertindak dan bisa tumbang lagi.
    H.turn("toma"); out.acts = [B.phase, B.activeUnit.id]; H.kill("toma", "nata"); H.turn("sora"); H.press(/^Item/); H.press(/^Garam Sadar Firstbell/); out.list2 = H.btns().map((x) => x.textContent);
    H.press(/^Batal/); out.cancel = [B.phase, H.inv()[0]]; H.use("Nata"); H.turn("nata"); H.use("Toma"); out.again = [H.inv()[0], n.alive, t.alive, B.potCd, B.medCd];
    H.kill("toma"); H.turn("sora"); H.press(/^Item/); out.empty = [H.btn(/^Garam Sadar Firstbell/).disabled, H.btn(/^Garam Sadar Firstbell/).textContent];
    return out;
  });
  check("Tidak ada yang tumbang: tombol mati, stok dan giliran tetap", s4.off[0] && /^Garam Sadar Firstbell\s*x3/.test(s4.off[1]) && /Tidak ada rekan yang tumbang/.test(s4.off[1]) && J(s4.offStock) === '[3,"PLAYER_INPUT"]', s4);
  check("Tumbang: tulisan TUMBANG!, giliran hilang", s4.fallFloat === "TUMBANG!" && J(s4.dead) === "[false,false]", s4);
  check("Ada yang tumbang: tombol hidup, daftar hanya yang tumbang", s4.on[0] === false && J(s4.list) === '["Toma (Tumbang)","Batal"]', s4);
  check("HP 30% maksimal tanpa WOUNDED dan tanpa bonus Potion", s4.hp[0] && s4.hp[1] === s4.hp[2] && s4.hp[3], s4.hp);
  eq("FP tetap seperti saat tumbang", s4.fp, 5);
  eq("Hilang: status, buff, penurun, perisai, Bertahan, serangan balik", s4.lost, [[], [], 0, 0, false, null, 0, false, 0, null, { turns: 0, pct: 0 }]);
  eq("Tetap: jeda skill dan catatan sekali per laga", s4.kept, [{ toma_kesa: 2 }, { x: true }, true, 1]);
  eq("Satu token baru, satu giliran penuh lagi", s4.token, [1, true]);
  check("Memakan giliran pemakai (Nata), stok -1", J(s4.spent) === '[2,"ANIMATING",true,"nata"]', s4.spent);
  check("Tulisan BANGKIT! dan log", s4.float && /Nata menolong Toma/.test(s4.log), s4);
  check("Skala regu, Break, dan slot musuh tidak berubah", s4.scale);
  check("Pose bangkit: lembar tempur, berhenti saat aksi lain dan sesudah 0,9 detik; tanpa lembar = pose biasa", J(s4.pose) === '["char_toma_battle.webp",null,null]' && s4.noSheet === null, s4);
  eq("Yang bangkit mendapat giliran", s4.acts, ["PLAYER_INPUT", "toma"]);
  eq("Dua yang tumbang: keduanya di daftar", s4.list2, ["Toma (Tumbang)", "Nata (Tumbang)", "Batal"]);
  eq("Batal: giliran dan stok tetap", s4.cancel, ["PLAYER_INPUT", 2]);
  eq("Tanpa jeda pakai: dua kali berturut-turut, jeda Potion dan obat tidak tersentuh", s4.again, [0, true, true, 0, 0]);
  check("Stok habis: tombol mati", s4.empty[0] === true && /^Garam Sadar Firstbell\s*x0/.test(s4.empty[1]) && /Habis/.test(s4.empty[1]), s4.empty);

  console.log("5. Sora tumbang, semua tumbang, KO sebelum laga");
  const s5 = await ev(async () => {
    const H = __k, T = H.T, B = T.B, out = {};
    const sora = async (mode, prep) => {
      H.fresh(mode); if (prep) prep(); H.fight(); H.kill("sora"); if (B.phase === "ENDED") { await H.done(); return { ended: H.finished[0], state: !!Sistem.state }; }
      H.turn("toma"); H.use("Sora"); const s = H.a("sora"); return { alive: s.alive, hp: s.hp === Math.round(s.maxHp * 0.3), roster: H.st().roster.sora.hp === s.hp, active: B.active };
    };
    out.std = await sora("STANDARD"); out.iron = await sora("IRONMAN");
    out.after = await sora("IRONMAN", () => Sistem.setFlag("PERMADEATH_ANNOUNCED", true));
    // Semua tumbang = kalah walau barang masih ada.
    H.fresh("STANDARD"); H.fight({ retry: "NONE" }); H.kill("sora", "toma", "nata"); T.nextTurn(); out.wipe = [B.phase, H.inv()[0]]; await H.done(); out.wipe.push(H.finished[0].outcome);
    // Sudah KO sebelum laga: tidak ikut laga, tidak bisa ditolong. Di luar laga: tidak ada pemakaian.
    H.fresh(); H.st().roster.nata.hp = 0; H.fight(); H.turn("sora"); H.press(/^Item/); out.pre = [B.allies.map((a) => a.id), H.btn(/^Garam Sadar Firstbell/).disabled];
    H.kill("toma"); H.win(); await H.done(); out.post = [H.finished[0].outcome, H.st().roster.toma.hp, H.inv()[0]];
    return out;
  });
  eq("Mode STANDARD: Sora dibangkitkan rekan", s5.std, { alive: true, hp: true, roster: true, active: true });
  eq("IRONMAN sebelum pengumuman: Sora dibangkitkan rekan", s5.iron, { alive: true, hp: true, roster: true, active: true });
  check("IRONMAN sesudah pengumuman: Sora tumbang langsung mengakhiri run", s5.after.ended && s5.after.ended.outcome === "DEFEAT" && s5.after.ended.applied.gameOver && !s5.after.state, s5.after);
  eq("Semua tumbang = kalah walau barang tersisa", s5.wipe, ["ENDED", 1, "DEFEAT"]);
  eq("KO sebelum laga: bukan sasaran", s5.pre, [["sora", "toma"], true]);
  eq("Menang dengan rekan tumbang: tetap KO, barang tidak terpakai", s5.post, ["WIN", 0, 1]);

  console.log("6. Ulangi, Mundur, duel, gelombang jebakan");
  const s6 = await ev(async () => {
    const H = __k, T = H.T, B = T.B, out = {};
    const lose = async () => { H.fresh(); H.st().inventory.pouch.revive_item = 2; H.fight(); H.kill("toma"); H.turn("sora"); H.use("Toma"); const used = H.inv()[0]; H.kill("sora", "toma", "nata"); T.nextTurn(); await H.wait(() => H.btn(/^Ulangi/) && !H.btn(/^Ulangi/).disabled, "pilihan"); return used; };
    out.retry = [await lose()]; H.press(/^Ulangi/); T.manual(true); out.retry.push(H.inv()[0], H.a("toma").hp === H.a("toma").maxHp);
    out.leave = [await lose()]; H.press(/^Mundur/); [...document.querySelectorAll("#panel-confirm button")].find((b) => b.textContent === "Lanjutkan").click(); await H.done(); out.leave.push(H.inv()[0], H.finished[0].outcome);
    H.fresh(); H.fight({ duel: { limitPct: 10 }, enemies: [{ speciesId: "mon_z1_raider", tier: "MINI_BOSS", level: 3 }] }); H.turn("sora"); const b = H.btn(/^Item/); T.useItem("sora", "revive_item", "sora"); out.duel = [b.disabled, b.textContent, H.inv()[0]];
    // Gelombang jebakan: yang tumbang di gelombang 1 tidak ikut dan tidak bisa ditolong di gelombang 2.
    const free = () => H.wait(() => { const s = Roaming.getState(); return s.active && !s.hold && !B.active; }, "kendali peta");
    H.fresh(); UI.switchScreen("ROAMING"); Roaming.start({ zone: 1, mapId: "test_obj", spawn: "default" }); await free(); Sistem.setActiveParty(["sora", "toma", "nata"], "SCENE");
    Roaming._test.useObject("trap_test_obj_wave", { stepped: true }); await H.wait(() => B.active && B.phase !== "ENDED", "gelombang 1"); T.manual(true); const id1 = B.sessionId;
    H.kill("toma", "nata"); H.turn("sora"); H.use("Nata"); H.win(); await H.wait(() => B.active && B.phase !== "ENDED" && B.sessionId !== id1, "gelombang 2"); T.manual(true);
    H.turn("sora"); H.press(/^Item/); out.wave = [B.allies.map((a) => a.id), H.inv()[0], H.btn(/^Garam Sadar Firstbell/).disabled];
    Roaming.stop && Roaming.stop();
    return out;
  });
  eq("Ulangi: stok dan rekan kembali seperti awal laga", s6.retry, [1, 2, true]);
  eq("Mundur: yang terpakai tetap habis", s6.leave, [1, 1, "DEFEAT"]);
  eq("Duel: pouch terkunci", s6.duel, [true, "Item terkunci", 1]);
  eq("Gelombang 2 = laga baru: yang tumbang di gelombang 1 bukan sasaran", s6.wave, [["sora", "nata"], 0, true]);

  console.log("7. Gugur permanen dan undoCompanionFallen");
  const s7 = await ev(async () => {
    const H = __k, T = H.T, B = T.B, st = H.st, out = {}, party = () => st().world.activeParty.slice(), gone = (x) => /tidak akan kembali/.test(x);
    H.perma(); st().inventory.pouch.revive_item = 3; out.outside = Sistem.undoCompanionFallen("toma").ok; H.fight();
    out.living = Sistem.undoCompanionFallen("toma").ok; H.kill("toma");
    out.now = [st().roster.toma.alive, party(), H.saved().roster.toma.alive, H.saved().world.activeParty]; out.quiet = !H.toasts.some(gone) && !gone(H.log());
    H.kill("nata"); out.two = party(); H.turn("sora"); H.use("Nata"); out.one = party(); H.turn("nata"); H.use("Toma"); out.back = party();
    const sv = H.saved(), t = H.a("toma"); out.saved = [sv.roster.toma.alive, sv.roster.toma.hp === t.hp && t.hp === Math.round(t.maxHp * 0.3), sv.world.activeParty, sv.inventory.pouch.revive_item];
    out.twice = Sistem.undoCompanionFallen("toma").ok;
    H.kill("toma"); H.win(); out.ended = [B.phase, Sistem.undoCompanionFallen("toma").ok]; out.msg = [H.log(), H.toasts.filter(gone)]; await H.done(); await H.sleep(50);
    out.end = [H.finished[0].outcome, st().roster.toma.alive, st().roster.nata.alive, party(), Sistem.undoCompanionFallen("toma").ok];
    H.fight(); out.next = [B.allies.map((a) => a.id), Sistem.undoCompanionFallen("toma").ok]; Tempur.stop();
    // Dibangkitkan lalu menang: tidak ada pesan gugur.
    H.perma(); H.fight(); H.kill("toma"); H.turn("nata"); H.use("Toma"); H.win(); out.clean = [st().roster.toma.alive, H.toasts.some(gone), gone(H.log())]; await H.done();
    // Kabur: pesan juga tampil.
    H.perma(); st().inventory.pouch.smoke_bomb = 1; H.fight(); H.kill("toma"); H.turn("sora"); T.useItem("sora", "smoke_bomb"); await H.done(); out.flee = [H.finished[0].outcome, H.toasts.filter(gone)];
    // Di luar laga: tetap seketika dengan pesan. Zona 1: KO biasa.
    H.perma(); out.direct = [Sistem.markCompanionFallen("toma").permanent, H.toasts.filter(gone).length, Sistem.undoCompanionFallen("toma").ok];
    H.perma(); st().world.zone = 1; H.fight(); H.kill("toma"); out.z1 = [st().roster.toma.alive, Sistem.undoCompanionFallen("toma").ok]; H.turn("sora"); H.use("Toma"); out.z1.push(H.a("toma").alive); Tempur.stop();
    H.fresh();
    return out;
  });
  eq("Gugur dicatat seketika di state dan save", s7.now, [false, ["sora", "nata"], false, ["sora", "nata"]]);
  check("Selama laga: tanpa pesan 'tidak akan kembali'", s7.quiet);
  eq("Dua gugur, dibatalkan terbalik: urutan party semula", [s7.two, s7.one, s7.back], [["sora"], ["sora", "nata"], ["sora", "toma", "nata"]]);
  eq("Save sesudah dibangkitkan: hidup, HP 30%, party, stok", s7.saved, [true, true, ["sora", "toma", "nata"], 1]);
  eq("undoCompanionFallen ditolak: di luar laga, masih hidup, dua kali", [s7.outside, s7.living, s7.twice], [false, false, false]);
  eq("undoCompanionFallen ditolak sesudah laga selesai dan di laga berikutnya", [s7.ended, s7.end[4], s7.next], [["ENDED", false], false, [["sora", "nata"], false]]);
  check("Akhir laga: pesan gugur di log dan toast, sekali", /MENANG!.*Toma gugur dan tidak akan kembali\./.test(s7.msg[0]) && J(s7.msg[1]) === '["Toma gugur dan tidak akan kembali."]', s7.msg);
  eq("Yang tidak ditolong tetap gugur permanen", s7.end.slice(0, 4), ["WIN", false, true, ["sora", "nata"]]);
  eq("Dibangkitkan lalu menang: tanpa pesan gugur", s7.clean, [true, false, false]);
  eq("Kabur: pesan gugur tampil", s7.flee, ["FLEE", ["Toma gugur dan tidak akan kembali."]]);
  eq("markCompanionFallen di luar laga: seketika, dengan pesan", s7.direct, [true, 1, false]);
  eq("Zona 1: KO biasa, tetap bisa dibangkitkan", s7.z1, [true, false, true]);

  console.log("8. Jeda Potion dan obat saat Sora tumbang");
  const s8 = await ev(() => {
    const H = __k, T = H.T, B = T.B, cd = () => [B.potCd, B.medCd], out = {};
    H.fresh(); H.fight(); H.turn("sora"); T.useItem("sora", "potion"); B.medCd = 2; out.start = cd();
    H.turn("toma"); out.alive = cd(); H.turn("sora"); out.sora = cd(); // Sora hidup: hanya giliran Sora
    B.potCd = 3; B.medCd = 2; H.kill("sora"); H.turn("nata"); out.nata = cd(); H.turn("toma"); out.toma = cd();
    H.kill("toma"); H.turn("nata"); out.nata2 = cd(); H.turn("nata"); out.zero = cd(); H.a("nata").hp = 10; T.useItem("nata", "potion"); out.used = [B.potCd, H.a("nata").hp > 10];
    H.turn("nata"); H.use("Sora"); const c = B.potCd; H.turn("nata"); out.back = B.potCd === c; H.turn("sora"); out.back2 = B.potCd === c - 1;
    // Sora tumbang oleh racun di awal gilirannya: giliran itu tetap dihitung sekali.
    B.potCd = 3; const s = H.a("sora"); s.hp = 1; s.ailments = [{ type: "POISON", turns: 2 }]; H.turn("sora"); out.dot = [s.alive, B.potCd]; H.turn("nata"); out.dot.push(B.potCd);
    Tempur.stop(); return out;
  });
  eq("Sora hidup: jeda turun hanya di giliran Sora", [s8.start, s8.alive, s8.sora], [[3, 2], [3, 2], [2, 1]]);
  eq("Sora tumbang: turun di giliran anggota hidup pertama (Toma), bukan Nata", [s8.nata, s8.toma], [[3, 2], [2, 1]]);
  eq("Toma ikut tumbang: Nata yang menghitung, Potion bisa dipakai lagi", [s8.nata2, s8.zero, s8.used], [[1, 0], [0, 0], [3, true]]);
  check("Sora bangkit: hitungan kembali ke giliran Sora", s8.back && s8.back2, s8);
  eq("Sora tumbang oleh racun di gilirannya: dihitung sekali", s8.dot, [false, 2, 1]);

  console.log("9. Peti");
  const s9 = await ev(async () => {
    const H = __k, T = H.T, B = T.B, out = { all: [] }, bag = () => H.st().inventory.bag;
    Object.keys(AeternaMaps).filter((k) => !/^test_/.test(k)).forEach((k) => (AeternaMaps[k].objects || []).forEach((o) => ((o.loot && o.loot.items) || []).forEach((it) => { if (it.id === "revive_item") out.all.push(o.id + " x" + it.qty); })));
    out.quest = JSON.stringify(AeternaData.QUEST_CATALOG).includes("revive_item");
    const free = () => H.wait(() => { const s = Roaming.getState(); return s.active && !s.hold && !B.active; }, "kendali peta");
    H.fresh("STANDARD", ["sora"]); UI.switchScreen("ROAMING"); Roaming.start({ zone: 1, mapId: "floor_3" }); await free();
    let c = H.st().world.coins; Roaming._test.useObject("obj_chest_f3_3"); await free(); out.f3 = [H.st().world.coins - c, bag().antidote, bag().revive_item];
    H.fresh("STANDARD", ["sora"]); Roaming.start({ zone: 1, mapId: "floor_5" }); await free(); c = H.st().world.coins;
    Roaming._test.useObject("obj_chest_f5_1");
    const yes = () => [...document.querySelectorAll("#panel-confirm button")].find((b) => b.textContent !== "Batal");
    await H.wait(yes, "konfirmasi peti jebakan"); yes().click();
    for (let id = -1; ;) {
      await H.wait(() => (B.active && B.phase !== "ENDED" && B.sessionId !== id) || (Sistem.isObjectUsed("floor_5", "obj_chest_f5_1") && !B.active), "gelombang atau peti");
      if (!B.active) break;
      id = B.sessionId; T.manual(true); H.win();
    }
    await free(); out.f5 = [bag().potion >= 1, bag().bandage >= 1, bag().revive_item, H.st().world.coins >= c + 140];
    return out;
  });
  eq("Hanya obj_chest_f3_3, obj_chest_f5_1, dan obj_chest_f8_3 (PE-9b)", s9.all.sort(), ["obj_chest_f3_3 x1", "obj_chest_f5_1 x1", "obj_chest_f8_3 x1"]);
  check("Tidak dari quest", s9.quest === false);
  eq("obj_chest_f3_3: 50 koin, 1 Antidote, 1 Barang Kebangkitan", s9.f3, [50, 1, 1]);
  eq("obj_chest_f5_1 (sesudah jebakan): isi lama dan 1 Barang Kebangkitan", s9.f5, [true, true, 1, true]);

  const errs = await pool.errors();
  eq("Tanpa galat konsol", errs, []);
  await pool.close();
  const bad = results.filter((r) => !r.ok);
  console.log("\n" + (results.length - bad.length) + "/" + results.length + " lulus");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
