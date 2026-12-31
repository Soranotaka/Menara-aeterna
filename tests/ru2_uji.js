/* Uji otomatis RU-2: layar jelajah, layar tempur, panel sesudah laga, naik level, Mundur, kotak quest, label barang.
 * Tempur, Sistem, Roaming, UI, dan Cerita asli; hanya pemicu adegan peta yang dimatikan.
 * Jalankan dari akar repo:  node tests/ru2_uji.js [folder tangkapan layar]
 * Tiap bagian memakai halaman sendiri dan berjalan bersamaan.
 */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const SHOTS = process.argv[2] ? path.resolve(process.argv[2]) : "";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };
const J = JSON.stringify;
let fails = 0, total = 0;

function serve() {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, "http://x").pathname);
    const f = path.join(ROOT, u === "/" ? "index.html" : u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(r);
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok(srv)));
}

// Dijalankan di halaman: pencatat (log) dan pembantu.
function helpers() {
  const T = Tempur._test;
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const wait = async (f, what, ms) => {
    const end = performance.now() + (ms || 12000);
    while (!f()) { if (performance.now() > end) throw new Error("lama: " + what); await sleep(20); }
  };
  const H = window.__u = { log: [], toasts: [], wins: 0, sleep, wait, T };
  H.realTrigger = Cerita.trigger;
  Cerita.trigger = (ev, done) => { H.log.push(ev.type + (ev.mapId ? ":" + ev.mapId : "")); setTimeout(() => done({ played: false }), 0); };
  Cerita.checkQuestTriggers = (done) => { setTimeout(() => done({ played: false }), 0); };
  const toast = UI.toast;
  UI.toast = function (m) { H.toasts.push(String(m)); return toast.apply(this, arguments); };
  const audio = AudioFX; // dibekukan, jadi diganti salinannya
  window.AudioFX = Object.assign({}, audio, { playSFX: (n) => { if (n === "levelup") H.log.push("sfx:levelup"); return audio.playSFX(n); } });
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k) { if (k === "aeterna_pwa_save_v3") H.log.push("save"); return set.apply(this, arguments); };
  const notice = UI.showDefeatNotice;
  UI.showDefeatNotice = function (p, cb) {
    H.log.push("notice:" + p.messageKey);
    return notice(p, function () { H.log.push("onDone:" + Roaming.getState().mapId); cb(); });
  };
  const start = Roaming.start;
  Roaming.start = function (c) { H.log.push("start"); return start.call(this, c); };
  new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => {
    if (n.id === "battle-result") { H.wins++; H.log.push("panel"); }
    if (n.id === "quest-box") H.log.push("box:" + n.dataset.kind);
  }))).observe(document.getElementById("app"), { childList: true, subtree: true });

  H.id = (x) => document.getElementById(x);
  // Tutup semua kotak antrean berurutan; hasil = jenisnya. Ketukan 0,3 detik pertama diabaikan permainan.
  H.closeBoxes = async function () {
    const seq = [];
    await wait(() => H.id("quest-box"), "kotak antrean");
    for (let calm = 0; calm < 8;) {
      const el = H.id("quest-box");
      if (!el) { calm++; await sleep(100); continue; }
      calm = 0; seq.push(el.dataset.kind); await sleep(380); H.id("btn-quest-ok").click(); await wait(() => H.id("quest-box") !== el, "kotak tertutup");
    }
    return seq;
  };
  H.free = () => wait(() => { const s = Roaming.getState(); return s.active && !s.hold && !T.B.active && UI.getScreen() === "ROAMING"; }, "kendali peta");
  H.map = async function (id, floor, party) {
    Tempur.stop();
    Sistem.newGame("STANDARD");
    (party || []).forEach((c) => Sistem.recruitCompanion(c));
    UI.switchScreen("ROAMING");
    Roaming.start({ zone: 1, floor: floor || 1, mapType: "FLOOR", mapId: id, spawn: "default" });
    await H.free();
    // Lantai biasa hanya untuk Sora (aturan regu); regu uji dipasang sesudah peta terbuka.
    Sistem.state.world.activeParty = ["sora"].concat(party || []);
    H.id("toast-root").textContent = "";
    H.log.length = 0; H.toasts.length = 0; H.wins = 0;
  };
  H.fight = function (enemies, extra) {
    H.fin = [];
    Tempur.start(Object.assign({ zone: 1, floor: 3, canFlee: true, enemies }, extra || {}), (r, a) => { H.log.push("onFinish"); H.fin.push([r, a]); });
    T.manual(true);
  };
  H.win = function () { for (let i = 0; i < 12 && T.B.active && T.B.phase !== "ENDED"; i++) { T.B.actionSeq++; T.killEnemies(); } };
  H.box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  H.shown = (el) => Boolean(el && el.offsetParent !== null && el.getBoundingClientRect().height > 0);
  // Pasangan elemen yang saling menutupi (toleransi 1 px).
  H.clash = function (list) {
    const out = [];
    list.forEach((a, i) => list.slice(i + 1).forEach((b) => {
      if (Math.min(a.r, b.r) - Math.max(a.x, b.x) > 1 && Math.min(a.b, b.b) - Math.max(a.y, b.y) > 1) out.push(a.n + "+" + b.n);
    }));
    return out;
  };
  H.rects = (sel) => sel.map((q) => [q, document.querySelector(q)]).filter((e) => H.shown(e[1])).map((e) => Object.assign(H.box(e[1]), { n: e[0] }));
  H.wealth = () => { const s = Sistem.state; return { coins: s.world.coins, mat: Object.assign({}, s.inventory.materials), bag: Object.assign({}, s.inventory.bag) }; };
  H.sureYes = () => { const b = [...document.querySelectorAll("#modal-root button")].filter((x) => x.offsetParent); return { yes: b.find((x) => x.textContent === "Lanjutkan"), no: b.find((x) => x.textContent === "Batal") }; };
}

const WOLF = { speciesId: "mon_z1_wolf", level: 3 }, RAIDER = { speciesId: "mon_z1_raider", level: 3 };
const sections = {
  async "Tata letak jelajah 360x760"(t) { await roamLayout(t); },
  async "Tata letak jelajah 360x640"(t) { await roamLayout(t); },
  async "Tata letak tempur 360x760"(t) { await battleLayout(t); },
  async "Tata letak tempur 360x640"(t) { await battleLayout(t); },

  async "Menang biasa"(t) {
    const r = await t.ev(async (E) => {
      const H = __u, T = H.T, out = {};
      await H.map("floor_3", 3, ["toma"]);
      H.fight(E);
      T.B.drops.push({ type: "material", id: "mat_z1_u", qty: 1 }, { type: "material", id: "mat_z1_u", qty: 1 });
      const w0 = H.wealth(); out.exp0 = Sistem.state.roster.sora.exp;
      H.win(); T.manual(false);
      await H.wait(() => H.id("battle-result"), "panel menang");
      const w1 = H.wealth(), s = Sistem.state.roster.sora;
      out.at = performance.now(); out.log = H.log.slice(); out.text = H.id("battle-result").textContent; out.big = H.id("battle-result").className;
      out.face = !!document.querySelector("#battle-result .win-face"); out.panelHidden = !H.shown(H.id("battle-panel"));
      out.coins = w1.coins - w0.coins; out.mat = (w1.mat.mat_z1_u || 0) - (w0.mat.mat_z1_u || 0); out.sora = { lv: s.lv, exp: s.exp }; out.lvlExp = Sistem.expToNextLevel ? Sistem.expToNextLevel(s.lv) : 0;
      return out;
    }, [WOLF, RAIDER]);
    await t.page.waitForTimeout(900);
    await t.shot("menang_biasa");
    const e = await t.ev(async () => {
      const H = __u; await H.wait(() => H.fin.length, "onFinish"); const at = performance.now(); await H.sleep(300);
      return { n: H.fin.length, sum: H.fin[0][1].summary, at, toasts: H.toasts, wins: H.wins };
    });
    const s = e.sum;
    t.check("Hasil diterapkan dan tersimpan sebelum panel, onFinish sesudahnya", r.log.indexOf("save") !== -1 && r.log.indexOf("save") < r.log.indexOf("panel") && !r.log.includes("onFinish"), r.log);
    t.check("summary sama dengan perubahan state (koin, material, EXP Sora)", s.coins === r.coins && s.coins > 0 && s.items.length === 1 && s.items[0].qty === r.mat && r.mat >= 2 && s.exp === r.sora.exp - r.exp0 && s.sora.exp === r.sora.exp && s.sora.lv === r.sora.lv && s.sora.expNext > 0, [s, r]);
    t.check("Isi panel: Menang, EXP, koin, nama resmi; tanpa nilai kosong, tanpa potret", /Menang/.test(r.text) && r.text.includes("+" + s.exp + " EXP") && r.text.includes("+" + s.coins) && r.text.includes("Bijih Besi Padang") && !/Tertinggal|undefined/.test(r.text) && !r.face && /thin/.test(r.big) && r.panelHidden, r);
    t.check("Tertutup sendiri sekitar 3 detik, onFinish tepat sekali, satu panel", e.at - r.at > 2300 && e.at - r.at < 4500 && e.n === 1 && e.wins === 1, [e.at - r.at, e.n, e.wins]);
    t.check("Tanpa toast ganda", !e.toasts.length, e.toasts);
  },

  async "Menang bos"(t) {
    await t.ev(async () => {
      const H = __u;
      await H.map("floor_3", 3);
      for (const k in AeternaData.CONSUMABLES) Sistem.state.inventory.bag[k] = 10;
      H.fight([{ bossId: "boss_l10", level: 10 }], { isBoss: true, canFlee: false });
      H.T.B.drops.push({ type: "consumable", id: "potion", qty: 2 });
      H.win(); H.T.manual(false);
      await H.wait(() => H.id("battle-result"), "panel menang bos");
      H.id("battle-result").click(); // di dalam 0,4 detik pertama
    });
    await t.page.waitForTimeout(3600);
    const r = await t.ev(() => ({ up: !!__u.id("battle-result"), n: __u.fin.length, cls: __u.id("battle-result").className, text: __u.id("battle-result").textContent,
      img: document.querySelector("#battle-result .win-face").getAttribute("src"), imgOk: document.querySelector("#battle-result .win-face").naturalWidth > 0, sum: __u.fin.length }));
    await t.shot("menang_bos");
    const e = await t.ev(async () => { const H = __u; H.id("battle-result").click(); await H.wait(() => H.fin.length, "onFinish"); return { n: H.fin.length, up: !!H.id("battle-result"), left: H.fin[0][1].summary.leftBehind, old: H.fin[0][1].leftBehind, toasts: H.toasts }; });
    t.check("Pita besar dengan potret senyum, menunggu ketukan; ketukan 0,4 detik pertama diabaikan", r.up && r.n === 0 && /big/.test(r.cls) && /sora_senyum/.test(r.img) && r.imgOk, r);
    t.check("Diketuk: tertutup, onFinish sekali", e.n === 1 && !e.up, e);
    t.check("Tas penuh: tertinggal tampil di panel, bukan toast", J(e.left) === J([{ name: "Ramuan Embun Padang", qty: 2 }]) && r.text.includes("Tertinggal, tas penuh: Ramuan Embun Padang x2") && !e.toasts.some((x) => /Tas penuh/.test(x)), [e, r.text]);
  },

  async "Kalah"(t) {
    const a = await t.ev(async () => {
      const H = __u, T = H.T, out = {};
      await H.map("floor_3", 3, ["toma", "nata", "shiori"]);
      Roaming._test.useObject(Roaming.getMapInfo().objects.find((o) => o.type === "MONSTER" && o.visible).id); await H.wait(() => T.B.active && T.B.phase !== "ENDED", "laga"); T.manual(true);
      const at = performance.now(); T.killAllies(); T.manual(false); // jeda dihitung sejak kalah, bukan sesudah sleep (molor saat mesin sibuk)
      await H.sleep(200); const early = document.querySelectorAll("#battle-actions button");
      out.early = [...early].map((b) => b.disabled); out.text = H.id("battle-actions").textContent;
      await H.wait(() => H.id("battle-retry"), "tombol kalah"); out.ms = performance.now() - at;
      out.enabled = !H.id("battle-retry").disabled && !H.id("battle-withdraw").disabled; out.sizes = ["battle-retry", "battle-withdraw"].map((x) => H.box(H.id(x)).h);
      out.party = H.shown(H.id("battle-party"));
      return out;
    });
    await t.page.waitForTimeout(700);
    await t.shot("kalah");
    const b = await t.ev(async () => {
      const H = __u, T = H.T, out = {};
      H.id("battle-retry").click(); out.retry = [T.B.active, T.B.phase !== "ENDED", T.B.allies.every((x) => x.hp > 0), H.id("battle-panel").classList.contains("lose")];
      T.manual(true); T.killAllies(); T.manual(false); await H.wait(() => H.id("battle-withdraw"), "kalah lagi");
      H.id("battle-withdraw").click(); await H.sleep(60); out.ask = document.querySelector("#sheet-body").innerText;
      H.sureYes().no.click(); await H.sleep(60);
      out.cancel = [T.B.active, !!H.id("battle-withdraw"), H.id("battle-withdraw").offsetParent !== null, H.log.includes("onFinish"), Roaming.getState().mapId];
      H.log.length = 0; H.toasts.length = 0;
      H.id("battle-withdraw").click(); await H.sleep(60); const at = performance.now(); H.sureYes().yes.click();
      await H.wait(() => H.id("defeat-notice"), "layar Mundur");
      out.behind = { map: Roaming.getState().mapId, hold: Roaming.getState().hold, log: H.log.slice(), text: H.id("defeat-notice").innerText, bg: getComputedStyle(H.id("defeat-notice")).backgroundColor };
      const saved = JSON.parse(localStorage.getItem("aeterna_pwa_save_v3")); out.save = J2(saved);
      const s = Sistem.state.roster.sora; out.hp = [s.hp, Math.ceil(s.maxHp / 2)];
      await H.wait(() => !H.id("defeat-notice"), "layar Mundur selesai"); out.ms = performance.now() - at; await H.free();
      out.log = H.log.slice(); out.toasts = H.toasts.slice();
      return out;
      function J2(x) { const w = (x.state || x).world; return { loc: w.locationType, map: w.townMapId || w.mapId || w.safeMapId || "", floor: w.floor, hp: (x.state || x).roster.sora.hp, all: JSON.stringify(w).includes("village_3") }; }
    });
    t.check("Layar kalah: judul, dua tombol, tombol baru aktif sekitar 1 detik, tanpa panel regu", J(a.early) === "[true,true]" && /Kalah/.test(a.text) && /Seluruh regu tumbang/.test(a.text) && /Mundur: kembali ke tempat aman, HP dan FP pulih 50%/.test(a.text) && a.ms > 600 && a.ms < 2500 && a.enabled && a.sizes.every((h) => h >= 44) && !a.party, a);
    t.check("Ulangi: laga dimulai lagi", J(b.retry) === "[true,true,true,false]", b.retry);
    t.check("Mundur bertanya; batal kembali ke layar kalah tanpa hasil", /Mundur ke tempat aman\? HP dan FP pulih 50%, tanpa kehilangan barang\./.test(b.ask) && J(b.cancel) === '[true,true,true,false,"floor_3"]', [b.ask, b.cancel]);
    t.check("Mundur lanjut: layar hitam dulu, peta dan save sudah pindah di baliknya, kendali ditahan", b.behind.map === "village_3" && b.behind.hold && b.behind.bg === "rgb(0, 0, 0)" && b.behind.log.indexOf("notice:VILLAGE") !== -1 && b.behind.log.indexOf("notice:VILLAGE") < b.behind.log.indexOf("start") && b.behind.log.lastIndexOf("save") > b.behind.log.indexOf("start") && b.save.all && b.save.hp === b.hp[0] && b.hp[0] === b.hp[1], [b.behind, b.save, b.hp]);
    t.check("Kalimat desa dan baris pemulihan", /Aku siuman di kamar penginapan desa\. Napasku mulai teratur lagi\./.test(b.behind.text) && /HP dan FP pulih 50%/.test(b.behind.text), b.behind.text);
    t.check("Sekitar 3 detik; onDone sekali, ENTER_MAP sesudahnya", b.ms > 2500 && b.ms < 4500 && b.log.filter((x) => /^onDone/.test(x)).length === 1 && b.log.filter((x) => /^ENTER_MAP/.test(x)).length === 1 && b.log.indexOf("ENTER_MAP:village_3") > b.log.indexOf("onDone:village_3"), [b.ms, b.log]);
    t.check("Tanpa toast tersadar", !b.toasts.some((x) => /tersadar|tumbang/i.test(x)), b.toasts);
  },

  async "Titik kalah dan kalah naskah"(t) {
    const r = await t.ev(async () => {
      const H = __u, T = H.T, out = {};
      await H.map("floor_3", 3);
      const D = AeternaData.DEFEAT_TEXTS;
      const key = (id, p) => { const x = Sistem.getDefeatPoint(id ? id : p); return x && x.messageKey; };
      out.keys = ["floor_1", "floor_3", "town_z1", "village_3", "test_obj"].map((x) => key(x));
      out.maps = Object.keys(AeternaMaps).filter((k) => !/^test_/.test(k) && AeternaMaps[k] && /DUNGEON_L5|LABYRINTH/.test(AeternaMaps[k].mapType)).map((k) => [AeternaMaps[k].mapType, key(k)]);
      out.texts = Object.keys(D).join();
      let n = 0; UI.showDefeatNotice({ messageKey: "", zone: 1 }, () => n++); out.empty = [n, !!H.id("defeat-notice")];
      UI.showDefeatNotice({ messageKey: "TOWN", zone: 1 }, () => n++); out.town = H.id("defeat-notice").innerText; await H.sleep(400); H.id("defeat-notice").click(); await H.sleep(3200); out.tap = [n, !!H.id("defeat-notice")];
      // Naskah tanpa nextLose
      AeternaStory._ru2 = { a: [{ type: "battle", encounter: { isBoss: false, canFlee: false, enemies: [{ speciesId: "mon_z1_wolf", level: 1 }] } }] };
      // Pemicu asli: ENTER_MAP mengantre di Cerita sampai layar Mundur selesai.
      Cerita.trigger = (ev, cb) => H.realTrigger.call(Cerita, ev, (i) => { H.log.push(ev.type + ":" + ev.mapId); cb(i); });
      H.log.length = 0; const done = [];
      Cerita.play("_ru2", "a", (i) => { H.log.push("adegan"); done.push(i); });
      await H.wait(() => T.B.active && T.B.phase !== "ENDED", "laga naskah"); T.manual(true); T.killAllies(); T.manual(false); await H.wait(() => H.id("battle-withdraw"), "tombol");
      H.id("battle-withdraw").click(); await H.sleep(60); H.sureYes().yes.click(); await H.wait(() => H.id("defeat-notice"), "layar Mundur naskah");
      out.sBehind = [done.length, Roaming.getState().mapId]; await H.wait(() => done.length, "adegan"); await H.free(); out.s = [done.length, !!done[0].relocated, !!done[0].defeated]; out.log = H.log.filter((x) => /notice|onDone|adegan|ENTER|start/.test(x));
      delete AeternaStory._ru2;
      return out;
    });
    t.check("messageKey: kota, desa, peta uji kosong", J(r.keys) === '["TOWN","VILLAGE","TOWN","VILLAGE",""]', r.keys);
    t.check("messageKey: Dungeon L5 dan Labirin", r.maps.length >= 2 && r.maps.every((m) => m[1] === (m[0] === "LABYRINTH" ? "LABYRINTH_STAIRS" : "DUNGEON_GATE")), r.maps);
    t.check("messageKey kosong langsung onDone; ketuk = lewati, onDone tetap sekali", J(r.empty) === "[1,false]" && /Kota Firstbell/.test(r.town) && J(r.tap) === "[2,false]", r);
    t.check("Kalah di naskah: pindah di balik layar hitam, adegan ditutup sesudah onDone, sekali", J(r.sBehind) === '[0,"village_3"]' && J(r.s) === "[1,true,true]" && r.log.indexOf("notice:VILLAGE") < r.log.indexOf("start") && r.log.indexOf("onDone:village_3") < r.log.indexOf("adegan") && r.log.indexOf("adegan") < r.log.indexOf("ENTER_MAP:village_3"), r);
  },

  async "Trap Zone dan peti jebakan"(t) {
    const run = (trap) => t.ev(async (id) => {
      const H = __u, T = H.T, out = {};
      await H.map("test_obj", 1);
      const n = AeternaMaps.test_obj.objects.find((o) => o.id === id).waves.length, w0 = H.wealth(), e0 = Sistem.state.roster.sora.exp;
      let sum = null; const real = UI.battleResult; UI.battleResult = (s, o, cb) => { sum = s; return real(s, o, cb); };
      Roaming._test.useObject(id, { stepped: true }); let last = -1;
      for (let i = 0; i < n; i++) {
        await H.wait(() => T.B.active && T.B.phase !== "ENDED" && T.B.sessionId !== last, "gelombang " + i); last = T.B.sessionId; T.manual(true);
        if (i) out.before = [H.wins, H.wealth().coins === w0.coins]; H.win(); T.manual(false);
      }
      await H.wait(() => H.id("battle-result"), "panel jebakan"); const w1 = H.wealth(); out.used = Sistem.isObjectUsed("test_obj", id);
      out.sum = [sum.coins, w1.coins - w0.coins, sum.exp, Sistem.state.roster.sora.exp - e0]; out.n = n; await H.sleep(450); H.id("battle-result").click();
      await H.wait(() => UI.getScreen() === "ROAMING", "peta"); await H.sleep(700);
      out.wins = H.wins; out.labels = [...document.querySelectorAll(".loot-row")].map((x) => x.textContent); await H.free(); out.toasts = H.toasts.slice(); UI.battleResult = real;
      return out;
    }, trap);
    const a = await run("trap_test_obj_wave"), b = await run("uji_trap_test_obj_chest");
    t.check("Trap Zone: satu panel sesudah gelombang terakhir, jumlah semua gelombang", a.n >= 2 && a.wins === 1 && J(a.before) === "[0,true]" && a.used && a.sum[0] > 0 && a.sum[0] === a.sum[1] && a.sum[2] === a.sum[3], a);
    t.check("Peti jebakan: panel, lalu peta, lalu label isi peti", b.wins === 1 && b.sum[0] === b.sum[1] && b.labels[0] === "+80 Koin" && b.labels[1] === "Ramuan Embun Padang", b);
    t.check("Tanpa toast hasil laga atau isi peti", !a.toasts.concat(b.toasts).some((x) => /EXP|Koin|Peti dibuka|Menang/i.test(x)), a.toasts.concat(b.toasts));
  },

  async "Naik level"(t) {
    const a = await t.ev(async () => {
      const H = __u, T = H.T, out = {}, st = () => { const d = Sistem.getDerivedStats("sora"); return { hp: d.maxHp, atk: d.atk, def: d.def }; };
      await H.map("floor_3", 3, ["toma", "nata"]);
      Sistem.state.world.activeParty = ["sora", "toma"]; // Nata sudah direkrut tetapi tidak ikut
      const lv = () => ["sora", "toma", "nata"].map((c) => Sistem.state.roster[c].lv);
      out.lv0 = lv(); out.before = st();
      const M = "mq_z1_intro_hunt"; Sistem.startQuest(M); H.log.length = 0;
      H.fight([{ speciesId: "mon_z1_wolf", level: 1 }]); T.B.expTotal = 400; const bump = Sistem.applyBattleResult;
      Sistem.applyBattleResult = function (r) { r.expEarned = 400; r.exp = 400; return bump.call(this, r); };
      H.win(); T.manual(false); await H.wait(() => H.id("battle-result"), "panel"); Sistem.applyBattleResult = bump;
      out.hiddenInBattle = !H.id("quest-box");
      Sistem.addExp(500, true, 1); // naik lagi sebelum layarnya sempat tampil
      UI.switchScreen("ROAMING"); Tempur.stop(); UI.switchScreen("ROAMING");
      await H.wait(() => H.id("quest-box"), "layar naik level"); out.kind = H.id("quest-box").dataset.kind; out.block = UI.isQuestBoxBlocking();
      out.after = st(); out.lv1 = lv(); out.text = H.id("quest-box").innerText.replace(/\s+/g, " "); out.log = H.log.filter((x) => /sfx|box|panel/.test(x));
      return out;
    });
    await t.page.waitForTimeout(1200);
    await t.shot("naik_level");
    const b = await t.ev(async () => {
      const H = __u, out = {};
      H.id("quest-box").click(); await H.sleep(50); out.stay = !!H.id("quest-box");
      out.seq = await H.closeBoxes();
      out.toasts = H.toasts.slice(); out.sfx = H.log.filter((x) => x === "sfx:levelup").length;
      // Naik level lewat hadiah quest
      const M = "mq_z1_dungeon_l5"; Sistem.startQuest(M);
      await H.closeBoxes();
      const lv = Sistem.state.roster.sora.lv;
      H.log.length = 0; Sistem.state.roster.sora.exp = Sistem.expToNextLevel(lv) - 1; Sistem.completeQuest(M, { source: "SCRIPT" });
      out.quest = await H.closeBoxes();
      // Ketiganya sekaligus, diantrekan terbalik
      Sistem.startQuest("mq_z1_reach_f2_village"); UI.questNotice("done", M); Sistem.addExp(3000, true, 1); out.all = await H.closeBoxes();
      out.lv = [lv, Sistem.state.roster.sora.lv]; out.inSave = /levelUps|fromLv/.test(localStorage.getItem("aeterna_pwa_save_v3"));
      // Hanya rekan
      UI.levelUpNotice([{ charId: "toma", name: "Toma", fromLv: 4, toLv: 5, statPoints: 3, sp: 1 }]); await H.wait(() => H.id("quest-box"), "rekan"); out.mate = [!!document.querySelector(".lv-hero"), H.id("quest-box").innerText.replace(/\s+/g, " ")]; await H.sleep(350); H.id("btn-quest-ok").click();
      return out;
    });
    const L = a.lv1, L0 = a.lv0;
    t.check("Ditunda selama tempur, tampil di peta, menahan gerak; SFX saat tampil", a.hiddenInBattle && a.kind === "level" && a.block && a.log.indexOf("sfx:levelup") > a.log.indexOf("box:level") - 2 && a.log.indexOf("sfx:levelup") > a.log.indexOf("panel") && b.sfx === 1, [a, b.sfx]);
    t.check("Dua kali naik digabung: Lv lama -> baru, HP, ATK, DEF sama dengan getDerivedStats", L[0] >= L0[0] + 2 && ["Lv " + L0[0] + " ▸ " + L[0], a.before.hp + " ▸ " + a.after.hp, a.before.atk + " ▸ " + a.after.atk, a.before.def + " ▸ " + a.after.def, "+" + (L[0] - L0[0]) * 3 + " poin stat", "+" + (L[0] - L0[0]) + " SP"].every((x) => a.text.includes(x)), a);
    t.check("Rekan satu baris, termasuk yang tidak ikut", L[1] > L0[1] && L[2] > L0[2] && a.text.includes("Toma Lv " + L0[1] + " ▸ " + L[1]) && a.text.includes("Nata Lv " + L0[2] + " ▸ " + L[2]), a.text);
    t.check("Hanya tombol Lanjut yang menutup; naik level sebelum quest selesai", b.stay && b.seq.join() === "level,done", b);
    t.check("Naik level lewat quest: naik level dulu, lalu quest selesai", b.lv[1] > b.lv[0] && b.quest[0] === "level" && b.quest[1] === "done", b);
    t.check("Urutan naik level, quest selesai, quest baru", b.all.join() === "level,done,new", b.all);
    t.check("Sora tidak naik: hanya baris rekan; tidak masuk save; tanpa toast Level Up", J(b.mate[0]) === "false" && /Toma Lv 4 ▸ 5/.test(b.mate[1]) && !b.inSave && !b.toasts.some((x) => /level up/i.test(x)), b);
  },

  async "Kotak quest dan label barang"(t) {
    const r = await t.ev(async () => {
      const H = __u, out = {};
      await H.map("floor_3", 3);
      const c = AeternaData.QUEST_CATALOG, main = "mq_z1_dungeon_l5", side = "brd_z1_sentinel";
      const look = (kind, id) => { const el = UI.questBand(kind, id); H.id("app").appendChild(el); const o = { t: el.querySelector("h3").textContent, h: el.querySelector("h2").textContent, gem: !!el.querySelector(".quest-gem"), align: getComputedStyle(el.querySelector(".quest-in")).textAlign, line: getComputedStyle(el.querySelector("h3")).color, text: el.textContent }; el.remove(); return o; };
      out.md = look("done", main); out.mn = look("new", main); out.sd = look("done", side); out.sn = look("new", side); out.titles = [c[main].title, c[side].title, c[main].desc];
      const rows = () => [...document.querySelectorAll(".loot-row")], texts = () => rows().map((x) => x.textContent);
      const objs = AeternaMaps.floor_3.objects, coins = objs.find((o) => o.kind === "MATERIAL" && o.loot && o.loot.coins), mat = objs.find((o) => o.kind === "MATERIAL" && o.materialId);
      Roaming._test.useObject(coins.id); await H.sleep(300); Roaming._test.useObject(mat.id); await H.sleep(200); out.glint = texts(); out.glintWant = ["+" + coins.loot.coins + " Koin", AeternaData.helpers.getMaterialName(mat.materialId) + ((mat.qty || 1) > 1 ? " x" + mat.qty : "")];
      out.pe = getComputedStyle(H.id("loot-labels")).pointerEvents; out.hold = Roaming.getState().hold; await H.sleep(1600); out.gone = rows().length;
      const chest = objs.find((o) => o.id === "obj_chest_f3_1"); Roaming._test.useObject(chest.id); await H.sleep(120); out.c1 = rows().length; await H.sleep(900); out.c3 = texts(); await H.sleep(2300); out.cGone = rows().length;
      UI.lootLabels(Sistem.grantLoot({ coins: 70, items: [{ id: "antidote", qty: 1 }, { id: "potion", qty: 2 }], materials: [{ id: "mat_z1_u", qty: 2 }, { id: "mat_z1_e", qty: 1 }], gear: ["acc_z1_r_gema"] }, "CHEST").labels, { chest: true });
      await H.sleep(1500); out.many = texts(); out.gear = rows()[0].className; const stack = Object.assign(H.box(H.id("loot-labels")), { n: "label" });
      out.clash = H.rects(["#minimap", "#roam-place", "#btn-hud-menu", "#quest-line"]).filter((x) => H.clash([stack, x]).length).map((x) => x.n); await H.sleep(700); out.gearStays = texts(); await H.sleep(2600);
      for (const k in AeternaData.CONSUMABLES) Sistem.state.inventory.bag[k] = 10;
      const w0 = H.wealth().coins, pot = objs.find((o) => o.kind === "MATERIAL" && o.loot && o.loot.items); Roaming._test.useObject(pot.id); await H.sleep(200); out.full1 = texts().concat(rows()[0].className); await H.sleep(1500);
      Roaming._test.useObject("obj_chest_f3_3"); await H.sleep(200); out.full2 = texts(); out.closed = !Sistem.isObjectUsed("floor_3", "obj_chest_f3_3") && !Sistem.isObjectUsed("floor_3", pot.id) && H.wealth().coins === w0;
      out.toasts = H.toasts.slice();
      return out;
    });
    t.check("Quest utama: emas, lambang, tengah; judul Quest utama selesai / baru", r.md.t === "Quest utama selesai" && r.mn.t === "Quest utama baru" && r.md.gem && r.mn.gem && r.md.align === "center" && r.md.line === "rgb(240, 205, 131)" && r.md.h === r.titles[0] && r.mn.text.includes(r.titles[2]) && /\+\d+ EXP/.test(r.md.text), r);
    t.check("Quest sampingan: biru, tanpa lambang, rata kiri; Quest selesai / Quest baru", r.sd.t === "Quest selesai" && r.sn.t === "Quest baru" && !r.sd.gem && r.sd.align === "left" && r.sd.line !== r.md.line && r.sd.h === r.titles[1], r);
    t.check("Kilauan: nama resmi, yang baru di bawah, hilang sendiri, tidak menahan", J(r.glint) === J(r.glintWant) && r.pe === "none" && !r.hold && r.gone === 0, r);
    t.check("Peti: satu per satu bersusun, lalu hilang", r.c1 === 1 && J(r.c3) === J(["+90 Koin", "Ramuan Embun Padang", r.c3[2]]) && r.cGone === 0, r);
    t.check("Paling banyak 4 baris + lainnya; gear bergaris tingkat dan lebih lama; tidak menutupi HUD", r.many.length === 5 && r.many[0] === "Jimat Gema Sunyi" && r.many[4] === "+2 lainnya" && r.many.includes("Ramuan Embun Padang x2") && /g-RARE/.test(r.gear) && r.gearStays.includes("Jimat Gema Sunyi") && !r.clash.length, r);
    t.check("Tas penuh: label merah untuk kilauan dan peti, isi tidak diambil", r.full1[0] === "Tas penuh" && /full/.test(r.full1[1]) && J(r.full2) === '["Tas penuh"]' && r.closed, r);
    t.check("Tanpa toast untuk isi kilauan dan peti", !r.toasts.length, r.toasts);
  },

  async "Efek Ringan"(t) {
    const r = await t.ev(async () => {
      const H = __u, still = (el) => [...el.querySelectorAll("*")].concat(el).every((x) => getComputedStyle(x).animationName === "none");
      await H.map("floor_3", 3); const out = {}; out.motion = UI.motionOff();
      H.fight([{ speciesId: "mon_z1_wolf", level: 1 }]); H.win(); H.T.manual(false); await H.wait(() => H.id("battle-result"), "panel"); out.win = still(H.id("battle-result")); Tempur.stop(); out.closed = !H.id("battle-result"); UI.switchScreen("ROAMING");
      Sistem.addExp(900); await H.wait(() => H.id("quest-box"), "level"); out.level = still(H.id("quest-box")); return out;
    });
    t.check("Reduced motion: panel menang dan naik level tanpa gerak; Tempur.stop menutup panel", r.motion && r.win && r.level && r.closed, r);
  }
};

async function roamLayout(t) {
  const r = await t.ev(async () => {
    const H = __u, out = {};
    await H.map("floor_3", 3); Sistem.startQuest("mq_z1_dungeon_l5"); await H.closeBoxes();
    const all = ["#hud .hud-me", "#quest-line", "#minimap", "#roam-place", "#btn-hud-menu", "#joy-rest", "#btn-roam-act", "#toast-root"];
    UI.toast("Contoh toast yang agak panjang supaya memakai dua baris di layar kecil.", "info"); await H.sleep(300);
    const l = H.rects(all); out.found = l.map((x) => x.n); out.clash = H.clash(l); out.outside = l.filter((x) => x.x < -1 || x.y < -1 || x.r > innerWidth + 1 || x.b > innerHeight + 1).map((x) => x.n);
    out.text = H.id("hud").innerText; out.place = H.id("roam-place").innerText; out.act = [H.box(H.id("btn-roam-act")), getComputedStyle(H.id("btn-roam-act")).borderRadius]; out.menu = H.box(H.id("btn-hud-menu"));
    const c = H.box(H.id("roaming-canvas")); out.top = c.y;
    H.id("quest-line").click(); await H.sleep(200); out.open = H.clash(H.rects(all)); return out;
  });
  await t.shot("jelajah");
  t.check("HUD lengkap, di dalam layar, tidak saling menutupi (termasuk toast)", r.found.length === 8 && !r.clash.length && !r.outside.length && !r.open.length, r);
  t.check("Peta sampai tepi atas; HP dan FP di kiri; tanpa koin; nama tempat dan waktu di kanan", r.top <= 1 && /Lv 1/.test(r.text) && (r.text.match(/\d+\/\d+/g) || []).length === 2 && !/koin/i.test(r.text) && /Lantai 3/.test(r.place) && /Pagi|Siang|Sore|Malam/i.test(r.place), r);
  t.check("Tombol Periksa bulat dan cukup besar", Math.abs(r.act[0].w - r.act[0].h) < 1 && r.act[0].h >= 44 && r.act[1] === "50%" && r.menu.h >= 44, r);
}

async function battleLayout(t) {
  const r = await t.ev(async (E) => {
    const H = __u, T = H.T, out = {};
    await H.map("floor_3", 3, ["toma", "nata", "shiori"]);
    const look = async (n) => {
      UI.switchScreen("BATTLE"); H.fight(E.slice(0, n)); T.manual(false); await H.sleep(120); T.manual(true); await H.sleep(500);
      const cv = H.box(H.id("battle-canvas")), pn = H.box(H.id("battle-panel"));
      const bars = T.B.hudRects.map((x, i) => ({ n: x.side + x.kind + i, kind: x.kind, x: cv.x + x.x, y: cv.y + x.y, r: cv.x + x.x + x.w, b: cv.y + x.y + x.h }));
      const lis = [...document.querySelectorAll("#battle-timeline li")].map((x, i) => Object.assign(H.box(x), { n: "g" + i }));
      const pm = [...document.querySelectorAll("#battle-party .pm")].map((x, i) => Object.assign(H.box(x), { n: "pm" + i }));
      return { bars: bars.filter((x) => x.kind === "bar").length, names: bars.filter((x) => x.kind === "name").length, clash: H.clash(bars), under: bars.filter((x) => x.b > pn.y || x.x < 0 || x.r > innerWidth || x.y < 0).map((x) => x.n), line: lis.length, lineClash: H.clash(lis), lineOut: lis.filter((x) => x.r > innerWidth + 1).length, pm: pm.length, pmClash: H.clash(pm), panelOut: pn.b > innerHeight + 1 };
    };
    out.a = await look(3); out.b = await look(4);
    out.big = (() => { const n = document.querySelector("#battle-timeline li.now"), o = document.querySelector("#battle-timeline li:not(.now)"); return n && o && H.box(n).w > H.box(o).w; })();
    out.lineText = H.id("battle-timeline").innerText.trim(); out.party = H.id("battle-party").innerText;
    await look(3); T.B.ctbTokens.forEach((x) => { x.av = x.unit.id === "sora" ? 0 : 100 + x.av; }); T.nextTurn(); out.phase = T.B.phase;
    await H.sleep(200); const bt = [...document.querySelectorAll("#battle-actions button")].filter(H.shown);
    out.btn = bt.map((x) => [x.innerText.split("\n")[0], Math.round(H.box(x).h), Math.round(H.box(x).w * H.box(x).h)]); return out;
  }, [WOLF, RAIDER, WOLF, RAIDER]);
  await t.shot("tempur_regu4");
  const p = await t.ev(async () => {
    const H = __u, T = H.T, foe = T.B.enemies.findIndex((x) => x.speciesId === "mon_z1_wolf");
    T.attack(foe, "mv_z1_wolf_claw", "sora"); await H.sleep(250); const el = H.id("battle-parry"); return { shown: H.shown(el), text: el && el.innerText, w: el && H.box(el).w, covered: [".pm", "#battle-actions .btn", "#battle-actions .btn:last-child"].every((q) => { const b = H.box(document.querySelector(q)); const top = document.elementFromPoint((b.x + b.r) / 2, (b.y + b.b) / 2); return el.contains(top); }) };
  });
  const ok = (x, foes) => x.bars === 4 + foes && x.names === foes && !x.clash.length && !x.under.length && !x.lineClash.length && !x.lineOut && x.pm === 4 && !x.pmClash.length && !x.panelOut;
  t.check("Regu 4 lawan 3 musuh: bilah HP dan nama semua terlihat, tanpa tumpang tindih", ok(r.a, 3), r.a);
  t.check("Regu 4 lawan 4 musuh juga", ok(r.b, 4), r.b);
  t.check("Urutan giliran berupa gambar tanpa nama, yang bergiliran paling besar; panel regu ber-HP angka", r.big && !/[a-z]{3}/i.test(r.lineText) && /\d+/.test(r.party), r);
  const names = r.btn.map((x) => x[0]);
  t.check("Tombol berbahasa Indonesia, minimal 44 px, Serang paling besar", ["Serang", "Skill", "Item", "Bertahan", "Kabur"].every((n) => names.some((x) => x.startsWith(n))) && r.btn.every((x) => x[1] >= 44) && r.btn.every((x) => x[0] === "Serang" || x[2] < r.btn.find((y) => y[0] === "Serang")[2]), r.btn);
  t.check("Saat menangkis panel diganti TANGKIS selebar layar", p.shown && /TANGKIS/.test(p.text) && p.w >= 320 && p.covered, p);
}

(async () => {
  const srv = await serve(), base = "http://127.0.0.1:" + srv.address().port + "/";
  const browser = await chromium.launch(), errors = [], only = process.env.RU2_ONLY;
  const run = async ([name, fn]) => {
    const m = /360x(\d+)/.exec(name), lines = [];
    const ctx = await browser.newContext({ viewport: { width: 360, height: m ? Number(m[1]) : 760 }, deviceScaleFactor: SHOTS ? 2 : 1, serviceWorkers: "block", reducedMotion: name === "Efek Ringan" ? "reduce" : "no-preference" });
    const page = await ctx.newPage();
    page.on("console", (c) => { if (c.type() === "error" && !/Failed to load resource|AudioContext/.test(c.text())) errors.push(name + ": " + c.text()); });
    page.on("pageerror", (e) => errors.push(name + ": " + (e.stack || e)));
    const t = {
      page, ev: (f, a) => page.evaluate(f, a),
      check: (n, cond, info) => { total++; if (!cond) fails++; lines.push((cond ? "  LULUS " : "  GAGAL ") + n + (cond ? "" : "  -> " + String(J(info)).slice(0, 1500))); },
      shot: (n) => SHOTS && !(m && m[1] !== "760") ? page.screenshot({ path: path.join(SHOTS, "ru2_" + n + ".png") }) : null
    };
    try {
      await page.goto(base);
      await page.waitForFunction(() => window.UI && window.Roaming && window.Tempur && window.Sistem && window.Cerita);
      await page.evaluate(helpers);
      await fn(t);
    } catch (e) { t.check(name + " selesai tanpa berhenti di tengah", false, String(e.message || e).slice(0, 400)); }
    await ctx.close();
    console.log(name + "\n" + lines.join("\n"));
  };
  // Tiga halaman sekaligus: cukup cepat tanpa membuat bingkai tersendat.
  const queue = Object.entries(sections).filter((s) => !only || new RegExp(only).test(s[0]));
  await Promise.all([1, 2, 3].map(async () => { while (queue.length) await run(queue.shift()); }));
  console.log("Umum");
  total++; if (errors.length) fails++;
  console.log((errors.length ? "  GAGAL " : "  LULUS ") + "Tanpa galat konsol" + (errors.length ? "  -> " + J(errors.slice(0, 5)) : ""));
  const build = require("./bantu_uji_umum.js").buildMin(87); total++; if (!build) fails++;
  console.log((build ? "  LULUS " : "  GAGAL ") + "BUILD sah, minimal v3.13-87");
  console.log("\nHasil: " + (total - fails) + "/" + total + " lulus.");
  await browser.close(); srv.close();
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
