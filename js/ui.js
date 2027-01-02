/**
 * Menara Aeterna PWA (v3.0) — Global UI Controller & Panels
 * File   : js/ui.js
 * Global : window.UI
 * Kontrak: P0 Bab 3.1 (window.UI), index.html DOM Hooks
 * Delegasi: [data-go], [data-open], [data-close]
 */
(function (global) {
  "use strict";

  const SAVE_KEY = "aeterna_pwa_save_v3";

  const PANEL_ALIAS = {
    // RU-1: layar Karakter; "party" dan "skills" hanya alias untuk pemanggil lama.
    character: "character",
    party: "character",
    skill: "character",
    skills: "character",
    bag: "gear",
    gear: "gear",
    item: "gear",
    setting: "settings",
    settings: "settings",
    market: "market",
    quest: "quest",
    explore: "explore",
    // PE-5b
    menu: "quickmenu",
    quickmenu: "quickmenu",
    warp: "warp",
    inn: "inn",
    codex: "codex", // TU-9
    // RU-3: dibuka dari layar judul
    newgame: "newgame",
    about: "about",
    guide: "guide" // Panduan: isi tutorial untuk dibaca ulang
  };

  // PE-5b: "TOWN" bukan lagi layar sendiri. switchScreen("TOWN") = alias yang membuka peta kota zona
  // saat ini (town_z<zona>) lewat Roaming.start lalu menampilkan ROAMING (openTownMap).
  const SCREEN_MAP = {
    TITLE:   "screen-title",
    ROAMING: "screen-roaming",
    BATTLE:  "screen-battle",
    STORY:   "screen-story",
    MENU:    "screen-menu"
  };

  const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

  // Penjelasan tiap stat: Sistem.getStatInfo.
  const STAT_META = [
    { key: "might", label: "Might" },
    { key: "agi",   label: "Agility" },
    { key: "end",   label: "Endurance" },
    { key: "ins",   label: "Insight" },
    { key: "res",   label: "Resolve" }
  ];

  // --- Penjaga pertarungan (satu untuk semua menu & panel) ---
  // Semua kode UI memanggil Sistem lewat Sis. Selama pertarungan, termasuk layar Ulangi / Mundur, hanya fungsi baca
  // yang diteruskan; fungsi lain ditolak tanpa dijalankan, juga fungsi yang ditambahkan nanti. Panel tetap bisa dibuka.
  // Layar tempur (item, stance) dan adegan cerita memanggil Sistem sendiri, jadi tidak ikut tertahan.
  // Layar judul (permainan baru, muat save) memakai global.Sistem langsung.
  const READ_ONLY_CALL = /^(get|has|is|can|expTo|preview)[A-Z]/;
  const BATTLE_REJECT = Object.freeze({ ok: false, battleLocked: true, message: "Tidak bisa dilakukan saat bertarung. Panel hanya untuk melihat." });

  function isBattleLocked() {
    const T = global.Tempur;
    return Boolean(T && typeof T.getState === "function" && T.getState().active);
  }

  function isBattleReject(res) {
    return Boolean(res && res.battleLocked);
  }

  const Sis = new Proxy({}, {
    get: function (_, key) {
      const S = global.Sistem;
      const v = S ? S[key] : undefined;
      if (typeof v !== "function") return v;
      return function () {
        if (!READ_ONLY_CALL.test(key) && isBattleLocked()) return BATTLE_REJECT;
        return v.apply(S, arguments);
      };
    }
  });

  // Untuk aksi panel yang tidak lewat Sis (pindah peta, panel TES). true = ditolak, pesan sudah tampil.
  function rejectedInBattle() {
    if (!isBattleLocked()) return false;
    showResult(BATTLE_REJECT);
    return true;
  }

  // Tanya dulu dari dalam panel: act() hanya bila disetujui, lalu panelnya dibuka lagi (reopen) di gulungan semula.
  // Saat bertarung pertanyaan dilewati: aksinya langsung ditolak Sis.
  function askInPanel(text, yesLabel, act, reopen) {
    if (isBattleLocked()) { act(); return; }
    const top = $("sheet-body") ? $("sheet-body").scrollTop : 0;
    const from = trail.slice();
    confirmSheet(text, function (yes) {
      if (yes) act();
      updateHUD();
      // Lembar konfirmasi menggantikan panel: buka lagi sesudah lembar itu selesai ditutup.
      Promise.resolve().then(function () {
        trail = from; // Kembali tetap menuju panel sebelumnya
        reopen();
        if ($("sheet-body")) $("sheet-body").scrollTop = top;
      });
    }, { yes: yesLabel });
  }

  // Tampilan: catatan "hanya untuk melihat" di panel, dan tombol simpan / pengaturan yang mati.
  const BATTLE_LOCKED_IDS = ["btn-menu-save", "btn-menu-title", "btn-save", "opt-autotiming",
    "btn-backup-image", "btn-restore-image", "btn-check-image", "btn-backup-file", "btn-restore-file",
    "btn-settings-title"];
  function refreshBattleLock() {
    const locked = isBattleLocked();
    const body = $("sheet-body");
    if (body) {
      let note = $("battle-lock-note");
      if (!note) {
        note = document.createElement("p");
        note.id = "battle-lock-note";
        note.className = "muted";
        note.textContent = "Sedang bertarung: panel hanya untuk melihat.";
        body.insertBefore(note, body.firstChild);
      }
      note.hidden = !locked || currentPanel === "confirm"; // pertanyaan (Mundur) bukan panel lihat-lihat
    }
    BATTLE_LOCKED_IDS.forEach(function (id) {
      const b = $(id);
      if (!b) return;
      b.disabled = locked;
      const text = b.tagName === "INPUT" ? b.parentNode.querySelector("span") : b; // sakelar: teks ada di <span>
      if (!text) return;
      if (!text.dataset.label) text.dataset.label = text.textContent;
      text.textContent = text.dataset.label + (locked ? " (terkunci saat bertarung)" : "");
    });
  }

  // --- Internal UI State ---
  let currentScreen = "TITLE";
  const TOAST_MS = 4000; // FIX-3
  const QUEST_TARGET_TOAST_MS = 6000;
  let prevScreen = "TOWN";
  let currentPanel = null;

  const uiState = {
    exploreFloor: 1,
    exploreMapType: "FLOOR",
    questTab: "MAIN",
    // PE-5b: "BOARD" = dibuka dari objek Papan Quest di peta (ambil & klaim); "VIEW" = hanya melihat.
    questMode: "VIEW",
    marketTab: "PASAR",
    forgeSlot: "weapon",
    forgeFx: null,   // grade yang daftar efek acaknya sedang dibuka di Tempa
    marketGot: null, // hasil penilaian / tempa terakhir { tab, title, gear }
    forgeWeaponType: null,
    charId: "sora",
    charTab: "STATUS",
    gearSlotOpen: null, // slot di tab Gear yang daftar penggantinya sedang terbuka
    pendingStats: { might: 0, agi: 0, end: 0, ins: 0, res: 0 },
    skillBranchId: null,
    selectedSkillId: null,
    codexTab: "MONSTER",
    bagFilter: "ALL",
    bagSel: null // kunci barang terpilih di Tas (bagEntries)
  };

  function $(id) { return document.getElementById(id); }

  function playClick() {
    if (global.AudioFX && typeof global.AudioFX.playSFX === "function") {
      try { global.AudioFX.playSFX("ui_click"); } catch (_) { /* ignore */ }
    }
  }

  function formatDateFromDay(day) {
    const d = new Date(2026, 10, 6 + Math.max(0, (Number(day) || 1) - 1));
    return d.getDate() + " " + MONTHS_ID[d.getMonth()] + " " + d.getFullYear();
  }

  // Ada tidaknya tombol Lanjutkan hanya memakai Sistem.hasSave() (P0 Bab 2.2 butir 3).
  function hasSavedGame() {
    try { return Boolean(Sis.hasSave()); }
    catch (_) { return false; }
  }

  // --- Layar judul (RU-3, P0 5.9d) ---
  const TITLE_ART_DIR = "assets/bg/";
  const titleArt = { entry: null, ready: false, video: null, videoFailed: false, missing: {} }; // missing: berkas gambar yang gagal

  function titleScreens() {
    return (global.AeternaData && global.AeternaData.TITLE_SCREENS) || [];
  }

  // Entri terakhir yang flag-nya menyala; tanpa save (summary null) = entri pertama.
  function pickTitleScreen(summary) {
    const list = titleScreens();
    if (!summary) return list[0] || null;
    return list.filter((e) => !titleArt.missing[e.file] && (!e.reqFlag || summary.flags[e.reqFlag])).pop() || list[0] || null;
  }

  function showTitleArt(entry) {
    const img = $("title-img");
    if (!img || !entry || titleArt.entry === entry) return;
    dropTitleVideo();
    titleArt.entry = entry;
    titleArt.ready = false;
    titleArt.videoFailed = false;
    img.onload = function () {
      titleArt.ready = true;
      img.hidden = false;
      syncTitleVideo();
    };
    img.onerror = function () {
      img.hidden = true;
      titleArt.missing[entry.file] = true;
      const first = titleScreens()[0];
      if (entry !== first) showTitleArt(first);
    };
    img.src = TITLE_ART_DIR + entry.file;
  }

  // Video hanya hiasan di atas gambar diam: dipasang sesudah gambarnya tampil, terlihat sesudah benar-benar
  // berputar. Ditolak atau gagal = dilepas, gambar diam tetap ada.
  function syncTitleVideo() {
    const e = titleArt.entry;
    const want = currentScreen === "TITLE" && !gate.shut && titleArt.ready && Boolean(e && e.video) && !titleArt.videoFailed && !motionOff();
    if (!want) { dropTitleVideo(); return; }
    if (titleArt.video) return;
    const v = document.createElement("video");
    const fail = function () {
      if (titleArt.video !== v) return;
      titleArt.videoFailed = true;
      dropTitleVideo();
    };
    titleArt.video = v;
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.disablePictureInPicture = true;
    v.disableRemotePlayback = true;
    v.addEventListener("playing", function () { v.classList.add("on"); });
    v.addEventListener("error", fail);
    v.src = TITLE_ART_DIR + e.video;
    $("title-img").after(v);
    const p = v.play();
    if (p && typeof p.catch === "function") p.catch(fail);
  }

  // Lepas dari memori: sumber dikosongkan, bukan hanya disembunyikan.
  function dropTitleVideo() {
    const v = titleArt.video;
    if (!v) return;
    titleArt.video = null;
    v.pause();
    v.removeAttribute("src");
    v.load();
    v.remove();
  }

  // Isi layar judul mengikuti save di perangkat. Hanya membaca (P0 2.2). Save rusak: Lanjutkan tanpa ringkasan.
  function refreshTitle() {
    if (currentScreen !== "TITLE") return;
    const saved = hasSavedGame();
    const sum = saved && typeof Sis.getSaveSummary === "function" ? Sis.getSaveSummary() : null;
    if ($("btn-continue")) $("btn-continue").hidden = !saved;
    const info = $("continue-info");
    if (info) {
      info.hidden = !sum;
      info.textContent = sum ? "Lantai " + sum.floor + " \u00B7 Lv " + sum.lv + " \u00B7 " + sum.dateText : "";
    }
    showTitleArt(pickTitleScreen(sum));
    syncTitleVideo();
  }

  function enterTitle() {
    titleArt.videoFailed = false;
    refreshTitle();
    if (gate.shut) return; // musik dan video menunggu unduhan selesai (openGate)
    if (global.AudioFX && typeof global.AudioFX.playBGM === "function") {
      try { global.AudioFX.playBGM("title"); } catch (_) { /* ignore */ }
    }
  }

  function leaveTitle() {
    dropTitleVideo();
    if (global.AudioFX && typeof global.AudioFX.stopTitleBGM === "function") {
      try { global.AudioFX.stopTitleBGM(); } catch (_) { /* ignore */ }
    }
  }

  // Suara suasana hanya di peta: tempur, adegan, judul, dan layar Mundur menghentikannya. Roaming menyalakannya lagi.
  function stopAmbience() {
    if (global.AudioFX && typeof global.AudioFX.stopAmbience === "function") {
      try { global.AudioFX.stopAmbience(); } catch (_) { /* ignore */ }
    }
  }

  function bindTitle() {
    // Logo tidak ada: tulisan biasa.
    const logo = document.querySelector("#title-logo img");
    if (logo) {
      const useText = function () { logo.hidden = true; logo.nextElementSibling.hidden = false; };
      if (logo.complete && !logo.naturalWidth) useText();
      else logo.addEventListener("error", useText);
    }
    const mq = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq && typeof mq.addEventListener === "function") mq.addEventListener("change", syncTitleVideo);
  }

  // Font (P0 5.9h) diminta saat aplikasi dibuka. Masuk permainan (tulisan kanvas pertama) menunggu keduanya siap,
  // paling lama FONT_WAIT_MS sejak dibuka; gagal atau lewat batas: font bawaan HP.
  const FONT_WAIT_MS = 2000;
  const fontGate = { open: false, next: null };

  function loadFonts() {
    const release = function () {
      if (fontGate.open) return;
      fontGate.open = true;
      const next = fontGate.next;
      fontGate.next = null;
      if (next) next();
    };
    if (!document.fonts || typeof document.fonts.load !== "function") { release(); return; }
    const css = global.getComputedStyle(document.documentElement);
    Promise.all(["--serif", "--sans"].map(function (v) {
      return document.fonts.load("400 18px " + css.getPropertyValue(v)).catch(function () { /* font bawaan */ });
    })).then(release);
    setTimeout(release, FONT_WAIT_MS);
  }

  function whenFontsReady(fn) {
    if (fontGate.open) fn();
    else fontGate.next = fn; // ketukan berulang selama menunggu dihitung sekali
  }

  // Masuk permainan menunggu font, lalu semua SFX dan jingle (P0 5.10 A butir 7), paling lama SFX_WAIT_MS.
  const SFX_WAIT_MS = 5000;
  let startNext = null;

  function whenReadyToPlay(fn) {
    whenFontsReady(function () {
      const A = global.AudioFX;
      if (gate.skip || !A || typeof A.preloadSFX !== "function") { fn(); return; }
      const waiting = Boolean(startNext);
      startNext = fn; // ketukan berulang selama menunggu dihitung sekali
      if (waiting) return;
      const go = function () {
        const next = startNext;
        startNext = null;
        if (next) next();
      };
      setTimeout(go, SFX_WAIT_MS);
      Promise.all([A.preloadSFX(), A.preloadJingles()]).then(go, go);
    });
  }

  // --- Unduhan awal (P0 5.10 A) ---
  // Semua berkas di assets/daftar.json diunduh sebelum bermain. Service worker yang memeriksa dan mengunduh; di sini antrean
  // dan tampilannya. gate.shut = tombol layar judul belum boleh muncul. Tanpa service worker layar ini tidak pernah ada.
  // Uji otomatis (navigator.webdriver) melewatinya, kecuali alamatnya memuat ?unduhan=uji.
  const DL_PARALLEL = 6;
  const DL_TRIES = 3;             // percobaan per berkas sebelum berhenti dengan pesan
  const DL_RETRY_MS = 1000;
  const DL_SILENT_MS = 45000;     // service worker tidak menjawab selama ini: dianggap mati
  const DL_ACK_MS = 8000;         // batas jawaban pertama; lewat = service worker build lama
  const DL_NOTE_MS = 500;         // pemeriksaan pertama lebih lama dari ini: beri tahu pemain
  const DL_RUN_KEY = "aeterna_unduhan_jalan"; // halaman dimuat ulang di tengah unduhan: lanjut tanpa ketukan
  const DL_MESSAGES = {
    jaringan: "Tidak ada jaringan. Sambungkan internet, lalu coba lagi.",
    server: "Server belum menjawab dengan benar. Coba lagi sebentar lagi."
  };
  const gate = { skip: navigator.webdriver === true && !/[?&]unduhan=uji(&|$)/.test(global.location.search), shut: false, reg: null, touched: false };

  function shutGate() {
    if (gate.skip || !("serviceWorker" in navigator)) return;
    gate.shut = true;
    $("screen-title").classList.add("gated");
    ["pointerdown", "keydown"].forEach(function (ev) {
      document.addEventListener(ev, function () { gate.touched = true; }, { capture: true, once: true });
    });
    $("btn-download").addEventListener("click", function () { if (gate.onTap) gate.onTap(); });
  }

  function openGate() {
    if (!gate.shut) return;
    gate.shut = false;
    setDownloadRunning(false);
    $("screen-title").classList.remove("gated");
    $("download").hidden = true;
    if (currentScreen === "TITLE") enterTitle();
    const A = global.AudioFX;
    if (gate.touched && A && typeof A.preloadSFX === "function") {
      A.preloadSFX();
      A.preloadJingles();
    }
  }

  function setDownloadRunning(on) {
    try {
      if (on) sessionStorage.setItem(DL_RUN_KEY, "1");
      else sessionStorage.removeItem(DL_RUN_KEY);
    } catch (_) { /* ignore */ }
  }

  // Kirim satu pekerjaan ke service worker. Ditolak bila tidak ada kabar selama DL_SILENT_MS (kabar pertama: DL_ACK_MS).
  function askWorker(msg, onPart) {
    return new Promise(function (resolve, reject) {
      const worker = gate.reg && gate.reg.active;
      if (!worker) { reject(new Error("tanpa service worker")); return; }
      const ch = new MessageChannel();
      let timer = 0;
      const arm = function (ms) {
        clearTimeout(timer);
        timer = setTimeout(function () { ch.port1.close(); reject(new Error("service worker diam")); }, ms);
      };
      ch.port1.onmessage = function (ev) {
        if (!ev.data.end) { arm(DL_SILENT_MS); if (onPart) onPart(ev.data); return; }
        clearTimeout(timer);
        ch.port1.close();
        resolve(ev.data);
      };
      arm(DL_ACK_MS);
      worker.postMessage(msg, [ch.port2]);
    });
  }

  // Menunggu service worker aktif. false = pemasangannya gagal dan tidak ada yang aktif.
  function workerActive(reg) {
    const next = reg.installing || reg.waiting;
    if (reg.active || !next) return Promise.resolve(Boolean(reg.active));
    return new Promise(function (resolve) {
      const look = function () {
        if (next.state === "activated") resolve(true);
        else if (next.state === "redundant") resolve(Boolean(reg.active));
      };
      next.addEventListener("statechange", look);
      look();
    });
  }

  function runDownloadGate(reg) {
    if (!gate.shut) return;
    if (!reg) { openGate(); return; }
    gate.reg = reg;
    // Pembukaan berikutnya: diperiksa tanpa tampilan. Pemasangan pertama pasti mengunduh, jadi pemain diberi tahu.
    const waitNote = function () { drawDownload({ title: "Menyiapkan unduhan", text: "Mohon tunggu sebentar." }); };
    const note = setTimeout(waitNote, reg.active ? DL_ACK_MS : DL_NOTE_MS);
    workerActive(reg).then(function (ok) {
      return ok ? askWorker({ type: "ASSET_CHECK" }) : null;
    }).then(function (found) {
      clearTimeout(note);
      if (found && found.error) {
        downloadStopped(found.error, "", function () { waitNote(); runDownloadGate(reg); });
      } else if (found && found.files.length) {
        offerDownload(found);
      } else {
        openGate();
      }
    }).catch(function () {
      clearTimeout(note);
      // Service worker build lama belum mengenal unduhan awal: tunggu penggantinya aktif. Selain itu game jalan seperti biasa.
      const next = reg.installing || reg.waiting;
      if (!next) { openGate(); return; }
      next.addEventListener("statechange", function () {
        if (next.state === "activated") runDownloadGate(reg);
        else if (next.state === "redundant") openGate();
      });
    });
  }

  // Mulai 10 MB angka bulat ke bawah; di bawahnya satu angka di belakang koma, paling kecil 0,1.
  function mbText(bytes, total) {
    const mb = bytes / 1e6;
    if (total >= 1e7) return String(Math.floor(mb));
    return Math.max(bytes ? 0.1 : 0, Math.floor(mb * 10) / 10).toFixed(1).replace(".", ",");
  }

  function drawDownload(d) {
    $("download").hidden = false;
    $("download-title").textContent = d.title;
    $("download-text").textContent = d.text;
    $("download-note").textContent = d.note || "";
    $("download-note").hidden = !d.note;
    const bar = $("download-bar");
    bar.hidden = d.part === undefined;
    if (d.part !== undefined) {
      const pct = Math.floor(d.part * 100);
      bar.firstElementChild.style.width = pct + "%";
      bar.setAttribute("aria-valuenow", String(pct));
    }
    const btn = $("btn-download");
    btn.hidden = !d.button;
    btn.textContent = d.button || "";
    gate.onTap = d.onTap || null;
  }

  function downloadStopped(error, progress, retry, needBytes) {
    setDownloadRunning(false);
    drawDownload({
      title: "Unduhan berhenti",
      text: error === "penuh" ? "Penyimpanan HP penuh. Kosongkan " + (needBytes ? "sekitar " + mbText(needBytes, needBytes) + " MB" : "sebagian ruang") + ", lalu coba lagi." : DL_MESSAGES[error],
      note: progress,
      button: "Coba lagi",
      onTap: retry
    });
  }

  function offerDownload(found) {
    const need = found.files.reduce(function (n, f) { return n + f.bytes; }, 0);
    // Unduhan pertama dihitung dari seluruh isi (yang sudah ada ikut), pembaruan hanya dari yang berubah.
    const job = { files: found.files.slice(), first: found.first, total: found.first ? found.total : need, got: found.first ? found.have : 0, missing: [], stale: false, changed: found.files.map(function (f) { return f.path; }) };
    let running = false;
    try { running = sessionStorage.getItem(DL_RUN_KEY) === "1"; } catch (_) { /* ignore */ }
    if (running) { startDownload(job); return; }
    const size = mbText(job.total, job.total);
    const rest = mbText(need, need);
    drawDownload({
      title: job.first ? "Unduhan awal" : "Pembaruan",
      text: (rest === size ? "Ukuran unduhan " : "Sisa " + rest + " dari ") + size + " MB",
      button: "Mulai unduh",
      onTap: function () { startDownload(job); }
    });
  }

  function startDownload(job) {
    setDownloadRunning(true);
    // Penyimpanan tetap: peramban tidak menghapus unduhan saat ruang menipis. Ditolak pun unduhan tetap jalan.
    if (navigator.storage && typeof navigator.storage.persist === "function") navigator.storage.persist().catch(function () { /* ignore */ });

    const partial = new Map(); // path -> byte yang sudah masuk untuk berkas yang sedang berjalan
    const left = job.files.slice();
    let error = null;
    let shown = job.got;
    const sizeText = function (n) { return mbText(n, job.total) + " dari " + mbText(job.total, job.total) + " MB"; };
    const draw = function () {
      if (error) return;
      let now = job.got;
      partial.forEach(function (n) { now += n; });
      shown = Math.min(job.total, Math.max(shown, now)); // berkas yang diulang tidak memundurkan garisnya
      drawDownload({ title: "Menyiapkan dunia", text: sizeText(shown), note: job.first ? "Hanya sekali" : "", part: job.total ? shown / job.total : 1 });
    };
    const get = function (f, tries) {
      return askWorker({ type: "ASSET_GET", file: f }, function (part) {
        if (!part.got) return;
        partial.set(f.path, Math.min(f.bytes, part.got));
        draw();
      }).catch(function () { return { error: "jaringan" }; }).then(function (res) {
        if (!res.error) return res;
        partial.delete(f.path);
        if (error || res.error === "penuh" || tries >= DL_TRIES || navigator.onLine === false) return res;
        return new Promise(function (ok) { setTimeout(ok, DL_RETRY_MS * tries); }).then(function () { return error ? res : get(f, tries + 1); });
      });
    };
    const worker = function () {
      const f = error ? null : left.shift();
      if (!f) return Promise.resolve();
      return get(f, 1).then(function (res) {
        partial.delete(f.path);
        if (res.error) {
          error = error || res.error;
          return null;
        }
        if (res.missing) job.missing.push(f.path);
        if (res.stale) job.stale = true;
        job.got += f.bytes;
        job.files = job.files.filter(function (x) { return x !== f; });
        draw();
        return worker();
      });
    };
    draw();
    Promise.all(Array.from({ length: DL_PARALLEL }, worker)).then(function () {
      if (error) {
        const need = job.files.reduce(function (n, f) { return n + f.bytes; }, 0);
        downloadStopped(error, sizeText(job.got), function () { startDownload(job); }, need);
        return null;
      }
      return askWorker({ type: "ASSET_DONE", missing: job.missing }).catch(function () { /* dicocokkan lagi saat dibuka berikutnya */ }).then(function () {
        // Gambar judul atau font yang terlanjur dimuat dalam versi lama: muat ulang sekali.
        if (!job.first && !job.stale && usesOldFile(job.changed)) { setDownloadRunning(false); global.location.reload(); return; }
        openGate();
      });
    });
  }

  function usesOldFile(paths) {
    if (typeof performance.getEntriesByType !== "function") return false;
    const loaded = performance.getEntriesByType("resource").map(function (e) { return e.name.split("?")[0]; });
    return paths.some(function (p) { return loaded.indexOf(new URL(p, document.baseURI).href) !== -1; });
  }

  // Kredit singkat menurut assets/CREDITS.md: pembuat saja untuk CC0; yang wajib atribusi (CC-BY) ditulis lengkap.
  const AUDIO_CREDITS = [
    ["Musik", "cynicmusic, Destin715, TAD, Paul Wortmann, Wolfgang_, HydroGene, Cethiel"],
    ["Efek suara", "Kenney, StarNinjas, qubodup, rubberduck, wobbleboxx, Someoneman, flarn2006"],
    ["Musik judul", "Fantasy Choir 1, 3dvalley.com"],
    ["Musik adegan", "\"Death Is Just Another Path\", Otto Halmén, CC-BY 3.0 (creativecommons.org/licenses/by/3.0), " +
      "dipangkas dan volume disamakan. Sumber: opengameart.org/content/death-is-just-another-path"],
    ["Jingle menang", "\"Won!\", spuispuin, CC-BY 4.0 (creativecommons.org/licenses/by/4.0), dipotong. " +
      "Sumber: opengameart.org/content/won-orchestral-winning-jingle"],
    ["Jingle lain", "gearfox98, Spring Spring"],
    ["Suara suasana", "SketchMan3, isaiah658, Wolfgang_"]
  ];

  const FONT_CREDITS = "Marcellus (Astigmatic) dan Nunito Sans (The Nunito Sans Project Authors), SIL Open Font License 1.1.";

  function renderAboutPanel() {
    const panel = $("panel-about");
    panel.textContent = "";
    panel.appendChild(make("b", "", "Menara Aeterna"));
    panel.appendChild(make("p", "muted", $("title-ver") ? $("title-ver").textContent : ""));
    AUDIO_CREDITS.forEach(function (c) {
      const p = make("p");
      p.style.overflowWrap = "anywhere"; // alamat panjang
      p.appendChild(make("b", "", c[0] + ": "));
      p.appendChild(document.createTextNode(c[1] + "."));
      panel.appendChild(p);
    });
    panel.appendChild(make("p", "muted", "Musik adegan berlisensi CC-BY 3.0 dan jingle menang CC-BY 4.0. Audio lainnya CC0."));
    const fonts = make("p");
    fonts.appendChild(make("b", "", "Font: "));
    fonts.appendChild(document.createTextNode(FONT_CREDITS));
    panel.appendChild(fonts);
    quickMenuButton(panel, "Tutup", function () { closeModal(); }, "ghost");
  }

  // State null (belum ada permainan / run Ironman berakhir): kosongkan tampilan HUD tanpa membaca state.
  function clearHUD() {
    ["hud-lv", "hud-hp-text", "hud-fp-text"].forEach(function (id) {
      if ($(id)) $(id).textContent = "-";
    });
    if ($("hud-hp-fill")) $("hud-hp-fill").style.width = "0%";
    if ($("hud-fp-fill")) $("hud-fp-fill").style.width = "0%";
  }

  function getRecruitedChars() {
    const roster = (Sis && Sis.state && Sis.state.roster) || {};
    return Object.keys(roster)
      .map((id) => roster[id])
      .filter((c) => c && c.recruited);
  }

  // --- Core API: UI.toast, UI.updateHUD, UI.switchScreen ---
  function toast(msg, type, ms, extraClass) {
    const root = $("toast-root");
    if (!root) return;
    const kind = type || "info";
    const el = document.createElement("div");
    el.className = "toast " + kind + (extraClass ? " " + extraClass : "");
    el.dataset.type = kind;
    el.textContent = String(msg || "");
    root.appendChild(el);

    // Penuh: buang yang tertua, tetapi notif target quest tidak boleh terdesak sebelum terbaca.
    while (root.children.length > 4) {
      root.removeChild(root.querySelector(".toast:not(.quest-target)") || root.firstChild);
    }
    placeToasts();
    setTimeout(function () {
      el.classList.add("out");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); placeToasts(); }, 320);
    }, ms || TOAST_MS);
  }

  // P0 3.1: di peta, tumpukan toast selalu di bawah minimap dan baris tujuan, dan tidak masuk kolom kanan
  // (nama tempat, tombol menu).
  function placeToasts() {
    const root = $("toast-root");
    if (!root) return;
    let top = "", right = "";
    if (currentScreen === "ROAMING" && root.offsetParent) {
      const base = root.offsetParent.getBoundingClientRect().top;
      let bottom = 0;
      ["minimap", "quest-line"].forEach(function (id) {
        const el = $(id);
        if (el && !el.hidden && el.offsetParent) bottom = Math.max(bottom, el.getBoundingClientRect().bottom - base);
      });
      if (bottom) top = Math.ceil(bottom + 6) + "px";
      const side = $("roaming-overlay");
      if (side && side.offsetParent) right = side.offsetWidth + 16 + "px";
    }
    // Tempur: di bawah urutan giliran dan log.
    if (currentScreen === "BATTLE" && $("battle-log") && $("battle-log").offsetHeight) {
      top = $("battle-log").offsetTop + $("battle-log").offsetHeight + 6 + "px";
    } else if (resultBox.el) {
      top = "8px"; // panel hasil: di atas pita
    }
    root.style.top = top;
    root.style.right = right;
  }

  // --- Notif target quest papan: antre sampai pemain ada di peta (bukan di tempur, adegan, atau kotak). ---
  const targetNote = { queue: [], timer: 0, calm: 0, state: null };

  function questTarget(questId) {
    if (!questId || !Sis.state) return;
    // Permainan lain (baru / dimuat): antrean lama tidak berlaku.
    if (targetNote.state !== Sis.state) { targetNote.state = Sis.state; targetNote.queue = []; targetNote.calm = 0; }
    targetNote.queue.push(questId);
    if (!targetNote.timer) targetNote.timer = setInterval(pumpQuestTarget, QUEST_POLL_MS);
  }

  function targetNoteAllowed() {
    const modal = $("modal-root");
    return currentScreen === "ROAMING" && (!modal || modal.hidden) && questBoxAllowed() && !isQuestBoxBlocking();
  }

  function pumpQuestTarget() {
    placeToasts(); // baris tujuan bisa berubah tinggi selama toast tampil
    if (targetNote.state !== Sis.state) targetNote.queue = [];
    if (!targetNote.queue.length) {
      const root = $("toast-root");
      if (!root || !root.querySelector(".toast.quest-target")) { clearInterval(targetNote.timer); targetNote.timer = 0; }
      return;
    }
    if (!targetNoteAllowed()) { targetNote.calm = 0; return; }
    targetNote.calm += 1;
    if (targetNote.calm < 2) return;
    targetNote.calm = 0;
    targetNote.queue.splice(0).forEach(showQuestTarget);
  }

  function showQuestTarget(questId) {
    const def = questCatalog()[questId];
    // Sudah diklaim sebelum sempat tampil: tidak perlu diberitahu lagi.
    if (!def || !((Sis.state.quests && Sis.state.quests.active) || []).some((q) => q.id === questId)) return;
    const place = typeof Sis.getSafeMapInfo === "function" ? Sis.getSafeMapInfo(def.board) : null;
    toast("Target quest " + def.title + " terpenuhi. Klaim di Papan Quest " + (place ? place.name : def.board) + ".",
      "success", QUEST_TARGET_TOAST_MS, "quest-target");
  }

  // --- Kotak quest (FIX-3): "Quest selesai" / "Quest baru" di tengah layar, satu per satu ---
  // Dipanggil Sistem (UI.questNotice). Ditunda selama adegan, tempur, atau layar judul; hanya tertutup lewat
  // tombol "Lanjut". Roaming membaca UI.isQuestBoxBlocking() untuk menahan gerak.
  const questBox = { queue: [], current: null, el: null, timer: 0, calm: 0, shownAt: 0, skipped: {}, state: null, cancelJingle: null };
  const QUEST_POLL_MS = 100;
  const QUEST_TAP_GUARD_MS = 300;

  function questKey(kind, id) { return kind + ":" + id; }

  function questEntryIsValid(entry) {
    const st = Sis.state;
    if (entry.kind === "level") return Boolean(st);
    if (!st || !st.quests) return false;
    const done = (st.quests.completed || []).indexOf(entry.id) !== -1;
    if (entry.kind === "done") return done;
    return done || (st.quests.active || []).some((q) => q.id === entry.id);
  }

  function clearQuestBox() {
    questBox.queue = [];
    questBox.current = null;
    questBox.skipped = {};
    questBox.calm = 0;
    hideQuestBox();
    if (questBox.timer) { clearInterval(questBox.timer); questBox.timer = 0; }
  }

  function questNotice(kind, questId) {
    if (!questId || (kind !== "new" && kind !== "done")) return;
    const st = Sis.state;
    if (!st) return;
    // Permainan lain (baru / dimuat): antrean lama tidak berlaku.
    if (questBox.state !== st) { clearQuestBox(); questBox.state = st; }
    renderQuestLine();
    const key = questKey(kind, questId);
    if (questBox.skipped[key]) { delete questBox.skipped[key]; return; }
    const same = (e) => e && e.kind === kind && e.id === questId;
    if (same(questBox.current) || questBox.queue.some(same)) return;
    const entry = { kind: kind, id: questId };
    if (kind === "done") {
      // Quest yang selesai sebelum kotak "baru"-nya sempat tampil: cukup "selesai".
      questBox.queue = questBox.queue.filter((e) => !(e.kind === "new" && e.id === questId));
      // "Selesai" selalu mendahului "baru" yang masih antre.
      const at = questBox.queue.findIndex((e) => e.kind === "new");
      if (at === -1) questBox.queue.push(entry);
      else questBox.queue.splice(at, 0, entry);
    } else {
      questBox.queue.push(entry);
    }
    if (!questBox.timer) questBox.timer = setInterval(pumpQuestBox, QUEST_POLL_MS);
  }

  // P0 3.1: layar naik level. Antreannya sama dengan kotak quest dan selalu lebih dulu. Hanya dipanggil Sistem.
  function levelUpNotice(levelUps) {
    const st = Sis.state;
    if (!st || !Array.isArray(levelUps) || !levelUps.length) return;
    if (questBox.state !== st) { clearQuestBox(); questBox.state = st; }
    // Yang sempat tersela adegan kembali ke antrean, di belakang layar naik level.
    if (questBox.current && !questBox.el) { questBox.queue.unshift(questBox.current); questBox.current = null; }
    const wait = questBox.queue.find((e) => e.kind === "level");
    // Langsung ke Sistem: Sis menolak selama laga, padahal beberapa hasil laga bisa datang sebelum layar tempur ditutup.
    if (wait) wait.list = global.Sistem.mergeLevelUps(wait.list, levelUps);
    else questBox.queue.unshift({ kind: "level", id: "", list: levelUps });
    if (!questBox.timer) questBox.timer = setInterval(pumpQuestBox, QUEST_POLL_MS);
  }

  // Layar lain sudah memberitakan quest ini (notice adegan): jangan tampilkan kotaknya.
  function skipQuestBox(kind, questId) {
    const before = questBox.queue.length;
    questBox.queue = questBox.queue.filter((e) => !(e.kind === kind && e.id === questId));
    if (questBox.queue.length === before) questBox.skipped[questKey(kind, questId)] = true;
  }

  function questBoxAllowed() {
    if (isDefeatNoticeUp() || isTransitionUp() || tut.el) return false;
    if (!Sis.state || currentScreen === "STORY" || currentScreen === "BATTLE" || currentScreen === "TITLE") return false;
    return !(global.Cerita && typeof global.Cerita.isPlaying === "function" && global.Cerita.isPlaying());
  }

  function isQuestBoxBlocking() {
    if (questBox.el || tut.el) return true;
    return questBox.queue.length > 0 && questBox.state === Sis.state && questBoxAllowed();
  }

  function hideQuestBox() {
    // Jingle yang belum sempat berbunyi dibatalkan; bila kotaknya hanya tersela, dicoba lagi saat tampil lagi.
    if (questBox.cancelJingle && questBox.cancelJingle() && questBox.current) questBox.current.jingled = false;
    questBox.cancelJingle = null;
    if (questBox.el && questBox.el.parentNode) questBox.el.parentNode.removeChild(questBox.el);
    questBox.el = null;
  }

  function pumpQuestBox() {
    if (questBox.state !== Sis.state) { clearQuestBox(); return; }
    if (!questBoxAllowed()) {
      // Adegan / tempur menyela: sembunyikan dulu, tampil lagi sesudahnya.
      questBox.calm = 0;
      hideQuestBox();
      return;
    }
    if (questBox.el) return;
    if (!questBox.current) {
      while (questBox.queue.length && !questEntryIsValid(questBox.queue[0])) questBox.queue.shift();
      if (!questBox.queue.length) { clearInterval(questBox.timer); questBox.timer = 0; questBox.calm = 0; return; }
    }
    // Dua kali berturut-turut tenang: tidak berkedip di antara dua adegan yang beruntun.
    questBox.calm += 1;
    if (questBox.calm < 2) return;
    if (!questBox.current) questBox.current = questBox.queue.shift();
    if (questBox.current.kind === "level") showLevelBox(questBox.current);
    else showQuestBox(questBox.current);
  }

  // Pasang kotak antrean ke layar; hanya tombol "Lanjut" yang menutupnya.
  function mountQuestBox(root, btn) {
    btn.type = "button";
    btn.id = "btn-quest-ok";
    btn.addEventListener("click", function () {
      if (performance.now() - questBox.shownAt < QUEST_TAP_GUARD_MS) return;
      playClick();
      if (questBox.current.kind === "level" && isTutorialDue("stats")) tut.stats = Sis.state;
      questBox.current = null;
      hideQuestBox();
      // Kotak berikutnya langsung tampil (tanpa jeda yang membiarkan pemain bergerak).
      questBox.calm = 2;
      pumpQuestBox();
    });
    ($("app") || document.body).appendChild(root);
    questBox.el = root;
    questBox.shownAt = performance.now();
  }

  // Layar naik level (P0 5.9f): satu layar untuk semua. Sora rinci; rekan satu baris. Angka dari Sistem.
  function showLevelBox(entry) {
    const sora = entry.list.find((u) => u.charId === "sora");
    const mates = entry.list.filter((u) => u.charId !== "sora");
    const root = make("div", "level" + (motionOff() ? " still" : ""));
    root.id = "quest-box";
    root.dataset.kind = "level";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Level up");
    const change = function (from, to) {
      const el = make("span", "lv-change");
      el.appendChild(make("span", "", String(from)));
      el.appendChild(make("i", "", "\u25B8"));
      el.appendChild(make("b", "", String(to)));
      return el;
    };
    if (sora) {
      const hero = make("div", "lv-hero");
      const img = make("img");
      img.alt = "";
      img.src = "assets/portraits/sora_serius.webp";
      hero.appendChild(img);
      const num = make("div", "lv-num");
      num.dataset.len = String(sora.toLv).length;
      const old = make("span", "old", String(sora.fromLv));
      old.setAttribute("aria-hidden", "true");
      num.appendChild(old);
      num.appendChild(make("b", "", String(sora.toLv)));
      hero.appendChild(num);
      root.appendChild(hero);
    }
    const body = make("div", "lv-body");
    const title = make("div", "lv-title");
    title.appendChild(make("h2", "", "Level up"));
    if (sora) {
      const lv = change(sora.fromLv, sora.toLv);
      lv.insertBefore(make("small", "", "Lv"), lv.firstChild);
      title.appendChild(lv);
    }
    body.appendChild(title);
    if (sora && sora.before && sora.after) {
      [["HP maks", "hp"], ["ATK", "atk"], ["DEF", "def"]].forEach((r) => {
        const row = make("div", "lv-row");
        row.appendChild(make("span", "", r[0]));
        row.appendChild(change(sora.before[r[1]], sora.after[r[1]]));
        body.appendChild(row);
      });
    }
    if (sora) {
      const pts = make("p", "lv-points");
      [[sora.statPoints, " poin stat"], [sora.sp, " SP"]].forEach((x) => {
        const el = make("span");
        el.appendChild(make("b", "", "+" + x[0]));
        el.appendChild(document.createTextNode(x[1]));
        pts.appendChild(el);
      });
      body.appendChild(pts);
    }
    if (mates.length) {
      const wrap = make("div", "lv-mates");
      mates.forEach((u) => {
        const cell = make("div");
        cell.dataset.char = u.charId;
        cell.appendChild(faceEl({ id: u.charId, name: u.name }));
        const info = make("div", "", u.name);
        const lv = change(u.fromLv, u.toLv);
        lv.insertBefore(make("small", "", "Lv"), lv.firstChild);
        info.appendChild(lv);
        cell.appendChild(info);
        wrap.appendChild(cell);
      });
      body.appendChild(wrap);
    }
    root.appendChild(body);
    const btn = make("button", "btn primary big", "Lanjut");
    root.appendChild(btn);
    mountQuestBox(root, btn);
    if (!entry.sounded && global.AudioFX && typeof global.AudioFX.playSFX === "function") {
      entry.sounded = true;
      try { global.AudioFX.playSFX("levelup"); } catch (_) { /* ignore */ }
    }
  }

  // Nama gear dari ID dasar ("wpn_z1_r_sword" -> "Pedang Taring Lembah"). Tak dikenal = "".
  function gearLabel(baseId) {
    const H = global.AeternaData && global.AeternaData.helpers;
    return H && H.getGearNameByBaseId ? H.getGearNameByBaseId(baseId) : "";
  }

  // Hadiah quest sebagai baris: { icon, name, qty, cls }.
  function questRewardRows(def) {
    const r = (def && def.rewards) || {};
    const rows = [];
    const entries = (spec) => {
      if (Array.isArray(spec)) {
        return spec.map((it) => typeof it === "string" ? { id: it, qty: 1 } : { id: it.id, qty: it.qty || it.count || 1 });
      }
      return Object.keys(spec || {}).map((k) => ({ id: k, qty: spec[k] }));
    };
    if (r.coins) rows.push({ icon: "ui_koin", name: "Koin", qty: "+" + r.coins });
    entries(r.items).forEach((it) => rows.push({ icon: it.id, name: consumableName(it.id), qty: it.qty }));
    entries(r.materials).forEach((it) => rows.push({ icon: it.id, name: materialLabel(it.id), qty: it.qty }));
    (r.gear ? [].concat(r.gear) : []).forEach((g) => {
      const label = typeof g === "string" ? gearLabel(g) : (g && g.name);
      rows.push({ icon: gearIconId(g), name: label || "Perlengkapan baru", qty: 1 });
    });
    return rows;
  }

  // Jenis senjata/zirah dari ID dasar, untuk ikon; kosong bila tidak dikenal.
  function gearIconId(g) {
    if (g && typeof g === "object") return g.subtype || "";
    const D = global.AeternaData || {};
    const known = (D.STARTER_GEAR || {})[g] || (D.NAMED_GEAR || {})[g];
    if (known) return known.subtype || "";
    const m = /^[a-z]{3}_z\d+_[a-z]_([a-z_]+)$/i.exec(String(g || ""));
    return m ? m[1].toLowerCase() : "";
  }

  // Pita quest selebar layar (P0 5.9f), dipakai kotak quest dan notice ber-questId di Cerita. Quest utama: garis
  // emas dan lambang di tepi atas; sampingan: garis biru, rata kiri.
  function questBand(kind, questId) {
    const def = questCatalog()[questId];
    const active = ((Sis.state && Sis.state.quests && Sis.state.quests.active) || []).find((q) => q.id === questId);
    const main = String((def && def.type) || (active && active.type) || "").toUpperCase() === "MAIN";
    const done = kind === "done";
    const card = make("div", "quest-card" + (main ? " main" : ""));
    if (main) {
      const gem = make("div", "quest-gem");
      gem.appendChild(iconEl("ui_quest", "Quest"));
      card.appendChild(gem);
    }
    const body = make("div", "quest-in");
    body.appendChild(make("h3", "", (main ? "Quest utama " : "Quest ") + (done ? "selesai" : "baru")));
    body.appendChild(make("h2", "", (def && def.title) || (active && active.title) || questId));
    if (done) {
      const rows = questRewardRows(def);
      if (rows.length) {
        const ul = make("ul", "spoils");
        rows.forEach((x) => ul.appendChild(spoilRow(x.icon ? iconEl(x.icon, x.name) : make("span", "ico"), x.name, x.qty)));
        body.appendChild(ul);
      }
      const r = (def && def.rewards) || {};
      const gain = make("p", "quest-exp");
      [[r.exp, " EXP"], [r.sp, " SP"]].forEach((x) => {
        if (!x[0]) return;
        const el = make("span");
        el.appendChild(make("b", "", "+" + x[0]));
        el.appendChild(document.createTextNode(x[1]));
        gain.appendChild(el);
      });
      if (gain.children.length) body.appendChild(gain);
    } else if (def && def.desc) {
      body.appendChild(make("p", "", def.desc));
    }
    card.appendChild(body);
    return card;
  }

  function showQuestBox(entry) {
    const root = make("div", motionOff() ? "still" : "");
    root.id = "quest-box";
    root.dataset.kind = entry.kind;
    root.dataset.quest = entry.id;
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.appendChild(questBand(entry.kind, entry.id));
    const btn = make("button", "btn primary big", "Lanjut");
    root.appendChild(btn);
    mountQuestBox(root, btn);
    if (entry.kind === "done" && !entry.jingled && global.AudioFX && typeof global.AudioFX.playJingle === "function") {
      entry.jingled = true;
      try { questBox.cancelJingle = global.AudioFX.playJingle("quest_done"); } catch (_) { /* ignore */ }
    }
  }

  // --- Baris tujuan quest MAIN di layar peta (FIX-3) ---
  // Quest MAIN yang paling baru diambil: { id, text } atau null.
  function mainQuestGoal() {
    const st = Sis.state;
    const catalog = questCatalog();
    const mains = ((st && st.quests && st.quests.active) || [])
      .filter((q) => catalog[q.id] && String(catalog[q.id].type || "").toUpperCase() === "MAIN");
    if (!mains.length) return null;
    const id = mains[mains.length - 1].id;
    return { id: id, text: catalog[id].desc || catalog[id].title || id }; // FIX-4: hanya desc; title bila desc kosong
  }

  function renderQuestLine() {
    const screen = $("screen-roaming");
    if (!screen) return;
    let el = $("quest-line");
    const goal = mainQuestGoal();
    if (!goal) {
      if (el) el.hidden = true;
      return;
    }
    if (!el) {
      el = document.createElement("button");
      el.type = "button";
      el.id = "quest-line";
      el.setAttribute("aria-expanded", "false");
      el.addEventListener("click", function () {
        playClick();
        el.setAttribute("aria-expanded", el.classList.toggle("open") ? "true" : "false");
        placeToasts();
      });
      screen.appendChild(el);
    }
    if (el.textContent !== goal.text) {
      el.textContent = goal.text;
      el.dataset.quest = goal.id;
      el.classList.remove("open");
      el.setAttribute("aria-expanded", "false");
    }
    el.hidden = false;
    placeToasts();
  }

  function updateHUD() {
    const st = Sis.state;
    renderQuestLine();
    watchBag();
    if (!st || !st.world || !st.roster) {
      clearHUD();
      refreshTitle();
      return;
    }

    const sora = st.roster.sora;
    const derived = Sis.getDerivedStats ? Sis.getDerivedStats("sora") : { maxHp: sora.maxHp, maxFp: sora.maxFp };
    const maxHp = Math.max(1, derived.maxHp || sora.maxHp || 120);
    const maxFp = Math.max(1, derived.maxFp || sora.maxFp || 8);
    const hp = Math.min(maxHp, Math.max(0, sora.hp != null ? sora.hp : maxHp));
    const fp = Math.min(maxFp, Math.max(0, sora.fp != null ? sora.fp : maxFp));

    if ($("hud-lv")) $("hud-lv").textContent = "Lv " + sora.lv;
    if ($("hud-face") && !$("hud-face").firstChild) $("hud-face").appendChild(faceEl(sora));
    if ($("hud-hp-fill")) $("hud-hp-fill").style.width = Math.round((hp / maxHp) * 100) + "%";
    if ($("hud-hp-text")) $("hud-hp-text").textContent = hp + "/" + maxHp;
    if ($("hud-fp-fill")) $("hud-fp-fill").style.width = Math.round((fp / maxFp) * 100) + "%";
    if ($("hud-fp-text")) $("hud-fp-text").textContent = fp + "/" + maxFp;

    refreshTitle();
  }

  // opts.keepPaused: jangan lanjutkan Roaming (dipakai switchScreen & pindah peta).
  function closeModal(opts) {
    const root = $("modal-root");
    const wasOpen = Boolean(root && !root.hidden);
    if (root) root.hidden = true;
    document.querySelectorAll("#sheet-body .panel").forEach((p) => { p.hidden = true; });
    currentPanel = null;
    trail = [];
    closeWhoBox();
    // Pemilihan party yang ditutup tanpa "Berangkat" = batal.
    if (pendingPartyPick) {
      const cb = pendingPartyPick;
      pendingPartyPick = null;
      cb({ ok: false, cancelled: true });
    }
    // Konfirmasi yang ditutup tanpa memilih = batal.
    if (pendingConfirm) {
      const cb = pendingConfirm;
      pendingConfirm = null;
      cb(false);
    }
    if (wasOpen && !(opts && opts.keepPaused === true)) resumeRoamingAfterPanel();
  }

  // --- Konfirmasi (PE-9a-1) ---
  // UI.confirm(text, onDone, labels?): lembar dengan dua tombol, bawaan Batal / Lanjutkan; labels = { yes?, no? }.
  // Dialog bawaan peramban tidak pernah dipakai. onDone(true | false) dipanggil sekali;
  // lembar yang ditutup = false. Roaming dijeda selama terbuka.
  let pendingConfirm = null;

  function confirmSheet(text, onDone, labels) {
    const label = Object.assign({ yes: "Lanjutkan", no: "Batal" }, labels);
    const done = typeof onDone === "function" ? onDone : function () {};
    const body = $("sheet-body");
    const root = $("modal-root");
    if (!body || !root) {
      done(false);
      return;
    }
    if (pendingConfirm || pendingPartyPick) closeModal();

    let panel = $("panel-confirm");
    if (!panel) {
      panel = document.createElement("div");
      panel.className = "panel";
      panel.id = "panel-confirm";
      body.appendChild(panel);
    }
    panel.dataset.title = "Konfirmasi";
    panel.innerHTML = "";
    showPanel("confirm", panel);

    const p = document.createElement("p");
    p.textContent = String(text || "");
    panel.appendChild(p);
    const row = document.createElement("div");
    row.className = "row";
    panel.appendChild(row);
    quickMenuButton(row, label.no, function () { closeModal(); }, "ghost");
    quickMenuButton(row, label.yes, function () {
      pendingConfirm = null;
      closeModal();
      done(true);
    }, "primary");
    pendingConfirm = done;
    refreshBattleLock();
  }

  // --- Panel hasil laga (P0 5.9f) ---
  // Efek visual Ringan atau reduced motion: semua langsung tampil tanpa gerak.
  function motionOff() {
    return readVisualFx() === "LITE" || Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  // Dipanggil Tempur sesudah hasil diterapkan dan disimpan. summary dari Sistem.applyBattleResult; UI hanya
  // menampilkan. opts.big = bos (menunggu ketukan); selain itu tertutup sendiri. onDone tepat sekali.
  const RESULT_MS = 3000;
  const RESULT_TAP_GUARD_MS = 400;
  const resultBox = { el: null, timer: 0 };

  function closeBattleResult() {
    if (resultBox.timer) clearTimeout(resultBox.timer);
    resultBox.timer = 0;
    if (resultBox.el) resultBox.el.remove();
    resultBox.el = null;
    if ($("screen-battle")) $("screen-battle").classList.remove("won");
  }

  function spoilRow(icon, name, qty, cls) {
    const row = make("li", cls || "");
    row.appendChild(icon);
    row.appendChild(make("span", "", name));
    row.appendChild(make("b", "", String(qty)));
    return row;
  }

  function battleResult(summary, opts, onDone) {
    closeBattleResult();
    const host = $("screen-battle") || document.body;
    const big = Boolean(opts && opts.big);
    const sum = summary || {};
    const root = make("div", (big ? "big" : "thin") + (motionOff() ? " still" : ""));
    root.id = "battle-result";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-label", "Menang");
    const exp = function () {
      const e = make("span", "win-exp");
      e.appendChild(make("b", "", "+" + sum.exp));
      e.appendChild(document.createTextNode(" EXP"));
      return e;
    };

    const hero = make("div", "win-hero");
    hero.appendChild(make("div", "win-band"));
    if (big) {
      const img = make("img", "win-face");
      img.alt = "";
      img.src = "assets/portraits/sora_senyum.webp";
      hero.appendChild(img);
    }
    const head = make("div", "win-head");
    head.appendChild(make("h2", "", "Menang"));
    if (!big && sum.exp > 0) head.appendChild(exp());
    hero.appendChild(head);
    root.appendChild(hero);

    const box = make("div", "win-box");
    const s = sum.sora;
    if (s) {
      const line = make("div", "win-sora");
      const who = make("span", "", "Sora ");
      who.appendChild(make("small", "", "Lv " + s.lv));
      line.appendChild(who);
      if (big && sum.exp > 0) line.appendChild(exp());
      if (s.expNext > 0) {
        const bar = make("div", "bar win-bar");
        const old = make("i"), gain = make("i", "gain");
        const pct = (v) => Math.max(0, Math.min(100, (v / s.expNext) * 100)) + "%";
        old.style.width = pct(s.exp - sum.exp);
        gain.style.width = pct(s.exp);
        bar.appendChild(gain);
        bar.appendChild(old);
        line.appendChild(bar);
      }
      box.appendChild(line);
    }
    const list = make("ul", "spoils");
    if (sum.coins > 0) list.appendChild(spoilRow(iconEl("ui_koin", "Koin"), "Koin", "+" + sum.coins));
    (sum.items || []).forEach((it) => list.appendChild(spoilRow(iconEl(it.icon, it.name), it.name, it.qty, it.grade ? gradeClass(it) : "")));
    if (list.children.length) box.appendChild(list);
    if ((sum.leftBehind || []).length) {
      box.appendChild(make("p", "win-left", "Tertinggal, tas penuh: " + sum.leftBehind.map((e) => e.name + (e.qty > 1 ? " x" + e.qty : "")).join(", ")));
    }
    root.appendChild(box);
    if (big) root.appendChild(make("p", "win-tap", "Ketuk untuk lanjut"));

    const shownAt = performance.now();
    const finish = function () {
      if (resultBox.el !== root) return;
      closeBattleResult();
      if (typeof onDone === "function") onDone();
    };
    root.addEventListener("click", function () {
      if (performance.now() - shownAt >= RESULT_TAP_GUARD_MS) finish();
    });
    host.appendChild(root);
    host.classList.add("won");
    resultBox.el = root;
    placeToasts();
    if (!big) resultBox.timer = setTimeout(finish, RESULT_MS);
  }

  // --- Label barang di peta (P0 5.9f) ---
  // labels dari Sistem.grantLoot: { kind, name, qty, icon, grade? }. Roaming memanggil placeLootLabels tiap bingkai
  // dengan titik kepala Sora; jam label hanya maju di situ, jadi berhenti selama kotak quest atau adegan.
  const LOOT_MS = { glint: 1200, chest: 2000, gear: 3000, step: 260, bye: 250 };
  const LOOT_ROWS = 4;
  const loot = { el: null, wait: [], live: [], last: 0, next: 0 };

  function pushLootRow(icon, text, life, cls, gap) {
    const el = make("div", "loot-row" + (cls ? " " + cls : ""));
    if (icon) el.appendChild(iconEl(icon, text));
    el.appendChild(make("span", "", text));
    loot.wait.push({ el: el, life: life, gap: gap });
  }

  function lootText(l) {
    if (l.kind === "coins" || l.kind === "exp") return "+" + l.qty + " " + l.name;
    return l.name + (l.qty > 1 ? " x" + l.qty : "");
  }

  function lootLabels(labels, opts) {
    const chest = Boolean(opts && opts.chest);
    const base = chest ? LOOT_MS.chest : LOOT_MS.glint;
    // Lebih dari empat baris: gear didahulukan supaya tidak tersembunyi di "lainnya".
    if (labels.length > LOOT_ROWS) labels = labels.filter((l) => l.kind === "gear").concat(labels.filter((l) => l.kind !== "gear"));
    labels.slice(0, LOOT_ROWS).forEach((l, i) => {
      const gear = l.kind === "gear";
      pushLootRow(l.icon, lootText(l), gear ? LOOT_MS.gear : base, gear ? gradeClass(l) : "", chest && i ? LOOT_MS.step : 0);
    });
    if (labels.length > LOOT_ROWS) pushLootRow("", "+" + (labels.length - LOOT_ROWS) + " lainnya", base, "more", chest ? LOOT_MS.step : 0);
  }

  function bagFullLabel() {
    if (loot.wait.concat(loot.live).some((r) => r.el.classList.contains("full"))) return;
    pushLootRow("ui_tas", "Tas penuh", LOOT_MS.glint, "full", 0);
  }

  function hasLootLabels() { return loot.wait.length + loot.live.length > 0; }

  function clearLootLabels() {
    loot.wait.length = 0;
    loot.live.length = 0;
    if (loot.el) loot.el.textContent = "";
  }

  // at = { x, y } titik di atas kepala Sora; area = { w, top, bottom } batas yang boleh dipakai (piksel layar peta).
  function placeLootLabels(at, area) {
    const now = performance.now();
    const dt = Math.min(100, now - loot.last);
    loot.last = now;
    if (!loot.el) {
      loot.el = make("div");
      loot.el.id = "loot-labels";
      loot.el.setAttribute("aria-live", "polite");
      $("screen-roaming").appendChild(loot.el);
    }
    loot.el.classList.toggle("still", motionOff());
    loot.el.hidden = isQuestBoxBlocking();
    if (loot.el.hidden) return;
    loot.live = loot.live.filter((r) => {
      r.life -= dt;
      r.el.classList.toggle("bye", r.life <= LOOT_MS.bye);
      if (r.life <= 0) r.el.remove();
      return r.life > 0;
    });
    loot.next -= dt;
    while (loot.wait.length && (!loot.wait[0].gap || loot.next <= 0)) {
      const r = loot.wait.shift();
      loot.el.appendChild(r.el);
      loot.live.push(r);
      loot.next = LOOT_MS.step;
      // Diambil beruntun: paling banyak empat baris ditambah "lainnya"; yang paling lama mengalah.
      if (loot.live.length > LOOT_ROWS + 1) loot.live.shift().el.remove();
    }
    const w = loot.el.offsetWidth, h = loot.el.offsetHeight;
    const y = Math.max(area.top, at.y - h - 4);
    // Sejajar kolom kanan (minimap, nama tempat, tombol menu): tumpukan digeser ke kirinya.
    const col = $("roaming-overlay");
    const right = col && y < col.offsetTop + col.offsetHeight ? col.offsetLeft : area.w;
    const x = Math.max(6, Math.min(right - w - 6, at.x - w / 2));
    loot.el.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)";
  }

  // --- Tutorial (P0 3.1, 5.9g): layar digelapkan, hanya yang diajarkan tetap terang ---
  // Isi pelajaran dari AeternaData.TUTORIALS. Pemanggil cukup memanggil showTutorial; sudah dilihat atau belum hanya
  // diputuskan dan dicatat di sini. opts tambahan (Tempur): avoid = kotak yang tidak boleh tertimpa teks (piksel layar);
  // practice(ctl) = pelajaran yang berlanjut menjadi latihan sesudah ketukan. ctl: rects(list), fail(jenis), done().
  // Pelajaran ber-steps = terpandu: hanya bagian yang disorot yang menerima sentuhan (lubang di .tut-block), dan tiap
  // langkah selesai sesudah pemain sendiri mengerjakannya. Aplikasi yang ditutup di tengahnya mengulang dari langkah 1.
  const TUT_TAP_GUARD_MS = 400;
  const TUT_BOLD_SKIP = 5; // sesudah sekian gagal tombol Lewati lebih terang
  const TUT_MAX_TALL = 0.45; // daftar panjang: cukup bagian atasnya, supaya teks punya tempat
  const TUT_LOST_FRAMES = 45; // sorotan langkah terpandu tidak ada selama ini: langkahnya mustahil
  const TUT_DIM = "rgba(4,10,20,.74)";
  // Tulisan di layar dihitung per benda ini; yang tertimpa teks tutorial disembunyikan selama tutorial tampil.
  const TUT_BLOCKS = ".hud-me,#roam-place,#quest-line,#battle-log,#battle-timeline,.toast,.pm,.btn,.list li,.chips";
  // stats = permainan yang kotak Level up-nya sudah ditutup dan pelajarannya menunggu kendali kembali.
  const tut = { el: null, stats: null, forNewGame: true, cut: [] };

  function tutorialDef(id) {
    return ((global.AeternaData && global.AeternaData.TUTORIALS) || []).find((d) => d.id === id) || null;
  }

  function tutorialSeen() {
    const list = readPwaSettings().tutorialSeen;
    return Array.isArray(list) ? list : [];
  }

  function isTutorialDue(id) {
    return readPwaSettings().tutorial === true && Boolean(tutorialDef(id)) && tutorialSeen().indexOf(id) === -1;
  }

  function isTutorialUp() { return Boolean(tut.el); }

  // Tidak di atas adegan, layar menang, layar hitam, atau kotak quest.
  function tutorialAllowed() {
    return currentScreen !== "TITLE" && currentScreen !== "STORY" && !isDefeatNoticeUp() && !isTransitionUp() && !questBox.el && !resultBox.el &&
      !(global.Cerita && typeof global.Cerita.isPlaying === "function" && global.Cerita.isPlaying());
  }

  // Isi pelajaran menurut pengaturan perangkat; kata kunci berwarna.
  function tutorialText(def) {
    const s = readPwaSettings();
    const lines = (s.moveControl === "TAP" && def.linesTap) || (s.parryAid === false && def.linesNoAid) || def.lines;
    const p = make("p");
    const keys = (def.keys || []).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const re = new RegExp("\\b(" + keys.join("|") + ")\\b");
    lines.join(" ").split(keys.length ? re : /$^/).forEach((part, i) => {
      if (part) p.appendChild(i % 2 ? make("b", "", part) : document.createTextNode(part));
    });
    return p;
  }

  function showTutorial(id, opts, onDone) {
    const done = typeof onDone === "function" ? onDone : function () {};
    if (tut.el || !isTutorialDue(id) || !tutorialAllowed()) { done({ shown: false }); return; }
    const def = tutorialDef(id);
    const o = opts || {};
    const root = make("div", motionOff() ? "still" : "");
    root.id = "tutorial";
    root.dataset.id = id;
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", def.title);
    const guided = Boolean(def.steps);
    root.classList.toggle("guide", guided);
    root.appendChild(make("canvas"));
    if (guided) root.appendChild(make("div", "tut-block"));
    root.appendChild(make("div", "tut-frames"));
    const text = make("div", "tut-text");
    text.appendChild(make("h2", "", def.title));
    text.appendChild(make("i", "tut-rule"));
    text.appendChild(tutorialText(def));
    const hint = make("small", "", def.tap || "Ketuk untuk lanjut");
    hint.setAttribute("aria-live", "polite");
    text.appendChild(hint);
    root.appendChild(text);
    const early = () => performance.now() - tut.shownAt < TUT_TAP_GUARD_MS;
    tut.skip = null;
    if (o.practice || guided) {
      const skip = make("button", "btn tut-skip", def.skip);
      skip.type = "button";
      skip.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (early()) return;
        playClick();
        closeTutorial({ shown: true, skipped: true });
      });
      (guided ? text : root).appendChild(skip);
      if (!guided) tut.skip = skip; // di sudut layar: teks tidak boleh menimpanya
    }
    tut.tap = function () {
      if (early() || tut.running || guided) return;
      playClick();
      if (o.practice) startTutorialPractice(o.practice);
      else closeTutorial({ shown: true, skipped: false });
    };
    root.addEventListener("click", function (ev) {
      ev.stopPropagation();
      tut.tap();
    });
    Object.assign(tut, { el: root, def: def, done: done, rects: o.rects || [], avoid: o.avoid || [], running: false, fails: 0, sig: "", shownAt: Infinity,
      step: -1, did: "", targets: [], lost: 0 });
    // Panel yang baru dibuka langsung di tempatnya, supaya sorotannya tepat.
    if ($("sheet")) $("sheet").style.animation = "none";
    ($("app") || document.body).appendChild(root);
    if (guided) { startGuide(); return; }
    layoutTutorial();
    // Isi layar yang digambar ulang pada bingkai ini (panel regu, minimap) sudah di tempatnya. Jeda ketukan dihitung
    // sejak pelajaran benar-benar tergambar.
    requestAnimationFrame(function () {
      if (tut.el !== root) return;
      tut.shownAt = performance.now();
      layoutTutorial();
    });
  }

  // ---- Pelajaran terpandu ----
  function startGuide() {
    const root = tut.el;
    writePwaSetting("tutorialOpen", tut.def.id);
    setGuideStep(0);
    const tick = function () {
      if (tut.el !== root) return;
      followGuide();
      if (tut.el === root) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // Langkah yang mustahil sekarang dilewati; habis = pelajaran selesai.
  function setGuideStep(i) {
    const steps = tut.def.steps, first = tut.step < 0;
    while (i < steps.length && !sisCall("canDoLessonStep", steps[i].until)) i++;
    if (i >= steps.length) { closeTutorial({ shown: true, skipped: false }); return; }
    Object.assign(tut, { step: i, did: "", sig: "", targets: [], lost: 0, shownAt: performance.now() });
    const text = tut.el.querySelector(".tut-text");
    text.querySelectorAll("p").forEach((p, n) => { if (n || !first) p.remove(); }); // isi pelajaran hanya di langkah pertama
    const hint = text.querySelector("small");
    text.insertBefore(make("p", "", steps[i].text), hint);
    hint.textContent = "Langkah " + (i + 1) + " dari " + steps.length;
    tut.el.dataset.step = String(i + 1);
    guideHoles(false);
    layoutTutorial();
  }

  // Dipanggil di tempat aksinya berhasil, sesudah ketukan pemain.
  function noteLesson(kind) { tut.did = kind; }

  function isGuideStepDone(until) {
    const at = until.split(":");
    if (at[0] === "PANEL") return currentPanel === at[1];
    if (at[0] === "TAB") return currentPanel === "character" && uiState.charTab === at[1];
    if (until === "ITEM_PICKED" || until === "GEAR_PICKED") return Boolean(uiState.bagSel);
    return tut.did === until;
  }

  // Bagian yang disorot sekarang: pemilih pertama yang ada di layar.
  function guideTargets() {
    for (const q of [].concat(tut.def.steps[tut.step].target)) {
      const found = Array.from(document.querySelectorAll(q)).filter(isOnScreen);
      if (found.length) return found;
    }
    return [];
  }

  // Tiap bingkai: langkah selesai atau mustahil, dan sorotan mengikuti panel yang berganti atau digulir.
  function followGuide() {
    const until = tut.def.steps[tut.step].until;
    if (isGuideStepDone(until)) { setGuideStep(tut.step + 1); return; }
    if (!sisCall("canDoLessonStep", until)) { setGuideStep(tut.step); return; }
    const now = guideTargets(), old = tut.targets;
    tut.lost = now.length ? 0 : tut.lost + 1;
    if (tut.lost > TUT_LOST_FRAMES) { setGuideStep(tut.step + 1); return; }
    if (now.length !== old.length || now.some((el, i) => el !== old[i])) {
      // Bagian yang baru muncul digulir ke tempat yang terlihat; sesudah itu gulungannya milik pemain.
      const sheet = $("sheet-body").getBoundingClientRect();
      const fresh = now.filter((el) => old.indexOf(el) === -1), more = old.length && now.length > old.length;
      const el = more ? fresh[fresh.length - 1] : fresh[0];
      if (el && el.closest("#sheet-body")) {
        const b = el.getBoundingClientRect();
        if (b.top < sheet.top || b.bottom > sheet.bottom) el.scrollIntoView({ block: more ? "nearest" : "start" });
      }
      tut.targets = now;
      tut.sig = "";
    }
    const sig = JSON.stringify(now.map((el) => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); }));
    if (sig !== tut.sig) {
      tut.sig = sig;
      layoutTutorial();
      tut.open = false;
    }
    if (!tut.open && performance.now() - tut.shownAt >= TUT_TAP_GUARD_MS) guideHoles(true);
  }

  // Lubang sentuhan di bagian tersorot; ditutup dulu selama jeda ketukan.
  function guideHoles(open) {
    const block = tut.el.querySelector(".tut-block"), w = tut.el.clientWidth, h = tut.el.clientHeight;
    const hole = (b) => "M" + b.x + " " + b.y + "h" + b.w + "v" + b.h + "h" + -b.w + "z";
    block.style.clipPath = open ? 'path(evenodd,"M0 0H' + w + "V" + h + "H0z" + tut.boxes.map(hole).join("") + '")' : "";
    tut.open = open;
  }

  // Latihan: lapisan gelap melepas sentuhan ke layar di bawahnya; hanya tombol Lewati yang menahan.
  function startTutorialPractice(run) {
    const root = tut.el;
    const hint = root.querySelector(".tut-text small");
    tut.running = true;
    root.classList.add("run");
    hint.textContent = "";
    run({
      rects: function (list) {
        const sig = JSON.stringify(list.map((r) => [r.x, r.y, r.w, r.h].map(Math.round)));
        if (tut.el !== root || sig === tut.sig) return;
        tut.sig = sig;
        tut.rects = list;
        drawTutorialDim();
      },
      fail: function (kind) {
        if (tut.el !== root) return;
        tut.fails += 1;
        hint.textContent = tut.def.fails[kind];
        hint.dataset.fail = kind;
        if (tut.fails >= TUT_BOLD_SKIP) tut.skip.classList.add("hot");
      },
      done: function () { if (tut.el === root) closeTutorial({ shown: true, skipped: false }); }
    });
  }

  // Ditutup atau dilewati = tercatat. cancelTutorial (layar berganti, laga berhenti) tidak mencatat.
  function closeTutorial(result) {
    const done = tut.done, id = tut.def.id;
    tut.el.remove();
    tut.el = null;
    showUnderTutorial();
    if (result.shown) {
      writePwaSetting("tutorialSeen", tutorialSeen().filter((x) => x !== id).concat(id));
      if (readPwaSettings().tutorialOpen === id) writePwaSetting("tutorialOpen", null);
    }
    done(result);
  }

  function cancelTutorial() {
    if (tut.el) closeTutorial({ shown: false });
  }

  // Panel yang baru dibuka, atau tab Pasar yang baru dipilih.
  const MARKET_LESSONS = { PASAR: "market", JUAL: "sell", APPRAISER: "appraise", TEMPA: "forge", LEBUR: "melt" };
  function showPanelTutorial() {
    if (currentPanel === "warp") showTutorial("warp");
    else if (currentPanel === "quest" && isQuestBoardMode()) showTutorial("quest_board");
    else if (currentPanel === "market") showTutorial(MARKET_LESSONS[uiState.marketTab]);
  }

  // Pelajaran peta milik UI, dipanggil Roaming saat kendali kembali dan tidak ada pelajaran bernomor lebih kecil:
  // stats = sesudah kotak Level up dan kotak quest ditutup (atau pelajarannya terputus karena aplikasi ditutup);
  // pouch = di zona aman, sesudah pelajaran Tas dilihat; equip = ada gear di tas yang bisa dipakai. true = tampil.
  const MAP_LESSON_READY = {
    stats: function () {
      const mine = tut.stats === Sis.state || readPwaSettings().tutorialOpen === "stats";
      tut.stats = null;
      return mine && (sisCall("canDoLessonStep", "STAT_SPENT") || sisCall("canDoLessonStep", "SKILL_LEARNED"));
    },
    pouch: function () { return tutorialSeen().indexOf("bag") !== -1 && sisCall("isSafeZone") && sisCall("canDoLessonStep", "ITEM_MOVED"); },
    equip: function () { return sisCall("canDoLessonStep", "GEAR_WORN"); }
  };

  function showMapTutorial(ids) {
    return ids.some(function (id) {
      if (!isTutorialDue(id) || !MAP_LESSON_READY[id]()) return false;
      if (id === "stats") {
        const who = getRecruitedChars().filter((c) => c.alive !== false && unspentPoints(c));
        if (who.length && !who.some((c) => c.id === uiState.charId)) selectCharacter(who[0].id);
      }
      showTutorial(id);
      return isTutorialUp();
    });
  }

  function showUnderTutorial() {
    document.querySelectorAll(".tut-under").forEach((el) => el.classList.remove("tut-under"));
    tut.cut.forEach((el) => { el.style.clipPath = ""; });
    tut.cut = [];
  }

  function isOnScreen(el) {
    const box = el.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && getComputedStyle(el).visibility !== "hidden";
  }

  // Letak elemen relatif lapisan tutorial; isi lembar yang digulir dipotong di tepi lembarnya.
  function tutorialRect(el, host) {
    const b = el.getBoundingClientRect();
    const r = { x: b.left, y: b.top, x2: b.right, y2: b.bottom };
    if (el.closest("#sheet-body")) {
      const s = $("sheet-body").getBoundingClientRect();
      r.y = Math.max(r.y, s.top);
      r.y2 = Math.min(r.y2, s.bottom);
    }
    return { x: r.x - host.left, y: r.y - host.top, w: r.x2 - r.x, h: r.y2 - r.y };
  }

  function overlapArea(a, b) {
    return Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  }

  // Tokoh di kanvas: lingkaran di sekitar kotaknya.
  function tutorialCircles() {
    const host = tut.el.getBoundingClientRect();
    return tut.rects.map((r) => ({ x: r.x + r.w / 2 - host.left, y: r.y + r.h / 2 - host.top, r: Math.max(r.w, r.h) * 0.6 }));
  }

  function layoutTutorial() {
    const root = tut.el, host = root.getBoundingClientRect();
    showUnderTutorial();
    const guided = Boolean(tut.def.steps);
    const targets = guided ? tut.targets : (tut.def.targets || []).map((q) => document.querySelector(q)).filter((el) => el && isOnScreen(el));
    const wrap = root.querySelector(".tut-frames");
    wrap.textContent = "";
    if (!guided) targets.filter((el) => el.closest("#sheet-body")).forEach((el) => el.scrollIntoView({ block: "nearest" }));
    // Terpandu: sorotan yang tergulir keluar dari lembarnya tidak digambar dan tidak bisa diketuk.
    tut.boxes = targets.filter((el) => !guided || tutorialRect(el, host).h > 8).map(function (el) {
      const r = tutorialRect(el, host), pad = 4;
      const x = Math.max(2, r.x - pad), y = Math.max(2, r.y - pad);
      const box = { x: x, y: y, w: Math.min(host.width - 2, r.x + r.w + pad) - x, h: Math.min(host.height - 2, r.y + Math.min(r.h, host.height * TUT_MAX_TALL) + pad) - y };
      const round = getComputedStyle(el).borderTopLeftRadius;
      box.round = round.indexOf("%") !== -1;
      const f = make("i");
      f.style.cssText = "left:" + box.x + "px;top:" + box.y + "px;width:" + box.w + "px;height:" + box.h + "px;border-radius:" + round;
      wrap.appendChild(f);
      return box;
    });
    placeTutorialText(host, targets);
    drawTutorialDim();
  }

  // Teks di tempat terdekat dengan textAt yang tidak menimpa sorotan, nama musuh, atau tombol Lewati, dan sebisanya
  // tidak menimpa tulisan lain. Tidak muat: ukuran rapat.
  function placeTutorialText(host, targets) {
    const text = tut.el.querySelector(".tut-text");
    const pad = getComputedStyle(tut.el);
    const top = 8 + (parseFloat(pad.paddingTop) || 0), bottom = host.height - 8 - (parseFloat(pad.paddingBottom) || 0);
    const hard = tut.boxes.concat(tutorialCircles().map((c) => ({ x: c.x - c.r, y: c.y - c.r, w: c.r * 2, h: c.r * 2 })),
      tut.avoid.map((r) => ({ x: r.x - host.left, y: r.y - host.top, w: r.w, h: r.h })));
    if (tut.skip) hard.push(tutorialRect(tut.skip, host));
    const others = tutorialTexts(host, targets);
    // side: judul di kiri tombol Lewati, untuk regu besar di layar pendek.
    let best = null;
    for (const mode of ["", "tight", tut.skip ? "tight side" : ""]) {
      text.className = "tut-text " + mode;
      const h = text.offsetHeight, at = text.getBoundingClientRect();
      const parts = Array.from(text.children).map((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left - host.left, y: r.top - at.top - 4, w: r.width, h: r.height + 8 };
      });
      const want = tut.def.textAt === "TOP" ? top : tut.def.textAt === "BOTTOM" ? bottom - h : (top + bottom - h) / 2;
      best = null;
      for (let y = top; y <= Math.max(top, bottom - h); y += 4) {
        const boxes = parts.map((r) => ({ x: r.x, y: y + r.y, w: r.w, h: r.h }));
        const over = (r) => boxes.reduce((n, b) => n + overlapArea(b, r), 0);
        const hit = hard.reduce((n, r) => n + over(r), 0);
        const cost = hit * 1000 + others.reduce((n, r) => n + over(r.box), 0) + Math.abs(y - want) * 0.5;
        if (!best || cost < best.cost) best = { y: y, cost: cost, hit: hit, over: over };
      }
      if (!best.hit) break;
    }
    text.style.top = best.y + "px";
    others.filter((r) => best.over(r.box) > 0).forEach(function (r) {
      // Terpandu: isi sorotan yang menyambung ke bawah teks dipotong di tepi sorotannya, tanda bahwa bagian itu bisa digulir.
      const b = tut.def.steps && tut.boxes.find((x) => overlapArea(x, r.box) > 0);
      if (!b) { r.el.classList.add("tut-under"); return; }
      const e = r.el.getBoundingClientRect();
      r.el.style.clipPath = "inset(" + Math.max(0, b.y + host.top - e.top) + "px 0 " + Math.max(0, e.bottom - host.top - b.y - b.h) + "px)";
      tut.cut.push(r.el);
    });
  }

  function tutorialTexts(host, targets) {
    const found = new Set();
    const app = $("app") || document.body;
    const walk = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const el = walk.currentNode.parentElement;
      if (walk.currentNode.nodeValue.trim() && !tut.el.contains(el)) found.add(el.closest(TUT_BLOCKS) || el);
    }
    ["minimap", "battle-timeline"].forEach((id) => { if ($(id)) found.add($(id)); });
    return Array.from(found).filter((el) => isOnScreen(el) && !targets.some((t) => el.contains(t)))
      .map((el) => ({ el: el, box: tutorialRect(el, host) }));
  }

  // Lapisan gelap berlubang. Efek visual Ringan atau reduced motion: tepi lingkaran berupa garis biasa.
  function drawTutorialDim() {
    const root = tut.el, cv = root.querySelector("canvas"), w = root.clientWidth, h = root.clientHeight;
    const dpr = Math.min(global.devicePixelRatio || 1, 2), plain = root.classList.contains("still");
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    const c = cv.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    c.fillStyle = TUT_DIM;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = "destination-out";
    c.fillStyle = "#000";
    tut.boxes.forEach((b) => {
      c.beginPath();
      if (b.round) c.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 0, 0, Math.PI * 2);
      else c.rect(b.x, b.y, b.w, b.h);
      c.fill();
    });
    const circles = tutorialCircles();
    circles.forEach((o) => {
      if (!plain) {
        const g = c.createRadialGradient(o.x, o.y, o.r * 0.72, o.x, o.y, o.r);
        g.addColorStop(0, "#000");
        g.addColorStop(1, "transparent");
        c.fillStyle = g;
      }
      c.beginPath();
      c.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      c.fill();
    });
    c.globalCompositeOperation = "source-over";
    if (!plain) return;
    c.strokeStyle = "#7FD4F5";
    c.lineWidth = 2;
    circles.forEach((o) => { c.beginPath(); c.arc(o.x, o.y, o.r, 0, Math.PI * 2); c.stroke(); });
  }

  // Pilihan di Permainan Baru: bawaan Nyala, sesudahnya pilihan terakhir. Baru disimpan saat permainan dimulai.
  function renderNewGamePanel() {
    pickNewTutorial(readPwaSettings().tutorial !== false);
  }

  function pickNewTutorial(on) {
    tut.forNewGame = on;
    document.querySelectorAll("#new-tutorial [data-tutorial]").forEach((b) => b.classList.toggle("on", (b.dataset.tutorial === "ON") === on));
  }

  function applyNewTutorial() {
    writePwaSetting("tutorial", tut.forNewGame);
    if (tut.forNewGame) writePwaSetting("tutorialSeen", []);
    if (readPwaSettings().tutorialOpen) writePwaSetting("tutorialOpen", null);
  }

  // Panduan: semua judul, juga yang belum dilihat; diketuk = teksnya terbuka di bawah judul.
  function renderGuidePanel() {
    const panel = $("panel-guide");
    panel.textContent = "";
    const list = make("div", "guide");
    ((global.AeternaData && global.AeternaData.TUTORIALS) || []).forEach((def) => {
      const text = tutorialText(def);
      text.hidden = true;
      const b = quickMenuButton(list, def.title, function () {
        text.hidden = !text.hidden;
        b.setAttribute("aria-expanded", String(!text.hidden));
      }, "ghost");
      b.dataset.guide = def.id;
      b.setAttribute("aria-expanded", "false");
      list.appendChild(text);
    });
    panel.appendChild(list);
    quickMenuButton(panel, "Kembali ke Pengaturan", function () { openPanel("settings"); });
  }

  function bindTutorial() {
    if ($("new-tutorial")) {
      $("new-tutorial").addEventListener("click", function (ev) {
        const b = ev.target.closest("[data-tutorial]");
        if (!b) return;
        playClick();
        pickNewTutorial(b.dataset.tutorial === "ON");
      });
    }
    if ($("opt-tutorial")) {
      $("opt-tutorial").addEventListener("change", function (ev) {
        writePwaSetting("tutorial", ev.target.checked);
        toast("Tutorial: " + (ev.target.checked ? "Nyala" : "Mati"), "info");
      });
    }
    global.addEventListener("resize", function () { if (tut.el) layoutTutorial(); });
    // Papan ketik: sebelum latihan dimulai tidak ada tombol yang diteruskan ke layar di bawahnya.
    global.addEventListener("keydown", function (ev) {
      if (!tut.el || tut.running) return;
      if (tut.def.steps && /^(Tab|Space|Enter)$/.test(ev.code)) {
        const at = document.activeElement;
        if (ev.code === "Tab" || at.closest(".tut-skip") || (tut.open && tut.targets.some((el) => el.contains(at)))) return;
      }
      ev.preventDefault();
      ev.stopImmediatePropagation();
      if (!ev.repeat && (ev.code === "Space" || ev.code === "Enter")) tut.tap();
    }, true);
  }

  // --- Layar Mundur (P0 3.1, 8.10) ---
  // Layar hitam dengan kalimat menurut point.messageKey, lalu peta terbuka perlahan. Total ±3 detik, ketuk =
  // lewati. onDone tepat sekali; messageKey kosong = langsung onDone.
  const DEFEAT_NOTICE_MS = 3000;
  const DEFEAT_FADE_MS = 800;
  const defeatNotice = { el: null };

  function isDefeatNoticeUp() { return Boolean(defeatNotice.el); }

  function showDefeatNotice(point, onDone) {
    const D = global.AeternaData || {};
    const texts = D.DEFEAT_TEXTS || {};
    const text = point && point.messageKey ? texts[point.messageKey] : "";
    let called = false;
    const done = function () {
      if (called) return;
      called = true;
      if (typeof onDone === "function") onDone();
    };
    if (!text) { done(); return; }
    stopAmbience();
    const zone = (D.ZONES || {})[point.zone] || {};
    const root = make("div", motionOff() ? "still" : "");
    root.id = "defeat-notice";
    root.setAttribute("role", "status");
    root.appendChild(make("p", "", text.replace("{kota}", zone.townName || "")));
    root.appendChild(make("small", "", texts.RECOVERY));
    const shownAt = performance.now();
    const timers = [
      setTimeout(function () { root.classList.add("open"); }, DEFEAT_NOTICE_MS - DEFEAT_FADE_MS),
      setTimeout(finish, DEFEAT_NOTICE_MS)
    ];
    function finish() {
      timers.forEach(clearTimeout);
      root.remove();
      if (defeatNotice.el === root) defeatNotice.el = null;
      done();
    }
    root.addEventListener("click", function () {
      if (performance.now() - shownAt >= QUEST_TAP_GUARD_MS) finish();
    });
    ($("app") || document.body).appendChild(root);
    defeatNotice.el = root;
  }

  // --- Kartu tempat dan transisi laga (P0 5.10 B dan C) ---
  // Satu-satunya pembuat transisi pindah peta dan masuk laga; dipanggil Roaming, Cerita, dan Tempur. Waktunya dari
  // AeternaData.BATTLE_INTRO, gambar tempat dari AeternaData.PLACE_CARDS. Selama tampil, semua ketukan dan tombol ditahan.
  // Uji otomatis (navigator.webdriver) melewatinya, kecuali alamatnya memuat ?transisi=uji.
  const cover = {
    skip: navigator.webdriver === true && !/[?&]transisi=uji(&|$)/.test(global.location.search),
    card: null,     // kartu tempat yang sedang tampil: { root, end }
    intro: null,    // transisi laga yang sedang tampil: { root, end, tap }
    dark: null,     // pudar ke hitam yang sedang tampil: { root, end }
    swallow: false, // sentuhan yang dimulai di atas transisi tidak diteruskan ke tombol di bawahnya
    back: null      // memudar dari laga ke peta
  };

  function transitionsOn() { return !cover.skip; }
  function isPlaceCardUp() { return Boolean(cover.card); }
  function isTransitionUp() { return Boolean(cover.card || cover.intro || cover.dark); }
  function introTimes() { return (global.AeternaData && global.AeternaData.BATTLE_INTRO) || {}; }

  function onceOnly(fn) {
    let called = false;
    return function (arg) {
      if (called) return undefined;
      called = true;
      return typeof fn === "function" ? fn(arg) : undefined;
    };
  }

  // Panggilan ke pemanggil transisi: galat di sana tidak boleh meninggalkan layar tertutup.
  function safely(fn, arg) {
    try { return typeof fn === "function" ? fn(arg) : undefined; } catch (err) {
      console.error("[UI] Galat di balik transisi:", err);
      return undefined;
    }
  }

  function animate(el, frames, opts) {
    return el.animate(frames, Object.assign({ fill: "both", easing: "ease-out" }, opts));
  }
  function fade(el, from, to, ms, delay) {
    return animate(el, [{ opacity: from }, { opacity: to }], { duration: ms, delay: delay || 0 });
  }

  // Lapisan penuh di atas semua layar, dan jadwalnya: at(ms) dihitung dari awal lapisan.
  function openCover(id, cls) {
    const root = make("div", "cover" + (cls ? " " + cls : ""));
    root.id = id;
    const t0 = performance.now(), timers = [];
    ($("app") || document.body).appendChild(root);
    const at = function (ms, fn) { timers.push(setTimeout(fn, Math.max(0, ms - (performance.now() - t0)))); };
    return {
      root: root,
      elapsed: function () { return performance.now() - t0; },
      at: at,
      // Sesudah gerak penutup selesai DAN tergambar: di HP lambat gerak bisa tertinggal dari jam, dan yang dikerjakan di
      // baliknya tidak boleh terlihat. ms = perkiraan selesainya; bingkai yang berhenti (layar mati) menunggu 0,5 detik lagi.
      covered: function (anim, ms, fn) {
        const go = onceOnly(fn);
        anim.finished.then(function () { at(0, go); }, function () {});
        at(ms + 500, go);
      },
      clear: function () { timers.forEach(clearTimeout); timers.length = 0; },
      remove: function () { timers.forEach(clearTimeout); root.remove(); }
    };
  }

  function bindCover() {
    const up = function (ev) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
    };
    global.addEventListener("pointerdown", function () { cover.swallow = isTransitionUp(); }, true);
    global.addEventListener("click", function (ev) {
      const late = cover.swallow && ev.detail > 0; // jari turun saat transisi masih tampil
      if (!isTransitionUp() && !late) return;
      cover.swallow = false;
      up(ev);
      if (cover.intro) cover.intro.tap();
    }, true);
    global.addEventListener("keydown", function (ev) {
      if (!isTransitionUp()) return;
      up(ev);
      if (cover.intro && !ev.repeat && (ev.code === "Space" || ev.code === "Enter")) cover.intro.tap();
    }, true);
  }

  // UI.showPlaceCard(info, siapkan, onDone): info = { mapId, name, line }. siapkan(lapor) dipanggil saat kartu sudah menutup
  // layar: pindah peta di sana; lapor(0..1) mengisi garis kemajuan. Kartu terbuka saat janji dari siapkan selesai (paling
  // cepat CARD.minMs, paling lama CARD.maxMs). onDone tepat sekali, sesudah kartu terbuka.
  // Dilewati (uji otomatis): siapkan() tanpa lapor = tidak perlu menyiapkan apa pun, lalu langsung onDone.
  function showPlaceCard(info, siapkan, onDone) {
    const done = onceOnly(onDone);
    if (cover.skip) { safely(siapkan); done({ shown: false }); return; }
    const over = Boolean(cover.card); // menggantikan kartu yang masih tampil: langsung tertutup
    if (over) cover.card.end();
    const T = introTimes().CARD;
    const still = motionOff();
    const o = info || {};
    const C = openCover("place-card");
    const img = placeCardImage(o.mapId);
    let picture = null; // janji: gambar tempat tampil atau gagal
    if (img) {
      picture = new Promise(function (resolve) {
        img.addEventListener("load", resolve);
        img.addEventListener("error", resolve);
      });
      img.addEventListener("load", function () {
        fade(img, 0, 1, T.inMs);
        if (!still) animate(img, [{ transform: "scale(1)" }, { transform: "scale(1.07)" }], { duration: T.zoomMs, easing: "linear" });
      });
      img.addEventListener("error", function () { img.remove(); });
      C.root.appendChild(img);
    }
    C.root.appendChild(make("div", "place-shade"));
    const box = make("div", "place-text");
    box.appendChild(make("h2", "", o.name || ""));
    if (o.line) box.appendChild(make("p", "", o.line));
    const track = make("div", "place-bar");
    const bar = make("i");
    track.appendChild(bar);
    box.appendChild(track);
    C.root.appendChild(box);

    let closing = false;
    const end = onceOnly(function () {
      C.remove();
      if (cover.card && cover.card.root === C.root) cover.card = null;
      done({ shown: true });
    });
    const open = function () {
      if (closing) return;
      closing = true;
      C.clear();
      fade(C.root, 1, 0, T.outMs);
      C.at(C.elapsed() + T.outMs, end);
    };
    cover.card = { root: C.root, end: end };
    C.covered(fade(C.root, over ? 1 : 0, 1, T.inMs), T.inMs, function () {
      let most = 0;
      const job = safely(siapkan, function (k) {
        most = Math.max(most, Math.min(1, Number(k) || 0));
        if (!closing) bar.style.transform = "scaleX(" + most + ")";
      });
      const ready = function () {
        bar.style.transform = "scaleX(1)";
        C.at(T.minMs - T.outMs, open);
      };
      Promise.all([job, picture]).then(ready, ready);
    });
    C.at(T.maxMs, open);
  }

  // UI.fadeBlack(kind, onDark, onOpen): kind = "SCENE" | "PHASE" (waktunya di BATTLE_INTRO). onDark dipanggil saat layar
  // sudah hitam: ganti isinya di sana; bila mengembalikan janji, layar baru terbuka sesudah janji itu selesai. onOpen
  // sesudah layar terbuka lagi. Masing-masing tepat sekali; dilewati (uji otomatis) = keduanya langsung dipanggil.
  function fadeBlack(kind, onDark, onOpen) {
    const dark = onceOnly(onDark);
    const open = onceOnly(onOpen);
    if (cover.skip) { safely(dark); safely(open); return; }
    if (cover.dark) cover.dark.end();
    const T = introTimes()[kind] || {};
    const ms = motionOff() ? T.stillMs : T.ms;
    const C = openCover("scene-fade");
    const self = {
      root: C.root,
      end: onceOnly(function () {
        C.remove();
        if (cover.dark === self) cover.dark = null;
        safely(dark);
        safely(open);
      })
    };
    cover.dark = self;
    C.covered(fade(C.root, 0, 1, ms), ms, function () {
      const ready = safely(dark);
      if (cover.dark !== self) return;
      const reveal = onceOnly(function () {
        fade(C.root, 1, 0, ms);
        C.at(C.elapsed() + ms, self.end);
      });
      Promise.resolve(ready).then(reveal, reveal);
      C.at(C.elapsed() + T.loadMaxMs, reveal);
    });
  }

  // Gambar menurut peta dan waktu dunia; null = latar biru tua polos. Ruangan dalam memakai kartu tempat induknya.
  function placeCardImage(mapId) {
    const cards = (global.AeternaData && global.AeternaData.PLACE_CARDS) || {};
    let card = cards[mapId];
    if (!card && typeof Sis.getSafeMapInfo === "function") {
      const safe = Sis.getSafeMapInfo(mapId);
      card = safe && cards[safe.parentMapId];
    }
    if (!card || !card.bg) return null;
    const time = Sis.state && Sis.state.world && Sis.state.world.timeOfDay;
    const img = make("img");
    img.alt = "";
    img.src = "assets/bg/" + ((time === "DUSK" && card.bgDusk) || (time === "NIGHT" && card.bgNight) || card.bg) + ".webp";
    return img;
  }

  // UI.showBattleIntro(info, onDone). info = { kind: "PANEL" | "ALERT" | "BOSS", name, sub, level, art: [alamat lembar],
  // again, canSkip, onOpen, onMusic }.
  //  - onOpen dipanggil sekali saat layar sudah tertutup: pemanggil memindah layar dan menggambar arena.
  //  - onMusic dipanggil sekali: BGM laga (bos: saat wujudnya terlihat; selain itu di awal).
  //  - onDone({ shown }) tepat sekali, sesudah arena terbuka.
  function showBattleIntro(info, onDone) {
    const o = info || {};
    const open = onceOnly(function () { safely(o.onOpen); });
    const music = onceOnly(function () { safely(o.onMusic); });
    const done = onceOnly(onDone);
    if (cover.skip) { open(); music(); done({ shown: false }); return; }
    if (cover.intro) cover.intro.end();
    if (cover.back) cover.back();
    stopAmbience();

    const T = introTimes();
    const still = motionOff();
    const C = openCover("battle-intro", o.kind === "BOSS" ? "boss" : "");
    const S = {
      C: C, T: T, still: still, info: o, open: open, music: music, hush: null, leaving: false,
      end: onceOnly(function () {
        C.remove();
        if (cover.intro === S) cover.intro = null;
        open();
        music();
        done({ shown: true });
      }),
      tap: function () {
        if (!o.canSkip || S.leaving || C.elapsed() < T.SKIP.guardMs) return;
        if (S.hush) S.hush();
        leaveIntro(S, T.SKIP.inMs, T.SKIP.endAt - T.SKIP.inMs);
      }
    };
    cover.intro = S;
    if (o.kind === "BOSS") { bossIntro(S); return; }
    music();
    if (o.again) fadeIntro(S, "", T.AGAIN.inMs, T.AGAIN.inMs, T.AGAIN.endAt);
    else if (still) fadeIntro(S, o.name, T.LITE.inMs, T.LITE.leaveAt, T.LITE.endAt);
    else sheetIntro(S);
  }

  // Tutup dengan gelap, buka arena di baliknya, lalu memudar. Dipakai akhir transisi bos dan saat dilewati.
  function leaveIntro(S, inMs, outMs) {
    if (S.leaving) return;
    S.leaving = true;
    const C = S.C;
    C.clear();
    const dark = make("div", "intro-dark");
    C.root.appendChild(dark);
    C.covered(fade(dark, 0, 1, inMs), C.elapsed() + inMs, function () {
      S.open();
      S.music();
      C.root.replaceChildren(dark);
      fade(dark, 1, 0, outMs);
      C.at(C.elapsed() + outMs, S.end);
    });
  }

  // Memudar biasa: Ulangi (tanpa nama) dan efek visual Ringan (dengan nama musuh).
  function fadeIntro(S, name, inMs, leaveAt, endAt) {
    const C = S.C;
    const dark = make("div", "intro-dark");
    if (name) dark.appendChild(introText(S, S.info.kind === "ALERT"));
    C.root.appendChild(dark);
    C.covered(fade(dark, 0, 1, inMs), inMs, function () {
      S.open();
      C.at(leaveAt, function () {
        fade(dark, 1, 0, endAt - leaveAt);
        C.at(C.elapsed() + endAt - leaveAt, S.end);
      });
    });
  }

  function introText(S, alert) {
    const o = S.info;
    const box = make("div", "intro-text" + (alert ? " alert" : ""));
    if (alert) box.appendChild(make("p", "", "Peringatan"));
    box.appendChild(make("h2", "", o.name || ""));
    if (alert ? o.level : o.sub) box.appendChild(make("p", "", alert ? "Lv " + o.level : o.sub));
    return box;
  }

  // Panel Sistem (MOB, ELITE, duel) dan panel peringatan (mini bos): lembar mendatar bergantian dari kiri dan kanan.
  function sheetIntro(S) {
    const C = S.C, L = S.T.SHEETS, alert = S.info.kind === "ALERT", P = alert ? S.T.ALERT : S.T.PANEL;
    const sheets = [];
    let closing = null;
    for (let i = 0; i < L.count; i++) {
      const el = make("div", "sheet-strip");
      el.style.top = (i * 100 / L.count) + "%";
      el.style.height = "calc(" + (100 / L.count) + "% + 1px)";
      C.root.appendChild(el);
      sheets.push(el);
      closing = animate(el, [{ transform: "translateX(" + (i % 2 ? 100 : -100) + "%)" }, { transform: "none" }], { duration: L.closeMs, delay: i * L.stepMs });
    }
    const text = introText(S, alert);
    C.root.appendChild(text);
    C.covered(closing, L.closeMs + (L.count - 1) * L.stepMs, S.open);
    if (!alert) {
      animate(text, [{ opacity: 0, transform: "scale(1.12)" }, { opacity: 1, transform: "none" }], { duration: P.textInMs, delay: P.textAt });
    } else {
      text.style.opacity = "0";
      C.at(P.redAt, function () {
        const flash = make("div", "intro-flash");
        C.root.insertBefore(flash, text);
        fade(flash, 0.55, 0, P.flashMs);
        sheets.forEach(function (el, i) {
          el.classList.add("red");
          const side = i % 2 ? 1 : -1;
          animate(el, [0, 9, -8, 6, -4, 0].map(function (x) { return { transform: "translateX(" + x * side + "px)" }; }), { duration: P.shakeMs, easing: "linear" });
        });
        text.style.opacity = "";
        animate(text, [{ transform: "scale(1.28)" }, { transform: "none" }], { duration: P.textInMs, easing: "cubic-bezier(.2,.9,.3,1)" });
      });
    }
    C.at(P.textOutAt, function () { fade(text, 1, 0, P.textOutMs); });
    C.at(P.openAt, function () {
      S.open();
      sheets.forEach(function (el, i) {
        animate(el, [{ transform: "none" }, { transform: "translateX(" + (i % 2 ? -100 : 100) + "%)" }], { duration: L.openMs, delay: i * L.stepMs, easing: "ease-in" });
      });
    });
    C.at(P.endAt, S.end);
  }

  // Bos: segi enam WARNING memenuhi layar, pecah, siluet, lalu wujud dan namanya. again = mulai dari siluet.
  function bossIntro(S) {
    const C = S.C, o = S.info, still = S.still, B = o.again ? S.T.BOSS_AGAIN : S.T.BOSS;
    const A = global.AudioFX || {};
    safely(A.playBGM, "none"); // memudar, tetap hening sampai wujudnya terlihat
    safely(A.stopJingle);

    const lair = make("div", "boss-lair");
    const figure = make("div", "boss-figure");
    const shape = make("canvas", "boss-dark"), body = make("canvas", "boss-body");
    figure.append(shape, body);
    const name = make("h2", "boss-name", o.name || "");
    lair.append(figure, name);
    C.root.appendChild(lair);
    drawBossArt(o.art || [], shape, body);

    const showLair = function () {
      lair.classList.add("on");
      if (!still) animate(figure, [{ transform: "scale(.72)" }, { transform: "scale(.96)" }], { duration: S.T.BOSS.approachMs });
    };
    if (o.again) {
      showLair();
      fade(lair, 0, 1, B.inMs);
    } else {
      const veil = make("div", "boss-veil");
      C.root.insertBefore(veil, lair);
      if (typeof A.playCue === "function") S.hush = safely(A.playCue, "boss_warning");
      const hexes = warningHexes(C.root, S.T.BOSS, still);
      fade(veil, 0, 1, still ? 200 : B.fillMs * 0.6);
      C.at(B.breakAt, function () {
        if (S.hush) S.hush();
        safely(A.playSFX, "boss_break");
        showLair();
        hexes.shatter();
      });
    }
    C.at(B.arenaAt, S.open);
    C.at(B.revealAt, function () {
      S.music();
      lair.classList.add("seen");
      if (still) {
        fade(body, 0, 1, S.T.BOSS.flashMs);
        fade(name, 0, 1, S.T.BOSS.flashMs);
        return;
      }
      const flash = make("div", "intro-flash");
      C.root.appendChild(flash);
      fade(flash, 0.45, 0, S.T.BOSS.flashMs);
      animate(name, [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 260 });
      animate(figure, [{ transform: "scale(.99)" }, { transform: "scale(1.05)" }], { duration: B.leaveAt - B.revealAt + 200, easing: "linear" });
    });
    C.at(B.leaveAt, function () {
      const inMs = S.T.BOSS_AGAIN.inMs;
      leaveIntro(S, inMs, B.endAt - B.leaveAt - inMs);
    });
  }

  // Baris 1 bingkai 1 lembar pertama yang bisa dimuat: bayangan hitam di shape, wujud asli di body. Tidak ada = nama saja.
  function drawBossArt(list, shape, body) {
    if (!list.length) return;
    const img = new Image();
    img.onload = function () {
      const cell = Math.floor(img.naturalWidth / 4);
      [body, shape].forEach(function (cv) {
        cv.width = cv.height = cell;
        const g = cv.getContext("2d");
        g.drawImage(img, 0, 0, cell, cell, 0, 0, cell, cell);
        if (cv !== shape) return;
        g.globalCompositeOperation = "source-in";
        g.fillStyle = "#000";
        g.fillRect(0, 0, cell, cell);
      });
    };
    img.onerror = function () { drawBossArt(list.slice(1), shape, body); };
    img.src = list[0];
  }

  const HEX_R = 47;        // jari-jari segi enam (piksel CSS)
  const HEX_BOX = 112;     // kotak gambarnya, termasuk cahaya tepi
  const HEX_WORD_ONLY = 0.16; // bagian yang hanya bertulisan WARNING

  // Satu gambar segi enam, dipakai berulang kali.
  function hexStamp(k, wordOnly) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = HEX_BOX * k;
    const g = cv.getContext("2d");
    const font = getComputedStyle(document.documentElement).getPropertyValue("--sans").trim() || getComputedStyle(document.body).fontFamily;
    g.scale(k, k);
    g.translate(HEX_BOX / 2, HEX_BOX / 2);
    const path = function (r) {
      g.beginPath();
      for (let i = 0; i < 6; i++) g.lineTo(Math.sin(Math.PI / 3 * i) * r, -Math.cos(Math.PI / 3 * i) * r);
      g.closePath();
    };
    path(HEX_R + 0.8); // sedikit lebih besar: tidak ada celah antar segi enam
    g.fillStyle = "#1a0408";
    g.fill();
    const glow = g.createRadialGradient(0, 0, 4, 0, 0, HEX_R);
    glow.addColorStop(0, "#7d1220");
    glow.addColorStop(1, "#3b0810");
    path(HEX_R - 3);
    g.fillStyle = glow;
    g.fill();
    g.shadowColor = "#FF3B3B";
    g.shadowBlur = 5 * k;
    g.strokeStyle = "#FF5A52";
    g.lineWidth = 1.8;
    g.stroke();
    g.fillStyle = "#FF6A60";
    g.textAlign = "center";
    g.font = "700 " + (wordOnly ? 14.5 : 13) + "px " + font;
    g.fillText("WARNING", 0, wordOnly ? 5 : 20);
    if (!wordOnly) {
      g.lineWidth = 2.4;
      g.lineJoin = "round";
      g.beginPath();
      g.moveTo(0, -26);
      g.lineTo(15, 1);
      g.lineTo(-15, 1);
      g.closePath();
      g.stroke();
      g.fillRect(-1.3, -16, 2.6, 9);
      g.fillRect(-1.3, -5, 2.6, 2.6);
    }
    return cv;
  }

  // Segi enam muncul dari tengah, makin cepat, sampai penuh (B.fillMs). shatter() memecah semuanya.
  // Dua kanvas supaya ringan: yang sudah diam digambar sekali saja di rest, yang bergerak tiap bingkai di live
  // (resolusi biasa: gerakan cepat tidak perlu setajam layar).
  // still: langsung penuh, dan hilang dengan memudar.
  function warningHexes(root, B, still) {
    const w = root.clientWidth, h = root.clientHeight, k = Math.min(global.devicePixelRatio || 1, 2);
    const layer = make("div", "boss-hexes");
    const pen = function (res) {
      const cv = make("canvas");
      cv.width = Math.round(w * res);
      cv.height = Math.round(h * res);
      layer.appendChild(cv);
      return { g: cv.getContext("2d"), res: res };
    };
    const rest = pen(k), live = pen(1);
    root.appendChild(layer);
    const full = hexStamp(k, false), word = hexStamp(k, true);
    const cx = w / 2, cy = h * 0.46, stepX = Math.sqrt(3) * HEX_R, stepY = HEX_R * 1.5;
    const rows = Math.ceil((h / 2 + HEX_R) / stepY) + 1, cols = Math.ceil((w / 2 + HEX_R) / stepX) + 1;
    const list = [];
    for (let r = -rows; r <= rows; r++) {
      for (let c = -cols; c <= cols; c++) {
        const x = cx + c * stepX + (r % 2 ? stepX / 2 : 0), y = cy + r * stepY;
        if (x < -HEX_R || x > w + HEX_R || y < -HEX_R || y > h + HEX_R) continue;
        const luck = Math.random();
        list.push({ x: x, y: y, luck: luck, order: r || c ? Math.hypot(x - cx, y - cy) + luck * 260 : -1 });
      }
    }
    list.sort(function (a, b) { return a.order - b.order; });
    list.forEach(function (e, i) {
      e.at = still ? 0 : (B.fillMs - B.popMs) * Math.pow(i / list.length, 0.52);
      e.stamp = i && e.luck < HEX_WORD_ONLY ? word : full;
      const angle = Math.atan2(e.y - cy, e.x - cx), speed = 390 + e.luck * 450;
      e.vx = Math.cos(angle) * speed;
      e.vy = Math.sin(angle) * speed - 180;
      e.spin = (e.luck - 0.5) * 7;
    });
    const t0 = performance.now();
    let brokeAt = 0, settledCount = 0;
    const put = function (to, e, x, y, scale, turn, alpha) {
      const s = scale * to.res, c = Math.cos(turn) * s, n = Math.sin(turn) * s;
      to.g.globalAlpha = alpha;
      to.g.setTransform(c, n, -n, c, x * to.res, y * to.res);
      to.g.drawImage(e.stamp, -HEX_BOX / 2, -HEX_BOX / 2, HEX_BOX, HEX_BOX);
    };
    const wipe = function (to) {
      to.g.setTransform(1, 0, 0, 1, 0, 0);
      to.g.clearRect(0, 0, to.g.canvas.width, to.g.canvas.height);
    };
    const draw = function (now) {
      if (!layer.isConnected) return;
      wipe(live);
      if (brokeAt) {
        if (now - brokeAt > B.shardMs) { layer.remove(); return; }
        if (settledCount) wipe(rest);
        settledCount = 0;
        list.forEach(function (e) {
          const s = Math.max(0, (now - brokeAt) / 1000 - e.luck * 0.08);
          const alpha = 1 - s * 1.3;
          if (alpha > 0) put(live, e, e.x + e.vx * s, e.y + e.vy * s + 900 * s * s, 1 - s * 0.5, e.spin * s, alpha);
        });
      } else {
        const t = now - t0;
        while (settledCount < list.length && t >= list[settledCount].at + B.popMs) {
          const e = list[settledCount++];
          put(rest, e, e.x, e.y, 1, 0, 1);
        }
        for (let i = settledCount; i < list.length && t >= list[i].at; i++) {
          const m = (t - list[i].at) / B.popMs;
          put(live, list[i], list[i].x, list[i].y, 1.35 - 0.35 * m, 0, m);
        }
      }
      requestAnimationFrame(draw);
    };
    if (still) {
      list.forEach(function (e) { put(rest, e, e.x, e.y, 1, 0, 1); });
      fade(layer, 0, 1, 200);
    } else {
      requestAnimationFrame(draw);
      // Denyut kecil selama tertahan penuh.
      animate(layer, [1, 1.05, 1].map(function (x) { return { transform: "scale(" + x + ")" }; }), { duration: B.breakAt - B.fillMs, delay: B.fillMs, fill: "none" });
    }
    return {
      shatter: function () {
        if (still) fade(layer, 1, 0, B.flashMs);
        else brokeAt = performance.now();
      }
    };
  }

  // Laga selesai dan kembali ke peta: layar laga memudar di atas peta, tanpa kartu tempat.
  function fadeFromBattle() {
    const el = $("screen-battle");
    if (cover.skip || !el || isTransitionUp() || isDefeatNoticeUp()) return;
    const ms = introTimes().BACK_MS;
    el.classList.add("leaving");
    const run = fade(el, 1, 0, ms);
    const stop = function () {
      clearTimeout(timer);
      run.cancel();
      el.classList.remove("leaving");
      cover.back = null;
    };
    const timer = setTimeout(stop, ms);
    cover.back = stop;
  }

  // --- Pilih Party (P0 v3.6 Bab 9.1) ---
  // Satu-satunya daftar pilihan party: dipakai saat masuk Dungeon L5 / Labirin (context "DUNGEON").
  // Kandidat dari Sistem.getPartyCandidates() (sudah direkrut dan hidup). Sora selalu ikut.
  // onDone(res): res = hasil Sistem.setActiveParty, atau { ok:false, cancelled:true } bila ditutup.
  let pendingPartyPick = null;

  // Bos peta tujuan (Dungeon L5 / Labirin) menurut lantai; null bila tidak ada.
  function bossOfMap(mapType, floor) {
    const D = global.AeternaData || {};
    const table = mapType === "LABYRINTH" ? D.LABYRINTH_BOSSES : (mapType === "DUNGEON_L5" ? D.EXTRA_BOSSES : null);
    return Object.values(table || {}).find((b) => b.floor === Number(floor)) || null;
  }

  // Sora tetap ikut; pemain memilih 1 sampai 3 companion (P0 3.1).
  const PICK_MAX = 3;

  function pickParty(opts, onDone) {
    const o = opts || {};
    const done = typeof onDone === "function" ? onDone : function () {};
    const sis = Sis;
    const ctx = String(o.context || "DUNGEON").toUpperCase();
    const body = $("sheet-body");
    const root = $("modal-root");
    if (!sis || !sis.state || typeof sis.setActiveParty !== "function" || !body || !root) {
      done({ ok: false, cancelled: true });
      return;
    }
    const st = sis.state;
    const candidates = (typeof sis.getPartyCandidates === "function" ? sis.getPartyCandidates() : ["sora"])
      .filter((id) => id !== "sora" && st.roster[id]);
    if (pendingPartyPick) closeModal();

    let panel = $("panel-partypick");
    if (!panel) {
      panel = document.createElement("div");
      panel.className = "panel";
      panel.id = "panel-partypick";
      panel.dataset.title = "Pilih party";
      body.appendChild(panel);
    }
    showPanel("partypick", panel);

    const selected = [];
    const render = function () {
      panel.innerHTML = "";
      if (!candidates.length) {
        panel.appendChild(make("p", "", "Belum ada companion yang bisa diajak. Tempat ini butuh minimal satu companion."));
        quickMenuButton(panel, "Batal", function () { closeModal(); }, "ghost");
        return;
      }
      addNote(panel, "Pilih 1 sampai " + PICK_MAX + " companion (" + selected.length + "/" + PICK_MAX + "). "
        + "Yang tidak ikut mendapat 75% Reserve EXP.");
      const boss = bossOfMap(o.mapType, o.floor);
      if (boss && boss.recommendedLv) {
        const line = make("p", "", "Disarankan Lv " + boss.recommendedLv + " · Sora sekarang Lv " + st.roster.sora.lv);
        line.id = "party-lv";
        panel.appendChild(line);
      }

      const chips = make("div", "chips");
      chips.appendChild(make("span", "chip fixed", st.roster.sora.name + " · Lv " + st.roster.sora.lv + " (selalu ikut)"));
      candidates.forEach((id) => {
        const ch = st.roster[id];
        const b = make("button", "chip" + (selected.indexOf(id) !== -1 ? " on" : ""), ch.name + " · Lv " + ch.lv);
        b.type = "button";
        b.addEventListener("click", function () {
          playClick();
          const idx = selected.indexOf(id);
          if (idx !== -1) selected.splice(idx, 1);
          else if (selected.length < PICK_MAX) selected.push(id);
          else { toast("Paling banyak " + PICK_MAX + " companion.", "warn"); return; }
          render();
        });
        chips.appendChild(b);
      });
      panel.appendChild(chips);

      const go = quickMenuButton(panel, "Berangkat", function () {
        const res = sis.setActiveParty(["sora"].concat(selected), ctx);
        pendingPartyPick = null;
        closeModal();
        updateHUD();
        done(res);
      }, "primary big");
      go.disabled = !selected.length;
    };
    render();
    pendingPartyPick = done;
  }

  function switchScreen(screenName) {
    const key = String(screenName || "TITLE").toUpperCase();
    if (key === "TOWN") {
      openTownMap();
      return;
    }
    const targetId = SCREEN_MAP[key];
    if (!targetId) {
      toast("Layar tidak dikenal: " + screenName, "warn");
      return;
    }

    if (currentScreen === "ROAMING" && key !== "ROAMING" && global.Roaming && typeof global.Roaming.pause === "function") {
      try { global.Roaming.pause(); } catch (_) { /* ignore */ }
    }

    if (key !== "MENU" && key !== "TITLE") {
      prevScreen = key;
    }

    // Kembali ke TITLE dari layar permainan saat Sistem.state null = run Ironman berakhir (Bab 2.2 butir 5).
    const runEnded = key === "TITLE" && currentScreen !== "TITLE" && !Sis.state;
    if (runEnded) {
      prevScreen = "TOWN";
    }
    if (key === "TITLE") clearQuestBox();
    cancelTutorial();

    closeModal({ keepPaused: true });
    if (currentScreen === "TITLE" && key !== "TITLE") leaveTitle();
    const fromBattle = currentScreen === "BATTLE" && key === "ROAMING";
    if (cover.back) cover.back();
    currentScreen = key;
    if (key === "TITLE" || key === "BATTLE" || key === "STORY") stopAmbience();
    placeToasts();

    document.querySelectorAll("#screens .screen").forEach((sec) => {
      sec.classList.toggle("active", sec.id === targetId);
    });
    if (fromBattle) fadeFromBattle();

    const hud = $("hud");
    if (hud) {
      hud.hidden = (key === "TITLE");
      hud.dataset.screen = key;
    }
    // Di peta tombol menu berada di kolom kanan (di bawah nama tempat); di layar lain di sudut kanan atas.
    const menuHome = key === "ROAMING" ? $("roaming-overlay") : hud;
    if (menuHome && $("btn-hud-menu")) menuHome.appendChild($("btn-hud-menu"));
    refreshJoyRest();

    if (key === "ROAMING" && global.Roaming && typeof global.Roaming.resume === "function") {
      try { global.Roaming.resume(); } catch (_) { /* ignore */ }
    }

    updateHUD();
    if (key === "TITLE") enterTitle();
    refreshBattleLock();
    if (runEnded) {
      toast("Run Aeterna berakhir. Save telah dihapus.", "danger");
    }
  }

  // PE-5b: alias layar "TOWN". Buka peta kota zona saat ini (Zona 1 = town_z1) lewat jalur PE-5a:
  // Roaming.start({ mapId, spawn }) -> Sistem.enterSafeMap -> Sistem.setLocation (locationType TOWN,
  // pouch diisi dari tas), lalu layar ROAMING. Dipakai oleh semua pemanggil lama switchScreen("TOWN"):
  // "Ke kota", kalah tempur, goto TOWN dari naskah, Lanjutkan tanpa posisi, callback New Game.
  function townMapIdForZone(zone) {
    const S = Sis;
    const ref = "town_z" + zone;
    const info = S && typeof S.getSafeMapInfo === "function" ? S.getSafeMapInfo(ref) : null;
    return info && info.mapId ? info.mapId : ref;
  }

  function openTownMap() {
    const S = Sis;
    // Tanpa permainan aktif (belum mulai / run Aeterna berakhir) tidak ada kota: ke layar judul.
    if (!S || !S.state || !S.state.world) {
      switchScreen("TITLE");
      return;
    }
    const zone = Math.max(1, Math.min(10, Math.floor(Number(S.state.world.zone) || 1)));
    global.Roaming.start({
      mapId: townMapIdForZone(zone),
      spawn: "default",
      openScreen: true,
      onExitTown: makeExitToTown(zone)
    });
  }

  // PE-5b: buka peta kota/desa tujuan warp (jalur PE-5a) di titik from_warp.
  function startSafeMap(mapId, spawn) {
    const S = Sis;
    const info = S && typeof S.getSafeMapInfo === "function" ? S.getSafeMapInfo(mapId) : null;
    const zone = info ? info.zone : ((S && S.state && S.state.world.zone) || 1);
    closeModal({ keepPaused: true });
    global.Roaming.start({ mapId: mapId, spawn: spawn || "default", openScreen: true, onExitTown: makeExitToTown(zone) });
  }

  // Roaming dijeda selama panel terbuka di layar peta, dilanjutkan saat panel ditutup.
  function pauseRoamingForPanel() {
    if (currentScreen !== "ROAMING" || !global.Roaming || typeof global.Roaming.pause !== "function") return;
    try { global.Roaming.pause(); } catch (_) { /* ignore */ }
  }

  function resumeRoamingAfterPanel() {
    if (currentScreen !== "ROAMING" || !global.Roaming || typeof global.Roaming.resume !== "function") return;
    try { global.Roaming.resume(); } catch (_) { /* ignore */ }
  }

  // Tampilkan satu panel di lembar modal dan jeda Roaming. Pemanggil memastikan #modal-root ada.
  function showPanel(name, panel) {
    closeWhoBox();
    document.querySelectorAll("#sheet-body .panel").forEach((p) => { p.hidden = true; });
    panel.hidden = false;
    $("modal-root").hidden = false;
    currentPanel = name;
    if ($("sheet")) {
      $("sheet").dataset.panel = name;
      $("sheet").style.animation = tut.el ? "none" : ""; // selama tutorial panel langsung di tempatnya
    }
    if ($("sheet-body")) $("sheet-body").scrollTop = 0;
    if ($("sheet-title")) $("sheet-title").textContent = panel.dataset.title || name;
    pauseRoamingForPanel();
  }

  // --- Riwayat panel dan tombol Kembali HP ---
  // trail = panel yang dilewati sampai panel yang terbuka sekarang: { name, tab }. Tidak masuk save. closeModal
  // mengosongkannya; membuka panel yang sudah ada di dalamnya = mundur ke titik itu.
  let trail = [];

  // Mode atau tab panel yang sedang terbuka, untuk membukanya lagi lewat openPanel(name, tab).
  function panelTab(name) {
    if (name === "quest") return uiState.questMode;
    if (name === "market") return uiState.marketTab;
    if (name === "character") return uiState.charTab;
    if (name === "gear") return uiState.bagFilter;
    return null;
  }

  function trackPanel(name) {
    const last = trail[trail.length - 1];
    if (last && last.name !== name) last.tab = panelTab(last.name);
    const at = trail.findIndex((e) => e.name === name);
    if (at === -1) trail.push({ name: name, tab: null });
    else trail.length = at + 1;
  }

  // Tombol Kembali ditekan: mundur satu layar. false = tidak ada yang terbuka (tekan sekali lagi untuk keluar).
  // Tidak pernah memajukan dialog atau memilihkan sesuatu untuk pemain.
  function goBack() {
    const T = global.Tempur;
    const inBattle = currentScreen === "BATTLE";
    if (isTransitionUp() || isDefeatNoticeUp() || isTutorialUp()) return true;
    if (questBox.el || (inBattle && resultBox.el)) return true;
    // Pertanyaan "Mundur?" di atas layar kalah tetap bisa dibatalkan (di bawah).
    if (inBattle && !currentPanel && T && T.getState().retryUp) return true;
    if ($("who-box")) {
      playClick();
      closeWhoBox();
    } else if (currentPanel) {
      playClick();
      const asking = pendingConfirm || pendingPartyPick;
      const prev = asking ? null : trail[trail.length - 2];
      if (prev) openPanel(prev.name, prev.tab);
      else closeModal();
    } else if (currentScreen === "MENU") {
      playClick();
      switchScreen(prevScreen || "TOWN");
    } else if (inBattle && T && typeof T.back === "function" && T.back()) {
      playClick();
    } else {
      return false;
    }
    return true;
  }

  // Penangkap tombol Kembali. Riwayat peramban: satu entri dasar (0) dan BACK_GUARDS entri penjaga di atasnya, alamatnya
  // sama; nomornya di history.state sehingga muat ulang tidak menumpuk. Turun dari nomor yang dikenal = Kembali ditekan.
  // Chrome Android melewati entri yang ditambahkan tanpa sentuhan pemain, jadi:
  //  - entri baru hanya ditambahkan saat ada sentuhan (selain pemasangan awal), dan hanya jika kurang;
  //  - tanpa sentuhan, penjaga dipulihkan dengan maju lagi ke entri yang sudah ada, bukan menambah entri.
  const BACK_GUARDS = 12;
  const BACK_LOW = 3; // sisa penjaga yang sudah harus dipulihkan
  const BACK_EXIT_MS = 2000;
  const backKey = {
    depth: 0,     // nomor entri sekarang
    armed: false, // tekan pertama sudah: Kembali berikutnya ditangani peramban (keluar)
    leaving: false, // sedang mundur ke entri dasar atas perintah game
    timer: 0
  };

  function entryDepth() {
    const n = history.state && history.state.aeternaBack;
    return Number.isInteger(n) && n > 0 ? n : 0;
  }

  function addGuards() {
    try {
      for (let n = entryDepth() + 1; n <= BACK_GUARDS; n++) history.pushState({ aeternaBack: n }, "");
      backKey.depth = entryDepth();
    } catch (_) { /* tanpa penjaga: Kembali seperti bawaan peramban */ }
  }

  function moveHistory(n) {
    try { history.go(n); } catch (_) { backKey.leaving = false; }
  }

  function restoreGuards() {
    if (backKey.depth < BACK_GUARDS) moveHistory(BACK_GUARDS - backKey.depth);
  }

  function armExit() {
    backKey.armed = true;
    toast("Tekan sekali lagi untuk keluar", "info", BACK_EXIT_MS);
    backKey.timer = setTimeout(function () {
      backKey.armed = false;
      if (!backKey.leaving) restoreGuards(); // masih mundur: dipulihkan begitu sampai di entri dasar
    }, BACK_EXIT_MS);
    if (!backKey.depth) return;
    backKey.leaving = true;
    moveHistory(-backKey.depth);
  }

  function onHistoryMove() {
    const from = backKey.depth;
    backKey.depth = entryDepth();
    if (backKey.leaving) {
      if (backKey.depth) { moveHistory(-backKey.depth); return; } // tersela Kembali: lanjutkan ke entri dasar
      backKey.leaving = false;
      if (!backKey.armed) restoreGuards();
      return;
    }
    if (backKey.depth >= from) return; // maju: pemulihan penjaga
    if (!goBack()) armExit();
    else if (backKey.depth < BACK_LOW) restoreGuards();
  }

  // Sentuhan selesai (bukan pointerdown: usapan Kembali dari tepi layar juga memulainya, lalu membatalkannya).
  function onPlayerTouch(ev) {
    if (/^(Go|Browser)Back$/.test(ev.key || "")) return;
    const wasArmed = backKey.armed;
    clearTimeout(backKey.timer);
    backKey.armed = false;
    if (backKey.leaving) return;
    const ua = navigator.userActivation;
    if (backKey.depth < BACK_GUARDS && (!ua || ua.isActive)) addGuards();
    else if (wasArmed) restoreGuards();
  }

  function bindBackKey() {
    try {
      if (!entryDepth()) history.replaceState({ aeternaBack: 0 }, "");
    } catch (_) { return; }
    addGuards();
    global.addEventListener("popstate", onHistoryMove);
    ["pointerup", "keydown"].forEach(function (ev) { global.addEventListener(ev, onPlayerTouch, true); });
  }

  function hasPanel(rawName) {
    const name = PANEL_ALIAS[String(rawName || "").toLowerCase()];
    return Boolean(name && $("panel-" + name));
  }

  // --- Panel Modal: Pembuka & Renderer ---
  // tab (opsional): tab awal panel Pasar, mis. openPanel("market", "TEMPA").
  // PE-5b, panel quest: tab = mode. openPanel("quest") TANPA mode = dari objek Papan Quest di peta
  // (Roaming memanggil UI.openPanel("quest", null)): ambil & klaim. openPanel("quest", "VIEW") = hanya
  // melihat (menu cepat, tombol [data-open] lama).
  // RU-1: openPanel("character", "STATUS" | "GEAR" | "SKILL"). Alias: "party" = tab Status ("SORA" = pilih Sora),
  // "skills" = tab Skill. openPanel("gear", saringan): "ALL" | "ITEM" | "GEAR" | "MATERIAL".
  function openPanel(rawName, tab) {
    const raw = String(rawName || "").toLowerCase();
    const name = PANEL_ALIAS[raw];
    if (!name) {
      toast("Panel tidak tersedia: " + rawName, "warn");
      return;
    }

    const panel = $("panel-" + name);
    if (!panel || !$("modal-root")) return;

    trackPanel(name);
    showPanel(name, panel);
    if (name === "market") {
      if (tab) uiState.marketTab = String(tab).toUpperCase();
      uiState.marketGot = null;
    }
    if (name === "quest") {
      uiState.questMode = String(tab || "BOARD").toUpperCase() === "VIEW" ? "VIEW" : "BOARD";
      if (uiState.questMode === "BOARD") uiState.questTab = "BOARD"; // Papan Quest dibuka di tab Papan
    }
    if (name === "character") {
      const want = String(tab || "").toUpperCase();
      if (want === "SORA") selectCharacter("sora");
      uiState.charTab = CHAR_TABS.indexOf(want) !== -1 ? want : (raw.indexOf("skill") === 0 ? "SKILL" : "STATUS");
      uiState.gearSlotOpen = null;
    }
    if (name === "codex") uiState.codexTab = "MONSTER";
    if (name === "gear") {
      watchBag();
      bagWatch.isNew = false;
      uiState.bagSel = null;
      uiState.bagFilter = tab || "ALL";
    }

    const title = $("sheet-title");
    if (title && name === "quest") title.textContent = uiState.questMode === "BOARD" ? "Papan Quest" : "Quest aktif";

    if (name === "explore") renderExplorePanel();
    else if (name === "quickmenu") renderQuickMenuPanel();
    else if (name === "warp") renderWarpPanel();
    else if (name === "inn") renderInnPanel();
    else if (name === "quest") renderQuestPanel();
    else if (name === "market") renderMarketPanel();
    else if (name === "character") renderCharacterPanel();
    else if (name === "gear") renderGearPanel();
    else if (name === "settings") renderSettingsPanel();
    else if (name === "about") renderAboutPanel();
    else if (name === "newgame") renderNewGamePanel();
    else if (name === "guide") renderGuidePanel();
    else if (name === "codex") renderCodexPanel();
    refreshBattleLock();
    showPanelTutorial();
  }

  function townName(zone) {
    return global.AeternaData.ZONES[zone].townName;
  }

  // --- 1. Panel Explore ---
  // Peta yang bisa dipilih di lantai f. Peta yang belum dibuat tidak ditawarkan (D158); mini dungeon tidak dipilih
  // dari sini (D15): hanya lewat gerbangnya di peta.
  function exploreTypes(f) {
    const mod = f % 10;
    const types = mod === 0 ? [{ id: "LABYRINTH", label: "Labirin & Raid L" + f }]
      : (mod === 5 ? [{ id: "DUNGEON_L5", label: "Dungeon L" + f }] : []).concat({ id: "FLOOR", label: "Lantai Reguler" });
    return types.filter((t) => global.Roaming.hasMap({ floor: f, mapType: t.id }));
  }

  function exploreFloors(maxFloor) {
    const list = [];
    for (let f = 1; f <= maxFloor; f++) if (exploreTypes(f).length) list.push(f);
    return list;
  }

  function stepExploreFloor(dir) {
    playClick();
    const floors = exploreFloors(Math.min(100, Sis.state.world.highestFloor || 1));
    uiState.exploreFloor = floors[floors.indexOf(uiState.exploreFloor) + dir] || uiState.exploreFloor;
    renderExplorePanel();
  }

  function renderExplorePanel() {
    const st = Sis.state;
    if ($("btn-go-floor")) $("btn-go-floor").disabled = !st;
    if (!st) return;
    const maxFloor = Math.max(1, Math.min(100, st.world.highestFloor || 1));
    const floors = exploreFloors(maxFloor);
    const want = uiState.exploreFloor || st.world.floor || 1;
    uiState.exploreFloor = floors.filter((n) => n <= want).pop() || floors[0];

    const f = uiState.exploreFloor;
    const zone = Math.ceil(f / 10);
    const types = exploreTypes(f);

    if ($("floor-sel")) $("floor-sel").textContent = String(f);
    if ($("floor-prev")) $("floor-prev").disabled = f <= floors[0];
    if ($("floor-next")) $("floor-next").disabled = f >= floors[floors.length - 1];

    if (!types.some((t) => t.id === uiState.exploreMapType)) {
      uiState.exploreMapType = types[0].id;
    }

    const info = $("floor-info");
    if (info) {
      info.textContent = "Zona " + zone + " (" + townName(zone) + ") · Target Lv " + (zone * 10)
        + " · Tertinggi: L" + maxFloor;
    }

    const wrap = $("map-types");
    if (wrap) {
      wrap.innerHTML = "";
      types.forEach((t) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn" + (t.id === uiState.exploreMapType ? " on primary" : " ghost");
        b.textContent = t.label;
        b.addEventListener("click", function () {
          playClick();
          uiState.exploreMapType = t.id;
          renderExplorePanel();
        });
        wrap.appendChild(b);
      });
    }
  }

  // Kembali dari peta ke layar kota (titik awal kota; party dungeon bubar lewat Sistem.setLocation).
  function makeExitToTown(zone) {
    return function () {
      // Sistem.setLocation(TOWN) mengisi ulang pouch dari tas dan memberi toast sendiri bila ada yang terisi.
      if (typeof Sis.setLocation === "function") Sis.setLocation({ locationType: "TOWN" });
      switchScreen("TOWN");
      toast("Kembali ke " + townName(zone) + ".", "info");
    };
  }

  function launchExplore() {
    if (rejectedInBattle()) return;
    const floor = uiState.exploreFloor;
    const zone = Math.ceil(floor / 10);
    const mapType = uiState.exploreMapType;

    // Dungeon L5 / Labirin: pilih party dulu (Bab 9.1). Batal = tetap di kota.
    if ((mapType === "DUNGEON_L5" || mapType === "LABYRINTH") && Sis.state &&
        Sis.state.world.partyContext !== "DUNGEON") {
      pickParty({ context: "DUNGEON", mapType: mapType, floor: floor }, function (res) {
        if (res && res.ok) startExplore(floor, zone, mapType);
        else if (res && res.message) toast(res.message, "warn");
      });
      return;
    }
    startExplore(floor, zone, mapType);
  }

  function startExplore(floor, zone, mapType) {
    if (typeof Sis.setLocation === "function") {
      Sis.setLocation({ floor: floor, zone: zone, locationType: mapType });
    }
    closeModal({ keepPaused: true });

    global.Roaming.start({
      floor: floor,
      zone: zone,
      mapType: mapType,
      openScreen: true,
      onExitTown: makeExitToTown(zone)
    });
  }

  // Posisi pemain saat menekan Simpan (Bab 2.4): hanya bila sedang di peta (atau menu dibuka dari peta).
  function capturePlayerPosition() {
    const S = Sis;
    if (!S || !S.state || typeof S.setPlayerPosition !== "function") return;
    const onMap = currentScreen === "ROAMING" || (currentScreen === "MENU" && prevScreen === "ROAMING");
    if (!onMap || !global.Roaming || typeof global.Roaming.getPosition !== "function") return;
    const pos = global.Roaming.getPosition();
    if (pos) S.setPlayerPosition(pos);
  }

  // false = ditolak (sedang bertarung), pemanggil tidak melanjutkan.
  function savePlayerGame() {
    capturePlayerPosition();
    const res = Sis.save();
    if (!isBattleReject(res)) return res;
    showResult(res);
    return false;
  }

  // --- 2. Panel Quest (PE-5b: dua mode) ---
  // BOARD (dari objek Papan Quest): ambil quest papan (Sistem.getAvailableBoardQuests + startQuest) dan klaim
  // quest BOARD/BOND yang progresnya penuh (Sistem.completeQuest). VIEW (menu cepat): hanya daftar aktif.
  // Quest MAIN tidak pernah bisa diklaim dari panel (selesai lewat cerita): tombol Klaim tidak ditampilkan.
  // Quest tanpa objective di QUEST_CATALOG tidak ditampilkan. Mode Papan: hanya quest milik papan peta ini.
  function questCatalog() {
    return (global.AeternaData && global.AeternaData.QUEST_CATALOG) || {};
  }

  function questHasObjective(questId) {
    const def = questCatalog()[questId];
    return Boolean(def && def.objective && def.objective.kind);
  }

  function questTypeOf(q) {
    const def = questCatalog()[q.id];
    return String((def && def.type) || q.type || "MAIN").toUpperCase();
  }

  function isQuestBoardMode() {
    if (uiState.questMode !== "BOARD") return false;
    const S = Sis;
    return typeof S.isServiceAvailable !== "function" || Boolean(S.isServiceAvailable("quest_board"));
  }

  // Hasil Sistem yang mengubah state quest: tampilkan message lewat toast (Sistem memberi toast sendiri saat sukses).
  function afterQuestAction(res, failText) {
    if (!res) toast("Sistem belum mendukung aksi ini.", "warn");
    else if (!res.ok) toast(res.message || failText, "warn");
    else if (res.ignored && res.message) toast(res.message, "info");
    updateHUD();
    renderQuestPanel();
  }

  function renderQuestPanel() {
    const st = Sis.state;
    const tab = uiState.questTab;
    const boardMode = isQuestBoardMode();
    document.querySelectorAll("#quest-tabs button").forEach((b) => {
      b.classList.toggle("on", b.dataset.tab === tab);
    });

    const listEl = $("quest-list");
    if (!listEl) return;
    listEl.innerHTML = "";
    if (!st) return;

    const catalog = questCatalog();
    const boardMapId = boardMode && typeof Sis.getBoardMapId === "function" ? Sis.getBoardMapId() : null;
    const active = ((st.quests && st.quests.active) || [])
      .filter((q) => questTypeOf(q) === tab && questHasObjective(q.id))
      .filter((q) => !boardMode || tab !== "BOARD" || (catalog[q.id] || {}).board === boardMapId);
    const doneIds = (st.quests && st.quests.completed) || [];

    const noteLi = function (text) {
      const li = document.createElement("li");
      li.className = "muted";
      li.textContent = text;
      listEl.appendChild(li);
    };

    if (uiState.questMode === "BOARD" && !boardMode) noteLi("Papan Quest belum tersedia.");
    if (!boardMode) noteLi("Hanya melihat. Ambil dan klaim quest di Papan Quest.");

    if (!active.length) {
      noteLi("Belum ada quest aktif di jalur ini.");
    } else {
      active.forEach((q) => {
        const meta = catalog[q.id] || {};
        const progress = Number(q.progress) || 0;
        const target = Number(q.target) || 1;
        const ready = progress >= target;
        const isMain = tab === "MAIN";
        const sub = ["Progres: " + progress + "/" + target];
        if (meta.desc) sub.push(meta.desc);
        if (isMain && ready) sub.push("Siap dilapor lewat cerita.");
        // Menu > Quest (hanya melihat): quest papan menyebut tempat klaimnya.
        if (!boardMode && meta.board && questTypeOf(q) === "BOARD") {
          const place = typeof Sis.getSafeMapInfo === "function" ? Sis.getSafeMapInfo(meta.board) : null;
          sub.push("Klaim di Papan Quest " + (place ? place.name : meta.board) + ".");
        }
        const btn = (boardMode && ready && !isMain) ? {
          label: "Klaim",
          onClick: function () {
            // Klaim lewat Sistem.completeQuest (hadiah dari QUEST_CATALOG, sumber QUEST).
            const res = typeof Sis.completeQuest === "function" ? Sis.completeQuest(q.id) : null;
            afterQuestAction(res, "Quest belum bisa diklaim.");
          }
        } : null;
        listEl.appendChild(noShrinkButtons(listRow(q.title || meta.title || q.id, sub, [btn])));
      });
    }

    // Quest papan yang bisa diambil (hanya mode Papan, tab Papan).
    if (boardMode && tab === "BOARD" && typeof Sis.getAvailableBoardQuests === "function") {
      const activeIds = ((st.quests && st.quests.active) || []).map((q) => q.id);
      const avail = (Sis.getAvailableBoardQuests() || []).filter((q) =>
        q && questHasObjective(q.id) && activeIds.indexOf(q.id) === -1 && doneIds.indexOf(q.id) === -1);
      const head = document.createElement("li");
      head.className = "muted";
      head.textContent = "Tersedia di papan";
      listEl.appendChild(head);
      // Papan kota: masih ada quest yang menunggu lantai lebih tinggi.
      const highest = Number(st.world && st.world.highestFloor) || 1;
      const locked = String(boardMapId).indexOf("town_") === 0 && Object.values(catalog).some((q) =>
        q.type === "BOARD" && q.board === boardMapId && (Number(q.minFloor) || 1) > highest &&
        activeIds.indexOf(q.id) === -1 && doneIds.indexOf(q.id) === -1);
      if (!avail.length && !locked) noteLi("Tidak ada quest baru di papan.");
      avail.forEach((q) => {
        const sub = ["Target: " + (Number(q.target) || 1)];
        if (q.desc) sub.push(q.desc);
        listEl.appendChild(noShrinkButtons(listRow(q.title || q.id, sub, [{
          label: "Ambil",
          onClick: function () {
            const res = typeof Sis.startQuest === "function" ? Sis.startQuest(q.id) : null;
            afterQuestAction(res, "Quest tidak bisa diambil.");
          }
        }])));
      });
      if (locked) noteLi("Quest baru muncul saat kamu naik lebih tinggi.");
    }

    if (doneIds.length) noteLi("Selesai total: " + doneIds.length + " quest");
  }

  // --- 2b. PE-5b: Menu cepat (tombol menu HUD di layar ROAMING) ---
  function quickMenuButton(parent, label, onClick, cls) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn" + (cls ? " " + cls : "");
    b.textContent = label;
    b.addEventListener("click", function () {
      playClick();
      onClick();
    });
    parent.appendChild(b);
    return b;
  }

  // RU-1: Menu. Ringkasan Sora, enam ikon, dan ringkasan companion.
  function renderQuickMenuPanel() {
    const panel = $("panel-quickmenu");
    if (!panel) return;
    panel.innerHTML = "";
    const st = Sis.state;
    if (st && st.roster) {
      const sora = st.roster.sora;
      const me = make("div", "me");
      me.appendChild(faceEl(sora));
      const info = make("div", "me-info");
      const name = make("div", "me-name", sora.name);
      name.appendChild(make("small", "", "Lv " + sora.lv));
      info.appendChild(name);
      vitalBars(sora).forEach((b) => info.appendChild(b));
      const meta = make("div", "me-meta");
      const coins = make("span");
      coins.appendChild(iconEl("ui_koin", "Koin"));
      coins.appendChild(make("b", "", String(st.world.coins || 0)));
      meta.appendChild(coins);
      meta.appendChild(make("span", "", formatDateFromDay(st.world.day || 1)));
      info.appendChild(meta);
      me.appendChild(info);
      panel.appendChild(me);

      const goal = mainQuestGoal();
      if (goal) {
        const g = make("div", "goal");
        g.appendChild(make("small", "", "Tujuan"));
        g.appendChild(document.createTextNode(goal.text));
        panel.appendChild(g);
      }
    } else {
      addNote(panel, NO_RUN_TEXT);
    }

    const tiles = make("div", "tiles");
    panel.appendChild(tiles);
    const tile = function (icon, label, onClick, badge, name) {
      const b = quickMenuButton(tiles, "", onClick);
      b.className = "tile";
      if (name) b.dataset.tile = name;
      b.appendChild(iconEl(icon, label));
      b.appendChild(make("span", "", label));
      if (badge) b.appendChild(make("span", "badge", String(badge)));
      return b;
    };
    watchBag();
    const points = getRecruitedChars().reduce((n, c) => n + unspentPoints(c), 0);
    tile("ui_karakter", "Karakter", function () { openPanel("character"); }, points, "character");
    tile("ui_tas", "Tas", function () { openPanel("gear"); }, bagWatch.isNew ? "!" : "", "gear");
    tile("ui_quest", "Quest", function () { openPanel("quest", "VIEW"); });
    tile("ui_codex", "Codex", function () { openPanel("codex"); });
    tile("ui_simpan", "Simpan", function () {
      if (!Sis.state) { toast(NO_RUN_TEXT, "warn"); return; }
      if (savePlayerGame() === false) return;
      toast("Permainan tersimpan.", "success");
    });
    tile("ui_atur", "Pengaturan", function () { openPanel("settings"); });

    const mates = getRecruitedChars().filter((c) => c.id !== "sora");
    if (!mates.length) return;
    addHeading(panel, "Companion");
    const wrap = make("div", "mates");
    panel.appendChild(wrap);
    mates.forEach((c) => {
      const b = quickMenuButton(wrap, "", function () {
        selectCharacter(c.id);
        openPanel("character");
      });
      b.className = "mate" + (c.alive === false ? " out" : "");
      b.appendChild(faceEl(c));
      const box = make("span");
      box.appendChild(make("b", "", c.name));
      box.appendChild(make("span", "muted", "Lv " + c.lv + charStatusText(c)));
      box.appendChild(barEl("hp", c.hp, sisCall("getDerivedStats", c.id).maxHp));
      b.appendChild(box);
    });
  }

  // --- TU-9: Codex. Hanya membaca state dan AeternaData; tidak menulis apa pun ke state. ---
  function codexRow(list, art, name, lines, desc) {
    const li = make("li");
    if (art) li.appendChild(art);
    const box = make("div");
    box.appendChild(make("b", "", name));
    lines.forEach((t) => {
      const small = make("small", "", typeof t === "string" ? t : "");
      if (typeof t !== "string") small.appendChild(t);
      box.appendChild(small);
    });
    if (desc) box.appendChild(make("p", "", desc));
    li.appendChild(box);
    list.appendChild(li);
  }

  // Baris 1 bingkai 1 lembar tempur. Lembarnya tidak ada = tanpa gambar.
  function codexArt(key) {
    const sheet = (global.AeternaData.BATTLE_SHEETS || {})[key];
    const file = sheet && sheet.battle ? sheet.battle.file : key + ".png";
    return artEl("codex-art", "assets/sprites/" + file, function (box) { box.hidden = true; });
  }

  // Gear bernama dimiliki: ada di tas gear atau terpasang pada siapa pun.
  function ownsGear(st, baseId) {
    const worn = Object.values(st.roster || {}).flatMap((c) => Object.values((c && c.equip) || {}));
    return ((st.inventory && st.inventory.gearBag) || []).concat(worn)
      .some((g) => g && (g === baseId || g.baseId === baseId));
  }

  function renderCodexMonsters(body, st) {
    const D = global.AeternaData;
    const highest = Number(st.world.highestFloor) || 1;
    const cleared = st.world.clearedDungeons || [];
    const list = newList(body);
    D.CODEX.monsters.forEach((m) => {
      if (m.cleared ? cleared.indexOf(m.id) === -1 : highest < m.floor) {
        codexRow(list, null, "???", []);
        return;
      }
      const def = D.MONSTER_SPECIES[m.id] || D.EXTRA_BOSSES[m.id] || D.LABYRINTH_BOSSES[m.id];
      codexRow(list, codexArt(def.sprite || def.id), def.name, [dmgTypesEl("Lemah: ", def.weak), dmgTypesEl("Tahan: ", def.resist)], def.desc);
    });
  }

  function renderCodexItems(body) {
    const D = global.AeternaData;
    addHeading(body, "Item pakai");
    const items = newList(body);
    Object.values(D.CONSUMABLES).forEach((c) => codexRow(items, iconEl(c.id, c.name), c.name, [], c.desc));
    addHeading(body, "Material");
    const mats = newList(body);
    Object.keys(D.CODEX.materials).forEach((id) => {
      const name = D.helpers.getMaterialName(id);
      codexRow(mats, iconEl(id, name), name, [], D.CODEX.materials[id]);
    });
  }

  function renderCodexGear(body, st) {
    const D = global.AeternaData;
    addHeading(body, "Jenis");
    const types = newList(body);
    Object.keys(D.CODEX.gearTypes).forEach((id) =>
      codexRow(types, iconEl(id, gearTypeName(id)), gearTypeName(id), [], D.CODEX.gearTypes[id]));
    // Gear bernama yang belum dimiliki tidak disebut sama sekali.
    const owned = Object.values(D.NAMED_GEAR).filter((g) => ownsGear(st, g.baseId));
    if (owned.length) {
      addHeading(body, "Gear khusus");
      const named = newList(body);
      owned.forEach((g) => codexRow(named, iconEl(g.subtype, g.name), g.name, [], g.desc));
    }
    addHeading(body, "Efek Unik");
    const fx = newList(body);
    Object.values(D.UNIQUE_EFFECTS).forEach((group) =>
      group.forEach((e) => codexRow(fx, null, e.label, [], D.CODEX.effects[e.id])));
  }

  function renderCodexPanel() {
    const body = $("codex-body");
    if (!body) return;
    const st = Sis.state;
    body.textContent = "";
    $("codex-tabs").hidden = !st;
    if (!st) { addNote(body, NO_RUN_TEXT); return; }
    document.querySelectorAll("#codex-tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === uiState.codexTab));
    if (uiState.codexTab === "ITEM") renderCodexItems(body);
    else if (uiState.codexTab === "GEAR") renderCodexGear(body, st);
    else renderCodexMonsters(body, st);
  }

  // --- RU-1: komponen bersama Menu, Karakter, Tas ---
  const NO_RUN_TEXT = "Mulai atau lanjutkan permainan dulu.";

  function make(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }

  // Ikon assets/icons/ui/<id>.webp (P0 5.9e). Tidak ada gambarnya = bentuk sederhana dari kode.
  // ICON_NONE: ID yang gambarnya memang belum dibuat, jadi tidak diminta ke jaringan. Hapus polanya saat gambarnya masuk.
  // Dua evolusi stance berbagi satu gambar.
  const ICON_NONE = /^(ui_tempest|off_sword|sora_dw_\w+|[a-z]+_u_\w+)$/;
  const ICON_SHARED = { sora_stance_2: "sora_stance_evo", sora_stance_3: "sora_stance_evo" };
  const missingArt = {};

  function artEl(cls, src, onMissing) {
    const box = make("span", cls);
    box.setAttribute("aria-hidden", "true");
    if (!src || missingArt[src]) { onMissing(box); return box; }
    const img = document.createElement("img");
    img.alt = "";
    img.draggable = false;
    img.onerror = function () { missingArt[src] = true; box.textContent = ""; onMissing(box); };
    img.src = src;
    box.appendChild(img);
    return box;
  }

  function iconEl(id, label) {
    const name = ICON_SHARED[id] || String(id || "");
    const src = name && !ICON_NONE.test(name) ? "assets/icons/ui/" + name + ".webp" : "";
    return artEl("ico", src, function (box) {
      box.classList.add("plain");
      box.appendChild(make("b", "", String(label || "?").charAt(0).toUpperCase()));
    });
  }

  // Penanda jenis damage (sabit = Tebas, panah = Tusuk, palu = Tumpul): gambar dari AeternaData.DMG_TYPES,
  // sama dengan yang digambar tempur di kanvas. null bila jenisnya tidak dikenal.
  function markEl(type) {
    const def = ((global.AeternaData && global.AeternaData.DMG_TYPES) || {})[type];
    if (!def) return null;
    const ns = "http://www.w3.org/2000/svg";
    const box = make("i", "mark");
    box.dataset.type = type;
    box.setAttribute("aria-hidden", "true");
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", def.mark);
    svg.appendChild(path);
    box.appendChild(svg);
    return box;
  }

  function dmgTypesEl(label, types) {
    const T = (global.AeternaData && global.AeternaData.DMG_TYPES) || {};
    const box = make("span", "", label + (types && types.length ? "" : "-"));
    (types || []).forEach((t, i) => {
      if (i) box.appendChild(document.createTextNode(", "));
      const mark = markEl(t);
      if (mark) box.appendChild(mark);
      box.appendChild(document.createTextNode(T[t] ? T[t].name : t));
    });
    return box;
  }

  // Baris angka skill dari Sistem.getSkillInfo: "Damage 135% · Tebas lemah · Break −2".
  function factsInto(box, facts) {
    facts.forEach((f, i) => {
      if (i) box.appendChild(document.createTextNode(" · "));
      const el = make("span", f.tone ? "t-" + f.tone : "");
      const mark = f.dmgType ? markEl(f.dmgType) : null;
      if (mark) el.appendChild(mark);
      el.appendChild(document.createTextNode(f.text));
      box.appendChild(el);
    });
    return box;
  }

  // Potret kecil: kotak bujur sangkar yang dibingkai pada wajah menurut PORTRAIT_FRAMES (puncak rambut dekat
  // tepi atas, wajah di tengah, dagu dan leher terlihat). Tokoh tanpa ukuran memakai bingkai umum.
  const PORTRAIT_PX = 512;
  const FACE_DEFAULT = { top: 54, x: 255, y: 163 };
  function faceEl(ch) {
    const box = artEl("face", "assets/portraits/" + ch.id + "_normal.webp", function (el) {
      el.textContent = String(ch.name || ch.id).charAt(0);
    });
    const img = box.querySelector("img");
    if (img) {
      const f = ((global.AeternaData && global.AeternaData.PORTRAIT_FRAMES) || {})[ch.id] || FACE_DEFAULT;
      const side = (f.y - f.top) * 2 * 1.3; // sisi potongan: tinggi kepala + leher
      const pct = (v) => (v / side) * 100 + "%";
      img.decoding = "sync";
      img.style.width = pct(PORTRAIT_PX);
      img.style.left = pct(side / 2 - f.x);
      img.style.top = pct(side * 0.05 - f.top);
    }
    return box;
  }

  // Bilah kecil (tanpa label) atau bilah bertulisan "HP 90/120".
  function barEl(kind, cur, max, label, text) {
    const b = make("div", "bar " + kind + (label ? " tall" : ""));
    const fill = make("i");
    fill.style.width = (max > 0 ? Math.round(Math.max(0, Math.min(1, cur / max)) * 100) : 100) + "%";
    b.appendChild(fill);
    if (label) {
      const t = make("span");
      t.appendChild(make("b", "", label));
      t.appendChild(make("b", "", text || cur + "/" + max));
      b.appendChild(t);
    }
    return b;
  }

  // HP, FP, EXP. Batas dari Sistem.getDerivedStats dan expToNextLevel (0 = level tertinggi).
  function vitalBars(ch) {
    const d = sisCall("getDerivedStats", ch.id) || {};
    const need = Number(sisCall("expToNextLevel", ch.lv)) || 0;
    return [
      barEl("hp", ch.hp, d.maxHp, "HP"),
      barEl("fp", ch.fp, d.maxFp, "FP"),
      barEl("exp", ch.exp, need, "EXP", need ? "" : "Maksimal")
    ];
  }

  function unspentPoints(ch) {
    return ch.alive === false ? 0 : (Number(ch.statPoints) || 0) + (Number(ch.sp) || 0);
  }

  // KO = HP 0, pulih di penginapan.
  function charStatusText(ch) {
    if ((Number(ch.hp) || 0) <= 0) return " · KO";
    return ((Sis.state.world.activeParty) || []).indexOf(ch.id) !== -1 ? " · Ikut" : "";
  }

  // Tulisan kelangkaan ("Rare"); warnanya dari kelas g-<GRADE>.
  function gradeText(grade) {
    const g = String(grade || "COMMON");
    return g.charAt(0).toUpperCase() + g.slice(1).toLowerCase();
  }

  function gradeClass(gear) {
    return "g-" + String((gear && gear.grade) || "COMMON").toUpperCase();
  }

  function gearTitle(g) {
    return g.name + (g.reinforce ? " +" + g.reinforce : "");
  }

  // "ATK +12 · CRIT +3%" dari Sistem.getGearStats, dan nama efek gear (UNIQUE_EFFECTS).
  function gearStatText(gear) {
    const gs = sisCall("getGearStats", gear);
    if (!gs) return "";
    return [["atk", "ATK", ""], ["def", "DEF", ""], ["hp", "HP", ""], ["spd", "SPD", ""], ["crit", "CRIT", "%"], ["res", "RES", "%"]]
      .filter((k) => gs[k[0]])
      .map((k) => k[1] + " " + (gs[k[0]] > 0 ? "+" : "") + gs[k[0]] + k[2]).join(" · ");
  }

  function gearEffectText(gear) {
    const gs = sisCall("getGearStats", gear);
    return ((gs && gs.uniqueEffects) || []).map((e) => e.label).join(" · ");
  }

  // Selisih dua hasil Sistem.previewEquip: "ATK 38 → 45 (+7)". Hanya angka yang berubah.
  const DIFF_KEYS = [
    ["maxHp", "HP", ""], ["maxFp", "FP", ""], ["atk", "ATK", ""], ["def", "DEF", ""], ["spd", "SPD", ""], ["crit", "CRIT", "%"],
    ["eva", "EVA", "%"], ["res", "RES", "%"], ["parryWindowBonus", "Tangkis", " ms"], ["riposteBonusPct", "Riposte", "%"],
    ["ignoreDefPct", "Abaikan DEF", "%"], ["startFpBonus", "FP awal", ""], ["lanternRadius", "Lentera", ""]
  ];

  function diffEl(before, after) {
    const box = make("div", "diffs");
    DIFF_KEYS.forEach((k) => {
      const a = Number(before[k[0]]) || 0, b = Number(after[k[0]]) || 0;
      if (a === b) return;
      const d = Math.round((b - a) * 10) / 10;
      const el = make("span", d > 0 ? "up" : "down", k[1] + " " + a + " → " + b + k[2] + " (" + (d > 0 ? "+" : "") + d + ")");
      el.dataset.stat = k[0];
      el.dataset.after = String(b);
      box.appendChild(el);
    });
    if (!box.children.length) box.appendChild(make("span", "muted", "Angka tetap"));
    return box;
  }

  // P0 5.9e: bilah kedua tidak ditampilkan sebelum DUAL_WIELDER terbuka.
  function isGearShown(g) {
    return g.subtype !== "off_sword" || Boolean(sisCall("hasFlag", "DUAL_WIELDER"));
  }

  // --- "!" barang baru di Tas: memori sesi saja (bukan save), hilang saat Tas dibuka. ---
  // Jumlah dihitung tas + pouch, jadi memindah barang tidak dianggap baru. quiet: gear berpindah karena dipasang/dilepas.
  const bagWatch = { state: null, seen: {}, isNew: false, quiet: false };

  function watchBag() {
    const st = Sis.state;
    const inv = st && st.inventory;
    if (!inv) { bagWatch.state = null; bagWatch.isNew = false; return; }
    const now = {};
    [inv.bag, inv.pouch, inv.materials].forEach((src) => Object.keys(src || {}).forEach((k) => {
      now[k] = (now[k] || 0) + (Number(src[k]) || 0);
    }));
    (inv.gearBag || []).concat(inv.unappraised || []).forEach((g) => { now["uid:" + g.uid] = 1; });
    if (bagWatch.state !== st) bagWatch.isNew = false; // permainan lain: mulai dari isi tas sekarang
    else if (!bagWatch.quiet && currentPanel !== "gear" && Object.keys(now).some((k) => now[k] > (bagWatch.seen[k] || 0))) {
      bagWatch.isNew = true;
    }
    bagWatch.state = st;
    bagWatch.seen = now;
  }

  // Panggil Sistem yang memindah gear antara tokoh dan tas tanpa menyalakan "!".
  function quietSisCall() {
    watchBag();
    bagWatch.quiet = true;
    try { return sisCall.apply(null, arguments); }
    finally { watchBag(); bagWatch.quiet = false; }
  }

  // --- 2c. PE-5b: Panel warp (kristal warp di kota/desa) ---
  // Tujuan dari Sistem.getWarpList() [{ floor, mapId, name }]. Tujuan yang sedang ditempati nonaktif.
  function renderWarpPanel() {
    const panel = $("panel-warp");
    if (!panel) return;
    panel.innerHTML = "";
    const S = Sis;
    const st = S.state;
    if (!st || typeof S.getWarpList !== "function") {
      addNote(panel, "Warp belum tersedia.");
      return;
    }
    const w = st.world;
    const here = (w.locationType === "TOWN" || w.locationType === "VILLAGE") ? Number(w.floor) : null;
    const list = S.getWarpList() || [];
    addNote(panel, "Pilih tujuan warp.");
    const ul = newList(panel);
    if (!list.length) addNote(ul, "Belum ada titik warp terbuka.", "li");
    list.forEach((dest) => {
      const isHere = here !== null && Number(dest.floor) === here;
      ul.appendChild(noShrinkButtons(listRow(dest.name, "Lantai " + dest.floor + (isHere ? " · Kamu di sini" : ""), [{
        label: isHere ? "Di sini" : "Warp",
        cls: isHere ? "ghost" : "primary",
        disabled: isHere,
        onClick: function () {
          if (rejectedInBattle()) return;
          toast("Warp ke " + dest.name + "...", "info");
          startSafeMap(dest.mapId, "from_warp");
        }
      }])));
    });
  }

  // --- 2d. PE-5b: Konfirmasi penginapan (kota & desa) ---
  // Biaya & kemampuan membayar dari Sistem.getInnQuote() (hanya membaca); Menginap = Sistem.restAtTown().
  function renderInnPanel() {
    const panel = $("panel-inn");
    if (!panel) return;
    panel.innerHTML = "";
    const S = Sis;
    const quote = typeof S.getInnQuote === "function" ? S.getInnQuote() : null;
    if (!quote) {
      addNote(panel, "Penginapan belum tersedia.");
      return;
    }
    const titleEl = $("sheet-title");
    if (titleEl && quote.name) titleEl.textContent = quote.name;

    const ul = newList(panel);
    ul.appendChild(listRow("Biaya", quote.cost + " Koin"));
    ul.appendChild(listRow("Koin kamu", quote.coins + " Koin"));
    addNote(panel, "HP dan FP penuh, ailment hilang, hari tidak berganti.");
    if (!quote.canAfford) addNote(panel, quote.message);

    const row = document.createElement("div");
    row.className = "row";
    panel.appendChild(row);
    quickMenuButton(row, "Batal", function () { closeModal(); }, "ghost");
    const stay = quickMenuButton(row, "Menginap", function () {
      const res = typeof S.restAtTown === "function" ? S.restAtTown() : null;
      if (!res) {
        toast("Sistem belum mendukung penginapan.", "warn");
        return;
      }
      toast(res.message || (res.ok ? "Beristirahat di penginapan." : "Tidak bisa menginap."), res.ok ? "success" : "warn");
      updateHUD();
      if (res.ok) closeModal();
      else renderInnPanel();
    }, "primary");
    stay.disabled = !quote.canAfford;
  }

  // --- 3. Panel Market (Beli, Jual, Nilai, Tempa, Glass Ledger) ---
  // UI hanya menampilkan & memanggil Sistem: harga, biaya, syarat, dan pesan berasal dari Sistem (PE-3b).
  const MARKET_TABS = [
    { id: "PASAR",     label: "Beli",         service: "market" },
    { id: "JUAL",      label: "Jual",         service: "market" },
    { id: "APPRAISER", label: "Nilai",        service: "market" },
    { id: "TEMPA",     label: "Tempa",        service: "forge", town: true },
    { id: "LEBUR",     label: "Lebur",        service: "market", town: true },
    { id: "LEDGER",    label: "Glass Ledger", service: "glass_ledger" }
  ];

  // Jenis senjata tidak tetap: dipilih pemain dari Sistem.getUsableWeaponTypes.
  const FORGE_SLOTS = [
    { slot: "weapon",  label: "Senjata" },
    { slot: "offhand", subtype: "shield", label: "Perisai" },
    { slot: "armor",   subtype: "armor",  label: "Zirah" },
    { slot: "acc",     subtype: "acc",    label: "Aksesori" }
  ];

  function gearTypeName(subtype) {
    const sub = global.AeternaData && global.AeternaData.GEAR_SUBTYPES[subtype];
    return sub ? sub.name : subtype;
  }

  function sisCall(fnName) {
    const S = Sis;
    if (!S || typeof S[fnName] !== "function") return null;
    return S[fnName].apply(S, Array.prototype.slice.call(arguments, 1));
  }

  function isServiceOn(serviceId) {
    return Boolean(sisCall("isServiceAvailable", serviceId));
  }

  function materialLabel(key) {
    const H = global.AeternaData && global.AeternaData.helpers;
    return H && H.getMaterialName ? H.getMaterialName(key) : String(key);
  }

  // { U, E, L } dari hasil Sistem → "3 Bijih Besi Padang + 2 Pecahan Batu Lonceng".
  function materialsText(mats, zone) {
    const parts = [];
    ["U", "E", "L"].forEach((t) => {
      const n = Number(mats && mats[t]) || 0;
      if (n > 0) parts.push(n + " " + materialLabel("mat_z" + zone + "_" + t.toLowerCase()));
    });
    return parts.length ? parts.join(" + ") : "tanpa material";
  }

  function consumableName(id) {
    const C = global.AeternaData && global.AeternaData.CONSUMABLES;
    return (C && C[id] && C[id].name) || id;
  }

  // Baris daftar: judul, keterangan, tombol [{ label, cls, disabled, onClick }], dan ikon opsional.
  function listRow(title, sub, buttons, icon) {
    const li = document.createElement("li");
    const info = document.createElement("div");
    const b = document.createElement("b");
    b.textContent = title;
    info.appendChild(b);
    (Array.isArray(sub) ? sub : [sub]).forEach((line) => {
      if (!line) return;
      const sm = document.createElement("small");
      sm.className = "muted";
      sm.textContent = line;
      info.appendChild(sm);
    });
    if (icon) {
      const head = make("div", "row-head");
      head.appendChild(icon);
      head.appendChild(info);
      li.appendChild(head);
    } else {
      li.appendChild(info);
    }
    const btns = (buttons || []).filter(Boolean);
    if (btns.length) {
      const wrap = document.createElement("div");
      wrap.className = "row";
      btns.forEach((d) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn " + (d.cls || "primary");
        btn.textContent = d.label;
        btn.disabled = Boolean(d.disabled);
        btn.addEventListener("click", function () {
          playClick();
          d.onClick();
        });
        wrap.appendChild(btn);
      });
      li.appendChild(btns.length === 1 ? wrap.firstChild : wrap);
    }
    return li;
  }

  // Baris gear berwarna kelangkaan (P0 5.9).
  function gradedRow(li, grade) {
    li.classList.add(gradeClass({ grade: grade }));
    return li;
  }

  // PE-5b: tombol baris (Ambil/Klaim/Warp) tidak ikut menyusut di layar HP sempit.
  function noShrinkButtons(li) {
    li.querySelectorAll("button").forEach((b) => { b.style.flexShrink = "0"; });
    return li;
  }

  function addNote(parent, text, tag) {
    const p = document.createElement(tag || "p");
    p.className = "muted";
    p.textContent = text;
    parent.appendChild(p);
    return p;
  }

  function addHeading(parent, text) {
    const h = document.createElement("h3");
    h.textContent = text;
    parent.appendChild(h);
  }

  function newList(parent) {
    const ul = document.createElement("ul");
    ul.className = "list";
    parent.appendChild(ul);
    return ul;
  }

  // PE-3c: baris Pasar dengan pilihan jumlah. Semua angka (harga, total, sisa uang, jumlah maksimal) dari
  // Sistem.getPriceQuote(kind, ref, qty); UI hanya menjaga jumlah di antara 1 dan maxQty dari quote.
  // o: { title, sub, kind, ref, isBuy, maxLabel, actionLabel, emptyText, onConfirm(qty) }
  // Transaksi lain (Lebur): o.quote(qty) -> { ok, qty, maxQty, valid }, o.totalText(quote), o.goText(quote).
  function qtyRow(o) {
    const li = document.createElement("li");
    li.className = "qty-item";
    const info = document.createElement("div");
    const b = document.createElement("b");
    b.textContent = o.title;
    info.appendChild(b);
    (Array.isArray(o.sub) ? o.sub : [o.sub]).forEach((line) => {
      if (!line) return;
      const sm = document.createElement("small");
      sm.className = "muted";
      sm.textContent = line;
      info.appendChild(sm);
    });
    const totalLine = document.createElement("small");
    totalLine.className = "qty-total";
    info.appendChild(totalLine);
    if (o.icon) {
      const head = make("div", "row-head");
      head.appendChild(o.icon);
      head.appendChild(info);
      li.appendChild(head);
    } else {
      li.appendChild(info);
    }

    const ctrl = document.createElement("div");
    ctrl.className = "qty-ctrl";
    const mk = function (label, cls) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn " + cls;
      btn.textContent = label;
      ctrl.appendChild(btn);
      return btn;
    };
    const minus = mk("−", "ghost qty-step");
    minus.setAttribute("aria-label", "Kurangi jumlah");
    const val = document.createElement("output");
    val.className = "qty-val";
    ctrl.appendChild(val);
    const plus = mk("+", "ghost qty-step");
    plus.setAttribute("aria-label", "Tambah jumlah");
    const maxBtn = mk(o.maxLabel, "ghost qty-max");
    const go = mk(o.actionLabel || "", "primary qty-go");
    const ask = o.quote || function (n) { return sisCall("getPriceQuote", o.kind, o.ref, n); };
    li.appendChild(ctrl);

    let qty = 1;
    let quote = null;
    const refresh = function () {
      quote = ask(qty);
      if (!quote || !quote.ok) {
        totalLine.textContent = (quote && quote.message) || "Harga tidak tersedia.";
        [minus, plus, maxBtn, go].forEach((x) => { x.disabled = true; });
        val.textContent = "-";
        return;
      }
      const max = quote.maxQty;
      if (max >= 1 && qty > max) {
        qty = max;
        quote = ask(qty);
      }
      val.textContent = String(quote.qty);
      minus.disabled = quote.qty <= 1;
      plus.disabled = quote.qty >= max;
      maxBtn.disabled = max < 1 || quote.qty === max;
      go.disabled = max < 1 || !quote.valid;
      go.textContent = o.goText ? o.goText(quote) : o.actionLabel + " " + quote.qty + " (" + quote.total + " K)";
      if (o.totalText) {
        totalLine.textContent = o.totalText(quote);
      } else if (max < 1) {
        totalLine.textContent = o.isBuy
          ? (quote.limitedBy === "bag" ? "Tas penuh untuk barang ini." : "Koin tidak cukup (harga " + quote.price + " K).")
          : (o.emptyText || "Tidak ada yang bisa dijual.");
      } else {
        totalLine.textContent = "Satuan " + quote.price + " K · Total " + (o.isBuy ? "-" : "+") + quote.total +
          " K · Sisa uang " + quote.coinsAfter + " K";
      }
    };
    minus.addEventListener("click", function () { playClick(); if (qty > 1) { qty -= 1; refresh(); } });
    plus.addEventListener("click", function () { playClick(); if (quote && qty < quote.maxQty) { qty += 1; refresh(); } });
    maxBtn.addEventListener("click", function () { playClick(); if (quote && quote.maxQty >= 1) { qty = quote.maxQty; refresh(); } });
    go.addEventListener("click", function () {
      playClick();
      if (!quote || !quote.ok || !quote.valid || quote.qty < 1) return;
      o.onConfirm(quote.qty);
    });
    refresh();
    return li;
  }

  // Tampilkan hasil Sistem: gagal → result.message; berhasil → teks sukses (opsional, Sistem bisa sudah memberi toast).
  function showResult(res, successText) {
    if (!res) {
      toast("Sistem belum mendukung aksi ini.", "warn");
      return false;
    }
    if (!res.ok) {
      toast(res.message || res.reason || "Aksi ditolak.", "warn");
      return false;
    }
    if (successText) toast(successText, "success");
    return true;
  }

  function afterMarketAction() {
    updateHUD();
    if (currentPanel === "market") renderMarketPanel();
  }

  function renderMarketTabs() {
    const wrap = $("market-tabs");
    // Tempa (D82) dan Lebur (D149) hanya di kota: tempatnya ditanyakan ke Sistem.
    const visible = MARKET_TABS.filter((t) => isServiceOn(t.service) && (!t.town || Boolean(sisCall("isForgeLocation"))));
    if (!visible.some((t) => t.id === uiState.marketTab) && visible.length) uiState.marketTab = visible[0].id;
    if (!wrap) return visible;
    wrap.innerHTML = "";
    MARKET_TABS.forEach((t) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.tab = t.id;
      b.textContent = t.label;
      b.hidden = visible.indexOf(t) === -1;
      b.classList.toggle("on", t.id === uiState.marketTab);
      wrap.appendChild(b);
    });
    return visible;
  }

  function renderMarketPanel() {
    const st = Sis.state;
    const body = $("market-body");
    if (!body) return;
    const visible = renderMarketTabs();
    body.innerHTML = "";
    if (!st || typeof Sis.getShopCatalog !== "function") {
      addNote(body, "Pasar membutuhkan sistem permainan (js/sistem.js).");
      return;
    }
    if (!visible.length) {
      addNote(body, "Belum ada layanan yang buka di sini.");
      return;
    }

    const tab = uiState.marketTab;
    if (uiState.marketGot && uiState.marketGot.tab === tab) renderMarketGot(body, uiState.marketGot);
    else uiState.marketGot = null;
    addNote(body, "Koin tersedia: " + (st.world.coins || 0));
    if (tab === "PASAR") renderMarketBuy(body, st);
    else if (tab === "JUAL") renderMarketSell(body, st);
    else if (tab === "APPRAISER") renderMarketAppraise(body, st);
    else if (tab === "TEMPA") renderMarketForge(body, st);
    else if (tab === "LEBUR") renderMarketMelt(body, st);
    else if (tab === "LEDGER") renderMarketLedger(body, st);
  }

  // Hasil penilaian atau tempa terakhir (pengganti toast): nama, angka, dan efeknya. Tampil di atas daftar sampai tab diganti.
  function renderMarketGot(body, got) {
    const box = make("div", "market-got option " + gradeClass(got.gear));
    box.appendChild(iconEl(got.gear.subtype, got.gear.name));
    const info = make("div");
    info.appendChild(make("small", "", got.title));
    gearInfoInto(info, got.gear);
    if (!gearEffectText(got.gear)) info.appendChild(make("small", "fx", "Tanpa efek"));
    box.appendChild(info);
    body.appendChild(box);
  }

  function showMarketGot(title, res) {
    if (showResult(res, null)) {
      uiState.marketGot = { tab: uiState.marketTab, title: title, gear: res.item };
      $("sheet-body").scrollTop = 0;
    }
    afterMarketAction();
  }

  // "3 Cakar + 2 Taring" dari [{ id, qty }].
  function itemsText(list) {
    return list.map((m) => m.qty + " " + materialLabel(m.id)).join(" + ");
  }

  // Lebur (D149, D150): hasil dan biaya dari Sistem.getMeltQuote. Gear selalu ditanya dulu.
  function renderMarketMelt(body, st) {
    const zones = Object.keys(st.inventory.materials || {}).filter((k) => /^mat_z\d+_u$/.test(k) && st.inventory.materials[k] > 0)
      .map((k) => Number(k.slice(5, -2))).sort((a, b) => a - b);
    addHeading(body, "Material");
    const ulM = newList(body);
    // Tanpa material sama sekali: baris zona sekarang tetap menunjukkan aturannya.
    (zones.length ? zones : [st.world.zone || 1]).forEach((zone) => {
      const one = sisCall("getMeltQuote", { zone: zone });
      if (!one || !one.takes) return;
      const matId = one.takes[0].id;
      const matName = materialLabel(matId);
      ulM.appendChild(qtyRow({
        icon: iconEl(matId, matName),
        title: matName,
        sub: "Punya " + one.takes[0].have,
        maxLabel: "Maks",
        quote: function (n) {
          const q = sisCall("getMeltQuote", { zone: zone, times: n });
          return { ok: true, qty: q.times, maxQty: q.maxTimes, valid: q.ok, melt: q };
        },
        totalText: function (q) {
          const line = itemsText(q.melt.takes) + " → " + itemsText(q.melt.gives) + " · biaya " + q.melt.coins + " K";
          return q.maxQty < 1 ? line + ". " + q.melt.message : line;
        },
        goText: function (q) { return "Lebur " + q.qty + "x (" + q.melt.coins + " K)"; },
        onConfirm: function (n) {
          showResult(Sis.meltMaterial(zone, n), null);
          afterMarketAction();
        }
      }));
    });

    addHeading(body, "Gear di tas");
    const ulG = newList(body);
    (st.inventory.gearBag || []).filter(isGearShown).forEach((g) => {
      const q = sisCall("getMeltQuote", { uid: g.uid });
      if (!q || !q.ok) return; // gear bernama dan grade yang tidak bisa dilebur tidak ditawarkan
      const gain = itemsText(q.gives) + (q.coins ? " · biaya " + q.coins + " K" : "");
      ulG.appendChild(gradedRow(listRow(gearTitle(g), [gradeText(g.grade) + " · " + gearStatText(g), gearEffectText(g), "→ " + gain], [{
        label: "Lebur",
        onClick: function () {
          askInPanel("Lebur " + gearTitle(g) + " (" + gradeText(g.grade) + ") menjadi " + gain + "? Gear ini hilang selamanya.", "Lebur",
            function () { showResult(Sis.meltGear(g.uid), null); },
            function () { openPanel("market", "LEBUR"); });
        }
      }], iconEl(g.subtype, g.name)), g.grade));
    });
    if (!ulG.children.length) addNote(ulG, "Tidak ada gear di tas yang bisa dilebur.", "li");
  }

  // B1. Beli: daftar dari Sistem.getShopCatalog, harga/total/maks dari Sistem.getPriceQuote; barang masuk tas lalu pouch diisi Sistem.
  function renderMarketBuy(body, st) {
    const cat = Sis.getShopCatalog();
    const bag = sisCall("getBagStatus");
    const pouch = st.inventory.pouch || {};

    addHeading(body, "Konsumabel");
    const ul = newList(body);
    cat.consumables.forEach((item) => {
      const inBag = bag && bag.consumables[item.id];
      const sub = [
        item.desc,
        "Tas " + (inBag ? inBag.qty + "/" + inBag.limit : "-") + " · Pouch " + (pouch[item.id] || 0)
      ];
      ul.appendChild(qtyRow({
        icon: iconEl(item.id, item.name),
        title: item.name,
        sub,
        kind: "BUY_CONSUMABLE",
        ref: item.id,
        isBuy: true,
        maxLabel: "Maks",
        actionLabel: "Beli",
        onConfirm: function (qty) {
          const res = Sis.buyConsumable(item.id, qty);
          showResult(res, res && res.ok ? "Membeli " + qty + " " + item.name + " (-" + res.spent + " K)." : null);
          afterMarketAction();
        }
      }));
    });

    addHeading(body, "Gear" + (cat.shopMaxGrade ? " (sampai " + cat.shopMaxGrade + ")" : ""));
    if (bag) addNote(body, "Slot gear tas: " + bag.gear.used + "/" + bag.gear.limit);
    const ulG = newList(body);
    if (!cat.gearOffers.length) addNote(ulG, "Tidak ada gear yang dijual di zona ini.", "li");
    cat.gearOffers.forEach((g) => {
      const q = sisCall("getPriceQuote", "BUY_GEAR", { slot: g.slot, subtype: g.subtype, grade: g.grade });
      ulG.appendChild(gradedRow(listRow(g.previewName, g.grade + " · " + (g.slot === "weapon" ? gearTypeName(g.subtype) : g.slot), [{
        label: (q && q.ok ? q.price : g.price) + " K",
        onClick: function () {
          const res = Sis.buyShopGear(g.slot, g.subtype, g.grade);
          showResult(res, res && res.ok ? "Membeli " + res.item.name + " (-" + res.spent + " K)." : null);
          afterMarketAction();
        }
      }], iconEl(g.subtype, g.previewName)), g.grade));
    });
  }

  // B2. Jual: harga, total & jumlah maksimal dari Sistem.getPriceQuote; konsumabel diambil Sistem dari tas lebih dulu, lalu pouch.
  function renderMarketSell(body, st) {
    const inv = st.inventory;
    const quote = function (kind, ref) {
      const q = sisCall("getPriceQuote", kind, ref);
      return q && q.ok ? q.price : null;
    };

    addHeading(body, "Konsumabel");
    const ulC = newList(body);
    const ids = Object.keys(Object.assign({}, inv.bag || {}, inv.pouch || {}))
      .filter((id) => ((inv.bag[id] || 0) + (inv.pouch[id] || 0)) > 0);
    if (!ids.length) addNote(ulC, "Tidak ada konsumabel.", "li");
    ids.forEach((id) => {
      const name = consumableName(id);
      ulC.appendChild(qtyRow({
        icon: iconEl(id, name),
        title: name,
        sub: "Tas " + (inv.bag[id] || 0) + " · Pouch " + (inv.pouch[id] || 0),
        kind: "SELL_CONSUMABLE",
        ref: id,
        isBuy: false,
        maxLabel: "Semua",
        actionLabel: "Jual",
        onConfirm: function (qty) {
          const res = Sis.sellConsumable(id, qty);
          showResult(res, res && res.ok ? "Terjual " + qty + " " + consumableName(id) + " (+" + res.earned + " K)." : null);
          afterMarketAction();
        }
      }));
    });

    addHeading(body, "Gear cadangan");
    const ulG = newList(body);
    const gearBag = inv.gearBag || [];
    if (!gearBag.length) addNote(ulG, "Tidak ada gear cadangan di tas.", "li");
    gearBag.forEach((g) => {
      const price = quote("SELL_GEAR", g.uid);
      ulG.appendChild(gradedRow(listRow(g.name + (g.reinforce ? " +" + g.reinforce : ""), (g.grade || "-") + " · " + g.slot, [{
        label: "Jual" + (price !== null ? " (" + price + " K)" : ""),
        onClick: function () {
          askInPanel("Jual " + g.name + "?", "Jual", function () {
            const res = Sis.sellGear(g.uid);
            showResult(res, res && res.ok ? "Terjual " + g.name + " (+" + res.earned + " K)." : null);
          }, function () { openPanel("market", "JUAL"); });
        }
      }], iconEl(g.subtype, g.name)), g.grade));
    });
    (inv.unappraised || []).forEach((u) => {
      ulG.appendChild(listRow(u.name, "Belum dinilai: nilai dulu di tab Nilai sebelum dijual.", [], iconEl("", "?")));
    });

    addHeading(body, "Material");
    const ulM = newList(body);
    const mats = Object.keys(inv.materials || {}).filter((k) => (inv.materials[k] || 0) > 0);
    if (!mats.length) addNote(ulM, "Kantong material kosong.", "li");
    mats.forEach((k) => {
      const name = materialLabel(k);
      ulM.appendChild(qtyRow({
        icon: iconEl(k, name),
        title: name,
        sub: "Punya " + inv.materials[k],
        kind: "SELL_MATERIAL",
        ref: k,
        isBuy: false,
        maxLabel: "Semua",
        actionLabel: "Jual",
        onConfirm: function (qty) {
          const res = Sis.sellMaterial(k, qty);
          showResult(res, res && res.ok ? "Terjual " + qty + " " + materialLabel(k) + " (+" + res.earned + " K)." : null);
          afterMarketAction();
        }
      }));
    });
  }

  // B3. Nilai: layanan & biaya dari Sistem.getPriceQuote("APPRAISE"); relik grade tinggi butuh layanan
  // "appraiser" (Jinpei), tampil hanya bila Sistem.isServiceAvailable("appraiser").
  function renderMarketAppraise(body, st) {
    const svc = global.AeternaData && global.AeternaData.TOWN_SERVICES && global.AeternaData.TOWN_SERVICES.market;
    if (svc && svc.appraiseMaxGrade) addNote(body, "Pasar menilai sampai grade " + gradeText(svc.appraiseMaxGrade) + ".");
    const list = st.inventory.unappraised || [];
    const ul = newList(body);
    if (!list.length) {
      addNote(ul, "Belum ada relik. Musuh elite dan mini bos bisa menjatuhkannya.", "li");
      return;
    }
    list.forEach((u) => {
      const q = sisCall("getPriceQuote", "APPRAISE", u.uid);
      // Kemungkinan hasil dari Sistem.getAppraisalOdds (peluang yang sama dengan appraiseItem).
      const odds = sisCall("getAppraisalOdds", u.uid);
      const sub = ["Zona " + (u.zone || 1) + (q && q.ok ? " · biaya " + q.price + " K" : "")];
      if (odds && odds.ok) {
        odds.grades.forEach((g) => sub.push(g.pct + "% " + gradeText(g.id) + ": " + (g.effects ? g.effects + " efek acak" : "tanpa efek")));
        sub.push("Jadi " + odds.slots.map((x) => (FORGE_SLOTS.find((f) => f.slot === x) || {}).label.toLowerCase()).join(", ").replace(/, ([^,]*)$/, ", atau $1") + " (peluang sama).");
      }
      let btn;
      if (!q || !q.ok) {
        btn = { label: "Nilai", disabled: true, onClick: function () {} };
      } else if (q.service === "appraiser" && !q.available) {
        btn = { label: "Butuh Jinpei", cls: "ghost", disabled: true, onClick: function () {} };
      } else {
        btn = {
          label: (q.service === "appraiser" ? "Jinpei: " : "") + "Nilai (" + q.price + " K)",
          onClick: function () {
            showMarketGot("Hasil penilaian", Sis.appraiseItem(u.uid));
          }
        };
      }
      ul.appendChild(listRow(u.name, sub, [btn], iconEl("", "?")));
    });
  }

  // B4. Tempa: syarat & biaya dari Sistem.canForgeGear; Reinforce dari Sistem.getReinforceCost.
  function renderMarketForge(body, st) {
    const D = global.AeternaData;
    const zone = st.world.zone || 1;
    if (!FORGE_SLOTS.some((f) => f.slot === uiState.forgeSlot)) uiState.forgeSlot = "weapon";
    const fslot = FORGE_SLOTS.find((f) => f.slot === uiState.forgeSlot);

    addHeading(body, "Tempa gear baru");
    const addChips = function (list) {
      const chips = document.createElement("div");
      chips.className = "chips";
      list.forEach((o) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "chip" + (o.on ? " on" : "");
        b.textContent = o.label;
        b.addEventListener("click", function () {
          playClick();
          o.pick();
          renderMarketPanel();
        });
        chips.appendChild(b);
      });
      body.appendChild(chips);
      return chips;
    };
    addChips(FORGE_SLOTS.map((f) => ({
      label: f.label,
      on: f.slot === fslot.slot,
      pick: function () { uiState.forgeSlot = f.slot; }
    })));

    let subtype = fslot.subtype;
    if (fslot.slot === "weapon") {
      const types = sisCall("getUsableWeaponTypes") || ["sword"];
      if (!types.includes(uiState.forgeWeaponType)) uiState.forgeWeaponType = types[0];
      subtype = uiState.forgeWeaponType;
      if (types.length > 1) {
        addNote(body, "Jenis senjata");
        addChips(types.map((t) => ({
          label: gearTypeName(t),
          on: t === subtype,
          pick: function () { uiState.forgeWeaponType = t; }
        }))).id = "forge-weapon-types";
      }
    }
    const forgeLabel = fslot.slot === "weapon" ? gearTypeName(subtype) : fslot.label;

    const ulF = newList(body);
    const grades = (D && D.GEAR_GRADE_ORDER) || [];
    const forgeable = grades.filter((g) => D.GEAR_GRADES[g] && D.GEAR_GRADES[g].forgeFeeMult);
    // Daftar pendek: grade milik zona ini saja (GEAR_GRADES.minZone); boleh tidaknya tetap dari Sistem.
    const listed = forgeable.filter((g) => D.GEAR_GRADES[g].minZone <= zone);
    listed.forEach((grade) => {
      const chk = sisCall("canForgeGear", grade, zone, true) || { ok: false, reason: "Sistem belum mendukung Tempa." };
      // Bahan yang benar-benar dipakai (uses): material L boleh dari zona di bawahnya.
      const sub = chk.ok ? "Biaya " + chk.fee + " K · " + itemsText(chk.uses) : chk.reason;
      const li = gradedRow(listRow(gradeText(grade) + " · " + forgeLabel, sub, [{
        label: "Tempa",
        disabled: !chk.ok,
        onClick: function () {
          showMarketGot("Hasil tempa", Sis.forgeGear({ grade: grade, slot: fslot.slot, subtype: subtype }));
        }
      }], iconEl(subtype, forgeLabel)), grade);
      li.classList.add("forge-item");
      const effects = Number(D.GEAR_GRADES[grade].uniqueSlots) || 0;
      if (!effects) {
        li.appendChild(make("small", "fx", "Tanpa efek"));
      } else {
        const open = uiState.forgeFx === grade;
        const tog = quickMenuButton(li, "Mendapat " + effects + " efek acak", function () {
          uiState.forgeFx = open ? null : grade;
          renderMarketPanel();
        });
        tog.className = "fx-toggle";
        tog.setAttribute("aria-expanded", open ? "true" : "false");
        if (open) {
          const pool = make("ul", "fx-pool");
          (sisCall("getUniquePool", fslot.slot) || []).forEach((e) => pool.appendChild(make("li", "", e.label)));
          li.appendChild(pool);
        }
      }
      ulF.appendChild(li);
    });

    if (listed.length < forgeable.length) addNote(ulF, "Grade lebih tinggi terbuka di zona berikutnya.", "li");

    addHeading(body, "Reinforce gear di tas");
    const ulR = newList(body);
    const bag = st.inventory.gearBag || [];
    if (!bag.length) addNote(ulR, "Tidak ada gear di tas untuk di-Reinforce.", "li");
    bag.forEach((g) => {
      const info = sisCall("getReinforceCost", g.uid) || { ok: false, reason: "Sistem belum mendukung Reinforce." };
      const title = g.name + (g.reinforce ? " +" + g.reinforce : "");
      const sub = [(g.grade || "-") + " · " + g.slot];
      sub.push(info.ok
        ? "+" + info.nextLv + ": " + info.coins + " K · " + materialsText(info.materials, info.zone)
          + (info.discountPct ? " (diskon " + info.discountPct + "%)" : "")
        : info.reason);
      ulR.appendChild(gradedRow(listRow(title, sub, [{
        label: info.ok ? "Perkuat +" + info.nextLv : "Tidak bisa",
        disabled: !info.ok,
        onClick: function () {
          showResult(Sis.reinforceGear(g.uid), null);
          afterMarketAction();
        }
      }], iconEl(g.subtype, g.name)), g.grade));
    });
  }

  // Glass Ledger (layanan guild): hanya dirender bila Sistem.isServiceAvailable("glass_ledger").
  function renderMarketLedger(body, st) {
    if (!isServiceOn("glass_ledger")) return;
    const z = st.world.zone || 1;
    const bossId = "boss_l" + (z * 10);
    const ul = newList(body);

    [
      { effect: "DEF_DOWN",   label: "Dossier Boss L" + (z * 10) + " (DEF Turun)" },
      { effect: "BREAK_DOWN", label: "Dossier Boss L" + (z * 10) + " (-1 Break Awal)" }
    ].forEach((d) => {
      const q = sisCall("getPriceQuote", "DOSSIER", bossId);
      const owned = st.world.activeDossier && st.world.activeDossier.bossId === bossId && st.world.activeDossier.effect === d.effect;
      ul.appendChild(listRow(d.label, q && q.ok ? "Aktif di Safe Alcove Raid L" + (z * 10) : (q && q.message), [{
        label: owned ? "Dimiliki" : (q && q.ok ? q.price + " K" : "-"),
        disabled: owned || !(q && q.ok),
        onClick: function () {
          showResult(Sis.buyBossDossier(bossId, d.effect), null);
          afterMarketAction();
        }
      }]));
    });
  }

  // --- 4. Layar Karakter (RU-1): tab Status, Gear, Skill untuk Sora dan companion ---
  // Angka, syarat, dan pesan dari Sistem (getDerivedStats, canLearnSkill, previewEquip, getSoraStyleInfo).
  const CHAR_TABS = ["STATUS", "GEAR", "SKILL"];

  function resetPendingStats() {
    uiState.pendingStats = { might: 0, agi: 0, end: 0, ins: 0, res: 0 };
  }

  function selectCharacter(charId) {
    if (uiState.charId === charId) return;
    uiState.charId = charId;
    uiState.gearSlotOpen = null;
    uiState.skillBranchId = null;
    uiState.selectedSkillId = null;
    resetPendingStats();
  }

  function renderCharacterPanel() {
    const panel = $("panel-character");
    if (!panel) return;
    const st = Sis.state;
    const hasRun = Boolean(st && st.roster);
    let empty = $("char-empty");
    if (!empty) {
      empty = addNote(panel, NO_RUN_TEXT);
      empty.id = "char-empty";
    }
    Array.from(panel.children).forEach((el) => { el.hidden = el === empty ? hasRun : !hasRun; });
    if (!hasRun) return;

    if (!st.roster[uiState.charId] || !st.roster[uiState.charId].recruited) selectCharacter("sora");
    const ch = st.roster[uiState.charId];

    const picker = $("char-picker");
    const scroll = picker.scrollLeft;
    picker.innerHTML = "";
    getRecruitedChars().forEach((c) => {
      const b = quickMenuButton(picker, "", function () {
        selectCharacter(c.id);
        renderCharacterPanel();
      });
      b.className = "pick" + (c.id === ch.id ? " on" : "") + (c.alive === false ? " out" : "");
      b.dataset.char = c.id;
      b.appendChild(faceEl(c));
      b.appendChild(make("span", "", c.name));
      const points = unspentPoints(c);
      if (points) b.appendChild(make("span", "badge", String(points)));
    });
    // Potret terpilih selalu terlihat, tanpa menggeser deretan bila memang sudah terlihat.
    picker.scrollLeft = scroll;
    const cur = picker.querySelector(".on");
    if (cur) {
      const l = cur.offsetLeft - picker.offsetLeft, r = l + cur.offsetWidth;
      if (l < picker.scrollLeft) picker.scrollLeft = l;
      else if (r > picker.scrollLeft + picker.clientWidth) picker.scrollLeft = r - picker.clientWidth;
    }

    const head = $("char-head");
    head.innerHTML = "";
    head.appendChild(make("span", "", ch.name + " · Lv " + ch.lv));
    if (ch.id !== "sora") {
      head.appendChild(make("small", "",
        (st.world.activeParty || []).indexOf(ch.id) !== -1 ? "Sedang ikut party" : "Tidak ikut: 75% Reserve EXP"));
    }

    document.querySelectorAll("#char-tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === uiState.charTab));
    panel.querySelectorAll(".char-tab").forEach((sec) => { sec.hidden = sec.dataset.charTab !== uiState.charTab; });
    if (uiState.charTab === "GEAR") renderCharGear(ch);
    else if (uiState.charTab === "SKILL") renderCharSkill(ch);
    else renderCharStatus(ch);
  }

  // --- 4a. Tab Status ---
  function renderCharStatus(ch) {
    const box = $("char-status");
    box.innerHTML = "";
    vitalBars(ch).forEach((b) => box.appendChild(b));
    const d = Sis.getDerivedStats(ch.id);
    const nums = make("div", "nums");
    [["ATK", d.atk], ["DEF", d.def], ["SPD", d.spd], ["CRIT", d.crit + "%"], ["EVA", d.eva + "%"], ["RES", d.res + "%"]].forEach((n) => {
      const el = make("div");
      el.appendChild(make("span", "", n[0]));
      el.appendChild(make("b", "", String(n[1])));
      nums.appendChild(el);
    });
    box.appendChild(nums);

    const style = ch.id === "sora" ? sisCall("getSoraStyleInfo") : null;
    if (style) {
      addHeading(box, "Kuda-kuda");
      const defs = (global.AeternaData && global.AeternaData.STANCES) || {};
      Object.keys(style.stances).forEach((id) => {
        const name = (defs[id] && defs[id].name) || id;
        const on = ch.stance === id;
        const b = quickMenuButton(box, "", function () {
          const res = sisCall("setSoraStance", id);
          showResult(res, res && res.ok ? "Kuda-kuda Sora: " + name : null);
          renderCharacterPanel();
        });
        b.className = "stance" + (on ? " on" : "");
        b.dataset.stance = id;
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.appendChild(iconEl("ui_" + id.toLowerCase(), name));
        const text = make("span", "", name);
        if (on) text.appendChild(make("em", "", "Dipakai"));
        text.appendChild(make("small", "", style.stances[id]));
        b.appendChild(text);
      });
    }

    const spent = Object.values(uiState.pendingStats).reduce((a, b) => a + b, 0);
    const left = Math.max(0, (ch.statPoints || 0) - spent);
    $("stat-left").textContent = String(left);
    const rows = $("stat-rows");
    rows.innerHTML = "";
    STAT_META.forEach((m) => {
      const base = (ch.stats && ch.stats[m.key]) || 0;
      const add = uiState.pendingStats[m.key] || 0;
      const li = document.createElement("li");
      const info = make("div");
      info.appendChild(make("b", "", m.label + " " + (base + add)));
      if (add) info.appendChild(make("b", "up", " (+" + add + ")"));
      const stat = sisCall("getStatInfo", ch.id, m.key, add) || { now: [], next: [] };
      if (stat.now.length) info.appendChild(make("small", "stat-now", stat.now.join(" · ")));
      stat.next.forEach((t) => info.appendChild(make("small", "stat-next", t)));
      li.appendChild(info);
      const ctrls = make("div", "row");
      const step = function (label, delta, disabled) {
        const b = quickMenuButton(ctrls, label, function () {
          uiState.pendingStats[m.key] += delta;
          renderCharacterPanel();
        });
        b.className = "icon-btn";
        b.disabled = disabled;
        b.setAttribute("aria-label", (delta > 0 ? "Tambah " : "Kurangi ") + m.label);
      };
      step("−", -1, add <= 0);
      step("+", 1, left <= 0);
      li.appendChild(ctrls);
      rows.appendChild(li);
    });
    $("btn-stat-reset").disabled = spent === 0;
    $("btn-stat-apply").disabled = spent === 0;
  }

  function applyPendingStats() {
    const st = Sis.state;
    if (!st) return;
    const ch = st.roster[uiState.charId];
    if (!ch) return;
    const spent = Object.values(uiState.pendingStats).reduce((a, b) => a + b, 0);
    if (spent <= 0 || spent > (ch.statPoints || 0)) return;

    // Alokasi lewat Sistem.allocateStat (validasi Stat Point, sinkron Max HP/FP, simpan).
    let failMsg = null;
    Object.keys(uiState.pendingStats).forEach((k) => {
      const n = uiState.pendingStats[k];
      if (n <= 0 || failMsg) return;
      const res = typeof Sis.allocateStat === "function" ? Sis.allocateStat(ch.id, k, n) : null;
      if (!res || !res.ok) failMsg = (res && res.message) || "Alokasi stat gagal.";
    });
    resetPendingStats();
    if (failMsg) toast(failMsg, "warn");
    else {
      toast("Alokasi stat diterapkan!", "success");
      noteLesson("STAT_SPENT");
    }
    updateHUD();
    renderCharacterPanel();
  }

  // --- 4b. Tab Gear ---
  // Tangan kiri Sora tanpa tombol khusus: gayanya mengikuti kotak Perisai (Sistem.equipGear / unequipGear).
  const EQUIP_SLOTS = [
    { key: "weapon",  label: "Senjata" },
    { key: "offhand", label: "Perisai", icon: "shield" },
    { key: "armor",   label: "Zirah",    icon: "armor" },
    { key: "acc",     label: "Aksesori", icon: "acc" }
  ];

  function equippedGear(ch, slot) {
    const val = ch.equip && ch.equip[slot];
    const starter = (global.AeternaData && global.AeternaData.STARTER_GEAR) || {};
    return typeof val === "string" ? (starter[val] || { name: val, slot: slot, subtype: slot }) : (val || null);
  }

  // Baris gear: ikon, nama berwarna kelangkaan, angka, dan efeknya.
  function gearInfoInto(box, g) {
    box.appendChild(make("b", "g-name", gearTitle(g)));
    box.appendChild(make("small", "", gradeText(g.grade) + (gearStatText(g) ? " · " + gearStatText(g) : "")));
    const fx = gearEffectText(g);
    if (fx) box.appendChild(make("small", "fx", "Efek: " + fx));
  }

  function renderCharGear(ch) {
    const root = $("char-gear");
    root.innerHTML = "";
    const tpl = (global.AeternaData && global.AeternaData.ROSTER_TEMPLATES && global.AeternaData.ROSTER_TEMPLATES[ch.id]) || {};
    const gearBag = (Sis.state.inventory.gearBag || []).filter(isGearShown);
    const dual = ch.id === "sora" && Boolean(sisCall("hasFlag", "DUAL_WIELDER"));

    EQUIP_SLOTS.forEach((sd) => {
      const worn = equippedGear(ch, sd.key);
      const label = sd.key === "offhand" && dual ? "Tangan kiri" : sd.label;
      // Tokoh tanpa perisai: alasan dari Sistem.canEquip, kotaknya redup.
      const chk = sd.key === "offhand" ? sisCall("canEquip", ch.id, { slot: "offhand", subtype: "shield" }) : null;
      const barred = Boolean(chk && !chk.ok);
      const card = make("div", "gear-slot " + (worn ? gradeClass(worn) : "empty") + (barred ? " off" : ""));
      card.dataset.slot = sd.key;
      const line = make("div", "gear-line");
      line.appendChild(iconEl(worn ? worn.subtype : (sd.icon || tpl.weaponType), label));
      const info = make("div");
      info.appendChild(make("small", "", label));
      if (worn) gearInfoInto(info, worn);
      else info.appendChild(make("b", "", barred ? chk.message : "Kosong"));
      line.appendChild(info);
      card.appendChild(line);

      if (sd.key === "offhand" && ch.id === "sora") {
        const style = sisCall("getSoraStyleInfo");
        if (style) {
          const p = make("div", "style-line");
          p.id = "left-hand-style";
          p.appendChild(make("b", "", style.leftHand.name));
          p.appendChild(document.createTextNode(": " + style.leftHand.bonus));
          card.appendChild(p);
        }
      }
      root.appendChild(card);
      if (barred) return;

      const open = uiState.gearSlotOpen === sd.key;
      const options = gearBag.filter((g) => g.slot === sd.key);
      const row = make("div", "row");
      card.appendChild(row);
      quickMenuButton(row, open ? "Tutup" : (worn ? "Ganti" : "Pasang") + " (" + options.length + ")", function () {
        uiState.gearSlotOpen = open ? null : sd.key;
        renderCharacterPanel();
      }).setAttribute("aria-expanded", open ? "true" : "false");
      if (worn) {
        quickMenuButton(row, "Lepas", function () {
          const res = quietSisCall("unequipGear", ch.id, sd.key);
          showResult(res, res && res.ok ? gearTitle(worn) + " dilepas ke tas." : null);
          updateHUD();
          renderCharacterPanel();
        }, "ghost");
      }
      if (!open) return;

      const list = make("div", "gear-pick");
      card.appendChild(list);
      if (!options.length) addNote(list, "Tidak ada di tas.");
      options.forEach((g) => {
        const pv = sisCall("previewEquip", ch.id, g.uid) || { ok: true };
        const opt = make("div", "option " + gradeClass(g) + (pv.ok ? "" : " off"));
        opt.dataset.uid = g.uid;
        opt.appendChild(iconEl(g.subtype, g.name));
        const box = make("div");
        gearInfoInto(box, g);
        if (!pv.ok) box.appendChild(make("small", "", pv.message));
        else if (pv.after) box.appendChild(diffEl(pv.before, pv.after));
        opt.appendChild(box);
        quickMenuButton(opt, "Pakai", function () { equipFor(ch.id, g); }, "primary").disabled = !pv.ok;
        list.appendChild(opt);
      });
    });
  }

  // Pasang gear lalu tampilkan hasilnya di layar Karakter tab Gear. Ditolak = panel sekarang tetap terbuka.
  function equipFor(charId, gear) {
    const ch = Sis.state.roster[charId];
    const res = quietSisCall("equipGear", charId, gear.uid);
    if (!showResult(res, res && res.ok ? gearTitle(gear) + " dipasang ke " + ch.name + "." : null)) return;
    noteLesson("GEAR_WORN");
    updateHUD();
    selectCharacter(charId);
    openPanel("character", "GEAR");
  }

  // --- 4c. Tab Skill ---
  // Sumber data hanya window.AeternaData (kunci resmi: SKILLS, SKILL_TREES, SKILL_BRANCHES).
  // Penulisan state (SP, skills) hanya lewat Sistem.learnOrUpgradeSkill (P0 Bab 3.1, 3.2, 6.1, 6.2).
  const SKILL_KIND_LABEL = { ACTIVE: "Aktif", PASSIVE: "Pasif", STANCE: "Stance", KEYSTONE: "Keystone", ULTIMATE: "Ultimate" };

  function getSkillData() {
    const D = global.AeternaData;
    if (!D || !D.SKILLS || !D.SKILL_TREES) return null;
    return { skills: D.SKILLS, trees: D.SKILL_TREES, branchMeta: D.SKILL_BRANCHES || {} };
  }

  function humanizeBranchId(id) {
    return String(id).replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/\b\w/g, (m) => m.toUpperCase());
  }

  // Cabang & urutan node mengikuti SKILL_TREES[charId]; ID yang tidak ada di SKILLS diabaikan.
  function getBranchesForChar(data, charId) {
    const tree = data.trees[charId] || {};
    return Object.keys(tree).map((brId) => {
      const meta = (data.branchMeta[charId] && data.branchMeta[charId][brId]) || {};
      const ids = Array.isArray(tree[brId]) ? tree[brId] : [];
      return {
        id: brId,
        name: meta.name || humanizeBranchId(brId),
        nodes: ids.filter((sid) => data.skills[sid])
      };
    });
  }

  // D1. Respec: biaya dari Sistem.getRespecCost, eksekusi & syarat dari Sistem.respecCharacter.
  function respecCostText() {
    const cost = sisCall("getRespecCost") || {};
    return cost.usesFreeToken ? "Gratis (token " + cost.freeCount + ")" : "Biaya " + cost.coins + " K";
  }

  function respecSelected() {
    const target = Sis.state && Sis.state.roster[uiState.charId];
    if (!target || typeof Sis.respecCharacter !== "function") return;
    askInPanel("Respec " + target.name + "? " + respecCostText() + ". Semua stat point & SP dikembalikan.", "Respec", function () {
      // Berhasil: Sistem memberi toast sendiri. Gagal: tampilkan pesannya.
      showResult(Sis.respecCharacter(target.id), null);
    }, function () { openPanel("character", "SKILL"); });
  }

  function getSkillLvOf(ch, skillId) {
    return Math.max(0, Math.floor(Number(ch && ch.skills && ch.skills[skillId]) || 0));
  }

  function addDetailLine(det, text, cls) {
    const p = document.createElement("div");
    if (cls) p.className = cls;
    p.textContent = text;
    det.appendChild(p);
  }

  function renderCharSkill(ch) {
    const tree = $("skill-tree");
    const det = $("skill-detail");
    const learnBtn = $("btn-skill-learn");
    const brWrap = $("skill-branches");
    const respec = $("btn-skill-respec");
    $("skill-sp").textContent = String(ch.sp || 0);
    respec.hidden = typeof Sis.getRespecCost !== "function" || typeof Sis.respecCharacter !== "function";
    if (!respec.hidden) respec.textContent = "Respec " + ch.name + " (" + respecCostText() + ")";
    brWrap.innerHTML = "";
    tree.innerHTML = "";
    learnBtn.disabled = true;
    learnBtn.textContent = "Pelajari";

    const data = getSkillData();
    // P0 3.1 (WAJIB): cabang yang terkunci (flag cerita atau level) tidak ditampilkan sama sekali, tanpa tab dan gembok.
    const branches = data ? getBranchesForChar(data, ch.id).filter((br) => sisCall("isSkillBranchOpen", ch.id, br.id)) : [];
    if (!branches.length) {
      det.textContent = data ? ch.name + " belum punya teknik." : "Data skill resmi (AeternaData) tidak dimuat.";
      return;
    }
    if (!branches.some((b) => b.id === uiState.skillBranchId)) uiState.skillBranchId = branches[0].id;
    const branch = branches.find((b) => b.id === uiState.skillBranchId);
    if (branch.nodes.indexOf(uiState.selectedSkillId) === -1) uiState.selectedSkillId = null;

    const checkOf = (sid) => sisCall("canLearnSkill", ch.id, sid) || { ok: false, reason: "Sistem belum mendukung belajar skill." };
    branches.forEach((br) => {
      const b = quickMenuButton(brWrap, br.name, function () {
        uiState.skillBranchId = br.id;
        renderCharacterPanel();
      });
      b.className = br === branch ? "on" : "";
      b.dataset.branch = br.id;
      if (br.nodes.some((sid) => checkOf(sid).ok)) b.dataset.can = "1";
    });

    branch.nodes.forEach((sid) => {
      const sk = data.skills[sid];
      const lv = getSkillLvOf(ch, sid);
      const chk = checkOf(sid);
      const locked = !chk.ok && (chk.code === "NODE_REQ" || chk.code === "BRANCH_LOCKED");
      const b = quickMenuButton(tree, "", function () {
        uiState.selectedSkillId = sid;
        renderCharacterPanel();
      });
      b.className = "node" + (lv > 0 ? " learned" : "") + (locked ? " locked" : "") + (uiState.selectedSkillId === sid ? " sel" : "");
      b.dataset.skill = sid;
      if (chk.ok) b.dataset.can = "1";
      b.appendChild(iconEl(sid, sk.name));
      b.appendChild(make("span", "", sk.name));
      if (locked) b.appendChild(make("small", "", chk.reason));
      const dots = make("span", "dots");
      dots.setAttribute("role", "img");
      dots.setAttribute("aria-label", "Level " + lv + " dari " + (sk.maxLv || 1));
      for (let i = 1; i <= (sk.maxLv || 1); i++) dots.appendChild(make("i", i <= lv ? "on" : ""));
      b.appendChild(dots);
    });

    const sk = uiState.selectedSkillId ? data.skills[uiState.selectedSkillId] : null;
    if (!sk) {
      det.textContent = "Pilih teknik untuk melihat rinciannya.";
      return;
    }
    const curLv = getSkillLvOf(ch, sk.id);
    const maxLv = sk.maxLv || 1;
    const check = checkOf(sk.id);
    // Alasan penolakan apa adanya dari Sistem (urutan cek: karakter, cabang, syarat node, level maks, SP).
    const blockReason = check.ok ? null : (check.reason || check.message || "Tidak bisa dipelajari.");
    const spCost = check.ok ? check.cost : (sk.spCost || 1);

    det.innerHTML = "";
    det.appendChild(make("b", "", sk.name));
    addDetailLine(det, (SKILL_KIND_LABEL[sk.kind] || sk.kind || "-") + " · Lv " + curLv + "/" + maxLv, "muted");
    const costs = ["Biaya " + spCost + " SP"];
    // Teks angka hanya dari Sistem.getSkillInfo (sama dengan kartu skill di tempur).
    const info = sisCall("getSkillInfo", sk.id, Math.max(1, curLv), { charId: ch.id });
    if (info && info.fp !== null) costs.push(info.fp + " FP" + (info.stim ? " + " + info.stim + " Stim" : ""));
    if (info && info.once) costs.push("sekali per laga");
    else if (info && info.cd > 0) costs.push("jeda " + info.cd);
    addDetailLine(det, costs.join(" · "));
    if (sk.desc) addDetailLine(det, sk.desc);
    if (info) {
      const factLine = function (label, facts, cls) {
        const p = make("div", "facts" + (cls ? " " + cls : ""));
        p.appendChild(make("b", "", label));
        factsInto(p, facts.length ? facts : [{ text: "angka tetap" }]);
        det.appendChild(p);
      };
      factLine("Lv " + info.lv + ": ", info.facts);
      if (curLv > 0 && info.next) {
        // Hanya yang berubah dibanding level sekarang.
        const now = info.facts.map((f) => f.text);
        factLine("Lv " + info.next.lv + ": ", info.next.facts.filter((f) => now.indexOf(f.text) < 0), "next");
      }
      if (info.lv5 && (curLv === 0 || info.next.lv < 5)) factLine("Lv 5: ", info.lv5, "next");
    }
    if (blockReason && check.code !== "MAX_LV") addDetailLine(det, blockReason, "down");
    learnBtn.disabled = Boolean(blockReason);
    learnBtn.textContent = curLv >= maxLv ? "Sudah maksimal"
      : (curLv === 0 ? "Pelajari" : "Tingkatkan") + " (" + spCost + " SP)";
  }

  function learnSelectedSkill() {
    const sis = Sis;
    const data = getSkillData();
    if (!sis || !sis.state || !data) return;
    if (typeof sis.learnOrUpgradeSkill !== "function") {
      toast("Sistem belum mendukung belajar skill.", "warn");
      return;
    }
    const ch = sis.state.roster[uiState.charId];
    const skillId = uiState.selectedSkillId;
    if (!ch || !skillId || !data.skills[skillId]) return;

    const res = sis.learnOrUpgradeSkill(ch.id, skillId);
    if (res && res.ok) {
      toast(data.skills[skillId].name + " kini Lv " + res.level + ".", "success");
      noteLesson("SKILL_LEARNED");
    } else {
      toast((res && (res.message || res.reason)) || "Skill tidak bisa dipelajari.", "warn");
    }
    updateHUD();
    renderCharacterPanel();
  }

  // --- 6. Tas (RU-1): pouch di atas, saringan, kotak barang, rincian di bawah ---
  // Angka & batas dari Sistem.getBagStatus / getPouchStatus; pindah barang hanya di zona aman (Sistem.isSafeZone).
  function afterBagAction() {
    updateHUD();
    if (currentPanel === "gear") renderGearPanel();
  }

  // Semua kotak di Tas: { key, kind, id, name, icon, qty, grade, data }. kind: ITEM | GEAR | MATERIAL.
  // Konsumabel yang hanya ada di pouch ikut tampil (x0) supaya bisa dipindah ke tas.
  function bagEntries(bag, inv) {
    const out = [];
    Object.keys(bag.consumables).forEach((id) => {
      const c = bag.consumables[id];
      if (c.qty > 0 || (inv.pouch[id] || 0) > 0) out.push({ key: "c:" + id, kind: "ITEM", icon: id, name: c.name, qty: c.qty, data: c });
    });
    (inv.gearBag || []).filter(isGearShown).forEach((g) => out.push({ key: "g:" + g.uid, kind: "GEAR", icon: g.subtype, name: gearTitle(g), gear: g }));
    (inv.unappraised || []).forEach((u) => out.push({ key: "u:" + u.uid, kind: "GEAR", icon: "", name: u.name, relic: u }));
    Object.keys(bag.materials).filter((k) => bag.materials[k] > 0).forEach((k) => {
      out.push({ key: "m:" + k, kind: "MATERIAL", icon: k, name: materialLabel(k), qty: bag.materials[k] });
    });
    return out;
  }

  function renderGearPanel() {
    const st = Sis.state;
    const bag = st ? sisCall("getBagStatus") : null;
    const pouchSt = st ? sisCall("getPouchStatus") : null;
    const ready = Boolean(bag && pouchSt);
    $("pouch-box").hidden = !ready;
    $("bag-filter").hidden = !ready;
    $("gear-bag").innerHTML = "";
    $("bag-detail").hidden = !ready;
    $("bag-info").textContent = "";
    if (!ready) {
      $("bag-info").textContent = st ? "Isi tas membutuhkan sistem permainan (js/sistem.js)." : NO_RUN_TEXT;
      return;
    }
    const inv = st.inventory;
    const safe = Boolean(sisCall("isSafeZone"));
    const entries = bagEntries(bag, inv);
    const pick = function (key) {
      uiState.bagSel = key;
      renderGearPanel();
    };

    const pouchEl = $("pouch-list");
    pouchEl.innerHTML = "";
    const items = (global.AeternaData && global.AeternaData.CONSUMABLES) || {};
    [["potion", "Pouch Ramuan", pouchSt.potUsed, pouchSt.potMax], ["med", "Pouch Obat", pouchSt.medUsed, pouchSt.medMax],
      ["revive", "Pouch Kebangkitan", pouchSt.reviveUsed, pouchSt.reviveMax]].forEach((p) => {
      const row = make("div", "pouch-row");
      row.appendChild(make("span", "", p[1] + " " + p[2] + "/" + p[3]));
      Object.keys(items).filter((id) => items[id].pouchGroup === p[0] && (inv.pouch[id] || 0) > 0).forEach((id) => {
        const b = quickMenuButton(row, "", function () {
          uiState.bagFilter = "ALL";
          pick("c:" + id);
        });
        b.className = "pouch-item";
        b.appendChild(iconEl(id, items[id].name));
        b.appendChild(make("span", "sr", items[id].name));
        b.appendChild(make("span", "", "x" + inv.pouch[id]));
      });
      pouchEl.appendChild(row);
    });
    $("btn-auto-refill").disabled = !safe;

    document.querySelectorAll("#bag-filter button").forEach((b) => b.classList.toggle("on", b.dataset.bag === uiState.bagFilter));
    $("bag-info").textContent = "Slot gear " + bag.gear.used + "/" + bag.gear.limit + (bag.gear.over ? " (melebihi batas)" : "")
      + (safe ? "" : " · Pindah tas/pouch hanya di zona aman");

    const wearable = sisCall("getWearableGear");
    const movable = (id) => items[id].pouchGroup === "potion" && ["TO_POUCH", "TO_BAG"].some((dir) => sisCall("canTransferConsumable", id, 1, dir).ok);
    const shown = entries.filter((e) => uiState.bagFilter === "ALL" || e.kind === uiState.bagFilter);
    const grid = $("gear-bag");
    if (!shown.length) addNote(grid, "Kosong.");
    shown.forEach((e) => {
      const b = quickMenuButton(grid, "", function () { pick(e.key); });
      b.className = "slot" + (e.gear ? " " + gradeClass(e.gear) : "") + (e.key === uiState.bagSel ? " sel" : "");
      b.dataset.key = e.key;
      // Penanda pelajaran terpandu: ramuan yang bisa dipindah dan gear yang bisa dipakai, menurut Sistem.
      if (e.gear && wearable.indexOf(e.gear.uid) !== -1) b.dataset.wear = "1";
      if (e.kind === "ITEM" && movable(e.data.id)) b.dataset.potion = "1";
      b.setAttribute("aria-label", e.name + (e.qty !== undefined ? " x" + e.qty : ""));
      b.appendChild(iconEl(e.icon, e.relic ? "?" : e.name));
      if (e.qty !== undefined) b.appendChild(make("span", "qty", String(e.qty)));
    });
    renderBagDetail(shown.find((e) => e.key === uiState.bagSel), inv, safe);
  }

  function renderBagDetail(e, inv, safe) {
    const box = $("bag-detail");
    box.innerHTML = "";
    box.className = e && e.gear ? gradeClass(e.gear) : "";
    if (!e) {
      addNote(box, "Pilih barang untuk melihat rinciannya.");
      return;
    }
    box.appendChild(make("b", "g-name", e.name));
    const row = make("div", "row");
    const discard = function (text, ref) {
      quickMenuButton(row, "Buang", function () {
        const filter = uiState.bagFilter;
        askInPanel(text, "Buang", function () {
          const res = sisCall("discardItem", ref);
          showResult(res, res && res.ok ? e.name + " dibuang." : null);
        }, function () {
          openPanel("gear");
          uiState.bagFilter = filter;
          uiState.bagSel = e.key;
          renderGearPanel();
        });
      }, "danger").disabled = ref.kind === "consumable" && e.qty <= 0;
    };

    if (e.gear) {
      const g = e.gear;
      const named = global.AeternaData && global.AeternaData.NAMED_GEAR && global.AeternaData.NAMED_GEAR[g.baseId];
      addNote(box, gradeText(g.grade) + " · " + gearTypeName(g.subtype) + " · Zona " + (g.zone || 1));
      const stats = gearStatText(g);
      if (stats) box.appendChild(make("div", "", stats));
      const fx = gearEffectText(g);
      if (fx) box.appendChild(make("div", "fx", "Efek: " + fx));
      if (named && named.desc) addNote(box, named.desc);
      quickMenuButton(row, "Pakai", function () { useGear(g); }, "primary").dataset.use = "1";
      discard("Buang " + e.name + "? Gear akan hilang.", { kind: "gear", uid: g.uid });
    } else if (e.relic) {
      addNote(box, "Belum dinilai · Minimal " + gradeText(e.relic.minGrade) + ". Nilai di Pasar.");
      discard("Buang " + e.name + "?", { kind: "unappraised", uid: e.relic.uid });
    } else if (e.kind === "MATERIAL") {
      addNote(box, "Material · Punya " + e.qty + ". Bahan tempa, bisa dijual di Pasar.");
    } else {
      const id = e.data.id;
      const def = (global.AeternaData && global.AeternaData.CONSUMABLES && global.AeternaData.CONSUMABLES[id]) || {};
      const inPouch = Number(inv.pouch[id]) || 0;
      if (def.desc) box.appendChild(make("div", "", def.desc));
      addNote(box, "Tas " + e.qty + "/" + e.data.limit + (e.data.over ? " (melebihi batas)" : "") + " · Pouch " + inPouch);
      const move = function (label, dir, disabled) {
        const b = quickMenuButton(row, label, function () {
          if (showResult(sisCall("transferConsumable", id, 1, dir), null)) noteLesson("ITEM_MOVED");
          afterBagAction();
        });
        b.disabled = disabled;
        if (sisCall("canTransferConsumable", id, 1, dir).ok) b.dataset.move = dir;
      };
      move("Ke pouch", "TO_POUCH", !safe || e.qty <= 0);
      move("Ke tas", "TO_BAG", !safe || inPouch <= 0);
      discard("Buang 1 " + e.name + " dari tas?", { kind: "consumable", id: id, qty: 1 });
    }
    if (row.children.length) box.appendChild(row);
  }

  // Tombol Pakai: pilih tokoh dulu bila ada companion; hanya Sora = langsung dipasang.
  function useGear(gear) {
    const ids = sisCall("getPartyCandidates") || ["sora"];
    if (ids.length < 2) {
      equipFor(ids[0] || "sora", gear);
      return;
    }
    closeWhoBox();
    const box = make("div");
    box.id = "who-box";
    box.addEventListener("click", function (ev) { if (ev.target === box) closeWhoBox(); });
    const card = make("div", "who-card " + gradeClass(gear));
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", "Dipakai siapa?");
    card.appendChild(make("h2", "", "Dipakai siapa?"));
    card.appendChild(make("div", "g-name", gearTitle(gear)));
    ids.forEach((id) => {
      const ch = Sis.state.roster[id];
      const pv = sisCall("previewEquip", id, gear.uid) || { ok: true };
      const b = quickMenuButton(card, "", function () {
        closeWhoBox();
        equipFor(id, gear);
      });
      b.className = "option" + (pv.ok ? "" : " off");
      b.dataset.char = id;
      b.disabled = !pv.ok;
      b.appendChild(faceEl(ch));
      const info = make("div");
      info.appendChild(make("b", "", ch.name + " · Lv " + ch.lv));
      if (!pv.ok) info.appendChild(make("small", "", pv.message));
      else if (pv.after) info.appendChild(diffEl(pv.before, pv.after));
      b.appendChild(info);
      card.appendChild(b);
    });
    quickMenuButton(card, "Batal", closeWhoBox, "ghost");
    box.appendChild(card);
    $("sheet").appendChild(box);
  }

  function closeWhoBox() {
    const box = $("who-box");
    if (box) box.parentNode.removeChild(box);
  }

  // --- 7. Panel Settings ---
  function renderSettingsPanel() {
    const st = Sis.state;
    // Tanpa permainan aktif (dibuka dari layar judul): yang butuh state disembunyikan.
    document.querySelectorAll("#panel-settings [data-need-game]").forEach((el) => { el.hidden = !st; });
    const chk = $("opt-autotiming");
    if (chk) chk.checked = Boolean(st && st.meta && st.meta.autoTiming);
    if ($("opt-parryaid")) $("opt-parryaid").checked = readPwaSettings().parryAid !== false;
    if ($("opt-tutorial")) $("opt-tutorial").checked = readPwaSettings().tutorial === true;
    if ($("btn-settings-title")) $("btn-settings-title").hidden = !st || currentScreen === "TITLE";
    renderVisualFxOption();
    renderMoveOption();
    refreshJoyRest();
    applyJoystick();
    renderSoundOption();
  }

  // TU-8: suara. Nilai dan penyimpanannya milik AudioFX (audio.js), bukan save permainan.
  function soundApi() {
    const A = global.AudioFX;
    return A && ["getVolumes", "setVolume", "isMuted", "setMute"].every((k) => typeof A[k] === "function") ? A : null;
  }

  function renderSoundOption() {
    const box = $("opt-sound-row");
    if (!box) return;
    const A = soundApi();
    box.hidden = !A;
    if (!A) return;
    const v = A.getVolumes();
    ["bgm", "sfx"].forEach(function (k) {
      const pct = Math.round(v[k] * 100);
      $("opt-" + k).value = pct;
      $("opt-" + k + "-val").textContent = pct + "%";
    });
    $("opt-mute").checked = A.isMuted();
  }

  // PE-6a: pilihan Efek visual (Penuh/Ringan). Disimpan di localStorage "aeterna_pwa_settings"
  // kunci visualFx saja (kunci lain dibiarkan); dibaca roaming.js. Bukan bagian save permainan.
  const PWA_SETTINGS_KEY = "aeterna_pwa_settings";
  function readVisualFx() {
    if (global.Roaming && typeof global.Roaming.getVisualFx === "function") return global.Roaming.getVisualFx();
    try {
      const o = JSON.parse(localStorage.getItem(PWA_SETTINGS_KEY) || "{}") || {};
      return String(o.visualFx || "FULL").toUpperCase() === "LITE" ? "LITE" : "FULL";
    } catch (_) {
      return "FULL";
    }
  }

  function writeVisualFx(value) {
    const v = value === "LITE" ? "LITE" : "FULL";
    if (global.Roaming && typeof global.Roaming.setVisualFx === "function") return global.Roaming.setVisualFx(v);
    try {
      let o = JSON.parse(localStorage.getItem(PWA_SETTINGS_KEY) || "{}");
      if (!o || typeof o !== "object" || Array.isArray(o)) o = {};
      o.visualFx = v;
      localStorage.setItem(PWA_SETTINGS_KEY, JSON.stringify(o));
    } catch (_) { /* ignore */ }
    return v;
  }

  function renderVisualFxOption() {
    const box = $("opt-visualfx");
    if (!box) return;
    const cur = readVisualFx();
    box.querySelectorAll("[data-fx]").forEach((b) => b.classList.toggle("on", b.dataset.fx === cur));
  }

  // Kunci lain di aeterna_pwa_settings dibiarkan. moveControl dibaca roaming.js, parryAid dibaca tempur.js.
  function readPwaSettings() {
    try {
      const o = JSON.parse(localStorage.getItem(PWA_SETTINGS_KEY) || "{}");
      return o && typeof o === "object" && !Array.isArray(o) ? o : {};
    } catch (_) {
      return {};
    }
  }

  function writePwaSetting(key, value) {
    const o = readPwaSettings();
    o[key] = value;
    try { localStorage.setItem(PWA_SETTINGS_KEY, JSON.stringify(o)); } catch (_) { /* ignore */ }
    return value;
  }

  // Gambar tempat istirahat joystick hanya ada di mode Joystick.
  function refreshJoyRest() {
    const tap = readPwaSettings().moveControl === "TAP";
    document.querySelectorAll(".joy-base").forEach((el) => { el.hidden = tap; });
  }

  // Sisi dan ukuran joystick (P0 8.6): tombol Periksa di sisi seberang. Berlaku seketika di peta dan pratinjaunya.
  const JOY_SCALE = { S: 0.8, M: 1, L: 1.3 };
  function applyJoystick() {
    const s = readPwaSettings(), root = document.documentElement;
    const side = s.joySide === "RIGHT" ? "RIGHT" : "LEFT", size = JOY_SCALE[s.joySize] ? s.joySize : "M";
    root.dataset.joySide = side;
    root.style.setProperty("--joy", String(JOY_SCALE[size]));
    document.querySelectorAll("#opt-joy-side [data-side]").forEach((b) => b.classList.toggle("on", b.dataset.side === side));
    document.querySelectorAll("#opt-joy-size [data-size]").forEach((b) => b.classList.toggle("on", b.dataset.size === size));
  }

  function renderMoveOption() {
    const box = $("opt-move");
    if (!box) return;
    const cur = readPwaSettings().moveControl === "TAP" ? "TAP" : "JOYSTICK";
    box.querySelectorAll("[data-move]").forEach((b) => b.classList.toggle("on", b.dataset.move === cur));
  }

  // --- Cadangan simpanan: gambar PNG ("AET1") & berkas .txt (KB-9, P0 Bab 2.5, D167) ---
  // Mengikuti codec piksel Workbench: kepala "AET1" (4 byte) + panjang isi (uint32 big-endian) + SHA-256 isi (32 byte)
  // + isi (teks exportCode(), di-gzip). Tiap kanal R, G, B menyimpan 2 bit (0, 85, 170, 255), bit tertinggi dulu;
  // alpha selalu 255; tiap titik data = blok 2x2; gambar persegi, sisi maksimal 4096.
  const BACKUP_MAGIC = [0x41, 0x45, 0x54, 0x31]; // "AET1"
  const BACKUP_HEAD_LEN = 40;
  const BACKUP_LEVEL = 85;
  const BACKUP_BLOCK = 2;
  const BACKUP_MAX_SIDE = 4096;
  const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const BACKUP_KEPT = " Simpanan sekarang tidak berubah.";
  const MSG_IMG_RESENT = "Gambar ini sudah diperkecil atau dikirim ulang lewat aplikasi chat." + BACKUP_KEPT;
  const MSG_IMG_NOT_OURS = "Ini bukan gambar cadangan game ini, atau sudah diperkecil atau dipotong." + BACKUP_KEPT;
  const MSG_IMG_BROKEN = "Gambar cadangan rusak." + BACKUP_KEPT;
  const MSG_FILE_BROKEN = "Berkas cadangan rusak." + BACKUP_KEPT;

  function isPngHeader(b) {
    return Boolean(b && b.length >= 8 && PNG_SIG.every(function (v, i) { return b[i] === v; }));
  }

  function validBackupSide(w, h) {
    return w === h && w % BACKUP_BLOCK === 0 && w > 0 && w <= BACKUP_MAX_SIDE;
  }

  async function sha256Bytes(b) {
    return new Uint8Array(await crypto.subtle.digest("SHA-256", b));
  }

  async function pipeBackupStream(b, transform) {
    return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(transform)).arrayBuffer());
  }

  async function packBackupBytes(isi) {
    const paket = new Uint8Array(BACKUP_HEAD_LEN + isi.length);
    paket.set(BACKUP_MAGIC, 0);
    new DataView(paket.buffer).setUint32(4, isi.length);
    paket.set(await sha256Bytes(isi), 8);
    paket.set(isi, BACKUP_HEAD_LEN);
    return paket;
  }

  function bytesToBackupPixels(paket) {
    const sisiData = Math.ceil(Math.sqrt(Math.ceil((paket.length * 4) / 3)));
    const sisi = sisiData * BACKUP_BLOCK;
    if (sisi > BACKUP_MAX_SIDE) throw new Error("Cadangan terlalu besar untuk dijadikan gambar.");
    const rgba = new Uint8ClampedArray(sisi * sisi * 4);
    for (let i = 3; i < rgba.length; i += 4) rgba[i] = 255;
    for (let j = 0; j < paket.length * 4; j++) {
      const nilai = ((paket[j >> 2] >> (6 - 2 * (j % 4))) & 3) * BACKUP_LEVEL;
      const p = Math.floor(j / 3);
      const x = (p % sisiData) * BACKUP_BLOCK;
      const y = Math.floor(p / sisiData) * BACKUP_BLOCK;
      for (let dy = 0; dy < BACKUP_BLOCK; dy++) {
        for (let dx = 0; dx < BACKUP_BLOCK; dx++) {
          rgba[((y + dy) * sisi + x + dx) * 4 + (j % 3)] = nilai;
        }
      }
    }
    return { sisi: sisi, rgba: rgba };
  }

  async function pixelsToBackupBytes(rgba, lebar, tinggi) {
    if (!validBackupSide(lebar, tinggi)) throw new Error(MSG_IMG_NOT_OURS);
    const sisiData = lebar / BACKUP_BLOCK;
    const muat = Math.floor((sisiData * sisiData * 3) / 4);
    if (muat < BACKUP_HEAD_LEN) throw new Error(MSG_IMG_NOT_OURS);

    const simbol = function (j) {
      const p = Math.floor(j / 3);
      const x = (p % sisiData) * BACKUP_BLOCK;
      const y = Math.floor(p / sisiData) * BACKUP_BLOCK;
      let jumlah = 0;
      for (let dy = 0; dy < BACKUP_BLOCK; dy++) {
        for (let dx = 0; dx < BACKUP_BLOCK; dx++) {
          jumlah += rgba[((y + dy) * lebar + x + dx) * 4 + (j % 3)];
        }
      }
      return Math.round(jumlah / (BACKUP_BLOCK * BACKUP_BLOCK) / BACKUP_LEVEL);
    };
    const baca = function (awal, n) {
      const hasil = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        const j = (awal + i) * 4;
        hasil[i] = (simbol(j) << 6) | (simbol(j + 1) << 4) | (simbol(j + 2) << 2) | simbol(j + 3);
      }
      return hasil;
    };

    const kepala = baca(0, BACKUP_HEAD_LEN);
    if (!BACKUP_MAGIC.every(function (v, i) { return kepala[i] === v; })) throw new Error(MSG_IMG_NOT_OURS);
    const panjang = new DataView(kepala.buffer).getUint32(4);
    if (panjang === 0 || panjang > muat - BACKUP_HEAD_LEN) throw new Error(MSG_IMG_BROKEN);
    const isi = baca(BACKUP_HEAD_LEN, panjang);
    const cap = await sha256Bytes(isi);
    if (!cap.every(function (v, i) { return kepala[8 + i] === v; })) throw new Error(MSG_IMG_BROKEN);
    return isi;
  }

  async function encodeBackupPng(teks) {
    const isi = await pipeBackupStream(new TextEncoder().encode(teks), new CompressionStream("gzip"));
    const piksel = bytesToBackupPixels(await packBackupBytes(isi));
    const kanvas = document.createElement("canvas");
    kanvas.width = kanvas.height = piksel.sisi;
    kanvas.getContext("2d").putImageData(new ImageData(piksel.rgba, piksel.sisi, piksel.sisi), 0, 0);
    return new Promise(function (ok, gagal) {
      kanvas.toBlob(function (b) {
        if (b) ok(b);
        else gagal(new Error("Gambar cadangan gagal dibuat."));
      }, "image/png");
    });
  }

  async function decodeBackupPng(berkas) {
    let kepala;
    try {
      kepala = new Uint8Array(await berkas.slice(0, 8).arrayBuffer());
    } catch (_) {
      throw new Error(MSG_IMG_BROKEN);
    }
    if (!isPngHeader(kepala)) throw new Error(MSG_IMG_RESENT);
    let gambar;
    try {
      gambar = await createImageBitmap(berkas, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    } catch (_) {
      throw new Error(MSG_IMG_BROKEN);
    }
    const width = gambar.width, height = gambar.height;
    try {
      if (!validBackupSide(width, height)) throw new Error(MSG_IMG_NOT_OURS);
      const kanvas = document.createElement("canvas");
      kanvas.width = width;
      kanvas.height = height;
      const ctx = kanvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(gambar, 0, 0);
      const isi = await pixelsToBackupBytes(ctx.getImageData(0, 0, width, height).data, width, height);
      try {
        return new TextDecoder("utf-8", { fatal: true }).decode(await pipeBackupStream(isi, new DecompressionStream("gzip")));
      } catch (_) {
        throw new Error(MSG_IMG_BROKEN);
      }
    } finally {
      gambar.close();
    }
  }

  function backupFileName(ext) {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, "0"); };
    return "aeterna-cadangan-" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) +
      "-" + pad(d.getHours()) + pad(d.getMinutes()) + "." + ext;
  }

  function downloadBlob(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }

  function formatSavedAt(ts) {
    const n = Number(ts);
    if (!Number.isFinite(n) || n <= 0) return "";
    const d = new Date(n);
    if (!Number.isFinite(d.getTime())) return "";
    const pad = function (v) { return String(v).padStart(2, "0"); };
    return d.getDate() + " " + MONTHS_ID[d.getMonth()] + " " + d.getFullYear() + " " +
      pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  // Ringkasan tanpa mengubah state atau menulis save (KB-9): { floor, lv, dateText, savedAt } atau null bila tidak terbaca.
  function parseBackupSummary(teks) {
    if (typeof teks !== "string") return null;
    const trimmed = teks.trim();
    if (!trimmed) return null;
    const b64 = (trimmed.indexOf("AET3:") === 0 ? trimmed.slice(5) : trimmed).replace(/\s+/g, "");
    if (!b64) return null;
    try {
      const bin = global.atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const raw = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
      const isObj = function (o) { return Boolean(o && typeof o === "object" && !Array.isArray(o)); };
      if (!isObj(raw) || !isObj(raw.meta) || !isObj(raw.world) || !isObj(raw.roster) || !isObj(raw.roster.sora)) return null;
      const floor = raw.world.floor, lv = raw.roster.sora.lv, day = raw.world.day === undefined ? 1 : raw.world.day;
      if (![floor, lv, day].every(function (v) { return typeof v === "number" && Number.isFinite(v); })) return null;
      return {
        floor: Math.floor(floor),
        lv: Math.floor(lv),
        dateText: Sis.getDateString(day),
        savedAt: formatSavedAt(raw.meta.savedAt)
      };
    } catch (_) {
      return null;
    }
  }

  function backupSummaryText(sum) {
    return "Lantai " + sum.floor + " \u00B7 Lv " + sum.lv + " \u00B7 " + sum.dateText +
      (sum.savedAt ? " \u00B7 dibuat " + sum.savedAt : "");
  }

  function exportBackupCode() {
    if (rejectedInBattle()) return null;
    if (!Sis.state) {
      toast("Mulai atau lanjutkan permainan dulu.", "warn");
      return null;
    }
    const code = Sis.exportCode();
    if (isBattleReject(code)) { showResult(code); return null; }
    if (typeof code !== "string" || !code) {
      showResult(code && code.message ? code : { ok: false, message: "Gagal membuat cadangan." });
      return null;
    }
    return code;
  }

  function pickBackupFile(inputId, onFile) {
    if (rejectedInBattle()) return;
    const input = $(inputId);
    if (!input) return;
    input.onchange = function () {
      const file = input.files && input.files[0];
      if (!file) return;
      if (rejectedInBattle()) return;
      onFile(file);
    };
    input.value = "";
    input.click();
  }

  function restoreFromBackupText(teks, brokenMsg) {
    if (rejectedInBattle()) return;
    const sum = parseBackupSummary(teks);
    if (!sum) {
      toast(brokenMsg, "danger");
      return;
    }
    askInPanel("Pulihkan cadangan (" + backupSummaryText(sum) + ")? Simpanan sekarang akan diganti.", "Pulihkan",
      function () {
        if (rejectedInBattle()) return;
        const res = Sis.importCode(teks);
        if (res && res.ok) {
          updateHUD();
          renderSettingsPanel();
          if (currentScreen === "TITLE") refreshTitle();
        } else {
          toast((res && res.message) || brokenMsg, isBattleReject(res) ? "warn" : "danger");
        }
      },
      function () { openPanel("settings"); });
  }

  // --- Panel TES (P0 Bab 5.2) ---
  // Tombol uji tambahan dari modul lain (khusus uji), ikut digambar ulang tiap panel TES dibuka.
  const extraDevActions = [];
  function registerDevAction(label, fn) {
    if (!label || typeof fn !== "function") return;
    if (extraDevActions.some((a) => a.label === label)) return;
    extraDevActions.push({ label: String(label), fn: fn });
  }

  function renderDevPanel() {
    const panel = $("dev-panel");
    if (!panel) return;
    panel.innerHTML = "<small>Mode: Sistem Live</small>";

    const actions = [
      { label: "Layar TITLE", fn: () => switchScreen("TITLE") },
      { label: "Layar TOWN",  fn: () => switchScreen("TOWN") },
      { label: "Layar ROAM",  fn: () => switchScreen("ROAMING") },
      { label: "Tes VN Demo", fn: () => global.Cerita.runSample() },
      { label: "+300 Koin & +200 EXP", fn: () => {
        if (!Sis.state) { toast("Mulai atau lanjutkan permainan dulu.", "warn"); return; }
        // Tombol uji lewat Sistem.grantLoot sumber SCRIPT (bukan tulis state langsung).
        if (typeof Sis.grantLoot === "function") Sis.grantLoot({ coins: 300, exp: 200 }, "SCRIPT");
        updateHUD();
        toast("Cheat uji: +300 Koin, +200 EXP", "success");
      }},
      { label: "Buka Flag Unique/Dual", fn: () => {
        Sis.setFlag("UNIQUE_AWAKENED", true);
        Sis.setFlag("DUAL_WIELDER", true);
        Sis.setFlag("JINPEI_ACTIVE", true);
        Sis.setFlag("AKANE_ACTIVE", true);
        toast("Semua flag uji diaktifkan!", "info");
      }},
      { label: "Reset Save Uji", fn: () => {
        try { localStorage.removeItem(SAVE_KEY); } catch (_) { /* ignore */ }
        Sis.newGame("STANDARD");
        updateHUD();
        toast("Save direset ke awal.", "warn");
      }}
    ].concat(extraDevActions);

    actions.forEach((a) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn ghost";
      b.textContent = a.label;
      b.addEventListener("click", function () {
        playClick();
        a.fn();
      });
      panel.appendChild(b);
    });
  }

  // Tombol uji (FIX-1): gerbang Dungeon L5, rekrut companion Zona 1, naik level.
  // Companion Zona 1 = yang direkrut naskah Arc 1.
  const ZONE1_COMPANIONS = ["toma", "nata", "shiori", "kensei"];
  function devAction(run) {
    return function () {
      if (!Sis || !Sis.state) { toast("Mulai atau lanjutkan permainan dulu.", "warn"); return; }
      run();
      updateHUD();
    };
  }
  ["OPEN", "SEALED"].forEach((gate) => {
    registerDevAction("Gerbang Dungeon L5: " + gate, devAction(function () {
      const res = Sis.devSetDungeonGate(5, gate);
      toast(res.ok ? "Gerbang Dungeon L5: " + res.gate : res.message, res.ok ? "info" : "warn");
    }));
  });
  registerDevAction("Rekrut companion Zona 1", devAction(function () {
    ZONE1_COMPANIONS.forEach((id) => Sis.recruitCompanion(id));
    toast("Companion Zona 1 direkrut.", "success");
  }));
  // FIX-3: "Ke kota" hanya ada di panel TES (P0 Bab 3.1).
  registerDevAction("Ke kota", devAction(function () {
    if (currentScreen === "ROAMING" && global.Roaming && typeof global.Roaming.exitToTown === "function" &&
        global.Roaming.exitToTown()) return;
    if (currentScreen === "BATTLE" || currentScreen === "STORY") { toast("Selesaikan dulu adegan atau tempur.", "warn"); return; }
    if (typeof Sis.setLocation === "function") Sis.setLocation({ locationType: "TOWN" });
    switchScreen("TOWN");
  }));
  // Pilih lantai langsung: hanya di TES (P0 3.1).
  registerDevAction("Jelajahi (sementara)", devAction(function () { openPanel("explore"); }));
  registerDevAction("Party +1 level", devAction(function () {
    const res = Sis.devLevelUpParty();
    toast("Naik 1 level: " + res.names.join(", "), "success");
  }));

  // --- Mode pengembang (RU-1): tombol TES tersembunyi secara bawaan. Ketuk tulisan versi di layar judul 5 kali
  // untuk menyalakan/mematikan. Pengaturan perangkat, bukan bagian save. ---
  const DEV_KEY = "aeterna_pwa_dev";
  const DEV_TAPS = 5;
  const DEV_TAP_GAP_MS = 1500;
  const devTaps = { count: 0, at: 0 };

  function isDevMode() {
    try { return localStorage.getItem(DEV_KEY) === "1"; } catch (_) { return false; }
  }

  function refreshDevMode() {
    const on = isDevMode();
    if ($("dev-toggle")) $("dev-toggle").hidden = !on;
    if ($("dev-panel") && !on) $("dev-panel").hidden = true;
  }

  function tapVersion() {
    const now = Date.now();
    devTaps.count = now - devTaps.at > DEV_TAP_GAP_MS ? 1 : devTaps.count + 1;
    devTaps.at = now;
    if (devTaps.count < DEV_TAPS) return;
    devTaps.count = 0;
    const on = !isDevMode();
    try {
      if (on) localStorage.setItem(DEV_KEY, "1");
      else localStorage.removeItem(DEV_KEY);
    } catch (_) { /* ignore */ }
    refreshDevMode();
    toast("Mode pengembang " + (isDevMode() ? "menyala." : "mati."), "info");
  }

  // --- Global Event Delegation & Control Wiring ---
  function bindGlobalEvents() {
    // Delegasi wajib: [data-go], [data-open], [data-close]
    document.addEventListener("click", function (ev) {
      const closeEl = ev.target.closest("[data-close]");
      if (closeEl) {
        playClick();
        closeModal();
        return;
      }

      const openEl = ev.target.closest("[data-open]");
      if (openEl) {
        playClick();
        // Tombol [data-open="quest"] lama (layar Menu) hanya melihat; ambil/klaim hanya di Papan Quest.
        openPanel(openEl.dataset.open, openEl.dataset.open === "quest" ? "VIEW" : null);
        return;
      }

      const goEl = ev.target.closest("[data-go]");
      if (goEl) {
        playClick();
        switchScreen(goEl.dataset.go);
      }
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key !== "Escape") return;
      if ($("who-box")) closeWhoBox();
      else if (currentPanel) closeModal();
    });

    // Lanjutkan dari titik tersimpan (Sistem.getResumePoint, Bab 2.4). Posisi null = layar kota.
    const resumeFromSave = function () {
      const rp = typeof Sis.getResumePoint === "function" ? Sis.getResumePoint() : null;
      if (!rp || rp.atTown || !global.Roaming || typeof global.Roaming.start !== "function") {
        switchScreen("TOWN");
        return;
      }
      global.Roaming.start({
        floor: rp.floor,
        zone: rp.zone,
        mapType: rp.mapType,
        openScreen: true,
        customMapId: rp.customMapId || null,
        spawn: rp.spawn,
        resume: true, // kawanan di dekat titik lanjut menunggu sebentar sebelum mengejar
        onExitTown: makeExitToTown(rp.zone)
      });
    };

    // PE-5b: selesai adegan pembuka. relocated:true = adegan sudah memindahkan pemain lewat goto
    // (mis. ke floor_1 atau ke kota); jangan ditarik kembali ke kota.
    function afterOpeningScene(info) {
      if (info && info.relocated) return;
      switchScreen("TOWN");
    }

    // Layar Judul
    const startFresh = function (mode) {
      applyNewTutorial();
      global.Sistem.newGame(mode);
      updateHUD();
      if (global.Cerita && global.AeternaStory && global.AeternaStory.arc1 && global.AeternaStory.arc1.z1_f1_intro) {
        global.Cerita.play("arc1", "z1_f1_intro", afterOpeningScene);
      } else {
        switchScreen("TOWN");
      }
    };

    // Kedua mode: save lama hanya ditimpa sesudah konfirmasi.
    const askNewGame = function (mode, question) {
      playClick();
      const start = function () { whenReadyToPlay(function () { startFresh(mode); }); };
      if (!hasSavedGame()) { start(); return; }
      confirmSheet(question, function (yes) { if (yes) start(); });
    };

    if ($("btn-continue")) {
      $("btn-continue").addEventListener("click", function () {
        playClick();
        whenReadyToPlay(function () {
          if (global.Sistem.load()) {
            toast("Save dimuat.", "success");
            resumeFromSave();
          } else {
            const err = typeof Sis.getLastLoadError === "function" && Sis.getLastLoadError();
            toast(err || "Gagal memuat save.", "danger");
          }
        });
      });
    }
    if ($("btn-new-standard")) {
      $("btn-new-standard").addEventListener("click", function () {
        askNewGame("STANDARD", "Permainan baru (Mode Standar) akan menimpa save lama. Lanjutkan?");
      });
    }
    if ($("btn-new-ironman")) {
      $("btn-new-ironman").addEventListener("click", function () {
        askNewGame("IRONMAN", "Mode Aeterna (sekali mati tamat) akan menimpa save lama. Lanjutkan?");
      });
    }

    // HUD & Menu
    if ($("btn-hud-menu")) {
      $("btn-hud-menu").addEventListener("click", function () {
        playClick();
        // PE-5b: di layar peta, tombol menu membuka menu cepat (tutup bila sudah terbuka).
        if (currentScreen === "ROAMING") {
          if (currentPanel === "quickmenu") closeModal();
          else openPanel("quickmenu");
          return;
        }
        switchScreen(currentScreen === "MENU" ? prevScreen : "MENU");
      });
    }
    if ($("btn-menu-save")) {
      $("btn-menu-save").addEventListener("click", function () {
        playClick();
        if (savePlayerGame() === false) return;
        toast("Permainan tersimpan.", "success");
      });
    }
    ["btn-menu-title", "btn-settings-title"].forEach(function (id) {
      if (!$(id)) return;
      $(id).addEventListener("click", function () {
        playClick();
        if (savePlayerGame() === false) return;
        switchScreen("TITLE");
      });
    });
    if ($("btn-menu-back")) {
      $("btn-menu-back").addEventListener("click", function () {
        playClick();
        switchScreen(prevScreen || "TOWN");
      });
    }

    // Panel Explore
    if ($("floor-prev")) $("floor-prev").addEventListener("click", () => stepExploreFloor(-1));
    if ($("floor-next")) $("floor-next").addEventListener("click", () => stepExploreFloor(1));
    if ($("btn-go-floor")) $("btn-go-floor").addEventListener("click", () => { playClick(); launchExplore(); });

    // Tab Quest & Market
    if ($("quest-tabs")) {
      $("quest-tabs").addEventListener("click", function (ev) {
        const b = ev.target.closest("button[data-tab]");
        if (!b) return;
        playClick();
        uiState.questTab = b.dataset.tab;
        renderQuestPanel();
      });
    }
    if ($("market-tabs")) {
      $("market-tabs").addEventListener("click", function (ev) {
        const b = ev.target.closest("button[data-tab]");
        if (!b) return;
        playClick();
        uiState.marketTab = b.dataset.tab;
        uiState.marketGot = null;
        renderMarketPanel();
        showPanelTutorial();
      });
    }

    // Karakter: tab, alokasi stat, belajar skill, respec
    if ($("char-tabs")) {
      $("char-tabs").addEventListener("click", function (ev) {
        const b = ev.target.closest("button[data-tab]");
        if (!b) return;
        playClick();
        uiState.charTab = b.dataset.tab;
        renderCharacterPanel();
        if ($("sheet-body")) $("sheet-body").scrollTop = 0;
      });
    }
    if ($("btn-stat-reset")) $("btn-stat-reset").addEventListener("click", () => { playClick(); resetPendingStats(); renderCharacterPanel(); });
    if ($("btn-stat-apply")) $("btn-stat-apply").addEventListener("click", () => { playClick(); applyPendingStats(); });
    if ($("btn-skill-learn")) $("btn-skill-learn").addEventListener("click", () => { playClick(); learnSelectedSkill(); });
    if ($("btn-skill-respec")) $("btn-skill-respec").addEventListener("click", () => { playClick(); respecSelected(); });

    // Codex
    if ($("codex-tabs")) {
      $("codex-tabs").addEventListener("click", function (ev) {
        const b = ev.target.closest("button[data-tab]");
        if (!b) return;
        playClick();
        uiState.codexTab = b.dataset.tab;
        renderCodexPanel();
        if ($("sheet-body")) $("sheet-body").scrollTop = 0;
      });
    }

    // Tas
    if ($("bag-filter")) {
      $("bag-filter").addEventListener("click", function (ev) {
        const b = ev.target.closest("button[data-bag]");
        if (!b) return;
        playClick();
        uiState.bagFilter = b.dataset.bag;
        renderGearPanel();
      });
    }
    if ($("btn-auto-refill")) {
      $("btn-auto-refill").addEventListener("click", function () {
        playClick();
        const res = Sis.autoRefillPouch();
        // Bila ada yang terisi, Sistem sudah memberi toast; selain itu tampilkan pesan hasilnya.
        if (!res || !res.ok) toast((res && res.message) || "Pouch tidak bisa diisi ulang.", "warn");
        else if (!res.totalMoved) toast(res.message, "info");
        renderGearPanel();
      });
    }

    // Settings: Efek visual (PE-6a)
    if ($("opt-visualfx")) {
      $("opt-visualfx").addEventListener("click", function (ev) {
        const b = ev.target.closest("[data-fx]");
        if (!b) return;
        playClick();
        const v = writeVisualFx(b.dataset.fx);
        renderVisualFxOption();
        syncTitleVideo();
        toast("Efek visual: " + (v === "FULL" ? "Penuh" : "Ringan"), "info");
      });
    }

    // Settings: Suara (berlaku selagi digeser). Hanya kanal yang digeser yang diubah.
    ["bgm", "sfx"].forEach(function (k) {
      const el = $("opt-" + k);
      if (!el) return;
      el.addEventListener("input", function () {
        const A = soundApi();
        if (!A) return;
        const v = Number(el.value) / 100;
        A.setVolume(k === "bgm" ? v : undefined, k === "sfx" ? v : undefined);
        $("opt-" + k + "-val").textContent = el.value + "%";
      });
    });
    if ($("opt-mute")) {
      $("opt-mute").addEventListener("change", function (ev) {
        const A = soundApi();
        if (A) A.setMute(ev.target.checked);
      });
    }

    // Settings: Bantuan tangkis
    if ($("opt-parryaid")) {
      $("opt-parryaid").addEventListener("change", function (ev) {
        writePwaSetting("parryAid", ev.target.checked);
        toast("Bantuan tangkis: " + (ev.target.checked ? "Aktif" : "Nonaktif"), "info");
      });
    }

    // Settings: Cara gerak
    if ($("opt-move")) {
      $("opt-move").addEventListener("click", function (ev) {
        const b = ev.target.closest("[data-move]");
        if (!b) return;
        playClick();
        const v = writePwaSetting("moveControl", b.dataset.move === "TAP" ? "TAP" : "JOYSTICK");
        renderMoveOption();
        refreshJoyRest();
        toast("Cara gerak: " + (v === "TAP" ? "Ketuk tujuan" : "Joystick"), "info");
      });
    }

    // Settings: Sisi dan ukuran joystick
    if ($("opt-joy-row")) {
      $("opt-joy-row").addEventListener("click", function (ev) {
        const b = ev.target.closest("button");
        if (!b) return;
        playClick();
        if (b.dataset.side) writePwaSetting("joySide", b.dataset.side);
        else writePwaSetting("joySize", b.dataset.size);
        applyJoystick();
      });
    }

    // Settings & Cadangan Save
    if ($("opt-autotiming")) {
      $("opt-autotiming").addEventListener("change", function (ev) {
        if (!Sis.state) {
          ev.target.checked = false;
          toast("Mulai atau lanjutkan permainan dulu.", "warn");
          return;
        }
        const res = sisCall("setAutoTiming", ev.target.checked);
        if (isBattleReject(res)) {
          showResult(res);
          renderSettingsPanel();
          return;
        }
        toast("Auto-timing QTE: " + (ev.target.checked ? "Aktif" : "Nonaktif"), "info");
      });
    }
    if ($("btn-save")) {
      $("btn-save").addEventListener("click", function () {
        playClick();
        if (savePlayerGame() === false) return;
        toast("Permainan disimpan ke localStorage.", "success");
      });
    }
    if ($("btn-backup-image")) {
      $("btn-backup-image").addEventListener("click", function () {
        playClick();
        const code = exportBackupCode();
        if (!code) return;
        const name = backupFileName("png");
        encodeBackupPng(code).then(function (blob) {
          if (rejectedInBattle()) return;
          downloadBlob(blob, name);
          toast("Gambar cadangan disimpan.", "success");
        }).catch(function (err) {
          toast((err && err.message) || "Gambar cadangan gagal dibuat.", "danger");
        });
      });
    }
    if ($("btn-restore-image")) {
      $("btn-restore-image").addEventListener("click", function () {
        playClick();
        pickBackupFile("in-backup-image", function (file) {
          decodeBackupPng(file).then(function (teks) {
            restoreFromBackupText(teks, MSG_IMG_BROKEN);
          }).catch(function (err) {
            toast((err && err.message) || MSG_IMG_BROKEN, "danger");
          });
        });
      });
    }
    if ($("btn-check-image")) {
      $("btn-check-image").addEventListener("click", function () {
        playClick();
        pickBackupFile("in-backup-image", function (file) {
          decodeBackupPng(file).then(function (teks) {
            if (rejectedInBattle()) return;
            const sum = parseBackupSummary(teks);
            if (!sum) {
              toast(MSG_IMG_BROKEN, "danger");
              return;
            }
            toast("Utuh \u00B7 " + backupSummaryText(sum), "success", 6000);
          }).catch(function (err) {
            toast((err && err.message) || MSG_IMG_BROKEN, "danger");
          });
        });
      });
    }
    if ($("btn-backup-file")) {
      $("btn-backup-file").addEventListener("click", function () {
        playClick();
        const code = exportBackupCode();
        if (!code) return;
        downloadBlob(new Blob([code], { type: "text/plain;charset=utf-8" }), backupFileName("txt"));
        toast("Berkas cadangan disimpan.", "success");
      });
    }
    if ($("btn-restore-file")) {
      $("btn-restore-file").addEventListener("click", function () {
        playClick();
        pickBackupFile("in-backup-file", function (file) {
          file.text().then(function (teks) {
            restoreFromBackupText(teks, MSG_FILE_BROKEN);
          }).catch(function () {
            toast(MSG_FILE_BROKEN, "danger");
          });
        });
      });
    }

    // Panel TES: semua tombolnya (termasuk yang dipasang modul lain) ditolak selama bertarung.
    if ($("dev-panel")) {
      $("dev-panel").addEventListener("click", function (ev) {
        if (ev.target.closest("button, input, select") && rejectedInBattle()) {
          ev.preventDefault();
          ev.stopPropagation();
        }
      }, true);
    }

    if ($("title-ver")) $("title-ver").addEventListener("click", tapVersion);

    // Tombol panel TES (P0 Bab 5.2)
    if ($("dev-toggle")) {
      $("dev-toggle").addEventListener("click", function () {
        const panel = $("dev-panel");
        if (!panel) return;
        panel.hidden = !panel.hidden;
        if (!panel.hidden) renderDevPanel();
      });
    }
  }

  // Semua modul permainan wajib ada (P0 Bab 5.2). Bila satu saja tidak termuat, permainan tidak dimulai: menu judul
  // ditutup dan pesannya tetap tampil. Pembaruan aplikasi tetap berjalan supaya pembukaan berikutnya bisa pulih.
  const GAME_MODULES = ["AeternaData", "AeternaMaps", "Sistem", "AeternaStory", "Cerita", "Roaming", "Tempur", "AudioFX"];
  const MIXED_FILES_TEXT = "File game tercampur antar versi. Tutup app lalu buka lagi.";

  function blockBrokenGame() {
    const missing = GAME_MODULES.filter(function (name) { return !global[name]; });
    // cerita_engine.js ikut membuat AeternaStory: naskahnya diperiksa per arc.
    const story = global.AeternaStory || {};
    if (!story.arc1 || !story.arc2) missing.push("naskah AeternaStory");
    if (!missing.length) return false;
    console.error("[UI] Modul tidak termuat: " + missing.join(", "));
    $("screen-title").classList.add("gated");
    $("download-title").textContent = MIXED_FILES_TEXT;
    $("download").hidden = false;
    registerServiceWorker();
    return true;
  }

  function init() {
    loadFonts();
    if (blockBrokenGame()) return;
    bindBackKey(); // sebelum pendengar lain yang bisa menahan tombol dan ketukan
    bindGlobalEvents();
    refreshDevMode();
    bindTitle();
    bindTutorial();
    bindCover();
    applyJoystick();
    // Boot: state masih null; layar judul hanya membaca save (K1).
    updateHUD();
    shutGate();
    enterTitle();
    registerServiceWorker();
  }

  // --- Service Worker & build (TU-3) ---
  // Build tiap file yang dimuat halaman ini, dibaca dari header Server-Timing "build" yang ditempel sw.js.
  // Mengembalikan daftar build unik (kosong bila peramban tidak mendukung atau halaman tanpa SW).
  function loadedBuilds() {
    const found = {};
    try {
      if (!global.performance || typeof performance.getEntriesByType !== "function") return [];
      const entries = performance.getEntriesByType("navigation").concat(
        performance.getEntriesByType("resource").filter(function (e) {
          return e.initiatorType === "script" || e.initiatorType === "link";
        })
      );
      entries.forEach(function (e) {
        (e.serverTiming || []).forEach(function (t) {
          if (t.name === "build" && t.description) found[t.description] = true;
        });
      });
    } catch (_) { /* tanpa pemeriksaan */ }
    return Object.keys(found);
  }

  // Satu halaman tidak boleh menjalankan file dari dua build. Bila tercampur (SW berganti tepat saat
  // halaman sedang memuat skrip), muat ulang sekali, sebelum game dimulai dan sebelum save disentuh.
  function ensureSingleBuild() {
    const RELOAD_KEY = "aeterna_build_mix_reload";
    const builds = loadedBuilds();
    if (builds.length > 1) {
      let tried = false;
      try { tried = sessionStorage.getItem(RELOAD_KEY) === "1"; sessionStorage.setItem(RELOAD_KEY, "1"); } catch (_) { tried = true; }
      if (!tried) { global.location.reload(); return true; }
      toast(MIXED_FILES_TEXT, "danger");
      return false;
    }
    try { sessionStorage.removeItem(RELOAD_KEY); } catch (_) { /* ignore */ }
    if (builds.length === 1 && $("title-ver")) {
      $("title-ver").textContent = "build " + builds[0];
    } else if (builds.length === 0) {
      askWorkerBuild(); // peramban tanpa Server-Timing
    }
    return false;
  }

  // Tampilkan build service worker yang melayani halaman ini.
  function askWorkerBuild() {
    const worker = navigator.serviceWorker.controller;
    if (!worker || typeof MessageChannel !== "function") return;
    const ch = new MessageChannel();
    ch.port1.onmessage = function (ev) {
      if (ev.data && ev.data.build && $("title-ver")) $("title-ver").textContent = "build " + ev.data.build;
    };
    worker.postMessage({ type: "GET_BUILD" }, [ch.port2]);
  }

  // Daftarkan Service Worker (offline). Build baru diunduh di latar belakang dan langsung aktif;
  // pembukaan app berikutnya memakai file baru. Halaman yang sedang dimainkan tidak dimuat ulang paksa.
  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    const sw = navigator.serviceWorker;
    const hadController = Boolean(sw.controller);
    if (hadController && ensureSingleBuild()) return;

    sw.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
      runDownloadGate(reg);
      // App yang dibuka lagi dari latar belakang (tanpa dimuat ulang) tetap memeriksa build baru.
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible") reg.update().catch(function () { /* offline */ });
      });
    }).catch(function () {
      // Tanpa jaringan peramban bisa menolak pendaftaran ulang walau service worker lama masih aktif.
      return sw.getRegistration().then(function (reg) {
        if (reg && reg.active) runDownloadGate(reg);
        else openGate(); // tanpa offline bila gagal
      }).catch(openGate);
    });

    let switched = false;
    sw.addEventListener("controllerchange", function () {
      // Pemasangan pertama (belum ada SW sebelumnya) tidak perlu dimuat ulang.
      if (!hadController) { askWorkerBuild(); return; }
      if (switched) return;
      switched = true;
      const modal = $("modal-root");
      const idle = currentScreen === "TITLE" && !Sis.state && (!modal || modal.hidden);
      if (idle) {
        // Belum ada permainan berjalan: aman memuat ulang ke build baru sekarang.
        global.location.reload();
      } else {
        toast("Versi baru sudah terpasang. Simpan, lalu tutup dan buka lagi app untuk memakainya.", "info");
      }
    });
  }

  // --- Ekspor API Global: window.UI (P0 Bab 3.1) ---
  const UI = {
    switchScreen: switchScreen,
    updateHUD: updateHUD,
    toast: toast,
    openPanel: openPanel,
    closeModal: closeModal,
    getScreen: function () { return currentScreen; },
    pickParty: pickParty,
    confirm: confirmSheet,
    battleResult: battleResult,
    showDefeatNotice: showDefeatNotice,
    isDefeatNoticeUp: isDefeatNoticeUp,
    showPlaceCard: showPlaceCard,
    showBattleIntro: showBattleIntro,
    fadeBlack: fadeBlack,
    isPlaceCardUp: isPlaceCardUp,
    isTransitionUp: isTransitionUp,
    transitionsOn: transitionsOn,
    closeBattleResult: closeBattleResult,
    motionOff: motionOff,
    faceEl: faceEl, // potret kecil berbingkai wajah: { id, name }
    iconEl: iconEl, // ikon assets/icons/ui: (id, label)
    markEl: markEl, // penanda jenis damage
    factsInto: factsInto, // baris angka skill (Sistem.getSkillInfo)
    hasPanel: hasPanel,
    registerDevAction: registerDevAction,
    questNotice: questNotice,
    levelUpNotice: levelUpNotice,
    questBand: questBand,
    lootLabels: lootLabels,
    bagFullLabel: bagFullLabel,
    hasLootLabels: hasLootLabels,
    clearLootLabels: clearLootLabels,
    placeLootLabels: placeLootLabels,
    questTarget: questTarget,
    skipQuestBox: skipQuestBox,
    isQuestBoxBlocking: isQuestBoxBlocking,
    isTutorialDue: isTutorialDue,
    showTutorial: showTutorial,
    showMapTutorial: showMapTutorial,
    isTutorialUp: isTutorialUp,
    cancelTutorial: cancelTutorial
  };

  global.UI = UI;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
