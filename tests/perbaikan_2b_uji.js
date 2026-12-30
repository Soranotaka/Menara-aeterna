/* Uji kartu Perbaikan 2B (P0 v3.13: 4.2, 4.3, 5.1, 5.5, 5.10 D, 8.3, 8.4, 10.13): pudar layar, fase bos, Interlude di tangga
 * L10, musik "sorrow", penyelarasan potret, dan sisa audit K4, K6, K7, K9, K10.
 * Kode asli di Chromium, layar 360x640. Transisi dilewati pada uji otomatis; skenario yang membutuhkannya memakai ?transisi=uji.
 * Jalankan dari akar repo:  node tests/perbaikan_2b_uji.js [nama skenario]
 *   FOTO_2B=<folder>   simpan tangkapan layar (skala 2) dan lembar banding potret
 *   POTRET_LAMA=<folder>   potret sebelum diselaraskan, untuk baris "Sebelum" di lembar banding
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const V = require("./bantu_uji_umum.js");
const daftar = require("./buat_daftar.js");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".mp4": "video/mp4", ".woff2": "font/woff2" };
const SHOTS = process.env.FOTO_2B || "";
const OLD = process.env.POTRET_LAMA || "";
const ONLY = process.argv[2] || "";
const LANES = 4;
const J = JSON.stringify;
const KEY = "aeterna_pwa_settings";
const PORTRAITS = fs.readdirSync(path.join(ROOT, "assets/portraits")).filter((f) => /\.webp$/.test(f)).map((f) => f.replace(".webp", "")).sort();
const asked = []; // berkas yang diminta halaman mana pun tetapi tidak ada

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
      const f = OLD && u.startsWith("/lama/") ? path.join(OLD, path.basename(u)) : path.join(ROOT, u === "/" ? "index.html" : u);
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { asked.push(u); res.writeHead(404); res.end("404"); return; }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve(srv));
  });
}

// Alat uji di halaman (window.__u).
function helpers() {
  const $ = (s) => document.querySelector(s), T = Tempur._test;
  const P = window.__u = { $, T };
  P.sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  P.wait = (f, what, ms) => new Promise((ok, no) => {
    const t0 = Date.now();
    const t = setInterval(() => { if (f()) { clearInterval(t); ok(); } else if (Date.now() - t0 > (ms || 10000)) { clearInterval(t); no(new Error("lama: " + what)); } }, 10);
  });
  P.fresh = (seen) => { Sistem.newGame("STANDARD"); if (seen) AeternaStory.triggers.forEach((t) => { Sistem.state.flags["SEEN_" + t.sceneId] = true; }); };
  P.free = () => P.wait(() => { const s = Roaming.getState(); return s.active && !s.hold && !s.paused && !UI.isTransitionUp(); }, "kendali peta");
  P.map = async (mapId, spawn) => { UI.closeModal(); UI.switchScreen("ROAMING"); Roaming.start({ mapId, spawn: spawn || "default" }); await P.free(); };
  P.screen = () => $(".screen.active") && $(".screen.active").id;
  P.next = () => { const c = $("#story-choices button"); (c || $("#story-next")).click(); };
  // Maju sampai baris bertulisan `text` tampil, atau adegan tamat.
  P.until = async (text) => { for (let i = 0; i < 1500; i++) { while (UI.isTransitionUp()) await P.sleep(10); if (!Cerita.isPlaying()) return false; if (text && $("#story-text").textContent.indexOf(text) !== -1) return true; P.next(); if (i % 20 === 19) await P.sleep(0); } throw new Error("adegan tak kunjung selesai"); };
  P.scene = (cmds) => { AeternaStory.arc1.uji = cmds; Cerita.play("arc1", "uji", () => { P.done = true; }); };
  // Rekam tiap bingkai: kegelapan, latar, dan apakah potret serta kotak dialog terlihat.
  P.film = () => {
    const f = P.frames = []; let on = true;
    (function look() {
      if (!on) return;
      const c = $("#scene-fade"), seen = (s) => getComputedStyle($(s)).visibility !== "hidden";
      f.push({ t: performance.now(), dark: c ? +getComputedStyle(c).opacity : 0, up: Boolean(c), bg: $("#story-bg").dataset.bg, box: seen("#story-text"), face: seen("#story-portrait"), screen: P.screen(), banner: T.B.banner && T.B.banner.text });
      requestAnimationFrame(look);
    })();
    return () => { on = false; return f; };
  };
  P.fight = (extra, allies) => {
    UI.closeModal();
    Tempur.start(Object.assign({ zone: 1, floor: 10, canFlee: false, isBoss: true, enemies: [{ bossId: "boss_l10", level: 10 }] }, extra), () => {});
    T.B.allies.forEach((u) => { u.baseEva = -1000; u.hp = u.maxHp = 99999; });
  };
}

const S = [];
const QUIET = { tutorial: false, moveControl: "TAP" };

// ---- Versi, data, K4, K6, K7, K9 ----
S.push(["data", QUIET, "", async (X) => {
  X.check("BUILD minimal v3.13-103, ASSET_VERSION minimal 13", V.buildMin(103) && V.assetMin(13), [V.BUILD, V.ASSET_VERSION]);
  const r = await X.ev(async () => {
    const P = __u, out = {}, D = AeternaData; P.fresh(true);
    out.ver = Sistem.state.meta.version;
    out.kind = Object.keys(AeternaMaps).filter((k) => AeternaMaps[k].objects).flatMap((k) => AeternaMaps[k].objects.filter((o) => !o.kind || "type" in o).map((o) => k + ":" + o.id));
    out.map = []; for (const id of ["floor_1", "town_z1", "village_9", "labyrinth_l10"]) { await P.map(id); const m = Roaming.getMapInfo(); out.map.push([id, m.objects.filter((o) => o.type !== "NPC").length, AeternaMaps[id].objects.length, m.objects.every((o) => o.type)]); }
    out.sprite = D.MONSTER_ARCHETYPES.arch_beast.sprite;
    P.fight({ zone: 3, floor: 21, isBoss: false, enemies: [{ archetypeId: "arch_beast", level: 21 }] }); out.keys = P.T.B.enemies[0].sheetKeys; 
    // K4: kekuatan serangan balik Sora di tiap tingkat Vanguard, dibanding Balanced
    out.rip = {};
    for (const [name, stance, tier] of [["bal", "BALANCED", 1], ["v1", "VANGUARD", 1], ["v2", "VANGUARD", 2], ["v3", "VANGUARD", 3]]) {
      const sora = P.T.B.allies[0]; sora.stance = stance; sora.stanceTier = tier; out.rip[name] = P.T.computeRipostePower({ mode: "SINGLE", beats: [], cfg: { riposteBasePower: 1 } }, sora);
    }
    out.toma = P.T.computeRipostePower({ mode: "SINGLE", beats: [], cfg: { riposteBasePower: 1 } }, Object.assign({}, P.T.B.allies[0], { id: "toma", stance: "VANGUARD", stanceTier: 3 }));
    Tempur.stop();
    out.talk = Object.keys(D.SAFE_NPC_TALK).length; out.lines = D.GENERATED_NPC_LINES;
    await P.map("town_z1"); const m = Roaming.getMapInfo().objects.find((o) => o.id === "npc_merchant_town1"); out.merchant = Boolean(m);
    out.bond = ["bq_toma_1", "bq_shiori_1", "bq_akane_1"].map((q) => Boolean(D.QUEST_CATALOG[q].objective));
    return out;
  });
  X.check("SAVE_VERSION tetap 3.12", r.ver === "3.12", r.ver);
  X.check("K7: semua objek peta memakai kind, tanpa type", !r.kind.length, r.kind.slice(0, 9));
  X.check("K7: peta tetap memuat semua objeknya, semua berjenis", r.map.every((m) => m[1] === m[2] && m[3]), r.map);
  X.check("K9: cadangan arketipe serigala = mon_z1_wolf; mon_arch_beast.png tidak dihapus", r.sprite === "mon_z1_wolf" && J(r.keys) === '["mon_z1_wolf"]' && fs.existsSync(path.join(ROOT, "assets/sprites/mon_arch_beast.png")), [r.sprite, r.keys]);
  const near = (a, b) => Math.abs(a / r.rip.bal - b) < 1e-9;
  X.check("K4: serangan balik Vanguard I/II/III = x1 / x1,15 / x1,20; bukan Sora = x1", near(r.rip.v1, 1) && near(r.rip.v2, 1.15) && near(r.rip.v3, 1.2) && near(r.toma, 1), [r.rip, r.toma]);
  const roam = fs.readFileSync(path.join(ROOT, "js/roaming.js"), "utf8");
  X.check("K6: obrolan NPC kota/desa ada di data, tidak lagi di roaming.js", r.talk === 19 && Object.keys(r.lines).length === 11 && !/Cari perbekalan|Selamat datang|Kamar selalu siap/.test(roam) && r.merchant, [r.talk, Object.keys(r.lines)]);
  X.check("K5: tiga quest BOND masih tanpa objective (isinya belum ada di data; dilaporkan)", J(r.bond) === "[false,false,false]", r.bond);
}]);

// ---- Bagian 1: perintah bg ----
const fadeRun = async (X, label, min, max) => {
  const r = await X.ev(async () => {
    const P = __u, out = {}; P.fresh(true); UI.switchScreen("ROAMING");
    AeternaStory.arc1.uji_b = [{ type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "EMPAT" }];
    AeternaStory.arc1.uji_b.unshift({ type: "bg", id: "z1_f2_hill_pass" });
    P.scene([{ type: "bg", id: "z1_f6_highland" }, { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "SATU" }, { type: "bg", id: "z1_f6_highland" }, { type: "narasi", text: "DUA" },
      { type: "bg", id: "z1_f9_border_plains" }, { type: "dialog", speaker: "Toma", portrait: "toma_normal", text: "TIGA" }, { type: "jump", sceneId: "uji_b" }]);
    const text = () => P.$("#story-text").textContent, tap = () => { P.$("#story-next").click(); };
    out.first = [Boolean(P.$("#scene-fade")), P.$("#story-bg").dataset.bg]; // dari peta: langsung
    const to = async (t) => { await P.sleep(30); tap(); if (text().indexOf(t) === -1) tap(); };
    await P.wait(() => text().length > 0, "SATU"); await to("DUA"); await P.sleep(150); out.same = [Boolean(P.$("#scene-fade")), text().slice(0, 1)];
    const film = async (go, t) => {
      const stop = P.film(), t0 = performance.now(); go();
      await P.wait(() => P.$("#scene-fade"), "pudar mulai"); 
      for (let i = 0; i < 4; i++) { P.$("#story-next").click(); window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space" })); } // ketukan diabaikan
      await P.wait(() => !P.$("#scene-fade"), "pudar selesai"); await P.sleep(60);
      const f = stop().filter((x) => x.t >= t0), up = f.filter((x) => x.up), first = up[0], last = up[up.length - 1], black = up.filter((x) => x.dark > 0.999);
      const change = f.findIndex((x) => x.bg !== f[0].bg);
      return { ms: Math.round(last.t - first.t), hidden: up.every((x) => !x.box && !x.face), black: black.length, changeDark: f[change].dark, after: f[f.length - 1], start: t, text: text() };
    };
    out.a = await film(() => { tap(); if (!P.$("#scene-fade")) tap(); });
    await P.sleep(400);
    out.b = await film(() => { tap(); if (!P.$("#scene-fade")) tap(); });
    await P.until(); out.done = P.done;
    return out;
  });
  const ok = (x, bg) => x.ms >= min && x.ms <= max && x.hidden && x.black > 0 && x.changeDark > 0.99 && x.after.box && x.after.bg === bg;
  X.check(label + ": latar pertama dari peta langsung; gambar sama = tidak terjadi apa-apa", J(r.first) === '[false,"z1_f6_highland"]' && J(r.same) === '[false,"D"]', [r.first, r.same]);
  X.check(label + ": gambar berbeda = pudar ke hitam, ganti saat hitam, pudar balik; potret dan kotak dialog hilang", ok(r.a, "z1_f9_border_plains"), r.a);
  X.check(label + ": ketukan selama pudar tidak melompati baris", /^T/.test(r.a.text) && /^E/.test(r.b.text), [r.a.text, r.b.text]);
  X.check(label + ": lewat jump juga pudar", ok(r.b, "z1_f2_hill_pass") && r.done, r.b);
};
S.push(["pudar", QUIET, "?transisi=uji", (X) => fadeRun(X, "0,35 dtk", 640, 1300)]);
S.push(["pudar_lite", Object.assign({}, QUIET, { fx: "LITE", effects: "LITE", vfx: "LITE" }), "?transisi=uji", async (X) => {
  await X.page.emulateMedia({ reducedMotion: "reduce" }); await fadeRun(X, "Gerak dikurangi 0,15 dtk", 240, 640);
}]);

// ---- Bagian 1: fase bos ----
S.push(["fase", QUIET, "?transisi=uji", async (X) => {
  const r = await X.ev(async () => {
    const P = __u, T = P.T, out = {};
    const run = async (scene) => {
      P.fresh(true); if (scene) delete Sistem.state.flags.SEEN_z1_f10_boss_phase2;
      ["toma", "nata"].forEach((c) => Sistem.recruitCompanion(c)); Sistem.state.party = ["sora", "toma", "nata"];
      UI.switchScreen("ROAMING"); Roaming.pause();
      const o = { log: [] };
      P.fight({ onPhaseGate: (n, resume) => { o.gateAt = performance.now(); o.home = T.B.allies.concat(T.B.enemies).every((u) => Math.abs(u.animOffsetX) + Math.abs(u.animOffsetY) <= 2); Cerita.trigger({ type: "BOSS_PHASE", bossId: "boss_l10", phase: n }, (i) => { o.info = i; resume(); }); } });
      await P.wait(() => !UI.isTransitionUp() && T.B.active && T.B.phase === "PLAYER_INPUT", "giliran party", 20000);
      const boss = T.B.enemies[0], stop = P.film();
      // Bos paling cepat: tanpa aturan baru, bos yang bertindak sesudah gerbang.
      T.B.ctbTokens.forEach((t) => { t.av = t.unit.side === "ENEMY" ? 0 : 50 + T.B.allies.indexOf(t.unit) * 10; });
      boss.hp = Math.floor(boss.maxHp * 0.5) + 3;
      document.querySelector("#battle-actions button, #battle-panel button.act, #battle-panel button").click(); // Serang
      await P.wait(() => { if (T.B.phase === "PLAYER_INPUT" && !o.gateAt) { const b = [...document.querySelectorAll("#battle-panel button")].find((x) => /Serang|Pilih|Bos|Raja|Alpha/i.test(x.textContent) && !x.disabled); if (b) b.click(); } return T.B.phase === "PHASE_PAUSE" || o.gateAt; }, "gerbang fase");
      o.pauseAt = performance.now(); const order = () => T.B.ctbTokens.slice().filter((t) => t.unit.alive).sort((a, b) => a.av - b.av).map((t) => [t.unit.id || "bos", t.unit.side]);
      o.before = order();
      await P.wait(() => o.gateAt, "onPhaseGate");
      if (scene) {
        await P.wait(() => P.screen() === "screen-story", "adegan"); o.sceneDark = +getComputedStyle(P.$("#scene-fade")).opacity;
        await P.wait(() => !P.$("#scene-fade"), "adegan terbuka"); await P.sleep(200); await P.until();
      }
      await P.wait(() => o.info, "resume"); o.banner = T.B.banner && T.B.banner.text; o.up = UI.isTransitionUp(); o.after = order();
      const turn = T.B.turnCount; await P.wait(() => T.B.turnCount > turn, "giliran berikut"); o.first = [T.B.activeUnit.id, T.B.activeUnit.side];
      const shots = stop(), back = shots.findIndex((f, i) => i && f.screen === "screen-battle" && shots[i - 1].screen === "screen-story");
      if (back > 0) { o.backDark = shots[back].dark; o.bannerEarly = shots.slice(back).filter((f) => f.up).map((f) => f.banner).find(Boolean); }
      o.film = shots.filter((f) => f.up).map((f) => f.t); o.fades = o.film.reduce((n, t, i) => n + (i === 0 || t - o.film[i - 1] > 150 ? 1 : 0), 0);
      delete o.film; Tempur.stop(); Cerita.stop(); return o;
    };
    out.scene = await run(true); out.repeat = await run(false);
    return out;
  });
  for (const [k, name] of [["scene", "Dengan adegan"], ["repeat", "Tanpa adegan (ulang)"]]) {
    const o = r[k], wait = o.gateAt - o.pauseAt, foes = (l) => l.filter((x) => x[1] === "ENEMY"), rest = (l) => l.slice();
    X.check(name + ": semua sudah kembali, jeda ±0,6 dtk sebelum masuk", o.home && wait >= 450 && wait < 2200, [wait, o.home]);
    X.check(name + ": giliran pertama milik party, token party lain dan musuh tetap urut", o.before[0][1] === "ENEMY" && o.after[0][1] === "ALLY" && o.first[1] === "ALLY" && o.first[0] === o.after[0][0] && J(rest(o.before).filter((x) => x[0] !== o.after[0][0])) === J(o.after.slice(1)) && foes(o.after).length === foes(o.before).length, [o.before, o.after, o.first]);
    X.check(name + ": keterangan fase tampil sesudahnya", /BABAK 2/.test(o.banner || "") && !o.up && !o.bannerEarly, [o.banner, o.up, o.bannerEarly]);
  }
  X.check("Adegan dimulai dan ditutup di balik layar hitam (2 pudar); ulang tanpa pudar", r.scene.sceneDark > 0.99 && r.scene.backDark > 0.99 && r.scene.fades === 2 && r.scene.info.played && r.repeat.fades === 0 && !r.repeat.info.played, [r.scene.sceneDark, r.scene.backDark, r.scene.fades, r.repeat.fades]);
}]);

// Pemicunya damage berkala di awal giliran bos: gilirannya ditunda, party dulu, dan damage itu tidak dihitung dua kali.
S.push(["fase_berkala", QUIET, "", async (X) => {
  const r = await X.ev(async () => {
    const P = __u, T = P.T, out = {}; P.fresh(true); UI.switchScreen("ROAMING"); Roaming.pause();
    P.fight({ onPhaseGate: (n, resume) => { out.gate = n; out.tokens = T.B.ctbTokens.map((t) => [t.unit.side, t.av]); resume(); } }); T.manual(true);
    const boss = T.B.enemies[0]; boss.hp = Math.floor(boss.maxHp * 0.5) + 2;
    boss.ailments.push({ type: "POISON", turns: 5 });
    T.B.ctbTokens.forEach((t) => { t.av = t.unit.side === "ENEMY" ? 0 : 40; });
    const n = T.B.turnCount; T.nextTurn(); out.active = T.B.phase; out.hp = [boss.hp, Math.floor(boss.maxHp * 0.5)]; const hp = boss.hp;
    T.nextTurn(); out.first = T.B.activeUnit.side; out.count = T.B.turnCount - n;
    T.B.ctbTokens.forEach((t) => { if (t.unit.side === "ENEMY") t.av = 0; else t.av = 40; }); T.nextTurn(); out.second = T.B.activeUnit.side; out.noTick = boss.hp === hp;
    Tempur.stop(); return out;
  });
  X.check("Gerbang dari damage berkala: party tetap bertindak dulu", r.gate === 1 && r.first === "ALLY" && r.count === 1, r);
  X.check("Giliran bos yang ditunda tidak menghitung damage berkala dua kali", r.second === "ENEMY" && r.noTick, r);
}]);

// ---- Bagian 2 dan 3: akhir Labirin L10, tangga, musik ----
S.push(["tangga", QUIET, "", async (X) => {
  const r = await X.ev(async () => {
    const P = __u, out = {}, F = () => Sistem.state.flags, id = "obj_stairs_10"; P.fresh(true);
    ["shiori", "toma", "nata", "kensei"].forEach((c) => Sistem.recruitCompanion(c));
    ["z1_f10_makoto_fall", "z1_f10_interlude_chronicle"].forEach((k) => delete F()["SEEN_" + k]);
    Sistem.state.world.clearedDungeons = [].concat(Sistem.state.world.clearedDungeons || [], "boss_l10");
    const mark = () => Roaming.getMapInfo().objects.find((o) => o.id === id);
    await P.map("labyrinth_l10", { col: 32, row: 3, dir: "UP" }); out.markBefore = mark().story;
    Sistem.state.quests.completed = [].concat(Sistem.state.quests.completed || [], "mq_z1_labyrinth_l10");
    // L10D: adegan sesudah bos sampai tamat
    const tracks = []; const seq = []; let info = null;
    const real = Cerita.checkQuestTriggers; Cerita.checkQuestTriggers = (d) => real.call(Cerita, (i) => { info = info || i; d(i); });
    Roaming._test.returnControl(); // jalur sesudah laga bos
    for (let i = 0; i < 1500 && !info; i++) { const t = AudioFX.getCurrentTrack(); if (t !== seq[seq.length - 1]) seq.push(t); const b = P.$("#story-text").textContent; if (/^Hei!/.test(b) && !out.hei) out.hei = t; P.next(); if (i % 5 === 4) await P.sleep(0); }
    await P.free(); Cerita.checkQuestTriggers = real; out.seq = seq; out.solo = { ids: info.sceneIds, map: Roaming.getMapInfo().mapId, playing: Cerita.isPlaying(), screen: P.screen(), inter: Boolean(F().SEEN_z1_f10_interlude_chronicle), track: AudioFX.getCurrentTrack(), bgm: AeternaMaps.labyrinth_l10.bgm };
    out.mark = mark().story; out.reach = Roaming.getPosition();
    return out;
  });
  X.check("Sesudah L10D: tetap di ruang bos dengan kendali, Interlude tidak ikut terputar", J(r.solo.ids) === '["z1_f10_makoto_fall"]' && r.solo.map === "labyrinth_l10" && !r.solo.playing && r.solo.screen === "screen-roaming" && !r.solo.inter, r.solo);
  X.check("Musik: sorrow lalu tension, kemudian musik peta lagi", r.seq.indexOf("sorrow") !== -1 && r.seq.indexOf("tension", r.seq.indexOf("sorrow")) > r.seq.indexOf("sorrow") && r.solo.track === r.solo.bgm, [r.seq, r.solo]);
  X.check("Tangga ber-\"!\" sesudah adegan Makoto, sebelumnya tidak", !r.markBefore && r.mark === true, [r.markBefore, r.mark]);

  // Ketuk tombol aksi sungguhan di depan tangga.
  const press = () => X.ev(async () => { const P = __u, b = P.$("#btn-roam-act"); await P.wait(() => !b.disabled && b.offsetParent, "tombol aksi"); b.click(); await P.wait(() => P.$("#panel-confirm") && !P.$("#modal-root").hidden || P.$(".toast"), "tanggapan tangga"); });
  await X.ev(() => __u.wait(() => !document.querySelector(".toast"), "pemberitahuan hilang", 20000));
  await press();
  const ask = await X.ev(() => ({ text: __u.$("#panel-confirm p").textContent, btn: [...document.querySelectorAll("#panel-confirm button")].map((b) => b.textContent.trim()), playing: Cerita.isPlaying() }));
  X.check("Tangga: konfirmasi sesuai kartu, adegan belum mulai", ask.text === "Kamu akan masuk ke adegan cerita panjang penutup zona, mau mulai sekarang?" && J(ask.btn) === '["Nanti","Mulai"]' && !ask.playing, ask);
  await X.shot("tangga_konfirmasi");
  const no = await X.ev(async () => {
    const P = __u, F = Sistem.state.flags, day = Sistem.state.world.day; [...document.querySelectorAll("#panel-confirm button")].find((b) => /Nanti/.test(b.textContent)).click(); await P.free(); await P.sleep(100);
    return { seen: Boolean(F.SEEN_z1_f10_interlude_chronicle), playing: Cerita.isPlaying(), toast: [...document.querySelectorAll(".toast")].map((t) => t.textContent), mark: Roaming.getMapInfo().objects.find((o) => o.id === "obj_stairs_10").story, day: Sistem.state.world.day - day, map: Roaming.getMapInfo().mapId };
  });
  X.check("Nanti: SEEN tidak tercatat, fungsi tangga tidak jalan, \"!\" tetap, kendali kembali", !no.seen && !no.playing && !no.toast.some((t) => /tertutup rapat/.test(t)) && no.mark === true && no.day === 0 && no.map === "labyrinth_l10", no);
  const decl = await X.ev(() => new Promise((ok) => { Cerita.trigger({ type: "OBJECT_USED", objectId: "obj_stairs_10", floor: 10, mapType: "LABYRINTH" }, ok); UI.closeModal(); }));
  X.check("Hasil \"Nanti\" (juga lembar ditutup) = { played: false, declined: true }", decl.played === false && decl.declined === true && decl.seen === false, decl);
  await press();
  const yes = await X.ev(async () => {
    const P = __u, day = Sistem.state.world.day; [...document.querySelectorAll("#panel-confirm button")].find((b) => /Mulai/.test(b.textContent)).click(); const started = Cerita.isPlaying();
    await P.until(); await P.free(); await P.sleep(100);
    return { started, seen: Boolean(Sistem.state.flags.SEEN_z1_f10_interlude_chronicle), day: Sistem.state.world.day - day, toast: [...document.querySelectorAll(".toast")].map((t) => t.textContent), map: Roaming.getMapInfo().mapId, mark: Roaming.getMapInfo().objects.find((o) => o.id === "obj_stairs_10").story, zone2: Boolean(Sistem.state.flags.ZONE2_OPEN) };
  });
  X.check("Mulai: Interlude diputar sampai tamat, +4 hari, SEEN tercatat, tanpa fungsi tangga, \"!\" hilang", yes.started && yes.seen && yes.day === 4 && !yes.toast.some((t) => /tertutup rapat/.test(t)) && yes.map === "labyrinth_l10" && !yes.mark && !yes.zone2, yes);
  const after = await X.ev(async () => {
    const P = __u, real = Cerita.trigger, sent = []; Cerita.trigger = (e, d) => { sent.push(e.type + ":" + e.objectId); real.call(Cerita, e, d); };
    P.$("#btn-roam-act").click(); await P.wait(() => [...document.querySelectorAll(".toast")].some((t) => /tertutup rapat/.test(t.textContent)), "lockedText"); Cerita.trigger = real; await P.free();
    return { sent, toast: [...document.querySelectorAll(".toast")].map((t) => t.textContent), sheet: !P.$("#modal-root").hidden };
  });
  X.check("Sesudahnya: OBJECT_USED tetap terkirim walau terkunci, lockedText sesuai kartu", J(after.sent) === '["OBJECT_USED:obj_stairs_10"]' && after.toast.indexOf("Tangga menuju lantai berikutnya tertutup rapat. Zona 2 belum terbuka.") !== -1 && !after.sheet, after);
}]);

S.push(["musik", QUIET, "", async (X) => {
  const r = await X.ev(async () => {
    const P = __u, A = AeternaStory.arc2, out = {}; P.fresh(true);
    const f = A.z1_f10_makoto_fall, h = A.z1_f10_hollow_birth, i = f.findIndex((c) => /menyentuh angka nol/.test(c.text || ""));
    out.after = f[i + 1]; out.rest = f.slice(i + 2).concat(h).filter((c) => c.type === "bgm").map((c) => c.track);
    const t = h.findIndex((c) => c.type === "bgm"); out.hei = [h[t].track, h[t + 1].type + ":" + h[t + 1].id, /Hei!/.test(h[t + 2].text), h[t + 2].speaker];
    document.body.click(); AudioFX.playBGM("explore"); await P.sleep(400); AudioFX.playBGM("sorrow"); await P.sleep(1500); out.track = AudioFX.getCurrentTrack(); AudioFX.playBGM("explore"); await P.sleep(300); out.back = AudioFX.getCurrentTrack();
    return out;
  });
  X.check("sorrow tepat sesudah bilah HP Makoto menyentuh nol, tidak ditimpa sampai \"Hei!\"", J(r.after) === '{"type":"bgm","track":"sorrow"}' && J(r.rest) === '["tension"]', r);
  X.check("tension tepat sebelum langkah dan \"Hei!\" Masaru", J(r.hei) === '["tension","sfx:step",true,"Masaru"]', r.hei);
  X.check("sorrow tanpa berkas: diam, tanpa galat, lagu berikutnya tetap jalan", r.track === "sorrow" && r.back === "explore" && !X.lost().length, [r, X.lost()]);
}]);

// ---- K10 ----
S.push(["tidur", QUIET, "", async (X) => {
  // Putar adegan sampai sesudah tidur, tutup aplikasi, lanjutkan dari save, lalu putar sampai tamat.
  for (const [scene, name, ev, gain] of [["z1_f6_inn_night", "Penginapan L6", { type: "TALK_NPC", npcId: "npc_innkeeper_f6", floor: 6 }, 1], ["z1_f9_crisis_report", "Rapat besar L9", { type: "TALK_NPC", npcId: "kensei", floor: 9 }, 1],
    ["z1_f9_briefing_gate", "Rapat besar L9 dari gerbang (boleh diulang)", { type: "TALK_NPC", npcId: "kensei", floor: 9 }, 1], ["z1_f10_interlude_chronicle", "Interlude", { type: "OBJECT_USED", objectId: "obj_stairs_10", floor: 10 }, 4]]) {
    await X.ev(async ([scene, ev]) => {
      const P = __u, F = (P.fresh(true), Sistem.state.flags), t = AeternaStory.triggers.find((x) => x.sceneId === scene);
      ["shiori", "toma", "nata", "kensei"].forEach((c) => Sistem.recruitCompanion(c)); delete F["SEEN_" + scene]; if (t.reqFlag) F[t.reqFlag] = true;
      Sistem.state.world.day = 7; Sistem.save();
    }, [scene, ev]);
    const play = (stopAtSleep) => X.ev(async ([ev, stop]) => {
      const P = __u, day = Sistem.state.world.day; let info = null; Cerita.trigger(ev, (i) => { info = i; }); if (P.$("#panel-confirm") && !P.$("#modal-root").hidden) [...document.querySelectorAll("#panel-confirm button")].pop().click();
      for (let i = 0; i < 1500 && !info; i++) { if (stop && Sistem.state.world.day !== day) return { slept: Sistem.state.world.day }; const c = [...document.querySelectorAll("#story-choices button")].filter((b) => !b.disabled); (c.length ? c[(window.__pick = (window.__pick || 0) + 1) % c.length] : P.$("#story-next")).click(); if (i % 10 === 9) await P.sleep(0); }
      return { day: Sistem.state.world.day, info };
    }, [ev, stopAtSleep]);
    const load = async () => { await X.reload(); await X.ev(() => { if (!Sistem.state) Sistem.load(); }); return X.ev(() => Sistem.state && Sistem.state.world.day); };
    const a = await play(true), d1 = await load(), b = await play(true), d2 = await X.ev(() => Sistem.state.world.day);
    X.check(name + ": ditutup sesudah tidur lalu diulang sampai tamat = hari bertambah sekali", a.slept === 7 + gain && d1 === 7 + gain && !b.slept && b.info && b.info.seen && d2 === 7 + gain, [a, d1, b, d2]);
  }
}]);

// ---- Bagian 4: potret ----
// [garis mata y, titik tengah antar mata x, dagu y] tiap _normal, diukur dengan mata pada lembar berkisi dari berkas yang sekarang
// (kurosawa: matanya tertutup tudung, garis mata ditaksir dari jarak mulut ke dagu). Puncak rambut dibaca dari piksel.
const EYE = { x: 247, y: 185 }, HEAD = 220;
const MEASURED = {
  asahi: [187, 247, 264], bento: [186, 246, 268], goro: [185, 248, 268], jinpei: [184, 246, 278], kagerou: [186, 248, 272], kariya: [186, 248, 279], kensei: [186, 248, 282],
  kurosawa: [185, 247, 272], makoto: [185, 248, 268], masaru: [185, 248, 273], nata: [185, 247, 269], nozomi: [186, 247, 272], raiden: [185, 248, 265], reina: [185, 247, 269],
  shiori: [185, 247, 267], sora: [187, 247, 270], takumi: [186, 248, 287], toma: [185, 249, 268], yomi: [184, 245, 274]
};
S.push(["potret", QUIET, "", async (X) => {
  const r = await X.ev(async ([names, eye]) => {
    const load = async (n) => { const im = new Image(); im.src = "assets/portraits/" + n + ".webp"; await im.decode(); const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height); };
    const out = {}, gray = {};
    for (const n of names) {
      const d = await load(n), W = d.width, H = d.height, a = (x, y) => d.data[(y * W + x) * 4 + 3], g = gray[n] = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) { const p = i * 4, k = d.data[p + 3] / 255; g[i] = (d.data[p] * 0.3 + d.data[p + 1] * 0.59 + d.data[p + 2] * 0.11) * k + 110 * (1 - k); }
      let top = -1, bottom = -1; for (let y = 0; y < H; y++) { let s = 0; for (let x = 0; x < W; x++) if (a(x, y) > 40) s++; if (s) { if (top < 0) top = y; bottom = y; } }
      // Tepi tegak keras: kolom dengan banyak piksel padat yang tetangga luarnya kosong, di garis lurus.
      let hard = 0; for (let x = 0; x < W; x++) { let l = 0, q = 0; for (let y = 60; y < H; y++) { if (a(x, y) > 90 && (x === 0 || a(x - 1, y) < 20)) l++; if (a(x, y) > 90 && (x === W - 1 || a(x + 1, y) < 20)) q++; } hard = Math.max(hard, l, q); }
      out[n] = { size: [W, H], top, gap: H - 1 - bottom, hard };
    }
    // Ekspresi terhadap _normal: skala dan geser terbaik (korelasi kecerahan di daerah kepala), dicari kasar lalu halus.
    const W = 512, fit = (base, img) => {
      const pts = []; for (let y = 44; y < 300; y += 5) for (let x = 120; x < 380; x += 5) pts.push([x, y]);
      const px = (g, x, y) => { const i = x | 0, j = y | 0; if (i < 0 || j < 0 || i > 510 || j > 510) return 110; const u = x - i, v = y - j, k = j * W + i; return (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + W] * (1 - u) + g[k + W + 1] * u) * v; };
      const ref = pts.map(([x, y]) => px(base, x, y)), mr = ref.reduce((s, v) => s + v, 0) / ref.length;
      const score = (s, dx, dy) => { let m = 0, v = 0, c = 0; const q = new Float32Array(pts.length); for (let i = 0; i < pts.length; i++) { q[i] = px(img, eye.x + dx + (pts[i][0] - eye.x) * s, eye.y + dy + (pts[i][1] - eye.y) * s); m += q[i]; } m /= pts.length; let vr = 0; for (let i = 0; i < pts.length; i++) { c += (q[i] - m) * (ref[i] - mr); v += (q[i] - m) ** 2; vr += (ref[i] - mr) ** 2; } return c / Math.sqrt(v * vr); };
      let b = [-1, 1, 0, 0];
      const scan = (s0, x0, y0, ds, dp, n, m) => { for (let i = -n; i <= n; i++) for (let j = -m; j <= m; j++) for (let k = -m; k <= m; k++) { const s = s0 + i * ds, x = x0 + j * dp, y = y0 + k * dp, c = score(s, x, y); if (c > b[0]) b = [c, s, x, y]; } };
      scan(1, 0, 0, 0.015, 2, 3, 5); scan(b[1], b[2], b[3], 0.005, 1, 2, 2); scan(b[1], b[2], b[3], 0.0025, 0.5, 1, 1);
      return b.map((v) => Math.round(v * 1e4) / 1e4);
    };
    const fits = {}; for (const n of names) { const c = n.split("_")[0]; if (!/_normal$/.test(n)) { fits[n] = fit(gray[c + "_normal"], gray[n]); await new Promise((ok) => setTimeout(ok, 0)); } }
    // Uji alat ukurnya sendiri: potret yang sengaja digeser 6 px dan diperbesar 3% harus terbaca begitu.
    const src = gray.toma_normal, bent = new Float32Array(W * W).fill(110); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const u = Math.round(eye.x + (x - eye.x - 6) / 1.03), v = Math.round(eye.y + (y - eye.y + 4) / 1.03); if (u >= 0 && v >= 0 && u < W && v < W) bent[y * W + x] = src[v * W + u]; }
    return { out, fits, tool: fit(src, bent), frames: AeternaData.PORTRAIT_FRAMES };
  }, [PORTRAITS, EYE]);
  const all = Object.entries(r.out), of = (n) => MEASURED[n.split("_")[0]];
  X.check(PORTRAITS.length + " potret, kanvas 512x512", all.length === 65 && all.every(([, o]) => J(o.size) === "[512,512]"));
  X.check("Alat ukur membaca geser (6,-4) px dan skala 1,03", Math.abs(r.tool[1] - 1.03) < 0.005 && Math.abs(r.tool[2] - 6) < 1 && Math.abs(r.tool[3] + 4) < 1, r.tool);
  const off = Object.entries(r.fits).filter(([, f]) => Math.hypot(f[2], f[3]) > 4 || Math.abs(f[1] - 1) > 0.015 || f[0] < 0.75), worst = Object.values(r.fits).reduce((w, f) => [Math.max(w[0], Math.hypot(f[2], f[3])), Math.max(w[1], Math.abs(f[1] - 1)), Math.min(w[2], f[0])], [0, 0, 1]);
  X.check("WAJIB: " + Object.keys(r.fits).length + " ekspresi terhadap _normal, posisi <= 4 px dan skala <= 1,5% (terjauh " + worst[0].toFixed(1) + " px, " + (worst[1] * 100).toFixed(2) + "%)", !off.length, off);
  const normals = all.filter(([n]) => /_normal$/.test(n)), bad = normals.filter(([n, o]) => { const m = of(n); return Math.abs(m[0] - EYE.y) > 6 || Math.abs(m[1] - EYE.x) > 6 || Math.abs(m[2] - o.top - HEAD) > 8; });
  X.check("Tiap _normal: garis mata 185±6, tengah mata 247±6, tinggi kepala 220±8", !bad.length, bad.map(([n, o]) => [n, o.top, of(n)]));
  X.check("Bagian bawah kosong maks 60 px (terbesar " + Math.max(...all.map(([, o]) => o.gap)) + ")", all.every(([, o]) => o.gap <= 60), all.filter(([, o]) => o.gap > 60));
  X.check("Tanpa garis tegak keras di tepi kiri/kanan", all.every(([, o]) => o.hard < 40), all.filter(([, o]) => o.hard >= 40).map(([n, o]) => [n, o.hard]));
  const fr = Object.entries(r.frames).filter(([id, f]) => { const o = r.out[id + "_normal"]; return f.top < o.top - 2 || f.top > o.top + 16 || Math.abs(f.x - EYE.x) > 20 || f.y < 150 || f.y > 180; });
  X.check("PORTRAIT_FRAMES cocok dengan berkas baru", !fr.length, fr);
  const list = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/daftar.json"), "utf8"));
  X.check("assets/daftar.json sesuai isi folder", J(list.files) === J(daftar.build()));
}]);

// ---- Jalankan ----
async function run(browser, base, name, set, query, fn) {
  const out = [], errors = [], lost = [];
  const check = (what, ok, info) => out.push({ what, ok: Boolean(ok), info: ok ? undefined : info });
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, isMobile: true, serviceWorkers: "block" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/AudioContext/.test(m.text())) errors.push(m.text()); });
  page.on("response", (q) => { if (q.status() === 404) lost.push(new URL(q.url()).pathname); });
  const open = async () => {
    await page.goto(base + query);
    await page.waitForFunction(() => window.Sistem && window.Tempur && window.Roaming && window.Cerita && window.UI);
    await page.evaluate(helpers);
  };
  const X = { page, check, base, lost: () => lost, reload: open, ev: (f, a) => page.evaluate(f, a),
    shot: async (n) => { if (SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: path.join(SHOTS, n + ".png") }); } } };
  try {
    await page.addInitScript(([k, s]) => { if (!sessionStorage.getItem("uji")) { sessionStorage.setItem("uji", "1"); localStorage.clear(); localStorage.setItem(k, JSON.stringify(s)); } }, [KEY, set]);
    await open();
    await fn(X);
  } catch (e) { check("Skenario selesai", false, e.message); if (SHOTS) await X.shot("galat_" + name).catch(() => {}); }
  check("Tanpa galat konsol, tanpa berkas hilang", !errors.length && !lost.length, [errors.slice(0, 5), lost.slice(0, 5)]);
  await ctx.close();
  return { name, out };
}

// Lembar banding semua potret, garis mata oranye. Sebelum = POTRET_LAMA.
async function sheet(browser, base) {
  const page = await browser.newPage({ viewport: { width: 1320, height: 800 }, deviceScaleFactor: 2 }), chars = [...new Set(PORTRAITS.map((n) => n.split("_")[0]))];
  const row = (dir, c) => PORTRAITS.filter((n) => n.split("_")[0] === c).sort((a, b) => /_normal/.test(b) - /_normal/.test(a)).map((n) => `<figure><img src="${dir}/${n}.webp"><figcaption>${n.replace("_", " · ")}</figcaption></figure>`).join("");
  await page.goto(base);
  await page.setContent(`<base href="${base}"><style>body{margin:0;background:#07182c;color:#cfe3f5;font:13px sans-serif;padding:14px}h2{color:#7fd0f5;margin:12px 0 6px;font-size:18px}section{display:grid;grid-template-columns:repeat(10,1fr);gap:6px}figure{margin:0;background:#12304c;position:relative}img{width:100%;display:block}figure:after{content:"";position:absolute;left:0;right:0;top:calc((100% - 22px)*${185 / 512});border-top:1px solid #f5a94d}figcaption{height:22px;line-height:22px;padding-left:4px;background:#0c2440;white-space:nowrap;overflow:hidden;font-size:11px}</style>
    ${OLD ? `<h2>Sebelum</h2><section>${chars.map((c) => row("lama", c)).join("")}</section>` : ""}<h2>${OLD ? "Sesudah" : "Potret"}: garis mata sejajar, ukuran kepala sama</h2><section>${chars.map((c) => row("assets/portraits", c)).join("")}</section>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.screenshot({ path: path.join(SHOTS, "potret_banding.png"), fullPage: true });
  await page.close();
}

(async () => {
  const srv = await startServer(), base = "http://127.0.0.1:" + srv.address().port + "/index.html";
  const browser = await chromium.launch();
  const jobs = S.filter((s) => !ONLY || s[0] === ONLY), done = [];
  await Promise.all(Array.from({ length: LANES }, async () => { while (jobs.length) { const [n, s, q, f] = jobs.shift(); done.push(await run(browser, base, n, s, q, f)); } }));
  if (SHOTS && (!ONLY || ONLY === "potret")) await sheet(browser, base);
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
