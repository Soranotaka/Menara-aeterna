/* Uji Aturan Tempur (P0 10.15, 10.16, 10.17): Bertahan, kuda-kuda Sora, efek status dan obat, tiga efek gear.
 * Kode asli lewat Tempur._test. Tiap aturan juga diuji dengan data yang diubah: hasil harus ikut berubah.
 * Jalankan dari akar repo:  node tests/aturan_uji.js
 */
"use strict";
const U = require("./pe10a_ukur.js");

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + JSON.stringify(info)));
}
const J = JSON.stringify;
const eq = (name, got, want) => check(name, J(got) === J(want), { got, want });

function helpers() {
  const T = Tempur._test, D = AeternaData, st = () => Sistem.state;
  const asli = crypto.getRandomValues;
  const H = window.__a = { T, D };
  // r = nilai tetap 0..1 untuk undian mesin; null = acak asli.
  H.rng = (r) => { crypto.getRandomValues = r === null ? asli : (b) => { b[0] = Math.floor(r * 4294967295); return b; }; };
  H.count = (r) => { const c = { n: 0 }; crypto.getRandomValues = (b) => { c.n++; b[0] = Math.floor(r * 4294967295); return b; }; return c; };
  H.WOLF = { speciesId: "mon_z1_wolf", level: 5 };
  H.gear = (id, slot, ue) => { st().roster[id].equip[slot] = ue ? { uid: "t_" + slot, baseId: "t_" + slot, name: "Uji", slot, subtype: slot === "offhand" ? "shield" : slot === "weapon" ? "sword" : "armor", zone: 1, grade: "COMMON", reinforce: 0, uniqueEffect: ue } : null; };
  H.start = (enemies, party, extra) => {
    H.rng(0.5);
    st().world.activeParty = party || ["sora"];
    Tempur.start(Object.assign({ devTest: true, canFlee: true, zone: 1, floor: 5, enemies: enemies || [H.WOLF] }, extra || {}), () => {});
    T.manual(true);
    const B = T.B;
    B.allies.forEach((a) => { a.baseEva = 0; a.baseCrit = -100; a.baseRes = 0; a.maxHp = 1000; a.hp = 1000; a.fp = 2; a.stance = "BALANCED"; });
    B.enemies.forEach((e) => { e.baseEva = 0; e.baseCrit = -100; e.baseRes = 0; e.maxHp = 100000; e.hp = 100000; e.phaseGates = []; });
    return B;
  };
  H.a = (id) => T.B.allies.find((x) => x.id === (id || "sora"));
  // Data diubah selama fn berjalan, lalu dikembalikan.
  H.patch = (obj, vals, fn) => { const old = {}; for (const k in vals) { old[k] = obj[k]; obj[k] = vals[k]; } try { return fn(); } finally { Object.assign(obj, old); } };
  H.hit = (from, to, o) => T.computeDamage(from, to, Object.assign({ power: 50, noMiss: true }, o || {})).dmg;
  H.ratio = (x, y) => Math.round(x / y * 100) / 100;
  H.press = (re) => { const b = [...document.querySelectorAll("#battle-actions button")].find((x) => re.test(x.textContent)); if (b) b.click(); return b ? b.textContent : null; };
  H.log = () => document.getElementById("battle-log").textContent;
  H.types = (u) => u.ailments.map((x) => x.type);
}

(async () => {
  const pool = await U.openPool(1), ev = (fn, a) => pool.run(fn, a === undefined ? null : a);
  await ev(helpers);

  console.log("1. Bertahan (GUARD_CONFIG)");
  const g = await ev(() => {
    const H = __a, { T, D } = H, out = { data: D.GUARD_CONFIG };
    const one = () => {
      const B = H.start(), s = H.a(), e = B.enemies[0], r = {};
      const d0 = H.hit(e, s), w0 = T.getParryWindowBonus(s);
      B.activeUnit = s; B.phase = "PLAYER_INPUT"; B.submenu = "ROOT"; T.renderActions();
      B.floats && (B.floats.length = 0);
      r.btn = H.press(/^Bertahan/); r.fp = s.fp - 2; r.log = H.log(); r.mult = H.ratio(H.hit(e, s), d0); r.win = T.getParryWindowBonus(s) - w0;
      T.startTurn(s); r.after = [H.ratio(H.hit(e, s), d0), T.getParryWindowBonus(s) - w0];
      Tempur.stop(); return r;
    };
    out.asli = one();
    out.ubah = H.patch(D.GUARD_CONFIG, { dmgTakenMult: 0.3, windowMs: 70, fp: 2 }, one);
    return out;
  });
  eq("Data GUARD_CONFIG", g.data, { dmgTakenMult: 0.6, windowMs: 25, fp: 1 });
  check("Damage masuk x0,60, jendela +25 ms, +1 FP", g.asli.mult === 0.6 && g.asli.win === 25 && g.asli.fp === 1, g.asli);
  check("Tombol dan log menulis +1 FP", /\+1 FP/.test(g.asli.btn) && /\+1 FP/.test(g.asli.log), g.asli);
  eq("Berakhir di giliran berikutnya", g.asli.after, [1, 0]);
  check("Data diubah: damage, jendela, FP, tombol, log ikut", g.ubah.mult === 0.3 && g.ubah.win === 70 && g.ubah.fp === 2 && /\+2 FP/.test(g.ubah.btn) && /\+2 FP/.test(g.ubah.log), g.ubah);

  console.log("2. Kuda-kuda Sora (STANCES)");
  const k = await ev(() => {
    const H = __a, { T, D } = H, out = { tab: {}, desc: {}, m: {} };
    ["BALANCED", "ASSAULT", "VANGUARD"].forEach((s) => { out.tab[s] = [1, 2, 3].map((t) => { const x = D.STANCES[s].tiers[t]; return [x.dmgMult, x.dmgTakenMult]; }); out.desc[s] = [1, 2, 3].map((t) => D.STANCES[s].tiers[t].desc); });
    const B = H.start([H.WOLF], ["sora", "toma"]), s = H.a(), e = B.enemies[0], t = H.a("toma");
    s.passives.ignoreDef = 0; e.baseDef = 1; // DEF 1: ignoreDefPct Assault II tidak menggeser perbandingan
    const set = (st, tier) => { s.stance = st; s.stanceTier = tier; };
    set("BALANCED", 1);
    const o0 = H.hit(s, e), i0 = H.hit(e, s), a0 = H.hit(s, e, { isAssist: true });
    ["BALANCED", "ASSAULT", "VANGUARD"].forEach((st) => { out.m[st] = [1, 2, 3].map((n) => { set(st, n); return [H.ratio(H.hit(s, e), o0), H.ratio(H.hit(e, s), i0)]; }); });
    set("ASSAULT", 1);
    out.stat = [T.getEffectiveStat(s, "ATK") === s.baseAtk]; out.assist = H.ratio(H.hit(s, e, { isAssist: true }), a0);
    set("VANGUARD", 1); out.stat.push(T.getEffectiveStat(s, "DEF") === s.baseDef);
    t.stance = "ASSAULT"; const t1 = H.hit(t, e); t.stance = "BALANCED"; out.toma = t1 === H.hit(t, e);
    out.ubah = H.patch(D.STANCES.VANGUARD.tiers["1"], { dmgMult: 2, dmgTakenMult: 0.5 }, () => [H.ratio(H.hit(s, e), o0), H.ratio(H.hit(e, s), i0)]);
    // Efek status tidak memakai dmgTakenMult.
    s.ailments = [{ type: "BLEED", turns: 3 }]; set("ASSAULT", 1); let hp = s.hp; T.startTurn(s); out.dot = hp - s.hp;
    // Tempest: angka lama.
    s.leftHand = "DUAL"; s.ailments = [];
    out.tempest = [1, 2, 3].map((n) => { set("TEMPEST", n); return [0, 1, 2, 3].map((c) => { s.chain = c; return H.ratio(T.getEffectiveStat(s, "ATK"), s.baseAtk); }).concat(H.ratio(H.hit(e, s, { parryResult: "FAIL" }), i0), H.ratio(H.hit(e, s), i0)); });
    Tempur.stop();
    // Jalur nyata: serangan dasar, skill, serangan balik, ketukan gagal.
    const real = (st) => {
      const r = {}; let B = H.start(); let s = H.a(), e = B.enemies[0]; s.stance = st; s.skills = { sora_heavy: 1 }; e.baseAtk = 400;
      let hp = e.hp; T.basicAttack("sora", 0); r.dasar = hp - e.hp; hp = e.hp; T.skillGraded("sora", "sora_heavy", 0, "MISS"); r.skill = hp - e.hp;
      const mv = { id: "uji", name: "uji", power: 1, target: "SINGLE", dmgType: "SLASH", beats: [{ tempo: "NORMAL" }] };
      hp = s.hp; T.attack(0, mv, "sora"); T.finishParry(); r.masuk = hp - s.hp;
      hp = e.hp; const P = T.attack(0, mv, "sora"); T.stepParryTo(P.beats[0].strikeAt - 30); T.input(); T.finishParry(); r.balik = hp - e.hp;
      Tempur.stop(); return r;
    };
    const b = real("BALANCED"); out.real = {};
    ["ASSAULT", "VANGUARD"].forEach((st) => { const r = real(st); out.real[st] = Object.keys(b).map((x) => H.ratio(r[x], b[x])); });
    out.raw = b;
    // Ganti kuda-kuda bebas giliran.
    const B2 = H.start(); const s2 = H.a(); B2.activeUnit = s2; B2.phase = "PLAYER_INPUT"; B2.submenu = "ROOT"; T.renderActions(); H.press(/^Kuda-kuda/); H.press(/^Menyerang \(Assault\)/);
    out.bebas = [s2.stance, B2.phase, B2.activeUnit === s2]; Tempur.stop();
    return out;
  });
  eq("Data tingkat I/II/III", k.tab, { BALANCED: [[1, 1], [1, 1], [1.05, 1]], ASSAULT: [[1.3, 1.35], [1.35, 1.35], [1.4, 1.35]], VANGUARD: [[0.85, 0.75], [0.87, 0.72], [0.9, 0.68]] });
  eq("desc tingkat I", [k.desc.BALANCED[0], k.desc.ASSAULT[0], k.desc.VANGUARD[0]], ["Serang dan bertahan seimbang. Cocok jika sebagian besar serangan bisa kamu tangkis.",
    "Damage keluar +30%, damage masuk +35%. Untuk yang jago menangkis.", "Damage masuk -25%, damage keluar -15%. Untuk yang masih sering gagal menangkis."]);
  check("desc tingkat II/III memuat angka barunya", ["ASSAULT", "VANGUARD"].every((s) => [1, 2].every((i) => k.tab[s][i].every((v) => k.desc[s][i].includes((v > 1 ? "+" : "-") + Math.round(Math.abs(v - 1) * 100) + "%")))), k.desc);
  check("Hasil hitung sama dengan data di semua tingkat", ["BALANCED", "ASSAULT", "VANGUARD"].every((s) => k.m[s].every((r, i) => r.every((v, j) => Math.abs(v - k.tab[s][i][j]) <= 0.011))), k.m);
  eq("ATK (Assault) dan DEF (Vanguard) tidak lagi diubah", k.stat, [true, true]);
  check("Raid Assist dan companion tidak memakai dmgMult Sora", k.assist === 1 && k.toma, [k.assist, k.toma]);
  eq("Data diubah: hasil ikut", k.ubah, [2, 0.5]);
  eq("Efek status tidak kena dmgTakenMult (BLEED 8% dari 1000)", k.dot, 80);
  check("Serangan dasar, skill, ketukan masuk, serangan balik (Assault)", k.real.ASSAULT.every((v, i) => Math.abs(v - [1.3, 1.3, 1.35, 1.3][i]) <= 0.03), [k.real, k.raw]);
  check("Serangan dasar, skill, ketukan masuk, serangan balik (Vanguard)", k.real.VANGUARD.every((v, i) => Math.abs(v - [0.85, 0.85, 0.75, 0.85][i]) <= 0.03), [k.real, k.raw]);
  check("Tempest tetap: ATK +15/25/35% per Chain, +15% hanya saat gagal tangkis", k.tempest.every((r) => r.every((v, i) => Math.abs(v - [1, 1.15, 1.25, 1.35, 1.15, 1][i]) <= 0.011)), k.tempest);
  eq("Ganti kuda-kuda bebas giliran", k.bebas, ["ASSAULT", "PLAYER_INPUT", true]);

  console.log("3. Efek status dan obat (AILMENTS, CONSUMABLES)");
  const f = await ev(() => {
    const H = __a, { T, D } = H, A = D.AILMENTS, out = { data: [A.BLEED.dotPct, A.BLEED.bossDotPct, A.POISON.dotPct, A.POISON.bossDotPct, A.POISON.defPct, A.BLIND, A.WOUNDED.atkPct, A.WOUNDED.healRecvPct], dot: {} };
    const pct = (u, type) => { u.ailments = [{ type, turns: 3 }]; const hp = u.hp; T.startTurn(u); return Math.round((hp - u.hp) / u.maxHp * 1000) / 10; };
    const both = (u) => ["BLEED", "POISON"].map((t) => pct(u, t));
    const foe = (spec, extra) => { const B = H.start([spec], ["sora"], extra), r = [B.enemies[0].tier].concat(both(B.enemies[0])); Tempur.stop(); return r; };
    const semua = () => ({
      mob: foe(H.WOLF), elite: foe(Object.assign({ tier: "ELITE" }, H.WOLF)), mini: foe(Object.assign({ tier: "MINI_BOSS" }, H.WOLF)),
      extra: foe({ bossId: "eboss_l5", level: 5 }), lab: foe({ bossId: "boss_l10", level: 10 }), duel: foe({ duelistId: Object.keys(D.DUELISTS)[0], level: 5 })
    });
    out.dot = semua();
    let B = H.start(); out.dot.regu = both(H.a()); Tempur.stop();
    out.ubah = H.patch(A.BLEED, { dotPct: 0.2, bossDotPct: 0.01 }, () => H.patch(A.POISON, { dotPct: 0.1, bossDotPct: 0.02 }, semua));
    // Lama maksimal, stat, pemulihan, meleset.
    B = H.start(); const s = H.a(), e = B.enemies[0];
    s.dotImmune = false; H.rng(0);
    ["BLEED", "POISON", "BLIND", "WOUNDED"].forEach((t) => T.applyAilment(s, t, 100, 9)); out.turns = s.ailments.map((x) => x.turns);
    s.ailments = []; H.rng(0.5); const base = [T.getEffectiveStat(s, "DEF"), T.getEffectiveStat(s, "ATK")];
    const stat = () => { s.ailments = [{ type: "POISON", turns: 2 }, { type: "WOUNDED", turns: 2 }]; const r = [H.ratio(T.getEffectiveStat(s, "DEF"), base[0]), H.ratio(T.getEffectiveStat(s, "ATK"), base[1])]; s.ailments = []; return r; };
    out.stat = [stat(), H.patch(A.POISON, { defPct: -0.5 }, () => H.patch(A.WOUNDED, { atkPct: -0.4 }, stat))];
    B.potCd = B.medCd = 0; B.testPouch && Object.assign(B.testPouch, { potion: 9, antidote: 9, bandage: 9 });
    const heal = () => { s.hp = 1; B.potCd = 0; s.ailments = [{ type: "WOUNDED", turns: 2 }]; T.useItem("sora", "potion"); s.ailments = []; return s.hp - 1; };
    out.heal = [heal(), H.patch(A.WOUNDED, { healRecvPct: -0.5 }, heal)];
    const miss = (blind, eva) => { s.ailments = blind ? [{ type: "BLIND", turns: 2 }] : []; e.baseEva = eva; let n = 0; for (let i = 0; i < 100; i++) { H.rng((i + 0.5) / 100); if (T.computeDamage(s, e, {}).missed) n++; } H.rng(0.5); e.baseEva = 0; s.ailments = []; return n; };
    out.miss = [miss(false, 10), miss(true, 10), H.patch(A.BLIND, { missPct: 40 }, () => miss(true, 10))];
    // Obat.
    const all = () => ["BLEED", "POISON", "BLIND", "WOUNDED"].map((type) => ({ type, turns: 2 }));
    const obat = (id) => { s.ailments = all(); s.hp = 500; B.medCd = 0; T.useItem("sora", id); return [H.types(s), s.hp - 500, B.medCd]; };
    out.cures = [D.CONSUMABLES.antidote.cures, D.CONSUMABLES.bandage.cures];
    out.antidote = obat("antidote"); out.bandage = obat("bandage");
    out.obatUbah = [H.patch(D.CONSUMABLES.antidote, { cures: ["BLEED"], healPct: 20 }, () => obat("antidote")), H.patch(D.CONSUMABLES.bandage, { cures: ["BLIND"], healPct: 30 }, () => obat("bandage"))];
    s.ailments = []; s.hp = 1; B.potCd = 0; T.useItem("sora", "potion"); out.potion = [s.hp - 1, B.potCd]; Tempur.stop();
    return out;
  });
  eq("Data efek status", f.data, [0.08, 0.03, 0.07, 0.03, -0.1, { id: "BLIND", name: "Buta", missPct: 25, maxTurns: 2, desc: "Serangan 25% lebih sering meleset (2 giliran)." }, -0.15, -0.25]);
  eq("BLEED 8% / POISON 7%: mob, elite, lawan duel, regu", [f.dot.mob, f.dot.elite, f.dot.duel.slice(1), f.dot.regu], [["MOB", 8, 7], ["ELITE", 8, 7], [8, 7], [8, 7]]);
  eq("BLEED dan POISON 3%: mini bos, Extra Boss, Bos Labirin", [f.dot.mini, f.dot.extra, f.dot.lab], [["MINI_BOSS", 3, 3], ["EXTRA_BOSS", 3, 3], ["LABYRINTH_BOSS", 3, 3]]);
  eq("Data diubah: persen DoT ikut", [f.ubah.mob.slice(1), f.ubah.duel.slice(1), f.ubah.mini.slice(1), f.ubah.lab.slice(1)], [[20, 10], [20, 10], [1, 2], [1, 2]]);
  eq("Lama maksimal 3 / 3 / 2 / 2 giliran", f.turns, [3, 3, 2, 2]);
  check("POISON DEF -10%, WOUNDED ATK -15%; ikut data", J(f.stat.map((r) => r.map((v) => Math.round(v * 20) / 20))) === J([[0.9, 0.85], [0.5, 0.6]]), f.stat);
  eq("WOUNDED: pemulihan -25% (Potion 300 jadi 225); ikut data", f.heal, [225, 150]);
  eq("BLIND: meleset +25 poin (EVA 10); ikut data", f.miss, [10, 35, 50]);
  eq("Data cures", f.cures, [["POISON", "BLIND"], ["BLEED", "WOUNDED"]]);
  eq("Antidote menghapus POISON dan BLIND saja, jeda 2", f.antidote, [["BLEED", "WOUNDED"], 0, 2]);
  eq("Bandage menghapus BLEED dan WOUNDED, pulih 10%, jeda 2", f.bandage, [["POISON", "BLIND"], 100, 2]);
  eq("Data diubah: cures dan healPct ikut (WOUNDED tersisa: pulih x0,75)", f.obatUbah, [[["POISON", "BLIND", "WOUNDED"], 150, 2], [["BLEED", "POISON", "WOUNDED"], 225, 2]]);
  eq("Potion 30%, jeda 3", f.potion, [300, 3]);

  console.log("4. Efek gear");
  const e4 = await ev(() => {
    const H = __a, { T, D } = H, out = {}, ue = (p, id) => D.UNIQUE_EFFECTS[p].find((x) => x.id === id);
    out.label = [ue("weapon", "ue_wpn_bleed"), ue("armor", "ue_arm_regen"), ue("armor", "ue_arm_immune1")].map((x) => x.label);
    const keep = JSON.stringify(Sistem.state.roster.sora.equip);
    // --- BLEED senjata: peluang = banyak undian yang berhasil dari 100 titik merata.
    const rate = (res, act) => { let n = 0; for (let i = 0; i < 100; i++) { const B = H.start(); const e = B.enemies[0]; e.baseRes = res; H.a().skills = { sora_heavy: 1 }; H.rng((i + 0.5) / 100); act(B); if (H.types(e).indexOf("BLEED") >= 0) n++; Tempur.stop(); } return n; };
    const basic = () => T.basicAttack("sora", 0);
    H.gear("sora", "weapon", null); H.gear("sora", "offhand", null); out.tanpa = rate(0, basic);
    H.gear("sora", "weapon", "ue_wpn_bleed"); out.satu = rate(0, basic); out.res = rate(50, basic); out.skill = rate(0, () => T.skillGraded("sora", "sora_heavy", 0, "MISS"));
    out.ubahPeluang = H.patch(ue("weapon", "ue_wpn_bleed").mod, { bleedChancePct: 60 }, () => rate(0, basic));
    H.gear("sora", "offhand", "ue_wpn_bleed"); out.dua = rate(0, basic); H.gear("sora", "offhand", null);
    H.rng(0);
    const turns = () => { H.start(); H.rng(0); T.basicAttack("sora", 0); const r = T.B.enemies[0].ailments.map((a) => a.turns); Tempur.stop(); return r; };
    out.turns = [turns(), H.patch(ue("weapon", "ue_wpn_bleed").mod, { bleedTurns: 1 }, turns)];
    // Satu undian per aksi per target: skill banyak hit + AOE; jumlah undian dibanding tanpa efek gear.
    D.SKILLS.uji_multi = { id: "uji_multi", owner: "sora", kind: "ACTIVE", fpCost: 0, cd: 0, effects: [{ tag: "DMG", target: "AOE", hits: 3, power: 1, dmgType: "SLASH" }, { tag: "DMG", target: "AOE", hits: 2, power: 1, dmgType: "SLASH" }] };
    D.SKILLS.uji_buff = { id: "uji_buff", owner: "sora", kind: "ACTIVE", fpCost: 0, cd: 0, effects: [{ tag: "DEBUFF", target: "ENEMY", stat: "DEF", pct: -10, turns: 2 }] };
    const rolls = (id) => { H.start([H.WOLF, H.WOLF]); const n = [0, 1].map((off) => { if (off) H.a().passives.bleedChancePct = 0; const c = H.count(0.99); T.skillGraded("sora", id, 0, "MISS"); return c.n; }); Tempur.stop(); return n[0] - n[1]; };
    out.rolls = [rolls("uji_multi"), rolls("uji_buff")];
    H.start(); H.rng(0); T.skillGraded("sora", "uji_buff", 0, "MISS"); out.buff = H.types(T.B.enemies[0]); Tempur.stop();
    // Meleset: tanpa undian.
    H.start(); T.B.enemies[0].baseEva = 100; H.rng(0); T.basicAttack("sora", 0); out.miss = H.types(T.B.enemies[0]); Tempur.stop();
    // Serangan balik dan assist: tidak pernah.
    let B = H.start(), P; H.rng(0);
    P = T.attack(0, { id: "uji", name: "uji", power: 0.1, target: "SINGLE", dmgType: "SLASH", beats: [{ tempo: "NORMAL" }] }, "sora"); T.stepParryTo(P.beats[0].strikeAt - 30); T.input(); T.finishParry();
    out.balik = [!!(T.B.lastParry && T.B.lastParry.riposte), H.types(B.enemies[0])]; Tempur.stop();
    D.RAID_ASSISTS.uji_assist = { id: "uji_assist", name: "Uji", effects: [{ tag: "DMG", target: "SINGLE", power: 1, dmgType: "SLASH" }] };
    B = H.start([H.WOLF], ["sora"], { supportGauge: true, assists: ["uji_assist"] }); B.activeUnit = H.a(); B.supportGauge = 100; H.rng(0); const hp = B.enemies[0].hp; T.assist("uji_assist");
    out.assist = [B.enemies[0].hp < hp, H.types(B.enemies[0])]; Tempur.stop();
    delete D.SKILLS.uji_multi; delete D.SKILLS.uji_buff; delete D.RAID_ASSISTS.uji_assist;
    H.gear("sora", "weapon", null);

    // --- Regen: 6 giliran, pulih di giliran ke-2, 4, 6.
    H.gear("sora", "armor", "ue_arm_regen");
    const regen = (setup) => { H.start(); const s = H.a(), r = []; s.hp = 100; for (let i = 1; i <= 6; i++) { if (setup) setup(s, i); const h = s.hp; T.startTurn(s); r.push(s.hp - h); } Tempur.stop(); return r; };
    out.regen = regen(); out.regenUbah = H.patch(ue("armor", "ue_arm_regen").mod, { regenPct2t: 12 }, () => regen());
    out.regenBleed = regen((s, i) => { if (i === 2) { s.hp = 500; s.ailments = [{ type: "BLEED", turns: 1 }]; } });
    out.regenPoison = regen((s, i) => { if (i === 2) { s.hp = 500; s.ailments = [{ type: "POISON", turns: 1 }]; } });
    H.start(); H.a().hp = 1000; T.startTurn(H.a()); T.startTurn(H.a()); out.penuh = H.a().hp; Tempur.stop();
    H.gear("sora", "armor", null); out.regenTanpa = regen();

    // --- Tahan BLEED/POISON pertama.
    H.gear("sora", "armor", "ue_arm_immune1");
    H.start(); let s = H.a(); const r = [];
    H.rng(0); T.applyAilment(s, "BLIND", 100, 2); r.push([H.types(s), s.dotImmune]);           // jenis lain tidak ditahan
    s.baseRes = 90; H.rng(0.99); T.applyAilment(s, "BLEED", 70, 3); r.push([H.types(s), s.dotImmune]);    // gagal karena RES: tidak habis
    s.baseRes = 0; H.rng(0); T.applyAilment(s, "POISON", 70, 3); r.push([H.types(s), s.dotImmune]);       // ditahan
    T.applyAilment(s, "BLEED", 70, 3); r.push([H.types(s), s.dotImmune]);                                 // yang kedua masuk
    out.immune = r; Tempur.stop();
    H.start(); out.lagaBaru = H.a().dotImmune; Tempur.stop();
    Sistem.state.roster.sora.equip = JSON.parse(keep); H.rng(null);
    return out;
  });
  eq("Label", e4.label, ["Serangan: 20% BLEED (2 giliran)", "Pulih 5% HP tiap 2 giliran", "Tahan BLEED/POISON pertama tiap laga"]);
  eq("ue_wpn_bleed: serangan dasar 20%, tanpa efek 0%, skill 20%", [e4.satu, e4.tanpa, e4.skill], [20, 0, 20]);
  eq("RES 50 menjadi 10%; senjata + perisai 40%", [e4.res, e4.dua], [10, 40]);
  eq("Data diubah: peluang 60%", e4.ubahPeluang, 60);
  eq("BLEED 2 giliran; ikut data", e4.turns, [[2], [1]]);
  eq("Satu undian per aksi per target (5 hit x 2 target = 2 undian); skill tanpa damage 0", e4.rolls, [2, 0]);
  eq("Skill tanpa damage dan serangan meleset: tanpa BLEED", [e4.buff, e4.miss], [[], []]);
  eq("Serangan balik: tanpa BLEED", e4.balik, [true, []]);
  eq("Raid Assist: tanpa BLEED", e4.assist, [true, []]);
  eq("ue_arm_regen: 5% di giliran ke-2, 4, 6", e4.regen, [0, 50, 0, 50, 0, 50]);
  eq("Data diubah: 12%; tanpa efek 0", [e4.regenUbah, e4.regenTanpa], [[0, 120, 0, 120, 0, 120], [0, 0, 0, 0, 0, 0]]);
  eq("BLEED menghentikan pemulihan giliran itu, POISON tidak", [e4.regenBleed.slice(1, 4), e4.regenPoison.slice(1, 4)], [[-80, 0, 50], [-20, 0, 50]]);
  eq("HP penuh tetap", e4.penuh, 1000);
  eq("ue_arm_immune1: BLIND tidak ditahan, gagal RES tidak habis, satu ditahan, berikutnya masuk", e4.immune, [[["BLIND"], true], [["BLIND"], true], [["BLIND"], false], [["BLIND", "BLEED"], false]]);
  eq("Laga baru: tahan kembali", e4.lagaBaru, true);

  console.log("5. Ulangi mengembalikan efek gear");
  const u = await ev(async () => {
    const H = __a, { T } = H, out = {};
    const wait = (fn) => new Promise((ok, no) => { let n = 0; const t = setInterval(() => { if (fn()) { clearInterval(t); ok(); } else if (n++ > 400) { clearInterval(t); no(new Error("lama")); } }, 25); });
    Tempur.stop(); Sistem.newGame("STANDARD");
    Cerita.trigger = (e, done) => setTimeout(() => done({ played: false }), 0);
    H.gear("sora", "weapon", "ue_wpn_bleed"); H.gear("sora", "armor", ["ue_arm_immune1", "ue_arm_regen"]); Sistem.setActiveParty(["sora"], "DUNGEON");
    Tempur.start({ zone: 1, floor: 10, canFlee: false, isBoss: true, enemies: [{ bossId: "boss_l10", level: 10 }], onPhaseGate: (p, go) => go() }, () => {});
    T.manual(true);
    const s = H.a(), snap = (x) => [x.dotImmune, x.turnsTaken, x.passives.bleedChancePct, x.passives.regenPct2t, H.types(x)];
    out.awal = snap(s); s.baseRes = 0; H.rng(0);
    T.applyAilment(s, "BLEED", 100, 3); T.applyAilment(s, "BLEED", 100, 3); T.startTurn(s); out.pakai = snap(s); H.rng(null);
    T.damage(s, 9999999); if (T.B.active && T.B.phase !== "ENDED") T.nextTurn();
    await wait(() => document.querySelector("#battle-actions #battle-retry"));
    document.querySelector("#battle-actions #battle-retry").click();
    await wait(() => T.B.active && T.B.phase !== "ENDED" && H.a() && H.a() !== s && H.a().alive); T.manual(true);
    out.ulang = snap(H.a()); H.a().baseRes = 0; H.rng(0); T.applyAilment(H.a(), "POISON", 100, 3); out.tahan = snap(H.a()); H.rng(null);
    Tempur.stop(); return out;
  });
  eq("Awal laga", u.awal, [true, 0, 20, 5, []]);
  eq("Terpakai sebelum kalah", u.pakai, [false, 1, 20, 5, ["BLEED"]]);
  eq("Sesudah Ulangi: utuh lagi, hitungan giliran dari nol", u.ulang, [true, 0, 20, 5, []]);
  eq("Sesudah Ulangi: POISON pertama ditahan lagi", u.tahan, [false, 0, 20, 5, []]);

  const err = await pool.errors();
  check("Tanpa galat konsol", err.length === 0, err.slice(0, 5));
  await pool.close();
  const gagal = results.filter((r) => !r.ok);
  console.log("\n" + (results.length - gagal.length) + "/" + results.length + " lulus");
  process.exit(gagal.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
