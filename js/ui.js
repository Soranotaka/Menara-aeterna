/**
 * Menara Aeterna PWA (v3.0) — Global UI Controller, Panels & Standalone Fallback
 * File   : js/ui.js
 * Global : window.UI
 * Kontrak: P0 Bab 3.1 (window.UI), Bab 5.2 (Standalone Test), index.html DOM Hooks
 * Delegasi: [data-go], [data-open], [data-close]
 */
(function (global) {
  "use strict";

  const SAVE_KEY = "aeterna_pwa_save_v3";

  const PANEL_ALIAS = {
    skill: "skills",
    skills: "skills",
    bag: "gear",
    gear: "gear",
    item: "gear",
    setting: "settings",
    settings: "settings",
    party: "party",
    market: "market",
    quest: "quest",
    explore: "explore"
  };

  const SCREEN_MAP = {
    TITLE:   "screen-title",
    TOWN:    "screen-town",
    ROAMING: "screen-roaming",
    BATTLE:  "screen-battle",
    STORY:   "screen-story",
    MENU:    "screen-menu"
  };

  const TOWNS = {
    1:  { name: "Firstbell",      desc: "Kota aman Lantai 1. Lonceng tembaga menandai awal perjalanan 100 lantai." },
    2:  { name: "Ironhaven",      desc: "Kota bengkel dan pasar besi Zona 2. Markas pandai besi garis depan." },
    3:  { name: "Verdant Gate",   desc: "Pemukiman rimba Zona 3 yang dipagari menara pandang kayu." },
    4:  { name: "Cinderport",     desc: "Pelabuhan abu Zona 4 tempat para pemburu material berkumpul." },
    5:  { name: "Mirrorhold",     desc: "Benteng batu pualam Zona 5 dengan lorong gema yang tenang." },
    6:  { name: "Frostwatch",     desc: "Pos perapian Zona 6 di tengah badai salju abadi." },
    7:  { name: "Gilded Spire",   desc: "Kota niaga tinggi Zona 7 tempat arsip Glass Ledger beredar." },
    8:  { name: "Ashen Ward",     desc: "Kubu pertahanan Zona 8 menjelang puncak pertempuran berat." },
    9:  { name: "Obsidian Rest",  desc: "Tempat peristirahatan terakhir sebelum gerbang Lantai 90." },
    10: { name: "Crown Sanctum",  desc: "Kota tertinggi Zona 10. Puncak Menara Aeterna di depan mata." }
  };

  const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

  const STAT_META = [
    { key: "might", label: "Might",     hint: "ATK senjata standar/berat & daya Break" },
    { key: "agi",   label: "Agility",   hint: "SPD CTB, CRIT%, EVA%, senjata ringan/ganda" },
    { key: "end",   label: "Endurance", hint: "Max HP, DEF fisik, tahan Bleeding/Poison" },
    { key: "ins",   label: "Insight",   hint: "Cahaya lentera, penetrasi, Parry feint, teka-teki" },
    { key: "res",   label: "Resolve",   hint: "Max FP, pemulihan FP, tahan Stres" }
  ];

  const CONSUMABLE_CATALOG = [
    { id: "potion",      name: "Potion",       price: 35,  group: "pot", desc: "Pulihkan 45% Max HP" },
    { id: "high_potion", name: "High Potion",  price: 110, group: "pot", desc: "Pulihkan 80% Max HP" },
    { id: "antidote",    name: "Antidote",     price: 30,  group: "med", desc: "Sembuhkan Poison" },
    { id: "bandage",     name: "Bandage",      price: 30,  group: "med", desc: "Sembuhkan Bleeding + 15% HP" },
    { id: "smoke_bomb",  name: "Smoke Bomb",   price: 60,  group: "med", desc: "Kabur cepat dari laga reguler" }
  ];

  // --- Standalone Fallback Sistem (P0 Bab 5.2) ---
  // Hanya aktif bila js/sistem.js TIDAK dimuat (uji mandiri ui.js). State dummy hidup di memori saja:
  // tidak membaca dan tidak menulis save (localStorage) agar tidak pernah tercampur dengan permainan asli.
  function createDummyState(mode) {
    return {
      meta: { version: "3.0", mode: mode || "STANDARD", autoTiming: false, savedAt: Date.now() },
      world: {
        day: 1, zone: 1, floor: 1, highestFloor: 5, locationType: "TOWN",
        population: 10000, coins: 250, stress: 12, activeArc: "arc1",
        activeParty: ["sora"], activeDossier: null,
        unlockedMiniDungeons: ["md_z1_1"], clearedDungeons: []
      },
      roster: {
        sora: {
          id: "sora", name: "Soranotaka", alive: true, recruited: true,
          lv: 1, exp: 40, statPoints: 3, sp: 2,
          hp: 120, maxHp: 120, fp: 8, maxFp: 8,
          stance: "BALANCED", leftHand: "FREE_HAND",
          stats: { might: 5, agi: 5, end: 5, ins: 6, res: 5 },
          skills: { sora_thrust: 1 },
          equip: { weapon: "wpn_z1_c_sword", offhand: null, armor: "arm_z1_c_vest", acc: null }
        },
        toma: {
          id: "toma", name: "Toma", alive: true, recruited: true, trust: 2,
          lv: 1, exp: 30, statPoints: 0, sp: 1,
          hp: 130, maxHp: 130, fp: 8, maxFp: 8,
          stats: { might: 7, agi: 4, end: 6, ins: 3, res: 5 },
          skills: { comp_strike: 1 },
          equip: { weapon: "wpn_z1_c_club", offhand: null, armor: "arm_z1_c_vest", acc: null }
        },
        shiori: {
          id: "shiori", name: "Shiori", alive: true, recruited: false, trust: 1,
          lv: 1, exp: 0, statPoints: 0, sp: 1,
          hp: 100, maxHp: 100, fp: 8, maxFp: 8,
          stats: { might: 3, agi: 7, end: 4, ins: 7, res: 4 },
          skills: { comp_strike: 1 },
          equip: { weapon: null, offhand: null, armor: null, acc: null }
        }
      },
      inventory: {
        pouch: { potion: 4, high_potion: 0, antidote: 2, bandage: 2, smoke_bomb: 0 },
        bag: { potion: 3, high_potion: 1, antidote: 1, bandage: 2, smoke_bomb: 1 },
        materials: { mat_z1_u: 3, mat_z1_e: 1, mat_z1_l: 0 },
        gearBag: [
          { uid: "g_demo_1", baseId: "wpn_z1_u_blade", name: "Pedang Baja Firstbell", slot: "weapon", zone: 1, grade: "Uncommon", reinforce: 0, atk: 18, uniqueEffect: null },
          { uid: "g_demo_2", baseId: "shd_z1_c_buckler", name: "Buckler Kayu", slot: "offhand", zone: 1, grade: "Common", reinforce: 0, def: 6, isShield: true, uniqueEffect: null }
        ],
        unappraised: [
          { uid: "u_demo_1", name: "Bilah Berkarat Misterius", zone: 1, minGrade: "Uncommon" }
        ]
      },
      quests: {
        active: [
          { id: "mq_z1_first_step", type: "MAIN", title: "Langkah Pertama di Firstbell", progress: 0, target: 1 },
          { id: "bq_z1_wolves", type: "BOARD", title: "Perburuan Serigala Gerbang", progress: 1, target: 3 }
        ],
        completed: []
      },
      flags: {
        UNIQUE_AWAKENED: false, DUAL_WIELDER: false,
        JINPEI_ACTIVE: false, AKANE_ACTIVE: false,
        HOLLOW_TITLE: false, KAGEROU_MET: false
      }
    };
  }

  function ensureSistemFallback() {
    if (global.Sistem) return;
    const dummy = {
      _isDummy: true,
      state: createDummyState("STANDARD"),

      newGame: function (mode) {
        this.state = createDummyState(mode || "STANDARD");
        this.save();
        return this.state;
      },

      save: function () { return true; },

      hasSave: function () { return false; },

      load: function () { return false; },

      exportCode: function () {
        try {
          return btoa(unescape(encodeURIComponent(JSON.stringify(this.state))));
        } catch (_) { return JSON.stringify(this.state); }
      },

      importCode: function (code) {
        try {
          const txt = String(code || "").trim();
          const jsonStr = txt.startsWith("{") ? txt : decodeURIComponent(escape(atob(txt)));
          const parsed = JSON.parse(jsonStr);
          if (!parsed || !parsed.world || !parsed.roster) return false;
          this.state = parsed;
          return true;
        } catch (_) { return false; }
      },

      getDerivedStats: function (charId) {
        const ch = this.state.roster[charId];
        if (!ch) return { maxHp: 100, maxFp: 8, atk: 10, def: 5, spd: 100, crit: 5, eva: 5, res: 5, lanternRadius: 3, pouchPotMax: 6, pouchMedMax: 4 };
        const s = ch.stats || { might: 5, agi: 5, end: 5, ins: 5, res: 5 };
        const pouchBonus = (ch.skills && ch.skills.sora_pouch) || 0;
        const maxHp = 80 + (ch.lv * 10) + (s.end * 8);
        const maxFp = 6 + Math.floor(s.res * 0.5);
        return {
          maxHp: maxHp,
          maxFp: maxFp,
          atk: 12 + (s.might * 3) + (s.agi * 1) + (ch.lv * 2),
          def: 6 + (s.end * 2) + ch.lv,
          spd: 90 + (s.agi * 4),
          crit: Math.min(60, 5 + Math.floor(s.agi * 1.2)),
          eva: Math.min(45, 3 + Math.floor(s.agi * 0.8)),
          res: Math.min(75, s.end * 2 + s.res),
          lanternRadius: 3 + Math.floor(s.ins / 3),
          pouchPotMax: 6 + pouchBonus,
          pouchMedMax: 4 + pouchBonus
        };
      },

      addExp: function (amount) {
        const amt = Number(amount || 0);
        if (amt <= 0) return;
        const active = this.state.world.activeParty || ["sora"];
        Object.keys(this.state.roster).forEach((id) => {
          const ch = this.state.roster[id];
          if (!ch || !ch.recruited || ch.alive === false) return;
          const mult = active.indexOf(id) !== -1 ? 1.0 : 0.75;
          ch.exp = (ch.exp || 0) + Math.round(amt * mult);
          while (ch.exp >= 200 * ch.lv && ch.lv < 100) {
            ch.exp -= 200 * ch.lv;
            ch.lv += 1;
            ch.statPoints = (ch.statPoints || 0) + 3;
            ch.sp = (ch.sp || 0) + 1;
            const d = this.getDerivedStats(id);
            ch.maxHp = d.maxHp; ch.hp = d.maxHp;
            ch.maxFp = d.maxFp; ch.fp = d.maxFp;
          }
        });
        this.save();
      },

      autoRefillPouch: function () {
        const d = this.getDerivedStats("sora");
        const p = this.state.inventory.pouch;
        const s = this.state.inventory.bag;
        const fillGroup = (keys, cap) => {
          let cur = keys.reduce((acc, k) => acc + (p[k] || 0), 0);
          keys.forEach((k) => {
            while (cur < cap && (s[k] || 0) > 0) {
              p[k] = (p[k] || 0) + 1;
              s[k] -= 1;
              cur += 1;
            }
          });
        };
        fillGroup(["potion", "high_potion"], d.pouchPotMax);
        fillGroup(["antidote", "bandage", "smoke_bomb"], d.pouchMedMax);
        this.save();
      },

      setFlag: function (k, v) { this.state.flags[k] = v; },
      hasFlag: function (k) { return Boolean(this.state.flags && this.state.flags[k]); },
      enterZone: function (z) { this.state.world.zone = z; }
    };

    global.Sistem = dummy;
  }

  // --- Internal UI State ---
  let currentScreen = "TITLE";
  let prevScreen = "TOWN";
  let currentPanel = null;

  const uiState = {
    exploreFloor: 1,
    exploreMapType: "FLOOR",
    questTab: "MAIN",
    marketTab: "PASAR",
    partyCharId: "sora",
    pendingStats: { might: 0, agi: 0, end: 0, ins: 0, res: 0 },
    skillCharId: "sora",
    skillBranchId: null,
    selectedSkillId: null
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

  // Tombol Lanjutkan hanya memakai Sistem.hasSave() (P0 Bab 2.2 butir 3).
  function hasSavedGame() {
    if (global.Sistem && typeof global.Sistem.hasSave === "function") {
      try { return Boolean(global.Sistem.hasSave()); }
      catch (_) { return false; }
    }
    try { return Boolean(localStorage.getItem(SAVE_KEY)); }
    catch (_) { return false; }
  }

  function refreshContinueButton() {
    if ($("btn-continue")) $("btn-continue").disabled = !hasSavedGame();
  }

  // State null (belum ada permainan / run Ironman berakhir): kosongkan tampilan HUD tanpa membaca state.
  function clearHUD() {
    ["hud-floor", "hud-zone", "hud-hp-text", "hud-fp-text", "hud-coins", "hud-date"].forEach(function (id) {
      if ($(id)) $(id).textContent = "-";
    });
    if ($("hud-hp-fill")) $("hud-hp-fill").style.width = "0%";
    if ($("hud-fp-fill")) $("hud-fp-fill").style.width = "0%";
  }

  function getRecruitedChars() {
    const roster = (global.Sistem && global.Sistem.state && global.Sistem.state.roster) || {};
    return Object.keys(roster)
      .map((id) => roster[id])
      .filter((c) => c && c.recruited);
  }

  // --- Core API: UI.toast, UI.updateHUD, UI.switchScreen ---
  function toast(msg, type) {
    const root = $("toast-root");
    if (!root) return;
    const kind = type || "info";
    const el = document.createElement("div");
    el.className = "toast toast-" + kind;
    el.dataset.type = kind;
    el.textContent = String(msg || "");
    root.appendChild(el);

    while (root.children.length > 4) {
      root.removeChild(root.firstChild);
    }
    setTimeout(function () {
      el.classList.add("fade-out");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, 2600);
  }

  function updateHUD() {
    ensureSistemFallback();
    const st = global.Sistem.state;
    if (!st || !st.world || !st.roster) {
      clearHUD();
      refreshContinueButton();
      return;
    }

    const sora = st.roster.sora;
    const derived = global.Sistem.getDerivedStats ? global.Sistem.getDerivedStats("sora") : { maxHp: sora.maxHp, maxFp: sora.maxFp };
    const maxHp = Math.max(1, derived.maxHp || sora.maxHp || 120);
    const maxFp = Math.max(1, derived.maxFp || sora.maxFp || 8);
    const hp = Math.min(maxHp, Math.max(0, sora.hp != null ? sora.hp : maxHp));
    const fp = Math.min(maxFp, Math.max(0, sora.fp != null ? sora.fp : maxFp));

    if ($("hud-floor")) $("hud-floor").textContent = String(st.world.floor || 1);
    if ($("hud-zone")) $("hud-zone").textContent = String(st.world.zone || 1);
    if ($("hud-hp-fill")) $("hud-hp-fill").style.width = Math.round((hp / maxHp) * 100) + "%";
    if ($("hud-hp-text")) $("hud-hp-text").textContent = hp + "/" + maxHp;
    if ($("hud-fp-fill")) $("hud-fp-fill").style.width = Math.round((fp / maxFp) * 100) + "%";
    if ($("hud-fp-text")) $("hud-fp-text").textContent = fp + "/" + maxFp;
    if ($("hud-coins")) $("hud-coins").textContent = String(st.world.coins || 0);
    if ($("hud-date")) $("hud-date").textContent = formatDateFromDay(st.world.day || 1);

    // Perbarui layar Kota bila elemen tersedia
    const town = TOWNS[st.world.zone] || TOWNS[1];
    if ($("town-name")) $("town-name").textContent = town.name;
    if ($("town-desc")) $("town-desc").textContent = town.desc;
    if ($("town-stress-fill")) $("town-stress-fill").style.width = Math.min(100, Math.max(0, st.world.stress || 0)) + "%";
    if ($("town-pop")) $("town-pop").textContent = Number(st.world.population || 10000).toLocaleString("id-ID");
    if ($("town-mode")) $("town-mode").textContent = st.meta && st.meta.mode === "IRONMAN" ? "Aeterna" : "Standar";

    refreshContinueButton();
  }

  function closeModal() {
    const root = $("modal-root");
    if (root) root.hidden = true;
    document.querySelectorAll("#sheet-body .panel").forEach((p) => { p.hidden = true; });
    currentPanel = null;
    // Pemilihan party yang ditutup tanpa "Berangkat" = batal.
    if (pendingPartyPick) {
      const cb = pendingPartyPick;
      pendingPartyPick = null;
      cb({ ok: false, cancelled: true });
    }
  }

  // --- Pilih Party (P0 v3.6 Bab 9.1) ---
  // Satu-satunya daftar pilihan party: dipakai saat masuk Dungeon L5 / Labirin (context "DUNGEON").
  // Kandidat dari Sistem.getPartyCandidates() (sudah direkrut dan hidup). Sora selalu ikut.
  // onDone(res): res = hasil Sistem.setActiveParty, atau { ok:false, cancelled:true } bila ditutup.
  let pendingPartyPick = null;

  function pickParty(opts, onDone) {
    const o = opts || {};
    const done = typeof onDone === "function" ? onDone : function () {};
    const sis = global.Sistem;
    const ctx = String(o.context || "DUNGEON").toUpperCase();
    if (!sis || !sis.state || typeof sis.setActiveParty !== "function") {
      done({ ok: false, cancelled: true });
      return;
    }
    const st = sis.state;
    const candidates = (typeof sis.getPartyCandidates === "function" ? sis.getPartyCandidates() : ["sora"])
      .filter((id) => id !== "sora" && st.roster[id]);
    if (!candidates.length) {
      done(sis.setActiveParty(["sora"], ctx));
      return;
    }

    const body = $("sheet-body");
    const root = $("modal-root");
    if (!body || !root) {
      done(sis.setActiveParty(["sora"], ctx));
      return;
    }
    if (pendingPartyPick) closeModal();

    let panel = $("panel-partypick");
    if (!panel) {
      panel = document.createElement("div");
      panel.className = "panel";
      panel.id = "panel-partypick";
      panel.dataset.title = "Pilih party";
      body.appendChild(panel);
    }
    document.querySelectorAll("#sheet-body .panel").forEach((p) => { p.hidden = true; });
    panel.hidden = false;
    root.hidden = false;
    currentPanel = "partypick";
    if ($("sheet-title")) $("sheet-title").textContent = panel.dataset.title;

    const selected = [];
    const render = function () {
      panel.innerHTML = "";
      const info = document.createElement("p");
      info.className = "muted";
      info.textContent = "Sora selalu ikut. Pilih sampai 3 companion (" + selected.length + "/3). "
        + "Yang tidak ikut mendapat 75% Reserve EXP.";
      panel.appendChild(info);

      const chips = document.createElement("div");
      chips.className = "chips";
      candidates.forEach((id) => {
        const ch = st.roster[id];
        const b = document.createElement("button");
        b.type = "button";
        b.className = "chip" + (selected.indexOf(id) !== -1 ? " on" : "");
        b.textContent = ch.name + " · Lv " + ch.lv;
        b.addEventListener("click", function () {
          playClick();
          const idx = selected.indexOf(id);
          if (idx !== -1) selected.splice(idx, 1);
          else if (selected.length < 3) selected.push(id);
          else { toast("Party maksimal 4 orang.", "warn"); return; }
          render();
        });
        chips.appendChild(b);
      });
      panel.appendChild(chips);

      const go = document.createElement("button");
      go.type = "button";
      go.className = "btn primary big";
      go.textContent = "Berangkat";
      go.addEventListener("click", function () {
        playClick();
        const res = sis.setActiveParty(["sora"].concat(selected), ctx);
        pendingPartyPick = null;
        closeModal();
        updateHUD();
        done(res);
      });
      panel.appendChild(go);
    };
    render();
    pendingPartyPick = done;
  }

  function switchScreen(screenName) {
    ensureSistemFallback();
    const key = String(screenName || "TITLE").toUpperCase();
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
    const runEnded = key === "TITLE" && currentScreen !== "TITLE" && !global.Sistem._isDummy && !global.Sistem.state;
    if (runEnded) {
      prevScreen = "TOWN";
    }

    closeModal();
    currentScreen = key;

    document.querySelectorAll("#screens .screen").forEach((sec) => {
      sec.classList.toggle("active", sec.id === targetId);
    });

    const hud = $("hud");
    if (hud) hud.hidden = (key === "TITLE");

    if (key === "TOWN" && global.AudioFX && typeof global.AudioFX.playBGM === "function") {
      try { global.AudioFX.playBGM("town"); } catch (_) { /* ignore */ }
    }

    if (key === "ROAMING" && global.Roaming && typeof global.Roaming.resume === "function") {
      try { global.Roaming.resume(); } catch (_) { /* ignore */ }
    }

    updateHUD();
    if (runEnded) {
      toast("Run Aeterna berakhir. Save telah dihapus.", "danger");
    }
  }

  // --- Panel Modal: Pembuka & Renderer ---
  function openPanel(rawName) {
    ensureSistemFallback();
    const name = PANEL_ALIAS[String(rawName || "").toLowerCase()];
    if (!name) {
      toast("Panel tidak tersedia: " + rawName, "warn");
      return;
    }

    const panel = $("panel-" + name);
    const root = $("modal-root");
    if (!panel || !root) return;

    document.querySelectorAll("#sheet-body .panel").forEach((p) => { p.hidden = true; });
    panel.hidden = false;
    root.hidden = false;
    currentPanel = name;

    const title = $("sheet-title");
    if (title) title.textContent = panel.dataset.title || name;

    if (name === "explore") renderExplorePanel();
    else if (name === "quest") renderQuestPanel();
    else if (name === "market") renderMarketPanel();
    else if (name === "party") renderPartyPanel();
    else if (name === "skills") renderSkillsPanel();
    else if (name === "gear") renderGearPanel();
    else if (name === "settings") renderSettingsPanel();
  }

  // --- 1. Panel Explore ---
  function renderExplorePanel() {
    const st = global.Sistem.state;
    const maxFloor = Math.max(1, Math.min(100, st.world.highestFloor || 1));
    uiState.exploreFloor = Math.max(1, Math.min(maxFloor, uiState.exploreFloor || st.world.floor || 1));

    const f = uiState.exploreFloor;
    const zone = Math.ceil(f / 10);
    const mod = f % 10;

    if ($("floor-sel")) $("floor-sel").textContent = String(f);
    if ($("floor-prev")) $("floor-prev").disabled = f <= 1;
    if ($("floor-next")) $("floor-next").disabled = f >= maxFloor;

    const types = [];
    if (mod === 0) {
      types.push({ id: "LABYRINTH", label: "Labirin & Raid L" + f });
    } else if (mod === 5) {
      types.push({ id: "DUNGEON_L5", label: "Dungeon L" + f });
      types.push({ id: "FLOOR", label: "Lantai Reguler" });
    } else {
      types.push({ id: "FLOOR", label: "Lantai Reguler" });
    }

    const mdPrefix = "md_z" + zone + "_";
    const hasMini = (st.world.unlockedMiniDungeons || []).some((id) => id.startsWith(mdPrefix));
    if (hasMini) types.push({ id: "MINI_DUNGEON", label: "Mini Dungeon Z" + zone });

    if (!types.some((t) => t.id === uiState.exploreMapType)) {
      uiState.exploreMapType = types[0].id;
    }

    const town = TOWNS[zone] || TOWNS[1];
    const info = $("floor-info");
    if (info) {
      info.textContent = "Zona " + zone + " (" + town.name + ") · Target Lv " + (zone * 10)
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
      if (global.Sistem.autoRefillPouch) global.Sistem.autoRefillPouch();
      if (typeof global.Sistem.setLocation === "function") global.Sistem.setLocation({ locationType: "TOWN" });
      switchScreen("TOWN");
      toast("Kembali ke " + (TOWNS[zone] ? TOWNS[zone].name : "Kota") + ". Pouch diisi ulang.", "info");
    };
  }

  function launchExplore() {
    const floor = uiState.exploreFloor;
    const zone = Math.ceil(floor / 10);
    const mapType = uiState.exploreMapType;

    // Dungeon L5 / Labirin: pilih party dulu (Bab 9.1). Batal = tetap di kota.
    if ((mapType === "DUNGEON_L5" || mapType === "LABYRINTH") && global.Sistem.state &&
        global.Sistem.state.world.partyContext !== "DUNGEON") {
      pickParty({ context: "DUNGEON", mapType: mapType, floor: floor }, function (res) {
        if (res && res.ok) startExplore(floor, zone, mapType);
      });
      return;
    }
    startExplore(floor, zone, mapType);
  }

  function startExplore(floor, zone, mapType) {
    if (typeof global.Sistem.setLocation === "function") {
      global.Sistem.setLocation({ floor: floor, zone: zone, locationType: mapType });
    }
    closeModal();
    switchScreen("ROAMING");

    if (global.Roaming && typeof global.Roaming.start === "function") {
      global.Roaming.start({
        floor: floor,
        zone: zone,
        mapType: mapType,
        onExitTown: makeExitToTown(zone)
      });
    } else {
      toast("Masuk Lantai " + floor + " (" + mapType + ") — roaming.js belum dimuat.", "info");
    }
  }

  // Posisi pemain saat menekan Simpan (Bab 2.4): hanya bila sedang di peta (atau menu dibuka dari peta).
  function capturePlayerPosition() {
    const S = global.Sistem;
    if (!S || !S.state || typeof S.setPlayerPosition !== "function") return;
    const onMap = currentScreen === "ROAMING" || (currentScreen === "MENU" && prevScreen === "ROAMING");
    if (!onMap || !global.Roaming || typeof global.Roaming.getPosition !== "function") return;
    const pos = global.Roaming.getPosition();
    if (pos) S.setPlayerPosition(pos);
  }

  function savePlayerGame() {
    capturePlayerPosition();
    return global.Sistem.save();
  }

  // --- 2. Panel Quest ---
  function renderQuestPanel() {
    const st = global.Sistem.state;
    const tab = uiState.questTab;
    document.querySelectorAll("#quest-tabs button").forEach((b) => {
      b.classList.toggle("on", b.dataset.tab === tab);
    });

    const listEl = $("quest-list");
    if (!listEl) return;
    listEl.innerHTML = "";

    const active = (st.quests && st.quests.active || []).filter((q) => (q.type || "MAIN") === tab);
    const catalog = (global.AeternaData && global.AeternaData.quests) || [];
    const doneIds = (st.quests && st.quests.completed) || [];

    if (!active.length) {
      const li = document.createElement("li");
      li.className = "muted";
      li.textContent = "Belum ada quest aktif di jalur ini.";
      listEl.appendChild(li);
    } else {
      active.forEach((q) => {
        const meta = catalog.find((c) => c.id === q.id) || {};
        const li = document.createElement("li");
        const ready = (q.progress || 0) >= (q.target || 1);
        li.innerHTML = "<div><b>" + (q.title || meta.title || q.id) + "</b>"
          + "<small class='muted'>Progres: " + (q.progress || 0) + "/" + (q.target || 1) + "</small></div>";

        if (ready) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn primary";
          btn.textContent = "Klaim";
          btn.addEventListener("click", function () {
            playClick();
            // Klaim lewat Sistem.completeQuest (hadiah dari QUEST_CATALOG, sumber QUEST).
            const res = typeof global.Sistem.completeQuest === "function" ? global.Sistem.completeQuest(q.id) : null;
            if (!res || !res.ok) toast((res && res.message) || "Quest belum bisa diklaim.", "warn");
            updateHUD();
            renderQuestPanel();
          });
          li.appendChild(btn);
        }
        listEl.appendChild(li);
      });
    }

    if (doneIds.length) {
      const sep = document.createElement("li");
      sep.className = "muted";
      sep.textContent = "Selesai total: " + doneIds.length + " quest";
      listEl.appendChild(sep);
    }
  }

  // --- 3. Panel Market (Pasar, Tempa, Appraiser, Glass Ledger) ---
  function renderMarketPanel() {
    const st = global.Sistem.state;
    const tab = uiState.marketTab;
    document.querySelectorAll("#market-tabs button").forEach((b) => {
      b.classList.toggle("on", b.dataset.tab === tab);
    });

    const body = $("market-body");
    if (!body) return;
    body.innerHTML = "";

    const header = document.createElement("p");
    header.className = "muted";
    header.textContent = "Koin tersedia: " + (st.world.coins || 0);
    body.appendChild(header);

    if (tab === "PASAR") {
      const ul = document.createElement("ul");
      ul.className = "list";
      const zoneNow = st.world.zone || 1;
      CONSUMABLE_CATALOG.forEach((catItem) => {
        // Harga mengikuti data resmi (pricePerZone x zona) agar sama dengan yang ditagih Sistem.buyConsumable.
        const official = global.AeternaData && global.AeternaData.CONSUMABLES && global.AeternaData.CONSUMABLES[catItem.id];
        const item = Object.assign({}, catItem, official ? { price: official.pricePerZone * zoneNow } : {});
        const owned = (st.inventory.pouch[item.id] || 0) + (st.inventory.bag[item.id] || 0);
        const li = document.createElement("li");
        li.innerHTML = "<div><b>" + item.name + "</b> <small class='muted'>(Punya " + owned + ")</small><br><small class='muted'>" + item.desc + "</small></div>";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn primary";
        btn.textContent = item.price + " K";
        btn.disabled = st.world.coins < item.price;
        btn.addEventListener("click", function () {
          playClick();
          if (st.world.coins < item.price) return;
          const res = typeof global.Sistem.buyConsumable === "function" ? global.Sistem.buyConsumable(item.id, 1) : null;
          if (res && res.ok) toast("Membeli " + item.name + ".", "success");
          else toast((res && res.message) || "Pembelian gagal.", "warn");
          updateHUD();
          renderMarketPanel();
        });
        li.appendChild(btn);
        ul.appendChild(li);
      });
      body.appendChild(ul);
      return;
    }

    if (tab === "TEMPA") {
      const bag = st.inventory.gearBag || [];
      if (!bag.length) {
        body.innerHTML += "<p class='muted'>Tidak ada gear di tas untuk di-Reinforce.</p>";
        return;
      }
      const ul = document.createElement("ul");
      ul.className = "list";
      bag.forEach((g) => {
        const r = Number(g.reinforce || 0);
        // Biaya dari Sistem.getReinforceCost (yang juga dipakai Sistem.reinforceGear).
        const info = typeof global.Sistem.getReinforceCost === "function" ? global.Sistem.getReinforceCost(g.uid) : null;
        const cost = info && info.ok ? info.coins : (r + 1) * 120;
        const needSpecialist = (g.grade === "Epic" || g.grade === "Legendary" || g.grade === "Myth") && !global.Sistem.hasFlag("AKANE_ACTIVE");
        const li = document.createElement("li");
        li.innerHTML = "<div><b>" + g.name + (r > 0 ? " +" + r : "") + "</b><br><small class='muted'>" + (g.grade || "Common") + " · " + g.slot + "</small></div>";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn primary";
        btn.disabled = r >= 2 || st.world.coins < cost || needSpecialist;
        btn.textContent = r >= 2 ? "Maks +2" : (needSpecialist ? "Butuh Akane" : "Tempa +" + (r + 1) + " (" + cost + "K)");
        btn.addEventListener("click", function () {
          playClick();
          const res = typeof global.Sistem.reinforceGear === "function" ? global.Sistem.reinforceGear(g.uid) : null;
          if (!res || !res.ok) toast((res && res.message) || "Tempa gagal.", "warn");
          updateHUD();
          renderMarketPanel();
        });
        li.appendChild(btn);
        ul.appendChild(li);
      });
      body.appendChild(ul);
      return;
    }

    if (tab === "APPRAISER") {
      const list = st.inventory.unappraised || [];
      if (!list.length) {
        body.innerHTML += "<p class='muted'>Tidak ada item yang belum dinilai.</p>";
        return;
      }
      const ul = document.createElement("ul");
      ul.className = "list";
      list.forEach((u, idx) => {
        const fee = (u.zone || 1) * 60;
        const needJinpei = (u.minGrade === "Epic" || u.minGrade === "Legendary") && !global.Sistem.hasFlag("JINPEI_ACTIVE");
        const li = document.createElement("li");
        li.innerHTML = "<div><b>" + u.name + "</b><br><small class='muted'>Zona " + (u.zone || 1) + " · Min " + (u.minGrade || "Common") + "</small></div>";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn primary";
        btn.disabled = st.world.coins < fee || needJinpei;
        btn.textContent = needJinpei ? "Butuh Jinpei" : "Nilai (" + fee + "K)";
        btn.addEventListener("click", function () {
          playClick();
          const res = typeof global.Sistem.appraiseItem === "function" ? global.Sistem.appraiseItem(u.uid) : null;
          if (!res || !res.ok) toast((res && res.message) || "Penilaian gagal.", "warn");
          updateHUD();
          renderMarketPanel();
        });
        li.appendChild(btn);
        ul.appendChild(li);
      });
      body.appendChild(ul);
      return;
    }

    if (tab === "LEDGER") {
      const z = st.world.zone || 1;
      const bossId = "boss_l" + (z * 10);
      const mdId = "md_z" + z + "_2";
      const ul = document.createElement("ul");
      ul.className = "list";

      const dossiers = [
        // Biaya sama dengan yang ditagih Sistem.buyBossDossier (400 x zona boss).
        { effect: "DEF_DOWN",   label: "Dossier Boss L" + (z * 10) + " (DEF Turun)", cost: 400 * z },
        { effect: "BREAK_DOWN", label: "Dossier Boss L" + (z * 10) + " (-1 Break Awal)", cost: 400 * z }
      ];
      dossiers.forEach((d) => {
        const active = st.world.activeDossier && st.world.activeDossier.bossId === bossId && st.world.activeDossier.effect === d.effect;
        const li = document.createElement("li");
        li.innerHTML = "<div><b>" + d.label + "</b><br><small class='muted'>Aktif di Safe Alcove Raid L" + (z * 10) + "</small></div>";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn primary";
        btn.disabled = active || st.world.coins < d.cost;
        btn.textContent = active ? "Dimiliki" : d.cost + " K";
        btn.addEventListener("click", function () {
          playClick();
          const res = typeof global.Sistem.buyBossDossier === "function" ? global.Sistem.buyBossDossier(bossId, d.effect) : null;
          if (!res || !res.ok) toast((res && res.message) || "Dossier gagal dibeli.", "warn");
          updateHUD();
          renderMarketPanel();
        });
        li.appendChild(btn);
        ul.appendChild(li);
      });

      const unlocked = (st.world.unlockedMiniDungeons || []).indexOf(mdId) !== -1;
      const mdCost = 150 * z; // sama dengan Sistem.buyMiniDungeonCoords (150 x zona)
      const liMd = document.createElement("li");
      liMd.innerHTML = "<div><b>Koordinat Mini Dungeon Rahasia Z" + z + "</b><br><small class='muted'>Membuka jalur cabang & peti material</small></div>";
      const btnMd = document.createElement("button");
      btnMd.type = "button";
      btnMd.className = "btn primary";
      btnMd.disabled = unlocked || st.world.coins < mdCost;
      btnMd.textContent = unlocked ? "Terbuka" : mdCost + " K";
      btnMd.addEventListener("click", function () {
        playClick();
        const res = typeof global.Sistem.buyMiniDungeonCoords === "function" ? global.Sistem.buyMiniDungeonCoords(mdId) : null;
        if (!res || !res.ok) toast((res && res.message) || "Koordinat gagal dibeli.", "warn");
        updateHUD();
        renderMarketPanel();
      });
      liMd.appendChild(btnMd);
      ul.appendChild(liMd);
      body.appendChild(ul);
    }
  }

  // --- 4. Panel Party & Stat Allocation ---
  function resetPendingStats() {
    uiState.pendingStats = { might: 0, agi: 0, end: 0, ins: 0, res: 0 };
  }

  function renderPartyPanel() {
    const st = global.Sistem.state;
    const recruited = getRecruitedChars();
    if (!st.roster[uiState.partyCharId] || !st.roster[uiState.partyCharId].recruited) {
      uiState.partyCharId = "sora";
      resetPendingStats();
    }

    const chips = $("party-list");
    if (chips) {
      chips.innerHTML = "";
      recruited.forEach((ch) => {
        const inParty = (st.world.activeParty || []).indexOf(ch.id) !== -1;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "chip" + (ch.id === uiState.partyCharId ? " on" : "");
        // Gugur permanen (Mode Aeterna) dibedakan dari KO biasa (HP 0, pulih di kota).
        const status = ch.alive === false ? " (Gugur)" : ((Number(ch.hp) || 0) <= 0 ? " (KO)" : "");
        b.textContent = ch.name + (inParty ? " ★" : "") + status;
        b.addEventListener("click", function () {
          playClick();
          uiState.partyCharId = ch.id;
          resetPendingStats();
          renderPartyPanel();
        });
        chips.appendChild(b);
      });
    }

    const ch = st.roster[uiState.partyCharId];
    const derived = global.Sistem.getDerivedStats(ch.id);
    const inParty = (st.world.activeParty || []).indexOf(ch.id) !== -1;
    const detail = $("party-detail");

    if (detail) {
      detail.innerHTML = ""
        + "<p><b>" + ch.name + "</b> · Lv " + ch.lv + " <small class='muted'>(EXP " + ch.exp + "/" + (200 * ch.lv) + ")</small></p>"
        + "<p class='muted'>HP " + ch.hp + "/" + derived.maxHp + " · FP " + ch.fp + "/" + derived.maxFp
        + " · ATK " + derived.atk + " · DEF " + derived.def + " · SPD " + derived.spd
        + " · CRIT " + derived.crit + "% · EVA " + derived.eva + "%</p>";

      if (ch.id === "sora") {
        const stances = ["BALANCED", "VANGUARD", "ASSAULT"];
        if (global.Sistem.hasFlag("DUAL_WIELDER")) stances.push("TEMPEST");
        const row = document.createElement("div");
        row.className = "chips";
        stances.forEach((stc) => {
          const sb = document.createElement("button");
          sb.type = "button";
          sb.className = "chip" + (ch.stance === stc ? " on" : "");
          sb.textContent = stc;
          sb.addEventListener("click", function () {
            playClick();
            const res = typeof global.Sistem.setSoraStance === "function" ? global.Sistem.setSoraStance(stc) : null;
            if (res && res.ok) toast("Kuda-kuda Sora: " + stc, "info");
            else toast((res && res.message) || "Kuda-kuda tidak bisa dipakai.", "warn");
            renderPartyPanel();
          });
          row.appendChild(sb);
        });
        detail.appendChild(row);
      } else {
        // Panel Party hanya melihat & mengatur; party dibentuk situasional (adegan / masuk dungeon).
        const note = document.createElement("p");
        note.className = "muted";
        note.textContent = ch.alive === false
          ? "Gugur permanen. Tidak bisa ikut party lagi."
          : (inParty ? "Sedang ikut party." : "Tidak ikut party: menerima 75% Reserve EXP.");
        detail.appendChild(note);
      }
    }

    const spent = Object.values(uiState.pendingStats).reduce((a, b) => a + b, 0);
    const left = Math.max(0, (ch.statPoints || 0) - spent);
    if ($("stat-left")) $("stat-left").textContent = String(left);

    const rows = $("stat-rows");
    if (rows) {
      rows.innerHTML = "";
      STAT_META.forEach((m) => {
        const base = (ch.stats && ch.stats[m.key]) || 0;
        const add = uiState.pendingStats[m.key] || 0;
        const li = document.createElement("li");
        li.innerHTML = "<div><b>" + m.label + "</b> " + (base + add) + (add > 0 ? " (+" + add + ")" : "")
          + "<br><small class='muted'>" + m.hint + "</small></div>";

        const ctrls = document.createElement("div");
        ctrls.className = "row";
        const bMin = document.createElement("button");
        bMin.type = "button"; bMin.className = "icon-btn"; bMin.textContent = "−"; bMin.disabled = add <= 0;
        bMin.addEventListener("click", function () { uiState.pendingStats[m.key] -= 1; renderPartyPanel(); });

        const bAdd = document.createElement("button");
        bAdd.type = "button"; bAdd.className = "icon-btn"; bAdd.textContent = "+"; bAdd.disabled = left <= 0;
        bAdd.addEventListener("click", function () { uiState.pendingStats[m.key] += 1; renderPartyPanel(); });

        ctrls.appendChild(bMin);
        ctrls.appendChild(bAdd);
        li.appendChild(ctrls);
        rows.appendChild(li);
      });
    }

    if ($("btn-stat-reset")) $("btn-stat-reset").disabled = spent === 0;
    if ($("btn-stat-apply")) $("btn-stat-apply").disabled = spent === 0;
  }

  function applyPendingStats() {
    const st = global.Sistem.state;
    if (!st) return;
    const ch = st.roster[uiState.partyCharId];
    if (!ch) return;
    const spent = Object.values(uiState.pendingStats).reduce((a, b) => a + b, 0);
    if (spent <= 0 || spent > (ch.statPoints || 0)) return;

    // Alokasi lewat Sistem.allocateStat (validasi Stat Point, sinkron Max HP/FP, simpan).
    let failMsg = null;
    Object.keys(uiState.pendingStats).forEach((k) => {
      const n = uiState.pendingStats[k];
      if (n <= 0 || failMsg) return;
      const res = typeof global.Sistem.allocateStat === "function" ? global.Sistem.allocateStat(ch.id, k, n) : null;
      if (!res || !res.ok) failMsg = (res && res.message) || "Alokasi stat gagal.";
    });
    resetPendingStats();
    if (failMsg) toast(failMsg, "warn");
    else toast("Alokasi stat diterapkan!", "success");
    updateHUD();
    renderPartyPanel();
  }

  // --- 5. Panel Skill Tree ---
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
        reqFlag: meta.reqFlag || null,
        reqLv: meta.reqLv || 0,
        nodes: ids.filter((sid) => data.skills[sid])
      };
    });
  }

  // Kunci tingkat cabang dari SKILL_BRANCHES (reqFlag / reqLv). null = terbuka.
  function getBranchLockReason(branch, ch) {
    if (!branch) return null;
    if (branch.reqFlag && !global.Sistem.hasFlag(branch.reqFlag)) {
      return "Cabang terkunci hingga syarat cerita (" + branch.reqFlag + ") aktif.";
    }
    if (branch.reqLv && (ch.lv || 1) < branch.reqLv) {
      return "Cabang terkunci: minimal Level " + branch.reqLv + ".";
    }
    return null;
  }

  function getSkillLvOf(ch, skillId) {
    return Math.max(0, Math.floor(Number(ch && ch.skills && ch.skills[skillId]) || 0));
  }

  function formatSkillEffects(effects) {
    return (Array.isArray(effects) ? effects : []).map((e) => {
      const parts = Object.keys(e || {})
        .filter((k) => k !== "tag" && e[k] !== null && typeof e[k] !== "object")
        .map((k) => k + " " + e[k]);
      return (e && e.tag ? e.tag : "?") + (parts.length ? " (" + parts.join(", ") + ")" : "");
    }).join(" · ");
  }

  function addDetailLine(det, text, cls) {
    const p = document.createElement("div");
    if (cls) p.className = cls;
    p.textContent = text;
    det.appendChild(p);
  }

  function renderSkillsPanel() {
    const sis = global.Sistem;
    const st = sis && sis.state;
    if (!st || !st.roster) return; // K1: belum ada game baru/muat.

    const tree = $("skill-tree");
    const det = $("skill-detail");
    const learnBtn = $("btn-skill-learn");
    const data = getSkillData();

    const recruited = getRecruitedChars();
    if (!st.roster[uiState.skillCharId] || !st.roster[uiState.skillCharId].recruited) {
      uiState.skillCharId = recruited.length ? recruited[0].id : "sora";
      uiState.skillBranchId = null;
      uiState.selectedSkillId = null;
    }
    const ch = st.roster[uiState.skillCharId];
    if (!ch) return;

    const charWrap = $("skill-chars");
    if (charWrap) {
      charWrap.innerHTML = "";
      recruited.forEach((c) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "chip" + (c.id === ch.id ? " on" : "");
        b.textContent = c.name;
        b.addEventListener("click", function () {
          playClick();
          uiState.skillCharId = c.id;
          uiState.skillBranchId = null;
          uiState.selectedSkillId = null;
          renderSkillsPanel();
        });
        charWrap.appendChild(b);
      });
    }

    if ($("skill-sp")) $("skill-sp").textContent = String(ch.sp || 0);

    const brWrap = $("skill-branches");
    if (!data) {
      // Mode uji mandiri tanpa AeternaData: tidak ada daftar skill cadangan.
      if (brWrap) brWrap.innerHTML = "";
      if (tree) tree.innerHTML = "";
      if (det) det.textContent = "Data skill resmi (AeternaData) tidak dimuat.";
      if (learnBtn) { learnBtn.disabled = true; learnBtn.textContent = "Pelajari node"; }
      return;
    }

    const branches = getBranchesForChar(data, ch.id);
    if (!branches.length) {
      if (brWrap) brWrap.innerHTML = "";
      if (tree) tree.innerHTML = "";
      if (det) det.textContent = "Karakter ini belum punya skill tree di data resmi.";
      if (learnBtn) { learnBtn.disabled = true; learnBtn.textContent = "Pelajari node"; }
      return;
    }
    if (!branches.some((b) => b.id === uiState.skillBranchId)) {
      uiState.skillBranchId = branches[0].id;
      uiState.selectedSkillId = null;
    }

    if (brWrap) {
      brWrap.innerHTML = "";
      branches.forEach((br) => {
        const locked = Boolean(getBranchLockReason(br, ch));
        const b = document.createElement("button");
        b.type = "button";
        b.className = br.id === uiState.skillBranchId ? "on" : "";
        b.textContent = br.name + (locked ? " 🔒" : "");
        b.addEventListener("click", function () {
          playClick();
          uiState.skillBranchId = br.id;
          uiState.selectedSkillId = null;
          renderSkillsPanel();
        });
        brWrap.appendChild(b);
      });
    }

    const activeBranch = branches.find((b) => b.id === uiState.skillBranchId) || branches[0];
    const branchLock = getBranchLockReason(activeBranch, ch);
    if (activeBranch.nodes.indexOf(uiState.selectedSkillId) === -1) uiState.selectedSkillId = null;

    if (tree) {
      tree.innerHTML = "";
      activeBranch.nodes.forEach((sid) => {
        const sk = data.skills[sid];
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn" + (uiState.selectedSkillId === sid ? " primary" : " ghost");
        b.textContent = sk.name + " (" + getSkillLvOf(ch, sid) + "/" + (sk.maxLv || 1) + ")";
        b.addEventListener("click", function () {
          playClick();
          uiState.selectedSkillId = sid;
          renderSkillsPanel();
        });
        tree.appendChild(b);
      });
    }

    const sk = uiState.selectedSkillId ? data.skills[uiState.selectedSkillId] : null;
    if (!sk) {
      if (det) det.textContent = branchLock || "Pilih node untuk melihat detailnya.";
      if (learnBtn) { learnBtn.disabled = true; learnBtn.textContent = "Pelajari node"; }
      return;
    }

    const curLv = getSkillLvOf(ch, sk.id);
    const maxLv = sk.maxLv || 1;
    const spCost = sk.spCost || 1;
    const canFn = typeof sis.canLearnSkill === "function";
    const check = canFn ? (sis.canLearnSkill(ch.id, sk.id) || { ok: false }) : { ok: false, reason: "Sistem belum mendukung belajar skill." };
    const blockReason = branchLock || (check.ok ? null : (check.reason || check.message || "Tidak bisa dipelajari."));

    if (det) {
      det.innerHTML = "";
      addDetailLine(det, sk.name + " — " + (SKILL_KIND_LABEL[sk.kind] || sk.kind || "-") + " (Lv " + curLv + "/" + maxLv + ")");
      const costs = ["Biaya " + spCost + " SP"];
      if (typeof sk.fpCost === "number") costs.push(sk.fpCost + " FP");
      if (typeof sk.cd === "number") costs.push("CD " + sk.cd);
      addDetailLine(det, costs.join(" · "));
      const eff = formatSkillEffects(sk.effects);
      if (eff) addDetailLine(det, "Efek: " + eff);
      if (sk.milestoneLv5 && sk.milestoneLv5.desc) {
        addDetailLine(det, "Lv5 — " + sk.milestoneLv5.desc + (curLv >= 5 ? " (aktif)" : ""));
      }
      if (blockReason && curLv < maxLv) addDetailLine(det, "🔒 " + blockReason);
    }
    if (learnBtn) {
      learnBtn.disabled = Boolean(blockReason);
      learnBtn.textContent = curLv >= maxLv ? "Sudah Maksimal"
        : (curLv === 0 ? "Pelajari" : "Tingkatkan") + " (" + spCost + " SP)";
    }
  }

  function learnSelectedSkill() {
    const sis = global.Sistem;
    const data = getSkillData();
    if (!sis || !sis.state || !data) return;
    if (typeof sis.learnOrUpgradeSkill !== "function") {
      toast("Sistem belum mendukung belajar skill.", "warn");
      return;
    }
    const ch = sis.state.roster[uiState.skillCharId];
    const skillId = uiState.selectedSkillId;
    if (!ch || !skillId || !data.skills[skillId]) return;

    const branch = getBranchesForChar(data, ch.id).find((b) => b.nodes.indexOf(skillId) !== -1);
    const branchLock = getBranchLockReason(branch, ch);
    if (branchLock) {
      toast(branchLock, "warn");
      renderSkillsPanel();
      return;
    }

    const res = sis.learnOrUpgradeSkill(ch.id, skillId);
    if (res && res.ok) {
      toast(data.skills[skillId].name + " kini Lv " + res.level + ".", "success");
    } else {
      toast((res && (res.message || res.reason)) || "Skill tidak bisa dipelajari.", "warn");
    }
    updateHUD();
    renderSkillsPanel();
  }

  // --- 6. Panel Gear & Pouch ---
  function renderGearPanel() {
    const st = global.Sistem.state;
    const ch = st.roster[uiState.partyCharId] || st.roster.sora;
    const slotsEl = $("equip-slots");
    const slotDefs = [
      { key: "weapon",  label: "Senjata Utama" },
      { key: "offhand", label: "Tangan Kedua" },
      { key: "armor",   label: "Zirah" },
      { key: "acc",     label: "Aksesori" }
    ];

    if (slotsEl) {
      slotsEl.innerHTML = "";
      slotDefs.forEach((sd) => {
        const val = ch.equip && ch.equip[sd.key];
        const label = typeof val === "object" && val ? val.name : (val || "Kosong");
        const li = document.createElement("li");
        li.innerHTML = "<div><b>" + sd.label + "</b><br><small class='muted'>" + label + "</small></div>";
        if (val) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn ghost";
          btn.textContent = "Lepas";
          btn.addEventListener("click", function () {
            playClick();
            const res = typeof global.Sistem.unequipGear === "function" ? global.Sistem.unequipGear(ch.id, sd.key) : null;
            if (!res || !res.ok) toast((res && res.message) || "Gear tidak bisa dilepas.", "warn");
            updateHUD();
            renderGearPanel();
          });
          li.appendChild(btn);
        }
        slotsEl.appendChild(li);
      });
    }

    const pouchEl = $("pouch-list");
    if (pouchEl) {
      const d = global.Sistem.getDerivedStats("sora");
      const p = st.inventory.pouch || {};
      const s = st.inventory.bag || {};
      pouchEl.innerHTML = "<p class='muted'>Batas Pouch: " + d.pouchPotMax + " Potion / " + d.pouchMedMax + " Med</p>"
        + CONSUMABLE_CATALOG.map((c) =>
          "<div><b>" + c.name + "</b>: Pouch " + (p[c.id] || 0) + " · Tas " + (s[c.id] || 0) + "</div>"
        ).join("");
    }

    const bagEl = $("gear-bag");
    if (bagEl) {
      bagEl.innerHTML = "";
      const bag = st.inventory.gearBag || [];
      if (!bag.length) {
        bagEl.innerHTML = "<li class='muted'>Tas gear kosong.</li>";
      } else {
        bag.forEach((g, idx) => {
          const li = document.createElement("li");
          li.innerHTML = "<div><b>" + g.name + (g.reinforce ? " +" + g.reinforce : "") + "</b><br>"
            + "<small class='muted'>" + (g.grade || "Common") + " · " + g.slot + "</small></div>";
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "btn primary";
          btn.textContent = "Pasang";
          btn.addEventListener("click", function () {
            playClick();
            const res = typeof global.Sistem.equipGear === "function" ? global.Sistem.equipGear(ch.id, g.uid) : null;
            if (res && res.ok) toast(g.name + " dipasang ke " + ch.name + ".", "success");
            else toast((res && res.message) || "Gear tidak bisa dipasang.", "warn");
            updateHUD();
            renderGearPanel();
          });
          li.appendChild(btn);
          bagEl.appendChild(li);
        });
      }
    }
  }

  // --- 7. Panel Settings ---
  function renderSettingsPanel() {
    const st = global.Sistem.state;
    const chk = $("opt-autotiming");
    if (chk) chk.checked = Boolean(st && st.meta && st.meta.autoTiming);
  }

  // --- Standalone Test Dev Panel (P0 Bab 5.2) ---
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
    const isDummy = Boolean(global.Sistem && global.Sistem._isDummy);
    panel.innerHTML = "<small>Mode: " + (isDummy ? "Standalone Dummy" : "Sistem Live") + "</small>";

    const actions = [
      { label: "Layar TITLE", fn: () => switchScreen("TITLE") },
      { label: "Layar TOWN",  fn: () => switchScreen("TOWN") },
      { label: "Layar ROAM",  fn: () => switchScreen("ROAMING") },
      { label: "Tes VN Demo", fn: () => {
        if (global.Cerita) global.Cerita.runSample();
        else toast("cerita_engine.js belum dimuat.", "warn");
      }},
      { label: "+300 Koin & +200 EXP", fn: () => {
        if (!global.Sistem.state) { toast("Mulai atau lanjutkan permainan dulu.", "warn"); return; }
        // Tombol uji lewat Sistem.grantLoot sumber SCRIPT (bukan tulis state langsung).
        if (typeof global.Sistem.grantLoot === "function") global.Sistem.grantLoot({ coins: 300, exp: 200 }, "SCRIPT");
        updateHUD();
        toast("Cheat uji: +300 Koin, +200 EXP", "success");
      }},
      { label: "Buka Flag Unique/Dual", fn: () => {
        global.Sistem.setFlag("UNIQUE_AWAKENED", true);
        global.Sistem.setFlag("DUAL_WIELDER", true);
        global.Sistem.setFlag("JINPEI_ACTIVE", true);
        global.Sistem.setFlag("AKANE_ACTIVE", true);
        toast("Semua flag uji diaktifkan!", "info");
      }},
      { label: "Reset Save Uji", fn: () => {
        try { localStorage.removeItem(SAVE_KEY); } catch (_) { /* ignore */ }
        global.Sistem.newGame("STANDARD");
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
        openPanel(openEl.dataset.open);
        return;
      }

      const goEl = ev.target.closest("[data-go]");
      if (goEl) {
        playClick();
        switchScreen(goEl.dataset.go);
      }
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && currentPanel) closeModal();
    });

    // Lanjutkan dari titik tersimpan (Sistem.getResumePoint, Bab 2.4). Posisi null = layar kota.
    const resumeFromSave = function () {
      const rp = typeof global.Sistem.getResumePoint === "function" ? global.Sistem.getResumePoint() : null;
      if (!rp || rp.atTown || !global.Roaming || typeof global.Roaming.start !== "function") {
        switchScreen("TOWN");
        return;
      }
      switchScreen("ROAMING");
      global.Roaming.start({
        floor: rp.floor,
        zone: rp.zone,
        mapType: rp.mapType,
        customMapId: rp.customMapId || null,
        spawn: rp.spawn,
        onExitTown: makeExitToTown(rp.zone)
      });
    };

    // Layar Judul
    const startFresh = function (mode) {
      playClick();
      global.Sistem.newGame(mode);
      updateHUD();
      if (global.Cerita && global.AeternaStory && global.AeternaStory.arc1 && global.AeternaStory.arc1.z1_f1_intro) {
        global.Cerita.play("arc1", "z1_f1_intro", function () { switchScreen("TOWN"); });
      } else {
        switchScreen("TOWN");
      }
    };

    if ($("btn-continue")) {
      $("btn-continue").addEventListener("click", function () {
        playClick();
        if (global.Sistem.load()) {
          toast("Save dimuat.", "success");
          resumeFromSave();
        } else {
          const err = typeof global.Sistem.getLastLoadError === "function" && global.Sistem.getLastLoadError();
          toast(err || "Gagal memuat save.", "danger");
        }
      });
    }
    if ($("btn-new-standard")) $("btn-new-standard").addEventListener("click", () => startFresh("STANDARD"));
    if ($("btn-new-ironman")) {
      $("btn-new-ironman").addEventListener("click", function () {
        if (hasSavedGame() && !global.confirm("Mode Aeterna (sekali mati tamat) akan menimpa save lama. Lanjutkan?")) return;
        startFresh("IRONMAN");
      });
    }

    // HUD & Menu
    if ($("btn-hud-menu")) {
      $("btn-hud-menu").addEventListener("click", function () {
        playClick();
        switchScreen(currentScreen === "MENU" ? prevScreen : "MENU");
      });
    }
    if ($("btn-menu-save")) {
      $("btn-menu-save").addEventListener("click", function () {
        playClick();
        savePlayerGame();
        toast("Permainan tersimpan.", "success");
      });
    }
    if ($("btn-menu-title")) {
      $("btn-menu-title").addEventListener("click", function () {
        playClick();
        savePlayerGame();
        switchScreen("TITLE");
      });
    }
    if ($("btn-menu-back")) {
      $("btn-menu-back").addEventListener("click", function () {
        playClick();
        switchScreen(prevScreen || "TOWN");
      });
    }

    // Fallback tombol keluar roaming bila roaming.js belum dimuat
    if ($("btn-roam-exit")) {
      $("btn-roam-exit").addEventListener("click", function () {
        if (global.Roaming && typeof global.Roaming.start === "function") return;
        playClick();
        if (global.Sistem.autoRefillPouch) global.Sistem.autoRefillPouch();
        switchScreen("TOWN");
      });
    }

    // Panel Explore
    if ($("floor-prev")) $("floor-prev").addEventListener("click", () => { playClick(); uiState.exploreFloor -= 1; renderExplorePanel(); });
    if ($("floor-next")) $("floor-next").addEventListener("click", () => { playClick(); uiState.exploreFloor += 1; renderExplorePanel(); });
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
        renderMarketPanel();
      });
    }

    // Stat Allocation, Skill Learn, Auto-Refill
    if ($("btn-stat-reset")) $("btn-stat-reset").addEventListener("click", () => { playClick(); resetPendingStats(); renderPartyPanel(); });
    if ($("btn-stat-apply")) $("btn-stat-apply").addEventListener("click", () => { playClick(); applyPendingStats(); });
    if ($("btn-skill-learn")) $("btn-skill-learn").addEventListener("click", () => { playClick(); learnSelectedSkill(); });
    if ($("btn-auto-refill")) {
      $("btn-auto-refill").addEventListener("click", function () {
        playClick();
        global.Sistem.autoRefillPouch();
        toast("Pouch diisi ulang dari Tas.", "success");
        renderGearPanel();
      });
    }

    // Settings & Cadangan Save
    if ($("opt-autotiming")) {
      $("opt-autotiming").addEventListener("change", function (ev) {
        if (!global.Sistem.state) {
          ev.target.checked = false;
          toast("Mulai atau lanjutkan permainan dulu.", "warn");
          return;
        }
        if (typeof global.Sistem.setAutoTiming === "function") global.Sistem.setAutoTiming(ev.target.checked);
        toast("Auto-timing QTE: " + (ev.target.checked ? "Aktif" : "Nonaktif"), "info");
      });
    }
    if ($("btn-save")) {
      $("btn-save").addEventListener("click", function () {
        playClick();
        savePlayerGame();
        toast("Permainan disimpan ke localStorage.", "success");
      });
    }
    if ($("btn-export")) {
      $("btn-export").addEventListener("click", function () {
        playClick();
        if (!global.Sistem.state) {
          toast("Mulai atau lanjutkan permainan dulu.", "warn");
          return;
        }
        const area = $("save-code");
        if (area) area.value = global.Sistem.exportCode();
        toast("Kode cadangan dibuat.", "success");
      });
    }
    if ($("btn-copy-code")) {
      $("btn-copy-code").addEventListener("click", function () {
        playClick();
        const area = $("save-code");
        if (!area || !area.value.trim()) { toast("Belum ada kode untuk disalin.", "warn"); return; }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(area.value).then(() => toast("Kode disalin!", "success")).catch(() => {
            area.select(); document.execCommand("copy"); toast("Kode disalin!", "success");
          });
        } else {
          area.select(); document.execCommand("copy"); toast("Kode disalin!", "success");
        }
      });
    }
    if ($("btn-import")) {
      $("btn-import").addEventListener("click", function () {
        playClick();
        const area = $("save-code");
        const res = area && global.Sistem.importCode(area.value);
        // Sistem.importCode mengembalikan { ok }, dummy uji mengembalikan boolean.
        const ok = res === true || Boolean(res && res.ok);
        if (ok) {
          toast("Kode cadangan berhasil diimpor!", "success");
          updateHUD();
        } else {
          toast("Kode cadangan tidak valid.", "danger");
        }
      });
    }

    // Standalone Dev Toggle (P0 Bab 5.2)
    if ($("dev-toggle")) {
      $("dev-toggle").addEventListener("click", function () {
        const panel = $("dev-panel");
        if (!panel) return;
        panel.hidden = !panel.hidden;
        if (!panel.hidden) renderDevPanel();
      });
    }
  }

  function init() {
    ensureSistemFallback();
    bindGlobalEvents();
    // Boot: state masih null; tombol Lanjutkan hanya mengikuti keberadaan save (K1).
    refreshContinueButton();
    updateHUD();
    registerServiceWorker();
  }

  // Daftarkan Service Worker (offline). Versi baru aktif setelah aplikasi ditutup & dibuka lagi.
  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("sw.js").catch(function () { /* tanpa offline bila gagal */ });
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
    registerDevAction: registerDevAction
  };

  global.UI = UI;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
