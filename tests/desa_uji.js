/* Uji otomatis kartu desa singgah (D82): Pasar dan Papan Quest di 7 desa, Tempa hanya di kota.
 * A diuji di Node (Sistem asli); B-G di browser.
 * Jalankan dari akar repo:  node tests/desa_uji.js   (Playwright + Chromium)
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

const VILLAGES = [2, 3, 4, 6, 7, 8, 9];
const QUESTS = {
  2: ["sq_z1_f2_slime"], 3: ["sq_z1_f3_sentinel", "sq_z1_f3_lair"], 4: ["sq_z1_f4_wolf"], 6: ["sq_z1_f6_raider"],
  7: ["sq_z1_f7_sentinel"], 8: ["sq_z1_f8_slime"], 9: ["sq_z1_f9_clear"]
};
const PLACE = (f) => S.getSafeMapInfo("village_" + f).name;

console.log("A. Tempa hanya di kota (Sistem)");
S.newGame();
S.state.world.coins = 99999;
["u", "e", "l"].forEach((k) => S.addMaterial(1, k, 50));
const made = S.forgeGear({ grade: "UNCOMMON", zone: 1, slot: "weapon", subtype: "sword" });
check("kota: tempa berhasil", made.ok, made);
["VILLAGE", "FLOOR", "DUNGEON_L5", "MINI_DUNGEON", "LABYRINTH"].forEach((type) => {
  S.setLocation({ floor: 3, zone: 1, locationType: type });
  const coins = S.state.world.coins, n = S.state.inventory.gearBag.length;
  const can = S.canForgeGear("UNCOMMON", 1, true), f = S.forgeGear({ grade: "UNCOMMON", zone: 1, slot: "weapon", subtype: "sword" });
  const r = S.reinforceGear(made.item.uid);
  const msg = "Tempa hanya bisa dilakukan di kota.";
  check(type + ": canForgeGear, forgeGear, reinforceGear menolak tanpa biaya",
    !can.ok && can.reason === msg && !f.ok && f.message === msg && !r.ok && r.message === msg &&
    S.state.world.coins === coins && S.state.inventory.gearBag.length === n && !made.item.reinforce, { can, f, r });
});
S.setLocation({ floor: 1, zone: 1, locationType: "TOWN" });
check("kembali ke kota: reinforce berhasil", S.reinforceGear(made.item.uid).ok);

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
  const srv = await startServer(), browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  const url = "http://127.0.0.1:" + srv.address().port + "/";
  const ready = () => page.waitForFunction(() => window.Sistem && window.UI && window.Roaming && window.AeternaData);
  await page.goto(url);
  await ready();
  const sleep = (ms) => page.waitForTimeout(ms);
  // Tutup kotak quest dan balon supaya peta bisa dipakai.
  const settle = () => page.evaluate(async () => {
    for (let i = 0; i < 30; i++) {
      const b = document.getElementById("btn-quest-ok");
      if (b) b.click();
      else if (i > 3) break;
      await new Promise((ok) => setTimeout(ok, 120));
    }
    document.getElementById("modal-root").hidden = true;
  });
  const enter = async (mapType, floor, spawn) => {
    await settle();
    await page.evaluate(([mapType, floor, spawn]) => {
      Sistem.state.world.highestFloor = Math.max(9, Sistem.state.world.highestFloor);
      UI.closeModal && UI.closeModal();
      UI.switchScreen("ROAMING");
      Roaming.start({ floor, zone: 1, mapType, spawn });
    }, [mapType, floor, spawn || undefined]);
    await sleep(250);
  };
  // Sel pijak pemain di sebuah layanan: yang menempel tapak bangunannya, setingkat, dan tercapai dari titik muncul.
  const standAt = (info, o) => {
    const seen = new Set(), s = info.spawns.default, queue = [[s.c, s.r]], stair = (c, r) => info.stairs.some((x) => x.c === c && x.r === r);
    seen.add(s.c + "," + s.r);
    while (queue.length) {
      const [c, r] = queue.shift();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dc, dr]) => {
        const C = c + dc, R = r + dr, k = C + "," + R;
        if (seen.has(k) || (info.walkable[R] || "")[C] !== ".") return;
        if (info.heights[R][C] !== info.heights[r][c] && !(dr === -1 && stair(c, r)) && !(dr === 1 && stair(C, R))) return;
        seen.add(k);
        queue.push([C, R]);
      });
    }
    const left = o.c - Math.floor(o.foot.w / 2), cells = [];
    for (let i = 0; i < o.foot.h; i++) cells.push([left - 1, o.r - i, "RIGHT"], [left + o.foot.w, o.r - i, "LEFT"]);
    for (let i = 0; i < o.foot.w; i++) cells.push([left + i, o.r + 1, "UP"], [left + i, o.r - o.foot.h, "DOWN"]);
    const at = cells.find(([c, r]) => seen.has(c + "," + r) && info.heights[r][c] === info.heights[o.r][o.c]);
    return { seen, at: at && { col: at[0], row: at[1], dir: at[2] } };
  };
  // Menekan tombol aksi peta di sel yang menempel bangunannya (jalur pemain sungguhan).
  const press = async (floor, id) => {
    const info = await page.evaluate(() => Roaming.getMapInfo());
    await enter("VILLAGE", floor, standAt(info, info.objects.find((x) => x.id === id)).at);
    await settle();
    await page.evaluate(() => { document.getElementById("modal-root").hidden = true; Roaming.resume(); });
    await page.waitForFunction(() => !document.getElementById("btn-roam-act").disabled, null, { timeout: 5000 }).catch(() => {});
    return page.evaluate(async () => {
      const btn = document.getElementById("btn-roam-act"), label = btn.textContent;
      btn.click();
      for (let i = 0; i < 50 && document.getElementById("modal-root").hidden; i++) await new Promise((ok) => setTimeout(ok, 60));
      const shown = [...document.querySelectorAll("#sheet-body .panel")].filter((p) => !p.hidden).map((p) => p.id);
      return {
        label, open: !document.getElementById("modal-root").hidden, shown,
        title: document.getElementById("sheet-title").textContent,
        tabs: [...document.querySelectorAll("#market-tabs button")].filter((b) => !b.hidden).map((b) => b.dataset.tab),
        on: (document.querySelector("#market-tabs button.on") || { dataset: {} }).dataset.tab
      };
    });
  };
  const list = () => page.evaluate(() => document.getElementById("quest-list").innerText);
  const clickRow = (title, label) => page.evaluate(([title, label]) => {
    const li = [...document.querySelectorAll("#quest-list li")].find((x) => x.querySelector("b") && x.querySelector("b").textContent === title);
    const b = li && [...li.querySelectorAll("button")].find((x) => x.textContent === label);
    if (b) b.click();
    return Boolean(b);
  }, [title, label]);

  console.log("B. Dua objek di 7 desa");
  await page.evaluate(() => Sistem.newGame());
  for (const f of VILLAGES) {
    // Semua lantai terbuka + flag kosong = tampilan terpadat pertama kali tiba.
    await enter("VILLAGE", f);
    const info = await page.evaluate(() => Roaming.getMapInfo());
    const m = info.objects.find((o) => o.id === "obj_fac_market_v" + f);
    const q = info.objects.find((o) => o.id === "obj_fac_quest_v" + f);
    // Bangunan bertapak 3x2 dan padat: "tercapai" = dari sel penempelnya; "di luar jalan" = tidak ada selnya yang
    // menutup titik muncul, dan gerbang desa tetap tercapai.
    const foot = (o) => { const out = []; for (let y = 0; y < o.foot.h; y++) for (let x = 0; x < o.foot.w; x++) out.push((o.c - Math.floor(o.foot.w / 2) + x) + "," + (o.r - y)); return out; };
    const taken = new Set(info.objects.filter((o) => o !== m && o !== q && o.visible).flatMap(foot));
    const gate = info.objects.find((o) => o.type === "VILLAGE_EXIT");
    const good = (o) => {
      if (!o) return false;
      const { seen, at } = standAt(info, o);
      return Boolean(at) && foot(o).every((k) => !taken.has(k) && Object.values(info.spawns).every((s) => s.c + "," + s.r !== k)) && seen.has(gate.c + "," + (gate.r - 1));
    };
    check("desa " + f + ": Pasar dan Papan Quest ada, tercapai, di luar jalan, tidak bertumpuk",
      good(m) && good(q) && !foot(m).some((k) => foot(q).includes(k)) && !info.objects.some((o) => /forge/.test(o.id)), { m, q });
    const pm = await press(f, "obj_fac_market_v" + f);
    check("desa " + f + ": Pasar membuka panel market tab Beli tanpa Tempa",
      pm.open && J(pm.shown) === J(["panel-market"]) && pm.on === "PASAR" && pm.tabs.includes("JUAL") && !pm.tabs.includes("TEMPA"), pm);
    const pq = await press(f, "obj_fac_quest_v" + f);
    check("desa " + f + ": Papan Quest membuka panel quest",
      pq.open && J(pq.shown) === J(["panel-quest"]) && pq.title === "Papan Quest", pq);
  }

  console.log("C. Ambil, progres, klaim");
  for (const f of VILLAGES) {
    await page.evaluate(() => Sistem.newGame());
    await enter("VILLAGE", f);
    await press(f, "obj_fac_quest_v" + f);
    let t = await list();
    const others = VILLAGES.filter((x) => x !== f).flatMap((x) => QUESTS[x]).concat(["brd_z1_hunt"]);
    check("desa " + f + ": hanya quest desa ini, tanpa bicara dengan Sesepuh",
      QUESTS[f].every((id) => t.includes(CAT[id].title)) && !others.some((id) => t.includes(CAT[id].title)) &&
      !t.includes("Quest baru muncul"), t);
    for (const id of QUESTS[f]) {
      const took = await clickRow(CAT[id].title, "Ambil");
      t = await list();
      check(id + ": diambil, progres 0, belum ada Klaim",
        took && t.includes("Progres: 0/" + CAT[id].target) && !(await clickRow(CAT[id].title, "Klaim")), t);
      const res = await page.evaluate((id) => {
        const o = AeternaData.QUEST_CATALOG[id].objective, n = AeternaData.QUEST_CATALOG[id].target;
        if (o.kind === "CLEAR") Sistem.markDungeonCleared(o.mdId);
        else for (let i = 0; i < n; i++) Sistem.recordEvent({ type: "ENEMY_DEFEATED", zone: 1, speciesId: o.speciesId || "mon_z1_wolf" });
        const q = Sistem.state.quests.active.find((x) => x.id === id);
        const out = { progress: q && q.progress };
        // Papan lain: desa lain dan kota.
        const here = Sistem.state.world.floor;
        Sistem.setLocation({ floor: here === 2 ? 4 : 2, zone: 1, locationType: "VILLAGE" });
        out.village = Sistem.completeQuest(id);
        Sistem.setLocation({ floor: 1, zone: 1, locationType: "TOWN" });
        out.town = Sistem.completeQuest(id);
        UI.openPanel("quest");
        out.townList = document.getElementById("quest-list").innerText;
        UI.openPanel("quest", "VIEW");
        document.querySelector('#quest-tabs button[data-tab="BOARD"]').click();
        out.view = document.getElementById("quest-list").innerText;
        Sistem.setLocation({ floor: here, zone: 1, locationType: "VILLAGE" });
        out.coins = Sistem.state.world.coins;
        return out;
      }, id);
      const msg = "Klaim quest ini di Papan Quest " + PLACE(f) + ".";
      check(id + ": progres penuh, klaim di papan lain ditolak",
        res.progress === CAT[id].target && !res.village.ok && res.village.message === msg && !res.town.ok &&
        res.town.message === msg && !res.townList.includes(CAT[id].title), res);
      check(id + ": menu Quest menyebut tempat klaim",
        res.view.includes(CAT[id].title) && res.view.includes("Klaim di Papan Quest " + PLACE(f) + ".") &&
        res.view.includes("Hanya melihat. Ambil dan klaim quest di Papan Quest.") && !res.view.includes("Klaim\n"), res.view);
      await page.evaluate(() => { document.getElementById("modal-root").hidden = true; });
      await press(f, "obj_fac_quest_v" + f);
      const claimed = await clickRow(CAT[id].title, "Klaim");
      const done = await page.evaluate((id) => ({ done: Sistem.state.quests.completed.includes(id), coins: Sistem.state.world.coins }), id);
      check(id + ": diklaim di desanya, koin bertambah",
        claimed && done.done && done.coins === res.coins + CAT[id].rewards.coins, { claimed, done });
    }
  }

  console.log("D. Pasar desa dan kota");
  await page.evaluate(() => { Sistem.newGame(); Sistem.state.world.coins = 5000; });
  const market = () => page.evaluate(() => {
    UI.openPanel("market", "PASAR");
    return { cat: JSON.stringify(Sistem.getShopCatalog()), tabs: [...document.querySelectorAll("#market-tabs button")].filter((b) => !b.hidden).map((b) => b.dataset.tab) };
  });
  await enter("TOWN", 1);
  const town = await market();
  await enter("VILLAGE", 4);
  await press(4, "obj_fac_market_v4");
  const vill = await market();
  check("kota punya Tempa dan Lebur, desa tidak; katalog sama",
    ["TEMPA", "LEBUR"].every((x) => town.tabs.includes(x)) && J(town.tabs.filter((x) => x !== "TEMPA" && x !== "LEBUR")) === J(vill.tabs) && town.cat === vill.cat, { town: town.tabs, vill: vill.tabs });
  const forced = await page.evaluate(() => {
    UI.openPanel("market", "TEMPA");
    return { on: document.querySelector("#market-tabs button.on").dataset.tab, body: document.getElementById("market-body").innerText };
  });
  check("desa: meminta tab TEMPA jatuh ke Beli", forced.on === "PASAR" && !forced.body.includes("Tempa gear baru"), forced.on);
  const trade = await page.evaluate(() => {
    const out = { coins0: Sistem.state.world.coins, bag0: Sistem.state.inventory.bag.potion + Sistem.state.inventory.pouch.potion };
    UI.openPanel("market", "PASAR");
    document.querySelector("#market-body .qty-go").click();
    out.coins1 = Sistem.state.world.coins;
    out.bag1 = Sistem.state.inventory.bag.potion + Sistem.state.inventory.pouch.potion;
    document.querySelector('#market-tabs button[data-tab="JUAL"]').click();
    document.querySelector("#market-body .qty-go").click();
    out.coins2 = Sistem.state.world.coins;
    return out;
  });
  check("desa: beli dan jual jalan", trade.coins1 < trade.coins0 && trade.bag1 === trade.bag0 + 1 && trade.coins2 > trade.coins1, trade);

  console.log("E. Sarang Lantai 3 lewat papan village_3");
  const gate = () => page.evaluate(() => (Roaming.getMapInfo().objects.find((o) => o.id === "obj_mdgate_1") || {}));
  // Adegan lewat (sudah pernah dilihat) supaya lantai dan desa bisa langsung dipakai.
  await page.evaluate(() => {
    Sistem.newGame();
    ["SEEN_z1_f3_forest_entry", "SEEN_z1_f3_village_arrive"].forEach((k) => Sistem.setFlag(k, true));
  });
  await enter("FLOOR", 3);
  const before = await page.evaluate(() => Sistem.isMiniDungeonVisible("md_z1_1"));
  await enter("VILLAGE", 3);
  await press(3, "obj_fac_quest_v3");
  await clickRow(CAT.sq_z1_f3_lair.title, "Ambil");
  await enter("FLOOR", 3);
  const open = await gate();
  const visible = await page.evaluate(() => Sistem.isMiniDungeonVisible("md_z1_1"));
  check("sebelum quest tertutup, sesudah diambil terbuka", !before && visible, { before, visible });
  const entered = await page.evaluate(async () => {
    const tm = Roaming.getMapInfo();
    Roaming._test.useObject("obj_mdgate_1");
    for (let i = 0; i < 80 && Roaming.getState().mapId !== "md_z1_1"; i++) {
      const b = document.getElementById("btn-quest-ok");
      if (b) b.click();
      await new Promise((ok) => setTimeout(ok, 100));
    }
    return { from: tm.mapId, to: Roaming.getState().mapId };
  });
  check("gerbang md_z1_1 di Lantai 3 bisa dimasuki", entered.to === "md_z1_1", { entered, open });

  console.log("F. Muat ulang di desa");
  await page.reload();
  await ready();
  await page.evaluate(() => Sistem.newGame());
  await enter("VILLAGE", 6);
  await press(6, "obj_fac_quest_v6");
  await clickRow(CAT.sq_z1_f6_raider.title, "Ambil");
  await page.evaluate(() => {
    document.getElementById("modal-root").hidden = true;
    Sistem.recordEvent({ type: "ENEMY_DEFEATED", zone: 1, speciesId: "mon_z1_raider" });
    Sistem.setPlayerPosition(Roaming.getPosition());
    Sistem.save();
  });
  await page.reload();
  await ready();
  await page.click("#btn-continue");
  await page.waitForFunction(() => Roaming.getState().mapId === "village_6");
  const after = await page.evaluate(() => {
    UI.openPanel("quest");
    return { q: Sistem.state.quests.active.find((x) => x.id === "sq_z1_f6_raider"), list: document.getElementById("quest-list").innerText,
      forge: Sistem.isForgeLocation() };
  });
  check("quest aktif dan progres tetap ada sesudah muat ulang", after.q && after.q.progress === 1 &&
    after.list.includes(CAT.sq_z1_f6_raider.title) && !after.forge, after);

  check("tanpa galat konsol", !errors.length, errors);
  console.log("G. Semua NPC desa bisa didatangi dan diajak bicara, di setiap suasana");
  // Tiap desa dan ruangan aula Lantai 9. Suasana = flag cerita yang dipakai entri NPC peta itu, dinyalakan berurutan.
  const npcMap = async (mapId) => {
    const pg = await browser.newPage({ viewport: { width: 390, height: 844 } });
    pg.on("pageerror", (e) => errors.push(mapId + ": " + e.message));
    pg.on("console", (m) => { if (m.type() === "error") errors.push(mapId + ": " + m.text()); });
    await pg.goto(url);
    await pg.waitForFunction(() => window.Sistem && window.UI && window.Roaming && window.AeternaData);
    const r = await pg.evaluate(async (mapId) => {
      const wait = async (f, ms) => { for (const t = Date.now(); Date.now() - t < ms;) { if (f()) return true; await new Promise((ok) => setTimeout(ok, 16)); } return Boolean(f()); };
      const clear = () => { const t = document.getElementById("talk-layer"); if (t) t.remove(); document.getElementById("modal-root").hidden = true; };
      const talked = [];
      // Adegan cerita tidak diputar; yang dicatat hanya siapa yang diajak bicara.
      Cerita.trigger = (e, done) => { if (e.type === "TALK_NPC") talked.push(e.npcId); if (done) done({ played: false }); };
      const go = async (spawn) => { clear(); UI.switchScreen("ROAMING"); Roaming.start({ mapId, spawn: spawn || "default" }); await new Promise((ok) => setTimeout(ok, 40)); clear(); Roaming.resume(); };
      const ORDER = ["SEEN_z1_f9_village_crisis", "F9_CRISIS_CLEARED", "F9_READY_L10"];
      const flags = [...new Set(AeternaMaps[mapId].npcs.flatMap((n) => [n.reqFlag, n.hideFlag]).filter(Boolean))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
      const out = [], met = new Set();
      for (let k = 0; k <= flags.length; k++) {
        Sistem.newGame();
        Sistem.state.world.highestFloor = 9;
        flags.slice(0, k).forEach((f) => Sistem.setFlag(f, true));
        await go();
        const m = Roaming.getMapInfo(), men = m.objects.filter((o) => o.type === "NPC" && o.visible), bad = [];
        const stair = (c, r) => m.stairs.some((x) => x.c === c && x.r === r), busy = new Set(men.map((o) => o.c + "," + o.r));
        // Dari titik muncul: sel bisa diinjak, setingkat atau lewat tangga, dan tidak menembus orang lain.
        const seen = new Set([m.spawns.default.c + "," + m.spawns.default.r]), queue = [[m.spawns.default.c, m.spawns.default.r]];
        while (queue.length) {
          const [c, r] = queue.shift();
          [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([x, y]) => {
            const C = c + x, R = r + y, key = C + "," + R;
            if (seen.has(key) || busy.has(key) || (m.walkable[R] || "")[C] !== ".") return;
            if (m.heights[R][C] !== m.heights[r][c] && !(y === -1 && stair(c, r)) && !(y === 1 && stair(C, R))) return;
            seen.add(key);
            queue.push([C, R]);
          });
        }
        for (const o of men) {
          const cells = [[0, 1, "UP"], [-1, 0, "RIGHT"], [1, 0, "LEFT"], [0, -1, "DOWN"]].map(([x, y, dir]) => ({ col: o.c + x, row: o.r + y, dir }))
            .filter((s) => seen.has(s.col + "," + s.row) && m.heights[s.row][s.col] === m.heights[o.r][o.c]);
          if (!cells.length) { bad.push([o.id, o.c, o.r, "tidak tercapai"]); continue; }
          await go(cells[0]);
          const btn = document.getElementById("btn-roam-act");
          await wait(() => !btn.disabled && btn.textContent.startsWith("Bicara: "), 1500);
          const label = btn.textContent;
          talked.length = 0;
          btn.click();
          await wait(() => talked.length, 1500);
          if (!label.startsWith("Bicara: ") || talked[0] !== o.id) bad.push([o.id, o.c, o.r, label, talked.slice()]);
          met.add(o.id);
        }
        out.push({ n: men.length, bad });
      }
      const never = [...new Set(AeternaMaps[mapId].npcs.map((n) => n.id))].filter((id) => !met.has(id));
      return { out, never };
    }, mapId);
    await pg.close();
    return r;
  };
  const NPC_MAPS = VILLAGES.map((f) => "village_" + f).concat("village_9_hall"), met = {};
  // Tiga halaman sekaligus supaya cepat; peta terpadat dulu.
  const todo = NPC_MAPS.slice().reverse();
  await Promise.all([0, 1, 2].map(async () => { while (todo.length) { const id = todo.shift(); met[id] = await npcMap(id); } }));
  NPC_MAPS.forEach((id) => check(id + ": semua NPC tercapai dari titik muncul dan menjawab (" + met[id].out.map((x) => x.n).join("/") + " orang per suasana)",
    met[id].out.every((x) => x.n > 0 && !x.bad.length) && !met[id].never.length, met[id]));
  check("NPC desa: tanpa galat konsol", !errors.length, errors.slice(0, 5));

  await browser.close();
  srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log("\n" + (results.length - fail) + "/" + results.length + " lulus");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
