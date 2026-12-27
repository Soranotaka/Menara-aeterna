/* Uji otomatis pose tumbang (D129). Kode game asli; hanya pemicu adegan peta yang dimatikan. Yang digambar
 * dibaca dari panggilan kanvas laga (drawImage, ellipse, arc, fill) pada satu frame.
 * Jalankan dari akar repo:  node tests/tumbang_uji.js [--foto berkas.png]
 */
"use strict";
const fs = require("fs");
const path = require("path");
const U = require("./pe10a_ukur.js");
const J = JSON.stringify;

const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}
const eq = (name, got, want) => check(name, J(got) === J(want), { got, want });

function helpers() {
  const T = Tempur._test, B = T.B, J = window.J = JSON.stringify;
  const wait = (f, what) => new Promise((ok, no) => { let n = 0; const t = setInterval(() => { if (f()) { clearInterval(t); ok(); } else if (n++ > 400) { clearInterval(t); no(new Error("lama: " + what)); } }, 25); });
  const H = window.__t = { T, wait, finished: [] };
  Cerita.trigger = (ev, done) => { setTimeout(() => done({ played: false }), 0); };
  Cerita.checkQuestTriggers = (done) => { setTimeout(() => done({ played: false }), 0); };
  H.fresh = (party, mode) => {
    Tempur.stop(); Sistem.newGame(mode || "STANDARD");
    const ids = party || ["sora", "toma", "nata"];
    ids.forEach((id) => { if (id !== "sora") Sistem.recruitCompanion(id); });
    if (ids.length > 1) Sistem.setActiveParty(ids, "DUNGEON");
    H.finished.length = 0;
  };
  H.fight = async (extra) => {
    Tempur.start(Object.assign({ zone: 1, floor: 3, canFlee: true, enemies: [{ speciesId: "mon_z1_wolf", level: 3 }, { speciesId: "mon_z1_wolf", level: 3 }] }, extra || {}),
      (r) => H.finished.push(r && r.outcome));
    T.manual(true);
    await H.sheets();
  };
  H.all = () => B.allies.concat(B.benchedAllies, B.downed);
  H.u = (id) => H.all().find((x) => x.id === id);
  H.kill = (...ids) => ids.forEach((id) => { T.damage(H.u(id), 9999999); });
  // Semua lembar (tempur dan biasa) sudah termuat.
  H.sheets = () => wait(() => H.all().every((u) => T.getRiseSheet({ side: "ALLY", id: u.id, riseUntil: B.time + 9 }) && T.getUnitSheet(u)) && B.enemies.every((e) => T.getUnitSheet(e)), "lembar");
  const raf = () => new Promise((ok) => requestAnimationFrame(() => ok()));
  // Satu frame: urutan unit yang digambar dan caranya.
  H.frame = async () => {
    await raf();
    const c = B.ctx, log = [], keep = {};
    ["drawImage", "ellipse", "arc", "fill", "fillRect"].forEach((k) => {
      keep[k] = c[k];
      c[k] = function (...a) {
        if (k === "drawImage" && a.length === 9 && /char_|mon_/.test(a[0].src || "")) {
          const cell = a[0].naturalWidth / 4;
          log.push({ k, file: a[0].src.split("/").pop(), row: a[2] / cell, col: a[1] / cell, x: a[5] + a[7] / 2, y: a[6] + a[8], alpha: Math.round(c.globalAlpha * 100) / 100 });
        } else if (k === "ellipse") log.push({ k, x: a[0], rx: Math.round(a[2]), alpha: Math.round(c.globalAlpha * 100) / 100 });
        else if (k === "arc") log.push({ k, r: a[2] });
        else if (k === "fill") log.push({ k, alpha: Math.round(c.globalAlpha * 100) / 100 });
        else if (k === "fillRect" && a[3] === 6) log.push({ k: "hp", w: a[2] });
        return keep[k].apply(this, a);
      };
    });
    await raf();
    Object.assign(c, keep);
    return log;
  };
  // Gambar satu anggota pada frame: [berkas, baris, kolom, alpha] atau null.
  H.drawn = (log, id) => { const d = log.find((e) => e.k === "drawImage" && e.file.indexOf("char_" + id) === 0); return d ? [d.file, d.row, d.col, d.alpha] : null; };
  H.hpBars = (log) => log.filter((e) => e.k === "hp").length;
  H.order = () => B.ctbTokens.map((t) => [t.unit.uid, Math.round(t.av * 1000)]);
}

const DOWN = (id) => ["char_" + id + "_battle.webp", 3, 2, 1];

(async () => {
  const pool = await U.openPool(1), ev = (fn, a) => pool.run(fn, a === undefined ? null : a);
  await ev(helpers);

  console.log("1. Tumbang di laga: tergeletak di tempatnya");
  const s1 = await ev(async () => {
    const H = __t, B = H.T.B, out = {};
    H.fresh(); await H.fight();
    const t = H.u("toma"), place = [t.homeX, t.homeY];
    let log = await H.frame(); const up = H.drawn(log, "toma"); out.before = [up[0], H.hpBars(log), up[1], up[3]];
    H.kill("toma"); H.T.step(2000, 10); log = await H.frame();
    out.down = H.drawn(log, "toma"); out.place = J([t.homeX, t.homeY]) === J(place) && Math.abs(t.x - place[0]) < 1; out.hp = H.hpBars(log);
    // Yang tergeletak digambar sebelum semua unit yang berdiri (termasuk yang posisinya lebih di belakang).
    out.order = log.filter((e) => e.k === "drawImage").map((e) => e.file.split("_")[1]);
    H.kill("sora", "nata"); H.T.nextTurn(); log = await H.frame();
    out.wipe = [B.phase, H.drawn(log, "sora"), H.drawn(log, "toma"), H.drawn(log, "nata"), H.hpBars(log)];
    return out;
  });
  // Berdiri = baris siaga (0) di lembar tempur, tidak pudar (P0 5.2).
  eq("Sebelum tumbang: pose siaga, bilah HP tergambar", [s1.before[0], s1.before[1] > 0, s1.before[2], s1.before[3]], ["char_toma_battle.webp", true, 0, 1]);
  eq("Tumbang: lembar tempur baris 4 kolom 3", s1.down, DOWN("toma"));
  check("Tetap di tempatnya", s1.place);
  check("Tanpa bilah HP", s1.hp < s1.before[1], [s1.hp, s1.before[1]]);
  eq("Yang tergeletak digambar paling bawah", s1.order[0], "toma");
  eq("Seluruh regu kalah: semua tetap tergeletak", s1.wipe.slice(0, 4), ["ENDED", DOWN("sora"), DOWN("toma"), DOWN("nata")]);

  console.log("2. Sudah tumbang saat laga dimulai");
  const s2 = await ev(async () => {
    const H = __t, T = H.T, B = T.B, out = {};
    const snap = () => [B.allies.map((a) => a.id), H.order(), B.enemies.map((e) => [e.maxHp, e.maxBreak, e.slots]), B.isSolo];
    const real = crypto.getRandomValues;
    const seed = () => { let x = 7; crypto.getRandomValues = (a) => { for (let i = 0; i < a.length; i++) a[i] = x = (Math.imul(x, 48271) >>> 0) || 1; return a; }; };
    H.fresh(["sora", "toma"]); seed(); await H.fight(); const two = snap();
    H.fresh(); Sistem.state.roster.nata.hp = 0; seed(); await H.fight(); const ko = snap();
    crypto.getRandomValues = real;
    out.same = [J(two) === J(ko), two, ko];
    let log = await H.frame(); const n = H.u("nata");
    out.down = H.drawn(log, "nata"); out.first = log.find((e) => e.k === "drawImage").file.split("_")[1];
    out.slot = new Set(H.all().map((u) => u.homeX + "," + u.homeY)).size; out.state = [B.downed.map((u) => u.id), n.alive, n.hp, Sistem.state.roster.nata.hp];
    const targets = new Set(); for (let i = 0; i < 300; i++) targets.add(T.chooseEnemyTarget(B.enemies[0], {}).id);
    out.targets = [...targets].sort();
    T.killEnemies(); await H.wait(() => H.finished.length, "selesai");
    out.after = [H.finished[0], Sistem.state.roster.nata.hp];
    return out;
  });
  check("Sasaran, giliran, dan skala sama dengan regu tanpa dia", s2.same[0], s2.same);
  eq("Digambar tergeletak", s2.down, DOWN("nata"));
  eq("Digambar paling bawah, di slot sendiri", [s2.first, s2.slot], ["nata", 3]);
  eq("Hanya tampilan: di luar B.allies, HP tetap 0", s2.state, [["nata"], false, 0, 0]);
  eq("Bukan sasaran musuh", s2.targets, ["sora", "toma"]);
  eq("Sesudah menang: tetap KO", s2.after, ["WIN", 0]);

  console.log("3. Ulangi dan Mundur");
  const s3 = await ev(async () => {
    const H = __t, T = H.T, B = T.B, out = {};
    const btn = (re) => [...document.querySelectorAll("#battle-actions button")].find((b) => re.test(b.textContent));
    H.fresh(); Sistem.state.roster.nata.hp = 0; await H.fight(); H.kill("sora", "toma"); T.nextTurn();
    await H.wait(() => btn(/^Ulangi/), "pilihan"); let log = await H.frame();
    out.choice = [H.drawn(log, "sora"), H.drawn(log, "toma"), H.drawn(log, "nata"), !!btn(/^Mundur/)];
    await H.wait(() => !btn(/^Ulangi/).disabled, "tombol aktif"); // tombol baru aktif ±1 detik sesudah layar kalah (P0 5.9f)
    btn(/^Ulangi/).click(); T.manual(true); await H.sheets(); log = await H.frame();
    out.retry = [H.drawn(log, "sora").slice(0, 2), H.drawn(log, "toma").slice(0, 2), H.drawn(log, "nata"), B.allies.map((a) => a.alive), B.downed.length];
    return out;
  });
  eq("Layar Ulangi/Mundur: ketiganya tergeletak", s3.choice, [DOWN("sora"), DOWN("toma"), DOWN("nata"), true]);
  eq("Sesudah Ulangi: kembali seperti awal laga", s3.retry, [["char_sora_battle.webp", 0], ["char_toma_battle.webp", 0], DOWN("nata"), [true, true], 1]);

  console.log("4. Tanpa lembar tempur; tanpa penanda, aura, kilau");
  const s4 = await ev(async () => {
    const H = __t, T = H.T, B = T.B, out = {};
    H.fresh(); await H.fight(); H.kill("toma"); H.T.step(2000, 10);
    const t = H.u("toma"), bat = T.getRiseSheet({ side: "ALLY", id: "toma", riseUntil: B.time + 9 }), old = T.getUnitSheet(t);
    const mine = (log) => log.filter((e) => e.k === "ellipse" && e.x === t.x);
    B.activeUnit = t; t.glint = 0.15; let log = await H.frame();
    out.marks = [mine(log).map((e) => e.rx), log.filter((e) => e.k === "arc" && e.r === 7).length];
    B.activeUnit = null; t.glint = 0;
    bat.loaded = false; log = await H.frame(); out.faded = H.drawn(log, "toma");
    old.failed = true; old.loaded = false; log = await H.frame();
    const at = log.findIndex((e) => e.k === "ellipse" && e.x === t.x), sh = log.slice(at + 1);
    out.proc = [H.drawn(log, "toma"), sh.slice(0, sh.findIndex((e) => e.k === "ellipse")).slice(1).filter((e) => e.k === "fill").map((e) => e.alpha)];
    bat.loaded = true; old.failed = false; old.loaded = true;
    return out;
  });
  eq("Hanya bayangan: tanpa penanda giliran, aura, kilau", s4.marks, [[54], 0]);
  check("Lembar tempur belum termuat: gambar lama dipudarkan", J([s4.faded[0], s4.faded[3]]) === '["char_toma.png",0.4]', s4.faded);
  check("Tanpa lembar sama sekali: prosedural dipudarkan", s4.proc[0] === null && s4.proc[1].length > 1 && s4.proc[1].every((a) => a === 0.4), s4.proc);

  console.log("5. Dibangkitkan");
  const s5 = await ev(async () => {
    const H = __t, T = H.T, B = T.B, out = {};
    H.fresh(); Sistem.state.inventory.pouch.revive_item = 1; await H.fight(); H.kill("toma");
    B.ctbTokens.forEach((k) => { k.av = k.unit.id === "sora" ? 0 : 500; }); T.nextTurn(); T.useItem("sora", "revive_item", "toma");
    let log = await H.frame(); out.rise = H.drawn(log, "toma");
    T.step(2000, 10); log = await H.frame(); out.after = H.drawn(log, "toma").slice(0, 2); out.turn = B.ctbTokens.filter((k) => k.unit.id === "toma").length;
    return out;
  });
  eq("Pose bangkit tetap jalan", s5.rise, ["char_toma_battle.webp", 3, 3, 1]);
  eq("Lalu pose siaga dan mendapat giliran", [s5.after, s5.turn], [["char_toma_battle.webp", 0], 1]);

  console.log("6. Musuh tidak berubah");
  const s6 = await ev(async () => {
    const H = __t, T = H.T, B = T.B, out = {};
    const wolves = (log) => log.filter((e) => e.k === "drawImage" && /^mon_/.test(e.file));
    H.fresh(); await H.fight(); T.step(100, 10); T.damage(B.enemies[0], 9999999);
    T.step(700, 10); let log = await H.frame(); out.dying = wolves(log).map((e) => e.alpha).sort();
    T.step(500, 10); log = await H.frame(); out.gone = wolves(log).length;
    H.fresh(["sora"]); Tempur.start({ zone: 1, floor: 3, duel: { limitPct: 10 }, enemies: [{ speciesId: "mon_z1_raider", tier: "MINI_BOSS", level: 3 }] }, () => {}); T.manual(true); await H.sheets();
    B.enemies[0].alive = false; B.enemies[0].deathT = B.time - 2; log = await H.frame(); out.duel = [B.downed.length, wolves(log).length];
    return out;
  });
  check("Musuh kalah memudar lalu hilang", s6.dying.length === 2 && s6.dying[0] > 0 && s6.dying[0] < 1 && s6.dying[1] === 1 && s6.gone === 1, s6);
  eq("Lawan duel yang kalah tetap hilang; duel tanpa rekan tergeletak", s6.duel, [0, 0]);

  const foto = process.argv.indexOf("--foto");
  if (foto > 0) {
    const data = await ev(async () => {
      const H = __t; H.fresh(); await H.fight(); H.kill("toma"); H.T.step(3000, 10);
      H.T.B.ctbTokens.forEach((k) => { k.av = k.unit.id === "sora" ? 0 : 500; }); H.T.nextTurn(); await H.frame(); await H.frame();
      return H.T.B.canvas.toDataURL("image/png");
    });
    fs.writeFileSync(path.resolve(process.argv[foto + 1]), Buffer.from(data.split(",")[1], "base64"));
  }

  const errs = await pool.errors();
  eq("Tanpa galat konsol", errs, []);
  await pool.close();
  const bad = results.filter((r) => !r.ok);
  console.log("\n" + (results.length - bad.length) + "/" + results.length + " lulus");
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
