/* Uji otomatis BGM (js/audio.js) dengan Audio, AudioContext, dan jam tiruan. Tanpa peramban, selesai < 1 detik.
 * Jalankan dari akar repo:  node tests/bgm_uji.js
 *   AUDIO=<path audio.js lain>  menguji salinan lain (mis. versi lama, untuk melihat bugnya).
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.resolve(__dirname, "..");
const SRC = fs.readFileSync(process.env.AUDIO || path.join(ROOT, "js/audio.js"), "utf8");
const J = JSON.stringify;
const results = [];
function check(name, cond, info) {
  results.push(!!cond);
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}

// Dunia tiruan. files[lagu]: "ok" | "gagal" | "lambat" (menunggu sampai finish()) | "ditolak" (NotAllowedError)
function world(files) {
  let now = 0, ids = 0;
  const timers = new Map(), on = {}, docOn = {}, els = [];
  const W = { files, els, notes: 0 };
  const listen = (map) => ({
    addEventListener: (t, f) => { (map[t] = map[t] || []).push(f); },
    removeEventListener: (t, f) => { map[t] = (map[t] || []).filter((x) => x !== f); }
  });
  const fire = (map, t) => (map[t] || []).slice().forEach((f) => f({ type: t }));
  const named = (name) => Object.assign(new Error(name), { name });
  class Audio {
    constructor() { this.paused = true; this.error = null; this.currentTime = 0; this.volume = 1; this.sounding = false; this.on = {}; Object.assign(this, listen(this.on)); els.push(this); }
    get track() { return /bgm\/(\w+)\.mp3/.exec(this.src)[1]; }
    play() {
      this.paused = false;
      const mode = files[this.track] || "ok";
      return new Promise((ok, no) => {
        this.wait = { ok, no };
        if (mode === "ditolak") { this.paused = true; this.wait = null; no(named("NotAllowedError")); }
        else if (mode === "gagal") this.finish(false);
        else if (mode === "ok") Promise.resolve().then(() => this.finish(true));
      });
    }
    finish(good) {
      const w = this.wait; if (!w) return;
      this.wait = null;
      if (good) { this.sounding = true; fire(this.on, "playing"); w.ok(); }
      else { this.error = { code: 4 }; fire(this.on, "error"); w.no(named("NotSupportedError")); }
    }
    pause() {
      const was = !this.paused; this.paused = true; this.sounding = false;
      if (this.wait) { const w = this.wait; this.wait = null; w.no(named("AbortError")); }
      if (was) Promise.resolve().then(() => fire(this.on, "pause"));
    }
  }
  const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({ gain: param(), frequency: param(), Q: param(), connect() {}, disconnect() {}, start() { W.notes++; }, stop() {} });
  class AudioContext { constructor() { this.state = "running"; this.currentTime = 0; W.ctx = this; } createGain() { return node(); } createOscillator() { return node(); } createBiquadFilter() { return node(); } resume() { this.state = "running"; return Promise.resolve(); } }
  const document = Object.assign({ hidden: false }, listen(docOn));
  const win = Object.assign({ Audio, AudioContext, document, localStorage: { getItem: () => null, setItem() {} },
    setTimeout: (f, ms) => { timers.set(++ids, { f, at: now + ms }); return ids; }, clearTimeout: (i) => timers.delete(i),
    setInterval: (f, ms) => { timers.set(++ids, { f, at: now + ms, every: ms }); return ids; }, clearInterval: (i) => timers.delete(i) }, listen(on));
  vm.runInNewContext(SRC, { window: win, Set, Map, Math, JSON, Promise, Number, Object, Boolean, Date: { now: () => now } });
  W.fx = win.AudioFX;
  W.flush = () => new Promise((r) => setImmediate(r));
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
  W.fire = (t) => fire(on, t);
  W.show = () => { document.hidden = false; fire(docOn, "visibilitychange"); };
  // Yang terdengar sekarang: berkas yang berbunyi dan nada cadangan (ada nada baru dalam 2 detik).
  W.heard = async () => { const n = W.notes; await W.pass(2000); return { file: els.filter((e) => e.sounding).map((e) => e.track), tone: W.notes > n }; };
  return W;
}
const only = (h, t) => h.file.length === 1 && h.file[0] === t && !h.tone;

(async () => {
  let w, h;
  console.log("Bug 1. Kembali ke kota");
  w = world({ town: "lambat" }); await w.tap();
  w.fx.playBGM("town"); await w.flush(); w.fx.playBGM("explore"); await w.flush();
  h = await w.heard(); check("Ganti lagu saat town masih diunduh: explore berbunyi sendiri", only(h, "explore"), h);
  w.files.town = "ok"; w.fx.playBGM("town");
  h = await w.heard(); check("AbortError tidak menandai lagu hilang: kembali ke kota, berkas town berbunyi", only(h, "town"), h);

  w = world({ town: "lambat" }); await w.tap();
  w.fx.playBGM("town"); w.fx.playBGM("explore"); w.files.town = "ok"; w.fx.playBGM("town");
  h = await w.heard(); check("Town, explore, town dalam sekejap: satu berkas town, tanpa nada cadangan menumpuk", only(h, "town"), h);

  w = world({}); await w.tap(); w.fx.playBGM("town"); await w.flush(); w.els[0].pause(); await w.flush(); w.fx.playBGM("town");
  h = await w.heard(); check("Lagu tercatat sama tetapi elemennya berhenti: diminta lagi = berbunyi lagi", only(h, "town"), h);
  w.els.forEach((e) => e.pause()); await w.flush(); await w.tap();
  h = await w.heard(); check("Dihentikan dari luar: sentuhan berikutnya membunyikannya", only(h, "town"), h);
  w.els.forEach((e) => e.pause()); await w.flush(); w.show();
  h = await w.heard(); check("Dihentikan di latar belakang: berbunyi saat aplikasi dibuka lagi", only(h, "town"), h);

  w = world({ town: "ditolak" }); await w.tap(); w.fx.playBGM("town"); await w.flush(); w.files.town = "ok"; await w.tap();
  h = await w.heard(); check("NotAllowedError: sentuhan berikutnya membunyikan lagu", only(h, "town"), h);
  w = world({ town: "ditolak" }); await w.tap(); w.fx.playBGM("town"); w.fx.playBGM("explore"); await w.flush();
  h = await w.heard(); check("NotAllowedError milik lagu lama tidak menghapus lagu baru", only(h, "explore") && w.fx.getCurrentTrack() === "explore", [h, w.fx.getCurrentTrack()]);

  console.log("Bug 2. Berkas musik bos belum terunduh");
  w = world({ boss: "lambat" }); await w.tap(); w.fx.playBGM("explore"); await w.flush();
  w.fx.playBGM("boss"); w.fx.playBGM("battle");
  h = await w.heard(); check("boss lalu battle (mini bos): battle berbunyi sendiri", only(h, "battle"), h);
  w.files.boss = "ok"; w.fx.playBGM("boss");
  h = await w.heard(); check("Bos sesudahnya: berkas boss berbunyi", only(h, "boss"), h);

  w = world({ boss: "gagal" }); await w.tap(); w.fx.playBGM("explore"); await w.flush(); w.fx.playBGM("boss");
  h = await w.heard(); check("Gagal unduh: nada cadangan berbunyi, explore berhenti", !h.file.length && h.tone, h);
  await w.pass(60000); h = await w.heard(); check("Tetap gagal satu menit: nada cadangan tidak putus, percobaan berjeda (" + (w.els.length - 1) + " kali)", !h.file.length && h.tone && w.els.length >= 4 && w.els.length <= 8, [h, w.els.length]);
  w.files.boss = "ok"; await w.pass(30000);
  h = await w.heard(); check("Jaringan pulih: berkas boss berbunyi sendiri di laga yang sama, nada cadangan berhenti", only(h, "boss"), h);

  w = world({ boss: "gagal" }); await w.tap(); w.fx.playBGM("boss"); await w.flush(); w.fx.playBGM("explore"); await w.flush(); w.files.boss = "ok"; w.fx.playBGM("boss");
  h = await w.heard(); check("Gagal, pindah lagu, laga bos berikutnya: berkas dicoba lagi tanpa menutup aplikasi", only(h, "boss"), h);
  w = world({ boss: "gagal" }); await w.tap(); w.fx.playBGM("boss"); await w.pass(200); w.files.boss = "ok"; w.fire("online"); await w.flush();
  h = await w.heard(); check("Kejadian online: langsung dicoba lagi", only(h, "boss"), h);

  w = world({ boss: "lambat" }); await w.tap(); w.fx.playBGM("boss"); await w.pass(5000);
  h = await w.heard(); check("Unduhan lebih dari 4 detik: nada cadangan dulu, tidak diam", !h.file.length && h.tone, h);
  w.els[0].finish(true); await w.flush();
  h = await w.heard(); check("Unduhan selesai: beralih ke berkas boss", only(h, "boss"), h);

  console.log("Berhenti dan lagu lain");
  w = world({ boss: "gagal" }); await w.tap(); w.fx.playBGM("boss"); await w.flush(); w.fx.stopBGM(); const n = w.els.length; await w.pass(60000);
  h = await w.heard(); check("stopBGM: diam, tanpa percobaan ulang", !h.file.length && !h.tone && w.els.length === n, [h, w.els.length]);
  w = world({ boss: "gagal" }); await w.tap(); w.fx.playBGM("boss"); await w.flush(); w.fx.playBGM("none"); await w.pass(40000); w.show(); await w.tap();
  h = await w.heard(); check("none: memudar lalu tetap diam", !h.file.length && !h.tone && w.fx.getCurrentTrack() === null, h);
  w = world({}); w.fx.playBGM("town"); h = await w.heard(); const quiet = !h.file.length && !h.tone; await w.tap();
  h = await w.heard(); check("Sebelum sentuhan pertama diam; sesudahnya lagu yang diminta berbunyi", quiet && only(h, "town"), h);
  w = world({}); await w.tap(); w.fx.playBGM("town"); await w.flush(); w.fx.playBGM("town"); await w.tap(); w.show();
  h = await w.heard(); check("Lagu sama yang sudah berbunyi tidak dimulai ulang", only(h, "town") && w.els.length === 1, [h, w.els.length]);

  const files = ["cerita_arc1", "cerita_arc2", "cerita_engine", "roaming", "tempur", "peta_z1"].map((f) => fs.readFileSync(path.join(ROOT, "js", f + ".js"), "utf8")).join("\n");
  const used = [...new Set([...files.matchAll(/type: "bgm", track: "(\w+)"|playBGM\(['"](\w+)['"]|\bbgm: ['"](\w+)['"]/g)].map((m) => m[1] || m[2] || m[3]))].filter((t) => t !== "none");
  check("Hanya lagu P0 Bab 5.5 yang dipakai: " + used.sort().join(", "), used.length >= 6 && used.every((t) => ["town", "village", "explore", "dungeon", "battle", "boss", "tension", "title", "sorrow"].includes(t)), used);

  const ok = results.filter(Boolean).length;
  console.log("\n" + ok + "/" + results.length + " lulus");
  process.exit(ok === results.length ? 0 : 1);
})();
