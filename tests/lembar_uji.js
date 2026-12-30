/* Uji lembar tempur ganda, jurus di tempat, dan efek tempur (P0 v3.13 5.2b-5.2e). 360x640 dan 360x760.
 * Jalankan dari akar repo:  node tests/lembar_uji.js   (Playwright + Chromium)
 * SHOT_DIR=/folder menyimpan tangkapan layar. CATAT=1 hanya mencetak catatan waktu ketukan (pembanding BEFORE);
 * LEMBAR_ROOT=/repo menunjuk repo lain, misalnya versi sebelum kartu ini.
 */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const { chromium } = require("playwright");

const ROOT = path.resolve(process.env.LEMBAR_ROOT || path.join(__dirname, "..")), SHOTS = process.env.SHOT_DIR || "";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };
const SIZES = [[360, 640], [360, 760]];
const P4 = ["sora", "toma", "nata", "shiori"];
const L10 = [{ bossId: "boss_l10", level: 10 }], L5 = [{ bossId: "eboss_l5", level: 6 }];
// Laga krisis Lantai 9 (cerita_arc2, z1_f9_crisis).
const F9 = [{ speciesId: "mon_z1_raider_chief", level: 9, tier: "MINI_BOSS" }, { speciesId: "mon_z1_raider", level: 8, tier: "MOB" }, { speciesId: "mon_z1_raider", level: 8, tier: "MOB" }];
const one = (speciesId, tier) => [{ speciesId, level: 6, tier: tier || "MOB" }];

// Baris jurus menurut kontrak (bukan dibaca dari data).
const SKILL_ROWS = {
  mon_eboss_l5_skill: ["pounce", "frenzy", "pack", "howl", "hunt"].map((s) => "mv_eboss_l5_" + s),
  mon_boss_l10_skill: ["rend", "feint", "storm", "roar", "charge"].map((s) => "mv_boss_l10_" + s),
  mon_z1_raider_skill: ["mv_z1_raider_smoke"],
  mon_z1_raider_chief_skill: ["mv_z1_raider_smoke"],
  mon_z1_slime_skill: ["mv_z1_slime_spit", "mv_z1_slime_burst"],
  mon_z1_sentinel_skill: ["mv_z1_sentinel_toll"]
};
const FOE = {
  mon_eboss_l5_skill: L5, mon_boss_l10_skill: L10, mon_z1_raider_skill: one("mon_z1_raider"), mon_z1_raider_chief_skill: one("mon_z1_raider_chief", "MINI_BOSS"),
  mon_z1_slime_skill: one("mon_z1_slime", "ELITE"), mon_z1_sentinel_skill: one("mon_z1_sentinel", "ELITE")
};
const SORA_ROWS = ["sora_heavy", "sora_cleave", "sora_thrust", "sora_guardbreak", "sora_parry_skill"];
const STAY = { mv_z1_raider_smoke: ["bomb", "smoke"], mv_z1_slime_spit: ["spit", "splash"], mv_z1_slime_burst: ["spit", "splash"], mv_z1_sentinel_toll: ["blunt", "blunt"] };
const FX = { pounce: "claw", rend: "claw", frenzy: "bite", hunt: "bite", feint: "bite", storm: "bite", pack: "dust", howl: "dust", roar: "dust", charge: "dust" };

// Catatan versi sebelum kartu ini (main 772c753, BUILD v3.13-96) dengan undian yang sama:
// Perbaikan 1A (D142): 4 jurus terbang punya swing lebih lama, dan undian EVEN/DART menggeser undian damage satu tarikan.
// "detik kena/awal jendela/akhir jendela ... | lama serangan | HP regu yang hilang". ALL = sidik semua jurus.
const BEFORE = {
  "mv_z1_raider_smoke": "1900/1760/1970 | 2300 | 48",
  "mv_z1_slime_spit": "1710/1570/1780 | 2110 | 48",
  "mv_z1_slime_burst": "1900/1760/1970 | 2300 | 71",
  "mv_z1_sentinel_toll": "1610/1470/1680 3080/2940/3150 4840/4700/4910 | 5240 | 148",
  "mv_eboss_l5_pounce": "960/820/1030 2143/2003/2213 | 2543 | 242",
  "mv_eboss_l5_frenzy": "960/820/1030 1720/1580/1790 2480/2340/2550 | 2935 | 308",
  "mv_eboss_l5_pack": "1110/970/1180 2080/1940/2150 3050/2910/3120 | 3450 | 341",
  "mv_eboss_l5_howl": "1403/1263/1473 | 1803 | 197",
  "mv_eboss_l5_hunt": "1260/1120/1330 | 1660 | 222",
  "mv_boss_l10_rend": "960/820/1030 1740/1600/1810 | 2140 | 161",
  "mv_boss_l10_feint": "1411/1271/1481 | 1811 | 142",
  "mv_boss_l10_storm": "960/820/1030 1930/1790/2000 2750/2610/2820 | 3150 | 201",
  "mv_boss_l10_roar": "1260/1120/1330 | 1660 | 198",
  "mv_boss_l10_charge": "1110/970/1180 2080/1940/2150 3050/2910/3120 4338/4198/4408 | 4738 | 342",
  "ALL": "1d6b0ae4fabf9751"
};

let fails = 0, total = 0, browser, base;
const asked = []; // semua permintaan ke server: [berkas, status]
let lastAsk = 0; // waktu permintaan gambar terakhir
const missing = new Set(); // berkas yang pura-pura hilang
function check(name, ok, info) {
  total++;
  if (!ok) fails++;
  console.log((ok ? "  LULUS " : "  GAGAL ") + name + (ok || info === undefined ? "" : "  -> " + JSON.stringify(info).slice(0, 900)));
}

function serve() {
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, "http://x").pathname), f = path.join(ROOT, u === "/" ? "index.html" : u);
    const ok = f.startsWith(ROOT) && !missing.has(path.basename(f)) && fs.existsSync(f) && !fs.statSync(f).isDirectory();
    asked.push([u, ok ? 200 : 404]);
    if (/\.(webp|png)$/.test(u)) lastAsk = Date.now();
    res.writeHead(ok ? 200 : 404, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
    if (ok) fs.createReadStream(f).pipe(res); else res.end();
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok(srv)));
}

// Tidak ada permintaan gambar baru selama 250 ms.
async function calm() { do await new Promise((r) => setTimeout(r, 250)); while (Date.now() - lastAsk < 250); }

/* Alat di halaman (window.__l). */
function tools() {
  const real = crypto.getRandomValues.bind(crypto);
  const L = window.__l = {
    // Undian tetap: number = selalu nilai itu, { seed } = urutan berbenih, null = undian asli.
    rng(r) {
      let s = r && r.seed;
      crypto.getRandomValues = r === null ? real : (b) => {
        for (let i = 0; i < b.length; i++) {
          if (s) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; b[i] = s >>> 0; } else b[i] = Math.floor(r * 4294967295);
        }
        return b;
      };
    },
    start(party, enemies, extra) {
      L.rng({ seed: 77 });
      Tempur.stop();
      party.forEach((id) => { if (id !== "sora" && !Sistem.state.roster[id].recruited) Sistem.recruitCompanion(id); });
      Sistem.state.world.activeParty = party;
      UI.isTutorialDue = () => false;
      Tempur.start(Object.assign({ devTest: true, intro: "NONE", canFlee: true, arenaId: "z1_plains", enemies }, extra || {}), () => {});
      const T = Tempur._test, B = T.B;
      T.manual(true);
      B.allies.concat(B.enemies).forEach((u) => { u.maxHp = u.hp = 999999; u.baseEva = 0; u.phaseGates = []; });
      B.allies.forEach((u) => { u.fp = u.maxFp = 99; });
      return B;
    },
    sheet(u) { // berkas, baris, kolom yang sedang digambar
      const f = Tempur._test.pickFrame(u);
      return f && [f.entry.img.src.split("/").pop().split(".")[0], f.row, f.col];
    },
    ally: (id) => Tempur._test.B.allies.find((a) => a.id === id),
    idle() { return new Promise((ok) => setTimeout(ok, 350)); },
    // Undian yang sama, tanpa masukan: jadwal ketukan, lama serangan, HP hilang.
    record(id) {
      const m = AeternaData.MONSTER_MOVES[id], own = m.owner;
      const enemy = /boss_/.test(own) ? { bossId: own, level: 8 }
        : AeternaData.DUELISTS[own] ? { duelistId: own, level: 8 } : { speciesId: AeternaData.MONSTER_SPECIES[own] ? own : "mon_z1_wolf", level: 8, tier: own === "mon_z1_raider_chief" ? "MINI_BOSS" : "MOB" };
      const B = L.start(enemy.duelistId ? ["sora"] : ["sora", "toma"], [enemy], enemy.duelistId ? { duel: {} } : {}), T = Tempur._test;
      L.rng({ seed: 4242 });
      T.attack(0, id, "sora");
      const beats = B.parry.beats;
      let ms = 0;
      while (B.parry && ms < 20000) { T.step(1); ms++; }
      L.rng(null);
      return beats.map((b) => [b.strikeAt, b.winStart, b.winEnd].map(Math.round).join("/")).join(" ") + " | " + ms + " | " + B.allies.reduce((n, a) => n + a.maxHp - a.hp, 0);
    }
  };
}

const context = (size) => browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 2, serviceWorkers: "block" });
async function openGame(size) {
  const ctx = await context(size), page = await ctx.newPage(), g = { page, ctx, errors: [], size, ev: (f, a) => page.evaluate(f, a) };
  page.on("console", (m) => { if ((m.type() === "error" || m.type() === "warning") && !/Service Worker/.test(m.text())) g.errors.push(m.text()); });
  page.on("pageerror", (e) => g.errors.push("pageerror: " + e.message));
  await page.goto(base);
  await page.waitForFunction(() => window.Sistem && window.Tempur && window.AeternaData && window.UI);
  await page.click("#btn-new-game");
  await page.click("#btn-new-standard");
  await page.waitForFunction(() => Sistem.state && Sistem.state.world);
  await page.evaluate(tools);
  await page.addStyleTag({ content: "#toast-root{display:none!important}" });
  g.start = async (party, enemies, extra) => { await g.ev(([p, e, x]) => { __l.start(p, e, x); }, [party, enemies, extra]); await calm(); await g.ev(() => __l.idle()); };
  g.shot = async (name) => {
    if (!SHOTS) return;
    await g.ev(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.screenshot({ path: path.join(SHOTS, name + "_" + size.join("x") + ".png") });
  };
  return g;
}
const art = (from) => asked.slice(from).map((a) => a[0]).filter((u) => /_(battle|skill)\.webp$/.test(u) && !/icons\/ui\//.test(u)).map((u) => u.split("/").pop().replace(".webp", "")).sort();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function testLoading(size) {
  console.log("1. Pemuatan berkas " + size.join("x"));
  const from = asked.length, g = await openGame(size);
  check("tanpa laga: tidak ada lembar tempur, jurus, atau efek yang diminta", !art(from).length, art(from));
  let at = asked.length;
  const step = async (name, party, enemies, want, extra) => {
    at = asked.length;
    await g.start(party, enemies, extra);
    check(name, same(art(at), want.sort()), art(at));
  };
  await step("Sora lawan serigala: lembar Sora dan efek saja", ["sora"], one("mon_z1_wolf"), ["char_sora_battle", "char_sora_skill", "fx_battle"]);
  await step("slime: hanya lembar jurusnya", ["sora"], one("mon_z1_slime"), ["mon_z1_slime_skill"]);
  await step("Penjaga Batu biasa tidak punya Dentang Lonceng: tidak ada yang diminta", ["sora"], one("mon_z1_sentinel"), []);
  await step("Penjaga Batu elite: lembar jurusnya", ["sora"], one("mon_z1_sentinel", "ELITE"), ["mon_z1_sentinel_skill"]);
  await step("laga krisis L9: Toma, penjarah, Kepala Penjarah", ["sora", "toma"], F9, ["char_toma_battle", "mon_z1_raider_chief_skill", "mon_z1_raider_skill"]);
  await step("regu 4 lawan boss_l10", P4, L10, ["char_nata_battle", "char_shiori_battle", "mon_boss_l10_battle", "mon_boss_l10_skill"]);
  await step("eboss_l5", P4, L5, ["mon_eboss_l5_battle", "mon_eboss_l5_skill"]);
  await step("duel Masaru: lembar NPC", ["sora"], [{ duelistId: "duel_masaru", level: 8 }], ["char_npc_player_battle"], { duel: {} });
  const bad = asked.slice(from).filter((a) => a[1] !== 200);
  check("tanpa 404", !bad.length, bad);
  check("tanpa galat konsol", !g.errors.length, g.errors);
  await g.ctx.close();
}

async function testRows(g) {
  console.log("2. Baris jurus dan frame per tahap " + g.size.join("x"));
  for (const sheet of Object.keys(SKILL_ROWS)) {
    await g.start(["sora", "toma"], FOE[sheet]);
    const rows = await g.ev((ids) => ids.map((id) => {
      const T = Tempur._test, B = T.B, u = B.enemies[0];
      T.attack(0, id, "sora");
      const cells = AeternaData.BATTLE_SHEETS[u.sheetKeys[0]].skill.cols, bad = [], seen = {}, sheets = {};
      while (B.parry) {
        const P = B.parry, t = P.elapsed, b = P.beats.filter((o) => o.started && t >= o.start).pop();
        const last = P.beats[P.beats.length - 1];
        if (b && u.pose && u.pose.stage && !(b === last && t >= b.strikeAt + 140)) {
          const f = __l.sheet(u), w = b.start + b.windup, h = w + b.hold, six = cells === 6;
          const want = t < w ? (six && t >= b.start + b.windup / 2 ? 1 : 0) : t < h ? (six ? 2 : 1) : t < b.strikeAt ? (six ? (t < h + b.swing / 2 ? 3 : 4) : 2) : six ? 5 : 3;
          sheets[f[0] + ":" + f[1]] = 1;
          seen[f[2]] = 1;
          if (f[2] !== want && bad.length < 3) bad.push([Math.round(t), f, want]);
        }
        T.step(1);
      }
      T.step(500);
      return { id, cells, sheets: Object.keys(sheets), frames: Object.keys(seen).length, bad };
    }), SKILL_ROWS[sheet]);
    const wrong = rows.filter((r, i) => !same(r.sheets, [sheet + ":" + i]) || r.bad.length || r.frames !== r.cells || r.cells !== (/boss/.test(sheet) ? 6 : 4));
    check(sheet + ": " + rows.length + " jurus di barisnya, " + rows[0].cells + " frame sesuai tahap", !wrong.length, wrong);
  }
  await g.start(P4, L10);
  const sora = await g.ev((ids) => ids.map((id) => {
    const T = Tempur._test, u = __l.ally("sora"), out = [];
    T.skillGraded("sora", id, 0, "MISS");
    for (let i = 0; i < 40; i++) { const f = __l.sheet(u); if (f[0] === "char_sora_skill") out.push(f[1] + ":" + f[2]); T.step(10); }
    T.step(1200);
    return { rows: [...new Set(out)], motion: Boolean(AeternaData.SKILLS[id].anim) };
  }), SORA_ROWS);
  check("5 skill Sora: baris benar, ayun lalu kena, tetap ber-anim", sora.every((r, i) => same(r.rows, [i + ":2", i + ":3"]) && r.motion), sora);
  const mate = await g.ev(() => {
    const T = Tempur._test, u = __l.ally("toma");
    T.skillGraded("toma", "toma_iai", 0, "MISS");
    const moving = Boolean(u.motion), f = __l.sheet(u);
    T.step(1200);
    return { moving, f };
  });
  check("skill companion: baris serangan lembar tempur + anim", mate.moving && same(mate.f.slice(0, 2), ["char_toma_battle", 1]), mate);
  const pose = await g.ev(() => {
    const T = Tempur._test, B = T.B, sora = __l.ally("sora"), toma = __l.ally("toma"), foe = B.enemies[0], o = {};
    const f = (u) => __l.sheet(u).join(" ");
    B.phase = "PLAYER_INPUT";
    o.siaga = f(sora);
    T.basicAttack("sora", 0); o.pukul = f(sora);
    T.step(1500);
    T.attack(0, "mv_boss_l10_rend", "sora"); T.step(300); o.siap = f(sora); o.lain = f(toma);
    T.stepParryTo(B.parry.beats[0].strikeAt - 40); T.input(); T.stepParryTo(B.parry.beats[0].strikeAt + 5); o.tangkis = f(sora);
    T.finishParry(); T.step(1500);
    T.attack(0, "mv_boss_l10_rend", "sora"); T.stepParryTo(B.parry.beats[0].winEnd + 20); o.terkena = f(sora);
    T.finishParry(); T.step(1500);
    T.damage(toma, toma.hp + 1); o.tumbang = f(toma);
    toma.alive = true; toma.hp = 5; T.step(10);
    foe.hurtShake = 1; o.bosLuka = f(foe); foe.hurtShake = 0;
    T.forceBroken(foe); T.step(400); o.bosBroken = f(foe);
    T.damage(foe, foe.hp + 1); T.step(700); o.bosTumbang = f(foe);
    return o;
  });
  const head = (s, n) => s.split(" ").slice(0, n || 3).join(" ");
  check("Sora: siaga, menyerang", head(pose.siaga, 2) === "char_sora_battle 0" && head(pose.pukul, 2) === "char_sora_battle 1", pose);
  check("Sora: siap sebelum kena, tangkis, terkena; rekan yang bukan sasaran tetap siaga", pose.siap === "char_sora_battle 2 0" && pose.tangkis === "char_sora_battle 2 1" && head(pose.terkena, 2) === "char_sora_battle 3" && head(pose.lain, 2) === "char_toma_battle 0", pose);
  check("tumbang: baris 4 kolom 3", pose.tumbang === "char_toma_battle 3 2", pose);
  check("bos: terkena baris 2, Broken dan tumbang baris 3", head(pose.bosLuka, 2) === "mon_boss_l10_battle 1" && head(pose.bosBroken, 2) === "mon_boss_l10_battle 2" && pose.bosTumbang === "mon_boss_l10_battle 2 3", pose);
}

async function testTiming(g) {
  console.log("3. Waktu ketukan dan HP sama dengan versi sebelumnya");
  const now = await record(g);
  const diff = Object.keys(BEFORE).filter((id) => BEFORE[id] !== now[id]).map((id) => [id, BEFORE[id], now[id]]);
  check("jadwal, jendela tangkis, lama serangan, damage (" + now.n + " jurus)", !diff.length, diff);
}
async function record(g) {
  const all = await g.ev(() => Object.keys(AeternaData.MONSTER_MOVES).reduce((o, id) => { if (AeternaData.MONSTER_MOVES[id].owner) o[id] = __l.record(id); return o; }, {}));
  const out = {};
  Object.keys(all).filter((id) => /boss_l/.test(id) || STAY[id]).forEach((id) => { out[id] = all[id]; });
  out.ALL = crypto.createHash("sha256").update(JSON.stringify(all)).digest("hex").slice(0, 16);
  Object.defineProperty(out, "n", { value: Object.keys(all).length });
  return out;
}

async function testStay(g) {
  console.log("4. Jurus di tempat " + g.size.join("x"));
  for (const sheet of Object.keys(SKILL_ROWS).filter((k) => /z1/.test(k))) for (const id of SKILL_ROWS[sheet]) {
    await g.start(["sora", "toma"], FOE[sheet]);
    const r = await g.ev((id) => {
      const T = Tempur._test, B = T.B, u = B.enemies[0], o = { moved: 0, early: [], flights: [], glint: [] };
      T.attack(0, id, "sora");
      const P = B.parry, goal = [], n = P.beats.length;
      const from = T.strikeWorldPoint(u, P.move);
      while (B.parry) {
        const t = P.elapsed;
        o.moved = Math.max(o.moved, Math.hypot(u.x - u.homeX, u.y - u.homeY), Math.hypot(u.animOffsetX, u.animOffsetY), u.crouch || 0);
        P.beats.forEach((b, k) => { if (b.started) goal[k] = T.beatBodyPoint(P, b); });
        const i = P.beats.findIndex((b) => t >= b.strikeAt - b.swing && t < b.strikeAt), f = T.flyingObject();
        if (Boolean(f) !== (i >= 0)) o.early.push([Math.round(t), i, f && f.kind]);
        if (f && i >= 0) {
          const fl = o.flights[i] = o.flights[i] || { kind: f.kind, a: [f.x, f.y] };
          fl.gap = Math.hypot(f.x - goal[i].x, f.y - goal[i].y); fl.left = P.beats[i].strikeAt - t;
        }
        if (B.fx.length && t < P.beats[0].strikeAt) o.early.push(["fx", Math.round(t)]);
        const hit = P.beats.findIndex((b) => b.glinted && t - b.strikeAt < 1 && t >= b.strikeAt);
        if (hit >= 0 && !o.glint[hit]) o.glint[hit] = { at: Math.hypot(u.glintAt.x - goal[hit].x, u.glintAt.y - goal[hit].y), fx: B.fx.map((x) => x.kind) };
        T.step(1);
      }
      o.n = n; o.a0 = o.flights[0] && Math.hypot(o.flights[0].a[0] - from.x, o.flights[0].a[1] - from.y);
      return o;
    }, id);
    const ok = r.moved === 0 && !r.early.length && r.flights.length === r.n && r.flights.every((f) => f.kind === STAY[id][0] && f.left <= 1.01 && f.gap < 12) && r.a0 < 12 &&
      r.glint.length === r.n && r.glint.every((x) => x.at < 1 && x.fx.includes(STAY[id][1]));
    check(id + " (" + sheet + "): tetap di tempat, " + r.n + " benda lepas dari titiknya, tiba dan berkilau di detik kena", ok, r);
  }
  await g.start(["sora", "toma"], F9);
  const smoke = await g.ev(() => {
    const T = Tempur._test, B = T.B, blind = () => JSON.stringify(B.allies.map((a) => [a.hp, a.ailments])), run = (parry) => {
      __l.rng(0.0001);
      const before = blind();
      T.attack(0, "mv_z1_raider_smoke");
      const b = B.parry.beats[0];
      if (parry) { T.stepParryTo(b.strikeAt - 30); T.input(); }
      T.stepParryTo(b.strikeAt + 5);
      const fx = B.fx.map((f) => f.kind), ms = (B.fx.find((f) => f.kind === "smoke") || {}).ms;
      T.finishParry(); T.step(800); __l.rng({ seed: 5 });
      return { fx: [...new Set(fx)].sort(), ms, hurt: blind() !== before, left: B.fx.length };
    };
    return { ok: run(true), miss: run(false) };
  });
  check("bom asap ditangkis: asap tetap tampil, tanpa damage dan tanpa Buta", smoke.ok.fx.includes("smoke") && smoke.ok.fx.includes("parry") && !smoke.ok.fx.includes("hit") && !smoke.ok.hurt, smoke.ok);
  check("bom asap kena: asap paling lama 500 ms, lalu hilang", smoke.miss.fx.includes("smoke") && smoke.miss.ms <= 500 && smoke.miss.hurt && !smoke.miss.left, smoke.miss);
}

async function testFx(g) {
  console.log("5. Efek " + g.size.join("x"));
  const out = [];
  for (const [foe, ids] of [[L5, SKILL_ROWS.mon_eboss_l5_skill], [L10, SKILL_ROWS.mon_boss_l10_skill], [one("mon_z1_wolf"), ["mv_z1_wolf_bite"]]]) {
    await g.start(["sora", "toma"], foe);
    out.push(...await g.ev((ids) => ids.map((id) => {
      const T = Tempur._test, B = T.B, o = { id, early: 0, kinds: {}, ms: [], size: B.enemies[0].displaySize };
      T.attack(0, id, "sora");
      const P = B.parry;
      while (B.parry) {
        if (B.fx.length && P.elapsed < P.beats[0].strikeAt) o.early++;
        B.fx.forEach((f) => { o.kinds[f.kind] = Math.round(f.size); o.ms.push(f.ms); });
        T.step(1);
      }
      T.step(900);
      return o;
    }), ids));
  }
  const want = (id) => FX[id.split("_").pop()] === undefined || /wolf/.test(id) ? "slash" : FX[id.split("_").pop()];
  const bad = out.filter((o) => o.early || !o.kinds[want(o.id)] || !o.kinds.hit || o.kinds.parry || Object.keys(o.kinds).length !== 2 || o.kinds[want(o.id)] <= o.kinds.hit === o.size > 192 || o.ms.some((m) => m < 160 || m > 240));
  check("jurus musuh: jenis benar, tidak sebelum detik kena, 160-240 ms, ukuran ikut penyerang", !bad.length, bad);
  await g.start(["sora", "toma"], L10);
  const ours = await g.ev(() => {
    const T = Tempur._test, B = T.B, foe = B.enemies[0], sora = __l.ally("sora"), o = {};
    const kinds = () => B.fx.map((f) => [f.kind, Math.round(f.size), f.flip]);
    const hit = (type, crit, miss) => {
      T.step(1500); B.phase = "PLAYER_INPUT"; sora.dmgType = type; sora.baseCrit = crit ? 100 : -999; foe.baseEva = miss ? 100000 : 0;
      __l.rng(miss ? 0.0001 : 0.5);
      if (crit) __l.rng(0.0001);
      T.basicAttack("sora", 0); __l.rng({ seed: 9 });
      return kinds();
    };
    o.slash = hit("SLASH"); o.thrust = hit("PIERCE"); o.blunt = hit("BLUNT"); o.crit = hit("SLASH", true); o.bluntMiss = hit("BLUNT", false, true);
    foe.baseEva = 0; T.step(1500);
    T.attack(0, "mv_boss_l10_rend", "sora"); T.stepParryTo(B.parry.beats[0].strikeAt - 30); T.input(); T.stepParryTo(B.parry.beats[0].strikeAt + 3); o.parry = kinds();
    T.finishParry();
    return o;
  });
  const names = (l) => l.map((f) => f[0]).sort().join(" "), hitSize = (l) => (l.find((f) => f[0] === "hit") || [])[1];
  check("regu: tebas, tusuk, hantam memakai barisnya + hit di target", names(ours.slash) === "hit slash" && names(ours.thrust) === "hit thrust" && names(ours.blunt) === "blunt hit" && ours.slash.every((f) => f[0] === "hit" || !f[2]), ours);
  check("hantaman meleset: tanpa blunt dan tanpa hit", !ours.bluntMiss.length, ours.bluntMiss);
  check("kritikal: hit 1,4x", Math.abs(hitSize(ours.crit) / hitSize(ours.slash) - 1.4) < 0.02, ours);
  check("ditangkis: parry, tanpa hit", names(ours.parry) === "claw parry", ours.parry);
}

async function testMissing(size) {
  console.log("6. Cadangan saat berkas hilang " + size.join("x"));
  const run = async (files, f) => {
    files.forEach((x) => missing.add(x));
    const g = await openGame(size);
    try { await f(g); } finally { missing.clear(); }
    const bad = g.errors.filter((e) => !/Failed to load resource/.test(e));
    check("  tanpa galat skrip", !bad.length, bad);
    await g.ctx.close();
  };
  const mid = (party, foe, id) => async (g) => {
    await g.start(party, foe);
    return g.ev((id) => {
      const T = Tempur._test, B = T.B;
      T.attack(0, id, "sora");
      const sp = T.strikePointOf(B.enemies[0], B.parry.move);
      T.stepParryTo(B.parry.beats[0].strikeAt - 20);
      const o = { swing: __l.sheet(B.enemies[0]), sora: __l.sheet(__l.ally("sora")), sp, fly: Boolean(T.flyingObject()) };
      T.finishParry(); T.step(1500);
      o.idle = __l.sheet(B.enemies[0]);
      T.skillGraded("sora", "sora_heavy", 0, "MISS"); o.skill = __l.sheet(__l.ally("sora"));
      return o;
    }, id);
  };
  await run(["mon_boss_l10_skill.webp", "char_sora_skill.webp"], async (g) => {
    const o = await mid(["sora"], L10, "mv_boss_l10_rend")(g);
    check("lembar jurus hilang: bos menyerang dengan lembar lama, diam dengan lembar tempur", same(o.swing, ["mon_boss_l10", 1, 2]) && o.idle[0] === "mon_boss_l10_battle", o);
    check("lembar skill Sora hilang: baris serangan lembar tempur", same(o.skill.slice(0, 2), ["char_sora_battle", 1]), o);
  });
  await run(["mon_boss_l10_battle.webp", "mon_boss_l10_skill.webp", "char_sora_battle.webp", "char_sora_skill.webp"], async (g) => {
    const o = await mid(["sora"], L10, "mv_boss_l10_rend")(g);
    check("semua lembar baru hilang: lembar lama dan titik kena lama", o.swing[0] === "mon_boss_l10" && o.idle[0] === "mon_boss_l10" && o.sora[0] === "char_sora" && o.skill[0] === "char_sora", o);
  });
  await run(["fx_battle.webp"], async (g) => {
    const o = await mid(["sora", "toma"], F9, "mv_z1_raider_smoke")(g);
    check("efek hilang: benda terbang dan jurus tetap jalan", o.fly && o.swing[0] === "mon_z1_raider_chief_skill", o);
    const drawn = await g.ev(async () => {
      const T = Tempur._test, B = T.B, c = document.getElementById("battle-canvas"), frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      T.attack(0, "mv_z1_raider_smoke"); T.stepParryTo(B.parry.beats[0].strikeAt - 80); await frame();
      const f = T.flyingObject(), s = T.worldToScreen(f.x, f.y), k = c.width / c.clientWidth;
      const p = c.getContext("2d").getImageData(Math.round(s.x * k), Math.round(s.y * k), 1, 1).data;
      return [...p];
    });
    check("efek hilang: bulatan cahaya dari kode tergambar", drawn[0] > 235 && drawn[1] > 225 && drawn[2] > 170, drawn);
    await g.shot("f9_tanpa_efek");
  });
}

/* Kotak gambar unit (tanpa bagian kosong) di layar, dihitung dari piksel sel yang sedang dipakai. */
function box(u) {
  const T = Tempur._test, f = T.pickFrame(u), im = f.entry.img, cell = im.naturalWidth / f.cols, c = document.createElement("canvas");
  c.width = c.height = cell;
  const x = c.getContext("2d");
  x.drawImage(im, f.col * cell, f.row * cell, cell, cell, 0, 0, cell, cell);
  const d = x.getImageData(0, 0, cell, cell).data, r = T.unitDrawRect(u);
  let l = cell, t = cell, rt = 0, b = 0;
  for (let j = 0; j < cell; j++) for (let i = 0; i < cell; i++) if (d[(j * cell + i) * 4 + 3] > 40) { l = Math.min(l, i); rt = Math.max(rt, i + 1); t = Math.min(t, j); b = Math.max(b, j + 1); }
  if (f.flip) [l, rt] = [cell - rt, cell - l];
  return { l: r.x + l / cell * r.w, r: r.x + rt / cell * r.w, t: r.y + t / cell * r.h, b: r.y + b / cell * r.h, d, cell, rect: r, flip: f.flip };
}
async function testLayout(g) {
  console.log("7. Ukuran, kaki, dan tempat " + g.size.join("x"));
  const look = () => g.ev((src) => {
    const box = new Function("return " + src)(), T = Tempur._test, B = T.B, wid = document.getElementById("battle-canvas").clientWidth, name = {};
    const order = T.drawOrder(), all = B.allies.concat(B.enemies).map((u) => ({ u, k: box(u) }));
    // Bagian gambar a yang tertutup gambar b (piksel, langkah 2 dunia); menurut urutan gambar asli.
    const solid = (k, x, y) => { let i = Math.floor((x - k.rect.x) / k.rect.w * k.cell); const j = Math.floor((y - k.rect.y) / k.rect.h * k.cell); if (k.flip) i = k.cell - 1 - i; return i >= 0 && j >= 0 && i < k.cell && j < k.cell && k.d[(j * k.cell + i) * 4 + 3] > 40; };
    const cover = (a, others, top) => {
      let n = 0, hid = 0;
      const end = top ? a.k.t + (a.k.b - a.k.t) * 0.45 : a.k.b;
      for (let y = a.k.t; y < end; y += 2) for (let x = a.k.l; x < a.k.r; x += 2) if (solid(a.k, x, y)) { n++; if (others.some((o) => order.indexOf(o.u) > order.indexOf(a.u) && solid(o.k, x, y))) hid++; }
      return Math.round(hid / n * 100);
    };
    return all.map((a) => ({
      id: a.u.id, side: a.u.side, px: a.u.displaySize, x: a.u.homeX, y: a.u.homeY, foot: Math.round(a.k.b - a.u.y),
      out: T.worldToScreen(a.k.r, a.u.y).x > wid + 0.5 || T.worldToScreen(a.k.l, a.u.y).x < -0.5,
      head: a.k.l, byFoe: cover(a, all.filter((o) => o.u.side !== a.u.side)), byAny: cover(a, all.filter((o) => o !== a), true)
    }));
  }, box.toString());
  for (const [name, foe, px, x] of [["boss_l10", L10, 384, 580], ["eboss_l5", L5, 320, 580], ["Kepala Penjarah", one("mon_z1_raider_chief", "MINI_BOSS"), 288, 500]]) {
    await g.start(P4, foe);
    const l = await look(), b = l.find((u) => u.side === "ENEMY");
    check(name + ": " + px + " px, kaki x " + x + " y 750, menapak, tidak terpotong", b.px === px && Math.abs(b.x - x) <= 5 && Math.abs(b.y - 750) <= 5 && Math.abs(b.foot) <= px * 0.03 && !b.out, b);
    check(name + ": regu 4 tidak tertutup", l.every((u) => u.side === "ENEMY" || u.byFoe === 0), l);
    await g.shot((name === "Kepala Penjarah" ? "mini_bos" : name) + "_diam");
    if (name === "Kepala Penjarah") continue;
    const id = name === "boss_l10" ? "mv_boss_l10_rend" : "mv_eboss_l5_pounce";
    await g.ev((id) => { const T = Tempur._test; T.attack(0, id, "sora"); T.stepParryTo(T.B.parry.beats[0].strikeAt + 45); }, id);
    const hit = await look();
    check(name + ": saat menerkam pun regu tidak tertutup", hit.every((u) => u.side === "ENEMY" || u.byFoe === 0), hit);
    await g.shot(name + "_kena");
  }
  await g.start(["sora", "toma"], F9);
  const l = await look();
  check("obj_block_f9: kepala dan badan atas semua unit terlihat (tertutup <= 5%)", l.length === 5 && l.every((u) => u.byAny <= 5 && !u.out), l);
  const bars = await g.ev(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(Tempur._test.B.hudRects.filter((h) => h.kind === "bar").length)))));
  check("obj_block_f9: bar HP semua unit tetap tampil", bars === 5, bars);
  check("obj_block_f9: penjarah biasa tetap 144 px, Kepala Penjarah 288", l.filter((u) => u.px === 144).length === 2 && l.filter((u) => u.px === 288).length === 1, l);
  await g.shot("obj_block_f9_diam");
  await g.ev(() => { const T = Tempur._test; T.attack(0, "mv_z1_raider_smoke"); const b = T.B.parry.beats[0]; T.stepParryTo(b.strikeAt - b.swing / 2); });
  await g.shot("obj_block_f9_bom");
  const over = await g.ev(() => { const o = {}; [["enc", { displayPx: 300 }], ["none", {}]].forEach(([k, x]) => { o[k] = __l.start(["sora"], [Object.assign({ bossId: "boss_l10", level: 10 }, x)]).enemies[0].displaySize; }); return o; });
  check("displayPx di encounter menimpa bawaan tier", over.enc === 300 && over.none === 384, over);
}

async function testLite(g) {
  console.log("8. LITE " + g.size.join("x"));
  const real = await g.ev(() => {
    const el = [...document.querySelectorAll("select,button,input")].find((e) => /visual/i.test(e.id));
    return el && el.id;
  });
  await g.page.emulateMedia({ reducedMotion: "reduce" });
  check("mode ringan aktif", await g.ev(() => UI.motionOff()), real);
  await g.start(["sora", "toma"], F9);
  const o = await g.ev(() => {
    const T = Tempur._test, B = T.B, see = {}, mark = (k) => B.fx.forEach((f) => { (see[k] = see[k] || {})[f.kind] = 1; });
    const run = (id, parry) => {
      T.attack(0, id, "sora");
      const b = B.parry.beats[0];
      T.stepParryTo(b.strikeAt - 30);
      const fly = Boolean(T.flyingObject());
      if (parry) T.input();
      while (B.parry) { mark(id + (parry ? "+" : "")); T.step(1); }
      T.step(900);
      return fly;
    };
    const fly = run("mv_z1_raider_smoke"); run("mv_z1_raider_stab"); run("mv_z1_raider_stab", true);
    B.phase = "PLAYER_INPUT"; __l.rng(0.5); T.basicAttack("sora", 0); mark("pukul"); __l.rng({ seed: 3 });
    return { fly, see };
  });
  const k = (id) => Object.keys(o.see[id] || {}).sort().join(" ");
  check("LITE: hanya hit, parry, benda terbang, smoke", o.fly && k("mv_z1_raider_smoke") === "hit smoke" && k("mv_z1_raider_stab") === "hit" && k("mv_z1_raider_stab+").includes("parry") && !/thrust|slash/.test(JSON.stringify(o.see)) && k("pukul") === "hit", o);
  await g.ev(() => { const T = Tempur._test; T.step(1500); T.attack(0, "mv_z1_raider_smoke"); T.stepParryTo(T.B.parry.beats[0].strikeAt + 200); });
  await g.shot("obj_block_f9_lite");
  await g.page.emulateMedia({ reducedMotion: "no-preference" });
}

(async () => {
  const srv = await serve();
  base = "http://127.0.0.1:" + srv.address().port + "/";
  browser = await chromium.launch();
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  if (process.env.CATAT) {
    console.log(JSON.stringify(await record(await openGame(SIZES[0])), null, 2));
    await browser.close(); srv.close();
    return;
  }
  for (const size of SIZES) {
    await testLoading(size);
    const g = await openGame(size);
    await testRows(g);
    if (size === SIZES[0]) await testTiming(g);
    await testStay(g);
    await testFx(g);
    await testLayout(g);
    await testLite(g);
    check("tanpa galat konsol selama semua laga " + size.join("x"), !g.errors.length, g.errors);
    await g.ctx.close();
    await testMissing(size);
  }
  console.log("\n" + (total - fails) + "/" + total + " lulus");
  await browser.close();
  srv.close();
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
