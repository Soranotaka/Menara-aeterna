/* Uji kartu Perbaikan 1B (P0 v3.13: D145, D147, D149, D150): teks skill dan stat, tombol dan penanda tempur, Pasar
 * (Lebur, Nilai, Tempa), biaya lebur 250, dan zona laga elite Lantai 10. Kode asli di Chromium, layar 360x640.
 * Jalankan dari akar repo:  node tests/perbaikan1b_uji.js
 */
"use strict";
const U = require("./pe10a_ukur.js");
const V = require("./bantu_uji_umum.js");
const J = JSON.stringify;
let total = 0, gagal = 0;
function check(name, ok, info) {
  total++;
  if (!ok) gagal++;
  console.log((ok ? "  LULUS " : "  GAGAL ") + name + (ok || info === undefined ? "" : "  -> " + J(info).slice(0, 1200)));
}

/* Alat di halaman (window.__q). */
function tools() {
  const real = crypto.getRandomValues.bind(crypto), T = Tempur._test;
  const Q = window.__q = {
    T,
    rng(r) { crypto.getRandomValues = r === null ? real : (b) => { for (let i = 0; i < b.length; i++) b[i] = Math.floor(r * 4294967295); return b; }; },
    fresh(party) {
      Tempur.stop(); Q.rng(null); Sistem.newGame("STANDARD");
      const st = Sistem.state;
      party.forEach((id) => Sistem.recruitCompanion(id));
      Sistem.setActiveParty(["sora"].concat(party), party.length ? "DUNGEON" : null);
      return st;
    },
    fight(enemies, extra) {
      Tempur.stop();
      Tempur.start(Object.assign({ devTest: true, intro: "NONE", zone: 1, floor: 3, canFlee: true, enemies }, extra || {}), () => {});
      T.manual(true);
      return T.B;
    },
    // Giliran Sora dengan tombol tempur yang asli.
    turn() {
      const B = T.B;
      B.phase = "PLAYER_INPUT"; B.parry = null; B.activeUnit = B.allies[0];
      T.renderActions();
      return B;
    },
    btns: () => [...document.querySelectorAll("#battle-actions > button")],
    tap(re) { const b = Q.btns().find((x) => new RegExp(re).test(x.textContent)); b.click(); return b; },
    frame: () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 30)))),
    town() {
      const st = Q.fresh([]);
      st.world.floor = 1; st.world.coins = 5000; st.inventory.gearBag = []; st.inventory.unappraised = [];
      UI.switchScreen("ROAMING");
      return st;
    },
    body: () => document.querySelector("#market-body"),
    tabs: () => [...document.querySelectorAll("#market-tabs button")].filter((b) => b.offsetParent).map((b) => b.dataset.tab)
  };
}

(async () => {
  const pool = await U.openPool(1), ev = (fn, a) => pool.run(fn, a === undefined ? null : a);
  await ev(tools);
  check("BUILD minimal v3.13-101, SAVE_VERSION 3.12", V.buildMin(101) && (await ev(() => { __q.fresh([]); return Sistem.state.meta.version; })) === "3.12", V.BUILD);

  // ------------------------------------------------------------------ 1
  console.log("1. Penjelasan skill (D147)");
  const teks = await ev(() => {
    const D = AeternaData, out = { n: 0, noNumber: [], raw: [], descDigit: [], passive: [], keys: Object.keys(Sistem.getSkillInfo("sora_heavy", 1)) };
    const learn = Object.values(D.SKILLS).filter((s) => ["sora", "toma", "shiori", "nata"].some((c) => s.id.indexOf(c + "_") === 0));
    learn.forEach((s) => {
      out.n++;
      for (let lv = 1; lv <= (s.maxLv || 1); lv++) {
        const i = Sistem.getSkillInfo(s.id, lv), all = i.facts.concat(i.next ? i.next.facts : [], i.lv5 || []).map((f) => f.text);
        if (!i.facts.some((f) => /\d/.test(f.text))) out.noNumber.push(s.id + " " + lv);
        // Nama field mentah: camelCase, HURUF_BESAR_GARIS, atau nilai kosong.
        all.forEach((t) => { if (/[a-z][A-Z]|_|undefined|NaN|null|\[object|%[snm]/.test(t)) out.raw.push(s.id + ": " + t); });
        if (s.kind === "PASSIVE" && lv < s.maxLv && !(i.next && i.next.lv === lv + 1 && i.next.facts.length)) out.passive.push(s.id);
      }
      if (/\d/.test(s.desc || "") || !s.desc) out.descDigit.push(s.id);
    });
    Object.values(D.SKILLS).forEach((s) => { if (/\d/.test(s.desc || "")) out.descDigit.push(s.id); });
    return out;
  });
  check("Bentuk getSkillInfo: name, fp, cd, facts, desc, next", ["name", "fp", "cd", "facts", "desc", "next"].every((k) => teks.keys.includes(k)), teks.keys);
  check("Semua skill Zona 1 (" + teks.n + ") punya angka di tiap level", teks.n >= 40 && !teks.noNumber.length, teks.noNumber);
  check("Tidak ada nama field mentah di teks angka", !teks.raw.length, teks.raw);
  check("desc satu kalimat kegunaan tanpa angka (semua skill)", !teks.descDigit.length, teks.descDigit);
  check("Skill pasif menyebut angka level berikutnya", !teks.passive.length, teks.passive);

  // Angka di teks dibandingkan dengan hasil skill yang benar-benar dijalankan di tempur.
  const sama = await ev(() => {
    const Q = __q, T = Q.T, D = AeternaData, bad = [], seen = { dmg: 0, brk: 0, ail: 0, buff: 0, shield: 0, area: 0 };
    const AIL = {}; Object.keys(D.AILMENTS).forEach((k) => { AIL[D.AILMENTS[k].name || k] = k; });
    const num = (s) => Number(s.replace(",", ".").replace("−", "-"));
    ["sora", "toma", "shiori", "nata"].forEach((who) => Object.values(D.SKILLS).filter((s) => s.kind === "ACTIVE" && s.id.indexOf(who + "_") === 0).forEach((s) => [1, 5].forEach((lv) => {
      if (lv > (s.maxLv || 1)) return;
      [0.999, 0].forEach((roll) => ["SLASH", null].forEach((weak) => { // 0.999: tanpa kritikal dan tanpa efek status; 0: semua peluang kena
        const st = Q.fresh(["toma", "shiori", "nata"]);
        st.roster[who].skills[s.id] = lv;
        const B = Q.fight([{ speciesId: "mon_z1_wolf", level: 3 }, { speciesId: "mon_z1_wolf", level: 3 }]);
        const me = B.allies.find((a) => a.id === who), foe = B.enemies[0], foe2 = B.enemies[1];
        B.enemies.forEach((e) => { e.maxHp = e.hp = 999999; e.baseEva = 0; e.maxBreak = e.breakGauge = 50; e.baseRes = 0; e.weak = weak ? [weak] : []; e.resist = []; e.passives = e.passives || null; });
        me.fp = 99;
        const facts = Sistem.getSkillInfo(s.id, lv, { charId: who, target: { weak: foe.weak, resist: foe.resist } }).facts, text = facts.map((f) => f.text);
        const has = (re) => { for (const t of text) { const m = t.match(re); if (m) return m; } return null; };
        const fail = (what, a, b) => bad.push([s.id, lv, roll, weak, what, a, b]);
        const d = has(/^Damage (?:(\d+) × )?([\d,]+)%$/), type = facts.find((f) => f.dmgType);
        Q.rng(roll);
        let want = null;
        if (d && roll > 0.5) {
          const tag = s.effects.find((e) => e.tag === "DMG"), ign = has(/^Tembus DEF ([\d,]+)%$/);
          const one = T.computeDamage(me, foe, { power: num(d[2]) / 100, dmgType: type.dmgType, scale: tag.scale, ignoreDefPct: ign ? num(ign[1]) : 0, noMiss: true, flags: [] });
          want = one.dmg * Number(d[1] || 1);
          const bonus = has(/^Damage \+(\d+)% saat HP musuh penuh$/); if (bonus) want *= 1 + bonus[1] / 100;
        }
        B.phase = "PLAYER_INPUT"; B.activeUnit = me;
        T.skillGraded(who, s.id, 0, "MISS");
        T.step(2500, 10);
        Q.rng(null);
        if (want !== null) {
          seen.dmg++;
          const got = 999999 - foe.hp;
          if (Math.abs(got - want) > Math.max(3, want * 0.01)) fail("damage", got, want);
          const area = Boolean(has(/^Semua musuh$/)); if (area) seen.area++;
          if (area !== foe2.hp < 999999) fail("area", foe2.hp, area);
        }
        const br = has(/^Break −(\d+)/), gotBr = 50 - foe.breakGauge;
        if (br) seen.brk++;
        if (gotBr !== (br ? Number(br[1]) : 0)) fail("break", gotBr, br && br[0]);
        if (roll === 0) {
          Object.keys(AIL).forEach((nm) => {
            const m = has(new RegExp("^" + nm + "(?: semua musuh)? (\\d+)%, (\\d+) giliran$")), a = foe.ailments.find((x) => x.type === AIL[nm]);
            if (m) seen.ail++;
            if (Boolean(m) !== Boolean(a) || (m && a.turns !== Number(m[2]))) fail("status " + nm, a || null, m && m[0]);
          });
        }
        const bf = has(/^(ATK|DEF)( musuh)? ([+−]\d+)%, (\d+) giliran$/);
        if (bf) {
          seen.buff++;
          const list = bf[2] ? foe.buffs : me.buffs, hit = list.find((b) => b.stat === bf[1]);
          if (!hit || hit.pct !== num(bf[3]) || hit.turns !== Number(bf[4])) fail("buff", list, bf[0]);
        }
        const sh = has(/^Perisai (\d+), (\d+) giliran$/);
        if (sh) { seen.shield++; if (me.shield !== Number(sh[1]) || me.shieldTurns !== Number(sh[2])) fail("perisai", [me.shield, me.shieldTurns], sh[0]); }
      }));
    })));
    return { bad, seen };
  });
  check("Damage, jumlah hit, Break, efek status, buff, dan perisai di teks sama dengan hasil di tempur",
    !sama.bad.length && sama.seen.dmg > 40 && sama.seen.brk > 20 && sama.seen.ail > 2 && sama.seen.buff > 2 && sama.seen.shield > 2 && sama.seen.area > 2, sama);

  await pool.setView(360, 640);
  const kartu = await ev(async () => {
    const Q = __q, T = Q.T, st = Q.fresh(["toma", "shiori", "nata"]), out = {};
    Object.assign(st.roster.sora.skills, { sora_heavy: 1, sora_thrust: 1, sora_guardbreak: 1, sora_parry_skill: 1, sora_cleave: 1 });
    UI.switchScreen("BATTLE");
    const B = Q.fight([{ speciesId: "mon_z1_wolf", level: 3 }, { speciesId: "mon_z1_slime", level: 3 }]);
    T.step(3000, 20);
    B.allies[0].cooldowns.sora_cleave = 2; B.allies[0].fp = 8;
    Q.turn(); await Q.frame();
    out.icons = Q.btns().map((b) => [b.textContent, (b.querySelector(".ico") || {}).src || (b.querySelector(".ico") ? b.querySelector(".ico").outerHTML : ""), b.querySelectorAll(".mark").length]);
    out.stanceIcon = AeternaData.STANCES[B.allies[0].stance] ? B.allies[0].stance : null;
    const read = () => Q.btns().filter((b) => b.classList.contains("card")).map((b) => ({ name: b.querySelector(".card-name").textContent, cost: (b.querySelector(".card-cost") || {}).textContent,
      facts: (b.querySelector(".card-facts") || {}).textContent, desc: (b.querySelector(".card-desc") || {}).textContent, off: b.classList.contains("off"), why: (b.querySelector(".card-why") || {}).textContent,
      ico: b.querySelectorAll(".ico").length, marks: [...b.querySelectorAll(".mark")].map((m) => m.dataset.type), x: Math.round(b.getBoundingClientRect().left), w: Math.round(b.getBoundingClientRect().width) }));
    Q.tap("^Skill"); await Q.frame();
    out.wolf = read();
    out.heavy = Sistem.getSkillInfo("sora_heavy", 1, { target: { weak: B.enemies[0].weak, resist: B.enemies[0].resist } }).facts.map((f) => f.text).join(" · ");
    const box = document.querySelector("#battle-actions"), scroller = [box, document.querySelector("#battle-panel")].find((e) => e.scrollHeight > e.clientHeight + 2);
    const back = () => { const r = Q.btns().find((b) => /^Kembali/.test(b.textContent)).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; };
    out.scrolls = Boolean(scroller); out.back = [back()];
    if (scroller) { scroller.scrollTop = 99999; await Q.frame(); out.back.push(back()); scroller.scrollTop = 0; }
    // Kaki dan bilah HP regu 4 orang di dalam kanvas, dan kanvas tidak tertutup panel.
    const cv = B.canvas.getBoundingClientRect(), panel = document.querySelector("#battle-panel").getBoundingClientRect();
    out.party = { n: B.allies.length, view: [innerWidth, innerHeight], canvas: Math.round(cv.bottom), panel: Math.round(panel.top),
      feet: B.allies.map((a) => Math.round(cv.top + T.worldToScreen(a.x, a.y).y)), bars: B.hudRects.filter((r) => r.side === "ALLY" && r.kind === "bar").map((r) => Math.round(cv.top + r.y + r.h)) };
    // Ganti musuh terpilih lewat ketukan kanvas: kartu mengikuti.
    const e = B.enemies[1], p = T.worldToScreen(e.x, e.y - 40), pos = { bubbles: true, clientX: cv.left + p.x, clientY: cv.top + p.y, pointerId: 1 };
    ["pointerdown", "pointerup"].forEach((t) => B.canvas.dispatchEvent(new PointerEvent(t, pos)));
    B.canvas.dispatchEvent(new MouseEvent("click", pos));
    await Q.frame();
    out.slime = read(); out.slimeWeak = [e.weak, e.resist];
    Q.tap("^Kembali"); Q.tap("^Item"); await Q.frame(); out.item = read();
    Q.tap("^Kembali"); Q.tap("^Kuda"); await Q.frame(); out.stance = read();
    B.supportGaugeOn = true; B.supportGauge = 100; B.assists = ["assist_squad"]; Q.tap("^Kembali"); Q.tap("^Bantuan"); await Q.frame(); out.assist = read();
    out.descs = [Object.values(AeternaData.CONSUMABLES).map((c) => c.desc), [].concat(...Object.values(AeternaData.STANCES).map((s) => Object.values(s.tiers).map((t) => t.desc)))];
    return out;
  });
  const cd = (l, n) => l.find((c) => c.name === n) || {};
  const berat = cd(kartu.wolf, "Tebasan Pembelah"), jarak = cd(kartu.wolf, "Pengendali Jarak"), sapu = cd(kartu.wolf, "Tebasan Sapuan");
  check("Kartu skill satu kolom tanpa ikon: nama, FP dan jeda, baris angka dari getSkillInfo, satu kalimat", kartu.wolf.length === 5 && kartu.wolf.every((c) => !c.ico && c.desc && /FP/.test(c.cost) && c.x === kartu.wolf[0].x && c.w > 300)
    && berat.facts === kartu.heavy && /jeda 2/.test(cd(kartu.wolf, "Tangkisan Balas").cost), kartu.wolf);
  check("Mengikuti musuh terpilih: lemah, ditahan, Break −1/−2", /Tebas lemah/.test(berat.facts) && /Break −2/.test(berat.facts) && /Tumpul ditahan/.test(jarak.facts) && /Break −1/.test(jarak.facts)
    && /Tumpul lemah/.test(cd(kartu.slime, "Pengendali Jarak").facts) && /Break −2/.test(cd(kartu.slime, "Pengendali Jarak").facts), [berat, jarak, kartu.slime, kartu.slimeWeak]);
  check("Skill yang sedang jeda diredupkan dengan alasannya", sapu.off && /Jeda 2 giliran/.test(sapu.why) && !berat.off && !berat.why, [sapu, berat]);
  check("Daftar bisa digulir dan Kembali selalu terlihat", kartu.scrolls && kartu.back.length === 2 && kartu.back.every(Boolean), [kartu.scrolls, kartu.back]);
  check("360x640: kaki dan bilah HP regu 4 orang di atas panel", kartu.party.n === 4 && J(kartu.party.view) === "[360,640]" && kartu.party.bars.length === 4
    && kartu.party.feet.concat(kartu.party.bars).every((y) => y <= Math.min(kartu.party.canvas, kartu.party.panel)), kartu.party);
  check("Item, Kuda-kuda, dan Bantuan memakai kartu yang sama", kartu.item.length > 1 && kartu.item.every((c) => kartu.descs[0].includes(c.desc)) && kartu.stance.length >= 3 && kartu.stance.every((c) => kartu.descs[1].includes(c.desc))
    && kartu.assist.length === 1 && /Damage 140%/.test(kartu.assist[0].facts) && kartu.assist[0].desc, [kartu.item, kartu.stance, kartu.assist]);

  // ------------------------------------------------------------------ 2
  console.log("2. Tombol dan penanda");
  const ico = (re) => (kartu.icons.find((b) => re.test(b[0])) || ["", "", 0]);
  check("Ikon tombol luar dengan teksnya; Serang memakai penanda jenis senjata", [[/^Serang/, "ui_serang"], [/^Skill/, "ui_skill"], [/^Item/, "ui_tas"], [/^Bertahan/, "ui_bertahan"], [/^Kabur/, "ui_kabur"]].every(([re, f]) => ico(re)[1].includes(f))
    && ico(/^Kuda-kuda/)[1].includes("ui_" + kartu.stanceIcon.toLowerCase()) && ico(/^Serang/)[2] === 1, kartu.icons);
  const hud = await ev(async () => {
    const Q = __q, T = Q.T, out = {};
    const look = async () => { T.step(200, 20); await Q.frame(); return T.B.hudRects; };
    const names = (R) => T.B.enemies.map((e) => { const r = R.find((x) => x.uid === e.uid && x.kind === "name"); return r && { weak: r.weak, want: e.weak, w: r.w, text: r.text, x: r.x }; });
    Q.fresh(["toma", "shiori", "nata"]); UI.switchScreen("BATTLE");
    let B = Q.fight([{ speciesId: "mon_z1_wolf", level: 3 }, { speciesId: "mon_z1_slime", level: 3 }, { speciesId: "mon_z1_raider", level: 3 }]);
    out.pack = names(await look());
    B = Q.fight([{ bossId: "boss_l10", level: 10 }], { floor: 10 }); out.boss = names(await look());
    out.bossBar = [B.enemies[0].breakGauge, B.enemies[0].maxBreak];
    // Angka sisa Break dan tulisan "Break −n" dibaca dari yang benar-benar ditulis ke kanvas.
    const P = CanvasRenderingContext2D.prototype, real = P.fillText;
    const wrote = async (ms) => { const seen = new Set(); P.fillText = function (t) { seen.add(String(t)); return real.apply(this, arguments); }; for (let i = 0; i < 4; i++) { T.step(ms || 60, 10); await Q.frame(); } P.fillText = real; return [...seen]; };
    B.breakAction = null; T.applyBreakDamage(B.enemies[0], 1, {}); out.minus1 = await wrote(); out.left1 = B.enemies[0].breakGauge;
    T.step(3000, 20);
    B.breakAction = null; T.applyBreakDamage(B.enemies[0], 1, { weak: true }); out.minus2 = await wrote(); out.left2 = B.enemies[0].breakGauge; out.max = B.enemies[0].maxBreak;
    const did = Object.keys(AeternaData.DUELISTS)[0];
    B = Q.fight([{ duelistId: did, level: 3 }]); out.duel = names(await look());
    B = Q.fight([{ speciesId: "mon_z1_wolf", level: 3 }]);
    const s = B.allies[0], e = B.enemies[0];
    s.counter = { turns: 1, power: 1.3 };
    T.applyAilment(e, "BLEED", 1000, 3); T.applyAilment(e, "WOUNDED", 1000, 2);
    e.buffs.push({ stat: "DEF", pct: -15, turns: 2, tag: "a" }, { stat: "ATK", pct: 20, turns: 2, tag: "b" }, { stat: "SPD", pct: -20, turns: 1, tag: "c" });
    let R = await look();
    const row = (u) => { const r = R.find((x) => x.uid === u.uid && x.kind === "status"), b = R.find((x) => x.uid === u.uid && x.kind === "bar"); return r && { ids: r.ids, more: r.more, under: r.y >= b.y + b.h }; };
    out.foe = row(e); out.sora = row(s); out.none = row(B.allies[1]) || null;
    out.types = Object.keys(AeternaData.DMG_TYPES).map((k) => [k, UI.markEl(k).querySelector("path").getAttribute("d") === AeternaData.DMG_TYPES[k].mark]);
    Tempur.stop();
    Object.assign(Sistem.state.world, { highestFloor: 9 }); UI.switchScreen("ROAMING"); UI.openPanel("codex"); await Q.frame();
    out.codex = [...document.querySelectorAll("#panel-codex .mark, #codex-body .mark")].length;
    UI.closePanel && UI.closePanel();
    return out;
  });
  const marked = (l) => l.length && l.every((n) => n && n.weak.length && J(n.weak) === J(n.want) && n.x >= 0);
  check("Penanda kelemahan di nama setiap musuh: kawanan, bos, lawan duel", marked(hud.pack) && marked(hud.boss) && marked(hud.duel), [hud.pack, hud.boss, hud.duel]);
  check("Gambar penanda yang sama dipakai kartu, tombol, dan Codex", hud.types.length === 3 && hud.types.every((t) => t[1]) && hud.codex > 5, [hud.types, hud.codex]);
  check("Deret status di bawah bilah: ailment, buff/debuff, paling banyak 4 lalu +n; Tangkisan Balas sebagai ikon", hud.foe && hud.foe.ids.length === 4 && hud.foe.more === 1 && hud.foe.under && hud.foe.ids.includes("ail_bleed")
    && hud.sora && hud.sora.ids.includes("COUNTER") && hud.none === null, [hud.foe, hud.sora, hud.none]);
  check("Break bos: angka sisa dan tulisan Break −1 / Break −2", hud.minus1.includes("Break −1") && hud.minus1.some((t) => t === hud.left1 + "/" + hud.max) && hud.minus2.includes("Break −2")
    && hud.minus2.some((t) => t === hud.left2 + "/" + hud.max) && hud.left2 === hud.left1 - 2, hud);

  // ------------------------------------------------------------------ 3
  console.log("3. Teks stat (D145)");
  const stat = await ev(async () => {
    const Q = __q, st = Q.fresh(["toma"]), out = {}, get = Sistem.getStatInfo;
    st.roster.sora.statPoints = 3;
    ["might", "agi", "end", "ins", "res"].forEach((k) => { out[k] = get("sora", k); });
    out.tomaIns = get("toma", "ins");
    // Angka "+1 poin" sama dengan stat turunan sesudah poin benar-benar dipasang.
    const a = Sistem.getDerivedStats("sora"); st.roster.sora.stats.end++; const b = Sistem.getDerivedStats("sora"); st.roster.sora.stats.end--;
    out.endStep = [b.maxHp - a.maxHp, b.def - a.def];
    out.rules = AeternaData.STAT_RULES;
    UI.openPanel("character", "STATUS"); await Q.frame();
    out.ui = document.querySelector("#stat-rows").textContent;
    UI.closePanel && UI.closePanel();
    return out;
  });
  const R = stat.rules, join = (i) => i.now.concat(i.next).join(" | ");
  check("Endurance: Max HP, DEF, dan syarat HP minimal " + R.endurance.minHpPct + "%", /Max HP/.test(join(stat.end)) && new RegExp("HP minimal " + R.endurance.minHpPct + "%").test(join(stat.end))
    && stat.end.next[0].includes("Max HP +" + stat.endStep[0]) && stat.end.next[0].includes("DEF +" + stat.endStep[1]), stat.end);
  check("Resolve dan Insight rekan menyebut bonus kelipatan " + R.milestoneStep + " berikutnya", /Resolve \d*0: serangan dasar \+\d FP/.test(join(stat.res)) && /Insight \d*0: CRIT \+/.test(join(stat.tomaIns)), [stat.res, stat.tomaIns]);
  check("Insight Sora tetap persis", J(stat.ins) === J({ now: ["Memperluas cahaya lentera. Membuka sesuatu yang tersembunyi."], next: [] }) && stat.ui.includes(stat.ins.now[0]), stat.ins);
  check("Teks lama yang salah hilang; layar memakai getStatInfo", !/tahan Bleeding|pemulihan FP/.test(stat.ui) && stat.ui.includes(stat.end.next[0]) && !/Racun|Pendarahan|status/.test(join(stat.end)), stat.ui);

  // ------------------------------------------------------------------ 4
  console.log("4. Lebur, Nilai, Tempa (D149, D150)");
  const pasar = await ev(async () => {
    const Q = __q, st = Q.town(), out = {}, M = st.inventory.materials, D = AeternaData;
    const mk = (grade) => Sistem.createGearItem({ slot: "weapon", subtype: "sword", zone: 1, grade, rollUnique: true });
    const click = (re, root) => { const b = [...(root || Q.body()).querySelectorAll("button")].find((x) => new RegExp(re).test(x.textContent)); if (b) b.click(); return Boolean(b); };
    const go = async (t) => { document.querySelector('#market-tabs [data-tab="' + t + '"]').click(); await Q.frame(); };
    UI.openPanel("market"); await Q.frame(); out.town = Q.tabs();
    M.mat_z1_u = 26; M.mat_z1_e = 0;
    const plain = mk("COMMON"); st.inventory.gearBag.push(plain);
    const namedId = Object.keys(D.NAMED_GEAR)[0], named = Object.assign(mk("RARE"), { baseId: namedId, name: "GEAR BERNAMA" });
    st.inventory.gearBag.push(named);
    out.namedQuote = Sistem.getMeltQuote({ uid: named.uid }).ok;
    out.worn = Object.values(st.roster.sora.equip).filter(Boolean).map((g) => Sistem.getMeltQuote({ uid: g.uid || g }).ok);
    await go("LEBUR");
    const text = Q.body().textContent, q1 = Sistem.getMeltQuote({ zone: 1, times: 1 });
    out.mat = [text.includes("biaya " + q1.coins + " K"), q1.coins]; out.namedShown = text.includes("GEAR BERNAMA");
    out.gearButtons = [...Q.body().querySelectorAll("button")].filter((b) => b.textContent === "Lebur").length;
    click("^\\+$"); await Q.frame(); const c0 = st.world.coins; click("^Lebur 2x"); await Q.frame();
    out.melt2 = [M.mat_z1_u, M.mat_z1_e, c0 - st.world.coins];
    // Gear: ditanya dulu; Batal tidak mengubah apa pun, Lanjutkan melebur, dan tab Lebur terbuka lagi.
    const has = () => st.inventory.gearBag.some((g) => g.uid === plain.uid), panel = () => document.querySelector("#panel-confirm");
    click("^Lebur$"); await Q.frame(); out.ask = [Boolean(panel().offsetParent), has(), panel().textContent.includes(plain.name)];
    click("^Batal", panel()); await Q.frame(); out.no = [has(), Boolean(Q.body().offsetParent), Q.tabs().length];
    const u0 = M.mat_z1_u, gain = Sistem.getMeltQuote({ uid: plain.uid }).gives[0].qty;
    click("^Lebur$"); await Q.frame(); click("^Lanjutkan", panel()); await Q.frame(); out.yes = [has(), M.mat_z1_u - u0 === gain, Boolean(Q.body().offsetParent)];

    await go("APPRAISER"); out.empty = Q.body().textContent;
    st.inventory.unappraised.push({ uid: "relik_uji", name: "Relik Belum Dinilai", zone: 1, minGrade: "UNCOMMON" });
    await go("APPRAISER"); const odds = Sistem.getAppraisalOdds("relik_uji"); out.odds = odds; out.relic = Q.body().textContent;
    Q.rng(0); const bag0 = st.inventory.gearBag.length; click("^Nilai \\("); Q.rng(null); await Q.frame();
    const got = st.inventory.gearBag[st.inventory.gearBag.length - 1];
    out.got = [st.inventory.gearBag.length - bag0, got.name, got.grade, (got.uniqueEffects || got.uniques || []).length]; out.gotUi = (Q.body().querySelector(".market-got") || {}).textContent;

    M.mat_z1_u = 99; M.mat_z1_e = 99; st.world.coins = 9999;
    await go("TEMPA");
    const row = (g) => [...Q.body().querySelectorAll(".forge-item")].find((li) => li.textContent.indexOf(g) === 0);
    out.unc = row("Uncommon").textContent; out.rare = row("Rare").textContent;
    row("Rare").querySelector(".fx-toggle").click(); await Q.frame();
    out.pool = [...row("Rare").querySelectorAll(".fx-pool li")].map((l) => l.textContent); out.poolWant = D.UNIQUE_EFFECTS.weapon.map((e) => e.label);
    [...row("Rare").querySelectorAll("button")].find((b) => b.textContent === "Tempa").click(); await Q.frame();
    out.forged = (Q.body().querySelector(".market-got") || {}).textContent; out.forgedName = st.inventory.gearBag[st.inventory.gearBag.length - 1].name;
    // Bahan yang benar-benar dipakai (uses): Epic Zona 4 (zona pertama penempa kota bisa Epic) dengan material L Zona 3.
    const zone0 = st.world.zone; st.world.zone = 4; Object.assign(M, { mat_z4_u: 99, mat_z4_e: 99, mat_z3_l: 5, mat_z4_l: 0 });
    const chk = Sistem.canForgeGear("EPIC");
    out.uses = chk.ok ? chk.uses : chk; out.lName = AeternaData.helpers.getMaterialName("mat_z3_l");
    await go("TEMPA"); out.epic = (row("Epic") || {}).textContent;
    st.world.zone = zone0;
    // Di luar kota: Lebur dan Tempa hilang, Nilai tetap ada.
    st.world.floor = 3; st.world.locationType = "FIELD"; UI.openPanel("market"); await Q.frame(); out.field = [Sistem.isForgeLocation(), Q.tabs()];
    return out;
  });
  check("Tab Lebur dan Tempa hanya di kota, Nilai selalu ada", ["APPRAISER", "TEMPA", "LEBUR"].every((t) => pasar.town.includes(t)) && pasar.field[0] === false && pasar.field[1].includes("APPRAISER") && !pasar.field[1].includes("LEBUR") && !pasar.field[1].includes("TEMPA"), [pasar.town, pasar.field]);
  check("Lebur material: biaya dari getMeltQuote, 2x = 16 U dan 500 koin menjadi 2 E", pasar.mat[0] && pasar.mat[1] === 250 && J(pasar.melt2) === "[10,2,500]", [pasar.mat, pasar.melt2]);
  check("Gear bernama dan gear terpasang tidak ditawarkan", pasar.namedQuote === false && !pasar.namedShown && pasar.gearButtons === 1 && pasar.worn.length > 0 && pasar.worn.every((x) => x === false), pasar);
  check("Melebur gear selalu ditanya: Batal tidak mengubah apa pun, Lanjutkan melebur", pasar.ask.every(Boolean) && pasar.no[0] && pasar.no[1] && !pasar.yes[0] && pasar.yes[1] && pasar.yes[2], [pasar.ask, pasar.no, pasar.yes]);
  check("Nilai kosong memakai kalimat kartu", pasar.empty.includes("Belum ada relik. Musuh elite dan mini bos bisa menjatuhkannya."), pasar.empty);
  check("Relik menampilkan biaya dan kemungkinan hasil (jumlah 100%)", pasar.odds.ok && pasar.odds.grades.reduce((a, g) => a + g.pct, 0) === 100 && pasar.relic.includes("biaya " + pasar.odds.cost + " K") && pasar.odds.grades.every((g) => pasar.relic.includes(g.pct + "% ")), [pasar.odds, pasar.relic]);
  check("Sesudah dinilai: nama, stat, dan efeknya tampil", pasar.got[0] === 1 && pasar.gotUi && pasar.gotUi.includes(pasar.got[1]) && /\+\d/.test(pasar.gotUi) && /Efek:|Tanpa efek/.test(pasar.gotUi), [pasar.got, pasar.gotUi]);
  check("Tempa: Rare 'Mendapat 1 efek acak' dengan daftar UNIQUE_EFFECTS, Uncommon 'Tanpa efek'", /Mendapat 1 efek acak/.test(pasar.rare) && /Tanpa efek/.test(pasar.unc) && pasar.pool.length > 3 && J(pasar.pool) === J(pasar.poolWant), [pasar.rare, pasar.unc, pasar.pool]);
  check("Hasil tempa menampilkan nama, stat, dan efek", pasar.forged && pasar.forged.includes(pasar.forgedName) && /ATK \+\d/.test(pasar.forged) && /Efek:/.test(pasar.forged), pasar.forged);
  check("Tempa Epic menampilkan material L zona di bawahnya yang benar-benar dipakai", Array.isArray(pasar.uses) && pasar.uses.some((m) => m.id === "mat_z3_l") && !pasar.uses.some((m) => m.id === "mat_z4_l")
    && pasar.epic.includes(pasar.uses.find((m) => m.id === "mat_z3_l").qty + " " + pasar.lName), [pasar.uses, pasar.lName, pasar.epic]);

  // ------------------------------------------------------------------ 5
  console.log("5. Dua koreksi");
  const kor = await ev(() => {
    const Q = __q, T = Q.T, D = AeternaData, out = { melt: D.MELT_CONFIG.material.coinPerZone };
    Q.fresh(["toma"]);
    const one = (opt) => { Object.assign(Sistem.state.world, opt); const B = Q.fight([{ speciesId: "mon_z1_wolf", tier: "ELITE", level: 11 }], opt), e = B.enemies[0]; return { hp: e.maxHp, atk: e.baseAtk, def: e.baseDef, spd: e.baseSpd, zone: e.zone }; };
    out.f10 = one({ floor: 10, zone: 1 }); out.f11 = one({ floor: 11, zone: 2 });
    // Lewat peta: zona Labirin 1, elite di sana satu level di atas lantainya.
    out.map = [AeternaMaps.labyrinth_l10.zone, AeternaMaps.labyrinth_l10.floor];
    Object.assign(Sistem.state.world, { floor: 10, zone: 1 });
    const B = Q.fight([{ speciesId: "mon_z1_wolf", tier: "ELITE", level: 11 }], { floor: 10 });
    Q.rng(0); T.killEnemies(); Q.rng(null);
    out.drops = B.drops.filter((d) => d.type === "material").map((d) => d.id);
    return out;
  });
  check("Melebur material 250 koin x zona", kor.melt === 250, kor.melt);
  check("Elite level 11 di Lantai 10 = Zona 1: level dan kekuatan dasar tetap, hanya suku zona yang berubah", J(kor.map) === "[1,10]" && kor.f10.zone === 1 && kor.f11.zone === 2 && kor.f10.hp < kor.f11.hp && kor.f10.atk === kor.f11.atk && kor.f10.def === kor.f11.def, kor);
  check("Elite Lantai 10 menjatuhkan mat_z1_e, bukan mat_z2_e", kor.drops.length > 0 && kor.drops.every((d) => d === "mat_z1_e"), kor.drops);

  const err = await pool.errors();
  check("tanpa galat di konsol", !err.length, err.slice(0, 3));
  await pool.close();
  console.log("\n" + (total - gagal) + "/" + total + " lulus");
  process.exit(gagal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
