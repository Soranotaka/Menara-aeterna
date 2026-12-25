/* Uji otomatis STRESS TEST PETA: test_96, test_128, test_160 (generator di roaming.js) dan hitungan FPS di layar.
 * Jalankan dari akar repo:  node tests/stres_uji.js          (Playwright + Chromium)
 *                           node tests/stres_uji.js ukur     tambah profil biaya per bagian mesin (angka mesin ini, BUKAN angka HP)
 *                           GAMBAR=folder node tests/stres_uji.js    simpan tangkapan layar
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".mp3": "audio/mpeg" };
const J = JSON.stringify;
const WANT = { test_96: [96, 22, 9], test_128: [128, 40, 16], test_160: [160, 62, 25] };
const IDS = Object.keys(WANT);

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info).slice(0, 900)));
}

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

// Isi peta per 4096 sel, untuk dibandingkan dengan floor_2.
function density(m) {
  const n = m.w * m.h, per = 4096 / n, h = (c, r) => (m.tiles[r][c] === "." ? -1 : Number(m.heights[r][c]));
  const land = (ch) => ch !== "." && ch !== "D";
  const d = { walk: 0, path: 0, high: 0, cliff: 0, blend: 0 };
  for (let r = 0; r < m.h; r++) for (let c = 0; c < m.w; c++) {
    const ch = m.tiles[r][c];
    if (ch === ".") continue;
    if (land(ch)) d.walk++;
    if (ch === "p") d.path++;
    if (h(c, r) > 0) d.high++;
    if (r + 1 < m.h && h(c, r + 1) < h(c, r)) d.cliff++;
    let edge = false;
    for (let k = 0; k < 9; k++) {
      const x = c + (k % 3) - 1, y = r + Math.floor(k / 3) - 1;
      if (x < 0 || y < 0 || x >= m.w || y >= m.h || m.tiles[y][x] === "." || h(x, y) !== h(c, r)) continue;
      if (m.tiles[y][x].toLowerCase() !== ch.toLowerCase()) edge = true;
    }
    if (edge) d.blend++;
  }
  Object.keys(d).forEach((k) => { d[k] = Math.round(d[k] * per); });
  d.props = m.props.length * per;
  d.stairs = m.stairs.length * per;
  return d;
}

(async () => {
  const srv = await startServer();
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, serviceWorkers: "block" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" || /\[Roaming\] Peta/.test(m.text())) errors.push(m.text()); });
  await page.goto("http://127.0.0.1:" + srv.address().port + "/index.html");
  await page.waitForFunction(() => window.Roaming && window.UI && window.Sistem && document.readyState === "complete");
  await page.evaluate(() => { Sistem.newGame("STANDARD"); });
  const tes = (label) => page.evaluate((t) => {
    const p = document.getElementById("dev-panel");
    if (p.hidden) document.getElementById("dev-toggle").click();
    const b = [...p.querySelectorAll("button")].find((x) => x.textContent === t);
    if (!b) return false;
    b.click();
    p.hidden = true;
    return true;
  }, label);
  const hud = () => page.evaluate(() => { const e = document.getElementById("roam-stress"); return e && !e.hidden ? e.textContent : null; });
  const stats = () => page.evaluate(() => Roaming.getStressStats());

  console.log("1. Data peta");
  const base = density(await page.evaluate(() => AeternaMaps.floor_2));
  console.log("    floor_2  " + J(base));
  for (const id of IDS) {
    const [side, mon, npc] = WANT[id];
    const m = await page.evaluate((k) => Roaming.getStressSource(k), id);
    const d = density(m);
    console.log("    " + id.padEnd(8) + " " + J(d));
    const kind = (t) => m.objects.filter((o) => o.type === t).length;
    check(id + ": " + side + "x" + side + ", danger false, baris lengkap", m.w === side && m.h === side && m.danger === false && m.tiles.length === side && m.tiles.concat(m.heights).every((l) => l.length === side));
    check(id + ": " + mon + " monster dan " + npc + " orang (semua bark + roam)", kind("MONSTER") === mon && m.npcs.length === npc && m.npcs.every((n) => n.roam > 0 && n.bark.length), [kind("MONSTER"), m.npcs.length]);
    check(id + ": prop dan tangga setara floor_2 (selisih <= 3%)", ["props", "stairs"].every((k) => Math.abs(d[k] / base[k] - 1) <= 0.03), d);
    check(id + ": sel jalan, setapak, tanah tinggi, muka tebing, dan sel peralihan setara floor_2 (selisih <= 20%)", ["walk", "path", "high", "cliff", "blend"].every((k) => Math.abs(d[k] / base[k] - 1) <= 0.2), d);
  }

  console.log("2. Muat, keterjangkauan, layar");
  for (const id of IDS) {
    const before = errors.length;
    check(id + ": tombol TES membuka peta", await tes("Stress test " + id));
    await page.waitForFunction(() => Roaming.getStressStats().loadMs !== null && Roaming.getStressStats().seconds > 0.6, null, { timeout: 60000 });
    const info = await page.evaluate(() => { const i = Roaming.getMapInfo(); return { id: i.mapId, w: i.w, h: i.h }; });
    check(id + ": termuat utuh (batas 96 dilonggarkan)", info.id === id && info.w === WANT[id][0] && info.h === WANT[id][0], info);
    const reach = await page.evaluate(() => Roaming.checkReachability());
    check(id + ": semua sel, tangga, dan objek terhubung (" + reach.passable + " sel)", reach.ok && reach.passable === reach.reached, reach);
    const text = await hud();
    check(id + ": layar menampilkan FPS sekarang, rata-rata, terendah, lama muat", /FPS sekarang \d+\.\d\nrata-rata \d+\.\d\nterendah \d+\.\d\nmuat \d+ ms/.test(text || ""), text);
    check(id + ": minimap tergambar", await page.evaluate(() => { const m = document.getElementById("minimap"), d = m.getContext("2d").getImageData(0, 0, m.width, m.height).data; const s = new Set(); for (let i = 0; i < d.length; i += 4) s.add(d[i] + "," + d[i + 1] + "," + d[i + 2]); return s.size > 3; }));
    check(id + ": tanpa galat atau peringatan peta", errors.length === before, errors.slice(before));
    if (process.env.GAMBAR) await page.screenshot({ path: path.join(process.env.GAMBAR, id + ".png") });
  }

  console.log("3. Tombol TES");
  await page.waitForTimeout(1500);
  const long = await stats();
  await tes("Stress test: ulang hitungan FPS");
  const zero = await stats();
  check("Ulang hitungan: kembali nol, lama muat tetap", long.seconds > 0.5 && zero.seconds === 0 && zero.min === 0 && zero.loadMs === long.loadMs, [long, zero]);
  await page.waitForFunction(() => Roaming.getStressStats().seconds > 0.6, null, { timeout: 30000 });
  await tes("Stress test: ganti FULL/LITE");
  await page.waitForFunction(() => /LITE/.test(document.getElementById("roam-stress").textContent));
  check("Ganti LITE: tampil di layar dan hitungan diulang", (await stats()).seconds < 0.6);
  await tes("Stress test: ganti FULL/LITE");

  // Monster mengejar sampai menempel. Pemain diam di sebelah kawanan pertama.
  const chase = async () => page.evaluate(async () => {
    const src = Roaming.getStressSource("test_96"), info = () => Roaming.getMapInfo();
    const spot = src.objects.filter((o) => o.type === "MONSTER").map((o) => {
      const near = [[0, 3], [0, -3], [3, 0], [-3, 0]].map((d) => [o.col + d[0], o.row + d[1]]).find((p) => {
        const dc = Math.sign(p[0] - o.col), dr = Math.sign(p[1] - o.row);
        const w = Roaming.getMapInfo().walkable;
        return [1, 2, 3].every((k) => w[o.row + dr * k] && w[o.row + dr * k][o.col + dc * k] === "." && src.heights[o.row + dr * k][o.col + dc * k] === src.heights[o.row][o.col]);
      });
      return near && { id: o.id, col: near[0], row: near[1], from: [o.col, o.row] };
    }).find(Boolean);
    Roaming.start({ mapId: "test_96", spawn: { col: spot.col, row: spot.row, dir: "DOWN" } });
    let nearest = 99, moved = false;
    for (let t = 0; t < 60; t++) {
      await new Promise((ok) => setTimeout(ok, 100));
      if (UI.getScreen() !== "ROAMING") break;
      const o = info().objects.find((x) => x.id === spot.id);
      if (o.c !== spot.from[0] || o.r !== spot.from[1]) moved = true;
      nearest = Math.min(nearest, Math.abs(o.c - spot.col) + Math.abs(o.r - spot.row));
    }
    return { screen: UI.getScreen(), nearest, moved, pos: Roaming.getPosition(), spot };
  });
  await tes("Stress test test_96");
  await tes("Stress test: monster tidak memicu tempur");
  check("Tempur mati tertulis di layar", /tempur MATI/.test(await hud()));
  const calm = await chase();
  check("Tempur mati: monster mengejar sampai menempel, tanpa tempur", calm.screen === "ROAMING" && calm.moved && calm.nearest <= 1, calm);
  await page.evaluate(() => document.getElementById("btn-roam-act").click());
  await page.waitForTimeout(400);
  check("Tempur mati: tombol aksi juga tidak memicu tempur", (await page.evaluate(() => UI.getScreen())) === "ROAMING");
  // Berjalan menembus kawanan yang menempel.
  const through = await page.evaluate(async (s) => {
    const dir = s.spot.from[1] < s.spot.row ? "ArrowUp" : s.spot.from[1] > s.spot.row ? "ArrowDown" : s.spot.from[0] < s.spot.col ? "ArrowLeft" : "ArrowRight";
    window.dispatchEvent(new KeyboardEvent("keydown", { code: dir, bubbles: true }));
    await new Promise((ok) => setTimeout(ok, 1500));
    window.dispatchEvent(new KeyboardEvent("keyup", { code: dir, bubbles: true }));
    const p = Roaming.getPosition();
    return { screen: UI.getScreen(), steps: Math.abs(p.col - s.spot.col) + Math.abs(p.row - s.spot.row) };
  }, calm);
  check("Tempur mati: pemain bisa menembus kawanan", through.screen === "ROAMING" && through.steps >= 2, through);
  await tes("Stress test: monster tidak memicu tempur");
  const war = await chase();
  check("Tempur nyala: monster memicu tempur seperti biasa", war.screen === "BATTLE", war);

  console.log("4. Peta lain tidak ikut berubah");
  await page.evaluate(() => { Tempur._test.B.active = false; UI.switchScreen("ROAMING"); });
  const other = await page.evaluate(() => {
    const out = { bad: [], big: null, hud: null };
    Object.keys(AeternaMaps).filter((k) => k !== "LEGEND").forEach((k) => {
      const m = AeternaMaps[k];
      const max = m.mapType === "FLOOR" ? 96 : 64;
      if (m.w > max || m.h > max) out.bad.push(k + " lebih dari " + max);
    });
    // Peta bukan test_* tetap dipotong: FLOOR di 96, jenis lain di 64.
    const rows = Array(110).fill("g".repeat(110));
    out.big = ["FLOOR", "TOWN", "VILLAGE", "LABYRINTH", "MINI_DUNGEON", "DUNGEON_L5"].map((mapType) => {
      AeternaMaps.floor_99 = { id: "floor_99", mapType, zone: 1, floor: 1, w: 110, h: 110, legend: "z1", tiles: rows, heights: Array(110).fill("0".repeat(110)), spawns: { default: { col: 5, row: 5 } } };
      const n = Roaming.checkReachability("floor_99").passable;
      delete AeternaMaps.floor_99;
      return n;
    });
    Roaming.start({ mapId: "test_big", spawn: "default" });
    out.hud = document.getElementById("roam-stress").hidden;
    return out;
  });
  check("Peta cerita: FLOOR <= 96, jenis lain <= 64; peta bukan test_* dipotong di batas jenisnya", !other.bad.length && J(other.big) === J([9216, 4096, 4096, 4096, 4096, 4096]), other);
  check("Hitungan stress test tersembunyi di peta lain", other.hud === true);
  check("BUILD v3.13-75", fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").includes('const BUILD = "v3.13-75";'));
  check("Tanpa galat halaman", !errors.length, errors);

  if (process.argv.includes("ukur")) await measure(page, tes);
  await browser.close();
  srv.close();
  const bad = results.filter((r) => !r.ok);
  console.log("\n" + (results.length - bad.length) + "/" + results.length + " lulus" + (bad.length ? "; gagal: " + bad.map((b) => b.name).join(" | ") : ""));
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

// Profil CPU per fungsi roaming.js selama berjalan 12 detik, dan waktu menyusun peta. Bandingkan ANTAR UKURAN saja.
async function measure(page, tes) {
  console.log("\n5. Profil (mesin ini, bukan HP)");
  await tes("Stress test: monster tidak memicu tempur");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Profiler.enable");
  await cdp.send("Profiler.setSamplingInterval", { interval: 200 });
  for (const id of ["test_big"].concat(IDS)) {
    const load = await page.evaluate((k) => {
      const t = [];
      for (let i = 0; i < 7; i++) { const a = performance.now(); Roaming.start({ mapId: k, spawn: "default" }); t.push(performance.now() - a); }
      return t.sort((a, b) => a - b)[3];
    }, id);
    await page.waitForTimeout(1500);
    const f0 = await page.evaluate(() => Roaming.getRenderStats().frames);
    await cdp.send("Profiler.start");
    for (let k = 0; k < 12; k++) {
      const key = ["ArrowUp", "ArrowLeft", "ArrowUp", "ArrowRight"][k % 4];
      await page.keyboard.down(key); await page.waitForTimeout(1000); await page.keyboard.up(key);
    }
    const { profile } = await cdp.send("Profiler.stop");
    const frames = (await page.evaluate(() => Roaming.getRenderStats().frames)) - f0;
    const byId = {}, self = {}, total = {};
    profile.nodes.forEach((n) => { byId[n.id] = n; });
    const cost = {}; profile.samples.forEach((s, i) => { cost[s] = (cost[s] || 0) + profile.timeDeltas[i] / 1000; });
    const roots = profile.nodes.filter((n) => !profile.nodes.some((p) => (p.children || []).includes(n.id)));
    (function walk(n, seen) {
      const name = n.callFrame.functionName || "(anonim)", ms = sum(n);
      self[name] = (self[name] || 0) + (cost[n.id] || 0);
      const first = !seen.has(name);
      if (first) total[name] = (total[name] || 0) + ms;
      const next = first ? new Set(seen).add(name) : seen;
      (n.children || []).forEach((c) => walk(byId[c], next));
    })(roots[0], new Set());
    function sum(n) { return (cost[n.id] || 0) + (n.children || []).reduce((a, c) => a + sum(byId[c]), 0); }
    const show = ["renderTiered", "drawTieredCell", "updateTiered", "updateActors", "rebuildTieredBlock", "walkField", "renderTieredMinimap", "minimapShape", "exploreAround", "minimapMarks", "drawTieredMarks", "(garbage collector)"];
    console.log("  " + id + ": Roaming.start " + load.toFixed(1) + " ms; " + frames + " bingkai; ms per bingkai: " + show.map((k) => k + " " + ((total[k] || 0) / frames).toFixed(3)).join(", "));
  }
}
