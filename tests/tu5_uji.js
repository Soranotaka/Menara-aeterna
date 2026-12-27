/* Uji otomatis TU-5: naskah dan pemicu Arc 1 (js/cerita_arc1.js).
 * D1 memeriksa data; D2 menjalankan alur penuh New Game -> Lantai 6 di browser, hanya dengan mengetuk layar
 * judul, peta, NPC, objek, dan teks cerita (tanpa tombol TES, tanpa menyalakan flag); D3 kalah lalu Mundur,
 * Mode Aeterna sebelum pengumuman, serta tutup dan muat ulang. Cerita, Tempur, dan Roaming asli; hanya hasil
 * laga yang dipaksa lewat Tempur._test.
 * Jalankan dari akar repo:  node tests/tu5_uji.js   (Playwright + Chromium)
 * D4 (FIX-2): adegan menginap dari bangunan penginapan, Ke kota dari Dungeon L5 (FIX-3: lewat panel TES).
 *   TU5_BAGIAN=D1,D2,D3,D3B,D3C,D4   hanya bagian tertentu
 * Alat browser dan rangkaian langkahnya juga dipakai tests/tu6_uji.js (require).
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
const PARTS = (process.env.TU5_BAGIAN || "D1,D2,D3,D3B,D3C,D4").split(",");

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}

global.window = global;
require(path.join(ROOT, "js/data_master.js"));
require(path.join(ROOT, "js/cerita_arc1.js"));
const ARC = window.AeternaStory.arc1, TRIGGERS = window.AeternaStory.triggers, QUESTS = window.AeternaData.QUEST_CATALOG;

// Jumlah baris narasi + dialog per adegan, dicocokkan satu per satu dengan naskah saat adegan dibuat.
const LINES = {
  z1_f1_intro: 7, z1_f1_intro_toma: 8, z1_f1_intro_toma_a: 2, z1_f1_intro_toma_b: 2, z1_f1_intro_toma_c: 2,
  z1_f1_intro_toma_join: 1, z1_f1_intro_bell_defeat: 2, z1_f1_intro_bell: 9, z1_f1_intro_bug_a: 2, z1_f1_intro_bug_b: 2,
  z1_f1_intro_bug_end: 41, z1_f1_intro_end_a: 2, z1_f1_intro_end_b: 2, z1_f1_intro_end_c: 2, z1_f1_intro_finish: 1,
  z1_f1_plains_adapt: 11, z1_f1_adapt_a: 1, z1_f1_adapt_b: 1, z1_f1_adapt_c: 1, z1_f1_adapt_end: 1, z1_f1_plains_rescue: 14,
  z1_f1_rescue_fight: 1, z1_f1_plains_aftermath_barely: 1, z1_f1_plains_aftermath: 8, z1_f1_after_a: 1, z1_f1_after_b: 2,
  z1_f1_after_night: 3, z1_f2_dusk_arrival: 7, z1_f2_dusk_observe: 4, z1_f2_dusk_distract: 4, z1_f2_dusk_charge: 4,
  z1_f2_dusk_warn: 4, z1_f2_dusk_battle: 0, z1_f2_dusk_after: 12, z1_f2_village_night: 14, z1_f2_inn_sympathy: 4,
  z1_f2_inn_divert: 4, z1_f2_inn_advice: 4, z1_f2_inn_realist: 4, z1_f2_village_morning: 13, z1_f2_day2_players: 15,
  z1_f2_day2_silent: 3, z1_f2_day2_defend: 4, z1_f2_day2_focus: 3, z1_f2_day2_blunt: 3, z1_f2_day2_players_end: 6,
  z1_f2_day2_elder: 8, z1_f2_clear_pass: 13, z1_f2_pass_wait: 2, z1_f2_pass_smoke: 2, z1_f2_pass_lure: 2, z1_f2_pass_rush: 2,
  z1_f2_pass_battle: 0, z1_f2_pass_after: 10, z1_f2_elder_report: 10, z1_f3_forest_entry: 12, z1_f3_forest_entry_after: 9,
  z1_f3_forest_entry_opt1: 4, z1_f3_forest_entry_opt2: 4, z1_f3_forest_entry_opt3: 5, z1_f3_forest_entry_end: 8,
  z1_f3_village_arrive: 13, z1_f3_village_arrive_opt1: 4, z1_f3_village_arrive_opt2: 4, z1_f3_village_arrive_opt3: 4,
  z1_f3_village_arrive_end: 7, z1_f3_elder_task: 9, z1_f3_elder_task_opt1: 4, z1_f3_elder_task_opt2: 4, z1_f3_elder_task_opt3: 4,
  z1_f3_elder_task_end: 9, z1_f3_inn_talk: 15, z1_f3_inn_talk_opt1: 5, z1_f3_inn_talk_opt2: 5, z1_f3_inn_talk_opt3: 5,
  z1_f3_inn_talk_deal: 17, z1_f3_north_clear: 10, z1_f3_north_clear_after: 8, z1_f3_north_clear_opt1: 5, z1_f3_north_clear_opt2: 4,
  z1_f3_north_clear_opt3: 5, z1_f3_north_clear_end: 11, z1_f3_ascend_f4: 14, z1_f3_ascend_f4_opt1: 4, z1_f3_ascend_f4_opt2: 4,
  z1_f3_ascend_f4_opt3: 4, z1_f3_ascend_f4_end: 3, z1_f4_cliff_entry: 16, z1_f4_cliff_entry_flank: 2, z1_f4_cliff_entry_sync: 2,
  z1_f4_cliff_entry_bait: 2, z1_f4_cliff_entry_fight: 0, z1_f4_cliff_entry_after: 11, z1_f4_village_arrival: 19,
  z1_f4_village_arrival_calm: 2, z1_f4_village_arrival_empathy: 2, z1_f4_village_arrival_aloof: 2, z1_f4_village_arrival_end: 6,
  z1_f4_elder_brief: 10, z1_f4_elder_brief_agree: 2, z1_f4_elder_brief_kensei: 2, z1_f4_elder_brief_bold: 2,
  z1_f4_elder_brief_end: 6, z1_f4_inn_night: 18, z1_f4_inn_night_rhythm: 2, z1_f4_inn_night_burden: 2, z1_f4_inn_night_solo: 2,
  z1_f4_inn_night_plan: 9, z1_f4_north_ruins: 7, z1_f4_north_ruins_split: 2, z1_f4_north_ruins_lure: 2, z1_f4_north_ruins_rush: 2,
  z1_f4_north_ruins_fight: 0, z1_f4_north_ruins_after: 18, z1_f4_elder_report: 12, z1_f4_elder_report_check: 2,
  z1_f4_elder_report_allies: 2, z1_f4_elder_report_focus: 2, z1_f4_elder_report_end: 5, z1_f5_valley_arrival: 17,
  z1_f5_valley_arrival_a: 2, z1_f5_valley_arrival_b: 2, z1_f5_valley_arrival_c: 2, z1_f5_valley_arrival_out: 4,
  z1_f5_gate_reunion: 29, z1_f5_gate_reunion_a: 3, z1_f5_gate_reunion_b: 3, z1_f5_gate_reunion_c: 3, z1_f5_gate_reunion_out: 8,
  z1_f5_dungeon_enter: 14, z1_f5_dungeon_enter_a: 2, z1_f5_dungeon_enter_b: 2, z1_f5_dungeon_enter_c: 3,
  z1_f5_dungeon_enter_out: 4, z1_f5_gatekeeper: 12, z1_f5_gatekeeper_a: 2, z1_f5_gatekeeper_b: 2, z1_f5_gatekeeper_c: 2,
  z1_f5_gatekeeper_fight: 1, z1_f5_gatekeeper_lose: 5, z1_f5_gatekeeper_win: 11, z1_f5_extra_boss: 13, z1_f5_extra_boss_a: 2,
  z1_f5_extra_boss_b: 2, z1_f5_extra_boss_c: 2, z1_f5_extra_boss_fight: 1, z1_f5_extra_boss_lose: 5, z1_f5_extra_boss_win: 12,
  z1_f5_aftermath: 22, z1_f5_aftermath_a: 2, z1_f5_aftermath_b: 2, z1_f5_aftermath_c: 2, z1_f5_aftermath_out: 5,
  z1_f5_interlude: 22
};

// Urutan pemicu yang diwajibkan kartu TU-5: sceneId | event | match | reqFlag | once
const F = (floor, mapType, mapId) => ({ floor, mapType, mapId });
const npc = (npcId, floor) => ({ npcId, floor });
const obj = (objectId, floor) => ({ objectId, floor });
const SPEC = [
  ["z1_f1_intro_toma", "QUEST_DONE", { questId: "mq_z1_intro_hunt" }],
  ["z1_f1_plains_adapt", "QUEST_DONE", { questId: "mq_z1_first_step" }],
  ["z1_f1_plains_rescue", "OBJECT_USED", obj("obj_block_f1", 1), "SEEN_z1_f1_plains_adapt"],
  ["z1_f2_dusk_arrival", "ENTER_MAP", F(2, "FLOOR", "floor_2")],
  ["z1_f2_village_night", "ENTER_MAP", F(2, "VILLAGE", "village_2"), "SEEN_z1_f2_dusk_arrival"],
  ["z1_f2_elder_report", "TALK_NPC", npc("npc_elder_f2", 2), "F2_PASS_CLEARED"],
  ["z1_f2_day2_elder", "TALK_NPC", npc("npc_elder_f2", 2), "SEEN_z1_f2_day2_players"],
  ["z1_f2_day2_players", "TALK_NPC", npc("npc_player_f2_1", 2), "SEEN_z1_f2_village_night"],
  ["z1_f2_day2_players", "TALK_NPC", npc("npc_player_f2_2", 2), "SEEN_z1_f2_village_night"],
  ["z1_f2_clear_pass", "OBJECT_USED", obj("obj_block_f2", 2), "SEEN_z1_f2_day2_elder"],
  ["z1_f3_forest_entry", "ENTER_MAP", F(3, "FLOOR", "floor_3")],
  ["z1_f3_village_arrive", "ENTER_MAP", F(3, "VILLAGE", "village_3"), "SEEN_z1_f3_forest_entry"],
  ["z1_f3_ascend_f4", "TALK_NPC", npc("npc_elder_f3", 3), "F3_PATH_CLEARED"],
  ["z1_f3_elder_task", "TALK_NPC", npc("npc_elder_f3", 3), "SEEN_z1_f3_village_arrive"],
  ["z1_f3_inn_talk", "TALK_NPC", npc("npc_innkeeper_f3", 3), "SEEN_z1_f3_elder_task"],
  ["z1_f3_north_clear", "OBJECT_USED", obj("obj_block_f3", 3), "SEEN_z1_f3_inn_talk"],
  ["z1_f4_cliff_entry", "ENTER_MAP", F(4, "FLOOR", "floor_4")],
  ["z1_f4_village_arrival", "ENTER_MAP", F(4, "VILLAGE", "village_4"), "SEEN_z1_f4_cliff_entry"],
  ["z1_f4_elder_report", "TALK_NPC", npc("npc_elder_f4", 4), "F4_GATE_CLEARED"],
  ["z1_f4_elder_brief", "TALK_NPC", npc("npc_elder_f4", 4), "SEEN_z1_f4_village_arrival"],
  ["z1_f4_inn_night", "TALK_NPC", npc("npc_innkeeper_f4", 4), "SEEN_z1_f4_elder_brief"],
  ["z1_f4_north_ruins", "OBJECT_USED", obj("obj_block_f4", 4), "SEEN_z1_f4_inn_night"],
  ["z1_f5_valley_arrival", "ENTER_MAP", F(5, "FLOOR", "floor_5")],
  ["z1_f5_aftermath", "ENTER_MAP", F(5, "FLOOR", "floor_5"), "L5_BOSS_CLEARED"],
  ["z1_f5_gate_reunion", "TALK_NPC", npc("kensei", 5), "SEEN_z1_f5_valley_arrival"],
  ["z1_f5_gate_reunion", "TALK_NPC", npc("shiori", 5), "SEEN_z1_f5_valley_arrival"],
  ["z1_f5_dungeon_enter", "ENTER_MAP", F(5, "DUNGEON_L5", "dungeon_l5")],
  ["z1_f5_gatekeeper", "OBJECT_USED", obj("obj_mboss_d5", 5)],
  ["z1_f5_gatekeeper_win", "BATTLE_END", { objectId: "obj_mboss_d5", outcome: "WIN" }],
  ["z1_f5_gatekeeper_lose", "BATTLE_END", { objectId: "obj_mboss_d5", outcome: "DEFEAT" }, undefined, false],
  ["z1_f5_extra_boss", "OBJECT_USED", obj("obj_boss_d5", 5)],
  ["z1_f5_extra_boss_win", "BATTLE_END", { bossId: "eboss_l5", outcome: "WIN" }],
  ["z1_f5_extra_boss_lose", "BATTLE_END", { bossId: "eboss_l5", outcome: "DEFEAT" }, undefined, false],
  ["z1_f5_interlude", "OBJECT_USED", obj("obj_stairs_5", 5), "SEEN_z1_f5_aftermath"],
  // FIX-2: dari bangunan penginapan.
  ["z1_f3_inn_talk", "OBJECT_USED", obj("obj_fac_inn_v3", 3), "SEEN_z1_f3_elder_task"],
  ["z1_f4_inn_night", "OBJECT_USED", obj("obj_fac_inn_v4", 4), "SEEN_z1_f4_elder_brief"]
];

// Urutan adegan akar yang harus terputar pada satu kali jalan lurus.
const STORY = [
  "z1_f1_intro", "z1_f1_intro_toma", "z1_f1_plains_adapt", "z1_f1_plains_rescue",
  "z1_f2_dusk_arrival", "z1_f2_village_night", "z1_f2_day2_players", "z1_f2_day2_elder", "z1_f2_clear_pass", "z1_f2_elder_report",
  "z1_f3_forest_entry", "z1_f3_village_arrive", "z1_f3_elder_task", "z1_f3_inn_talk", "z1_f3_north_clear", "z1_f3_ascend_f4",
  "z1_f4_cliff_entry", "z1_f4_village_arrival", "z1_f4_elder_brief", "z1_f4_inn_night", "z1_f4_north_ruins", "z1_f4_elder_report",
  "z1_f5_valley_arrival", "z1_f5_gate_reunion", "z1_f5_dungeon_enter", "z1_f5_gatekeeper", "z1_f5_gatekeeper_win",
  "z1_f5_extra_boss", "z1_f5_extra_boss_win", "z1_f5_aftermath", "z1_f5_interlude"];

// ---------------------------------------------------------------------------- D1
function partD1() {
  console.log("D1. Data naskah");
  const ids = Object.keys(ARC), miss = [], bad = [], cmds = [].concat(...ids.map((k) => ARC[k].map((c) => [k, c])));
  const next = (c) => c.type === "jump" ? [c.sceneId] : c.type === "battle" ? [c.nextWin, c.nextLose].filter(Boolean) : c.type === "choice" ? c.options.map((o) => o.next) : [];
  cmds.forEach(([k, c]) => next(c).forEach((t) => { if (!ARC[t]) miss.push(k + " -> " + t); }));
  TRIGGERS.forEach((t) => { if (!ARC[t.sceneId]) miss.push("pemicu " + t.sceneId); });
  check("Semua sceneId, next, nextWin, nextLose ada", !miss.length, miss);
  const seen = new Set(), q = ["z1_f1_intro"].concat(TRIGGERS.map((t) => t.sceneId));
  while (q.length) { const k = q.pop(); if (seen.has(k) || !ARC[k]) continue; seen.add(k); ARC[k].forEach((c) => q.push(...next(c))); }
  check("Semua " + ids.length + " adegan terjangkau dari intro atau pemicu", seen.size === ids.length, ids.filter((k) => !seen.has(k)));

  // Delapan adegan permintaan Sesepuh (side quest, ditambah sesudah TU-5) diperiksa isinya di sesepuh_uji.js.
  const SQ = /^z1_f\d+_sq_\w+_(ambil|lapor)$/;
  check("Pemicu tambahan hanya 8 adegan permintaan Sesepuh", J(TRIGGERS.map((t) => t.sceneId).filter((k) => SQ.test(k))) === J(["f2_sq_slime", "f3_sq_sentinel", "f3_sq_lair", "f4_sq_wolf"].flatMap((k) => ["z1_" + k + "_ambil", "z1_" + k + "_lapor"])) &&
    ids.filter((k) => SQ.test(k)).length === 8, TRIGGERS.map((t) => t.sceneId).filter((k) => SQ.test(k)));
  const got = TRIGGERS.filter((t) => !SQ.test(t.sceneId)).map((t) => [t.arc, t.sceneId, t.event, J(Object.entries(t.match).sort()), t.reqFlag || null, t.once !== false]);
  const want = SPEC.map(([s, e, m, r, o]) => ["arc1", s, e, J(Object.entries(m).sort()), r || null, o !== false]);
  check("Selain itu tepat 36 pemicu, urutan dan isinya sama dengan kartu", want.length === 36 && J(got) === J(want), got.filter((g, i) => J(g) !== J(want[i])));

  const raw = J(ARC);
  check("Tidak ada isian stress atau reward", !/"stress"|"reward"|"type":"reward"/.test(raw));
  const PORTRAIT = /^(sora|toma|nata|shiori|kensei)_(normal|sedih|senyum|serius|terkejut)$|^(kurosawa|raiden|goro|reina)_(normal|senyum|sedih)$/;
  const NAMES = { Sora: "sora", Toma: "toma", Nata: "nata", Shiori: "shiori", Kensei: "kensei", "Dr. Renji Kurosawa": "kurosawa", Raiden: "raiden", Goro: "goro", Reina: "reina" };
  cmds.forEach(([k, c]) => {
    if (c.type !== "dialog") return;
    if (/[()]|\bL[234]\b/.test(c.speaker)) bad.push([k, "nama", c.speaker]);
    if (c.portrait && (!PORTRAIT.test(c.portrait) || c.portrait.split("_")[0] !== NAMES[c.speaker])) bad.push([k, c.speaker, c.portrait]);
    if (!NAMES[c.speaker] && "portrait" in c) bad.push([k, "NPC generik berpotret", c.speaker]);
  });
  check("Potret hanya pada tokoh bernama dengan ekspresi yang ada; NPC generik tanpa isian portrait", !bad.length, bad);

  const has = (d, id, ext) => ext.some((e) => fs.existsSync(path.join(ROOT, "assets", d, id + "." + e)));
  const lost = [];
  cmds.forEach(([, c]) => {
    if (c.type === "sfx" && !has("sfx", c.id, ["ogg", "mp3"])) lost.push("sfx " + c.id);
    if (c.type === "bgm" && !has("bgm", c.track, ["ogg", "mp3"])) lost.push("bgm " + c.track);
    if (c.type === "bg" && !has("bg", c.id, ["webp", "png"])) lost.push("bg " + c.id);
    if (c.portrait && !has("portraits", c.portrait, ["webp", "png"])) lost.push("potret " + c.portrait);
    if (c.type === "battle" && !has("arenas", c.encounter.arenaId + "_play", ["webp", "png"])) lost.push("arena " + c.encounter.arenaId);
  });
  check("Semua sfx, bgm, bg, potret, dan arena ada berkasnya", !lost.length, [...new Set(lost)]);

  const choices = cmds.filter(([, c]) => c.type === "choice");
  check("Pilihan: 2-4 opsi, label maksimal 40 karakter, trust selalu daftar, opsi hanya label/trust/next",
    choices.every(([, c]) => c.options.length >= 2 && c.options.length <= 4 && c.options.every((o) => o.label.length <= 40 && o.next &&
      (!o.trust || (Array.isArray(o.trust) && o.trust.every((t) => t.charId && Number.isFinite(t.delta)))) && Object.keys(o).every((x) => ["label", "trust", "next"].includes(x)))),
    choices.filter(([, c]) => c.options.some((o) => o.label.length > 40)));

  const battles = cmds.filter(([, c]) => c.type === "battle");
  check("8 laga adegan: tanpa kabur/dukungan/bos, nextLose hanya dua laga Lantai 1",
    battles.length === 8 && battles.every(([, c]) => { const e = c.encounter; return e.canFlee === false && e.supportGauge === false && e.isBoss === false && e.isRaid === false && e.isDungeon === false && e.enemies.every((x) => /^mon_z1_/.test(x.speciesId) && x.level > 0); }) &&
    J(battles.filter(([, c]) => c.nextLose).map(([k]) => k)) === J(["z1_f1_intro_toma_join", "z1_f1_rescue_fight"]), battles.map(([k]) => k));
  check("Hanya satu goto (floor_1); tidak ada setParty di dalam Dungeon L5", cmds.filter(([, c]) => c.type === "goto").length === 1 &&
    !cmds.some(([k, c]) => c.type === "setParty" && /^z1_f5_(dungeon|gatekeeper|extra|d_)/.test(k)));

  const act = (a) => cmds.filter(([, c]) => c.type === "quest" && c.action === a).map(([, c]) => c.questId);
  const open = [...new Set(act("START"))].filter((q) => q !== "mq_z1_ascend_f6" && !act("COMPLETE").includes(q) && !(QUESTS[q] && QUESTS[q].autoComplete));
  check("Setiap quest START punya COMPLETE atau autoComplete (kecuali mq_z1_ascend_f6)", !open.length && act("START").concat(act("COMPLETE")).every((q) => QUESTS[q]), open);

  const counts = {}; ids.forEach((k) => { counts[k] = ARC[k].filter((c) => c.type === "narasi" || c.type === "dialog").length; });
  const diff = [...new Set(ids.concat(Object.keys(LINES)))].filter((k) => counts[k] !== (SQ.test(k) ? 6 : LINES[k]));
  check("Jumlah baris narasi/dialog per adegan sama dengan naskah (total " + ids.reduce((n, k) => n + counts[k], 0) + ")", !diff.length, diff.map((k) => [k, counts[k], LINES[k]]));
}

// ---------------------------------------------------------------------------- Alat di halaman (window.__p)
function installTools() {
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const P = window.__p = { scenes: [], events: [], battles: [], toasts: [], notes: [], boxes: [], notices: [], confirms: [], plan: {}, choose: "first", party: ["toma", "nata", "shiori"] };
  // Catat tiap adegan yang benar-benar diambil mesin cerita.
  ["arc1", "arc2"].forEach((a) => {
    if (!window.AeternaStory[a]) return;
    window.AeternaStory[a] = new Proxy(window.AeternaStory[a], { get(t, k) { if (typeof k === "string" && t[k] && P.scenes[P.scenes.length - 1] !== k) P.scenes.push(k); return t[k]; } });
  });
  const trigger = Cerita.trigger;
  Cerita.trigger = function (e, done) { P.events.push(Object.assign({}, e)); P.scenes.push("|"); return trigger.apply(this, arguments); };
  const toast = UI.toast;
  UI.toast = (m, t) => { P.toasts.push(String(m)); toast(m, t); };
  const apply = Sistem.applyBattleResult;
  Sistem.applyBattleResult = function (res) { const b = P.battles[P.battles.length - 1]; if (b) b.coins = Number(res && res.coinsTotal) || 0; return apply.apply(this, arguments); };
  const start = Tempur.start;
  Tempur.start = function (enc) {
    P.battles.push({ scene: P.scenes[P.scenes.length - 1], enemies: (enc.enemies || []).map((e) => e.bossId || e.speciesId), party: (Sistem.state.world.activeParty || []).slice(), outcome: null });
    return start.apply(this, arguments);
  };
  const shown = (el) => !!(el && !el.hidden && el.offsetParent !== null);
  const modal = () => { const r = document.getElementById("modal-root"); return r && !r.hidden ? Array.from(document.querySelectorAll("#sheet-body .panel")).find((p) => !p.hidden) || r : null; };
  P.screen = () => UI.getScreen ? UI.getScreen() : document.querySelector("#screens .screen.active").id.replace("screen-", "").toUpperCase();

  async function fight() {
    const b = P.battles[P.battles.length - 1], T = Tempur._test;
    const btn = (id) => document.querySelector("#battle-actions #" + id);
    if (btn("battle-retry")) {
      if (P.plan.retry) { P.plan.retry--; b.retried = (b.retried || 0) + 1; btn("battle-retry").click(); }
      else { b.outcome = "DEFEAT"; btn("battle-withdraw").click(); await sleep(150); const y = document.querySelector("#panel-confirm .btn.primary"); if (y) y.click(); }
      return;
    }
    if (!T.B || !T.B.active || T.B.phase === "ENDED") return;
    // Rencana kalah: { scene, count } untuk laga adegan, { enemy, count } atau { object, count } untuk laga objek.
    const L = P.plan.lose;
    const lose = L && L.count > 0 && (!L.scene || L.scene === b.scene) && (!L.enemy || b.enemies.includes(L.enemy)) &&
      (!L.object || (P.events[P.events.length - 1] || {}).objectId === L.object);
    T.manual(true);
    if (lose) {
      L.count--; if (!b.outcome) b.outcome = "DEFEAT";
      T.B.allies.slice().forEach((a) => { if (a.alive) T.damage(a, 9999999); });
      if (T.B.active && T.B.phase !== "ENDED") T.nextTurn();
      await sleep(400);
    } else {
      b.outcome = "WIN";
      // Gerbang fase bos menjeda tempur selama adegannya: berhenti memukul sampai layar tempur kembali.
      for (let i = 0; i < 12 && T.B.active && T.B.phase !== "ENDED" && !(T.B.paused && P.screen() !== "BATTLE"); i++) { T.B.actionSeq++; T.killEnemies(); }
      await sleep(250);
    }
  }

  // Jalankan apa pun yang sedang tampil (cerita, pilihan, tempur, pilih party) sampai peta atau kota menunggu pemain.
  P.settle = async (opts) => {
    const o = opts || {}, t0 = Date.now();
    let calm = 0;
    while (Date.now() - t0 < (o.ms || 90000)) {
      await sleep(25);
      if (o.stopAt && P.scenes.includes(o.stopAt)) return "stop";
      // FIX-3: kotak quest dan balon obrolan diketuk seperti pemain.
      const okQuest = document.getElementById("btn-quest-ok");
      if (okQuest) {
        calm = 0;
        const box = document.getElementById("quest-box");
        if (box && P.boxEl !== box) { P.boxEl = box; P.boxes.push({ kind: box.dataset.kind, quest: box.dataset.quest }); }
        okQuest.click(); continue;
      }
      if (Roaming.getTalkBalloon()) { calm = 0; P.said = document.getElementById("talk-layer").textContent; document.getElementById("talk-layer").click(); continue; }
      const scr = P.screen(), m = modal();
      if (m) {
        calm = 0;
        if (m.id === "panel-partypick") {
          for (const id of P.party) { const chip = Array.from(m.querySelectorAll(".chip")).find((c) => c.textContent.startsWith(Sistem.state.roster[id].name + " ·") && !c.classList.contains("on")); if (chip) chip.click(); }
          const go = m.querySelector(".btn.primary.big"); if (go) go.click();
        } else if (m.id === "panel-confirm") {
          // Pertanyaan sebelum menginjak jebakan yang terlihat: dijawab Lanjutkan.
          P.confirms.push(m.querySelector("p").textContent); m.querySelector(".btn.primary").click();
        } else { P.notes.push("panel " + (m.id || "?") + ": " + m.textContent.trim().slice(0, 80)); if (window.UI.closeModal) UI.closeModal(); }
        continue;
      }
      if (scr === "STORY") {
        calm = 0;
        const notice = document.getElementById("story-notice");
        if (notice) { if (P.noticeEl !== notice) { P.noticeEl = notice; P.notices.push(notice.textContent); } notice.click(); continue; }
        const btns = Array.from(document.querySelectorAll("#story-choices button")).filter((x) => !x.disabled);
        const pick = btns.length && P.pick ? P.pick(btns) : null; // jawaban khusus (teka-teki)
        if (pick) { pick.click(); continue; }
        if (btns.length) { btns[P.choose === "last" ? btns.length - 1 : 0].click(); continue; }
        if (o.onLine) await o.onLine();
        document.getElementById("story-box").click();
        continue;
      }
      // Panel hasil menang (P0 5.9f) diketuk seperti pemain; laga besar (mini bos, bos) menunggu ketukan.
      const won = document.getElementById("battle-result");
      if (won) { calm = 0; await sleep(120); won.click(); continue; }
      if (scr === "BATTLE") { calm = 0; await fight(); continue; }
      if (scr === "TOWN") { if (++calm > 12) return "town"; continue; }
      if (scr === "ROAMING") {
        const s = Roaming.getState(), still = s.engine !== "TIERED" || !Roaming.getRenderStats().player.moving;
        const pos = Roaming.getPosition(), key = pos ? pos.mapId + pos.col + "," + pos.row : "-";
        if (s.active && !s.hold && !s.paused && !UI.isQuestBoxBlocking() && still && key === P.lastKey) { if (++calm > 14) return "map"; } else calm = 0;
        P.lastKey = key;
        continue;
      }
      calm = 0;
    }
    throw new Error("tidak tenang: layar " + P.screen() + ", adegan " + P.scenes.slice(-3).join(",") + ", " + JSON.stringify(Roaming.getState()));
  };

  const info = () => Roaming.getMapInfo();
  P.find = (id) => info().objects.find((o) => o.id === id);
  // Ketuk satu sel peta di kanvas, persis seperti jari pemain.
  P.tapCell = (c, r) => {
    const cv = document.getElementById("roaming-canvas"), b = cv.getBoundingClientRect(), m = info();
    let x, y;
    if (m.engine === "TIERED") {
      const cam = Roaming.getRenderStats().camera, k = b.width / 720, h = +m.heights[r][c] || 0;
      x = b.left + ((c + 0.5) * 64 - cam.x) * k; y = b.top + ((r + 0.5) * 64 - h * 64 - cam.y) * k;
    } else {
      const cam = Roaming.getState().camera;
      x = b.left + (c + 0.5) * 48 - cam.x; y = b.top + (r + 0.5) * 38 - cam.y;
    }
    cv.dispatchEvent(new PointerEvent("pointerdown", { clientX: x, clientY: y, bubbles: true, button: 0 }));
  };
  const used = (id, from) => P.events.slice(from).some((e) => (e.type === "OBJECT_USED" && e.objectId === id) || (e.type === "TALK_NPC" && e.npcId === id));
  // Berjalan ke objek/NPC lalu memakainya. Diulang bila encounter di jalan memutus langkah.
  P.walk = async (id, opts) => {
    await P.settle(opts);
    const from = P.events.length, map = Roaming.getState().mapId;
    for (let i = 0; i < 25; i++) {
      const o = P.find(id);
      if (!o) throw new Error("tidak ada " + id + " di " + map);
      P.tapCell(o.c, o.r);
      const r = await P.settle(opts);
      if (r === "stop" || used(id, from) || Roaming.getState().mapId !== map) return r;
    }
    const p = Roaming.getPosition();
    throw new Error("tidak sampai ke " + id + " di " + map + " (posisi " + p.col + "," + p.row + ", objek " + P.find(id).c + "," + P.find(id).r + ")");
  };
  // Berburu sampai syarat terpenuhi: kawanan di peta, atau mondar-mandir bila peta memakai pengukur bahaya.
  P.hunt = async (done) => {
    for (let i = 0; i < 120; i++) {
      await P.settle();
      if (done()) return i;
      const m = info(), p = Roaming.getPosition();
      // PE-9c: lantai tanpa pertemuan acak; datangi kawanan terdekat yang terlihat di peta.
      const pack = m.objects.filter((o) => o.type === "MONSTER" && o.visible).sort((a, b) => Math.hypot(a.c - p.col, a.r - p.row) - Math.hypot(b.c - p.col, b.r - p.row))[0];
      if (pack) { P.tapCell(pack.c, pack.r); continue; }
      const free = (c, r) => m.walkable[r] && m.walkable[r][c] === "." && !m.objects.some((o) => o.c === c && o.r === r) && m.heights[r][c] === m.heights[p.row][p.col];
      const cells = [];
      for (let d = 4; d >= 1 && !cells.length; d--) [[d, 0], [-d, 0], [0, d], [0, -d]].forEach(([x, y]) => { if (free(p.col + x, p.row + y)) cells.push([p.col + x, p.row + y]); });
      const t = cells[i % cells.length];
      P.tapCell(t[0], t[1]);
    }
    throw new Error("syarat buruan tidak tercapai");
  };
  P.newGame = async (mode, opts) => {
    document.querySelector('#new-tutorial [data-tutorial="OFF"]').click();
    document.getElementById(mode === "IRONMAN" ? "btn-new-ironman" : "btn-new-standard").click();
    return P.settle(opts);
  };
  P.snap = () => {
    const st = Sistem.state, pos = Roaming.getPosition();
    return { screen: P.screen(), map: pos && pos.mapId, cell: pos && [pos.col, pos.row].join(), coins: st.world.coins, potions: (st.inventory.bag.potion || 0) + (st.inventory.pouch.potion || 0), gear: st.inventory.gearBag.length, party: st.world.activeParty.slice(), day: st.world.day,
      flags: Object.keys(st.flags).filter((k) => st.flags[k]), active: st.quests.active.map((q) => q.id), done: st.quests.completed.slice() };
  };
}

// ---------------------------------------------------------------------------- Rangkaian langkah pemain
// Tiap langkah: [nama, fungsi yang jalan di halaman]. Dipakai D2 (lurus) dan D3 (dipotong di tengah).
const STEPS = [
  ["New Game sampai Padang Lantai 1", async () => { await __p.newGame(); await __p.walk("obj_tgate_1"); }],
  ["berburu serigala sampai Toma", async () => { await __p.hunt(() => __p.scenes.includes("z1_f1_intro_toma")); }],
  ["berburu sampai adaptasi padang", async () => { await __p.hunt(() => __p.scenes.includes("z1_f1_plains_adapt")); }],
  ["penghadang Lantai 1", async () => { await __p.walk("obj_block_f1"); }],
  ["tangga ke Lantai 2", async () => { await __p.walk("obj_stairs_1"); }],
  ["gerbang Desa Lantai 2", async () => { await __p.walk("obj_vgate_2"); }],
  ["pemain di desa", async () => { await __p.walk("npc_player_f2_1"); }],
  ["Sesepuh L2 (tugas)", async () => { await __p.walk("npc_elder_f2"); }],
  ["keluar desa L2", async () => { await __p.walk("obj_vexit_2"); }],
  ["penghadang Lantai 2", async () => { await __p.walk("obj_block_f2"); }],
  ["kembali ke desa L2", async () => { await __p.walk("obj_vgate_2"); }],
  ["Sesepuh L2 (lapor)", async () => { await __p.walk("npc_elder_f2"); }],
  ["keluar desa L2 lagi", async () => { await __p.walk("obj_vexit_2"); }],
  ["tangga ke Lantai 3", async () => { await __p.walk("obj_stairs_2"); }],
  ["gerbang Desa Lantai 3", async () => { await __p.walk("obj_vgate_3"); }],
  ["Sesepuh L3 (tugas)", async () => { await __p.walk("npc_elder_f3"); }],
  ["Pemilik Penginapan L3", async () => { await __p.walk("npc_innkeeper_f3"); }],
  ["keluar desa L3", async () => { await __p.walk("obj_vexit_3"); }],
  ["penghadang Lantai 3", async () => { await __p.walk("obj_block_f3"); }],
  ["kembali ke desa L3", async () => { await __p.walk("obj_vgate_3"); }],
  ["Sesepuh L3 (lapor)", async () => { await __p.walk("npc_elder_f3"); }],
  ["keluar desa L3 lagi", async () => { await __p.walk("obj_vexit_3"); }],
  ["tangga ke Lantai 4", async () => { await __p.walk("obj_stairs_3"); }],
  ["gerbang Desa Lantai 4", async () => { await __p.walk("obj_vgate_4"); }],
  ["Sesepuh L4 (tugas)", async () => { await __p.walk("npc_elder_f4"); }],
  ["Pemilik Penginapan L4", async () => { await __p.walk("npc_innkeeper_f4"); }],
  ["keluar desa L4", async () => { await __p.walk("obj_vexit_4"); }],
  ["penghadang Lantai 4", async () => { await __p.walk("obj_block_f4"); }],
  ["kembali ke desa L4", async () => { await __p.walk("obj_vgate_4"); }],
  ["Sesepuh L4 (lapor)", async () => { await __p.walk("npc_elder_f4"); }],
  ["keluar desa L4 lagi", async () => { await __p.walk("obj_vexit_4"); }],
  ["tangga ke Lantai 5", async () => { await __p.walk("obj_stairs_4"); }],
  ["berkumpul di gerbang batu", async () => { await __p.walk("kensei"); }],
  ["masuk Dungeon L5", async () => { await __p.walk("obj_dgate_5"); }],
  ["penjaga pintu", async () => { await __p.walk("obj_mboss_d5"); }],
  ["bos lantai", async () => { await __p.walk("obj_boss_d5"); }],
  ["portal keluar", async () => { await __p.walk("obj_portal_d5"); }],
  ["tangga ke Lantai 6", async () => { await __p.walk("obj_stairs_5"); }]
];
const stepIndex = (name) => { const i = STEPS.findIndex((s) => s[0] === name); if (i < 0) throw new Error("langkah? " + name); return i; };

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

async function openGame(browser, base, errors, steps) {
  const list = steps || STEPS;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, serviceWorkers: "block" });
  // Uji ini berjalan dengan mengetuk peta: cara gerak TAP (bawaan sekarang JOYSTICK). Tutorial punya ujinya sendiri.
  await ctx.addInitScript(() => { if (!localStorage.getItem("aeterna_pwa_settings")) localStorage.setItem("aeterna_pwa_settings", JSON.stringify({ moveControl: "TAP", tutorial: false })); });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/Failed to load resource|ERR_|AudioContext|Service Worker registration blocked/.test(m.text())) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  const load = async () => {
    await page.waitForFunction(() => window.Sistem && window.Tempur && window.Roaming && window.Cerita && window.UI && window.AeternaStory && window.AeternaStory.arc1);
    await page.evaluate(installTools);
  };
  await page.goto(base + "index.html");
  await load();
  return {
    page,
    ev: (fn, a) => page.evaluate(fn, a === undefined ? null : a),
    snap: () => page.evaluate(() => __p.snap()),
    // Tutup lalu buka lagi: muat ulang halaman dan tekan Lanjutkan.
    async reload() {
      await page.reload(); await load();
      await page.click("#btn-continue");
      await page.evaluate(() => __p.settle());
    },
    async run(from, to) {
      for (let i = from; i <= to; i++) {
        try { await page.evaluate(list[i][1]); }
        catch (e) { throw new Error("langkah '" + list[i][0] + "': " + e.message); }
      }
    },
    close: () => ctx.close()
  };
}

// ---------------------------------------------------------------------------- D2
async function partD2(browser, base) {
  console.log("D2. Alur penuh New Game sampai Lantai 6");
  const errors = [], g = await openGame(browser, base, errors);
  const stairs = async (f) => g.ev((n) => { const o = AeternaMaps["floor_" + n].objects.find((x) => x.id === "obj_stairs_" + n); return { open: !!Sistem.state.flags[o.reqFlag] }; }, f);
  const at = {}, locks = {}, party = [];
  for (let i = 0; i < STEPS.length; i++) {
    const before = await g.ev(() => __p.scenes.length), name = STEPS[i][0];
    // Tangga dilihat SEBELUM penghadang/bos dihadapi.
    if (/^penghadang|^bos/.test(name)) { const f = name === "bos lantai" ? 5 : +name.slice(-1); locks[f] = (await stairs(f)).open; }
    await g.run(i, i);
    const s = await g.snap();
    at[name] = s;
    // FIX-2 butir 3: sesudah adegan lewat NPC, bangunan penginapan tidak memutarnya lagi.
    const inn = /^Pemilik Penginapan L(\d)$/.exec(name);
    if (inn) {
      const r = await g.ev(async (f) => { const n = __p.scenes.filter((x) => x !== "|").length, notes = __p.notes.length; await __p.walk("obj_fac_inn_v" + f); return { replay: __p.scenes.filter((x) => x !== "|").length !== n, panel: __p.notes.slice(notes).some((t) => /inn|Penginapan|inap/i.test(t)) }; }, +inn[1]);
      check("Lantai " + inn[1] + ": sesudah adegan lewat NPC, penginapan bekerja biasa tanpa memutar ulang", !r.replay && r.panel, r);
    }
    const portal = () => g.ev(() => ({ in: !!__p.find("obj_portal_d5_in"), out: __p.find("obj_portal_d5").visible }));
    if (name === "masuk Dungeon L5" || name === "penjaga pintu") check("Dungeon L5 (" + name + "): tanpa portal pintu masuk, portal keluar belum tampil", J(await portal()) === '{"in":false,"out":false}', await portal());
    if (name === "bos lantai") check("Portal keluar muncul langsung sesudah adegan menang, tanpa muat ulang", J(await portal()) === '{"in":false,"out":true}', await portal());
    at[name].scenes = await g.ev((n) => __p.scenes.slice(n), before);
    party.push([name, s.party.join()]);
    process.stdout.write("    . " + name + " -> " + (s.map || s.screen) + " [" + at[name].scenes.filter((x) => STORY.includes(x)).join(" ") + "]\n");
  }
  // FIX-2 butir 4: goto akhir intro lonceng mendarat di titik from_town.
  const fromTown = await g.ev(() => { const sp = AeternaMaps.floor_1.spawns; return [sp.from_town.col + "," + sp.from_town.row, sp.default.col + "," + sp.default.row]; });
  check("goto intro lonceng: pemain di floor_1 titik from_town (" + fromTown[0] + "), bukan bawaan", at["berburu serigala sampai Toma"].cell === fromTown[0] && fromTown[0] !== fromTown[1], [at["berburu serigala sampai Toma"].cell, fromTown]);
  // FIX-2 butir 1: hadiah quest bos tepat sekali (koin laga dipisahkan).
  const boss = await g.ev(() => __p.battles.filter((b) => b.enemies.includes("eboss_l5"))[0]);
  const b0 = at["penjaga pintu"], b1 = at["bos lantai"];
  check("Hadiah mq_z1_dungeon_l5 sekali: 300 koin, 2 potion, 1 gear; quest selesai sekali", b1.coins - b0.coins - boss.coins === 300 && b1.potions - b0.potions === 2 && b1.gear - b0.gear === 1 && b1.done.filter((q) => q === "mq_z1_dungeon_l5").length === 1, { coins: b1.coins - b0.coins, laga: boss.coins, potions: b1.potions - b0.potions, gear: b1.gear - b0.gear });
  const log = await g.ev(() => ({ scenes: __p.scenes, battles: __p.battles, notes: __p.notes, events: __p.events.length }));
  const end = await g.snap(), st = await g.ev(() => Roaming.getState());
  check("Alur lurus sampai Lantai 6 (lantai tertinggi 6, party Sora solo)", st.floor === 6 && st.mapType === "FLOOR" && J(end.party) === '["sora"]', [st.floor, st.mapType, end.party]);
  const roots = log.scenes.filter((s) => STORY.includes(s));
  check("Semua 31 adegan akar terputar tepat sekali sesuai urutan cerita", J(roots) === J(STORY), roots);
  const flagsMissing = STORY.slice(1).filter((s) => !end.flags.includes("SEEN_" + s));
  check("Flag SEEN tercatat untuk semua adegan pemicu", !flagsMissing.length, flagsMissing);
  check("Party kembali solo sesudah tiap adegan (kecuali di dalam Dungeon L5)", party.every(([n, p]) => p === "sora" || /masuk Dungeon|penjaga pintu|bos lantai/.test(n)), party.filter(([, p]) => p !== "sora"));
  check("Tangga Lantai 1-5 tertutup sebelum penghadang/bosnya beres", J(locks) === J({ 1: false, 2: false, 3: false, 4: false, 5: false }), locks);
  check("Tangga terbuka pada waktunya: flag F2/F3/F4 lewat adegan penghadang, L5_BOSS_CLEARED lewat quest bos",
    ["F2_PASS_CLEARED", "F3_PATH_CLEARED", "F4_GATE_CLEARED"].every((f, i) => at["penghadang Lantai " + (i + 2)].flags.includes(f) && !at["keluar desa L" + (i + 2)].flags.includes(f)) &&
    at["bos lantai"].flags.includes("L5_BOSS_CLEARED") && !at["penjaga pintu"].flags.includes("L5_BOSS_CLEARED") && at["penjaga pintu"].flags.includes("L5_GATEKEEPER_CLEARED"));
  const d = log.battles.filter((b) => b.enemies.includes("eboss_l5"))[0];
  check("Dungeon L5 dimasuki dengan companion pilihan", at["masuk Dungeon L5"].map === "dungeon_l5" && d && d.party.length === 4, [at["masuk Dungeon L5"].party, d && d.party]);
  const left = end.active.filter((q) => /^mq_z1_/.test(q));
  check("Tidak ada main quest Arc 1 tertinggal aktif; hanya quest pertama Arc 2 yang berjalan", J(left) === '["mq_z1_f6_reach_village"]' && end.done.includes("mq_z1_ascend_f6"), left);
  check("Tiga kali istirahat naskah: hari bertambah", end.day >= 4, end.day);
  check("Tidak ada error atau warning konsol selama alur penuh", !errors.length, errors.slice(0, 8));
  console.log("    catatan panel: " + J(log.notes));
  console.log("    laga: " + log.battles.length + ", adegan diputar: " + new Set(log.scenes.filter((x) => x !== "|")).size);
  await g.close();
}

// ---------------------------------------------------------------------------- D3
async function partD3(browser, base) {
  console.log("D3. Kalah, Mundur, Mode Aeterna, tutup dan muat ulang");
  const errors = [];
  const g = await openGame(browser, base, errors);
  const run = (a, b) => g.run(stepIndex(a), stepIndex(b));
  // Kalah sekali di tiap laga penghadang (Mundur), lalu ulangi dan menang.
  const retryBlock = async (step, scene, village, flag, enemy) => {
    await g.ev((p) => { __p.plan.lose = p; }, scene ? { scene, count: 1 } : { enemy, count: 1 });
    await g.run(stepIndex(step), stepIndex(step));
    return g.snap();
  };

  await run("New Game sampai Padang Lantai 1", "berburu sampai adaptasi padang");
  await g.ev(() => { __p.plan.lose = { scene: "z1_f1_rescue_fight", count: 1 }; });
  await run("penghadang Lantai 1", "penghadang Lantai 1");
  let s = await g.snap(), sc = await g.ev(() => __p.scenes);
  check("Lantai 1 kalah di penghadang: adegan kalah lunak, cerita lanjut, tangga terbuka", sc.includes("z1_f1_plains_aftermath_barely") && s.flags.includes("SEEN_z1_f1_plains_rescue") && s.map === "floor_1" && J(s.party) === '["sora"]', s);

  await run("tangga ke Lantai 2", "keluar desa L2");
  s = await retryBlock("penghadang Lantai 2", "z1_f2_pass_battle");
  check("Lantai 2 Mundur: bangun di Desa L2, adegan tidak tercatat, party solo", s.map === "village_2" && !s.flags.includes("SEEN_z1_f2_clear_pass") && !s.flags.includes("F2_PASS_CLEARED") && J(s.party) === '["sora"]', s);
  await run("keluar desa L2", "penghadang Lantai 2");
  s = await g.snap();
  check("Lantai 2 diulang: menang, F2_PASS_CLEARED", s.flags.includes("F2_PASS_CLEARED") && s.flags.includes("SEEN_z1_f2_clear_pass"), s);

  await run("kembali ke desa L2", "keluar desa L3");
  s = await retryBlock("penghadang Lantai 3", "z1_f3_north_clear");
  const s3ok = s.map === "village_3" && !s.flags.includes("F3_PATH_CLEARED") && J(s.party) === '["sora"]';
  await run("keluar desa L3", "penghadang Lantai 3");
  s = await g.snap();
  check("Lantai 3 Mundur ke desa lalu diulang sampai menang", s3ok && s.flags.includes("F3_PATH_CLEARED"), s);

  await run("kembali ke desa L3", "keluar desa L4");
  s = await retryBlock("penghadang Lantai 4", "z1_f4_north_ruins_fight");
  const s4ok = s.map === "village_4" && !s.flags.includes("F4_GATE_CLEARED") && J(s.party) === '["sora"]';
  await run("keluar desa L4", "penghadang Lantai 4");
  s = await g.snap();
  check("Lantai 4 Mundur ke desa lalu diulang sampai menang", s4ok && s.flags.includes("F4_GATE_CLEARED"), s);

  await run("kembali ke desa L4", "masuk Dungeon L5");
  for (const [step, enemy, flag, lose] of [["penjaga pintu", "mon_z1_sentinel", "L5_GATEKEEPER_CLEARED", "z1_f5_gatekeeper_lose"], ["bos lantai", "eboss_l5", "L5_BOSS_CLEARED", "z1_f5_extra_boss_lose"]]) {
    const times = [];
    for (let i = 0; i < 2; i++) {
      s = await retryBlock(step, null, null, null, enemy);
      times.push({ map: s.map, flag: s.flags.includes(flag), lose: await g.ev((n) => __p.scenes.filter((x) => x === n).length, lose), party: s.party });
      // Masuk lagi ke dungeon bila Mundur mengeluarkan pemain.
      if (s.map !== "dungeon_l5") await run("masuk Dungeon L5", "masuk Dungeon L5");
    }
    await run(step, step);
    s = await g.snap();
    check(step + ": Mundur dua kali (adegan kalah terputar tiap kali), diulang sampai menang", times.every((t, i) => !t.flag && t.map === "floor_5" && t.lose === i + 1) && s.flags.includes(flag), { times, map: s.map, flags: s.flags.filter((f) => /L5/.test(f)) });
    console.log("    sesudah Mundur di " + step + ": " + J(times.map((t) => t.map + " " + t.party.join())));
  }
  await run("portal keluar", "tangga ke Lantai 6");
  s = await g.snap();
  check("Sesudah semua kekalahan alur tetap sampai Lantai 6", (await g.ev(() => Roaming.getState().floor)) === 6, s);
  check("Tidak ada error atau warning konsol (alur dengan kekalahan)", !errors.length, errors.slice(0, 8));
  await g.close();

  // Mode Aeterna: kalah di laga pertama (sebelum pengumuman permadeath) tidak menamatkan run.
  const e2 = [], h = await openGame(browser, base, e2);
  await h.ev(async () => { await __p.newGame("IRONMAN"); await __p.walk("obj_tgate_1"); __p.plan.lose = { scene: "z1_f1_intro_toma_join", count: 1 }; await __p.hunt(() => __p.scenes.includes("z1_f1_intro_toma")); await __p.settle(); });
  s = await h.snap(); sc = await h.ev(() => __p.scenes);
  check("IRONMAN kalah sebelum pengumuman: adegan kalah lunak, run berlanjut, pengumuman tetap terputar",
    sc.includes("z1_f1_intro_bell_defeat") && s.flags.includes("PERMADEATH_ANNOUNCED") && s.flags.includes("SEEN_z1_f1_intro_toma") && s.map === "floor_1" && s.screen === "ROAMING", [s, sc.slice(-6)]);
  check("IRONMAN: tidak ada error konsol", !e2.length, e2.slice(0, 5));
  await h.close();

}

// D3 dipecah tiga (D3, D3B, D3C) supaya tiap bagian lebih pendek; isinya tetap.
async function partD3B(browser, base) {
  console.log("D3B. Tutup dan muat ulang di tengah alur");
  let s;
  const e3 = [], r = await openGame(browser, base, e3);
  const rrun = (a, b) => r.run(stepIndex(a), stepIndex(b));
  // 1) di tengah intro (baris kedua).
  await r.ev(() => { document.querySelector('#new-tutorial [data-tutorial="OFF"]').click(); document.getElementById("btn-new-standard").click(); });
  await r.ev(async () => { await new Promise((ok) => setTimeout(ok, 300)); });
  await r.reload();
  s = await r.snap();
  check("Ditutup di tengah intro: quest pemanasan sudah aktif sesudah muat ulang", s.active.includes("mq_z1_intro_hunt"), s);
  await r.ev(async () => { await __p.walk("obj_tgate_1"); });
  await rrun("berburu serigala sampai Toma", "berburu sampai adaptasi padang");
  s = await r.snap();
  check("Sesudah intro terputus, cerita Lantai 1 tetap berjalan", s.flags.includes("SEEN_z1_f1_intro_toma") && s.flags.includes("SEEN_z1_f1_plains_adapt"), s);

  // 2) di tengah adegan penghadang Lantai 1: adegan diulang utuh.
  await r.ev(async () => { await __p.walk("obj_block_f1", { stopAt: "z1_f1_rescue_fight" }); });
  await r.reload();
  s = await r.snap();
  const mid = !s.flags.includes("SEEN_z1_f1_plains_rescue") && J(s.party) === '["sora"]';
  await rrun("penghadang Lantai 1", "gerbang Desa Lantai 2");
  s = await r.snap();
  check("Ditutup di tengah adegan penghadang: party solo, adegan bisa diulang", mid && s.flags.includes("SEEN_z1_f1_plains_rescue") && s.flags.includes("SEEN_z1_f2_village_night"), s);

  // 3) muat ulang di desa, lalu teruskan sampai dungeon.
  await r.reload();
  await rrun("pemain di desa", "masuk Dungeon L5");
  await r.reload();
  s = await r.snap();
  check("Muat ulang di desa dan di Dungeon L5: posisi dan cerita utuh", s.map === "dungeon_l5" && s.flags.includes("SEEN_z1_f5_dungeon_enter"), s);
  // FIX-2 butir 2: save di dalam dungeon, di bekas tempat portal pintu masuk.
  await r.ev(async () => { __p.tapCell(16, 37); await __p.settle(); });
  const stood = await r.snap();
  await r.reload();
  s = await r.snap();
  check("Save di bekas tempat portal pintu masuk bisa dimuat di dungeon_l5", stood.cell === "16,37" && s.map === "dungeon_l5" && J(s.party) === J(stood.party), [stood.cell, s.cell, s.map]);

  // 4) ditutup di tengah adegan kemenangan penjaga pintu dan bos.
  await r.ev(async () => { await __p.walk("obj_mboss_d5", { stopAt: "z1_f5_gatekeeper_win" }); });
  await r.reload();
  s = await r.snap();
  check("Ditutup di awal adegan menang penjaga: pintu tetap terbuka", s.flags.includes("L5_GATEKEEPER_CLEARED") && s.map === "dungeon_l5", s);
  // Roaming baru mencatat penjaga/bos kalah sesudah adegan BATTLE_END selesai: objeknya masih berdiri.
  const fights = (id) => r.ev((e) => __p.battles.filter((b) => b.enemies.includes(e)).length, id);
  const standing = await r.ev(() => __p.find("obj_mboss_d5").solid !== false);
  await rrun("penjaga pintu", "penjaga pintu");
  s = await r.snap();
  check("Penjaga bisa dilawan ulang sesudah muat ulang, adegan menangnya terputar lagi", standing && (await fights("mon_z1_sentinel")) === 1 && s.flags.includes("SEEN_z1_f5_gatekeeper_win"), [standing, s.flags.filter((f) => /gatekeeper/i.test(f))]);
  await r.ev(async () => { await __p.walk("obj_boss_d5", { stopAt: "z1_f5_extra_boss_win" }); });
  await r.reload();
  s = await r.snap();
  check("Ditutup di awal adegan menang bos: tangga Lantai 6 tidak terkunci selamanya", s.flags.includes("L5_BOSS_CLEARED"), s);
  // Sentuhan berikutnya pada bos yang sudah tercatat kalah menghilangkannya tanpa tempur.
  const before = await fights("eboss_l5");
  await rrun("bos lantai", "bos lantai");
  check("Bos yang sudah kalah hilang sekali sentuh, tanpa tempur ulang", (await fights("eboss_l5")) === before);
  await rrun("portal keluar", "tangga ke Lantai 6");
  check("Sesudah semua muat ulang alur sampai Lantai 6", (await r.ev(() => Roaming.getState().floor)) === 6, await r.snap());
  check("Muat ulang: tidak ada error konsol", !e3.length, e3.slice(0, 5));
  await r.close();

}

async function partD3C(browser, base) {
  console.log("D3C. Jendela sempit di bos L5");
  let s;
  // 5) Jendela sempit: ditutup tepat sesudah hasil bos disimpan, sebelum BATTLE_END terkirim.
  const e4 = [], w = await openGame(browser, base, e4);
  await w.run(0, stepIndex("penjaga pintu"));
  const w0 = await w.snap();
  await w.ev(() => {
    const apply = Sistem.applyBattleResult;
    window.__applied = null;
    Sistem.applyBattleResult = function (res) { const out = apply.apply(this, arguments); window.__applied = { coins: Number(res.coinsTotal) || 0 }; return out; };
    window.__walk = __p.walk("obj_boss_d5", { onLine: async () => {} }).catch(() => {});
  });
  const applied = await (await w.page.waitForFunction(() => window.__applied, null, { timeout: 60000, polling: 20 })).jsonValue();
  await w.reload();
  s = await w.snap();
  const once = (x) => x.coins - w0.coins - applied.coins === 300 && x.potions - w0.potions === 2 && x.gear - w0.gear === 1 && x.done.filter((q) => q === "mq_z1_dungeon_l5").length === 1;
  check("Jendela bos aman: ditutup sebelum BATTLE_END, quest selesai dan L5_BOSS_CLEARED tersimpan, hadiah sekali", s.flags.includes("L5_BOSS_CLEARED") && once(s) && !s.active.includes("mq_z1_dungeon_l5"), s);
  await w.run(stepIndex("bos lantai"), stepIndex("bos lantai"));
  s = await w.snap();
  check("Jendela bos: menyentuh bos yang tersisa tidak memberi hadiah lagi", once(s), s);
  await w.run(stepIndex("portal keluar"), stepIndex("tangga ke Lantai 6"));
  check("Jendela bos: alur tetap sampai Lantai 6", (await w.ev(() => Roaming.getState().floor)) === 6, await w.snap());
  check("Jendela bos: tidak ada error konsol", !e4.length, e4.slice(0, 5));
  await w.close();
}

// ---------------------------------------------------------------------------- D4 (FIX-2)
async function partD4(browser, base) {
  console.log("D4. Penginapan dari bangunannya, tombol Ke kota di Dungeon L5");
  const errors = [], g = await openGame(browser, base, errors);
  const use = (id) => g.ev(async (t) => { const n = __p.scenes.length, notes = __p.notes.length, day = Sistem.state.world.day; await __p.walk(t); return { scenes: __p.scenes.slice(n).filter((x) => x !== "|"), panel: __p.notes.slice(notes).some((m) => /inn|Penginapan|inap/i.test(m)), days: Sistem.state.world.day - day }; }, id);
  await g.run(0, stepIndex("gerbang Desa Lantai 3"));
  let r = await use("obj_fac_inn_v3");
  check("Lantai 3 sebelum tugas Sesepuh: penginapan biasa, tanpa adegan", !r.scenes.length && r.panel, r);
  await g.run(stepIndex("Sesepuh L3 (tugas)"), stepIndex("Sesepuh L3 (tugas)"));
  for (const f of [3, 4]) {
    if (f === 4) await g.run(stepIndex("keluar desa L3"), stepIndex("Sesepuh L4 (tugas)"));
    const scene = f === 3 ? "z1_f3_inn_talk" : "z1_f4_inn_night";
    r = await use("obj_fac_inn_v" + f);
    let s = await g.snap();
    check("Lantai " + f + ": adegan menginap terputar dari bangunan, SEEN tercatat, penginapan lalu terbuka", r.scenes[0] === scene && r.days >= 1 && r.panel && s.flags.includes("SEEN_" + scene) && J(s.party) === '["sora"]', [r, s.party]);
    const again = [await use("npc_innkeeper_f" + f), await use("obj_fac_inn_v" + f)];
    check("Lantai " + f + ": tidak terputar lagi lewat Pemilik Penginapan maupun bangunan", again.every((x) => !x.scenes.includes(scene)) && again[1].panel && !again[1].days, again);
  }
  await g.run(stepIndex("keluar desa L4"), stepIndex("masuk Dungeon L5"));
  const s = await g.ev(async () => {
    const toggle = document.getElementById("dev-toggle");
    toggle.click();
    Array.from(document.querySelectorAll("#dev-panel button")).find((b) => b.textContent === "Ke kota").click();
    toggle.click();
    await __p.settle(); return Object.assign(__p.snap(), { type: Roaming.getState().mapType }); });
  check("Dungeon L5 tanpa portal pintu masuk: Ke kota di panel TES masih bisa dipakai, party kembali solo", s.map !== "dungeon_l5" && J(s.party) === '["sora"]', s);
  check("Penginapan dan Ke kota: tidak ada error konsol", !errors.length, errors.slice(0, 5));
  await g.close();
}

module.exports = { installTools, openGame, startServer, STEPS };

if (require.main === module) (async () => {
  if (PARTS.includes("D1")) partD1();
  const srv = await startServer();
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const browser = await chromium.launch();
  try {
    if (PARTS.includes("D2")) await partD2(browser, base);
    if (PARTS.includes("D3")) await partD3(browser, base);
    if (PARTS.includes("D3B")) await partD3B(browser, base);
    if (PARTS.includes("D3C")) await partD3C(browser, base);
    if (PARTS.includes("D4")) await partD4(browser, base);
  } catch (e) {
    check("Uji berjalan sampai selesai", false, String(e.message).slice(0, 900));
  }
  await browser.close();
  srv.close();
  const bad = results.filter((r) => !r.ok);
  console.log("\n" + (results.length - bad.length) + "/" + results.length + " lulus");
  process.exit(bad.length ? 1 : 0);
})();
