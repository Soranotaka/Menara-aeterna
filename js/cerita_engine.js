/**
 * Menara Aeterna PWA (v3.6) — Visual Novel & Story Runner Engine
 * File   : js/cerita_engine.js
 * Global : window.Cerita
 * Kontrak: P0 Bab 3.5 (window.Cerita), Bab 4 (Command List), Bab 5.1 (Procedural Fallback)
 * DOM    : #story-bg, #story-portrait, #story-speaker, #story-text, #story-choices, #story-next
 */
(function (global) {
  "use strict";

  const TYPE_SPEED_MS = 22;

  const STAT_ALIAS = {
    might: "might", str: "might",
    agi: "agi", agility: "agi",
    end: "end", endurance: "end",
    ins: "ins", insight: "ins",
    res: "res", resolve: "res"
  };

  const CHAR_PALETTES = {
    sora:    { bg: "#1a1724", cloak: "#1e1b29", accent: "#c93b4b", skin: "#e8c8b0", hair: "#15151e", tag: "SR" },
    shiori:  { bg: "#1c182c", cloak: "#3b2c5c", accent: "#9a7be0", skin: "#edd2be", hair: "#261d3a", tag: "SH" },
    toma:    { bg: "#241b16", cloak: "#6b442a", accent: "#d9913b", skin: "#e0b896", hair: "#4a2c18", tag: "TM" },
    nata:    { bg: "#142420", cloak: "#255748", accent: "#4cc9a0", skin: "#e6c3a8", hair: "#20382e", tag: "NT" },
    kensei:  { bg: "#181d26", cloak: "#2c3d55", accent: "#d8b25c", skin: "#dfb998", hair: "#2a2f3a", tag: "KS" },
    aoi:     { bg: "#142228", cloak: "#28596b", accent: "#6ad1e3", skin: "#f0d6c4", hair: "#1e3a47", tag: "AO" },
    kite:    { bg: "#211f17", cloak: "#524a2d", accent: "#c7b154", skin: "#e2be9e", hair: "#3d3522", tag: "KT" },
    bento:   { bg: "#261a14", cloak: "#7a4122", accent: "#f08c42", skin: "#dfb490", hair: "#4d2a16", tag: "BN" },
    akane:   { bg: "#281517", cloak: "#73242b", accent: "#f0544f", skin: "#ebc9b2", hair: "#5c171d", tag: "AK" },
    kagerou: { bg: "#121016", cloak: "#241926", accent: "#d43356", skin: "#d9beb0", hair: "#100e14", tag: "KG" },
    default: { bg: "#1a1d24", cloak: "#394252", accent: "#8ea0b8", skin: "#e4c5ae", hair: "#272e3a", tag: "NP" }
  };

  const BG_THEMES = {
    firstbell_plaza: "radial-gradient(circle at 50% 24%, #4f3a2e 0%, #241b24 52%, #0e0b12 100%)",
    town:            "radial-gradient(circle at 50% 28%, #42342c 0%, #1d1822 58%, #0d0b10 100%)",
    tavern:          "radial-gradient(circle at 50% 35%, #5c3620 0%, #261611 60%, #0f0908 100%)",
    gate:            "radial-gradient(circle at 50% 20%, #374357 0%, #1a202c 55%, #0c0e14 100%)",
    field:           "radial-gradient(circle at 50% 22%, #2b4739 0%, #15241f 58%, #0a100e 100%)",
    forest:          "radial-gradient(circle at 50% 22%, #1f3d32 0%, #101f1b 58%, #080d0c 100%)",
    dungeon:         "radial-gradient(circle at 50% 28%, #2e2436 0%, #15111c 56%, #08060c 100%)",
    labyrinth:       "radial-gradient(circle at 50% 25%, #3d212b 0%, #1a1016 55%, #090609 100%)",
    boss:            "radial-gradient(circle at 50% 25%, #591c24 0%, #220c14 55%, #090407 100%)",
    alcove:          "radial-gradient(circle at 50% 30%, #233c4a 0%, #111d26 58%, #080c11 100%)",
    night:           "radial-gradient(circle at 50% 20%, #1e2440 0%, #0f1221 58%, #06070d 100%)",
    black:           "linear-gradient(180deg, #07060a 0%, #0d0b12 100%)"
  };

  let dom = null;
  // Token sesi aktif. Setiap sesi adegan punya token unik dari _tokenSeq; callback lama (ketikan,
  // tombol, hasil tempur) yang tokennya bukan _runToken diabaikan.
  let _tokenSeq = 0;
  let _runToken = 0;

  // Sesi adegan aktif (null = tidak ada adegan). Lihat newSession() untuk isiannya.
  let cur = null;
  // Tumpukan adegan (PE-4b #7): sesi luar yang sedang menunggu hasil tempur, sementara adegan fase bos
  // (BOSS_PHASE) diputar di atasnya. Saat adegan fase selesai, sesi luar dipulihkan apa adanya.
  const sceneStack = [];

  let _typeTimer = null;
  let _typeOnDone = null; // callback ketikan yang belum jalan (mis. tombol jawaban teka-teki)
  let _isTyping = false;
  let _fullText = "";
  let _waitingInput = false;
  let _bound = false;
  let _warnedSetSkin = false;
  const _warnedChoice = typeof WeakSet === "function" ? new WeakSet() : null;

  // --- Helper akses DOM & Sistem ---
  function getDOM() {
    if (dom && dom.text && document.body.contains(dom.text)) return dom;
    dom = {
      screen:   document.getElementById("screen-story"),
      bg:       document.getElementById("story-bg"),
      portrait: document.getElementById("story-portrait"),
      box:      document.getElementById("story-box"),
      speaker:  document.getElementById("story-speaker"),
      text:     document.getElementById("story-text"),
      choices:  document.getElementById("story-choices"),
      next:     document.getElementById("story-next")
    };
    return dom;
  }

  // State hanya dibaca dari Sistem. Tanpa permainan (uji mandiri / belum mulai) dipakai objek kosong
  // beku: cerita tetap bisa diputar, tetapi tidak ada yang ditulis (P0 v3.6: Sistem satu-satunya penulis).
  const EMPTY_STATE = Object.freeze({
    meta: Object.freeze({ mode: "STANDARD" }),
    world: Object.freeze({ floor: 1, zone: 1, activeParty: Object.freeze(["sora"]) }),
    roster: Object.freeze({}),
    inventory: Object.freeze({}),
    quests: Object.freeze({ active: Object.freeze([]), completed: Object.freeze([]) }),
    flags: Object.freeze({})
  });

  function getState() {
    if (global.Sistem && global.Sistem.state) return global.Sistem.state;
    return EMPTY_STATE;
  }

  // Sistem dengan permainan aktif: satu-satunya jalan menulis state.
  function liveSistem() {
    return (global.Sistem && global.Sistem.state) ? global.Sistem : null;
  }

  function toast(msg, type) {
    if (global.UI && typeof global.UI.toast === "function") {
      global.UI.toast(msg, type || "info");
    } else {
      console.log("[Cerita:" + (type || "info") + "]", msg);
    }
  }

  function updateHUD() {
    if (global.UI && typeof global.UI.updateHUD === "function") {
      global.UI.updateHUD();
    }
  }

  function switchScreen(name) {
    if (global.UI && typeof global.UI.switchScreen === "function") {
      global.UI.switchScreen(name);
      return;
    }
    const targetId = "screen-" + String(name || "STORY").toLowerCase();
    document.querySelectorAll("#screens .screen").forEach((el) => {
      el.classList.toggle("active", el.id === targetId);
    });
  }

  function playSFX(id) {
    if (global.AudioFX && typeof global.AudioFX.playSFX === "function") {
      try { global.AudioFX.playSFX(id); } catch (_) { /* ignore */ }
    }
  }

  function playBGM(track) {
    if (global.AudioFX && typeof global.AudioFX.playBGM === "function") {
      try { global.AudioFX.playBGM(track); } catch (_) { /* ignore */ }
    }
  }

  function hasFlag(key) {
    if (!key) return true;
    const str = String(key);
    if (str.startsWith("!")) return !hasFlag(str.slice(1));
    if (global.Sistem && typeof global.Sistem.hasFlag === "function") {
      return !!global.Sistem.hasFlag(str);
    }
    const st = getState();
    return Boolean(st.flags && st.flags[str]);
  }

  function setFlag(key, val) {
    if (!key) return;
    if (global.Sistem && typeof global.Sistem.setFlag === "function") {
      global.Sistem.setFlag(key, val);
    }
  }

  function saveSafe() {
    if (global.Sistem && typeof global.Sistem.save === "function") {
      try { global.Sistem.save(); } catch (_) { /* ignore */ }
    }
  }

  function getCharStat(statName, charId) {
    const st = getState();
    const id = charId || "sora";
    const key = STAT_ALIAS[String(statName || "").toLowerCase()] || String(statName || "").toLowerCase();
    const ch = st.roster && st.roster[id];
    if (!ch || !ch.stats) return 0;
    return Number(ch.stats[key] || 0);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function escapeXml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatText(raw) {
    const st = getState();
    const sora = st.roster && st.roster.sora;
    return String(raw == null ? "" : raw)
      .replace(/\{name\}/g, (sora && sora.name) || "Sora")
      .replace(/\{floor\}/g, String((st.world && st.world.floor) || 1))
      .replace(/\{zone\}/g, String((st.world && st.world.zone) || 1))
      .replace(/\{coins\}/g, String((st.world && st.world.coins) || 0));
  }

  // --- Procedural Geometric Portrait Fallback (P0 Bab 5.1) ---
  function createPortraitFallback(portraitId, speakerName) {
    const raw = String(portraitId || "default_normal").toLowerCase();
    const parts = raw.split("_");
    const charKey = CHAR_PALETTES[parts[0]] ? parts[0] : "default";
    const expr = parts[1] || "normal";
    const p = CHAR_PALETTES[charKey];
    const label = escapeXml((speakerName || charKey).slice(0, 12).toUpperCase());

    let brows = '<line x1="68" y1="74" x2="88" y2="75" stroke="' + p.hair + '" stroke-width="3" stroke-linecap="round"/>'
              + '<line x1="112" y1="75" x2="132" y2="74" stroke="' + p.hair + '" stroke-width="3" stroke-linecap="round"/>';
    let eyes  = '<rect x="73" y="82" width="11" height="7" rx="3" fill="' + p.hair + '"/>'
              + '<rect x="116" y="82" width="11" height="7" rx="3" fill="' + p.hair + '"/>';
    let mouth = '<line x1="88" y1="114" x2="112" y2="114" stroke="#7d4a44" stroke-width="3" stroke-linecap="round"/>';
    let aura  = "";

    if (expr === "serius") {
      brows = '<line x1="68" y1="72" x2="90" y2="79" stroke="' + p.hair + '" stroke-width="3.5" stroke-linecap="round"/>'
            + '<line x1="132" y1="72" x2="110" y2="79" stroke="' + p.hair + '" stroke-width="3.5" stroke-linecap="round"/>';
      eyes  = '<polygon points="72,83 88,85 86,89 72,88" fill="' + p.hair + '"/>'
            + '<polygon points="128,83 112,85 114,89 128,88" fill="' + p.hair + '"/>';
      mouth = '<path d="M88 116 Q100 112 112 116" fill="none" stroke="#6e3e39" stroke-width="3" stroke-linecap="round"/>';
      aura  = '<polygon points="100,12 184,56 184,196 16,196 16,56" fill="none" stroke="' + p.accent + '" stroke-width="2" opacity="0.55"/>';
    } else if (expr === "terkejut") {
      brows = '<path d="M68 72 Q78 65 89 70" fill="none" stroke="' + p.hair + '" stroke-width="3" stroke-linecap="round"/>'
            + '<path d="M111 70 Q122 65 132 72" fill="none" stroke="' + p.hair + '" stroke-width="3" stroke-linecap="round"/>';
      eyes  = '<circle cx="79" cy="85" r="6" fill="' + p.hair + '"/><circle cx="121" cy="85" r="6" fill="' + p.hair + '"/>'
            + '<circle cx="77" cy="83" r="2" fill="#fff"/><circle cx="119" cy="83" r="2" fill="#fff"/>';
      mouth = '<ellipse cx="100" cy="115" rx="7" ry="9" fill="#6b3438"/>';
      aura  = '<path d="M24 38 L40 50 M176 38 L160 50 M100 12 L100 28" stroke="' + p.accent + '" stroke-width="3" stroke-linecap="round"/>';
    } else if (expr === "senyum") {
      brows = '<path d="M68 74 Q78 70 88 74" fill="none" stroke="' + p.hair + '" stroke-width="2.8" stroke-linecap="round"/>'
            + '<path d="M112 74 Q122 70 132 74" fill="none" stroke="' + p.hair + '" stroke-width="2.8" stroke-linecap="round"/>';
      eyes  = '<path d="M72 86 Q79 80 86 86" fill="none" stroke="' + p.hair + '" stroke-width="3.2" stroke-linecap="round"/>'
            + '<path d="M114 86 Q121 80 128 86" fill="none" stroke="' + p.hair + '" stroke-width="3.2" stroke-linecap="round"/>';
      mouth = '<path d="M86 111 Q100 123 114 111" fill="none" stroke="#8a4b45" stroke-width="3.2" stroke-linecap="round"/>';
      aura  = '<circle cx="100" cy="100" r="82" fill="none" stroke="' + p.accent + '" stroke-width="1.5" stroke-dasharray="6 6" opacity="0.5"/>';
    }

    const svg = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240">',
      '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">',
      '<stop offset="0%" stop-color="' + p.bg + '" stop-opacity="0.92"/>',
      '<stop offset="100%" stop-color="#09080d" stop-opacity="0.98"/>',
      '</linearGradient></defs>',
      '<rect x="6" y="6" width="188" height="228" rx="14" fill="url(#g)" stroke="' + p.accent + '" stroke-width="2" stroke-opacity="0.65"/>',
      aura,
      // Siluet bahu & jubah geometris
      '<polygon points="24,234 44,158 100,144 156,158 176,234" fill="' + p.cloak + '"/>',
      '<polygon points="74,150 100,192 126,150" fill="' + p.accent + '" opacity="0.85"/>',
      // Leher & kepala
      '<rect x="88" y="128" width="24" height="24" rx="6" fill="' + p.skin + '"/>',
      '<polygon points="62,62 100,44 138,62 142,108 124,134 76,134 58,108" fill="' + p.skin + '"/>',
      // Rambut geometris
      '<polygon points="54,84 60,44 100,32 140,44 146,84 134,62 114,56 100,66 86,56 66,62" fill="' + p.hair + '"/>',
      brows, eyes, mouth,
      // Label identitas bawah
      '<rect x="20" y="204" width="160" height="22" rx="6" fill="#0b090f" fill-opacity="0.82"/>',
      '<text x="100" y="219" fill="' + p.accent + '" font-family="sans-serif" font-size="11" font-weight="700" text-anchor="middle" letter-spacing="1.2">' + label + '</text>',
      '</svg>'
    ].join("");

    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  const bgPath = (id) => "assets/bg/" + id + ".webp";
  let _bgReady = null;  // janji gambar latar yang terakhir dipasang
  let _bgFailed = null; // latar terpasang yang gambarnya gagal dimuat: dicoba lagi pada perintah bg berikutnya

  // Latar yang sama sudah terpasang?
  function isBackgroundUp(bgId) {
    const d = getDOM();
    const id = String(bgId || "town");
    return !d.bg || (d.bg.dataset.bg === id && _bgFailed !== id);
  }

  // Mengembalikan janji: gambarnya tampil atau gagal dimuat.
  function setBackground(bgId) {
    const d = getDOM();
    if (isBackgroundUp(bgId)) return Promise.resolve();
    const id = String(bgId || "town");
    d.bg.dataset.bg = id;
    _bgFailed = null;

    const fallbackGradient = BG_THEMES[id]
      || BG_THEMES[id.split("_")[0]]
      || "radial-gradient(circle at 50% 25%, #312638 0%, #16121d 58%, #0a080e 100%)";

    // Terapkan latar prosedural dulu agar transisi instan & bebas kedip
    d.bg.style.backgroundImage = fallbackGradient;
    d.bg.style.backgroundSize = "cover";
    d.bg.style.backgroundPosition = "center";

    // Coba muat gambar aset jika tersedia; bila 404 tetap pakai gradien prosedural
    const imgPath = bgPath(id);
    _bgReady = new Promise(function (resolve) {
      const probe = new Image();
      probe.onload = function () {
        if (d.bg.dataset.bg === id) {
          d.bg.style.backgroundImage = 'linear-gradient(180deg, rgba(11,9,13,0.18), rgba(11,9,13,0.75)), url("' + imgPath + '")';
        }
        resolve();
      };
      probe.onerror = function () { // gradien sudah aktif
        if (d.bg.dataset.bg === id) _bgFailed = id;
        resolve();
      };
      probe.src = imgPath;
    });
    return _bgReady;
  }

  // Pudar ke hitam milik UI (kind "SCENE" | "PHASE"). Tanpa ui.js: langsung.
  function fadeBlack(kind, onDark, onOpen) {
    if (global.UI && typeof global.UI.fadeBlack === "function") {
      global.UI.fadeBlack(kind, onDark, onOpen);
      return;
    }
    onDark();
    onOpen();
  }

  // Perintah bg (P0 4.2): gambar berbeda = pudar ke hitam, ganti, pudar balik; selama itu potret dan kotak dialog
  // disembunyikan dan ketukan diabaikan. Gambar sama = tidak terjadi apa-apa. Latar pertama sebuah adegan dipasang
  // langsung, karena layar cerita belum memperlihatkan apa pun (s.shown).
  function execBg(s, cmd) {
    const next = function () {
      s.index += 1;
      step(s.token);
    };
    if (!s.shown || isBackgroundUp(cmd.id)) {
      setBackground(cmd.id);
      next();
      return;
    }
    const d = getDOM();
    if (d.choices) d.choices.innerHTML = "";
    new Image().src = bgPath(cmd.id); // sudah siap saat layar gelap
    d.screen.classList.add("bg-fade");
    fadeBlack("SCENE", function () {
      return isLive(s) ? setBackground(cmd.id) : undefined;
    }, function () {
      d.screen.classList.remove("bg-fade");
      if (isLive(s)) next();
    });
  }

  // NPC bernama dengan satu ekspresi saja: selalu <charId>_normal (PE-4c butir 9).
  const SINGLE_EXPR_CHARS = ["makoto", "masaru"];

  // "<charId>_<ekspresi>" → charId (bagian sebelum "_" terakhir). Tanpa "_" = seluruh ID.
  function portraitCharId(portraitId) {
    const id = String(portraitId || "");
    const cut = id.lastIndexOf("_");
    return cut > 0 ? id.slice(0, cut) : id;
  }

  // Urutan potret (PE-4c butir 9): file ekspresi yang diminta → <charId>_normal → kartu nama cadangan
  // (createPortraitFallback). NPC satu ekspresi (SINGLE_EXPR_CHARS) langsung memakai _normal.
  function portraitCandidates(portraitId) {
    const id = String(portraitId);
    const charId = portraitCharId(id);
    const normalId = charId + "_normal";
    if (SINGLE_EXPR_CHARS.indexOf(charId) !== -1) return [normalId];
    return id === normalId ? [id] : [id, normalId];
  }

  // Anti-flicker potret: status per nama file selama sesi ("loaded" | "failed").
  const _portraitStatus = Object.create(null);

  function setPortrait(portraitId, speakerName) {
    const d = getDOM();
    if (!d.portrait) return;
    if (!portraitId) {
      d.portrait.hidden = true;
      d.portrait.onload = null;
      d.portrait.onerror = null;
      d.portrait.removeAttribute("src");
      d.portrait.removeAttribute("data-want");
      d.portrait.alt = "";
      return;
    }

    const want = String(portraitId);
    const candidates = portraitCandidates(want);
    const fallbackSrc = createPortraitFallback(candidates[0], speakerName);
    const img = d.portrait;
    img.dataset.want = want;
    img.alt = speakerName || want;
    img.hidden = false;
    const queue = candidates.filter((name) => _portraitStatus[name] !== "failed");
    let i = 0;
    // src hanya ditulis bila berubah, agar potret yang sama tidak dimuat ulang.
    const show = function () {
      const name = queue[i];
      const src = name ? "assets/portraits/" + name + ".webp" : fallbackSrc;
      img.onload = name ? function () { _portraitStatus[name] = "loaded"; } : null;
      img.onerror = name ? function () {
        if (img.dataset.want !== want) return; // potret sudah diganti
        _portraitStatus[name] = "failed";
        i += 1;
        show();
      } : null;
      if (img.getAttribute("src") !== src) img.src = src;
    };
    show();
  }

  // --- Typewriter Engine ---
  function clearTypewriter() {
    if (_typeTimer) {
      clearInterval(_typeTimer);
      _typeTimer = null;
    }
    _isTyping = false;
    _typeOnDone = null; // dibatalkan (adegan baru / berhenti): callback lama tidak dijalankan
  }

  // Ketukan saat teks masih diketik: tampilkan teks penuh DAN jalankan callback ketikan
  // (tanpa ini, tombol jawaban teka-teki tidak pernah muncul dan cerita macet).
  function finishTypewriterNow() {
    const d = getDOM();
    const cb = _typeOnDone;
    clearTypewriter();
    if (d.text) d.text.textContent = _fullText;
    if (typeof cb === "function") cb();
  }

  function typeText(text, onDone) {
    const d = getDOM();
    clearTypewriter();
    _fullText = formatText(text);
    if (!d.text) {
      if (onDone) onDone();
      return;
    }
    d.text.textContent = "";
    if (!_fullText.length) {
      if (onDone) onDone();
      return;
    }

    let pos = 0;
    _isTyping = true;
    _typeOnDone = onDone || null;
    const token = _runToken;
    _typeTimer = setInterval(function () {
      if (token !== _runToken) {
        clearTypewriter();
        return;
      }
      pos += 1;
      d.text.textContent = _fullText.slice(0, pos);
      if (pos >= _fullText.length) {
        clearTypewriter();
        if (onDone) onDone();
      }
    }, TYPE_SPEED_MS);
  }

  // --- Input Binding ---
  function handleNextAction() {
    const s = cur;
    if (!s || s.ended) return;
    if (_isTyping) {
      finishTypewriterNow();
      return;
    }
    if (_waitingInput) {
      _waitingInput = false;
      hideNotice();
      playSFX("ui_click");
      s.index += 1;
      step(s.token);
    }
  }

  function bindEventsOnce() {
    if (_bound) return;
    _bound = true;
    const d = getDOM();

    if (d.next) {
      d.next.addEventListener("click", function (ev) {
        ev.stopPropagation();
        handleNextAction();
      });
    }

    if (d.box) {
      d.box.addEventListener("click", function (ev) {
        if (ev.target && ev.target.closest("#story-choices, button")) return;
        handleNextAction();
      });
    }

    document.addEventListener("keydown", function (ev) {
      if (!cur) return;
      const modal = document.getElementById("modal-root");
      if (modal && !modal.hidden) return;
      if (ev.key === "Enter" || ev.key === " ") {
        if (_isTyping || _waitingInput) {
          ev.preventDefault();
          handleNextAction();
        }
      }
    });
  }

  // --- Resolusi Scene & Lompatan ---
  function resolveScene(arcId, sceneId) {
    let targetArc = arcId;
    let targetScene = sceneId;
    if (typeof sceneId === "string" && sceneId.indexOf(":") !== -1) {
      const split = sceneId.split(":");
      targetArc = split[0];
      targetScene = split[1];
    }
    const store = global.AeternaStory || {};
    const arcObj = store[targetArc];
    if (arcObj && Array.isArray(arcObj[targetScene])) {
      return { arcId: targetArc, sceneId: targetScene, list: arcObj[targetScene] };
    }
    return null;
  }

  // Naskahnya ada? Tanpa membaca isinya (dipakai tanda "!", yang tidak boleh terlihat sebagai adegan diambil).
  function hasScene(arcId, sceneId) {
    let targetArc = arcId;
    let targetScene = sceneId;
    if (typeof sceneId === "string" && sceneId.indexOf(":") !== -1) {
      const split = sceneId.split(":");
      targetArc = split[0];
      targetScene = split[1];
    }
    const arcObj = (global.AeternaStory || {})[targetArc];
    return Boolean(arcObj && Object.prototype.hasOwnProperty.call(arcObj, targetScene));
  }

  // Lompat ke adegan lain di rangkaian yang sama (jump, choice/puzzle next, nextWin, nextLose).
  // Adegan tujuan tidak ada (#18): console.warn, adegan berakhir rapi sebagai galat, SEEN tidak dicatat.
  function jumpToScene(s, sceneId, explicitArcId) {
    if (!isLive(s)) return;
    const resolved = resolveScene(explicitArcId || s.arcId, sceneId);
    if (!resolved) {
      console.warn("[Cerita] Lompatan ke adegan yang tidak ada:", (explicitArcId || s.arcId) + "/" + sceneId);
      toast("Adegan tidak ditemukan: " + sceneId, "warn");
      endScene(OUTCOME.ERROR, { missing: true });
      return;
    }
    s.arcId = resolved.arcId;
    s.sceneId = resolved.sceneId;
    s.commands = resolved.list;
    s.index = 0;
    setActiveArc(s.arcId);
    step(s.token);
  }

  function setActiveArc(arcId) {
    const sis = liveSistem();
    if (sis && typeof sis.setActiveArc === "function" && arcId && arcId.charAt(0) !== "_") {
      sis.setActiveArc(arcId);
    }
  }

  // Party adegan (setParty) bubar setelah adegan selesai (P0 v3.6 Bab 9.1), SEBELUM onComplete/done.
  // Sengaja memakai Sistem.endSceneParty(), BUKAN Sistem.resetParty() (keputusan pemilik, PE-4b):
  //  - endSceneParty hanya bekerja bila partyContext = "SCENE". Adegan tanpa setParty tidak menyentuh
  //    party, jadi party dungeon (partyContext "DUNGEON") tetap utuh.
  //  - Bila adegan di dalam dungeon menimpa party dungeon, endSceneParty memulihkan party dungeon itu;
  //    resetParty akan membubarkannya menjadi Sora solo.
  // resetParty hanya dipakai bila Sistem lama tidak punya endSceneParty.
  function resetSceneParty() {
    const sis = liveSistem();
    if (!sis) return;
    try {
      if (typeof sis.endSceneParty === "function") sis.endSceneParty();
      else if (typeof sis.resetParty === "function") sis.resetParty();
    } catch (err) { console.error("[Cerita] reset party adegan gagal:", err); }
  }

  // Sistem ada tetapi state-nya null di tengah adegan = run sudah berakhir.
  function isRunEnded() {
    return Boolean(global.Sistem && !global.Sistem._isDummy && !global.Sistem.state);
  }

  // ===========================================================================
  // Sesi adegan, penutupan, dan antrean (PE-4b)
  // ===========================================================================
  // Cara adegan berakhir. Nilai ini dikirim sebagai info.ended ke done/onComplete.
  const OUTCOME = {
    DONE: "DONE",               // selesai normal (termasuk lewat nextLose / kalah lunak)
    RELOCATED: "RELOCATED",     // goto: pindah tempat sungguhan
    DEFEAT: "DEFEAT",           // kalah TANPA nextLose (PE-4c: pindah ke Sistem.getDefeatPoint, relocated:true)
    FLEE: "FLEE",               // kabur dari tempur di dalam adegan
    ERROR: "ERROR",             // galat / adegan tujuan tidak ada / tempur tidak bisa dimulai
    INTERRUPTED: "INTERRUPTED", // dihentikan Cerita.stop() atau ditimpa Cerita.play()
    RUN_ENDED: "RUN_ENDED"      // run Ironman berakhir (Sistem.state null)
  };

  function once(fn) {
    let called = false;
    return function (info) {
      if (called) return;
      called = true;
      if (typeof fn === "function") {
        try { fn(info); } catch (err) { console.error("[Cerita] callback done/onComplete gagal:", err); }
      }
    };
  }

  function isLive(s, token) {
    return Boolean(s && !s.ended && cur === s && _runToken === s.token && (token === undefined || token === s.token));
  }

  function getActiveScreen() {
    if (global.UI && typeof global.UI.getScreen === "function") return global.UI.getScreen();
    const el = document.querySelector("#screens .screen.active");
    return el && el.id ? el.id.replace(/^screen-/, "").toUpperCase() : null;
  }

  function clearStoryUI() {
    clearTypewriter();
    hideNotice();
    _waitingInput = false;
    const d = getDOM();
    if (d.choices) d.choices.innerHTML = "";
  }

  // Adegan yang disambung adegan lain dalam satu langkah (tanpa sempat kembali ke peta): layarnya dianggap masih tampil.
  let _lingering = false;

  function markLingering(s) {
    if (!s.shown || s.isPhase) return;
    _lingering = true;
    setTimeout(function () { _lingering = false; }, 0);
  }

  // kind "PLAY" (Cerita.play) atau "TRIGGER" (Cerita.trigger / checkQuestTriggers).
  function newSession(o) {
    return {
      token: ++_tokenSeq,
      kind: o.kind,
      arcId: o.arcId,
      sceneId: o.sceneId,
      rootSceneId: o.sceneId,      // sceneId yang dipicu: dasar flag SEEN_<sceneId>
      commands: o.list,
      index: 0,
      callback: o.callback,        // sudah dibungkus once()
      prevScreen: o.prevScreen || null,
      isPhase: Boolean(o.isPhase), // adegan BOSS_PHASE: diputar saat tempur dijeda
      once: Boolean(o.once),       // pemicunya sekali saja
      dayKeys: [],                 // lihat dayKey()
      shown: _lingering && !o.isPhase, // layar cerita sudah memperlihatkan sesuatu: ganti latar = pudar (execBg)
      closing: false,              // adegan fase bos sedang memudar keluar
      startedWithRun: Boolean(global.Sistem && global.Sistem.state),
      inBattle: false,
      ended: false
    };
  }

  function startSession(o) {
    if (o.nested && cur) sceneStack.push(cur); // sesi luar menunggu hasil tempur, tidak diubah
    const s = newSession(o);
    cur = s;
    _runToken = s.token;
    clearStoryUI();
    if (global.Roaming && typeof global.Roaming.pause === "function") {
      try { global.Roaming.pause(); } catch (_) { /* ignore */ }
    }
    setActiveArc(s.arcId);
    switchScreen("STORY");
    step(s.token);
    return s;
  }

  function makeInfo(s, outcome, seen) {
    const info = { played: true, sceneId: s.rootSceneId, seen: Boolean(seen), ended: outcome };
    if (outcome === OUTCOME.RELOCATED) info.relocated = true;
    if (outcome === OUTCOME.RUN_ENDED) info.runEnded = true;
    if (outcome === OUTCOME.FLEE) info.fled = true;
    if (outcome === OUTCOME.DEFEAT) info.defeated = true;
    if (outcome === OUTCOME.ERROR) info.error = true;
    if (outcome === OUTCOME.INTERRUPTED) info.interrupted = true;
    return info;
  }

  function deliver(s, info) {
    if (typeof s.callback === "function") s.callback(info);
  }

  // Tutup sesi paling atas. Tidak memompa antrean (pemanggil yang memanggil pump()).
  // Urutan: bereskan UI → pulihkan sesi luar (tumpukan) → bubarkan party adegan (hanya sesi terluar)
  // → SEEN (hanya DONE/RELOCATED pada sesi TRIGGER) → kembali ke layar semula (hanya DONE/FLEE/ERROR
  // pada sesi TRIGGER) → done/onComplete tepat sekali.
  // opts.defer: callback BELUM dipanggil; pemanggil menerima { s, info } dan memanggil deliver sendiri
  // (kalah tanpa nextLose: done/onComplete sesudah pindah tempat, PE-4c butir 8f).
  function finishTop(outcome, extra, opts) {
    const s = cur;
    if (!s || s.ended) return null;
    s.ended = true;
    s.inBattle = false;
    clearStoryUI();
    markLingering(s);

    const outer = sceneStack.length ? sceneStack.pop() : null;
    cur = outer;
    _runToken = outer ? outer.token : 0;

    // Adegan fase di dalam tempur adegan lain tidak membubarkan party adegan luar.
    if (!outer) resetSceneParty();

    let seen = false;
    if (s.kind === "TRIGGER" && (outcome === OUTCOME.DONE || outcome === OUTCOME.RELOCATED)) {
      try {
        setFlag("SEEN_" + s.rootSceneId, true);
        s.dayKeys.forEach((key) => setFlag(key, false));
        seen = true;
      } catch (err) { console.error("[Cerita] Gagal mencatat SEEN:", s.rootSceneId, err); }
    }

    if (s.kind === "TRIGGER" && s.prevScreen &&
        (outcome === OUTCOME.DONE || outcome === OUTCOME.FLEE || outcome === OUTCOME.ERROR)) {
      try { switchScreen(s.prevScreen); } catch (err) { console.error("[Cerita] Gagal kembali ke layar:", err); }
    }

    const info = makeInfo(s, outcome, seen);
    if (extra) Object.keys(extra).forEach((k) => { info[k] = extra[k]; });
    if (opts && opts.defer) return { s: s, info: info };
    deliver(s, info);
    return info;
  }

  // Penutupan biasa: tutup sesi atas lalu lanjutkan antrean pemicu.
  function endScene(outcome, extra) {
    if (cur && cur.startedWithRun && isRunEnded()) {
      endForRunEnd();
      return;
    }
    if (cur && cur.isPhase) {
      closePhaseScene(cur, outcome, extra);
      return;
    }
    finishTop(outcome, extra);
    pump();
  }

  // Adegan fase bos (P0 5.10 D): kembali ke laga lewat layar hitam; tempur baru lanjut sesudah layar terbuka.
  // Antrean pemicu ditahan selama itu.
  function closePhaseScene(s, outcome, extra) {
    if (s.closing) return;
    s.closing = true;
    let closed = null;
    fadeBlack("PHASE", function () {
      if (!isLive(s)) return;
      closed = finishTop(outcome, extra, { defer: true });
      _holdPump += 1;
    }, function () {
      if (!closed) return;
      _holdPump -= 1;
      deliver(closed.s, closed.info);
      pump();
    });
  }

  // Lepas semua sesi (aktif + tumpukan) tanpa memanggil callback. Mengembalikan daftar sesi, atas dulu.
  let _stops = 0; // berapa kali cerita dihentikan dari luar
  function detachAll(outcome) {
    _stops += 1;
    const sessions = [];
    if (cur) sessions.push(cur);
    for (let i = sceneStack.length - 1; i >= 0; i--) sessions.push(sceneStack[i]);
    sceneStack.length = 0;
    cur = null;
    _runToken = 0;
    clearStoryUI();
    sessions.forEach((s) => { s.ended = true; s.inBattle = false; });
    if (outcome !== OUTCOME.RUN_ENDED && sessions.length) resetSceneParty();
    return sessions;
  }

  // Run Ironman berakhir di tengah adegan (P0 Bab 2.2 butir 5; keputusan pemilik PE-4b #4).
  // - Tidak ada fungsi Sistem yang dipanggil (tanpa SEEN, tanpa reset party, tanpa simpan).
  // - Sisa perintah dan rangkaian adegan tidak dilanjutkan; layar pindah ke TITLE seperti sebelumnya.
  // - Sesi pemicu: done({ played:true, sceneId, runEnded:true }) TEPAT SEKALI (dibungkus once).
  //   Pemicu yang masih antre: done({ played:false, sceneId:null, runEnded:true }).
  // - Sesi Cerita.play: onComplete SENGAJA TIDAK dipanggil, karena callback ui.js lama selalu
  //   switchScreen("TOWN") dan itu tidak aman tanpa permainan aktif.
  function endForRunEnd() {
    const sessions = detachAll(OUTCOME.RUN_ENDED);
    const jobs = triggerQueue.splice(0);
    switchScreen("TITLE");
    sessions.forEach((s) => {
      if (s.kind === "TRIGGER") deliver(s, makeInfo(s, OUTCOME.RUN_ENDED, false));
    });
    jobs.forEach((j) => j.finish({ played: false, sceneId: null, seen: false, ended: OUTCOME.RUN_ENDED, runEnded: true }));
  }

  // Galat di dalam callback ketukan / hasil tempur: catat, hentikan adegan dengan rapi (tanpa SEEN).
  function guard(s, label, fn) {
    try {
      fn();
    } catch (err) {
      console.error("[Cerita] Galat saat " + label + " di adegan " + (s && s.arcId) + "/" + (s && s.sceneId) + ":", err);
      if (s && !s.ended && cur === s) {
        toast("Adegan dihentikan karena galat.", "warn");
        endScene(OUTCOME.ERROR);
      }
    }
  }

  // --- Eksekusi Perintah Khusus (State Mutations) ---
  function applyFlagsInput(flagSpec) {
    if (!flagSpec) return;
    if (typeof flagSpec === "string") {
      setFlag(flagSpec, true);
    } else if (typeof flagSpec === "object") {
      if ("key" in flagSpec && "val" in flagSpec) {
        setFlag(flagSpec.key, flagSpec.val);
      } else {
        Object.keys(flagSpec).forEach((k) => setFlag(k, flagSpec[k]));
      }
    }
  }

  // Stress dibekukan (P0 v3.6): isian stress pada choice/puzzle diabaikan tanpa error.
  function applyStress() {}

  // Kepercayaan companion lewat Sistem.adjustTrust. Bentuk baku: daftar [{charId, delta}];
  // objek tunggal dari naskah lama tetap diterima.
  function applyTrust(trustSpec) {
    if (!trustSpec) return;
    const sis = liveSistem();
    const list = Array.isArray(trustSpec) ? trustSpec : [trustSpec];
    list.forEach((item) => {
      if (!item || !item.charId) return;
      const d = Number(item.delta || 0);
      const res = sis && typeof sis.adjustTrust === "function" ? sis.adjustTrust(item.charId, d) : null;
      if (sis && (!res || !res.ok)) return;
      const ch = getState().roster[item.charId];
      const name = (ch && ch.name) || item.charId;
      toast("Kepercayaan " + name + " " + (d >= 0 ? "+" + d : d), d >= 0 ? "success" : "warn");
    });
  }

  function execRecruit(cmd) {
    if (!cmd.charId) return;
    // Rekrut dicatat oleh Sistem (P0 Bab 3.5: hanya Sistem yang menulis state). Idempoten.
    const sis = liveSistem();
    if (sis && typeof sis.recruitCompanion === "function") {
      const res = sis.recruitCompanion(cmd.charId);
      if (res && res.ok) {
        updateHUD();
        return;
      }
      console.warn("[Cerita] recruitCompanion gagal untuk", cmd.charId, res && res.message);
      return;
    }
    toast(cmd.charId + " bergabung (uji tanpa permainan, tidak disimpan).", "info");
  }

  // setParty adegan → Sistem.setActiveParty(ids, "SCENE"); bubar lewat resetSceneParty() saat adegan selesai.
  // Companion yang belum direkrut / gugur dilewati Sistem tanpa error (tidak ada rekrut paksa).
  function execSetParty(cmd) {
    const sis = liveSistem();
    const ids = Array.isArray(cmd.charIds) ? cmd.charIds.slice(0, 4) : ["sora"];
    if (!sis || typeof sis.setActiveParty !== "function") return;
    const res = sis.setActiveParty(ids, "SCENE");
    const st = getState();
    const names = ((res && res.activeParty) || []).map((id) => (st.roster[id] && st.roster[id].name) || id).join(", ");
    if (names) toast("Party aktif: " + names, "info");
    updateHUD();
  }

  // rest {days?} → Sistem.restStory(days), bawaan 1 hari. Satu-satunya jalan hari bertambah.
  // Kunci agar hari dari perintah ini hanya bertambah sekali walau adegannya diulang dari awal karena aplikasi ditutup
  // di tengahnya. Adegan yang boleh diputar berkali-kali (once: false) melepas kuncinya saat tamat (finishTop).
  function dayKey(s) {
    if (s.kind !== "TRIGGER") return null;
    const key = "DAYS_" + s.sceneId + "_" + s.index;
    if (!s.once) s.dayKeys.push(key);
    return key;
  }

  function execRest(s, cmd) {
    const days = (cmd.days === undefined || cmd.days === null) ? 1 : cmd.days;
    const sis = liveSistem();
    if (!sis || typeof sis.restStory !== "function") {
      toast("Beristirahat (uji tanpa permainan, tidak disimpan).", "info");
      return;
    }
    const res = sis.restStory(days, dayKey(s));
    if (res && res.ok) {
      toast("Party beristirahat" + (res.daysAdded ? " (+" + res.daysAdded + " hari)" : "") + ". HP & FP pulih.", "success");
      updateHUD();
    } else {
      console.warn("[Cerita] restStory gagal:", res && res.message);
    }
  }

  // setSkin: Sistem.setSkin belum ada (tidak dipakai di Zona 1). Dilewati dengan satu peringatan.
  function execSetSkin(cmd) {
    const sis = liveSistem();
    if (sis && typeof sis.setSkin === "function") {
      sis.setSkin(cmd.charId, cmd.skin);
      updateHUD();
      return;
    }
    if (!_warnedSetSkin) {
      _warnedSetSkin = true;
      console.warn("[Cerita] Perintah setSkin dilewati: Sistem.setSkin belum ada.", cmd.charId, cmd.skin);
    }
  }

  // Quest dari naskah: START/COMPLETE/PROGRESS lewat Sistem. Penolakan (sudah aktif/selesai) bukan galat.
  // FIX-3: "quest baru" dan "quest selesai" diberitakan Sistem lewat kotak quest (UI.questNotice), bukan toast.
  function execQuest(cmd) {
    const action = String(cmd.action || "START").toUpperCase();
    const qid = cmd.questId;
    const sis = liveSistem();
    if (!qid || !sis) return;

    if (action === "START" && typeof sis.startQuest === "function") {
      sis.startQuest(qid);
      return;
    }
    if (action === "COMPLETE" && typeof sis.completeQuest === "function") {
      // Dari naskah: target tidak diperiksa; quest yang sudah selesai ditolak Sistem tanpa error.
      sis.completeQuest(qid, { source: "SCRIPT" });
      return;
    }
    if (action === "PROGRESS" && typeof sis.updateQuestProgress === "function") {
      const res = sis.updateQuestProgress(qid, Number(cmd.delta || 1));
      if (res && res.ok && res.quest) toast("Progres quest: " + res.quest.progress + "/" + res.quest.target, "info");
    }
  }

  // Daftar {id, qty} dari bentuk daftar atau objek { id: qty } (hanya untuk teks toast; Sistem menormalkan sendiri).
  function qtyEntries(spec) {
    const entries = [];
    if (Array.isArray(spec)) {
      spec.forEach((it) => {
        if (typeof it === "string") entries.push({ id: it, qty: 1 });
        else if (it && it.id) entries.push({ id: it.id, qty: Number(it.qty || it.count || 1) });
      });
    } else if (spec && typeof spec === "object") {
      Object.keys(spec).forEach((k) => entries.push({ id: k, qty: Number(spec[k] || 1) }));
    }
    return entries;
  }

  // Hadiah naskah di luar quest → Sistem.grantLoot sumber SCRIPT (selalu masuk walau tas penuh).
  // Hadiah dobel dari naskah lama (reward + quest COMPLETE) TIDAK diperbaiki di sini (kartu lain).
  function execReward(cmd) {
    const parts = [];
    const loot = {};

    if (cmd.coins) {
      const c = Number(cmd.coins);
      loot.coins = c;
      parts.push((c >= 0 ? "+" : "") + c + " Koin");
    }
    if (cmd.exp) {
      const e = Number(cmd.exp);
      loot.exp = e;
      parts.push("+" + e + " EXP");
    }
    if (cmd.items) {
      // ID "mat_..." dianggap material oleh Sistem.
      const entries = qtyEntries(cmd.items);
      loot.items = entries;
      entries.forEach((it) => parts.push(it.id + " x" + it.qty));
    }
    if (cmd.materials) {
      const mats = qtyEntries(cmd.materials);
      loot.materials = mats;
      mats.forEach((it) => parts.push(it.id + " x" + it.qty));
    }
    if (cmd.gear) {
      const gearList = Array.isArray(cmd.gear) ? cmd.gear : [cmd.gear];
      // Hanya ID dasar; objek gear dibuat Sistem (createGearItem).
      loot.gear = gearList.map((g) => (typeof g === "string" ? g : (g && g.baseId))).filter(Boolean);
      gearList.forEach((g) => parts.push((g && (g.name || g.baseId)) || g || "Gear"));
    }

    const sis = liveSistem();
    if (sis && typeof sis.grantLoot === "function") {
      const res = sis.grantLoot(loot, "SCRIPT");
      if (!res || !res.ok) {
        console.warn("[Cerita] grantLoot gagal:", res && res.message);
        return;
      }
    }
    if (parts.length) toast("Hadiah: " + parts.join(", "), "success");
    updateHUD();
  }

  // skipDays {days} → Sistem.skipDays(days) (PE-4c butir 2). Hari maju TANPA pemulihan apa pun
  // (berbeda dengan rest). Tanpa permainan aktif: dilewati.
  function execSkipDays(s, cmd) {
    const sis = liveSistem();
    if (!sis || typeof sis.skipDays !== "function") {
      console.info("[Cerita] skipDays dilewati (tanpa permainan aktif):", cmd.days);
      return;
    }
    const res = sis.skipDays(cmd.days, dayKey(s));
    if (!res || !res.ok) console.warn("[Cerita] skipDays gagal:", res && res.message);
    updateHUD();
  }

  // setTime {time} → Sistem.setTimeOfDay(time) (D78). Peta memakai cahaya baru saat kendali kembali ke pemain;
  // latar adegan (bg) tidak ikut berubah. Nilai tidak sah ditolak Sistem.
  function execSetTime(cmd) {
    const sis = liveSistem();
    if (!sis || typeof sis.setTimeOfDay !== "function") {
      console.info("[Cerita] setTime dilewati (tanpa permainan aktif):", cmd.time);
      return;
    }
    const res = sis.setTimeOfDay(cmd.time);
    if (!res || !res.ok) console.warn("[Cerita] setTime gagal:", res && res.message);
  }

  // setPopulation {value} → Sistem.setPopulation(value) (PE-4c butir 3). Nilai tidak sah ditolak Sistem.
  function execSetPopulation(cmd) {
    const sis = liveSistem();
    if (!sis || typeof sis.setPopulation !== "function") {
      console.info("[Cerita] setPopulation dilewati (tanpa permainan aktif):", cmd.value);
      return;
    }
    const res = sis.setPopulation(cmd.value);
    if (!res || !res.ok) console.warn("[Cerita] setPopulation gagal:", res && res.message);
    updateHUD();
  }

  // --- notice {title?, text?, questId?} (PE-4c butir 4) ---
  // Layar gelap penuh di atas layar cerita; kotak dialog dan potret disembunyikan; teks di tengah;
  // lanjut setelah pemain mengetuk. questId: "Main Quest selesai: <judul>" + daftar hadiah dari
  // QUEST_CATALOG. HANYA TAMPILAN: hadiah sudah diberikan Sistem.completeQuest, tidak diberikan lagi.
  let _notice = null; // { el, boxDisplay, portraitHidden }

  function hideNotice() {
    const n = _notice;
    if (!n) return;
    _notice = null;
    if (n.cancelJingle) n.cancelJingle(); // hanya jingle yang masih menunggu
    if (n.el && n.el.parentNode) n.el.parentNode.removeChild(n.el);
    const d = getDOM();
    if (d.box) d.box.style.display = n.boxDisplay;
    if (d.portrait) d.portrait.hidden = n.portraitHidden;
  }

  function getQuestDef(questId) {
    const D = global.AeternaData;
    const cat = D && D.QUEST_CATALOG;
    return cat && Object.prototype.hasOwnProperty.call(cat, questId) ? cat[questId] : null;
  }

  function noticeLine(tag, text, css) {
    const el = document.createElement(tag);
    el.textContent = text;
    el.style.cssText = "margin:0;max-width:34em;" + (css || "");
    return el;
  }

  function showNotice(s, cmd) {
    const d = getDOM();
    hideNotice();
    clearTypewriter();
    if (d.choices) d.choices.innerHTML = "";
    if (d.next) d.next.hidden = true;

    const el = document.createElement("div");
    el.id = "story-notice";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-live", "polite");
    el.style.cssText = "position:absolute;inset:0;z-index:40;display:flex;flex-direction:column;" +
      "align-items:center;justify-content:center;gap:14px;padding:28px 22px;text-align:center;" +
      "background:#050407;color:#ece6da;cursor:pointer;-webkit-tap-highlight-color:transparent";

    if (cmd.title) el.appendChild(noticeLine("h2", formatText(cmd.title), "font-size:1.3rem;letter-spacing:.06em;color:#e3c98a"));
    if (cmd.text) el.appendChild(noticeLine("p", formatText(cmd.text), "font-size:1rem;line-height:1.6;white-space:pre-line"));
    if (cmd.questId) {
      // Layar ini sudah memberitakan selesainya quest: kotak quest "selesai" untuknya tidak diulang.
      if (global.UI && typeof global.UI.skipQuestBox === "function") global.UI.skipQuestBox("done", cmd.questId);
      const def = getQuestDef(cmd.questId);
      if (!def) console.warn("[Cerita] notice: quest tidak ada di QUEST_CATALOG:", cmd.questId);
      // Pita yang sama dengan kotak quest (P0 5.9f).
      if (global.UI && typeof global.UI.questBand === "function") el.appendChild(global.UI.questBand("done", cmd.questId));
      else el.appendChild(noticeLine("p", "Quest utama selesai: " + ((def && def.title) || cmd.questId), ""));
    }
    el.appendChild(noticeLine("small", "Ketuk untuk lanjut", "font-size:.95rem;color:var(--muted);margin-top:10px"));

    el.addEventListener("click", function (ev) {
      ev.stopPropagation();
      if (!isLive(s)) return;
      handleNextAction();
    });

    _notice = {
      el: el,
      boxDisplay: d.box ? d.box.style.display : "",
      portraitHidden: d.portrait ? d.portrait.hidden : true
    };
    // #story-box memakai display:flex di CSS, jadi atribut hidden tidak cukup.
    if (d.box) d.box.style.display = "none";
    if (d.portrait) d.portrait.hidden = true;
    (d.screen || document.body).appendChild(el);
    if (cmd.questId && global.AudioFX && typeof global.AudioFX.playJingle === "function") {
      try { _notice.cancelJingle = global.AudioFX.playJingle("quest_done"); } catch (_) { /* ignore */ }
    }
    _waitingInput = true;
  }

  // --- Pilihan (Choice) ---
  function checkChoiceRequirements(opt) {
    const reasons = [];
    let ok = true;

    if (opt.reqFlag) {
      if (typeof opt.reqFlag === "string") {
        if (!hasFlag(opt.reqFlag)) {
          ok = false;
          reasons.push("Flag: " + opt.reqFlag);
        }
      } else if (typeof opt.reqFlag === "object") {
        Object.keys(opt.reqFlag).forEach((k) => {
          if (hasFlag(k) !== Boolean(opt.reqFlag[k])) {
            ok = false;
            reasons.push("Syarat cerita");
          }
        });
      }
    }

    if (opt.reqStat && opt.reqStat.stat) {
      const val = getCharStat(opt.reqStat.stat, opt.reqStat.charId);
      const min = Number(opt.reqStat.min || 1);
      if (val < min) {
        ok = false;
        reasons.push(String(opt.reqStat.stat).toUpperCase() + " " + val + "/" + min);
      }
    }

    return { ok: ok, reason: reasons.join(" · ") };
  }

  // Batas tampilan choice (P0): maksimal 4 pilihan, label maksimal 40 karakter.
  // Hanya dicatat (console.warn sekali per perintah); teks tidak dipotong.
  function warnChoiceLimits(s, cmd, options) {
    if (_warnedChoice) {
      if (_warnedChoice.has(cmd)) return;
      _warnedChoice.add(cmd);
    }
    const where = s.arcId + "/" + s.sceneId;
    if (options.length > 4) {
      console.warn("[Cerita] choice di " + where + " punya " + options.length + " pilihan (maksimal 4).");
    }
    options.forEach((opt) => {
      const label = String((opt && opt.label) || "");
      if (label.length > 40) {
        console.warn("[Cerita] Label choice di " + where + " lebih dari 40 karakter (" + label.length + "): " + label);
      }
    });
  }

  // Tombol pilihan tampil di tengah layar dan kotak dialog tersembunyi (style.css), jadi pertanyaannya ikut di atas tombol.
  function addChoicePrompt(d, text) {
    const p = document.createElement("p");
    p.textContent = text;
    d.choices.appendChild(p);
  }

  function renderChoices(s, cmd) {
    const d = getDOM();
    if (!d.choices) return;
    d.choices.innerHTML = "";
    if (d.next) d.next.hidden = true;
    _waitingInput = false;

    if (cmd.prompt) addChoicePrompt(d, formatText(cmd.prompt));

    const options = Array.isArray(cmd.options) ? cmd.options : [];
    warnChoiceLimits(s, cmd, options);
    options.forEach((opt) => {
      const check = checkChoiceRequirements(opt);
      if (!check.ok && opt.hideIfLocked) return;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn choice-btn" + (check.ok ? "" : " locked");
      btn.disabled = !check.ok;
      btn.textContent = check.ok
        ? formatText(opt.label)
        : formatText(opt.label) + " [" + (check.reason || "Terkunci") + "]";

      btn.addEventListener("click", function () {
        if (!isLive(s) || !check.ok) return;
        guard(s, "memilih opsi", function () {
          playSFX("ui_click");
          d.choices.innerHTML = "";

          if (opt.setFlag) applyFlagsInput(opt.setFlag);
          if (opt.stress) applyStress(opt.stress);
          if (opt.trust) applyTrust(opt.trust);
          if (opt.reward) execReward(opt.reward);

          if (!isLive(s)) return;
          if (opt.next) {
            jumpToScene(s, opt.next);
          } else {
            s.index += 1;
            step(s.token);
          }
        });
      });

      d.choices.appendChild(btn);
    });
  }

  // --- Teka-teki (Puzzle) ---
  function renderPuzzle(s, cmd) {
    const d = getDOM();
    if (!d.choices) return;
    d.choices.innerHTML = "";
    if (d.next) d.next.hidden = true;
    _waitingInput = false;

    if (d.speaker) d.speaker.textContent = cmd.speaker || "Teka-teki";
    // Tanda jawaban benar (P0 v3.13, D146): Insight party >= hintMin. Tanpa hintMin = tidak pernah ditandai.
    const sis = liveSistem();
    const partyIns = sis && typeof sis.getPartyInsight === "function" ? sis.getPartyInsight() : 0;
    const showHint = Number(cmd.hintMin) > 0 && partyIns >= Number(cmd.hintMin);

    let promptText = formatText(cmd.prompt || "Pecahkan teka-teki ini.");
    if (showHint) {
      const hintLine = cmd.hintText
        ? formatText(cmd.hintText)
        : "Naluri party menyorot detail tersembunyi pada mekanisme ini. Jawaban yang tepat bertanda ★.";
      promptText += "\n\n[Insight party " + partyIns + "] " + hintLine;
    }

    typeText(promptText, function () {
      if (!isLive(s)) return;
      guard(s, "menampilkan jawaban teka-teki", function () {
        const answers = Array.isArray(cmd.answers) ? cmd.answers : [];
        addChoicePrompt(d, promptText);
        answers.forEach((ans) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn choice-btn";
          const hintTag = (showHint && ans.correct) ? " ★" : "";
          btn.textContent = formatText(ans.label) + hintTag;

          btn.addEventListener("click", function () {
            if (!isLive(s)) return;
            guard(s, "menjawab teka-teki", function () {
              if (ans.correct) {
                playSFX("parry_perfect");
                toast("Teka-teki terpecahkan!", "success");
                d.choices.innerHTML = "";
                if (ans.setFlag) applyFlagsInput(ans.setFlag);
                if (!isLive(s)) return;
                if (ans.next) {
                  jumpToScene(s, ans.next);
                } else {
                  s.index += 1;
                  step(s.token);
                }
              } else {
                playSFX("hit");
                toast(ans.wrongText || "Belum tepat. Coba periksa kembali.", "warn");
                if (ans.next) {
                  d.choices.innerHTML = "";
                  jumpToScene(s, ans.next);
                } else {
                  btn.disabled = true;
                }
              }
            });
          });

          d.choices.appendChild(btn);
        });
      });
    });
  }

  // --- Pertempuran Terintegrasi (Battle) ---
  // Hasil tempur diterapkan Tempur lewat Sistem.applyBattleResult (K2). Cerita hanya mengatur alur.
  function prepareEncounter(cmd) {
    const encounter = Object.assign({}, cmd.encounter || {});

    // Kalah lunak: ada nextLose (aturan baku) atau isian softLose lama.
    if (cmd.nextLose || cmd.softLose) encounter.softLose = true;

    // Kalah tanpa nextLose: Tempur menawarkan Ulangi / Mundur sendiri dan adegan menunggu; hasil baru datang
    // ke onBattleResult saat menang, kabur, atau Mundur. Cerita tidak bisa mengulang laga atas nama Tempur.
    if (String(encounter.retry || "").toUpperCase() === "CALLER") encounter.retry = "SELF";

    // Assist: hanya untuk tempur supportGauge dengan assists kosong, dan hanya bila Sistem punya
    // getAvailableAssists. Tanpa fungsi itu encounter dibiarkan; Tempur memakai daftar bawaannya.
    if (encounter.supportGauge === true && !(Array.isArray(encounter.assists) && encounter.assists.length)) {
      const sis = liveSistem();
      if (sis && typeof sis.getAvailableAssists === "function") {
        const list = sis.getAvailableAssists();
        if (Array.isArray(list)) encounter.assists = list.slice();
      }
    }

    // Gerbang fase bos: adegan BOSS_PHASE lewat Cerita.trigger; resume tempur = done.
    // Encounter yang sudah membawa onPhaseGate sendiri tidak diganti.
    if (encounter.isBoss && typeof encounter.onPhaseGate !== "function") {
      let bossId = encounter.bossId || null;
      if (!bossId && Array.isArray(encounter.enemies)) {
        const b = encounter.enemies.find((e) => e && e.bossId);
        if (b) bossId = b.bossId;
      }
      encounter.onPhaseGate = function (phaseNum, resume) {
        Cerita.trigger({ type: "BOSS_PHASE", bossId: bossId, phase: phaseNum }, resume);
      };
    }
    return encounter;
  }

  function onBattleResult(s, cmd, result, applied) {
    const res = result || { outcome: "WIN" };

    if ((applied && applied.gameOver) || (s.startedWithRun && isRunEnded())) {
      // Run Ironman berakhir: lihat endForRunEnd.
      endForRunEnd();
      return;
    }

    // Menang: isinya sudah ada di panel hasil. Duel dan kabur tanpa panel, jadi pesannya tetap toast.
    if (applied && applied.message && !applied.summary && res.outcome !== "DEFEAT") {
      toast(applied.message, res.outcome === "WIN" ? "success" : "warn");
    }
    updateHUD();

    if (res.outcome === "WIN") {
      switchScreen("STORY");
      if (cmd.nextWin) jumpToScene(s, cmd.nextWin);
      else { s.index += 1; step(s.token); }
      return;
    }

    if (res.outcome === "FLEE") {
      // Kabur (keputusan pemilik PE-4b #3), dengan atau tanpa nextLose: SEEN tidak dicatat, sisa
      // adegan tidak dilanjutkan, pemain tetap di tempat (sesi pemicu kembali ke layar semula).
      toast("Kabur dari pertempuran. Cerita ditunda.", "info");
      endScene(OUTCOME.FLEE);
      return;
    }

    // DEFEAT
    if (cmd.nextLose) {
      // Kalah lunak: Sistem hanya menaikkan HP 0 menjadi 1; cerita lanjut ke nextLose, pemain di tempat.
      switchScreen("STORY");
      jumpToScene(s, cmd.nextLose);
      return;
    }
    if (applied && applied.softLose) {
      // Isian softLose lama tanpa nextLose: lanjut ke perintah berikutnya.
      switchScreen("STORY");
      s.index += 1;
      step(s.token);
      return;
    }

    // Duel tanpa nextLose: Sistem tidak memberi akibat kalah (PE-8a), jadi adegan lanjut ke perintah
    // berikutnya, pemain di tempat (aturan kalah tanpa nextLose tidak berlaku untuk duel).
    if (isDuelBattle(cmd, res, applied)) {
      switchScreen("STORY");
      s.index += 1;
      step(s.token);
      return;
    }

    // Kalah tanpa nextLose (PE-4c butir 8): Mode Standar, atau Ironman sebelum PERMADEATH_ANNOUNCED.
    if (liveSistem() && !isPermadeathActive() && typeof liveSistem().getDefeatPoint === "function") {
      relocateAfterDefeat();
      return;
    }

    // Tanpa Sistem asli (uji mandiri), atau aturan gugur permanen aktif tanpa gameOver (tidak terjadi
    // dengan Sistem sekarang): perilaku lama, SEEN tidak dicatat lalu ke Kota.
    if (!applied) toast("Kalah bertempur. Kembali ke Kota Aman.", "warn");
    finishTop(OUTCOME.DEFEAT);
    switchScreen("TOWN");
    pump();
  }

  function isDuelBattle(cmd, res, applied) {
    return Boolean((applied && applied.duel) || (res && res.duel) || (cmd.encounter && cmd.encounter.duel));
  }

  // Satu sumber dengan Sistem.isCompanionPermadeathActive (fungsi itu tidak diekspor): Mode Aeterna
  // (kode IRONMAN) DAN flag PERMADEATH_ANNOUNCED.
  function isPermadeathActive() {
    const st = getState();
    const mode = String((st.meta && st.meta.mode) || "").toUpperCase();
    return (mode === "IRONMAN" || mode === "AETERNA") && Boolean(st.flags && st.flags.PERMADEATH_ANNOUNCED);
  }

  function hasTieredMap(mapId) {
    const M = global.AeternaMaps;
    const src = M && typeof mapId === "string" && Object.prototype.hasOwnProperty.call(M, mapId) ? M[mapId] : null;
    return Boolean(src && Array.isArray(src.tiles) && Array.isArray(src.heights));
  }

  // Peta tempat pemain berada saat tempur adegan dimulai: { mapId, mapType } dari Roaming, atau dari
  // world.position / locationType (adegan di luar peta). mapId null = getDefeatPoint() memakai posisi tercatat.
  function currentMapRef() {
    let pos = null;
    try {
      if (global.Roaming && typeof global.Roaming.getPosition === "function") pos = global.Roaming.getPosition();
    } catch (_) { pos = null; }
    if (pos && pos.mapId) return { mapId: pos.mapId, mapType: pos.mapType || null };
    const w = getState().world || {};
    const p = w.position;
    if (p && p.mapType) return { mapId: null, mapType: p.mapType };
    return { mapId: null, mapType: w.locationType || null };
  }

  // Pindah ke titik dari Sistem.getDefeatPoint (PE-4c butir 8d). Kota zona saat ini memakai jalur yang
  // sama dengan goto TOWN (switchScreen("TOWN") → ui.js openTownMap → Roaming.start → enterSafeMap);
  // desa dan lantai lewat Roaming.start (kota/desa: enterSafeMap dipanggil Roaming.start, satu kali).
  function moveToDefeatPoint(point) {
    const w = getState().world || {};
    if (point.mapType === "TOWN" && point.mapId === "town_z" + (Number(w.zone) || 1)) {
      moveToScreen("TOWN");
      return;
    }
    if (!global.Roaming || typeof global.Roaming.start !== "function") {
      moveToScreen("TOWN");
      return;
    }
    const cfg = {
      floor: point.floor,
      zone: point.zone,
      mapType: point.mapType,
      spawn: point.spawn || "default",
      onExitTown: buildRoamingConfig({}).onExitTown
    };
    // Lantai lama tanpa sumber bertingkat tidak boleh menerima mapId (customMapId = benih peta lama).
    if (point.mapType !== "FLOOR" || hasTieredMap(point.mapId)) cfg.mapId = point.mapId;
    switchScreen("ROAMING");
    global.Roaming.start(cfg);
  }

  // Kalah tanpa nextLose (PE-4c butir 8). Pemulihan HP/FP 50% sudah dikerjakan Sistem.applyBattleResult.
  //  a. adegan berhenti, SEEN TIDAK dicatat;  b. party adegan bubar (Sistem.endSceneParty, di finishTop);
  //  c. tujuan dari Sistem.getDefeatPoint;     d. pindah ke tujuan;
  //  e. keluar Dungeon L5 / Labirin: Sistem.resetParty + Sistem.clearCheckpoint;
  //  f. done/onComplete({ relocated:true, defeated:true }) tepat sekali.
  // Antrean ditahan selama pindah: ENTER_MAP dari Roaming.start baru diputar sesudah done (f).
  // P0 8.10: a sampai e dikerjakan di balik layar hitam UI.showDefeatNotice; f dan antrean menunggu layar itu selesai.
  function relocateAfterDefeat() {
    const sis = liveSistem();
    _holdPump += 1;
    let closed = null;
    let moved = false, shown = false, ended = false;
    const end = function () {
      if (!moved || !shown || ended) return;
      ended = true;
      try {
        if (closed) deliver(closed.s, closed.info); // f
      } finally {
        _holdPump -= 1;
      }
      pump();
    };
    const onShown = function () { shown = true; end(); };
    try {
      const from = currentMapRef();
      closed = finishTop(OUTCOME.DEFEAT, { relocated: true }, { defer: true }); // a + b
      let point = null;
      try {
        point = from.mapId ? sis.getDefeatPoint(from.mapId) : sis.getDefeatPoint(); // c
      } catch (err) {
        console.error("[Cerita] Sistem.getDefeatPoint gagal:", err);
        point = null;
      }
      if (point && point.mapType) {
        if (global.UI && typeof global.UI.showDefeatNotice === "function") global.UI.showDefeatNotice(point, onShown);
        else shown = true;
        moveToDefeatPoint(point); // d
        const leftDungeon = (from.mapType === "DUNGEON_L5" || from.mapType === "LABYRINTH") &&
          (!from.mapId || point.mapId !== from.mapId);
        if (leftDungeon) { // e
          if (typeof sis.resetParty === "function") sis.resetParty();
          if (typeof sis.clearCheckpoint === "function") sis.clearCheckpoint();
        }
        if (typeof sis.save === "function") sis.save();
      } else {
        shown = true;
        moveToScreen("TOWN");
      }
    } catch (err) {
      console.error("[Cerita] Gagal memindahkan pemain setelah kalah:", err);
      if (!isDefeatNoticeUp()) shown = true;
    }
    moved = true;
    end();
  }

  function isPlaceCardUp() {
    return Boolean(global.UI && typeof global.UI.isPlaceCardUp === "function" && global.UI.isPlaceCardUp());
  }

  function isDefeatNoticeUp() {
    return Boolean(global.UI && typeof global.UI.isDefeatNoticeUp === "function" && global.UI.isDefeatNoticeUp());
  }

  function execBattle(s, cmd) {
    const d = getDOM();
    if (d.choices) d.choices.innerHTML = "";
    if (d.next) d.next.hidden = true;
    _waitingInput = false;

    if (s.isPhase) {
      // Adegan fase bos diputar saat tempur dijeda; tempur kedua akan mematikan tempur yang sedang jalan.
      console.error("[Cerita] Perintah battle tidak boleh dipakai di adegan BOSS_PHASE:", s.arcId + "/" + s.sceneId);
      endScene(OUTCOME.ERROR);
      return;
    }

    const encounter = prepareEncounter(cmd);

    const handleResult = function (result, applied) {
      if (s.ended || cur !== s || _runToken !== s.token) return;
      s.inBattle = false;
      guard(s, "memproses hasil tempur", function () {
        onBattleResult(s, cmd, result, applied);
      });
    };

    if (global.Tempur && typeof global.Tempur.start === "function") {
      if (global.Sistem && !global.Sistem._isDummy && !global.Sistem.state) {
        // Tempur.start keluar diam-diam tanpa permainan aktif (callback tidak pernah dipanggil).
        if (s.startedWithRun) { endForRunEnd(); return; }
        console.error("[Cerita] battle: tidak ada permainan aktif, adegan dihentikan:", s.arcId + "/" + s.sceneId);
        toast("Tidak ada permainan aktif. Adegan dihentikan.", "warn");
        endScene(OUTCOME.ERROR);
        return;
      }
      s.inBattle = true;
      try {
        global.Tempur.start(encounter, handleResult);
      } catch (err) {
        s.inBattle = false;
        console.error("[Cerita] Tempur.start gagal:", err);
        if (isLive(s)) {
          toast("Pertempuran gagal dimulai. Adegan dihentikan.", "warn");
          endScene(OUTCOME.ERROR);
        }
      }
      return;
    }

    if (global.Sistem && !global.Sistem._isDummy) {
      // Permainan asli tanpa tempur.js: tidak ada hasil simulasi yang boleh masuk ke save.
      console.error("[Cerita] Modul tempur belum dimuat.");
      toast("Modul tempur belum dimuat. Adegan dihentikan.", "warn");
      endScene(OUTCOME.ERROR);
      return;
    }

    // Fallback Standalone Test (tanpa sistem.js dan tempur.js): hasil simulasi tidak menulis state.
    s.inBattle = true;
    addChoicePrompt(d, "Modul tempur.js belum dimuat. Pilih hasil simulasi untuk melanjutkan cerita:");
    const makeSimBtn = (label, outcome) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn choice-btn";
      b.textContent = label;
      b.addEventListener("click", () => handleResult({ outcome: outcome }));
      d.choices.appendChild(b);
    };
    makeSimBtn("Simulasi: Menang Pertempuran", "WIN");
    makeSimBtn("Simulasi: Kalah Pertempuran", "DEFEAT");
    makeSimBtn("Simulasi: Kabur", "FLEE");
  }

  // goto ROAMING (P0 Bab 4.2/4.3): roamingConfig hanya { mapType, floor, zone, mapId?, spawn? }.
  // Fungsi atau nama adegan di dalamnya diabaikan; adegan berikutnya dipicu lewat ENTER_MAP
  // yang dikirim Roaming.start ke Cerita.trigger (K3).
  function buildRoamingConfig(raw) {
    const st = getState();
    const src = (raw && typeof raw === "object") ? raw : {};
    if ("onTriggerScene" in src) {
      console.warn("[Cerita] goto: isian onTriggerScene sudah dihapus kontrak, diabaikan:", src.onTriggerScene);
    }
    const cfg = {
      floor: Number(src.floor) || (st.world && st.world.floor) || 1,
      zone: Number(src.zone) || (st.world && st.world.zone) || 1,
      mapType: typeof src.mapType === "string" ? src.mapType : "FLOOR",
      onExitTown: function () {
        if (global.Sistem && global.Sistem.state && global.Sistem.autoRefillPouch) global.Sistem.autoRefillPouch();
        switchScreen("TOWN");
      }
    };
    if (typeof src.mapId === "string" && src.mapId) cfg.mapId = cfg.customMapId = src.mapId;
    if (src.spawn) cfg.spawn = src.spawn;
    return cfg;
  }

  // goto (aturan C; keputusan pemilik PE-4b #5): SEEN dicatat, party adegan bubar, lalu
  // done/onComplete({ relocated:true }) dipanggil SEBELUM pindah tempat dan TANPA kembali ke layar
  // semula. Urutan ini menjaga callback ui.js lama (New Game: selalu switchScreen("TOWN")) dan
  // callback Roaming lama tetap aman: perpindahan di bawah ini yang menentukan layar akhir.
  function execGoto(s, cmd) {
    if (s.isPhase) {
      console.error("[Cerita] Perintah goto tidak boleh dipakai di adegan BOSS_PHASE:", s.arcId + "/" + s.sceneId);
      endScene(OUTCOME.ERROR);
      return;
    }
    if (s.startedWithRun && isRunEnded()) { endForRunEnd(); return; }
    const targetScreen = String(cmd.screen || "TOWN").toUpperCase();
    const roamCfg = targetScreen === "ROAMING" ? buildRoamingConfig(cmd.roamingConfig) : null;

    finishTop(OUTCOME.RELOCATED);

    if (targetScreen === "ROAMING") {
      if (global.Roaming && typeof global.Roaming.start === "function") {
        // Cerita memindahkan pemain ke lantai ini: catat sebagai lantai yang sudah dicapai (lewat Sistem).
        if (global.Sistem && global.Sistem.state && typeof global.Sistem.reachFloor === "function") {
          global.Sistem.reachFloor(roamCfg.floor);
        }
        roamCfg.openScreen = true; // layar berpindah di balik kartu tempat
        global.Roaming.start(roamCfg);
      } else {
        switchScreen("ROAMING");
        toast("Menuju eksplorasi (roaming.js belum dimuat).", "info");
      }
    } else {
      moveToScreen(targetScreen);
    }
    pump();
  }

  // goto ke layar non-ROAMING (TOWN = peta kota lewat ui.js, PE-5b). Dipakai juga kalah tanpa nextLose.
  function moveToScreen(targetScreen) {
    if (targetScreen === "TOWN" && global.Sistem && global.Sistem.state && typeof global.Sistem.autoRefillPouch === "function") {
      global.Sistem.autoRefillPouch();
    }
    if (global.Sistem && global.Sistem.state) saveSafe();
    switchScreen(targetScreen);
  }

  // --- Loop Eksekutor Utama ---
  // Galat di satu perintah menutup adegan (done/onComplete tetap terpanggil sekali, tanpa SEEN).
  function step(token) {
    const s = cur;
    try {
      runStep(token);
    } catch (err) {
      console.error("[Cerita] Galat saat menjalankan adegan " + (s && s.arcId) + "/" + (s && s.sceneId) + " perintah #" + (s && s.index) + ":", err);
      if (s && !s.ended && cur === s && s.token === token) {
        toast("Adegan dihentikan karena galat.", "warn");
        endScene(OUTCOME.ERROR);
      }
    }
  }

  // Perintah yang menahan adegan sambil memperlihatkan layar cerita.
  const SHOWING = ["narasi", "dialog", "choice", "puzzle", "notice"];

  function runStep(token) {
    const s = cur;
    if (!isLive(s, token)) return;
    if (s.startedWithRun && isRunEnded()) {
      endForRunEnd();
      return;
    }
    if (s.index >= s.commands.length) {
      endScene(OUTCOME.DONE);
      return;
    }

    const d = getDOM();
    const cmd = s.commands[s.index];
    if (!cmd || !cmd.type) {
      s.index += 1;
      step(token);
      return;
    }
    if (SHOWING.indexOf(cmd.type) !== -1) s.shown = true;

    switch (cmd.type) {
      case "bgm":
        playBGM(cmd.track);
        s.index += 1;
        step(token);
        break;

      case "sfx":
        playSFX(cmd.id || cmd.sfx);
        s.index += 1;
        step(token);
        break;

      case "bg":
        execBg(s, cmd);
        break;

      case "narasi":
        if (d.choices) d.choices.innerHTML = "";
        if (d.speaker) d.speaker.textContent = "";
        setPortrait(null);
        if (d.next) d.next.hidden = false;
        _waitingInput = true;
        typeText(cmd.text);
        break;

      case "dialog":
        if (d.choices) d.choices.innerHTML = "";
        if (d.speaker) d.speaker.textContent = cmd.speaker || "";
        setPortrait(cmd.portrait, cmd.speaker);
        if (d.next) d.next.hidden = false;
        _waitingInput = true;
        typeText(cmd.text);
        break;

      case "choice":
        renderChoices(s, cmd);
        break;

      case "setFlag":
        if (cmd.flags) applyFlagsInput(cmd.flags);
        else setFlag(cmd.key, cmd.val);
        s.index += 1;
        step(token);
        break;

      case "recruit":
        execRecruit(cmd);
        s.index += 1;
        step(token);
        break;

      case "setParty":
        execSetParty(cmd);
        s.index += 1;
        step(token);
        break;

      case "rest":
        execRest(s, cmd);
        s.index += 1;
        step(token);
        break;

      case "setSkin":
        execSetSkin(cmd);
        s.index += 1;
        step(token);
        break;

      case "quest":
        execQuest(cmd);
        s.index += 1;
        step(token);
        break;

      case "reward":
        execReward(cmd);
        s.index += 1;
        step(token);
        break;

      case "skipDays":
        execSkipDays(s, cmd);
        s.index += 1;
        step(token);
        break;

      case "setTime":
        execSetTime(cmd);
        s.index += 1;
        step(token);
        break;

      case "setPopulation":
        execSetPopulation(cmd);
        s.index += 1;
        step(token);
        break;

      case "notice":
        showNotice(s, cmd);
        break;

      case "battle":
        execBattle(s, cmd);
        break;

      case "puzzle":
        renderPuzzle(s, cmd);
        break;

      case "jump":
        jumpToScene(s, cmd.sceneId, cmd.arcId);
        break;

      case "goto":
        execGoto(s, cmd);
        break;

      default:
        console.warn("[Cerita] Perintah tidak dikenal:", cmd.type);
        s.index += 1;
        step(token);
        break;
    }
  }

  // --- Naskah Uji Mandiri (Standalone Test P0 Bab 5.2) ---
  function registerDemoStoryIfMissing() {
    global.AeternaStory = global.AeternaStory || {};
    if (!global.AeternaStory._demo) {
      global.AeternaStory._demo = {
        demo_full: [
          { type: "bgm", track: "town" },
          { type: "bg", id: "firstbell_plaza" },
          { type: "narasi", text: "6 November 2026. Lonceng Firstbell berdentang tiga kali, dan tombol keluar lenyap dari pandanganku." },
          { type: "sfx", id: "ui_click" },
          { type: "dialog", speaker: "Toma", portrait: "toma_serius", text: "Hei {name}, kau juga tidak bisa menemukan tombol log out?" },
          { type: "choice", options: [
            { label: "Periksa alun-alun dengan tenang", setFlag: { CALM_START: true }, trust: { charId: "toma", delta: 1 }, next: "demo_calm" },
            { label: "Langsung lari ke gerbang kota", stress: 6, next: "demo_rush" },
            { label: "Analisis pola lonceng [Syarat INS 10]", reqStat: { stat: "ins", min: 10 }, next: "demo_calm" }
          ]}
        ],
        demo_calm: [
          { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Jangan panik dulu. Kumpulkan informasi sebelum keluar gerbang." },
          { type: "recruit", charId: "toma" },
          { type: "setParty", charIds: ["sora", "toma"] },
          { type: "quest", action: "START", questId: "mq_z1_first_step", title: "Langkah Pertama di Firstbell" },
          { type: "reward", coins: 50, exp: 40, items: { potion: 1 } },
          { type: "puzzle", prompt: "Prasasti gerbang meminta simbol kuda-kuda dasar. Manakah yang benar?", hintMin: 5, answers: [
            { label: "Sihir Api", correct: false, wrongText: "Menara Aeterna tidak mengenal sihir." },
            { label: "Bilah & Keseimbangan", correct: true, next: "demo_end" }
          ]}
        ],
        demo_rush: [
          { type: "dialog", speaker: "Toma", portrait: "toma_terkejut", text: "Tunggu! Monster di luar gerbang tidak akan memberimu kesempatan kedua!" },
          { type: "jump", sceneId: "demo_calm" }
        ],
        demo_end: [
          { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Bagus! Ayo kembali ke alun-alun kota dan bersiap." },
          { type: "goto", screen: "TOWN" }
        ]
      };
    }
  }

  // ===========================================================================
  // Antrean pemicu (Cerita.trigger & Cerita.checkQuestTriggers)
  // ===========================================================================
  // Pemicu diproses satu per satu: pekerjaan berikutnya baru jalan bila tidak ada adegan aktif.
  // Pengecualian: BOSS_PHASE saat adegan sedang menunggu tempur → langsung diputar di atasnya.
  const TRIGGER_EVENTS = ["ENTER_MAP", "TALK_NPC", "OBJECT_USED", "BOSS_PHASE", "BATTLE_END", "QUEST_DONE"];
  const triggerQueue = [];
  let _pumping = false;
  let _holdPump = 0;

  function pump() {
    // Kartu tempat masih menutup layar: antrean dilanjutkan pemicu ENTER_MAP sesudah kartu terbuka (P0 5.10 B).
    if (_pumping || _holdPump > 0 || isPlaceCardUp()) return;
    _pumping = true;
    try {
      let guardCount = 0;
      while (!cur && sceneStack.length === 0 && triggerQueue.length && guardCount++ < 1000) {
        const job = triggerQueue.shift();
        try {
          job.run();
        } catch (err) {
          console.error("[Cerita.trigger] Pekerjaan pemicu gagal:", err);
          job.finish({ played: false, sceneId: null, seen: false, ended: OUTCOME.ERROR, error: true });
        }
      }
    } finally {
      _pumping = false;
    }
  }

  function isOnce(entry) {
    return entry.event === "QUEST_DONE" || entry.once !== false;
  }

  function matchTrigger(entry, event) {
    if (!entry || typeof entry !== "object" || !entry.sceneId) return false;
    if (entry.event !== event.type) return false;
    const m = entry.match;
    if (typeof m === "function") {
      // Bentuk lama (fungsi) tetap diterima.
      try { if (!m(event)) return false; } catch (_) { return false; }
    } else if (m && typeof m === "object") {
      const keys = Object.keys(m);
      for (let i = 0; i < keys.length; i++) {
        if (event[keys[i]] !== m[keys[i]]) return false;
      }
    }
    // reqFlag: "NAMA" = flag harus aktif, "!NAMA" = flag harus belum aktif (hasFlag menangani "!").
    if (entry.reqFlag && !hasFlag(entry.reqFlag)) return false;
    // once bawaannya true: adegan yang sudah SEEN_<sceneId> tidak diputar lagi.
    // Pemicu QUEST_DONE SELALU once (spesifikasi D), apa pun isian once-nya.
    if (isOnce(entry) && hasFlag("SEEN_" + entry.sceneId)) return false;
    return true;
  }

  function triggerList() {
    const list = global.AeternaStory && global.AeternaStory.triggers;
    return Array.isArray(list) ? list : [];
  }

  // Entri pertama yang cocok di daftar yang dipakai.
  function findTrigger(event) {
    if (!event || TRIGGER_EVENTS.indexOf(event.type) === -1) return null;
    // K1: sebelum game baru / muat, Sistem.state null; tidak ada cerita dan tidak ada tulisan.
    if (global.Sistem && !global.Sistem.state) return null;
    const list = triggerList();
    for (let i = 0; i < list.length; i++) {
      if (matchTrigger(list[i], event)) return list[i];
    }
    return null;
  }

  // Isian confirm: { text, yes, no } di pemicu: ditanyakan dulu lewat UI.confirm. "Tidak" = done({ played:false, declined:true })
  // tanpa mencatat SEEN, jadi bisa dicoba lagi. "Ya" = adegan diputar, info.confirmed = true. Tidak berlaku untuk
  // QUEST_DONE dan BOSS_PHASE (tidak dipicu tindakan pemain). Antrean ditahan selama pertanyaan tampil.
  function askTrigger(job, entry) {
    _holdPump += 1;
    global.UI.confirm(formatText(entry.confirm.text), once(function (yes) {
      _holdPump -= 1;
      if (yes) {
        const finish = job.finish;
        job.confirmed = true;
        job.finish = function (info) { finish(Object.assign({}, info, { confirmed: true })); };
        triggerQueue.unshift(job);
      } else {
        job.finish({ played: false, sceneId: entry.sceneId, seen: false, declined: true });
      }
      pump();
    }), { yes: entry.confirm.yes, no: entry.confirm.no });
  }

  function runTriggerJob(job, nested) {
    let entry = null;
    try { entry = findTrigger(job.event); } catch (err) {
      console.error("[Cerita.trigger] Gagal mencari pemicu:", err);
      entry = null;
    }
    if (!entry) {
      job.finish({ played: false, sceneId: null, seen: false });
      return;
    }
    const arcId = entry.arc || "arc1";
    const resolved = resolveScene(arcId, entry.sceneId);
    if (!resolved) {
      // Pemicu cocok tetapi naskahnya tidak ada: tidak ada adegan, tidak ada flag SEEN.
      console.warn("[Cerita.trigger] Naskah tidak ada:", arcId + "/" + entry.sceneId);
      job.finish({ played: false, sceneId: entry.sceneId, seen: false, missing: true });
      return;
    }
    const isPhase = job.event.type === "BOSS_PHASE";
    if (entry.confirm && !isPhase && !job.confirmed && global.UI && typeof global.UI.confirm === "function") {
      askTrigger(job, entry);
      return;
    }
    let prevScreen = null;
    try { prevScreen = getActiveScreen(); } catch (_) { prevScreen = null; }
    const begin = function () {
      startSession({
        kind: "TRIGGER",
        arcId: resolved.arcId,
        sceneId: resolved.sceneId,
        list: resolved.list,
        callback: job.finish,
        prevScreen: prevScreen,
        isPhase: isPhase,
        once: isOnce(entry),
        nested: Boolean(nested)
      });
    };
    if (!isPhase) {
      begin();
      return;
    }
    // Adegan fase bos (P0 5.10 D) dimulai di balik layar hitam. Cerita dihentikan sebelum layarnya gelap = adegan batal.
    const stops = _stops;
    _holdPump += 1;
    fadeBlack("PHASE", function () {
      _holdPump -= 1;
      if (stops !== _stops) {
        job.finish({ played: false, sceneId: entry.sceneId, seen: false, ended: OUTCOME.INTERRUPTED, interrupted: true });
        return undefined;
      }
      begin();
      return _bgReady;
    }, function () {});
  }

  // Pemicu QUEST_DONE pertama (urutan daftar) yang quest-nya ada di quests.completed, belum SEEN,
  // reqFlag terpenuhi, dan naskahnya ada. Berdasar keadaan save, jadi tetap jalan setelah dimuat ulang.
  function findQuestTrigger() {
    const st = global.Sistem && global.Sistem.state;
    if (!st || !st.quests || !Array.isArray(st.quests.completed)) return null;
    const completed = st.quests.completed;
    const list = triggerList();
    for (let i = 0; i < list.length; i++) {
      const entry = list[i];
      if (!entry || entry.event !== "QUEST_DONE") continue;
      for (let j = 0; j < completed.length; j++) {
        if (!matchTrigger(entry, { type: "QUEST_DONE", questId: completed[j] })) continue;
        const resolved = resolveScene(entry.arc || "arc1", entry.sceneId);
        if (!resolved) {
          console.warn("[Cerita] Naskah pemicu QUEST_DONE tidak ada:", (entry.arc || "arc1") + "/" + entry.sceneId);
          break;
        }
        return { entry: entry, resolved: resolved };
      }
    }
    return null;
  }

  function runQuestCheckJob(job) {
    let found = null;
    try { found = findQuestTrigger(); } catch (err) {
      console.error("[Cerita.checkQuestTriggers] Gagal mencari pemicu:", err);
      found = null;
    }
    const last = job.sceneIds.length ? job.sceneIds[job.sceneIds.length - 1] : null;
    if (!found) {
      job.finish({ played: job.sceneIds.length > 0, sceneId: last, sceneIds: job.sceneIds.slice(), seen: job.sceneIds.length > 0 });
      return;
    }
    let prevScreen = null;
    try { prevScreen = getActiveScreen(); } catch (_) { prevScreen = null; }
    startSession({
      kind: "TRIGGER",
      arcId: found.resolved.arcId,
      sceneId: found.resolved.sceneId,
      list: found.resolved.list,
      prevScreen: prevScreen,
      once: true,
      callback: once(function (info) {
        job.sceneIds.push(found.entry.sceneId);
        if (info && info.ended === OUTCOME.DONE && info.seen) {
          // Periksa lagi sebelum pemicu lain di antrean (pump dipanggil sesudah callback ini).
          triggerQueue.unshift(job);
          return;
        }
        // Berhenti: goto (relocated), kabur, kalah, galat, dihentikan, atau run berakhir.
        // Sisa adegan quest diputar pada pemanggilan checkQuestTriggers berikutnya.
        const out = Object.assign({}, info || {});
        out.played = true;
        out.sceneIds = job.sceneIds.slice();
        job.finish(out);
      })
    });
  }

  // --- Ekspor API Global: window.Cerita (P0 Bab 3.5) ---
  const Cerita = {
    // Cerita.play(arcId, sceneId, onComplete): memutar adegan langsung. onComplete(info) dipanggil
    // tepat sekali, KECUALI saat run Ironman berakhir di tengah adegan (lihat endForRunEnd).
    play: function (arcId, sceneId, onComplete) {
      bindEventsOnce();
      const cb = once(onComplete);

      const resolved = resolveScene(arcId, sceneId);
      if (!resolved) {
        toast("Naskah " + arcId + "/" + sceneId + " belum tersedia.", "warn");
        cb({ played: false, sceneId: sceneId || null, seen: false, missing: true });
        return false;
      }

      // Adegan lain masih jalan (#17): tutup dulu dengan rapi (tanpa SEEN), callback-nya tetap
      // dipanggil sekali dengan { interrupted:true }. Antrean ditahan agar tidak menyela adegan baru.
      if (cur || sceneStack.length) {
        console.warn("[Cerita] play dipanggil saat adegan lain berjalan; adegan lama dihentikan.");
        _holdPump += 1;
        try {
          const old = detachAll(OUTCOME.INTERRUPTED);
          old.forEach((s) => deliver(s, makeInfo(s, OUTCOME.INTERRUPTED, false)));
        } finally {
          _holdPump -= 1;
        }
      }

      startSession({
        kind: "PLAY",
        arcId: resolved.arcId,
        sceneId: resolved.sceneId,
        list: resolved.list,
        callback: cb
      });
      return true;
    },

    // Hentikan semua cerita: adegan aktif (dan tumpukannya) ditutup tanpa SEEN dengan
    // { interrupted:true }; pemicu yang masih antre selesai dengan { played:false, interrupted:true }.
    stop: function () {
      const sessions = detachAll(OUTCOME.INTERRUPTED);
      const jobs = triggerQueue.splice(0);
      sessions.forEach((s) => deliver(s, makeInfo(s, OUTCOME.INTERRUPTED, false)));
      jobs.forEach((j) => j.finish({ played: false, sceneId: null, seen: false, ended: OUTCOME.INTERRUPTED, interrupted: true }));
      pump();
    },

    isPlaying: function () {
      return Boolean(cur);
    },

    // FIX-3 (hanya membaca): apakah Cerita.trigger(event) akan memutar adegan sekarang? Dipakai tanda "!"
    // di peta. Tidak mencatat SEEN dan tidak mengubah antrean.
    hasReadyTrigger: function (event) {
      let entry = null;
      try { entry = findTrigger(event); } catch (_) { return false; }
      return Boolean(entry && hasScene(entry.arc || "arc1", entry.sceneId));
    },

    createPortraitFallback: createPortraitFallback,

    runSample: function (onComplete) {
      registerDemoStoryIfMissing();
      return Cerita.play("_demo", "demo_full", onComplete);
    },

    // Cerita.trigger(event, done) (P0 Bab 3.5, 4.2, 4.3; K3, K4): cari pemicu pertama yang cocok di
    // AeternaStory.triggers, putar adegannya, catat SEEN (aturan G), kembali ke layar semula, lalu
    // done(info) TEPAT SATU KALI di semua jalur. Tanpa pemicu cocok: done({ played:false }).
    trigger: function (event, done) {
      bindEventsOnce();
      const job = { event: event || {}, finish: once(done) };
      if (job.event.type === "BOSS_PHASE" && cur && cur.inBattle && !cur.ended) {
        // Tumpukan adegan: tempur ini dimulai adegan lain yang sedang menunggu hasilnya.
        try {
          runTriggerJob(job, true);
        } catch (err) {
          console.error("[Cerita.trigger] Adegan fase bos gagal:", err);
          job.finish({ played: false, sceneId: null, seen: false, ended: OUTCOME.ERROR, error: true });
        }
        return;
      }
      job.run = function () { runTriggerJob(job, false); };
      triggerQueue.push(job);
      pump();
    },

    // Cerita.checkQuestTriggers(done) (spesifikasi D): putar adegan QUEST_DONE yang quest-nya sudah
    // selesai dan adegannya belum SEEN, satu per satu sampai habis, lalu done(info) tepat sekali.
    // Dipanggil Roaming (PE-6), BUKAN oleh mesin ini.
    checkQuestTriggers: function (done) {
      bindEventsOnce();
      const job = { finish: once(done), sceneIds: [] };
      job.run = function () { runQuestCheckJob(job); };
      triggerQueue.push(job);
      pump();
    }
  };

  global.Cerita = Cerita;

  // ===========================================================================
  // Tombol uji PE-4c (panel TES). Adegan uji BUKAN bagian naskah resmi: arc "_uji_pe4c".
  // ===========================================================================
  const TEST_ARC = "_uji_pe4c";

  function registerTestScenes() {
    global.AeternaStory = global.AeternaStory || {};
    if (global.AeternaStory[TEST_ARC]) return;
    global.AeternaStory[TEST_ARC] = {
      notice: [
        { type: "bg", id: "black" },
        { type: "narasi", text: "[Uji PE-4c] Berikutnya: notice. Layar gelap penuh, kotak dialog dan potret hilang." },
        { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Potret ini harus hilang saat notice tampil." },
        { type: "notice", title: "Tiga Hari Kemudian", text: "Hujan turun sejak pagi.\nKetuk di mana saja untuk lanjut." },
        { type: "notice", questId: "mq_z1_labyrinth_l10" },
        { type: "dialog", speaker: "Makoto", portrait: "makoto_senyum", text: "Notice selesai. Potret Makoto selalu _normal (satu ekspresi)." },
        { type: "dialog", speaker: "Toma", portrait: "toma_marah", text: "Ekspresi 'marah' tidak ada: potret harus jatuh ke toma_normal." }
      ],
      skip_days: [
        { type: "narasi", text: "[Uji PE-4c] Catat tanggal di HUD, lalu ketuk. Hari akan maju 3 tanpa pemulihan HP/FP." },
        { type: "skipDays", days: 3 },
        { type: "narasi", text: "Tanggal di HUD harus maju 3 hari. HP/FP tidak berubah." }
      ],
      time_day: [{ type: "setTime", time: "DAY" }, { type: "narasi", text: "[Uji] Waktu dunia: siang." }],
      time_dusk: [{ type: "setTime", time: "DUSK" }, { type: "narasi", text: "[Uji] Waktu dunia: senja." }],
      time_night: [{ type: "setTime", time: "NIGHT" }, { type: "narasi", text: "[Uji] Waktu dunia: malam." }],
      bgm_none: [
        { type: "bgm", track: "town" },
        { type: "narasi", text: "[Uji PE-4c] Musik kota berbunyi. Ketuk: musik harus memudar sekitar 1 detik lalu diam." },
        { type: "bgm", track: "none" },
        { type: "narasi", text: "Musik sudah berhenti. Tidak ada galat file 'none'." }
      ],
      defeat: [
        { type: "narasi", text: "[Uji PE-4c] Tempur yang hampir pasti kalah, tanpa nextLose. Biarkan party tumbang." },
        { type: "battle", encounter: { isBoss: false, canFlee: false, enemies: [
          { archetypeId: "arch_beast", level: 40, customName: "Serigala Uji (Sangat Kuat)" },
          { archetypeId: "arch_beast", level: 40, customName: "Serigala Uji (Sangat Kuat)" }
        ] } },
        { type: "narasi", text: "Baris ini hanya muncul bila MENANG. Bila kalah, kau harus sudah dipindah ke titik aman." }
      ]
    };
  }

  function playTestScene(sceneId, needsRun) {
    const panel = document.getElementById("dev-panel");
    if (panel) panel.hidden = true;
    if (needsRun && global.Sistem && !global.Sistem._isDummy && !global.Sistem.state) {
      toast("Mulai game baru atau muat save dulu.", "warn");
      return;
    }
    registerTestScenes();
    let prev = null;
    try { prev = getActiveScreen(); } catch (_) { prev = null; }
    if (prev === "STORY" || prev === "BATTLE") prev = null;
    Cerita.play(TEST_ARC, sceneId, function (info) {
      if (info && info.relocated) return;
      switchScreen(prev || "TOWN");
    });
  }

  function registerDevActions() {
    if (!global.UI || typeof global.UI.registerDevAction !== "function") return;
    global.UI.registerDevAction("PE-4c: notice + potret", function () { playTestScene("notice", false); });
    global.UI.registerDevAction("PE-4c: skipDays 3", function () { playTestScene("skip_days", true); });
    // Uji cahaya peta di HP: lewat adegan uji berisi setTime (setTimeOfDay hanya dipanggil naskah).
    global.UI.registerDevAction("Waktu: siang", function () { playTestScene("time_day", true); });
    global.UI.registerDevAction("Waktu: senja", function () { playTestScene("time_dusk", true); });
    global.UI.registerDevAction("Waktu: malam", function () { playTestScene("time_night", true); });
    global.UI.registerDevAction("PE-4c: bgm none (memudar)", function () { playTestScene("bgm_none", false); });
    global.UI.registerDevAction("PE-4c: kalah tanpa nextLose", function () { playTestScene("defeat", true); });
  }

  // ui.js dimuat sesudah file ini (defer): daftarkan tombol setelah semua skrip siap.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", registerDevActions);
  } else {
    setTimeout(registerDevActions, 0);
  }
})(window);
