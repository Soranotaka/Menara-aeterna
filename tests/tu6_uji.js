/* Uji otomatis TU-6: naskah dan pemicu Arc 2 (js/cerita_arc2.js) serta NPC masaru dan kensei.
 * D1 memeriksa data; D2 menjalankan alur penuh dari tangga Lantai 5 sampai Interlude di browser, hanya dengan
 * mengetuk peta, NPC, objek, dan teks cerita (tanpa tombol TES, tanpa menyalakan flag); D3 kalah, duel ulang, dan
 * Mundur; D4 tutup dan muat ulang di tengah cerita. Arc 1 dimainkan lebih dulu dengan langkah tests/tu5_uji.js.
 * Cerita, Tempur, dan Roaming asli; hanya hasil laga yang dipaksa lewat Tempur._test.
 * Jalankan dari akar repo:  node tests/tu6_uji.js   (Playwright + Chromium)
 *   TU6_BAGIAN=D1,D2,D3,D4   hanya bagian tertentu
 *   TU6_AWAL=berkas.json     simpan / pakai ulang save di ujung Arc 1 (menghemat waktu saat mengulang)
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const TU5 = require("./tu5_uji.js");

const ROOT = path.resolve(__dirname, "..");
const J = JSON.stringify;
const PARTS = (process.env.TU6_BAGIAN || "D1,D2,D3,D4").split(",");

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}

global.window = global;
if (!window.AeternaData) require(path.join(ROOT, "js/data_master.js"));
if (!window.AeternaStory || !window.AeternaStory.arc1) require(path.join(ROOT, "js/cerita_arc1.js"));
const ARC1_TRIGGERS = window.AeternaStory.triggers.length;
require(path.join(ROOT, "js/cerita_arc2.js"));
require(path.join(ROOT, "js/peta_z1.js"));
const ARC = window.AeternaStory.arc2, TRIGGERS = window.AeternaStory.triggers.slice(ARC1_TRIGGERS);
const QUESTS = window.AeternaData.QUEST_CATALOG, MAPS = window.AeternaMaps;

// Jumlah baris narasi + dialog per adegan, dihitung dari 10 naskah Arc 2.
const LINES = {
  z1_f6_entry: 14, z1_f6_entry_a: 3, z1_f6_entry_b: 3, z1_f6_entry_c: 3, z1_f6_entry_end: 4, z1_f6_village_warp: 22,
  z1_f6_village_warp_a: 3, z1_f6_village_warp_b: 3, z1_f6_village_warp_c: 3, z1_f6_village_warp_end: 4, z1_f6_inn_night: 13,
  z1_f6_inn_night_a: 3, z1_f6_inn_night_b: 3, z1_f6_inn_night_c: 3, z1_f6_inn_night_rest: 16, z1_f6_trap_ambush: 11,
  z1_f6_rescue_after: 14, z1_f6_rescue_after_a: 3, z1_f6_rescue_after_b: 3, z1_f6_rescue_after_c: 3, z1_f6_rescue_after_end: 9,
  z1_f7_entry: 15, z1_f7_entry_opt_a: 3, z1_f7_entry_opt_b: 3, z1_f7_entry_opt_c: 3, z1_f7_entry_end: 4, z1_f7_village_news: 23,
  z1_f7_village_opt_a: 2, z1_f7_village_opt_b: 3, z1_f7_village_opt_c: 3, z1_f7_village_end: 4, z1_f7_inn_night: 17,
  z1_f7_inn_opt_a: 2, z1_f7_inn_opt_b: 3, z1_f7_inn_opt_c: 3, z1_f7_inn_morning: 5, z1_f7_mboss_intro: 8, z1_f7_mboss_win: 17,
  z1_f7_mboss_opt_a: 3, z1_f7_mboss_opt_b: 3, z1_f7_mboss_opt_c: 3, z1_f7_mboss_end: 4, z1_f8_entry: 28, z1_f8_entry_face: 2,
  z1_f8_entry_ignore: 2, z1_f8_entry_protect: 2, z1_f8_entry_end: 6, z1_f8_village_tension: 29, z1_f8_tension_alone: 2,
  z1_f8_tension_motive: 2, z1_f8_tension_goro: 3, z1_f8_tension_end: 5, z1_f8_public_trial: 26, z1_f8_trial_cold: 2,
  z1_f8_trial_counter: 3, z1_f8_trial_proof: 3, z1_f8_trial_l1: 3, z1_f8_trial_challenge: 15, z1_f8_duel_match: 9,
  z1_f8_duel_lose: 9, z1_f8_duel_aftermath: 29, z1_f8_after_thanks: 3, z1_f8_after_distant: 2, z1_f8_after_focus: 2,
  z1_f8_after_end: 5, z1_f8_inn_night: 18, z1_f8_inn_protect: 2, z1_f8_inn_warm: 3, z1_f8_inn_focus: 2, z1_f8_inn_morning: 5,
  z1_f9_entry: 16, z1_f9_entry_opt1: 3, z1_f9_entry_opt2: 3, z1_f9_entry_opt3: 3, z1_f9_entry_end: 3, z1_f9_village_crisis: 30,
  z1_f9_crisis_opt1: 3, z1_f9_crisis_opt2: 3, z1_f9_crisis_opt3: 3, z1_f9_crisis_end: 3, z1_f9_crisis_battle: 12,
  z1_f9_crisis_win: 13, z1_f9_crisis_win_opt1: 3, z1_f9_crisis_win_opt2: 3, z1_f9_crisis_win_opt3: 3, z1_f9_crisis_win_end: 3,
  z1_f9_crisis_report: 16, z1_f9_briefing_gate: 3, z1_f9_briefing_enter: 2, z1_f9_briefing_wait: 2, z1_f9_briefing_start: 57,
  z1_f9_briefing_start_a: 5, z1_f9_briefing_start_b: 5, z1_f9_briefing_start_c: 5, z1_f9_briefing_start_end: 3,
  z1_f9_briefing_boss: 48, z1_f9_briefing_clash: 52, z1_f9_briefing_clash_a: 4, z1_f9_briefing_clash_b: 4,
  z1_f9_briefing_clash_c: 4, z1_f9_briefing_clash_end: 2, z1_f9_briefing_oath: 41, z1_f9_briefing_oath_a: 5,
  z1_f9_briefing_oath_b: 5, z1_f9_briefing_oath_c: 5, z1_f9_briefing_oath_end: 4, z1_f9_night_before: 36,
  z1_f9_night_opt_role: 4, z1_f9_night_opt_vow: 4, z1_f9_night_opt_rest: 4, z1_f9_night_end: 17, z1_f9_makoto_secret: 35,
  z1_f9_makoto_opt_why: 4, z1_f9_makoto_opt_modest: 4, z1_f9_makoto_opt_doubt: 4, z1_f9_makoto_end: 9, z1_f9_dawn_march: 35,
  z1_f9_dawn_opt_firm: 4, z1_f9_dawn_opt_cool: 4, z1_f9_dawn_opt_plan: 4, z1_f9_dawn_end: 11, z1_f10_labyrinth_entry: 18,
  z1_f10_labyrinth_entry_a: 3, z1_f10_labyrinth_entry_b: 3, z1_f10_labyrinth_entry_c: 3, z1_f10_labyrinth_entry_end: 2,
  z1_f10_clue_west: 4, z1_f10_clue_east: 4, z1_f10_seal_puzzle: 10, z1_f10_seal_puzzle_fail: 3, z1_f10_seal_puzzle_ok: 9,
  z1_f10_gatekeeper_intro: 14, z1_f10_gatekeeper_intro_a: 2, z1_f10_gatekeeper_intro_b: 2, z1_f10_gatekeeper_intro_c: 2,
  z1_f10_gatekeeper_intro_end: 2, z1_f10_gatekeeper_win: 19, z1_f10_gatekeeper_retreat: 4, z1_f10_safe_spot: 25,
  z1_f10_safe_spot_calm: 3, z1_f10_safe_spot_tactic: 3, z1_f10_safe_spot_makoto: 3, z1_f10_safe_spot_silent: 3,
  z1_f10_safe_spot_end: 3, z1_f10_boss_intro: 23, z1_f10_boss_intro_vanguard: 3, z1_f10_boss_intro_read: 3,
  z1_f10_boss_intro_hold: 3, z1_f10_boss_intro_charge: 3, z1_f10_boss_retreat: 8, z1_f10_boss_phase2: 16,
  z1_f10_makoto_fall: 47, z1_f10_hollow_birth: 27, z1_f10_hollow_opt1: 2, z1_f10_hollow_opt2: 2, z1_f10_hollow_opt3: 2,
  z1_f10_hollow_confess: 23, z1_f10_solo_vow: 16, z1_f10_solo_opt1: 2, z1_f10_solo_opt2: 2, z1_f10_solo_opt3: 2,
  z1_f10_solo_end: 8, z1_f10_interlude_chronicle: 32, z1_f10_interlude_ledger: 30, z1_f10_interlude_lantern: 28,
  z1_f10_interlude_kagerou: 35, z1_f10_interlude_chime: 29
};

// AR-2b Bagian 1: sceneId | event | match | reqFlag | once
const F = (floor, mapType, mapId) => ({ floor, mapType, mapId });
const npc = (npcId, floor) => ({ npcId, floor });
const obj = (objectId, floor) => ({ objectId, floor });
const SPEC = [
  ["z1_f6_entry", "ENTER_MAP", F(6, "FLOOR", "floor_6")],
  ["z1_f6_village_warp", "ENTER_MAP", F(6, "VILLAGE", "village_6"), "SEEN_z1_f6_entry"],
  ["z1_f6_inn_night", "TALK_NPC", npc("npc_innkeeper_f6", 6), "SEEN_z1_f6_village_warp"],
  ["z1_f6_trap_ambush", "OBJECT_USED", obj("obj_trap_f6", 6)],
  ["z1_f6_rescue_after", "QUEST_DONE", { questId: "mq_z1_f6_rescue" }],
  ["z1_f7_entry", "ENTER_MAP", F(7, "FLOOR", "floor_7")],
  ["z1_f7_village_news", "ENTER_MAP", F(7, "VILLAGE", "village_7"), "SEEN_z1_f7_entry"],
  ["z1_f7_inn_night", "TALK_NPC", npc("npc_innkeeper_f7", 7), "SEEN_z1_f7_village_news"],
  ["z1_f7_mboss_intro", "OBJECT_USED", obj("obj_block_f7", 7), "SEEN_z1_f7_inn_night"],
  ["z1_f8_entry", "ENTER_MAP", F(8, "FLOOR", "floor_8")],
  ["z1_f8_village_tension", "ENTER_MAP", F(8, "VILLAGE", "village_8"), "SEEN_z1_f8_entry"],
  ["z1_f8_duel_match", "TALK_NPC", npc("masaru", 8), "F8_DUEL_ACCEPTED", false],
  ["z1_f8_public_trial", "TALK_NPC", npc("masaru", 8), "SEEN_z1_f8_village_tension"],
  ["z1_f8_inn_night", "TALK_NPC", npc("npc_innkeeper_f8", 8), "F8_DUEL_WON"],
  ["z1_f9_entry", "ENTER_MAP", F(9, "FLOOR", "floor_9")],
  ["z1_f9_briefing_gate", "TALK_NPC", npc("kensei", 9), "F9_BRIEFING_READY", false],
  ["z1_f9_crisis_report", "TALK_NPC", npc("kensei", 9), "F9_CRISIS_CLEARED"],
  ["z1_f9_village_crisis", "TALK_NPC", npc("kensei", 9), "SEEN_z1_f9_entry"],
  ["z1_f9_crisis_battle", "OBJECT_USED", obj("obj_block_f9", 9), "SEEN_z1_f9_village_crisis"],
  ["z1_f10_labyrinth_entry", "ENTER_MAP", F(10, "LABYRINTH", "labyrinth_l10")],
  ["z1_f10_clue_west", "OBJECT_USED", obj("obj_insc_l10_west", 10), undefined, false],
  ["z1_f10_clue_east", "OBJECT_USED", obj("obj_insc_l10_east", 10), undefined, false],
  ["z1_f10_seal_puzzle", "OBJECT_USED", obj("obj_insc_l10_main", 10), "!L10_PUZZLE_CLEARED", false],
  ["z1_f10_gatekeeper_intro", "OBJECT_USED", obj("obj_mboss_l10", 10)],
  ["z1_f10_gatekeeper_win", "BATTLE_END", { objectId: "obj_mboss_l10", outcome: "WIN" }],
  ["z1_f10_gatekeeper_retreat", "BATTLE_END", { objectId: "obj_mboss_l10", outcome: "DEFEAT" }, undefined, false],
  ["z1_f10_safe_spot", "OBJECT_USED", obj("obj_safe_10", 10), "L10_GATEKEEPER_CLEARED"],
  ["z1_f10_boss_intro", "OBJECT_USED", obj("obj_boss_l10", 10), "L10_GATEKEEPER_CLEARED"],
  ["z1_f10_boss_phase2", "BOSS_PHASE", { bossId: "boss_l10", phase: 1 }],
  ["z1_f10_makoto_fall", "QUEST_DONE", { questId: "mq_z1_labyrinth_l10" }],
  ["z1_f10_boss_retreat", "BATTLE_END", { bossId: "boss_l10", outcome: "DEFEAT" }, undefined, false],
  ["z1_f10_interlude_chronicle", "OBJECT_USED", { objectId: "obj_stairs_10", floor: 10 }, "SEEN_z1_f10_makoto_fall"]
];

// 17 quest utama Arc 2 (AR-2b Bagian 3), sesuai urutan mulai.
const QUEST17 = ["mq_z1_f6_reach_village", "mq_z1_f6_rest_inn", "mq_z1_f6_rescue", "mq_z1_ascend_f7", "mq_z1_f7_reach_village",
  "mq_z1_f7_rest_inn", "mq_z1_f7_clear_pass", "mq_z1_ascend_f8", "mq_z1_f8_reach_village", "mq_z1_f8_confront", "mq_z1_f8_duel",
  "mq_z1_f8_rest_inn", "mq_z1_ascend_f9", "mq_z1_f9_hall", "mq_z1_f9_crisis", "mq_z1_f9_briefing", "mq_z1_labyrinth_l10"];

// setTime kartu TU-6 (perintah pertama adegan).
const TIMES = { z1_f6_entry: "DUSK", z1_f6_village_warp: "NIGHT", z1_f7_village_news: "DUSK", z1_f7_inn_night: "NIGHT", z1_f8_village_tension: "DUSK",
  z1_f8_after_end: "NIGHT", z1_f9_crisis_win: "DUSK", z1_f9_crisis_report: "NIGHT" };

const nextOf = (c) => c.type === "jump" ? [c.sceneId] : c.type === "battle" ? [c.nextWin, c.nextLose].filter(Boolean) :
  c.type === "choice" ? c.options.map((o) => o.next) : c.type === "puzzle" ? c.answers.map((a) => a.next) : [];

// ---------------------------------------------------------------------------- D1
function partD1() {
  console.log("D1. Data naskah");
  const ids = Object.keys(ARC), miss = [], bad = [], cmds = [].concat(...ids.map((k) => ARC[k].map((c) => [k, c])));
  cmds.forEach(([k, c]) => nextOf(c).forEach((t) => { if (!ARC[t]) miss.push(k + " -> " + t); }));
  TRIGGERS.forEach((t) => { if (!ARC[t.sceneId]) miss.push("pemicu " + t.sceneId); });
  check("Semua sceneId pemicu, jump, next, nextWin, nextLose ada", !miss.length, miss);
  const seen = new Set(), q = TRIGGERS.map((t) => t.sceneId);
  while (q.length) { const k = q.pop(); if (seen.has(k) || !ARC[k]) continue; seen.add(k); ARC[k].forEach((c) => q.push(...nextOf(c))); }
  check("Tidak ada adegan yatim: semua " + ids.length + " adegan terjangkau dari pemicu", seen.size === ids.length, ids.filter((k) => !seen.has(k)));
  check("Tidak ada sceneId yang sama dengan Arc 1", !ids.some((k) => window.AeternaStory.arc1[k]));

  // Delapan adegan permintaan Sesepuh (side quest, ditambah sesudah TU-6) diperiksa isinya di sesepuh_uji.js.
  const SQ = /^z1_f\d+_sq_\w+_(ambil|lapor)$/;
  check("Pemicu tambahan hanya 8 adegan permintaan Sesepuh", J(TRIGGERS.map((t) => t.sceneId).filter((k) => SQ.test(k))) === J(["f6_sq_raider", "f7_sq_sentinel", "f8_sq_slime", "f9_sq_clear"].flatMap((k) => ["z1_" + k + "_ambil", "z1_" + k + "_lapor"])) &&
    ids.filter((k) => SQ.test(k)).length === 8, TRIGGERS.map((t) => t.sceneId).filter((k) => SQ.test(k)));
  const got = TRIGGERS.filter((t) => !SQ.test(t.sceneId)).map((t) => [t.arc, t.sceneId, t.event, J(Object.entries(t.match).sort()), t.reqFlag || null, t.once !== false]);
  const want = SPEC.map(([s, e, m, r, o]) => ["arc2", s, e, J(Object.entries(m).sort()), r || null, o !== false]);
  check("Selain itu tepat 32 pemicu, urutan dan isinya sama dengan AR-2b; daftar Arc 1 (36 + 8 Sesepuh) tidak tertimpa", want.length === 32 && ARC1_TRIGGERS === 44 && J(got) === J(want), got.filter((g, i) => J(g) !== J(want[i])));

  // ID peta, objek, quest, flag, bos yang dipakai pemicu dan naskah.
  const roaming = fs.readFileSync(path.join(ROOT, "js/roaming.js"), "utf8"), lostId = [];
  const objs = (m) => [].concat(MAPS[m].objects || [], MAPS[m].npcs || []).map((o) => o.id);
  const villageIds = (f) => ["npc_innkeeper_f" + f, "npc_elder_f" + f].filter((id) => MAPS["village_" + f].npcs.some((n) => n.id === id)).concat(f === 8 ? ["masaru"] : f === 9 ? ["kensei"] : []);
  TRIGGERS.forEach((t) => {
    const m = t.match, map = m.floor === 10 ? "labyrinth_l10" : "floor_" + m.floor;
    if (m.mapId && !/^village_/.test(m.mapId) && !(MAPS[m.mapId] && MAPS[m.mapId].floor === m.floor && (MAPS[m.mapId].mapType || "FLOOR") === m.mapType)) lostId.push("peta " + m.mapId);
    if (m.objectId && !objs(m.floor ? map : "labyrinth_l10").includes(m.objectId)) lostId.push("objek " + m.objectId);
    if (m.npcId && !villageIds(m.floor).includes(m.npcId)) lostId.push("npc " + m.npcId);
    if (m.questId && !QUESTS[m.questId]) lostId.push("quest " + m.questId);
    if (m.bossId && !MAPS.labyrinth_l10.objects.some((o) => o.bossId === m.bossId)) lostId.push("bos " + m.bossId);
  });
  cmds.forEach(([, c]) => { if ((c.type === "quest" || c.type === "notice") && c.questId && !QUESTS[c.questId]) lostId.push("quest " + c.questId); });
  const setBy = new Set(cmds.filter(([, c]) => c.type === "setFlag").map(([, c]) => c.key));
  ["floor_6", "floor_7", "floor_8", "floor_9", "labyrinth_l10"].forEach((m) => MAPS[m].objects.forEach((o) => { if (o.setFlag) setBy.add(o.setFlag); }));
  cmds.concat(Object.entries(window.AeternaStory.arc1).flatMap(([k, v]) => v.map((c) => [k, c]))).forEach(([, c]) => { if (c.type === "setFlag") setBy.add(c.key); });
  const flagUsed = [];
  TRIGGERS.forEach((t) => { if (t.reqFlag) flagUsed.push(t.reqFlag.replace("!", "")); });
  cmds.forEach(([, c]) => { if (c.type === "choice") c.options.forEach((o) => { if (o.reqFlag) flagUsed.push(o.reqFlag); }); });
  ["floor_6", "floor_7", "floor_8", "floor_9", "labyrinth_l10"].forEach((m) => [].concat(MAPS[m].objects, MAPS[m].npcs || []).forEach((o) => ["reqFlag", "hideFlag", "showFlag", "openFlag"].forEach((f) => { if (o[f] && o[f] !== "ZONE2_OPEN" && !/^md_|^MD_/.test(o[f])) flagUsed.push(o[f].replace("!", "")); })));
  ["F8_DUEL_WON", "F9_READY_L10"].forEach((f) => flagUsed.push(f));
  const noSet = [...new Set(flagUsed)].filter((f) => /^SEEN_/.test(f) ? !ARC[f.slice(5)] && !window.AeternaStory.arc1[f.slice(5)] : !setBy.has(f));
  check("Semua ID peta, NPC, objek, dan quest ada; setiap flag syarat ada yang menyalakan", !lostId.length && !noSet.length, [lostId, noSet]);
  const npcSrc = (map, id, flag) => MAPS[map].npcs.some((n) => n.id === id && n.hideFlag === flag);
  check("NPC masaru (F8_DUEL_WON) dan kensei (F9_READY_L10) ada di peta desa", npcSrc("village_8", "masaru", "F8_DUEL_WON") && npcSrc("village_9_hall", "kensei", "F9_READY_L10"));

  const LEGAL = ["bgm", "sfx", "bg", "narasi", "dialog", "choice", "setFlag", "setParty", "rest", "skipDays", "setTime", "setPopulation", "notice", "quest", "battle", "puzzle", "goto", "jump"];
  check("Hanya perintah sah; tanpa stress, reward, recruit", cmds.every(([, c]) => LEGAL.includes(c.type)) && !/"stress"|"reward"/.test(J(ARC)), [...new Set(cmds.map(([, c]) => c.type))]);
  const words = cmds.filter(([, c]) => /unique skill|dual wielder|[*`]/i.test((c.text || "") + (c.title || "") + J(c.options || "").replace(/[\\]/g, "")));
  check("Tidak menyebut Unique Skill / Dual Wielder; tidak ada tanda markdown tertinggal", !words.length, words.slice(0, 5));
  const leap = cmds.filter(([k, c]) => /lompat|melompat/i.test(c.text || "") && !/^z1_f10_(makoto_fall|interlude)/.test(k)).map(([k, c]) => [k, c.text.slice(0, 90)]);
  console.log("    catatan kata 'lompat' di luar makoto_fall dan Interlude: " + J(leap));

  const COMP = ["Sora", "Toma", "Nata", "Shiori", "Kensei"], ONE = ["Makoto", "Masaru"];
  const NAMED = ["Raiden", "Goro", "Reina", "Nozomi", "Asahi", "Kariya", "Jinpei", "Takumi", "Kagerou", "Yomi"];
  cmds.forEach(([k, c]) => {
    if (c.type !== "dialog") return;
    if (/[()]/.test(c.speaker)) bad.push([k, "nama", c.speaker]);
    const id = c.speaker.toLowerCase(), ex = c.portrait && c.portrait.slice(id.length + 1);
    const ok = COMP.includes(c.speaker) || c.speaker === "Bento" ? ["normal", "serius", "terkejut", "senyum", "sedih"] : NAMED.includes(c.speaker) ? ["normal", "senyum", "sedih"] : ONE.includes(c.speaker) ? ["normal"] : null;
    if (!ok) { if ("portrait" in c) bad.push([k, "NPC generik berpotret", c.speaker]); }
    else if (!c.portrait || !c.portrait.startsWith(id + "_") || !ok.includes(ex)) bad.push([k, c.speaker, c.portrait]);
  });
  check("Potret sesuai aturan; NPC generik tanpa isian portrait", !bad.length, bad);

  const has = (d, id, ext) => ext.some((e) => fs.existsSync(path.join(ROOT, "assets", d, id + "." + e))), lost = [];
  cmds.forEach(([, c]) => {
    if (c.type === "sfx" && !has("sfx", c.id, ["ogg", "mp3"])) lost.push("sfx " + c.id);
    if (c.type === "bgm" && c.track !== "none" && c.track !== "sorrow" && !has("bgm", c.track, ["ogg", "mp3"])) lost.push("bgm " + c.track);
    if (c.type === "bg" && !has("bg", c.id, ["webp", "png"])) lost.push("bg " + c.id);
    if (c.portrait && !has("portraits", c.portrait, ["webp", "png"])) lost.push("potret " + c.portrait);
    if (c.type === "battle" && !has("arenas", c.encounter.arenaId + "_play", ["webp", "png"])) lost.push("arena " + c.encounter.arenaId);
  });
  check("Semua sfx, bgm, bg, potret, dan arena ada berkasnya", !lost.length, [...new Set(lost)]);

  const choices = cmds.filter(([, c]) => c.type === "choice");
  check("Pilihan (" + choices.length + "): 2-4 opsi, label maksimal 40 karakter, tanpa trust (D157)",
    choices.every(([, c]) => c.options.length >= 2 && c.options.length <= 4 && c.options.every((o) => o.label.length <= 40 && o.next &&
      Object.keys(o).every((x) => ["label", "next", "reqFlag", "hideIfLocked"].includes(x)))),
    choices.filter(([, c]) => c.options.some((o) => o.label.length > 40)));

  const battles = Object.fromEntries(cmds.filter(([, c]) => c.type === "battle"));
  const chief = (name) => ({ speciesId: "mon_z1_raider_chief", level: 9, tier: "MINI_BOSS", customName: name, breakGauge: 5 }), mob = { speciesId: "mon_z1_raider", level: 8, tier: "MOB" };
  const b7 = battles.z1_f7_mboss_intro, b8 = battles.z1_f8_duel_match, b9 = battles.z1_f9_crisis_battle;
  check("Isian 3 laga adegan sesuai kartu (Kepala Penjarah L7 dan L9A, duel L8)", Object.keys(battles).length === 3 &&
    J(b7.encounter.enemies) === J([chief("Kepala Penjarah Bukit")]) && b7.nextWin === "z1_f7_mboss_win" && !b7.nextLose && b7.encounter.canFlee === false &&
    J(b9.encounter.enemies) === J([Object.assign(chief("Kepala Penjarah"), { hpMult: 1 }), mob, mob]) && b9.nextWin === "z1_f9_crisis_win" && !b9.nextLose && b9.encounter.canFlee === false &&
    J(b8.encounter.enemies) === J([{ duelistId: "duel_masaru", level: 10 }]) && b8.encounter.duel.limitPct === 40 && b8.encounter.arenaId === "z1_plains" &&
    b8.nextWin === "z1_f8_duel_aftermath" && b8.nextLose === "z1_f8_duel_lose", battles);
  check("Adegan fase bos tanpa battle dan goto", !ARC.z1_f10_boss_phase2.some((c) => ["battle", "goto", "jump", "choice"].includes(c.type)));
  const gotos = cmds.filter(([, c]) => c.type === "goto");
  check("Satu goto (akhir L10A) ke floor_9 titik before_stairs", gotos.length === 1 && gotos[0][0] === "z1_f9_dawn_end" && J(gotos[0][1].roamingConfig) === J({ mapType: "FLOOR", floor: 9, zone: 1, mapId: "floor_9", spawn: "before_stairs" }) && MAPS.floor_9.spawns.before_stairs, gotos);
  const recruited = new Set(["sora"].concat(Object.values(window.AeternaStory.arc1).flat().filter((c) => c.type === "recruit").map((c) => c.charId)));
  check("Tokoh setParty Arc 2 sudah direkrut di Arc 1", cmds.filter(([, c]) => c.type === "setParty").every(([, c]) => c.charIds.every((x) => recruited.has(x))), [...recruited]);

  check("setTime tepat 8 adegan, selalu perintah pertama", J(Object.fromEntries(cmds.filter(([, c]) => c.type === "setTime").map(([k, c]) => [k, c.time]))) === J(TIMES) && Object.keys(TIMES).every((k) => ARC[k][0].type === "setTime"));
  const act = (a) => cmds.filter(([, c]) => c.type === "quest" && c.action === a).map(([, c]) => c.questId);
  const auto = QUEST17.filter((x) => QUESTS[x].autoComplete);
  check("17 quest Arc 2 dimulai naskah; semuanya ditutup naskah atau autoComplete (" + auto.join(", ") + ")", J(act("START")) === J(QUEST17) &&
    J(act("COMPLETE").sort()) === J(["mq_z1_ascend_f6"].concat(QUEST17.filter((x) => !auto.includes(x))).sort()) && J(auto) === J(["mq_z1_f6_rescue", "mq_z1_labyrinth_l10"]), [act("START"), act("COMPLETE")]);
  const last = (k) => ARC[k][ARC[k].length - 1];
  check("L10D: z1_f10_solo_end ditutup notice ber-questId, tanpa jump", J(last("z1_f10_solo_end")) === J({ type: "notice", questId: "mq_z1_labyrinth_l10" }) && !ARC.z1_f10_solo_end.some((c) => c.type === "jump" || c.type === "quest"));
  const inter = cmds.filter(([k]) => /interlude/.test(k)).map(([, c]) => c), first = ARC.z1_f10_interlude_chronicle;
  check("Interlude: skipDays 4 lalu setPopulation 9812; ditutup notice; tanpa setFlag, goto, setTime", first[0].type === "skipDays" && first[0].days === 4 && first[1].type === "setPopulation" && first[1].value === 9812 &&
    J(last("z1_f10_interlude_chime")) === J({ type: "notice", title: "Akhir Zona 1 — Dataran Mula" }) && !inter.some((c) => ["setFlag", "goto", "setTime"].includes(c.type)));

  const counts = {}; ids.forEach((k) => { counts[k] = ARC[k].filter((c) => c.type === "narasi" || c.type === "dialog").length; });
  const diff = [...new Set(ids.concat(Object.keys(LINES)))].filter((k) => counts[k] !== (SQ.test(k) ? 6 : LINES[k]));
  check("Urutan adegan dan jumlah baris narasi/dialog sama dengan naskah (total " + ids.reduce((n, k) => n + counts[k], 0) + ")", !diff.length && J(ids.filter((k) => !SQ.test(k))) === J(Object.keys(LINES)), diff.map((k) => [k, counts[k], LINES[k]]));
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const at = ["cerita_arc1", "cerita_arc2", "cerita_engine"].map((f) => html.indexOf("js/" + f + ".js"));
  check("Terdaftar di index.html (sesudah arc1, sebelum engine) dan SHELL_FILES", at[0] > 0 && at[0] < at[1] && at[1] < at[2] && sw.includes('"./js/cerita_arc2.js"'));
}

// ---------------------------------------------------------------------------- Rangkaian langkah pemain
const W = (id) => new Function("return (async () => { await __p.walk(" + J(id) + "); })()");
// Kensei berada di dalam aula (ruangan village_9_hall): masuk lewat pintunya bila masih di halaman desa.
const kenseiInHall = async () => { await __p.settle(); if (Roaming.getState().mapId === "village_9") await __p.walk("obj_room_hall"); await __p.walk("kensei"); };
const intoHall = async (id) => { if (id !== "kensei") return; await __p.settle(); if (Roaming.getState().mapId === "village_9") await __p.walk("obj_room_hall"); };
const leaveVillage9 = async () => { await __p.settle(); if (Roaming.getState().mapId === "village_9_hall") await __p.walk("obj_room_out"); await __p.walk("obj_vexit_9"); };
const STEPS = [
  ["tangga ke Lantai 6", W("obj_stairs_5"), ["z1_f6_entry"], "DUSK"],
  ["gerbang Desa Lantai 6", W("obj_vgate_6"), ["z1_f6_village_warp"], "NIGHT"],
  ["Pemilik Penginapan L6", W("npc_innkeeper_f6"), ["z1_f6_inn_night"], "DAY"],
  ["keluar desa L6", W("obj_vexit_6"), []],
  ["cekungan utara L6", W("obj_trap_f6"), ["z1_f6_trap_ambush", "z1_f6_rescue_after"]],
  ["tangga ke Lantai 7", W("obj_stairs_6"), ["z1_f7_entry"], "DAY"],
  ["gerbang Desa Lantai 7", W("obj_vgate_7"), ["z1_f7_village_news"], "DUSK"],
  ["Pemilik Penginapan L7", W("npc_innkeeper_f7"), ["z1_f7_inn_night"], "DAY"],
  ["keluar desa L7", W("obj_vexit_7"), []],
  ["penghadang Lantai 7", W("obj_block_f7"), ["z1_f7_mboss_intro"]],
  ["tangga ke Lantai 8", W("obj_stairs_7"), ["z1_f8_entry"], "DAY"],
  ["gerbang Desa Lantai 8", W("obj_vgate_8"), ["z1_f8_village_tension"], "DUSK"],
  ["menghampiri Masaru", W("masaru"), ["z1_f8_public_trial"], "DUSK"],
  ["duel Masaru", W("masaru"), ["z1_f8_duel_match"], "NIGHT"],
  ["Pemilik Penginapan L8", W("npc_innkeeper_f8"), ["z1_f8_inn_night"], "DAY"],
  ["keluar desa L8", W("obj_vexit_8"), []],
  ["tangga ke Lantai 9", W("obj_stairs_8"), ["z1_f9_entry"], "DAY"],
  ["gerbang Desa Lantai 9", W("obj_vgate_9"), []],
  ["Kensei di aula", kenseiInHall, ["z1_f9_village_crisis"], "DAY"],
  ["keluar desa L9", leaveVillage9, []],
  ["penghadang Lantai 9", W("obj_block_f9"), ["z1_f9_crisis_battle"], "DUSK"],
  ["kembali ke desa L9", W("obj_vgate_9"), []],
  ["lapor lalu rapat besar", kenseiInHall, ["z1_f9_crisis_report"], "DAY"],
  ["tangga ke Labirin", W("obj_stairs_9"), ["z1_f10_labyrinth_entry"]],
  ["prasasti barat", W("obj_insc_l10_west"), ["z1_f10_clue_west"]],
  ["tuas lorong timur", W("obj_switch_l10_1"), []],
  ["prasasti timur", W("obj_insc_l10_east"), ["z1_f10_clue_east"]],
  ["prasasti gerbang utama", W("obj_insc_l10_main"), ["z1_f10_seal_puzzle"]],
  ["Ksatria Penjaga", W("obj_mboss_l10"), ["z1_f10_gatekeeper_intro", "z1_f10_gatekeeper_win"]],
  ["Safe Spot", W("obj_safe_10"), ["z1_f10_safe_spot"]],
  ["Alpha Padang", W("obj_boss_l10"), ["z1_f10_boss_intro", "z1_f10_boss_phase2", "z1_f10_makoto_fall"]],
  // Interlude dimulai dari tangga Labirin sesudah ditanya (Perbaikan 2B).
  ["tangga penutup zona", W("obj_stairs_10"), ["z1_f10_interlude_chronicle"]]
];
const STORY = [].concat(...STEPS.map((s) => s[2]));
const ROOTS = new Set(SPEC.map((s) => s[0]));
const idx = (name) => { const i = STEPS.findIndex((s) => s[0] === name); if (i < 0) throw new Error("langkah? " + name); return i; };

// Save di ujung Arc 1 (berdiri di floor_5, L5 beres), dimainkan dengan langkah TU-5.
async function arc1Save(browser, base) {
  const file = process.env.TU6_AWAL;
  if (file && fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
  console.log("    memainkan Arc 1 lebih dulu ...");
  const errors = [], g = await TU5.openGame(browser, base, errors);
  await g.run(0, TU5.STEPS.length - 2);
  const save = await g.ev(() => { Sistem.save(); return Object.assign({}, localStorage); });
  await g.close();
  if (errors.length) throw new Error("Arc 1: " + errors[0]);
  if (file) fs.writeFileSync(file, J(save));
  return save;
}

async function openAt(browser, base, errors, save) {
  const g = await TU5.openGame(browser, base, errors, STEPS);
  await g.ev((s) => { localStorage.clear(); Object.keys(s).forEach((k) => localStorage.setItem(k, s[k])); }, save);
  // Halaman ini belum memuat permainan; muat ulang supaya layar judul membaca save.
  await g.reload();
  const snap = g.snap;
  g.snap = async () => Object.assign(await snap(), await g.ev(() => ({ time: Sistem.state.world.timeOfDay, pop: Sistem.state.world.population })));
  g.go = (a, b) => g.run(idx(a), idx(b || a));
  g.scenes = () => g.ev(() => __p.scenes.slice());
  // Menyentuh objek yang masih terkunci: tetap di peta yang sama, tanpa adegan (laga penghadang hanya
  // dari adegan), dan lockedText tampil. Kawanan liar di jalan boleh menyela.
  g.locked = (id) => g.ev(async (t) => {
    await __p.settle();
    const map = Roaming.getState().mapId, tn = __p.toasts.length, s = __p.scenes.filter((x) => x !== "|").length, n = __p.events.length;
    let err = null;
    __p.said = "";
    try { await __p.walk(t); } catch (e) { err = e.message; }
    const def = AeternaMaps[map].objects.find((o) => o.id === t), said = [__p.said].concat(__p.toasts.slice(tn)).join(" | ");
    return { ok: Roaming.getState().mapId === map && said.includes(def.lockedText) && __p.scenes.filter((x) => x !== "|").length === s, touched: __p.events.slice(n).some((e) => e.objectId === t), said, err };
  }, id);
  return g;
}

// ---------------------------------------------------------------------------- D2
async function partD2(browser, base, save) {
  console.log("D2. Alur penuh dari tangga Lantai 5 sampai Interlude");
  const errors = [], g = await openAt(browser, base, errors, save);
  await g.ev(() => {
    // Jawab salah sekali di teka-teki segel, lalu benar.
    let wrong = 0;
    __p.pick = (btns) => { const w = btns.find((x) => x.textContent.startsWith("Mahkota")); if (!w || wrong) return null; wrong++; return w; };
    // Catat isi pilihan Masaru (opsi ke-4 bersyarat BETA_SUSPICION_L1).
    __p.trial = null;
    const pick = __p.pick;
    __p.pick = (btns) => { if (__p.scenes[__p.scenes.length - 1] === "z1_f8_public_trial") __p.trial = btns.map((x) => x.textContent); return pick(btns); };
  });
  const start = await g.snap(), at = {}, party = [], lock = {};
  check("Mulai di Lantai 5 tanpa flag Arc 2", start.map === "floor_5" && !start.flags.some((f) => /^(F[6-9]|L10)_|^SEEN_z1_f([6-9]|10)_/.test(f)) && start.active.includes("mq_z1_ascend_f6"), start);
  for (let i = 0; i < STEPS.length; i++) {
    const [name, , roots, time] = STEPS[i];
    const n = await g.ev(() => __p.scenes.length);
    if (name === "gerbang Desa Lantai 6") lock.stairs6 = await g.ev(() => !Sistem.state.flags.F6_TRAP_CLEARED && !__p.find("obj_trap_f6").visible);
    if (name === "gerbang Desa Lantai 7") lock.block7 = await g.locked("obj_block_f7");
    if (name === "gerbang Desa Lantai 8") lock.stairs8 = await g.locked("obj_stairs_8");
    if (name === "Pemilik Penginapan L8") lock.gone8 = await g.ev(() => { const o = __p.find("masaru"); return !o || o.visible === false; });
    if (name === "gerbang Desa Lantai 9") { lock.block9 = await g.locked("obj_block_f9"); lock.stairs9 = await g.locked("obj_stairs_9"); }
    if (name === "kembali ke desa L9") lock.stairs9b = await g.locked("obj_stairs_9");
    if (name === "prasasti barat") { lock.door1 = await g.locked("obj_door_l10_1"); lock.side = await g.locked("obj_door_l10_side"); }
    if (name === "prasasti gerbang utama") {
      // Percobaan pertama salah: gerbang tetap tertutup dan prasasti bisa dicoba lagi.
      await g.go(name);
      lock.puzzle = await g.ev(() => ({ fail: __p.scenes.includes("z1_f10_seal_puzzle_fail"), open: !!Sistem.state.flags.L10_PUZZLE_CLEARED }));
    }
    const m = await g.ev(() => __p.scenes.length);
    await g.run(i, i);
    const s = at[name] = await g.snap();
    s.roots = (await g.ev((x) => __p.scenes.slice(x), name === "prasasti gerbang utama" ? m : n)).filter((x) => ROOTS.has(x));
    s.objs = await g.ev(() => Object.fromEntries(Roaming.getMapInfo().objects.map((o) => [o.id, o.visible])));
    party.push([name, s.party.join()]);
    process.stdout.write("    . " + name + " -> " + (s.map || s.screen) + " hari " + s.day + " " + s.time + " [" + s.roots.join(" ") + "]\n");
    if (J(s.roots.filter((x) => roots.includes(x))) !== J(roots)) check(name + ": adegan " + roots.join(", "), false, s.roots);
    if (time && s.time !== time) check(name + ": waktu " + time, false, s.time);
  }
  const log = await g.ev(() => ({ scenes: __p.scenes, battles: __p.battles, boxes: __p.boxes, notices: __p.notices, toasts: __p.toasts, confirms: __p.confirms, trial: __p.trial }));
  const end = await g.snap();
  const roots = log.scenes.filter((x) => ROOTS.has(x)), once = roots.filter((x) => x !== "z1_f10_seal_puzzle");
  check("Semua " + STORY.length + " adegan akar terputar sesuai urutan cerita, tepat sekali (teka-teki dua kali: salah lalu benar)",
    J(once.filter((x) => x !== "z1_f9_briefing_gate")) === J(STORY.filter((x) => x !== "z1_f10_seal_puzzle")) && roots.filter((x) => x === "z1_f10_seal_puzzle").length === 2, roots);
  const mustSeen = STORY.concat(["z1_f10_labyrinth_entry"]).filter((x) => !end.flags.includes("SEEN_" + x));
  check("Flag SEEN tercatat untuk semua adegan akar", !mustSeen.length, mustSeen);
  check("Lantai 6: tangga dan jebakan baru muncul lewat cerita; kawanan ditanya dulu, dua gelombang", lock.stairs6 === true && log.confirms.filter((x) => /gelombang/.test(x)).length === 1 && /2 gelombang/.test(log.confirms[0]) &&
    log.battles.filter((b) => b.scene === "|" || /trap_ambush/.test(b.scene)).length >= 2 && at["cekungan utara L6"].flags.includes("F6_TRAP_CLEARED"), [lock.stairs6, log.confirms]);
  check("Lantai 7: penghadang disentuh sebelum cerita hanya memberi pesan", lock.block7.ok && lock.block7.touched, lock.block7);
  check("Lantai 8: tangga terkunci sampai menginap; Masaru hilang dari alun-alun sesudah duel", lock.stairs8.ok && lock.stairs8.touched && lock.gone8 && at["Pemilik Penginapan L8"].flags.includes("F8_INN_RESTED") && !at["duel Masaru"].flags.includes("F8_INN_RESTED"), lock);
  check("Lantai 9: Celah Timur dan tangga Labirin terkunci sebelum waktunya (juga sesudah Celah Timur beres)", [lock.block9, lock.stairs9, lock.stairs9b].every((x) => x.ok && x.touched), lock);
  check("Labirin: gerbang utama dan pintu samping terkunci; jawaban salah tidak membuka gerbang", lock.door1.ok && lock.side.ok && lock.puzzle.fail && !lock.puzzle.open && at["prasasti gerbang utama"].flags.includes("L10_PUZZLE_CLEARED"), lock);
  const goto9 = at["lapor lalu rapat besar"], spot = MAPS.floor_9.spawns.before_stairs;
  check("Akhir rapat besar: pemain di floor_9 titik before_stairs, F9_READY_L10 menyala", goto9.map === "floor_9" && goto9.cell === spot.col + "," + spot.row && goto9.flags.includes("F9_READY_L10"), [goto9.map, goto9.cell, spot]);
  check("Party solo di luar Labirin, 4 orang di dalam", party.every(([n, p], i) => i < idx("tangga ke Labirin") ? p === "sora" : p.split(",").length === 4), party);
  const fight = (scene) => log.battles.find((b) => b.scene === scene);
  check("Party laga adegan: L7 Sora-Kensei-Nata, L8 Sora sendiri, L9 Sora-Toma", J(fight("z1_f7_mboss_intro").party) === '["sora","kensei","nata"]' && J(fight("z1_f8_duel_match").party) === '["sora"]' && J(fight("z1_f9_crisis_battle").party) === '["sora","toma"]');
  const iP = log.scenes.indexOf("z1_f10_boss_phase2"), iM = log.scenes.indexOf("z1_f10_makoto_fall");
  check("Adegan fase bos diputar di tengah laga Alpha Padang, lalu laga selesai dan Makoto gugur", iP > 0 && iP < iM && log.battles.filter((b) => b.enemies.includes("boss_l10")).length === 1, log.scenes.slice(-14));
  check("Opsi ke-4 di depan Masaru mengikuti flag Arc 1 BETA_SUSPICION_L1, tanpa nama flag di layar", log.trial && log.trial.length === (start.flags.includes("BETA_SUSPICION_L1") ? 4 : 3) && !log.trial.some((x) => /\[|FLAG|BETA_/.test(x)), log.trial);

  const notDone = QUEST17.filter((x) => end.done.filter((y) => y === x).length !== 1);
  check("17 quest utama Arc 2 selesai, masing-masing sekali; tidak ada yang tertinggal aktif", !notDone.length && !end.active.some((x) => /^mq_/.test(x)), [notDone, end.active]);
  const days = ["tangga ke Lantai 6", "Pemilik Penginapan L6", "Pemilik Penginapan L7", "Pemilik Penginapan L8", "lapor lalu rapat besar", "Alpha Padang", "tangga penutup zona"].map((n) => at[n].day);
  check("Hari cerita 4, 5, 6, 7, 8, lalu 12 sesudah Interlude (ditanya dulu di tangga); populasi 9812", J(days) === "[4,5,6,7,8,8,12]" && end.pop === 9812 && log.confirms.length === 2 && /penutup zona/.test(log.confirms[1]), [days, end.pop, log.confirms]);
  const title = QUESTS.mq_z1_labyrinth_l10.title;
  const nt = log.notices.filter((x) => x.includes("Quest utama selesai" + title));
  check("L10D: quest Labirin diberitakan satu kali (notice), tanpa kotak \"Quest selesai\" untuk quest yang sama", nt.length === 1 && !log.boxes.some((b) => b.kind === "done" && b.quest === "mq_z1_labyrinth_l10") && !log.toasts.some((t) => t.includes(title) && /selesai/i.test(t)), [log.notices, log.boxes.slice(-4), log.toasts.filter((t) => t.includes(title))]);
  const boxes = QUEST17.slice(0, 16).filter((x) => log.boxes.filter((b) => b.kind === "done" && b.quest === x).length !== 1);
  check("16 quest lain diberitakan lewat satu kotak \"Quest selesai\"", !boxes.length, boxes);
  check("Interlude ditutup notice Akhir Zona 1; pemain kembali ke Labirin", log.notices[log.notices.length - 1].includes("Akhir Zona 1 — Dataran Mula") && end.map === "labyrinth_l10", [log.notices, end.map]);
  const up = await g.locked("obj_stairs_10");
  check("Tangga Lantai 11 tetap tertutup (Zona 2 belum ada)", up.ok && up.touched, up);
  await g.ev(async () => { await __p.walk("obj_portal_l10_out"); });
  const out = await g.snap(), replay = (await g.scenes()).filter((x) => ROOTS.has(x)).length;
  check("Portal keluar: kembali ke floor_9, party solo, tidak ada adegan terulang", out.map === "floor_9" && J(out.party) === '["sora"]' && replay === roots.length, out);
  await g.ev(async () => { await __p.walk("obj_vgate_9"); });
  const noKensei = (map) => g.ev((m) => { const o = __p.find("kensei"); return Roaming.getState().mapId === m && (!o || o.visible === false); }, map);
  const yard = await noKensei("village_9");
  await g.ev(async () => { await __p.walk("obj_room_hall"); });
  check("Kensei tidak lagi di Desa Lantai 9 (halaman dan aula)", yard && await noKensei("village_9_hall"));
  check("Tidak ada error atau warning konsol selama alur penuh", !errors.length, errors.slice(0, 8));
  console.log("    laga: " + log.battles.length + ", adegan Arc 2 diputar: " + new Set(log.scenes.filter((x) => ARC[x])).size);
  await g.close();
}

// ---------------------------------------------------------------------------- D3
async function partD3(browser, base, save) {
  console.log("D3. Kalah, duel diulang, dan Mundur (pilihan terakhir di setiap adegan)");
  const errors = [], g = await openAt(browser, base, errors, save);
  await g.ev(() => { __p.choose = "last"; __p.pick = (b) => b.find((x) => x.textContent.startsWith("Taring → Perisai")) || b.find((x) => x.textContent === "Mulai sekarang") || null; });
  const lose = (plan) => g.ev((p) => { __p.plan.lose = p; }, plan);
  const count = async (id) => (await g.scenes()).filter((x) => x === id).length;
  let s;

  await g.go("tangga ke Lantai 6", "keluar desa L6");
  await lose({ enemy: "mon_z1_wolf", count: 1 });
  await g.go("cekungan utara L6");
  s = await g.snap();
  const t1 = { map: s.map, flag: s.flags.includes("F6_TRAP_CLEARED"), after: await count("z1_f6_rescue_after") };
  if (s.map === "village_6") await g.go("keluar desa L6");
  await g.go("cekungan utara L6");
  s = await g.snap();
  check("Lantai 6 Mundur dari kepungan, lalu diulang sampai menang; adegan pembuka sekali saja", !t1.flag && !t1.after && s.flags.includes("F6_TRAP_CLEARED") && (await count("z1_f6_trap_ambush")) === 1 && (await count("z1_f6_rescue_after")) === 1, [t1, s.map]);

  await g.go("tangga ke Lantai 7", "keluar desa L7");
  await lose({ scene: "z1_f7_mboss_intro", count: 1 });
  await g.go("penghadang Lantai 7");
  s = await g.snap();
  const s7 = s.map === "village_7" && !s.flags.includes("F7_MBOSS_CLEARED") && !s.flags.includes("SEEN_z1_f7_mboss_intro") && J(s.party) === '["sora"]';
  await g.go("keluar desa L7", "penghadang Lantai 7");
  s = await g.snap();
  check("Lantai 7 Mundur ke desa, lalu diulang sampai menang", s7 && s.flags.includes("F7_MBOSS_CLEARED"), [s7, s.map]);

  await g.go("tangga ke Lantai 8", "menghampiri Masaru");
  await lose({ scene: "z1_f8_duel_match", count: 2 });
  const duel = [];
  for (let i = 0; i < 2; i++) {
    await g.go("duel Masaru");
    s = await g.snap();
    const o = await g.ev(() => { const x = __p.find("masaru"); return { masaru: !!x && x.visible !== false, hp: Sistem.state.roster.sora.hp }; });
    duel.push({ map: s.map, lose: await count("z1_f8_duel_lose"), masaru: o.masaru, hp: o.hp, won: s.flags.includes("F8_DUEL_WON"), quest: s.active.includes("mq_z1_f8_duel") });
  }
  await g.go("duel Masaru");
  s = await g.snap();
  check("Duel kalah dua kali: tetap di Desa L8, Masaru masih ada, quest duel aktif; menang di duel ketiga", duel.every((d, i) => d.map === "village_8" && d.lose === i + 1 && d.masaru && d.hp > 0 && !d.won && d.quest) &&
    s.flags.includes("F8_DUEL_WON") && s.done.includes("mq_z1_f8_duel") && (await count("z1_f8_duel_match")) === 3, [duel, s.flags.filter((f) => /F8/.test(f))]);

  await g.go("Pemilik Penginapan L8", "keluar desa L9");
  await lose({ scene: "z1_f9_crisis_battle", count: 1 });
  await g.go("penghadang Lantai 9");
  s = await g.snap();
  const s9 = s.map === "village_9" && !s.flags.includes("F9_CRISIS_CLEARED") && J(s.party) === '["sora"]';
  await g.go("keluar desa L9", "kembali ke desa L9");
  s = await g.snap();
  check("Lantai 9 Mundur dari Celah Timur ke desa, lalu diulang sampai menang", s9 && s.flags.includes("F9_CRISIS_CLEARED"), [s9, s.map]);

  // Menunda rapat: "Tunggu sebentar dulu", lalu bicara lagi dan mulai.
  await g.ev(() => { __p.pickMain = __p.pick; __p.pick = (b) => b.find((x) => x.textContent === "Tunggu sebentar dulu") || __p.pickMain(b); });
  await g.go("lapor lalu rapat besar");
  s = await g.snap();
  const wait = s.map === "village_9_hall" && !s.flags.includes("F9_BRIEFING_STARTED") && (await count("z1_f9_briefing_wait")) === 1;
  await g.ev(() => { __p.pick = __p.pickMain; });
  await g.go("lapor lalu rapat besar", "prasasti gerbang utama");
  check("Rapat besar bisa ditunda lalu dimulai lagi dengan bicara ke Kensei", wait && (await g.snap()).map === "labyrinth_l10", s);

  for (const [step, object, scene, flag] of [["Ksatria Penjaga", "obj_mboss_l10", "z1_f10_gatekeeper_retreat", "L10_GATEKEEPER_CLEARED"], ["Alpha Padang", "obj_boss_l10", "z1_f10_boss_retreat", "SEEN_z1_f10_makoto_fall"]]) {
    const times = [];
    for (let i = 0; i < 2; i++) {
      await lose({ object, count: 1 }); // hanya laga objek ini, bukan kawanan sejenis di jalan
      await g.go(step);
      s = await g.snap();
      times.push({ map: s.map, lose: await count(scene), flag: s.flags.includes(flag), party: s.party.length });
      if (s.map !== "labyrinth_l10") await g.go("tangga ke Labirin");
    }
    await g.go(step);
    s = await g.snap();
    check(step + ": Mundur dua kali (adegan mundur terputar tiap kali), masuk lagi, lalu menang", times.every((t, i) => t.lose === i + 1 && !t.flag) && s.flags.includes(flag), [times, s.map]);
    console.log("    sesudah Mundur dari " + step + ": " + J(times.map((t) => t.map + " party " + t.party)));
    if (step === "Ksatria Penjaga") await g.go("Safe Spot");
  }
  await g.go("tangga penutup zona");
  check("Pembuka bos dan pembuka penjaga hanya sekali walau diulang", (await count("z1_f10_boss_intro")) === 1 && (await count("z1_f10_gatekeeper_intro")) === 1 && (await count("z1_f10_boss_phase2")) === 1);
  s = await g.snap();
  const left = QUEST17.filter((x) => !s.done.includes(x));
  check("Sesudah semua kekalahan: 17 quest selesai, hari 12, populasi 9812, Interlude terputar", !left.length && s.day === 12 && s.pop === 9812 && s.flags.includes("SEEN_z1_f10_interlude_chronicle"), [left, s.day, s.pop]);
  check("Tidak ada error atau warning konsol (alur dengan kekalahan)", !errors.length, errors.slice(0, 8));
  await g.close();
}

// ---------------------------------------------------------------------------- D4
async function partD4(browser, base, save) {
  console.log("D4. Tutup dan muat ulang di tengah cerita");
  const errors = [], g = await openAt(browser, base, errors, save);
  const tools = () => g.ev(() => { __p.pick = (b) => b.find((x) => x.textContent.startsWith("Taring → Perisai")) || null; });
  const cut = async (step, id, scene) => { await g.ev(intoHall, id); await g.ev(async ([a, b]) => { await __p.walk(a, { stopAt: b }); }, [id, scene]); await g.reload(); await tools(); return g.snap(); };
  await tools();
  let s;
  // [langkah, objek yang disentuh, adegan tempat aplikasi ditutup, adegan yang wajib tercatat sesudah langkah diulang]
  const CUTS = [
    ["tangga ke Lantai 6", "obj_stairs_5", "z1_f6_entry_end", "z1_f6_entry"],
    ["gerbang Desa Lantai 6", "obj_vgate_6", "z1_f6_village_warp_end", "z1_f6_village_warp"],
    ["Pemilik Penginapan L6", "npc_innkeeper_f6", "z1_f6_inn_night_a", "z1_f6_inn_night"],
    ["cekungan utara L6", "obj_trap_f6", "z1_f6_rescue_after_end", "z1_f6_rescue_after"],
    ["penghadang Lantai 7", "obj_block_f7", "z1_f7_mboss_intro", "z1_f7_mboss_intro"],
    ["menghampiri Masaru", "masaru", "z1_f8_trial_challenge", "z1_f8_public_trial"],
    ["duel Masaru", "masaru", "z1_f8_duel_aftermath", "z1_f8_duel_match"],
    ["Pemilik Penginapan L8", "npc_innkeeper_f8", "z1_f8_inn_protect", "z1_f8_inn_night"],
    ["Kensei di aula", "kensei", "z1_f9_crisis_end", "z1_f9_village_crisis"],
    ["penghadang Lantai 9", "obj_block_f9", "z1_f9_crisis_battle", "z1_f9_crisis_battle"],
    ["lapor lalu rapat besar", "kensei", "z1_f9_briefing_gate", null],
    ["prasasti gerbang utama", "obj_insc_l10_main", "z1_f10_seal_puzzle", "z1_f10_seal_puzzle"],
    ["Ksatria Penjaga", "obj_mboss_l10", "z1_f10_gatekeeper_win", "z1_f10_gatekeeper_win"],
    ["Alpha Padang", "obj_boss_l10", "z1_f10_boss_phase2", null]
  ];
  let at = 0;
  const saves = {}; // save tepat sebelum langkah, dipakai ulang di bawah
  for (const [step, id, scene, seen] of CUTS) {
    const i = idx(step);
    if (i > at) await g.run(at, i - 1);
    saves[step] = await g.ev(() => { Sistem.save(); return Object.assign({}, localStorage); });
    s = await cut(step, id, scene);
    // Adegan ENTER_MAP dan QUEST_DONE diputar ulang sendiri saat dimuat; yang lain dengan menyentuh objeknya lagi.
    const auto = seen && s.flags.includes("SEEN_" + seen), moved = !!seen && auto;
    if (!moved) await g.run(i, i);
    s = await g.snap();
    check("Ditutup di " + scene + ": cerita bisa diteruskan" + (auto ? " (terulang sendiri saat dimuat)" : ""), !seen || s.flags.includes("SEEN_" + seen), [s.map, s.active]);
    at = i + 1;
  }
  await g.go("tangga penutup zona");
  s = await g.snap();
  const left = QUEST17.filter((x) => !s.done.includes(x));
  check("Sesudah 14 kali muat ulang: 17 quest selesai dan Interlude terputar", !left.length && s.flags.includes("SEEN_z1_f10_interlude_chronicle"), [left, s.map]);
  check("Hari dan populasi tetap benar (12, 9812)", s.day === 12 && s.pop === 9812, [s.day, s.pop]);
  check("Muat ulang: tidak ada error konsol", !errors.length, errors.slice(0, 8));
  await g.close();

  // Titik rawan: ditutup sesudah perintah yang langsung tersimpan (rest, flag), sebelum adegannya selesai.
  const lateErrors = [];
  const from = async (step, id, scene) => {
    const h = await openAt(browser, base, lateErrors, saves[step]);
    await h.ev(intoHall, id);
    await h.ev(async ([a, b]) => { await __p.walk(a, { stopAt: b }); }, [id, scene]);
    return h;
  };
  let h = await from("Pemilik Penginapan L6", "npc_innkeeper_f6", "z1_f6_inn_night_rest");
  await h.ev(async () => { while (Sistem.state.world.day === 4) { document.getElementById("story-box").click(); await new Promise((ok) => setTimeout(ok, 40)); } });
  await h.reload();
  await h.go("Pemilik Penginapan L6");
  s = await h.snap();
  check("Ditutup tepat sesudah rest di penginapan L6: adegan bisa diulang", s.flags.includes("F6_RESCUE_STARTED") && s.active.includes("mq_z1_f6_rescue"), s);
  console.log("    catatan: hari sesudah adegan menginap diulang = " + s.day + " (lurus = 5)");
  await h.close();

  h = await from("Alpha Padang", "obj_boss_l10", "z1_f10_hollow_birth");
  await h.reload();
  s = await h.snap();
  const again = s.flags.includes("SEEN_z1_f10_makoto_fall") && !s.flags.includes("SEEN_z1_f10_interlude_chronicle");
  await h.go("tangga penutup zona");
  s = await h.snap();
  check("Ditutup di tengah adegan Makoto gugur: rangkaian L10D terputar lagi sendiri, Interlude menyusul di tangga", again && s.flags.includes("SEEN_z1_f10_interlude_chronicle") && s.day === 12 && s.done.includes("mq_z1_labyrinth_l10"), [again, s.map, s.day]);
  await h.close();

  // Rapat besar L9B-L10A: satu rangkaian panjang sejak F9_BRIEFING_STARTED. Ditutup di mana pun sebelum F9_READY_L10,
  // Kensei harus masih ada dan rapat bisa diulang sampai tangga Labirin terbuka.
  for (const scene of ["z1_f9_briefing_start", "z1_f9_briefing_boss", "z1_f9_briefing_oath_end", "z1_f9_night_before", "z1_f9_makoto_secret", "z1_f9_dawn_march"]) {
    h = await from("lapor lalu rapat besar", "kensei", scene);
    await h.reload();
    const cutAt = await h.snap(), kensei = await h.ev(() => { const o = __p.find("kensei"); return !!o && o.visible !== false; });
    const mid = cutAt.map === "village_9_hall" && kensei && cutAt.flags.includes("F9_BRIEFING_STARTED") && !cutAt.flags.includes("F9_READY_L10");
    await h.go("lapor lalu rapat besar");
    s = await h.snap();
    const done = (q) => s.done.filter((x) => x === q).length;
    check("Ditutup di tengah rapat besar (" + scene + "): Kensei masih ada, rapat diulang sampai selesai, quest Labirin mulai", mid && s.map === "floor_9" && s.flags.includes("F9_READY_L10") &&
      done("mq_z1_f9_briefing") === 1 && s.active.includes("mq_z1_labyrinth_l10"), { map: cutAt.map, kensei, sesudah: s.map, flags: s.flags.filter((f) => /^F9_/.test(f)), active: s.active });
    if (scene === "z1_f9_briefing_boss") {
      await h.go("tangga ke Labirin");
      check("Sesudah rapat diulang: tangga membawa ke Labirin Lantai 10", (await h.snap()).map === "labyrinth_l10");
    } else if (scene === "z1_f9_dawn_march") {
      console.log("    catatan: ditutup sesudah tidur, hari = " + s.day + " (lurus = 8)");
      await h.ev(async () => { await __p.walk("obj_vgate_9"); });
      const gone = (map) => h.ev((m) => { const o = __p.find("kensei"); return Roaming.getState().mapId === m && (!o || o.visible === false); }, map);
      const yard = await gone("village_9");
      await h.ev(async () => { await __p.walk("obj_room_hall"); });
      check("Sesudah rapat selesai Kensei tidak lagi di desa (halaman dan aula)", yard && await gone("village_9_hall"));
    }
    await h.close();
  }
  check("Rapat besar terputus: tidak ada error konsol", !lateErrors.length, lateErrors.slice(0, 5));
}

(async () => {
  if (PARTS.includes("D1")) partD1();
  if (PARTS.some((p) => p !== "D1")) {
    const srv = await TU5.startServer(), base = "http://127.0.0.1:" + srv.address().port + "/", browser = await chromium.launch();
    try {
      const save = await arc1Save(browser, base);
      if (PARTS.includes("D2")) await partD2(browser, base, save);
      if (PARTS.includes("D3")) await partD3(browser, base, save);
      if (PARTS.includes("D4")) await partD4(browser, base, save);
    } catch (e) {
      check("Uji berjalan sampai selesai", false, String(e.message).slice(0, 900));
    }
    await browser.close();
    srv.close();
  }
  const bad = results.filter((r) => !r.ok);
  console.log("\n" + (results.length - bad.length) + "/" + results.length + " lulus");
  process.exit(bad.length ? 1 : 0);
})();
