/* Uji otomatis KB-9: cadangan simpanan lewat gambar PNG ("AET1") dan berkas .txt di Pengaturan.
 * Modul asli semua, profil peramban uji terpisah (tidak pernah menyentuh profil perangkat pemain).
 * Jalankan dari akar repo:  node tests/kb9_uji.js
 */
"use strict";
const http = require("http"), fs = require("fs"), os = require("os"), path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const KEY = "aeterna_pwa_save_v3";
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".txt": "text/plain", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2",
  ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".mp4": "video/mp4"
};
const J = JSON.stringify;

const MSG_RESENT = "Gambar ini sudah diperkecil atau dikirim ulang lewat aplikasi chat. Simpanan sekarang tidak berubah.";
const MSG_NOT_OURS = "Ini bukan gambar cadangan game ini, atau sudah diperkecil atau dipotong. Simpanan sekarang tidak berubah.";
const MSG_IMG_BROKEN = "Gambar cadangan rusak. Simpanan sekarang tidak berubah.";
const MSG_FILE_BROKEN = "Berkas cadangan rusak. Simpanan sekarang tidak berubah.";

let total = 0, fails = 0, browser, base, tmpDir;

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

function spyInit(store) {
  if (!sessionStorage.getItem("__kb9_init")) {
    sessionStorage.setItem("__kb9_init", "1");
    Object.keys(store || {}).forEach((k) => localStorage.setItem(k, store[k]));
  }
  const S = window.__kb9 = { writes: [], saves: [], exports: [], fileClicks: [], dlClicks: [], acceptMutations: 0 };
  ["setItem", "removeItem"].forEach((m) => {
    const real = Storage.prototype[m];
    Storage.prototype[m] = function (k) {
      if (this === localStorage) {
        S.writes.push(m + ":" + k);
        if (k === "aeterna_pwa_save_v3") S.saves.push(m);
      }
      return real.apply(this, arguments);
    };
  });
  const inClick = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () {
    if (this.type === "file") {
      S.fileClicks.push({ id: this.id, accept: this.accept, capture: this.hasAttribute("capture"), valBefore: this.value });
    }
    return inClick.apply(this, arguments);
  };
  const aClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute("download")) S.dlClicks.push(this.download);
    return aClick.apply(this, arguments);
  };
  const setAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, val) {
    if (this.tagName === "INPUT" && this.type === "file" && String(name).toLowerCase() === "accept") S.acceptMutations++;
    return setAttr.apply(this, arguments);
  };
}

async function openPage(store) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 760 }, hasTouch: true, acceptDownloads: true, serviceWorkers: "block" });
  const page = await ctx.newPage(), errors = [], dialogs = [];
  page.on("console", (m) => { if (m.type() === "error" && !/title\.mp3|Failed to load resource/.test(m.text() + " " + m.location().url)) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("dialog", (d) => { dialogs.push(d.message()); d.dismiss(); });
  await page.addInitScript(spyInit, Object.assign({ aeterna_pwa_settings: J({ tutorial: false }) }, store || {}));
  await page.goto(base);
  await page.waitForFunction(() => window.UI && window.Sistem && window.Tempur);
  await page.evaluate(() => {
    const orig = Sistem.exportCode;
    Sistem.exportCode = function () {
      const c = orig.apply(this, arguments);
      window.__kb9.exports.push(c);
      return c;
    };
    const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "accept");
    if (desc && desc.set) {
      Object.defineProperty(HTMLInputElement.prototype, "accept", {
        get: desc.get,
        set: function (v) { if (this.type === "file") window.__kb9.acceptMutations++; return desc.set.call(this, v); }
      });
    }
  });
  return { page, ctx, errors, dialogs, ev: (fn, arg) => page.evaluate(fn, arg), close: () => ctx.close() };
}

function diffSave(rawA, rawB) {
  const flat = (o, pre, out) => {
    if (o && typeof o === "object") {
      if (Array.isArray(o)) {
        out[pre] = "arr:" + o.length;
        o.forEach((v, i) => flat(v, pre + "[" + i + "]", out));
      } else {
        const ks = Object.keys(o).sort();
        out[pre] = "obj:" + ks.join(",");
        ks.forEach((k) => flat(o[k], pre ? pre + "." + k : k, out));
      }
    } else out[pre] = J(o);
    return out;
  };
  const a = flat(JSON.parse(rawA), "", {}), b = flat(JSON.parse(rawB), "", {});
  return [...new Set(Object.keys(a).concat(Object.keys(b)))]
    .filter((k) => a[k] !== b[k] && k !== "meta.savedAt")
    .map((k) => [k, a[k], b[k]]);
}

function nameMatchesClock(fileName, ext, beforeMs, afterMs) {
  const re = new RegExp("^aeterna-cadangan-(\\d{4})(\\d{2})(\\d{2})-(\\d{2})(\\d{2})\\." + ext + "$");
  const m = re.exec(fileName);
  if (!m) return false;
  const stamp = (ms) => {
    const d = new Date(ms), p = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes());
  };
  const got = m[1] + m[2] + m[3] + "-" + m[4] + m[5];
  const marks = new Set([stamp(beforeMs - 60000), stamp(beforeMs), stamp(afterMs), stamp(afterMs + 60000)]);
  return marks.has(got);
}

(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kb9-"));
  const srv = await serve();
  base = "http://127.0.0.1:" + srv.address().port + "/";
  browser = await chromium.launch();

  try {
    // -------------------------------------------------------------------------
    // 1. Antarmuka Pengaturan & pemisahan kedua input berkas
    // -------------------------------------------------------------------------
    console.log("1. Antarmuka Pengaturan & input berkas terpisah");
    const t1 = await openPage();
    await t1.page.click(".title-low [data-open=settings]");
    const uiInfo = await t1.ev(() => {
      const $ = (q) => document.querySelector(q);
      const old = ["#btn-export", "#save-code", "#btn-copy-code", "#btn-import", "#panel-settings textarea"].map((q) => Boolean($(q)));
      const btns = [
        ["#btn-backup-image", "Simpan cadangan (gambar)"],
        ["#btn-restore-image", "Pulihkan dari gambar"],
        ["#btn-check-image", "Cek gambar cadangan"],
        ["#btn-backup-file", "Simpan cadangan (berkas)"],
        ["#btn-restore-file", "Pulihkan dari berkas"]
      ].map(([q, lbl]) => {
        const el = $(q);
        return el ? [el.textContent.trim() === lbl, Boolean(el.offsetParent)] : [false, false];
      });
      const note = $("#panel-settings").innerText.includes("Mau mengirim gambar cadangan? Kirim sebagai dokumen, bukan foto.");
      const inputs = [...document.querySelectorAll('input[type="file"]')].map((el) => ({
        id: el.id, accept: el.accept, hidden: el.hidden, visible: Boolean(el.offsetParent), capture: el.hasAttribute("capture")
      }));
      return { old, btns, note, inputs };
    });
    check("Kontrol kode panjang lama sudah dihapus seluruhnya", uiInfo.old.every((x) => !x), uiInfo.old);
    check("Kelima tombol baru berlabel tepat; dari layar judul hanya tiga tombol pemulihan/cek yang tampil",
      J(uiInfo.btns) === J([[true, false], [true, true], [true, true], [true, false], [true, true]]), uiInfo.btns);
    check("Keterangan kirim sebagai dokumen tampil di Pengaturan", uiInfo.note, uiInfo);
    check("Dua input berkas terpisah, tersembunyi, tanpa capture (image/* dan .txt,text/plain)",
      uiInfo.inputs.length === 2 &&
      uiInfo.inputs.every((i) => i.hidden && !i.visible && !i.capture) &&
      uiInfo.inputs.some((i) => i.accept === "image/*") &&
      uiInfo.inputs.some((i) => i.accept === ".txt,text/plain"), uiInfo.inputs);

    // -------------------------------------------------------------------------
    // 2. Unduhan, nama berkas, format piksel AET1, serta bolak-balik gambar & berkas
    // -------------------------------------------------------------------------
    console.log("2. Bolak-balik gambar dan berkas lewat tombol asli");
    const originInfo = await t1.ev((key) => {
      UI.closeModal();
      Sistem.newGame("STANDARD");
      ["toma", "nata"].forEach((id) => Sistem.recruitCompanion(id));
      Sistem.setActiveParty(["sora", "toma"], null);
      const st = Sistem.state;
      st.world.floor = 6;
      st.world.highestFloor = 7;
      st.world.day = 19;
      st.world.coins = 5432;
      st.roster.sora.lv = 9;
      st.roster.sora.exp = 88;
      st.roster.sora.statPoints = 4;
      st.roster.sora.sp = 2;
      Sistem.allocateStat("sora", "might", 2);
      Sistem.learnOrUpgradeSkill("sora", "sora_heavy");
      st.inventory.bag.potion = 5;
      st.inventory.pouch.potion = 3;
      st.inventory.materials.mat_z1_u = 11;
      const g = Sistem.createGearItem({ slot: "weapon", subtype: "sword", zone: 1, grade: "UNCOMMON" });
      st.inventory.gearBag.push(g);
      Sistem.equipGear("sora", g.uid);
      st.inventory.gearBag.push(Sistem.createGearItem({ slot: "armor", subtype: "armor", zone: 1, grade: "COMMON" }));
      Sistem.addUnappraised(1, "RARE", "Relik Uji — Aeterna");
      Sistem.setFlag("KB9_UJI_UTF8", true);
      Sistem.save();
      UI.switchScreen("MENU");
      UI.openPanel("settings");
      window.__kb9.exports.length = 0;
      return { raw: localStorage.getItem(key), dateText: Sistem.getDateString(19) };
    }, KEY);

    const beforePng = Date.now();
    const [dlPng] = await Promise.all([t1.page.waitForEvent("download"), t1.page.click("#btn-backup-image")]);
    const afterPng = Date.now();
    const pngName = dlPng.suggestedFilename();
    const pngPath = path.join(tmpDir, pngName);
    await dlPng.saveAs(pngPath);

    const beforeTxt = Date.now();
    const [dlTxt] = await Promise.all([t1.page.waitForEvent("download"), t1.page.click("#btn-backup-file")]);
    const afterTxt = Date.now();
    const txtName = dlTxt.suggestedFilename();
    const txtPath = path.join(tmpDir, txtName);
    await dlTxt.saveAs(txtPath);

    check("Nama unduhan gambar dan berkas sesuai pola aeterna-cadangan-YYYYMMDD-HHMM.(png|txt)",
      nameMatchesClock(pngName, "png", beforePng, afterPng) && nameMatchesClock(txtName, "txt", beforeTxt, afterTxt),
      [pngName, txtName]);

    const txtContent = fs.readFileSync(txtPath, "utf8");
    const pngBytes = [...fs.readFileSync(pngPath)];
    const codecCheck = await t1.ev(async (bytes) => {
      const u8 = new Uint8Array(bytes);
      const sigOk = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => u8[i] === v);
      const blob = new Blob([u8], { type: "image/png" });
      const bmp = await createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
      const w = bmp.width, h = bmp.height;
      const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      const ctx = cv.getContext("2d"); ctx.drawImage(bmp, 0, 0); bmp.close();
      const d = ctx.getImageData(0, 0, w, h).data;
      let blocksOk = true, alphaOk = true, levelsOk = true;
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
          const i0 = (y * w + x) * 4;
          for (let c = 0; c < 3; c++) if (d[i0 + c] % 85 !== 0) levelsOk = false;
          for (let dy = 0; dy < 2; dy++) {
            for (let dx = 0; dx < 2; dx++) {
              const idx = ((y + dy) * w + x + dx) * 4;
              if (d[idx + 3] !== 255) alphaOk = false;
              if (d[idx] !== d[i0] || d[idx + 1] !== d[i0 + 1] || d[idx + 2] !== d[i0 + 2]) blocksOk = false;
            }
          }
        }
      }
      const sisiData = w / 2;
      const sym = (j) => {
        const p = Math.floor(j / 3), x = (p % sisiData) * 2, y = Math.floor(p / sisiData) * 2;
        return Math.round((d[(y * w + x) * 4 + (j % 3)]) / 85);
      };
      const read = (off, n) => {
        const out = new Uint8Array(n);
        for (let i = 0; i < n; i++) {
          const j = (off + i) * 4;
          out[i] = (sym(j) << 6) | (sym(j + 1) << 4) | (sym(j + 2) << 2) | sym(j + 3);
        }
        return out;
      };
      const head = read(0, 40);
      const magic = String.fromCharCode(head[0], head[1], head[2], head[3]);
      const len = new DataView(head.buffer).getUint32(4);
      const gz = read(40, len);
      const sha = new Uint8Array(await crypto.subtle.digest("SHA-256", gz));
      const shaOk = sha.every((v, i) => head[8 + i] === v);
      const rawBytes = new Uint8Array(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
      const decodedText = new TextDecoder("utf-8", { fatal: true }).decode(rawBytes);
      return {
        sigOk, squareEven: w === h && w % 2 === 0 && w > 0 && w <= 4096,
        blocksOk, alphaOk, levelsOk, magic, shaOk,
        decodedMatchesExport: decodedText === window.__kb9.exports[0],
        txtExport: window.__kb9.exports[1],
        fileClicksOnBackup: window.__kb9.fileClicks.length
      };
    }, pngBytes);

    check("Format PNG AET1 sah (persegi <=4096, blok 2x2, 2-bit R/G/B, alpha 255, SHA-256, gzip) dan teks sama persis dengan exportCode()",
      codecCheck.sigOk && codecCheck.squareEven && codecCheck.blocksOk && codecCheck.alphaOk &&
      codecCheck.levelsOk && codecCheck.magic === "AET1" && codecCheck.shaOk &&
      codecCheck.decodedMatchesExport && txtContent === codecCheck.txtExport && codecCheck.fileClicksOnBackup === 0,
      Object.assign({}, codecCheck, { txtExport: undefined }));

    // Ganti ke permainan lain, lalu pulihkan dari gambar lewat tombol asli
    const otherSave = await t1.ev((key) => {
      Sistem.newGame("STANDARD");
      Sistem.state.world.coins = 10;
      Sistem.save();
      UI.switchScreen("MENU");
      UI.openPanel("settings");
      window.__kb9.saves.length = 0;
      return localStorage.getItem(key);
    }, KEY);

    const [fcImg] = await Promise.all([t1.page.waitForEvent("filechooser"), t1.page.click("#btn-restore-image")]);
    await fcImg.setFiles(pngPath);
    await t1.page.waitForSelector("#panel-confirm:not([hidden])");
    const confirmBeforeYes = await t1.ev((key) => ({
      text: document.querySelector("#panel-confirm p").textContent,
      coinsBefore: Sistem.state.world.coins,
      saveUnchangedBeforeYes: localStorage.getItem(key),
      writesBeforeYes: window.__kb9.saves.length,
      clickInfo: window.__kb9.fileClicks[window.__kb9.fileClicks.length - 1]
    }), KEY);
    check("Pulihkan dari gambar: ringkasan lantai, level, tanggal game, dan waktu dibuat tampil; sebelum setuju save belum berubah",
      confirmBeforeYes.text.includes("Lantai 6") &&
      confirmBeforeYes.text.includes("Lv 9") &&
      confirmBeforeYes.text.includes(originInfo.dateText) &&
      confirmBeforeYes.text.includes("dibuat ") &&
      confirmBeforeYes.coinsBefore === 10 &&
      confirmBeforeYes.saveUnchangedBeforeYes === otherSave &&
      confirmBeforeYes.writesBeforeYes === 0, confirmBeforeYes);

    await t1.page.click("#panel-confirm .btn.primary");
    await t1.page.waitForSelector("#panel-settings:not([hidden])");
    const afterImgRestore = await t1.ev((key) => ({
      raw: localStorage.getItem(key),
      hudLv: document.getElementById("hud-lv").textContent,
      coins: Sistem.state.world.coins,
      floor: Sistem.state.world.floor
    }), KEY);
    const imgDiff = diffSave(originInfo.raw, afterImgRestore.raw);
    check("Bolak-balik gambar: save sesudah dipulihkan sama persis dengan save asal (kecuali meta.savedAt) dan HUD terbarui",
      imgDiff.length === 0 && afterImgRestore.hudLv === "Lv 9" && afterImgRestore.coins === 5432 && afterImgRestore.floor === 6,
      { imgDiff, hudLv: afterImgRestore.hudLv, coins: afterImgRestore.coins });
    await t1.close();

    // Bolak-balik berkas dari layar judul (tanpa permainan aktif) + segarkan tombol Lanjutkan
    const t2 = await openPage();
    await t2.page.click(".title-low [data-open=settings]");
    const [fcTxt] = await Promise.all([t2.page.waitForEvent("filechooser"), t2.page.click("#btn-restore-file")]);
    await fcTxt.setFiles(txtPath);
    await t2.page.waitForSelector("#panel-confirm:not([hidden])");
    const txtConfirm = await t2.ev(() => ({
      text: document.querySelector("#panel-confirm p").textContent,
      stateBefore: Sistem.state,
      clickInfo: window.__kb9.fileClicks[window.__kb9.fileClicks.length - 1]
    }));
    await t2.page.click("#panel-confirm .btn.primary");
    await t2.page.waitForSelector("#panel-settings:not([hidden])");
    await t2.page.click("#sheet header [data-close]");
    const afterTxtRestore = await t2.ev((key) => ({
      raw: localStorage.getItem(key),
      contVisible: !document.getElementById("btn-continue").hidden,
      contInfo: document.getElementById("continue-info").textContent
    }), KEY);
    const txtDiff = diffSave(originInfo.raw, afterTxtRestore.raw);
    check("Bolak-balik berkas dari layar judul: save sama persis dengan save asal (kecuali meta.savedAt) dan tombol Lanjutkan disegarkan",
      txtConfirm.stateBefore === null &&
      txtConfirm.text.includes("Lantai 6") && txtConfirm.text.includes("Lv 9") && txtConfirm.text.includes(originInfo.dateText) &&
      txtConfirm.clickInfo.accept === ".txt,text/plain" && !txtConfirm.clickInfo.capture &&
      txtDiff.length === 0 && afterTxtRestore.contVisible &&
      afterTxtRestore.contInfo === "Lantai 6 \u00B7 Lv 9 \u00B7 " + originInfo.dateText,
      { txtDiff, afterTxtRestore, txtConfirm });
    await t2.close();

    // -------------------------------------------------------------------------
    // 3. Cek gambar cadangan, Batal konfirmasi, pemilih gambar vs berkas, pilih ulang berkas sama
    // -------------------------------------------------------------------------
    console.log("3. Cek gambar, Batal konfirmasi, dan pemisahan input gambar vs berkas");
    const t3 = await openPage({ [KEY]: otherSave });
    // Mulai dari layar judul (state null, save otherSave ada di localStorage)
    await t3.ev(() => { window.__kb9.writes.length = 0; window.__kb9.fileClicks.length = 0; });
    await t3.page.click(".title-low [data-open=settings]");

    const [fcCheck] = await Promise.all([t3.page.waitForEvent("filechooser"), t3.page.click("#btn-check-image")]);
    await fcCheck.setFiles(pngPath);
    await t3.page.waitForFunction(() => /Utuh/.test(document.getElementById("toast-root").textContent));
    const checkRes = await t3.ev((key) => ({
      toast: document.getElementById("toast-root").textContent,
      state: Sistem.state,
      raw: localStorage.getItem(key),
      writes: window.__kb9.writes.slice(),
      clicks: window.__kb9.fileClicks.slice()
    }), KEY);
    check("Cek gambar cadangan: menampilkan 'Utuh' + ringkasan lengkap tanpa menulis apa pun",
      checkRes.toast.includes("Utuh") &&
      checkRes.toast.includes("Lantai 6") &&
      checkRes.toast.includes("Lv 9") &&
      checkRes.toast.includes(originInfo.dateText) &&
      checkRes.toast.includes("dibuat ") &&
      checkRes.state === null &&
      checkRes.raw === otherSave &&
      checkRes.writes.length === 0, checkRes);

    // Pilih berkas gambar yang SAMA lagi lewat Pulihkan dari gambar, lalu Batal; lalu ulangi lagi berkas yang sama!
    for (let round = 0; round < 2; round++) {
      const [fcSame] = await Promise.all([t3.page.waitForEvent("filechooser"), t3.page.click("#btn-restore-image")]);
      await fcSame.setFiles(pngPath);
      await t3.page.waitForSelector("#panel-confirm:not([hidden])");
      await t3.page.locator("#panel-confirm button", { hasText: "Batal" }).click();
      await t3.page.waitForSelector("#panel-settings:not([hidden])");
    }
    const [fcCancelTxt] = await Promise.all([t3.page.waitForEvent("filechooser"), t3.page.click("#btn-restore-file")]);
    await fcCancelTxt.setFiles(txtPath);
    await t3.page.waitForSelector("#panel-confirm:not([hidden])");
    await t3.page.locator("#panel-confirm button", { hasText: "Batal" }).click();
    await t3.page.waitForSelector("#panel-settings:not([hidden])");

    const cancelRes = await t3.ev((key) => ({
      state: Sistem.state,
      raw: localStorage.getItem(key),
      writes: window.__kb9.writes.slice(),
      clicks: window.__kb9.fileClicks.slice(),
      acceptMutations: window.__kb9.acceptMutations
    }), KEY);
    check("Batal pada konfirmasi gambar maupun berkas tidak mengubah state maupun save; berkas yang sama bisa dipilih ulang",
      cancelRes.state === null && cancelRes.raw === otherSave && cancelRes.writes.length === 0 && cancelRes.clicks.length === 4,
      cancelRes);
    check("Tombol gambar (Pulihkan & Cek) hanya pernah membuka input accept='image/*' tanpa capture, tidak pernah input berkas",
      cancelRes.clicks.slice(0, 3).every((c) => c.accept === "image/*" && !c.capture && c.valBefore === "") &&
      cancelRes.clicks[3].accept === ".txt,text/plain" && !cancelRes.clicks[3].capture && cancelRes.clicks[3].valBefore === "" &&
      cancelRes.acceptMutations === 0, cancelRes.clicks);

    // -------------------------------------------------------------------------
    // 4. Penolakan berkas tidak sah / rusak & pesan gagal yang sesuai
    // -------------------------------------------------------------------------
    console.log("4. Penolakan gambar WBB1, JPEG, terpotong, diubah, gzip rusak, dan berkas rusak");
    const badFiles = await t3.ev(async (origBytes) => {
      const toArr = async (blob) => [...new Uint8Array(await blob.arrayBuffer())];
      const origBlob = new Blob([new Uint8Array(origBytes)], { type: "image/png" });
      const bmp = await createImageBitmap(origBlob, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
      const w = bmp.width, h = bmp.height;

      const makeCanvas = (cw, ch) => {
        const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
        return [cv, cv.getContext("2d")];
      };
      const blobOf = (cv, type) => new Promise((ok) => cv.toBlob(ok, type || "image/png", 0.85));

      // Helper kemas paket -> PNG blok 2x2
      const packToPng = async (magicStr, payloadBytes, forceSha) => {
        const sha = forceSha || new Uint8Array(await crypto.subtle.digest("SHA-256", payloadBytes));
        const pkt = new Uint8Array(40 + payloadBytes.length);
        for (let i = 0; i < 4; i++) pkt[i] = magicStr.charCodeAt(i);
        new DataView(pkt.buffer).setUint32(4, payloadBytes.length);
        pkt.set(sha, 8);
        pkt.set(payloadBytes, 40);
        const sd = Math.ceil(Math.sqrt(Math.ceil((pkt.length * 4) / 3))), s = sd * 2;
        const rgba = new Uint8ClampedArray(s * s * 4);
        for (let i = 3; i < rgba.length; i += 4) rgba[i] = 255;
        for (let j = 0; j < pkt.length * 4; j++) {
          const val = ((pkt[j >> 2] >> (6 - 2 * (j % 4))) & 3) * 85;
          const p = Math.floor(j / 3), x = (p % sd) * 2, y = Math.floor(p / sd) * 2;
          for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) rgba[((y + dy) * s + x + dx) * 4 + (j % 3)] = val;
        }
        const [cv, ctx] = makeCanvas(s, s);
        ctx.putImageData(new ImageData(rgba, s, s), 0, 0);
        return toArr(await blobOf(cv, "image/png"));
      };

      const gz = new Uint8Array(await new Response(new Blob([new TextEncoder().encode("AET3:uji")]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
      const wbb1 = await packToPng("WBB1", gz);
      const badGzip = await packToPng("AET1", new Uint8Array([9, 8, 7, 6, 5, 4, 3, 2, 1]));

      // JPEG dari gambar asli
      const [cvJpg, ctxJpg] = makeCanvas(w, h);
      ctxJpg.drawImage(bmp, 0, 0);
      const jpeg = await toArr(await blobOf(cvJpg, "image/jpeg"));

      // Terpotong tidak persegi (lebar x tinggi-4)
      const [cvRect, ctxRect] = makeCanvas(w, Math.max(4, h - 4));
      ctxRect.drawImage(bmp, 0, 0);
      const cropRect = await toArr(await blobOf(cvRect, "image/png"));

      // Terpotong persegi kecil di kiri-atas (16x16: muat 48 byte >= 40 kepala, AET1 masih terbaca, panjang > muat - 40)
      const [cvSq, ctxSq] = makeCanvas(16, 16);
      ctxSq.drawImage(bmp, 0, 0);
      const cropSq = await toArr(await blobOf(cvSq, "image/png"));

      // Isi piksel data diubah di tengah gambar (SHA-256 tidak cocok)
      const [cvEdit, ctxEdit] = makeCanvas(w, h);
      ctxEdit.drawImage(bmp, 0, 0);
      const imgData = ctxEdit.getImageData(0, 0, w, h);
      const midY = Math.floor(h / 2) & ~1, midX = Math.floor(w / 2) & ~1;
      const flipped = imgData.data[(midY * w + midX) * 4] === 0 ? 255 : 0;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) imgData.data[((midY + dy) * w + midX + dx) * 4] = flipped;
      ctxEdit.putImageData(imgData, 0, 0);
      const edited = await toArr(await blobOf(cvEdit, "image/png"));

      bmp.close();
      return { wbb1, jpeg, cropRect, cropSq, edited, badGzip };
    }, pngBytes);

    const writeTmp = (name, arrOrStr) => {
      const p = path.join(tmpDir, name);
      fs.writeFileSync(p, typeof arrOrStr === "string" ? arrOrStr : Buffer.from(arrOrStr));
      return p;
    };
    const fWbb1 = writeTmp("wbb1.png", badFiles.wbb1);
    const fJpeg = writeTmp("chat.jpg", badFiles.jpeg);
    const fCropRect = writeTmp("crop_rect.png", badFiles.cropRect);
    const fCropSq = writeTmp("crop_sq.png", badFiles.cropSq);
    const fCutBytes = writeTmp("cut_bytes.png", pngBytes.slice(0, Math.floor(pngBytes.length / 2)));
    const fEdited = writeTmp("edited.png", badFiles.edited);
    const fBadGzip = writeTmp("bad_gzip.png", badFiles.badGzip);
    const fBadTxt = writeTmp("rusak.txt", "bukan_kode_cadangan");
    const badVerJson = JSON.parse(originInfo.raw);
    badVerJson.meta.version = "99.9";
    const fBadVerTxt = writeTmp("versi_asing.txt", "AET3:" + Buffer.from(J(badVerJson), "utf8").toString("base64"));

    // Aktifkan permainan dengan koin 777 supaya kita bisa membuktikan baik Sistem.state maupun localStorage tidak berubah
    const activeSnap = await t3.ev((key) => {
      UI.closeModal();
      Sistem.load();
      Sistem.state.world.coins = 777;
      Sistem.save();
      UI.switchScreen("MENU");
      UI.openPanel("settings");
      window.__kb9.writes.length = 0;
      return { raw: localStorage.getItem(key), stateJson: JSON.stringify(Sistem.state) };
    }, KEY);

    const tryBad = async (btnSel, filePath) => {
      await t3.ev(() => { document.getElementById("toast-root").textContent = ""; window.__kb9.writes.length = 0; });
      const [fc] = await Promise.all([t3.page.waitForEvent("filechooser"), t3.page.click(btnSel)]);
      await fc.setFiles(filePath);
      await t3.page.waitForFunction(() => document.getElementById("toast-root").textContent.trim().length > 0 ||
        (document.getElementById("panel-confirm") && !document.getElementById("panel-confirm").hidden));
      return t3.ev((key) => ({
        toast: document.getElementById("toast-root").textContent.trim(),
        confirmOpen: Boolean(document.getElementById("panel-confirm") && !document.getElementById("panel-confirm").hidden),
        writes: window.__kb9.writes.length,
        raw: localStorage.getItem(key),
        stateJson: JSON.stringify(Sistem.state)
      }), KEY);
    };

    const cases = [
      ["Gambar Workbench (WBB1)", "#btn-restore-image", fWbb1, MSG_NOT_OURS],
      ["Gambar Workbench (Cek)", "#btn-check-image", fWbb1, MSG_NOT_OURS],
      ["Gambar JPEG aplikasi chat", "#btn-restore-image", fJpeg, MSG_RESENT],
      ["Gambar JPEG (Cek)", "#btn-check-image", fJpeg, MSG_RESENT],
      ["Gambar dipotong tidak persegi", "#btn-restore-image", fCropRect, MSG_NOT_OURS],
      ["Gambar dipotong persegi (isi terpotong)", "#btn-restore-image", fCropSq, MSG_IMG_BROKEN],
      ["Berkas PNG terpotong byte-nya", "#btn-restore-image", fCutBytes, MSG_IMG_BROKEN],
      ["Gambar dengan isi piksel diubah (SHA-256)", "#btn-restore-image", fEdited, MSG_IMG_BROKEN],
      ["Gambar dengan isi diubah (Cek)", "#btn-check-image", fEdited, MSG_IMG_BROKEN],
      ["Gambar dengan isi gzip rusak", "#btn-restore-image", fBadGzip, MSG_IMG_BROKEN],
      ["Berkas .txt rusak", "#btn-restore-file", fBadTxt, MSG_FILE_BROKEN]
    ];
    for (const [label, btn, file, expectedMsg] of cases) {
      const r = await tryBad(btn, file);
      check(label + ": ditolak dengan pesan tepat, tanpa konfirmasi, save & state tidak berubah",
        r.toast === expectedMsg && !r.confirmOpen && r.writes === 0 &&
        r.raw === activeSnap.raw && r.stateJson === activeSnap.stateJson, r);
    }

    // Cadangan dengan ringkasan terbaca tetapi ditolak pemeriksaan penuh Sistem.importCode
    const verStep = await tryBad("#btn-restore-file", fBadVerTxt);
    await t3.page.click("#panel-confirm .btn.primary");
    await t3.page.waitForSelector("#panel-settings:not([hidden])");
    const verAfter = await t3.ev((key) => ({
      toast: document.getElementById("toast-root").textContent,
      writes: window.__kb9.writes.length,
      raw: localStorage.getItem(key),
      stateJson: JSON.stringify(Sistem.state)
    }), KEY);
    check("Ditolak Sistem.importCode sesudah konfirmasi: pesan alasan tampil, save & state tetap utuh",
      verStep.confirmOpen && /Versi kode cadangan/.test(verAfter.toast) &&
      verAfter.writes === 0 && verAfter.raw === activeSnap.raw && verAfter.stateJson === activeSnap.stateJson,
      [verStep, verAfter]);

    // -------------------------------------------------------------------------
    // 5. Kunci saat laga, di layar Ulangi/Mundur, dan pemilihan berkas selesai belakangan
    // -------------------------------------------------------------------------
    console.log("5. Kunci saat laga dan di layar Ulangi/Mundur");
    const lockRes = await t3.ev(async (key) => {
      const IDS = ["btn-backup-image", "btn-restore-image", "btn-check-image", "btn-backup-file", "btn-restore-file"];
      const T = Tempur._test, sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const snapRaw = localStorage.getItem(key);

      const probePhase = async () => {
        const phaseState = JSON.stringify(Sistem.state);
        UI.switchScreen("MENU");
        UI.openPanel("settings");
        const disabled = IDS.map((id) => document.getElementById(id).disabled);
        const labels = IDS.map((id) => /terkunci saat bertarung/.test(document.getElementById(id).textContent));
        window.__kb9.writes.length = 0;
        window.__kb9.fileClicks.length = 0;
        window.__kb9.dlClicks.length = 0;
        const expBefore = window.__kb9.exports.length;
        IDS.forEach((id) => {
          const b = document.getElementById(id);
          b.click();
          b.disabled = false;
          b.click();
        });
        await sleep(50);
        return {
          allDisabled: disabled.every(Boolean),
          allLabeled: labels.every(Boolean),
          noDownloads: window.__kb9.dlClicks.length === 0,
          noPickers: window.__kb9.fileClicks.length === 0,
          noExports: window.__kb9.exports.length === expBefore,
          noWrites: window.__kb9.writes.length === 0,
          saveIntact: localStorage.getItem(key) === snapRaw && JSON.stringify(Sistem.state) === phaseState
        };
      };

      // Saat laga aktif
      UI.closeModal();
      UI.switchScreen("BATTLE");
      Tempur.start({ zone: 1, floor: 3, canFlee: true, enemies: [{ speciesId: "mon_z1_wolf", level: 3 }] }, () => {});
      T.manual(true);
      const duringBattle = await probePhase();

      // Layar Ulangi / Mundur
      UI.switchScreen("BATTLE");
      T.B.allies.slice().forEach((a) => { if (a.alive) T.damage(a, 9999999); });
      if (T.B.phase !== "ENDED") T.nextTurn();
      for (let i = 0; i < 200 && !document.getElementById("battle-retry"); i++) await sleep(20);
      const duringChoice = await probePhase();
      const retryStillThere = Boolean(document.getElementById("battle-retry") && document.getElementById("battle-withdraw"));
      Tempur.stop();
      return { duringBattle, duringChoice, retryStillThere };
    }, KEY);

    check("Saat laga berjalan: kelima tombol terkunci, klik paksa tidak mengunduh, tidak membuka pemilih, dan tidak mengubah save",
      Object.values(lockRes.duringBattle).every(Boolean), lockRes.duringBattle);
    check("Di layar Ulangi/Mundur: kelima tombol tetap terkunci, klik paksa ditolak seluruhnya, pilihan Ulangi/Mundur utuh",
      Object.values(lockRes.duringChoice).every(Boolean) && lockRes.retryStillThere, lockRes);

    // Pemilihan berkas selesai belakangan (pemilih dibuka sebelum laga, selesai saat laga sudah aktif)
    await t3.ev(() => { UI.switchScreen("MENU"); UI.openPanel("settings"); window.__kb9.writes.length = 0; });
    const [fcLate] = await Promise.all([t3.page.waitForEvent("filechooser"), t3.page.click("#btn-restore-image")]);
    await t3.ev(() => {
      UI.closeModal();
      UI.switchScreen("BATTLE");
      Tempur.start({ zone: 1, floor: 3, canFlee: true, enemies: [{ speciesId: "mon_z1_wolf", level: 3 }] }, () => {});
      Tempur._test.manual(true);
    });
    await fcLate.setFiles(pngPath);
    await t3.page.waitForTimeout(80);
    const lateRes = await t3.ev((key) => {
      const confirmOpen = Boolean(document.getElementById("panel-confirm") && !document.getElementById("panel-confirm").hidden);
      const res = {
        confirmOpen,
        toast: document.getElementById("toast-root").textContent,
        writes: window.__kb9.writes.length,
        coins: Sistem.state.world.coins,
        raw: localStorage.getItem(key)
      };
      Tempur.stop();
      return res;
    }, KEY);
    check("Pemilihan berkas yang selesai sesudah laga dimulai tetap ditolak dan tidak mengubah save/state",
      !lateRes.confirmOpen && /Tidak bisa dilakukan saat bertarung/.test(lateRes.toast) &&
      lateRes.writes === 0 && lateRes.coins === 777 && lateRes.raw === activeSnap.raw, lateRes);

    check("Tanpa galat konsol dan dialog bawaan peramban", !t3.errors.length && !t3.dialogs.length, [t3.errors, t3.dialogs]);
    await t3.close();
  } finally {
    if (browser) await browser.close();
    srv.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log("\nHasil: " + (total - fails) + "/" + total + " lulus.");
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  if (tmpDir) try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_) {}
  console.error(e);
  process.exit(2);
});
