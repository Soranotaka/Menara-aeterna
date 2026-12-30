/* ============================================================================
 * js/audio.js — window.AudioFX (Menara Aeterna PWA v3.0)
 * Pemutar BGM & SFX dengan Procedural Fallback Web Audio API wajib (P0 Bab 3.6)
 * ============================================================================ */
(function (global) {
  "use strict";

  const PREF_KEY = "aeterna_audio_prefs_v3";

  const state = {
    ctx: null,
    masterGain: null,
    bgmGain: null,
    sfxGain: null,
    unlocked: false,
    muted: false,
    bgmVolume: 0.45,
    sfxVolume: 0.70,

    currentTrack: null,
    pendingTrack: null,
    bgmElement: null,
    bgmRetryTimer: null,  // percobaan ulang berkas selama nada cadangan dipakai
    bgmRetryCount: 0,
    bgmStallTimer: null,  // berkas belum juga berbunyi: pakai nada cadangan dulu
    procBgmTimer: null,
    procBgmStep: 0,
    procBgmNodes: [],
    bgmLevel: 1,          // pengali volume BGM selama jingle (0 = diam, 0.3 = dikecilkan, 1 = biasa)

    missingSfx: new Set(),
    sfxBufferCache: new Map(),
    sfxLoading: new Map(), // id -> janji yang selesai saat berkasnya siap atau gagal
    sfxIds: null,          // semua SFX di assets/daftar.json (tanpa jingle dan suara suasana)
    bgmIds: null,          // semua BGM di assets/daftar.json
    sfxWarming: null       // SFX sedang disiapkan untuk pertama kali
  };

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function loadPrefs() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(PREF_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (typeof parsed.muted === "boolean") state.muted = parsed.muted;
      if (typeof parsed.bgmVolume === "number") state.bgmVolume = clamp(parsed.bgmVolume, 0, 1);
      if (typeof parsed.sfxVolume === "number") state.sfxVolume = clamp(parsed.sfxVolume, 0, 1);
    } catch (_) {}
  }

  function savePrefs() {
    try {
      if (!global.localStorage) return;
      global.localStorage.setItem(
        PREF_KEY,
        JSON.stringify({
          muted: state.muted,
          bgmVolume: state.bgmVolume,
          sfxVolume: state.sfxVolume
        })
      );
    } catch (_) {}
  }

  function ensureContext() {
    if (state.ctx) return state.ctx;
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      const bgm = ctx.createGain();
      const sfx = ctx.createGain();

      bgm.connect(master);
      sfx.connect(master);
      master.connect(ctx.destination);

      state.ctx = ctx;
      state.masterGain = master;
      state.bgmGain = bgm;
      state.sfxGain = sfx;

      applyGains();
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function applyGains() {
    const effectiveMaster = state.muted ? 0 : 1;
    if (state.ctx && state.masterGain) {
      const now = state.ctx.currentTime;
      state.masterGain.gain.setTargetAtTime(effectiveMaster, now, 0.02);
      state.bgmGain.gain.setTargetAtTime(bgmLoudness(), now, 0.03);
      state.sfxGain.gain.setTargetAtTime(state.sfxVolume, now, 0.01);
    }
    if (state.bgmElement) {
      state.bgmElement.volume = state.muted ? 0 : bgmLoudness();
    }
  }

  function bgmLoudness() {
    return state.bgmVolume * state.bgmLevel;
  }

  function unlockAudio() {
    const ctx = ensureContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    state.unlocked = true;
    if (!isDownloading()) {
      preloadSFX();
      preloadJingles();
    }
    applyAmbience(AMB_FADE_MS);

    if (state.pendingTrack) {
      const trackToStart = state.pendingTrack;
      state.pendingTrack = null;
      playBGM(trackToStart);
    } else {
      reviveBGM();
    }
  }

  // Sentuhan berikutnya membuka kunci audio. Dipasang lagi setiap kali peramban menolak atau
  // menghentikan musik (NotAllowedError, fokus audio direbut aplikasi lain).
  const UNLOCK_EVENTS = ["pointerdown", "touchstart", "keydown", "click"];
  let unlockArmed = false;

  function onUnlockGesture() {
    unlockArmed = false;
    UNLOCK_EVENTS.forEach((ev) => global.removeEventListener(ev, onUnlockGesture, true));
    unlockAudio();
  }

  function armUnlock() {
    if (unlockArmed || typeof global.addEventListener !== "function") return;
    unlockArmed = true;
    UNLOCK_EVENTS.forEach((ev) => global.addEventListener(ev, onUnlockGesture, { capture: true, passive: true }));
  }

  // Jaringan kembali atau aplikasi dibuka lagi dari latar belakang: lagu yang seharusnya berbunyi dicoba lagi.
  function bindRevive() {
    if (typeof global.addEventListener === "function") {
      global.addEventListener("online", () => {
        reviveBGM();
        if (state.unlocked && !isDownloading()) {
          preloadSFX();
          preloadJingles();
        }
      });
    }
    const doc = global.document;
    if (doc && typeof doc.addEventListener === "function") {
      doc.addEventListener("visibilitychange", () => {
        if (!doc.hidden) reviveBGM();
        applyAmbience(AMB_FADE_MS);
      });
    }
  }

  let cachedNoiseBuffer = null;

  function getNoiseBuffer(ctx) {
    if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
      return cachedNoiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 1.0);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    cachedNoiseBuffer = buffer;
    return buffer;
  }

  function playNoiseBurst(ctx, dest, opts) {
    const now = opts.startTime || ctx.currentTime;
    const duration = opts.duration || 0.12;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType || "bandpass";
    filter.frequency.setValueAtTime(opts.freqStart || 1200, now);
    if (opts.freqEnd) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), now + duration);
    }
    filter.Q.value = opts.q || 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(opts.gain || 0.3, now + (opts.attack || 0.008));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    src.start(now);
    src.stop(now + duration + 0.02);
  }

  function playTone(ctx, dest, opts) {
    const now = opts.startTime || ctx.currentTime;
    const duration = opts.duration || 0.15;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = opts.type || "triangle";
    osc.frequency.setValueAtTime(Math.max(20, opts.freqStart || 440), now);
    if (opts.freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(opts.gain || 0.25, now + (opts.attack || 0.006));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + duration + 0.02);
    return osc;
  }

  function synthProceduralSFX(sfxId, out) {
    const ctx = ensureContext();
    if (!ctx || state.muted) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const dest = out || state.sfxGain;
    const now = ctx.currentTime;

    switch (sfxId) {
      case "slash": {
        playNoiseBurst(ctx, dest, {
          startTime: now, duration: 0.14, filterType: "bandpass",
          freqStart: 2800, freqEnd: 520, q: 1.6, gain: 0.36
        });
        playTone(ctx, dest, {
          startTime: now, duration: 0.11, type: "sawtooth",
          freqStart: 920, freqEnd: 190, gain: 0.14
        });
        break;
      }

      case "parry_perfect": {
        playNoiseBurst(ctx, dest, {
          startTime: now, duration: 0.06, filterType: "highpass",
          freqStart: 3200, q: 0.9, gain: 0.32, attack: 0.002
        });
        [
          { f: 1174.66, g: 0.26, d: 0.42, t: "triangle" },
          { f: 2349.32, g: 0.22, d: 0.38, t: "sine" },
          { f: 3520.00, g: 0.14, d: 0.32, t: "sine" },
          { f: 4978.03, g: 0.08, d: 0.24, t: "sine" }
        ].forEach((p) => {
          playTone(ctx, dest, {
            startTime: now, duration: p.d, type: p.t,
            freqStart: p.f, freqEnd: p.f * 0.992, gain: p.g, attack: 0.003
          });
        });
        break;
      }

      case "parry_guard": {
        playNoiseBurst(ctx, dest, {
          startTime: now, duration: 0.12, filterType: "bandpass",
          freqStart: 900, freqEnd: 260, q: 1.1, gain: 0.34, attack: 0.003
        });
        playTone(ctx, dest, {
          startTime: now, duration: 0.16, type: "square",
          freqStart: 280, freqEnd: 95, gain: 0.16, attack: 0.003
        });
        playTone(ctx, dest, {
          startTime: now, duration: 0.18, type: "triangle",
          freqStart: 740, freqEnd: 520, gain: 0.14, attack: 0.004
        });
        break;
      }

      case "crit": {
        playTone(ctx, dest, {
          startTime: now, duration: 0.22, type: "sine",
          freqStart: 220, freqEnd: 48, gain: 0.40, attack: 0.003
        });
        playNoiseBurst(ctx, dest, {
          startTime: now, duration: 0.18, filterType: "bandpass",
          freqStart: 3600, freqEnd: 700, q: 1.4, gain: 0.34
        });
        playTone(ctx, dest, {
          startTime: now + 0.02, duration: 0.24, type: "triangle",
          freqStart: 1567.98, freqEnd: 2093.0, gain: 0.20, attack: 0.005
        });
        break;
      }

      case "break": {
        playTone(ctx, dest, {
          startTime: now, duration: 0.34, type: "sawtooth",
          freqStart: 170, freqEnd: 34, gain: 0.34, attack: 0.004
        });
        [0, 0.045, 0.095, 0.15].forEach((offset, idx) => {
          playNoiseBurst(ctx, dest, {
            startTime: now + offset, duration: 0.12, filterType: "highpass",
            freqStart: 1800 + idx * 550, gain: 0.26 - idx * 0.03, attack: 0.002
          });
          playTone(ctx, dest, {
            startTime: now + offset, duration: 0.16, type: "triangle",
            freqStart: 1200 + idx * 310, freqEnd: 420 + idx * 110, gain: 0.14
          });
        });
        break;
      }

      case "hit": {
        playTone(ctx, dest, {
          startTime: now, duration: 0.13, type: "sine",
          freqStart: 155, freqEnd: 42, gain: 0.38, attack: 0.003
        });
        playNoiseBurst(ctx, dest, {
          startTime: now, duration: 0.09, filterType: "lowpass",
          freqStart: 950, freqEnd: 220, gain: 0.28, attack: 0.002
        });
        break;
      }

      case "step": {
        const jitter = 0.88 + Math.random() * 0.24;
        playNoiseBurst(ctx, dest, {
          startTime: now, duration: 0.055, filterType: "lowpass",
          freqStart: 420 * jitter, freqEnd: 140, q: 0.8, gain: 0.14, attack: 0.004
        });
        break;
      }

      case "ui_click": {
        playTone(ctx, dest, {
          startTime: now, duration: 0.045, type: "triangle",
          freqStart: 780, freqEnd: 1240, gain: 0.16, attack: 0.002
        });
        break;
      }

      case "heal": {
        [523.25, 659.25, 783.99].forEach((freq, i) => {
          playTone(ctx, dest, {
            startTime: now + i * 0.06, duration: 0.22, type: "sine",
            freqStart: freq, freqEnd: freq * 1.02, gain: 0.16
          });
        });
        break;
      }

      case "coin": {
        playTone(ctx, dest, {
          startTime: now, duration: 0.09, type: "sine",
          freqStart: 1318.5, freqEnd: 1318.5, gain: 0.16
        });
        playTone(ctx, dest, {
          startTime: now + 0.065, duration: 0.20, type: "sine",
          freqStart: 1760.0, freqEnd: 1760.0, gain: 0.18
        });
        break;
      }

      case "forge": {
        playTone(ctx, dest, {
          startTime: now, duration: 0.36, type: "triangle",
          freqStart: 980, freqEnd: 940, gain: 0.24, attack: 0.002
        });
        playTone(ctx, dest, {
          startTime: now, duration: 0.28, type: "sine",
          freqStart: 2210, freqEnd: 2150, gain: 0.15, attack: 0.002
        });
        playNoiseBurst(ctx, dest, {
          startTime: now, duration: 0.08, filterType: "bandpass",
          freqStart: 1600, freqEnd: 600, gain: 0.28, attack: 0.002
        });
        break;
      }

      case "levelup": {
        [440, 554.37, 659.25, 880].forEach((f, idx) => {
          playTone(ctx, dest, {
            startTime: now + idx * 0.075, duration: 0.30, type: "triangle",
            freqStart: f, freqEnd: f, gain: 0.20
          });
        });
        break;
      }

      case "telegraph": {
        playTone(ctx, dest, {
          startTime: now, duration: 0.25, type: "sawtooth",
          freqStart: 310, freqEnd: 620, gain: 0.18
        });
        playTone(ctx, dest, {
          startTime: now + 0.16, duration: 0.25, type: "sawtooth",
          freqStart: 440, freqEnd: 880, gain: 0.16
        });
        break;
      }

      // Peringatan bos (P0 5.5): sirene 1,9 detik, makin keras.
      case "boss_warning": {
        for (let i = 0; i < 5; i++) {
          [[622.25, 0], [466.16, 0.17]].forEach((n) => {
            playTone(ctx, dest, {
              startTime: now + i * 0.38 + n[1], duration: 0.18, type: "sawtooth",
              freqStart: n[0], freqEnd: n[0] * 0.985, gain: 0.09 + i * 0.018, attack: 0.012
            });
          });
          playTone(ctx, dest, {
            startTime: now + i * 0.38, duration: 0.34, type: "sine",
            freqStart: 92, freqEnd: 58, gain: 0.20, attack: 0.01
          });
        }
        break;
      }

      // Segi enam pecah: serpihan kaca dan dentuman, sekitar 1 detik.
      case "boss_break": {
        playNoiseBurst(ctx, dest, {
          startTime: now, duration: 0.85, filterType: "highpass",
          freqStart: 2600, freqEnd: 1500, q: 0.7, gain: 0.34, attack: 0.002
        });
        [2637, 3322, 3951, 4699].forEach((f, i) => {
          playTone(ctx, dest, {
            startTime: now + i * 0.045, duration: 0.42 - i * 0.05, type: "triangle",
            freqStart: f, freqEnd: f * 0.93, gain: 0.07, attack: 0.002
          });
        });
        playTone(ctx, dest, {
          startTime: now, duration: 1.0, type: "sine",
          freqStart: 118, freqEnd: 34, gain: 0.46, attack: 0.004
        });
        break;
      }

      case "fail":
      default: {
        playTone(ctx, dest, {
          startTime: now, duration: 0.18, type: "sawtooth",
          freqStart: 240, freqEnd: 130, gain: 0.15
        });
        break;
      }
    }
  }

  function playSFX(sfxId) {
    if (!sfxId || state.muted) return;
    if (sfxId === LEVELUP) playLevelup();
    else emitSFX(sfxId, null);
  }

  // SFX yang bisa dihentikan di tengah jalan (transisi bos dilewati). Mengembalikan fungsi penghentinya.
  function playCue(sfxId) {
    const ctx = state.muted ? null : ensureContext();
    if (!ctx) return () => {};
    const voice = openVoice(ctx);
    emitSFX(sfxId, voice);
    return () => closeVoice(voice);
  }

  // Bunyikan SFX sekarang: berkas bila sudah termuat, selain itu nada sintetis. voice (boleh null) = saluran
  // yang bisa dihentikan. Mengembalikan lama berkas dalam detik (0 = nada sintetis).
  function emitSFX(sfxId, voice) {
    const ctx = ensureContext();
    if (!ctx) return 0;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const buffer = state.sfxBufferCache.get(sfxId);
    if (buffer) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(voice ? voice.out : state.sfxGain);
        src.start(0);
        if (voice) voice.src = src;
        return Number(buffer.duration) || 0;
      } catch (_) { /* nada sintetis di bawah */ }
    } else {
      const loading = loadSFX(sfxId);
      if (state.sfxWarming && !voice) {
        playWhenLoaded(sfxId, loading);
        return 0;
      }
    }
    if (voice && JINGLE_TONES[sfxId]) synthJingle(ctx, sfxId, voice.out);
    else synthProceduralSFX(sfxId, voice && voice.out);
    return 0;
  }

  // Bunyi yang diminta selama SFX baru disiapkan (ketukan pertama): menyusul begitu berkasnya siap. Nada sintetis hanya
  // bila berkasnya memang gagal. Lewat SFX_LATE_MS = tidak dibunyikan.
  const SFX_LATE_MS = 1000;

  function playWhenLoaded(sfxId, loading) {
    const asked = Date.now();
    loading.then(() => {
      if (state.muted || Date.now() - asked > SFX_LATE_MS) return;
      if (state.sfxBufferCache.has(sfxId)) emitSFX(sfxId, null);
      else synthProceduralSFX(sfxId);
    });
  }

  // Unduhan awal (P0 5.10 A) sedang tampil: SFX disiapkan ui.js sesudah selesai, bukan diminta berebut dengan unduhannya.
  function isDownloading() {
    const title = global.document && global.document.getElementById && global.document.getElementById("screen-title");
    return Boolean(title && title.classList && title.classList.contains("gated"));
  }

  // Semua SFX dibuka sebelum permainan dimulai (P0 5.10 A butir 7). Selesai = semuanya siap atau gagal. Aman diulang.
  function preloadSFX() {
    if (!ensureContext() || typeof global.fetch !== "function") return Promise.resolve();
    const ids = state.sfxIds ? Promise.resolve(state.sfxIds) : Promise.resolve()
      .then(() => global.fetch("assets/daftar.json")) // galat apa pun di sini tidak boleh menggagalkan unlockAudio
      .then((res) => (res.ok ? res.json() : { files: [] }))
      .then((list) => {
        const found = list.files.map((f) => (/^assets\/sfx\/([^/]+)\.ogg$/.exec(f.path) || [])[1])
          .filter((id) => id && !JINGLE_TONES[id] && !AMB_IDS.includes(id));
        if (found.length) state.sfxIds = found;
        const songs = list.files.map((f) => (/^assets\/bgm\/([^/]+)\.mp3$/.exec(f.path) || [])[1]).filter(Boolean);
        if (songs.length) state.bgmIds = songs;
        return found;
      });
    const work = ids.then((list) => Promise.all(list.map((id) => loadSFX(id)))).catch(() => {}).then(() => {
      if (state.sfxWarming === work) state.sfxWarming = null;
    });
    state.sfxWarming = work;
    return work;
  }

  // Jingle dan suara suasana boleh belum ada. Permintaan 404 dari halaman selalu menulis galat di konsol, dari worker tidak, jadi
  // keberadaannya ditanyakan lewat worker sekali pakai. null = tidak bisa ditanyakan (langsung diambil saja).
  // status 0 = jaringan putus.
  function probeFile(url) {
    return new Promise((resolve) => {
      let worker = null, blobUrl = null;
      const done = (answer) => {
        if (worker) worker.terminate();
        if (blobUrl) global.URL.revokeObjectURL(blobUrl);
        worker = blobUrl = null;
        resolve(answer);
      };
      try {
        const code = "onmessage=(e)=>fetch(e.data).then((r)=>postMessage({ok:r.ok,status:r.status,statusText:r.statusText}),()=>postMessage({ok:false,status:0,statusText:''}))";
        blobUrl = global.URL.createObjectURL(new global.Blob([code], { type: "text/javascript" }));
        worker = new global.Worker(blobUrl);
        worker.onmessage = (e) => done(e.data);
        worker.onerror = () => done(null);
        worker.postMessage(new global.URL(url, global.document.baseURI).href);
      } catch (_) {
        done(null);
      }
    });
  }

  // SFX yang berkasnya boleh belum ada (P0 5.5): bunyi Web Audio, tanpa galat 404 di konsol.
  const OPTIONAL_SFX = ["boss_warning", "boss_break"];

  // Janji yang selesai saat berkasnya siap dipakai atau gagal (tidak pernah ditolak).
  function loadSFX(sfxId) {
    if (state.sfxLoading.has(sfxId)) return state.sfxLoading.get(sfxId);
    if (state.sfxBufferCache.has(sfxId) || state.missingSfx.has(sfxId)) return Promise.resolve();
    const ctx = ensureContext();
    if (!ctx || typeof global.fetch !== "function") return Promise.resolve();

    const ambient = AMB_IDS.includes(sfxId);
    const optional = OPTIONAL_SFX.includes(sfxId);
    if (optional && state.sfxIds && !state.sfxIds.includes(sfxId)) {
      state.missingSfx.add(sfxId); // tidak ada di assets/daftar.json: jangan diminta
      return Promise.resolve();
    }
    let gone = !JINGLE_TONES[sfxId] && !ambient;
    const url = "assets/sfx/" + encodeURIComponent(sfxId) + ".ogg";
    const request = JINGLE_TONES[sfxId] || ambient || optional
      ? probeFile(url).then((answer) => (answer && !answer.ok && (answer.status || ambient) ? answer : global.fetch(url)))
      : global.fetch(url);
    const loading = request
      .then((res) => {
        if (!res.ok) {
          // Jingle dan suara suasana hanya dicatat hilang bila server menjawab 404. 404 buatan sw.js (tanpa jaringan) dicoba lagi nanti.
          if (res.status === 404 && res.statusText !== "Offline Asset Missing") gone = true;
          throw new Error("SFX " + res.status);
        }
        return res.arrayBuffer();
      })
      .then((arrBuf) => {
        if (ambient) gone = true; // sudah terunduh utuh: gagal dibaca = berkas rusak, tidak dicoba lagi
        return ctx.decodeAudioData(arrBuf);
      })
      .then((decoded) => {
        state.sfxBufferCache.set(sfxId, decoded);
        if (ambient) applyAmbience(AMB_FADE_MS, true);
      })
      .catch(() => {
        if (gone) state.missingSfx.add(sfxId);
      })
      .finally(() => {
        state.sfxLoading.delete(sfxId);
      });
    state.sfxLoading.set(sfxId, loading);
    return loading;
  }

  /* --------------------------------------------------------------------------
   * Jingle (D119): victory, defeat, quest_done. Hanya bagian ini yang mengatur BGM di sekitar jingle.
   *  - victory / defeat: BGM berhenti memudar. Permintaan BGM dicatat (terakhir menang), dijalankan saat jingle habis.
   *  - quest_done: BGM tetap jalan pada 30%.
   *  - Tidak pernah bertumpuk. Urutan: victory/defeat, levelup, quest_done; yang belakangan menunggu di queue.
   * Lama bunyi memakai jam biasa, bukan kejadian "ended", supaya BGM kembali walau AudioContext terhenti.
   * -------------------------------------------------------------------------- */
  const LEVELUP = "levelup";
  const QUEST_DONE = "quest_done";
  // Nada cadangan bila berkas belum ada: [frekuensi, mulai, lama] dalam detik, seluruhnya <= 1 detik.
  const JINGLE_TONES = {
    victory: [[523.25, 0, 0.22], [659.25, 0.12, 0.22], [783.99, 0.24, 0.24], [1046.5, 0.38, 0.52]],
    defeat: [[392.0, 0, 0.26], [329.63, 0.17, 0.26], [261.63, 0.34, 0.28], [196.0, 0.52, 0.42]],
    quest_done: [[659.25, 0, 0.20], [830.61, 0.11, 0.20], [987.77, 0.22, 0.44]]
  };
  const JINGLE_TONE_MS = 960;
  const LEVELUP_TONE_MS = 560;
  const JINGLE_MAX_MS = 6000;
  const JINGLE_BGM_OUT_MS = 200;
  const JINGLE_BGM_IN_MS = 500;
  const JINGLE_DUCK_MS = 150;
  const JINGLE_DUCK_LEVEL = 0.3;

  let jingle = null;       // { id, voice, timer } yang sedang berbunyi (juga levelup yang tadinya menunggu)
  let jingleQueue = [];    // [{ id }] yang menunggu, menurut urutan
  let levelups = [];       // levelup yang berbunyi sebagai SFX biasa: { voice, timer }
  let bgmHold = null;      // { track } selama victory / defeat berbunyi
  let bgmRamp = null;
  let bgmFadeInDue = false; // BGM sesudah jingle: naik perlahan begitu benar-benar berbunyi

  function openVoice(ctx) {
    const out = ctx.createGain();
    out.connect(state.sfxGain);
    return { ctx: ctx, out: out, src: null };
  }

  function closeVoice(voice) {
    const now = voice.ctx.currentTime;
    try { voice.out.gain.setTargetAtTime(0, now, 0.01); } catch (_) {}
    try { if (voice.src) voice.src.stop(now + 0.05); } catch (_) {}
  }

  function synthJingle(ctx, id, dest) {
    const now = ctx.currentTime;
    JINGLE_TONES[id].forEach((n) => {
      playTone(ctx, dest, {
        startTime: now + n[1], duration: n[2], type: "triangle",
        freqStart: n[0], freqEnd: n[0], gain: 0.24, attack: 0.01
      });
    });
  }

  function setBgmLevel(level) {
    state.bgmLevel = level;
    if (state.bgmElement) state.bgmElement.volume = state.muted ? 0 : bgmLoudness();
    // Selama BGM memudar keluar, gain-nya milik pemudaran itu (finishFade memulihkannya).
    if (!fadeJob && state.ctx && state.bgmGain) {
      state.bgmGain.gain.setTargetAtTime(bgmLoudness(), state.ctx.currentTime, 0.02);
    }
  }

  function stopBgmRamp() {
    if (bgmRamp !== null) global.clearInterval(bgmRamp);
    bgmRamp = null;
  }

  // Volume BGM menuju 30% (quest_done berbunyi) atau 100%.
  function rampBgmLevel(ms) {
    stopBgmRamp();
    duckAmbience(ms);
    if (bgmFadeInDue) return; // belum berbunyi; startBgmFadeIn menghitung tujuannya nanti
    const from = state.bgmLevel;
    const to = jingle && jingle.id === QUEST_DONE ? JINGLE_DUCK_LEVEL : 1;
    if (from === to) return;
    const t0 = Date.now();
    bgmRamp = global.setInterval(() => {
      const k = Math.min(1, (Date.now() - t0) / ms);
      if (k >= 1) stopBgmRamp();
      setBgmLevel(k >= 1 ? to : from + (to - from) * k);
    }, 25);
  }

  function startBgmFadeIn() {
    if (!bgmFadeInDue) return;
    bgmFadeInDue = false;
    rampBgmLevel(JINGLE_BGM_IN_MS);
  }

  // victory / defeat selesai: jalankan permintaan BGM terakhir. Tanpa permintaan (atau "none") = tetap hening.
  function releaseBgmHold(fadeIn) {
    if (!bgmHold) return;
    const track = bgmHold.track;
    bgmHold = null;
    stopBgmRamp();
    bgmFadeInDue = Boolean(fadeIn && track);
    setBgmLevel(bgmFadeInDue ? 0 : 1);
    if (track) playBGM(track);
    duckAmbience(JINGLE_BGM_IN_MS);
    applyAmbience(AMB_FADE_MS);
  }

  function silenceJingle() {
    if (!jingle) return;
    global.clearTimeout(jingle.timer);
    closeVoice(jingle.voice);
    jingle = null;
  }

  function startJingle(id) {
    const voice = openVoice(state.ctx);
    const fileMs = emitSFX(id, voice) * 1000;
    const ms = Math.min(JINGLE_MAX_MS, fileMs || (id === LEVELUP ? LEVELUP_TONE_MS : JINGLE_TONE_MS));
    jingle = { id: id, voice: voice, timer: global.setTimeout(finishJingle, ms) };
    if (id === QUEST_DONE) rampBgmLevel(JINGLE_DUCK_MS);
  }

  function finishJingle() {
    silenceJingle();
    if (bgmHold) releaseBgmHold(true);
    else rampBgmLevel(JINGLE_BGM_IN_MS);
    pumpJingles();
  }

  function pumpJingles() {
    if (!jingle && !levelups.length && jingleQueue.length) startJingle(jingleQueue.shift().id);
  }

  function queueLevelup() {
    if ((jingle && jingle.id === LEVELUP) || jingleQueue.some((q) => q.id === LEVELUP)) return;
    jingleQueue.unshift({ id: LEVELUP });
  }

  // Tanpa jingle: SFX biasa. Ada jingle yang berbunyi atau menunggu: ikut urutan, cukup sekali.
  function playLevelup() {
    if (jingle) { queueLevelup(); return; }
    if (jingleQueue.length) return; // levelup sudah berbunyi, quest_done menunggunya
    const ctx = ensureContext();
    if (!ctx) return;
    const entry = { voice: openVoice(ctx), timer: 0 };
    const ms = emitSFX(LEVELUP, entry.voice) * 1000 || LEVELUP_TONE_MS;
    entry.timer = global.setTimeout(() => {
      levelups = levelups.filter((e) => e !== entry);
      pumpJingles();
    }, ms);
    levelups.push(entry);
  }

  // Mengembalikan fungsi pembatal: hanya membatalkan jingle yang masih menunggu (true = memang batal berbunyi).
  function playJingle(id) {
    const nothing = () => false;
    if (!Object.prototype.hasOwnProperty.call(JINGLE_TONES, id)) return nothing;
    const ctx = state.muted || state.sfxVolume <= 0 ? null : ensureContext();

    if (id === QUEST_DONE) {
      if (!ctx) return nothing;
      const entry = { id: id };
      jingleQueue.push(entry);
      pumpJingles();
      return () => {
        const waiting = jingleQueue.indexOf(entry) !== -1;
        if (waiting) jingleQueue = jingleQueue.filter((q) => q !== entry);
        return waiting;
      };
    }

    // victory / defeat selalu langsung. Levelup yang terlanjur berbunyi dipotong dan diulang sesudahnya.
    if ((jingle && jingle.id === LEVELUP) || levelups.length) {
      silenceJingle();
      levelups.forEach((e) => { global.clearTimeout(e.timer); closeVoice(e.voice); });
      levelups = [];
      queueLevelup();
    }
    silenceJingle();
    bgmHold = null;
    fadeOutBGM(JINGLE_BGM_OUT_MS);
    if (!ctx) { // bisu: musik laga tetap berhenti, tetapi BGM berikutnya tidak ditahan
      stopJingle();
      return nothing;
    }
    bgmHold = { track: null };
    startJingle(id);
    return nothing;
  }

  // Hentikan jingle dan yang menunggu. BGM yang tercatat langsung main dengan volume penuh.
  function stopJingle() {
    jingleQueue = [];
    silenceJingle();
    stopBgmRamp();
    bgmFadeInDue = false;
    if (bgmHold) releaseBgmHold(false);
    else if (state.bgmLevel !== 1) setBgmLevel(1);
    duckAmbience(JINGLE_DUCK_MS);
    applyAmbience(AMB_FADE_MS);
  }

  function preloadJingles() {
    return Promise.all(Object.keys(JINGLE_TONES).map((id) => loadSFX(id)));
  }

  /* --------------------------------------------------------------------------
   * Suara suasana (D130): angin, burung, jangkrik. Hiasan saja; berkas tidak ada = hening.
   *  - Roaming menentukan tingkatnya (setAmbience); hanya bagian ini yang mengatur volume dan pemudaran.
   *  - Satu berkas = satu sumber berulang: sumber -> naik turun (angin saja) -> tingkat -> bus -> sfxGain.
   *  - Selama victory / defeat menahan BGM, suara baru menunggu. Selama quest_done, bus ikut dikecilkan.
   * -------------------------------------------------------------------------- */
  const AMB_IDS = ["amb_wind", "amb_birds", "amb_crickets"];
  const AMB_FADE_MS = 1500;
  const AMB_STOP_MS = 500;
  const AMB_SWAY = 0.25;                 // angin: naik turun sebesar ini dari tingkatnya
  const AMB_SWAY_MS = [8000, 14000];     // lama satu kali naik turun
  const amb = { want: {}, voices: new Map(), bus: null };

  // Gain yang nilainya dihitung sendiri, supaya pemudaran bisa berbalik arah di tengah jalan tanpa loncat.
  function openFader(ctx, dest, value) {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(dest);
    return { ctx: ctx, node: node, from: value, to: value, start: 0, end: 0 };
  }

  function fadeTo(f, to, ms) {
    const now = f.ctx.currentTime;
    const value = now >= f.end ? f.to : f.from + (f.to - f.from) * (now - f.start) / (f.end - f.start);
    Object.assign(f, { from: value, to: to, start: now, end: now + ms / 1000 });
    f.node.gain.cancelScheduledValues(now);
    f.node.gain.setValueAtTime(value, now);
    f.node.gain.linearRampToValueAtTime(to, f.end);
  }

  function ambienceBusLevel() {
    const A = (global.AeternaData && global.AeternaData.AMBIENCE) || {};
    return clamp(Number(A.master) || 0, 0, 1) * (jingle && jingle.id === QUEST_DONE ? JINGLE_DUCK_LEVEL : 1);
  }

  function duckAmbience(ms) {
    if (amb.bus && amb.bus.to !== ambienceBusLevel()) fadeTo(amb.bus, ambienceBusLevel(), ms);
  }

  function swayWind(voice) {
    const ms = AMB_SWAY_MS[0] + Math.random() * (AMB_SWAY_MS[1] - AMB_SWAY_MS[0]);
    const now = voice.fade.ctx.currentTime;
    if (voice.swayEnd < now + 1) { // jam audio terhenti: putaran yang sudah dijadwalkan belum terpakai
      const t0 = Math.max(voice.swayEnd, now), sec = ms / 1000, g = voice.sway.gain;
      g.setValueAtTime(1, t0);
      g.linearRampToValueAtTime(1 + AMB_SWAY, t0 + sec * 0.25);
      g.linearRampToValueAtTime(1 - AMB_SWAY, t0 + sec * 0.75);
      g.linearRampToValueAtTime(1, t0 + sec);
      voice.swayEnd = t0 + sec;
    }
    voice.swayTimer = global.setTimeout(() => swayWind(voice), ms);
  }

  function startAmbience(id, level, ms) {
    const ctx = state.ctx;
    if (!amb.bus) amb.bus = openFader(ctx, state.sfxGain, ambienceBusLevel());
    const voice = { src: ctx.createBufferSource(), fade: openFader(ctx, amb.bus.node, 0), sway: null, swayEnd: 0, swayTimer: null, endTimer: null };
    voice.src.buffer = state.sfxBufferCache.get(id);
    voice.src.loop = true;
    if (id === "amb_wind") {
      voice.sway = ctx.createGain();
      voice.sway.connect(voice.fade.node);
      swayWind(voice);
    }
    voice.src.connect(voice.sway || voice.fade.node);
    voice.src.start(0);
    amb.voices.set(id, voice);
    fadeTo(voice.fade, level, ms);
  }

  function endAmbience(id) {
    const voice = amb.voices.get(id);
    amb.voices.delete(id);
    global.clearTimeout(voice.endTimer);
    global.clearTimeout(voice.swayTimer);
    try { voice.src.stop(); } catch (_) {}
    voice.fade.node.disconnect();
  }

  // Samakan yang berbunyi dengan amb.want. Aman dipanggil berulang: yang sudah sesuai tidak disentuh.
  function applyAmbience(ms, noLoad) {
    if (!state.unlocked) return;
    const hidden = Boolean(global.document && global.document.hidden);
    let sounding = false;
    AMB_IDS.forEach((id) => {
      const level = (!hidden && amb.want[id]) || 0;
      const voice = amb.voices.get(id);
      if (level > 0) {
        if (!voice && !state.sfxBufferCache.has(id)) {
          if (!noLoad) loadSFX(id);
          return;
        }
        if (bgmHold) return; // menunggu releaseBgmHold
        sounding = true;
        if (!voice) {
          startAmbience(id, level, ms);
          return;
        }
        global.clearTimeout(voice.endTimer);
        voice.endTimer = null;
        if (voice.fade.to !== level) fadeTo(voice.fade, level, ms);
      } else if (voice && hidden) {
        endAmbience(id);
      } else if (voice && (voice.fade.to !== 0 || voice.fade.end - voice.fade.ctx.currentTime > ms / 1000)) {
        fadeTo(voice.fade, 0, ms);
        global.clearTimeout(voice.endTimer);
        voice.endTimer = global.setTimeout(() => endAmbience(id), ms + 50);
      }
    });
    if (sounding && state.ctx.state !== "running") {
      state.ctx.resume().catch(() => {});
      armUnlock(); // peramban menolak melanjutkan sendiri: sentuhan berikutnya
    }
  }

  // levels = { <id>: tingkat 0..1 }. Yang tidak disebut berhenti memudar; ID lain diabaikan.
  function setAmbience(levels) {
    amb.want = {};
    AMB_IDS.forEach((id) => {
      const level = clamp(Number(levels && levels[id]) || 0, 0, 1);
      if (level > 0) amb.want[id] = level;
    });
    applyAmbience(AMB_FADE_MS);
  }

  function stopAmbience() {
    amb.want = {};
    applyAmbience(AMB_STOP_MS);
  }

  const PROCEDURAL_TRACKS = {
    town: {
      bpm: 78, wave: "triangle", bassWave: "sine", filterHz: 1100,
      melody: [293.66, 0, 349.23, 440.0, 392.0, 0, 329.63, 293.66, 261.63, 0, 329.63, 392.0, 349.23, 0, 293.66, 0],
      bass:   [146.83, 0, 0, 0, 116.54, 0, 0, 0, 130.81, 0, 0, 0, 110.0, 0, 0, 0]
    },
    explore: {
      bpm: 92, wave: "sine", bassWave: "triangle", filterHz: 850,
      melody: [220.0, 0, 0, 261.63, 246.94, 0, 196.0, 0, 220.0, 0, 329.63, 0, 293.66, 0, 196.0, 0],
      bass:   [110.0, 0, 110.0, 0, 98.0, 0, 98.0, 0, 87.31, 0, 87.31, 0, 82.41, 0, 0, 0]
    },
    battle: {
      bpm: 132, wave: "sawtooth", bassWave: "square", filterHz: 1350,
      melody: [329.63, 0, 392.0, 329.63, 440.0, 0, 493.88, 392.0, 329.63, 0, 392.0, 440.0, 493.88, 440.0, 392.0, 0],
      bass:   [110.0, 110.0, 0, 110.0, 130.81, 130.81, 0, 130.81, 98.0, 98.0, 0, 98.0, 123.47, 0, 110.0, 0]
    },
    boss: {
      bpm: 148, wave: "sawtooth", bassWave: "sawtooth", filterHz: 1550,
      melody: [293.66, 311.13, 293.66, 0, 440.0, 415.30, 349.23, 0, 293.66, 349.23, 440.0, 466.16, 440.0, 349.23, 311.13, 293.66],
      bass:   [73.42, 73.42, 146.83, 73.42, 87.31, 87.31, 174.61, 87.31, 77.78, 77.78, 155.56, 77.78, 82.41, 82.41, 110.0, 73.42]
    },
    tension: {
      bpm: 72, wave: "sine", bassWave: "sine", filterHz: 600,
      melody: [0, 0, 233.08, 0, 0, 0, 220.0, 0, 0, 0, 207.65, 0, 0, 0, 0, 0],
      bass:   [73.42, 0, 0, 73.42, 69.30, 0, 0, 0, 73.42, 0, 0, 73.42, 65.41, 0, 0, 0]
    }
  };

  function stopProceduralBGM() {
    if (state.procBgmTimer !== null) {
      global.clearInterval(state.procBgmTimer);
      state.procBgmTimer = null;
    }
    state.procBgmNodes.forEach((node) => {
      try { node.stop(); node.disconnect(); } catch (_) {}
    });
    state.procBgmNodes = [];
  }

  function startProceduralBGM(trackId) {
    stopProceduralBGM();
    const ctx = ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const pattern = PROCEDURAL_TRACKS[trackId] || PROCEDURAL_TRACKS.explore;
    const stepMs = Math.round((60 / pattern.bpm / 2) * 1000);
    state.procBgmStep = 0;

    const tick = () => {
      if (state.currentTrack !== trackId || state.muted || ctx.state !== "running") return;

      const idx = state.procBgmStep % pattern.melody.length;
      const melFreq = pattern.melody[idx];
      const bassFreq = pattern.bass[idx];
      const now = ctx.currentTime;
      const dur = (stepMs / 1000) * 0.92;

      if (melFreq > 0) {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = pattern.wave;
        osc.frequency.setValueAtTime(melFreq, now);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(pattern.filterHz, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.075, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(state.bgmGain);

        osc.start(now);
        osc.stop(now + dur + 0.03);
      }

      if (bassFreq > 0) {
        const bOsc = ctx.createOscillator();
        const bFilter = ctx.createBiquadFilter();
        const bGain = ctx.createGain();

        bOsc.type = pattern.bassWave;
        bOsc.frequency.setValueAtTime(bassFreq, now);
        bFilter.type = "lowpass";
        bFilter.frequency.setValueAtTime(340, now);

        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.linearRampToValueAtTime(0.11, now + 0.015);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.15);

        bOsc.connect(bFilter);
        bFilter.connect(bGain);
        bGain.connect(state.bgmGain);

        bOsc.start(now);
        bOsc.stop(now + dur * 1.2 + 0.03);
      }

      state.procBgmStep += 1;
    };

    tick();
    state.procBgmTimer = global.setInterval(tick, stepMs);
    startBgmFadeIn();
  }

  // PE-4c: BGM "none" = musik berhenti dengan memudar sekitar 1 detik (bukan file bernama none).
  const BGM_NONE = "none";
  const BGM_FADE_MS = 1000;
  let fadeJob = null; // { el, timer, interval, proc } pemudaran yang sedang berjalan

  // Selesaikan pemudaran sekarang: elemen dihentikan, BGM prosedural lama dimatikan, gain BGM dipulihkan.
  function finishFade() {
    const job = fadeJob;
    if (!job) return;
    fadeJob = null;
    if (job.timer) global.clearTimeout(job.timer);
    if (job.interval) global.clearInterval(job.interval);
    if (job.el) {
      try { job.el.pause(); job.el.currentTime = 0; } catch (_) {}
    }
    if (job.proc && state.procBgmTimer === job.proc) {
      global.clearInterval(state.procBgmTimer);
      state.procBgmTimer = null;
    }
    if (state.ctx && state.bgmGain) {
      try {
        const now = state.ctx.currentTime;
        state.bgmGain.gain.cancelScheduledValues(now);
        state.bgmGain.gain.setValueAtTime(bgmLoudness(), now);
      } catch (_) {}
    }
  }

  function fadeOutBGM(ms) {
    finishFade();
    clearBgmTimers();
    const dur = Math.max(0, Number(ms) || 0);
    state.currentTrack = null;
    state.pendingTrack = null;
    const el = state.bgmElement;
    state.bgmElement = null;
    const proc = state.procBgmTimer;
    if (!el && proc === null) return;

    const job = { el: el, proc: proc, timer: null, interval: null };
    fadeJob = job;
    if (proc !== null && state.ctx && state.bgmGain) {
      // Nada prosedural tetap diketuk (tick lama berhenti sendiri karena currentTrack null; timer
      // dihentikan di finishFade). Gain BGM diturunkan ke 0 lalu dipulihkan.
      try {
        const now = state.ctx.currentTime;
        const g = state.bgmGain.gain;
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(0.0001, now + dur / 1000);
      } catch (_) {}
    }
    if (el) {
      const startVol = el.volume;
      const t0 = Date.now();
      job.interval = global.setInterval(() => {
        const k = dur > 0 ? Math.min(1, (Date.now() - t0) / dur) : 1;
        try { el.volume = Math.max(0, startVol * (1 - k)); } catch (_) {}
      }, 50);
    }
    job.timer = global.setTimeout(() => { if (fadeJob === job) finishFade(); }, dur);
  }

  function clearBgmTimers() {
    if (state.bgmRetryTimer !== null) global.clearTimeout(state.bgmRetryTimer);
    if (state.bgmStallTimer !== null) global.clearTimeout(state.bgmStallTimer);
    state.bgmRetryTimer = null;
    state.bgmStallTimer = null;
  }

  function stopBGM() {
    finishFade();
    clearBgmTimers();
    state.bgmRetryCount = 0;
    state.currentTrack = null;
    state.pendingTrack = null;
    stopProceduralBGM();

    if (state.bgmElement) {
      try {
        state.bgmElement.pause();
        state.bgmElement.currentTime = 0;
      } catch (_) {}
      state.bgmElement = null;
    }
  }

  // Permintaan dari luar (Roaming, Cerita) untuk mematikan musik.
  function requestStopBGM() {
    if (bgmHold) bgmHold.track = null;
    else stopBGM();
  }

  function playBGM(trackId) {
    if (bgmHold) {
      bgmHold.track = trackId === BGM_NONE ? null : trackId || null;
      return;
    }
    if (!trackId) {
      stopBGM();
      return;
    }
    if (trackId === BGM_NONE) {
      fadeOutBGM(BGM_FADE_MS);
      return;
    }
    // Trek baru saat pemudaran berjalan: pemudaran diselesaikan dulu (gain BGM kembali normal).
    finishFade();

    if (state.currentTrack === trackId) {
      ensureSounding();
      return;
    }

    if (!state.unlocked) {
      state.pendingTrack = trackId;
      return;
    }

    stopBGM();
    state.currentTrack = trackId;
    startBgmFile(trackId);
  }

  // Trek layar judul (P0 5.5): berkas tidak ada = hening, tanpa nada cadangan dan tanpa percobaan berkala.
  // Dicoba lagi hanya saat jaringan kembali, aplikasi dibuka lagi, atau layar judul dibuka lagi.
  const TITLE_TRACK = "title";
  // Trek yang berkasnya boleh belum ada: hening seperti title, dan berkas yang belum ada tidak diminta (tanpa 404 di konsol).
  const OPTIONAL_BGM = ["sorrow"];

  // Meninggalkan layar judul: hanya trek title yang dihentikan (juga yang masih menunggu sentuhan pertama).
  function stopTitleBGM() {
    if (bgmHold && bgmHold.track === TITLE_TRACK) bgmHold.track = null;
    if (state.pendingTrack === TITLE_TRACK) state.pendingTrack = null;
    if (state.currentTrack === TITLE_TRACK) fadeOutBGM(BGM_FADE_MS);
  }

  const BGM_STALL_MS = 4000;                        // batas menunggu berkas sebelum nada cadangan
  const BGM_RETRY_MS = [3000, 6000, 12000, 30000];  // jeda percobaan ulang; yang terakhir diulang terus

  function bgmUrl(trackId) { return "assets/bgm/" + encodeURIComponent(trackId) + ".mp3"; }

  // Coba berkas lagu yang sedang diminta. Nada cadangan (bila ada) terus berjalan sampai berkas berbunyi.
  // Lagu tidak pernah dicatat "hilang": setiap percobaan memeriksa berkasnya lagi.
  function startBgmFile(trackId, probed) {
    clearBgmTimers();
    const optional = OPTIONAL_BGM.includes(trackId);
    const silentTrack = trackId === TITLE_TRACK || optional;
    if (optional && !probed) {
      if (state.bgmIds && !state.bgmIds.includes(trackId)) return;
      probeFile(bgmUrl(trackId)).then((answer) => {
        if (answer && !answer.ok) return;
        if (state.currentTrack === trackId && !state.bgmElement) startBgmFile(trackId, true);
      });
      return;
    }
    if (typeof global.Audio !== "function") {
      if (state.procBgmTimer === null && !silentTrack) startProceduralBGM(trackId);
      return;
    }

    const audio = new global.Audio();
    // Elemen lama (sudah diganti lagu lain) tidak boleh mengubah apa pun: pembatalannya bukan kegagalan.
    const isLive = () => state.bgmElement === audio;
    const onStarted = () => {
      if (!isLive()) return;
      clearBgmTimers();
      state.bgmRetryCount = 0;
      stopProceduralBGM();
      startBgmFadeIn();
    };
    const onFailed = () => {
      if (!isLive()) return;
      state.bgmElement = null;
      clearBgmTimers();
      if (silentTrack) return;
      if (state.procBgmTimer === null) startProceduralBGM(trackId);
      const wait = BGM_RETRY_MS[Math.min(state.bgmRetryCount, BGM_RETRY_MS.length - 1)];
      state.bgmRetryCount += 1;
      state.bgmRetryTimer = global.setTimeout(() => startBgmFile(trackId), wait);
    };
    const onRejected = (err) => {
      if (!isLive()) return;
      if (!err || err.name !== "NotAllowedError") {
        onFailed();
        return;
      }
      stopBGM();
      state.pendingTrack = trackId;
      armUnlock();
    };

    audio.loop = true;
    audio.preload = "auto";
    audio.volume = state.muted ? 0 : bgmLoudness();
    audio.src = bgmUrl(trackId);
    audio.addEventListener("error", onFailed);
    audio.addEventListener("playing", onStarted);
    // Dihentikan dari luar (telepon, aplikasi lain): dilanjutkan pada sentuhan berikutnya.
    audio.addEventListener("pause", () => { if (isLive()) armUnlock(); });
    state.bgmElement = audio;
    state.bgmStallTimer = global.setTimeout(() => {
      state.bgmStallTimer = null;
      if (isLive() && state.procBgmTimer === null && !silentTrack) startProceduralBGM(trackId);
    }, BGM_STALL_MS);

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === "function") playPromise.then(onStarted, onRejected);
  }

  // Lagu yang diminta sudah tercatat: pastikan benar-benar berbunyi, bukan hanya tercatat.
  function ensureSounding() {
    if (state.ctx && state.ctx.state !== "running") state.ctx.resume().catch(() => {});
    const el = state.bgmElement;
    if (el && !el.paused && !el.error) return; // berbunyi atau sedang diunduh
    startBgmFile(state.currentTrack);
  }

  function reviveBGM() {
    if (state.currentTrack) ensureSounding();
  }

  // Kartu tempat (P0 5.10 B): selesai saat musik yang sedang diminta dan suara suasananya siap berbunyi, atau gagal.
  function whenMapReady() {
    const jobs = AMB_IDS.filter((id) => amb.want[id]).map((id) => loadSFX(id));
    const el = state.bgmElement;
    if (el) {
      jobs.push(new Promise((resolve) => {
        const look = () => {
          // Diganti lagu lain, gagal, atau nada cadangan sudah berbunyi: tidak ditunggu lagi.
          if (state.bgmElement !== el || el.error || el.readyState >= 3 || state.procBgmTimer !== null) resolve();
          else global.setTimeout(look, 60);
        };
        look();
      }));
    }
    return Promise.all(jobs);
  }

  function setVolume(bgmVol, sfxVol) {
    if (typeof bgmVol === "number" && !Number.isNaN(bgmVol)) {
      state.bgmVolume = clamp(bgmVol, 0, 1);
    }
    if (typeof sfxVol === "number" && !Number.isNaN(sfxVol)) {
      state.sfxVolume = clamp(sfxVol, 0, 1);
    }
    applyGains();
    savePrefs();
  }

  function toggleMute() {
    return setMute(!state.muted);
  }

  function setMute(flag) {
    state.muted = Boolean(flag);
    if (state.muted) stopJingle();
    applyGains();
    savePrefs();
    return state.muted;
  }

  loadPrefs();
  armUnlock();
  bindRevive();

  global.AudioFX = Object.freeze({
    playBGM,
    stopBGM: requestStopBGM,
    stopTitleBGM,
    playSFX,
    playCue,
    whenMapReady,
    playJingle,
    stopJingle,
    preloadSFX,
    preloadJingles,
    setAmbience,
    stopAmbience,
    setVolume,
    toggleMute,
    setMute,
    unlock: unlockAudio,
    isMuted: () => state.muted,
    getCurrentTrack: () => state.currentTrack,
    getVolumes: () => ({ bgm: state.bgmVolume, sfx: state.sfxVolume })
  });
})(typeof window !== "undefined" ? window : globalThis);
