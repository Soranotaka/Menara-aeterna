/* Uji otomatis PE-10a: penjaga pertarungan di menu dan panel (js/ui.js, Sis). Kode asli.
 * Setiap kontrol di semua menu dan panel ditekan, juga yang mati (dipaksa hidup). Saat laga dan di layar Ulangi/Mundur
 * tidak boleh ada satu pun fungsi penulis Sistem yang terpanggil. Sapuan yang sama di luar laga (fungsi penulis diganti
 * pencatat) membuktikan bahwa sapuan itu memang mengenai aksi gear, stat, skill, respec, stance, tas, dan party.
 * Jalankan dari akar repo:  node tests/pe10a_kunci_uji.js
 */
"use strict";
const U = require("./pe10a_ukur.js");

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + JSON.stringify(info).slice(0, 1500)));
}
const J = JSON.stringify;

function helpers() {
  const T = Tempur._test, KEY = "aeterna_pwa_save_v3", READ = /^(get|has|is|can|expTo|preview)[A-Z]/;
  const K = window.__k = { calls: [], maps: 0, saves: 0, stub: false, T };
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k) { if (k === KEY) K.saves++; return set.apply(this, arguments); };
  window.confirm = () => true;
  Cerita.trigger = (ev, done) => setTimeout(() => done({ played: false }), 0);
  Cerita.checkQuestTriggers = (done) => setTimeout(() => done({ played: false }), 0);
  Object.keys(Sistem).forEach((n) => {
    if (n === "state" || typeof Sistem[n] !== "function" || READ.test(n)) return;
    const orig = Sistem[n];
    Sistem[n] = function () { K.calls.push(n); return K.stub ? { ok: false, message: "pencatat" } : orig.apply(this, arguments); };
  });
  const rs = Roaming.start;
  Roaming.start = function () { K.maps++; return K.stub ? undefined : rs.apply(this, arguments); };
  K.sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  K.wait = async (f, what) => { for (let i = 0; i < 400; i++) { if (f()) return; await K.sleep(25); } throw new Error("lama: " + what); };
  // Keadaan yang membuat sebanyak mungkin tombol aktif: di kota, punya poin, koin, gear, relik, isi tas, dan quest.
  K.fresh = function () {
    Tempur.stop(); Sistem.newGame("STANDARD");
    ["toma", "nata"].forEach((id) => Sistem.recruitCompanion(id));
    Sistem.setFlag("DUAL_WIELDER", true);
    Sistem.setLocation({ locationType: "TOWN" });
    const st = Sistem.state;
    st.world.coins = 99999; Object.assign(st.roster.sora, { statPoints: 6, sp: 6 });
    st.inventory.bag.potion = 3; st.inventory.pouch.potion = 2; st.inventory.materials.mat_z1_u = 9;
    st.inventory.gearBag.push(Sistem.createGearItem({ slot: "weapon", subtype: "sword", zone: 1, grade: "COMMON" }));
    st.inventory.gearBag.push(Sistem.createGearItem({ slot: "armor", subtype: "armor", zone: 1, grade: "COMMON" }));
    Sistem.addUnappraised(1, "RARE", "Relik Uji"); Sistem.save();
  };
  K.fight = function () { Tempur.start({ zone: 1, floor: 3, canFlee: true, enemies: [{ speciesId: "mon_z1_wolf", level: 3 }] }, () => { K.finished = true; }); T.manual(true); };
  K.choice = async function () {
    T.B.allies.slice().forEach((a) => { if (a.alive) T.damage(a, 9999999); });
    if (T.B.phase !== "ENDED") T.nextTurn();
    await K.wait(() => document.getElementById("battle-retry"), "pilihan"); // id baru ada sesudah tombolnya aktif
  };
  const VIEWS = [["MENU"], ["explore"], ["quickmenu"], ["warp"], ["inn"], ["quest", "BOARD"], ["quest", "VIEW"],
    ["market", "PASAR"], ["market", "JUAL"], ["market", "APPRAISER"], ["market", "TEMPA"], ["market", "LEDGER"],
    ["party"], ["party", "SORA"], ["skills"], ["gear"], ["settings"], ["PICK"],
    // Sejak RU-1: barang dipilih dulu, tombolnya ada di rincian; gear juga lewat tab Gear di layar Karakter.
    ["character", "GEAR", () => { const b = document.querySelector('#sheet-body .panel:not([hidden]) button[aria-expanded="false"]'); if (b) b.click(); }]]
    .concat([0, 1, 2, 3, 4, 5, 6, 7].map((i) => ["gear", undefined, () => { const s = document.querySelectorAll("#gear-bag .slot")[i]; if (s) s.click(); }]));
  const open = function (v) {
    UI.switchScreen("MENU");
    if (v[0] === "MENU") return document.getElementById("screen-menu");
    if (v[0] === "PICK") UI.pickParty({ context: "DUNGEON" }, function (r) { K.pick = r; });
    else UI.openPanel(v[0], v[1]);
    if (v[2]) v[2]();
    return document.getElementById("sheet-body");
  };
  const controls = (root) => [...root.querySelectorAll("button, input")].filter((b) => b.offsetParent && !b.hasAttribute("data-open") && b.id !== "btn-menu-back");
  // Tekan satu kontrol; alokasi stat dan belajar skill butuh persiapan (pilih + / pilih node) lebih dulu.
  const prepare = function (b) {
    if (b === "btn-stat-apply") { const plus = [...document.querySelectorAll("#stat-rows button")].find((x) => x.textContent === "+"); if (plus) plus.click(); }
    if (b === "btn-skill-learn") { const n = document.querySelector("#skill-tree button"); if (n) n.click(); }
  };
  const aClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute("download")) { K.lastHref = this.href; return; }
    return aClick.apply(this, arguments);
  };
  const inClick = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () {
    if (this.type === "file") {
      const f = this.accept === "image/*" ? K.pngFile : K.txtFile;
      if (f) { const dt = new DataTransfer(); dt.items.add(f); this.files = dt.files; this.dispatchEvent(new Event("change")); }
      return;
    }
    return inClick.apply(this, arguments);
  };
  K.prepBackupFiles = async function () {
    K.code = Sistem.exportCode();
    K.txtFile = new File([K.code], "cadangan.txt", { type: "text/plain" });
    K.lastHref = "";
    UI.switchScreen("MENU"); UI.openPanel("settings");
    document.getElementById("btn-backup-image").click();
    await K.wait(() => K.lastHref, "gambar cadangan uji");
    const blob = await fetch(K.lastHref).then((r) => r.blob());
    K.pngFile = new File([blob], "cadangan.png", { type: "image/png" });
    UI.closeModal();
  };
  K.sweep = async function () {
    let pressed = 0;
    for (const v of VIEWS) {
      const n = controls(open(v)).length;
      for (let i = 0; i < n; i++) {
        const root = open(v), id = (controls(root)[i] || {}).id;
        if (id) prepare(id);
        const b = id ? document.getElementById(id) : controls(root)[i];
        if (!b) continue;
        b.disabled = false; b.click(); pressed++;
        if (id === "btn-restore-image" || id === "btn-check-image" || id === "btn-restore-file") await K.sleep(40);
        const who = document.querySelector("#who-box [data-char=sora]"); // "Dipakai siapa?"
        if (who) { who.disabled = false; who.click(); pressed++; }
        // Jual, buang, respec, dan pulihkan cadangan bertanya dulu: dijawab ya.
        const yes = document.querySelector("#panel-confirm .btn.primary");
        if (yes) { yes.click(); pressed++; await K.sleep(10); }
      }
    }
    return pressed;
  };
  // Tas: pilih gear pertama, Pakai, Sora.
  K.wear = function () {
    document.querySelector('#gear-bag .slot[data-key*="' + Sistem.state.inventory.gearBag[0].uid + '"]').click();
    [...document.querySelectorAll("#bag-detail button")].find((b) => b.textContent === "Pakai").click();
    document.querySelector("#who-box [data-char=sora]").click();
  };
  K.dev = function () { // panel TES
    const t = document.getElementById("dev-toggle"), p = document.getElementById("dev-panel"); if (!t || !p) return -1;
    if (p.hidden) t.click();
    const n = p.querySelectorAll("button").length;
    for (let i = 0; i < n; i++) { const b = p.querySelectorAll("button")[i]; if (b) b.click(); }
    const left = p.querySelectorAll("button").length; if (!p.hidden) t.click();
    return left === n ? n : -2;
  };
  K.look = () => JSON.stringify([Sistem.state, localStorage.getItem(KEY)]);
  K.run = async function (fn) { K.calls = []; K.maps = 0; K.saves = 0; K.pick = null; const a = K.look(), n = await fn(); return { n, calls: [...new Set(K.calls)].sort(), maps: K.maps, saves: K.saves, same: K.look() === a, screen: UI.getScreen(), pick: K.pick }; };
}

(async () => {
  const pool = await U.openPool(1), ev = (fn, a) => pool.run(fn, a === undefined ? null : a);
  await ev(helpers);
  const r = await ev(async () => {
    const K = __k, T = K.T, out = {}, B = () => T.B;
    K.fresh(); await K.prepBackupFiles();
    // Pembanding: di luar laga, fungsi penulis diganti pencatat (state tetap, sapuan utuh).
    K.stub = true; out.free = await K.run(K.sweep); K.stub = false;
    UI.switchScreen("BATTLE"); K.fight();
    out.battle = await K.run(K.sweep); out.battleDev = await K.run(K.dev); out.active1 = B().active && B().phase !== "ENDED";
    // Panel tetap terbuka untuk melihat, dengan catatan
    UI.switchScreen("MENU"); UI.openPanel("gear");
    out.view = [document.getElementById("modal-root").hidden, document.getElementById("battle-lock-note").offsetParent !== null, document.querySelectorAll("#gear-bag .slot").length >= 3];
    K.wear();
    out.msg = document.body.textContent.indexOf("Tidak bisa dilakukan saat bertarung") !== -1;
    // Perintah layar tempur
    UI.switchScreen("BATTLE");
    for (let i = 0; i < 40 && B().phase !== "PLAYER_INPUT"; i++) { if (B().parry) T.finishParry(); else T.nextTurn(); }
    const press = (re) => { const b = [...document.querySelectorAll("#battle-actions button")].find((x) => re.test(x.textContent)); if (!b) throw new Error("tombol " + re + " tidak ada: " + document.getElementById("battle-actions").textContent); b.click(); };
    out.phase = B().phase; press(/^Kuda-kuda/); press(/\(Vanguard\)/); out.stance = B().allies[0].stance;
    B().allies[0].hp = 20; const pot = Sistem.state.inventory.pouch.potion; press(/^Item/); press(/x[1-9]/);
    out.item = [pot - Sistem.state.inventory.pouch.potion, B().allies[0].hp > 20];
    // Layar Ulangi / Mundur
    await K.choice();
    out.choice = await K.run(K.sweep); out.choiceDev = await K.run(K.dev); out.still = !!document.getElementById("battle-retry");
    UI.switchScreen("BATTLE"); K.finished = false; document.getElementById("battle-withdraw").click(); [...document.querySelectorAll("#panel-confirm button")].find((b) => b.textContent === "Lanjutkan").click(); await K.wait(() => K.finished, "Mundur");
    // Sesudah laga: aksi asli jalan lagi
    const st = Sistem.state, uid = st.inventory.gearBag[0].uid;
    UI.switchScreen("MENU"); UI.openPanel("gear"); out.noteAfter = document.getElementById("battle-lock-note").offsetParent !== null;
    K.wear();
    out.equipped = st.roster.sora.equip.weapon && st.roster.sora.equip.weapon.uid === uid;
    return out;
  });
  const need = ["equipGear", "unequipGear", "allocateStat", "learnOrUpgradeSkill", "respecCharacter", "setSoraStance", "transferConsumable", "discardItem", "autoRefillPouch",
    "setActiveParty", "save", "exportCode", "importCode", "setAutoTiming", "buyConsumable", "sellGear", "appraiseItem", "restAtTown"];
  const lack = need.filter((n) => r.free.calls.indexOf(n) < 0);
  console.log("  Sapuan di luar laga: " + r.free.n + " kontrol, memanggil " + r.free.calls.join(", ") + "; pindah peta " + r.free.maps + "x");
  console.log("  Sapuan saat laga: " + r.battle.n + " kontrol; di layar Ulangi/Mundur: " + r.choice.n + "; panel TES: " + r.battleDev.n);
  check("Pembanding: sapuan mengenai gear, stat, skill, respec, stance, tas, party, simpan, pasar, dan pindah peta", !lack.length && r.free.maps > 0, { lack, free: r.free });
  const clean = (x) => !x.calls.length && x.maps === 0 && x.saves === 0 && x.same;
  check("Saat laga: tidak ada fungsi penulis Sistem yang terpanggil; state, save, dan peta tidak berubah", r.battle.n > 60 && clean(r.battle) && r.active1, r.battle);
  check("Layar Ulangi/Mundur: sama, dan pilihannya tetap ada", r.choice.n > 60 && clean(r.choice) && r.still, r.choice);
  check("Pilih party saat laga ditolak dengan pesan (ok:false)", [r.battle.pick, r.choice.pick].every((p) => p && p.ok === false), [r.battle.pick, r.choice.pick]);
  check("Panel TES (" + r.battleDev.n + " tombol) ditolak saat laga dan di layar Ulangi/Mundur", r.battleDev.n > 5 && clean(r.battleDev) && clean(r.choiceDev), [r.battleDev, r.choiceDev]);
  check("Panel tetap bisa dibuka untuk melihat, dengan catatan; aksi menampilkan pesan penolakan", J(r.view) === "[false,true,true]" && r.msg, [r.view, r.msg]);
  check("Layar tempur: stance dan item tetap jalan", r.phase === "PLAYER_INPUT" && r.stance === "VANGUARD" && J(r.item) === "[1,true]", [r.phase, r.stance, r.item]);
  check("Sesudah laga selesai: catatan hilang dan gear bisa dipasang lagi", r.noteAfter === false && r.equipped, [r.noteAfter, r.equipped]);
  const err = await pool.errors();
  check("Tanpa galat konsol", !err.length, err.slice(0, 5));
  await pool.close();
  const fail = results.filter((x) => !x.ok).length;
  console.log("\nHasil: " + (results.length - fail) + "/" + results.length + " lulus.");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
