/* Uji otomatis PE-4c (Mesin Cerita untuk Arc 2): aturan cocok pemicu (once/SEEN, reqFlag "!"),
 * skipDays, setPopulation, notice, bgm "none", runEnded, QUEST_DONE berurutan (termasuk aplikasi ditutup
 * di tengah), kalah tanpa nextLose (floor_3, floor_5, labyrinth_l10, dungeon_l5), potret, dan Arc 1 lama.
 * Jalankan dari akar repo:  node tests/pe4c_cerita_uji.js
 * Butuh Playwright + Chromium. Server statis kecil dijalankan sendiri (tanpa dependensi lain).
 * Tempur diganti tiruan kecil yang meneruskan hasil ke Sistem.applyBattleResult persis seperti Tempur.
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };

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

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond, info });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + JSON.stringify(info)));
}

// Dipasang di halaman: adegan & pemicu uji, tiruan Tempur, pencatat panggilan Sistem.
function installHarness() {
  const H = window.__pe4c = { calls: {}, starts: [], outcome: "DEFEAT", realTempurStart: Tempur.start,
    arc1Triggers: AeternaStory.triggers.slice() };
  ["enterSafeMap", "resetParty", "clearCheckpoint", "endSceneParty", "skipDays", "setPopulation", "getDefeatPoint"].forEach((n) => {
    const orig = Sistem[n];
    Sistem[n] = function () {
      H.calls[n] = (H.calls[n] || 0) + 1;
      const r = orig.apply(this, arguments);
      if (n === "getDefeatPoint") H.lastPoint = r;
      return r;
    };
  });
  const rs = Roaming.start;
  Roaming.start = function (cfg) { H.starts.push(Object.assign({}, cfg, { onExitTown: undefined })); return rs.apply(this, arguments); };
  H.fakeTempur = function (enc, cb) {
    const st = Sistem.state;
    if (H.outcome === "DEFEAT") st.world.activeParty.forEach((cid) => { st.roster[cid].hp = 0; });
    const payload = { outcome: H.outcome, expTotal: 0, coinsTotal: 0, drops: [], defeatedArchetypes: [], defeatedSpecies: [] };
    if (enc && enc.softLose) payload.softLose = true;
    const applied = Sistem.applyBattleResult(payload);
    setTimeout(() => cb(payload, applied), 0);
  };
  H.resetCalls = function () { H.calls = {}; H.starts = []; H.lastPoint = null; };
  const enc = { isBoss: false, canFlee: false, enemies: [{ archetypeId: "arch_beast", level: 1 }] };
  AeternaStory._t4c = {
    // Pemicu once/SEEN (tanpa input pemain: selesai seketika).
    s_first: [{ type: "setFlag", key: "T4C_FIRST", val: true }],
    s_second: [{ type: "setFlag", key: "T4C_SECOND", val: true }],
    s_again: [{ type: "setFlag", key: "T4C_AGAIN", val: true }],
    s_notflag: [{ type: "setFlag", key: "T4C_NOTFLAG", val: true }],
    // QUEST_DONE berurutan: adegan menang, lalu Interlude (reqFlag SEEN_q_win).
    q_win: [{ type: "setFlag", key: "T4C_QWIN", val: true }],
    q_inter: [{ type: "setFlag", key: "T4C_QINTER", val: true }],
    q_win_wait: [{ type: "setFlag", key: "T4C_QWIN", val: true }],
    q_inter_wait: [{ type: "narasi", text: "Interlude (menunggu ketukan)." }, { type: "setFlag", key: "T4C_QINTER", val: true }],
    // Perintah baru.
    cmds: [{ type: "skipDays", days: 3 }, { type: "setPopulation", value: 1234 }, { type: "setPopulation", value: "abc" }],
    notice: [
      { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Sebelum notice." },
      { type: "notice", title: "Tiga Hari Kemudian", text: "Hujan turun." },
      { type: "notice", questId: "mq_z1_labyrinth_l10" },
      { type: "setFlag", key: "T4C_NOTICE_DONE", val: true }
    ],
    // Kalah tanpa nextLose.
    defeat: [
      { type: "setParty", charIds: ["sora"] },
      { type: "setFlag", key: "T4C_BEFORE", val: true },
      { type: "battle", encounter: enc },
      { type: "setFlag", key: "T4C_AFTER", val: true }
    ],
    defeat_soft: [{ type: "battle", encounter: enc, nextLose: "soft_after" }],
    soft_after: [{ type: "setFlag", key: "T4C_SOFT_AFTER", val: true }],
    stress: [{ type: "choice", options: [{ label: "A", stress: 5, trust: [{ charId: "toma", delta: 1 }] }] }, { type: "setFlag", key: "T4C_STRESS_OK", val: true }]
  };
  H.useTriggers = function (list) {
    AeternaStory.triggers.length = 0;
    list.forEach((t) => AeternaStory.triggers.push(Object.assign({ arc: "_t4c" }, t)));
  };
  H.restoreTriggers = function () {
    AeternaStory.triggers.length = 0;
    H.arc1Triggers.forEach((t) => AeternaStory.triggers.push(t));
  };
  H.trig = function (ev) {
    return new Promise((resolve) => {
      const r = { n: 0, info: null };
      Cerita.trigger(ev, (info) => { r.n += 1; r.info = info; });
      // done tepat 1×: tunggu sebentar lalu laporkan jumlah panggilan.
      const t0 = Date.now();
      (function wait() {
        if (r.n > 0 && Date.now() - t0 > 150) return resolve(r);
        if (Date.now() - t0 > 6000) return resolve(r);
        setTimeout(wait, 30);
      })();
    });
  };
}

(async () => {
  const srv = await startServer();
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const consoleErrors = [];
  const reqs = [];
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
  page.on("request", (r) => reqs.push(r.url().replace(base, "")));

  await page.goto(base + "index.html");
  await page.waitForFunction(() => window.Sistem && window.Tempur && window.Roaming && window.Cerita && window.UI);

  // ---------------------------------------------------------------- 0. Permainan baru + Arc 1 lama
  console.log("0. Permainan baru, adegan pembuka Arc 1 sampai Lantai 1");
  await page.click("#btn-new-game"); await page.click('#new-tutorial [data-tutorial="OFF"]'); await page.click("#btn-new-standard");
  await page.waitForFunction(() => window.Sistem.state && window.Cerita.isPlaying());
  // Ketuk sampai adegan pembuka habis (tanpa pilihan di adegan pembuka; bila ada, pilih yang pertama).
  for (let i = 0; i < 400; i++) {
    const st = await page.evaluate(() => ({ playing: Cerita.isPlaying(), screen: UI.getScreen() }));
    if (!st.playing) break;
    await page.evaluate(() => {
      const c = document.querySelector("#story-choices button:not([disabled])");
      if (c) { c.click(); return; }
      const n = document.getElementById("story-next");
      if (n) n.click();
    });
    await page.waitForTimeout(25);
  }
  await page.waitForTimeout(1200);
  const opening = await page.evaluate(() => ({
    playing: Cerita.isPlaying(), screen: UI.getScreen(), seenIntro: !!Sistem.state.flags.SEEN_z1_f1_intro,
    pos: Roaming.getPosition && Roaming.getPosition()
  }));
  // Lanjutkan adegan ENTER_MAP Arc 1 (bila ada) sampai habis.
  for (let i = 0; i < 400; i++) {
    const playing = await page.evaluate(() => Cerita.isPlaying());
    if (!playing) break;
    await page.evaluate(() => {
      const c = document.querySelector("#story-choices button:not([disabled])");
      if (c) { c.click(); return; }
      const n = document.getElementById("story-next");
      if (n) n.click();
    });
    await page.waitForTimeout(25);
  }
  await page.waitForTimeout(500);
  const afterArc1 = await page.evaluate(() => ({ playing: Cerita.isPlaying(), screen: UI.getScreen(), pos: Roaming.getPosition && Roaming.getPosition() }));
  check("Arc 1: adegan pembuka selesai, pemain di peta (ROAMING), nol galat konsol",
    !opening.playing && opening.screen === "ROAMING" && consoleErrors.length === 0, { opening, errors: consoleErrors.slice() });
  check("Arc 1: adegan ENTER_MAP lama berjalan sampai habis, kendali kembali di peta",
    !afterArc1.playing && afterArc1.screen === "ROAMING" && !!afterArc1.pos, afterArc1);

  await page.evaluate(installHarness);
  const H = (fn, arg) => page.evaluate(fn, arg);

  // ---------------------------------------------------------------- 1. Aturan cocok pemicu
  console.log("1. Cerita.trigger: once/SEEN, reqFlag, entri pertama yang cocok");
  const t1 = await H(async () => {
    const P = __pe4c;
    P.useTriggers([
      { event: "TALK_NPC", match: { npcId: "t4c" }, sceneId: "s_first" },
      { event: "TALK_NPC", match: { npcId: "t4c" }, sceneId: "s_second" },
      { event: "TALK_NPC", match: { npcId: "t4c_again" }, sceneId: "s_again", once: false },
      { event: "TALK_NPC", match: { npcId: "t4c_not" }, reqFlag: "!T4C_BLOCK", sceneId: "s_notflag" }
    ]);
    const out = {};
    out.a = await P.trig({ type: "TALK_NPC", npcId: "t4c" });   // s_first
    out.b = await P.trig({ type: "TALK_NPC", npcId: "t4c" });   // s_first SEEN -> s_second
    out.c = await P.trig({ type: "TALK_NPC", npcId: "t4c" });   // keduanya SEEN -> tidak ada
    out.d1 = await P.trig({ type: "TALK_NPC", npcId: "t4c_again" });
    out.d2 = await P.trig({ type: "TALK_NPC", npcId: "t4c_again" }); // once:false diputar lagi
    Sistem.setFlag("T4C_BLOCK", true);
    out.e1 = await P.trig({ type: "TALK_NPC", npcId: "t4c_not" });   // "!T4C_BLOCK" tidak terpenuhi
    Sistem.setFlag("T4C_BLOCK", false);
    out.e2 = await P.trig({ type: "TALK_NPC", npcId: "t4c_not" });
    out.wrongMatch = await P.trig({ type: "TALK_NPC", npcId: "lain" });
    return out;
  });
  const one = (r) => r && r.n === 1;
  check("Pemicu pertama diputar, SEEN dicatat, done 1×", one(t1.a) && t1.a.info.played && t1.a.info.sceneId === "s_first" && t1.a.info.seen, t1.a);
  check("Pemicu once yang sudah SEEN dilewati, pemicu berikutnya dipakai, done 1×", one(t1.b) && t1.b.info.sceneId === "s_second", t1.b);
  check("Semua pemicu once sudah SEEN: played:false, done 1×", one(t1.c) && t1.c.info.played === false, t1.c);
  check("once:false diputar ulang walau SEEN, done 1× per panggilan", one(t1.d1) && one(t1.d2) && t1.d2.info.played && t1.d2.info.sceneId === "s_again", [t1.d1, t1.d2]);
  check("reqFlag \"!FLAG\": dilewati saat flag aktif, diputar saat belum", one(t1.e1) && !t1.e1.info.played && one(t1.e2) && t1.e2.info.sceneId === "s_notflag", [t1.e1, t1.e2]);
  check("Isian match tidak cocok: played:false, done 1×", one(t1.wrongMatch) && !t1.wrongMatch.info.played, t1.wrongMatch);

  // ---------------------------------------------------------------- 2. QUEST_DONE berurutan
  console.log("2. Cerita.checkQuestTriggers: dua adegan QUEST_DONE berurutan");
  const t2 = await H(async () => {
    const P = __pe4c;
    P.useTriggers([
      { event: "QUEST_DONE", match: { questId: "q_t4c" }, sceneId: "q_win", once: false }, // once diabaikan: QUEST_DONE selalu once
      { event: "QUEST_DONE", match: { questId: "q_t4c" }, reqFlag: "SEEN_q_win", sceneId: "q_inter" }
    ]);
    Sistem.state.quests.completed.push("q_t4c");
    const r = { n: 0, info: null };
    Cerita.checkQuestTriggers((info) => { r.n += 1; r.info = info; });
    await new Promise((res) => setTimeout(res, 300));
    const again = { n: 0, info: null };
    Cerita.checkQuestTriggers((info) => { again.n += 1; again.info = info; });
    await new Promise((res) => setTimeout(res, 300));
    return { r, again, flags: [Sistem.state.flags.SEEN_q_win, Sistem.state.flags.SEEN_q_inter] };
  });
  check("Adegan menang lalu Interlude diputar berurutan, done 1× (sceneIds urut)",
    t2.r.n === 1 && JSON.stringify(t2.r.info.sceneIds) === '["q_win","q_inter"]' && t2.flags[0] && t2.flags[1], t2.r);
  check("Panggilan berikutnya: tidak ada yang diputar ulang (QUEST_DONE selalu once), done 1×",
    t2.again.n === 1 && t2.again.info.played === false, t2.again);

  console.log("   Simulasi aplikasi ditutup di antara dua adegan (muat ulang halaman)");
  await H(() => {
    const P = __pe4c;
    P.useTriggers([
      { event: "QUEST_DONE", match: { questId: "q_t4c2" }, sceneId: "q_win_wait" },
      { event: "QUEST_DONE", match: { questId: "q_t4c2" }, reqFlag: "SEEN_q_win_wait", sceneId: "q_inter_wait" }
    ]);
    Sistem.state.quests.completed.push("q_t4c2");
    window.__closeRun = { n: 0, info: null };
    Cerita.checkQuestTriggers((info) => { __closeRun.n += 1; __closeRun.info = info; });
  });
  await page.waitForTimeout(300);
  const mid = await H(() => ({ playing: Cerita.isPlaying(), seenWin: !!Sistem.state.flags.SEEN_q_win_wait, seenInter: !!Sistem.state.flags.SEEN_q_inter_wait, n: __closeRun.n }));
  check("Adegan menang selesai, Interlude sedang menunggu ketukan (done belum dipanggil)", mid.playing && mid.seenWin && !mid.seenInter && mid.n === 0, mid);
  // Aplikasi ditutup: simpan seperti autosave terakhir, lalu muat ulang halaman tanpa menyelesaikan Interlude.
  await H(() => Sistem.save());
  await page.reload();
  await page.waitForFunction(() => window.Sistem && window.Tempur && window.Roaming && window.Cerita && window.UI);
  const loaded = await H(() => Sistem.load());
  await H(installHarness);
  await H(() => {
    __pe4c.useTriggers([
      { event: "QUEST_DONE", match: { questId: "q_t4c2" }, sceneId: "q_win_wait" },
      { event: "QUEST_DONE", match: { questId: "q_t4c2" }, reqFlag: "SEEN_q_win_wait", sceneId: "q_inter_wait" }
    ]);
    window.__reRun = { n: 0, info: null };
    Cerita.checkQuestTriggers((info) => { __reRun.n += 1; __reRun.info = info; });
  });
  await page.waitForTimeout(200);
  const reMid = await H(() => ({ playing: Cerita.isPlaying(), text: document.getElementById("story-text").textContent }));
  await page.waitForTimeout(800);
  await page.click("#story-next");
  await page.waitForTimeout(100);
  if (await H(() => Cerita.isPlaying())) { await page.click("#story-next"); await page.waitForTimeout(100); }
  await page.waitForTimeout(300);
  const re = await H(() => ({ n: __reRun.n, info: __reRun.info, seenInter: !!Sistem.state.flags.SEEN_q_inter_wait }));
  check("Setelah dibuka lagi: hanya Interlude yang diputar (adegan menang tidak diulang), done 1×",
    loaded && reMid.playing && re.n === 1 && JSON.stringify(re.info.sceneIds) === '["q_inter_wait"]' && re.seenInter, { loaded, reMid, re });

  // ---------------------------------------------------------------- 3. skipDays, setPopulation
  console.log("3. skipDays / setPopulation");
  const t3 = await H(async () => {
    const st = Sistem.state;
    const day0 = st.world.day;
    st.roster.sora.hp = 7;
    const hp0 = st.roster.sora.hp;
    __pe4c.resetCalls();
    const r = { n: 0, info: null };
    Cerita.play("_t4c", "cmds", (info) => { r.n += 1; r.info = info; });
    await new Promise((res) => setTimeout(res, 200));
    return { r, dayDiff: st.world.day - day0, hp: st.roster.sora.hp, hp0, pop: st.world.population, calls: __pe4c.calls };
  });
  check("skipDays 3: hari +3, tanpa pemulihan HP (Sistem.skipDays 1×)", t3.dayDiff === 3 && t3.hp === t3.hp0 && t3.calls.skipDays === 1, t3);
  check("setPopulation 1234 (nilai tidak sah ditolak Sistem tanpa galat), onComplete 1×", t3.pop === 1234 && t3.calls.setPopulation === 2 && t3.r.n === 1 && t3.r.info.ended === "DONE", t3);

  // ---------------------------------------------------------------- 4. notice
  console.log("4. notice");
  await H(() => {
    window.__noticeRun = { n: 0, info: null, coins0: Sistem.state.world.coins, items0: JSON.stringify(Sistem.state.inventory) };
    Cerita.play("_t4c", "notice", (info) => { __noticeRun.n += 1; __noticeRun.info = info; });
  });
  await page.waitForTimeout(500);
  await page.click("#story-next"); // lewati dialog (selesaikan ketikan)
  await page.waitForTimeout(50);
  if (await H(() => !document.getElementById("story-notice"))) await page.click("#story-next");
  await page.waitForTimeout(100);
  const n1 = await H(() => {
    const el = document.getElementById("story-notice");
    const box = document.getElementById("story-box");
    const por = document.getElementById("story-portrait");
    return { has: !!el, text: el && el.textContent, boxHidden: getComputedStyle(box).display === "none", portraitHidden: por.hidden,
      full: el && (() => { const r = el.getBoundingClientRect(); const sc = document.getElementById("screen-story").getBoundingClientRect();
        return r.width >= sc.width - 1 && r.height >= sc.height - 1 && getComputedStyle(el).backgroundColor === "rgb(5, 4, 7)"; })() };
  });
  check("notice: layar gelap penuh, kotak dialog & potret disembunyikan, judul + teks tampil",
    n1.has && n1.full && n1.boxHidden && n1.portraitHidden && /Tiga Hari Kemudian/.test(n1.text) && /Hujan turun/.test(n1.text), n1);
  await page.click("#story-notice");
  await page.waitForTimeout(100);
  const n2 = await H(() => {
    const el = document.getElementById("story-notice");
    return { text: el && el.textContent, coins: Sistem.state.world.coins, items: JSON.stringify(Sistem.state.inventory) };
  });
  check("notice questId: \"Quest utama selesai\", judul, dan daftar hadiah dari QUEST_CATALOG",
    /Quest utama selesai\s*Menembus Labirin Lantai 10/.test(n2.text || "") && /Koin\s*\+500/.test(n2.text || "") && /Ramuan Embun Padang\s*3/.test(n2.text || ""), n2);
  await page.click("#story-notice");
  await page.waitForTimeout(200);
  const n3 = await H(() => ({ gone: !document.getElementById("story-notice"), boxShown: getComputedStyle(document.getElementById("story-box")).display !== "none",
    run: __noticeRun, coins: Sistem.state.world.coins, items: JSON.stringify(Sistem.state.inventory), flag: !!Sistem.state.flags.T4C_NOTICE_DONE }));
  check("notice: ketuk = lanjut; kotak dialog kembali; hadiah TIDAK diberikan; onComplete 1×",
    n3.gone && n3.boxShown && n3.flag && n3.coins === n3.run.coins0 && n3.items === n3.run.items0 && n3.run.n === 1, n3);

  // ---------------------------------------------------------------- 5. bgm none
  console.log("5. bgm none");
  const t5 = await H(async () => {
    AudioFX.unlock && AudioFX.unlock();
    AudioFX.playBGM("town");
    await new Promise((r) => setTimeout(r, 300));
    const before = AudioFX.getCurrentTrack();
    AudioFX.playBGM("none");
    const after = AudioFX.getCurrentTrack();
    await new Promise((r) => setTimeout(r, 1300));
    AudioFX.playBGM("explore");
    const next = AudioFX.getCurrentTrack();
    AudioFX.stopBGM();
    return { before, after, next };
  });
  const noneReq = reqs.filter((u) => /bgm\/none/.test(u));
  check("playBGM(\"none\") = berhenti memudar (trek null), tidak meminta file none, trek berikutnya tetap jalan",
    t5.before === "town" && t5.after === null && t5.next === "explore" && noneReq.length === 0, { t5, noneReq });

  // ---------------------------------------------------------------- 6. Kalah tanpa nextLose
  console.log("6. Kalah tanpa nextLose (Mode Standar)");
  await H(() => { Tempur.start = __pe4c.fakeTempur; __pe4c.useTriggers([{ event: "TALK_NPC", match: { npcId: "t4c_defeat" }, sceneId: "defeat", once: false }]); });
  const cases = [
    { name: "floor_3 -> village_3", go: { mapType: "FLOOR", floor: 3, zone: 1 }, want: { mapId: "village_3", mapType: "VILLAGE" }, safe: 1, dungeon: false },
    { name: "floor_5 -> town_z1", go: { mapType: "FLOOR", floor: 5, zone: 1 }, want: { mapId: "town_z1", mapType: "TOWN" }, safe: 1, dungeon: false },
    // floor_9 (peta final PE-9b) punya titik before_stairs; tanpa peta itu titiknya dipasang sementara agar
    // rantai getDefeatPoint -> Roaming.start membawa nama titik itu.
    { name: "labyrinth_l10 -> floor_9 before_stairs", go: { mapType: "LABYRINTH", floor: 10, zone: 1 }, want: { mapId: "floor_9", spawn: "before_stairs" }, safe: 0, dungeon: true, fakeSpawn: true },
    { name: "dungeon_l5 -> floor_5 from_dungeon", go: { mapType: "DUNGEON_L5", floor: 5, zone: 1 }, want: { mapId: "floor_5", spawn: "from_dungeon" }, safe: 0, dungeon: true }
  ];
  for (const c of cases) {
    await H((cfg) => { UI.switchScreen("ROAMING"); Roaming.start(cfg); }, c.go);
    await page.waitForFunction(() => { const s = Roaming.getState(); return s.active && !s.hold && !Cerita.isPlaying(); }, null, { timeout: 8000 });
    const r = await H(async (cs) => {
      const st = Sistem.state;
      if (cs.dungeon) st.world.checkpoint = { mapId: cs.go.mapType === "LABYRINTH" ? "labyrinth_l10" : "dungeon_l5", col: 1, row: 1 };
      ["T4C_BEFORE", "T4C_AFTER"].forEach((k) => Sistem.setFlag(k, false));
      Sistem.setFlag("SEEN_defeat", false);
      const from = Roaming.getPosition();
      const M = window.AeternaMaps;
      const hadF9 = Object.prototype.hasOwnProperty.call(M, "floor_9");
      if (cs.fakeSpawn && !hadF9) M.floor_9 = { spawns: { default: { col: 1, row: 1 }, before_stairs: { col: 3, row: 3 } } };
      __pe4c.resetCalls();
      const res = await __pe4c.trig({ type: "TALK_NPC", npcId: "t4c_defeat" });
      await new Promise((ok) => setTimeout(ok, 300));
      if (cs.fakeSpawn && !hadF9) delete M.floor_9;
      const maxHp = (Sistem.getDerivedStats ? Sistem.getDerivedStats("sora").maxHp : null);
      return {
        from: from && from.mapId, res, point: __pe4c.lastPoint, starts: __pe4c.starts, calls: __pe4c.calls,
        pos: Roaming.getPosition(), screen: UI.getScreen(), seen: !!st.flags.SEEN_defeat,
        before: !!st.flags.T4C_BEFORE, after: !!st.flags.T4C_AFTER, checkpoint: st.world.checkpoint,
        party: st.world.activeParty.slice(), partyContext: st.world.partyContext, hp: st.roster.sora.hp, maxHp
      };
    }, c);
    const p = r.point || {};
    const okDest = p.mapId === c.want.mapId && (!c.want.mapType || p.mapType === c.want.mapType) && (!c.want.spawn || p.spawn === c.want.spawn);
    const lastStart = r.starts[r.starts.length - 1] || {};
    const okMove = r.screen === "ROAMING" && r.pos && r.pos.mapId === c.want.mapId && r.starts.length === 1 &&
      (lastStart.spawn || "default") === (p.spawn || "default");
    const okInfo = r.res.n === 1 && r.res.info.relocated === true && r.res.info.defeated === true && r.res.info.seen === false && r.res.info.played === true;
    const okFlow = r.before && !r.after && !r.seen && (r.calls.endSceneParty || 0) === 1 && (r.calls.getDefeatPoint || 0) === 1;
    const okSafe = (r.calls.enterSafeMap || 0) === c.safe;
    // Roaming.start sendiri juga membersihkan checkpoint saat meninggalkan Labirin (leaveMapCleanup): >= 1.
    const okDungeon = c.dungeon ? (r.calls.resetParty >= 1 && r.calls.clearCheckpoint >= 1 && r.checkpoint === null && r.partyContext === null)
      : (!r.calls.resetParty && !r.calls.clearCheckpoint);
    const okHp = r.maxHp ? r.hp === Math.max(1, Math.ceil(r.maxHp * 0.5)) : r.hp > 0;
    check("Kalah " + c.name + ": tujuan dari getDefeatPoint, pemain dipindah (Roaming.start 1×)", okDest && okMove, { from: r.from, point: p, pos: r.pos, starts: r.starts, screen: r.screen });
    check("Kalah " + c.name + ": done({relocated, defeated}) 1×, SEEN tidak dicatat, sisa adegan berhenti, endSceneParty 1×", okInfo && okFlow, { res: r.res, calls: r.calls, before: r.before, after: r.after, seen: r.seen });
    check("Kalah " + c.name + ": enterSafeMap " + c.safe + "×, " + (c.dungeon ? "resetParty + clearCheckpoint (checkpoint kosong, party bubar)" : "tanpa resetParty/clearCheckpoint") + ", HP 50% sekali",
      okSafe && okDungeon && okHp, { calls: r.calls, checkpoint: r.checkpoint, party: r.party, hp: r.hp, maxHp: r.maxHp });
  }

  console.log("   Cerita.play (onComplete) dan kalah lunak tetap seperti PE-4b");
  await H((cfg) => { UI.switchScreen("ROAMING"); Roaming.start(cfg); }, { mapType: "FLOOR", floor: 3, zone: 1 });
  await page.waitForFunction(() => { const s = Roaming.getState(); return s.active && !s.hold && !Cerita.isPlaying(); }, null, { timeout: 8000 });
  const t6b = await H(async () => {
    const r = { n: 0, info: null };
    Cerita.play("_t4c", "defeat", (info) => { r.n += 1; r.info = info; });
    for (let i = 0; i < 80 && !r.n; i++) await new Promise((ok) => setTimeout(ok, 100)); // layar hitam Mundur (P0 8.10) tampil 3 detik lebih dulu
    const soft = { n: 0, info: null };
    Cerita.play("_t4c", "defeat_soft", (info) => { soft.n += 1; soft.info = info; });
    await new Promise((ok) => setTimeout(ok, 400));
    return { r, pos: Roaming.getPosition(), soft, softFlag: !!Sistem.state.flags.T4C_SOFT_AFTER };
  });
  check("Cerita.play kalah tanpa nextLose: onComplete({relocated, defeated}) 1×, pindah ke village_3",
    t6b.r.n === 1 && t6b.r.info.relocated && t6b.r.info.defeated && t6b.pos && t6b.pos.mapId === "village_3", t6b);
  check("Kalah dengan nextLose: lanjut ke adegan nextLose, onComplete 1× (DONE)", t6b.soft.n === 1 && t6b.soft.info.ended === "DONE" && t6b.softFlag, t6b.soft);

  // ---------------------------------------------------------------- 7. runEnded
  console.log("7. runEnded (Ironman setelah PERMADEATH_ANNOUNCED)");
  const t7 = await H(async () => {
    Sistem.newGame("IRONMAN");
    Sistem.setFlag("PERMADEATH_ANNOUNCED", true);
    __pe4c.useTriggers([
      { event: "TALK_NPC", match: { npcId: "t4c_defeat" }, sceneId: "defeat", once: false },
      { event: "TALK_NPC", match: { npcId: "t4c" }, sceneId: "s_first", once: false }
    ]);
    const a = { n: 0, info: null };
    const b = { n: 0, info: null };
    Cerita.trigger({ type: "TALK_NPC", npcId: "t4c_defeat" }, (info) => { a.n += 1; a.info = info; });
    Cerita.trigger({ type: "TALK_NPC", npcId: "t4c" }, (info) => { b.n += 1; b.info = info; }); // antre
    await new Promise((ok) => setTimeout(ok, 400));
    const ended = !Sistem.state;
    return { a, b, ended };
  });
  check("Trigger: done({runEnded:true}) 1×, run berakhir", t7.ended && t7.a.n === 1 && t7.a.info.runEnded === true && t7.a.info.played === true, t7.a);
  check("Pemicu yang masih antre: { played:false, sceneId:null, runEnded:true } 1×",
    t7.b.n === 1 && t7.b.info.played === false && t7.b.info.sceneId === null && t7.b.info.runEnded === true, t7.b);
  const t7b = await H(async () => {
    Sistem.newGame("IRONMAN");
    Sistem.setFlag("PERMADEATH_ANNOUNCED", true);
    const r = { n: 0 };
    Cerita.play("_t4c", "defeat", () => { r.n += 1; });
    await new Promise((ok) => setTimeout(ok, 400));
    return { n: r.n, ended: !Sistem.state, playing: Cerita.isPlaying() };
  });
  check("Cerita.play: onComplete TIDAK dipanggil saat run berakhir (perilaku PE-4b)", t7b.ended && t7b.n === 0 && !t7b.playing, t7b);

  // Ironman SEBELUM flag: aturan kalah tanpa nextLose berlaku (seperti Standar).
  const t7c = await H(async () => {
    Sistem.newGame("IRONMAN");
    __pe4c.useTriggers([{ event: "TALK_NPC", match: { npcId: "t4c_defeat" }, sceneId: "defeat", once: false }]);
    UI.switchScreen("ROAMING");
    Roaming.start({ mapType: "FLOOR", floor: 3, zone: 1 });
    await new Promise((ok) => setTimeout(ok, 800));
    while (Cerita.isPlaying()) { Cerita.stop(); await new Promise((ok) => setTimeout(ok, 50)); }
    await new Promise((ok) => setTimeout(ok, 200));
    const res = await __pe4c.trig({ type: "TALK_NPC", npcId: "t4c_defeat" });
    await new Promise((ok) => setTimeout(ok, 300));
    return { res, alive: !!Sistem.state, pos: Roaming.getPosition() };
  });
  check("Ironman sebelum PERMADEATH_ANNOUNCED: kalah = pindah ke village_3 (run tidak berakhir), done 1×",
    t7c.alive && t7c.res.n === 1 && t7c.res.info.relocated && t7c.res.info.defeated && t7c.pos && t7c.pos.mapId === "village_3", t7c);

  // ---------------------------------------------------------------- 8. Potret & stress
  console.log("8. Potret: ekspresi tidak ada -> _normal -> kartu nama; makoto/masaru selalu _normal; stress diabaikan");
  await H(() => {
    Sistem.newGame("STANDARD");
    AeternaStory._t4c.portraits = [
      { type: "dialog", speaker: "Toma", portrait: "toma_marah", text: "a" },
      { type: "dialog", speaker: "Makoto", portrait: "makoto_senyum", text: "b" },
      { type: "dialog", speaker: "Masaru", portrait: "masaru_serius", text: "c" },
      { type: "dialog", speaker: "Asing", portrait: "zzz_senyum", text: "d" },
      { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "e" }
    ];
    window.__portraitRun = { n: 0 };
    Cerita.play("_t4c", "portraits", () => { __portraitRun.n += 1; });
  });
  const srcs = [];
  for (let i = 0; i < 5; i++) {
    await page.waitForTimeout(500); // teks 1 huruf sudah selesai diketik; file/cadangan potret sudah dimuat
    srcs.push(await H(() => { const p = document.getElementById("story-portrait"); return p.src.replace(location.origin + "/", "").slice(0, 40); }));
    await page.click("#story-next");
  }
  await page.waitForTimeout(200);
  check("toma_marah -> toma_normal.webp", srcs[0] === "assets/portraits/toma_normal.webp", srcs);
  check("makoto_senyum -> makoto_normal.webp; masaru_serius -> masaru_normal.webp", srcs[1] === "assets/portraits/makoto_normal.webp" && srcs[2] === "assets/portraits/masaru_normal.webp", srcs);
  check("Karakter tanpa file sama sekali -> kartu nama cadangan (SVG); ekspresi yang ada dipakai apa adanya",
    /^data:image\/svg/.test(srcs[3]) && srcs[4] === "assets/portraits/sora_serius.webp", srcs);
  const t8 = await H(async () => {
    const r = { n: 0 };
    Cerita.play("_t4c", "stress", () => { r.n += 1; });
    await new Promise((ok) => setTimeout(ok, 100));
    document.querySelector("#story-choices button").click();
    await new Promise((ok) => setTimeout(ok, 100));
    return { n: r.n, flag: !!Sistem.state.flags.T4C_STRESS_OK, portraitRun: __portraitRun.n };
  });
  check("Isian stress dan trust di naskah lama diabaikan tanpa galat; onComplete 1×", t8.n === 1 && t8.flag && t8.portraitRun === 1, t8);

  // ---------------------------------------------------------------- 9. Tombol uji & galat konsol
  check("Nol galat konsol sepanjang uji", consoleErrors.length === 0, consoleErrors);

  await browser.close();
  srv.close();
  const failed = results.filter((r) => !r.ok);
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " uji lulus");
  process.exit(failed.length ? 1 : 0);
})().catch((err) => { console.error(err); process.exit(1); });
