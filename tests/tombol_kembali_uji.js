/* Uji kartu Tombol Kembali HP: Kembali = mundur satu layar; keluar hanya bila ditekan dua kali saat tidak ada yang terbuka.
 * Kode asli di Chromium, layar 360x640. Tiap halaman dibuka dari about:blank: Kembali yang sampai ke sana = aplikasi keluar.
 * Yang TIDAK dibuktikan di sini: Chrome Android melewati entri riwayat yang ditambahkan tanpa sentuhan. Itu hanya di HP asli.
 * Jalankan dari akar repo:  node tests/tombol_kembali_uji.js [nama skenario]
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
const ONLY = process.argv[2] || "";
const J = JSON.stringify;
const KEY = "aeterna_pwa_settings";
const QUIET = { tutorial: false, moveControl: "TAP" };
const EXIT_TEXT = "Tekan sekali lagi untuk keluar";

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
      const f = path.join(ROOT, u === "/" ? "index.html" : u);
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("404"); return; }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve(srv));
  });
}

// Alat uji di halaman (window.__u).
function helpers() {
  const $ = (s) => document.querySelector(s), T = Tempur._test;
  const P = window.__u = { $, T, resumes: 0 };
  P.sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  P.wait = (f, what, ms) => new Promise((ok, no) => {
    const t0 = Date.now();
    const t = setInterval(() => { if (f()) { clearInterval(t); ok(); } else if (Date.now() - t0 > (ms || 10000)) { clearInterval(t); no(new Error("lama: " + what)); } }, 10);
  });
  P.fresh = () => { Sistem.newGame("STANDARD"); AeternaStory.triggers.forEach((t) => { Sistem.state.flags["SEEN_" + t.sceneId] = true; }); };
  P.map = async (mapId) => {
    UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start({ mapId, spawn: "default" });
    await P.wait(() => { const s = Roaming.getState(); return s.active && !s.hold && !s.paused && !UI.isTransitionUp(); }, "kendali peta");
  };
  P.fight = (extra) => {
    UI.closeModal();
    P.log = [];
    Tempur.start(Object.assign({ zone: 1, floor: 1, canFlee: true, enemies: [{ archetypeId: "arch_beast", level: 1 }, { archetypeId: "arch_beast", level: 1 }] }, extra), (r) => { P.log.push(r.outcome); });
    T.B.allies.forEach((u) => { u.hp = u.maxHp = 99999; });
  };
  P.turn = () => P.wait(() => T.B.phase === "PLAYER_INPUT" && T.B.activeUnit, "giliran pemain", 20000);
  P.panel = () => { const p = [...document.querySelectorAll("#sheet-body .panel")].find((x) => !x.hidden); return $("#modal-root").hidden || !p ? "" : p.id.replace("panel-", ""); };
  P.see = () => [$(".screen.active").id.replace("screen-", ""), P.panel(), Boolean($("#who-box"))].join("|");
  P.toasts = (t) => [...document.querySelectorAll("#toast-root .toast")].filter((x) => x.textContent === t).length;
  P.click = (label) => { const b = [...document.querySelectorAll("button")].find((x) => x.offsetParent && x.textContent.trim().indexOf(label) === 0); if (!b) throw new Error("tombol tidak ada: " + label); b.click(); };
  const resume = Roaming.resume; Roaming.resume = function () { P.resumes++; return resume.apply(this, arguments); };
}

const S = [];

S.push(["versi", QUIET, "", async (X) => {
  X.check("BUILD minimal v3.13-105, ASSET_VERSION minimal 13", V.buildMin(105) && V.assetMin(13), [V.BUILD, V.ASSET_VERSION]);
  X.check("SAVE_VERSION tetap 3.12", await X.ev(() => { __u.fresh(); return Sistem.state.meta.version; }) === "3.12");
}]);

// ---- A 1: transisi dan layar hitam ----
S.push(["transisi", QUIET, "?transisi=uji", async (X) => {
  await X.ev(async () => { __u.fresh(); await __u.map("town_z1"); UI.openPanel("quickmenu"); });
  for (const [name, start, up] of [
    ["kartu tempat", () => { UI.showPlaceCard({ mapId: "town_z1", name: "Uji", line: "" }, () => new Promise((ok) => { __u.open = ok; }), () => { __u.n++; }); }, () => UI.isPlaceCardUp()],
    ["pudar hitam", () => { UI.fadeBlack("SCENE", () => new Promise((ok) => { __u.open = ok; }), () => { __u.n++; }); }, () => UI.isTransitionUp()],
    ["layar Mundur", () => { UI.showDefeatNotice({ messageKey: "VILLAGE", zone: 1 }, () => { __u.n++; }); __u.open = () => {}; }, () => UI.isDefeatNoticeUp()]
  ]) {
    await X.ev(() => { __u.n = 0; }); await X.ev(start); await X.page.waitForTimeout(200);
    const was = await X.ev(up); await X.back(); await X.back();
    X.check("1. " + name + ": tidak terjadi apa-apa", was && await X.ev(up) && await X.see() === "roaming|quickmenu|false" && !(await X.toasts()) && await X.ev(() => __u.n) === 0, [was, await X.see()]);
    await X.ev(async () => { __u.open(); await __u.wait(() => __u.n === 1, "transisi selesai"); });
  }
  await X.ev(async () => { UI.closeModal(); __u.fight(); await __u.wait(() => UI.isTransitionUp(), "transisi laga"); });
  await X.back();
  X.check("1. transisi masuk laga: tidak terjadi apa-apa", await X.ev(() => UI.isTransitionUp()) && !(await X.toasts()));
}]);

// ---- A 2: tutorial ----
S.push(["tutorial", { tutorial: true, tutorialSeen: [], moveControl: "TAP" }, "", async (X) => {
  await X.ev(async () => { __u.fresh(); UI.switchScreen("ROAMING"); Roaming.start({ mapId: "town_z1", spawn: "default" }); await __u.wait(() => UI.isTutorialUp(), "tutorial"); });
  const id = await X.ev(() => __u.$("#tutorial").dataset.id);
  for (let i = 0; i < 16; i++) await X.back(); // lebih banyak dari jumlah penjaga, tanpa sentuhan
  const r = await X.ev((k) => [UI.isTutorialUp() && __u.$("#tutorial").dataset.id, JSON.parse(localStorage.getItem(k)).tutorialSeen || []], KEY);
  X.check("2. tutorial tetap tampil, tidak ditandai dilihat, tidak keluar (16x)", id && r[0] === id && !r[1].length && !(await X.toasts()), [id, r]);
}]);

// ---- A 3: kotak ----
S.push(["kotak", QUIET, "", async (X) => {
  await X.ev(async () => { __u.fresh(); await __u.map("town_z1"); UI.levelUpNotice([{ charId: "sora", fromLv: 1, toLv: 2, statPoints: 3, sp: 1 }]); await __u.wait(() => __u.$("#btn-quest-ok"), "kotak naik level"); await __u.sleep(700); });
  await X.back(); await X.back();
  X.check("3. kotak naik level tetap tampil", await X.ev(() => Boolean(__u.$("#btn-quest-ok"))) && !(await X.toasts()));
  await X.ev(async () => { __u.$("#btn-quest-ok").click(); Sistem.startQuest("mq_z1_reach_f2_village"); UI.questNotice("new", "mq_z1_reach_f2_village"); await __u.sleep(1500); });
  const box = await X.ev(() => Boolean(__u.$("#btn-quest-ok")));
  await X.back();
  X.check("3. kotak quest tetap tampil", box && await X.ev(() => Boolean(__u.$("#btn-quest-ok"))) && !(await X.toasts()), box);
  await X.ev(async () => { await __u.sleep(700); if (__u.$("#btn-quest-ok")) __u.$("#btn-quest-ok").click(); __u.fight(); await __u.turn(); __u.done = 0; UI.battleResult({ exp: 10, coins: 5, drops: [], items: [] }, { big: true }, () => { __u.done++; }); await __u.sleep(600); });
  await X.back(); await X.back();
  X.check("3. panel hasil laga tetap tampil", await X.ev(() => Boolean(__u.$("#battle-result")) && !__u.done) && !(await X.toasts()));
}]);

// ---- A 4, 9, 10, 11 di tempur ----
S.push(["tempur", QUIET, "", async (X) => {
  const st = () => X.ev(() => [__u.T.B.submenu, __u.T.B.phase, __u.T.B.active, __u.T.B.pendingAction]);
  await X.ev(async () => {
    __u.fresh(); await __u.map("floor_1"); Roaming.pause(); __u.fight(); await __u.turn();
    __u.T.B.supportGaugeOn = true; __u.T.B.supportGauge = 100; __u.T.B.assists = ["assist_squad"]; __u.T.renderActions();
  });
  for (const [label, sub] of [["Skill", "SKILL"], ["Item", "ITEM"], ["Kuda-kuda", "STANCE"], ["Bantuan", "ASSIST"], ["Serang", "TARGET_ENEMY"]]) {
    const r = await X.ev((l) => { const log = __u.$("#battle-log").textContent; __u.click(l); return [log, __u.T.B.submenu]; }, label);
    await X.back(); const s = await st();
    X.check("10. daftar " + label + " tertutup, giliran tetap", r[1] === sub && s[0] === "ROOT" && s[1] === "PLAYER_INPUT" && !s[3] && await X.ev(() => __u.$("#battle-log").textContent) === r[0] && !(await X.toasts()), [r, s]);
  }
  // Layar MENU lama di atas tempur
  await X.ev(() => { __u.click("Skill"); __u.$("#btn-hud-menu").click(); });
  const menu = await X.see();
  await X.ev(() => { __u.$("#screen-menu [data-open=settings]").click(); __u.$("#panel-settings [data-open=guide]").click(); });
  const path9 = [menu]; for (let i = 0; i < 3; i++) { await X.back(); path9.push(await X.see()); }
  X.check("9. MENU lama: Panduan > Pengaturan > MENU > tempur (layar sebelumnya)", J(path9) === J(["menu||false", "menu|settings|false", "menu||false", "battle||false"]), path9);
  X.check("9. daftar pilihan tempur di bawah MENU tidak ikut tertutup", (await st())[0] === "SKILL"); await X.back();
  await X.back(); const s11 = await st();
  X.check("11. tombol utama tempur: toast, laga tetap berjalan", await X.toasts() === 1 && s11[2] && s11[0] === "ROOT", s11);
  await X.touch(); await X.clear();
  const foe = await X.ev(() => { __u.T.manual(true); __u.T.B.phase = "ANIMATING"; return [Tempur.back(), __u.T.B.submenu]; });
  await X.back();
  X.check("11. giliran musuh: toast, Tempur.back() = false tanpa perubahan", foe[0] === false && await X.toasts() === 1 && (await st())[1] === "ANIMATING", foe);
  await X.touch(); await X.clear();
  await X.ev(() => { __u.T.B.phase = "ANIMATING"; __u.T.attack(0, Object.keys(AeternaData.MONSTER_MOVES || {})[0] || { id: "u", name: "u", beats: [{}] }); }).catch(() => {});
  const parry = await X.ev(() => __u.T.B.parry && [__u.T.B.parry.elapsed, (__u.T.B.parry.results || []).length]);
  await X.back(); X.check("11. Kembali tidak menangkis", parry && J(await X.ev(() => __u.T.B.parry && [__u.T.B.parry.elapsed, (__u.T.B.parry.results || []).length])) === J(parry), parry);
}]);

S.push(["kalah", QUIET, "", async (X) => {
  await X.ev(async () => { __u.fresh(); await __u.map("floor_1"); Roaming.pause(); __u.fight({ retry: "SELF" }); await __u.turn(); __u.T.killAllies(); await __u.sleep(100); });
  const early = await X.ev(() => Tempur.getState().retryUp); await X.back();
  await X.ev(() => __u.wait(() => __u.$("#battle-withdraw"), "pilihan kalah")); await X.back(); await X.back();
  X.check("4. Ulangi / Mundur tetap tampil, tidak ada yang dipilih", early && await X.ev(() => Boolean(__u.$("#battle-retry") && __u.$("#battle-withdraw")) && !__u.log.length) && !(await X.toasts()));
  await X.ev(() => __u.$("#battle-withdraw").click()); const ask = await X.see(); await X.back();
  X.check("6. pertanyaan Mundur di atas layar kalah = Batal, kembali ke pilihan", ask === "battle|confirm|false" && await X.see() === "battle||false" && await X.ev(() => Boolean(__u.$("#battle-withdraw")) && !__u.log.length), ask);
}]);

// ---- A 5 sampai 8 dan B ----
S.push(["panel", QUIET, "", async (X) => {
  const go = (...labels) => X.ev((l) => l.forEach((s) => __u.$(s).click()), labels);
  const backs = async (n) => { const o = []; for (let i = 0; i < n; i++) { await X.back(); o.push((await X.see()).replace("roaming|", "").replace("|false", "")); } return o; };
  const same = (what, got, want) => X.check(what, J(got) === J(want), got);
  const TILE = (n) => "#panel-quickmenu .tile[data-tile=" + n + "]";
  const other = (label) => X.ev((l) => [...document.querySelectorAll("#panel-quickmenu .tile")].find((b) => b.textContent.indexOf(l) !== -1).click(), label);
  await X.ev(async () => {
    __u.fresh(); ["toma", "nata"].forEach((c) => Sistem.recruitCompanion(c));
    Sistem.state.inventory.gearBag.push(Sistem.createGearItem({ slot: "weapon", subtype: "sword", zone: 1, grade: "RARE" }));
    await __u.map("town_z1");
  });

  await go("#btn-hud-menu", TILE("gear"));
  same("B. Menu > Tas: Menu, lalu peta", await backs(2), ["quickmenu", ""]);
  X.check("8. peta berjalan lagi, tanpa toast", await X.ev(() => !Roaming.getState().paused) && !(await X.toasts()));
  await go("#btn-hud-menu"); await other("Pengaturan"); await go("#panel-settings [data-open=guide]");
  same("B/E3. Menu > Pengaturan > Panduan: tanpa sentuhan sampai ke peta", await backs(3), ["settings", "quickmenu", ""]);
  X.check("E3. tidak keluar dan tanpa toast", X.page.url() !== "about:blank" && !(await X.toasts()));

  // Who box, Tas > Pakai > Karakter
  const has = await X.ev(() => {
    __u.$("#btn-hud-menu").click(); __u.$("#panel-quickmenu .tile[data-tile=gear]").click();
    __u.$("#bag-filter [data-bag=GEAR]").click();
    __u.$("#gear-bag .slot").click();
    return Boolean(__u.$("#bag-detail [data-use]"));
  });
  X.check("(persiapan) ada gear di Tas", has);
  await X.ev(() => __u.$("#bag-detail [data-use]").click());
  const who = await X.see(); await X.back();
  X.check("5. \"Dipakai siapa?\" saja yang tertutup", who === "roaming|gear|true" && await X.see() === "roaming|gear|false", [who, await X.see()]);
  await X.ev(() => { __u.$("#bag-detail [data-use]").click(); [...document.querySelectorAll("#who-box .option")].find((b) => !b.disabled).click(); });
  const worn = [await X.see(), await X.ev(() => document.querySelector("#char-tabs .on").dataset.tab)];
  const three = [];
  await X.back(); three.push(await X.see(), await X.ev(() => __u.$("#bag-filter .on").dataset.bag)); await X.back(); three.push(await X.see()); await X.back(); three.push(await X.see());
  same("B. Tas > Pakai > Karakter (Gear): Tas (saringan sama), Menu, peta", [worn, three], [["roaming|character|false", "GEAR"], ["roaming|gear|false", "GEAR", "roaming|quickmenu|false", "roaming||false"]]);

  // Buang > Batal lalu Kembali; Buang lalu Kembali = Batal
  const openDrop = () => X.ev(() => {
    __u.$("#btn-hud-menu").click(); __u.$("#panel-quickmenu .tile[data-tile=gear]").click();
    const cells = () => document.querySelectorAll("#gear-bag .slot");
    for (let i = 0; i < cells().length; i++) { cells()[i].click(); const d = [...document.querySelectorAll("#bag-detail button")].find((b) => b.textContent === "Buang" && !b.disabled); if (d) { __u.bag = JSON.stringify(Sistem.state.inventory); d.click(); return true; } }
    return false;
  });
  await openDrop(); const c1 = await X.see(); await X.ev(async () => { __u.$("#panel-confirm .ghost").click(); await __u.sleep(30); });
  same("B. Buang > Batal, lalu Kembali: Menu, peta", [c1, await X.see(), await backs(2)], ["roaming|confirm|false", "roaming|gear|false", ["quickmenu", ""]]);
  await openDrop();
  same("6. Buang, lalu Kembali = Batal: Tas, Menu, peta", await backs(3), ["gear", "quickmenu", ""]);
  X.check("6. tidak ada yang terbuang", await X.ev(() => JSON.stringify(Sistem.state.inventory) === __u.bag));

  // Konfirmasi dan Pilih party: callback sekali
  await X.ev(() => { __u.cb = []; UI.confirm("Uji?", (y) => __u.cb.push(y)); }); await X.back();
  same("6. konfirmasi: callback false sekali", [await X.ev(() => __u.cb), await X.see()], [[false], "roaming||false"]);
  await X.ev(() => { __u.cb = []; UI.pickParty({ context: "DUNGEON" }, (r) => __u.cb.push(r)); }); const pick = await X.see(); await X.back();
  same("6. Pilih party: callback batal sekali", [pick, await X.ev(() => __u.cb), await X.see()], ["roaming|partypick|false", [{ ok: false, cancelled: true }], "roaming||false"]);

  // Tab bukan langkah
  await X.ev(() => { UI.openPanel("market"); UI.openPanel("market", "LEBUR"); UI.openPanel("market", "JUAL"); __u.$("#market-tabs [data-tab=TEMPA]").click(); });
  same("B. Pasar dari peta, berganti tab: langsung ke peta", await backs(1), [""]);
  await X.ev(() => { UI.openPanel("quickmenu"); UI.openPanel("character"); UI.openPanel("character", "SKILL"); UI.openPanel("character", "GEAR"); __u.$("#char-tabs [data-tab=STATUS]").click(); });
  same("B. Karakter berganti tab: Menu, peta", await backs(2), ["quickmenu", ""]);
  for (const n of ["quest", "inn", "warp"]) { await X.ev((x) => UI.openPanel(x, null), n); const s = await X.see(); same("8. " + n + " dari peta: langsung ke peta", [s, await backs(1)], ["roaming|" + n + "|false", [""]]); }

  // Tanpa lingkaran
  await go("#btn-hud-menu"); await other("Codex"); await go("#btn-codex-back");
  same("B. Codex > Kembali ke Menu, lalu Kembali: peta", await backs(1), [""]);
  await X.ev(() => { for (let i = 0; i < 5; i++) { UI.openPanel("quickmenu"); UI.openPanel("settings"); UI.openPanel("guide"); __u.click("Kembali ke Pengaturan"); } });
  same("B. Panduan > Kembali ke Pengaturan (5x): Menu, peta", await backs(2), ["quickmenu", ""]);

  // Mode Papan Quest
  for (const mode of ["BOARD", "VIEW"]) {
    await X.ev((m) => { UI.openPanel("quest", m); __u.qt = __u.$("#sheet-title").textContent; UI.openPanel("settings"); }, mode); await X.back();
    same("B. Papan Quest terbuka lagi dalam mode " + mode, [await X.see(), await X.ev(() => __u.$("#sheet-title").textContent)], ["roaming|quest|false", mode === "BOARD" ? "Papan Quest" : "Quest aktif"]);
    await X.back();
  }

  // Tutup semua mengosongkan riwayat
  for (const [name, f] of [["tombol tutup", () => __u.$("#sheet .icon-btn[data-close]").click()], ["latar gelap", () => __u.$("#backdrop").click()],
    ["Esc", () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))], ["pindah layar", () => UI.switchScreen("ROAMING")]]) {
    await X.ev(() => { UI.openPanel("quickmenu"); UI.openPanel("settings"); UI.openPanel("guide"); }); await X.ev(f); const s = await X.see();
    await X.ev(() => UI.openPanel("codex"));
    same("B. " + name + " menutup semua dan mengosongkan riwayat", [s, await backs(1)], ["roaming||false", [""]]);
  }

  // Roaming
  const r = await X.ev(async () => { __u.$("#btn-hud-menu").click(); __u.resumes = 0; __u.paused = [Roaming.getState().paused]; __u.$("#panel-quickmenu .tile[data-tile=gear]").click(); __u.paused.push(Roaming.getState().paused); });
  await X.back(); const mid = await X.ev(() => [__u.paused.concat(Roaming.getState().paused), __u.resumes]); await X.back();
  same("E6. Roaming dijeda di antara panel, berjalan lagi tepat sekali", [mid, await X.ev(() => [Roaming.getState().paused, __u.resumes])], [[[true, true, true], 0], [false, 1]]);
}]);

// ---- A 8, 11: judul dan adegan ----
S.push(["judul_adegan", QUIET, "", async (X) => {
  await X.page.click("#screen-title [data-open=settings]"); await X.back();
  X.check("8. Judul > Pengaturan: judul", await X.see() === "title||false" && !(await X.toasts()));
  await X.back(); X.check("11. judul: toast, tidak keluar", await X.toasts() === 1 && await X.see() === "title||false");
  await X.touch(); await X.clear();
  await X.ev(() => { __u.$("#screen-title").classList.add("gated"); }); await X.back();
  X.check("11. layar unduhan: toast, tidak keluar", await X.toasts() === 1);
  await X.touch(); await X.clear();
  await X.ev(async () => {
    __u.fresh(); __u.$("#screen-title").classList.remove("gated"); await __u.map("town_z1");
    AeternaStory.arc1.uji = [{ type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "SATU" }, { type: "choice", prompt: "PILIH", options: [{ text: "A", commands: [] }, { text: "B", commands: [] }] }];
    Cerita.play("arc1", "uji", () => { __u.end = true; }); await __u.wait(() => /SATU/.test(__u.$("#story-text").textContent), "SATU");
  });
  await X.back();
  X.check("11. adegan: toast, dialog tidak maju", await X.toasts() === 1 && await X.ev(() => /SATU/.test(__u.$("#story-text").textContent)));
  await X.touch(true); await X.clear();
  await X.ev(async () => { for (let i = 0; i < 50 && !__u.$("#story-choices button"); i++) { __u.$("#story-next").click(); await __u.sleep(40); } });
  await X.back();
  X.check("11. pilihan cerita tidak dipilihkan", await X.toasts() === 1 && await X.ev(() => document.querySelectorAll("#story-choices button").length === 2 && !__u.end));
}]);

// ---- E 4, 5: keluar dan jumlah entri ----
S.push(["keluar", QUIET, "", async (X) => {
  const len = () => X.ev(() => history.length), url = X.page.url();
  await X.ev(async () => { __u.fresh(); await __u.map("town_z1"); });
  await X.touch(); const n0 = await len();
  await X.back();
  X.check("E4. sekali: toast, permainan tetap berjalan", await X.toasts() === 1 && await X.ev(() => Roaming.getState().active && !Roaming.getState().paused) && await X.see() === "roaming||false");
  await X.page.waitForTimeout(2600); await X.touch(); await X.back();
  X.check("E4. lewat 2 detik lalu disentuh: hitungan mulai lagi", X.page.url() === url && await X.toasts() === 1, await X.toasts());
  await X.page.waitForTimeout(2600); await X.back();
  X.check("C. lewat 2 detik TANPA disentuh: hitungan juga mulai lagi", X.page.url() === url && await X.toasts() === 1);
  await X.touch(); await X.back();
  X.check("C. disentuh sebelum 2 detik: hitungan mulai lagi", X.page.url() === url && await X.toasts() >= 1);
  await X.touch();
  for (let i = 0; i < 100; i++) {
    await X.ev(() => { UI.openPanel("quickmenu"); UI.openPanel("settings"); });
    if (i % 2) { await X.back(); await X.back(); } else await X.ev(() => UI.closeModal());
    if (i % 3 === 0) await X.touch();
  }
  X.check("E5. 100x buka tutup: jumlah entri tetap", await len() === n0, [n0, await len()]);
  await X.ev(() => { __u.keep = 1; }); await X.back(); await X.reload(); await X.touch();
  for (let i = 0; i < 3; i++) await X.reload();
  await X.touch();
  X.check("C. muat ulang 4x: entri tidak bertumpuk, alamat tetap", await len() === n0 && X.page.url() === url, [n0, await len()]);
  await X.ev(async () => { __u.fresh(); await __u.map("town_z1"); UI.openPanel("quickmenu"); });
  await X.back(); X.check("C. sesudah muat ulang Kembali tetap menutup panel", await X.see() === "roaming||false" && !(await X.toasts()));
  await X.back(); const stay = X.page.url(); await X.back();
  X.check("E4. dua kali cepat: riwayat habis (keluar)", stay === url && X.page.url() === "about:blank", [stay, X.page.url()]);
}]);

S.push(["tanpa_riwayat", QUIET, "", async (X) => {
  const r = await X.ev(async () => { __u.fresh(); await __u.map("town_z1"); UI.openPanel("quickmenu"); UI.closeModal(); return [__u.see(), history.length]; });
  X.check("C. History API gagal: game tetap berjalan", r[0] === "roaming||false" && r[1] === 2, r);
}, () => { history.pushState = history.replaceState = () => { throw new Error("ditolak"); }; }]);

// ---- Jalankan ----
async function run(browser, base, [name, set, query, fn, before]) {
  const out = [], errors = [];
  const check = (what, ok, info) => out.push({ what, ok: Boolean(ok), info: ok ? undefined : info });
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, serviceWorkers: "block" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/AudioContext/.test(m.text())) errors.push(m.text()); });
  const ready = async () => {
    await page.waitForFunction(() => window.Sistem && window.Tempur && window.Roaming && window.Cerita && window.UI);
    await page.evaluate(helpers);
  };
  const ev = (f, a) => page.evaluate(f, a);
  const X = { page, check, ev,
    reload: async () => { await page.reload(); await ready(); },
    // Tombol Kembali peramban; tunggu popstate dan gerak riwayat susulannya selesai.
    back: async () => { await page.goBack({ waitUntil: "commit" }).catch(() => {}); await page.waitForTimeout(70); },
    // Sentuhan sungguhan (memberi izin pemain ke halaman). Lewat lapisan kosong supaya tidak mengenai tombol permainan.
    touch: async () => {
      await ev(() => { const d = document.createElement("div"); d.id = "uji-sentuh"; d.style.cssText = "position:fixed;inset:0;z-index:99999"; document.body.appendChild(d); });
      await page.touchscreen.tap(180, 320); await page.waitForTimeout(60);
      await ev(() => document.getElementById("uji-sentuh").remove());
    },
    see: () => ev(() => __u.see()),
    toasts: () => ev((t) => __u.toasts(t), EXIT_TEXT),
    clear: () => ev(() => { document.getElementById("toast-root").innerHTML = ""; }) };
  try {
    await page.addInitScript(([k, s]) => { if (location.href !== "about:blank" && !sessionStorage.getItem("uji")) { sessionStorage.setItem("uji", "1"); localStorage.clear(); localStorage.setItem(k, JSON.stringify(s)); } }, [KEY, set]);
    if (before) await page.addInitScript(before);
    await page.goto(base + query); await ready();
    await fn(X);
  } catch (e) { check("Skenario selesai", false, e.message); }
  check("Tanpa galat konsol", !errors.length, errors.slice(0, 5));
  await ctx.close();
  return { name, out };
}

(async () => {
  const srv = await startServer(), base = "http://127.0.0.1:" + srv.address().port + "/index.html";
  const browser = await chromium.launch();
  const jobs = S.filter((s) => !ONLY || s[0] === ONLY), done = [];
  await Promise.all(Array.from({ length: 3 }, async () => { while (jobs.length) done.push(await run(browser, base, jobs.shift())); }));
  await browser.close();
  srv.close();
  let pass = 0, fail = 0;
  S.map((s) => done.find((d) => d.name === s[0])).filter(Boolean).forEach((d) => {
    console.log(d.name);
    d.out.forEach((r) => { if (r.ok) pass++; else fail++; console.log((r.ok ? "  LULUS " : "  GAGAL ") + r.what + (r.ok ? "" : "  -> " + (J(r.info) || "").slice(0, 900))); });
  });
  console.log("\n" + pass + " lulus, " + fail + " gagal");
  process.exit(fail || !pass ? 1 : 0);
})();
