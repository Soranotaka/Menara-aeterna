/* Uji otomatis kartu PETA KOTA DAN DESA (P0 Bab 8.2f dan 8.2g): mesin peta aman bertingkat dan sembilan peta final
 * Zona 1 (town_z1, village_2..4, village_6..9, village_9_hall). Teks acuan: tests/kota_teks.json (salinan JK-9).
 * Jalankan dari akar repo:  node tests/kota_uji.js [bagian]   (bagian: A..I, tanpa isian = semua)
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { openGame, startServer } = require("./tu5_uji.js");

const J = JSON.stringify;
const TEKS = JSON.parse(fs.readFileSync(path.join(__dirname, "kota_teks.json"), "utf8"));
const only = (process.argv[2] || "").toUpperCase();
let ok = 0, bad = 0;
function check(name, cond, info) {
  if (cond) ok++; else bad++;
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info).slice(0, 1500)));
}

// ---------------------------------------------------------------- Isi kartu
const TOWN = ["PERMADEATH_ANNOUNCED", "L5_BOSS_CLEARED", "SEEN_z1_f10_interlude_chronicle"];
const HALL = ["SEEN_z1_f9_village_crisis", "F9_CRISIS_CLEARED", "F9_READY_L10"];
const KIND = { market: "market", forge: "forge", quest: "quest_board", inn: "inn" };
// flags = pergantian suasana; n = jumlah orang per suasana (di luar tokoh cerita); fac = layanan; insc = jumlah benda.
const PETA = {
  town_z1: { w: 32, h: 32, floor: 1, name: "Firstbell", bgm: "town", flags: TOWN, n: [18, 22], insc: 6,
    fac: { market: [5, 14], forge: [27, 14], quest: [11, 16], inn: [6, 22] }, exit: ["obj_tgate_1", 16, 3], warp: ["obj_warp_1", 21, 17],
    sp: { default: [16, 18, "UP"], from_floor: [16, 5, "DOWN"], from_town: [16, 5, "DOWN"], from_warp: [21, 18, "DOWN"] } },
  village_2: { flags: ["F2_PASS_CLEARED"], fac: { inn: [5, 10], market: [19, 10], quest: [8, 15] } },
  village_3: { flags: ["F3_PATH_CLEARED"], fac: { inn: [17, 10], market: [5, 14], quest: [14, 14] } },
  village_4: { flags: ["F4_GATE_CLEARED"], fac: { inn: [6, 12], market: [18, 12], quest: [17, 17] }, gate: 11 },
  village_6: { flags: ["F6_TRAP_CLEARED"], fac: { inn: [4, 11], market: [20, 11], quest: [7, 15] }, n: [10, 12], warp: ["obj_warp_6", 12, 10] },
  village_7: { flags: ["F7_MBOSS_CLEARED"], fac: { inn: [8, 7], market: [18, 12], quest: [14, 17] } },
  village_8: { flags: ["F8_DUEL_WON"], fac: { inn: [5, 9], market: [19, 9], quest: [17, 16] } },
  village_9: { flags: ["F9_CRISIS_CLEARED"], fac: { inn: [5, 14], market: [19, 14], quest: [16, 18] } },
  village_9_hall: { w: 17, h: 20, floor: 9, name: "Aula Desa Lantai 9", light: "INDOOR", flags: HALL, nAt: [6, 6, 10, 6], insc: 2, fac: {},
    exit: ["obj_room_out", 8, 18], sp: { default: [8, 17, "UP"] } }
};
Object.keys(PETA).forEach((id) => {
  const p = PETA[id], f = Number((/^village_(\d)$/.exec(id) || [])[1]);
  if (!f) return;
  const g = p.gate || 12;
  Object.assign(p, { w: 24, h: 24, floor: f, name: "Desa Lantai " + f, insc: 3, n: p.n || [7, 9], exit: ["obj_vexit_" + f, g, 21] });
  p.sp = { default: [g, 20, "UP"], from_village: [g, 20, "UP"] };
  if (f === 6) p.sp.from_warp = [12, 11, "DOWN"];
  if (f === 9) p.sp.from_hall = [12, 9, "DOWN"];
});
const IDS = Object.keys(PETA);
const STORY = ["npc_player_f2_1", "npc_player_f2_2", "masaru", "kensei", "shiori", "toma", "toma_2", "nata", "nata_2", "nata_3"];
const DOWN_ONLY = ["npc_merchant", "npc_elder", "npc_elder_b", "npc_blacksmith", "npc_innkeeper"];
// Letak tokoh cerita: id -> [peta, kolom, baris, arah, suasana tampil (1 = pertama)].
const CAST = {
  masaru: ["village_8", 12, 13, "DOWN", [1]], kensei: ["village_9_hall", 8, 6, "DOWN", [1, 2, 3]], shiori: ["village_9_hall", 10, 6, "DOWN", [1, 2, 3]],
  toma: ["village_9_hall", 6, 10, "UP", [1]], toma_2: ["village_9_hall", 6, 10, "UP", [3]],
  nata: ["village_9_hall", 4, 10, "UP", [1]], nata_2: ["village_9_hall", 4, 10, "UP", [3]]
};
// Letak dari kartu (bagian C) yang tidak ada di denah. null = tidak tampil.
const PLACE = {
  village_4: { npc_player_f4_12: [0, [8, 7, "DOWN"]], npc_player_f4_13: [0, [9, 7, "DOWN"]] },
  village_8: { npc_player_f8_11: [0, [18, 11, "UP"]], npc_player_f8_14: [0, [20, 11, "UP"]], npc_player_f8_12: [0, [16, 17, "UP"]], npc_player_f8_13: [0, [18, 17, "UP"]] },
  village_9_hall: {
    npc_guard_f9_13: [[6, 17, "RIGHT"], [6, 17, "RIGHT"], [6, 17, "RIGHT"], [6, 17, "RIGHT"]],
    npc_player_f9_14: [[4, 12, "UP"], [6, 15, "DOWN"], [4, 12, "UP"], [4, 12, "RIGHT"]],
    npc_player_f9_15: [[12, 12, "UP"], [10, 15, "DOWN"], [12, 12, "UP"], [12, 12, "LEFT"]],
    npc_player_f9_16: [[3, 14, "UP"], [5, 16, "RIGHT"], [4, 14, "UP"], [6, 10, "UP"]],
    npc_player_f9_17: [[13, 14, "UP"], [11, 16, "LEFT"], [12, 14, "UP"], [4, 14, "RIGHT"]],
    // Suasana 1 digeser satu sel, (5,14) ke (4,14): letak kartu mengurung sel di antara dua bangku.
    npc_player_f9_18: [[4, 14, "UP"], [10, 17, "LEFT"], [4, 16, "UP"], [12, 14, "LEFT"]],
    npc_player_f9_19: [null, null, [12, 16, "UP"], null], npc_player_f9_20: [null, null, [5, 12, "UP"], null],
    npc_player_f9_21: [null, null, [11, 12, "UP"], null], npc_player_f9_22: [null, null, [13, 16, "UP"], null]
  }
};

// ---------------------------------------------------------------- Alat di halaman
function tools() {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const K = window.__k = { sleep };
  const real = Cerita.trigger;
  K.quiet = (on) => { Cerita.trigger = on ? (e, done) => { __p.events.push(Object.assign({}, e)); if (done) done({ played: false }); } : real; };
  K.until = async (f, ms) => { for (let t = Date.now(); Date.now() - t < (ms || 4000);) { const v = f(); if (v) return v; await sleep(16); } return f(); };
  K.clear = () => {
    for (let i = 0; i < 6; i++) { const b = document.getElementById("btn-quest-ok"); if (b) b.click(); }
    document.getElementById("modal-root").hidden = true;
    const t = document.getElementById("talk-layer"); if (t) t.remove();
  };
  K.fresh = (flags) => { K.clear(); Sistem.newGame(); Sistem.state.world.highestFloor = 9; (flags || []).forEach((f) => Sistem.setFlag(f, true)); };
  K.go = async (mapId, spawn) => {
    K.clear(); UI.switchScreen("ROAMING");
    Roaming.start({ mapId, spawn: spawn || "default" });
    await sleep(40); K.clear(); Roaming.resume();
    return Roaming.getState().mapId;
  };
  K.find = (id) => Roaming.getMapInfo().objects.find((o) => o.id === id);
  // Sel yang menempel pada tapak objek, setingkat, dan bisa dicapai dari titik muncul.
  K.touch = (o, seen) => {
    const m = Roaming.getMapInfo(), left = o.foot.w > 1 ? o.c - Math.floor(o.foot.w / 2) : o.c, top = o.r - o.foot.h + 1, out = [];
    const add = (c, r, dir) => { if (m.walkable[r] && m.walkable[r][c] === "." && m.heights[r][c] === m.heights[o.r][o.c] && seen.has(c + "," + r)) out.push({ col: c, row: r, dir }); };
    for (let i = 0; i < o.foot.w; i++) { add(left + i, o.r + 1, "UP"); add(left + i, top - 1, "DOWN"); }
    for (let i = 0; i < o.foot.h; i++) { add(left - 1, top + i, "RIGHT"); add(left + o.foot.w, top + i, "LEFT"); }
    return out;
  };
  K.reach = () => {
    // Aturan langkah: sel yang bisa diinjak dan setingkat, atau naik/turun lewat tangga (sel bawah ke utara).
    const m = Roaming.getMapInfo(), p = Roaming.getPosition(), s = new Set([p.col + "," + p.row]), q = [[p.col, p.row]];
    const stair = (c, r) => m.stairs.some((x) => x.c === c && x.r === r);
    while (q.length) {
      const [c, r] = q.shift();
      [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([x, y]) => {
        const C = c + x, R = r + y, k = C + "," + R;
        if (s.has(k) || !m.walkable[R] || m.walkable[R][C] !== ".") return;
        if (m.heights[R][C] !== m.heights[r][c] && !(y === -1 && stair(c, r)) && !(y === 1 && stair(C, R))) return;
        s.add(k); q.push([C, R]);
      });
    }
    return s;
  };
  K.act = () => document.getElementById("btn-roam-act");
  K.press = async (label) => {
    await K.until(() => !K.act().disabled && K.act().textContent === label, 1500);
    const seen = K.act().textContent; K.act().click();
    return seen;
  };
  K.panel = async () => {
    await K.until(() => !document.getElementById("modal-root").hidden, 1500);
    if (document.getElementById("modal-root").hidden) return null;
    return [...document.querySelectorAll("#sheet-body .panel")].filter((p) => !p.hidden).map((p) => p.id).join();
  };
  // Ketuk titik dunia (px logis) di kanvas.
  K.tap = (x, y) => {
    const cv = document.getElementById("roaming-canvas"), b = cv.getBoundingClientRect(), k = b.width / 720, cam = Roaming.getRenderStats().camera;
    const X = b.left + (x - cam.x) * k, Y = b.top + (y - cam.y) * k;
    if (X < b.left || X > b.right || Y < b.top || Y > b.bottom) return false;
    cv.dispatchEvent(new PointerEvent("pointerdown", { clientX: X, clientY: Y, bubbles: true, button: 0 }));
    return true;
  };
}

async function open(browser, base) {
  const errors = [], lost = [], g = await openGame(browser, base, errors);
  // openGame menyaring "Failed to load resource"; berkas 404 dicatat di sini.
  g.page.on("response", (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) lost.push(r.url().replace(base, "")); });
  await g.ev(tools);
  g.errors = errors;
  g.lost = lost;
  const re = g.reload;
  g.reload = async () => { await re.call(g); await g.ev(tools); };
  return g;
}

const flagSets = (p) => Array.from({ length: p.flags.length + 1 }, (_, i) => p.flags.slice(0, i));

// ---------------------------------------------------------------- A. Mesin (peta uji kecil)
async function partA(browser, base) {
  console.log("A. Mesin: tapak lebar, layanan, pintu ruangan, entri ber-ID sama, INDOOR");
  const g = await open(browser, base);
  const r = await g.ev(async () => {
    const K = __k, out = {}, W = 14, H = 14, row = (ch) => ch.repeat(W);
    const make = (o) => Object.assign({ mapType: "VILLAGE", zone: 1, floor: 3, name: "Uji", w: W, h: H, danger: false, legend: "z1", heights: Array(H).fill(row("0")),
      tiles: Array.from({ length: H }, (_, i) => i < 3 || i > 11 ? row("x") : "x" + "c".repeat(W - 2) + "x"), stairs: [], props: [], npcs: [], objects: [],
      spawns: { default: { col: 7, row: 10, dir: "UP" } }, arenaId: "z1_plains", bgm: "village", backdrop: {}, light: "DAY" }, o);
    const keep = AeternaMaps.village_3, room = AeternaMaps.village_9_hall, V9 = AeternaMaps.village_9;
    K.quiet(true); K.fresh();
    AeternaMaps.village_3 = make({ id: "village_3",
      npcs: [
        { id: "a", col: 5, row: 7, charId: "npc_merchant", dir: "DOWN", name: "A", talk: ["satu"] },
        { id: "b", col: 10, row: 8, charId: "npc_villager", dir: "DOWN", name: "B", hideFlag: "KU_1", bark: ["h"], talk: ["b1"] },
        { id: "b", col: 11, row: 9, charId: "npc_villager", dir: "DOWN", name: "B", reqFlag: "KU_1", hideFlag: "KU_2", bark: ["h"], talk: ["b2"] },
        { id: "b", col: 3, row: 10, charId: "npc_villager", dir: "DOWN", name: "B", reqFlag: "KU_2", bark: ["h"], talk: ["b3"] }
      ],
      props: [{ prop: "z1_wall_lamp", col: 2, row: 5 }, { prop: "z1_campfire", col: 9, row: 10, foot: { w: 2, h: 1 } }, { prop: "z1_fireplace", col: 9, row: 4, foot: { w: 3, h: 1 } }],
      objects: [{ id: "obj_fac_market_v3", kind: "FACILITY", col: 5, row: 6, serviceId: "market" }, { id: "x_forge", kind: "FACILITY", col: 10, row: 6, serviceId: "forge" },
        { id: "x_aneh", kind: "FACILITY", col: 12, row: 6, serviceId: "bank" }, { id: "w", kind: "WARP", col: 2, row: 8 },
        { id: "k", kind: "ROOM_DOOR", col: 12, row: 11, target: { mapId: "village_3", spawn: "default" }, reqFlag: "KU_9", lockedText: "Terkunci dulu." }] });
    await K.go("village_3");
    const m = Roaming.getMapInfo();
    out.map = m.mapId;
    out.fac = m.objects.filter((o) => o.type === "FACILITY").map((o) => [o.id, o.foot, o.solid]);
    out.walk = [4, 5, 6].map((c) => m.walkable[5][c] + m.walkable[6][c]).join("");
    out.lampWalk = m.walkable[5][2];
    // Tiap sel yang menempel tapak membuka Pasar.
    const cells = K.touch(K.find("obj_fac_market_v3"), K.reach());
    out.cells = cells.length; out.openAll = [];
    for (const s of cells) { await K.go("village_3", s); const l = await K.press("Masuk Pasar"); out.openAll.push([s.col, s.row, l, await K.panel()]); }
    // Menempel pada orang dan bangunan sekaligus: yang dihadapi.
    await K.go("village_3", { col: 4, row: 7, dir: "RIGHT" }); await K.sleep(120); out.faceNpc = K.act().textContent;
    await K.go("village_3", { col: 4, row: 7, dir: "UP" }); await K.sleep(120); out.faceFac = K.act().textContent;
    // Dari tempat yang sama, ketukan memilih yang diketuk.
    K.tap(5.5 * 64, 8 * 64 - 40); await K.until(() => Roaming.getTalkBalloon()); out.tapNpc = Boolean(Roaming.getTalkBalloon()); K.clear();
    await K.go("village_3", { col: 4, row: 7, dir: "RIGHT" });
    K.tap(5.5 * 64, 6 * 64); out.tapFac = await K.panel(); K.clear();
    // Suasana: satu entri per ID.
    out.same = [];
    for (const f of [[], ["KU_1"], ["KU_1", "KU_2"], ["KU_2"]]) {
      K.fresh(f); await K.go("village_3");
      const l = Roaming.getMapInfo().objects.filter((o) => o.id === "b"), x = l.filter((o) => o.visible);
      out.same.push([l.length, x.length, x[0] && x[0].c, Roaming._test.actors().filter((o) => o.id === "b").map((o) => o.homeC).join()]);
    }
    // Suasana berganti saat pemain di peta: yang tampil berganti di tempat.
    K.fresh(); await K.go("village_3"); Sistem.setFlag("KU_1", true); Roaming.pause(); Roaming.resume(); await K.sleep(120);
    out.live = K.find("b").c;
    out.lock = [await (async () => { await K.go("village_3", { col: 12, row: 10, dir: "DOWN" }); const n = __p.toasts.length; await K.press("Masuk"); await K.sleep(500); return __p.toasts.slice(n).join("|"); })(), Roaming.getState().mapId];
    // Keterjangkauan per suasana: orang tersembunyi tidak menutup jalan, orang yang tampil dihitung.
    AeternaMaps.village_3 = make({ id: "village_3", tiles: Array.from({ length: H }, (_, i) => i < 3 || i > 11 ? row("x") : i === 6 ? "xxxxxxxcxxxxxx" : "x" + "c".repeat(W - 2) + "x"),
      npcs: [{ id: "p", col: 7, row: 6, charId: "npc_guard", dir: "DOWN", name: "P", reqFlag: "KU_1", talk: ["x"] }] });
    K.fresh(); out.reach0 = Roaming.checkReachability("village_3").ok;
    K.fresh(["KU_1"]); out.reach1 = Roaming.checkReachability("village_3").ok;
    AeternaMaps.village_3 = keep; if (!keep) delete AeternaMaps.village_3;
    // INDOOR dan ruangan
    AeternaMaps.village_9_hall = make({ id: "village_9_hall", floor: 9, light: "INDOOR", spawns: { default: { col: 7, row: 11, dir: "UP" } }, objects: [{ id: "obj_room_out", kind: "ROOM_DOOR", col: 7, row: 10, target: { mapId: "village_9", spawn: "from_hall" }, label: "Keluar" }] });
    AeternaMaps.village_9 = make({ id: "village_9", floor: 9, spawns: { default: { col: 7, row: 10, dir: "UP" }, from_hall: { col: 3, row: 9, dir: "DOWN" } } });
    K.fresh(); out.indoor = [];
    for (const t of ["DAY", "DUSK", "NIGHT"]) for (const fx of ["FULL", "LITE"]) { Sistem.setTimeOfDay(t); Roaming.setVisualFx(fx); await K.go("village_9_hall", { col: 7, row: 11, dir: "UP" }); out.indoor.push([Roaming.getState().mood, Roaming._test.nature().on, Roaming._test.nature().leaves]); }
    Sistem.setTimeOfDay("DAY"); Roaming.setVisualFx("FULL");
    const t0 = Date.now(); await K.press("Keluar"); const cover = document.querySelector(".roam-room-fade");
    await K.until(() => Roaming.getState().mapId === "village_9"); const p = Roaming.getPosition();
    out.door = [Boolean(cover), p.mapId, p.col, p.row, p.dir]; await K.until(() => !document.querySelector(".roam-room-fade")); out.fade = Date.now() - t0;
    AeternaMaps.village_9_hall = room; AeternaMaps.village_9 = V9; if (!room) delete AeternaMaps.village_9_hall; if (!V9) delete AeternaMaps.village_9;
    // Zona 2 belum dibuat: tetap di tempat, tanpa mengubah state (D158).
    Sistem.state.world.highestFloor = 20; await K.go("town_z1"); __p.toasts.length = 0; const w0 = JSON.stringify(Sistem.state);
    out.z2 = [];
    for (const id of ["town_z2", "village_12"]) { Roaming.start({ mapId: id }); await K.sleep(300); out.z2.push([Roaming.getState().mapId, Roaming.getState().hold]); }
    out.z2Same = JSON.stringify(Sistem.state) === w0; out.z2Toast = __p.toasts.slice();
    // Info ruangan
    out.info = Sistem.getSafeMapInfo("village_9_hall"); out.parentInfo = Sistem.getSafeMapInfo("village_9");
    out.junk = [Sistem.getSafeMapInfo("village_8_hall"), Sistem.getSafeMapInfo("village_9_x")];
    return out;
  });
  check("Peta desa terbuka", r.map === "village_3", r.map);
  check("Layanan: tapak bawaan 3x2 dan padat; Tempa di desa dan serviceId asing tidak dipasang", J(r.fac) === J([["obj_fac_market_v3", { w: 3, h: 2 }, true]]) && r.walk === "######", [r.fac, r.walk]);
  check("Lampu dinding tidak menghalangi jalan", r.lampWalk === ".", r.lampWalk);
  check("Layanan bisa dibuka dari setiap sel yang menempel tapaknya (" + r.cells + " sel)", r.cells === 9 && r.openAll.every((x) => x[2] === "Masuk Pasar" && x[3] === "panel-market"), r.openAll);
  check("Menempel orang dan bangunan: tombol mengikuti arah hadap", r.faceNpc === "Bicara: A" && r.faceFac === "Masuk Pasar", [r.faceNpc, r.faceFac]);
  check("Ketukan memilih yang diketuk (orang, lalu bangunannya)", r.tapNpc && r.tapFac === "panel-market", [r.tapNpc, r.tapFac]);
  check("Entri ber-ID sama: getMapInfo dan alat uji memberi satu entri, yang tampil", J(r.same) === J([[1, 1, 10, "10"], [1, 1, 11, "11"], [1, 1, 3, "3"], [1, 1, 3, "3"]]), r.same);
  check("Suasana berganti tanpa memuat ulang peta", r.live === 11, r.live);
  check("ROOM_DOOR terkunci: lockedText, tidak pindah", r.lock[0].includes("Terkunci dulu.") && r.lock[1] === "village_3", r.lock);
  check("Uji keterjangkauan dihitung per suasana", r.reach0 === true && r.reach1 === false, [r.reach0, r.reach1]);
  check("INDOOR: suasana tetap siang, senja, malam, FULL, LITE; tanpa gerak alam", r.indoor.every((x) => J(x) === J(["INDOOR", false, 0])), r.indoor);
  check("ROOM_DOOR: layar gelap singkat, lalu titik muncul tujuan", J(r.door) === J([true, "village_9", 3, 9, "DOWN"]) && r.fade < 1500, [r.door, r.fade]);
  check("Kota dan desa Zona 2 belum dibuat: tetap di kota, state sama, toast (D158)", J(r.z2) === J([["town_z1", false], ["town_z1", false]]) && r.z2Same && J(r.z2Toast) === J(["Peta ini belum tersedia.", "Peta ini belum tersedia."]), [r.z2, r.z2Same, r.z2Toast]);
  check("getSafeMapInfo ruangan: induk village_9, mapId ruangan, desa Lantai 9", r.info.mapId === "village_9_hall" && r.info.parentMapId === "village_9" && r.info.mapType === "VILLAGE" && r.info.floor === 9 && r.info.name === "Aula Desa Lantai 9" && !r.parentInfo.parentMapId && r.junk.every((x) => x === null), [r.info, r.junk]);
  // Peringatan wajar dari peta uji: layanan yang tidak tersedia dan peta yang sengaja ditutup orang.
  const e = g.errors.filter((x) => !/x_forge|x_aneh|Peta village_3: uji keterjangkauan gagal/.test(x));
  check("Tanpa galat konsol", !e.length, e);
  await g.close();
}

// ---------------------------------------------------------------- B. Isi peta
async function partB(browser, base) {
  console.log("B. Sembilan peta: ukuran, titik muncul, ID, dan isi per suasana");
  const g = await open(browser, base);
  const src = await g.ev(() => Object.fromEntries(Object.keys(AeternaMaps).filter((k) => AeternaMaps[k] && AeternaMaps[k].tiles && /^(TOWN|VILLAGE)$/.test(AeternaMaps[k].mapType)).map((k) => [k, JSON.parse(JSON.stringify(AeternaMaps[k]))])));
  check("Tepat sembilan peta kota/desa di peta_z1.js", J(Object.keys(src).sort()) === J(IDS.slice().sort()), Object.keys(src));
  const bagi = {};
  for (const id of IDS) {
    const p = PETA[id], s = src[id];
    const head = [s.w, s.h, s.floor, s.name, s.bgm, s.light, s.danger, s.tiles.length, s.heights.length];
    check(id + ": kepala peta", J(head) === J([p.w, p.h, p.floor, p.name, p.bgm || "village", p.light || "DAY", false, p.h, p.h]) && s.tiles.every((x) => x.length === p.w) && s.heights.every((x) => x.length === p.w), head);
    check(id + ": titik muncul", J(Object.fromEntries(Object.entries(s.spawns).map(([k, v]) => [k, [v.col, v.row, v.dir]]))) === J(p.sp), s.spawns);
    const at = (o) => o && [o.id, o.col, o.row], find = (x) => s.objects.find((o) => o.id === x);
    const facId = (k) => "obj_fac_" + k + (id === "town_z1" ? "" : "_v" + p.floor);
    check(id + ": layanan, gerbang, warp di letak denah", Object.keys(p.fac).every((k) => { const o = find(facId(k)); return o && o.kind === "FACILITY" && o.serviceId === KIND[k] && J([o.col, o.row]) === J(p.fac[k]); }) &&
      s.objects.filter((o) => o.kind === "FACILITY").length === Object.keys(p.fac).length && J(at(find(p.exit[0]))) === J(p.exit) && (!p.warp || J(at(find(p.warp[0]))) === J(p.warp)), s.objects.map(at));
    const insc = s.objects.filter((o) => o.kind === "INSCRIPTION");
    const badText = insc.filter((o) => o.id === "obj_insc_town1_bell" ? o.fallbackText !== 'Prasasti Lonceng Firstbell: "Selama lonceng berdentang, kota ini tetap aman."' : o.lockedText !== (TEKS.insc[o.id] || []).join("\n"));
    check(id + ": " + p.insc + " benda bisa diperiksa, teks sama dengan JK-9, tanpa hadiah", insc.length === p.insc && !badText.length && insc.every((o) => !o.loot && !o.items && !o.setFlag), badText.map((o) => o.id));
    const dup = {};
    s.objects.forEach((o) => { dup[o.id] = (dup[o.id] || 0) + 1; });
    check(id + ": ID objek unik", Object.values(dup).every((n) => n === 1), dup);
  }
  // Teks orang: tiap entri JK-9 persis dipakai sekali di suasananya.
  for (const id of IDS) {
    const p = PETA[id], want = TEKS.npc[id], wrong = [];
    flagSets(p).forEach((set, k) => {
      const shown = src[id].npcs.filter((n) => (!n.reqFlag || set.includes(n.reqFlag)) && !(n.hideFlag && set.includes(n.hideFlag)));
      Object.keys(want).forEach((who) => {
        const t = want[who][k + 1];
        if (!t || who === "nata_3") return;
        const n = shown.filter((x) => x.id === who);
        if (n.length !== 1 || J(n[0].talk) !== J(t.talk) || J(n[0].bark || []) !== J(t.bark)) wrong.push([k + 1, who, n.length]);
      });
      shown.forEach((n) => { if ((n.talk || n.bark) && !STORY.includes(n.id) && !(want[n.id] && want[n.id][k + 1])) wrong.push([k + 1, n.id, "teks bukan dari JK-9"]); });
      // Tidak tertulis di JK-9 untuk suasana ini: hanya pelayan, Sesepuh desa, dan penjaga gerbang kota (teks JK-4).
      shown.forEach((n) => { if (!n.talk && !/^npc_(merchant|blacksmith|innkeeper)_town1$|^npc_guard_town1_[12]$|^npc_(innkeeper|elder)_f\d$/.test(n.id)) wrong.push([k + 1, n.id, "tanpa teks"]); });
    });
    check(id + ": talk dan bark sama persis dengan JK-9 di tiap suasana", !wrong.length, wrong);
    const long = src[id].npcs.flatMap((n) => n.bark || []).filter((x) => [...x].length > 40);
    check(id + ": bark paling panjang 40 karakter", !long.length, long);
  }
  const n3 = src.village_9.npcs.filter((n) => n.id === "nata_3"), t3 = TEKS.npc.village_9.nata_3;
  check("nata_3 di village_9 (11,18), krisis berjalan saja, teks JK-9", n3.length === 1 && J([n3[0].col, n3[0].row, n3[0].dir, n3[0].reqFlag, n3[0].hideFlag]) === J([11, 18, "DOWN", "SEEN_z1_f9_village_crisis", "F9_CRISIS_CLEARED"]) && Object.values(t3).some((t) => J(t.talk) === J(n3[0].talk) && J(t.bark) === J(n3[0].bark || [])), n3);
  const story2 = src.village_2.npcs.filter((n) => /^npc_player_f2_[12]$/.test(n.id)).map((n) => [n.id, n.col, n.row, n.dir, n.reqFlag, n.hideFlag]);
  check("Pemain cerita Desa 2 di (7,13) dan (8,13) dengan syarat lama", J(story2) === J([["npc_player_f2_1", 7, 13, "RIGHT", "SEEN_z1_f2_village_night", "SEEN_z1_f2_day2_players"], ["npc_player_f2_2", 8, 13, "LEFT", "SEEN_z1_f2_village_night", "SEEN_z1_f2_day2_players"]]), story2);
  const all = IDS.flatMap((id) => src[id].npcs.map((n) => [id, n]));
  check("Penjaga penginapan dan Sesepuh desa satu entri", all.filter(([, n]) => /^npc_(innkeeper|elder)_f\d$/.test(n.id)).length === 14 && new Set(all.filter(([, n]) => /^npc_(innkeeper|elder)_f\d$/.test(n.id)).map(([, n]) => n.id)).size === 14);
  check("Pedagang, Sesepuh, Pandai Besi, Penjaga Penginapan: menghadap bawah, tanpa roam", all.every(([, n]) => !DOWN_ONLY.includes(n.charId) || (n.dir === "DOWN" && !n.roam)), all.filter(([, n]) => DOWN_ONLY.includes(n.charId) && (n.dir !== "DOWN" || n.roam)).map(([, n]) => n.id));
  const look = {}; all.forEach(([, n]) => { (look[n.id] = look[n.id] || new Set()).add(n.charId); });
  check("Satu ID satu gambar; Pandai Besi dan Penjaga Penginapan memakai gambarnya sendiri", Object.values(look).every((s) => s.size === 1) && all.every(([, n]) => !/^npc_(blacksmith|innkeeper)/.test(n.id) || n.charId === n.id.match(/^npc_(blacksmith|innkeeper)/)[0]), Object.keys(look).filter((k) => look[k].size > 1));
  const banned = JSON.stringify(TEKS).match(/hidden dungeon|dungeon tersembunyi|jebakan tersembunyi|insight/i);
  check("Teks tidak menyebut hidden dungeon, jebakan tersembunyi, atau Insight", !banned, banned);

  // Tiap suasana dijalankan di mesin.
  for (const id of IDS) {
    const p = PETA[id], sets = flagSets(p);
    const res = await g.ev(async ([id, sets]) => {
      const K = __k, out = [];
      K.quiet(true);
      for (const set of sets) {
        K.fresh(set); await K.go(id);
        const m = Roaming.getMapInfo(), c = Roaming.checkReachability(id);
        out.push({ reach: { ok: c.ok, un: c.unreachable, bad: c.objectsBad }, objs: m.objects, props: m.props, heights: m.heights, walkable: m.walkable, spawns: m.spawns });
      }
      return out;
    }, [id, sets]);
    const row = [];
    res.forEach((r, i) => {
      const k = i + 1, tag = id + " suasana " + k, set = sets[i];
      const seen = src[id].npcs.filter((n) => (!n.reqFlag || set.includes(n.reqFlag)) && !(n.hideFlag && set.includes(n.hideFlag)));
      const people = r.objs.filter((o) => o.type === "NPC" && o.visible), crowd = people.filter((o) => !STORY.includes(o.id));
      row.push(crowd.length);
      check(tag + ": semua terjangkau", r.reach.ok, r.reach);
      const okN = p.nAt ? crowd.length === p.nAt[i] : crowd.length >= p.n[0] && crowd.length <= p.n[1];
      check(tag + ": " + crowd.length + " orang", okN, crowd.map((o) => o.id));
      // Letak menurut data (orang yang berjalan sudah bergerak di peta).
      const cells = {}, clash = [];
      r.props.filter((q) => q.solid).forEach((q) => { for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) { const key = (q.c + x) + "," + (q.r + y); if (cells[key]) clash.push([q.prop, cells[key], key]); cells[key] = q.prop; } });
      r.objs.filter((o) => o.type !== "NPC").forEach((o) => { const L = o.foot.w > 1 ? o.c - Math.floor(o.foot.w / 2) : o.c; for (let y = 0; y < o.foot.h; y++) for (let x = 0; x < o.foot.w; x++) { const key = (L + x) + "," + (o.r - y); if (cells[key] && !(o.id === "obj_room_hall" && cells[key] === "z1_hall")) clash.push([o.id, cells[key], key]); cells[key] = o.id; } });
      seen.forEach((n) => { const key = n.col + "," + n.row; if (cells[key]) clash.push([n.id, cells[key], key]); cells[key] = n.id; });
      check(tag + ": tidak ada orang di dalam benda atau bertumpuk", !clash.length, clash);
      check(tag + ": tidak ada titik muncul yang ditempati", Object.values(r.spawns).every((s) => !cells[s.c + "," + s.r]), r.spawns);
      const ids = {}; people.forEach((o) => { ids[o.id] = (ids[o.id] || 0) + 1; });
      check(tag + ": satu ID tampil satu kali", Object.values(ids).every((n) => n === 1) && people.length === seen.length, [people.length, seen.length]);
      const twins = seen.filter((a) => seen.some((b) => a !== b && a.charId === b.charId && Math.abs(a.col - b.col) + Math.abs(a.row - b.row) === 1)).map((n) => n.id);
      check(tag + ": orang bersebelahan tidak bergambar sama", !twins.length, twins);
      const roam = seen.filter((n) => n.roam).length;
      check(tag + ": " + roam + " orang berjalan" , id === "town_z1" ? roam >= 5 && roam <= 7 : id === "village_9_hall" ? roam === 0 : roam >= 1 && roam <= Math.round(crowd.length * 0.4), roam);
      const fem = seen.filter((n) => /_b$|innkeeper|nata|shiori/.test(n.charId)).length;
      check(tag + ": campuran laki-laki dan perempuan", fem >= 2 && fem <= seen.length - 2, [fem, seen.length]);
      Object.keys(CAST).filter((c) => CAST[c][0] === id).forEach((c) => {
        const n = seen.find((x) => x.id === c), w = CAST[c], on = w[4].includes(k);
        if (on ? !n || J([n.col, n.row, n.dir]) !== J(w.slice(1, 4)) || n.charId !== (c === "masaru" ? "npc_player" : c.replace("_2", "")) : n) check(tag + ": tokoh " + c, false, n);
      });
      Object.entries(PLACE[id] || {}).forEach(([who, list]) => {
        const w = list[i], n = seen.find((x) => x.id === who);
        if (w === 0) return;
        if (w ? !n || J([n.col, n.row, n.dir]) !== J(w) : n) check(tag + ": letak " + who, false, n);
      });
      if (id === "village_9_hall") {
        const mid = Object.keys(cells).filter((c) => { const [x, y] = c.split(",").map(Number); return x >= 7 && x <= 9 && y >= 9 && y <= 17; });
        check(tag + ": lorong tengah (kolom 7-9) kosong", !mid.length, mid.map((c) => [c, cells[c]]));
      }
    });
    bagi[id] = row;
    // Kombinasi flag yang tidak runtut (tombol TES, urutan lain): tidak pernah dua entri ber-ID sama.
    const combo = await g.ev(async ([id, flags]) => {
      const wrong = [];
      for (let b = 0; b < 1 << flags.length; b++) {
        const set = flags.filter((_, i) => b & (1 << i)); __k.fresh(set); await __k.go(id);
        const n = {}; Roaming.getMapInfo().objects.filter((o) => o.visible).forEach((o) => { n[o.id] = (n[o.id] || 0) + 1; });
        if (Object.values(n).some((x) => x > 1) || !Roaming.checkReachability(id).ok) wrong.push(set);
      }
      return wrong;
    }, [id, p.flags]);
    check(id + ": semua kombinasi flag aman (tanpa entri ganda, tetap terjangkau)", !combo.length, combo);
  }
  console.log("    jumlah orang per suasana: " + J(bagi));
  const missing = await g.ev(async () => { await __k.sleep(300); return Roaming.getRenderStats().missing || []; });
  check("Tidak ada gambar yang hilang", !missing.length && !g.lost.length, [missing, g.lost]);
  check("Tanpa galat atau peringatan konsol di semua suasana", !g.errors.length, g.errors.slice(0, 6));
  await g.close();
}

// ---------------------------------------------------------------- C. Layanan dan orang di depannya
async function partC(browser, base, ids) {
  console.log("C. Layanan dibuka dari sel yang bisa dicapai; orang di depannya bisa diajak bicara (" + ids.join(", ") + ")");
  const g = await open(browser, base);
  const LABEL = { market: "Masuk Pasar", forge: "Masuk Bengkel Tempa", quest_board: "Buka Papan Quest", inn: "Menginap di Penginapan" };
  for (const id of ids) {
    const p = PETA[id];
    for (const [i, set] of flagSets(p).entries()) {
      const r = await g.ev(async ([id, set, LABEL, first]) => {
        const K = __k, out = [], T = 64;
        K.quiet(true); K.fresh(set); await K.go(id);
        const all = Roaming.getMapInfo().objects.filter((o) => o.type === "FACILITY"), S = AeternaMaps[id];
        for (const f of all) {
          K.fresh(set); await K.go(id);
          const seen = K.reach(), sv = S.objects.find((o) => o.id === f.id).serviceId, label = LABEL[sv] + (sv === "inn" && S.mapType === "VILLAGE" ? " Desa" : "");
          const cells = K.touch(K.find(f.id), seen), rec = { id: f.id, n: cells.length, bad: [] };
          // Tombol: semua sel penempel di suasana pertama, satu sel di suasana lain.
          for (const s of first ? cells : cells.slice(0, 1)) {
            await K.go(id, s); const l = await K.press(label);
            const got = sv === "inn" ? (await K.until(() => __p.toasts.some((t) => /istirahat|pulih|penginapan|menginap/i.test(t)) || !document.getElementById("modal-root").hidden, 1500)) : await K.panel();
            __p.toasts.length = 0;
            if (l !== label || !(sv === "inn" ? got : got === (sv === "quest_board" ? "panel-quest" : "panel-market"))) rec.bad.push([s, l, got]);
            K.clear();
          }
          // Ketuk bangunannya dari agak jauh, lalu jalan sendiri.
          const from = [...seen].map((k) => k.split(",").map(Number)).filter(([c, r]) => Math.abs(c - f.c) <= 5 && r - f.r >= -4 && r - f.r <= 5 && Math.abs(c - f.c) + Math.abs(r - f.r) >= 3 && S.heights[r][c] === S.heights[f.r][f.c] && !cells.some((x) => x.col === c && x.row === r))
            .sort((a, b) => b[1] - a[1])[0];
          if (from) {
            await K.go(id, { col: from[0], row: from[1], dir: "UP" });
            const h = Number(S.heights[f.r][f.c]);
            rec.on = K.tap((f.c + 0.5) * T, (f.r + 1 - h) * T - 110);
            const w = await K.until(() => __p.toasts.some((t) => /istirahat|pulih|penginapan|menginap/i.test(t)) || !document.getElementById("modal-root").hidden, 5000);
            rec.tap = Boolean(w); __p.toasts.length = 0; K.clear();
          } else rec.tap = "tanpa sel";
          // Orang yang berdiri tepat di depan bangunan (selatan): Bicara lewat ketukan ke badannya.
          const man = Roaming.getMapInfo().objects.find((o) => o.type === "NPC" && o.visible && o.r === f.r + 1 && o.c === f.c);
          if (man) {
            const near = [[1, 0, "LEFT"], [-1, 0, "RIGHT"], [0, 1, "UP"]].map(([x, y, dir]) => ({ col: man.c + x, row: man.r + y, dir })).find((s) => seen.has(s.col + "," + s.row));
            await K.go(id, near); const l = await K.press("Bicara: " + S.npcs.find((n) => n.id === man.id).name); await K.until(() => Roaming.getTalkBalloon());
            const said = Roaming.getTalkBalloon(); K.clear();
            await K.go(id, near); __p.events.length = 0; K.tap((man.c + 0.5) * T, (man.r + 1 - Number(S.heights[man.r][man.c])) * T - 80); await K.until(() => __p.events.some((e) => e.type === "TALK_NPC"), 3000);
            rec.man = [man.id, l, Boolean(said), (__p.events.find((e) => e.type === "TALK_NPC") || {}).npcId === man.id]; K.clear();
          }
          out.push(rec);
        }
        return out;
      }, [id, set, LABEL, i === 0]);
      check(id + " suasana " + (i + 1) + ": layanan (" + r.map((x) => x.id.replace("obj_fac_", "") + " " + x.n + " sel").join(", ") + ") terbuka dengan tombol dan ketukan",
        r.length === Object.keys(p.fac).length && r.every((x) => x.n > 0 && !x.bad.length && x.on !== false && x.tap === true), r);
      const men = r.filter((x) => x.man);
      check(id + " suasana " + (i + 1) + ": orang di depan layanan bisa diajak bicara (" + men.length + ")", men.length >= 2 && men.every((x) => x.man[1].startsWith("Bicara: ") && x.man[2] && x.man[3]), men.map((x) => x.man));
    }
  }
  check("Tanpa galat konsol", !g.errors.length, g.errors.slice(0, 6));
  await g.close();
}

// ---------------------------------------------------------------- D. Benda yang diperiksa dan semua orang
async function partD(browser, base, ids) {
  console.log("D. Semua benda yang diperiksa dan semua orang benar-benar menjawab (" + ids.join(", ") + ")");
  const g = await open(browser, base);
  for (const id of ids) {
    const r = await g.ev(async ([id, sets, insc]) => {
      const K = __k, wrong = [];
      let n = 0;
      K.quiet(true);
      for (const set of sets) {
        K.fresh(set); await K.go(id);
        const S = AeternaMaps[id], seen = K.reach();
        const list = Roaming.getMapInfo().objects.filter((o) => (o.type === "NPC" && o.visible) || (o.type === "INSCRIPTION" && set.length === 0));
        for (const o of list) {
          const src = o.type === "NPC" ? S.npcs.find((x) => x.id === o.id && (!x.reqFlag || set.includes(x.reqFlag)) && !(x.hideFlag && set.includes(x.hideFlag))) : S.objects.find((x) => x.id === o.id);
          const at = K.find(o.id), s = K.touch(at, seen).find((x) => x.col !== at.c || x.row !== at.r) || K.touch(at, seen)[0];
          if (!s) { wrong.push([o.id, "tanpa sel"]); continue; }
          await K.go(id, s);
          const got = [], q = Sistem.state.quests.active.length, coins = Sistem.state.world.coins;
          if (o.type === "NPC") await K.press("Bicara: " + src.name); else Roaming._test.useObject(o.id);
          await K.until(() => Roaming.getTalkBalloon(), 1500);
          for (let i = 0; i < 12 && Roaming.getTalkBalloon(); i++) { got.push(document.querySelector("#talk-balloon p").textContent); const t = got.length; await K.until(() => { document.getElementById("talk-layer") && document.getElementById("talk-layer").click(); return !Roaming.getTalkBalloon() || document.querySelector("#talk-balloon p").textContent !== got[t - 1]; }, 2000); }
          const want = o.type === "NPC" ? src.talk : insc[o.id];
          const same = !want || (o.type === "NPC" ? got.every((x) => want.includes(x)) && got.length > 0 : JSON.stringify(got) === JSON.stringify(want));
          if (!got.length || !same || Sistem.state.quests.active.length !== q || Sistem.state.world.coins !== coins) wrong.push([o.id, got]);
          n++;
        }
      }
      return { n, wrong };
    }, [id, flagSets(PETA[id]), TEKS.insc]);
    check(id + ": " + r.n + " orang dan benda menjawab dengan teksnya, tanpa hadiah atau quest", !r.wrong.length && r.n > 0, r.wrong);
  }
  check("Tanpa galat konsol", !g.errors.length, g.errors.slice(0, 6));
  await g.close();
}

// ---------------------------------------------------------------- E. Perpindahan
async function partE(browser, base) {
  console.log("E. Kota ke Lantai 1, desa ke lantainya, warp, tangga turun");
  const g = await open(browser, base);
  const r = await g.ev(async () => {
    const K = __k, out = {}, pos = () => { const p = Roaming.getPosition(); return [p.mapId, p.col, p.row]; };
    K.quiet(true); K.fresh();
    const use = async (id, want) => { K.clear(); Roaming.resume(); Roaming._test.useObject(id); await K.until(() => Roaming.getState().mapId === want, 4000); await K.sleep(80); K.clear(); return pos(); };
    await K.go("town_z1"); out.down = await use("obj_tgate_1", "floor_1");
    out.up = await use("obj_down_1", "town_z1");
    out.v = {};
    for (const f of [2, 3, 4, 6, 7, 8, 9]) { await K.go("village_" + f); const a = await use("obj_vexit_" + f, "floor_" + f), b = await use("obj_vgate_" + f, "village_" + f); out.v[f] = [a[0], b]; }
    out.floor1 = Roaming.getMapInfo && AeternaMaps.floor_1.objects.filter((o) => /DOWN|GATE/.test(o.type || o.kind)).map((o) => o.id);
    // Warp: menu yang sama seperti sebelumnya.
    Sistem.state.world.highestFloor = 9; Sistem.state.world.coins = 500; await K.go("town_z1", "from_warp"); Roaming.resume();
    await K.go("town_z1", { col: 21, row: 18, dir: "UP" }); out.warpLabel = await K.press("Sentuh Kristal Warp"); await K.sleep(400);
    out.warpUi = [document.getElementById("modal-root").hidden, __p.toasts.slice(-1)[0], document.getElementById("sheet-title").textContent, document.getElementById("sheet-body").innerText.slice(0, 200)];
    return out;
  });
  check("Gerbang kota ke Lantai 1", r.down[0] === "floor_1", r.down);
  check("Tangga turun Lantai 1 ke Firstbell, titik gerbang", J(r.up) === J(["town_z1", 16, 5]), [r.up, r.floor1]);
  check("Tujuh desa: keluar ke lantainya, masuk lagi di gerbangnya", Object.keys(r.v).every((f) => r.v[f][0] === "floor_" + f && J(r.v[f][1]) === J(["village_" + f, f === "4" ? 11 : 12, 20])), r.v);
  check("Kristal warp bisa disentuh di Firstbell", r.warpLabel === "Sentuh Kristal Warp", [r.warpLabel, r.warpUi]);
  const w = await g.ev(async () => {
    const K = __k, out = {};
    for (const [from, to, spawn] of [["town_z1", 6, { col: 21, row: 18, dir: "UP" }], ["village_6", 1, { col: 12, row: 11, dir: "UP" }]]) {
      K.fresh(); Sistem.state.world.coins = 5000; Sistem.state.world.warps = [1, 6];
      await K.go(from, spawn); await K.press("Sentuh Kristal Warp"); await K.until(() => !document.getElementById("modal-root").hidden, 2000);
      const bs = [...document.querySelectorAll("#panel-warp button")].filter((b) => b.offsetParent && !b.disabled), b = bs.find((x) => new RegExp("Lantai " + to + "(?!\\d)").test(x.textContent + " " + (x.closest("li") || x).textContent)) || bs[0];
      if (b) b.click();
      const want = to === 1 ? "town_z1" : "village_6";
      await K.until(() => Roaming.getState().mapId === want, 3000);
      if (Roaming.getState().mapId !== want) { const y = [...document.querySelectorAll("#sheet-body button")].find((x) => x.offsetParent && /ya|warp|pergi|pindah/i.test(x.textContent)); if (y) y.click(); await K.until(() => Roaming.getState().mapId === want, 3000); }
      const p = Roaming.getPosition(); out[from] = [p.mapId, p.col, p.row, bs.map((x) => x.textContent).slice(0, 5)];
    }
    return out;
  });
  check("Warp Firstbell ke Desa 6 muncul di from_warp", J(w.town_z1.slice(0, 3)) === J(["village_6", 12, 11]), w);
  check("Warp Desa 6 ke Firstbell muncul di from_warp", J(w.village_6.slice(0, 3)) === J(["town_z1", 21, 18]), w);
  check("Tanpa galat konsol", !g.errors.length, g.errors.slice(0, 6));
  await g.close();
}

// ---------------------------------------------------------------- F. Aula
async function partF(browser, base) {
  console.log("F. Aula: masuk, keluar, simpan, Lanjutkan, Mundur, pouch, papan");
  const g = await open(browser, base);
  const r = await g.ev(async () => {
    const K = __k, out = {}, pos = () => { const p = Roaming.getPosition(); return [p.mapId, p.col, p.row, p.dir]; };
    K.quiet(true); K.fresh();
    const st = () => Sistem.state, pouch = () => st().inventory.pouch.potion, bag = () => st().inventory.bag.potion;
    st().inventory.bag.potion = 20; await K.go("village_9"); out.arrive = [pouch(), bag(), __p.toasts.slice()];
    await K.go("village_9", "from_hall"); Roaming.resume();
    st().inventory.pouch.potion = 0; st().inventory.bag.potion = 20; __p.toasts.length = 0; __p.events.length = 0;
    await K.go("village_9", { col: 12, row: 9, dir: "UP" }); st().inventory.pouch.potion = 0; st().inventory.bag.potion = 20; __p.toasts.length = 0;
    out.label = await K.press("Masuk Aula"); await K.until(() => Roaming.getState().mapId === "village_9_hall"); await K.sleep(400);
    out.in = pos(); out.pouchIn = [pouch(), bag()]; out.toastIn = __p.toasts.slice();
    out.enter = __p.events.filter((e) => e.type === "ENTER_MAP").slice(-1)[0];
    out.loc = [st().world.locationType, st().world.floor, Sistem.getCurrentMapRef && Sistem.getCurrentMapRef()];
    out.board = (Sistem.getAvailableBoardQuests() || []).map((q) => q.id); out.boardId = Sistem.getBoardMapId && Sistem.getBoardMapId();
    out.boardArg = (Sistem.getAvailableBoardQuests("village_9_hall") || []).map((q) => q.id); out.boardParent = (Sistem.getAvailableBoardQuests("village_9") || []).map((q) => q.id);
    out.defeat = Sistem.getDefeatPoint();
    await K.go("village_9_hall", { col: 8, row: 17, dir: "DOWN" }); st().inventory.pouch.potion = 0; st().inventory.bag.potion = 20; __p.toasts.length = 0;
    out.label2 = await K.press("Keluar"); await K.until(() => Roaming.getState().mapId === "village_9"); await K.sleep(400);
    out.out = pos(); out.pouchOut = [pouch(), bag()]; out.toastOut = __p.toasts.slice();
    // Bukan sekali pakai.
    await K.go("village_9", { col: 12, row: 9, dir: "UP" }); out.again = await K.press("Masuk Aula"); await K.until(() => Roaming.getState().mapId === "village_9_hall"); out.in2 = pos();
    await K.go("village_9_hall", { col: 9, row: 12, dir: "LEFT" }); Sistem.setPlayerPosition && Roaming.pause(); Sistem.save();
    out.saved = Sistem.state.playerPosition; out.resume = Sistem.getResumePoint && Sistem.getResumePoint();
    return out;
  });
  check("Tiba di desa mengisi pouch (kebiasaan lama)", r.arrive[0] > 0, r.arrive);
  check("Masuk Aula: (8,17) menghadap atas", r.label === "Masuk Aula" && J(r.in) === J(["village_9_hall", 8, 17, "UP"]), [r.label, r.in]);
  check("Masuk ruangan: pouch tidak diisi, tanpa pesan tiba", J(r.pouchIn) === J([0, 20]) && !r.toastIn.length, [r.pouchIn, r.toastIn]);
  check("ENTER_MAP memakai mapId ruangan", r.enter && r.enter.mapId === "village_9_hall" && r.enter.mapType === "VILLAGE" && r.enter.floor === 9, r.enter);
  check("Lokasi tetap desa Lantai 9; papan dan klaim tetap village_9", r.loc[0] === "VILLAGE" && r.loc[1] === 9 && r.boardId === "village_9" && r.board.length > 0 && J(r.board) === J(r.boardParent) && J(r.boardArg) === J(r.boardParent), [r.loc, r.board, r.boardArg, r.boardParent, r.boardId]);
  check("Titik Mundur dari ruangan: village_9 default", r.defeat && r.defeat.mapId === "village_9" && r.defeat.spawn === "default" && r.defeat.mapType === "VILLAGE", r.defeat);
  check("Keluar: (12,9) menghadap bawah, pouch tetap", r.label2 === "Keluar" && J(r.out) === J(["village_9", 12, 9, "DOWN"]) && J(r.pouchOut) === J([0, 20]) && !r.toastOut.length, [r.out, r.pouchOut, r.toastOut]);
  check("Pintu bisa dipakai lagi", J(r.in2) === J(["village_9_hall", 8, 17, "UP"]), r.in2);
  await g.reload();
  const p = await g.ev(() => { const x = Roaming.getPosition(); return [x.mapId, x.col, x.row, Sistem.state.world.locationType, Roaming.getState().mood]; });
  check("Lanjutkan membuka posisi di dalam ruangan", J(p) === J(["village_9_hall", 9, 12, "VILLAGE", "INDOOR"]), [p, r.saved, r.resume]);
  check("Tanpa galat konsol", !g.errors.length, g.errors.slice(0, 6));
  await g.close();
}

// ---------------------------------------------------------------- G. Pemicu cerita
async function partG(browser, base) {
  console.log("G. Pemicu cerita di letak baru");
  const g = await open(browser, base);
  // Mulai di titik muncul dengan flag tertentu, berjalan ke orangnya, dan catat adegan yang diambil mesin cerita.
  const talk = (map, flags, who, stop) => g.ev(async ([map, flags, who, stop]) => {
    __k.quiet(true); __k.fresh(flags); await __k.go(map); __k.quiet(false); __p.scenes.length = 0;
    const seen = __p.find(who); let err = null;
    try { await __p.walk(who, stop ? { stopAt: stop } : undefined); } catch (e) { err = e.message; }
    const s = Sistem.state, r = { visible: seen && seen.visible, scenes: __p.scenes.filter((x) => x !== "|"), map: Roaming.getState().mapId, err, flags: Object.keys(s.flags).filter((k) => s.flags[k]) };
    if (stop) { location.hash = ""; }
    return r;
  }, [map, flags, who, stop]);
  const again = async () => { await g.page.reload(); await g.page.waitForFunction(() => window.Sistem && window.Roaming && window.Cerita && window.UI && window.AeternaStory && window.AeternaStory.arc1); await g.ev(require("./tu5_uji.js").installTools); await g.ev(tools); };
  const CASES = [
    ["village_2", ["SEEN_z1_f2_village_night", "SEEN_z1_f2_day2_players"], "npc_elder_f2", "z1_f2_day2_elder"],
    ["village_2", ["SEEN_z1_f2_village_night", "SEEN_z1_f2_day2_players", "SEEN_z1_f2_day2_elder", "F2_PASS_CLEARED"], "npc_elder_f2", "z1_f2_elder_report"],
    ["village_3", ["SEEN_z1_f3_village_arrive"], "npc_elder_f3", "z1_f3_elder_task"],
    ["village_3", ["SEEN_z1_f3_village_arrive", "SEEN_z1_f3_elder_task"], "npc_innkeeper_f3", "z1_f3_inn_talk"],
    ["village_3", ["SEEN_z1_f3_village_arrive", "SEEN_z1_f3_elder_task"], "obj_fac_inn_v3", "z1_f3_inn_talk"],
    ["village_3", ["SEEN_z1_f3_village_arrive", "SEEN_z1_f3_elder_task", "SEEN_z1_f3_inn_talk", "F3_PATH_CLEARED"], "npc_elder_f3", "z1_f3_ascend_f4"],
    ["village_4", ["SEEN_z1_f4_village_arrival"], "npc_elder_f4", "z1_f4_elder_brief"],
    ["village_4", ["SEEN_z1_f4_village_arrival", "SEEN_z1_f4_elder_brief"], "npc_innkeeper_f4", "z1_f4_inn_night"],
    ["village_4", ["SEEN_z1_f4_village_arrival", "SEEN_z1_f4_elder_brief"], "obj_fac_inn_v4", "z1_f4_inn_night"],
    ["village_4", ["SEEN_z1_f4_village_arrival", "SEEN_z1_f4_elder_brief", "SEEN_z1_f4_inn_night", "F4_GATE_CLEARED"], "npc_elder_f4", "z1_f4_elder_report"],
    ["village_6", ["SEEN_z1_f6_village_warp"], "npc_innkeeper_f6", "z1_f6_inn_night"],
    ["village_7", ["SEEN_z1_f7_village_news"], "npc_innkeeper_f7", "z1_f7_inn_night"],
    ["village_8", ["SEEN_z1_f8_village_tension"], "masaru", "z1_f8_public_trial"],
    ["village_8", ["SEEN_z1_f8_village_tension", "SEEN_z1_f8_public_trial", "F8_DUEL_ACCEPTED"], "masaru", "z1_f8_duel_match"],
    ["village_8", ["SEEN_z1_f8_village_tension", "SEEN_z1_f8_public_trial", "F8_DUEL_ACCEPTED", "F8_DUEL_WON"], "npc_innkeeper_f8", "z1_f8_inn_night"],
    ["village_9_hall", ["SEEN_z1_f9_entry"], "kensei", "z1_f9_village_crisis"],
    ["village_9_hall", ["SEEN_z1_f9_entry", "SEEN_z1_f9_village_crisis", "F9_CRISIS_CLEARED"], "kensei", "z1_f9_crisis_report"]
  ];
  for (const [map, flags, who, scene] of CASES) {
    const r = await talk(map, flags, who, scene);
    check(map + ": " + who + " memulai " + scene, r.visible && !r.err && r.scenes[0] === scene, r);
    await again();
  }
  // Tanda "!" di pintu aula saat Kensei menunggu.
  const marks = await g.ev(async () => {
    const K = __k, out = {}; K.quiet(true);
    for (const [k, f] of [["awal", []], ["krisis", ["SEEN_z1_f9_entry"]], ["celah", ["SEEN_z1_f9_entry", "SEEN_z1_f9_village_crisis"]]]) {
      // Tugas sampingan Sesepuh L9 juga menandai gerbang desa; dianggap selesai dulu supaya yang diukur hanya Kensei.
      K.fresh(f.concat("SEEN_z1_f9_sq_clear_ambil", "SEEN_z1_f9_sq_clear_lapor")); await K.go("village_9"); out[k] = K.find("obj_room_hall").story; await K.go("floor_9"); out[k + "9"] = K.find("obj_vgate_9").story;
    }
    K.fresh([]); await K.go("village_9"); out.tugas = [K.find("obj_room_hall").story, K.find("npc_elder_f9").story]; await K.go("floor_9"); out.tugas.push(K.find("obj_vgate_9").story);
    return out;
  });
  check("Tanda cerita: pintu aula dan gerbang desa menunjuk Kensei hanya saat ia menunggu; tugas Sesepuh menandai Sesepuh dan gerbang, bukan pintu aula", J(marks) === J({ awal: false, awal9: false, krisis: true, krisis9: true, celah: false, celah9: false, tugas: [false, true, true] }), marks);

  // Rapat besar: tunda, tutup aplikasi di tengah rapat, lalu ulang sampai selesai.
  await g.ev(async () => {
    __k.quiet(true); __k.fresh(["SEEN_z1_f9_entry", "SEEN_z1_f9_village_crisis", "F9_CRISIS_CLEARED"]); await __k.go("village_9_hall"); __k.quiet(false); __p.scenes.length = 0;
    __p.pick = (b) => b.find((x) => x.textContent === "Tunggu sebentar dulu") || null; await __p.walk("kensei"); __p.pick = null; Sistem.save();
  });
  const wait = await g.ev(() => ({ s: __p.scenes.filter((x) => /^z1_f9/.test(x)), map: Roaming.getState().mapId, p: Roaming.getPosition(), f: !!Sistem.state.flags.F9_BRIEFING_STARTED, k: __p.find("kensei").visible, n: Roaming.getMapInfo().objects.filter((o) => o.type === "NPC" && o.visible).length }));
  check("Lapor lalu menunda rapat: tetap di aula, orang rapat masih lengkap", wait.s.includes("z1_f9_crisis_report") && wait.s.includes("z1_f9_briefing_wait") && wait.map === "village_9_hall" && !wait.f && wait.k && wait.n === 14, wait);
  await g.ev(async () => { await __p.walk("kensei", { stopAt: "z1_f9_briefing_start" }); });
  const mid = await g.ev(() => ({ started: !!Sistem.state.flags.F9_BRIEFING_STARTED, ready: !!Sistem.state.flags.F9_READY_L10 }));
  await g.reload();
  const back = await g.ev(() => ({ map: Roaming.getState().mapId, k: __p.find("kensei") && __p.find("kensei").visible, n: Roaming.getMapInfo().objects.filter((o) => o.type === "NPC" && o.visible).length }));
  check("Aplikasi ditutup di tengah rapat: Kensei dan orang rapat masih di aula", mid.started && !mid.ready && back.map === "village_9_hall" && back.k && back.n === 14, [mid, back]);
  await g.ev(async () => { await __p.walk("kensei"); });
  const end = await g.ev(() => ({ map: Roaming.getState().mapId, ready: !!Sistem.state.flags.F9_READY_L10 }));
  check("Rapat diulang sampai selesai: F9_READY_L10, pindah ke Lantai 9", end.map === "floor_9" && end.ready, end);
  const gone = await g.ev(async () => { __k.quiet(true); await __k.go("village_9_hall"); const v = Roaming.getMapInfo().objects.filter((o) => o.type === "NPC" && o.visible).map((o) => o.id); return v; });
  check("Sesudah rapat: tokoh cerita pergi, enam orang tersisa", gone.length === 6 && !gone.some((x) => STORY.includes(x)), gone);
  check("Tanpa galat konsol", !g.errors.length, g.errors.slice(0, 6));
  await g.close();
}

// ---------------------------------------------------------------- H. Save lama
async function partH(browser, base) {
  console.log("H. Save lama dengan posisi di peta sementara");
  const g = await open(browser, base);
  const r = await g.ev(async ([ids]) => {
    const K = __k, wrong = [], n = {};
    K.quiet(true);
    for (const id of ids) {
      K.fresh(); await K.go(id);
      const S = AeternaMaps[id], d = S.spawns.default, seen = K.reach(), m = Roaming.getMapInfo();
      n[id] = [0, 0];
      // Sepertiga sel dicoba seperti UI saat Lanjutkan: Roaming.start dengan spawn = posisi tersimpan.
      const cells = [];
      for (let r = 0; r < 24; r += 1) for (let c = (r % 3); c < 24; c += 3) cells.push([c, r]);
      for (const [c, r] of cells) {
        Roaming.start({ mapId: id, spawn: { col: c, row: r, dir: "UP" }, resume: true });
        const p = Roaming.getPosition(), inside = seen.has(p.col + "," + p.row);
        const open = seen.has(c + "," + r) && !m.objects.some((o) => o.visible && o.solid && o.c === c && o.r === r);
        if (!inside) wrong.push([id, c, r, p.col, p.row]);
        if (!open && (p.col !== d.col || p.row !== d.row)) wrong.push([id, c, r, "bukan default", p.col, p.row]);
        n[id][p.col === d.col && p.row === d.row ? 0 : 1]++;
      }
    }
    return { wrong, n };
  }, [IDS.filter((x) => x !== "village_9_hall")]);
  check("Posisi apa pun dari peta sementara: tidak pernah terkurung, yang tertutup memakai default", !r.wrong.length, r.wrong.slice(0, 12));
  check("Posisi yang masih sah tetap dipakai", Object.values(r.n).every((x) => x[1] > 30), r.n);
  // Lewat tombol Lanjutkan sungguhan, dan posisi tanpa mapId.
  for (const [map, pos] of [["village_4", { mapType: "VILLAGE", floor: 4, zone: 1, mapId: "village_4", col: 0, row: 0, dir: "UP" }], ["town_z1", { mapType: "TOWN", floor: 1, zone: 1, mapId: "town_z1", col: 12, row: 4, dir: "UP" }]]) {
    await g.ev(async ([map, pos]) => { __k.quiet(true); __k.fresh(); await __k.go(map); Roaming.pause(); Sistem.state.playerPosition = pos; Sistem.save(); }, [map, pos]);
    await g.reload();
    const p = await g.ev(() => { const x = Roaming.getPosition(); return [x.mapId, x.col, x.row]; });
    check("Lanjutkan dari sel tertutup di " + map + ": titik default", J(p) === J([map, PETA[map].sp.default[0], PETA[map].sp.default[1]]), p);
  }
  check("Tanpa galat konsol", !g.errors.length, g.errors.slice(0, 6));
  await g.close();
}

// ---------------------------------------------------------------- I. Gambar layar
async function partI(browser, base) {
  console.log("I. Layar 360x800: jalan utama selalu ada orang, tidak ada tanah kosong lebar");
  const g = await open(browser, base);
  const r = await g.ev(async (sets) => {
    const K = __k, out = {};
    K.quiet(true);
    for (const id of Object.keys(sets)) for (const [i, set] of sets[id].entries()) {
      K.fresh(set); await K.go(id);
      const m = Roaming.getMapInfo(), p = m.objects.filter((o) => o.type === "NPC" && o.visible), d = m.spawns.default, end = m.objects.find((o) => /market/.test(o.id)) || p[0], bad = [];
      // Jalur dari titik muncul ke gerbang atau layanan: tiap berdiri di sana, ada orang di layar (11x17 sel).
      const path = [].concat(...m.objects.filter((o) => ["FACILITY", "TOWN_GATE", "ROOM_DOOR", "WARP"].includes(o.type) || (m.mapId === "village_9_hall" && o.id === "obj_insc_hall_1")).map((o) => { const t = K.touch(o, K.reach())[0]; return (t && Roaming._test.tapPath(t.col, t.row)) || []; }));
      path.forEach((s) => { const c = s.c !== undefined ? s.c : s[0], r = s.r !== undefined ? s.r : s[1]; if (c === undefined) return; const cx = Math.max(5.6, Math.min(m.w - 5.6, c)), cy = Math.max(8, Math.min(m.h - 9, r)); if (!p.some((o) => Math.abs(o.c - cx) <= 5.5 && Math.abs(o.r - cy) <= 8.5)) bad.push([c, r]); });
      // Persegi terbesar tanpa benda dan orang (sel tertutup atau ditempati memutusnya).
      let big = 0, spot = null;
      const S = m.walkable.map(() => Array(m.w).fill(0));
      for (let r = 0; r < m.h; r++) for (let c = 0; c < m.w; c++) {
        if (m.walkable[r][c] !== "." || m.objects.some((o) => o.visible && o.c === c && o.r === r)) continue;
        S[r][c] = r && c ? 1 + Math.min(S[r - 1][c], S[r][c - 1], S[r - 1][c - 1]) : 1;
        if (S[r][c] > big) { big = S[r][c]; spot = [c, r]; }
      }
      out[id + " " + (i + 1)] = { steps: path.length, bad, big, spot };
    }
    return out;
  }, Object.fromEntries(IDS.map((id) => [id, flagSets(PETA[id])])));
  const bad = Object.entries(r).filter(([, v]) => v.bad.length || !v.steps);
  check("Setiap layar HP di jalan utama ada orang, di semua suasana", !bad.length, bad.slice(0, 5));
  const wide = Object.entries(r).filter(([, v]) => v.big > 5);
  check("Tidak ada tanah kosong yang lebih lebar dari 5 sel", !wide.length, wide.map(([k, v]) => [k, v.big, v.spot]));
  await g.close();
}

(async () => {
  const srv = await startServer(), browser = await chromium.launch(), base = "http://127.0.0.1:" + srv.address().port + "/";
  // Bagian yang panjang dibagi per peta dan berjalan bersamaan, masing-masing di halamannya sendiri.
  const per = (f, ...groups) => groups.map((ids) => (b, u) => f(b, u, ids));
  const jobs = { A: [partA], B: [partB], C: per(partC, IDS.slice(0, 1), IDS.slice(1, 4), IDS.slice(4, 8)), D: per(partD, IDS.slice(0, 1), IDS.slice(1, 5), IDS.slice(5)),
    E: [partE], F: [partF], G: [partG], H: [partH], I: [partI] };
  for (const k of Object.keys(jobs)) {
    if (only && !only.includes(k)) continue;
    await Promise.all(jobs[k].map((f) => f(browser, base).catch((e) => check("bagian " + k + " berjalan sampai selesai", false, e.message))));
  }
  await browser.close();
  srv.close();
  console.log("\nHasil: " + ok + "/" + (ok + bad) + " lulus.");
  process.exit(bad ? 1 : 0);
})();
