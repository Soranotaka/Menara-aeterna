/**
 * Menara Aeterna PWA (v3.0) — Visual Novel & Story Runner Engine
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

  const DEFAULT_ROSTER_STUBS = {
    shiori:  { name: "Shiori",  stats: { might: 3, agi: 7, end: 4, ins: 7, res: 4 }, maxHp: 100, maxFp: 8, skills: { shiori_lunge: 1 } },
    toma:    { name: "Toma",    stats: { might: 7, agi: 4, end: 6, ins: 3, res: 5 }, maxHp: 130, maxFp: 8, skills: { toma_smash: 1 } },
    nata:    { name: "Nata",    stats: { might: 5, agi: 5, end: 7, ins: 4, res: 5 }, maxHp: 135, maxFp: 8, skills: { nata_guard: 1 } },
    kensei:  { name: "Kensei",  stats: { might: 6, agi: 5, end: 5, ins: 6, res: 5 }, maxHp: 120, maxFp: 9, skills: { kensei_order: 1 } },
    aoi:     { name: "Aoi",     stats: { might: 3, agi: 5, end: 5, ins: 6, res: 7 }, maxHp: 105, maxFp: 10, skills: { aoi_patch: 1 } },
    kite:    { name: "Kite",    stats: { might: 4, agi: 7, end: 4, ins: 7, res: 4 }, maxHp: 100, maxFp: 8, skills: { kite_scan: 1 } },
    bento:   { name: "Bento",   stats: { might: 5, agi: 4, end: 6, ins: 5, res: 6 }, maxHp: 125, maxFp: 9, skills: { bento_ration: 1 } },
    akane:   { name: "Akane",   stats: { might: 7, agi: 4, end: 6, ins: 5, res: 4 }, maxHp: 125, maxFp: 8, skills: { akane_shatter: 1 } }
  };

  let dom = null;
  let _playing = false;
  let _runToken = 0;
  let _arcId = null;
  let _sceneId = null;
  let _commands = [];
  let _index = 0;
  let _onComplete = null;
  let _startedWithRun = false; // adegan dimulai saat Sistem.state ada (bukan uji mandiri tanpa permainan)

  let _typeTimer = null;
  let _typeOnDone = null; // callback ketikan yang belum jalan (mis. tombol jawaban teka-teki)
  let _isTyping = false;
  let _fullText = "";
  let _waitingInput = false;
  let _bound = false;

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

  function getState() {
    if (global.Sistem && global.Sistem.state) return global.Sistem.state;
    // Fallback state mandiri jika cerita_engine.js diuji tanpa sistem.js maupun ui.js
    if (!global._AeternaFallbackState) {
      global._AeternaFallbackState = {
        meta: { version: "3.0", mode: "STANDARD", autoTiming: false, savedAt: Date.now() },
        world: {
          day: 1, zone: 1, floor: 1, highestFloor: 1, locationType: "TOWN",
          population: 10000, coins: 150, stress: 0, activeArc: "arc1",
          activeParty: ["sora"], activeDossier: null,
          unlockedMiniDungeons: [], clearedDungeons: []
        },
        roster: {
          sora: {
            id: "sora", name: "Soranotaka", alive: true, recruited: true,
            lv: 1, exp: 0, statPoints: 0, sp: 1, hp: 120, maxHp: 120, fp: 8, maxFp: 8,
            stance: "BALANCED", leftHand: "FREE_HAND",
            stats: { might: 5, agi: 5, end: 5, ins: 6, res: 5 },
            skills: { sora_thrust: 1 },
            equip: { weapon: "wpn_z1_c_sword", offhand: null, armor: "arm_z1_c_vest", acc: null }
          }
        },
        inventory: {
          pouch: { potion: 4, high_potion: 0, antidote: 2, bandage: 2, smoke_bomb: 0 },
          storage: { potion: 0, high_potion: 0, antidote: 0, bandage: 0, smoke_bomb: 0 },
          materials: { mat_z1_u: 0, mat_z1_e: 0, mat_z1_l: 0 },
          gearBag: [], unappraised: []
        },
        quests: { active: [], completed: [] },
        flags: {}
      };
    }
    return global._AeternaFallbackState;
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
    } else {
      const st = getState();
      st.flags = st.flags || {};
      st.flags[key] = val;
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
      .replace(/\{name\}/g, (sora && sora.name) || "Soranotaka")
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

  function setBackground(bgId) {
    const d = getDOM();
    if (!d.bg) return;
    const id = String(bgId || "town");
    d.bg.dataset.bg = id;

    const fallbackGradient = BG_THEMES[id]
      || BG_THEMES[id.split("_")[0]]
      || "radial-gradient(circle at 50% 25%, #312638 0%, #16121d 58%, #0a080e 100%)";

    // Terapkan latar prosedural dulu agar transisi instan & bebas kedip
    d.bg.style.backgroundImage = fallbackGradient;
    d.bg.style.backgroundSize = "cover";
    d.bg.style.backgroundPosition = "center";

    // Coba muat gambar aset jika tersedia; bila 404 tetap pakai gradien prosedural
    const imgPath = "assets/bg/" + id + ".webp";
    const probe = new Image();
    const token = _runToken;
    probe.onload = function () {
      if (token === _runToken && d.bg && d.bg.dataset.bg === id) {
        d.bg.style.backgroundImage = 'linear-gradient(180deg, rgba(11,9,13,0.18), rgba(11,9,13,0.75)), url("' + imgPath + '")';
      }
    };
    probe.onerror = function () { /* fallback gradien sudah aktif */ };
    probe.src = imgPath;
  }

  function setPortrait(portraitId, speakerName) {
    const d = getDOM();
    if (!d.portrait) return;
    if (!portraitId) {
      d.portrait.hidden = true;
      d.portrait.removeAttribute("src");
      d.portrait.alt = "";
      return;
    }

    const fallbackSrc = createPortraitFallback(portraitId, speakerName);
    const assetSrc = "assets/portraits/" + portraitId + ".webp";

    d.portrait.alt = speakerName || portraitId;
    d.portrait.hidden = false;
    d.portrait.onerror = function () {
      d.portrait.onerror = null;
      d.portrait.src = fallbackSrc;
    };
    d.portrait.src = assetSrc;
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
    if (!_playing) return;
    if (_isTyping) {
      finishTypewriterNow();
      return;
    }
    if (_waitingInput) {
      _waitingInput = false;
      playSFX("ui_click");
      _index += 1;
      step(_runToken);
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
      if (!_playing) return;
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

  function jumpToScene(sceneId, explicitArcId) {
    const resolved = resolveScene(explicitArcId || _arcId, sceneId);
    if (!resolved) {
      toast("Adegan tidak ditemukan: " + sceneId, "warn");
      finishScene();
      return;
    }
    _arcId = resolved.arcId;
    _sceneId = resolved.sceneId;
    _commands = resolved.list;
    _index = 0;
    const st = getState();
    if (st.world) st.world.activeArc = _arcId;
    step(_runToken);
  }

  // Run Ironman berakhir (P0 Bab 2.2 butir 5): hentikan adegan dan antrean pemicu tanpa memanggil
  // onComplete/done, agar tidak ada setFlag SEEN, perintah lanjutan, atau roaming yang dilanjutkan.
  function abortForRunEnd() {
    _runToken += 1;
    clearTypewriter();
    _playing = false;
    _waitingInput = false;
    _onComplete = null;
    _commands = [];
    _index = 0;
    const d = getDOM();
    if (d.choices) d.choices.innerHTML = "";
    triggerQueue.length = 0;
    triggerBusy = false;
  }

  // Sistem ada tetapi state-nya null di tengah adegan = run sudah berakhir.
  function isRunEnded() {
    return Boolean(global.Sistem && !global.Sistem._isDummy && !global.Sistem.state);
  }

  function finishScene() {
    clearTypewriter();
    _playing = false;
    _waitingInput = false;
    const cb = _onComplete;
    _onComplete = null;
    if (typeof cb === "function") cb();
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

  function applyStress(delta) {
    const num = Number(delta);
    if (!num) return;
    const st = getState();
    if (!st.world) return;
    st.world.stress = clamp((st.world.stress || 0) + num, 0, 100);
    toast("Stres " + (num > 0 ? "+" + num : num) + " (" + st.world.stress + "/100)", num > 0 ? "warn" : "success");
    updateHUD();
  }

  function applyTrust(trustSpec) {
    if (!trustSpec) return;
    const list = Array.isArray(trustSpec) ? trustSpec : [trustSpec];
    const st = getState();
    st.roster = st.roster || {};
    list.forEach((item) => {
      if (!item || !item.charId) return;
      const ch = ensureCharacter(item.charId);
      const d = Number(item.delta || 0);
      ch.trust = Math.max(0, (ch.trust || 0) + d);
      toast("Kepercayaan " + ch.name + " " + (d >= 0 ? "+" + d : d), d >= 0 ? "success" : "warn");
    });
  }

  function ensureCharacter(charId) {
    const st = getState();
    st.roster = st.roster || {};
    if (!st.roster[charId]) {
      const stub = DEFAULT_ROSTER_STUBS[charId] || {
        name: charId.charAt(0).toUpperCase() + charId.slice(1),
        stats: { might: 5, agi: 5, end: 5, ins: 5, res: 5 },
        maxHp: 110, maxFp: 8, skills: {}
      };
      st.roster[charId] = {
        id: charId,
        name: stub.name,
        alive: true,
        recruited: false,
        trust: 1,
        lv: 1, exp: 0, statPoints: 0, sp: 1,
        hp: stub.maxHp, maxHp: stub.maxHp,
        fp: stub.maxFp, maxFp: stub.maxFp,
        stats: Object.assign({}, stub.stats),
        skills: Object.assign({}, stub.skills),
        equip: { weapon: null, offhand: null, armor: null, acc: null }
      };
    }
    return st.roster[charId];
  }

  function execRecruit(cmd) {
    if (!cmd.charId) return;
    // Rekrut dicatat oleh Sistem (P0 Bab 3.5: hanya Sistem yang menulis state).
    if (global.Sistem && global.Sistem.state && typeof global.Sistem.recruitCompanion === "function") {
      const res = global.Sistem.recruitCompanion(cmd.charId);
      if (res && res.ok) {
        updateHUD();
        return;
      }
      console.warn("[Cerita] recruitCompanion gagal untuk", cmd.charId, res && res.message);
      return;
    }
    const ch = ensureCharacter(cmd.charId);
    ch.recruited = true;
    ch.alive = true;
    toast(ch.name + " bergabung sebagai Companion!", "success");
    saveSafe();
    updateHUD();
  }

  function execSetParty(cmd) {
    const st = getState();
    const ids = Array.isArray(cmd.charIds) ? cmd.charIds.slice(0, 4) : ["sora"];
    const valid = [];
    ids.forEach((id) => {
      const ch = ensureCharacter(id);
      if (id !== "sora") ch.recruited = true;
      if (ch.alive !== false && valid.indexOf(id) === -1) valid.push(id);
    });
    if (valid.length === 0) valid.push("sora");
    st.world.activeParty = valid;
    const names = valid.map((id) => (st.roster[id] && st.roster[id].name) || id).join(", ");
    toast("Party aktif: " + names, "info");
    saveSafe();
    updateHUD();
  }

  function execQuest(cmd) {
    const action = String(cmd.action || "START").toUpperCase();
    const qid = cmd.questId;
    if (!qid) return;

    if (action === "START" && global.Sistem && typeof global.Sistem.startQuest === "function") {
      global.Sistem.startQuest(qid);
      toast("Quest dimulai: " + (cmd.title || qid), "info");
      return;
    }
    if (action === "COMPLETE" && global.Sistem && typeof global.Sistem.completeQuest === "function") {
      global.Sistem.completeQuest(qid);
      toast("Quest selesai: " + (cmd.title || qid), "success");
      return;
    }

    const st = getState();
    st.quests = st.quests || { active: [], completed: [] };
    if (action === "START") {
      const exists = st.quests.active.some((q) => q.id === qid) || st.quests.completed.indexOf(qid) !== -1;
      if (!exists) {
        st.quests.active.push({
          id: qid,
          type: cmd.questType || (qid.startsWith("brd_") ? "BOARD" : qid.startsWith("bq_") ? "BOND" : "MAIN"),
          progress: 0,
          target: Number(cmd.target || 1)
        });
        toast("Quest baru: " + (cmd.title || qid), "info");
      }
    } else if (action === "COMPLETE") {
      st.quests.active = st.quests.active.filter((q) => q.id !== qid);
      if (st.quests.completed.indexOf(qid) === -1) st.quests.completed.push(qid);
      toast("Quest selesai: " + (cmd.title || qid), "success");
    } else if (action === "PROGRESS") {
      const found = st.quests.active.find((q) => q.id === qid);
      if (found) {
        found.progress = Math.min(found.target, (found.progress || 0) + Number(cmd.delta || 1));
        toast("Progres quest: " + found.progress + "/" + found.target, "info");
      }
    }
    saveSafe();
  }

  function execReward(cmd) {
    const st = getState();
    const parts = [];

    if (cmd.coins) {
      const c = Number(cmd.coins);
      st.world.coins = Math.max(0, (st.world.coins || 0) + c);
      parts.push((c >= 0 ? "+" : "") + c + " Koin");
    }

    if (cmd.exp) {
      const e = Number(cmd.exp);
      if (global.Sistem && typeof global.Sistem.addExp === "function") {
        global.Sistem.addExp(e, Boolean(cmd.isPartyBattle || (st.world.activeParty && st.world.activeParty.length > 1)));
      } else {
        const sora = st.roster && st.roster.sora;
        if (sora) {
          sora.exp = (sora.exp || 0) + e;
          while (sora.exp >= 200 * sora.lv && sora.lv < 100) {
            sora.exp -= 200 * sora.lv;
            sora.lv += 1;
            sora.statPoints = (sora.statPoints || 0) + 3;
            sora.sp = (sora.sp || 0) + 1;
          }
        }
      }
      parts.push("+" + e + " EXP");
    }

    if (cmd.items) {
      const inv = st.inventory || (st.inventory = { pouch: {}, storage: {}, materials: {}, gearBag: [], unappraised: [] });
      const entries = [];
      if (Array.isArray(cmd.items)) {
        cmd.items.forEach((it) => {
          if (typeof it === "string") entries.push([it, 1]);
          else if (it && it.id) entries.push([it.id, Number(it.qty || it.count || 1)]);
        });
      } else if (typeof cmd.items === "object") {
        Object.keys(cmd.items).forEach((k) => entries.push([k, Number(cmd.items[k] || 1)]));
      }

      entries.forEach(([id, qty]) => {
        if (id.startsWith("mat_")) {
          inv.materials[id] = (inv.materials[id] || 0) + qty;
        } else if (id in (inv.storage || {}) || id in (inv.pouch || {})) {
          inv.storage[id] = (inv.storage[id] || 0) + qty;
        } else {
          inv.materials[id] = (inv.materials[id] || 0) + qty;
        }
        parts.push(id + " x" + qty);
      });
    }

    if (cmd.gear && Array.isArray(cmd.gear)) {
      st.inventory.gearBag = st.inventory.gearBag || [];
      cmd.gear.forEach((g) => {
        st.inventory.gearBag.push(Object.assign({ uid: "g_" + Date.now() + "_" + Math.floor(Math.random() * 999) }, g));
        parts.push(g.name || g.baseId || "Gear");
      });
    }

    if (parts.length) toast("Hadiah: " + parts.join(", "), "success");
    saveSafe();
    updateHUD();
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

  function renderChoices(cmd, token) {
    const d = getDOM();
    if (!d.choices) return;
    d.choices.innerHTML = "";
    if (d.next) d.next.hidden = true;
    _waitingInput = false;

    if (cmd.prompt && d.text) {
      d.text.textContent = formatText(cmd.prompt);
    }

    const options = Array.isArray(cmd.options) ? cmd.options : [];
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
        if (token !== _runToken || !check.ok) return;
        playSFX("ui_click");
        d.choices.innerHTML = "";

        if (opt.setFlag) applyFlagsInput(opt.setFlag);
        if (opt.stress) applyStress(opt.stress);
        if (opt.trust) applyTrust(opt.trust);
        if (opt.reward) execReward(opt.reward);

        if (opt.next) {
          jumpToScene(opt.next);
        } else {
          _index += 1;
          step(token);
        }
      });

      d.choices.appendChild(btn);
    });
  }

  // --- Teka-teki (Puzzle) ---
  function renderPuzzle(cmd, token) {
    const d = getDOM();
    if (!d.choices) return;
    d.choices.innerHTML = "";
    if (d.next) d.next.hidden = true;
    _waitingInput = false;

    if (d.speaker) d.speaker.textContent = cmd.speaker || "Teka-teki";
    const hintStat = cmd.hintStat || "ins";
    const statVal = getCharStat(hintStat, "sora");
    const hintMin = Number(cmd.hintMin || 6);
    const showHint = statVal >= hintMin;

    let promptText = formatText(cmd.prompt || "Pecahkan teka-teki ini.");
    if (showHint) {
      const hintLine = cmd.hintText
        ? formatText(cmd.hintText)
        : "Naluri Insight-mu (" + statVal + ") menyorot detail tersembunyi pada mekanisme ini.";
      promptText += "\n\n[Petunjuk " + hintStat.toUpperCase() + " " + statVal + "] " + hintLine;
    }

    typeText(promptText, function () {
      if (token !== _runToken) return;
      const answers = Array.isArray(cmd.answers) ? cmd.answers : [];
      answers.forEach((ans) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn choice-btn";
        const hintTag = (showHint && ans.correct && !cmd.hintText) ? " ★" : "";
        btn.textContent = formatText(ans.label) + hintTag;

        btn.addEventListener("click", function () {
          if (token !== _runToken) return;
          if (ans.correct) {
            playSFX("parry_perfect");
            toast("Teka-teki terpecahkan!", "success");
            d.choices.innerHTML = "";
            if (ans.setFlag) applyFlagsInput(ans.setFlag);
            if (ans.next) {
              jumpToScene(ans.next);
            } else {
              _index += 1;
              step(token);
            }
          } else {
            playSFX("hit");
            if (ans.stress) applyStress(ans.stress);
            else toast(ans.wrongText || "Belum tepat. Coba periksa kembali.", "warn");
            if (ans.next) {
              d.choices.innerHTML = "";
              jumpToScene(ans.next);
            } else {
              btn.disabled = true;
            }
          }
        });

        d.choices.appendChild(btn);
      });
    });
  }

  // --- Pertempuran Terintegrasi (Battle) ---
  function execBattle(cmd, token) {
    const d = getDOM();
    if (d.choices) d.choices.innerHTML = "";
    if (d.next) d.next.hidden = true;
    _waitingInput = false;

    // `applied` = nilai balik Sistem.applyBattleResult; hasil sudah diterapkan oleh Tempur (K2).
    // Di sini hanya pesan & alur cerita, tanpa menerapkan hasil lagi.
    const handleResult = function (result, applied) {
      if (token !== _runToken) return;
      const res = result || { outcome: "WIN" };
      const st = getState();

      if (applied && applied.gameOver) {
        // Mode Ironman/Aeterna: save sudah dihapus dan state dikosongkan Sistem. Cerita berhenti total:
        // tanpa onComplete, tanpa SEEN, tanpa perintah berikutnya, tanpa melanjutkan roaming.
        abortForRunEnd();
        switchScreen("TITLE");
        return;
      }

      if (applied && applied.message && res.outcome !== "DEFEAT") {
        toast(applied.message, res.outcome === "WIN" ? "success" : "warn");
      }
      updateHUD();

      if (res.outcome === "WIN") {
        switchScreen("STORY");
        if (cmd.nextWin) jumpToScene(cmd.nextWin);
        else { _index += 1; step(token); }
        return;
      }

      if (res.outcome === "FLEE" && (cmd.nextFlee || cmd.nextLose)) {
        switchScreen("STORY");
        jumpToScene(cmd.nextFlee || cmd.nextLose);
        return;
      }

      // DEFEAT
      if (cmd.nextLose) {
        switchScreen("STORY");
        jumpToScene(cmd.nextLose);
        return;
      }

      if (isRunEnded()) {
        // Run sudah diakhiri Sistem (state null): berhenti total, tanpa onComplete/SEEN/roaming.
        abortForRunEnd();
        switchScreen("TITLE");
      } else if (st.meta && st.meta.mode === "IRONMAN") {
        toast("Mode Aeterna: Sora gugur. Perjalanan berakhir.", "danger");
        finishScene();
        switchScreen("TITLE");
      } else {
        // Pemulihan HP/FP saat kalah ditangani Sistem.applyBattleResult; ini hanya untuk mode uji tanpa Sistem.
        if (!applied) {
          const sora = st.roster && st.roster.sora;
          if (sora) { sora.hp = sora.maxHp; sora.fp = sora.maxFp; }
          toast("Kalah bertempur. Kembali ke Kota Aman.", "warn");
        }
        finishScene();
        switchScreen("TOWN");
      }
    };

    if (global.Tempur && typeof global.Tempur.start === "function") {
      switchScreen("BATTLE");
      global.Tempur.start(cmd.encounter || {}, handleResult);
      return;
    }

    // Fallback Standalone Test jika tempur.js belum dimuat
    if (d.speaker) d.speaker.textContent = "Pertempuran (Mode Uji)";
    if (d.text) d.text.textContent = "Modul tempur.js belum dimuat. Pilih hasil simulasi untuk melanjutkan cerita:";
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
  }

  // goto ROAMING (P0 Bab 4.2/4.3): roamingConfig hanya { floor, zone, mapType, mapId? }.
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
        if (global.Sistem && global.Sistem.autoRefillPouch) global.Sistem.autoRefillPouch();
        switchScreen("TOWN");
      }
    };
    if (typeof src.mapId === "string" && src.mapId) cfg.customMapId = src.mapId;
    return cfg;
  }

  // --- Loop Eksekutor Utama ---
  // Galat di satu perintah menutup adegan (onComplete tetap terpanggil sekali), tidak membuat cerita macet.
  function step(token) {
    try {
      runStep(token);
    } catch (err) {
      console.error("[Cerita] Galat saat menjalankan adegan " + _arcId + "/" + _sceneId + " perintah #" + _index + ":", err);
      if (token === _runToken && _playing) {
        toast("Adegan dihentikan karena galat.", "warn");
        finishScene();
      }
    }
  }

  function runStep(token) {
    if (token !== _runToken || !_playing) return;
    if (_startedWithRun && isRunEnded()) {
      abortForRunEnd();
      return;
    }
    if (_index >= _commands.length) {
      finishScene();
      return;
    }

    const d = getDOM();
    const cmd = _commands[_index];
    if (!cmd || !cmd.type) {
      _index += 1;
      step(token);
      return;
    }

    switch (cmd.type) {
      case "bgm":
        playBGM(cmd.track);
        _index += 1;
        step(token);
        break;

      case "sfx":
        playSFX(cmd.id || cmd.sfx);
        _index += 1;
        step(token);
        break;

      case "bg":
        setBackground(cmd.id);
        _index += 1;
        step(token);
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
        renderChoices(cmd, token);
        break;

      case "setFlag":
        if (cmd.flags) applyFlagsInput(cmd.flags);
        else setFlag(cmd.key, cmd.val);
        _index += 1;
        step(token);
        break;

      case "recruit":
        execRecruit(cmd);
        _index += 1;
        step(token);
        break;

      case "setParty":
        execSetParty(cmd);
        _index += 1;
        step(token);
        break;

      case "quest":
        execQuest(cmd);
        _index += 1;
        step(token);
        break;

      case "reward":
        execReward(cmd);
        _index += 1;
        step(token);
        break;

      case "battle":
        execBattle(cmd, token);
        break;

      case "puzzle":
        renderPuzzle(cmd, token);
        break;

      case "jump":
        jumpToScene(cmd.sceneId, cmd.arcId);
        break;

      case "goto": {
        const targetScreen = String(cmd.screen || "TOWN").toUpperCase();
        finishScene();
        if (targetScreen === "ROAMING") {
          switchScreen("ROAMING");
          if (global.Roaming && typeof global.Roaming.start === "function") {
            const roamCfg = buildRoamingConfig(cmd.roamingConfig);
            // Cerita memindahkan pemain ke lantai ini: catat sebagai lantai yang sudah dicapai (lewat Sistem).
            if (global.Sistem && global.Sistem.state && typeof global.Sistem.reachFloor === "function") {
              global.Sistem.reachFloor(roamCfg.floor);
            }
            global.Roaming.start(roamCfg);
          } else {
            toast("Menuju eksplorasi (roaming.js belum dimuat).", "info");
          }
        } else {
          if (targetScreen === "TOWN" && global.Sistem && typeof global.Sistem.autoRefillPouch === "function") {
            global.Sistem.autoRefillPouch();
          }
          saveSafe();
          switchScreen(targetScreen);
        }
        break;
      }

      default:
        console.warn("[Cerita] Perintah tidak dikenal:", cmd.type);
        _index += 1;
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
          { type: "puzzle", prompt: "Prasasti gerbang meminta simbol kuda-kuda dasar. Manakah yang benar?", hintStat: "ins", hintMin: 5, answers: [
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

  // --- Ekspor API Global: window.Cerita (P0 Bab 3.5) ---
  const Cerita = {
    play: function (arcId, sceneId, onComplete) {
      bindEventsOnce();
      clearTypewriter();
      _runToken += 1;

      const resolved = resolveScene(arcId, sceneId);
      if (!resolved) {
        toast("Naskah " + arcId + "/" + sceneId + " belum tersedia.", "warn");
        if (typeof onComplete === "function") onComplete();
        return false;
      }

      if (global.Roaming && typeof global.Roaming.pause === "function") {
        try { global.Roaming.pause(); } catch (_) { /* ignore */ }
      }

      _playing = true;
      _arcId = resolved.arcId;
      _sceneId = resolved.sceneId;
      _commands = resolved.list;
      _index = 0;
      _onComplete = typeof onComplete === "function" ? onComplete : null;
      _startedWithRun = Boolean(global.Sistem && global.Sistem.state);

      const st = getState();
      if (st.world) st.world.activeArc = _arcId;

      switchScreen("STORY");
      step(_runToken);
      return true;
    },

    stop: function () {
      _runToken += 1;
      clearTypewriter();
      _playing = false;
      _waitingInput = false;
      _onComplete = null;
    },

    isPlaying: function () {
      return _playing;
    },

    createPortraitFallback: createPortraitFallback,

    runSample: function (onComplete) {
      registerDemoStoryIfMissing();
      return Cerita.play("_demo", "demo_full", onComplete);
    },

    trigger: function (event, done) {
      triggerQueue.push({ event: event || {}, done: once(done) });
      if (!triggerBusy) runNextTrigger();
    }
  };

  // --- Cerita.trigger (P0 Bab 3.5, 4.2, 4.3; K3, K4) ---
  // Kontrak: cari pemicu di AeternaStory.triggers, putar adegannya, tandai SEEN_<sceneId> lewat Sistem.setFlag,
  // kembali ke layar sebelumnya, lalu panggil done TEPAT SATU KALI di semua jalur.
  // done menerima satu argumen info { played, sceneId } agar pemanggil (Roaming) tahu apakah
  // adegan benar-benar diputar (mis. untuk memakai fallbackText NPC). Pemanggil boleh mengabaikannya.
  // Pemicu datang berurutan (antrean) agar adegan kedua tidak merebut callback adegan pertama.
  const TRIGGER_EVENTS = ["ENTER_MAP", "TALK_NPC", "OBJECT_USED", "BOSS_PHASE", "BATTLE_END", "QUEST_DONE"];
  const triggerQueue = [];
  let triggerBusy = false;

  function once(fn) {
    let called = false;
    return function (info) {
      if (called) return;
      called = true;
      if (typeof fn === "function") {
        try { fn(info); } catch (err) { console.error("[Cerita.trigger] done gagal:", err); }
      }
    };
  }

  function matchTrigger(entry, event) {
    if (!entry || typeof entry !== "object" || !entry.sceneId) return false;
    if (entry.event !== event.type) return false;
    const m = entry.match;
    if (typeof m === "function") {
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
    if (entry.once !== false && hasFlag("SEEN_" + entry.sceneId)) return false;
    return true;
  }

  // Entri pertama yang cocok di daftar yang dipakai.
  function findTrigger(event) {
    if (!event || TRIGGER_EVENTS.indexOf(event.type) === -1) return null;
    // K1: sebelum game baru / muat, Sistem.state null; tidak ada cerita dan tidak ada tulisan.
    if (global.Sistem && !global.Sistem.state) return null;
    const list = global.AeternaStory && global.AeternaStory.triggers;
    if (!Array.isArray(list)) return null;
    for (let i = 0; i < list.length; i++) {
      if (matchTrigger(list[i], event)) return list[i];
    }
    return null;
  }

  function getActiveScreen() {
    if (global.UI && typeof global.UI.getScreen === "function") return global.UI.getScreen();
    const el = document.querySelector("#screens .screen.active");
    return el && el.id ? el.id.replace(/^screen-/, "").toUpperCase() : null;
  }

  function runNextTrigger() {
    const job = triggerQueue.shift();
    if (!job) { triggerBusy = false; return; }
    triggerBusy = true;

    let entry = null;
    try { entry = findTrigger(job.event); } catch (err) {
      console.error("[Cerita.trigger] Gagal mencari pemicu:", err);
      entry = null;
    }
    if (!entry) {
      // Tidak ada pemicu yang cocok: langsung lanjut.
      job.done({ played: false, sceneId: null });
      runNextTrigger();
      return;
    }

    const arcId = entry.arc || "arc1";
    if (!resolveScene(arcId, entry.sceneId)) {
      // Pemicu cocok tetapi naskahnya tidak ada: tidak ada adegan, tidak ada flag SEEN.
      console.warn("[Cerita.trigger] Naskah tidak ada:", arcId + "/" + entry.sceneId);
      job.done({ played: false, sceneId: entry.sceneId, missing: true });
      runNextTrigger();
      return;
    }

    let prevScreen = null;
    try { prevScreen = getActiveScreen(); } catch (_) { prevScreen = null; }
    let finished = false;
    let played = true;
    const finish = function () {
      if (finished) return;
      finished = true;
      if (isRunEnded()) {
        // Run berakhir saat adegan berjalan: jangan tandai SEEN, jangan kembali ke layar lama, jangan panggil done.
        abortForRunEnd();
        return;
      }
      try {
        if (played) setFlag("SEEN_" + entry.sceneId, true);
        if (prevScreen) switchScreen(prevScreen);
      } catch (err) {
        console.error("[Cerita.trigger] Gagal menutup adegan:", entry.sceneId, err);
      }
      job.done({ played: played, sceneId: entry.sceneId });
      runNextTrigger();
    };

    try {
      Cerita.play(arcId, entry.sceneId, finish);
    } catch (err) {
      console.error("[Cerita.trigger] Adegan gagal diputar:", entry.sceneId, err);
      Cerita.stop();
      played = false;
      finish();
    }
  }

  global.Cerita = Cerita;
})(window);
