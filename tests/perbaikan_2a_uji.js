/* Uji kartu Perbaikan 2A (P0 v3.13: 3.1, 3.3, 3.5, 5.9g D-G, 8.6): tujuh belas pelajaran dan tiga pelajaran terpandu,
 * konfirmasi, NPC yang membuka panel, pilihan cerita, joystick, nama relik, dan temuan audit M1, K1, K2, K3.
 * Kode asli di Chromium, layar 360x640, ketukan sentuh sungguhan untuk pelajaran terpandu.
 * Jalankan dari akar repo:  node tests/perbaikan_2a_uji.js [nama skenario]
 *   FOTO_2A=<folder>   simpan tangkapan layar (skala 2)
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const V = require("./bantu_uji_umum.js");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".mp4": "video/mp4", ".woff2": "font/woff2" };
const SHOTS = process.env.FOTO_2A || "";
const ONLY = process.argv[2] || "";
const LANES = 4;
const J = JSON.stringify;
const KEY = "aeterna_pwa_settings";

// Urutan dan judul dari kartu.
const TITLES = {
  move: "Gerak & Interaksi", parry: "Menangkis Serangan", skill: "Skill & Bilah FP", break: "Break Pertahanan", stats: "Poin Stat & Skill",
  bag: "Tas & Pouch", quest_board: "Papan Quest", market: "Membeli di Pasar", forge: "Menempa Gear", warp: "Pindah Cepat (Warp)",
  facility: "Layanan Bangunan", pouch: "Atur Isi Pouch", equip: "Memasang Gear", sell: "Menjual Barang", appraise: "Menilai Relik",
  melt: "Lebur Bahan & Gear", support: "Bantuan Regu"
};
const IDS = Object.keys(TITLES);
const UNTIL = {
  stats: ["PANEL:quickmenu", "PANEL:character", "STAT_SPENT", "TAB:SKILL", "SKILL_LEARNED"],
  pouch: ["PANEL:quickmenu", "PANEL:gear", "ITEM_PICKED", "ITEM_MOVED"],
  equip: ["PANEL:quickmenu", "PANEL:gear", "GEAR_PICKED", "GEAR_WORN"]
};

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

// Alat uji di halaman (window.__u). Pemicu adegan dan pemeriksaan quest dimatikan; P.scene menyalakan "adegan diputar".
function helpers() {
  const T = Tempur._test, $ = (s) => document.querySelector(s);
  const P = window.__u = { T, $, scene: false };
  P.sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  P.wait = (f, what) => new Promise((ok, no) => {
    const t0 = Date.now();
    const t = setInterval(() => { if (f()) { clearInterval(t); ok(); } else if (Date.now() - t0 > 10000) { clearInterval(t); no(new Error("lama: " + what)); } }, 15);
  });
  Cerita.trigger = (e, done) => setTimeout(() => done && done({ played: P.scene && e.type === "TALK_NPC" }), 0);
  Cerita.checkQuestTriggers = (done) => setTimeout(() => done && done({ played: false }), 0);
  P.set = () => JSON.parse(localStorage.getItem("aeterna_pwa_settings") || "{}");
  P.put = (o) => localStorage.setItem("aeterna_pwa_settings", JSON.stringify(Object.assign(P.set(), o)));
  P.seen = () => P.set().tutorialSeen || [];
  P.up = () => ($("#tutorial") ? $("#tutorial").dataset.id : null);
  P.step = () => ($("#tutorial") ? Number($("#tutorial").dataset.step) : 0);
  P.lesson = (id) => P.wait(() => P.up() === id, "pelajaran " + id + ", tampil: " + P.up());
  P.close = async () => { await P.sleep(480); $("#tutorial").click(); };
  P.free = () => P.wait(() => { const s = Roaming.getState(); return s.active && !s.hold && !s.paused; }, "kendali peta");
  P.go = async (mapId, spawn) => { Tempur.stop(); UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start({ mapId, spawn: spawn || "default" }); await P.free(); };
  P.obj = (id) => Roaming.getMapInfo().objects.find((o) => o.id === id);
  // Sel yang bisa diinjak di dekat (c, r): cocok = saringan jarak.
  P.cell = (c, r, ok) => {
    const m = Roaming.getMapInfo(); let best = null;
    m.walkable.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const d = Math.max(Math.abs(x - c), Math.abs(y - r)); if (row[x] === "." && (!ok || ok(x, y, d)) && (!best || d < best.d)) best = { d, col: x, row: y }; } });
    return best;
  };
  // Berdiri di sebelah NPC, menghadapnya, lalu ketuk tombol aksi.
  P.talk = async (map, id) => {
    await P.go(map); const o = P.obj(id); if (!o) throw new Error("tidak ada " + id);
    const m = Roaming.getMapInfo(), at = [[0, 1, "UP"], [0, -1, "DOWN"], [1, 0, "LEFT"], [-1, 0, "RIGHT"]].find(([x, y]) => (m.walkable[o.r + y] || "")[o.c + x] === "." && m.heights[o.r + y][o.c + x] === m.heights[o.r][o.c]);
    await P.go(map, { col: o.c + at[0], row: o.r + at[1], dir: at[2] });
    await P.wait(() => !$("#btn-roam-act").disabled && /^Bicara/.test($("#btn-roam-act").textContent), "tombol Bicara " + id + ": " + $("#btn-roam-act").textContent); $("#btn-roam-act").click();
  };
  P.walk = async (code, until) => { window.dispatchEvent(new KeyboardEvent("keydown", { code })); const t = Date.now(); while (!until() && Date.now() - t < 2500) await P.sleep(16); window.dispatchEvent(new KeyboardEvent("keyup", { code })); await P.sleep(300); };
  P.panel = () => ($("#modal-root").hidden ? null : $("#sheet").dataset.panel);
  P.boxes = () => Array.from(document.querySelectorAll("#tutorial .tut-frames i"), (f) => { const r = f.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); });
  P.levelUp = async (exp) => {
    Sistem.addExp(exp || 400, false, 1); await P.wait(() => $("#quest-box"), "Level up");
    while ($("#quest-box")) { await P.sleep(450); $("#btn-quest-ok").click(); await P.sleep(20); }
  };
  P.fight = (enemies, extra) => {
    UI.closeModal();
    Tempur.start(Object.assign({ zone: 1, floor: 3, canFlee: true, enemies: enemies.map((speciesId) => ({ speciesId, level: 3 })) }, extra), () => {});
    T.manual(true);
    T.B.allies.forEach((u) => { u.baseEva = -1000; u.hp = u.maxHp = 9999; });
  };
  P.turn = (id) => { let n = 0; while (T.B.active && n++ < 80) { T.nextTurn(); if (T.B.parry) T.finishParry(); if (T.B.activeUnit && T.B.activeUnit.id === id) return true; } return false; };
  P.toasts = () => Array.from(document.querySelectorAll(".toast"), (t) => t.textContent);
}

const S = [];
const on = (seen, extra) => Object.assign({ tutorial: true, tutorialSeen: seen || [], moveControl: "TAP" }, extra);
const but = (...ids) => IDS.filter((i) => ids.indexOf(i) === -1);

// ---- Bagian 1: data dan Panduan ----
S.push(["data", on(IDS), async (X) => {
  const a = await X.ev(() => AeternaData.TUTORIALS);
  X.check("17 pelajaran, urutan dan judul sesuai kartu, judul maks 20 huruf", J(a.map((t) => [t.id, t.title])) === J(Object.entries(TITLES)) && a.every((t) => t.title.length <= 20), a.map((t) => t.title));
  const long = a.flatMap((t) => [t.lines, t.linesTap, t.linesNoAid].filter(Boolean).concat((t.steps || []).map((s) => [s.text])).map((l) => [t.id, l.join(" ").length]))
    .filter(([id, n]) => n > (["market", "forge", "support"].indexOf(id) !== -1 ? 180 : 110));
  X.check("Teks maks 110 huruf; market, forge, support maks 180", !long.length, long);
  X.check("Langkah terpandu sesuai kartu", Object.keys(UNTIL).every((id) => J(a.find((t) => t.id === id).steps.map((s) => s.until)) === J(UNTIL[id])) && a.filter((t) => t.steps).length === 3);
  const g = await X.ev(() => { UI.switchScreen("TITLE"); UI.openPanel("guide"); const r = Array.from(document.querySelectorAll("#panel-guide [data-guide]")); r[16].click(); return [r.map((b) => b.textContent.trim()), Array.from(document.querySelectorAll("#panel-guide p")).filter((p) => !p.hidden).map((p) => p.textContent)]; });
  X.check("Panduan: 17 judul, teks terbuka saat diketuk", J(g[0]) === J(Object.values(TITLES)) && g[1].length === 1 && g[1][0] === a[16].lines.join(" "), g);
  X.check("BUILD v3.13-102 atau lebih baru, ASSET_VERSION 12 atau lebih baru", V.buildMin(102) && V.assetMin(12), [V.BUILD, V.ASSET_VERSION]);
}]);

// ---- Bagian 1: pelajaran biasa, sekali pada pemicunya ----
S.push(["pasar", on(but("market", "forge", "sell", "appraise", "melt")), async (X) => {
  await X.ev(async () => { Sistem.newGame("STANDARD"); await __u.go("town_z1"); UI.openPanel("market"); });
  for (const [tab, id] of [["PASAR", "market"], ["JUAL", "sell"], ["APPRAISER", "appraise"], ["TEMPA", "forge"], ["LEBUR", "melt"]]) {
    const r = await X.ev(async ([tab, id]) => {
      const P = __u, out = {}, btn = () => P.$("#market-tabs [data-tab=" + tab + "]"); if (tab !== "PASAR") btn().click(); out.up = P.up(); out.text = P.$("#tutorial .tut-text > p").textContent;
      P.$("#tutorial").click(); out.guard = P.up(); await P.sleep(150); out.lit = P.boxes().length;
      return out;
    }, [tab, id]);
    await X.shot("pelajaran_" + id);
    const s = await X.ev(async ([tab, id]) => {
      const P = __u, out = {}; await P.close(); out.after = [P.up(), P.panel(), P.seen().indexOf(id) !== -1];
      if (tab === "PASAR") UI.openPanel("market"); else { P.$("#market-tabs [data-tab=PASAR]").click(); P.$("#market-tabs [data-tab=" + tab + "]").click(); } out.again = P.up(); return out;
    }, [tab, id]);
    X.check("Tab " + tab + ": pelajaran " + id + " tampil, ketukan pertama 0,4 dtk diabaikan, tercatat, sekali saja", r.up === id && r.guard === id && r.lit > 0 && J(s) === J({ after: [null, "market", true], again: null }), [r, s]);
  }
}]);

S.push(["bangunan", on(but("facility")), async (X) => {
  const a = await X.ev(async () => {
    const P = __u, out = {}; Sistem.newGame("STANDARD"); await P.go("town_z1"); const m = P.obj("obj_fac_market"), at = P.at = P.cell(m.c, m.r, (x, y, d) => d === 3);
    await P.go("town_z1", at); await P.sleep(250); out.still = P.up(); const p0 = Roaming.getPosition();
    for (const k of ["ArrowRight", "ArrowDown", "ArrowUp"]) if (!P.up()) await P.walk(k, () => P.up() || Roaming.getPosition().col !== p0.col || Roaming.getPosition().row !== p0.row);
    out.p = [p0, Roaming.getPosition(), [m.c, m.r]]; out.up = P.up(); await P.sleep(100); out.boxes = Array.from(document.querySelectorAll("#tutorial .tut-frames i")).length; const cv = P.$("#tutorial canvas"), px = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data; let lit = 0; for (let i = 3; i < px.length; i += 4) if (px[i] < 20) lit++; out.lit = lit / (px.length / 4); return out;
  });
  X.check("Layanan Bangunan: tidak tampil sebelum bergerak, tampil sesudah pindah petak di dekat Pasar, bangunan disorot", !a.still && a.up === "facility" && a.lit > 0.02, a);
  await X.shot("pelajaran_facility");
  const b = await X.ev(async () => { const P = __u; await P.close(); const n = P.seen().indexOf("facility") !== -1; await P.go("town_z1", P.at); await P.walk("ArrowRight", () => Roaming.getPosition().col > P.at.col + 1); return [n, P.up()]; });
  X.check("Layanan Bangunan sekali saja", J(b) === "[true,null]", b);
  const c = await X.ev(async () => {
    const P = __u, out = {}; P.put({ tutorialSeen: P.seen().filter((i) => i !== "facility") });
    const fac = Roaming.getMapInfo().objects.filter((o) => /^obj_fac_(market|forge|inn)/.test(o.id)), dist = (x, y) => Math.min(...fac.map((o) => Math.max(Math.abs(o.c - x), Math.abs(o.r - y))));
    const at = P.cell(16, 12, (x, y) => dist(x, y) >= 7); await P.go("town_z1", at); await P.walk("ArrowDown", () => Roaming.getPosition().row !== at.row); if (Roaming.getPosition().row === at.row) await P.walk("ArrowRight", () => Roaming.getPosition().col !== at.col);
    const p = Roaming.getPosition(); out.far = [dist(p.col, p.row), p.col !== at.col || p.row !== at.row, P.up()]; out.kinds = fac.length; return out;
  });
  X.check("Lebih dari 4 petak dari layanan: tidak tampil walau sudah bergerak", c.far[0] > 4 && c.far[1] && !c.far[2], c);
}]);

S.push(["bantuan", on(but("support")), async (X) => {
  const a = await X.ev(async () => {
    const P = __u, T = P.T, out = {}; Sistem.newGame("STANDARD"); ["toma", "nata", "shiori", "kensei"].forEach((i) => Sistem.recruitCompanion(i)); Sistem.setActiveParty(["sora", "toma", "nata", "shiori"], "DUNGEON");
    P.fight(["mon_z1_wolf", "mon_z1_wolf"], { supportGauge: true, assists: ["assist_squad"] }); T.B.enemies.forEach((e) => { e.hp = e.maxHp = 99999; });
    out.on = T.B.supportGaugeOn; P.turn("toma"); await P.sleep(20); out.empty = P.up(); T.B.supportGauge = 100; P.turn("nata"); await P.sleep(60); out.full = [P.up(), T.B.activeUnit.id, T.B.supportGauge];
    out.boxes = P.boxes(); const r = P.$("#battle-actions .a-assist").getBoundingClientRect(); out.btn = [r.x, r.y, r.width, r.height].map(Math.round); return out;
  });
  X.check("Bantuan Regu: belum tampil saat meteran belum penuh; giliran party pertama dengan meteran penuh; tombol Bantuan disorot",
    !a.empty && a.full[0] === "support" && a.boxes.length === 1 && Math.abs(a.boxes[0][0] + 4 - a.btn[0]) <= 3 && Math.abs(a.boxes[0][1] + 4 - a.btn[1]) <= 3, a);
  await X.shot("pelajaran_support");
  const b = await X.ev(async () => {
    const P = __u, T = P.T, out = {}; await P.close(); out.after = [P.up(), T.B.tutorHold, P.seen().indexOf("support") !== -1]; T.B.supportGauge = 100; P.turn("sora"); await P.sleep(30); out.again = P.up();
    P.put({ tutorialSeen: P.seen().filter((i) => i !== "support") }); P.fight(["mon_z1_wolf"], { duel: { limitPct: 50 }, supportGauge: true, assists: ["assist_squad"] }); T.B.supportGauge = 100; P.turn("sora"); await P.sleep(30); out.duel = P.up(); Tempur.stop(); return out;
  });
  X.check("Bantuan Regu sekali saja; tidak pernah di duel", J(b) === J({ after: [null, false, true], again: null, duel: null }), b);
}]);

// ---- Bagian 1: pelajaran terpandu ----
// Persiapan tiap pelajaran: berakhir dengan pelajarannya tampil di langkah 1.
const SETUP = {
  stats: async () => { const P = __u; Sistem.newGame("STANDARD"); await P.go("town_z1"); await P.levelUp(400); await P.lesson("stats"); },
  pouch: async () => { const P = __u; Sistem.newGame("STANDARD"); Sistem.grantLoot({ items: [{ id: "potion", qty: 3 }] }, "SCRIPT"); await P.go("town_z1"); await P.lesson("pouch"); },
  equip: async () => {
    const P = __u; Sistem.newGame("STANDARD"); await P.go("town_z1"); await P.sleep(200); if (P.up()) throw new Error("muncul tanpa gear: " + P.up());
    Sistem.grantLoot({ gear: ["wep_z1_c_sword"] }, "SCRIPT"); await P.go("town_z1"); await P.lesson("equip");
  }
};
const ready = (id) => async (X) => X.ev(SETUP[id]);

// Titik yang bisa diketuk di dalam sorotan untuk langkah sekarang.
const POINT = () => {
  const P = __u, def = AeternaData.TUTORIALS.find((t) => t.id === P.up()), step = def.steps[P.step() - 1];
  const mid = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; };
  const ok = (el) => { const [x, y] = mid(el), hit = document.elementFromPoint(x, y); return hit && (hit === el || el.contains(hit)); };
  for (const q of [].concat(step.target)) {
    const all = Array.from(document.querySelectorAll(q)).filter((e) => e.getBoundingClientRect().height && getComputedStyle(e).visibility !== "hidden");
    if (!all.length) continue;
    const inner = all.flatMap((e) => (e.matches("button") ? [e] : Array.from(e.querySelectorAll("button:not(:disabled)"))));
    const want = inner.filter((b) => !/^#skill-(tree|branches)/.test(q) || b.dataset.can || b.id === "btn-skill-learn");
    const learn = want.find((b) => b.id === "btn-skill-learn" && ok(b));
    const got = learn || want.find((b) => ok(b) && !/^([-−]|Batalkan)/.test(b.textContent.trim()));
    if (got) return { q, at: mid(got), text: got.textContent.trim().slice(0, 30) };
  }
  return null;
};

async function doStep(X, log) {
  await X.page.waitForTimeout(460);
  const p = await X.ev(POINT);
  const s = await X.ev(() => [__u.up(), __u.step()]);
  log.push([s, p]);
  if (!p) return false;
  await X.page.touchscreen.tap(p.at[0], p.at[1]);
  await X.page.waitForTimeout(80);
  return true;
}

for (const id of Object.keys(UNTIL)) S.push(["pandu_" + id, on(but(id)), async (X) => {
  const n = UNTIL[id].length;
  await ready(id)(X);
  const before = await X.ev(() => JSON.stringify([Sistem.state.roster, Sistem.state.inventory]));
  // Ketukan di luar sorotan tidak meneruskan apa pun dan tidak menutup pelajaran.
  const out = await X.ev(() => {
    const P = __u, b = P.boxes(), hit = [], inside = (x, y) => b.some((r) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]);
    for (let y = 8; y < 640; y += 24) for (let x = 8; x < 360; x += 24) if (!inside(x, y) && !document.elementFromPoint(x, y).closest("#tutorial")) hit.push([x, y]);
    return { up: P.up(), step: P.step(), boxes: b, leak: hit, skip: P.$(".tut-skip").textContent, h: P.$(".tut-skip").getBoundingClientRect().height };
  });
  X.check("Langkah 1 tampil, satu sorotan, sisa layar tertutup, tombol Lewati ada (min 44 px)", out.up === id && out.step === 1 && out.boxes.length === 1 && !out.leak.length && out.skip === "Lewati" && out.h >= 44, out);
  await X.page.waitForTimeout(450);
  await X.page.touchscreen.tap(12, 628); await X.page.touchscreen.tap(180, 330); await X.page.waitForTimeout(60);
  const same = await X.ev(() => [__u.up(), __u.step(), __u.panel()]);
  X.check("Ketukan di luar sorotan tidak berpengaruh", J(same) === J([id, 1, null]), same);
  const log = [], steps = new Set(), bad = [];
  let shot = 0;
  for (let i = 0; i < 16; i++) {
    const st = await X.ev(() => {
      const P = __u; if (!P.up()) return null;
      const over = (a, b) => Math.min(a.right, b[0] + b[2]) - Math.max(a.left, b[0]) > 1 && Math.min(a.bottom, b[1] + b[3]) - Math.max(a.top, b[1]) > 1;
      const t = P.$(".tut-text").getBoundingClientRect(), k = P.$(".tut-skip").getBoundingClientRect(), app = P.$("#app").getBoundingClientRect();
      return { step: P.step(), hint: P.$(".tut-text small").textContent, over: P.boxes().filter((b) => over(k, b)).length, out: t.top < app.top || t.bottom > app.bottom || k.bottom > app.bottom, same: JSON.stringify([Sistem.state.roster, Sistem.state.inventory]) };
    });
    if (!st) break;
    if (!steps.has(st.step)) {
      steps.add(st.step);
      await X.page.waitForTimeout(150);
      const lay = await X.ev(() => { const P = __u, b = P.boxes(), lines = []; P.$(".tut-text").querySelectorAll("h2,p,small,button").forEach((el) => { const r = document.createRange(); r.selectNodeContents(el); lines.push(...Array.from(r.getClientRects()).filter((c) => c.width)); }); return { boxes: b, hit: lines.filter((r) => b.some((o) => Math.min(r.right, o[0] + o[2]) - Math.max(r.left, o[0]) > 1 && Math.min(r.bottom, o[1] + o[3]) - Math.max(r.top, o[1]) > 1)).length }; });
      if (st.hint !== "Langkah " + st.step + " dari " + n || st.over || st.out || lay.hit || !lay.boxes.length) bad.push([st, lay].map((o) => J(o).slice(0, 300)));
      await X.shot("pandu_" + id + "_" + st.step); shot++;
    }
    if (!(await doStep(X, log))) break;
  }
  const end = await X.ev(([id, before]) => ({ up: __u.up(), seen: __u.seen().indexOf(id) !== -1, open: __u.set().tutorialOpen || null, changed: JSON.stringify([Sistem.state.roster, Sistem.state.inventory]) !== before,
    sora: [Sistem.state.roster.sora.statPoints, Sistem.state.roster.sora.sp], pouch: Sistem.state.inventory.pouch, bag: Sistem.state.inventory.gearBag.length, wep: Sistem.state.roster.sora.equip.weapon && Sistem.state.roster.sora.equip.weapon.name }), [id, before]);
  X.check("Tuntas di 360x640 lewat ketukan pada sorotan saja: " + n + " langkah, tercatat", !end.up && end.seen && !end.open && end.changed && steps.size === n, [end, Array.from(steps), log]);
  X.check("Tiap langkah: penanda 'Langkah n dari m', teks dan Lewati tidak menimpa sorotan, muat di layar", !bad.length, bad);
  const again = await X.ev(async () => { const P = __u; UI.closeModal(); await P.go("town_z1"); await P.sleep(250); return P.up(); });
  X.check("Sekali saja", again === null || again !== id, again);
}]);

for (const id of Object.keys(UNTIL)) S.push(["lewati_" + id, on(but(id)), async (X) => {
  for (let k = 1; k <= UNTIL[id].length; k++) {
    await X.ev((id) => { const P = __u; UI.closeModal(); P.put({ tutorialSeen: P.seen().filter((i) => i !== id) }); }, id);
    await ready(id)(X);
    const log = [];
    for (let i = 0; i < 12 && (await X.ev(() => __u.step())) < k; i++) await doStep(X, log);
    await X.page.waitForTimeout(450);
    const p = await X.ev(() => { const r = __u.$(".tut-skip").getBoundingClientRect(); return { step: __u.step(), at: [r.x + r.width / 2, r.y + r.height / 2], st: JSON.stringify([Sistem.state.roster, Sistem.state.inventory]) }; });
    await X.page.touchscreen.tap(p.at[0], p.at[1]); await X.page.waitForTimeout(100);
    const e = await X.ev(([id, st]) => [__u.up(), __u.seen().indexOf(id) !== -1, JSON.stringify([Sistem.state.roster, Sistem.state.inventory]) === st], [id, p.st]);
    X.check("Lewati di langkah " + k + ": tertutup, tercatat, tidak ada yang dipakai", p.step === k && J(e) === "[null,true,true]", [p.step, e, log]);
  }
}]);

S.push(["pandu_putus", on(but("stats", "equip")), async (X) => {
  await ready("stats")(X);
  const log = [];
  await doStep(X, log); await doStep(X, log);
  const a = await X.ev(() => { Sistem.save(); return [__u.step(), __u.set().tutorialOpen, __u.seen().indexOf("stats")]; });
  await X.reload();
  const b = await X.ev(async () => { const P = __u; Sistem.load(); await P.go("town_z1"); await P.lesson("stats"); return [P.step(), P.$$ || null, document.querySelectorAll("#tutorial .tut-text p").length]; });
  X.check("Aplikasi ditutup di langkah 3: tampil lagi dari langkah 1, belum tercatat", J(a) === '[3,"stats",-1]' && b[0] === 1 && b[2] >= 2, [a, b, log]);
  // Langkah mustahil dilewati sendiri: poin stat sudah habis, tinggal SP.
  const c = await X.ev(async () => {
    const P = __u, out = {}; await P.sleep(450); P.$(".tut-skip").click(); P.put({ tutorialSeen: P.seen().filter((i) => i !== "stats") });
    Sistem.newGame("STANDARD"); await P.go("town_z1"); await P.sleep(200); out.no = P.up();
    await P.levelUp(400); await P.lesson("stats"); const pts = Sistem.state.roster.sora.statPoints; Sistem.allocateStat("sora", "might", pts); out.pts = Sistem.state.roster.sora.statPoints; return out;
  });
  const steps = [];
  for (let i = 0; i < 12; i++) { const s = await X.ev(() => [__u.up(), __u.step()]); if (!s[0]) break; if (steps.indexOf(s[1]) === -1) steps.push(s[1]); if (!(await doStep(X, log))) break; }
  const d = await X.ev(() => [__u.up(), __u.seen().indexOf("stats") !== -1, Sistem.state.roster.sora.sp]);
  X.check("Tanpa naik level tidak tampil; langkah bagi poin yang mustahil dilewati sendiri; sisanya tuntas", !c.no && c.pts === 0 && J(steps) === "[1,2,4,5]" && !d[0] && d[1], [c, steps, d]);
  // Antrean: nomor kecil dulu, satu tiap kendali kembali.
  const e = await X.ev(async () => {
    const P = __u, out = []; UI.closeModal(); P.put({ tutorialSeen: ["move"] }); Sistem.newGame("STANDARD"); Sistem.grantLoot({ items: [{ id: "potion", qty: 3 }], gear: ["wep_z1_c_sword"] }, "SCRIPT"); P.put({ tutorialSeen: ["move", "bag"] });
    await P.go("town_z1"); await P.sleep(150); out.push(P.up()); await P.sleep(450); P.$(".tut-skip").click(); await P.sleep(150); out.push(P.up()); await P.go("town_z1"); await P.sleep(150); out.push(P.up()); await P.sleep(450); P.$(".tut-skip").click();
    P.put({ tutorialSeen: ["move"] }); await P.go("town_z1"); await P.sleep(200); out.push(P.up());
    return out;
  });
  X.check("Nomor kecil dulu, satu tiap kendali kembali; Atur Isi Pouch menunggu pelajaran Tas", e[0] === "pouch" && !e[1] && e[2] === "equip" && e[3] === "equip", e);
}]);

// ---- Bagian 2 ----
S.push(["konfirmasi", on(IDS), async (X) => {
  const r = await X.ev(async () => {
    const P = __u, out = {}, press = (label, root) => { const b = Array.from(document.querySelectorAll((root || "#sheet-body .panel:not([hidden])") + " button")).find((x) => x.textContent.trim().indexOf(label) === 0 && !x.disabled); if (!b) throw new Error("tombol " + label); b.click(); };
    window.confirm = () => { throw new Error("dialog bawaan peramban"); };
    const labels = () => Array.from(document.querySelectorAll("#panel-confirm button"), (b) => b.textContent.trim());
    let got = []; UI.confirm("Uji?", (v) => got.push(v), { yes: "Ya", no: "Tidak" }); out.custom = labels(); press("Tidak"); UI.confirm("Uji?", (v) => got.push(v)); out.plain = labels(); press("Lanjutkan"); UI.confirm("Uji?", (v) => got.push(v)); UI.closeModal(); out.got = got;
    Sistem.newGame("STANDARD"); await P.go("town_z1"); Sistem.grantLoot({ gear: ["wep_z1_c_sword", "arm_z1_c_vest"], items: [{ id: "potion", qty: 2 }] }, "SCRIPT"); Sistem.addExp(400, false, 1); Sistem.state.world.coins = 5000;
    while (P.$("#quest-box")) { await P.sleep(450); P.$("#btn-quest-ok").click(); }
    const bag = () => Sistem.state.inventory.gearBag.length, coins = () => Sistem.state.world.coins, wait = () => P.sleep(40);
    // Jual gear
    UI.openPanel("market", "JUAL"); const li = () => Array.from(document.querySelectorAll("#market-body .graded button, #market-body li button")).filter((b) => /^Jual \(/.test(b.textContent)).pop();
    const n0 = bag(), c0 = coins(); li().click(); out.sell = [P.panel(), labels(), P.$("#panel-confirm").textContent]; press("Batal"); await wait(); out.sellNo = [P.panel(), bag() - n0, coins() - c0, P.$("#market-tabs .on").dataset.tab];
    li().click(); press("Jual", "#panel-confirm"); await wait(); out.sellYes = [P.panel(), bag() - n0, coins() > c0, P.$("#market-tabs .on").dataset.tab];
    // Respec
    Sistem.allocateStat("sora", "might", 1); const pts = Sistem.state.roster.sora.statPoints; UI.openPanel("character", "SKILL"); const resp = () => Array.from(document.querySelectorAll("#panel-character button")).find((b) => /respec/i.test(b.id + b.textContent));
    resp().click(); out.resp = [P.panel(), labels(), /Respec Sora\?/.test(P.$("#panel-confirm").textContent)]; press("Batal"); await wait(); out.respNo = [P.panel(), Sistem.state.roster.sora.statPoints - pts];
    resp().click(); press("Respec", "#panel-confirm"); await wait(); out.respYes = [P.panel(), Sistem.state.roster.sora.statPoints - pts];
    // Buang barang
    UI.openPanel("gear"); const slot = () => P.$('#gear-bag [data-key*="potion"]'); const have = () => Sistem.state.inventory.bag.potion; const h0 = have(); slot().click(); press("Buang"); out.drop = [P.panel(), labels()]; press("Batal"); await wait(); out.dropNo = [P.panel(), have() - h0, Boolean(P.$("#gear-bag .sel"))];
    press("Buang"); press("Buang", "#panel-confirm"); await wait(); out.dropYes = [P.panel(), have() - h0];
    // Saat bertarung: tanpa pertanyaan, ditolak.
    UI.closeModal(); P.fight(["mon_z1_wolf"]); UI.openPanel("market", "JUAL"); const n1 = bag(); let b = li(); if (b) b.click(); out.battle = [Boolean(b), Boolean(P.$("#panel-confirm:not([hidden])")), bag() - n1];
    UI.openPanel("gear"); await wait(); if (slot()) { slot().click(); const h1 = have(), d = Array.from(document.querySelectorAll("#bag-detail button")).find((x) => x.textContent === "Buang"); if (d) d.click(); out.battleDrop = [Boolean(P.$("#panel-confirm:not([hidden])")), have() - h1]; } Tempur.stop();
    return out;
  });
  X.check("UI.confirm: label bawaan Batal/Lanjutkan, label sendiri, onDone sekali, ditutup = false", J(r.custom) === '["Tidak","Ya"]' && J(r.plain) === '["Batal","Lanjutkan"]' && J(r.got) === "[false,true,false]", r);
  X.check("Jual gear: lembar konfirmasi; Batal tidak menjual; Jual menjual; kembali ke tab Jual", r.sell[0] === "confirm" && J(r.sell[1]) === '["Batal","Jual"]' && J(r.sellNo) === '["market",0,0,"JUAL"]' && J(r.sellYes) === '["market",-1,true,"JUAL"]', r);
  X.check("Respec: lembar konfirmasi; Batal tidak mengubah; Respec mengembalikan poin", r.resp[0] === "confirm" && J(r.resp[1]) === '["Batal","Respec"]' && r.resp[2] && J(r.respNo) === '["character",0]' && r.respYes[0] === "character" && r.respYes[1] >= 1, r);
  X.check("Buang barang: lembar konfirmasi; Batal tetap ada; Buang menghapus", r.drop[0] === "confirm" && J(r.drop[1]) === '["Batal","Buang"]' && J(r.dropNo) === '["gear",0,true]' && r.dropYes[0] === "gear" && r.dropYes[1] < 0, r);
  X.check("Saat bertarung: tanpa lembar, tetap ditolak", r.battle[1] === false && r.battle[2] === 0 && (!r.battleDrop || J(r.battleDrop) === "[false,0]"), r);
  const src = ["ui.js", "roaming.js", "tempur.js", "sistem.js", "cerita_engine.js"].filter((f) => /(window|global|self)\.(confirm|alert|prompt)\s*\(/.test(fs.readFileSync(path.join(ROOT, "js", f), "utf8")));
  X.check("Tidak ada dialog bawaan peramban di kode", !src.length && !X.dialogs.length, [src, X.dialogs]);
}]);

S.push(["npc", on(IDS), async (X) => {
  const r = await X.ev(async () => {
    const P = __u, out = {};
    Sistem.newGame("STANDARD");
    const talk = async (map, id) => {
      const seen = []; await P.talk(map, id); await P.sleep(60); seen.push([Boolean(Roaming.getTalkBalloon()), P.panel()]);
      for (let i = 0; i < 10 && Roaming.getTalkBalloon(); i++) { await P.sleep(260); const l = P.$("#talk-layer"); if (l) l.click(); await P.sleep(30); }
      await P.sleep(80); const tab = P.panel() === "market" ? P.$("#market-tabs .on").dataset.tab : null; seen.push([Boolean(Roaming.getTalkBalloon()), P.panel(), tab]); UI.closeModal(); await P.free(); return seen;
    };
    out.merchant = await talk("town_z1", "npc_merchant_town1"); out.smith = await talk("town_z1", "npc_blacksmith_town1");
    out.innkeeper = await talk("town_z1", "npc_innkeeper_town1");
    Sistem.state.world.highestFloor = 9; out.village = await talk("village_2", "npc_merchant_f2");
    P.scene = true; out.scene = await talk("town_z1", "npc_merchant_town1"); P.scene = false;
    return out;
  });
  X.check("Pedagang kota: balon, lalu panel Pasar tab Beli", J(r.merchant) === '[[true,null],[false,"market","PASAR"]]', r.merchant);
  X.check("Pandai Besi kota: balon, lalu tab Tempa", J(r.smith) === '[[true,null],[false,"market","TEMPA"]]', r.smith);
  X.check("Penjaga penginapan: balon saja", J(r.innkeeper) === "[[true,null],[false,null,null]]", r.innkeeper);
  X.check("Pedagang desa: balon, lalu Pasar", J(r.village) === '[[true,null],[false,"market","PASAR"]]', r.village);
  X.check("Adegan diputar: tidak ada balon dan panel tidak dibuka", J(r.scene) === "[[false,null],[false,null,null]]", r.scene);
  // Data: semua pedagang dan pandai besi punya opens; penjaga penginapan tidak.
  const src = fs.readFileSync(path.join(ROOT, "js/peta_z1.js"), "utf8").split("\n").filter((l) => /id: 'npc_/.test(l));
  const wrong = src.filter((l) => { const id = /id: '(npc_\w+)'/.exec(l)[1], o = (/opens: '(\w+)'/.exec(l) || [])[1]; return o !== (/^npc_merchant_/.test(id) ? "market" : /^npc_blacksmith_/.test(id) ? "forge" : undefined); });
  X.check("Data peta: npc_merchant_* membuka market, npc_blacksmith_* membuka forge, lainnya tidak", src.length > 20 && !wrong.length, wrong.map((l) => l.slice(0, 90)));
  await X.reload({ patch: true });
  const p = await X.ev(async () => {
    const P = __u, out = {}; Sistem.newGame("STANDARD"); Sistem.state.world.highestFloor = 9;
    await P.talk("village_2", "npc_merchant_f2"); await P.sleep(120); out.quiet = [Boolean(Roaming.getTalkBalloon()), P.panel()]; UI.closeModal(); await P.free();
    await P.talk("village_3", "npc_merchant_f3"); await P.sleep(60); out.forge = [Boolean(Roaming.getTalkBalloon())]; for (let i = 0; i < 10 && Roaming.getTalkBalloon(); i++) { await P.sleep(260); const l = P.$("#talk-layer"); if (l) l.click(); await P.sleep(30); } await P.sleep(100); out.forge.push(P.panel()); return out;
  });
  X.check("Tanpa obrolan: langsung membuka panel", J(p.quiet) === '[false,"market"]', p);
  X.check("Layanan tidak tersedia di sini (tempa di desa): balon saja", J(p.forge) === "[true,null]", p);
}]);

S.push(["jebakan", on(IDS), async (X) => {
  const r = await X.ev(async () => {
    const P = __u, out = {}; Sistem.newGame("STANDARD"); Sistem.state.world.highestFloor = 6; await P.go("floor_6"); out.before = Roaming.getMinimapMarks().filter((m) => m.id === "obj_trap_f6").length; Sistem.setFlag("F6_RESCUE_STARTED", true); await P.go("floor_6"); const t = P.obj("obj_trap_f6"); out.t = [t.c, t.r];
    P.near = P.cell(80, 28, (x, y, d) => d >= 1 && y >= 28); await P.go("floor_6", P.near); await P.sleep(200);
    out.story = P.obj("obj_trap_f6"); out.marks = Roaming.getMinimapMarks().filter((m) => m.id === "obj_trap_f6"); out.pos = Roaming.getPosition(); return out;
  });
  X.check("obj_trap_f6 di (80,28) bertanda cerita di minimap", J(r.t) === "[80,28]" && r.before === 0 && J(r.marks.map((m) => m.kind)) === '["STORY"]', r);
  await X.shot("jebakan_f6");
  const u = await X.ev(async () => { const P = __u; Sistem.markObjectUsed("floor_6", "obj_trap_f6"); let used = Roaming.getMinimapMarks().filter((m) => m.id === "obj_trap_f6").length; await P.go("floor_6", P.near); await P.sleep(150); return [used, Roaming.getMinimapMarks().filter((m) => m.id === "obj_trap_f6").length, Sistem.isObjectUsed("floor_6", "obj_trap_f6")]; });
  X.check("Sesudah dipakai tandanya hilang", u[1] === 0, u);
  const g = await X.ev(async () => { const P = __u; await P.go("town_z1"); await P.sleep(150); return Roaming.getMinimapMarks().filter((m) => m.kind === "TOWN_GATE"); });
  X.check("M1: gerbang kota (TOWN_GATE) ditandai di minimap", g.length === 1 && g[0].id === "obj_tgate_1", g);
}]);

// ---- Bagian 3 ----
S.push(["pilihan", on(IDS), async (X) => {
  const r = await X.ev(async () => {
    const P = __u, arc = AeternaStory.arc1, sc = Object.keys(arc).find((k) => arc[k].some((c) => c.type === "choice"));
    Sistem.newGame("STANDARD"); Cerita.play("arc1", sc);
    for (let i = 0; i < 400 && !P.$("#story-choices button"); i++) { const n = P.$("#story-next"); (n && !n.hidden ? n : P.$("#screen-story")).click(); await P.sleep(25); }
    await P.sleep(300); const box = P.$("#story-choices").getBoundingClientRect(), app = P.$("#app").getBoundingClientRect(), bs = Array.from(document.querySelectorAll("#story-choices button"), (b) => b.getBoundingClientRect());
    const top = Math.min(...bs.map((b) => b.top)), bot = Math.max(...bs.map((b) => b.bottom)), p = P.$("#story-choices p");
    return { sc, n: bs.length, mid: Math.round((top + bot) / 2 - app.top - app.height / 2), x: bs.map((b) => Math.round(b.left + b.width / 2 - app.left - app.width / 2)), h: Math.min(...bs.map((b) => b.height)), dim: getComputedStyle(P.$("#story-choices")).backgroundColor, cover: [box.width >= app.width - 2, box.height >= app.height - 2],
      dialog: getComputedStyle(P.$("#story-box")).visibility, inBox: Boolean(P.$("#story-box #story-choices")), prompt: p && [p.textContent, getComputedStyle(p).visibility] };
  });
  X.check("Pilihan di tengah layar (tinggi min 44 px), latar gelap 60%, kotak dialog tersembunyi, pertanyaan terbaca",
    r.n >= 2 && Math.abs(r.mid) <= 60 && r.x.every((x) => Math.abs(x) <= 1) && r.h >= 44 && r.dim === "rgba(0, 0, 0, 0.6)" && r.cover.every(Boolean) && r.dialog === "hidden" && !r.inBox && r.prompt && r.prompt[0].length > 5 && r.prompt[1] === "visible", r);
  await X.shot("pilihan");
  const s = await X.ev(async () => { const P = __u; P.$("#story-choices button").click(); await P.sleep(150); return [document.querySelectorAll("#story-choices button").length, getComputedStyle(P.$("#story-box")).visibility]; });
  X.check("Sesudah memilih: kotak dialog kembali", J(s) === '[0,"visible"]', s);
}]);

S.push(["joystick", on(IDS, { moveControl: undefined }), async (X) => {
  const rect = () => { const P = __u, b = (q) => { const e = P.$(q), r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); }; return { joy: b("#joy-rest"), act: b("#btn-roam-act"), mini: b("#minimap"), quest: b("#quest-line") }; };
  await X.ev(async () => { const P = __u; Sistem.newGame("STANDARD"); Sistem.startQuest("mq_z1_intro_hunt"); await P.go("town_z1"); await P.wait(() => P.$("#quest-box"), "kotak quest"); while (P.$("#quest-box")) { await P.sleep(450); P.$("#btn-quest-ok").click(); } await P.free(); await P.sleep(200); });
  const M = await X.ev(rect);
  const set = await X.ev(async () => {
    const P = __u, out = {}; UI.openPanel("settings"); out.def = [P.$("#opt-joy-side .on").dataset.side, P.$("#opt-joy-size .on").dataset.size]; const pv = () => { const j = P.$("#joy-preview .joy-base").getBoundingClientRect(), a = P.$("#joy-preview .joy-act").getBoundingClientRect(), r = P.$("#joy-preview").getBoundingClientRect(); return { left: j.x < a.x, w: Math.round(j.width), fit: j.top >= r.top - 1 && j.bottom <= r.bottom + 1 && j.left >= r.left - 1 && a.right <= r.right + 1 && (j.right <= a.left || a.right <= j.left) }; };
    out.p0 = pv(); P.$("#opt-joy-size [data-size=S]").click(); out.pS = pv(); P.$("#opt-joy-size [data-size=L]").click(); out.pL = pv(); P.$("#opt-joy-side [data-side=RIGHT]").click(); out.pR = pv(); out.save = [P.set().joySide, P.set().joySize]; out.inState = /joySi/.test(JSON.stringify(Sistem.state)); P.$("#joy-preview").scrollIntoView({ block: "center" }); return out;
  });
  X.check("Pengaturan: awal Kiri dan Sedang; pratinjau langsung berubah sisi dan ukuran; tersimpan di perangkat", J(set.def) === '["LEFT","M"]' && set.p0.left && !set.pR.left && Math.abs(set.pS.w / set.p0.w - 0.8) < 0.03 && Math.abs(set.pL.w / set.p0.w - 1.3) < 0.03 && [set.p0, set.pS, set.pL, set.pR].every((p) => p.fit) && J(set.save) === '["RIGHT","L"]' && !set.inState, set);
  await X.shot("joystick_pengaturan");
  await X.ev(async () => { UI.closeModal(); await __u.free(); await __u.sleep(100); });
  const L = await X.ev(rect);
  X.check("Kanan L di peta: joystick kanan 1,3x, Periksa kiri, tidak bertumpuk; minimap dan baris quest tidak bergeser",
    M.joy[0] < 100 && M.act[0] > 180 && L.joy[0] + L.joy[2] <= 360 && L.joy[0] > 180 && L.act[0] < 100 && L.act[0] + L.act[2] <= L.joy[0] && Math.abs(L.joy[2] / M.joy[2] - 1.3) < 0.03 && L.joy[1] + L.joy[3] <= 640 && J(L.mini) === J(M.mini) && J(L.quest) === J(M.quest) && M.mini[2] > 0, { M, L });
  await X.shot("joystick_kanan_L");
  // Geser joystick yang sebenarnya: Sora berjalan, gambar joystick berukuran L.
  const drag = await X.ev(async () => {
    const P = __u, cv = P.$("#roaming-canvas"), ev = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, { pointerId: 5, pointerType: "touch", isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: 1 }));
    const p0 = Roaming.getPosition(); ev("pointerdown", 270, 470); ev("pointermove", 270, 550); await P.sleep(400); const j = P.$("#joystick"), r = j.getBoundingClientRect(), knob = new DOMMatrix(getComputedStyle(j.firstChild).transform).m42; ev("pointerup", 270, 550); await P.sleep(300); const p1 = Roaming.getPosition();
    return { from: p0, to: p1, w: Math.round(r.width), knob };
  });
  X.check("Joystick L: gambar 135 px, tuas 47 px, Sora berjalan", Math.abs(drag.w - 135) <= 2 && Math.abs(drag.knob - 47) <= 1 && drag.to.row > drag.from.row, drag);
  const v = await X.ev(() => { UI.openPanel("settings"); const s = __u.$("#opt-bgm"); return [s.value, s.step, __u.$("#opt-bgm-val").textContent]; });
  X.check("Slider Musik menampilkan bawaan 45%", J(v) === '["45","5","45%"]', v);
}]);

// ---- Bagian 4 dan 5 ----
S.push(["sistem", on(IDS), async (X) => {
  const r = await X.ev(async () => {
    const P = __u, out = {}; Sistem.newGame("STANDARD"); out.name = (() => { Sistem.addUnappraised(1, "RARE"); return Sistem.state.inventory.unappraised[0].name; })();
    Sistem.state.inventory.unappraised.push({ uid: "a", zone: 1, minGrade: "RARE", name: "Relik Belum Dinilai" }, { uid: "b", zone: 1, minGrade: "RARE", name: "Relik [Belum Dinilai]" }, { uid: "c", zone: 1, minGrade: "RARE", name: "Relik Khusus" });
    Sistem.save(); const raw = () => Object.keys(localStorage).map((k) => localStorage.getItem(k)).join(" "); out.rawOld = /Relik Belum Dinilai/.test(raw()) || raw().length; out.ver = Sistem.state.version || Sistem.state.saveVersion; out.load = Sistem.load(); out.names = Sistem.state.inventory.unappraised.map((u) => u.name); out.ver2 = Sistem.state.version || Sistem.state.saveVersion;
    // K2: Toma
    Sistem.recruitCompanion("toma"); const hidden = Object.entries(AeternaData.SKILL_BRANCHES.toma).filter(([, b]) => b.reqLv); out.lock = hidden.map(([id, b]) => [id, b.name, b.reqLv]);
    const id = hidden[0][0], see = () => { UI.openPanel("character", "SKILL"); P.$('#char-picker [data-char=toma], #char-picker button[data-id=toma]') && P.$('#char-picker [data-char=toma], #char-picker button[data-id=toma]').click(); return Array.from(document.querySelectorAll("#skill-branches button"), (b) => b.dataset.branch); };
    Sistem.state.roster.toma.lv = 14; out.at14 = [Sistem.isSkillBranchOpen("toma", id), see().indexOf(id), document.querySelector("#panel-character").textContent.indexOf(hidden[0][1].name)]; Sistem.state.roster.toma.lv = 15; out.at15 = [Sistem.isSkillBranchOpen("toma", id), see().indexOf(id) >= 0]; out.br = see(); UI.closeModal();
    // K3
    Sistem.newGame("STANDARD"); Sistem.state.world.coins = 99999; const usable = Sistem.getUsableWeaponTypes(), all = Object.keys(AeternaData.GEAR_SUBTYPES).filter((k) => (AeternaData.GEAR_SUBTYPES[k].slot || "weapon") === "weapon"), bad = all.find((t) => usable.indexOf(t) === -1);
    out.types = [usable, bad]; const q = (t) => Sistem.getPriceQuote("BUY_GEAR", { slot: "weapon", subtype: t, grade: "COMMON", zone: 1 }), before = JSON.stringify(Sistem.state); out.qBad = q(bad); out.pure = JSON.stringify(Sistem.state) === before; out.qOk = q(usable[0]).ok; out.buyBad = Sistem.buyShopGear("weapon", bad, "COMMON", 1); return out;
  });
  X.check("Relik baru bernama 'Relik Samar Lembah Batu'", r.name === "Relik Samar Lembah Batu", r.name);
  X.check("Save lama: nama relik berganti saat dimuat, nama khusus tetap, SAVE_VERSION tetap 3.12", J(r.names) === J(["Relik Samar Lembah Batu", "Relik Samar Lembah Batu", "Relik Samar Lembah Batu", "Relik Khusus"]) && r.ver === r.ver2 && /SAVE_VERSION = "3\.12"/.test(fs.readFileSync(path.join(ROOT, "js/sistem.js"), "utf8")), r);
  X.check("K2: cabang reqLv tersembunyi seluruhnya di Lv 14, muncul di Lv 15 (Toma, Unbroken Grit)", r.lock.length === 1 && r.lock[0][1] === "Unbroken Grit" && r.lock[0][2] === 15 && J(r.at14) === "[false,-1,-1]" && J(r.at15) === "[true,true]" && !/isBranchHidden|meta\.reqFlag|\.reqLv/.test(fs.readFileSync(path.join(ROOT, "js/ui.js"), "utf8")), r);
  X.check("K3: getPriceQuote(BUY_GEAR) menolak jenis senjata yang tak bisa dipakai, pesannya sama dengan buyShopGear, tanpa mengubah state", r.types[1] && r.qBad.ok === false && r.qBad.message === r.buyBad.message && r.pure && r.qOk === true, r);
}]);

// ---- Jalankan ----
async function run(browser, base, name, set, fn) {
  const out = [], errors = [], dialogs = [];
  const check = (what, ok, info) => out.push({ what, ok: Boolean(ok), info: ok ? undefined : info });
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, isMobile: true, serviceWorkers: "block" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => { if (!/reading 'update'/.test(e.message)) errors.push(e.message); });
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|AudioContext|reading 'update'/.test(m.text())) errors.push(m.text()); });
  page.on("dialog", (d) => { dialogs.push(d.message()); d.dismiss(); });
  let patch = false;
  // Data uji: pedagang desa 2 tanpa obrolan, pedagang desa 3 membuka tempa.
  await page.route("**/js/peta_z1.js*", async (route) => {
    let body = fs.readFileSync(path.join(ROOT, "js/peta_z1.js"), "utf8");
    if (patch) body = body.split("\n").map((l) => (/id: 'npc_merchant_f2'/.test(l) ? l.replace(/, talk: \[.*?\](?=[,\s}])/, "") : /id: 'npc_merchant_f3'/.test(l) ? l.replace("opens: 'market'", "opens: 'forge'") : l)).join("\n");
    await route.fulfill({ body, contentType: "text/javascript" });
  });
  const open = async (o) => {
    patch = Boolean(o && o.patch);
    await page.goto(base);
    await page.waitForFunction(() => window.Sistem && window.Tempur && window.Roaming && window.Cerita && window.UI);
    await page.evaluate(helpers);
  };
  const X = { page, check, dialogs, reload: open, ev: (f, a) => page.evaluate(f, a),
    shot: async (n) => { if (SHOTS) { await page.waitForTimeout(250); await page.screenshot({ path: path.join(SHOTS, n + ".png") }); } } };
  try {
    await page.addInitScript(([k, s]) => { if (!sessionStorage.getItem("uji")) { sessionStorage.setItem("uji", "1"); localStorage.clear(); if (s) localStorage.setItem(k, JSON.stringify(s)); } }, [KEY, set || null]);
    await open();
    await fn(X);
  } catch (e) { check("Skenario selesai", false, e.message); if (SHOTS) await X.shot("galat_" + name).catch(() => {}); }
  check("Tanpa galat konsol", !errors.length, errors.slice(0, 5));
  await ctx.close();
  return { name, out };
}

(async () => {
  const srv = await startServer(), base = "http://127.0.0.1:" + srv.address().port + "/index.html";
  const browser = await chromium.launch();
  const jobs = S.filter((s) => !ONLY || s[0].indexOf(ONLY) === 0), done = [];
  await Promise.all(Array.from({ length: LANES }, async () => { while (jobs.length) { const [n, s, f] = jobs.shift(); done.push(await run(browser, base, n, s, f)); } }));
  await browser.close();
  srv.close();
  let pass = 0, fail = 0;
  S.map((s) => done.find((d) => d.name === s[0])).filter(Boolean).forEach((d) => {
    console.log(d.name);
    d.out.forEach((r) => { if (r.ok) pass++; else fail++; console.log((r.ok ? "  LULUS " : "  GAGAL ") + r.what + (r.ok ? "" : "  -> " + (J(r.info) || "").slice(0, 1500))); });
  });
  console.log("\n" + pass + " lulus, " + fail + " gagal");
  process.exit(fail || !pass ? 1 : 0);
})();
