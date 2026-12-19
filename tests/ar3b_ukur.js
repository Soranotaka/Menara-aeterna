/* AR-3b: alat ukur damage per jurus musuh terhadap Sora (tempur sungguhan di Chromium, jalur computeDamage asli).
 * Dipakai oleh tests/ar3b_uji.js dan bisa dijalankan sendiri untuk penyetelan:
 *   node tests/ar3b_ukur.js [MINI_BOSS=atk] [EXTRA_BOSS=atk] ...
 *   contoh: node tests/ar3b_ukur.js MINI_BOSS=1.25 EXTRA_BOSS=1.35   (angka lama, hanya di memori halaman)
 * Tanpa argumen = data apa adanya.
 *
 * Skenario (keputusan AR-3b): Sora solo, Lv 5 (bos L10 juga di Lv 10), gear awal, tanpa buff/stance, crit mati.
 * Angka acak dikunci di tengah (variansi 0,95..1,05 -> 1,00) selama ukur; semua ketukan kena (gagal ditangkis).
 * Persen = damage total satu jurus (power x jumlah ketukan) / HP maks Sora.
 */
"use strict";
const { openGame } = require("./ar3a_ukur.js");

const ENEMIES = [
  { key: "raider_chief", label: "Kepala Penjarah (MINI_BOSS)", spec: { speciesId: "mon_z1_raider_chief", tier: "MINI_BOSS", level: 5 }, extra: { canFlee: false }, lv: 5 },
  { key: "sentinel", label: "Penjaga Batu Lonceng (MINI_BOSS)", spec: { speciesId: "mon_z1_sentinel", tier: "MINI_BOSS", level: 5 }, extra: { canFlee: false }, lv: 5 },
  { key: "eboss_l5", label: "eboss_l5 (EXTRA_BOSS)", spec: { bossId: "eboss_l5", level: 5 }, extra: { isBoss: true, canFlee: false }, lv: 5 },
  { key: "boss_l10", label: "boss_l10 vs Sora Lv5", spec: { bossId: "boss_l10", level: 10 }, extra: { isBoss: true, canFlee: false }, lv: 5 },
  { key: "boss_l10@10", label: "boss_l10 vs Sora Lv10", spec: { bossId: "boss_l10", level: 10 }, extra: { isBoss: true, canFlee: false }, lv: 10 },
  { key: "wolf", label: "Serigala (MOB)", spec: { speciesId: "mon_z1_wolf", level: 5 }, extra: {}, lv: 5 },
  { key: "wolf_elite", label: "Serigala (ELITE)", spec: { speciesId: "mon_z1_wolf", tier: "ELITE", level: 5 }, extra: {}, lv: 5 },
  { key: "duel_uji@3", label: "duelist uji Lv3 (MINI_BOSS)", spec: { duelistId: "duel_uji", level: 3 }, extra: { duel: { limitPct: 30 }, canFlee: false }, lv: 5, duel: true },
  { key: "duel_uji@5", label: "duelist uji Lv5 (MINI_BOSS)", spec: { duelistId: "duel_uji", level: 5 }, extra: { duel: { limitPct: 30 }, canFlee: false }, lv: 5, duel: true }
];

// Ukur di halaman. ov = { TIER: atk } (hanya ditimpa di memori, dipulihkan setelahnya).
async function measureDamage(page, ov, keys) {
  return page.evaluate(({ ENEMIES, ov, keys }) => {
    const st = Sistem.state, T = Tempur._test, D = AeternaData;
    const savedRoster = JSON.parse(JSON.stringify(st.roster));
    const savedParty = st.world.activeParty.slice();
    const keepM = JSON.parse(JSON.stringify(D.ENEMY_CLASS_MULTS));
    const hadDuel = Object.prototype.hasOwnProperty.call(D, "DUELISTS"), prevDuel = D.DUELISTS;
    // Data uji saja (tidak ada duelist resmi): sama dengan duel_uji di tests/pe8b_tempur_uji.js.
    D.DUELISTS = Object.assign({}, prevDuel || {}, {
      duel_uji: { id: "duel_uji", name: "Lawan Uji", sprite: "char_toma", archetypeId: "arch_skirmisher", moves: ["mv_z1_raider_stab"], statMod: {} }
    });
    Object.keys(ov || {}).forEach((t) => { D.ENEMY_CLASS_MULTS[t].atk = ov[t]; });
    const realRV = crypto.getRandomValues.bind(crypto);
    const out = [];
    try {
      ENEMIES.filter((x) => !keys || keys.indexOf(x.key) >= 0).forEach((en) => {
        st.roster = JSON.parse(JSON.stringify(savedRoster));
        st.roster.sora.lv = en.lv;
        st.roster.sora.skills = {};
        st.world.activeParty = ["sora"];
        Tempur.start(Object.assign({ devTest: true, zone: 1, floor: en.spec.level, enemies: [Object.assign({}, en.spec)] }, en.extra), () => {});
        T.manual(true);
        const B = T.B, e = B.enemies[0], sora = B.allies[0];
        sora.buffs = []; sora.stance = null; sora.guarding = false;
        e.buffs = []; e.baseCrit = 0;
        const ids = (e.moveIds || []).slice();
        if (e.shift && Array.isArray(e.shift.addMoves)) e.shift.addMoves.forEach((m) => { if (ids.indexOf(m) < 0) ids.push(m); });
        crypto.getRandomValues = function (a) { a[0] = 2147483648; return a; }; // trueRandom = 0,5
        const moves = ids.map((id) => {
          const m = D.MONSTER_MOVES[id];
          const beats = Math.min(Array.isArray(m.beats) ? m.beats.length : 1, 6);
          const r = T.computeDamage(e, sora, { power: typeof m.power === "number" ? m.power : 1, dmgType: m.dmgType || "SLASH", noMiss: true });
          const total = r.dmg * beats;
          return { id, name: m.name, power: m.power, beats, perBeat: r.dmg, crit: r.isCrit, total, pct: Math.round(total / sora.maxHp * 1000) / 10 };
        });
        crypto.getRandomValues = realRV;
        const pcts = moves.map((m) => m.pct);
        const strongest = moves.reduce((a, m) => (m.total > a.total ? m : a), moves[0]);
        out.push({ key: en.key, label: en.label, tier: e.tier, enemyLv: e.lv, enemyAtk: e.baseAtk, enemyHp: e.maxHp, enemyDef: e.baseDef,
          enemySpd: e.baseSpd, slots: e.slots, breakGauge: e.maxBreak, soraLv: en.lv, soraHp: sora.maxHp, soraDef: sora.baseDef, moves,
          max: Math.max.apply(null, pcts), min: Math.min.apply(null, pcts),
          avg: Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length * 10) / 10,
          toKo: Math.ceil(sora.maxHp / strongest.total), toKoName: strongest.name });
        Tempur.stop();
      });
    } finally {
      crypto.getRandomValues = realRV;
      Object.keys(keepM).forEach((k) => { D.ENEMY_CLASS_MULTS[k] = keepM[k]; });
      if (hadDuel) D.DUELISTS = prevDuel; else delete D.DUELISTS;
      st.roster = JSON.parse(JSON.stringify(savedRoster)); st.world.activeParty = savedParty.slice();
    }
    return out;
  }, { ENEMIES, ov: ov || {}, keys: keys || null });
}

function print(rows) {
  rows.forEach((r) => {
    console.log(r.label + ": ATK " + r.enemyAtk + " | Sora Lv" + r.soraLv + " HP " + r.soraHp + " DEF " + r.soraDef +
      " | maks " + r.max + "% min " + r.min + "% rata " + r.avg + "% | KO dengan " + r.toKo + "x " + r.toKoName);
    console.log("   " + r.moves.map((m) => m.name + " " + m.power + "x" + m.beats + "=" + m.total + " (" + m.pct + "%)").join("; "));
  });
}

module.exports = { ENEMIES, measureDamage, print, openGame };

if (require.main === module) {
  (async () => {
    const ov = {};
    process.argv.slice(2).forEach((a) => { const [k, v] = a.split("="); ov[k] = Number(v); });
    const g = await openGame();
    print(await measureDamage(g.page, ov));
    console.log("galat konsol " + g.consoleErrors.length + (g.consoleErrors.length ? ": " + g.consoleErrors.join(" | ") : ""));
    await g.browser.close(); g.srv.close();
  })().catch((e) => { console.error(e); process.exit(1); });
}
