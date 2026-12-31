/* Uji kartu RU-1: gaya "Panel Sistem", Menu, Tas, layar Karakter (v3.13-86).
 * Playwright 360x760. Jalankan dari akar repo:  node tests/ru1_uji.js
 * Tangkapan layar (opsional):  RU1_SHOTS=<folder> node tests/ru1_uji.js
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const SHOTS = process.env.RU1_SHOTS || "";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".mp3": "audio/mpeg", ".mp4": "video/mp4" };
const J = JSON.stringify;
const results = [];
function check(name, cond, info) {
  results.push(!!cond);
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}
const eq = (name, got, want) => check(name, J(got) === J(want), { got, want });

(async () => {
  const srv = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: SHOTS ? 2 : 1, serviceWorkers: "block" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text() + " " + (m.location().url || "")); });
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("dialog", (d) => d.accept());
  const ev = (fn, a) => page.evaluate(fn, a);
  const wait = (ms) => page.waitForTimeout(ms);
  const shot = async (name) => { if (SHOTS) { await ev(() => { document.getElementById("toast-root").innerHTML = ""; }); await wait(350); await page.screenshot({ path: path.join(SHOTS, name + ".png") }); } };
  await page.goto("http://127.0.0.1:" + srv.address().port + "/index.html");
  await page.waitForFunction(() => window.UI && window.Sistem && window.Roaming);

  // Lebar isi yang melewati layar: halaman dan lembar panel tidak boleh bergulir mendatar; tidak ada tombol terpotong.
  const overflow = () => ev(() => {
    const bad = [];
    [document.documentElement, document.getElementById("app"), document.getElementById("sheet-body")].forEach((el) => {
      if (el && el.scrollWidth > el.clientWidth) bad.push((el.id || el.tagName) + " " + el.scrollWidth + ">" + el.clientWidth);
    });
    document.querySelectorAll("#sheet-body button").forEach((b) => {
      if (!b.offsetParent || b.closest("#char-picker, #skill-branches, .tabs")) return;
      const r = b.getBoundingClientRect();
      if (r.left < 0 || r.right > innerWidth || b.scrollWidth > b.clientWidth + 1) bad.push("tombol " + b.textContent);
    });
    return bad;
  });
  const small = () => ev(() => {
    const bad = [];
    const roots = [...document.querySelectorAll("#sheet-body .panel")].filter((p) => p.offsetParent);
    roots.forEach((root) => {
      root.querySelectorAll("button").forEach((b) => {
        const r = b.getBoundingClientRect();
        if (b.offsetParent && (r.height < 43.5 || r.width < 43.5)) bad.push("tombol " + b.textContent + " " + Math.round(r.width) + "x" + Math.round(r.height));
      });
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const el = w.currentNode.parentElement;
        if (w.currentNode.data.trim() && el.offsetParent && parseFloat(getComputedStyle(el).fontSize) < 14) bad.push("teks " + w.currentNode.data);
      }
    });
    return bad;
  });

  console.log("A. Mode pengembang (E)");
  const tesShown = () => ev(() => Boolean(document.getElementById("dev-toggle").offsetParent));
  const tap = async (n) => { for (let i = 0; i < n; i++) await page.click("#title-ver"); };
  check("TES tersembunyi secara bawaan", !(await tesShown()));
  await tap(4);
  check("4 ketukan belum cukup", !(await tesShown()));
  await tap(1);
  eq("5 ketukan: TES tampil dan tersimpan", [await tesShown(), await ev(() => localStorage.getItem("aeterna_pwa_dev"))], [true, "1"]);
  await page.reload();
  await page.waitForFunction(() => window.UI && window.Sistem && window.Roaming);
  check("tetap menyala sesudah dimuat ulang", await tesShown());
  await page.click("#dev-toggle");
  const dev = await ev(() => [...document.querySelectorAll("#dev-panel button")].map((b) => b.textContent));
  check("TES berisi Ke kota dan Jelajahi (sementara)", dev.includes("Ke kota") && dev.includes("Jelajahi (sementara)"), dev);
  await tap(5);
  eq("5 ketukan lagi: mati, panel ikut tertutup", await ev(() => [localStorage.getItem("aeterna_pwa_dev"), document.getElementById("dev-toggle").hidden, document.getElementById("dev-panel").hidden]), [null, true, true]);

  console.log("B. Tanpa permainan dan alias");
  const noRun = await ev(() => {
    const out = [];
    [["character"], ["character", "GEAR"], ["character", "SKILL"], ["party"], ["party", "SORA"], ["skills"], ["gear"], ["quickmenu"], ["quest", "VIEW"], ["settings"], ["explore"], ["warp"], ["inn"], ["market"]].forEach((v) => {
      try { UI.openPanel(v[0], v[1]); } catch (e) { out.push(v + ": " + e.message); }
    });
    try {
      UI.openPanel("quickmenu");
      document.querySelectorAll("#panel-quickmenu .tile")[3].click();
    } catch (e) { out.push("Simpan: " + e.message); }
    UI.closeModal();
    return [out, Sistem.state, localStorage.getItem("aeterna_pwa_save_v3")];
  });
  eq("semua panel terbuka tanpa galat, tanpa state, tanpa save", noRun, [[], null, null]);
  eq("previewEquip dan getSoraStyleInfo tanpa permainan", await ev(() => [Sistem.previewEquip("sora", "x"), Sistem.getSoraStyleInfo()]),
    [{ ok: false, message: "Tidak ada permainan aktif.", before: null, after: null }, null]);

  // Peta kota sungguhan di belakang panel.
  await ev(() => {
    Cerita.trigger = (e, done) => setTimeout(() => done({ played: false }), 0);
    Cerita.checkQuestTriggers = (done) => setTimeout(() => done({ played: false }), 0);
    Sistem.newGame("STANDARD");
    UI.switchScreen("TOWN");
  });
  await wait(700);
  const visible = () => ev(() => [...document.querySelectorAll("#sheet-body .panel")].filter((p) => p.offsetParent).map((p) => p.id));
  const charView = () => ev(() => ({ who: document.querySelector("#char-picker .on").dataset.char, tab: document.querySelector("#char-tabs .on").dataset.tab,
    shown: [...document.querySelectorAll(".char-tab")].filter((x) => x.offsetParent).map((x) => x.dataset.charTab) }));
  const openChar = async (name, tab) => { await ev(([n, t]) => UI.openPanel(n, t), [name, tab]); return charView(); };
  eq("alias skills = Karakter tab Skill", await openChar("skills"), { who: "sora", tab: "SKILL", shown: ["SKILL"] });
  eq("alias party = Karakter tab Status", await openChar("party"), { who: "sora", tab: "STATUS", shown: ["STATUS"] });
  eq("hanya panel Karakter yang tampil", await visible(), ["panel-character"]);
  eq("hasPanel untuk alias", await ev(() => ["party", "skills", "character", "quickmenu", "gear"].map((n) => UI.hasPanel(n))), [true, true, true, true, true]);
  eq("panel dan layar lama hilang", await ev(() => ["panel-party", "panel-skills", "screen-town"].filter((id) => document.getElementById(id))), []);

  console.log("C. Fungsi baca Sistem (F)");
  const pure = await ev(() => {
    const st = Sistem.state, out = [];
    const shield = Sistem.createGearItem({ slot: "offhand", subtype: "shield", zone: 1, grade: "RARE", uniqueEffect: "ue_acc_parry" });
    const sword = Sistem.createGearItem({ slot: "weapon", subtype: "sword", zone: 1, grade: "RARE", uniqueEffect: "ue_wpn_crit" });
    const acc = Sistem.createGearItem({ slot: "acc", subtype: "acc", zone: 1, grade: "UNCOMMON" });
    st.inventory.gearBag.push(shield, sword, acc);
    st.roster.sora.skills.sora_style_free = 2; st.roster.sora.skills.sora_style_shield = 3;
    Sistem.save();
    const look = () => JSON.stringify([Sistem.state, localStorage.getItem("aeterna_pwa_save_v3")]);
    const a = look();
    const free = Sistem.getSoraStyleInfo();
    const pv = [shield, sword, acc].map((g) => Sistem.previewEquip("sora", g.uid));
    const bad = [Sistem.previewEquip("toma", shield.uid), Sistem.previewEquip("sora", "tidak_ada"), Sistem.previewEquip("x", sword.uid)];
    out.push(look() === a);
    out.push(bad.map((r) => [r.ok, Boolean(r.message), r.after]));
    const base = JSON.stringify(st.roster.sora), bag = JSON.stringify(st.inventory.gearBag);
    out.push([shield, sword, acc].map((g, i) => {
      const before = JSON.stringify(Sistem.getDerivedStats("sora")) === JSON.stringify(pv[i].before);
      Sistem.equipGear("sora", g.uid);
      const same = JSON.stringify(Sistem.getDerivedStats("sora")) === JSON.stringify(pv[i].after);
      const style = Sistem.getSoraStyleInfo().leftHand;
      Object.assign(st.roster.sora, JSON.parse(base)); st.inventory.gearBag = JSON.parse(bag);
      return [before, same, style.name];
    }));
    const tiers = [1, 2, 3].map((n) => {
      st.roster.sora.skills.sora_stance_2 = n >= 2 ? 1 : 0; st.roster.sora.skills.sora_stance_3 = n >= 3 ? 1 : 0;
      const s = Sistem.getSoraStyleInfo().stances;
      return Object.keys(s).every((id) => s[id] === AeternaData.STANCES[id].tiers[String(n)].desc) && Object.keys(s).join();
    });
    delete st.roster.sora.skills.sora_stance_2; delete st.roster.sora.skills.sora_stance_3;
    return { out, free: free.leftHand, tiers };
  });
  check("previewEquip dan getSoraStyleInfo tidak mengubah state maupun save", pure.out[0]);
  eq("ditolak: ok false, ada pesan, after null", pure.out[1], [[false, true, null], [false, true, null], [false, true, null]]);
  eq("before/after = getDerivedStats sebelum/sesudah dipasang; gaya mengikuti perisai", pure.out[2], [[true, true, "Gaya Perisai"], [true, true, "Tangan Kosong"], [true, true, "Tangan Kosong"]]);
  eq("bonus Tangan Kosong pada Lv 2", pure.free, { name: "Tangan Kosong", bonus: "SPD +8 · Waktu tangkis +30 ms · Riposte +16%" });
  eq("desc kuda-kuda mengikuti tingkat, tanpa kuda-kuda dua bilah", pure.tiers, Array(3).fill("BALANCED,VANGUARD,ASSAULT"));

  console.log("D. Menu dan tanda !");
  const menu = () => ev(() => {
    UI.openPanel("quickmenu");
    return { tiles: [...document.querySelectorAll("#panel-quickmenu .tile")].map((t) => t.querySelector("span:not(.ico)").textContent),
      badges: [...document.querySelectorAll("#panel-quickmenu .tile")].map((t) => (t.querySelector(".badge") || {}).textContent || ""),
      text: document.getElementById("panel-quickmenu").textContent };
  });
  await ev(() => { UI.closeModal(); UI.openPanel("gear"); UI.closeModal(); });
  let m = await menu();
  eq("enam ikon (Codex sejak TU-9)", m.tiles, ["Karakter", "Tas", "Quest", "Codex", "Simpan", "Pengaturan"]);
  eq("angka Karakter = SP belum dipakai, Tas tanpa tanda", m.badges, ["1", "", "", "", "", ""]);
  check("Lv, HP, FP, EXP, tanggal tampil; tanpa Jelajahi dan tanpa ke layar judul", ["Lv 1", "HP", "FP", "EXP", "Nov 2026"].every((t) => m.text.includes(t)) && !/Jelajahi|layar judul/.test(m.text), m.text);
  await ev(() => { UI.closeModal(); Sistem.state.roster.sora.statPoints = 3; Sistem.grantLoot({ items: [{ id: "antidote", qty: 1 }] }, "SCRIPT"); });
  eq("barang baru: '!'; stat ikut dihitung", (await menu()).badges, ["4", "!", "", "", "", ""]);
  await ev(() => UI.openPanel("gear"));
  eq("hilang sesudah Tas dibuka", (await menu()).badges[1], "");
  check("tanda ! tidak masuk save", await ev(() => { Sistem.save(); return !/isNew|bagWatch/.test(localStorage.getItem("aeterna_pwa_save_v3")); }));

  console.log("E. Pakai dari Tas");
  const slot = (uid) => page.click('#gear-bag [data-key="g:' + uid + '"]');
  const use = () => page.locator("#bag-detail button", { hasText: "Pakai" }).click();
  const uids = await ev(() => Sistem.state.inventory.gearBag.map((g) => [g.subtype, g.uid])).then(Object.fromEntries);
  await ev(() => UI.openPanel("gear"));
  await slot(uids.shield);
  await use();
  let v = await charView();
  eq("hanya Sora: langsung terpasang, pindah ke Karakter tab Gear", [v.who, v.tab, await ev(() => Sistem.state.roster.sora.equip.offhand.uid), await ev(() => Boolean(document.getElementById("who-box")))], ["sora", "GEAR", uids.shield, false]);
  const style = () => ev(() => document.getElementById("left-hand-style").textContent);
  eq("kotak Perisai menulis gaya dan bonusnya", await style(), "Gaya Perisai: DEF +18% · RES +18% · Damage gagal tangkis -30%");
  await page.locator('[data-slot="offhand"] button', { hasText: "Lepas" }).click();
  eq("dilepas: Tangan Kosong", await style(), "Tangan Kosong: SPD +8 · Waktu tangkis +30 ms · Riposte +16%");
  eq("tidak ada petunjuk bilah kedua; memasang/melepas tidak menyalakan '!'", [await ev(() => /bilah|dual|kedua/i.test(document.getElementById("char-gear").textContent)), (await menu()).badges[1]], [false, ""]);

  await ev(() => {
    Sistem.recruitCompanion("toma");
    Sistem.state.inventory.gearBag.push(Sistem.createGearItem({ slot: "weapon", subtype: "katana", zone: 1, grade: "RARE", uniqueEffect: "ue_wpn_crit" }));
    UI.openPanel("gear");
  });
  const who = () => ev(() => [...document.querySelectorAll("#who-box .option")].map((b) => [b.dataset.char, b.disabled, b.textContent]));
  await slot(uids.sword); await use();
  let w = await who();
  eq("Dipakai siapa?: Toma redup untuk pedang", w.map((x) => x.slice(0, 2)), [["sora", false], ["toma", true]]);
  check("alasan dari Sistem tampil", w[1][2].includes("Toma hanya memakai katana."), w);
  await page.click("#who-box .btn.ghost");
  const katana = await ev(() => Sistem.state.inventory.gearBag.find((g) => g.subtype === "katana").uid);
  await slot(katana);
  check("rincian gear menampilkan kelangkaan dan efek", /Rare · Katana.*Efek: CRIT \+8%/.test(await ev(() => document.getElementById("bag-detail").textContent)));
  await use();
  w = await who();
  eq("katana: Sora redup, Toma boleh", w.map((x) => x.slice(0, 2)), [["sora", true], ["toma", false]]);
  const shown = await ev(() => [...document.querySelectorAll('#who-box [data-char="toma"] [data-stat]')].map((x) => [x.dataset.stat, Number(x.dataset.after)]));
  await page.click('#who-box [data-char="toma"]');
  const real = await ev((keys) => { const d = Sistem.getDerivedStats("toma"); return keys.map((k) => [k, d[k]]); }, shown.map((x) => x[0]));
  check("angka pratinjau = angka sesudah dipasang", shown.length > 0 && J(shown) === J(real), { shown, real });
  v = await charView();
  eq("sesudah Pakai: Karakter Toma tab Gear", [v.who, v.tab], ["toma", "GEAR"]);
  await page.locator('[data-slot="weapon"] button', { hasText: "Ganti" }).click();
  const opts = await ev(() => [...document.querySelectorAll('[data-slot="weapon"] .option')].map((o) => [o.querySelector(".g-name").textContent.split(" ")[0], o.classList.contains("off"), o.querySelector("button").disabled]));
  check("tab Gear: katana lama bisa dipasang langsung, pedang redup", opts.some((o) => o[0] === "Katana" && !o[1] && !o[2]) && opts.some((o) => o[0] === "Pedang" && o[1] && o[2]), opts);
  await page.locator('[data-slot="weapon"] .option:not(.off) button').first().click();
  check("gear companion terpasang dari tab Gear", await ev((k) => Sistem.state.roster.toma.equip.weapon.uid !== k, katana));

  console.log("F. Skill dan Status");
  await ev(() => ["shiori", "nata", "kensei"].forEach((id) => Sistem.recruitCompanion(id)));
  await ev(() => UI.openPanel("character", "SKILL"));
  const cast = {};
  for (const id of ["sora", "shiori", "nata", "kensei", "toma"]) {
    await page.click('#char-picker [data-char="' + id + '"]');
    cast[id] = [];
    const n = await page.locator("#skill-branches button").count();
    for (let i = 0; i < n; i++) {
      await page.locator("#skill-branches button").nth(i).click();
      cast[id].push(await ev(() => ({ id: document.querySelector("#skill-branches .on").dataset.branch, html: document.getElementById("panel-character").textContent,
        nodes: [...document.querySelectorAll("#skill-tree .node")].map((x) => [x.dataset.skill, x.classList.contains("locked"), x.textContent]) })));
      check(id + "/" + cast[id][i].id + ": tanpa gulir mendatar, teks dan tombol cukup besar", !(await overflow()).length && !(await small()).length, [await overflow(), await small()]);
    }
  }
  const hidden = await ev(() => { const out = {}; Object.keys(AeternaData.SKILL_BRANCHES).forEach((c) => { out[c] = Object.keys(AeternaData.SKILL_BRANCHES[c]).filter((b) => AeternaData.SKILL_BRANCHES[c][b].reqFlag).map((b) => ({ id: b, name: AeternaData.SKILL_BRANCHES[c][b].name, nodes: AeternaData.SKILL_TREES[c][b] })); }); return out; });
  ["sora", "shiori", "nata", "kensei"].forEach((id) => {
    const leak = hidden[id].filter((h) => cast[id].some((br) => br.id === h.id || br.html.includes(h.name) || br.nodes.some((x) => h.nodes.includes(x[0]))));
    check(id + ": cabang ber-reqFlag tidak ada di DOM", hidden[id].length > 0 && cast[id].length > 0 && !leak.length, leak);
  });
  const apex = cast.sora[0].nodes.find((x) => x[0] === "sora_apex");
  check("terkunci level: tampil redup beserta syaratnya", apex && apex[1] && apex[2].includes("Minimal Level 20."), apex);
  // P0 3.1: cabang yang terkunci level tidak ditampilkan sama sekali, tanpa tab dan gembok.
  const tomaLocked = await ev(() => Object.keys(AeternaData.SKILL_TREES.toma).filter((b) => !Sistem.isSkillBranchOpen("toma", b)).map((b) => [b, AeternaData.SKILL_BRANCHES.toma[b].name, AeternaData.SKILL_TREES.toma[b]]));
  check("cabang terkunci level (Toma) tidak ada di DOM", tomaLocked.length === 1 && cast.toma.length === 1 && cast.toma.every((br) => br.id !== tomaLocked[0][0] && !br.html.includes(tomaLocked[0][1]) && !br.nodes.some((x) => tomaLocked[0][2].includes(x[0]))), [tomaLocked, cast.toma]);
  const gone = await ev(() => {
    Sistem.state.roster.nata.alive = false;
    UI.openPanel("character", "SKILL"); document.querySelector('#char-picker [data-char="nata"]').click();
    const t = [...document.querySelectorAll("#skill-branches button")].map((b) => b.dataset.branch);
    Sistem.state.roster.nata.alive = true;
    return t;
  });
  eq("tokoh gugur: cabang cerita tetap tersembunyi", gone, ["branchA"]);
  const learned = await ev(() => {
    UI.openPanel("party", "SORA"); UI.openPanel("skills");
    document.querySelector('[data-skill="sora_heavy"]').click();
    document.getElementById("btn-skill-learn").click();
    return [Sistem.state.roster.sora.skills.sora_heavy, document.querySelectorAll('[data-skill="sora_heavy"] .dots .on').length, document.getElementById("skill-sp").textContent];
  });
  eq("belajar skill: level, titik, dan SP ikut berubah", learned, [1, 1, "0"]);

  const insight = () => ev(() => [...document.querySelectorAll("#stat-rows li")].find((l) => /Insight/.test(l.textContent)).querySelector("small").textContent);
  await openChar("party", "SORA");
  eq("Insight Sora", await insight(), "Memperluas cahaya lentera. Membuka sesuatu yang tersembunyi.");
  const stance = await ev(() => {
    const txt = [...document.querySelectorAll(".stance")].map((b) => [b.dataset.stance, b.querySelector("small").textContent]);
    document.querySelector('[data-stance="VANGUARD"]').click();
    return [txt, Sistem.getSoraStyleInfo().stances, Sistem.state.roster.sora.stance];
  });
  check("kuda-kuda dengan desc-nya di tab Status, bisa dipilih", J(Object.fromEntries(stance[0])) === J(stance[1]) && stance[2] === "VANGUARD", stance);
  await ev(() => { [...document.querySelectorAll("#stat-rows li")][0].querySelectorAll("button")[1].click(); });
  await page.click("#btn-stat-apply");
  eq("alokasi stat", await ev(() => [Sistem.state.roster.sora.stats.might, Sistem.state.roster.sora.statPoints]), [6, 2]);
  await page.click('#char-picker [data-char="shiori"]');
  check("Insight companion: CRIT dan damage kritikal dari getStatInfo", /^CRIT [\d,]+% · Damage kritikal \+[\d,]+%$/.test(await insight()), await insight());
  await ev(() => { Sistem.state.world.coins = 500; UI.openPanel("skills"); document.querySelector('#char-picker [data-char="sora"]').click(); document.getElementById("btn-skill-respec").click(); });
  const kept = await ev(() => Sistem.state.roster.sora.stats.might);
  await page.click("#panel-confirm .btn.primary"); // Respec bertanya dulu (Perbaikan 2A)
  eq("respec: ditanya dulu, lalu stat dan skill kembali", await ev((k) => [k, Sistem.state.roster.sora.stats.might, Sistem.state.roster.sora.skills.sora_heavy || 0], kept), [6, 5, 0]);

  console.log("G. Tas: pindah, buang, saringan, belum dinilai");
  const bagOps = await ev(async () => {
    // Buang bertanya dulu (Perbaikan 2A): barang masih utuh sampai disetujui, lalu tas terbuka lagi.
    const agree = async (left) => { const a = left(); document.querySelector("#panel-confirm .btn.primary").click(); await new Promise((ok) => setTimeout(ok, 60)); return a; };
    const inv = Sistem.state.inventory, out = [], btn = (t) => [...document.querySelectorAll("#bag-detail button")].find((b) => b.textContent === t);
    Object.assign(inv.bag, { potion: 3 }); Object.assign(inv.pouch, { potion: 2 }); inv.materials.mat_z1_u = 4;
    Sistem.addUnappraised(1, "RARE", "Relik Uji");
    UI.openPanel("gear");
    const n = () => [inv.bag.potion, inv.pouch.potion];
    document.querySelector('[data-key="c:potion"]').click();
    btn("Ke pouch").click(); out.push(n()); btn("Ke tas").click(); out.push(n()); btn("Buang").click(); out.push(await agree(n)); out.push(n());
    document.getElementById("btn-auto-refill").click(); out.push(n());
    const kinds = ["ITEM", "GEAR", "MATERIAL"].map((k) => { document.querySelector('[data-bag="' + k + '"]').click(); return [...new Set([...document.querySelectorAll("#gear-bag .slot")].map((s) => s.dataset.key[0]))].sort().join(""); });
    document.querySelector('[data-bag="GEAR"]').click();
    [...document.querySelectorAll("#gear-bag .slot")].find((s) => s.dataset.key[0] === "u").click();
    const relic = document.getElementById("bag-detail").textContent; btn("Buang").click(); const asked = await agree(() => inv.unappraised.length);
    return { out, kinds, relic, asked, left: inv.unappraised.length };
  });
  eq("ke pouch, ke tas, buang (ditanya dulu), isi ulang", bagOps.out, [[2, 3], [3, 2], [3, 2], [2, 2], [0, 4]]);
  eq("saringan Barang, Gear, Material", bagOps.kinds, ["c", "gu", "m"]);
  check("barang belum dinilai tampil dan bisa dibuang sesudah ditanya", /Belum dinilai/.test(bagOps.relic) && bagOps.asked === 1 && bagOps.left === 0, bagOps);

  console.log("H. pickParty");
  const pick = await ev(() => {
    const calls = [], out = {}, st = Sistem.state, body = () => document.getElementById("panel-partypick");
    const go = () => [...body().querySelectorAll("button")].find((b) => b.textContent === "Berangkat");
    const chip = (n) => [...body().querySelectorAll("button.chip")].find((b) => b.textContent.startsWith(n));
    UI.pickParty({ context: "DUNGEON", mapType: "DUNGEON_L5", floor: 5 }, (r) => calls.push(r));
    out.first = [go().disabled, document.getElementById("party-lv").textContent, body().textContent.includes("Sora")];
    ["Toma", "Shiori", "Nata", "Kensei"].forEach((n) => chip(n).click());
    out.on = body().querySelectorAll(".chip.on").length;
    ["Toma", "Shiori", "Nata"].forEach((n) => chip(n).click());
    out.empty = go().disabled; chip("Toma").click(); go().click();
    out.party = [calls.length, calls[0].ok, st.world.activeParty.join()];
    UI.pickParty({ context: "DUNGEON", mapType: "LABYRINTH", floor: 10 }, () => {}); out.l10 = document.getElementById("party-lv").textContent; UI.closeModal();
    UI.pickParty({ context: "DUNGEON", mapType: "DUNGEON_L5", floor: 15 }, () => {}); out.none = document.getElementById("party-lv"); UI.closeModal();
    const saved = ["toma", "shiori", "nata", "kensei"]; saved.forEach((id) => { st.roster[id].recruited = false; });
    calls.length = 0;
    UI.pickParty({ context: "DUNGEON", mapType: "DUNGEON_L5", floor: 5 }, (r) => calls.push(r));
    const bs = [...body().querySelectorAll("button")]; out.solo = [bs.map((b) => b.textContent), /companion/.test(body().textContent), calls.length];
    bs[0].click(); out.cancel = [calls.length, calls[0].ok, calls[0].cancelled, document.getElementById("modal-root").hidden];
    saved.forEach((id) => { st.roster[id].recruited = true; }); Sistem.resetParty();
    return out;
  });
  eq("tombol nonaktif tanpa companion, baris level tampil, Sora tetap", pick.first, [true, "Disarankan Lv 6 · Sora sekarang Lv 1", true]);
  eq("maksimal 3; dikosongkan = nonaktif lagi", [pick.on, pick.empty], [3, true]);
  eq("berangkat dengan Toma", pick.party, [1, true, "sora,toma"]);
  eq("Labirin L10; tanpa recommendedLv baris tidak tampil", [pick.l10, pick.none], ["Disarankan Lv 10 · Sora sekarang Lv 1", null]);
  eq("belum punya companion: pesan dan tombol batal saja", [pick.solo, pick.cancel], [[["Batal"], true, 0], [1, false, true, true]]);

  console.log("I. Pengaturan, Tempa, toast, potret");
  const setting = await ev(() => {
    const read = () => JSON.parse(localStorage.getItem("aeterna_pwa_settings") || "{}"), out = [];
    localStorage.setItem("aeterna_pwa_settings", '{"mute":true}');
    UI.openPanel("settings");
    const c = document.getElementById("opt-parryaid"); out.push(c.checked); c.click(); out.push(read()); c.click(); out.push(read().parryAid);
    document.querySelector('[data-move="TAP"]').click(); out.push(read().moveControl, document.querySelector("#opt-move .on").dataset.move);
    document.querySelector('[data-move="JOYSTICK"]').click();
    out.push(Boolean(document.getElementById("btn-settings-title").offsetParent));
    return out;
  });
  eq("parryAid bawaan aktif, kunci lain utuh, cara gerak, tombol ke layar judul", setting, [true, { mute: true, parryAid: false }, true, "TAP", "TAP", true]);

  const narrow = {};
  await ev(() => { Object.assign(Sistem.state.world, { coins: 99999 }); ["u", "e", "l"].forEach((k) => Sistem.addMaterial(1, k, 50)); });
  for (const p of [["quickmenu"], ["gear"], ["character", "STATUS"], ["character", "GEAR"], ["quest", "BOARD"], ["market", "PASAR"], ["market", "JUAL"], ["market", "TEMPA"], ["warp"], ["inn"], ["settings"]]) {
    await ev((x) => UI.openPanel(x[0], x[1]), p);
    const o = await overflow();
    if (o.length) narrow[p.join("/")] = o;
  }
  eq("360 px: tanpa gulir mendatar dan tanpa tombol terpotong di semua panel", narrow, {});
  const tiny = {};
  for (const p of [["quickmenu"], ["gear"], ["character", "STATUS"], ["character", "GEAR"]]) {
    await ev((x) => UI.openPanel(x[0], x[1]), p);
    const o = await small();
    if (o.length) tiny[p.join("/")] = o;
  }
  eq("Menu, Tas, Karakter: teks >= 14 px, tombol >= 44 px", tiny, {});
  const forge = await ev(() => {
    UI.openPanel("market", "TEMPA");
    const rows = [...document.querySelectorAll("#market-body .list")][0];
    return [...rows.querySelectorAll("li")].map((li) => [li.textContent, li.querySelector("button") ? Math.round(li.querySelector("button").getBoundingClientRect().right) <= 360 && li.querySelector("button").textContent : null]);
  });
  eq("Tempa Zona 1: dua grade dengan tombol utuh, satu baris penutup", forge.map((x) => x[1]), ["Tempa", "Tempa", null]);

  await ev(() => { UI.closeModal(); UI.toast("uji pudar", "info", 100); });
  await wait(330);
  const fade = await ev(() => { const t = [...document.querySelectorAll(".toast")].find((x) => x.textContent === "uji pudar"); return t ? [t.className.includes("out"), Number(getComputedStyle(t).opacity) < 1] : null; });
  await wait(400);
  eq("toast memudar lalu hilang", [fade, await ev(() => [...document.querySelectorAll(".toast")].some((x) => x.textContent === "uji pudar"))], [[true, true], false]);

  const gaps = await ev(async () => {
    const out = [], img = document.getElementById("story-portrait"), box = document.getElementById("story-box"), txt = document.getElementById("story-text");
    UI.switchScreen("STORY");
    img.hidden = false; img.src = "assets/portraits/sora_normal.webp"; await img.decode();
    ["Pendek.", "Kalimat panjang sekali. ".repeat(24)].forEach((t) => {
      txt.textContent = t;
      const a = img.getBoundingClientRect(), b = box.getBoundingClientRect();
      out.push(a.bottom > b.top && a.height > 100 && a.top >= 0 && /gradient/.test(getComputedStyle(img).webkitMaskImage));
    });
    return out;
  });
  eq("potret menempel dan memudar ke kotak dialog, teks pendek maupun panjang", gaps, [true, true]);
  await shot("dialog");

  if (SHOTS) {
    // Contoh keadaan untuk tangkapan layar.
    await ev(() => {
      const st = Sistem.state, mk = (slot, subtype, grade, fx) => Sistem.createGearItem({ slot, subtype, zone: 1, grade, uniqueEffect: fx || null });
      st.roster.sora.lv = 5; st.roster.sora.exp = 420; st.roster.sora.statPoints = 3; st.roster.sora.sp = 2; st.world.coins = 1240; st.world.day = 12;
      Object.assign(st.roster.sora.skills, { sora_heavy: 3, sora_cleave: 1, sora_parry_skill: 2 });
      st.inventory.gearBag = [mk("weapon", "rapier", "UNCOMMON"), mk("weapon", "katana", "RARE", "ue_wpn_crit"), mk("offhand", "shield", "RARE", "ue_acc_parry"), mk("armor", "armor", "COMMON"), mk("acc", "acc", "UNCOMMON")];
      Object.assign(st.inventory.bag, { potion: 6, antidote: 3, bandage: 2, smoke_bomb: 1 }); Object.assign(st.inventory.materials, { mat_z1_u: 9, mat_z1_e: 4, mat_z1_l: 1 });
      if (!st.quests.active.some((q) => q.id === "mq_z1_dungeon_l5")) Sistem.startQuest("mq_z1_dungeon_l5");
      Sistem.save(); UI.closeModal(); UI.switchScreen("ROAMING");
    });
    await wait(300);
    const ok = page.locator("#btn-quest-ok");
    for (let i = 0; i < 6; i++) { await wait(450); if (await ok.count()) await ok.click(); }
    await ev(() => { Sistem.addUnappraised(1, "RARE", "Relik Kusam"); UI.updateHUD(); UI.openPanel("quickmenu"); });
    await shot("menu");
    await ev(() => { UI.openPanel("gear"); document.querySelectorAll("#gear-bag .slot.g-RARE")[0].click(); });
    await shot("tas");
    await page.locator("#bag-detail button", { hasText: "Pakai" }).click();
    await shot("siapa");
    await ev(() => { UI.openPanel("party", "SORA"); });
    await shot("karakter_status");
    await page.click('#char-tabs [data-tab="GEAR"]');
    await page.locator('[data-slot="offhand"] button', { hasText: "Pasang" }).click();
    await ev(() => document.querySelector('[data-slot="offhand"]').scrollIntoView({ block: "center" }));
    await shot("karakter_gear");
    await page.click('#char-tabs [data-tab="SKILL"]');
    await ev(() => document.querySelector('[data-skill="sora_heavy"]').click());
    await shot("karakter_skill");
    await ev(() => UI.openPanel("market", "TEMPA")); await shot("tempa");
    await ev(() => UI.openPanel("settings")); await shot("pengaturan");
    await ev(() => UI.pickParty({ context: "DUNGEON", mapType: "DUNGEON_L5", floor: 5 }, () => {})); await shot("party");
    await ev(() => UI.switchScreen("TITLE")); await shot("judul");
  }

  eq("tanpa galat konsol", errors, []);
  await browser.close();
  srv.close();
  const bad = results.filter((x) => !x).length;
  console.log("\nHasil: " + (results.length - bad) + "/" + results.length + " lulus");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
