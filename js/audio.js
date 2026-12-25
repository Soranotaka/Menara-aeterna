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

    missingSfx: new Set(),
    sfxBufferCache: new Map(),
    sfxLoading: new Set()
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
      state.bgmGain.gain.setTargetAtTime(state.bgmVolume, now, 0.03);
      state.sfxGain.gain.setTargetAtTime(state.sfxVolume, now, 0.01);
    }
    if (state.bgmElement) {
      state.bgmElement.volume = state.muted ? 0 : state.bgmVolume;
    }
  }

  function unlockAudio() {
    const ctx = ensureContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    state.unlocked = true;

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
    if (typeof global.addEventListener === "function") global.addEventListener("online", reviveBGM);
    const doc = global.document;
    if (doc && typeof doc.addEventListener === "function") {
      doc.addEventListener("visibilitychange", () => { if (!doc.hidden) reviveBGM(); });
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

  function synthProceduralSFX(sfxId) {
    const ctx = ensureContext();
    if (!ctx || state.muted) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const dest = state.sfxGain;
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

    const ctx = ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    if (state.sfxBufferCache.has(sfxId)) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = state.sfxBufferCache.get(sfxId);
        src.connect(state.sfxGain);
        src.start(0);
        return;
      } catch (_) {
        synthProceduralSFX(sfxId);
        return;
      }
    }

    if (state.missingSfx.has(sfxId)) {
      synthProceduralSFX(sfxId);
      return;
    }

    synthProceduralSFX(sfxId);

    if (state.sfxLoading.has(sfxId) || typeof global.fetch !== "function") return;
    state.sfxLoading.add(sfxId);

    const url = "assets/sfx/" + encodeURIComponent(sfxId) + ".ogg";
    global.fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error("SFX 404");
        return res.arrayBuffer();
      })
      .then((arrBuf) => ctx.decodeAudioData(arrBuf))
      .then((decoded) => {
        state.sfxBufferCache.set(sfxId, decoded);
      })
      .catch(() => {
        state.missingSfx.add(sfxId);
      })
      .finally(() => {
        state.sfxLoading.delete(sfxId);
      });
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
        state.bgmGain.gain.setValueAtTime(state.bgmVolume, now);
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

  function playBGM(trackId) {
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

  const BGM_STALL_MS = 4000;                        // batas menunggu berkas sebelum nada cadangan
  const BGM_RETRY_MS = [3000, 6000, 12000, 30000];  // jeda percobaan ulang; yang terakhir diulang terus

  // Coba berkas lagu yang sedang diminta. Nada cadangan (bila ada) terus berjalan sampai berkas berbunyi.
  // Lagu tidak pernah dicatat "hilang": setiap percobaan memeriksa berkasnya lagi.
  function startBgmFile(trackId) {
    clearBgmTimers();
    if (typeof global.Audio !== "function") {
      if (state.procBgmTimer === null) startProceduralBGM(trackId);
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
    };
    const onFailed = () => {
      if (!isLive()) return;
      state.bgmElement = null;
      clearBgmTimers();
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
    audio.volume = state.muted ? 0 : state.bgmVolume;
    audio.src = "assets/bgm/" + encodeURIComponent(trackId) + ".mp3";
    audio.addEventListener("error", onFailed);
    audio.addEventListener("playing", onStarted);
    // Dihentikan dari luar (telepon, aplikasi lain): dilanjutkan pada sentuhan berikutnya.
    audio.addEventListener("pause", () => { if (isLive()) armUnlock(); });
    state.bgmElement = audio;
    state.bgmStallTimer = global.setTimeout(() => {
      state.bgmStallTimer = null;
      if (isLive() && state.procBgmTimer === null) startProceduralBGM(trackId);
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
    state.muted = !state.muted;
    applyGains();
    savePrefs();
    return state.muted;
  }

  function setMute(flag) {
    state.muted = Boolean(flag);
    applyGains();
    savePrefs();
    return state.muted;
  }

  loadPrefs();
  armUnlock();
  bindRevive();

  global.AudioFX = Object.freeze({
    playBGM,
    stopBGM,
    playSFX,
    setVolume,
    toggleMute,
    setMute,
    unlock: unlockAudio,
    isMuted: () => state.muted,
    getCurrentTrack: () => state.currentTrack,
    getVolumes: () => ({ bgm: state.bgmVolume, sfx: state.sfxVolume })
  });
})(typeof window !== "undefined" ? window : globalThis);
