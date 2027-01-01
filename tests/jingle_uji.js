/* Uji otomatis jingle menang, kalah, dan quest selesai (D119).
 * A. AudioFX asli dengan Audio, AudioContext, fetch, dan jam tiruan: siapa berbunyi kapan, dan BGM di sekitarnya.
 * B. Game asli di peramban: kapan Tempur, Roaming, UI, dan Cerita memanggil jingle.
 * C. Berkas victory.ogg disajikan (salinan bell_toll.ogg): langsung terpakai tanpa ubah kode.
 * Jalankan dari akar repo:  node tests/jingle_uji.js   (Playwright + Chromium)
 */
"use strict";
const fs = require("fs");
const http = require("http");
const path = require("path");
const vm = require("vm");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const SRC = fs.readFileSync(path.join(ROOT, "js/audio.js"), "utf8");
const J = JSON.stringify;
const results = [];
function check(name, cond, info) {
  results.push(!!cond);
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}
const near = (a, b, tol) => Math.abs(a - b) <= (tol || 40);

// ------------------------------------------------------------------ A. dunia tiruan
// sfx[id]: lama berkas (detik) | "putus" (tanpa jaringan) | "lambat" (menunggu W.arrive(id)) | tidak ada = 404
const TONE_ID = { 523.25: "victory", 392: "defeat", 830.61: "quest_done", 554.37: "levelup" };
function world(sfx) {
  let now = 0, ids = 0;
  const timers = new Map(), on = {}, docOn = {}, els = [], sounds = [], late = {};
  const W = { sfx: sfx || {}, els, sounds, fetched: [], prefs: null };
  const listen = (map) => ({
    addEventListener: (t, f) => { (map[t] = map[t] || []).push(f); },
    removeEventListener: (t, f) => { map[t] = (map[t] || []).filter((x) => x !== f); }
  });
  const fire = (map, t) => (map[t] || []).slice().forEach((f) => f({ type: t }));
  class Audio {
    constructor() { this.paused = true; this.error = null; this.currentTime = 0; this.volume = 1; this.sounding = false; this.on = {}; Object.assign(this, listen(this.on)); els.push(this); }
    get track() { return /bgm\/(\w+)\.mp3/.exec(this.src)[1]; }
    play() { this.paused = false; return Promise.resolve().then(() => { if (!this.paused) { this.sounding = true; this.at = now; fire(this.on, "playing"); } }); }
    pause() { this.paused = true; this.sounding = false; }
  }
  class Node {
    constructor(kind) {
      this.kind = kind; this.cutAt = Infinity;
      const param = (cut) => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {},
        setTargetAtTime: (v, t) => { if (cut) this.cutAt = v === 0 ? t * 1000 : Infinity; } });
      this.gain = param(true); this.Q = param(); this.frequency = Object.assign(param(), { setValueAtTime: (f) => { this.freq = f; } });
    }
    connect(to) { this.to = to; }
    disconnect() {}
    start(t) { this.from = Math.max(now, (t || 0) * 1000); this.end = this.buffer ? this.from + this.buffer.duration * 1000 : Infinity; sounds.push(this); }
    stop(t) { this.end = Math.min(this.end, t === undefined ? now : t * 1000); }
    // Saluran: simpul gain paling luar sebelum sfxGain.
    get voice() { let n = this, v = this; while (n.to && n.to.to) { v = n; n = n.to; } return v; }
  }
  class AudioContext {
    constructor() { this.state = "running"; }
    get currentTime() { return now / 1000; }
    createGain() { return new Node("gain"); }
    createOscillator() { return new Node("osc"); }
    createBiquadFilter() { return new Node("filter"); }
    createBufferSource() { return new Node("file"); }
    decodeAudioData(b) { return Promise.resolve(b); }
    resume() { return Promise.resolve(); }
  }
  const answer = (id) => {
    const v = W.sfx[id];
    return typeof v === "number" ? { ok: true, status: 200, arrayBuffer: () => Promise.resolve({ id, duration: v }) } : { ok: false, status: 404, statusText: "" };
  };
  const fetch = (url) => {
    const id = /sfx\/(\w+)\.ogg/.exec(url)[1];
    W.fetched.push(id);
    if (W.sfx[id] === "putus") return Promise.resolve({ ok: false, status: 404, statusText: "Offline Asset Missing" });
    if (W.sfx[id] === "lambat") return new Promise((ok) => { late[id] = ok; });
    return Promise.resolve(answer(id));
  };
  W.arrive = (id, dur) => { W.sfx[id] = dur; late[id](answer(id)); return W.flush(); };
  const document = Object.assign({ hidden: false }, listen(docOn));
  const win = Object.assign({ Audio, AudioContext, document, fetch, localStorage: { getItem: () => null, setItem() {} },
    setTimeout: (f, ms) => { timers.set(++ids, { f, at: now + ms }); return ids; }, clearTimeout: (i) => timers.delete(i),
    setInterval: (f, ms) => { timers.set(++ids, { f, at: now + ms, every: ms }); return ids; }, clearInterval: (i) => timers.delete(i) }, listen(on));
  vm.runInNewContext(SRC, { window: win, Set, Map, Math, JSON, Promise, Number, Object, Boolean, Error, Date: { now: () => now } });
  W.fx = win.AudioFX;
  W.flush = async () => { for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r)); };
  W.pass = async (ms) => {
    const end = now + ms;
    for (;;) {
      await W.flush();
      const next = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      const [i, t] = next; now = t.at; if (t.every) t.at += t.every; else timers.delete(i); t.f();
    }
    now = end; await W.flush();
  };
  W.tap = () => { fire(on, "pointerdown"); return W.flush(); };
  W.online = () => { fire(on, "online"); return W.flush(); };
  // BGM yang berbunyi sekarang: [lagu, volume dibanding volume biasa], null = hening.
  W.bgm = () => { const e = els.filter((x) => x.sounding); return e.length > 1 ? "BERTUMPUK" : e.length ? [e[0].track, Math.round(e[0].volume / 0.45 * 100) / 100] : null; };
  // Bunyi jingle/levelup per saluran, urut mulai: { id, kind, from, to }.
  W.log = () => {
    const by = new Map();
    sounds.forEach((n) => { const v = n.voice; if (!by.has(v)) by.set(v, []); by.get(v).push(n); });
    return [...by].map(([v, list]) => {
      const file = list.find((n) => n.buffer), tone = list.map((n) => TONE_ID[n.freq]).find(Boolean);
      return { id: file ? file.buffer.id : tone, kind: file ? "file" : "tone", from: Math.round(Math.min(...list.map((n) => n.from))),
        to: Math.round(Math.max(...list.map((n) => Math.min(n.end, v.cutAt)))) };
    }).filter((s) => s.id).sort((a, b) => a.from - b.from);
  };
  W.names = () => W.log().map((s) => s.id).join(" ");
  W.stacked = () => W.log().some((s, i, l) => i && s.from < l[i - 1].to - 1);
  W.now = () => now;
  return W;
}
const FILES = { victory: 3, defeat: 4, quest_done: 2, levelup: 2 };
async function ready(files, track) {
  const w = world(Object.assign({}, files)); await w.tap();
  if (track) { w.fx.playBGM(track); await w.pass(1000); }
  w.t0 = w.now();
  return w;
}
// levelup pertama selalu sintetis (SFX biasa); muat dulu agar memakai lama berkas.
async function warm(w) { w.fx.playSFX("levelup"); await w.pass(5000); w.sounds.length = 0; w.t0 = w.now(); }

async function partA() {
  let w, l;
  console.log("A1. victory dan defeat menahan BGM (aturan 1, 2)");
  for (const id of ["victory", "defeat"]) {
    const sec = FILES[id];
    w = await ready(FILES, "battle"); w.fx.playJingle(id);
    await w.pass(100); const mid = w.bgm(); await w.pass(150); const out = w.bgm();
    check(id + ": BGM laga berhenti memudar sekitar 0,2 detik", mid && mid[1] > 0 && mid[1] < 1 && out === null, [mid, out]);
    w.fx.playBGM("explore"); await w.pass(300); w.fx.playBGM("none"); w.fx.playBGM("town"); await w.pass(sec * 1000 - 600);
    const held = [w.bgm(), w.els.length];
    await w.pass(100); const up = w.bgm(); await w.pass(200); const up2 = w.bgm(); await w.pass(300);
    check(id + ": playBGM dicatat, yang terakhir menang, main saat jingle habis dengan naik perlahan", held[0] === null && held[1] === 1 && up && up[0] === "town" && up[1] < 0.3 && up2[1] > up[1] && up2[1] < 1 && J(w.bgm()) === '["town",1]' && w.els.length === 2, [held, up, up2, w.bgm()]);
    l = w.log(); check(id + ": berkas diputar sekali, tanpa nada cadangan", l.length === 1 && l[0].kind === "file" && near(l[0].to - l[0].from, sec * 1000), l);
  }
  w = await ready(FILES, "battle"); w.fx.playJingle("victory"); w.fx.playBGM("town"); w.fx.playBGM("none"); await w.pass(8000);
  check("\"none\" sebagai permintaan terakhir: tetap hening", w.bgm() === null && w.els.length === 1, w.bgm());
  w = await ready(FILES, "battle"); w.fx.playJingle("defeat"); w.fx.playBGM("town"); w.fx.stopBGM(); await w.pass(2000);
  l = w.log(); const ring = l[0].to; await w.pass(6000);
  check("stopBGM (run Ironman berakhir) dicatat juga: jingle kalah tidak terpotong, lalu hening", near(ring - w.t0, 4000) && w.bgm() === null, [l, w.bgm()]);
  w = await ready({ victory: 30 }, "battle"); w.fx.playJingle("victory"); w.fx.playBGM("town"); await w.pass(5900); const b59 = w.bgm(); await w.pass(300); const b62 = w.bgm();
  check("Berkas terlalu panjang: BGM tidak tertahan lebih dari 6 detik dan jingle berhenti", b59 === null && b62 && b62[0] === "town" && w.log()[0].to <= w.t0 + 6100, [b59, b62, w.log()]);

  console.log("A2. Laga baru dan layar pilihan (aturan 3, 4)");
  w = await ready(FILES, "battle"); w.fx.playJingle("defeat"); await w.pass(1000); w.fx.playBGM("battle"); w.fx.stopJingle(); await w.pass(20);
  l = w.log(); check("Laga baru saat jingle berbunyi: jingle berhenti, BGM tempur langsung main penuh", J(w.bgm()) === '["battle",1]' && l[0].to <= w.t0 + 1100 && w.els.length === 2, [w.bgm(), l]);
  await w.pass(9000); check("  dan sesudahnya tidak ada yang berubah", J(w.bgm()) === '["battle",1]' && w.log().length === 1, w.bgm());
  w = await ready(FILES, "battle"); w.fx.playJingle("defeat"); await w.pass(15000); const quiet = w.bgm(); w.fx.playBGM("town"); await w.pass(50);
  check("Layar Ulangi/Mundur: hening sesudah defeat habis; Mundur sesudahnya: BGM tujuan langsung main", quiet === null && J(w.bgm()) === '["town",1]', [quiet, w.bgm()]);
  w = await ready(FILES, "battle"); w.fx.playJingle("defeat"); await w.pass(1500); w.fx.playBGM("town"); await w.pass(1000); const early = w.bgm(); await w.pass(3000);
  check("Mundur saat defeat masih berbunyi: BGM tujuan menunggu jingle habis", early === null && J(w.bgm()) === '["town",1]', [early, w.bgm()]);
  w = await ready(FILES, "battle"); w.fx.playJingle("victory"); w.fx.playBGM("town"); await w.pass(3100); w.fx.playBGM("battle"); w.fx.stopJingle(); await w.pass(20);
  check("Laga baru saat BGM masih naik perlahan: BGM tempur langsung penuh", J(w.bgm()) === '["battle",1]', w.bgm());

  console.log("A3. quest_done mengecilkan BGM");
  w = await ready(FILES, "town"); w.fx.playJingle("quest_done"); await w.pass(400); const duck = w.bgm(); await w.pass(1500); const duck2 = w.bgm(); await w.pass(800);
  check("BGM tetap jalan pada 30% selama quest_done, lalu kembali 100%", J(duck) === '["town",0.3]' && J(duck2) === '["town",0.3]' && J(w.bgm()) === '["town",1]' && w.els.length === 1, [duck, duck2, w.bgm()]);
  w = await ready(FILES, "town"); w.fx.playJingle("quest_done"); await w.pass(300); w.fx.playBGM("explore"); await w.pass(100); const sw = w.bgm(); await w.pass(3000);
  check("Lagu berganti selama quest_done: langsung berganti, juga 30%", J(sw) === '["explore",0.3]' && J(w.bgm()) === '["explore",1]', [sw, w.bgm()]);

  console.log("A4. Tidak bertumpuk; victory, levelup, quest_done (aturan 5)");
  w = await ready(FILES, "battle"); await warm(w);
  w.fx.playJingle("victory"); w.fx.playSFX("levelup"); w.fx.playSFX("levelup"); w.fx.playBGM("explore"); await w.pass(1200); w.fx.playJingle("quest_done"); await w.pass(9000);
  l = w.log(); check("Urutan benar, levelup cukup sekali", w.names() === "victory levelup quest_done" && !w.stacked() && l.every((s) => s.kind === "file") && J(w.bgm()) === '["explore",1]', l);
  w = await ready(FILES, "battle"); await warm(w);
  w.fx.playSFX("levelup"); w.fx.playJingle("victory"); w.fx.playJingle("quest_done"); await w.pass(9000);
  l = w.log().filter((s) => s.to - s.from > 50); check("levelup lebih dulu daripada tulisan menang: tetap victory, levelup, quest_done", l.map((s) => s.id).join(" ") === "victory levelup quest_done" && !w.stacked() && near(l[0].from, w.t0, 1), w.log());
  w = await ready(FILES, "battle"); await warm(w);
  w.fx.playSFX("levelup"); await w.pass(400); w.fx.playJingle("victory"); await w.pass(9000);
  check("levelup yang sudah berbunyi 0,4 detik dipotong dan diulang sesudah victory", w.names() === "levelup victory levelup" && !w.stacked(), w.log());
  w = await ready(FILES, "battle"); await warm(w);
  w.fx.playJingle("victory"); w.fx.playJingle("quest_done"); await w.pass(500); w.fx.playSFX("levelup"); await w.pass(9000);
  check("levelup yang datang sesudah quest_done antre tetap mendahuluinya", w.names() === "victory levelup quest_done" && !w.stacked(), w.log());
  w = await ready(FILES, "town"); await warm(w); w.fx.playSFX("levelup"); await w.pass(100);
  l = w.log(); check("Tanpa jingle: levelup SFX biasa, langsung, BGM tidak disentuh", l.length === 1 && l[0].from === w.t0 && J(w.bgm()) === '["town",1]', [l, w.bgm()]);
  w.fx.playJingle("quest_done"); await w.pass(6000);
  check("quest_done menunggu levelup yang masih berbunyi", w.names() === "levelup quest_done" && !w.stacked(), w.log());
  w = await ready(FILES, "battle"); w.fx.playJingle("victory"); const cancel = w.fx.playJingle("quest_done"); await w.pass(1000); const c1 = cancel(); await w.pass(9000);
  check("quest_done yang menunggu dibatalkan bila kotaknya ditutup", c1 === true && w.names() === "victory", [c1, w.log()]);
  w = await ready(FILES, "town"); const c2 = w.fx.playJingle("quest_done"); await w.pass(300); const r2 = c2(); await w.pass(5000); l = w.log();
  check("quest_done yang sudah berbunyi tidak dipotong saat kotaknya ditutup", r2 === false && l.length === 1 && near(l[0].to - l[0].from, 2000), [r2, l]);
  w = await ready(FILES, "town"); w.fx.playJingle("quest_done"); await w.pass(200); w.fx.playJingle("quest_done"); await w.pass(8000);
  check("Dua quest selesai beruntun: bergantian, BGM kembali 100%", w.names() === "quest_done quest_done" && !w.stacked() && J(w.bgm()) === '["town",1]', w.log());

  console.log("A5. Pemuatan dan nada cadangan (aturan 6, 7)");
  w = world(FILES); const before = w.fetched.length; await w.tap();
  check("Dimuat sesudah sentuhan pertama, tidak sebelumnya", before === 0 && ["victory", "defeat", "quest_done"].every((id) => w.fetched.includes(id)), w.fetched);
  w = await ready({}, "battle");
  const want = { victory: 1, defeat: -1, quest_done: 1 };
  for (const id of Object.keys(want)) {
    w.sounds.length = 0; w.fx.playBGM("battle"); w.fx.stopJingle(); await w.pass(50); w.fx.playJingle(id); w.fx.playBGM("town"); const n = w.sounds.length, t = w.now(); await w.pass(100);
    l = w.log(); const f = w.sounds.map((s) => s.freq);
    check(id + " tanpa berkas: nada " + (want[id] > 0 ? "naik" : "turun") + " paling lama 1 detik", n >= 3 && l.length === 1 && l[0].kind === "tone" && l[0].id === id && l[0].to - t <= 1000 && f.every((x, i) => !i || (x - f[i - 1]) * want[id] > 0), [l, f]);
    await w.pass(1600); check("  BGM kembali sesudahnya", J(w.bgm()) === '["town",1]', w.bgm());
  }
  check("Berkas 404 tidak diminta berulang", w.fetched.filter((x) => x === "victory").length === 1, w.fetched);
  w = await ready({ victory: "lambat" }, "battle"); w.fx.playJingle("victory"); await w.pass(300); await w.arrive("victory", 3); await w.pass(3000); const one = w.log(); w.fx.playJingle("victory"); await w.pass(100);
  check("Berkas belum termuat: nada cadangan saja, tidak pernah keduanya; berikutnya berkas", one.length === 1 && one[0].kind === "tone" && w.log().length === 2 && w.log()[1].kind === "file", w.log());
  w = await ready({ victory: "putus" }, "battle"); w.sfx.victory = 3; await w.online(); w.fx.playJingle("victory"); await w.pass(100);
  check("Tanpa jaringan saat dimuat: dicoba lagi begitu jaringan kembali", w.log().length === 1 && w.log()[0].kind === "file", w.log());

  console.log("A6. Volume dan bisu (aturan 8)");
  w = await ready(FILES, "battle"); w.fx.setMute(true); w.fx.playJingle("victory"); w.fx.playJingle("quest_done"); w.fx.playBGM("town"); const cur = w.fx.getCurrentTrack(); await w.pass(50);
  check("Bisu: tanpa jingle, BGM tidak ditahan", !w.log().length && cur === "town" && w.bgm()[0] === "town" && w.bgm()[1] === 0, [w.log(), cur, w.bgm()]);
  w.fx.setMute(false); await w.pass(50); check("  suara dinyalakan lagi: BGM terdengar penuh", J(w.bgm()) === '["town",1]', w.bgm());
  w = await ready(FILES, "battle"); w.fx.playJingle("victory"); w.fx.playBGM("town"); await w.pass(500); w.fx.toggleMute(); const cur2 = w.fx.getCurrentTrack(); await w.pass(100);
  check("Dibisukan di tengah jingle: jingle berhenti, BGM langsung dilepas", cur2 === "town" && w.log()[0].to <= w.t0 + 600, [cur2, w.log()]);
  w = await ready(FILES, "battle"); w.fx.setVolume(undefined, 0); w.fx.playJingle("victory"); w.fx.playBGM("town"); check("Volume SFX 0: BGM tidak ditahan", !w.log().length && w.fx.getCurrentTrack() === "town", w.log());
  w = await ready(FILES); w.fx.playJingle("victory"); const out = w.sounds[0].voice.to; w.fx.playSFX("ui_click"); const hit = w.sounds.find((s) => s.freq === 780);
  check("Jingle lewat saluran volume SFX", out && hit && out === hit.to.to, null);
  w.fx.playJingle("tidak_ada"); w.fx.playSFX("victory"); check("ID tidak dikenal diabaikan tanpa galat", true);
}

// ------------------------------------------------------------------ B & C. peramban
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg" };
function serve(extra) {
  return new Promise((ok) => { const srv = http.createServer((q, r) => {
    const p = decodeURIComponent(new URL(q.url, "http://x").pathname), f = path.join(ROOT, extra[p] || (p === "/" ? "index.html" : p));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory() || (!extra[p] && /sfx\/(victory|defeat|quest_done)\.ogg$/.test(p))) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
  }).listen(0, "127.0.0.1", () => ok(srv)); });
}

function helpers() {
  const T = Tempur._test, real = AudioFX;
  const wait = (f, what) => new Promise((ok, no) => { const t0 = Date.now(); const t = setInterval(() => { if (f()) { clearInterval(t); ok(); } else if (Date.now() - t0 > 12000) { clearInterval(t); no(new Error("lama: " + what)); } }, 15); });
  const H = window.__j = { T, wait, calls: [], fin: [], real, cancelled: 0, waiting: false };
  H.sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  // Pencatat panggilan. H.waiting = berpura-pura jingle masih menunggu (pembatal menjawab true).
  window.AudioFX = Object.assign({}, real, {
    playJingle: (id) => { H.calls.push("J:" + id); H.log = document.getElementById("battle-log").textContent; return () => { if (H.waiting) H.cancelled++; return H.waiting; }; },
    stopJingle: () => { H.calls.push("STOP"); }, playBGM: (t) => { H.calls.push("B:" + t); },
    playSFX: (id) => { if (id === "levelup") H.calls.push("S:levelup"); }
  });
  Cerita.trigger = (ev, done) => { setTimeout(() => done({ played: false }), 0); };
  Cerita.checkQuestTriggers = (done) => { setTimeout(() => done({ played: false }), 0); };
  H.fresh = (mode) => { Tempur.stop(); Sistem.newGame(mode || "STANDARD"); H.calls.length = H.fin.length = 0; };
  H.fight = (extra) => {
    H.calls.length = H.fin.length = 0;
    Tempur.start(Object.assign({ zone: 1, floor: 1, canFlee: true, enemies: [{ speciesId: "mon_z1_wolf", level: 1 }] }, extra || {}), (r, a) => H.fin.push([r && r.outcome, a]));
    T.manual(true); H.begin = H.calls.splice(0);
  };
  H.win = () => { for (let i = 0; i < 12 && T.B.active && T.B.phase !== "ENDED"; i++) { T.B.actionSeq++; T.killEnemies(); } };
  H.lose = () => { T.B.allies.slice().forEach((a) => { if (a.alive) T.damage(a, 9999999); }); if (T.B.active && T.B.phase !== "ENDED") T.nextTurn(); };
  H.J = () => H.calls.filter((c) => c[0] === "J").join();
  H.done = () => wait(() => H.fin.length, "onFinish");
  H.btn = (id) => document.querySelector("#battle-actions #" + id);
  H.box = () => { const b = document.getElementById("quest-box"); return b ? b.dataset.kind + ":" + b.dataset.quest : null; };
  H.free = () => wait(() => { const s = Roaming.getState(); return s.active && !s.hold && !s.paused && !T.B.active; }, "kendali peta");
  H.battle = async (sid) => { await wait(() => T.B.active && T.B.phase !== "ENDED" && T.B.sessionId !== sid, "laga mulai"); T.manual(true); return T.B.sessionId; };
}

async function open(browser, srv, errors) {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" })).newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("http://127.0.0.1:" + srv.address().port + "/index.html");
  await page.waitForFunction(() => window.Sistem && window.Tempur && window.AeternaData);
  await page.click("#btn-new-game"); await page.click('#new-tutorial [data-tutorial="OFF"]'); await page.click("#btn-new-standard");
  await page.waitForFunction(() => window.Sistem.state);
  return page;
}

async function partB(browser) {
  const errors = [], srv = await serve({}), page = await open(browser, srv, errors);
  await page.evaluate(() => Cerita.stop());
  await page.evaluate(helpers);
  const ev = (fn) => page.evaluate(fn);
  let r;
  console.log("B1. Hasil tempur");
  r = await ev(async () => {
    const H = __j, out = {};
    H.fresh(); H.fight(); out.begin = H.begin; Sistem.state.roster.sora.exp = 0; H.T.B.expTotal = 5000; H.win();
    // Bunyi naik level = saat kotak "Level up" tampil di peta, sesudah panel hasil (P0 5.9f).
    out.win = [H.J(), H.log]; await H.done(); UI.switchScreen("ROAMING"); await H.wait(() => H.calls.some((c) => c === "S:levelup"), "kotak naik level");
    out.win.push(H.calls.slice()); out.winEnd = H.J(); while (H.box()) { await H.sleep(330); document.getElementById("btn-quest-ok").click(); }
    H.fight({ silentWin: true }); H.win(); await H.done(); out.silent = H.J();
    H.fight(); H.T.flee(); for (let i = 0; i < 60 && H.T.B.phase !== "ENDED"; i++) { H.T.B.phase = "PLAYER_INPUT"; H.T.flee(); } await H.done(); out.flee = [H.fin[0][0], H.J()];
    return out;
  });
  check("Laga mulai: playBGM tempur lalu stopJingle", J(r.begin) === '["B:battle","STOP"]', r.begin);
  check("WIN: victory sekali, bersamaan dengan tulisan menang", r.win[0] === "J:victory" && /^MENANG!/.test(r.win[1]) && r.winEnd === "J:victory", r);
  check("levelup dari EXP laga sesudah victory", r.win[2].indexOf("S:levelup") > r.win[2].indexOf("J:victory"), r.win[2]);
  check("silentWin: menang tanpa jingle", r.silent === "", r.silent);
  check("Kabur: tanpa jingle", J(r.flee) === '["FLEE",""]', r.flee);
  r = await ev(async () => {
    const H = __j, out = {};
    H.fresh(); H.fight(); H.lose(); out.lose = [H.J(), /^KALAH/.test(H.log)];
    await H.wait(() => H.btn("battle-retry"), "pilihan"); out.choice = H.J(); H.calls.length = 0; H.btn("battle-retry").click(); H.T.manual(true); out.retry = H.calls.slice();
    H.calls.length = 0; H.lose(); await H.wait(() => H.btn("battle-withdraw"), "pilihan"); H.btn("battle-withdraw").click(); [...document.querySelectorAll("#panel-confirm button")].find((b) => b.textContent === "Lanjutkan").click(); await H.done(); out.leave = H.J();
    H.fresh(); H.fight({ softLose: true }); H.lose(); await H.done(); out.soft = [H.fin[0][0], H.J()];
    H.fight({ softLose: true }); H.win(); await H.done(); out.softWin = H.J();
    const duelist = Object.keys(AeternaData.DUELISTS || {})[0], duel = { duel: { limitPct: 50 }, enemies: [{ duelistId: duelist, level: 1 }] };
    H.fight(duel); out.isDuel = !!H.T.B.duel; H.win(); if (H.T.B.phase !== "ENDED") H.T.damage(H.T.B.enemies[0], 9999999); await H.done(); out.duelWin = [H.fin[0][0], H.J()];
    H.fight(duel); H.lose(); await H.done(); out.duelLose = [H.fin[0][0], H.J()];
    for (const soft of [false, true]) { H.fresh("IRONMAN"); Sistem.setFlag("PERMADEATH_ANNOUNCED", true); H.fight({ softLose: soft }); H.lose(); await H.done(); out["iron" + soft] = [H.J(), H.fin[0][1].gameOver, Sistem.state === null]; }
    return out;
  });
  check("DEFEAT: defeat sekali, bersamaan dengan tulisan kalah, tidak diulang di layar pilihan", J(r.lose) === '["J:defeat",true]' && r.choice === "J:defeat", r);
  check("Ulangi: BGM tempur lalu stopJingle; Mundur: tanpa jingle kedua", J(r.retry) === '["B:battle","STOP"]' && r.leave === "J:defeat", r);
  check("softLose: kalah tanpa jingle, menang tetap victory", J(r.soft) === '["DEFEAT",""]' && r.softWin === "J:victory", r);
  check("Duel: menang victory, kalah tanpa jingle", r.isDuel && J(r.duelWin) === '["WIN","J:victory"]' && J(r.duelLose) === '["DEFEAT",""]', r);
  check("Run Ironman berakhir: defeat (juga bila laganya softLose)", J(r.ironfalse) === '["J:defeat",true,true]' && J(r.irontrue) === '["J:defeat",true,true]', r);

  console.log("B2. Trap Zone dan peti jebakan");
  r = await ev(async () => {
    const H = __j, out = {};
    for (const kind of ["wave", "chest"]) {
      H.fresh(); const trap = AeternaMaps.test_obj.objects.find((o) => o.kind === "TRAP" && o.waves && o.waves.length > 1 && Boolean(o.chestId) === (kind === "chest"));
      UI.switchScreen("ROAMING"); Roaming.start({ mapId: "test_obj", spawn: "default" }); await H.free(); H.calls.length = 0;
      const asks = [], ask = UI.confirm; UI.confirm = function (t) { asks.push(t); return ask.apply(this, arguments); }; // D165: tanpa pertanyaan
      if (kind === "chest") Roaming._test.useObject(trap.chestId);
      else Roaming._test.useObject(trap.id, { stepped: true });
      const n = trap.waves.length, per = [], flags = []; let sid;
      for (let i = 0; i < n; i++) { sid = await H.battle(sid); flags.push(!!H.T.B.encounter.silentWin); H.calls.length = 0; H.win(); per.push(H.J()); }
      await H.free(); UI.confirm = ask; out[kind] = [n, flags, per, H.J(), asks.length];
    }
    return out;
  });
  for (const kind of ["wave", "chest"]) {
    const [n, flags, per, end, asks] = r[kind];
    check((kind === "wave" ? "Trap Zone" : "Peti jebakan") + ": tidak ada lembar pertanyaan, laga langsung mulai", asks === 0, asks);
    check((kind === "wave" ? "Trap Zone" : "Peti jebakan") + " " + n + " gelombang: hanya yang terakhir berjingle", n >= 2 && flags.every((f, i) => f === (i < n - 1)) && per.every((p, i) => p === (i < n - 1 ? "" : "J:victory")) && end === "J:victory", r[kind]);
  }

  console.log("B3. Quest");
  r = await ev(async () => {
    const H = __j, out = {}, ok = async () => { await H.sleep(330); document.getElementById("btn-quest-ok").click(); };
    H.fresh(); UI.switchScreen("ROAMING"); Roaming.start({ mapId: "floor_1", spawn: "default" }); await H.free(); await H.sleep(300); while (H.box()) await ok(); H.calls.length = 0;
    Sistem.startQuest("mq_z1_f1_rescue"); await H.wait(() => H.box(), "kotak baru"); out.fresh = [H.box(), H.J()]; await ok(); H.calls.length = 0;
    Sistem.completeQuest("mq_z1_f1_rescue", { source: "SCRIPT" }); out.recorded = H.J(); await H.wait(() => H.box(), "kotak selesai"); out.done = [H.box(), H.J()];
    H.waiting = true; H.cancelled = 0; await ok(); out.cancel = H.cancelled; H.waiting = false;
    // Kotak tersela tempur sebelum jingle-nya sempat berbunyi: dicoba lagi saat tampil lagi; bila sudah berbunyi: tidak.
    out.again = [];
    for (const waiting of [true, false]) {
      const id = waiting ? "mq_z1_reach_f2_village" : "mq_z1_f2_village_pulse"; H.calls.length = 0;
      Sistem.completeQuest(id, { source: "SCRIPT" }); await H.wait(() => H.box() === "done:" + id, "kotak"); H.waiting = waiting;
      UI.switchScreen("BATTLE"); await H.wait(() => !H.box(), "tersela"); H.waiting = false; UI.switchScreen("ROAMING"); await H.wait(() => H.box(), "tampil lagi"); out.again.push(H.J()); await ok();
    }
    H.calls.length = 0; Sistem.setLocation({ floor: 1, zone: 1, locationType: "TOWN" }); Sistem.startQuest("brd_z1_hunt"); await H.wait(() => H.box(), "kotak papan"); await ok();
    for (let i = 0; i < 4; i++) Sistem.recordEvent({ type: "ENEMY_DEFEATED", zone: 1, speciesId: "mon_z1_wolf" });
    await H.wait(() => document.querySelector(".toast.quest-target"), "toast target"); out.target = H.J();
    return out;
  });
  check("Kotak \"Quest baru\": tanpa jingle", J(r.fresh) === '["new:mq_z1_f1_rescue",""]', r.fresh);
  check("Kotak \"Quest selesai\": quest_done saat tampil, bukan saat dicatat", r.recorded === "" && J(r.done) === '["done:mq_z1_f1_rescue","J:quest_done"]', r);
  check("Kotak ditutup: jingle yang menunggu dibatalkan", r.cancel === 1, r.cancel);
  check("Kotak tersela lalu tampil lagi: jingle diulang hanya bila belum sempat berbunyi", J(r.again) === '["J:quest_done,J:quest_done","J:quest_done"]', r.again);
  check("Toast target quest: tanpa jingle", r.target === "", r.target);
  r = await ev(async () => {
    const H = __j, out = {};
    AeternaStory._tj = { a: [{ type: "notice", title: "Tiga Hari Kemudian", text: "x" }, { type: "notice", questId: "mq_z1_labyrinth_l10" }, { type: "narasi", text: "y" }] };
    H.calls.length = 0; Cerita.play("_tj", "a", () => {}); await H.wait(() => document.getElementById("story-notice"), "notice"); out.plain = H.J();
    document.getElementById("story-notice").click(); await H.wait(() => /Quest utama selesai/.test((document.getElementById("story-notice") || {}).textContent || ""), "notice quest"); out.quest = H.J();
    H.waiting = true; H.cancelled = 0; document.getElementById("story-notice").click(); await H.sleep(50); out.cancel = H.cancelled; H.waiting = false; Cerita.stop(); delete AeternaStory._tj;
    return out;
  });
  check("notice ber-questId: quest_done; notice biasa: tidak; ditutup = yang menunggu batal", r.plain === "" && r.quest === "J:quest_done" && r.cancel === 1, r);
  r = await ev(async () => { const A = __j.real; for (const id of ["victory", "quest_done", "defeat"]) { A.playJingle(id); await __j.sleep(150); } A.playBGM("town"); await __j.sleep(1300); return A.getCurrentTrack(); });
  check("AudioFX asli tanpa berkas jingle: BGM kembali sesudah nada cadangan", r === "town", r);
  check("Berkas tidak ada: tanpa galat konsol, termasuk baris 404", !errors.length, errors);
  await page.context().close(); srv.close();

  const errors4 = [], srv4 = await serve({});
  console.log("B4. levelup hanya saat naik level (AudioFX asli)");
  const p4 = await open(browser, srv4, errors4);
  await p4.evaluate(() => Cerita.stop());
  await p4.evaluate(helpers);
  await p4.evaluate(() => {
    // Catat panggilan dan teruskan ke AudioFX asli.
    const H = __j, A = H.real;
    window.AudioFX = Object.assign({}, A, {
      playSFX: (id) => { if (id !== "levelup") return A.playSFX(id); H.calls.push("S:levelup"); H.inLevel = true; try { return A.playSFX(id); } finally { H.inLevel = false; } },
      playJingle: (id) => { H.calls.push("J:" + id); return A.playJingle(id); }
    });
    // levelup.ogg sudah ada: waktu mulainya = saat berkasnya dibunyikan dari dalam playSFX("levelup").
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function () { if (H.inLevel && !H.tones.levelup) H.tones.levelup = { at: this.context.currentTime, asked: performance.now() }; return start.apply(this, arguments); };
    // Waktu mulai nada cadangan: 554,37 = levelup, 830,61 = quest_done.
    const set = AudioParam.prototype.setValueAtTime;
    H.tones = {};
    AudioParam.prototype.setValueAtTime = function (v, t) {
      const id = Math.abs(v - 554.37) < 0.01 ? "levelup" : Math.abs(v - 830.61) < 0.01 ? "quest_done" : null;
      if (id && !(id in H.tones)) H.tones[id] = { at: t, asked: performance.now() };
      return set.apply(this, arguments);
    };
  });
  for (const up of [false, true]) {
    const r4 = await p4.evaluate(async (up) => {
      const H = __j, ok = async () => { await H.sleep(330); document.getElementById("btn-quest-ok").click(); };
      H.fresh(); UI.switchScreen("ROAMING"); Roaming.start({ mapId: "floor_1", spawn: "default" }); await H.free(); await H.sleep(300); while (H.box()) await ok();
      Sistem.startQuest("mq_z1_reach_f2_village"); await H.wait(() => H.box(), "kotak baru"); await ok(); await H.sleep(2500);
      const c = Sistem.state.roster.sora;
      c.lv = up ? 1 : 30; c.exp = up ? Sistem.expToNextLevel(1) - 1 : 0;
      const lv = c.lv; H.calls.length = 0; H.tones = {};
      const res = Sistem.completeQuest("mq_z1_reach_f2_village", { source: "SCRIPT" });
      if (up) { await H.wait(() => /^level:/.test(H.box() || ""), "kotak naik level"); await ok(); } // kotak "Level up" mendahului kotak quest (P0 5.9f)
      await H.wait(() => H.box() === "done:mq_z1_reach_f2_village", "kotak selesai");
      const shown = performance.now();
      await H.wait(() => H.tones.quest_done, "nada quest_done");
      const out = { exp: res.rewards.exp, gained: c.lv - lv, calls: H.calls.slice(), wait: Math.round(H.tones.quest_done.asked - shown),
        gap: H.tones.levelup ? H.tones.quest_done.at - H.tones.levelup.at : null };
      await ok(); await H.sleep(2500); out.after = H.calls.slice();
      return out;
    }, up);
    if (!up) check("Quest selesai tanpa naik level: tanpa levelup, quest_done berbunyi saat kotaknya tampil",
      r4.exp > 0 && r4.gained === 0 && J(r4.after) === '["J:quest_done"]' && r4.gap === null && r4.wait < 200, r4);
    else check("Quest selesai yang menaikkan level: levelup tepat sekali, lalu quest_done",
      r4.gained > 0 && J(r4.after) === '["S:levelup","J:quest_done"]' && r4.gap > 0.3, r4);
  }
  check("B4 tanpa galat konsol", !errors4.length, errors4);
  await p4.context().close(); srv4.close();
}

async function partC(browser) {
  console.log("C. Berkas ditaruh di assets/sfx: langsung terpakai");
  const errors = [], srv = await serve({ "/assets/sfx/victory.ogg": "assets/sfx/bell_toll.ogg" });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => {
    window.__src = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function () { window.__src.push(Math.round(this.buffer.duration * 10) / 10); return start.apply(this, arguments); };
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:" + srv.address().port + "/index.html");
  await page.waitForFunction(() => window.Sistem && window.AudioFX);
  const got = page.waitForResponse((r) => /victory\.ogg/.test(r.url()));
  await page.click("#btn-new-game"); await page.click('#new-tutorial [data-tutorial="OFF"]'); await page.click("#btn-new-standard"); await got; await page.waitForTimeout(500);
  const r = await page.evaluate(async () => {
    Cerita.stop(); window.__src.length = 0; AudioFX.playJingle("victory"); AudioFX.playBGM("town");
    const src = window.__src.slice(), t0 = performance.now(), held = AudioFX.getCurrentTrack();
    while (AudioFX.getCurrentTrack() !== "town" && performance.now() - t0 < 8000) await new Promise((ok) => setTimeout(ok, 20));
    return { src, held, ms: Math.round(performance.now() - t0) };
  });
  check("Pemakaian pertama memakai berkas (2,8 detik), BGM menunggu selama itu", J(r.src) === "[2.8]" && r.held === null && r.ms > 2600 && r.ms < 3400, r);
  check("Tanpa galat halaman", !errors.length, errors);
  await ctx.close(); srv.close();
}

(async () => {
  await partA();
  const browser = await chromium.launch();
  await partB(browser);
  await partC(browser);
  await browser.close();
  const ok = results.filter(Boolean).length;
  console.log("\n" + ok + "/" + results.length + " lulus");
  process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
