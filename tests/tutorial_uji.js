/* Uji kartu Tutorial (D131; P0 v3.13 3.1 dan 5.9g): sepuluh pelajaran, latihan menangkis, Nyala/Mati, Panduan.
 * Tiap skenario berjalan di 360x640 dan 360x760, beberapa halaman sekaligus.
 * Jalankan dari akar repo:  node tests/tutorial_uji.js [nama skenario]   (Playwright + Chromium)
 *   TUTORIAL_FOTO=<folder>   simpan tangkapan layar tiap pelajaran (skala 2)
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".mp4": "video/mp4" };
const SHOTS = process.env.TUTORIAL_FOTO || "";
const ONLY = process.argv[2] || "";
const LANES = 4;
const J = JSON.stringify;
const KEY = "aeterna_pwa_settings";
const IDS = ["move", "parry", "skill", "break", "stats", "bag", "quest_board", "market", "forge", "warp"];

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

// Alat uji di halaman (window.__u). Adegan dan pemeriksaan quest dimatikan.
function helpers() {
  const T = Tempur._test, $ = (s) => document.querySelector(s);
  const P = window.__u = { T, $ };
  P.sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  P.wait = (f, what) => new Promise((ok, no) => {
    const t0 = Date.now();
    const t = setInterval(() => { if (f()) { clearInterval(t); ok(); } else if (Date.now() - t0 > 10000) { clearInterval(t); no(new Error("lama: " + what)); } }, 15);
  });
  Cerita.trigger = (e, done) => setTimeout(() => done && done({ played: false }), 0);
  Cerita.checkQuestTriggers = (done) => setTimeout(() => done && done({ played: false }), 0);
  Cerita.play = (arc, id, done) => setTimeout(() => done && done({}), 0);
  P.set = () => JSON.parse(localStorage.getItem("aeterna_pwa_settings") || "{}");
  P.seen = () => P.set().tutorialSeen || [];
  P.up = () => ($("#tutorial") ? $("#tutorial").dataset.id : null);
  P.lesson = (id) => P.wait(() => P.up() === id, "pelajaran " + id + ", tampil: " + P.up());
  P.close = async () => { await P.sleep(480); $("#tutorial").click(); };
  P.free = () => P.wait(() => { const s = Roaming.getState(); return s.active && !s.hold && !s.paused; }, "kendali peta");
  P.go = async (mapId, spawn) => { Tempur.stop(); UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start({ mapId, spawn: spawn || "default" }); await P.free(); };
  P.fight = (enemies, extra) => {
    UI.closeModal();
    P.result = null;
    Tempur.start(Object.assign({ zone: 1, floor: 3, canFlee: true, enemies: (enemies || ["mon_z1_wolf"]).map((speciesId) => ({ speciesId, level: 3 })) }, extra), (r) => { P.result = r; });
    T.manual(true);
    T.B.allies.forEach((u) => { u.baseEva = -1000; }); // tanpa hindaran acak
  };
  P.soraTurn = () => { let n = 0; while (T.B.active && n++ < 60) { T.nextTurn(); if (T.B.parry) T.finishParry(); if (T.B.phase === "PLAYER" || (T.B.activeUnit && T.B.activeUnit.id === "sora")) return true; } return false; };
  // Semua yang tidak boleh berubah selama latihan diulang.
  P.battleState = () => J({
    units: T.B.allies.concat(T.B.enemies).map((u) => [u.uid, u.hp, u.fp, u.shield, u.breakGauge, u.cooldowns, u.ailments, u.buffs]),
    turns: T.B.ctbTokens.map((t) => [t.uid || t.id, t.av]), action: T.B.actionSeq, gauge: T.B.supportGauge, phase: T.B.phase
  });
  const J = JSON.stringify;
  // Tata letak: teks tidak menimpa sorotan, nama musuh, atau tulisan lain; muat di layar; ukuran huruf.
  P.layout = () => {
    const root = $("#tutorial"), cv = root.querySelector("canvas"), app = root.getBoundingClientRect(), k = cv.width / app.width, bad = [];
    const px = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
    const alpha = (x, y) => px[(Math.round(y * k) * cv.width + Math.round(x * k)) * 4 + 3];
    const over = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); return Array.from(r.getClientRects()); };
    const mine = [];
    root.querySelectorAll(".tut-text > h2, .tut-text > p, .tut-text > small").forEach((el) => mine.push.apply(mine, lines(el).filter((r) => r.width)));
    const frames = Array.from(root.querySelectorAll(".tut-frames i"), (f) => f.getBoundingClientRect());
    mine.forEach((r) => {
      if (r.left < app.left || r.right > app.right || r.top < app.top || r.bottom > app.bottom) bad.push("keluar layar");
      for (let x = r.left - app.left; x < r.right - app.left; x += 3) for (let y = r.top - app.top; y < r.bottom - app.top; y += 3) if (alpha(x, y) < 180) { bad.push("menimpa sorotan"); x = y = 1e4; }
      if (frames.some((f) => over(r, f))) bad.push("menimpa garis tepi");
    });
    const B = T.B;
    if (B.active) {
      const c = B.canvas.getBoundingClientRect();
      B.hudRects.filter((h) => h.side === "ENEMY").forEach((h) => { const r = { left: c.left + h.x, top: c.top + h.y, right: c.left + h.x + h.w, bottom: c.top + h.y + h.h }; if (mine.some((m) => over(m, r))) bad.push("menimpa nama musuh"); });
    }
    const skip = root.querySelector(".tut-skip");
    if (skip && mine.some((m) => over(m, skip.getBoundingClientRect()))) bad.push("menimpa Lewati");
    const walk = document.createTreeWalker(document.getElementById("app"), NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const el = walk.currentNode.parentElement;
      if (!walk.currentNode.nodeValue.trim() || root.contains(el)) continue;
      const st = getComputedStyle(el);
      if (st.visibility === "hidden" || Number(st.opacity) === 0) continue;
      if (lines(el).some((r) => r.width && mine.some((m) => over(m, r)))) bad.push("menimpa tulisan: " + walk.currentNode.nodeValue.trim().slice(0, 30));
    }
    const p = root.querySelector(".tut-text p"), lit = [];
    for (let i = 3; i < px.length; i += 4 * 97) if (px[i] < 20) lit.push(i);
    return { bad: Array.from(new Set(bad)), title: root.querySelector("h2").textContent, text: p.textContent, size: parseFloat(getComputedStyle(p).fontSize), frames: frames.length,
      lit: lit.length, dim: Math.round(alpha(3, 3) / 2.55), key: p.querySelector("b") && getComputedStyle(p.querySelector("b")).color, blur: getComputedStyle(root).backdropFilter, still: root.classList.contains("still") };
  };
}

const TEXT = {
  move: ["Gerak & Interaksi", "Geser dan tahan joystick untuk berjalan. Ketuk tombol Periksa untuk bicara atau memeriksa yang di depanmu."],
  parry: ["Menangkis Serangan", "Ketuk TANGKIS tepat saat serangan kena, saat segitiga di atas kepala menyala. Berhasil, tanpa luka."],
  skill: ["Skill & Bilah FP", "Memakai skill mengurangi bilah FP. Kamu bisa mengisi ulang FP lewat menangkis dan serangan biasa."],
  break: ["Break Pertahanan", "Hanya skill ber-Break yang memecah pertahanan. Lebih cepat pecah jika jenis serangannya kelemahan musuh."],
  stats: ["Poin Stat & Skill", "Naik level memberimu poin stat dan SP. Kamu bisa membagi poin stat dan memakai SP untuk mempelajari skill."],
  bag: ["Tas & Pouch", "Barang temuan masuk tas. Saat tempur hanya isi pouch bisa dipakai; pouch terisi di kota dan desa."],
  quest_board: ["Papan Quest", "Kamu bisa mengambil quest di papan quest. Setelah selesai, klaim hadiahnya di papan yang sama."],
  market: ["Membeli di Pasar", "Di tab Beli, kamu bisa membeli ramuan, obat, dan barang kebangkitan. Pasar juga menjual gear sampai Uncommon."],
  forge: ["Menempa Gear", "Kamu bisa menempa dan memperkuat gear memakai bahan dan koin. Gear Rare hasil tempa mendapat 1 efek acak. Tempa gear hanya ada di kota."],
  warp: ["Pindah Cepat (Warp)", "Pilih tujuan untuk pindah cepat ke kota atau desa ber-warp yang sudah pernah kamu buka."]
};
// Judul di Panduan: sepuluh pelajaran di atas, lalu tujuh pelajaran Perbaikan 2A (diuji di perbaikan_2a_uji.js).
const GUIDE = IDS.map((i) => TEXT[i][0]).concat(["Layanan Bangunan", "Atur Isi Pouch", "Memasang Gear", "Menjual Barang", "Menilai Relik", "Lebur Bahan & Gear", "Bantuan Regu"]);
const MOVE_TAP = "Di mode Ketuk tujuan, kamu cukup mengetuk tanah untuk berjalan. Ketuk orang atau benda untuk memakainya.";
const NO_AID = "Baca gerak musuh, lalu ketuk TANGKIS tepat saat serangan kena. Kilau menandai detik itu.";

// ---- Skenario: [nama, pengaturan awal, fungsi(X)]. X.ev = jalankan di halaman; X.check; X.look = periksa tampilan. ----
const on = (seen, extra) => Object.assign({ tutorial: true, tutorialSeen: seen || [] }, extra);
const S = [];

S.push(["baru", undefined, async (X) => {
  const a = await X.ev(() => { const P = __u; UI.openPanel("newgame"); return [P.$("#new-tutorial .on").textContent.trim(), P.set().tutorial, UI.isTutorialDue("move")]; });
  X.check("Permainan Baru: pilihan bawaan Nyala; kunci belum ada = mati", J(a) === J(["Nyala", undefined, false]) || J(a) === '["Nyala",null,false]', a);
  await X.shot("permainan_baru");
  const b = await X.ev(async () => { const P = __u; new MutationObserver(() => { if (P.up()) P.$("#tutorial").click(); }).observe(document.getElementById("app"), { childList: true }); P.$("#btn-new-standard").click(); await P.lesson("move"); return { up: P.up(), set: P.set(), save: /tutorial/i.test(J(Sistem.state)) }; function J(o) { return JSON.stringify(o); } });
  X.check("Ketukan 0,4 dtk pertama diabaikan", b.up === "move", b);
  X.check("Permainan Baru Nyala: tutorial true, tutorialSeen kosong, tidak masuk save", b.set.tutorial === true && !b.set.tutorialSeen.length && !b.save, b);
  await X.look("move", 2);
  const c = await X.ev(async () => {
    const P = __u, out = {}, at = () => { const s = Roaming.getRenderStats().player; return [s.c, s.r, s.moving].join(); }, p0 = at();
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "ArrowDown" })); await P.sleep(300); window.dispatchEvent(new KeyboardEvent("keyup", { code: "ArrowDown" }));
    out.still = at() === p0; out.block = UI.isQuestBoxBlocking(); out.seen = P.seen();
    return out;
  });
  X.check("Selama tampil: gerak berhenti, isQuestBoxBlocking true, belum tercatat", c.still && c.block && !c.seen.length, c);
  // Aplikasi tertutup di tengah: tampil lagi.
  await X.reload();
  const d = await X.ev(async () => {
    const P = __u, out = {}; Sistem.newGame("STANDARD"); await P.go("town_z1"); await P.lesson("move"); await P.sleep(480);
    let under = 0; const act = P.$("#btn-roam-act"); act.addEventListener("click", () => { under++; });
    const r = act.getBoundingClientRect(); out.hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest("#tutorial") !== null;
    out.pt = [r.x + r.width / 2, r.y + r.height / 2]; window.__under = () => under; return out;
  });
  await X.page.mouse.click(d.pt[0], d.pt[1]);
  const e = await X.ev(async () => { const P = __u, out = { up: P.up(), under: __under(), talk: !!Roaming.getTalkBalloon(), seen: P.seen() }; await P.go("town_z1"); await P.sleep(250); out.again = P.up(); return out; });
  X.check("Aplikasi tertutup di tengah: tampil lagi; ditutup dengan satu ketukan yang tidak diteruskan ke tombol di bawahnya; sekali saja", d.hit && !e.up && !e.under && !e.talk && J(e.seen) === '["move"]' && !e.again, [d, e]);
  const f = await X.ev(async () => {
    const P = __u, out = {}; UI.switchScreen("TITLE"); UI.openPanel("newgame"); P.$('#new-tutorial [data-tutorial="OFF"]').click(); out.saved = P.set().tutorial;
    P.$("#btn-new-standard").click(); await P.sleep(50); const yes = Array.from(document.querySelectorAll("#panel-confirm:not([hidden]) button")).find((b) => !/batal/i.test(b.textContent)); if (yes) yes.click();
    await P.wait(() => Roaming.getState().active && P.set().tutorial === false, "permainan baru Mati"); await P.free(); await P.sleep(250); out.up = P.up();
    UI.openPanel("newgame"); out.last = P.$("#new-tutorial .on").textContent.trim(); P.$('#new-tutorial [data-tutorial="ON"]').click(); out.seen = P.seen(); return out;
  });
  X.check("Permainan Baru Mati: false, tanpa pelajaran, pilihan terakhir diingat", f.saved === true && !f.up && f.last === "Mati", f);
}]);

S.push(["parry", on(["move"]), async (X) => {
  const a = await X.ev(async () => {
    const P = __u, T = P.T; Sistem.newGame("STANDARD"); P.fight(["mon_z1_wolf"]);
    T.B.allies[0].fp = 1; T.attack(0, "mv_z1_wolf_claw"); await P.lesson("parry");
    const s0 = P.battleState(); T.step(3000, 20);
    return { move: T.B.parry.move.id, target: T.B.parry.primary.id, frozen: P.battleState() === s0 && T.B.parry.elapsed === 0, s0 };
  });
  X.check("Latihan: jurus SINGLE satu ketukan (mv_z1_wolf_bite) ke Sora; laga berhenti selama penjelasan", a.move === "mv_z1_wolf_bite" && a.target === "sora" && a.frozen, a);
  await X.look("parry", 1);
  const b = await X.ev(async (s0) => {
    const P = __u, T = P.T, out = { says: [], same: [], beats: [] };
    await P.close(); out.run = [P.up(), P.seen().length, T.B.tutorHold];
    const skip = P.$(".tut-skip"), sr = skip.getBoundingClientRect(), pr = P.$("#battle-parry").getBoundingClientRect();
    out.skip = { h: Math.min(sr.height, sr.width), gap: Math.hypot(sr.x + sr.width / 2 - pr.x - pr.width / 2, sr.y + sr.height / 2 - pr.y - pr.height / 2), opacity: getComputedStyle(skip).opacity };
    const beat = () => T.B.parry.beats[0], say = () => P.$(".tut-text small").textContent;
    const shape = () => { const b = beat(); return [b.start, b.strikeAt, b.winStart, b.winEnd].join(); };
    const turnOf = () => T.B.parry;
    const p0 = turnOf();
    for (let i = 0; i < 6; i++) {
      out.beats.push(shape());
      const b = beat();
      if (i % 3 === 0) { T.stepParryTo(b.winStart - 60); T.input(); T.stepParryTo(b.winEnd + 30); }          // terlalu cepat
      else if (i % 3 === 1) { T.stepParryTo(b.winEnd + 30); T.input(); T.input(); }                              // terlambat
      T.stepParryTo(b.winEnd + 600);
      out.says.push(say()); out.same.push(P.battleState() === s0 && T.B.parry === p0);
      out.hot = (out.hot || []).concat(skip.classList.contains("hot"));
      const t0 = T.B.parry.elapsed; let n = 0; while (T.B.parry.elapsed >= t0 && n < 3000) { T.step(1); n++; } // sampai diulang
      out.gap = Math.round(t0 + n - b.winEnd);
    }
    out.last = shape(); out.up = P.up(); return out;
  }, a.s0);
  X.check("Latihan berjalan dengan sorotan; pelajaran belum tercatat; Lewati minimal 44 px dan jauh dari TANGKIS", J(b.run) === '["parry",1,false]' && b.skip.h >= 44 && b.skip.gap > 150, b);
  X.check("Enam kali gagal: HP, FP, status, giliran, jeda skill, Support Gauge tetap", b.same.every(Boolean), b.same);
  X.check("Tulisan gagal tepat: Terlalu cepat, Terlambat, Belum diketuk", J(b.says) === J(["Terlalu cepat", "Terlambat", "Belum diketuk", "Terlalu cepat", "Terlambat", "Belum diketuk"]), b.says);
  X.check("Diulang sekitar 0,8 dtk; ritme dan jendela tidak dilonggarkan; Lewati lebih terang sesudah 5 gagal", b.gap > 700 && b.gap < 900 && new Set(b.beats.concat(b.last)).size === 1 && J(b.hot) === "[false,false,false,false,true,true]", b);
  await X.ev(() => { const T = __u.T; T.stepParryTo(T.B.parry.beats[0].winStart + 10); });
  await X.shot("latihan");
  const c = await X.ev(async () => {
    const P = __u, T = P.T, sora = T.B.allies[0], foe = T.B.enemies[0], fp = sora.fp, hp = sora.hp, ehp = foe.hp, act = T.B.actionSeq, b = T.B.parry.beats[0];
    T.stepParryTo(b.strikeAt); T.input(); T.step(40); const out = { up: P.up(), seen: P.seen(), action: T.B.actionSeq - act };
    T.finishParry(); out.fp = sora.fp - fp; out.hp = sora.hp - hp; out.riposte = foe.hp < ehp; out.phase = T.B.phase;
    // Serangan berikutnya biasa: kena dan berdamage.
    T.attack(0, "mv_z1_wolf_bite", "sora"); T.finishParry(); out.next = [P.up(), sora.hp < hp]; return out;
  });
  X.check("Berhasil: tercatat, 0 damage, +1 FP, serangan balik, tanpa aksi tambahan; serangan berikutnya biasa", !c.up && J(c.seen) === '["move","parry"]' && c.fp === 1 && c.hp === 0 && c.riposte && c.action === 0 && !c.next[0] && c.next[1], c);
}]);

S.push(["lewati", on(["move"]), async (X) => {
  const a = await X.ev(async () => {
    const P = __u, T = P.T, out = {}, reset = () => { const o = P.set(); o.tutorialSeen = ["move"]; localStorage.setItem("aeterna_pwa_settings", JSON.stringify(o)); };
    for (const late of [false, true]) {
      reset(); Sistem.newGame("STANDARD"); P.fight(["mon_z1_wolf"]); T.attack(0, "mv_z1_wolf_bite"); await P.lesson("parry");
      const sora = T.B.allies[0], hp = sora.hp; await P.sleep(480);
      if (late) { P.$("#tutorial").click(); T.stepParryTo(T.B.parry.beats[0].winEnd + 500); }
      P.$(".tut-skip").click(); const r = [P.up(), P.seen().join(), sora.hp === hp, T.B.parry.elapsed]; T.finishParry(); out[late ? "tengah" : "awal"] = r.concat(sora.hp < hp, P.up());
    }
    return out;
  });
  const want = J([null, "move,parry", true, 0, true, null]);
  X.check("Lewati (di penjelasan dan di tengah latihan): tercatat, serangan berjalan biasa dari awal dengan damage", J(a.awal) === want && J(a.tengah) === want, a);
  // Waktu nyata lewat tombol TANGKIS yang sebenarnya, regu berempat.
  const b = await X.ev(async () => {
    const P = __u, T = P.T, o = P.set(); o.tutorialSeen = ["move"]; localStorage.setItem("aeterna_pwa_settings", JSON.stringify(o));
    Sistem.newGame("STANDARD"); ["toma", "nata", "shiori"].forEach((i) => Sistem.recruitCompanion(i)); Sistem.setActiveParty(["sora", "toma", "nata", "shiori"], "DUNGEON");
    P.fight(["mon_z1_wolf", "mon_z1_raider"]); T.attack(1, "mv_z1_raider_feint"); await P.lesson("parry"); return T.B.parry.move.id;
  });
  X.check("Penjarah: jurus tanpa tipuan yang dipakai", b === "mv_z1_raider_stab", b);
  await X.look("parry", 1, "parry_berempat");
  const c = await X.ev(async () => {
    const P = __u, T = P.T, hp = T.B.allies.map((u) => u.hp).join(); await P.close(); T.manual(false);
    await P.wait(() => P.$("#tutorial small") && P.$("#tutorial small").textContent === "Belum diketuk", "gagal pertama");
    await P.wait(() => T.B.parry.practice.failedAt < 0 && T.B.parry.elapsed > 100, "diulang");
    return { same: T.B.allies.map((u) => u.hp).join() === hp, up: P.up() };
  });
  await X.shot("parry_latihan");
  const d = await X.ev(async () => {
    const P = __u, T = P.T, btn = P.$("#battle-parry"), hp = T.B.allies.map((u) => u.hp).join();
    for (let i = 0; i < 6 && P.up(); i++) {
      await P.wait(() => !P.up() || (T.B.parry && T.B.parry.practice && T.B.parry.practice.failedAt < 0 && T.B.parry.elapsed >= T.B.parry.beats[0].winStart + 15), "jendela");
      btn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true })); btn.click(); await P.sleep(120);
    }
    const out = [P.up(), T.B.allies.map((u) => u.hp).join() === hp]; T.manual(true); return out;
  });
  X.check("Waktu nyata: gagal diulang sendiri, lalu tombol TANGKIS menuntaskannya tanpa luka", c.same && c.up === "parry" && J(d) === "[null,true]", [c, d]);
}]);

S.push(["skill", on(["move", "parry"]), async (X) => {
  const a = await X.ev(async () => {
    const P = __u, T = P.T, out = {}; Sistem.newGame("STANDARD"); P.fight(["mon_z1_wolf", "mon_z1_wolf"]);
    out.turn1 = P.soraTurn() && P.up(); out.n1 = T.B.soraTurns; T.B.allies[0].hp = T.B.allies[0].maxHp; P.soraTurn(); await P.sleep(20); out.turn2 = P.up(); out.n2 = T.B.soraTurns; return out;
  });
  X.check("Laga pertama: giliran pertama Sora tanpa pelajaran, giliran kedua Skill", !a.turn1 && a.n1 === 1 && a.turn2 === "skill" && a.n2 === 2, a);
  await X.look("skill", 2);
  const b = await X.ev(async () => {
    const P = __u, T = P.T, out = {}, s0 = P.battleState(); T.step(500, 20); out.frozen = P.battleState() === s0; await P.close(); out.closed = [P.up(), T.B.tutorHold, P.seen().join()];
    P.soraTurn(); await P.sleep(20); out.noBreak = P.up();
    // Ulangi pertarungan = laga yang sama; laga baru = laga kedua.
    out.fight2 = null; P.fight(["mon_z1_wolf"]); P.soraTurn(); await P.sleep(20); out.fight2 = [P.up(), T.B.soraTurns]; return out;
  });
  X.check("Ditutup: laga lanjut; Break belum di laga pertama; muncul di giliran pertama laga kedua", b.frozen && J(b.closed) === '[null,false,"move,parry,skill"]' && !b.noBreak && J(b.fight2) === '["break",1]', b);
  await X.look("break", 1);
  const c = await X.ev(async () => { const P = __u; await P.close(); P.soraTurn(); await P.sleep(20); return [P.up(), P.seen().join()]; });
  X.check("Break sekali saja", J(c) === '[null,"move,parry,skill,break"]', c);
}]);

S.push(["ulangi", on(["move", "parry"]), async (X) => {
  const a = await X.ev(async () => {
    const P = __u, T = P.T, out = {}; Sistem.newGame("STANDARD"); P.fight(["mon_z1_wolf"], { retry: "SELF" });
    P.soraTurn(); T.killAllies(); if (T.B.active && T.B.phase !== "ENDED") T.nextTurn();
    await P.wait(() => P.$("#battle-actions #battle-retry"), "tombol Ulangi"); P.$("#battle-retry").click(); await P.wait(() => T.B.active && T.B.phase !== "ENDED" && T.B.soraTurns === 0, "ulang"); T.manual(true);
    P.soraTurn(); await P.sleep(20); out.first = [P.up(), T.B.soraTurns];
    // Laga dihentikan saat pelajaran tampil: tidak tercatat, tanpa sisa.
    T.B.allies[0].hp = T.B.allies[0].maxHp = 9999; P.soraTurn(); await P.lesson("skill"); T.killEnemies(); out.end = [P.up(), P.seen().join()];
    Tempur.stop(); P.fight(["mon_z1_wolf"]); P.soraTurn(); await P.sleep(20); out.second = [P.up(), T.B.soraTurns]; await P.close(); out.one = P.up(); P.soraTurn(); await P.sleep(20); out.next = P.up(); return out;
  });
  X.check("Ulangi pertarungan tetap laga pertama; laga selesai di tengah pelajaran = tidak tercatat; yang tertunda menunggu, satu tiap giliran, nomor kecil dulu",
    J(a) === J({ first: [null, 1], end: [null, "move,parry"], second: ["skill", 1], one: null, next: "break" }), a);
  const b = await X.ev(async () => {
    const P = __u, T = P.T, out = {}, o = P.set(); o.tutorialSeen = ["move"]; localStorage.setItem("aeterna_pwa_settings", JSON.stringify(o)); Tempur.stop();
    P.fight(["mon_z1_wolf"], { duel: { limitPct: 50 } }); T.attack(0, "mv_z1_wolf_bite"); T.finishParry(); P.soraTurn(); P.soraTurn(); await P.sleep(20); out.duel = P.up(); Tempur.stop();
    UI.switchScreen("STORY"); let got = null; UI.showTutorial("warp", {}, (r) => { got = r; }); out.story = [P.up(), got]; UI.switchScreen("TITLE"); return out;
  });
  X.check("Duel dan adegan: tidak tampil; onDone { shown:false }", !b.duel && J(b.story) === '[null,{"shown":false}]', b);
}]);

S.push(["peta", on(["move"]), async (X) => {
  const a = await X.ev(async () => {
    const P = __u, out = {}; Sistem.newGame("STANDARD"); await P.go("town_z1"); await P.sleep(150); out.before = P.up();
    Sistem.addExp(400, false, 1); const qid = Object.keys(AeternaData.QUESTS || {}).find((k) => AeternaData.QUESTS[k]); out.qid = qid;
    await P.wait(() => P.$("#quest-box"), "kotak Level up"); out.box = [P.$("#quest-box").dataset.kind, P.up()];
    let r = null; UI.showTutorial("stats", {}, (x) => { r = x; }); out.held = [P.up(), r];
    if (qid) { Sistem.state.quests = Sistem.state.quests || {}; UI.questNotice("new", qid); }
    out.kinds = [];
    for (let i = 0; i < 4 && P.$("#quest-box"); i++) { out.kinds.push(P.$("#quest-box").dataset.kind || "quest"); out.kinds.push(P.up()); await P.sleep(450); P.$("#btn-quest-ok").click(); await P.sleep(5); }
    await P.lesson("stats"); return out;
  });
  X.check("Tertunda karena kotak Level up dan kotak quest, lalu Poin Stat & Skill", !a.before && a.box[0] === "level" && !a.box[1] && J(a.held) === '[null,{"shown":false}]' && a.kinds.every((k, i) => i % 2 === 0 || k === null), a);
  await X.look("stats", 1);
  const b = await X.ev(async () => {
    // Pelajaran terpandu (Perbaikan 2A): ketukan biasa tidak menutupnya, tombol Lewati menutupnya.
    const P = __u, out = {}; await P.close(); await P.sleep(150); out.tapped = P.up(); P.$(".tut-skip").click(); await P.sleep(150); out.stats = [P.up(), P.seen().join()];
    Sistem.addExp(4000, false, 1); await P.wait(() => P.$("#quest-box"), "Level up kedua"); while (P.$("#quest-box")) { await P.sleep(450); P.$("#btn-quest-ok").click(); } await P.sleep(250); out.again = P.up();
    await P.go("floor_1"); Roaming._test.useObject("obj_glint_f1_1"); await P.sleep(300); out.coins = P.up();
    Roaming._test.useObject("obj_glint_f1_2"); await P.sleep(60); out.first = [UI.hasLootLabels(), P.up()]; await P.lesson("bag"); out.labels = UI.hasLootLabels(); return out;
  });
  X.check("Naik level kedua tanpa pelajaran; koin bukan pemicu Tas; ramuan: sesudah labelnya selesai", b.tapped === "stats" && J(b.stats) === '[null,"move,stats"]' && !b.again && !b.coins && b.first[0] && !b.first[1] && !b.labels, b);
  await X.look("bag", 1);
  const c = await X.ev(async () => { const P = __u; await P.close(); Roaming._test.useObject("obj_glint_f1_3"); await P.sleep(300); await P.wait(() => !UI.hasLootLabels(), "label habis"); await P.sleep(200); return [P.up(), P.seen().join()]; });
  X.check("Tas & Pouch sekali saja", J(c) === '[null,"move,stats,bag"]', c);
}]);

S.push(["panel", on(["move"]), async (X) => {
  await X.ev(async () => { const P = __u; Sistem.newGame("STANDARD"); await P.go("town_z1"); await P.sleep(100); });
  for (const [id, obj, n] of [["quest_board", "obj_fac_quest", 1], ["market", "obj_fac_market", 2], ["forge", "obj_fac_forge", 1], ["warp", "obj_warp_1", 1]]) {
    await X.ev(async ([id, obj]) => { const P = __u; Roaming._test.useObject(obj); await P.lesson(id); }, [id, obj]);
    await X.look(id, n);
    const r = await X.ev(async ([id, obj]) => {
      const P = __u, out = {}; await P.close(); out.after = [P.up(), P.seen().indexOf(id) !== -1, !P.$("#modal-root").hidden]; UI.closeModal(); await P.free(); await P.sleep(100);
      Roaming._test.useObject(obj); await P.sleep(150); out.again = P.up(); UI.closeModal(); await P.free(); return out;
    }, [id, obj]);
    X.check("Sekali saja, panel tetap terbuka: " + id, J(r) === '{"after":[null,true,true],"again":null}', r);
  }
  const v = await X.ev(async () => {
    const P = __u, out = {}, o = P.set(); o.tutorialSeen = ["move", "market"]; localStorage.setItem("aeterna_pwa_settings", JSON.stringify(o));
    UI.openPanel("quest", "VIEW"); out.view = P.up(); UI.openPanel("market", "PASAR"); out.market = P.up(); const t = P.$("#market-tabs [data-tab=TEMPA]"); if (t) t.click(); out.tab = [!!t, P.up()]; return out;
  });
  X.check("Quest aktif (bukan papan) tidak memicu; tab Tempa di Pasar memicu Tempa", !v.view && !v.market && (J(v.tab) === '[true,"forge"]'), v);
}]);

for (const [name, set] of [["mati", { tutorial: false, tutorialSeen: [] }], ["save_lama", undefined]]) S.push([name, set, async (X) => {
  const a = await X.ev(async () => {
    const P = __u, T = P.T, out = []; const note = async () => { await P.sleep(80); out.push(P.up()); };
    Sistem.newGame("STANDARD"); Sistem.save(); Sistem.load(); await P.go("town_z1"); await note();
    for (const o of ["obj_fac_quest", "obj_fac_market", "obj_fac_forge", "obj_warp_1"]) { Roaming._test.useObject(o); await note(); UI.closeModal(); await P.free(); }
    Sistem.addExp(400, false, 1); await P.wait(() => P.$("#quest-box"), "Level up"); while (P.$("#quest-box")) { await P.sleep(450); P.$("#btn-quest-ok").click(); } await note();
    await P.go("floor_1"); Roaming._test.useObject("obj_glint_f1_2"); await P.sleep(60); await P.wait(() => !UI.hasLootLabels(), "label"); await note();
    P.fight(["mon_z1_wolf"]); const hp = T.B.allies[0].hp; T.attack(0, "mv_z1_wolf_claw", "sora"); const mv = T.B.parry.move.id; await note(); T.finishParry(); const hurt = T.B.allies[0].hp < hp; P.soraTurn(); P.soraTurn(); await note(); P.fight(["mon_z1_wolf"]); P.soraTurn(); await note();
    let n = 0, r; UI.showTutorial("move", {}, (x) => { n++; r = x; }); return { none: out.every((x) => x === null), n: out.length, mv, hurt, done: [n, r], set: P.set() };
  });
  X.check("Tidak ada pelajaran di semua pemicu; serangan musuh biasa; onDone sekali { shown:false }", a.none && a.mv === "mv_z1_wolf_claw" && a.hurt && J(a.done) === '[1,{"shown":false}]' && !(a.set.tutorialSeen || []).length, a);
  if (name !== "save_lama") return;
  const b = await X.ev(async () => {
    const P = __u, out = {}; Tempur.stop(); UI.switchScreen("TITLE"); UI.openPanel("settings"); const box = P.$("#opt-tutorial"); out.off = box.checked; box.click(); out.on = P.set().tutorial;
    P.$('#panel-settings [data-open="guide"]').click(); const rows = Array.from(document.querySelectorAll("#panel-guide [data-guide]")); out.titles = rows.map((r) => r.textContent.trim());
    out.closed = Array.from(document.querySelectorAll("#panel-guide p")).every((p) => p.hidden); rows[0].click(); rows[8].click();
    out.open = Array.from(document.querySelectorAll("#panel-guide p")).filter((p) => !p.hidden).map((p) => p.textContent); out.up = P.up(); return out;
  });
  X.check("Pengaturan dari layar judul: sakelar menyala; Panduan tujuh belas judul, teks terbuka tanpa sorotan", b.off === false && b.on === true && J(b.titles) === J(GUIDE) && b.closed && J(b.open) === J([TEXT.move[1], TEXT.forge[1]]) && !b.up, b);
  await X.shot("panduan");
}]);

S.push(["varian", on([], { moveControl: "TAP", parryAid: false, visualFx: "LITE" }), async (X) => {
  await X.ev(async () => { const P = __u; Sistem.newGame("STANDARD"); await P.go("town_z1"); await P.lesson("move"); });
  const m = await X.look("move", 0, "move_ketuk", MOVE_TAP);
  X.check("TAP: teks ketuk tujuan; LITE: tepi garis biasa, langsung tampil", m.still, m);
  await X.ev(async () => { const P = __u; await P.close(); P.fight(["mon_z1_wolf"]); P.T.attack(0, "mv_z1_wolf_bite"); await P.lesson("parry"); });
  await X.look("parry", 1, "parry_ringan", NO_AID);
  // Layar diputar atau berubah ukuran saat tampil.
  await X.page.setViewportSize({ width: 412, height: 700 }); await X.page.waitForTimeout(150);
  await X.look("parry", 1, "", NO_AID);
  // Benda sorot tidak ada: teks tetap tampil.
  const n = await X.ev(async () => { const P = __u; Tempur.stop(); UI.switchScreen("ROAMING"); await P.sleep(50); const el = P.$("#btn-hud-menu"); el.style.display = "none"; let c = 0; UI.showTutorial("bag", {}, () => { c++; }); const l = P.layout(); await P.close(); P.close().catch(() => {}); el.style.display = ""; return { frames: l.frames, lit: l.lit, text: l.text, c }; });
  X.check("Benda sorot tidak ditemukan: teks tampil tanpa sorotan, onDone sekali", n.frames === 0 && n.lit === 0 && n.text === TEXT.bag[1] && n.c === 1, n);
}]);

// ---- Jalankan ----
async function run(browser, base, name, set, fn, height) {
  const out = [], tag = name + " 360x" + height, errors = [];
  const check = (what, ok, info) => out.push({ what, ok: !!ok, info: ok ? undefined : info });
  const ctx = await browser.newContext({ viewport: { width: 360, height }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, serviceWorkers: "block" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => { if (!/reading 'update'/.test(e.message)) errors.push(e.message); }); // SW diblokir di uji
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|AudioContext|reading 'update'/.test(m.text())) errors.push(m.text()); });
  const open = async () => {
    await page.goto(base);
    await page.waitForFunction(() => window.Sistem && window.Tempur && window.Roaming && window.Cerita && window.UI);
    await page.evaluate(helpers);
  };
  const X = {
    page, check, reload: open, ev: (f, a) => page.evaluate(f, a),
    shot: async (n) => { if (SHOTS && n) { await page.waitForTimeout(250); await page.screenshot({ path: path.join(SHOTS, n + "_" + height + ".png") }); } },
    look: async (id, frames, shot, text) => {
      await page.waitForTimeout(60);
      const l = await page.evaluate(() => __u.layout());
      check("Tampilan " + (shot || id) + ": teks tepat, tidak menimpa apa pun, sorotan ada, gelap 74%", !l.bad.length && l.title === TEXT[id][0] && l.text === (text || TEXT[id][1]) && l.size >= 16 && l.frames >= frames && l.lit > 0 && l.dim === 74 && l.key === "rgb(127, 212, 245)" && (!l.blur || l.blur === "none"), l);
      await X.shot(shot === undefined ? id : shot);
      return l;
    }
  };
  try {
    await page.addInitScript(([k, s]) => { if (!sessionStorage.getItem("uji")) { sessionStorage.setItem("uji", "1"); localStorage.clear(); if (s) localStorage.setItem(k, JSON.stringify(s)); } }, [KEY, set || null]);
    await open();
    await fn(X);
  } catch (e) { check("Skenario selesai", false, e.message); if (SHOTS) await X.shot("galat_" + name).catch(() => {}); }
  check("Tanpa galat konsol", !errors.length, errors.slice(0, 5));
  await ctx.close();
  return { tag, out };
}

(async () => {
  const srv = await startServer(), base = "http://127.0.0.1:" + srv.address().port + "/index.html";
  const browser = await chromium.launch();
  const jobs = [];
  for (const [name, set, fn] of S) if (!ONLY || name === ONLY) for (const h of [640, 760]) jobs.push([name, set, fn, h]);
  const done = [];
  await Promise.all(Array.from({ length: LANES }, async () => { while (jobs.length) { const [n, s, f, h] = jobs.shift(); done.push(await run(browser, base, n, s, f, h)); } }));
  await browser.close();
  srv.close();
  let pass = 0, fail = 0;
  done.sort((a, b) => a.tag.localeCompare(b.tag)).forEach((d) => {
    console.log(d.tag);
    d.out.forEach((r) => { if (r.ok) pass++; else fail++; console.log((r.ok ? "  LULUS " : "  GAGAL ") + r.what + (r.ok ? "" : "  -> " + (J(r.info) || "").slice(0, 900))); });
  });
  console.log("\n" + pass + " lulus, " + fail + " gagal");
  process.exit(fail ? 1 : 0);
})();
