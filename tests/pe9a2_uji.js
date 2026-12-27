/* Uji otomatis PE-9a-2 (peta final Zona 1): floor_1 sampai floor_5, md_z1_1, dungeon_l5.
 * Isi peta, keterjangkauan, jalur wajib tanpa jebakan tersembunyi, sambungan dan titik muncul, penghadang, peti,
 * NPC, save lama di lantai, dan bersih-bersih rahasia peta.
 * Jalankan dari akar repo:  node tests/pe9a2_uji.js   (Playwright + Chromium; Cerita dan Tempur ditiru)
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };
const J = JSON.stringify;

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
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}

// Alat uji di halaman (window.__p).
function installTools() {
  const wait = (f, what) => new Promise((ok, no) => {
    const t0 = Date.now();
    const t = setInterval(() => {
      if (f()) { clearInterval(t); ok(); } else if (Date.now() - t0 > 12000) { clearInterval(t); no(new Error("lama: " + what)); }
    }, 15);
  });
  const P = window.__p = { wait, events: [], toasts: [], encs: [], quest: [], outcome: "WIN", played: null };
  Cerita.trigger = (e, done) => { P.events.push(Object.assign({}, e)); setTimeout(() => done({ played: P.played === e.type }), 0); };
  Cerita.checkQuestTriggers = (done) => setTimeout(() => done({ played: false }), 0);
  Tempur.start = (enc, onFinish) => { P.encs.push(enc); const o = P.outcome; setTimeout(() => onFinish({ outcome: o, expTotal: 0, coinsTotal: 0, drops: [] }, null), 0); };
  const toast0 = UI.toast;
  UI.toast = (m, t) => { P.toasts.push(String(m)); toast0(m, t); };
  P.clear = () => { P.events.length = 0; P.toasts.length = 0; P.encs.length = 0; };
  // FIX-3: kotak quest ditutup seperti pemain mengetuk "Lanjut".
  setInterval(() => { const b = document.getElementById("btn-quest-ok"); if (b) b.click(); }, 50);
  // FIX-3: balon obrolan diketuk sampai tertutup; kembalikan baris "Nama: teks".
  P.balloon = async () => {
    const out = [];
    while (Roaming.getTalkBalloon()) {
      const b = Roaming.getTalkBalloon();
      out.push(b.name + ": " + b.text);
      await new Promise((r) => setTimeout(r, 270));
      document.getElementById("talk-layer").click();
    }
    return out;
  };
  P.free = () => wait(() => { const s = Roaming.getState(); return s.active && !s.hold && !s.paused; }, "kendali peta");
  P.at = () => { const p = Roaming.getPosition(); return p && [p.mapId, p.col, p.row].join("|"); };
  P.go = async (cfg) => { UI.switchScreen("ROAMING"); Roaming.start(cfg); await P.free(); };
  P.fresh = () => { UI.closeModal(); Sistem.newGame("STANDARD"); P.outcome = "WIN"; P.played = null; P.clear(); };
  P.obj = (id) => Roaming.getMapInfo().objects.find((o) => o.id === id);
  P.use = async (id, ctx) => { if (!Roaming._test.useObject(id, ctx)) throw new Error("objek tidak ada: " + id); await new Promise((r) => setTimeout(r, 40)); await P.free(); };
  P.still = async () => { await new Promise((r) => setTimeout(r, 60)); await wait(() => !Roaming.getRenderStats().player.moving, "berhenti"); };
  const CODE = { UP: "ArrowUp", DOWN: "ArrowDown", LEFT: "ArrowLeft", RIGHT: "ArrowRight" };
  P.press = (dir) => { window.dispatchEvent(new KeyboardEvent("keydown", { code: CODE[dir] })); window.dispatchEvent(new KeyboardEvent("keyup", { code: CODE[dir] })); };
  P.step = async (dir, n) => { for (let i = 0; i < (n || 1); i++) { P.press(dir); await P.still(); } };
  P.tap = (c, r) => {
    const cv = document.getElementById("roaming-canvas");
    const b = cv.getBoundingClientRect(), cam = Roaming.getRenderStats().camera, k = b.width / 720;
    cv.dispatchEvent(new PointerEvent("pointerdown", { clientX: b.left + ((c + 0.5) * 64 - cam.x) * k, clientY: b.top + ((r + 0.5) * 64 - cam.y) * k, bubbles: true, button: 0 }));
  };
  P.sheet = () => { const p = document.getElementById("panel-confirm"); return p && !p.hidden && !document.getElementById("modal-root").hidden ? p.querySelector("p").textContent : null; };
  P.answer = (label) => Array.from(document.querySelectorAll("#panel-confirm button")).find((b) => b.textContent === label).click();
  // Jarak langkah dari (c,r) ke semua sel, aturan sama dengan mesin: beda tingkat hanya lewat tangga (sel bawah
  // tangga <-> sel di utaranya). opts.gone = jenis objek yang dianggap hilang; opts.ban = ["c|r", ...] sel terlarang.
  P.dist = (c0, r0, opts) => {
    const m = Roaming.getMapInfo(), gone = (opts && opts.gone) || [], ban = new Set((opts && opts.ban) || []);
    const open = m.walkable.map((l) => l.split("").map((x) => x === "."));
    m.objects.forEach((o) => { if (o.solid && gone.includes(o.type)) open[o.r][o.c] = true; });
    const st = new Set(m.stairs.map((s) => s.c + "|" + s.r)), d = open.map((l) => l.map(() => -1)), q = [[c0, r0]];
    d[r0][c0] = 0;
    for (let i = 0; i < q.length; i++) {
      const [c, r] = q[i];
      for (const [x, y] of [[c, r - 1], [c, r + 1], [c - 1, r], [c + 1, r]]) {
        if (y < 0 || x < 0 || y >= m.h || x >= m.w || !open[y][x] || d[y][x] >= 0 || ban.has(x + "|" + y)) continue;
        const h0 = +m.heights[r][c], h1 = +m.heights[y][x];
        if (h0 !== h1 && !(y === r - 1 && h1 === h0 + 1 && st.has(c + "|" + r)) && !(y === r + 1 && h0 === h1 + 1 && st.has(x + "|" + y))) continue;
        d[y][x] = d[r][c] + 1; q.push([x, y]);
      }
    }
    return d;
  };
  P.GATES = ["BLOCKER", "BOSS", "DOOR"];
  // Jarak ke objek = jarak ke sel sebelahnya yang setingkat dan tercapai (-1 = tidak tercapai).
  P.near = (d, o) => { const m = Roaming.getMapInfo(); const v = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([x, y]) => [o.c + x, o.r + y]).filter(([x, y]) => d[y] && d[y][x] >= 0 && m.heights[y][x] === m.heights[o.r][o.c]).map(([x, y]) => d[y][x]); return v.length ? Math.min(...v) : -1; };
  P.flags = (o) => Object.keys(o).forEach((k) => Sistem.setFlag(k, o[k]));
  P.ins = (n) => { Sistem.state.roster.sora.stats.ins = n; };
}

(async () => {
  const srv = await startServer();
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await require("./bantu_uji_umum.js").kendaliKetuk(page);
  const errors = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  const missing = new Set();
  // Tiga berkas jingle (D119) boleh belum ada; keberadaannya memang ditanyakan. Berkas lain tetap wajib ada.
  page.on("response", (r) => { if (r.status() === 404 && !/favicon|\/assets\/sfx\/(victory|defeat|quest_done)\.ogg$/.test(r.url())) missing.add(new URL(r.url()).pathname); });
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  await page.goto(base + "index.html");
  await page.waitForFunction(() => window.Sistem && window.Tempur && window.Roaming && window.AeternaData && window.UI);
  await page.evaluate(installTools);
  const ev = (fn, a) => page.evaluate(fn, a === undefined ? null : a);

  // Isi yang diminta: [id, jenis, isian yang harus sama persis].
  const w = (n, level, tier) => Object.assign({ speciesId: "mon_z1_" + n, level }, tier ? { tier } : {});
  const items = (...a) => a.map(([id, qty]) => ({ id, qty }));
  const chest = (id, loot) => [id, "CHEST", { loot }];
  const mat = (id, materialId) => [id, "MATERIAL", { materialId: materialId || "mat_z1_u", qty: 1 }];
  const trapHp = (id, damage, insightReq) => [id, "TRAP", { mode: "HP", damage, insightReq, visible: undefined }];
  const trapWave = (id, waves, insightReq) => [id, "TRAP", { mode: "WAVE", waves, insightReq, visible: undefined, confirmText: undefined }];
  // PE-9c: peti jebakan (chestId, tanpa insightReq) dan isi baru tiap lantai (teks, letak, dan aturannya di pe9c_uji.js).
  const trapChest = (id, waves, chestId) => [id, "TRAP", { mode: "WAVE", waves, chestId, insightReq: undefined, visible: undefined, confirmText: undefined }];
  const nine = (f, o) => [chest("obj_chest_f" + f + "_3", o.chest)].concat(
    o.glints.map((loot, i) => ["obj_glint_f" + f + "_" + (i + 1), "MATERIAL", { loot }]), o.insc.map((prop, i) => ["obj_insc_f" + f + "_" + (i + 1), "INSCRIPTION", { prop }]),
    Array.from({ length: o.mons }, (_, i) => ["obj_mon_f" + f + "_" + (i + 1), "MONSTER", {}]), o.npcs.map((id) => [id, "NPC", { charId: id.replace(/_f\d_\d$/, "") }]),
    f < 5 ? [["obj_door_f" + f + "_1", "DOOR", { openFlag: "F" + f + "_SHORTCUT_OPEN" }], ["obj_switch_f" + f + "_1", "SWITCH", { setFlag: "F" + f + "_SHORTCUT_OPEN" }]] : [["obj_camp_5", "CAMP", {}]],
    f === 3 || f === 4 ? [["obj_ruin_f" + f + "_1", "INSCRIPTION", { prop: "z1_rock_l", mark: false }]] : []);
  const RESCUE = { reqFlag: "SEEN_z1_f1_plains_adapt", hideFlag: "SEEN_z1_f1_plains_rescue", charId: "npc_player" };
  const SPEC = {
    floor_1: { type: "FLOOR", floor: 1, arena: "z1_plains", danger: false, spawns: ["default", "from_town", "from_above"], ids: [
      ["obj_down_1", "STAIRS_DOWN", { reqFlag: undefined }],
      ["obj_stairs_1", "STAIRS_NEXT", { reqFlag: "SEEN_z1_f1_plains_rescue", lockedText: "Terdengar teriakan minta tolong dari sisi timur padang. Lebih baik kuperiksa dulu sebelum naik ke Lantai 2." }],
      ["obj_block_f1", "BLOCKER", { speciesId: "mon_z1_wolf", reqFlag: undefined, showFlag: "SEEN_z1_f1_plains_adapt", hideFlag: "SEEN_z1_f1_plains_rescue" }],
      chest("obj_chest_f1_1", { coins: 45, items: items(["potion", 1]), materials: items(["mat_z1_u", 1]) }),
      mat("obj_mat_f1_1"), mat("obj_mat_f1_2"), trapHp("obj_trap_f1_1", 15, 8),
      ["npc_player_f1_1", "NPC", Object.assign({ talk: ["Tolong! Serigala-serigala itu mengepung jalur mundur kami!", "Jangan mendekat tanpa senjata siap—mereka menyerang bersamaan!"] }, RESCUE)],
      ["npc_player_f1_2", "NPC", Object.assign({ talk: ["Kakiku gemetar... aku tidak menyangka rasa sakitnya senyata ini.", "Kalau kau mau menolong, hati-hati dengan serigala di depan itu!"] }, RESCUE)],
      ["npc_player_f1_3", "NPC", Object.assign({ talk: ["Kami cuma mau mundur ke Firstbell, tapi mereka langsung memotong jalan!", "Cepat, habisi mereka sebelum kami kehabisan napas!"] }, RESCUE)],
      chest("obj_chest_f1_2", { coins: 25, items: items(["bandage", 1]) }),
      ...nine(1, { chest: { materials: items(["mat_z1_u", 2]) }, glints: [{ coins: 15 }, { items: items(["potion", 1]) }, { items: items(["bandage", 1]) }], insc: ["z1_fence", "z1_barrel", "z1_rock_l"], mons: 5, npcs: ["npc_guard_f1_1", "npc_villager_f1_1", "npc_player_f1_4", "npc_player_f1_5"] })] },
    floor_2: { type: "FLOOR", floor: 2, arena: "z1_forest", danger: false, spawns: ["default", "from_below", "from_above", "from_village"], ids: [
      ["obj_down_2", "STAIRS_DOWN", { reqFlag: undefined }], ["obj_vgate_2", "VILLAGE_GATE", {}],
      ["obj_stairs_2", "STAIRS_NEXT", { reqFlag: "F2_PASS_CLEARED", lockedText: "Jalur menuju tangga Lantai 3 masih dihadang Penjarah Padang." }],
      ["obj_block_f2", "BLOCKER", { speciesId: "mon_z1_raider", reqFlag: undefined, showFlag: undefined, hideFlag: "F2_PASS_CLEARED", lockedText: "Tiga Penjarah Padang menghadang celah bukit utara. Sebaiknya aku cari tahu dulu situasinya di Desa Singgah Lantai 2." }],
      chest("obj_chest_f2_1", { coins: 65, items: items(["antidote", 1]) }), chest("obj_chest_f2_2", { gear: ["off_z1_c_shield"] }),
      mat("obj_mat_f2_1"), mat("obj_mat_f2_2"), mat("obj_mat_f2_3"), trapHp("obj_trap_f2_1", 20, 8),
      // Kartu Contoh Lantai 2 (isi lengkapnya diperiksa di lantai2_uji.js).
      chest("obj_chest_f2_3", { coins: 40, items: items(["potion", 1]) }), ["obj_glint_f2_1", "MATERIAL", { loot: { coins: 20 } }],
      ["obj_glint_f2_2", "MATERIAL", { loot: { items: items(["potion", 1]) } }], ["obj_glint_f2_3", "MATERIAL", { loot: { items: items(["antidote", 1]) } }],
      ["obj_door_f2_1", "DOOR", { openFlag: "F2_SHORTCUT_OPEN" }], ["obj_switch_f2_1", "SWITCH", { setFlag: "F2_SHORTCUT_OPEN" }],
      ["obj_insc_f2_1", "INSCRIPTION", { prop: "z1_fence" }], ["obj_insc_f2_2", "INSCRIPTION", { prop: "z1_crate" }], ["obj_insc_f2_3", "INSCRIPTION", { prop: "z1_rock_s" }],
      ["npc_guard_f2_1", "NPC", { charId: "npc_guard" }], ["npc_villager_f2_1", "NPC", { charId: "npc_villager" }], ["npc_player_f2_3", "NPC", { charId: "npc_player" }], ["npc_player_f2_4", "NPC", { charId: "npc_player" }],
      ...Array.from({ length: 10 }, (_, i) => ["obj_mon_f2_" + (i + 1), "MONSTER", {}])] },
    floor_3: { type: "FLOOR", floor: 3, arena: "z1_forest", danger: false, spawns: ["default", "from_below", "from_above", "from_village", "from_dungeon"], ids: [
      ["obj_down_3", "STAIRS_DOWN", { reqFlag: undefined }], ["obj_vgate_3", "VILLAGE_GATE", {}], ["obj_mdgate_1", "MD_GATE", { mdId: "md_z1_1" }],
      ["obj_stairs_3", "STAIRS_NEXT", { reqFlag: "F3_PATH_CLEARED", lockedText: "Tangga menuju Lantai 4 masih tertutup oleh monster di celah akar utara." }],
      ...["obj_door_f3_2", "obj_door_f3_3"].map((i) => [i, "DOOR", { openFlag: "F3_PATH_CLEARED", lockedText: "Jalan ini masih terpalang dari sisi seberang." }]),
      ["obj_block_f3", "BLOCKER", { speciesId: "mon_z1_raider", reqFlag: undefined, showFlag: undefined, hideFlag: "F3_PATH_CLEARED", lockedText: "Celah akar utara tertutup kabut dan dijaga kawanan monster. Terlalu berisiko menerobos sendirian tanpa persiapan dari desa." }],
      chest("obj_chest_f3_1", { coins: 90, items: items(["potion", 1], ["bandage", 1]) }), chest("obj_chest_f3_2", { materials: items(["mat_z1_e", 1]) }),
      mat("obj_mat_f3_1"), mat("obj_mat_f3_2"), mat("obj_mat_f3_3"),
      trapChest("obj_trap_f3_1", [[w("raider", 3), w("raider", 3)], [w("wolf", 3), w("raider", 3)]], "obj_chest_f3_2"), trapHp("obj_trap_f3_2", 25, 10),
      ...nine(3, { chest: { coins: 50, items: items(["antidote", 1], ["revive_item", 1]) }, glints: [{ coins: 25 }, { items: items(["potion", 1]) }, { items: items(["bandage", 1]) }], insc: ["z1_tree_b", "z1_barrel", "z1_bush"], mons: 10, npcs: ["npc_guard_f3_1", "npc_villager_f3_1", "npc_player_f3_1", "npc_player_f3_2"] })] },
    floor_4: { type: "FLOOR", floor: 4, arena: "z1_plains", danger: false, spawns: ["default", "from_below", "from_above", "from_village"], ids: [
      ["obj_down_4", "STAIRS_DOWN", { reqFlag: undefined }], ["obj_vgate_4", "VILLAGE_GATE", {}],
      ["obj_stairs_4", "STAIRS_NEXT", { reqFlag: "F4_GATE_CLEARED", lockedText: "Gerbang reruntuhan menuju tangga Lantai 5 masih diduduki monster." }],
      ["obj_block_f4", "BLOCKER", { speciesId: "mon_z1_sentinel", reqFlag: undefined, showFlag: undefined, hideFlag: "F4_GATE_CLEARED", lockedText: "Penjaga Batu Lonceng dan para Penjarah menutup lengkungan gerbang utara. Sebaiknya aku ke Desa Singgah dulu dan atur rencana." }],
      chest("obj_chest_f4_1", { coins: 120, items: items(["smoke_bomb", 1], ["potion", 1]) }), chest("obj_chest_f4_2", { gear: ["acc_z1_u_acc"] }),
      mat("obj_mat_f4_1"), mat("obj_mat_f4_2"), mat("obj_mat_f4_3", "mat_z1_e"),
      trapChest("obj_trap_f4_1", [[w("wolf", 4), w("wolf", 4)], [w("sentinel", 4), w("raider", 4)]], "obj_chest_f4_2"), trapHp("obj_trap_f4_2", 30, 10),
      ...nine(4, { chest: { coins: 60, items: items(["bandage", 1]) }, glints: [{ coins: 30 }, { items: items(["potion", 1]) }, { items: items(["antidote", 1]) }], insc: ["z1_arch", "z1_crate", "z1_fence"], mons: 10, npcs: ["npc_guard_f4_1", "npc_villager_f4_1", "npc_player_f4_1", "npc_player_f4_2"] })] },
    floor_5: { type: "FLOOR", floor: 5, arena: "z1_plains", danger: false, light: "DUSK", spawns: ["default", "from_below", "from_above", "from_dungeon"], ids: [
      ["obj_down_5", "STAIRS_DOWN", { reqFlag: undefined }], ["obj_dgate_5", "DUNGEON_GATE", { floor: 5 }],
      ["obj_stairs_5", "STAIRS_NEXT", { reqFlag: "L5_BOSS_CLEARED", lockedText: "Gerbang batu kuno di utara masih menyala mengancam. Lebih baik kutuntaskan urusan di sana bersama yang lain sebelum naik ke Lantai 6." }],
      chest("obj_chest_f5_1", { coins: 140, items: items(["potion", 1], ["bandage", 1], ["revive_item", 1]) }), chest("obj_chest_f5_2", { materials: items(["mat_z1_u", 2]) }),
      mat("obj_mat_f5_1"), mat("obj_mat_f5_2"), mat("obj_mat_f5_3", "mat_z1_e"),
      trapChest("obj_trap_f5_1", [[w("wolf", 5), w("wolf", 5)], [w("wolf", 5, "ELITE"), w("wolf", 5)]], "obj_chest_f5_1"), trapHp("obj_trap_f5_2", 35, 10),
      ...nine(5, { chest: { coins: 70, items: items(["antidote", 1]) }, glints: [{ coins: 35 }, { items: items(["potion", 1]) }, { items: items(["bandage", 1]) }, { materials: items(["mat_z1_u", 1]) }], insc: ["z1_rock_l", "z1_rock_s", "z1_barrel"], mons: 5, npcs: ["npc_player_f5_1", "npc_player_f5_2", "npc_player_f5_3", "npc_player_f5_4"] }),
      ["kensei", "NPC", { charId: "kensei", hideFlag: "L5_BOSS_CLEARED", talk: ["Semua dua belas orang sudah di posisi masing-masing.", "Begitu perlengkapanmu siap, sentuh gerbang batu itu dan pilih regu intimu."] }],
      ["shiori", "NPC", { charId: "shiori", hideFlag: "L5_BOSS_CLEARED", talk: ["Pastikan potion dan penawar racunmu cukup. Tidak ada titik istirahat di dalam sana.", "Sentuh gerbangnya kapan pun kau siap, Sora."] }]] },
    md_z1_1: { type: "MINI_DUNGEON", floor: 3, arena: "z1_dungeon", danger: false, spawns: ["default"], ids: [
      ["obj_portal_md1_in", "PORTAL_EXIT", { showFlag: undefined }], ["obj_portal_md1", "PORTAL_EXIT", { showFlag: undefined }],
      ["obj_mboss_md1", "BOSS", { speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 5, breakGauge: 5, customName: "Kepala Penjarah" }],
      chest("obj_chest_md1_1", { coins: 120, materials: items(["mat_z1_l", 1]) }), mat("obj_mat_md1_1"), mat("obj_mat_md1_2"),
      trapWave("obj_trap_md1_1", [[w("raider", 3), w("raider", 3)], [w("raider", 3, "ELITE")]], 10), trapHp("obj_trap_md1_2", 25, 10),
      ["obj_mon_md1_1", "MONSTER", { guard: true }], ["obj_mon_md1_2", "MONSTER", {}], ["obj_insc_md1_1", "INSCRIPTION", { prop: "z1_rock_l", lockedText: "Coretan kasar di batu: \"Pergi saja. Sarang ini bukan buat pendatang.\"" }]] },
    dungeon_l5: { type: "DUNGEON_L5", floor: 5, arena: "z1_dungeon", spawns: ["default"], ids: [
      ["obj_portal_d5", "PORTAL_EXIT", { showFlag: "L5_BOSS_CLEARED" }],
      ["obj_mboss_d5", "BOSS", { speciesId: "mon_z1_sentinel", tier: "MINI_BOSS", level: 6, customName: "Penjaga Lonceng Tua" }],
      ["obj_boss_d5", "BOSS", { bossId: "eboss_l5", arenaId: "z1_boss" }],
      ["obj_door_d5", "DOOR", { openFlag: "L5_GATEKEEPER_CLEARED", lockedText: "Pintu batu raksasa ini terkunci rapat. Penjaga di depannya harus dijatuhkan lebih dulu." }],
      chest("obj_chest_d5_1", { coins: 150, items: items(["potion", 2], ["bandage", 1]) }), chest("obj_chest_d5_2", { materials: items(["mat_z1_e", 1], ["mat_z1_u", 2]) }),
      mat("obj_mat_d5_1"), mat("obj_mat_d5_2"),
      trapWave("obj_trap_d5_1", [[w("wolf", 5), w("wolf", 5)], [w("wolf", 5), w("raider", 5)]]),
      trapWave("obj_trap_d5_2", [[w("raider", 5), w("raider", 5)], [w("wolf", 6, "ELITE"), w("wolf", 6)]])] }
  };
  const IDS = Object.keys(SPEC);
  const maps = await ev(() => { const o = {}; Object.keys(AeternaMaps).filter((k) => !/^(test_|LEGEND)/.test(k)).forEach((k) => { o[k] = AeternaMaps[k]; }); return JSON.parse(JSON.stringify(o)); });

  // ------------------------------------------------------------------ A-F: data
  console.log("A-F. Isi peta");
  // Enam peta PE-9b diperiksa di pe9b_uji.js; sembilan peta kota dan desa di kota_uji.js. Di sini hanya dipastikan tidak
  // ada peta lain.
  const PE9B = ["floor_6", "floor_7", "floor_8", "floor_9", "md_z1_2", "labyrinth_l10"];
  const SAFE = ["town_z1", "village_2", "village_3", "village_4", "village_6", "village_7", "village_8", "village_9", "village_9_hall"];
  check("Tepat 7 peta final PE-9a-2, 6 peta PE-9b, dan 9 peta kota dan desa termuat", J(Object.keys(maps).sort()) === J(IDS.concat(PE9B, SAFE).sort()), Object.keys(maps));
  const LIMIT = { FLOOR: 96, MINI_DUNGEON: 38, DUNGEON_L5: 48 };
  IDS.forEach((id) => {
    const m = maps[id], s = SPEC[id], bad = [], all = m.objects.map((o) => Object.assign({ type: o.kind }, o)).concat(m.npcs.map((n) => Object.assign({ type: "NPC" }, n)));
    const need = (ok, what) => { if (!ok) bad.push(what); };
    need(m.id === id && m.mapType === s.type && m.zone === 1 && m.floor === s.floor, "kepala");
    need(m.arenaId === s.arena && m.danger === (s.danger !== undefined ? s.danger : s.type !== "DUNGEON_L5"), "arena/danger");
    need(m.w <= LIMIT[s.type] && m.h <= LIMIT[s.type], "ukuran");
    if (s.type === "FLOOR") {
      need(m.bgm === "explore" && m.light === (s.light || "DAY"), "bgm/light");
      need(m.backdrop.sky === "z1_sky" && m.backdrop.far === "z1_far" && m.backdrop.fg.includes("z1_fg_grass") && m.backdrop.fg.some((x) => /branch/.test(x)), "backdrop");
      need(new Set(m.heights.join("")).size >= 2 && m.stairs.length > 0, "tingkat");
    } else need(m.bgm === "dungeon" && m.light === "DUNGEON" && /k/.test(m.tiles.join("")) && /K/.test(m.tiles.join("")), "dungeon");
    need(J(Object.keys(m.spawns).sort()) === J(s.spawns.slice().sort()), "titik muncul");
    need(J(all.map((o) => o.id).sort()) === J(s.ids.map((x) => x[0]).sort()), "daftar ID");
    s.ids.forEach(([oid, type, props]) => {
      const o = all.find((x) => x.id === oid) || {};
      need(o.type === type, oid + " jenis");
      Object.keys(props).forEach((k) => need(J(o[k]) === J(props[k]), oid + "." + k));
    });
    check(id + " (" + m.w + " x " + m.h + "): kepala, titik muncul, dan semua objek sesuai isian, tiap ID tepat sekali", !bad.length, bad);
  });
  const allIds = [].concat(...IDS.map((k) => maps[k].objects.concat(maps[k].npcs).map((o) => o.id)));
  check("ID tidak berulang antar peta", new Set(allIds).size === allIds.length);
  const texts = []; (function walk(x) { if (typeof x === "string") texts.push(x); else if (x && typeof x === "object") Object.keys(x).forEach((k) => { if (["name", "talk", "lockedText", "fallbackText", "confirmText", "customName", "useText"].includes(k) || Array.isArray(x)) walk(x[k]); else if (typeof x[k] === "object") walk(x[k]); }); })(IDS.map((k) => ({ name: maps[k].name, objects: maps[k].objects, npcs: maps[k].npcs })));
  const SECRET = /jebakan|insight|tersembunyi|rahasia|hidden|mini dungeon|prasasti/i;
  check("Tidak ada teks peta yang menyebut jebakan, hidden dungeon, atau Insight; md_z1_1 hanya punya coretan kartu PE-9c", texts.length > 20 && !texts.some((t) => SECRET.test(t)) && maps.md_z1_1.objects.filter((o) => o.type === "INSCRIPTION").map((o) => o.id).join() === "obj_insc_md1_1", texts.filter((t) => SECRET.test(t)));

  // ------------------------------------------------------------------ Jalur
  console.log("Keterjangkauan dan jalur");
  const reach = await ev((ids) => ids.map((id) => [id, Roaming.checkReachability(id)]), IDS);
  reach.forEach(([id, r]) => check(id + ": semua sel, tangga, dan objek terjangkau", r && r.ok && r.reached === r.passable && !r.objectsBad.length && !r.stairsBad.length, r));

  // Jalur wajib: [titik awal (spawn), tujuan (objek) ...]; penghadang, bos, dan pintu dianggap hilang.
  const ROUTES = {
    floor_1: [["from_town", "obj_stairs_1"], ["from_town", "obj_block_f1"], ["default", "obj_block_f1"], ["from_above", "obj_down_1"], ["from_above", "obj_block_f1"]],
    floor_2: [["from_below", "obj_vgate_2"], ["default", "obj_vgate_2"], ["from_below", "obj_stairs_2"], ["from_village", "obj_block_f2"], ["from_village", "obj_stairs_2"], ["from_above", "obj_vgate_2"], ["from_above", "obj_down_2"], ["from_village", "obj_down_2"]],
    floor_3: [["from_below", "obj_vgate_3"], ["default", "obj_vgate_3"], ["from_below", "obj_stairs_3"], ["from_village", "obj_block_f3"], ["from_village", "obj_stairs_3"], ["from_village", "obj_mdgate_1"], ["from_dungeon", "obj_vgate_3"], ["from_above", "obj_vgate_3"], ["from_above", "obj_down_3"], ["from_dungeon", "obj_stairs_3"]],
    floor_4: [["from_below", "obj_vgate_4"], ["default", "obj_vgate_4"], ["from_below", "obj_stairs_4"], ["from_village", "obj_block_f4"], ["from_village", "obj_stairs_4"], ["from_above", "obj_vgate_4"], ["from_above", "obj_down_4"]],
    floor_5: [["from_below", "obj_dgate_5"], ["default", "obj_dgate_5"], ["from_dungeon", "obj_stairs_5"], ["from_below", "obj_stairs_5"], ["from_above", "obj_down_5"], ["from_above", "obj_dgate_5"]],
    md_z1_1: [["default", "obj_mboss_md1"], ["default", "obj_portal_md1"], ["default", "obj_portal_md1_in"]]
  };
  const paths = await ev(async (routes) => {
    const P = __p, out = {}; P.fresh();
    // Jebakan peti (chestId) berpetak sama dengan petinya yang padat: tidak bisa terinjak, hanya lewat konfirmasi.
    const chestTraps = {}; Object.keys(routes).forEach((id) => { chestTraps[id] = AeternaMaps[id].objects.filter((o) => o.type === "TRAP" && o.chestId).map((o) => o.id); });
    for (const id of Object.keys(routes)) {
      // Penghadang dan NPC Lantai 1 tampil; gerbang mini dungeon tampil.
      Sistem.setFlag("SEEN_z1_f1_plains_adapt", true); Sistem.devUnlockMiniDungeon("md_z1_1");
      await P.go({ mapId: id }); const m = Roaming.getMapInfo(), traps = m.objects.filter((o) => o.type === "TRAP" && !chestTraps[id].includes(o.id)), ban = traps.map((t) => t.c + "|" + t.r);
      out[id] = routes[id].map(([a, b]) => {
        const s = m.spawns[a], goal = P.obj(b), d = P.dist(s.c, s.r, { gone: P.GATES }), free = P.near(d, goal), safe = P.near(P.dist(s.c, s.r, { gone: P.GATES, ban }), goal);
        // Selisih = langkah tambahan bila pemain sengaja lewat sel jebakan.
        const extra = traps.map((t) => d[t.r][t.c] < 0 ? -1 : d[t.r][t.c] + P.near(P.dist(t.c, t.r, { gone: P.GATES }), goal) - free);
        return { route: a + " -> " + b, free, safe, extra };
      });
      // Jebakan tidak pernah satu-satunya jalan: dengan sel jebakan ditutup semua sel lain tetap tercapai.
      const s = m.spawns.default, d0 = P.dist(s.c, s.r, { gone: P.GATES }), d1 = P.dist(s.c, s.r, { gone: P.GATES, ban }); let lost = 0;
      d0.forEach((l, r) => l.forEach((v, c) => { if (v >= 0 && d1[r][c] < 0 && !ban.includes(c + "|" + r)) lost++; })); out[id].lost = lost; out["lost_" + id] = lost;
    }
    return out;
  }, ROUTES);
  Object.keys(ROUTES).forEach((id) => {
    check(id + ": jalur wajib tidak melewati jebakan tersembunyi (paling dekat menyimpang " + Math.min(...paths[id].map((p) => Math.min(...p.extra))) + " langkah)", paths[id].every((p) => p.free > 0 && p.safe === p.free && p.extra.every((x) => x >= 6)), paths[id]);
    check(id + ": tiap sel jebakan punya jalan memutar", paths["lost_" + id] === 0, paths["lost_" + id]);
  });

  // Penghadang, bos, dan pintu benar-benar menutup jalan.
  const gates = await ev(async () => {
    const P = __p, out = {};
    const blocked = async (map, from, target, others) => { await P.go({ mapId: map }); const s = Roaming.getMapInfo().spawns[from]; return [P.near(P.dist(s.c, s.r, { gone: others || [] }), P.obj(target)) < 0, P.near(P.dist(s.c, s.r, { gone: P.GATES }), P.obj(target)) >= 0]; };
    P.fresh();
    for (const f of [2, 3, 4]) { out["f" + f] = await blocked("floor_" + f, "from_village", "obj_stairs_" + f); out["v" + f] = [(await blocked("floor_" + f, "from_below", "obj_vgate_" + f))[0]]; }
    P.flags({ F2_PASS_CLEARED: true, F3_PATH_CLEARED: true, F4_GATE_CLEARED: true });
    for (const f of [2, 3, 4]) out["o" + f] = [(await blocked("floor_" + f, "from_village", "obj_stairs_" + f))[0], P.obj("obj_block_f" + f).visible];
    P.fresh(); await P.go({ mapId: "floor_1" }); const st = () => ["obj_block_f1", "npc_player_f1_1", "npc_player_f1_2", "npc_player_f1_3"].map((i) => P.obj(i).visible);
    out.f1 = [st()]; Sistem.setFlag("SEEN_z1_f1_plains_adapt", true); await P.go({ mapId: "floor_1" }); out.f1.push(st());
    out.f1way = [(await blocked("floor_1", "from_town", "obj_stairs_1"))[0], (await blocked("floor_1", "from_above", "obj_down_1"))[0]];
    Sistem.setFlag("SEEN_z1_f1_plains_rescue", true); await P.go({ mapId: "floor_1" }); out.f1.push(st());
    P.fresh(); out.md = [await blocked("md_z1_1", "default", "obj_portal_md1"), await blocked("md_z1_1", "default", "obj_chest_md1_1")];
    out.mdIn = await blocked("md_z1_1", "default", "obj_portal_md1_in"); await P.go({ mapId: "dungeon_l5" }); out.dIn = [P.obj("obj_portal_d5_in") === undefined, P.obj("obj_portal_d5").visible];
    out.d5 = [await blocked("dungeon_l5", "default", "obj_door_d5"), await blocked("dungeon_l5", "default", "obj_boss_d5", ["BOSS"]), await blocked("dungeon_l5", "default", "obj_portal_d5", ["DOOR"])];
    out.d5boss = await ev2("obj_portal_d5");
    async function ev2(t) { await P.go({ mapId: "dungeon_l5" }); const s = Roaming.getMapInfo().spawns.default, b = P.obj("obj_boss_d5"), g = P.obj("obj_mboss_d5"), m = P.dist(s.c, s.r, { gone: P.GATES, ban: [b.c + "|" + b.r] }), n = P.dist(s.c, s.r, { gone: P.GATES, ban: [g.c + "|" + g.r] }); return [P.near(m, P.obj(t)), P.near(n, P.obj("obj_door_d5"))]; }
    // Dua Trap Zone di jalur wajib.
    const s = Roaming.getMapInfo().spawns.default; out.tz = ["obj_trap_d5_1", "obj_trap_d5_2"].map((i) => { const t = P.obj(i); return P.near(P.dist(s.c, s.r, { gone: P.GATES, ban: [t.c + "|" + t.r] }), P.obj("obj_mboss_d5")); });
    // Pintu terbuka oleh flag.
    out.door = [P.obj("obj_door_d5").solid]; Sistem.setFlag("L5_GATEKEEPER_CLEARED", true); await P.go({ mapId: "dungeon_l5" }); out.door.push(P.obj("obj_door_d5").solid);
    return out;
  });
  check("Penghadang Lantai 2-4 menutup jalan dari desa ke tangga, tidak menutup desa; hilang setelah flag", [2, 3, 4].every((f) => J(gates["f" + f]) === "[true,true]" && J(gates["v" + f]) === "[false]" && J(gates["o" + f]) === "[false,false]"), gates);
  check("Lantai 1: penghadang dan tiga pemain tampil hanya di antara dua flag; tangga dan gerbang kota tidak tertutup", J(gates.f1) === J([[false, false, false, false], [true, true, true, true], [false, false, false, false]]) && J(gates.f1way) === "[false,false]", [gates.f1, gates.f1way]);
  check("md_z1_1: mini bos menutup peti dan portal dalam; portal masuk terjangkau sebelum bos", J(gates.md) === "[[true,true],[true,true]]" && gates.mdIn[0] === false, gates);
  check("dungeon_l5: penjaga menutup pintu, pintu menutup bos, bos menutup portal; tanpa portal masuk, portal dalam tersembunyi", J(gates.d5) === "[[true,true],[true,true],[true,true]]" && J(gates.d5boss) === "[-1,-1]" && J(gates.dIn) === "[true,false]", gates);
  check("dungeon_l5: kedua Trap Zone di jalur wajib; pintu terbuka dengan L5_GATEKEEPER_CLEARED", J(gates.tz) === "[-1,-1]" && J(gates.door) === "[true,false]", [gates.tz, gates.door]);

  // ------------------------------------------------------------------ Sambungan
  console.log("Sambungan peta");
  const link = await ev(async () => {
    const P = __p, out = {}; P.fresh();
    const land = (sp) => { const m = Roaming.getMapInfo(), p = Roaming.getPosition(), s = m.spawns[sp]; return m.mapId + ":" + (p.col === s.c && p.row === s.r ? sp : p.col + "," + p.row); };
    const FL = ["SEEN_z1_f1_plains_rescue", "F2_PASS_CLEARED", "F3_PATH_CLEARED", "F4_GATE_CLEARED", "L5_BOSS_CLEARED"];
    // Tangga terkunci sebelum flag.
    out.locked = [];
    for (let f = 1; f <= 5; f++) { await P.go({ mapId: "floor_" + f }); P.clear(); await P.use("obj_stairs_" + f); out.locked.push(Roaming.getState().mapId === "floor_" + f && P.toasts.includes(AeternaMaps["floor_" + f].objects.find((o) => o.id === "obj_stairs_" + f).lockedText)); }
    P.fresh(); await P.go({ mapId: "town_z1" }); await P.use("obj_tgate_1"); out.up = [land("from_town")];
    for (let f = 1; f <= 4; f++) { Sistem.setFlag(FL[f - 1], true); await P.use("obj_stairs_" + f); out.up.push(land("from_below")); }
    Sistem.setFlag(FL[4], true); await P.use("obj_stairs_5"); out.f6 = [Roaming.getState().mapType, Roaming.getState().floor, land("from_below")];
    out.high = Sistem.state.world.highestFloor;
    await P.go({ mapId: "floor_5" }); out.down = []; for (let f = 5; f >= 2; f--) { await P.use("obj_down_" + f); out.down.push(land("from_above")); }
    await P.use("obj_down_1"); out.down.push(land("from_floor"));
    out.vil = []; for (const f of [2, 3, 4]) { await P.go({ mapId: "floor_" + f }); await P.use("obj_vgate_" + f); out.vil.push(land("from_village")); await P.use("obj_vexit_" + f); out.vil.push(land("from_village")); }
    // Mini dungeon: gerbang tampil hanya bila terbuka; keluar lewat portal masuk (mini bos masih ada) dan portal dalam.
    P.fresh(); await P.go({ mapId: "floor_3" }); out.gate = [P.obj("obj_mdgate_1").visible]; Sistem.devUnlockMiniDungeon("md_z1_1"); await P.go({ mapId: "floor_3" }); out.gate.push(P.obj("obj_mdgate_1").visible);
    await P.use("obj_mdgate_1"); out.md = [land("default"), P.obj("obj_mboss_md1").visible]; await P.use("obj_portal_md1_in"); out.md.push(land("from_dungeon"));
    await P.use("obj_mdgate_1"); await P.use("obj_portal_md1"); out.md.push(land("from_dungeon"));
    // Dungeon L5: gerbang terkunci tanpa quest, terbuka dengan quest.
    P.fresh(); await P.go({ mapId: "floor_5" }); await P.use("obj_dgate_5"); out.dg = [Roaming.getState().mapId];
    Sistem.startQuest("mq_z1_dungeon_l5"); const pick = UI.pickParty; UI.pickParty = (o, cb) => setTimeout(() => cb({ ok: true }), 0);
    await P.use("obj_dgate_5"); out.dg.push(land("default"), P.obj("obj_boss_d5").visible, P.obj("obj_portal_d5").visible);
    Sistem.setFlag("L5_BOSS_CLEARED", true); await P.go({ mapId: "dungeon_l5" }); out.dg.push(P.obj("obj_portal_d5").visible); await P.use("obj_portal_d5"); out.dg.push(land("from_dungeon")); UI.pickParty = pick;
    // Titik muncul: sel terbuka, bukan sel objek, sebelah objek yang dituju.
    P.fresh(); Sistem.devUnlockMiniDungeon("md_z1_1"); out.spawn = [];
    const beside = { from_town: "obj_down_", from_below: "obj_down_", from_above: "obj_stairs_", from_village: "obj_vgate_" };
    for (const id of Object.keys(AeternaMaps).filter((k) => /^(floor_[1-5]|md_z1_1|dungeon_l5)$/.test(k))) {
      await P.go({ mapId: id }); const m = Roaming.getMapInfo();
      Object.keys(m.spawns).forEach((k) => {
        const s = m.spawns[k], t = k === "default" ? null : P.obj(beside[k] ? beside[k] + m.floor : m.floor === 3 ? "obj_mdgate_1" : "obj_dgate_5");
        if (m.walkable[s.r][s.c] !== "." || m.objects.some((o) => o.c === s.c && o.r === s.r) || (t && !(t.c === s.c && t.r === s.r - 1))) out.spawn.push(id + "." + k);
      });
    }
    return out;
  });
  check("Tangga Lantai 1-5 terkunci dengan lockedText sebelum flag", link.locked.every(Boolean) && link.locked.length === 5, link.locked);
  check("Kota -> floor_1 (from_town); naik sampai floor_5 (from_below)", J(link.up) === J(["floor_1:from_town", "floor_2:from_below", "floor_3:from_below", "floor_4:from_below", "floor_5:from_below"]), link.up);
  check("Tangga Lantai 5 ke Lantai 6 (peta final PE-9b, from_below), lantai tertinggi 6", J(link.f6) === J(["FLOOR", 6, "floor_6:from_below"]) && link.high === 6, [link.f6, link.high]);
  check("Turun 5 -> 1 (from_above) lalu kota (from_floor)", J(link.down) === J(["floor_4:from_above", "floor_3:from_above", "floor_2:from_above", "floor_1:from_above", "town_z1:from_floor"]), link.down);
  check("Masuk dan keluar desa Lantai 2-4 (from_village)", J(link.vil) === J([2, 3, 4].reduce((a, f) => a.concat("village_" + f + ":from_village", "floor_" + f + ":from_village"), [])), link.vil);
  check("md_z1_1: gerbang tampil hanya bila terbuka; masuk di default; portal masuk (sebelum mini bos) dan portal dalam ke from_dungeon", J(link.gate) === "[false,true]" && J(link.md) === J(["md_z1_1:default", true, "floor_3:from_dungeon", "floor_3:from_dungeon"]), [link.gate, link.md]);
  check("dungeon_l5: terkunci tanpa quest; masuk di default; portal tampil hanya sesudah bos, ke from_dungeon", J(link.dg) === J(["floor_5", "dungeon_l5:default", true, false, true, "floor_5:from_dungeon"]), link.dg);
  check("Titik muncul terbuka, tidak tertutup objek, tepat di depan tangga atau gerbangnya", !link.spawn.length, link.spawn);

  // ------------------------------------------------------------------ Peti, tempur
  console.log("Peti, monster, bos");
  const loot = await ev(async () => {
    const P = __p, out = { gear: [], closed: [], rare: [] }; P.fresh(); const inv = Sistem.state.inventory; Sistem.devUnlockMiniDungeon("md_z1_1");
    for (const id of Object.keys(AeternaMaps).filter((k) => /^(floor_[1-5]|md_z1_1|dungeon_l5)$/.test(k))) {
      await P.go({ mapId: id });
      for (const o of AeternaMaps[id].objects.filter((x) => x.type === "CHEST" || x.type === "MATERIAL")) {
        Object.keys(inv.bag).forEach((k) => { inv.bag[k] = 0; }); const n = inv.gearBag.length, c = Sistem.state.world.coins;
        if (AeternaMaps[id].objects.some((t) => t.chestId === o.id)) { Roaming._test.useObject(o.id); await P.wait(() => P.sheet(), "konfirmasi peti jebakan"); P.answer("Lanjutkan"); await new Promise((r) => setTimeout(r, 60)); await P.free(); } // laga dimenangkan, lalu peti terbuka
        else await P.use(o.id);
        if (!Sistem.isObjectUsed(id, o.id) || (o.loot && o.loot.coins && Sistem.state.world.coins - c !== o.loot.coins) || inv.gearBag.length - n !== ((o.loot && o.loot.gear) || []).length) out.closed.push(o.id);
      }
    }
    out.gear = inv.gearBag.map((g) => [g.baseId, g.slot, g.grade].join("|")); out.mats = [inv.materials.mat_z1_u, inv.materials.mat_z1_e, inv.materials.mat_z1_l];
    return out;
  });
  check("Semua peti dan titik material bisa dibuka dan isinya masuk", !loot.closed.length && loot.mats[2] === 1, loot);
  check("Gear dari peti: Tameng Common dan aksesori Uncommon, tanpa Rare", J(loot.gear) === J(["off_z1_c_shield|offhand|COMMON", "acc_z1_u_acc|acc|UNCOMMON"]), loot.gear);

  const enc = await ev(async () => {
    const P = __p, out = {}; P.fresh();
    for (const id of ["floor_1", "floor_2", "floor_3", "floor_4", "floor_5", "md_z1_1"]) {
      await P.go({ mapId: id }); const sp = {}, ar = {}; let elite = false;
      for (let i = 0; i < 400; i++) { const e = Roaming._test.buildEncounter(); ar[e.arenaId] = 1; e.enemies.forEach((x) => { sp[x.speciesId.replace("mon_z1_", "")] = 1; if (x.tier === "ELITE") elite = true; }); }
      out[id] = [Object.keys(sp).sort().join(), elite, Object.keys(ar).join()];
    }
    out.mb = Roaming._test.bossEncounter("obj_mboss_md1"); await P.go({ mapId: "dungeon_l5" }); out.danger = Roaming.getState().dangerActive;
    out.mb5 = Roaming._test.bossEncounter("obj_mboss_d5"); out.boss = Roaming._test.bossEncounter("obj_boss_d5");
    P.clear(); await P.use("obj_trap_d5_1", { stepped: true }); out.tz = P.encs.map((e) => e.enemies.map((x) => x.speciesId + x.level).join()); out.sheet = P.sheet();
    return out;
  });
  const four = "raider,sentinel,slime,wolf";
  check("Pertemuan acak per lantai dan arena sesuai", J(enc.floor_1) === J(["wolf", false, "z1_plains"]) && J(enc.floor_2) === J(["raider,slime,wolf", true, "z1_forest"]) && J(enc.floor_3) === J([four, true, "z1_forest"]) && J(enc.floor_4) === J([four, true, "z1_plains"]) && J(enc.floor_5) === J([four, true, "z1_plains"]), enc);
  check("md_z1_1: pertemuan acak hanya serigala dan penjarah; dungeon_l5 tanpa pertemuan acak", J(enc.md_z1_1) === J(["raider,wolf", true, "z1_dungeon"]) && enc.danger === false, enc);
  const e0 = (x) => x && x.enemies[0];
  check("Mini bos dan bos: spesies, level, nama, arena", e0(enc.mb).speciesId === "mon_z1_raider_chief" && e0(enc.mb).level === 5 && e0(enc.mb).breakGauge === 5 && e0(enc.mb5).level === 6 && e0(enc.mb5).customName === "Penjaga Lonceng Tua" && e0(enc.boss).bossId === "eboss_l5" && enc.boss.arenaId === "z1_boss", enc);
  check("Trap Zone dungeon: dua gelombang, tanpa peringatan", J(enc.tz) === J(["mon_z1_wolf5,mon_z1_wolf5", "mon_z1_wolf5,mon_z1_raider5"]) && enc.sheet === null, enc.tz);

  // ------------------------------------------------------------------ Save lama
  console.log("Save lama di floor_1-5");
  const old = await ev(async () => {
    const P = __p, out = { n: 0, bad: [], kept: 0 }; P.fresh(); const KEY = Object.keys(localStorage).find((k) => /save/.test(k)); Sistem.save(); const base = localStorage.getItem(KEY);
    for (let f = 1; f <= 5; f++) for (const [col, row] of [[0, 0], [2, 2], [5, 5], [9, 9], [12, 30], [16, 17], [20, 10], [24, 3], [28, 13], [30, 21], [36, 20], [40, 40], [47, 47], [63, 63], [-3, 5]]) {
      const raw = JSON.parse(base); raw.meta.version = "3.10"; delete raw.world.revealedObjects; Object.assign(raw.world, { floor: f, highestFloor: f, zone: 1, position: { mapType: "FLOOR", floor: f, zone: 1, mapId: "floor_" + f, col, row, dir: "UP" } });
      localStorage.setItem(KEY, JSON.stringify(raw)); Sistem.load(); const rp = Sistem.getResumePoint(); out.n++;
      if (rp.atTown) { out.kept += 0; await P.go({ mapId: "town_z1" }); continue; } // posisi negatif ditolak Sistem seperti sebelumnya
      await P.go({ floor: rp.floor, zone: rp.zone, mapType: rp.mapType, customMapId: rp.customMapId, spawn: rp.spawn });
      const m = Roaming.getMapInfo(), p = Roaming.getPosition(), s = m.spawns.default, d = P.dist(s.c, s.r);
      if (p.col === col && p.row === row) out.kept++; else if (p.col !== s.c || p.row !== s.r) out.bad.push([f, col, row, "bukan default"]);
      if (m.mapId !== "floor_" + f || d[p.row][p.col] < 0) out.bad.push([f, col, row, p.col, p.row]);
    }
    return out;
  });
  check("Save lama (" + old.n + " posisi): dimuat di peta baru, posisi sah dipertahankan, selain itu titik default; tidak pernah terjebak di balik penghadang", !old.bad.length && old.kept > 5, old);

  // ------------------------------------------------------------------ G
  console.log("G. Isi bicara kota dan desa");
  const TALK = {
    town_z1: { npc_merchant_town1: ["Cari perbekalan sebelum naik lantai? Semua barang", 3], npc_blacksmith_town1: ["Bilah yang tumpul", 3], npc_innkeeper_town1: ["Selamat datang di penginapan Firstbell.", 3], npc_guard_town1_1: ["Gerbang Firstbell selalu dijaga ketat", 2], npc_guard_town1_2: ["Banyak wajah baru lewat gerbang ini", 2] },
    village_2: { npc_innkeeper_f2: ["Debu bukit gersang", 2], npc_elder_f2: ["Tanah di bukit ini", 2] }, village_3: { npc_innkeeper_f3: ["Kabut di hutan luar sana", 2], npc_elder_f3: ["Jangan tergesa-gesa", 2] },
    village_4: { npc_innkeeper_f4: ["Mendaki jalur tebing", 2], npc_elder_f4: ["Dari tepi tebing ini", 2] }, village_6: { npc_innkeeper_f6: ["Udara dataran tinggi", 2], npc_elder_f6: ["Pilar warp", 2] },
    village_7: { npc_innkeeper_f7: ["Syukurlah kamu tiba", 2], npc_elder_f7: ["Perbukitan ini dulunya", 2] }, village_8: { npc_innkeeper_f8: ["Tutup pintunya", 2], npc_elder_f8: ["Angin di punggung bukit", 2] },
    village_9: { npc_innkeeper_f9: ["Dataran seluas ini", 2], npc_elder_f9: ["Hamparan luas", 2] }
  };
  const talk = await ev(async (list) => {
    const P = __p, out = { t: {}, vil: [] }; P.fresh();
    // Kota dan desa bertingkat: orangnya padat, jadi berdiri di sel sebelahnya sambil menghadap (peta lama Zona 2: di selnya).
    const beside = (o) => { const m = Roaming.getMapInfo(); if (m.engine !== "TIERED") return { col: o.c, row: o.r }; const s = [[0, 1, "UP"], [-1, 0, "RIGHT"], [1, 0, "LEFT"], [0, -1, "DOWN"]].find(([x, y]) => m.walkable[o.r + y][o.c + x] === "." && m.heights[o.r + y][o.c + x] === m.heights[o.r][o.c]); return { col: o.c + s[0], row: o.r + s[1], dir: s[2] }; };
    const say = async (map, id) => { const o = P.obj(id); await P.go({ mapId: map, spawn: beside(o) }); await P.wait(() => !document.getElementById("btn-roam-act").disabled, "tombol"); P.clear(); document.getElementById("btn-roam-act").click(); await new Promise((r) => setTimeout(r, 60)); const lines = await P.balloon(); await P.free(); return lines; };
    for (const map of Object.keys(list)) { await P.go({ mapId: map }); if (Roaming.getMapInfo().objects.some((o) => /^npc_villager_f\d+$/.test(o.id))) out.vil.push(map); for (const id of Object.keys(list[map])) out.t[id] = await say(map, id); }
    await P.go({ mapId: "village_12" }); out.z2 = [P.obj("npc_villager_f12") !== undefined, await say("village_12", "npc_elder_f12")];
    return out;
  }, TALK);
  const wrong = []; Object.keys(TALK).forEach((m) => Object.keys(TALK[m]).forEach((id) => { const [first, n] = TALK[m][id], t = talk.t[id] || []; if (t.length !== n || !t[0].includes(": " + first) || (/elder/.test(id) && !/^Sesepuh Desa: /.test(t[0])) || t.some((x) => SECRET.test(x))) wrong.push([id, t]); }));
  check("Lima NPC kota dan 14 NPC desa Zona 1 memakai talk baru; Sesepuh Desa; tanpa npc_villager lama", !wrong.length && !talk.vil.length, [wrong, talk.vil]);
  check("Zona 2 tidak berubah: Tetua Desa, teks lama, dan warga masih ada", talk.z2[0] && J(talk.z2[1]) === J(["Tetua Desa: Selamat datang di desa Lantai 12. Beristirahatlah sebelum melanjutkan."]), talk.z2);

  // ------------------------------------------------------------------ H
  console.log("H. Bersih-bersih");
  const src = (f) => fs.readFileSync(path.join(ROOT, "js", f + ".js"), "utf8");
  check("Glass Ledger tidak lagi menjual koordinat mini dungeon", !/Koordinat Mini Dungeon|MD_COORDS|buyMiniDungeonCoords/.test(src("ui")));
  check("PORTAL_EXIT memakai z1_portal; nama lama z1_portal_exit hilang", !/z1_portal_exit/.test(src("roaming")) && fs.existsSync(path.join(ROOT, "assets/props/z1_portal.webp")));
  const f9 = await ev(async () => { const P = __p, out = [], keep = {}; P.fresh(); for (const f of [6, 7, 8, 9]) { keep["floor_" + f] = AeternaMaps["floor_" + f]; delete AeternaMaps["floor_" + f]; } /* generator lama: peta final PE-9b dilepas dulu */ for (const f of [6, 7, 8, 9]) { await P.go({ mapType: "FLOOR", floor: f, zone: 1 }); const o = P.obj("village_scout"); if (!o) continue; await P.go({ mapType: "FLOOR", floor: f, zone: 1, spawn: { col: o.c, row: o.r } }); await P.wait(() => !document.getElementById("btn-roam-act").disabled, "tombol"); P.clear(); document.getElementById("btn-roam-act").click(); await new Promise((r) => setTimeout(r, 60)); out.push((await P.balloon()).join(" ")); await P.free(); } Object.assign(AeternaMaps, keep); return out; });
  check("Pemandu lantai lama Zona 1 tidak menyebut pintu dungeon", f9.length > 0 && f9.every((t) => /Jalur utara menuju tangga naik\.$/.test(t)), f9);

  // zone2_tiles.png (desa Zona 2, hanya dibuka untuk pembanding di bagian G) memang belum ada di repo.
  const lost = [...missing].filter((x) => !/zone2_tiles/.test(x) && !/zone1_tiles/.test(x)); // zone1_tiles dihapus di TU-8 (P0 1.1), hanya diminta generator lama yang di atas sengaja dipaksa
  check("Semua gambar yang diminta ada (tanpa 404)", !lost.length, lost);
  check("Tanpa galat atau peringatan konsol", !errors.length, errors.slice(0, 5));
  await browser.close();
  srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log("\nHasil: " + (results.length - fail) + "/" + results.length + " lulus.");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
