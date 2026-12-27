/* Uji otomatis TU-4b bagian 2: hadiah quest utama, 14 quest sampingan, dan aturan Papan Quest.
 * A-C diuji di Node (Sistem asli); D memeriksa panel Papan Quest dan kotak hadiah di browser.
 * Jalankan dari akar repo:  node tests/quest_uji.js   (Playwright + Chromium)
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp" };
const J = JSON.stringify;
const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}

const store = {};
global.window = global;
global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
require(path.join(ROOT, "js/data_master.js"));
require(path.join(ROOT, "js/sistem.js"));
const D = window.AeternaData, S = window.Sistem, CAT = D.QUEST_CATALOG;
const ids = (mapId) => S.getAvailableBoardQuests(mapId).map((q) => q.id);
function fresh(mapType, floor, highest) {
  S.newGame();
  S.state.world.highestFloor = highest || floor || 1;
  if (mapType) S.setLocation({ floor, zone: 1, locationType: mapType });
  return S.state;
}
const act = (id) => S.state.quests.active.find((q) => q.id === id);

console.log("A. Hadiah quest utama");
const EXP = { mq_z1_f3_clear_north: 100, mq_z1_f4_clear_gate: 150, mq_z1_dungeon_l5: 300, mq_z1_f6_rescue: 300,
  mq_z1_f7_clear_pass: 350, mq_z1_f8_duel: 350, mq_z1_f9_crisis: 450, mq_z1_labyrinth_l10: 500 };
Object.keys(EXP).forEach((id) => check(id + " EXP " + EXP[id], CAT[id].rewards.exp === EXP[id] && CAT[id].rewards.coins > 0));
const mq = Object.values(CAT).filter((q) => q.id.startsWith("mq_"));
check("37 quest utama, total EXP 2675", mq.length === 37 && mq.reduce((a, q) => a + (q.rewards.exp || 0), 0) === 2675);
check("setFlag dungeon_l5 tetap", CAT.mq_z1_dungeon_l5.rewards.setFlag === "L5_BOSS_CLEARED");
[["mq_z1_dungeon_l5", "wpn_z1_r_sword", "weapon"], ["mq_z1_labyrinth_l10", "arm_z1_r_armor", "armor"]].forEach(([id, base, slot]) => {
  fresh(); S.completeQuest(id, { source: "SCRIPT" });
  const g = S.state.inventory.gearBag.find((x) => x.baseId === base);
  check(id + " memberi " + base + " (RARE, " + slot + ")", g && g.grade === "RARE" && g.slot === slot, g);
});

console.log("B. 14 quest sampingan");
// id: board, minFloor, target, objective (nama spesies / "zone" / "md"), koin, exp, barang, mat_z1_e
const SPEC = [
  ["brd_z1_hunt", "town_z1", 1, 4, "wolf", 40, 50, { potion: 1 }],
  ["brd_z1_raider", "town_z1", 2, 4, "raider", 60, 70],
  ["brd_z1_slime", "town_z1", 2, 5, "slime", 75, 90, { potion: 1 }],
  ["brd_z1_sentinel", "town_z1", 3, 3, "sentinel", 100, 110, { potion: 1 }, 1],
  ["brd_z1_sweep_mid", "town_z1", 4, 8, "zone", 120, 130, { potion: 1 }, 1],
  ["brd_z1_vanguard_cull", "town_z1", 6, 12, "zone", 150, 160, { potion: 2 }, 2],
  ["sq_z1_f2_slime", "village_2", 0, 3, "slime", 30, 30, { antidote: 1 }],
  ["sq_z1_f3_sentinel", "village_3", 0, 2, "sentinel", 45, 40, { potion: 1 }],
  ["sq_z1_f3_lair", "village_3", 0, 1, "md", 60, 60, { potion: 1 }],
  ["sq_z1_f4_wolf", "village_4", 0, 4, "wolf", 60, 60, { bandage: 1 }],
  ["sq_z1_f6_raider", "village_6", 0, 5, "raider", 75, 70, { smoke_bomb: 1 }],
  ["sq_z1_f7_sentinel", "village_7", 0, 4, "sentinel", 90, 90, { potion: 1, bandage: 1 }],
  ["sq_z1_f8_slime", "village_8", 0, 5, "slime", 105, 100, { potion: 1, antidote: 1 }],
  ["sq_z1_f9_clear", "village_9", 0, 6, "zone", 120, 120, { potion: 2 }, 2]
];
check("tepat 14 quest BOARD, brd_z1_herb hilang",
  Object.values(CAT).filter((q) => q.type === "BOARD").length === 14 && !CAT.brd_z1_herb);
SPEC.forEach(([id, board, minF, target, obj, coins, exp, items, mat]) => {
  const q = CAT[id], floor = board === "town_z1" ? 1 : Number(board.split("_")[1]);
  const o = obj === "zone" ? { kind: "KILL", zone: 1 } : obj === "md" ? { kind: "CLEAR", mdId: "md_z1_1" }
    : { kind: "KILL", speciesId: "mon_z1_" + obj };
  const r = q.rewards, got = {};
  (r.items || []).forEach((it) => { got[it.id] = it.qty; });
  check(id + ": data", q.type === "BOARD" && q.zone === 1 && q.autoComplete === false && q.board === board &&
    (q.minFloor || 0) === minF && q.target === target && J(q.objective) === J(o) && r.coins === coins && r.exp === exp &&
    J(got) === J(items || {}) && ((r.materials || {}).mat_z1_e || 0) === (mat || 0) && q.title && q.desc &&
    (board === "town_z1" ? !q.giver : q.giver === "npc_elder_f" + floor && q.desc.endsWith("lalu ambil hadiah di papan quest desa.")), q);
  // Alur penuh: ambil, penuhi, klaim di papannya.
  fresh(board === "town_z1" ? "TOWN" : "VILLAGE", floor, 9);
  const started = S.startQuest(id);
  for (let i = 0; i < target; i++) {
    if (obj === "md") S.markDungeonCleared("md_z1_1");
    else S.recordEvent({ type: "ENEMY_DEFEATED", zone: 1, speciesId: "mon_z1_" + (obj === "zone" ? "wolf" : obj) });
  }
  const before = S.state.world.coins, done = S.completeQuest(id);
  check(id + ": ambil, penuhi, klaim", started.ok && done.ok && S.state.world.coins === before + coins, { started, done });
});

console.log("C. Aturan papan");
fresh("TOWN", 1, 1);
check("lantai 1: kota hanya Serigala", J(ids()) === J(["brd_z1_hunt"]), ids());
S.state.world.highestFloor = 3;
check("lantai 3: empat quest kota", ids().length === 4, ids());
S.state.world.highestFloor = 9;
check("lantai 9: enam quest kota", ids().length === 6, ids());
check("mapId eksplisit: desa 3", J(ids("village_3")) === J(["sq_z1_f3_sentinel", "sq_z1_f3_lair"]), ids("village_3"));
S.setLocation({ floor: 2, zone: 1, locationType: "FLOOR" });
check("di lantai terbuka: kosong", ids().length === 0 && ids("floor_2").length === 0);
const snap = J([S.state, Object.keys(CAT)]); ids(); ids("town_z1");
check("getAvailableBoardQuests hanya membaca, tanpa patrol", J([S.state, Object.keys(CAT)]) === snap && !CAT.brd_z1_patrol);
["brd_z1_hunt", "brd_z1_herb", "brd_z1_patrol"].forEach((id) => check("startQuest di luar papan ditolak: " + id, !S.startQuest(id).ok && !act(id)));
fresh("TOWN", 1, 1);
check("startQuest sebelum minFloor ditolak", !S.startQuest("brd_z1_raider").ok && !act("brd_z1_raider"));
check("startQuest quest desa di kota ditolak", !S.startQuest("sq_z1_f2_slime").ok);
S.startQuest("brd_z1_hunt");
check("aktif tidak muncul lagi", ids().length === 0);
S.updateQuestProgress("brd_z1_hunt", 4, true);
S.setLocation({ floor: 2, zone: 1, locationType: "VILLAGE" });
let res = S.completeQuest("brd_z1_hunt");
check("klaim di desa ditolak, menyebut Firstbell", !res.ok && /Firstbell/.test(res.message) && !!act("brd_z1_hunt"), res);
S.setLocation({ locationType: "TOWN", floor: 1, zone: 1 });
check("klaim di Firstbell berhasil", S.completeQuest("brd_z1_hunt").ok && ids().length === 0);
fresh("VILLAGE", 2, 2); S.startQuest("sq_z1_f2_slime"); S.updateQuestProgress("sq_z1_f2_slime", 3, true);
S.setLocation({ floor: 1, zone: 1, locationType: "TOWN" });
res = S.completeQuest("sq_z1_f2_slime");
check("klaim quest desa di kota ditolak, menyebut Desa Lantai 2", !res.ok && /Desa Lantai 2/.test(res.message), res);

console.log("C. Muat save lama");
function load(active, completed) {
  fresh(); S.save();
  const key = Object.keys(store).find((k) => /"quests"/.test(store[k])), raw = JSON.parse(store[key]);
  raw.quests = { active, completed };
  store[key] = J(raw);
  return S.load().quests;
}
let q = load([{ id: "brd_z1_hunt", type: "BOARD", title: "Pembersihan Padang Lonceng", progress: 2, target: 5 },
  { id: "brd_z1_herb", type: "BOARD", progress: 1, target: 3 }, { id: "brd_z1_patrol", type: "BOARD", progress: 0, target: 5 }],
  ["brd_z1_herb", "brd_z2_patrol", "mq_z1_f1_rescue"]);
check("herb dan patrol dibuang", q.active.length === 1 && J(q.completed) === J(["mq_z1_f1_rescue"]), q);
check("hunt aktif: judul dan target baru, progres 2/4", q.active[0].title === CAT.brd_z1_hunt.title && q.active[0].target === 4 && q.active[0].progress === 2, q.active[0]);
q = load([{ id: "brd_z1_hunt", type: "BOARD", progress: 5, target: 5 }], []);
check("progres dibatasi target", q.active[0].progress === 4, q.active[0]);
q = load([], ["brd_z1_hunt"]);
check("yang sudah selesai tetap selesai", J(q.completed) === J(["brd_z1_hunt"]) && !ids("town_z1").includes("brd_z1_hunt"));
check("BUILD sah, minimal v3.13-81", require("./bantu_uji_umum.js").buildMin(81));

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

(async () => {
  console.log("D. Panel Papan Quest (browser)");
  const srv = await startServer(), browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:" + srv.address().port + "/");
  await page.waitForFunction(() => window.Sistem && window.UI && window.AeternaData);
  const panel = (mapType, floor, highest, mode) => page.evaluate(([mapType, floor, highest, mode]) => {
    Sistem.state.world.highestFloor = highest;
    Sistem.setLocation({ floor, zone: 1, locationType: mapType });
    UI.openPanel("quest", mode);
    return document.getElementById("quest-list").innerText;
  }, [mapType, floor, highest, mode]);
  const LOCKED = "Quest baru muncul saat kamu naik lebih tinggi.";
  await page.evaluate(() => Sistem.newGame());
  let t = await panel("TOWN", 1, 1, null);
  check("kota lantai 1: Serigala + pesan terkunci", t.includes("Perburuan Serigala Padang") && !t.includes("Penertiban") && t.includes(LOCKED), t);
  t = await panel("TOWN", 1, 9, null);
  check("kota lantai 9: pesan terkunci hilang", t.includes("Pengamanan Jalur Atas") && !t.includes(LOCKED) && !t.includes("Lendir di Tepi Desa"), t);
  await page.evaluate(() => Sistem.startQuest("brd_z1_hunt"));
  t = await panel("VILLAGE", 2, 9, null);
  check("papan desa: hanya quest desa itu", t.includes("Lendir di Tepi Desa") && !t.includes("Serigala Padang") && !t.includes(LOCKED), t);
  t = await panel("VILLAGE", 2, 9, "VIEW");
  await page.evaluate(() => document.querySelector('#quest-tabs button[data-tab="BOARD"]').click());
  t = await page.evaluate(() => document.getElementById("quest-list").innerText);
  check("Quest aktif (menu cepat) tetap menampilkan semua", t.includes("Perburuan Serigala Padang"), t);
  t = await page.evaluate(() => {
    Sistem.newGame();
    UI.switchScreen("TOWN");
    document.getElementById("modal-root").hidden = true;
    Sistem.completeQuest("mq_z1_dungeon_l5", { source: "SCRIPT" });
    return new Promise((ok) => {
      const t0 = Date.now(), timer = setInterval(() => {
        const b = document.getElementById("quest-box");
        if (b && b.dataset.kind === "done") { clearInterval(timer); ok(b.innerText); }
        else if (b) document.getElementById("btn-quest-ok").click();
        else if (Date.now() - t0 > 6000) { clearInterval(timer); ok(""); }
      }, 100);
    });
  });
  check("kotak hadiah menulis nama gear, bukan ID", t.includes("Pedang") && !t.includes("wpn_z1"), t);

  console.log("E. Notif target quest");
  const MSG = (title, place) => "Target quest " + title + " terpenuhi. Klaim di Papan Quest " + place + ".";
  const notes = () => page.evaluate(() => [...document.querySelectorAll("#toast-root .toast.quest-target")].map((e) => e.textContent));
  const appear = () => page.waitForSelector(".toast.quest-target", { timeout: 3000 }).catch(() => {});
  const kill = (species, n) => page.evaluate(([species, n]) => {
    for (let i = 0; i < n; i++) Sistem.recordEvent({ type: "ENEMY_DEFEATED", zone: 1, speciesId: "mon_z1_" + species });
  }, [species, n]);
  const sleep = (ms) => page.waitForTimeout(ms);
  const clearToasts = () => page.evaluate(() => { document.getElementById("toast-root").innerHTML = ""; });
  // Tutup semua kotak quest dan jendela supaya peta bersih.
  const settle = async () => {
    for (let i = 0; i < 40; i++) {
      await page.evaluate(() => { const b = document.getElementById("btn-quest-ok"); if (b) b.click(); document.getElementById("modal-root").hidden = true; });
      await sleep(100);
    }
  };
  // Permainan baru, ambil quest di papannya [lantai, id], lalu berdiri di peta kota.
  const setup = async (list) => {
    await page.evaluate((list) => {
      Sistem.newGame();
      Sistem.state.world.highestFloor = 9;
      UI.switchScreen("TOWN");
      Sistem.startQuest("mq_z1_f3_clear_north"); // agar baris tujuan quest tampil
      list.forEach(([floor, id]) => {
        Sistem.setLocation({ floor, zone: 1, locationType: floor === 1 ? "TOWN" : "VILLAGE" });
        Sistem.startQuest(id);
      });
      Sistem.setLocation({ floor: 1, zone: 1, locationType: "TOWN" });
    }, list);
    await settle();
    await clearToasts();
  };
  await setup([[1, "brd_z1_hunt"]]);
  await kill("wolf", 3);
  await sleep(600);
  check("belum penuh: tanpa notif", !(await notes()).length);
  await page.evaluate(() => UI.switchScreen("BATTLE"));
  await kill("wolf", 1);
  await sleep(600);
  check("di dalam laga: notif ditahan", !(await notes()).length);
  await page.evaluate(() => UI.switchScreen("ROAMING"));
  await appear();
  let n = await notes();
  check("kembali ke peta: teks benar", J(n) === J([MSG("Perburuan Serigala Padang", "Firstbell")]), n);
  await sleep(400); // tunggu animasi masuk selesai
  const box = await page.evaluate(() => {
    const r = (s) => { const e = document.querySelector(s); return e && !e.hidden && e.offsetParent ? e.getBoundingClientRect() : null; };
    const t = r(".toast.quest-target"), m = r("#minimap"), l = r("#quest-line");
    return { jenis: document.querySelector(".toast.quest-target").classList.contains("success"),
      t: t && t.top, m: m && m.bottom, l: l && l.bottom };
  });
  check("jenis success", box.jenis);
  check("tidak menutupi minimap dan baris tujuan", box.m && box.l && box.t >= box.m && box.t >= box.l, box);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await sleep(4600);
  check("masih tampil mendekati detik ke-6", (await notes()).length === 1);
  await sleep(1600);
  check("hilang sendiri setelah 6 detik", !(await notes()).length);
  // P0 3.1 (RU-1): di peta SEMUA toast di bawah minimap dan baris tujuan; di layar lain kembali ke tempat bawaan.
  check("posisi toast di peta: tepat di bawah minimap dan baris tujuan", await page.evaluate(() => {
    const root = document.getElementById("toast-root"), base = root.offsetParent.getBoundingClientRect().top;
    const b = ["minimap", "quest-line"].map((id) => document.getElementById(id)).filter((e) => e && !e.hidden && e.offsetParent).map((e) => e.getBoundingClientRect().bottom - base);
    return b.length > 0 && root.style.top === Math.ceil(Math.max(...b) + 6) + "px";
  }));
  check("posisi toast kembali normal di luar peta", await page.evaluate(() => { UI.switchScreen("MENU"); UI.toast("uji"); const t = document.getElementById("toast-root"), ok = t.style.top === ""; t.innerHTML = ""; UI.switchScreen("ROAMING"); return ok; }));
  await clearToasts();
  await page.evaluate(() => UI.toast("biasa", "info"));
  await sleep(4600);
  check("toast lain tetap 4 detik", await page.evaluate(() => !document.getElementById("toast-root").children.length));
  await kill("wolf", 2);
  await page.evaluate(() => { Sistem.save(); Sistem.load(); UI.switchScreen("TOWN"); UI.openPanel("quest", "VIEW"); });
  await settle();
  check("tidak muncul lagi: kill tambahan, muat save, buka panel", !(await notes()).length);
  await setup([[1, "brd_z1_slime"], [2, "sq_z1_f2_slime"]]);
  await kill("slime", 5);
  await appear();
  await page.evaluate(() => { for (let i = 0; i < 4; i++) UI.toast("lain " + i, "info"); });
  n = await notes();
  check("dua quest sekaligus: keduanya terbaca, tidak terdesak toast lain", n.length === 2 &&
    n.includes(MSG(CAT.brd_z1_slime.title, "Firstbell")) && n.includes(MSG(CAT.sq_z1_f2_slime.title, "Desa Lantai 2")), n);
  await setup([[3, "sq_z1_f3_lair"]]);
  await page.evaluate(() => Sistem.markDungeonCleared("md_z1_1"));
  await appear();
  n = await notes();
  check("CLEAR (sarang): notif muncul", J(n) === J([MSG(CAT.sq_z1_f3_lair.title, "Desa Lantai 3")]), n);
  await setup([]);
  await page.evaluate(() => {
    ["MAIN", "BOND"].forEach((type) => {
      const id = "uji_" + type.toLowerCase();
      AeternaData.QUEST_CATALOG[id] = { id, type, title: id, target: 1, objective: { kind: "KILL", zone: 1 } };
      Sistem.startQuest(id);
    });
  });
  await settle();
  await clearToasts();
  await kill("wolf", 1);
  await sleep(1000);
  check("quest MAIN dan BOND: tanpa notif", !(await notes()).length &&
    await page.evaluate(() => Sistem.state.quests.active.filter((q) => q.id.startsWith("uji_")).map((q) => q.progress).join() === "1,1"));
  check("tanpa galat halaman", !errors.length, errors);
  await browser.close();
  srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log("\n" + (results.length - fail) + "/" + results.length + " lulus");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
