/* Uji otomatis FIX-3 (keterbacaan): balon obrolan NPC, kotak quest, baris tujuan, penanda peta, Danger Gauge,
 * teks skill dan gear, dan tombol "Ke kota" hanya di panel TES. Alur New Game sampai Desa Lantai 2 dijalankan
 * dengan mengetuk layar seperti pemain (hasil laga dipaksa lewat Tempur._test), di layar 390x844 dan 360x780.
 * Jalankan dari akar repo:  node tests/fix3_uji.js   (Playwright + Chromium)
 *   FIX3_FOTO=<folder>   simpan tangkapan layar (balon, kotak quest, minimap, baris tujuan)
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };
const J = JSON.stringify;
const SHOTS = process.env.FIX3_FOTO || "";

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}

// ---------------------------------------------------------------------------- A. Data
function partData() {
  console.log("A. Data dan sumber");
  global.window = global;
  require(path.join(ROOT, "js/data_master.js"));
  const D = window.AeternaData;
  const skills = Object.values(D.SKILLS);
  const code = /[A-Z]{3,}|\[|\]|_|dmgType|scale/;
  check("Semua " + skills.length + " skill punya desc tanpa kode", skills.length === 88 && skills.every((s) => s.desc && !code.test(s.desc.replace(/\b(HP|FP|SPD|ATK|DEF|RES|CRIT|EVA|ACC|BGM|AoE|EXP)\b/g, ""))),
    skills.filter((s) => !s.desc || code.test(s.desc.replace(/\b(HP|FP|SPD|ATK|DEF|RES|CRIT|EVA|ACC|BGM|AoE|EXP)\b/g, ""))).map((s) => s.id + ": " + s.desc));
  const texts = skills.map((s) => s.desc + " " + ((s.milestoneLv5 && s.milestoneLv5.desc) || ""));
  check("Teks skill (termasuk Lv5) tanpa BREAK[ ], tanpa rahasia, peti, atau jebakan", !texts.some((t) => /BREAK\[|rahasia|\bpeti\b|jebakan/i.test(t)), texts.filter((t) => /BREAK\[|rahasia|\bpeti\b|jebakan/i.test(t)));
  const M = D.ENEMY_CLASS_MULTS;
  check("EXP per zona: MOB 40, ELITE 95 (PE-9c), MINI_BOSS tetap 220", J([M.MOB.expPerZone, M.ELITE.expPerZone, M.MINI_BOSS.expPerZone]) === "[40,95,220]");
  check("Koin per zona tidak berubah (MOB 30, ELITE 65)", M.MOB.coinPerZone === 30 && M.ELITE.coinPerZone === 65);
  const roam = fs.readFileSync(path.join(ROOT, "js/roaming.js"), "utf8");
  check("Danger Gauge (FIX-4): 0,032 / 0,041 / 0,055", roam.includes("? 0.032 : (state.mapType === 'FLOOR' ? 0.041 : 0.055)"));
  check("BUILD sah, minimal v3.13-81 (Kartu Jelajah)", require("./bantu_uji_umum.js").buildMin(81));
  check("index.html dan roaming.js tanpa tombol btn-roam-exit", !/btn-roam-exit/.test(roam + fs.readFileSync(path.join(ROOT, "index.html"), "utf8")));
}

// ---------------------------------------------------------------------------- Alat di halaman (window.__p)
function installTools() {
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const P = window.__p = { scenes: [], toasts: [], boxes: [], notices: [], events: [], sleep };
  const arc = window.AeternaStory.arc1;
  window.AeternaStory.arc1 = new Proxy(arc, { get(t, k) { if (typeof k === "string" && t[k] && P.scenes[P.scenes.length - 1] !== k) P.scenes.push(k); return t[k]; } });
  const trigger = Cerita.trigger;
  Cerita.trigger = function (e, done) { P.events.push(Object.assign({}, e)); return trigger.apply(this, arguments); };
  const toast = UI.toast;
  UI.toast = (m, t) => { P.toasts.push(String(m)); toast(m, t); };
  const notice = UI.questNotice;
  UI.questNotice = (kind, id) => { P.notices.push({ kind, id, playing: Cerita.isPlaying(), screen: UI.getScreen() }); notice(kind, id); };
  new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => {
    if (n.id === "quest-box") P.boxes.push({ kind: n.dataset.kind, id: n.dataset.quest, playing: Cerita.isPlaying(), screen: UI.getScreen(), text: n.textContent });
  }))).observe(document.getElementById("app"), { childList: true });
  // Catat teks yang digambar di kanvas peta (label "Desa Singgah").
  P.drawn = new Set();
  const fill = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t) { if (this.canvas.id === "roaming-canvas") P.drawn.add(String(t)); return fill.apply(this, arguments); };

  P.screen = () => UI.getScreen();
  P.box = () => document.getElementById("quest-box");
  async function fight() {
    const T = Tempur._test;
    if (!T.B || !T.B.active || T.B.phase === "ENDED") return;
    T.manual(true);
    for (let i = 0; i < 12 && T.B.active && T.B.phase !== "ENDED"; i++) { T.B.actionSeq++; T.killEnemies(); }
    await sleep(250);
  }
  // Jalankan cerita, tempur, balon, dan kotak quest sampai peta menunggu pemain.
  P.settle = async (opts) => {
    const o = opts || {}, t0 = Date.now();
    let calm = 0, lastKey = "";
    while (Date.now() - t0 < (o.ms || 90000)) {
      await sleep(25);
      if (o.stopAt && P.scenes.includes(o.stopAt)) return "stop";
      const scr = P.screen();
      if (P.box()) { if (o.stopOnBox) return "box"; calm = 0; document.getElementById("btn-quest-ok").click(); continue; }
      if (Roaming.getTalkBalloon()) { if (o.stopOnBalloon) return "balloon"; calm = 0; await sleep(260); if (Roaming.getTalkBalloon()) document.getElementById("talk-layer").click(); continue; }
      const modal = document.getElementById("modal-root");
      if (modal && !modal.hidden) { calm = 0; UI.closeModal(); continue; }
      if (scr === "STORY") {
        calm = 0;
        const btns = Array.from(document.querySelectorAll("#story-choices button")).filter((x) => !x.disabled);
        if (btns.length) btns[0].click(); else document.getElementById("story-box").click();
        continue;
      }
      if (scr === "BATTLE") { calm = 0; await fight(); continue; }
      if (scr === "ROAMING") {
        const s = Roaming.getState(), still = s.engine !== "TIERED" || !Roaming.getRenderStats().player.moving;
        const pos = Roaming.getPosition(), key = pos ? pos.mapId + pos.col + "," + pos.row : "-";
        if (s.active && !s.hold && !s.paused && !UI.isQuestBoxBlocking() && still && key === lastKey) { if (++calm > 14) return "map"; } else calm = 0;
        lastKey = key;
        continue;
      }
      calm = 0;
    }
    throw new Error("tidak tenang: layar " + P.screen() + ", adegan " + P.scenes.slice(-3).join(",") + ", " + JSON.stringify(Roaming.getState()));
  };
  const info = () => Roaming.getMapInfo();
  P.find = (id) => info().objects.find((o) => o.id === id);
  P.tapCell = (c, r) => {
    const cv = document.getElementById("roaming-canvas"), b = cv.getBoundingClientRect(), m = info();
    let x, y;
    if (m.engine === "TIERED") {
      const cam = Roaming.getRenderStats().camera, k = b.width / 720, h = +m.heights[r][c] || 0;
      x = b.left + ((c + 0.5) * 64 - cam.x) * k; y = b.top + ((r + 0.5) * 64 - h * 64 - cam.y) * k;
    } else {
      const cam = Roaming.getState().camera;
      x = b.left + (c + 0.5) * 48 - cam.x; y = b.top + (r + 0.5) * 38 - cam.y;
    }
    cv.dispatchEvent(new PointerEvent("pointerdown", { clientX: x, clientY: y, bubbles: true, button: 0 }));
  };
  const used = (id, from) => P.events.slice(from).some((e) => (e.type === "OBJECT_USED" && e.objectId === id) || (e.type === "TALK_NPC" && e.npcId === id));
  P.walk = async (id, opts) => {
    await P.settle(opts);
    const from = P.events.length, map = Roaming.getState().mapId;
    for (let i = 0; i < 25; i++) {
      const o = P.find(id);
      if (!o) throw new Error("tidak ada " + id + " di " + map);
      P.tapCell(o.c, o.r);
      const r = await P.settle(opts);
      if (r !== "map" || used(id, from) || Roaming.getState().mapId !== map) return r;
    }
    throw new Error("tidak sampai ke " + id + " di " + map + " " + JSON.stringify({ pos: Roaming.getPosition(), obj: P.find(id), screen: P.screen(), engine: info().engine, cam: Roaming.getState().camera }));
  };
  P.hunt = async (done) => {
    for (let i = 0; i < 200; i++) {
      await P.settle();
      if (done()) return i;
      const m = info(), p = Roaming.getPosition();
      // PE-9c: lantai tanpa pertemuan acak; datangi kawanan terdekat yang terlihat di peta.
      const pack = m.objects.filter((o) => o.type === "MONSTER" && o.visible).sort((a, b) => Math.hypot(a.c - p.col, a.r - p.row) - Math.hypot(b.c - p.col, b.r - p.row))[0];
      if (pack) { P.tapCell(pack.c, pack.r); continue; }
      const free = (c, r) => m.walkable[r] && m.walkable[r][c] === "." && !m.objects.some((o) => o.c === c && o.r === r) && m.heights[r][c] === m.heights[p.row][p.col];
      const cells = [];
      for (let d = 4; d >= 1 && !cells.length; d--) [[d, 0], [-d, 0], [0, d], [0, -d]].forEach(([x, y]) => { if (free(p.col + x, p.row + y)) cells.push([p.col + x, p.row + y]); });
      const t = cells[i % cells.length];
      P.tapCell(t[0], t[1]);
    }
    throw new Error("syarat buruan tidak tercapai");
  };
  P.go = async (cfg) => { UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start(cfg); return P.settle(); };
  const rect = (el) => { if (!el || el.hidden || !el.offsetParent && el.id !== "quest-box") return null; const r = el.getBoundingClientRect(); return r.width && r.height ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
  P.rect = (sel) => rect(document.querySelector(sel));
  // Elemen yang bertumpuk dengan sel (selektor) lain.
  P.overlaps = (sel, others) => {
    const a = P.rect(sel);
    return others.filter((s) => { const b = P.rect(s); return a && b && a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5; });
  };
  P.inView = (sel) => { const a = P.rect(sel); return !!a && a.l >= 0 && a.t >= 0 && a.r <= innerWidth + 0.5 && a.b <= innerHeight + 0.5; };
  // Tekan arah, ketuk peta, dan tombol aksi: posisi dan Danger Gauge tidak boleh berubah.
  P.frozen = async () => {
    const snap = () => J2([Roaming.getPosition(), Roaming.getState().danger]);
    const J2 = JSON.stringify, before = snap(), p = Roaming.getPosition(), events = P.events.length;
    for (const code of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]) {
      window.dispatchEvent(new KeyboardEvent("keydown", { code }));
      await sleep(180);
      window.dispatchEvent(new KeyboardEvent("keyup", { code }));
    }
    P.tapCell(Math.max(0, p.col - 3), p.row);
    document.getElementById("btn-roam-act").click();
    await sleep(500);
    return { same: snap() === before && P.events.length === events, before, after: snap() };
  };
  P.marks = () => Roaming.getMinimapMarks();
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

async function openGame(browser, base, size, errors) {
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: SHOTS ? 2 : 1, serviceWorkers: "block" });
  await require("./bantu_uji_umum.js").kendaliKetuk(ctx);
  const page = await ctx.newPage();
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/Failed to load resource|ERR_|AudioContext|Service Worker registration blocked/.test(m.text())) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  await page.goto(base + "index.html");
  await page.waitForFunction(() => window.Sistem && window.Tempur && window.Roaming && window.Cerita && window.UI && window.AeternaStory && window.AeternaStory.arc1);
  await page.evaluate(installTools);
  return {
    page,
    ev: (fn, a) => page.evaluate(fn, a === undefined ? null : a),
    shot: async (name) => {
      if (!SHOTS) return;
      fs.mkdirSync(SHOTS, { recursive: true });
      await page.screenshot({ path: path.join(SHOTS, name + "_" + size.width + "x" + size.height + ".png") });
    },
    close: () => ctx.close()
  };
}

// ---------------------------------------------------------------------------- B. Alur di browser
const HUD = ["#hud", "#minimap", "#quest-line", "#btn-roam-act"];

async function partFlow(browser, base, size) {
  const tag = size.width + "x" + size.height;
  console.log("B. New Game sampai Desa Lantai 2 (" + tag + ")");
  const errors = [], g = await openGame(browser, base, size, errors);

  // ---- kotak quest pertama ----
  await g.ev(async () => { document.getElementById("btn-new-game").click(); document.querySelector('#new-tutorial [data-tutorial="OFF"]').click(); document.getElementById("btn-new-standard").click(); await __p.settle({ stopOnBox: true }); });
  let r = await g.ev(async () => {
    const box = __p.box();
    if (!box) return null;
    const out = { kind: box.dataset.kind, text: box.textContent, inView: __p.inView(".quest-card") && __p.inView("#btn-quest-ok"), playing: Cerita.isPlaying(), screen: __p.screen() };
    await __p.sleep(350);
    out.frozen = await __p.frozen();
    box.click(); // ketukan di luar tombol tidak menutup
    out.stays = __p.box() === box;
    return out;
  });
  check("Kotak quest muncul sesudah adegan pembuka, di dalam layar, berjudul dan bertujuan", r && r.kind === "new" && /Quest utama baru/.test(r.text) && /Pemanasan di Padang/.test(r.text) && /Kalahkan seekor Serigala Padang/.test(r.text) && r.inView && !r.playing && r.screen === "ROAMING", r);
  check("Selama kotak terbuka: gerak, aksi, dan Danger Gauge ditahan", r && r.frozen.same, r && r.frozen);
  check("Kotak hanya tertutup lewat tombol", r && r.stays);
  await g.shot("kotak_quest_baru");

  // ---- jalan ke Desa Lantai 2 ----
  await g.ev(async () => { await __p.settle(); await __p.walk("obj_tgate_1"); });
  await g.ev(async () => { await __p.hunt(() => __p.scenes.includes("z1_f1_intro_toma")); await __p.hunt(() => __p.scenes.includes("z1_f1_plains_adapt")); });
  r = await g.ev(async () => {
    await __p.settle();
    const block = __p.find("obj_block_f1");
    // Kartu Jelajah: tangga naik (jauh di utara) baru ditandai sesudah petaknya terungkap.
    const up = __p.find("obj_stairs_1"), open = Sistem.getExplored("floor_1").includes(Math.floor(up.r / 4) * 16 + Math.floor(up.c / 4));
    return { story: block.story, up: up.visible, open, marks: __p.marks(), line: document.getElementById("quest-line").textContent, hidden: document.getElementById("quest-line").hidden };
  });
  check("Lantai 1: penghadang dengan adegan siap diberi \"!\" (dunia dan minimap)", r.story && r.marks.some((m) => m.kind === "STORY" && m.id === "obj_block_f1"), r);
  check("Minimap Lantai 1: tangga turun ditandai, tangga naik belum (petaknya belum terungkap)", r.marks.some((m) => m.kind === "STAIRS_DOWN") && r.up && !r.open && !r.marks.some((m) => m.kind === "STAIRS_NEXT"), r);
  r = await g.ev(async () => {
    const q = document.getElementById("quest-line"), main = Sistem.state.quests.active.filter((x) => AeternaData.QUEST_CATALOG[x.id].type === "MAIN").pop();
    const def = AeternaData.QUEST_CATALOG[main.id];
    const out = { text: q.textContent, want: def.desc || def.title, inView: __p.inView("#quest-line"), over: __p.overlaps("#quest-line", ["#minimap", "#roaming-overlay .bar.danger", "#hud"]), h: q.offsetHeight };
    // Tinggi minimal 44 px (target sentuh), jadi yang dihitung barisnya.
    const cs = getComputedStyle(q); out.lines = (q.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / parseFloat(cs.lineHeight);
    q.click(); out.open = [q.classList.contains("open"), q.scrollWidth <= q.clientWidth + 1, q.offsetHeight];
    out.overOpen = __p.overlaps("#quest-line", ["#minimap", "#roaming-overlay .bar.danger", "#hud"]);
    return out;
  });
  check("Baris tujuan: hanya tujuan quest MAIN aktif (FIX-4), maksimal 2 baris", r.text === r.want && r.inView && r.h <= 44 && r.lines > 0 && r.lines <= 2.2, r);
  check("Baris tujuan tidak menutupi Danger Gauge, minimap, HUD, (juga saat dibuka)", !r.over.length && !r.overOpen.length, r);
  check("Ketuk baris tujuan: teks lengkap terbaca", r.open[0] && r.open[1], r.open);
  await g.shot("baris_tujuan_terbuka");
  await g.ev(() => document.getElementById("quest-line").click());
  await g.shot("minimap_lantai1");

  await g.ev(async () => { await __p.walk("obj_block_f1"); });
  r = await g.ev(() => ({ story: __p.find("obj_block_f1") ? __p.find("obj_block_f1").story : false, marks: __p.marks() }));
  check("\"!\" hilang sesudah adegannya diputar", !r.story && !r.marks.some((m) => m.id === "obj_block_f1" && m.kind === "STORY"), r);
  await g.ev(async () => { await __p.walk("obj_stairs_1"); await __p.settle(); });
  r = await g.ev(() => { __p.drawn.clear(); return new Promise((ok) => setTimeout(() => ok({ map: Roaming.getState().mapId, label: __p.drawn.has("Desa Singgah"), marks: __p.marks(), gate: __p.find("obj_vgate_2").story }), 200)); });
  check("Lantai 2: gerbang desa berlabel \"Desa Singgah\" dan ditandai di minimap", r.map === "floor_2" && r.label && r.marks.some((m) => m.kind === "VILLAGE_GATE"), r);
  await g.ev(async () => { await __p.walk("obj_vgate_2"); await __p.settle(); });
  r = await g.ev(() => ({ map: Roaming.getState().mapId, scenes: __p.scenes }));
  check("Sampai Desa Lantai 2 dan adegan malam desa terputar", r.map === "village_2" && r.scenes.includes("z1_f2_village_night"), r.map);

  // ---- "!" di gerbang desa dan NPC ----
  r = await g.ev(async () => {
    const inside = __p.marks().filter((m) => m.kind === "STORY").map((m) => m.id);
    await __p.walk("obj_vexit_2"); await __p.settle();
    return { inside, gate: __p.find("obj_vgate_2").story, block: __p.find("obj_block_f2").story, marks: __p.marks().filter((m) => m.kind === "STORY").map((m) => m.id) };
  });
  check("Desa: pemain dengan adegan siap diberi \"!\"", r.inside.includes("npc_player_f2_1") && r.inside.includes("npc_player_f2_2"), r.inside);
  check("Lantai 2: VILLAGE_GATE diberi \"!\" karena ada pemicu siap di desa; penghadang belum", r.gate && r.marks.includes("obj_vgate_2") && !r.block, r);
  await g.shot("minimap_lantai2");

  // ---- balon obrolan ----
  await g.ev(async () => { await __p.walk("obj_vgate_2"); });
  await g.shot("tanda_seru_desa");
  await g.ev(async () => { await __p.walk("npc_player_f2_1"); await __p.walk("npc_elder_f2"); await __p.settle(); });
  const before = await g.ev(() => __p.scenes.length);
  r = await g.ev(async () => {
    const res = await __p.walk("npc_innkeeper_f2", { stopOnBalloon: true });
    if (res !== "balloon") return { res };
    await __p.sleep(300);
    const b = Roaming.getTalkBalloon();
    const out = { res, b, hold: Roaming.getState().hold, inView: __p.inView("#talk-balloon"), over: __p.overlaps("#talk-balloon", ["#hud", "#minimap", "#quest-line", "#btn-roam-act"]),
      name: document.querySelector("#talk-balloon strong").textContent, text: document.querySelector("#talk-balloon p").textContent, screen: __p.screen(), toasts: __p.toasts.filter((t) => t.indexOf(b.name + ":") === 0) };
    out.frozen = await __p.frozen();
    return out;
  });
  check("Obrolan biasa tampil sebagai balon (nama + satu baris), bukan toast atau kotak cerita", r.b && r.name && r.text === r.b.text && r.screen === "ROAMING" && !r.toasts.length && (await g.ev(() => __p.scenes.length)) === before, r);
  check("Balon di dalam layar dan tidak tertutup HUD atau tombol Periksa", r.inView && r.over && !r.over.length, r);
  check("Selama balon terbuka gerak ditahan", r.hold && r.frozen && r.frozen.same, r);
  await g.shot("balon_obrolan");
  r = await g.ev(async () => {
    const lines = [];
    while (Roaming.getTalkBalloon() && lines.length < 10) {
      lines.push(Roaming.getTalkBalloon().text);
      document.getElementById("talk-layer").click();
      await __p.sleep(300);
    }
    const total = lines.length;
    await __p.settle();
    return { total, lines, hold: Roaming.getState().hold, gone: !document.getElementById("talk-layer") };
  });
  check("Satu baris per ketukan; ketukan terakhir menutup balon dan melepas kendali", r.total >= 1 && new Set(r.lines).size === r.total && !r.hold && r.gone, r);

  // ---- urutan dan antrean kotak quest ----
  r = await g.ev(() => ({ boxes: __p.boxes, notices: __p.notices, toasts: __p.toasts, done: Sistem.state.quests.completed, active: Sistem.state.quests.active.map((q) => q.id) }));
  const keys = r.boxes.map((b) => b.kind + ":" + (b.kind === "level" ? b.text : b.id)); // kotak Level up (RU-2) tanpa id: dibedakan angkanya
  check("Tidak ada kotak quest dobel", new Set(keys).size === keys.length, keys);
  check("Setiap quest selesai (termasuk autoComplete) punya kotak \"Quest selesai\"", r.done.every((id) => keys.includes("done:" + id)) && r.done.includes("mq_z1_intro_hunt"), { done: r.done, keys });
  check("Setiap quest aktif punya kotak \"Quest baru\"", r.active.every((id) => keys.includes("new:" + id)), { active: r.active, keys });
  check("Tidak ada toast \"Quest baru\", \"Quest dimulai\", atau \"Quest selesai\"", !r.toasts.some((t) => /Quest (baru|selesai|dimulai)/.test(t)), r.toasts.filter((t) => /Quest/.test(t)));
  check("Kotak tidak pernah tampil di tengah adegan atau tempur", r.boxes.every((b) => !b.playing && b.screen !== "STORY" && b.screen !== "BATTLE"), r.boxes.filter((b) => b.playing));
  check("Quest yang diambil di tengah adegan ditampilkan sesudahnya", r.notices.some((n) => n.playing), r.notices);
  const hunt = r.boxes.find((b) => b.kind === "done" && b.id === "mq_z1_reach_f2_village");
  check("Kotak \"Quest selesai\" berisi judul dan hadiah", hunt && /Desa Sebelum Malam/.test(hunt.text) && /Koin\s*\+40/.test(hunt.text) && /\+60 EXP/.test(hunt.text), hunt);

  r = await g.ev(async () => {
    Sistem.newGame("STANDARD");
    await __p.go({ mapId: "floor_1" });
    Sistem.startQuest("mq_z1_f1_rescue");
    await __p.settle();
    const from = __p.boxes.length;
    Sistem.startQuest("mq_z1_reach_f2_village");
    Sistem.completeQuest("mq_z1_f1_rescue", { source: "SCRIPT" });
    UI.questNotice("done", "mq_z1_f1_rescue"); // ulangan diabaikan
    await __p.settle({ stopOnBox: true });
    await __p.sleep(350);
    const first = __p.box().dataset.kind + ":" + __p.box().dataset.quest;
    document.getElementById("btn-quest-ok").click();
    const second = __p.box() && __p.box().dataset.kind + ":" + __p.box().dataset.quest;
    await __p.settle();
    return { first, second, all: __p.boxes.slice(from).map((b) => b.kind + ":" + b.id) };
  });
  check("Antrean: \"selesai\" dulu lalu \"baru\", satu per satu, tidak dobel", r.first === "done:mq_z1_f1_rescue" && r.second === "new:mq_z1_reach_f2_village" && r.all.length === 2, r);

  r = await g.ev(async () => {
    const out = {};
    Cerita.runSample();
    await __p.sleep(200);
    Sistem.completeQuest("mq_z1_reach_f2_village", { source: "SCRIPT" });
    await __p.sleep(600);
    out.during = [__p.screen(), !!__p.box()];
    await __p.settle({ stopOnBox: true });
    out.after = [__p.screen(), __p.box() && __p.box().dataset.quest];
    await __p.settle();
    return out;
  });
  check("Quest selesai saat adegan berjalan: kotak menunggu sampai adegan usai", r.during[0] === "STORY" && !r.during[1] && r.after[0] === "ROAMING" && r.after[1] === "mq_z1_reach_f2_village", r);

  // ---- balon di tepi layar ----
  r = await g.ev(async () => {
    const out = [];
    AeternaMaps.fix3_map = { id: "fix3_map", mapType: "FLOOR", zone: 1, floor: 3, name: "uji", w: 16, h: 16, danger: false, legend: "z1",
      tiles: Array(16).fill("g".repeat(16)), heights: Array(16).fill("0".repeat(16)), stairs: [], props: [], objects: [],
      npcs: [{ id: "a", col: 0, row: 0, name: "Warga Pojok", talk: ["Baris satu yang agak panjang supaya balonnya melebar ke dua baris.", "Baris dua."] }, { id: "b", col: 15, row: 15, name: "Warga Bawah", talk: ["Halo."] }],
      spawns: { default: { col: 0, row: 1, dir: "UP" }, b: { col: 15, row: 14, dir: "DOWN" } }, bgm: "explore", light: "DAY" };
    for (const spawn of ["default", "b"]) {
      await __p.go({ mapId: "fix3_map", spawn });
      await __p.sleep(400);
      document.getElementById("btn-roam-act").click();
      await __p.settle({ stopOnBalloon: true });
      out.push({ inView: __p.inView("#talk-balloon"), over: __p.overlaps("#talk-balloon", ["#hud", "#minimap", "#quest-line", "#btn-roam-act"]), total: Roaming.getTalkBalloon().total });
      await __p.settle();
    }
    delete AeternaMaps.fix3_map;
    return out;
  });
  check("NPC di pojok atas dan bawah peta: balon tetap di dalam layar dan bebas HUD/tombol Periksa", r.length === 2 && r.every((x) => x.inView && !x.over.length) && r[0].total === 2, r);

  // ---- penanda tidak membocorkan rahasia ----
  r = await g.ev(async () => {
    Sistem.newGame("STANDARD");
    // Nyalakan semua syarat pemicu agar sebanyak mungkin "!" tampil.
    AeternaStory.triggers.forEach((t) => { if (t.reqFlag) Sistem.setFlag(t.reqFlag, true); });
    ["L5_BOSS_CLEARED", "F2_PASS_CLEARED", "F3_PATH_CLEARED", "F4_GATE_CLEARED"].forEach((f) => Sistem.setFlag(f, true));
    const allowed = ["STAIRS_NEXT", "STAIRS_DOWN", "VILLAGE_GATE", "VILLAGE_EXIT", "DUNGEON_GATE", "PORTAL_EXIT", "STORY"];
    const storyTypes = ["NPC", "FACILITY", "BLOCKER", "BOSS", "INSCRIPTION", "DOOR", "SWITCH", "WARP", "STAIRS", "STAIRS_NEXT", "DUNGEON_GATE", "VILLAGE_GATE", "VILLAGE_EXIT", "TOWN_GATE"];
    const bad = [], seen = {}, buttons = [];
    // Kartu Jelajah: semua petak lantai dibuka agar semua penanda yang boleh tampil ikut diperiksa.
    for (let f = 1; f <= 5; f++) Sistem.markExplored("floor_" + f, Array.from({ length: 576 }, (_, i) => i));
    for (const mapId of ["town_z1", "floor_1", "floor_2", "floor_3", "floor_4", "floor_5", "village_2", "village_3", "village_4", "md_z1_1", "dungeon_l5"]) {
      await __p.go({ mapId });
      const objects = Roaming.getMapInfo().objects, byId = {};
      objects.forEach((o) => { byId[o.id] = o; if (o.story && storyTypes.indexOf(o.type) === -1) bad.push([mapId, o.id, o.type]); });
      __p.marks().forEach((m) => { seen[m.kind] = true; const o = byId[m.id]; if (allowed.indexOf(m.kind) === -1 || !o || !o.visible || /TRAP|CHEST|MATERIAL|MD_GATE|MINI_DUNGEON/.test(o.type)) bad.push([mapId, m.id, m.kind]); });
      Array.from(document.querySelectorAll("button")).forEach((b) => { if (/ke kota/i.test(b.textContent) && !b.closest("#dev-panel")) buttons.push([mapId, b.id]); });
    }
    await __p.go({ mapId: "md_z1_1" });
    const md = __p.marks().filter((m) => m.kind === "PORTAL_EXIT").map((m) => m.id);
    return { bad, seen: Object.keys(seen), buttons, md };
  });
  check("Semua peta: tidak ada penanda pada jebakan, peti, material, gerbang mini dungeon, atau objek tersembunyi", !r.bad.length, r.bad);
  check("Penanda tangga, gerbang desa, pintu desa, gerbang dungeon muncul di petanya", ["STAIRS_NEXT", "STAIRS_DOWN", "VILLAGE_GATE", "VILLAGE_EXIT", "DUNGEON_GATE", "PORTAL_EXIT", "STORY"].every((k) => r.seen.includes(k)), [r.seen, r.md]);
  check("Tidak ada tombol \"Ke kota\" di permainan biasa", !r.buttons.length, r.buttons);

  r = await g.ev(async () => {
    await __p.go({ mapId: "floor_2" });
    const toggle = document.getElementById("dev-toggle");
    toggle.click();
    const btn = Array.from(document.querySelectorAll("#dev-panel button")).find((b) => b.textContent === "Ke kota");
    if (btn) btn.click();
    toggle.click();
    await __p.settle();
    return { has: !!btn, map: Roaming.getState().mapId, loc: Sistem.state.world.locationType };
  });
  check("\"Ke kota\" ada di panel TES dan membawa ke kota", r.has && r.map === "town_z1" && r.loc === "TOWN", r);

  // ---- toast, teks skill, nama gear ----
  r = await g.ev(async () => {
    const root = document.getElementById("toast-root");
    UI.toast("uji lama toast", "info");
    const has = () => Array.from(root.children).some((c) => c.textContent === "uji lama toast");
    await __p.sleep(3700);
    const late = has();
    await __p.sleep(900);
    return [late, has()];
  });
  check("Toast lain bertahan 4 detik", r[0] && !r[1], r);

  r = await g.ev(async () => {
    UI.openPanel("skills");
    await __p.sleep(200);
    const det = document.getElementById("skill-detail"), texts = [];
    const nodes = Array.from(document.querySelectorAll("#skill-tree button"));
    for (const n of nodes) { n.click(); texts.push(det.textContent); }
    UI.closeModal();
    return { n: nodes.length, texts, desc: Object.values(AeternaData.SKILLS).filter((s) => texts.some((t) => t.includes(s.desc))).length };
  });
  check("Panel Skill menampilkan deskripsi, tanpa baris \"Efek:\" berkode", r.n > 0 && r.desc > 0 && !r.texts.some((t) => /Efek:|dmgType|scale |BREAK\[/.test(t)), { n: r.n, desc: r.desc, sample: r.texts.slice(0, 2) });

  r = await g.ev(async () => {
    Sistem.newGame("STANDARD");
    const st = Sistem.state;
    st.inventory.gearBag.push(Object.assign(Sistem.createGearItem ? {} : {}, { uid: "g_lama", baseId: "wea_z1_c_sword", name: "Pedang Besi Z1", slot: "weapon", subtype: "sword", zone: 1, grade: "COMMON", reinforce: 0 }));
    st.inventory.unappraised.push({ uid: "u_lama", name: "Relik [Belum Dinilai] Z1", zone: 1, minGrade: "RARE" });
    st.roster.sora.equip.accessory = { uid: "a_lama", baseId: "acc_z1_c_ring", name: "Cincin Guild Z10", slot: "accessory", subtype: "ring", zone: 1, grade: "COMMON", reinforce: 0 };
    Sistem.save();
    Sistem.load();
    const s = Sistem.state;
    return [s.inventory.gearBag.find((x) => x.uid === "g_lama"), s.inventory.unappraised.find((x) => x.uid === "u_lama"), s.roster.sora.equip.accessory].map((x) => x && [x.name, x.baseId || x.uid]);
  });
  check("Save lama: nama gear tanpa akhiran zona, ID tetap", J(r) === J([["Pedang Rintis Padang", "wea_z1_c_sword"], ["Relik [Belum Dinilai]", "u_lama"], ["Cincin Guild", "acc_z1_c_ring"]]), r);

  check("Tidak ada error atau warning konsol", !errors.length, errors.slice(0, 8));
  await g.close();
}

(async () => {
  partData();
  const srv = await startServer();
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const browser = await chromium.launch();
  try {
    for (const size of [{ width: 390, height: 844 }, { width: 360, height: 780 }]) await partFlow(browser, base, size);
  } catch (e) {
    check("Uji berjalan sampai selesai", false, String(e.message).slice(0, 900));
  }
  await browser.close();
  srv.close();
  const bad = results.filter((x) => !x.ok).length;
  console.log("\nHasil: " + (results.length - bad) + "/" + results.length + " lulus.");
  process.exit(bad ? 1 : 0);
})();
