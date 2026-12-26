/* Uji kartu Keseimbangan (D132 hpMult Kepala Lantai 9, D133 durasi BLIND / WOUNDED / penurun ATK). Modul asli.
 * Jalankan dari akar repo:  node tests/keseimbangan_uji.js
 */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".mp4": "video/mp4" };
let fails = 0, total = 0;
const check = (name, ok, info) => { total++; if (!ok) fails++; console.log((ok ? "  LULUS " : "  GAGAL ") + name + (ok ? "" : "  -> " + JSON.stringify(info))); };

(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html"));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 360, height: 760 }, serviceWorkers: "block" })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => localStorage.setItem("aeterna_pwa_settings", JSON.stringify({ tutorial: false })));
  await page.goto("http://127.0.0.1:" + srv.address().port + "/");
  await page.waitForFunction(() => window.Sistem && window.Tempur && window.AeternaData && window.AeternaStory !== undefined);
  await page.evaluate(() => { Sistem.newGame("STANDARD"); });

  // Isian laga diambil dari naskah dan peta asli.
  const src = fs.readFileSync(path.join(ROOT, "js/cerita_arc2.js"), "utf8");
  const scene = (id) => { const i = src.indexOf('"' + id + '": ['); return src.slice(i, src.indexOf("\n  ],", i)); };
  const spec = (id) => (scene(id).match(/\{ (?:speciesId|bossId|duelistId)[^}]*\}/g) || []).map((s) => eval("(" + s + ")"));
  const f9 = spec("z1_f9_crisis_battle"), f7 = spec("z1_f7_mboss_intro");

  const r = await page.evaluate(({ f9, f7 }) => {
    const T = Tempur._test, out = {};
    const realRV = crypto.getRandomValues.bind(crypto);
    const start = (enemies, party) => {
      Sistem.state.world.activeParty = party || ["sora"];
      Tempur.start({ devTest: true, zone: 1, floor: 9, canFlee: false, enemies: JSON.parse(JSON.stringify(enemies)) }, () => {});
      T.manual(true);
      return T.B;
    };
    const lead = (enemies, party) => { const e = start(enemies, party).enemies; const o = { maxHp: e[0].maxHp, hpMult: e[0].hpMult, maxBreak: e[0].maxBreak, n: e.length }; Tempur.stop(); return o; };
    out.f9 = lead(f9, ["sora", "toma"]);
    out.f9tanpa = lead(f9.map((x) => { const y = Object.assign({}, x); delete y.hpMult; return y; }), ["sora", "toma"]);
    out.f7 = lead(f7, ["sora", "kensei", "nata"]);
    out.tierHp = AeternaData.ENEMY_TIER_DEFAULTS.MINI_BOSS.hpMult;

    const foe = [{ speciesId: "mon_z1_raider", level: 8 }];
    // Terasa di berapa aksi korban: status dibaca sesudah proses awal giliran (saat korban beraksi).
    const active = (u, key) => key === "ATK" || key === "DEF" || key === "ATKUP"
      ? u.buffs.some((b) => b.stat === (key === "DEF" ? "DEF" : "ATK") && (key === "ATKUP" ? b.pct > 0 : b.pct < 0))
      : u.ailments.some((a) => a.type === key);
    const apply = (u, key) => {
      if (key === "ATK" || key === "DEF" || key === "ATKUP") {
        const ef = { tag: key === "ATKUP" ? "BUFF" : "DEBUFF", stat: key === "DEF" ? "DEF" : "ATK", pct: key === "ATKUP" ? 15 : -15 };
        window.__apply(u, ef);
      } else { crypto.getRandomValues = (a) => { a[0] = 0; return a; }; T.applyAilment(u, key, 100, 3); crypto.getRandomValues = realRV; }
    };
    const count = (u, key) => { let n = 0; while (n < 9) { T.startTurn(u); if (!active(u, key)) break; n++; } return n; };
    // Buff / debuff lewat jalur asli: efek jurus yang mengenai korban lewat skill uji.
    window.__apply = (u, ef) => {
      const B = T.B, a = B.allies[0], id = "uji_efek";
      AeternaData.SKILLS[id] = { id, owner: a.id, name: "Uji", kind: "ACTIVE", fpCost: 0, cd: 0, effects: [Object.assign({ turns: 2, target: u.side === "ENEMY" ? "ENEMY" : "SELF" }, ef)] };
      T.skillGraded(a.id, id, 0, "AUTO");
      delete AeternaData.SKILLS[id];
    };
    out.durasi = {};
    ["BLIND", "WOUNDED", "ATK", "BLEED", "POISON", "DEF", "ATKUP"].forEach((key) => {
      out.durasi[key] = ["ENEMY", "ALLY"].map((side) => {
        const B = start(foe), u = side === "ENEMY" ? B.enemies[0] : B.allies[0];
        u.hp = u.maxHp = 100000;
        apply(u, key);
        const n = count(u, key);
        // Kena ulang sesudah satu aksi: hitungan penuh lagi, satu entri saja.
        apply(u, key); T.startTurn(u); apply(u, key);
        const entries = u.ailments.filter((x) => x.type === key).length + u.buffs.filter((x) => x.stat === (key === "DEF" ? "DEF" : "ATK") && (key === "ATK" || key === "DEF" || key === "ATKUP")).length;
        const ulang = count(u, key);
        Tempur.stop();
        return { n, ulang, entries };
      });
    });
    // Giliran bangkit dari Broken dihitung.
    out.broken = ["BLIND", "WOUNDED", "ATK"].map((key) => {
      const B = start(f9, ["sora", "toma"]), u = B.enemies[0];
      T.forceBroken(u); apply(u, key);
      const wasBroken = u.broken;
      B.ctbTokens.forEach((t) => { t.av = t.unit === u ? 0 : 1000; });
      T.nextTurn();
      const o = { wasBroken, pulih: !u.broken, sisa: count(u, key) };
      Tempur.stop();
      return o;
    });
    // Obat.
    out.obat = [["antidote", "BLIND"], ["bandage", "WOUNDED"]].map(([item, type]) => {
      const B = start(foe), a = B.allies[0];
      Sistem.state.inventory.meds = Sistem.state.inventory.meds || {};
      apply(a, type);
      const before = active(a, type);
      T.useItem(a.id, item, a.id);
      const o = { item, before, after: active(a, type), log: document.getElementById("battle-log").textContent };
      Tempur.stop();
      return o;
    });
    return out;
  }, { f9, f7 });

  check("Lantai 9: Kepala hpMult 1,00, Break 5, dua anak buah", r.f9.hpMult === 1 && r.f9.maxBreak >= 5 && r.f9.n === 3, r.f9);
  check("Lantai 9: HP = bawaan tingkat / 1,30", r.tierHp === 1.3 && Math.abs(r.f9.maxHp * 1.3 - r.f9tanpa.maxHp) <= 1, [r.tierHp, r.f9, r.f9tanpa]);
  check("Lantai 7: Kepala tetap bawaan tingkat 1,30", r.f7.hpMult === 1.3, r.f7);
  check("Hanya laga Lantai 9 yang ber-hpMult di naskah Arc 2", (src.match(/hpMult/g) || []).length === 1, src.match(/.*hpMult.*/g));
  ["BLIND", "WOUNDED", "ATK"].forEach((k) => ["musuh", "regu"].forEach((s, i) => {
    const x = r.durasi[k][i];
    check(k + " (" + s + "): 2 aksi, kena ulang penuh lagi tanpa menumpuk", x.n === 2 && x.ulang === 2 && x.entries === 1, x);
  }));
  // Perilaku lama: hitungan turun di awal giliran pertama.
  const lama = { BLEED: 2, POISON: 2, DEF: 1, ATKUP: 1 };
  Object.keys(lama).forEach((k) => ["musuh", "regu"].forEach((s, i) => {
    const x = r.durasi[k][i];
    check(k + " (" + s + "): tidak berubah (" + lama[k] + " aksi)", x.n === lama[k] && x.ulang === lama[k], x);
  }));
  r.broken.forEach((x, i) => check(["BLIND", "WOUNDED", "ATK"][i] + ": giliran bangkit dari Broken dihitung (sisa 1 aksi)", x.wasBroken && x.pulih && x.sisa === 1, x));
  r.obat.forEach((x) => check(x.item + " masih menghapus", x.before && !x.after, x));
  check("Tanpa galat konsol", !errors.length, errors);

  await browser.close(); srv.close();
  console.log("\n" + (total - fails) + "/" + total + " lulus");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
