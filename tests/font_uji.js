/* Uji otomatis font dan logo judul (P0 5.9d, 5.9h; D135, D136). Modul asli semua, 360x640 dan 360x760.
 * Tiap layar dibuka lalu setiap tulisan diukur: font, tebal, miring, ukuran, terpotong, dan menimpa.
 * Jalankan dari akar repo:  node tests/font_uji.js   (Playwright + Chromium)
 * SHOT_DIR=/folder menyimpan semua layar; tanpa itu hanya judul, HUD, tempur, dan menang di folder sementara.
 */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const SHOTS = process.env.SHOT_DIR || path.join(os.tmpdir(), "font_uji");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".mp4": "video/mp4", ".woff2": "font/woff2" };
const J = JSON.stringify, SIZES = [[360, 640], [360, 760]], NAME24 = "Zirah Penjaga Perbatasan";
let fails = 0, total = 0, browser;
const V = require("./bantu_uji_umum.js");
const check = (name, ok, info) => { total++; if (!ok) fails++; console.log((ok ? "  LULUS " : "  GAGAL ") + name + (ok ? "" : "  -> " + J(info === undefined ? null : info).slice(0, 1500))); };

function serve() {
  const srv = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html"));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(r);
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok(srv)));
}

// Alat di halaman (window.__f)
function tools() {
  const T = Tempur._test, sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const wait = async (f, what) => { const end = performance.now() + 12000; while (!f()) { if (performance.now() > end) throw new Error("lama: " + what); await sleep(20); } };
  const F = window.__f = { T, sleep, wait, fonts: new Set() };
  ["fillText", "strokeText"].forEach((m) => {
    const real = CanvasRenderingContext2D.prototype[m];
    CanvasRenderingContext2D.prototype[m] = function () { if (this.canvas.isConnected) F.fonts.add(this.canvas.id + "|" + this.font); return real.apply(this, arguments); };
  });
  Cerita.trigger = (ev, done) => { setTimeout(() => done({ played: false }), 0); };
  Cerita.checkQuestTriggers = (done) => { setTimeout(() => done({ played: false }), 0); };
  F.map = async (id, floor) => {
    Tempur.stop(); UI.closeModal(); UI.switchScreen("ROAMING");
    Roaming.start(floor ? { zone: 1, floor, mapType: "FLOOR", mapId: id, spawn: "default" } : { mapId: id });
    await wait(() => { const s = Roaming.getState(); return s.active && !s.hold; }, "peta " + id);
    await sleep(150);
  };
  F.fight = (enemies, extra) => { Tempur.start(Object.assign({ zone: 1, floor: 3, canFlee: true, enemies }, extra || {}), () => {}); T.manual(true); };

  // Semua tulisan yang tampak di dalam roots. Tinggi tulisan diambil sebesar hurufnya (0,72 em), bukan kotak barisnya.
  F.audit = (roots) => {
    const app = document.getElementById("app").getBoundingClientRect(), bad = [], list = [];
    const seen = new Set();
    roots.forEach((q) => document.querySelectorAll(q).forEach((root) => {
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const text = n.textContent.trim(), el = n.parentElement;
        if (!text || seen.has(n) || el.closest(".sr") || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        seen.add(n);
        const cs = getComputedStyle(el), size = parseFloat(cs.fontSize), fam = cs.fontFamily.split(",")[0].replace(/["']/g, "");
        const id = (el.id ? "#" + el.id : el.tagName + "." + el.className) + " \"" + text.slice(0, 30) + "\"";
        if (fam !== "Marcellus" && fam !== "Nunito Sans") bad.push("font " + fam + " " + id);
        if (cs.fontStyle !== "normal") bad.push("miring " + id);
        if (fam === "Marcellus" && (size < 18 || cs.fontWeight !== "400")) bad.push("Marcellus " + size + "px/" + cs.fontWeight + " " + id);
        if (fam === "Nunito Sans" && (cs.fontWeight < 400 || cs.fontWeight > 700)) bad.push("tebal " + cs.fontWeight + " " + id);
        const range = document.createRange(); range.selectNodeContents(n);
        // Kotak pembatas: bingkai yang memotong isinya; yang bisa digulir hanya dinilai lebarnya.
        const clips = [];
        for (let p = el; p && p.id !== "app"; p = p.parentElement) {
          const c = getComputedStyle(p), r = p.getBoundingClientRect();
          const box = p.matches("button,.btn,.loot-row,.toast,.bar,.pm,#roam-place,.hud-me,#battle-log,#talk-balloon,.count,.badge,.slot");
          const scrollY = /auto|scroll/.test(c.overflowY) && p.scrollHeight > p.clientHeight + 1, scrollX = /auto|scroll/.test(c.overflowX) && c.overflowX !== "hidden" && p.scrollWidth > p.clientWidth + 1;
          if (c.display !== "inline" && (box || c.overflowX !== "visible" || c.overflowY !== "visible")) clips.push({ r, scrollX, scrollY, n: p.id || p.className || p.tagName });
        }
        [...range.getClientRects()].forEach((r) => {
          if (r.width < 1) return;
          const m = (r.top + r.bottom) / 2, t = { x: r.left, r: r.right, y: m - size * 0.36, b: m + size * 0.36, id, n, tilt: Boolean(el.closest(".win-head")) };
          let hidden = false;
          clips.forEach((c) => {
            if ((c.scrollY && (t.b > c.r.bottom || t.y < c.r.top)) || (c.scrollX && (t.r > c.r.right || t.x < c.r.left))) { hidden = true; return; }
            if (t.x < c.r.left - 1 || t.r > c.r.right + 1 || t.y < c.r.top - 1 || t.b > c.r.bottom + 1) bad.push("terpotong oleh " + c.n + " " + id + " " + [t.x - c.r.left, c.r.right - t.r, t.y - c.r.top, c.r.bottom - t.b].map(Math.round));
          });
          if (hidden) return;
          if (t.x < app.left - 1 || t.r > app.right + 1 || t.y < app.top - 1 || t.b > app.bottom + 1) bad.push("keluar layar " + id);
          list.push(t);
        });
      }
    }));
    list.forEach((a, i) => list.slice(i + 1).forEach((b) => {
      if (a.tilt || b.tilt || a.n.parentElement.closest(".old") || b.n.parentElement.closest(".old")) return;
      if (Math.min(a.r, b.r) - Math.max(a.x, b.x) > 1 && Math.min(a.b, b.b) - Math.max(a.y, b.y) > 1) bad.push("menimpa " + a.id + " + " + b.id);
    }));
    return { bad: [...new Set(bad)], n: list.length, serif: list.filter((t) => getComputedStyle(t.n.parentElement).fontFamily.startsWith("Marcellus")).map((t) => t.n.textContent.trim()) };
  };
}

async function open(o) {
  const ctx = await browser.newContext({ viewport: { width: o.w, height: o.h }, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: o.sw ? "allow" : "block", reducedMotion: o.sw ? "no-preference" : "reduce" });
  const page = await ctx.newPage(), errors = [], outside = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !(o.mayFail && o.mayFail.test(m.location().url))) errors.push(m.text() + " " + m.location().url); });
  ctx.on("request", (r) => { if (!r.url().startsWith(o.base) && !/^(data|blob):/.test(r.url())) outside.push(r.url()); });
  if (o.route) await page.route(...o.route);
  await page.addInitScript(() => localStorage.setItem("aeterna_pwa_settings", JSON.stringify({ tutorialOn: false })));
  await page.goto(o.base, { waitUntil: o.noWait ? "domcontentloaded" : "load" });
  await page.waitForFunction(() => window.UI && window.Tempur && window.Roaming && window.Cerita);
  if (!o.noWait) await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  await page.evaluate(tools);
  const t = { page, ctx, errors, outside, ev: (f, a) => page.evaluate(f, a), size: o.w + "x" + o.h, tag: o.tag || "" };
  t.shot = (name) => page.screenshot({ path: path.join(SHOTS, name + "_" + t.size + t.tag + ".png") });
  t.look = async (name, roots, serif) => {
    if (process.env.SHOT_DIR || ["judul", "hud", "tempur", "menang"].includes(name)) await t.shot(name);
    const r = await t.ev(F_audit, roots);
    check(t.size + t.tag + " " + name + ": font benar, tidak terpotong, tidak menimpa", r.n > 0 && !r.bad.length, r);
    if (serif) check(t.size + t.tag + " " + name + ": Marcellus hanya untuk " + serif.join(" | "), J(r.serif) === J(serif), r.serif);
    return r;
  };
  return t;
}
const F_audit = (roots) => __f.audit(roots);
const WOLF = { speciesId: "mon_z1_wolf", level: 3 }, RAIDER = { speciesId: "mon_z1_raider", level: 3 };

async function tour(t) {
  const ev = t.ev, wait = (ms) => t.page.waitForTimeout(ms);
  await t.look("judul", ["#screen-title"], ["Seratus lantai. Satu kali kesempatan."]);
  const logo = await ev(() => { const i = document.querySelector("#title-logo img"), a = i.getBoundingClientRect(), b = document.getElementById("title-line").getBoundingClientRect(); return [i.naturalWidth, i.naturalHeight, +i.getAttribute("width"), +i.getAttribute("height"), a.height > 60, b.top - a.bottom >= 0 && b.top - a.bottom < 30, b.bottom <= innerHeight * 0.3 + 1, parseFloat(getComputedStyle(document.getElementById("title-line")).fontSize) >= 18]; });
  check(t.size + " logo 1080x360, kalimat tepat di bawahnya, dalam 30% atas", J(logo) === "[1080,360,1080,360,true,true,true,true]", logo);
  await ev(() => UI.openPanel("newgame")); await t.look("permainan_baru", ["#sheet"], ["Permainan Baru"]);
  await ev(() => UI.openPanel("about")); const about = await t.look("tentang", ["#sheet"], ["Tentang"]);
  check(t.size + " Tentang menyebut kedua font dan lisensinya", await ev(() => /Marcellus[\s\S]*Nunito Sans[\s\S]*SIL Open Font License 1\.1/.test(document.getElementById("panel-about").textContent)), about);

  // Peta: HUD, nama tempat paling panjang, balon, label barang, toast
  await ev(async (NAME24) => {
    Sistem.newGame("STANDARD"); ["toma", "nata"].forEach((c) => Sistem.recruitCompanion(c));
    const s = Sistem.state, inv = s.inventory;
    Object.assign(s.world, { coins: 987654, highestFloor: 9 }); Object.assign(s.roster.sora, { statPoints: 12, sp: 6 });
    Object.assign(inv.bag, { potion: 9, antidote: 3 }); Object.assign(inv.materials, { mat_z1_u: 24, mat_z1_e: 3 });
    ["COMMON", "UNCOMMON", "RARE", "EPIC"].forEach((grade) => inv.gearBag.push(Sistem.createGearItem({ slot: "weapon", subtype: "sword", zone: 1, grade })));
    inv.gearBag.forEach((g) => { g.name = NAME24; });
    await __f.map("floor_6", 6);
  }, NAME24);
  for (const id of ["town_z1", "village_9_hall", "md_z1_1", "md_z1_2", "dungeon_l5", "floor_5", "floor_9", "floor_7", "floor_6"]) {
    await ev((m) => __f.map(m), id);
    if (id !== "floor_6") { const r = await ev(F_audit, ["#hud", "#roaming-overlay", "#roaming-controls", "#quest-line"]); check(t.size + " nama tempat " + id, r.serif.length > 0 && !r.bad.length, r); }
  }
  await ev(() => { UI.toast("Versi baru sudah terpasang. Simpan, lalu tutup dan buka lagi app untuk memakainya.", "info"); });
  await ev(() => __f.sleep(100)); await ev(() => { document.getElementById("toast-root").textContent = ""; });
  await t.look("hud", ["#hud", "#roaming-overlay", "#roaming-controls", "#quest-line"]);
  await ev((n) => { UI.clearLootLabels(); UI.lootLabels([{ kind: "gear", icon: "sword", name: n, grade: "EPIC", qty: 1 }, { kind: "material", icon: "mat_z1_u", name: n, qty: 12 }]); }, NAME24);
  await wait(500); const loot = await t.look("label_barang", ["#loot-labels", "#roaming-overlay"]);
  check(t.size + " label barang 24 karakter utuh", await ev((n) => [...document.querySelectorAll(".loot-row")].filter((r) => r.textContent.includes(n)).length === 2, NAME24), loot);

  // Panel
  for (const [name, tab] of [["quickmenu"], ["quest"], ["gear"], ["settings"], ["guide"], ["warp"], ["inn"], ["explore"], ["character", "STATUS"], ["character", "GEAR"], ["character", "SKILL"]]) {
    await ev(([n, tb]) => { UI.closeModal(); UI.openPanel(n, tb); }, [name, tab]); await wait(80);
    if (name === "gear") await ev(() => { const s = [...document.querySelectorAll("#gear-bag .slot")]; s[s.length - 1].click(); });
    const r = await t.look("panel_" + name + (tab ? "_" + tab : ""), ["#sheet"]);
    if (name !== "gear") check(t.size + " judul panel " + name + " memakai Marcellus", r.serif.length === 1, r.serif);
    // Bagian bawah panel yang digulir
    await ev(() => { const b = document.getElementById("sheet-body"); b.scrollTop = b.scrollHeight; }); await t.look("panel_" + name + (tab ? "_" + tab : "") + "_bawah", ["#sheet"]);
  }
  await ev(() => { UI.closeModal(); return __f.map("town_z1"); });
  for (const tab of ["PASAR", "TEMPA", "APPRAISER"]) { await ev((x) => { UI.closeModal(); UI.openPanel("market", x); }, tab); await wait(80); await t.look("pasar_" + tab, ["#sheet"]); }
  check(t.size + " nama 24 karakter tampil di Tas", await ev((n) => { UI.closeModal(); UI.openPanel("gear"); const s = [...document.querySelectorAll("#gear-bag .slot")].find((x) => { x.click(); return document.getElementById("bag-detail").textContent.includes(n); }); return Boolean(s); }, NAME24));
  await t.look("tas_nama24", ["#sheet"]);
  await ev(() => { UI.closeModal(); UI.switchScreen("MENU"); }); await t.look("menu", ["#screen-menu"], ["Menu"]);

  // Dialog
  await ev(() => {
    AeternaStory._uji_font = { a: [{ type: "dialog", speaker: "Pemain Barisan Samping", text: "Tunggu sebentar. Kalau kita lewat jalur timur, kawanan serigala itu pasti mencium kita lebih dulu. Lebih baik memutar!" }],
      b: [{ type: "notice", title: "Lantai Pertama Terbuka", text: "Gerbang di utara sudah terbuka untuk semua pemain." }], c: [{ type: "choice", text: "Apa jawabanmu?", options: [{ text: "Aku ikut denganmu ke lantai berikutnya, sekarang juga.", next: null }, { text: "Tidak.", next: null }] }] };
    Cerita.play("_uji_font", "a", () => {});
  });
  await wait(300); await ev(() => document.getElementById("story-text").click()); await wait(300);
  const talk = await t.look("dialog", ["#story-box"]);
  check(t.size + " nama pembicara Marcellus, isi dialog Nunito Sans", J(talk.serif) === J(["Pemain Barisan Samping"]), talk.serif);

  // Tempur, kalah, menang
  await ev(async ([a, b]) => { Cerita.stop && Cerita.stop(); await __f.map("floor_3", 3); Sistem.state.world.activeParty = ["sora", "toma", "nata"]; __f.fight([a, b, a]); }, [WOLF, RAIDER]);
  await wait(500); await t.look("tempur", ["#battle-panel", "#battle-log", "#battle-timeline"]);
  const fonts = await ev(() => [...__f.fonts]);
  check(t.size + " tulisan kanvas peta dan tempur memakai Nunito Sans", ["roaming-canvas", "battle-canvas"].every((c) => fonts.some((f) => f.startsWith(c + "|"))) && fonts.every((f) => /\|[^|]*px "?Nunito Sans"?,/.test(f)), fonts);
  check(t.size + " angka damage Nunito Sans", await ev(async () => { __f.fonts.clear(); const B = __f.T.B, u = B.enemies[0]; B.floats.push({ x: u.x, y: u.y, text: "1234", size: 31, color: "#fff", life: 1, maxLife: 1, vx: 0, vy: 0 }); await __f.sleep(120); return [...__f.fonts].some((f) => /31px "?Nunito Sans/.test(f)); }));
  const names = await ev(() => { const R = __f.T.B.hudRects.filter((r) => r.kind === "name"), w = document.getElementById("battle-canvas").clientWidth; return R.length >= 3 && R.every((a, i) => a.x >= 0 && a.x + a.w <= w && R.slice(i + 1).every((b) => a.x >= b.x + b.w || b.x >= a.x + a.w || a.y >= b.y + b.h || b.y >= a.y + a.h)); });
  check(t.size + " nama musuh di kanvas utuh dan tidak bertabrakan", names);
  for (const label of ["Skill", "Item"]) {
    const ok = await ev((l) => { const b = [...document.querySelectorAll("#battle-actions .btn")].find((x) => x.textContent.startsWith(l)); if (b && !b.disabled) b.click(); return Boolean(b); }, label);
    if (ok) { await wait(80); await t.look("tempur_" + label.toLowerCase(), ["#battle-panel"]); await ev(() => { const b = document.querySelector("#battle-actions .a-back"); if (b) b.click(); }); }
  }
  await ev(() => { __f.T.killAllies(); __f.T.manual(false); return __f.wait(() => document.getElementById("battle-withdraw"), "kalah"); });
  await t.look("kalah", ["#battle-panel"], ["Kalah"]);
  await ev(async () => { await __f.map("floor_3", 3); UI.switchScreen("BATTLE"); });
  for (const big of [false, true]) {
    await ev(([big, n]) => UI.battleResult({ exp: 12345, coins: 4567, sora: { lv: 12, exp: 13000, expNext: 20000 }, items: [{ icon: "sword", name: n, qty: 1, grade: "EPIC" }, { icon: "mat_z1_u", name: n, qty: 12 }], leftBehind: [{ name: n, qty: 2 }] }, { big }, () => {}), [big, NAME24]);
    await wait(150); const r = await t.look(big ? "menang_besar" : "menang", ["#battle-result"], ["Menang", "+12345"]);
    // Tulisan miring: kotak "Menang" dan EXP tidak bersentuhan, di dalam layar.
    if (!big) check(t.size + " pita menang: judul dan EXP tidak bertabrakan", await ev(() => { const a = document.querySelector(".win-head h2"), b = document.querySelector(".win-exp"); return b.offsetLeft - a.offsetLeft - a.offsetWidth >= 8 && b.getBoundingClientRect().right <= innerWidth; }), r);
    await ev(() => UI.closeBattleResult());
  }

  // Layar Mundur, naik level, kotak quest, notice
  await ev(async () => { await __f.map("town_z1"); UI.showDefeatNotice({ zone: 1, messageKey: "VILLAGE" }, () => {}); });
  await wait(100); await t.look("mundur", ["#defeat-notice"], undefined);
  check(t.size + " kalimat sesudah Mundur Marcellus", await ev(() => { const n = document.querySelector("#defeat-notice p"); return Boolean(n) && getComputedStyle(n).fontFamily.startsWith("Marcellus"); }));
  await ev(() => __f.wait(() => !document.getElementById("defeat-notice"), "mundur selesai"));
  for (const lv of [[4, 5], [98, 99]]) {
    await ev((l) => { UI.levelUpNotice([{ charId: "sora", name: "Sora", fromLv: l[0], toLv: l[1], statPoints: 3, sp: 1, before: { hp: 1120, atk: 218, def: 114 }, after: { hp: 1236, atk: 230, def: 120 } }, { charId: "toma", name: "Toma", fromLv: 3, toLv: 4 }, { charId: "nata", name: "Nata", fromLv: 3, toLv: 4 }]); return __f.wait(() => document.querySelector("#quest-box.level"), "naik level"); }, lv);
    await wait(200); await t.look("naik_level_" + lv[1], ["#quest-box"], [String(lv[1]), "Level up"]);
    await wait(400); await ev(() => { document.getElementById("btn-quest-ok").click(); return __f.wait(() => !document.getElementById("quest-box"), "tutup"); });
  }
  const longest = await ev(() => Object.values(AeternaData.QUEST_CATALOG).filter((q) => q.type === "MAIN").sort((a, b) => b.title.length - a.title.length)[0].id);
  for (const [name, id, kind] of [["quest_baru", longest, "new"], ["quest_selesai", "mq_z1_dungeon_l5", "done"], ["quest_papan", "brd_z1_vanguard_cull", "done"]]) {
    await ev(([id, kind]) => { if (kind === "new") Sistem.acceptQuest ? Sistem.acceptQuest(id) : 0; const el = UI.questBand(kind, id), box = document.createElement("div"); box.id = "quest-box"; box.appendChild(el); const b = document.createElement("button"); b.className = "btn primary big"; b.textContent = "Lanjut"; box.appendChild(b); document.getElementById("quest-box") && document.getElementById("quest-box").remove(); document.getElementById("app").appendChild(box); }, [id, kind]);
    await wait(80); const r = await t.look(name, ["#quest-box"]); check(t.size + " " + name + ": judul Marcellus", r.serif.length >= 1, r.serif); await ev(() => document.getElementById("quest-box").remove());
  }

  // Tutorial: semua judul
  await ev(async () => { const c = document.querySelector("#opt-tutorial"); if (!c.checked) c.click(); await __f.map("town_z1"); });
  const tuts = await ev(() => AeternaData.TUTORIALS.filter((d) => !d.tap).map((d) => d.id)); let shown = 0;
  for (const id of tuts) {
    const up = await ev(async (id) => { UI.cancelTutorial(); UI.showTutorial(id, { rects: [{ x: 160, y: 380, w: 40, h: 60 }] }); await __f.sleep(250); return Boolean(document.querySelector("#tutorial .tut-text h2")); }, id);
    if (up) { shown++; const r = await t.look("tutorial_" + id, ["#tutorial"]); check(t.size + " judul tutorial " + id + " Marcellus", r.serif.length >= 1, r.serif); }
  }
  check(t.size + " tutorial tampil", shown >= 3, [shown, tuts]);
  await ev(() => UI.cancelTutorial());
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  browser = await chromium.launch();
  const srv = await serve(), base = "http://127.0.0.1:" + srv.address().port + "/";
  const run = async (name, f) => { if (process.env.ONLY && !name.includes(process.env.ONLY)) return; console.log(name); try { await f(); } catch (e) { check(name + " berjalan", false, String(e.stack || e)); } };

  await run("1. Berkas", async () => {
    for (const f of ["marcellus", "nunito_sans"]) {
      const b = fs.readFileSync(path.join(ROOT, "assets/fonts", f + ".woff2")), l = fs.readFileSync(path.join(ROOT, "assets/fonts/OFL_" + f + ".txt"), "utf8");
      check(f + ".woff2 sah dan paling besar 100 KB (" + b.length + " B)", b.toString("latin1", 0, 4) === "wOF2" && b.length <= 100 * 1024);
      check("Lisensi " + f + " lengkap", /^Copyright/.test(l) && /SIL OPEN FONT LICENSE Version 1\.1/.test(l) && /TERMINATION/.test(l));
    }
    const src = (f) => fs.readFileSync(path.join(ROOT, f), "utf8"), sw = src("sw.js"), css = src("style.css"), credits = src("assets/CREDITS.md");
    check("BUILD dan ASSET_VERSION sah, minimal v3.13-93 dan 11", V.buildMin(93) && V.assetMin(11), [V.BUILD, V.ASSET_VERSION]);
    check("Font bukan SHELL_FILES", !/fonts/.test(sw.split("SHELL_FILES = [")[1].split("]")[0]));
    check("CREDITS.md mencatat kedua font", /marcellus\.woff2/.test(credits) && /nunito_sans\.woff2/.test(credits));
    check("Nama font ditulis sekali; kanvas tidak menulis font sendiri", (css.match(/--serif:/g) || []).length === 1 && (css.match(/--sans:/g) || []).length === 1 && ["js/roaming.js", "js/tempur.js", "js/ui.js"].every((f) => !/system-ui|sans-serif|monospace|Nunito Sans"?,/.test(src(f))));
  });

  for (const [w, h] of SIZES) await run("2. Semua layar " + w + "x" + h, async () => {
    const t = await open({ w, h, base });
    const real = await t.ev(() => { const c = document.createElement("canvas").getContext("2d"), m = (f) => { c.font = "20px " + f; return c.measureText("Menara Aeterna 1234").width; }; return [[...document.fonts].map((f) => f.family.replace(/"/g, "") + ":" + f.status).sort(), m("Marcellus, monospace") !== m("monospace"), m('"Nunito Sans", monospace') !== m("monospace"), m("Marcellus, monospace") !== m('"Nunito Sans", monospace')]; });
    check("Kedua font termuat dan benar-benar dipakai menggambar", J(real) === J([["Marcellus:loaded", "Nunito Sans:loaded"], true, true, true]), real);
    await tour(t);
    check("Tanpa galat dan tanpa permintaan ke situs luar", !t.errors.length && !t.outside.length, [t.errors, t.outside]);
    await t.ctx.close();
  });

  for (const [w, h] of SIZES) await run("3. Berkas font tidak ada " + w + "x" + h, async () => {
    const t = await open({ w, h, base, tag: "_tanpa_font", mayFail: /woff2/, route: ["**/*.woff2", (r) => r.fulfill({ status: 404 })] });
    check("Tidak ada font termuat", await t.ev(() => [...document.fonts].every((f) => f.status === "error")));
    await tour(t);
    check("Game tetap jalan tanpa galat", !t.errors.length, t.errors);
    await t.ctx.close();
  });

  await run("4. Font lambat dan logo hilang", async () => {
    let t = await open({ w: 360, h: 640, base, noWait: true, route: ["**/*.woff2", () => {}] }); // tidak pernah dijawab
    const t0 = await t.ev(() => performance.now());
    const r = await t.ev(async () => { document.getElementById("btn-new-standard").click(); const now = Sistem.state !== null; await __f.wait(() => Sistem.state, "permainan mulai"); return [now, performance.now()]; });
    check("Masuk permainan menunggu font, paling lama 2 detik sejak dibuka", (t0 > 1900 || !r[0]) && r[1] < 3200 && !t.errors.length, [t0, r, t.errors]);
    await t.ctx.close();
    t = await open({ w: 360, h: 640, base, tag: "_tanpa_logo", mayFail: /title_logo/, route: ["**/title_logo.webp", (q) => q.fulfill({ status: 404 })] });
    await t.look("judul_tanpa_logo", ["#screen-title"], ["MENARA", "AETERNA", "Seratus lantai. Satu kali kesempatan."]);
    await t.ctx.close();
  });

  await run("5. Offline sesudah dibuka sekali", async () => {
    const t = await open({ w: 360, h: 640, base, sw: true });
    await t.ev(() => navigator.serviceWorker.ready);
    await t.page.waitForFunction(async (cache) => { const c = await caches.open(cache); return (await c.keys()).filter((r) => /woff2/.test(r.url)).length === 2 && navigator.serviceWorker.controller; }, V.ASSET_CACHE, { timeout: 15000 });
    const cdp = await t.ctx.newCDPSession(t.page); await cdp.send("Network.clearBrowserCache");
    srv.closeAllConnections(); await new Promise((ok) => srv.close(ok)); await t.ctx.setOffline(true);
    await t.page.reload(); await t.page.waitForFunction(() => window.UI);
    const st = await t.ev(async () => { await document.fonts.ready; return [[...document.fonts].map((f) => f.status), Boolean(navigator.serviceWorker.controller)]; });
    check("Kedua font ada tanpa server", J(st) === '[["loaded","loaded"],true]', st);
    await t.ctx.close();
  });

  await browser.close(); srv.close();
  console.log("\nHasil: " + (total - fails) + "/" + total + " lulus. Tangkapan layar: " + SHOTS);
  process.exit(fails ? 1 : 0);
})();
