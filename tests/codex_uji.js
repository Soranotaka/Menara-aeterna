/* Uji kartu TU-9: Menu Codex Zona 1 (v3.13-98), layar 360x640 dan 360x760.
 * Jalankan dari akar repo:  node tests/codex_uji.js
 * Tangkapan layar (opsional):  CODEX_SHOTS=<folder> node tests/codex_uji.js
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const SHOTS = process.env.CODEX_SHOTS || "";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp", ".mp3": "audio/mpeg" };
const J = JSON.stringify;
const results = [];
function check(name, cond, info) {
  results.push(!!cond);
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}
const eq = (name, got, want) => check(name, J(got) === J(want), { got, want });

const WOLF = "Serigala Padang", RAIDER = "Penjarah Padang", SLIME = "Lendir Embun", SENT = "Penjaga Batu Lonceng",
  CHIEF = "Kepala Penjarah", KING = "Raja Serigala Lembah", ALPHA = "Alpha Padang", X = "???";
const TILES = ["Karakter", "Tas", "Quest", "Codex", "Simpan", "Pengaturan"];

(async () => {
  const srv = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  const browser = await chromium.launch();
  for (const height of [640, 760]) {
    console.log("Layar 360x" + height);
    const ctx = await browser.newContext({ viewport: { width: 360, height }, deviceScaleFactor: SHOTS ? 2 : 1, serviceWorkers: "block" });
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text() + " " + (m.location().url || "")); });
    page.on("pageerror", (e) => errors.push(String(e)));
    const ev = (fn, a) => page.evaluate(fn, a);
    const shot = async (name) => { if (SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: path.join(SHOTS, height + "_" + name + ".png") }); } };
    await page.goto("http://127.0.0.1:" + srv.address().port + "/index.html");
    await page.waitForFunction(() => window.UI && window.Sistem && window.Roaming);

    eq("tanpa permainan: catatan saja, tanpa state", await ev(() => {
      UI.openPanel("codex");
      const out = [document.getElementById("codex-body").textContent, document.getElementById("codex-tabs").hidden, Sistem.state];
      UI.closeModal();
      return out;
    }), ["Mulai atau lanjutkan permainan dulu.", true, null]);

    await ev(() => {
      Cerita.trigger = (e, done) => setTimeout(() => done({ played: false }), 0);
      Cerita.checkQuestTriggers = (done) => setTimeout(() => done({ played: false }), 0);
      Sistem.newGame("STANDARD");
      UI.switchScreen("TOWN");
    });
    await page.waitForTimeout(700);

    // Menu dan navigasi
    await ev(() => UI.openPanel("quickmenu"));
    await page.waitForTimeout(300);
    const grid = await ev(() => {
      const view = document.getElementById("sheet-body").getBoundingClientRect();
      const t = [...document.querySelectorAll("#panel-quickmenu .tile")];
      const r = t.map((e) => e.getBoundingClientRect());
      return { names: t.map((e) => e.querySelector("span:not(.ico)").textContent),
        rows: [...new Set(r.map((q) => Math.round(q.top)))].map((y) => r.filter((q) => Math.round(q.top) === y).length),
        widths: new Set(r.map((q) => Math.round(q.width))).size,
        cut: t.filter((e, i) => r[i].left < view.left || r[i].right > view.right || r[i].top < view.top || r[i].bottom > view.bottom || e.scrollWidth > e.clientWidth || r[i].height < 44).length };
    });
    eq("enam ubin 3 x 2 sesuai urutan, tidak terpotong", grid, { names: TILES, rows: [3, 3], widths: 1, cut: 0 });
    check("ikon ui_codex termuat", await ev(() => { const i = document.querySelectorAll("#panel-quickmenu .tile")[3].querySelector("img"); return Boolean(i) && /ui_codex/.test(i.src) && i.complete && i.naturalWidth > 0; }));
    await shot("menu");
    await page.click("#panel-quickmenu .tile:nth-child(4)");
    eq("Codex terbuka: judul dan tab", await ev(() => [document.getElementById("sheet-title").textContent, document.getElementById("panel-codex").hidden,
      [...document.querySelectorAll("#codex-tabs button")].map((b) => b.textContent)]), ["Codex", false, ["Monster", "Barang", "Gear"]]);
    await page.click("#btn-codex-back");
    eq("kembali ke Menu", await ev(() => [document.getElementById("panel-quickmenu").hidden, document.getElementById("panel-codex").hidden]), [false, true]);

    const tab = (t) => page.click('#codex-tabs button[data-tab="' + t + '"]');
    const rows = () => ev(() => [...document.querySelectorAll("#codex-body li")].map((li) => ({
      name: li.querySelector("b").textContent, small: [...li.querySelectorAll("small")].map((s) => s.textContent),
      desc: (li.querySelector("p") || {}).textContent || "", text: li.textContent, art: Boolean(li.querySelector("img")) })));
    const text = () => ev(() => document.getElementById("panel-codex").outerHTML);

    // Monster
    const at = async (floor, cleared) => {
      await ev(([f, c]) => { Sistem.state.world.highestFloor = f; Sistem.state.world.clearedDungeons = c; UI.openPanel("codex"); }, [floor, cleared]);
      return rows();
    };
    const names = (r) => r.map((x) => x.name);
    for (const [f, want] of [[1, [WOLF, X, X, X, X, X, X]], [2, [WOLF, RAIDER, SLIME, X, X, X, X]], [3, [WOLF, RAIDER, SLIME, SENT, X, X, X]],
      [6, [WOLF, RAIDER, SLIME, SENT, X, X, X]], [7, [WOLF, RAIDER, SLIME, SENT, CHIEF, X, X]], [10, [WOLF, RAIDER, SLIME, SENT, CHIEF, X, X]]]) {
      const r = await at(f, []);
      eq("highestFloor " + f, names(r), want);
      check("  yang terkunci hanya \"???\", ID dan gambarnya tidak ada di DOM", r.filter((x) => x.name === X).every((x) => x.text === X && !x.art) &&
        !/boss_l10|eboss_l5/.test(await text()) && (f >= 7 || !/raider_chief/.test(await text())));
      if (f === 2) await shot("monster_f2");
    }
    eq("hanya eboss_l5 dikalahkan", names(await at(7, ["eboss_l5"])).slice(5), [KING, X]);
    eq("hanya boss_l10 dikalahkan", names(await at(7, ["boss_l10"])).slice(5), [X, ALPHA]);
    const all = await at(11, ["eboss_l5", "boss_l10"]);
    eq("semua terbuka: Lemah dan Tahan", all.map((x) => [x.name].concat(x.small)), [
      [WOLF, "Lemah: Tebas", "Tahan: Tumpul"], [RAIDER, "Lemah: Tusuk", "Tahan: Tebas"], [SLIME, "Lemah: Tumpul", "Tahan: Tusuk"],
      [SENT, "Lemah: Tumpul", "Tahan: Tebas, Tusuk"], [CHIEF, "Lemah: Tusuk", "Tahan: Tebas"], [KING, "Lemah: Tebas", "Tahan: Tumpul"], [ALPHA, "Lemah: Tebas", "Tahan: Tumpul"]]);
    check("semua berdeskripsi; teks sementara dan desc boss_l10 lama tidak muncul", all.every((x) => x.desc.length > 60) && !/spesies Zona 1|PHASE_CUTSCENE|Titik Balik|Hollow/.test(J(all)), all.map((x) => x.desc));
    await page.waitForFunction(() => [...document.querySelectorAll("#codex-body img")].every((i) => i.complete));
    eq("tujuh gambar termuat dari lembar yang ada", await ev(() => [...document.querySelectorAll(".codex-art img")].filter((i) => i.naturalWidth > 0 && i.offsetParent).length), 7);
    await shot("monster_semua");

    // Bisa digulir sampai bawah, ukuran teks dan tombol, tidak melebar
    const layout = () => ev(() => {
      const s = document.getElementById("sheet-body"), li = [...document.querySelectorAll("#codex-body li")].pop(), back = document.getElementById("btn-codex-back");
      s.scrollTop = s.scrollHeight;
      const a = li.getBoundingClientRect(), b = back.getBoundingClientRect(), v = s.getBoundingClientRect();
      const small = [...document.querySelectorAll("#panel-codex *")].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14).length;
      const btn = [...document.querySelectorAll("#panel-codex button")].filter((e) => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).length;
      return { scroll: s.scrollHeight > s.clientHeight, end: a.bottom <= b.top + 0.5 && a.bottom > v.top && b.bottom <= v.bottom + 0.5, wide: s.scrollWidth > s.clientWidth, small, btn };
    });
    const OK = { scroll: true, end: true, wide: false, small: 0, btn: 0 };
    eq("tab Monster: tergulir sampai baris terakhir, teks >= 14 px, tombol >= 44 px", await layout(), OK);

    // Barang
    await tab("ITEM");
    eq("ganti tab kembali ke atas", await ev(() => document.getElementById("sheet-body").scrollTop), 0);
    const data = await ev(() => ({ items: Object.values(AeternaData.CONSUMABLES).map((c) => [c.name, c.desc]), mats: Object.values(AeternaData.MATERIAL_NAMES),
      fx: Object.values(AeternaData.UNIQUE_EFFECTS).flat().map((e) => e.label), gema: AeternaData.NAMED_GEAR.acc_z1_r_gema }));
    const it = await rows();
    eq("6 item pakai dari data, termasuk Garam Sadar", [it.slice(0, 6).map((x) => [x.name, x.desc]), data.items.length], [data.items, 6]);
    eq("3 material dengan deskripsi", [names(it.slice(6)), it.slice(6).every((x) => x.desc.length > 40)], [data.mats, true]);
    eq("tab Barang: tata letak", await layout(), OK);
    await ev(() => { document.getElementById("sheet-body").scrollTop = 0; });
    await shot("barang");

    // Gear
    await tab("GEAR");
    const KINDS = ["Pedang", "Rapier", "Katana", "Perisai", "Zirah", "Jimat / Aksesori"];
    const gr = await rows();
    eq("6 jenis lalu 14 efek", names(gr), KINDS.concat(data.fx));
    check("14 efek, semua berdeskripsi", data.fx.length === 14 && gr.every((x) => x.desc.length > 40));
    check("tanpa belati, gada, palu, bilah kedua", !/Belati|Gada|Palu|Bilah Kedua|dagger|mace|hammer|off_sword/.test(await text()));
    eq("tab Gear: tata letak", await layout(), OK);
    const gema = async () => { await tab("GEAR"); const t = await ev(() => document.documentElement.outerHTML); return [/Gema Sunyi|acc_z1_r_gema|tanpa lidah|Gear khusus/.test(t), (await rows()).filter((x) => x.name === data.gema.name).map((x) => x.desc)]; };
    eq("Jimat Gema Sunyi tidak dimiliki: tidak ada di DOM", await gema(), [false, []]);
    await ev(() => Sistem.grantLoot({ gear: ["acc_z1_r_gema"] }, "CHEST"));
    eq("ada di tas: tampil dengan desc", await gema(), [true, [data.gema.desc]]);
    await ev(() => { const s = Sistem.state; const g = s.inventory.gearBag.find((x) => x.baseId === "acc_z1_r_gema"); return Sistem.equipGear("sora", g.uid); });
    eq("terpasang, tidak di tas: tetap tampil", [await ev(() => Sistem.state.inventory.gearBag.some((x) => x.baseId === "acc_z1_r_gema")), await gema()], [false, [true, [data.gema.desc]]]);
    await ev(() => { Sistem.state.roster.sora.equip.acc = null; });
    eq("sudah tidak dimiliki: hilang lagi", (await gema())[1], []);
    await ev(() => { document.getElementById("sheet-body").scrollTop = 0; });
    await shot("gear");

    // Hanya membaca
    const look = () => ev(() => JSON.stringify([Sistem.state, localStorage.getItem("aeterna_pwa_save_v3")]));
    await ev(() => { UI.closeModal(); });
    const before = await look();
    await ev(() => UI.openPanel("codex"));
    for (const t of ["ITEM", "GEAR", "MONSTER"]) await tab(t);
    await page.click("#btn-codex-back");
    check("state dan save sama persis sesudah semua tab dibuka", before === await look());
    eq("tidak ada galat konsol", errors, []);
    await ctx.close();
  }
  await browser.close();
  srv.close();
  const bad = results.filter((r) => !r).length;
  console.log("\n" + (results.length - bad) + "/" + results.length + " lulus");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
