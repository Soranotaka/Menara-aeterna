/* Uji kartu Kontrol (P0 8.6): joystick mengambang, ketuk tujuan, pelepasan input, dan pengaturan "Cara gerak".
 * Sentuhan tiruan lewat CDP (Input.dispatchTouchEvent), jadi jari kedua di tombol Periksa juga teruji.
 * Layar 360x760. Adegan dan pemeriksaan quest dimatikan (bukan bagian kartu ini).
 * Jalankan dari akar repo:  node tests/kontrol_uji.js   (Playwright + Chromium)
 *   KONTROL_FOTO=<folder>   simpan tangkapan layar joystick yang sedang ditahan
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };
const SHOTS = process.env.KONTROL_FOTO || "";
const SIZE = { width: 360, height: 760 };
const J = JSON.stringify;

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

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

async function main() {
  const srv = await startServer();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: SIZE, hasTouch: true, isMobile: true,
    deviceScaleFactor: SHOTS ? 2 : 1, serviceWorkers: "block" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => { if (!/reading 'update'/.test(e.message)) errors.push(e.message); }); // SW diblokir di uji
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_|AudioContext|reg\.update|reading 'update'/.test(m.text())) errors.push(m.text()); });
  await page.goto("http://127.0.0.1:" + srv.address().port + "/index.html");
  await page.waitForFunction(() => window.Sistem && window.Tempur && window.Roaming && window.Cerita && window.UI);
  const cdp = await ctx.newCDPSession(page);
  const ev = (fn, a) => page.evaluate(fn, a === undefined ? null : a);

  // ---- alat sentuh: daftar jari yang sedang menempel ----
  const fingers = new Map();
  const send = (type) => cdp.send("Input.dispatchTouchEvent", { type,
    touchPoints: Array.from(fingers, ([id, p]) => ({ id, x: p.x, y: p.y })) });
  const down = async (x, y, id = 1) => { fingers.set(id, { x, y }); await send("touchStart"); };
  const move = async (x, y, id = 1) => { fingers.set(id, { x, y }); await send("touchMove"); };
  // Bila masih ada jari lain, touchEnd membawa jari yang DIANGKAT; bila tidak ada, daftarnya kosong.
  const up = async (id = 1) => {
    const p = fingers.get(id);
    fingers.delete(id);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: fingers.size && p ? [{ id, x: p.x, y: p.y }] : [] });
  };
  const cancel = async () => { fingers.clear(); await send("touchCancel"); };
  const tap = async (p) => { await down(p.x, p.y); await sleep(30); await up(); };

  await ev(() => {
    Cerita.trigger = (e, done) => { if (done) done({ played: false }); };
    Cerita.checkQuestTriggers = (done) => { if (done) done({ played: false }); };
    localStorage.clear();
    delete AeternaMaps.floor_7; // lantai tanpa peta final = mesin peta lama
    Sistem.newGame("STANDARD");
  });
  const go = async (cfg) => {
    fingers.clear();
    await ev((c) => { UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start(c); }, cfg);
    await sleep(250);
  };
  const mode = (m) => ev((v) => {
    const o = JSON.parse(localStorage.getItem("aeterna_pwa_settings") || "{}");
    if (v) o.moveControl = v; else delete o.moveControl;
    localStorage.setItem("aeterna_pwa_settings", JSON.stringify(o));
  }, m);
  const pos = () => ev(() => { const p = Roaming.getPosition(); return p && { c: p.col, r: p.row }; });
  const joyShown = () => ev(() => { const j = document.getElementById("joystick"); return !!j && !j.hidden; });
  const rect = (sel) => ev((s) => { const e = document.querySelector(s); if (!e || e.hidden || !e.offsetParent) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; }, sel);
  // Titik tengah sel di layar.
  const cellXY = (c, r) => ev(([c, r]) => {
    const cv = document.getElementById("roaming-canvas"), b = cv.getBoundingClientRect(), m = Roaming.getMapInfo();
    if (m.engine === "TIERED") {
      const cam = Roaming.getRenderStats().camera, k = b.width / 720, h = +m.heights[r][c] || 0;
      return { x: b.left + ((c + 0.5) * 64 - cam.x) * k, y: b.top + ((r + 0.5) * 64 - h * 64 - cam.y) * k };
    }
    const cam = Roaming.getState().camera;
    return { x: b.left + (c + 0.5) * 48 - cam.x, y: b.top + (r + 0.5) * 38 - cam.y };
  }, [c, r]);
  // Pasang pemain di awal lorong lurus sepanjang n sel bebas (datar, tanpa objek); hasil { c, r, dir, dx, dy }.
  const corridor = async (cfg, n) => {
    await go(cfg);
    const found = await ev((n) => {
      const m = Roaming.getMapInfo();
      const busy = new Set();
      m.objects.forEach((o) => { for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) busy.add((o.c + dc) + "," + (o.r + dr)); });
      const h = (c, r) => (m.heights ? m.heights[r][c] : "0");
      const free = (c, r) => m.walkable[r] && m.walkable[r][c] === "." && !busy.has(c + "," + r);
      for (let r = 2; r < m.walkable.length - 2; r++) for (let c = 2; c < m.walkable[r].length - 2; c++) {
        for (const [dir, dx, dy] of [["RIGHT", 1, 0], ["LEFT", -1, 0], ["DOWN", 0, 1], ["UP", 0, -1]]) {
          let ok = true;
          for (let i = 0; i <= n && ok; i++) ok = free(c + dx * i, r + dy * i) && h(c + dx * i, r + dy * i) === h(c, r);
          if (ok) return { c, r, dir, dx, dy };
        }
      }
      return null;
    }, n);
    if (!found) throw new Error("tidak ada lorong di " + J(cfg));
    await go(Object.assign({}, cfg, { spawn: { col: found.c, row: found.r, dir: found.dir } }));
    return found;
  };
  const along = (l, p) => (p.c - l.c) * l.dx + (p.r - l.r) * l.dy;
  const TOWN = { mapId: "town_z1" }, LEGACY = { mapType: "FLOOR", floor: 7, zone: 1 };
  const ORIGIN = { x: 130, y: 480 };
  const drag = async (l, len = 50, id = 1) => { await down(ORIGIN.x, ORIGIN.y, id); await move(ORIGIN.x + l.dx * len, ORIGIN.y + l.dy * len, id); };

  // ---------------------------------------------------------------- 1
  console.log("1. D-pad dihapus");
  await go(TOWN);
  check("Tidak ada #dpad / [data-dir]; tombol Periksa di kanan bawah", await ev(() => {
    const b = document.getElementById("btn-roam-act").getBoundingClientRect();
    return !document.getElementById("dpad") && !document.querySelector("[data-dir]") && b.right > innerWidth - 30 && b.bottom > innerHeight - 30;
  }));
  const src = ["index.html", "style.css", "js/roaming.js"].map((f) => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n");
  check("Tanpa sisa sebutan dpad / data-dir di kode", !/dpad|d-pad|data-dir/i.test(src));
  check("Area kosong bilah bawah tembus ke peta", await ev(() => document.elementFromPoint(60, innerHeight - 30).id === "roaming-canvas"));
  check("BUILD v3.13-84", fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").includes('const BUILD = "v3.13-84";'));

  // ---------------------------------------------------------------- 2 dan 5
  for (const [name, cfg] of [["bertingkat", TOWN], ["lama", LEGACY]]) {
    console.log("2/5. Joystick, mesin " + name);
    let l = await corridor(cfg, 4);
    check("Mesin yang diuji benar (" + name + ")", await ev(() => Roaming.getState().engine) === (name === "lama" ? "LEGACY" : "TIERED"));
    await down(ORIGIN.x, ORIGIN.y);
    check("Belum digeser: joystick belum muncul", !(await joyShown()));
    await move(ORIGIN.x + 5, ORIGIN.y + 4); await sleep(250);
    check("Zona mati: diam dan tanpa lingkaran", !(await joyShown()) && along(l, await pos()) === 0);
    await move(ORIGIN.x + l.dx * 50 + l.dy * 12, ORIGIN.y + l.dy * 50 + l.dx * 12);
    let j = await rect("#joystick");
    check("Lingkaran muncul di titik sentuh", j && Math.abs(j.x - ORIGIN.x) < 2 && Math.abs(j.y - ORIGIN.y) < 2, j);
    const knob = await rect("#joystick i");
    check("Tuas mengikuti jempol", knob && (knob.x - j.x) * l.dx + (knob.y - j.y) * l.dy > 20, knob);
    await sleep(520);
    const held = along(l, await pos());
    check("Ditahan = terus melangkah, ke arah sumbu terbesar", held >= 2, { held, pos: await pos(), l });
    await up(); await sleep(350);
    const a = await pos(); await sleep(350);
    check("Dilepas: joystick hilang dan langkah berhenti", !(await joyShown()) && J(a) === J(await pos()));

    l = await corridor(cfg, 4);
    await drag(l, 30); await up(); await sleep(500);
    check("Geser singkat = tepat satu langkah", along(l, await pos()) === 1, { n: along(l, await pos()), l });

    l = await corridor(cfg, 4);
    const far = await cellXY(l.c + l.dx * 3, l.r + l.dy * 3);
    await tap(far); await sleep(500);
    check("Ketukan jauh tidak berjalan otomatis", along(l, await pos()) === 0, await pos());
    await page.keyboard.down("Arrow" + l.dir[0] + l.dir.slice(1).toLowerCase()); await sleep(400);
    await page.keyboard.up("Arrow" + l.dir[0] + l.dir.slice(1).toLowerCase()); await sleep(250);
    check("Keyboard tetap jalan", along(l, await pos()) >= 1);
  }

  // ---------------------------------------------------------------- 3
  console.log("3. Ketuk benda di sel tetangga, dan jari kedua di Periksa");
  await go(TOWN);
  // NPC diam dengan sel bebas di bawah atau sampingnya.
  const npc = await ev(() => {
    const m = Roaming.getMapInfo();
    const moving = new Set(Roaming._test.actors().filter((a) => a.moving).map((a) => a.id));
    for (const o of m.objects.filter((o) => o.type === "NPC" && o.visible && !moving.has(o.id))) {
      for (const [dc, dr, dir] of [[0, 1, "UP"], [-1, 0, "RIGHT"], [1, 0, "LEFT"]]) {
        const c = o.c + dc, r = o.r + dr;
        if (m.walkable[r][c] === "." && m.heights[r][c] === m.heights[o.r][o.c] && !m.objects.some((x) => x.c === c && x.r === r)) return { id: o.id, c: o.c, r: o.r, at: { col: c, row: r, dir } };
      }
    }
    return null;
  });
  const talking = () => ev(() => !!Roaming.getTalkBalloon());
  await go({ mapId: "town_z1", spawn: npc.at });
  await tap(await cellXY(npc.c, npc.r)); await sleep(100);
  check("Ketuk orang di sel tetangga = bicara", await talking(), npc);
  await go({ mapId: "town_z1", spawn: npc.at });
  const act = await rect("#btn-roam-act");
  await down(ORIGIN.x, ORIGIN.y, 1); await move(ORIGIN.x - 40, ORIGIN.y, 1);
  await up(1);
  await go({ mapId: "town_z1", spawn: npc.at });
  // Jari pertama menempel di peta sementara jari kedua menekan Periksa.
  await ev(() => { window.__used = 0; document.getElementById("btn-roam-act").addEventListener("pointerup", (e) => { window.__used = e.isPrimary ? 1 : 2; }); });
  await down(ORIGIN.x, ORIGIN.y, 1);
  await down(act.x, act.y, 2); await sleep(40); await up(2); await sleep(100);
  check("Jari kedua di Periksa dipakai (bicara)", await talking() && await ev(() => window.__used) === 2);
  await up(1);
  // Aksi yang tidak membuka apa pun: joystick tetap tertahan.
  let l = await corridor(TOWN, 4);
  await drag(l);
  await down(act.x, act.y, 2); await sleep(40); await up(2);
  await sleep(450);
  check("Jari kedua tidak melepas joystick", (await joyShown()) && along(l, await pos()) >= 2, along(l, await pos()));
  await up(1);

  // ---------------------------------------------------------------- 6
  console.log("6. Input dilepas bersih");
  const releases = [
    ["jeda", () => ev(() => Roaming.pause()), () => ev(() => Roaming.resume())],
    ["menu", () => ev(() => UI.switchScreen("MENU")), () => ev(() => UI.switchScreen("ROAMING"))],
    ["panel", () => ev(() => UI.openPanel("settings")), () => ev(() => UI.closeModal())],
    ["tempur/adegan (layar lain)", () => ev(() => UI.switchScreen("BATTLE")), () => ev(() => UI.switchScreen("ROAMING"))],
    ["kotak quest", () => ev(() => { window.__b = UI.isQuestBoxBlocking; UI.isQuestBoxBlocking = () => true; }), () => ev(() => { UI.isQuestBoxBlocking = window.__b; })],
    ["aplikasi disembunyikan", () => ev(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }), () => ev(() => { delete document.hidden; })],
    ["pointercancel", () => cancel(), async () => {}]
  ];
  for (const [name, on, off] of releases) {
    l = await corridor(TOWN, 4);
    await drag(l); await sleep(80);
    await on(); await sleep(120);
    const hidden = !(await joyShown());
    await off(); await sleep(400);
    const a = await pos(); await sleep(400);
    check("Lepas saat " + name + " dan tidak tersangkut", hidden && J(a) === J(await pos()) && !(await joyShown()), { hidden, a, b: await pos() });
    if (fingers.size) await up(1);
  }
  l = await corridor(TOWN, 4);
  await drag(l); await sleep(80);
  await ev(() => Roaming.start({ mapId: "town_z1" })); await sleep(200);
  const m0 = await pos(); await sleep(400);
  check("Lepas saat pindah peta", !(await joyShown()) && J(m0) === J(await pos()));
  await up(1);
  await go({ mapId: "town_z1", spawn: npc.at });
  await down(ORIGIN.x, ORIGIN.y, 1);
  await move(ORIGIN.x, ORIGIN.y + 3, 1);
  await sleep(100);
  await down(act.x, act.y, 2); await up(2); await sleep(150);
  check("Lepas saat balon terbuka", (await talking()) && !(await joyShown()));
  await up(1);

  // ---------------------------------------------------------------- 4 dan 5
  await mode("TAP");
  for (const [name, cfg] of [["bertingkat", TOWN], ["lama", LEGACY]]) {
    console.log("4/5. Ketuk tujuan, mesin " + name);
    l = await corridor(cfg, 4);
    await drag(l); await sleep(300);
    check("Mode TAP tanpa joystick", !(await joyShown()));
    await up(1);
    l = await corridor(cfg, 4);
    await tap(await cellXY(l.c + l.dx * 4, l.r + l.dy * 4)); await sleep(1600);
    check("Ketuk sel jauh = berjalan sampai sana", along(l, await pos()) === 4, { n: along(l, await pos()), l });
    l = await corridor(cfg, 4);
    await tap(await cellXY(l.c + l.dx * 4, l.r + l.dy * 4)); await sleep(150);
    await tap({ x: ORIGIN.x, y: ORIGIN.y }); await sleep(350);
    const a = await pos(); await sleep(600);
    check("Sentuhan saat berjalan hanya menghentikan", J(a) === J(await pos()) && along(l, a) < 4 && along(l, a) >= 0, { a, l });
    l = await corridor(cfg, 4);
    await tap(await cellXY(l.c + l.dx * 4, l.r + l.dy * 4)); await sleep(150);
    await tap(act); await sleep(350);
    const b = await pos(); await sleep(600);
    check("Menyentuh tombol Periksa juga menghentikan", J(b) === J(await pos()) && along(l, b) < 4, { b, l });
  }

  console.log("4. Ketuk benda, jebakan, monster");
  await go({ mapId: "town_z1" });
  const far = await ev((id) => {
    const m = Roaming.getMapInfo(), o = m.objects.find((x) => x.id === id);
    const at = m.spawns.default;
    return { c: o.c, r: o.r, d: Math.abs(o.c - at.c) + Math.abs(o.r - at.r) };
  }, npc.id);
  await go({ mapId: "town_z1", spawn: { col: npc.at.col, row: npc.at.row, dir: "UP" } });
  // mundur beberapa sel lewat jalur yang ada, lalu ketuk orangnya
  const back = await ev(([c, r]) => {
    for (let d = 4; d >= 2; d--) for (const [x, y] of [[0, d], [-d, 0], [d, 0], [0, -d]]) {
      const p = Roaming._test.tapPath(c + x, r + y);
      if (p && p.length >= 2 && p.length <= 6) return { c: c + x, r: r + y };
    }
    return null;
  }, [npc.c, npc.r]);
  await go({ mapId: "town_z1", spawn: { col: back.c, row: back.r, dir: "UP" } });
  await tap(await cellXY(npc.c, npc.r)); await sleep(2000);
  const at = await pos();
  check("Ketuk orang jauh = berjalan ke tetangganya lalu bicara", (await talking()) && Math.abs(at.c - npc.c) + Math.abs(at.r - npc.r) === 1, { far, at, npc });

  l = await corridor(LEGACY, 4);
  const chestL = await ev(([c, r]) => Roaming.getMapInfo().objects.filter((o) => o.type === "CHEST" && o.visible)
    .sort((a, b) => Math.abs(a.c - c) + Math.abs(a.r - r) - Math.abs(b.c - c) - Math.abs(b.r - r)).map((o) => ({ id: o.id, c: o.c, r: o.r })), [l.c, l.r]);
  let opened = null;
  for (const o of chestL) {
    let start = null;
    for (const [x, y] of [[0, 3], [0, -3], [3, 0], [-3, 0], [0, 2], [2, 0], [-2, 0], [0, -2]]) {
      await go(Object.assign({}, LEGACY, { spawn: { col: o.c + x, row: o.r + y } }));
      const p = await pos();
      if (p.c === o.c + x && p.r === o.r + y) { start = p; break; }
    }
    if (!start) continue;
    await ev(() => { window.__toast = []; });
    const xy = await cellXY(o.c, o.r);
    if (xy.y > SIZE.height - 90 || xy.y < 190) continue;
    await tap(xy); await sleep(2500);
    const end = await pos();
    opened = { o, end, open: await ev((id) => Roaming.getMapInfo().objects.find((x) => x.id === id).opened, o.id) };
    break;
  }
  check("Mesin lama: ketuk peti = berhenti di tetangga lalu membukanya", opened && opened.open && Math.abs(opened.end.c - opened.o.c) + Math.abs(opened.end.r - opened.o.r) === 1, opened);

  // Monster mulai mengejar: jalan otomatis berhenti. Cari titik awal di luar jangkauan dan tujuan di dekat kawanan.
  // Peta asli pertama yang punya kawanan monster.
  let monMap = null;
  for (const id of await ev(() => Object.keys(AeternaMaps).filter((k) => !/^(test_|LEGEND)/.test(k)))) {
    await go({ mapId: id });
    if (await ev(() => Roaming._test.actors().some((a) => a.type === "MONSTER" && a.visible))) { monMap = id; break; }
  }
  const spots = await ev(() => {
    const m = Roaming.getMapInfo(), out = [];
    for (const k of Roaming._test.actors().filter((a) => a.type === "MONSTER" && a.visible)) {
      for (let r = 1; r < m.walkable.length - 1; r++) for (let c = 1; c < m.walkable[r].length - 1; c++) {
        const d = Math.abs(c - k.c) + Math.abs(r - k.r);
        if (d >= 7 && d <= 9 && m.walkable[r][c] === "." && !m.objects.some((o) => o.c === c && o.r === r)) out.push({ id: k.id, k: { c: k.c, r: k.r }, start: { col: c, row: r } });
      }
    }
    return out;
  });
  let chased = null;
  for (let i = 0; i < spots.length && !chased; i += 3) {
    const s = spots[i];
    await go({ mapId: monMap, spawn: s.start });
    const goal = await ev(({ id, k }) => {
      if (Roaming._test.actors().some((a) => a.type === "MONSTER" && a.mode !== "IDLE")) return null;
      for (let d = 1; d <= 3; d++) for (const [x, y] of [[d, 0], [-d, 0], [0, d], [0, -d]]) {
        const p = Roaming._test.tapPath(k.c + x, k.r + y);
        if (p && p.length >= 6) return { c: k.c + x, r: k.r + y, len: p.length };
      }
      return null;
    }, s);
    if (!goal) continue;
    const xy = await cellXY(goal.c, goal.r);
    const onMap = await ev(([x, y]) => (document.elementFromPoint(x, y) || {}).id === "roaming-canvas", [xy.x, xy.y]);
    if (!onMap) continue;
    await ev(() => { window.__chase = null; const f = () => { if (Roaming._test.actors().some((a) => a.type === "MONSTER" && a.mode === "CHASE")) window.__chase = Roaming.getPosition(); else requestAnimationFrame(f); }; f(); });
    await tap(xy);
    await page.waitForFunction(() => window.__chase, null, { timeout: 2500 }).catch(() => {});
    const c0 = await ev(() => window.__chase);
    if (!c0) continue;
    await sleep(400);
    const c1 = await pos(); await sleep(300);
    const c2 = await pos();
    chased = { c0, c1, c2, goal, screen: await ev(() => UI.getScreen()) };
  }
  check("Monster mulai mengejar = jalan otomatis berhenti", chased && J(chased.c1) === J(chased.c2) && (chased.c1.c !== chased.goal.c || chased.c1.r !== chased.goal.r), { spots: spots.length, chased });

  // Jebakan: tampil dihindari; tersembunyi yang diinjak menghentikan jalan.
  await ev(() => {
    const src = JSON.parse(JSON.stringify(AeternaMaps.town_z1));
    src.id = "test_kontrol_trap";
    AeternaMaps.test_kontrol_trap = src;
  });
  const lt = await corridor({ mapId: "test_kontrol_trap" }, 4);
  await ev(([c, r]) => AeternaMaps.test_kontrol_trap.objects.push({ id: "trap_tampil", type: "TRAP", col: c, row: r, visible: true, mode: "HP" }), [lt.c + lt.dx * 2, lt.r + lt.dy * 2]);
  await go({ mapId: "test_kontrol_trap", spawn: { col: lt.c, row: lt.r, dir: lt.dir } });
  const traps = await ev(() => Roaming.getMapInfo().objects.filter((o) => o.id === "trap_tampil"));
  const trapRes = await ev((list) => {
    for (const t of list) {
      for (const [x, y] of [[1, 0], [0, 1]]) {
        const p = Roaming._test.tapPath(t.c + x, t.r + y);
        if (!p) continue;
        const self = Roaming._test.tapPath(t.c, t.r);
        return { t: { id: t.id, c: t.c, r: t.r }, throughOther: p.some((s) => s.c === t.c && s.r === t.r), self: self && self.length };
      }
    }
    return null;
  }, traps);
  check("Jalur menghindari jebakan tampil, kecuali jebakannya yang diketuk", !!trapRes && !trapRes.throughOther && trapRes.self > 0, { traps: traps.length, trapRes });
  await ev(() => {
    const src = JSON.parse(JSON.stringify(AeternaMaps.town_z1));
    src.id = "test_kontrol_injak";
    AeternaMaps.test_kontrol_injak = src;
  });
  l = await corridor({ mapId: "test_kontrol_injak" }, 4);
  await ev(([c, r]) => AeternaMaps.test_kontrol_injak.objects.push({ id: "trap_injak", type: "TRAP", col: c, row: r, visible: false, mode: "HP" }), [l.c + l.dx * 2, l.r + l.dy * 2]);
  await go({ mapId: "test_kontrol_injak", spawn: { col: l.c, row: l.r, dir: l.dir } });
  await tap(await cellXY(l.c + l.dx * 4, l.r + l.dy * 4)); await sleep(1800);
  check("Menginjak jebakan menghentikan jalan otomatis", along(l, await pos()) === 2, { n: along(l, await pos()) });

  l = await corridor(TOWN, 4);
  await tap(await cellXY(l.c + l.dx * 4, l.r + l.dy * 4)); await sleep(150);
  await ev(() => Roaming.pause()); await sleep(100); await ev(() => Roaming.resume()); await sleep(600);
  check("Jeda (tempur, jebakan, menu) membuang tujuan otomatis", along(l, await pos()) < 4);

  // ---------------------------------------------------------------- 7
  console.log("7. Pengaturan Cara gerak");
  await mode(null);
  await ev(() => { localStorage.setItem("aeterna_pwa_settings", JSON.stringify({ visualFx: "LITE", parryAid: false })); });
  await go(TOWN);
  await ev(() => UI.openPanel("settings"));
  const on = () => ev(() => document.querySelector("#opt-move .on").textContent);
  check("Bawaan (kunci belum ada) = Joystick", await on() === "Joystick");
  await ev(() => document.querySelector('#opt-move [data-move="TAP"]').click());
  const saved = await ev(() => JSON.parse(localStorage.getItem("aeterna_pwa_settings")));
  check("Menulis moveControl saja; kunci lain tetap", saved.moveControl === "TAP" && saved.visualFx === "LITE" && saved.parryAid === false && Object.keys(saved).length === 3, saved);
  check("Pilihan tersorot", await on() === "Ketuk tujuan");
  await ev(() => UI.closeModal()); await sleep(200);
  await down(ORIGIN.x, ORIGIN.y); await move(ORIGIN.x + 50, ORIGIN.y); await sleep(100);
  check("Langsung berlaku tanpa muat ulang (TAP)", !(await joyShown()));
  await up(1);
  await ev(() => { UI.openPanel("settings"); document.querySelector('#opt-move [data-move="JOYSTICK"]').click(); UI.closeModal(); }); await sleep(200);
  await down(ORIGIN.x, ORIGIN.y); await move(ORIGIN.x + 50, ORIGIN.y); await sleep(100);
  check("Langsung berlaku tanpa muat ulang (JOYSTICK)", await joyShown());
  await up(1);
  check("Tanpa fungsi publik baru di Roaming", await ev(() => !("getMoveControl" in Roaming) && !("setMoveControl" in Roaming)));

  // ---------------------------------------------------------------- 8
  console.log("8. Layar 360x760");
  await ev(() => localStorage.removeItem("aeterna_pwa_settings"));
  await go(TOWN);
  const clash = (a, b) => a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  // Cerita dimatikan: baris tujuan diisi lewat quest MAIN pertama di katalog.
  await ev(() => {
    const id = Object.keys(AeternaData.QUEST_CATALOG).find((k) => String(AeternaData.QUEST_CATALOG[k].type).toUpperCase() === "MAIN");
    Sistem.state.quests.active.push({ id });
    UI.updateHUD();
  });
  await sleep(100);
  const hud = [await rect("#minimap"), await rect("#quest-line")];
  check("Minimap dan baris tujuan tampil", hud[0] && hud[1], hud);
  let bad = [];
  for (const [x, y] of [[40, 190], [180, 230], [30, 90], [340, 740], [20, 700]]) {
    await go(TOWN);
    const top = await ev(([x, y]) => (document.elementFromPoint(x, y) || {}).id, [x, y]);
    if (top !== "roaming-canvas") continue;
    await down(x, y); await move(x + 30, y); await sleep(40);
    const j = await rect("#joystick");
    if (!j || clash(j, hud[0]) || clash(j, hud[1]) || j.l < -0.5 || j.b > SIZE.height + 0.5) bad.push({ x, y, j });
    await up(1);
  }
  const actR = await rect("#btn-roam-act");
  check("Joystick dan Periksa tidak menutupi minimap atau baris tujuan", !bad.length && !clash(actR, hud[0]) && !clash(actR, hud[1]), bad);
  const view = () => ev(() => J2());
  await ev(() => { window.J2 = () => JSON.stringify([scrollX, scrollY, document.getElementById("screen-roaming").scrollTop, visualViewport.scale, visualViewport.offsetTop]); });
  const v0 = await view();
  await down(180, 600, 1);
  for (let y = 600; y >= 200; y -= 50) await move(180, y, 1);
  await down(100, 500, 2); await down(260, 500, 3);
  await move(40, 500, 2); await move(320, 500, 3);
  await up(3); await up(2); await up(1);
  await sleep(200);
  check("Peta tidak tergulir atau membesar saat digeser / dicubit", v0 === await view(), [v0, await view()]);
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    l = await corridor(TOWN, 4);
    await down(110, 610); await move(150, 602); await sleep(200);
    await page.screenshot({ path: path.join(SHOTS, "joystick_360x760.png") });
    await up(1);
  }
  check("Tanpa galat konsol", !errors.length, errors.slice(0, 5));

  await browser.close();
  srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log("\n" + (results.length - fail) + "/" + results.length + " LULUS");
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
