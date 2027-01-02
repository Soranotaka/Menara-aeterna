/* Uji kartu Perbaikan 1A (P0 v3.13: D140-D142, D144-D146, D148, D149): bos, benda terbang, level rekan, bonus stat,
 * Insight party, Tangkisan Balas, ekonomi. Kode asli di Chromium; bahaya bos diukur terpisah (tests/pe10b_ukur.js),
 * perputaran koin di tests/perbaikan1a_ukur.js.
 * Jalankan dari akar repo:  node tests/perbaikan1a_uji.js
 */
"use strict";
const U = require("./pe10a_ukur.js");
const V = require("./bantu_uji_umum.js");
const J = JSON.stringify;
let total = 0, gagal = 0;
function check(name, ok, info) {
  total++;
  if (!ok) gagal++;
  console.log((ok ? "  LULUS " : "  GAGAL ") + name + (ok || info === undefined ? "" : "  -> " + J(info).slice(0, 900)));
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps === undefined ? 1e-6 : eps);

/* Alat di halaman (window.__p). */
function tools() {
  const real = crypto.getRandomValues.bind(crypto), T = Tempur._test;
  const P = window.__p = {
    T,
    rng(r) { crypto.getRandomValues = r === null ? real : (b) => { for (let i = 0; i < b.length; i++) b[i] = Math.floor(r * 4294967295); return b; }; },
    fresh(party, opt) {
      const o = opt || {};
      Tempur.stop(); P.rng(null); Sistem.newGame("STANDARD");
      const st = Sistem.state;
      if (o.soraLv) st.roster.sora.lv = o.soraLv;
      if (o.floor) st.world.floor = o.floor;
      (party || []).forEach((id) => Sistem.recruitCompanion(id));
      Sistem.setActiveParty(["sora"].concat(party || []), party && party.length ? "DUNGEON" : null);
      return st;
    },
    // Laga dengan jam manual; hasil akhir di P.res (payload Tempur).
    fight(enemies, extra) {
      P.res = null;
      Tempur.start(Object.assign({ devTest: true, intro: "NONE", zone: 1, floor: 3, canFlee: false, enemies }, extra || {}), (r) => { P.res = r; });
      T.manual(true);
      return T.B;
    },
    tough(B) { B.allies.concat(B.enemies).forEach((u) => { u.maxHp = u.hp = 999999; u.baseEva = 0; u.phaseGates = []; u.shift = null; }); return B; },
    win() { for (let i = 0; i < 20 && T.B.active && T.B.phase !== "ENDED"; i++) { T.B.actionSeq++; T.killEnemies(); } },
    ally: (id) => T.B.allies.find((a) => a.id === id),
    // Satu serangan; hits = daftar ketukan yang ditangkis ("ALL" = semua).
    attack(move, target, hits) {
      const B = T.B;
      B.phase = "PLAYER_INPUT"; B.parry = null;
      T.attack(0, move, target);
      B.parry.beats.forEach((b, i) => { if (hits === "ALL" || (hits || []).includes(i)) { T.stepParryTo(b.strikeAt - 30); T.input(); } });
      return T.finishParry();
    }
  };
}

(async () => {
  const pool = await U.openPool(1), ev = (fn, a) => pool.run(fn, a === undefined ? null : a);
  await ev(tools);
  check("BUILD minimal v3.13-100, ASSET_VERSION minimal 12, SAVE_VERSION 3.12", V.buildMin(100) && V.assetMin(12)
    && (await ev(() => { __p.fresh(); return Sistem.state.meta.version; })) === "3.12", V.BUILD);

  // ------------------------------------------------------------------ 1
  console.log("1. Bos (D140, D141)");
  const bos = await ev(() => {
    const D = AeternaData, P = __p, T = P.T, out = { tier: D.ENEMY_TIER_DEFAULTS, data: {}, boss: {}, dyn: D.DYNAMIC_SCALING, hits: [] };
    [["eboss_l5", D.EXTRA_BOSSES], ["boss_l10", D.LABYRINTH_BOSSES]].forEach(([id, tb]) => { out.data[id] = [tb[id].breakGauge, tb[id].hpMult]; });
    // Dibangun dari encounter peta apa adanya: tidak ada isian peta yang menimpa.
    out.map = [];
    (function walk(o) {
      if (!o || typeof o !== "object") return;
      if (/^e?boss_l(5|10)$/.test(o.bossId || "")) out.map.push(["breakGauge", "hpMult", "displayPx"].filter((k) => k in o).length);
      Object.keys(o).forEach((k) => walk(o[k]));
    })([AeternaMaps, AeternaStory]);
    [["eboss_l5", 5], ["boss_l10", 10]].forEach(([id, lv]) => {
      [["toma"], ["toma", "nata", "shiori"]].forEach((pt) => {
        P.fresh(pt);
        const u = P.fight([{ bossId: id, level: lv }]).enemies[0];
        out.boss[id + pt.length] = { brk: u.maxBreak, hp: u.maxHp, px: u.displaySize, x: u.homeX, y: u.homeY };
        if (pt.length < 3) return;
        const B = P.tough(T.B);
        D[id === "boss_l10" ? "LABYRINTH_BOSSES" : "EXTRA_BOSSES"][id].moves.concat(id === "boss_l10" ? "mv_boss_l10_charge" : "mv_eboss_l5_hunt").forEach((mv) => {
          ["sora", "toma", "nata", "shiori"].forEach((tg) => {
            B.phase = "PLAYER_INPUT"; B.parry = null;
            T.attack(0, mv, tg);
            const Q = B.parry, m = Q.move, b = Q.beats[0];
            T.stepParryTo(b.strikeAt + 5);
            const front = Math.max.apply(null, b.targets.map((a) => a.x)), sp = T.strikeWorldPoint(u, m);
            const frac = Math.hypot(u.x - u.homeX, u.y - u.homeY) / Math.hypot((b.targets.length > 1 ? B.allies.reduce((n, a) => n + a.homeX, 0) / 4 : front) - u.homeX, 0.0001);
            out.hits.push({ mv, tg, n: b.targets.length, gap: Math.round(sp.x - front), dx: Math.round(u.x - u.homeX), frac, at: b.strikeAt });
            T.finishParry(); T.step(900, 5);
          });
        });
      });
    });
    // Kepala Penjarah tetap memakai aturan lama: 70% jarak atau titik kena sampai di target.
    P.fresh(["toma"]);
    const B = P.tough(P.fight([{ speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 9 }])), u = B.enemies[0];
    T.attack(0, "mv_z1_chief_combo", "sora");
    const a = P.ally("sora"), b = B.parry.beats[0], sp = T.strikePointOf(u, B.parry.move);
    T.stepParryTo(b.strikeAt + 5);
    const len = Math.hypot(a.homeX - u.homeX, a.homeY - u.homeY), reach = Math.max(56, (0.5 - sp.xPct / 100) * u.displaySize);
    out.chief = { px: u.displaySize, go: Math.hypot(u.x - u.homeX, u.y - u.homeY), want: Math.max(0, Math.min(len * 0.7, len - reach)), x: u.homeX };
    return out;
  });
  check("Data: eboss_l5 Break 4 hpMult 1,2; boss_l10 Break 5 hpMult 1,3", J(bos.data) === J({ eboss_l5: [4, 1.2], boss_l10: [5, 1.3] }), bos.data);
  check("Peta dan naskah: tidak ada isian yang menimpa kedua bos", bos.map.length >= 2 && bos.map.every((n) => n === 0), bos.map);
  check("Bawaan tingkat: Break dan HP tetap (5/1,2 dan 7/1,1), displayPx 320 dan 384, mini bos 288", J([bos.tier.EXTRA_BOSS, bos.tier.LABYRINTH_BOSS].map((t) => [t.breakGauge, t.hpMult, t.displayPx])) === J([[5, 1.2, 320], [7, 1.1, 384]]) && bos.tier.MINI_BOSS.displayPx === 288, bos.tier);
  const bk = (id) => [bos.boss[id + 1], bos.boss[id + 3]];
  check("Di laga: Break Gauge = isian x skala regu (2 dan 4 orang)", ["eboss_l5", "boss_l10"].every((id, i) => bk(id).every((u, k) => u.brk === Math.round([4, 5][i] * bos.dyn[k ? 4 : 2]))), bos.boss);
  check("Di laga: 320 px dan 384 px, kaki di x 580 y 750", J([bos.boss.eboss_l53, bos.boss.boss_l103].map((u) => [u.px, u.x, u.y])) === J([[320, 580, 750], [384, 580, 750]]), bos.boss);
  check("Terjangan: titik kena berhenti di depan tubuh target terdepan (58 px), atau 70% jarak bila belum sampai", bos.hits.length === 40 && bos.hits.every((h) => h.dx <= 0 && (Math.abs(h.gap - 58) <= 1 || h.gap > 58)), bos.hits);
  check("Terjangan ke target depan dan belakang memang bergerak maju", bos.hits.filter((h) => h.n === 1).every((h) => h.dx < 0), bos.hits);
  check("Kepala Penjarah: ukuran 288 dan terjangan lama tidak berubah", bos.chief.px === 288 && near(bos.chief.go, bos.chief.want, 1.5), bos.chief);

  // ------------------------------------------------------------------ 2
  console.log("2. Benda terbang (D142)");
  const fly = await ev(() => {
    const D = AeternaData, P = __p, T = P.T, out = { data: {}, sched: {}, count: {}, path: {}, size: {} };
    const own = { mv_z1_slime_spit: "mon_z1_slime", mv_z1_raider_smoke: "mon_z1_raider", mv_z1_slime_burst: "mon_z1_slime", mv_z1_sentinel_toll: "mon_z1_sentinel" };
    out.others = Object.keys(D.MONSTER_MOVES).filter((k) => D.MONSTER_MOVES[k].projectile && !own[k]);
    Object.keys(own).forEach((id) => {
      const m = D.MONSTER_MOVES[id];
      out.data[id] = [m.beats.map((b) => b.swing), m.flight];
      out.sched[id] = [1, 0.9, 0.5].map((tempoMult) => T.buildBeatSchedule(m.beats, { tempoMult, flying: true }).map((b) => b.swing));
      P.fresh();
      const B = P.tough(P.fight([{ speciesId: own[id], tier: "ELITE", level: 3 }]));
      const n = out.count[id] = { EVEN: 0, DART: 0 };
      for (let i = 0; i < 60; i++) { B.phase = "PLAYER_INPUT"; B.parry = null; T.attack(0, id, "sora"); n[B.parry.flight]++; }
      [["EVEN", 0], ["DART", 0.99]].forEach(([f, r]) => {
        P.rng(r); B.phase = "PLAYER_INPUT"; B.parry = null; T.attack(0, id, "sora"); P.rng(null);
        const Q = B.parry, b = Q.beats[0], cfg = D.PARRY_CONFIG, res = { flight: Q.flight, win: [b.strikeAt - b.winStart, b.winEnd - b.strikeAt], cfg: [cfg.windowBeforeMs, cfg.windowAfterMs], p: [] };
        [0.2, 0.6, 0.8].forEach((k) => { T.stepParryTo(b.strikeAt - b.swing + b.swing * k); res.p.push(Math.round(T.flyingObject().p * 100) / 100); });
        const o = T.flyingObject(), dst = T.beatBodyPoint(Q, b);
        res.size = o.size / B.enemies[0].displaySize;
        T.stepParryTo(b.strikeAt - 1);
        const e = T.flyingObject(); res.end = [Math.round(Math.abs(e.x - dst.x)), Math.round(Math.abs(e.y - dst.y))];
        T.stepParryTo(b.strikeAt); res.gone = T.flyingObject() === null;
        T.finishParry(); T.step(900, 5);
        out.path[id + f] = res;
      });
    });
    return out;
  });
  const SW = { mv_z1_slime_spit: [800], mv_z1_raider_smoke: [900], mv_z1_slime_burst: [900], mv_z1_sentinel_toll: [700, 700, 900] };
  check("Data swing dan flight keempat jurus; tidak ada jurus terbang lain", Object.keys(SW).every((k) => J(fly.data[k]) === J([SW[k], ["EVEN", "DART"]])) && !fly.others.length, fly.data);
  check("Tempo x0,9 dan x0,5: ayun ikut pengali tetapi tidak di bawah 650 ms", Object.keys(SW).every((k) => J(fly.sched[k]) === J([1, 0.9, 0.5].map((m) => SW[k].map((s) => Math.max(650, Math.round(s * m)))))), fly.sched);
  check("EVEN dan DART sama-sama keluar dari undian tiap serangan", Object.values(fly.count).every((n) => n.EVEN > 5 && n.DART > 5), fly.count);
  const pt = Object.keys(fly.path).map((k) => fly.path[k]);
  check("EVEN rata; DART 35% jarak pada 60% waktu lalu melesat", pt.every((r) => J(r.p) === J(r.flight === "EVEN" ? [0.2, 0.6, 0.8] : [0.12, 0.35, 0.68])), pt);
  check("Tiba tepat di detik kena (selisih < 12 px 1 ms sebelumnya, lalu hilang)", pt.every((r) => r.gone && r.end[0] < 12 && r.end[1] < 12), pt);
  check("Jendela tangkis tidak berubah", pt.every((r) => J(r.win) === J(r.cfg)), pt);
  check("Gambar spit 1,6 kali benda lain", near(fly.path.mv_z1_slime_spitEVEN.size, fly.path.mv_z1_raider_smokeEVEN.size * 1.6, 1e-9) && near(fly.path.mv_z1_slime_burstEVEN.size, fly.path.mv_z1_slime_spitEVEN.size) && near(fly.path.mv_z1_sentinel_tollEVEN.size, fly.path.mv_z1_raider_smokeEVEN.size), pt.map((r) => r.size));

  // ------------------------------------------------------------------ 3
  console.log("3. Level rekan saat bergabung (D144)");
  const lvl = await ev(() => {
    const P = __p, out = [];
    [[1, 1], [6, 2], [2, 7], [12, 10], [9, 9]].forEach(([soraLv, floor]) => {
      const st = P.fresh([], { soraLv, floor });
      Sistem.recruitCompanion("toma");
      const c = st.roster.toma;
      out.push([soraLv, floor, c.lv, c.statPoints, c.sp]);
    });
    const st = P.fresh(["toma"], { soraLv: 3 });
    st.roster.sora.lv = 20; st.world.floor = 10;
    Sistem.recruitCompanion("toma");
    const code = Sistem.exportCode(), raw = code && (code.code || code);
    Sistem.importCode(raw);
    out.push(Sistem.state.roster.toma.lv);
    return { out, per: 5, tpl: [AeternaData.ROSTER_TEMPLATES.toma.lv || 1, AeternaData.ROSTER_TEMPLATES.toma.sp || 0] };
  });
  const base = lvl.out[0], pl = (lvl.out[3][3] - base[3]) / 9, sl = (lvl.out[3][4] - base[4]) / 9;
  check("Level = Sora - 2, paling rendah lantai - 1 dan 1", J(lvl.out.slice(0, 5).map((r) => r[2])) === "[1,4,6,10,8]", lvl.out);
  check("Poin stat dan SP dari level itu ikut diberikan (sama per level)", pl > 0 && sl === 1 && lvl.out.slice(0, 5).every((r) => r[3] - base[3] === (r[2] - 1) * pl && r[4] - base[4] === r[2] - 1), lvl.out);
  check("Yang sudah direkrut (juga sesudah muat save) tidak berubah", lvl.out[5] === 1, lvl.out[5]);

  // ------------------------------------------------------------------ 4
  console.log("4. Bonus stat (D145)");
  const stat = await ev(() => {
    const D = AeternaData, P = __p, T = P.T, S = Sistem, out = { rules: D.STAT_RULES };
    const set = (id, o) => { Object.assign(S.state.roster[id].stats, o); };
    P.fresh(["shiori", "toma"]);
    const tpl = (id) => D.ROSTER_TEMPLATES[id].stats;
    const der = (id) => { const d = S.getDerivedStats(id); return { crit: d.crit, fp: d.maxFp, b: d.statBonus, ins: d.ins, atk: d.atk, spd: d.spd }; };
    out.gearCrit = AeternaData.GEAR_SUBTYPES.rapier.critBonus; // Shiori memulai dengan rapier
    out.start = { shiori: der("shiori"), sora: der("sora"), stats: { shiori: Object.assign({}, S.state.roster.shiori.stats), agi: S.state.roster.shiori.stats.agi } };
    // Insight companion: 7 -> 9 -> 10 -> 20.
    out.ins = [9, 10, 20].map((v) => { set("shiori", { ins: v }); return [v, der("shiori").crit, der("shiori").b.critDmgPct]; });
    set("shiori", { ins: tpl("shiori").ins });
    const sCrit = der("sora").crit; set("sora", { ins: 25 }); out.soraIns = [sCrit, der("sora").crit, der("sora").b.critDmgPct]; set("sora", { ins: tpl("sora").ins });
    out.res = [[5, 0], [7, 2], [8, 3], [10, 5], [20, 15]].map(([v]) => { set("sora", { res: v }); const d = der("sora"); return [v, d.fp, d.b.ripostePct, d.b.basicFp]; });
    set("sora", { res: 2 }); out.below = der("sora").b; set("sora", { res: 5 });

    // Endurance dalam laga: undian tetap (tanpa crit, variansi tengah).
    const hit = (id, o) => { P.rng(0.5); const r = T.computeDamage(P.ally(id), T.B.enemies[0], Object.assign({ power: 1, noMiss: true, dmgType: "PIERCE" }, o || {})); P.rng(null); return r.dmg; };
    const fight = () => { const B = P.fight([{ speciesId: "mon_z1_wolf", level: 1 }]); B.enemies[0].baseEva = 0; B.allies.forEach((a) => { a.baseAtk = 10000; a.baseCrit = 0; }); return B; };
    fight(); const d0 = hit("toma"), s0 = hit("sora");
    set("toma", { end: tpl("toma").end + 10 }); set("sora", { end: 15 }); fight();
    const t = P.ally("toma"), so = P.ally("sora");
    out.end = { toma: hit("toma") / d0, sora: hit("sora") / s0, assist: hit("toma", { isAssist: true }) / d0 };
    t.hp = Math.ceil(t.maxHp * 0.4); out.end.at40 = hit("toma") / d0;
    t.hp = Math.ceil(t.maxHp * 0.4) - 1; out.end.below = hit("toma") / d0;
    // DoT = persen HP, tidak ikut Endurance.
    const w = T.B.enemies[0]; w.maxHp = w.hp = 100000; w.ailments = []; P.rng(0); T.applyAilment(w, "BLEED", 100, 2); P.rng(null); T.startTurn(w); out.end.dot = 100000 - w.hp;
    out.end.dotWant = Math.round(100000 * D.AILMENTS.BLEED.dotPct);

    // Insight di laga: damage kritikal; assist memakai 50%.
    set("shiori", { ins: tpl("shiori").ins + 5 }); fight();
    P.ally("shiori").baseCrit = 0; const n = hit("shiori"); P.ally("shiori").baseCrit = 100;
    out.crit = { shiori: hit("shiori") / n, assist: hit("shiori", { isAssist: true }) / n };
    P.ally("sora").baseCrit = 0; const sn = hit("sora"); P.ally("sora").baseCrit = 100; out.crit.sora = hit("sora") / sn;

    // Resolve: serangan balik (dikali sesudah ripostePowerPct) dan FP serangan dasar.
    const f = (o) => ({ mode: "SINGLE", cfg: D.PARRY_CONFIG, beats: [], ...o });
    P.fresh(["toma"]); fight(); const r0 = T.computeRipostePower(f(), P.ally("sora")); set("sora", { res: 10 }); fight();
    const u = P.ally("sora"), r1 = T.computeRipostePower(f(), u); u.passives.ripostePct = 20; const r2 = T.computeRipostePower(f(), u); u.passives.ripostePct = 0;
    out.rip = [r1 / r0, r2 / r0];
    const basic = () => { const a = P.ally("sora"); a.stance = "VANGUARD"; a.fp = 0; T.B.phase = "PLAYER_INPUT"; P.rng(0.5); T.basicAttack("sora", 0); P.rng(null); return a.fp; };
    fight(); T.B.enemies[0].hp = T.B.enemies[0].maxHp = 999999; out.fp10 = basic();
    set("sora", { res: 9 }); fight(); T.B.enemies[0].hp = T.B.enemies[0].maxHp = 999999; out.fp9 = basic(); out.fpBase = D.PARRY_CONFIG.fpOnBasicAttack;
    // Tangkisan tidak memberi FP tambahan.
    const parryFp = (res) => { set("sora", { res }); const B = P.tough(fight()); const a = P.ally("sora"); a.stance = "VANGUARD"; a.fp = 0; a.maxFp = 99; P.attack("mv_z1_wolf_bite" in D.MONSTER_MOVES ? "mv_z1_wolf_bite" : D.MONSTER_SPECIES.mon_z1_wolf.moves[0], "sora", "ALL"); return a.fp; };
    out.parryFp = [parryFp(5), parryFp(20)];
    return out;
  });
  const sh = stat.start.stats.shiori;
  check("Tokoh baru tanpa poin: tidak ada bonus; CRIT companion = 5 + AGI x 0,5 + Insight awal x 0,7", stat.start.shiori.b.critDmgPct === 50 && stat.start.shiori.b.hpDmgPct === 0 && near(stat.start.shiori.crit, 5 + sh.agi * 0.5 + 7 * 0.7 + stat.gearCrit, 0.051), stat.start);
  check("Insight companion: +4% damage kritikal per poin; CRIT hanya +5 tiap kelipatan 10", J(stat.ins.map((r) => [r[0], r[2]])) === "[[9,58],[10,62],[20,102]]" && near(stat.ins[0][1], stat.start.shiori.crit) && near(stat.ins[1][1] - stat.ins[0][1], 5) && near(stat.ins[2][1] - stat.ins[1][1], 5), stat.ins);
  check("Insight Sora: tanpa bonus damage dan CRIT", stat.soraIns[0] === stat.soraIns[1] && stat.soraIns[2] === 50, stat.soraIns);
  check("Resolve: FP maks +1 tiap 3 poin, balik +3% per poin, +1 FP dasar per kelipatan 10", J(stat.res) === "[[5,8,0,0],[7,8,6,0],[8,9,9,0],[10,9,15,1],[20,13,45,2]]", stat.res);
  check("Stat di bawah stat awal: poin tambahan 0", stat.below.ripostePct === 0 && stat.below.maxFp === 0, stat.below);
  check("Endurance +10: damage x1,10 untuk Sora dan companion pada HP penuh dan tepat 40%", near(stat.end.toma, 1.1, 0.002) && near(stat.end.sora, 1.1, 0.002) && near(stat.end.at40, 1.1, 0.002), stat.end);
  check("Endurance: di bawah 40% HP, assist, dan BLEED tanpa bonus", near(stat.end.below, 1, 0.002) && near(stat.end.assist, 1, 0.002) && stat.end.dot === stat.end.dotWant, stat.end);
  check("Laga: kritikal companion Insight +5 = x1,70, Sora x1,50, assist x1,50", near(stat.crit.shiori, 1.7, 0.002) && near(stat.crit.sora, 1.5, 0.002) && near(stat.crit.assist, 1.5, 0.002), stat.crit);
  check("Laga: serangan balik Resolve +5 = x1,15, dikalikan sesudah ripostePowerPct 20% (x1,38)", near(stat.rip[0], 1.15) && near(stat.rip[1], 1.2 * 1.15), stat.rip);
  check("Laga: serangan dasar yang kena +1 FP pada Resolve 10, tidak pada 9; tangkisan tidak", stat.fp9 === stat.fpBase && stat.fp10 === stat.fpBase + 1 && stat.parryFp[0] === stat.parryFp[1] && stat.parryFp[0] > 0, stat);
  check("Semua angka dari AeternaData.STAT_RULES (mengubah data mengubah hasil)", await ev(() => {
    __p.fresh(); const R = AeternaData.STAT_RULES, old = R.resolve.ripostePctPerPoint; Sistem.state.roster.sora.stats.res = 7;
    R.resolve.ripostePctPerPoint = 11; const v = Sistem.getDerivedStats("sora").statBonus.ripostePct; R.resolve.ripostePctPerPoint = old; return v === 22;
  }));

  // ------------------------------------------------------------------ 5
  console.log("5. Insight di Labirin dan teka-teki (D146)");
  const ins = await ev(async () => {
    const P = __p, S = Sistem, out = {}, st = P.fresh(["shiori", "toma"]);
    st.roster.sora.stats.ins = 5; st.roster.shiori.stats.ins = 14; st.roster.toma.stats.ins = 9; st.roster.nata.stats.ins = 30;
    out.max = S.getPartyInsight();
    const ref = { mapId: "uji", objectId: "obj_uji", insightReq: 12 };
    out.reveal = ["LABYRINTH", "FLOOR", "DUNGEON_L5", "MINI_DUNGEON"].map((l) => { st.world.locationType = l; return S.canReveal(ref); });
    st.roster.sora.stats.ins = 12; st.world.locationType = "FLOOR"; out.soraOwn = S.canReveal(ref); st.roster.sora.stats.ins = 5;
    // Adegan di dalam dungeon: party adegan tidak dihitung.
    st.world.locationType = "LABYRINTH"; S.setActiveParty(["sora", "toma"], "SCENE"); out.scene = S.getPartyInsight(); S.endSceneParty(); out.after = S.getPartyInsight();
    st.roster.shiori.hp = 0; out.ko = S.getPartyInsight(); st.roster.shiori.hp = 50; st.roster.shiori.alive = false; out.dead = S.getPartyInsight(); st.roster.shiori.alive = true;
    // Naskah asli.
    const arc = AeternaStory.arc2, find = (o) => { let r = null; (function w(x) { if (!x || typeof x !== "object" || r) return; if (x.type === "puzzle") r = x; else Object.keys(x).forEach((k) => w(x[k])); })(o); return r; };
    const cmd = find(arc && (arc.z1_f10_seal_puzzle || (arc.scenes && arc.scenes.z1_f10_seal_puzzle)) || AeternaStory);
    out.cmd = cmd && { hintMin: cmd.hintMin, answers: cmd.answers.length };
    out.src = await (await fetch("js/cerita_engine.js")).text().then((t) => /hintMin \|\|/.test(t));
    return out;
  });
  check("getPartyInsight = tertinggi di party aktif yang hidup (bukan seluruh roster)", ins.max === 14 && ins.ko === 9 && ins.dead === 9, ins);
  check("Selama adegan di dalam dungeon tetap party dungeonnya", ins.scene === 14 && ins.after === 14, ins);
  check("canReveal: Insight party hanya di LABYRINTH; di tempat lain Insight Sora", J(ins.reveal) === "[true,false,false,false]" && ins.soraOwn === true, ins);
  check("z1_f10_seal_puzzle hintMin 14; bawaan 6 di cerita_engine.js sudah tidak ada", ins.cmd && ins.cmd.hintMin === 14 && ins.src === false, ins);
  const puz = await ev(async () => {
    const P = __p, S = Sistem, out = {};
    const show = async (hintMin, high) => {
      const st = P.fresh(["shiori"]); st.roster.shiori.stats.ins = high;
      const cmd = { type: "puzzle", prompt: "Uji", answers: [{ label: "Salah", correct: false }, { label: "Benar", correct: true }] };
      if (hintMin) cmd.hintMin = hintMin;
      AeternaStory.__uji = { teka: [cmd] };
      Cerita.play("__uji", "teka", () => {});
      const box = () => [...document.querySelectorAll("#story-choices .choice-btn")];
      for (let i = 0; i < 100 && box().length < 2; i++) await new Promise((r) => setTimeout(r, 50));
      const r = box().map((b) => b.textContent.trim());
      Cerita.stop();
      return r;
    };
    out.on = await show(14, 14); out.off = await show(14, 13); out.none = await show(0, 40);
    return out;
  });
  check("Teka-teki: jawaban benar ditandai pada Insight party 14, tidak pada 13, tidak pernah tanpa hintMin", J(puz) === J({ on: ["Salah", "Benar ★"], off: ["Salah", "Benar"], none: ["Salah", "Benar"] }), puz);

  // ------------------------------------------------------------------ 6
  console.log("6. Tangkisan Balas (D148)");
  const tb = await ev(() => {
    const D = AeternaData, P = __p, T = P.T, S = Sistem, out = { cd: D.SKILLS.sora_parry_skill.cd };
    const go = (lv, foe, party) => {
      P.fresh(party || ["toma"]);
      S.state.roster.sora.skills.sora_parry_skill = lv || 1; S.state.roster.sora.stats.res = 5;
      const B = P.tough(P.fight(foe || [{ speciesId: "mon_z1_wolf", level: 3 }]));
      B.allies.forEach((a) => { a.fp = 5; a.maxFp = 99; a.baseCrit = 0; });
      B.activeUnit = P.ally("sora"); B.phase = "PLAYER_INPUT";
      T.skillGraded("sora", "sora_parry_skill", 0, "GOOD");
      return B;
    };
    const wolf = D.MONSTER_SPECIES.mon_z1_wolf.moves.find((m) => (D.MONSTER_MOVES[m].target || "SINGLE") === "SINGLE");
    const see = (Q, hp0, e) => ({ riposte: !!Q.riposte, who: Q.riposte && Q.riposte.actorId, power: Q.skillCounter && Q.skillCounter.power, count: (Q.riposte ? 1 : 0) + (Q.skillCounter ? 1 : 0), sum: hp0 - e.hp === (Q.riposte ? Q.riposte.dealt : 0) + (Q.skillCounter ? Q.skillCounter.dealt : 0) });
    let B = go(1), e = B.enemies[0], s = P.ally("sora");
    out.want = S.getSkillPower("sora_parry_skill", 1).power;
    out.win = T.getParryWindowBonus(s);
    const brk = e.breakGauge;
    let hp = e.hp; out.ok = see(P.attack(wolf, "sora", "ALL"), hp, e); out.break1 = [brk, e.breakGauge];
    out.still = !!s.counter && T.getParryWindowBonus(s) === out.win;
    hp = e.hp; out.again = see(P.attack(wolf, "sora", "ALL"), hp, e);
    hp = e.hp; const miss = P.attack(wolf, "sora", []); out.miss = see(miss, hp, e); out.missStill = !!s.counter;
    hp = e.hp; out.other = see(P.attack(wolf, "toma", "ALL"), hp, e);
    out.actor = [out.ok.who, out.other.who];
    T.startTurn(s); out.end = [s.counter, T.getParryWindowBonus(s)];
    hp = e.hp; out.after = see(P.attack(wolf, "sora", "ALL"), hp, e);
    // Ketukan ganda: satu gagal = tanpa balasan apa pun.
    B = go(1, [{ speciesId: "mon_z1_sentinel", tier: "ELITE", level: 3 }]); e = B.enemies[0]; hp = e.hp; out.half = see(P.attack("mv_z1_sentinel_toll", "sora", [0, 2]), hp, e); out.halfStill = !!P.ally("sora").counter;
    // AOE: Sora pelaku serangan balik; Sora tumbang = pelaku lain tanpa balasan skill.
    B = go(1, [{ speciesId: "mon_z1_raider", level: 3 }]); e = B.enemies[0]; hp = e.hp; out.aoe = see(P.attack("mv_z1_raider_smoke", "sora", "ALL"), hp, e);
    // Resolve dan ripostePowerPct tidak ikut ke balasan skill.
    B = go(1); P.ally("sora").passives.resRipostePct = 300; P.ally("sora").passives.ripostePct = 100; out.pure = P.attack(wolf, "sora", "ALL").skillCounter.power;
    // Tahap Lv 5: Break dan FP saat skill dipakai.
    P.fresh(["toma"]); S.state.roster.sora.skills.sora_parry_skill = 5;
    B = P.tough(P.fight([{ speciesId: "mon_z1_wolf", tier: "ELITE", level: 3 }])); B.activeUnit = s = P.ally("sora"); s.fp = 3; s.maxFp = 99; e = B.enemies[0]; const g0 = e.breakGauge; T.skillGraded("sora", "sora_parry_skill", 0, "GOOD");
    out.lv5 = { brk: g0 - e.breakGauge, fp: s.fp - 3, power: s.counter.power, want: S.getSkillPower("sora_parry_skill", 5).power };
    return out;
  });
  check("Jeda 2 giliran", tb.cd === 2, tb.cd);
  check("Semua ketukan sukses: serangan balik biasa ditambah satu balasan berkekuatan getSkillPower", tb.ok.count === 2 && tb.ok.who === "sora" && tb.ok.power === tb.want && tb.ok.sum, tb);
  check("Aktif untuk setiap serangan sampai giliran Sora berikutnya, dengan +60 ms", tb.win === 60 && tb.still && tb.again.count === 2 && tb.end[0] === null && tb.end[1] === 0 && tb.after.count === 1, tb);
  check("Gagal menangkis: tanpa balasan apa pun, kuda-kuda tetap aktif", tb.miss.count === 0 && tb.miss.sum && tb.missStill && tb.half.count === 0 && tb.half.sum && tb.halfStill, tb);
  check("Serangan ke rekan: hanya serangan balik rekan", tb.other.who === "toma" && tb.other.count === 1, tb.other);
  check("AOE dengan Sora sebagai pelaku: balasan ikut keluar", tb.aoe.who === "sora" && tb.aoe.count === 2, tb.aoe);
  check("Balasan tidak mengurangi Break dan tidak ikut ripostePowerPct/Resolve", tb.break1[0] === tb.break1[1] && tb.pure === tb.want, tb);
  check("Tahap Lv 5: -1 Break dan +1 FP saat dipakai, kekuatan 1,85", tb.lv5.brk >= 1 && tb.lv5.fp === 1 && tb.lv5.power === tb.lv5.want && near(tb.lv5.power, 1.85), tb.lv5);

  // ------------------------------------------------------------------ 7
  console.log("7. Ekonomi (D149)");
  const eko = await ev(async () => {
    const D = AeternaData, P = __p, T = P.T, S = Sistem, out = {};
    const W = (tier) => ({ speciesId: "mon_z1_wolf", level: 9, tier: tier || "MOB" });
    const wait = (f) => new Promise((ok) => { let n = 0; const t = setInterval(() => { if (f() || n++ > 200) { clearInterval(t); ok(); } }, 20); });
    const fight = async (enemies, extra, r) => {
      P.fight(enemies, extra); P.rng(r === undefined ? 0.999 : r); P.win(); P.rng(null);
      const close = () => { const b = document.querySelector("#battle-result button, #battle-actions button"); if (b) b.click(); };
      T.manual(false); await wait(() => { if (!P.res) close(); return P.res; });
      return P.res;
    };
    P.fresh(["toma"]);
    out.coins = [];
    for (const [e, x] of [[[W()], {}], [[W(), W(), W()], {}], [[W("ELITE"), W(), W()], {}], [[W("MINI_BOSS"), W("ELITE")], {}], [[{ bossId: "eboss_l5", level: 5 }], {}], [[Object.assign(W("ELITE"), { level: 11 })], {}]]) out.coins.push((await fight(e, x)).coinsTotal);
    P.fresh(); out.duel = (await fight([{ duelistId: "duel_masaru", level: 8 }], { duel: {} })).coinsTotal;
    P.fresh(["toma"]);
    const drops = async (tier, r, lv) => (await fight([Object.assign(W(tier), { level: lv || 9 })], {}, r)).drops.filter((d) => d.type === "unappraised");
    out.relicPct = Object.keys(D.ENEMY_CLASS_MULTS).map((k) => [k, D.ENEMY_CLASS_MULTS[k].relicDropPct]);
    out.elite = [(await drops("ELITE", 0.34)).length, (await drops("ELITE", 0.36)).length, (await drops("MOB", 0)).length];
    out.mini = await drops("MINI_BOSS", 0.99); out.lv11 = (await drops("ELITE", 0.1, 11))[0];
    // Efek gear Koin Drop sesudahnya; tas penuh: relik mini bos masuk, relik elite tertinggal.
    const st = P.fresh(["toma"]); st.world.coins = 0;
    st.roster.sora.equip.acc = { uid: "u1", baseId: "acc", name: "Uji", slot: "acc", subtype: "acc", zone: 1, grade: "RARE", reinforce: 0, uniqueEffect: Object.keys(D.UNIQUE_EFFECTS || {}).find((k) => D.UNIQUE_EFFECTS[k].mod && D.UNIQUE_EFFECTS[k].mod.coinDropPct) || "ue_acc_coin" };
    out.mult = S.getDerivedStats("sora").coinDropMult; S.applyBattleResult({ outcome: "WIN", coinsTotal: 65, expTotal: 0, drops: [] }); out.gear = st.world.coins;
    const full = () => { const s = P.fresh(); while (D.BAG_LIMITS.gearSlots > s.inventory.gearBag.length) s.inventory.gearBag.push(S.createGearItem({ slot: "armor", subtype: "armor", zone: 1, grade: "COMMON" })); return s; };
    const put = (always) => { const s = full(); const r = S.applyBattleResult({ outcome: "WIN", coinsTotal: 0, expTotal: 0, drops: [{ type: "unappraised", zone: 1, minGrade: "UNCOMMON", name: "Relik Belum Dinilai", always }] }); return [s.inventory.unappraised.map((u) => [u.name, u.zone, u.minGrade]), r.leftBehind.length]; };
    out.full = [put(true), put(false)];
    // Penilaian.
    const s = P.fresh(); s.world.coins = 1e6; const n = { UNCOMMON: 0, RARE: 0 }, bad = [];
    const types = S.getUsableWeaponTypes();
    for (let i = 0; i < 400; i++) {
      s.inventory.gearBag.length = 0; const c0 = s.world.coins, r = S.appraiseItem(S.addUnappraised(1, "UNCOMMON").uid), g = r.item;
      n[g.grade]++; const fx = [].concat(g.uniqueEffect || []).length;
      if (r.spent !== 60 || c0 - s.world.coins !== 60 || g.zone !== 1 || (g.slot === "weapon" && !types.includes(g.subtype)) || fx !== (g.grade === "RARE" ? 1 : 0)) bad.push(g);
    }
    out.nilai = { n, bad: bad.slice(0, 2), z3: (S.addUnappraised(3, "UNCOMMON"), S.getPriceQuote("APPRAISE", s.inventory.unappraised[s.inventory.unappraised.length - 1].uid).price) };
    return out;
  });
  check("Koin per laga: 30 / 30 (3 biasa) / 65 (ada elite) / 130 (ada mini bos) / 240 Extra Boss / 65 (elite Lv 11 di Zona 1)", J(eko.coins) === "[30,30,65,130,240,65]", eko.coins);
  check("Duel tanpa koin; Koin Drop gear dikalikan sesudahnya", eko.duel === 0 && eko.mult > 1 && eko.gear === Math.round(65 * eko.mult), eko);
  check("relicDropPct: ELITE 35, MINI_BOSS 100, lainnya 0", J(eko.relicPct) === J([["MOB", 0], ["ELITE", 35], ["MINI_BOSS", 100], ["EXTRA_BOSS", 0], ["LABYRINTH_BOSS", 0]]), eko.relicPct);
  check("Relik: elite 35%, mini bos selalu, biasa tidak; Uncommon, zona laga, nama resmi", J(eko.elite) === "[1,0,0]" && eko.mini.length === 1 && eko.mini[0].minGrade === "UNCOMMON" && eko.mini[0].name === "Relik Samar Lembah Batu" && eko.mini[0].zone === 1 && eko.lv11.zone === 1, eko);
  check("Tas penuh: relik mini bos tetap masuk, relik elite tertinggal", J(eko.full) === J([[[["Relik Belum Dinilai", 1, "UNCOMMON"]], 0], [[], 1]]), eko.full);
  check("Penilaian 60 x zona: Uncommon, sekitar 20% Rare dengan 1 efek, senjata hanya jenis yang bisa dipakai", !eko.nilai.bad.length && eko.nilai.n.RARE > 45 && eko.nilai.n.RARE < 120 && eko.nilai.z3 === 180, eko.nilai);

  const lebur = await ev(() => {
    const P = __p, S = Sistem, out = {}, st = P.fresh(["toma"]), M = st.inventory.materials;
    const gear = (grade, o) => { const g = Object.assign(S.createGearItem({ slot: "weapon", subtype: "sword", zone: 1, grade }), o); st.inventory.gearBag.push(g); return g.uid; };
    st.world.locationType = "TOWN"; st.world.coins = 1000; M.mat_z1_u = 30; M.mat_z1_e = 0; M.mat_z1_l = 2; M.mat_z2_u = 8; M.mat_z2_e = 0;
    const before = JSON.stringify(st), q = S.getMeltQuote("mat_z1_u"), q3 = S.getMeltQuote({ zone: 1, times: 3 }), q2 = S.getMeltQuote({ zone: 2 });
    S.getMeltQuote({ zone: 1, times: 9 }); S.getMeltQuote("mat_z1_l"); S.getMeltQuote("wpn_z1_c_sword");
    out.pure = JSON.stringify(st) === before;
    out.q = [q.ok, q.coins, q.takes, q.gives, q.maxTimes]; out.q3 = [q3.ok, q3.coins, q3.takes[0].qty, q3.gives[0].qty]; out.q2 = [q2.ok, q2.coins, q2.gives[0].id];
    out.melt = S.meltMaterial(1, 3); out.left = [M.mat_z1_u, M.mat_z1_e, st.world.coins];
    out.few = [S.meltMaterial(1).ok, S.meltMaterial(1, 0).ok, S.meltMaterial(1, 1.5).ok, S.meltMaterial(1, -1).ok, S.meltMaterial(99).ok, S.getMeltQuote("mat_z1_l").ok, S.getMeltQuote("mat_z1_e").ok];
    st.world.coins = 499; out.poor = S.meltMaterial(2); st.world.coins = 500; out.z2 = [S.meltMaterial(2).ok, M.mat_z2_e, st.world.coins];
    // Gear.
    const g = {}; ["COMMON", "UNCOMMON", "RARE", "EPIC"].forEach((k) => { g[k] = gear(k, k === "RARE" ? { reinforce: 2 } : k === "UNCOMMON" ? { zone: 2 } : {}); });
    const mat = () => [M.mat_z1_u, M.mat_z1_e, M.mat_z2_u, M.mat_z2_e, st.world.coins], diff = (f) => { const a = mat(), r = f(), b = mat(); return [r.ok, b.map((v, i) => v - a[i]), st.inventory.gearBag.length]; };
    out.gear = ["COMMON", "UNCOMMON", "RARE", "EPIC"].map((k) => diff(() => S.meltGear(g[k])));
    const jimat = Object.assign({ uid: "u_gema" }, JSON.parse(JSON.stringify(AeternaData.NAMED_GEAR.acc_z1_r_gema))); st.inventory.gearBag.push(jimat); out.named = [S.meltGear("u_gema"), st.inventory.gearBag.includes(jimat)];
    const worn = gear("RARE"); S.equipGear("sora", worn); out.worn = [S.meltGear(worn), S.getDerivedStats("sora").atk > 0, st.roster.sora.equip.weapon && st.roster.sora.equip.weapon.uid === worn, S.meltGear("wpn_z1_c_sword").ok, S.meltGear("tidak_ada").ok];
    st.world.locationType = "VILLAGE"; const c = gear("COMMON"); M.mat_z1_u = 50; st.world.coins = 999; out.desa = [S.meltGear(c).ok, S.meltMaterial(1).ok, S.getMeltQuote({ zone: 1 }).coins, S.getMeltQuote(c).gives.length];
    return out;
  });
  check("Lebur material: 8 U + 250 x zona (PERBAIKAN-1B) -> 1 E, beberapa kali sekaligus", J(lebur.q) === J([true, 250, [{ id: "mat_z1_u", qty: 8, have: 30 }], [{ id: "mat_z1_e", qty: 1 }], 3]) && J(lebur.q3) === "[true,750,24,3]" && J(lebur.q2) === J([true, 500, "mat_z2_e"]) && lebur.melt.ok && J(lebur.left) === "[6,3,250]", lebur);
  check("getMeltQuote hanya membaca", lebur.pure);
  check("Ditolak: material kurang, jumlah/zona tidak sah, material L dan E, koin kurang", lebur.few.every((x) => x === false) && !lebur.poor.ok && J(lebur.z2) === "[true,1,0]", lebur);
  check("Lebur gear: Common 1 U, Uncommon 2 U, Rare 1 U + 1 E zona gearnya, gratis; Epic ditolak", J(lebur.gear) === J([[true, [1, 0, 0, 0, 0], 3], [true, [0, 0, 2, 0, 0], 2], [true, [1, 1, 0, 0, 0], 1], [false, [0, 0, 0, 0, 0], 1]]), lebur.gear);
  check("Gear bernama dan gear terpasang tidak bisa dilebur", !lebur.named[0].ok && lebur.named[1] && !lebur.worn[0].ok && /terpasang/.test(lebur.worn[0].message) && lebur.worn[2] && !lebur.worn[3] && !lebur.worn[4], [lebur.named, lebur.worn]);
  check("Di desa: ditolak, rinciannya tetap terbaca", J(lebur.desa) === "[false,false,250,1]", lebur.desa);

  const tempa = await ev(() => {
    const P = __p, S = Sistem, out = {}, need = AeternaData.GEAR_GRADES.EPIC.materials;
    const go = (z, m) => {
      const st = P.fresh(); st.world.locationType = "TOWN"; st.world.zone = z; st.flags.AKANE_ACTIVE = true; st.world.coins = 1e6; st.inventory.gearBag.length = 0;
      Object.assign(st.inventory.materials, { mat_z1_u: 0, mat_z1_e: 0, mat_z1_l: 0, mat_z2_u: need.U, mat_z2_e: need.E, mat_z2_l: 0, mat_z3_u: need.U, mat_z3_e: need.E, mat_z3_l: 0, mat_z4_u: need.U, mat_z4_e: need.E, mat_z4_l: 0 }, m);
      const chk = S.canForgeGear("EPIC", z, true), r = S.forgeGear({ grade: "EPIC", slot: "armor", subtype: "armor", zone: z }), M = st.inventory.materials;
      return [r.ok, M.mat_z1_l, M.mat_z2_l, M.mat_z3_l, chk.ok ? chk.uses.map((u) => u.id + ":" + u.qty).join() : chk.reason];
    };
    out.l1 = go(2, { mat_z1_l: 1 }); out.both = go(2, { mat_z1_l: 1, mat_z2_l: 1 }); out.l2 = go(2, { mat_z2_l: 1 }); out.none = go(2, {});
    out.far = go(3, { mat_z1_l: need.L }); out.tooFar = go(4, { mat_z1_l: 5 }); out.next = go(3, { mat_z2_l: 1 }); out.up = go(2, { mat_z3_l: 5 });
    out.uLow = go(2, { mat_z1_u: 99, mat_z1_e: 99, mat_z2_u: 0, mat_z2_e: 0, mat_z1_l: 1 })[0];
    out.desc = AeternaData.CODEX.materials.mat_z1_l; out.need = need;
    return out;
  });
  check("Material L Zona 1 sah untuk Epic Zona 2 dan Zona 3, dan dipakai lebih dulu daripada L Zona 2", tempa.l1[0] && tempa.l1[1] === 0 && tempa.both[0] && tempa.both[1] === 0 && tempa.both[2] === 1 && tempa.l2[0] && tempa.next[0] && tempa.far[0] && tempa.far[1] === 0, tempa);
  check("L tiga zona di bawah atau dari zona di atas ditolak; U dan E tetap dari zona gearnya", !tempa.none[0] && !tempa.tooFar[0] && !tempa.up[0] && tempa.uLow === false, tempa);
  check("Keterangan mat_z1_l sesuai aturan KB-10", tempa.desc === "Material langka dari Zona 1. Simpan untuk tempaan istimewa di zona yang lebih tinggi.", tempa.desc);

  const err = await pool.errors();
  check("tanpa galat di konsol", !err.length, err.slice(0, 3));
  await pool.close();
  console.log("\n" + (total - gagal) + "/" + total + " lulus");
  process.exit(gagal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
