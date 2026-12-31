/* Uji kartu Kartu tempat dan transisi laga (D138, D139; P0 v3.13 5.10 B dan C). Modul asli semua, 360x640 dan 360x760.
 * Jalankan dari akar repo:  node tests/transisi_uji.js   (Playwright + Chromium)
 * Transisi dilewati pada uji otomatis (navigator.webdriver); di sini dipaksa tampil dengan ?transisi=uji.
 * SHOT_DIR=/folder menyimpan tangkapan layar. ONLY=<kata> menjalankan bagian yang namanya memuat kata itu.
 */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, ".."), SHOTS = process.env.SHOT_DIR || "";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".mp4": "video/mp4", ".woff2": "font/woff2" };
const SLOW = 450, J = JSON.stringify, SIZES = [[360, 640], [360, 760]];
let fails = 0, total = 0, browser, base;

/* Mata-mata di halaman (window.__t). log = kejadian berurutan [waktu, nama, isi]; see = keadaan layar tiap bingkai yang
 * berubah. Adegan cerita asli ditandai sudah dilihat; hanya adegan uji yang diputar. */
function spy() {
  const T = window.__t = { log: [], see: [], frames: [], leaks: 0 };
  const add = (k, v) => T.log.push([performance.now(), k, v === undefined ? null : v]);
  const wrap = (o, name, k, f) => { const old = o[name]; o[name] = function () { add(k, f && f.apply(null, arguments)); return old.apply(this, arguments); }; };
  const $ = (id) => document.getElementById(id);
  T.until = (f, what, ms) => new Promise((ok, no) => { const t0 = performance.now(); (function look() { if (f()) ok(); else if (performance.now() - t0 > (ms || 12000)) no(new Error("lama: " + what)); else setTimeout(look, 15); })(); });
  T.sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  T.free = () => T.until(() => !UI.isTransitionUp() && Roaming.getState().active && UI.getScreen() === "ROAMING" && !Cerita.isPlaying(), "peta bebas");
  T.clear = () => { T.log.length = T.see.length = T.frames.length = T.leaks = 0; };
  T.fresh = (o) => {
    Sistem.newGame("STANDARD");
    if (!(o && o.story)) AeternaStory.triggers.forEach((t) => { Sistem.state.flags["SEEN_" + t.sceneId] = true; });
    const s = Sistem.state.roster.sora; s.hp = s.maxHp = 9999;
    Object.assign(Sistem.state.world, { highestFloor: 10 });
  };
  T.map = async (mapId, spawn) => { Roaming.start({ mapId, spawn: spawn || "default", openScreen: true }); await T.free(); };
  T.obj = (type) => Roaming.getMapInfo().objects.find((o) => o.type === type);
  T.use = (id) => { const o = AeternaMaps[Roaming.getMapInfo().mapId].objects.find((x) => x.id === id); if (o.reqFlag) Sistem.setFlag(o.reqFlag, true); T.clear(); return Roaming._test.useObject(id); };
  T.scene = (cmds) => { AeternaStory.arc1.uji = cmds; delete Sistem.state.flags.SEEN_uji; T.clear(); Cerita.play("arc1", "uji"); };
  T.fight = (enc) => { Tempur.stop(); UI.switchScreen("ROAMING"); Roaming.pause(); T.clear(); T.result = null; Tempur.start(Object.assign({ zone: 1, floor: 3, canFlee: true, enemies: [{ speciesId: "mon_z1_wolf", level: 3 }] }, enc), (r) => { T.result = r; UI.switchScreen("ROAMING"); }); };
  T.intro = async () => { await T.until(() => $("battle-intro"), "transisi mulai"); await T.until(() => !$("battle-intro"), "transisi selesai"); };
  T.next = () => T.until(() => { if (Cerita.isPlaying()) $("story-next").click(); return !Cerita.isPlaying(); }, "adegan selesai");
  T.win = async () => { for (let i = 0; i < 15 && Tempur._test.B.phase !== "ENDED"; i++) { Tempur._test.B.actionSeq++; Tempur._test.killEnemies(); } await T.until(() => { const b = document.querySelector("#battle-result button"); if (b) b.click(); return !Tempur.getState().active; }, "laga selesai"); };
  document.addEventListener("DOMContentLoaded", () => {
    wrap(UI, "switchScreen", "layar", (s) => s);
    window.AudioFX = Object.assign({}, AudioFX); // aslinya beku
    wrap(Cerita, "trigger", "pemicu", (e) => e.type + ":" + (e.mapId || e.objectId || "") + ($("place-card") ? " DI BALIK KARTU" : ""));
    wrap(Cerita, "checkQuestTriggers", "QUEST_DONE");
    wrap(Sistem, "save", "simpan");
    wrap(AudioFX, "playBGM", "bgm", (s) => s); wrap(AudioFX, "playSFX", "sfx", (s) => s); wrap(AudioFX, "playCue", "sfx", (s) => s);
    const leak = () => { if (UI.isTransitionUp()) T.leaks++; };
    $("battle-panel").addEventListener("pointerdown", leak, true); $("battle-canvas").addEventListener("pointerdown", leak);
    $("battle-panel").addEventListener("click", () => T.leaks++, true); // klik apa pun yang sampai ke panel tempur
    wrap(UI, "showPlaceCard", "+kartu"); wrap(UI, "showBattleIntro", "+transisi"); // awal dicatat tepat, akhirnya dari DOM
    const names = { "place-card": "kartu", "battle-intro": "transisi", "defeat-notice": "mundur", tutorial: "tutorial", "quest-box": "kotak quest" };
    new MutationObserver((list) => list.forEach((m) => { m.addedNodes.forEach((n) => names[n.id] && !/^(place-card|battle-intro)$/.test(n.id) && add("+" + names[n.id])); m.removedNodes.forEach((n) => names[n.id] && add("-" + names[n.id])); })).observe($("app"), { childList: true, subtree: true });
    let last = "";
    const op = (e) => +(+getComputedStyle(e).opacity).toFixed(2);
    (function look(now) {
      const c = $("place-card"), i = $("battle-intro"), q = (s) => i && i.querySelector(s), B = Tempur._test.B, s = {};
      if (c) { T.frames.push(now); const im = c.querySelector("img"); s.card = [op(c), c.querySelector("h2").textContent, (c.querySelector("p") || {}).textContent || "", im && im.naturalWidth && op(im) > 0 ? im.getAttribute("src") : null]; s.map = (Roaming.getMapInfo() || {}).mapId; }
      if (i) {
        T.frames.push(now);
        const h = q(".intro-text h2") || q(".boss-name"), dark = q(".intro-dark"), flash = [...i.querySelectorAll(".intro-flash")].map(op);
        s.intro = { strips: i.querySelectorAll(".sheet-strip:not(.red)").length, red: i.querySelectorAll(".red").length, hex: !!q(".boss-hexes"), lair: !!q(".boss-lair.on"), seen: !!q(".seen"), name: h && h.textContent, lines: [...i.querySelectorAll(".intro-text p")].map((p) => p.textContent), textUp: !!(h && !q(".boss-lair") && op(h.parentNode) > 0), flash: flash.some((x) => x > 0.02) };
        s.body = q(".boss-body") ? q(".boss-body").width : 0; if (dark && !h) s.intro.dark = true;
      }
      if (c || i || $("screen-battle").classList.contains("leaving")) {
        s.screen = UI.getScreen(); s.leaving = $("screen-battle").classList.contains("leaving");
        s.fight = [B.time > 0, B.turnTimerId > 0, B.phase];
        const k = JSON.stringify(s); if (k !== last) { last = k; s.t = now; T.see.push(s); }
      } else last = "";
      requestAnimationFrame(look);
    })(performance.now());
  });
}

async function serve() {
  const srv = http.createServer((q, r) => {
    const p = decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/^\//, "") || "index.html", f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream", "Cache-Control": "max-age=600" });
    fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  base = "http://127.0.0.1:" + srv.address().port + "/";
  return srv;
}

async function open(size, out, o) {
  o = o || {};
  const ctx = await browser.newContext(Object.assign({ viewport: { width: size[0], height: size[1] }, hasTouch: true, serviceWorkers: "block", deviceScaleFactor: SHOTS ? 2 : 1 }, o.ctx || {}));
  await ctx.addInitScript((set) => { if (!localStorage.getItem("aeterna_pwa_settings")) localStorage.setItem("aeterna_pwa_settings", JSON.stringify(set)); }, Object.assign({ tutorial: false }, o.settings || {}));
  await ctx.addInitScript(spy);
  const page = await ctx.newPage(), p = { page, ctx, errors: [] };
  page.on("pageerror", (e) => p.errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") p.errors.push(m.text() + " " + m.location().url); });
  if (o.route) await o.route(page);
  p.load = async (q) => { await page.goto(base + (q === undefined ? "?transisi=uji" : q)); await page.waitForFunction(() => window.UI && window.__t && window.Roaming && document.readyState === "complete"); await page.mouse.click(5, 5); };
  p.ev = (f, a) => page.evaluate(f, a);
  p.shot = (n) => (SHOTS ? page.screenshot({ path: path.join(SHOTS, size.join("x") + "_" + n + ".png") }) : null);
  p.log = () => p.ev(() => __t.log); p.see = () => p.ev(() => __t.see);
  p.done = async () => { out("Tanpa galat konsol", !p.errors.length, p.errors); await ctx.close(); };
  await p.load(o.query);
  if (!o.keep) await p.ev((x) => __t.fresh(x), o.fresh || null);
  return p;
}

// Urutan nama kejadian; tepat = [nama, isi] pertama.
const at = (log, k, v) => { const i = log.findIndex((e) => e[1] === k && (v === undefined || (v instanceof RegExp ? v.test(e[2]) : e[2] === v))); return i < 0 ? null : { i, t: log[i][0] }; };
const count = (log, k, v) => log.filter((e) => e[1] === k && (v === undefined || e[2] === v)).length;
const span = (log, k) => { const a = at(log, "+" + k), b = at(log, "-" + k); return a && b ? Math.round(b.t - a.t) : null; };
// Batas bawah tepat; batas atas longgar karena mesin uji menggambar tanpa GPU.
const between = (x, a, b) => x !== null && x >= a && x <= b + SLOW;

// ---------- Bagian uji ----------
const PARTS = {
  async "kartu: semua jalan pindah"(size, out) {
    const p = await open(size, out), ev = p.ev;
    // want = [mapId, nama, baris kecil, gambar]
    const card = async (name, act, want) => {
      await ev(act); await ev(() => __t.until(() => UI.isPlaceCardUp(), "kartu"));
      await ev(() => __t.until(() => __t.log.some((e) => e[1] === "pemicu" && /^ENTER_MAP/.test(e[2])), "ENTER_MAP")); await ev(() => __t.free());
      const log = await p.log(), see = (await p.see()).filter((s) => s.card), ms = span(log, "kartu"), short = log.filter((e) => e[1] !== "sfx").map((e) => e.slice(1));
      const full = see.filter((s) => s.card[0] === 1), last = see[see.length - 1], early = see.filter((s) => !full.length || s.t < full[0].t);
      out(name + ": " + want.slice(1).join(" | "), last.card[1] === want[1] && last.card[2] === want[2] && full.some((s) => s.card[3] === "assets/bg/" + want[3] + ".webp"), last.card);
      out(name + ": satu kartu, paling cepat 1,2 detik", count(log, "+kartu") === 1 && between(ms, 1185, 7000), ms);
      out(name + ": peta berganti sesudah layar tertutup", early.every((s) => s.map !== want[0]) && last.map === want[0], see.map((s) => [s.card[0], s.map]).slice(0, 6));
      const a = at(log, "+kartu"), z = at(log, "-kartu"), hidden = (e) => e[0] > a.t + 250 && e[0] < z.t - 380;
      out(name + ": save dan musik berganti di balik kartu", log.some((e) => e[1] === "simpan" && hidden(e)) && log.filter((e) => e[1] === "bgm").length === 1 && hidden(log.find((e) => e[1] === "bgm")), short);
      out(name + ": ENTER_MAP sekali, sesudah kartu terbuka", log.filter((e) => /^ENTER_MAP/.test(e[2])).length === 1 && at(log, "pemicu", "ENTER_MAP:" + want[0]), short);
      out(name + ": tanpa toast yang mengulang nama tempat", !(await ev(() => /Memasuki |Turun ke |Menaiki |Kembali ke Lantai|Keluar dari /.test(document.getElementById("app").innerText))));
    };
    await card("Masuk kota", () => { __t.clear(); UI.switchScreen("TOWN"); }, ["town_z1", "Firstbell", "Siang · Tempat aman", "firstbell_plaza"]);
    await card("Gerbang kota", () => { __t.use(__t.obj("TOWN_GATE").id); }, ["floor_1", "Lantai 1 Padang Mula", "Siang", "z1_plains_road"]);
    await card("Tangga naik", () => { __t.use("obj_stairs_1"); }, ["floor_2", "Lantai 2 Bukit Gersang", "Siang", "z1_f2_hill_pass"]);
    await card("Gerbang desa", () => { __t.use("obj_vgate_2"); }, ["village_2", "Desa Lantai 2", "Siang · Tempat aman", "z1_f2_village_day"]);
    await ev(() => __t.map("floor_3"));
    await card("Tangga turun, malam", () => { Sistem.state.world.timeOfDay = "NIGHT"; __t.use("obj_down_3"); }, ["floor_2", "Lantai 2 Bukit Gersang", "Malam", "z1_f2_hill_pass"]);
    await card("Gerbang desa, malam", () => { __t.use("obj_vgate_2"); }, ["village_2", "Desa Lantai 2", "Malam · Tempat aman", "z1_f2_village_night"]);
    await ev(() => { Sistem.state.world.timeOfDay = "DAY"; return __t.map("floor_3"); });
    await card("Mini dungeon", () => { __t.use("obj_mdgate_1"); }, ["md_z1_1", "Sarang Penjarah Reruntuhan", "", "zone1_ruins"]);
    await card("Portal keluar", () => { __t.use("obj_portal_md1_in"); }, ["floor_3", "Lantai 3 Hutan Berkabut", "Siang", "z1_f3_forest_path"]);
    await ev(() => __t.map("floor_5"));
    await card("Dungeon L5", () => { Sistem.startQuest(AeternaData.EXTRA_BOSSES.eboss_l5.questId); UI.pickParty = (o, cb) => cb({ ok: true }); __t.use("obj_dgate_5"); }, ["dungeon_l5", await ev(() => AeternaMaps.dungeon_l5.name.replace(" · ", " ")), "", "z1_l5_entrance"]);
    await card("Goto naskah", () => { __t.scene([{ type: "goto", screen: "ROAMING", roamingConfig: { mapType: "FLOOR", floor: 4, zone: 1 } }]); }, ["floor_4", await ev(() => AeternaMaps.floor_4.name.replace(" · ", " ")), "Siang", "z1_f4_cliff_ruins"]);
    await card("Goto kota", () => { __t.scene([{ type: "goto", screen: "TOWN" }]); }, ["town_z1", "Firstbell", "Siang · Tempat aman", "firstbell_plaza"]);
    await ev(() => { Sistem.state.world.warps = [1, 6]; __t.clear(); UI.openPanel("warp"); });
    await card("Warp", () => { [...document.querySelectorAll("#panel-warp button")].find((b) => b.textContent === "Warp").click(); }, ["village_6", "Desa Lantai 6", "Siang · Tempat aman", "z1_f6_village_warp"]);
    await p.load();
    await card("Lanjutkan", () => { __t.clear(); document.getElementById("btn-continue").click(); }, ["village_6", "Desa Lantai 6", "Siang · Tempat aman", "z1_f6_village_warp"]);
    await p.done();
  },

  async "kartu: urutan, pintu ruangan, dan batas 8 detik"(size, out) {
    const hold = [], p = await open(size, out, { settings: { tutorial: true }, route: (page) => page.route(/z1_bush\.webp|z1_f4_cliff_ruins\.webp/, (r) => (/bush/.test(r.request().url()) ? hold.push(r) : r.fulfill({ status: 200, contentType: "image/webp", body: "rusak" }))) }), ev = p.ev;
    // Urutan penuh: kartu, ENTER_MAP dengan adegan, QUEST_DONE, kotak quest, tutorial.
    await ev(() => {
      AeternaStory.arc1.uji = [{ type: "narasi", text: "Uji." }]; AeternaStory.triggers.push({ arc: "arc1", sceneId: "uji", event: "ENTER_MAP", match: { mapId: "town_z1" } });
      Sistem.startQuest(Object.keys(AeternaData.QUEST_CATALOG).find((k) => /^mq_/.test(k))); __t.clear(); UI.switchScreen("TOWN");
    });
    await ev(() => __t.until(() => Cerita.isPlaying(), "adegan")); await ev(async () => { __t.log.push([performance.now(), "adegan", null]); await __t.next(); });
    await ev(() => __t.until(() => document.getElementById("quest-box"), "kotak quest")); await p.page.waitForTimeout(700);
    await ev(() => __t.until(() => { const q = document.getElementById("btn-quest-ok"); if (q) q.click(); return document.getElementById("tutorial"); }, "tutorial"));
    const order = (await p.log()).map((e) => e[1]).filter((k) => /kartu|pemicu|adegan|QUEST_DONE|\+kotak quest|\+tutorial/.test(k)), first = order.filter((k, i) => order.indexOf(k) === i);
    out("Kartu, ENTER_MAP, adegan, QUEST_DONE, kotak quest, tutorial", J(first.filter((k) => k !== "-kartu")) === J(["+kartu", "pemicu", "adegan", "QUEST_DONE", "+kotak quest", "+tutorial"]), order);
    await ev(() => UI.switchScreen("ROAMING"));
    // Pintu ruangan: gelap singkat, tanpa kartu.
    await p.load(); await ev(() => { __t.fresh(); return __t.map("village_9"); });
    await ev(async () => { __t.use(__t.obj("ROOM_DOOR").id); await __t.until(() => Roaming.getMapInfo().mapId === "village_9_hall", "aula"); await __t.sleep(400); });
    out("Pintu ruangan: tanpa kartu tempat", !count(await p.log(), "+kartu") && at(await p.log(), "pemicu", "ENTER_MAP:village_9_hall"));
    // Gambar tempat rusak: latar polos dengan nama; peta yang tidak punya kartu: sama.
    await ev(() => { __t.clear(); Roaming.start({ mapId: "floor_4", openScreen: true }); }); await p.page.waitForTimeout(700); await p.shot("kartu_tanpa_gambar"); 
    const plain = await ev(() => { const c = document.getElementById("place-card"); return c && [!!c.querySelector("img"), c.querySelector("h2").textContent, getComputedStyle(c).backgroundImage]; });
    out("Gambar tidak ada: latar polos dan nama tempat", plain && !plain[0] && /^Lantai 4/.test(plain[1]) && /gradient/.test(plain[2]), plain);
    await ev(() => __t.free());
    await ev(() => { delete AeternaData.PLACE_CARDS.floor_2; __t.clear(); Roaming.start({ mapId: "floor_2", openScreen: true }); }); await p.page.waitForTimeout(500);
    out("Peta tanpa isian PLACE_CARDS: kartu polos", await ev(() => { const c = document.getElementById("place-card"); return c && !c.querySelector("img") && /^Lantai 2/.test(c.querySelector("h2").textContent); }));
    // Berkas yang tertahan: garis berhenti di bawah penuh, kartu terbuka pada 8 detik.
    const held = hold.length; await p.page.waitForTimeout(1600);
    const bar = await ev(() => { const b = document.querySelector("#place-card .place-bar i"); return b && +b.style.transform.replace(/[^\d.]/g, ""); });
    out("Belum siap: garis kemajuan tidak penuh", held > 0 && bar > 0.3 && bar < 1, { held, bar });
    await ev(() => __t.free()); const ms = span(await p.log(), "kartu");
    out("Belum siap dalam 8 detik: tetap masuk", between(ms, 7950, 8800) && at(await p.log(), "pemicu", "ENTER_MAP:floor_2"), ms);
    hold.forEach((r) => r.continue().catch(() => {}));
    await p.done();
  },

  async "kartu: 21 peta siap saat terbuka"(size, out) {
    const asked = [], p = await open(size, out, { route: async (page) => { page.on("request", (r) => { if (/\/assets\/(tilesets|props|backdrops|sprites|arenas|bg)\//.test(r.url())) asked.push(r.url().replace(/.*\/assets\//, "")); }); } }), ev = p.ev;
    const maps = await ev(() => Object.keys(AeternaData.PLACE_CARDS)), bad = [], late = {}, rough = {};
    out("PLACE_CARDS berisi 21 peta yang ada", maps.length === 21 && (await ev((l) => l.every((m) => AeternaMaps[m]), maps)), maps);
    const half = size[1] === 640 ? maps : maps.filter((m, i) => i % 3 === 0);
    for (const m of half) {
      await ev((id) => { __t.clear(); Roaming.start({ mapId: id, openScreen: true }); }, m);
      if (SHOTS) { await ev(() => __t.until(() => { const i = document.querySelector("#place-card img"); return i && getComputedStyle(i).opacity > 0.95; }, "gambar kartu").catch(() => {})); await p.shot("kartu_" + m); }
      await ev(() => __t.free());
      const soft = await ev(() => { const t0 = Roaming._test.blend().ready; return new Promise((ok) => setTimeout(() => ok(Roaming._test.blend().ready - t0), 150)); });
      if (soft > 40) rough[m] = soft;
      const shown = (await p.see()).filter((s) => s.card).some((s) => s.card[3]), n = asked.length;
      if (!shown) bad.push(m);
      if (/town_z1|floor_1$|dungeon_l5|labyrinth/.test(m)) await p.shot("peta_" + m);
      await p.page.waitForTimeout(250); if (asked.length > n) late[m] = asked.slice(n);
    }
    out("Gambar tempat tampil di semua peta", !bad.length, bad);
    out("Tidak ada gambar yang baru diminta sesudah kartu terbuka", !Object.keys(late).length, late);
    out("Peralihan tanah di layar sudah tersusun saat kartu terbuka", !Object.keys(rough).length, rough);
    await ev(() => __t.map("dungeon_l5")); const n = asked.length;
    await ev(async () => { __t.use("obj_boss_d5"); await __t.until(() => UI.getScreen() === "BATTLE", "arena"); });
    out("Bos L5: arena dan lembarnya sudah termuat", !asked.slice(n).some((u) => /arenas|mon_/.test(u)), asked.slice(n));
    await p.done();
  },

  async "laga: panel biasa dan peringatan"(size, out) {
    const p = await open(size, out), ev = p.ev;
    await ev(() => __t.map("floor_2"));
    const run = async (name, act, want) => {
      await ev(act); await ev(() => __t.until(() => document.getElementById("battle-intro"), "transisi"));
      await p.page.waitForTimeout(want.red ? 1200 : 800); await p.shot("laga_" + name.replace(/\W+/g, "_"));
      await ev(() => __t.until(() => !document.getElementById("battle-intro"), "transisi selesai"));
      const log = await p.log(), see = (await p.see()).filter((s) => s.intro), ms = span(log, "transisi"), up = see.filter((s) => s.intro.textUp), last = up[up.length - 1] || see[0];
      out(name + ": " + want.name + " / " + want.lines.join(" / "), last && last.intro.name === want.name && J(last.intro.lines) === J(want.lines), last && last.intro);
      out(name + (want.red ? ": lembar memerah, ±2,4 detik" : ": lembar biru, 2 detik"), see.some((s) => s.intro.strips === 8) && see.some((s) => s.intro.red === 8) === !!want.red && !see.some((s) => s.intro.hex) && between(ms, want.red ? 2380 : 1980, want.red ? 2650 : 2250), ms);
      const swap = see.findIndex((s) => s.screen === "BATTLE");
      out(name + ": arena dipasang di balik lembar, laga belum berjalan", swap > 0 && see[swap].t - at(log, "+transisi").t > 400 && see.every((s) => !s.fight[0] && !s.fight[1] && s.fight[2] === "IDLE"), see[swap]);
      out(name + ": satu BGM laga", count(log, "bgm", "battle") === 1 && count(log, "bgm") === 1, log.filter((e) => e[1] === "bgm"));
      await ev(() => __t.until(() => Tempur._test.B.time > 0 && (Tempur._test.B.turnTimerId || Tempur._test.B.phase !== "IDLE"), "laga berjalan"));
    };
    await run("Kawanan di peta", () => { __t.clear(); Roaming._test.useObject(Roaming.getMapInfo().objects.find((o) => o.type === "MONSTER" && o.visible).id); }, await ev(() => { const e = Roaming._test.monsterEncounter(Roaming.getMapInfo().objects.find((o) => o.type === "MONSTER" && o.visible).id); return { name: AeternaData.MONSTER_SPECIES[e.enemies[0].speciesId].name, lines: [e.enemies.length + " musuh"] }; }));
    // Kembali ke peta: memudar, tanpa kartu tempat.
    await ev(() => { __t.clear(); return __t.win(); }); await p.page.waitForTimeout(450);
    const back = await p.see(), log = await p.log(), leave = back.filter((s) => s.leaving);
    out("Sesudah laga: memudar 0,3 detik ke peta, tanpa kartu", leave.length && leave[0].screen === "ROAMING" && !count(log, "+kartu") && !(await ev(() => document.getElementById("screen-battle").classList.contains("leaving"))), log);
    const W = '{ speciesId: "mon_z1_wolf", level: 3 }', R = '{ speciesId: "mon_z1_raider", level: 3 }';
    await run("Beberapa musuh", `__t.fight({ enemies: [${R}, ${W}, ${W}] })`, { name: "Penjarah Padang", lines: ["3 musuh"] });
    await run("ELITE di urutan kedua", `__t.fight({ enemies: [${W}, { speciesId: "mon_z1_raider", level: 4, tier: "ELITE" }] })`, { name: await ev(() => AeternaData.MONSTER_SPECIES.mon_z1_raider.elite.name), lines: ["2 musuh"] });
    await run("Mini bos", '__t.fight({ enemies: [{ speciesId: "mon_z1_raider_chief", level: 7, tier: "MINI_BOSS", customName: "Kepala Penjarah Bukit" }] })', { name: "Kepala Penjarah Bukit", lines: ["Peringatan", "Lv 7"], red: true });
    await run("Duel naskah", () => { UI.switchScreen("ROAMING"); __t.scene([AeternaStory.arc2.z1_f8_duel_match.find((c) => c.type === "battle")]); }, { name: await ev(() => AeternaData.DUELISTS.duel_masaru.name), lines: ["Duel"] });
    await p.load(); await ev(() => { __t.fresh(); return __t.map("floor_2"); });
    await run("Tempur naskah", () => { __t.scene([{ type: "battle", encounter: { canFlee: false, enemies: [{ speciesId: "mon_z1_raider", level: 2 }, { speciesId: "mon_z1_raider", level: 2 }] } }]); }, { name: "Penjarah Padang", lines: ["2 musuh"] });
    await p.done();
  },

  async "laga: Trap Zone, Ulangi, ketukan"(size, out) {
    const p = await open(size, out), ev = p.ev;
    await ev(() => __t.map("floor_3"));
    const chest = await ev(() => AeternaMaps.floor_3.objects.find((o) => o.id === "obj_trap_f3_1").waves.length);
    await ev(async () => { __t.clear(); Roaming._test.useObject("obj_trap_f3_1", { stepped: true }); await __t.intro(); await __t.until(() => Tempur._test.B.turnTimerId, "gelombang 1"); });
    out("Peti jebakan: gelombang pertama memakai transisi", count(await p.log(), "+transisi") === 1 && chest === 2, chest);
    await ev(async () => { const T = Tempur._test, id = T.B.sessionId; for (let i = 0; i < 15 && T.B.phase !== "ENDED"; i++) { T.B.actionSeq++; T.killEnemies(); } await __t.until(() => T.B.sessionId > id + 1 && T.B.enemies.some((e) => e.alive), "gelombang 2"); await __t.sleep(300); });
    out("Gelombang kedua: langsung, tanpa transisi dan tanpa kartu", count(await p.log(), "+transisi") === 1 && !count(await p.log(), "+kartu") && (await ev(() => UI.getScreen())) === "BATTLE", await p.log());
    await ev(() => __t.win());
    // Ulangi: laga biasa cukup memudar 0,3 detik; bos mulai dari siluet.
    const again = async (enc) => {
      await ev((e) => { __t.fight(Object.assign({ retry: "SELF" }, e)); return __t.intro(); }, enc);
      await ev(async () => { await __t.until(() => Tempur._test.B.turnTimerId || Tempur._test.B.phase !== "IDLE", "laga"); Tempur._test.killAllies(); let b; await __t.until(() => (b = [...document.querySelectorAll("#battle-actions button")].find((x) => /^Ulangi/.test(x.textContent) && !x.disabled)), "tombol Ulangi"); await __t.sleep(700); __t.clear(); b.click(); await __t.intro(); });
      return [span(await p.log(), "transisi"), (await p.see()).filter((s) => s.intro), await p.log()];
    };
    const a = await again({ enemies: [{ speciesId: "mon_z1_wolf", level: 3 }] });
    out("Ulangi laga biasa: hanya memudar 0,3 detik", between(a[0], 280, 480) && a[1].every((s) => !s.intro.strips && !s.intro.name), [a[0], a[1][0]]);
    out("Ulangi: laga berjalan lagi", await ev(() => __t.until(() => Tempur._test.B.turnTimerId || Tempur._test.B.phase !== "IDLE", "laga").then(() => true)));
    await ev(() => Tempur.stop());
    const b = await again({ isBoss: true, enemies: [{ bossId: "eboss_l5", level: 6 }] });
    out("Ulangi bos: mulai dari siluet, ±1,5 detik, tanpa sirene", between(b[0], 1480, 1750) && b[1].every((s) => !s.intro.hex) && b[1].some((s) => s.intro.lair && !s.intro.seen) && b[1].some((s) => s.intro.seen) && !count(b[2], "sfx", "boss_warning"), [b[0], b[2]]);
    await ev(() => Tempur.stop());
    // Ketukan selama transisi tidak sampai ke tombol tempur, juga yang dimulai sesaat sebelum arena terbuka.
    await ev(() => __t.fight({ enemies: [{ speciesId: "mon_z1_raider_chief", level: 7, tier: "MINI_BOSS" }] }));
    const y = size[1] - 60; await p.page.waitForTimeout(100);
    // Mini bos boleh dilewati, jadi ketukan pertama mengakhirinya; tahan dulu supaya transisi tetap tampil.
    await ev(() => { AeternaData.BATTLE_INTRO.SKIP.guardMs = 99999; });
    for (let i = 0; i < 12 && (await ev(() => UI.isTransitionUp() && performance.now() - __t.log.find((e) => e[1] === "+transisi")[0] < 2000)); i++) { await p.page.touchscreen.tap(60 + (i % 4) * 80, y); await p.page.keyboard.press("Enter"); await p.page.waitForTimeout(120); }
    out("Ketukan dan tombol tidak diteruskan ke laga", (await ev(() => __t.leaks)) === 0, await ev(() => __t.leaks));
    await ev(() => { __t.fight({ enemies: [{ speciesId: "mon_z1_wolf", level: 3 }] }); }); await p.page.waitForTimeout(1000);
    const cdp = await p.ctx.newCDPSession(p.page), touch = (type, on) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: on ? [{ x: 90, y }] : [] });
    await touch("touchStart", true); await ev(() => __t.until(() => !UI.isTransitionUp(), "arena")); await p.page.waitForTimeout(60); await touch("touchEnd", false); await p.page.waitForTimeout(100);
    out("Jari yang turun saat transisi: lepasnya tidak menekan tombol", (await ev(() => __t.leaks)) === 0, await ev(() => __t.leaks));
    await ev(() => { AeternaData.BATTLE_INTRO.SKIP.guardMs = 300; __t.fight({ enemies: [{ speciesId: "mon_z1_wolf", level: 3 }] }); }); await p.page.waitForTimeout(700);
    await p.page.touchscreen.tap(180, 300); await ev(() => __t.until(() => !UI.isTransitionUp(), "dilewati")); const cut = span(await p.log(), "transisi");
    out("Laga biasa dilewati dengan ketukan", between(cut, 700, 1500) && (await ev(() => UI.getScreen())) === "BATTLE" && (await ev(() => Tempur._test.B.introHold)) === false, cut);
    await p.done();
  },

  async "laga: bos, pertama kali dan dilewati"(size, out) {
    const p = await open(size, out), ev = p.ev;
    // Adegan pembuka lebih dulu, lalu transisi, dari objek bos di peta.
    await ev(async () => { await __t.map("dungeon_l5"); AeternaStory.arc1.uji = [{ type: "narasi", text: "Pembuka." }]; AeternaStory.triggers.unshift({ arc: "arc1", sceneId: "uji", event: "OBJECT_USED", match: { objectId: "obj_boss_d5" } }); __t.use("obj_boss_d5"); await __t.until(() => Cerita.isPlaying(), "adegan"); await __t.sleep(200); });
    out("Bos: adegan pembuka tampil sebelum transisi", !count(await p.log(), "+transisi"));
    await ev(async () => { await __t.next(); await __t.until(() => document.getElementById("battle-intro"), "transisi"); });
    for (const [ms, n] of [[700, "segi_enam"], [900, "penuh"], [550, "pecah"], [1000, "wujud"]]) { await p.page.waitForTimeout(ms); await p.shot("bos_" + n); if (n === "segi_enam") await p.page.touchscreen.tap(180, 300); }
    await ev(() => __t.until(() => !document.getElementById("battle-intro"), "transisi selesai"));
    const log = await p.log(), see = (await p.see()).filter((s) => s.intro), ms = span(log, "transisi"), t0 = at(log, "+transisi").t, when = (k, v) => { const e = at(log, k, v); return e && Math.round(e.t - t0); };
    out("Bos pertama kali: ketukan tidak melewati, ±4,6 detik", between(ms, 4550, 4950), ms);
    const hex = see.findIndex((s) => s.intro.hex), dark = see.findIndex((s) => s.intro.lair && !s.intro.seen), seen = see.findIndex((s) => s.intro.seen);
    out("Bos: segi enam, siluet, lalu wujud dan nama", hex === 0 && dark > hex && seen > dark && see[seen].intro.name === (await ev(() => AeternaData.EXTRA_BOSSES.eboss_l5.name)) && see[seen].body === 256 && between(see[seen].t - t0, 2950, 3250), [hex, dark, seen, see[seen]]);
    out("Bos: BGM berhenti di awal, sirene di awal, pecah pada 1,9 detik, BGM bos saat wujud terlihat", between(when("bgm", "none"), 0, 0) && between(when("sfx", "boss_warning"), 0, 0) && between(when("sfx", "boss_break"), 1880, 2050) && between(when("bgm", "boss"), 2980, 3200), log.filter((e) => /bgm|sfx/.test(e[1])).map((e) => [Math.round(e[0] - t0), e[1], e[2]]));
    const flashes = see.filter((s, i) => s.intro.flash && !(i && see[i - 1].intro.flash)).length;
    out("Bos: satu kilat saja", flashes === 1, flashes);
    out("Bos: laga belum berjalan selama transisi", see.every((s) => !s.fight[0] && !s.fight[1]));
    out("Bos: flag MET ditulis sesudah transisi", await ev(() => Sistem.hasFlag("MET_EBOSS_L5")) === true);
    out("Bos: nama berkas suara tidak diminta ke jaringan bila tidak ada", !p.errors.length, p.errors);
    // Kedua kali: boleh dilewati.
    await ev(() => { __t.fight({ isBoss: true, enemies: [{ bossId: "eboss_l5", level: 6 }] }); }); await p.page.waitForTimeout(900); await p.page.touchscreen.tap(180, 300);
    await ev(() => __t.until(() => !UI.isTransitionUp(), "dilewati")); const cut = span(await p.log(), "transisi"), l2 = await p.log();
    out("Bos kedua kali: dilewati dengan ketukan", between(cut, 900, 1800) && count(l2, "bgm", "boss") === 1 && !count(l2, "sfx", "boss_break") && (await ev(() => UI.getScreen())) === "BATTLE", [cut, l2]);
    out("Dilewati: laga berjalan", await ev(() => __t.until(() => Tempur._test.B.turnTimerId || Tempur._test.B.phase !== "IDLE", "laga").then(() => true)));
    // Bos Labirin: flag sendiri, tidak ikut terlewati.
    await ev(() => { __t.fight({ isBoss: true, enemies: [{ bossId: "boss_l10", level: 10 }] }); }); await p.page.waitForTimeout(3500); await p.shot("bos_l10"); await ev(() => __t.until(() => !UI.isTransitionUp(), "bos L10"));
    out("Bos Labirin: transisi penuh dan MET_BOSS_L10", between(span(await p.log(), "transisi"), 4550, 4950) && (await ev(() => Sistem.hasFlag("MET_BOSS_L10"))));
    await ev(() => { Tempur.stop(); delete Sistem.state.flags.MET_BOSS_L10; __t.fight({ devTest: true, isBoss: true, enemies: [{ bossId: "boss_l10", level: 10 }] }); return __t.intro(); });
    out("Laga TES: tidak menulis flag MET", !(await ev(() => Sistem.hasFlag("MET_BOSS_L10"))));
    await p.done();
  },

  async "laga: kalah dan Mundur"(size, out) {
    const p = await open(size, out), ev = p.ev;
    await ev(() => __t.map("floor_2"));
    await ev(async () => {
      UI.confirm = (text, cb) => cb(true); __t.clear(); Roaming._test.useObject(Roaming.getMapInfo().objects.find((o) => o.type === "MONSTER" && o.visible).id); await __t.intro(); await __t.until(() => Tempur._test.B.turnTimerId || Tempur._test.B.phase !== "IDLE", "laga");
      Tempur._test.killAllies(); let b; await __t.until(() => { b = [...document.querySelectorAll("#battle-actions button")].find((x) => /^Mundur/.test(x.textContent) && !x.disabled); if (b) b.click(); return document.getElementById("defeat-notice"); }, "Mundur"); __t.clear();
      await __t.until(() => !document.getElementById("defeat-notice"), "layar Mundur"); await __t.free(); await __t.sleep(500);
    });
    const log = await p.log();
    out("Mundur: hanya layar hitam, tanpa kartu tempat dan tanpa memudar", !count(log, "+kartu") && !count(log, "+transisi") && !(await p.see()).some((s) => s.leaving), log);
    out("Mundur: ENTER_MAP sesudah layar hitam", log.filter((e) => /^ENTER_MAP/.test(e[2])).length === 1, log);
    await p.done();
  },

  async "Ringan dan gerak dikurangi"(size, out) {
    for (const mode of ["LITE", "gerak dikurangi"]) {
      const p = await open(size, out, mode === "LITE" ? { settings: { visualFx: "LITE" } } : { ctx: { reducedMotion: "reduce" } }), ev = p.ev;
      await ev(() => { __t.clear(); return __t.map("floor_2"); });
      out(mode + ": kartu tempat tetap tampil, gambar tidak membesar", between(span(await p.log(), "kartu"), 1185, 7000) && await ev(async () => { Roaming.start({ mapId: "floor_1", openScreen: true }); await __t.sleep(700); const i = document.querySelector("#place-card img"); const r = !!i && getComputedStyle(i).transform === "none"; await __t.free(); return r; }));
      await ev(() => { __t.fight({ enemies: [{ speciesId: "mon_z1_wolf", level: 3 }] }); return __t.intro(); });
      let see = (await p.see()).filter((s) => s.intro), ms = span(await p.log(), "transisi");
      out(mode + ": laga biasa memudar dengan nama musuh, 0,8 detik", between(ms, 780, 1000) && see.every((s) => !s.intro.strips) && see.some((s) => s.intro.name === "Serigala Padang"), [ms, see[0]]);
      await ev(() => { __t.fight({ isBoss: true, enemies: [{ bossId: "eboss_l5", level: 6 }] }); }); await p.page.waitForTimeout(500); await p.shot("bos_ringan_" + mode.slice(0, 5));
      const filled = await ev(() => { const c = document.querySelector(".boss-hexes canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n / (d.length / 4); });
      await ev(() => __t.until(() => !UI.isTransitionUp(), "bos")); see = (await p.see()).filter((s) => s.intro);
      out(mode + ": bos langsung penuh segi enam, tanpa kilat, lalu siluet dan wujud", filled > 0.97 && !see.some((s) => s.intro.flash) && see.some((s) => s.intro.lair && !s.intro.seen) && see.some((s) => s.intro.seen), filled);
      await p.done();
    }
  },

  async "uji lama melewati transisi"(size, out) {
    const p = await open(size, out, { query: "" }), ev = p.ev;
    const r = await ev(() => { __t.clear(); Roaming.start({ mapId: "floor_1", openScreen: true }); const a = [Roaming.getMapInfo().mapId, UI.getScreen(), UI.isTransitionUp()]; __t.fight({}); return a.concat(UI.getScreen(), Tempur.getState().active, Tempur._test.B.introHold, UI.isTransitionUp()); });
    out("Tanpa ?transisi=uji: peta dan laga langsung, seketika", J(r) === J(["floor_1", "ROAMING", false, "BATTLE", true, false, false]), r);
    out("Flag MET tidak ditulis bila transisi tidak tampil", await ev(() => { __t.fight({ isBoss: true, enemies: [{ bossId: "eboss_l5", level: 6 }] }); return !Sistem.hasFlag("MET_EBOSS_L5"); }));
    await p.done();
  }
};

(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const srv = await serve();
  browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const jobs = [];
  SIZES.forEach((size) => Object.keys(PARTS).forEach((name) => { if (!process.env.ONLY || name.includes(process.env.ONLY)) jobs.push([size, name]); }));
  const work = async () => {
    for (let job; (job = jobs.shift());) {
      const lines = [], out = (text, ok, info) => { total++; if (!ok) fails++; lines.push((ok ? "  LULUS " : "  GAGAL ") + text + (ok ? "" : "  -> " + J(info === undefined ? null : info).slice(0, 900))); };
      try { await PARTS[job[1]](job[0], out); } catch (e) { out("bagian berjalan sampai selesai", false, String(e.stack || e).slice(0, 700)); }
      console.log(job[0].join("x") + " " + job[1] + "\n" + lines.join("\n"));
    }
  };
  await Promise.all([work(), work(), work()]);
  await browser.close(); srv.close();
  console.log("\n" + (total - fails) + "/" + total + " lulus" + (fails ? ", " + fails + " GAGAL" : ""));
  process.exit(fails ? 1 : 0);
})();
