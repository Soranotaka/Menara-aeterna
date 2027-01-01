/* Uji kartu KB-11: ikon barang di semua tab Pasar (v3.13-107), layar 360x640.
 * Jalankan dari akar repo:  node tests/kb11_uji.js
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const V = require("./bantu_uji_umum.js");

const ROOT = path.resolve(__dirname, "..");
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webp": "image/webp", ".png": "image/png", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".mp4": "video/mp4"
};
const J = JSON.stringify;
let total = 0, fails = 0;

function check(name, ok, info) {
  total++;
  if (!ok) fails++;
  console.log((ok ? "  LULUS " : "  GAGAL ") + name + (ok || info === undefined ? "" : "  -> " + J(info)));
}

function serve() {
  const srv = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html"));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(r);
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok(srv)));
}

(async () => {
  check("BUILD sw.js minimal v3.13-107", V.buildMin(107), { build: V.BUILD });

  const srv = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, serviceWorkers: "block" });
    V.kendaliKetuk(ctx);
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text() + " " + (m.location().url || "")); });
    page.on("pageerror", (e) => errors.push(String(e)));

    await page.goto("http://127.0.0.1:" + srv.address().port + "/index.html");
    await page.waitForFunction(() => window.UI && window.Sistem && window.AeternaData);

    // Siapkan state di kota dengan konsumabel, gear cadangan (bisa dilebur & diperkuat), relik, material, dan Ledger.
    await page.evaluate(() => {
      if (window.Cerita) {
        Cerita.trigger = (e, done) => setTimeout(() => done({ played: false }), 0);
        Cerita.checkQuestTriggers = (done) => setTimeout(() => done({ played: false }), 0);
      }
      Sistem.newGame("STANDARD");
      const st = Sistem.state;
      st.world.coins = 5000;
      Sistem.setFlag("GUILD_ACCESS", true);
      st.inventory.bag.potion = 3;
      st.inventory.bag.antidote = 2;
      st.inventory.materials.mat_z1_u = 10;
      st.inventory.materials.mat_z1_l = 5;
      st.inventory.materials.mat_z1_e = 2;
      Sistem.buyShopGear("weapon", "sword", "UNCOMMON");
      Sistem.buyShopGear("armor", "armor", "UNCOMMON");
      Sistem.buyShopGear("offhand", "shield", "COMMON");
      Sistem.addUnappraised(1, "RARE");
      UI.switchScreen("TOWN");
    });
    await page.waitForTimeout(300);

    const inspectTab = async (tabId) => {
      await page.evaluate((t) => UI.openPanel("market", t), tabId);
      await page.waitForFunction(() => [...document.querySelectorAll("#market-body img")].every((i) => i.complete));
      await page.waitForTimeout(80);
      return page.evaluate(() => {
        const activeTab = (document.querySelector("#market-tabs button.on") || {}).dataset
          ? document.querySelector("#market-tabs button.on").dataset.tab : "";
        const body = document.getElementById("market-body");
        const sheet = document.getElementById("sheet-body");
        const view = sheet.getBoundingClientRect();
        const lists = [...body.querySelectorAll("ul.list")];
        const itemRows = [...body.querySelectorAll("ul.list > li:not(.muted)")];
        const noteRows = [...body.querySelectorAll("p.muted, ul.list > li.muted, h3")];

        const rows = itemRows.map((li) => {
          const ico = li.querySelector(".ico");
          const img = ico && ico.querySelector("img");
          const head = li.querySelector(".row-head");
          const titleEl = head ? head.querySelector("div > b") : li.querySelector("b");
          const btns = [...li.querySelectorAll("button")];
          const rIco = ico ? ico.getBoundingClientRect() : null;
          const rTitle = titleEl ? titleEl.getBoundingClientRect() : null;
          const rHead = head ? head.getBoundingClientRect() : null;
          const badBtns = btns.filter((b) => {
            const rb = b.getBoundingClientRect();
            const overlapsHead = rHead && !b.classList.contains("fx-toggle") && !li.classList.contains("qty-item")
              && rb.left < rHead.right - 1 && rb.top < rHead.bottom - 1 && rb.bottom > rHead.top + 1;
            return rb.height < 44 || rb.width < 44 || b.scrollWidth > b.clientWidth + 1 || rb.right > view.right + 1 || overlapsHead;
          }).map((b) => b.textContent);
          const overlapIcoTitle = Boolean(rIco && rTitle && rIco.right > rTitle.left + 1);
          return {
            title: titleEl ? titleEl.textContent : "",
            hasIco: Boolean(ico),
            isPlain: Boolean(ico && ico.classList.contains("plain")),
            plainText: ico && ico.classList.contains("plain") ? ico.textContent.trim() : "",
            imgSrc: img ? img.getAttribute("src") : "",
            imgOk: Boolean(img && img.complete && img.naturalWidth > 0),
            icoLeftOfTitle: Boolean(rIco && rTitle && rIco.left < rTitle.left && !overlapIcoTitle),
            badBtns
          };
        });

        const headingOrNoteWithIco = noteRows.filter((el) => el.querySelector(".ico")).length;
        const overflow = document.documentElement.scrollWidth > 360 || body.scrollWidth > body.clientWidth + 1;
        const hasOffSword = /off_sword/.test(body.innerHTML);
        return { activeTab, listCount: lists.length, rows, headingOrNoteWithIco, overflow, hasOffSword };
      });
    };

    // 1. PASAR (renderMarketBuy): konsumabel dan gear
    const buy = await inspectTab("PASAR");
    check("PASAR: ada baris barang dan semua berikon di kiri nama", buy.activeTab === "PASAR" && buy.rows.length > 0 && buy.rows.every((r) => r.hasIco && r.imgOk && r.icoLeftOfTitle), buy.rows);
    check("PASAR: judul & catatan tanpa ikon, tidak melebar, tombol utuh, tanpa off_sword",
      buy.headingOrNoteWithIco === 0 && !buy.overflow && !buy.hasOffSword && buy.rows.every((r) => !r.badBtns.length), buy);

    // 2. JUAL (renderMarketSell): konsumabel, gear cadangan, relik belum dinilai, material
    const sell = await inspectTab("JUAL");
    const sellRelics = sell.rows.filter((r) => r.isPlain);
    const sellOthers = sell.rows.filter((r) => !r.isPlain);
    check("JUAL: semua baris (konsumabel, gear, relik, material) berikon di kiri nama",
      sell.activeTab === "JUAL" && sell.rows.length >= 6 && sell.rows.every((r) => r.hasIco && r.icoLeftOfTitle), sell.rows);
    check("JUAL: konsumabel, gear, material memakai gambar; relik memakai ikon '?' seperti Tas",
      sellOthers.length >= 5 && sellOthers.every((r) => r.imgOk) && sellRelics.length === 1 && sellRelics[0].plainText === "?", { sellOthers, sellRelics });
    check("JUAL: judul & catatan tanpa ikon, tidak melebar, tombol utuh, tanpa off_sword",
      sell.headingOrNoteWithIco === 0 && !sell.overflow && !sell.hasOffSword && sell.rows.every((r) => !r.badBtns.length), sell);

    // 3. APPRAISER (renderMarketAppraise): relik
    const appr = await inspectTab("APPRAISER");
    check("APPRAISER: setiap baris relik punya ikon '?' di kiri nama",
      appr.activeTab === "APPRAISER" && appr.rows.length >= 1 && appr.rows.every((r) => r.hasIco && r.isPlain && r.plainText === "?" && r.icoLeftOfTitle), appr.rows);
    check("APPRAISER: judul & catatan tanpa ikon, tidak melebar, tombol utuh, tanpa off_sword",
      appr.headingOrNoteWithIco === 0 && !appr.overflow && !appr.hasOffSword && appr.rows.every((r) => !r.badBtns.length), appr);

    // 4. TEMPA (renderMarketForge): tempa gear baru (.forge-item) dan Reinforce
    const forge = await inspectTab("TEMPA");
    check("TEMPA: semua baris tempa & Reinforce punya ikon gambar di kiri nama",
      forge.activeTab === "TEMPA" && forge.rows.length >= 4 && forge.rows.every((r) => r.hasIco && r.imgOk && r.icoLeftOfTitle), forge.rows);
    check("TEMPA: judul & catatan tanpa ikon, tidak melebar, tombol utuh, tanpa off_sword",
      forge.headingOrNoteWithIco === 0 && !forge.overflow && !forge.hasOffSword && forge.rows.every((r) => !r.badBtns.length), forge);

    // Ganti slot tempa ke Zirah untuk memastikan ikon berubah ke armor.webp
    await page.click('#market-body .chips button:has-text("Zirah")');
    await page.waitForFunction(() => [...document.querySelectorAll("#market-body img")].every((i) => i.complete));
    const forgeArmorSrcs = await page.evaluate(() => [...document.querySelectorAll("#market-body .forge-item .ico img")].map((i) => i.getAttribute("src")));
    check("TEMPA: pilih Zirah memakai ikon armor.webp", forgeArmorSrcs.length > 0 && forgeArmorSrcs.every((s) => /armor\.webp$/.test(s)), forgeArmorSrcs);

    // 5. LEBUR (renderMarketMelt): material dan gear
    const melt = await inspectTab("LEBUR");
    check("LEBUR: semua baris material & gear punya ikon gambar di kiri nama",
      melt.activeTab === "LEBUR" && melt.rows.length >= 2 && melt.rows.every((r) => r.hasIco && r.imgOk && r.icoLeftOfTitle), melt.rows);
    check("LEBUR: judul & catatan tanpa ikon, tidak melebar, tombol utuh, tanpa off_sword",
      melt.headingOrNoteWithIco === 0 && !melt.overflow && !melt.hasOffSword && melt.rows.every((r) => !r.badBtns.length), melt);

    // 6. LEDGER: tidak diberi ikon
    const ledger = await inspectTab("LEDGER");
    check("LEDGER: baris tidak diberi ikon", ledger.activeTab === "LEDGER" && ledger.rows.length > 0 && ledger.rows.every((r) => !r.hasIco), ledger);

    check("tanpa galat konsol/halaman", errors.length === 0, errors);
  } finally {
    await browser.close();
    srv.close();
  }

  console.log("Ringkasan KB-11: " + (total - fails) + "/" + total + " lulus.");
  process.exit(fails ? 1 : 0);
})();
