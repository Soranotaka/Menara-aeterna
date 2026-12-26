/* Uji kartu Sesepuh Desa (JK-3): 16 adegan cerita dan pemicu TALK_NPC-nya.
 * A diperiksa di Node (data); B-C di browser dengan Cerita dan Sistem asli (ketuk teks sampai selesai).
 * Jalankan dari akar repo:  node tests/sesepuh_uji.js   (Playwright + Chromium)
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp" };
const J = JSON.stringify;
let fail = 0, total = 0;
function check(name, cond, info) {
  total++; if (!cond) fail++;
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}

global.window = global;
require(path.join(ROOT, "js/cerita_arc1.js"));
require(path.join(ROOT, "js/cerita_arc2.js"));
const STORY = window.AeternaStory, TRIG = STORY.triggers;

// [adegan, lantai, reqFlag, jumlah baris narasi+dialog]. Urutan per desa = urutan obrolan.
const SPEC = [
  ["z1_f2_sq_slime_ambil", 2, "SEEN_z1_f2_day2_elder", 6], ["z1_f2_sq_slime_lapor", 2, "SEEN_z1_f2_sq_slime_ambil", 6],
  ["z1_f3_sq_sentinel_ambil", 3, "SEEN_z1_f3_elder_task", 6], ["z1_f3_sq_sentinel_lapor", 3, "SEEN_z1_f3_sq_sentinel_ambil", 6],
  ["z1_f3_sq_lair_ambil", 3, "SEEN_z1_f3_sq_sentinel_lapor", 6], ["z1_f3_sq_lair_lapor", 3, "SEEN_z1_f3_sq_lair_ambil", 6],
  ["z1_f4_sq_wolf_ambil", 4, "SEEN_z1_f4_elder_brief", 6], ["z1_f4_sq_wolf_lapor", 4, "SEEN_z1_f4_sq_wolf_ambil", 6],
  ["z1_f6_sq_raider_ambil", 6, null, 6], ["z1_f6_sq_raider_lapor", 6, "SEEN_z1_f6_sq_raider_ambil", 6],
  ["z1_f7_sq_sentinel_ambil", 7, null, 6], ["z1_f7_sq_sentinel_lapor", 7, "SEEN_z1_f7_sq_sentinel_ambil", 6],
  ["z1_f8_sq_slime_ambil", 8, null, 6], ["z1_f8_sq_slime_lapor", 8, "SEEN_z1_f8_sq_slime_ambil", 6],
  ["z1_f9_sq_clear_ambil", 9, null, 6], ["z1_f9_sq_clear_lapor", 9, "SEEN_z1_f9_sq_clear_ambil", 6]
];
const arcOf = (f) => (f <= 5 ? "arc1" : "arc2");

console.log("A. Data");
SPEC.forEach(([id, f, req, lines]) => {
  const sc = STORY[arcOf(f)][id] || [];
  const talk = sc.filter((c) => c.type === "narasi" || c.type === "dialog");
  const okLine = (c) => c.type === "narasi" || (c.speaker === "Sesepuh Desa" ? !("portrait" in c)
    : c.speaker === "Sora" && /^sora_(normal|serius|senyum)$/.test(c.portrait));
  check(id + ": ada, " + lines + " baris, hanya bg/narasi/dialog", sc.length === lines + 1 && talk.length === lines &&
    sc[0].type === "bg" && talk.every(okLine), sc.map((c) => c.type));
  const t = TRIG.filter((x) => x.sceneId === id);
  check(id + ": satu pemicu sesuai tabel", t.length === 1 && t[0].arc === arcOf(f) && t[0].event === "TALK_NPC" &&
    J(t[0].match) === J({ npcId: "npc_elder_f" + f, floor: f }) && (t[0].reqFlag || null) === req && !("once" in t[0]), t);
});
check("tidak ada perintah quest/reward", SPEC.every(([id, f]) => !(STORY[arcOf(f)][id] || []).some((c) => /quest|reward/i.test(c.type) || c.reward)));
const mine = new Set(SPEC.map((s) => s[0]));
["arc1", "arc2"].forEach((a) => {
  const list = TRIG.filter((t) => t.arc === a), first = list.findIndex((t) => mine.has(t.sceneId));
  check(a + ": pemicu Sesepuh di akhir daftar", first >= 0 && list.slice(first).every((t) => mine.has(t.sceneId)));
});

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

(async () => {
  const srv = await startServer(), browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:" + srv.address().port + "/");
  await page.waitForFunction(() => window.Sistem && window.Cerita && window.AeternaStory);

  // Ajak bicara Sesepuh lantai f sekali; ketuk teks sampai adegan selesai.
  const talk = (f) => page.evaluate(async (f) => {
    let info = null, elderPortrait = false;
    window.Cerita.trigger({ type: "TALK_NPC", npcId: "npc_elder_f" + f, floor: f, mapType: "VILLAGE" }, (i) => { info = i; });
    for (let i = 0; i < 2000 && !info; i++) {
      const sp = document.getElementById("story-speaker"), pt = document.getElementById("story-portrait");
      if (sp.textContent.trim() === "Sesepuh Desa" && !pt.hidden) elderPortrait = true;
      const choice = document.querySelector("#story-choices button");
      (choice || document.getElementById("story-next")).click();
      await new Promise((r) => setTimeout(r, 2));
    }
    return info && { played: info.played, sceneId: info.sceneId, seen: info.seen, elderPortrait,
      arc: window.Sistem.state.world.activeArc };
  }, f);
  const reset = (flags) => page.evaluate((flags) => {
    window.Sistem.newGame();
    flags.forEach((k) => window.Sistem.setFlag(k, true));
  }, flags);
  const snap = () => page.evaluate(() => JSON.stringify([window.Sistem.state.quests, window.Sistem.state.world.coins]));

  console.log("B. Urutan obrolan per desa");
  const BASE = { 2: ["SEEN_z1_f2_day2_elder"], 3: ["SEEN_z1_f3_elder_task"], 4: ["SEEN_z1_f4_elder_brief"] };
  for (const f of [2, 3, 4, 6, 7, 8, 9]) {
    await reset([]);
    if (BASE[f]) {
      const none = await talk(f);
      check("f" + f + ": sebelum syarat cerita utama, tidak ada adegan sq", none && !none.played, none);
      await reset(BASE[f]);
    }
    const before = await snap();
    for (const [id] of SPEC.filter((s) => s[1] === f)) {
      const r = await talk(f);
      check("f" + f + ": obrolan memutar " + id, r && r.played && r.seen && r.sceneId === id && !r.elderPortrait && r.arc === arcOf(f), r);
    }
    const end = await talk(f);
    check("f" + f + ": sesudah habis, tidak ada adegan; quest dan koin tidak berubah", end && !end.played && (await snap()) === before, end);
  }

  console.log("C. Cerita utama tetap menang");
  // [lantai, flag yang membuat pemicu utama siap, adegan utama]; syarat sq ikut aktif.
  const MAIN = [
    [2, "F2_PASS_CLEARED", "z1_f2_elder_report"], [2, "SEEN_z1_f2_day2_players", "z1_f2_day2_elder"],
    [3, "F3_PATH_CLEARED", "z1_f3_ascend_f4"], [3, "SEEN_z1_f3_village_arrive", "z1_f3_elder_task"],
    [4, "F4_GATE_CLEARED", "z1_f4_elder_report"], [4, "SEEN_z1_f4_village_arrival", "z1_f4_elder_brief"]
  ];
  for (const [f, flag, sceneId] of MAIN) {
    const extra = /_(day2_elder|elder_task|elder_brief)$/.test(sceneId) ? [] : BASE[f];
    await reset(extra.concat(flag));
    const r = await talk(f);
    check("f" + f + ": " + sceneId + " diputar lebih dulu", r && r.sceneId === sceneId, r);
    const nx = await talk(f), want = SPEC.find((s) => s[1] === f)[0];
    check("f" + f + ": obrolan berikutnya " + want, nx && nx.sceneId === want, nx);
  }

  check("tanpa galat halaman", !errors.length, errors);
  await browser.close(); srv.close();
  console.log("\n" + (total - fail) + "/" + total + " lulus");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
