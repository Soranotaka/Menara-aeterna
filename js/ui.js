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
    explore: "explore",
    // PE-5b
    menu: "quickmenu",
    quickmenu: "quickmenu",
    warp: "warp",
    inn: "inn"
  };

  // PE-5b: "TOWN" bukan lagi layar sendiri. switchScreen("TOWN") = alias yang membuka peta kota zona
  // saat ini (town_z<zona>) lewat Roaming.start lalu menampilkan ROAMING (openTownMap). Hub lama
  // #screen-town tidak dipakai lagi (elemennya dibiarkan di index.html).
  const SCREEN_MAP = {
    TITLE:   "screen-title",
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
    { key: "might", label: "Might",     hint: "ATK senjata standar/berat" },
    { key: "agi",   label: "Agility",   hint: "SPD CTB, CRIT%, EVA%, senjata ringan/ganda" },
    { key: "end",   label: "Endurance", hint: "Max HP, DEF fisik, tahan Bleeding/Poison" },
    { key: "ins",   label: "Insight",   hint: "Cahaya lentera, penetrasi, Parry feint, teka-teki" },
    { key: "res",   label: "Resolve",   hint: "Max FP, pemulihan FP" }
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
          id: "sora", name: "Sora", alive: true, recruited: true,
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
        pouch: { potion: 4, high_potion: 0, antidote: 2, bandage: 2, smoke_bomb: 0, revive_item: 1 },
        bag: { potion: 3, high_potion: 1, antidote: 1, bandage: 2, smoke_bomb: 1, revive_item: 0 },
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
        const pouch = (global.AeternaData && global.AeternaData.BAG_LIMITS && global.AeternaData.BAG_LIMITS.pouch) || {};
        const potBase = pouch.potion || 0, medBase = pouch.med || 0, pouchReviveMax = pouch.revive || 0;
        if (!ch) return { maxHp: 100, maxFp: 8, atk: 10, def: 5, spd: 100, crit: 5, eva: 5, res: 5, lanternRadius: 3, pouchPotMax: potBase, pouchMedMax: medBase, pouchReviveMax };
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
          pouchPotMax: potBase + pouchBonus,
          pouchMedMax: medBase + pouchBonus,
          pouchReviveMax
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
        fillGroup(["revive_item"], d.pouchReviveMax);
        this.save();
        return { ok: true, totalMoved: 0, message: "Pouch diisi ulang (uji mandiri)." };
      },

      setFlag: function (k, v) { this.state.flags[k] = v; },
      hasFlag: function (k) { return Boolean(this.state.flags && this.state.flags[k]); },
      enterZone: function (z) { this.state.world.zone = z; }
    };

    global.Sistem = dummy;
  }

  // --- Penjaga pertarungan (satu untuk semua menu & panel) ---
  // Semua kode UI memanggil Sistem lewat Sis. Selama pertarungan, termasuk layar Ulangi / Mundur, hanya fungsi baca
  // yang diteruskan; fungsi lain ditolak tanpa dijalankan, juga fungsi yang ditambahkan nanti. Panel tetap bisa dibuka.
  // Layar tempur (item, stance) dan adegan cerita memanggil Sistem sendiri, jadi tidak ikut tertahan.
  // Layar judul (permainan baru, muat save) memakai global.Sistem langsung.
  const READ_ONLY_CALL = /^(get|has|is|can|expTo)[A-Z]/;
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

  // Saat bertarung konfirmasi dilewati: aksinya langsung ditolak Sis.
  function confirmAction(text) {
    return isBattleLocked() || global.confirm(text);
  }

  // Tampilan: catatan "hanya untuk melihat" di panel, dan tombol simpan / pengaturan yang mati.
  const BATTLE_LOCKED_IDS = ["btn-menu-save", "btn-menu-title", "btn-save", "opt-autotiming", "btn-export", "btn-import"];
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
      note.hidden = !locked;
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
    // PE-5b: true = panel party hanya untuk Sora (menu cepat "Status & Equip").
    partySoloSora: false,
    marketTab: "PASAR",
    forgeSlot: "weapon",
    forgeWeaponType: null,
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
    if (Sis && typeof Sis.hasSave === "function") {
      try { return Boolean(Sis.hasSave()); }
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
      el.classList.add("fade-out");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); placeToasts(); }, 260);
    }, ms || TOAST_MS);
  }

  // P0 3.1: selama notif target quest tampil di peta, tumpukan toast turun ke bawah minimap dan baris tujuan.
  function placeToasts() {
    const root = $("toast-root");
    if (!root) return;
    let top = "";
    if (currentScreen === "ROAMING" && root.offsetParent && root.querySelector(".toast.quest-target")) {
      const base = root.offsetParent.getBoundingClientRect().top;
      let bottom = 0;
      ["minimap", "quest-line"].forEach(function (id) {
        const el = $(id);
        if (el && !el.hidden && el.offsetParent) bottom = Math.max(bottom, el.getBoundingClientRect().bottom - base);
      });
      if (bottom) top = Math.ceil(bottom + 6) + "px";
    }
    root.style.top = top;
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
  // tombol "Lanjut". Roaming membaca UI.isQuestBoxBlocking() untuk menahan gerak dan Danger Gauge.
  const questBox = { queue: [], current: null, el: null, timer: 0, calm: 0, shownAt: 0, skipped: {}, state: null, cancelJingle: null };
  const QUEST_POLL_MS = 100;
  const QUEST_TAP_GUARD_MS = 300;

  function questKey(kind, id) { return kind + ":" + id; }

  function questEntryIsValid(entry) {
    const st = Sis.state;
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

  // Layar lain sudah memberitakan quest ini (notice adegan): jangan tampilkan kotaknya.
  function skipQuestBox(kind, questId) {
    const before = questBox.queue.length;
    questBox.queue = questBox.queue.filter((e) => !(e.kind === kind && e.id === questId));
    if (questBox.queue.length === before) questBox.skipped[questKey(kind, questId)] = true;
  }

  function questBoxAllowed() {
    if (!Sis.state || currentScreen === "STORY" || currentScreen === "BATTLE" || currentScreen === "TITLE") return false;
    return !(global.Cerita && typeof global.Cerita.isPlaying === "function" && global.Cerita.isPlaying());
  }

  function isQuestBoxBlocking() {
    if (questBox.el) return true;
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
    showQuestBox(questBox.current);
  }

  // Nama gear dari ID dasar ("wpn_z1_r_sword" -> "Pedang Taring Lembah"). Tak dikenal = "".
  function gearLabel(baseId) {
    const H = global.AeternaData && global.AeternaData.helpers;
    return H && H.getGearNameByBaseId ? H.getGearNameByBaseId(baseId) : "";
  }

  function questRewardTexts(def) {
    const r = (def && def.rewards) || {};
    const list = [];
    const entries = (spec) => {
      if (Array.isArray(spec)) {
        return spec.map((it) => typeof it === "string" ? { id: it, qty: 1 } : { id: it.id, qty: it.qty || it.count || 1 });
      }
      return Object.keys(spec || {}).map((k) => ({ id: k, qty: spec[k] }));
    };
    if (r.coins) list.push(r.coins + " Koin");
    if (r.exp) list.push(r.exp + " EXP");
    if (r.sp) list.push(r.sp + " SP");
    entries(r.items).forEach((it) => list.push(consumableName(it.id) + " x" + it.qty));
    entries(r.materials).forEach((it) => list.push(materialLabel(it.id) + " x" + it.qty));
    (r.gear ? [].concat(r.gear) : []).forEach((g) => {
      const label = typeof g === "string" ? gearLabel(g) : (g && g.name);
      list.push(label || "Perlengkapan baru");
    });
    if (r.trust) list.push("Kepercayaan +" + r.trust);
    return list;
  }

  function showQuestBox(entry) {
    const app = $("app") || document.body;
    const def = questCatalog()[entry.id];
    const active = ((Sis.state.quests && Sis.state.quests.active) || []).find((q) => q.id === entry.id);
    const make = (tag, cls, text) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text) el.textContent = text;
      return el;
    };
    const root = make("div");
    root.id = "quest-box";
    root.dataset.kind = entry.kind;
    root.dataset.quest = entry.id;
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    const card = make("div", "quest-card");
    card.appendChild(make("h3", "", entry.kind === "done" ? "Quest selesai" : "Quest baru"));
    card.appendChild(make("h2", "", (def && def.title) || (active && active.title) || entry.id));
    if (entry.kind === "done") {
      const rewards = questRewardTexts(def);
      if (rewards.length) {
        card.appendChild(make("small", "", "Hadiah"));
        const ul = make("ul");
        rewards.forEach((t) => ul.appendChild(make("li", "", t)));
        card.appendChild(ul);
      }
    } else if (def && def.desc) {
      card.appendChild(make("small", "", "Tujuan"));
      card.appendChild(make("p", "", def.desc));
    }
    const btn = make("button", "btn primary", "Lanjut");
    btn.type = "button";
    btn.id = "btn-quest-ok";
    btn.addEventListener("click", function () {
      if (performance.now() - questBox.shownAt < QUEST_TAP_GUARD_MS) return;
      playClick();
      questBox.current = null;
      hideQuestBox();
      // Kotak berikutnya langsung tampil (tanpa jeda yang membiarkan pemain bergerak).
      questBox.calm = 2;
      pumpQuestBox();
    });
    card.appendChild(btn);
    root.appendChild(card);
    app.appendChild(root);
    questBox.el = root;
    questBox.shownAt = performance.now();
    if (entry.kind === "done" && !entry.jingled && global.AudioFX && typeof global.AudioFX.playJingle === "function") {
      entry.jingled = true;
      try { questBox.cancelJingle = global.AudioFX.playJingle("quest_done"); } catch (_) { /* ignore */ }
    }
  }

  // --- Baris tujuan quest MAIN di layar peta (FIX-3) ---
  function renderQuestLine() {
    const screen = $("screen-roaming");
    if (!screen) return;
    let el = $("quest-line");
    const st = Sis.state;
    const catalog = questCatalog();
    const mains = ((st && st.quests && st.quests.active) || [])
      .filter((q) => catalog[q.id] && String(catalog[q.id].type || "").toUpperCase() === "MAIN");
    if (!mains.length) {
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
      });
      screen.appendChild(el);
    }
    const q = mains[mains.length - 1]; // quest MAIN yang paling baru diambil
    const def = catalog[q.id];
    const text = def.desc || def.title || q.id; // FIX-4: hanya desc (judul hampir sama); title bila desc kosong
    if (el.textContent !== text) {
      el.textContent = text;
      el.dataset.quest = q.id;
      el.classList.remove("open");
      el.setAttribute("aria-expanded", "false");
    }
    el.hidden = false;
  }

  function updateHUD() {
    ensureSistemFallback();
    const st = Sis.state;
    renderQuestLine();
    if (!st || !st.world || !st.roster) {
      clearHUD();
      refreshContinueButton();
      return;
    }

    const sora = st.roster.sora;
    const derived = Sis.getDerivedStats ? Sis.getDerivedStats("sora") : { maxHp: sora.maxHp, maxFp: sora.maxFp };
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

    refreshServiceButtons();
    refreshContinueButton();
  }

  // E3. Tombol layanan kota hanya tampil bila Sistem.isServiceAvailable bernilai true.
  // Pasar terbuka bila salah satu layanannya (market / forge / glass_ledger) tersedia.
  function refreshServiceButtons() {
    if (typeof Sis.isServiceAvailable !== "function") return;
    const S = Sis;
    const marketOn = ["market", "forge", "glass_ledger"].some((id) => S.isServiceAvailable(id));
    document.querySelectorAll('#town-nav [data-open="market"]').forEach((b) => { b.hidden = !marketOn; });
    document.querySelectorAll('#town-nav [data-open="quest"]').forEach((b) => { b.hidden = !S.isServiceAvailable("quest_board"); });
  }

  // G. Label panel tas (index.html tidak diubah di kartu ini): teks lama penyimpanan diganti "Tas".
  function applyBagLabels() {
    const panel = $("panel-gear");
    if (panel) {
      panel.dataset.title = "Tas";
      const hs = panel.querySelectorAll("h3");
      if (hs[0]) hs[0].textContent = "Pouch dan isi tas";
      if (hs[1]) hs[1].textContent = "Gear di tas";
    }
    if ($("btn-auto-refill")) $("btn-auto-refill").textContent = "Isi ulang pouch dari Tas";
  }

  // opts.keepPaused: jangan lanjutkan Roaming (dipakai switchScreen & pindah peta).
  function closeModal(opts) {
    const root = $("modal-root");
    const wasOpen = Boolean(root && !root.hidden);
    if (root) root.hidden = true;
    document.querySelectorAll("#sheet-body .panel").forEach((p) => { p.hidden = true; });
    currentPanel = null;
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
  // UI.confirm(text, onDone): lembar dengan tombol Batal / Lanjutkan. onDone(true | false) dipanggil sekali;
  // lembar yang ditutup = false. Roaming dijeda selama terbuka.
  let pendingConfirm = null;

  function confirmSheet(text, onDone) {
    const done = typeof onDone === "function" ? onDone : function () {};
    const body = $("sheet-body");
    const root = $("modal-root");
    if (!body || !root) {
      done(global.confirm(text));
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
    document.querySelectorAll("#sheet-body .panel").forEach((p) => { p.hidden = true; });
    panel.innerHTML = "";
    panel.hidden = false;
    root.hidden = false;
    currentPanel = "confirm";
    pauseRoamingForPanel();
    if ($("sheet-title")) $("sheet-title").textContent = "Konfirmasi";

    const p = document.createElement("p");
    p.textContent = String(text || "");
    panel.appendChild(p);
    const row = document.createElement("div");
    row.className = "row";
    panel.appendChild(row);
    quickMenuButton(row, "Batal", function () { closeModal(); }, "ghost");
    quickMenuButton(row, "Lanjutkan", function () {
      pendingConfirm = null;
      closeModal();
      done(true);
    }, "primary");
    pendingConfirm = done;
    refreshBattleLock();
  }

  // --- Pilih Party (P0 v3.6 Bab 9.1) ---
  // Satu-satunya daftar pilihan party: dipakai saat masuk Dungeon L5 / Labirin (context "DUNGEON").
  // Kandidat dari Sistem.getPartyCandidates() (sudah direkrut dan hidup). Sora selalu ikut.
  // onDone(res): res = hasil Sistem.setActiveParty, atau { ok:false, cancelled:true } bila ditutup.
  let pendingPartyPick = null;

  function pickParty(opts, onDone) {
    const o = opts || {};
    const done = typeof onDone === "function" ? onDone : function () {};
    const sis = Sis;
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
    pauseRoamingForPanel();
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
    const runEnded = key === "TITLE" && currentScreen !== "TITLE" && !Sis._isDummy && !Sis.state;
    if (runEnded) {
      prevScreen = "TOWN";
    }
    if (key === "TITLE") clearQuestBox();

    closeModal({ keepPaused: true });
    currentScreen = key;
    placeToasts();

    document.querySelectorAll("#screens .screen").forEach((sec) => {
      sec.classList.toggle("active", sec.id === targetId);
    });

    const hud = $("hud");
    if (hud) hud.hidden = (key === "TITLE");

    if (key === "ROAMING" && global.Roaming && typeof global.Roaming.resume === "function") {
      try { global.Roaming.resume(); } catch (_) { /* ignore */ }
    }

    updateHUD();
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
    switchScreen("ROAMING");
    if (!global.Roaming || typeof global.Roaming.start !== "function") {
      toast("Peta kota butuh roaming.js (mode standalone).", "info");
      return;
    }
    global.Roaming.start({
      mapId: townMapIdForZone(zone),
      spawn: "default",
      onExitTown: makeExitToTown(zone)
    });
  }

  // PE-5b: buka peta kota/desa tujuan warp (jalur PE-5a) di titik from_warp.
  function startSafeMap(mapId, spawn) {
    const S = Sis;
    const info = S && typeof S.getSafeMapInfo === "function" ? S.getSafeMapInfo(mapId) : null;
    const zone = info ? info.zone : ((S && S.state && S.state.world.zone) || 1);
    closeModal({ keepPaused: true });
    switchScreen("ROAMING");
    if (!global.Roaming || typeof global.Roaming.start !== "function") {
      toast("Warp butuh roaming.js (mode standalone).", "info");
      return;
    }
    global.Roaming.start({ mapId: mapId, spawn: spawn || "default", onExitTown: makeExitToTown(zone) });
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

  function hasPanel(rawName) {
    const name = PANEL_ALIAS[String(rawName || "").toLowerCase()];
    return Boolean(name && $("panel-" + name));
  }

  // --- Panel Modal: Pembuka & Renderer ---
  // tab (opsional): tab awal panel Pasar, mis. openPanel("market", "TEMPA").
  // PE-5b, panel quest: tab = mode. openPanel("quest") TANPA mode = dari objek Papan Quest di peta
  // (Roaming memanggil UI.openPanel("quest", null)): ambil & klaim. openPanel("quest", "VIEW") = hanya
  // melihat (menu cepat, tombol [data-open] lama). Panel party: openPanel("party", "SORA") = hanya Sora.
  function openPanel(rawName, tab) {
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
    pauseRoamingForPanel();
    if (name === "market" && tab) uiState.marketTab = String(tab).toUpperCase();
    if (name === "quest") {
      uiState.questMode = String(tab || "BOARD").toUpperCase() === "VIEW" ? "VIEW" : "BOARD";
      if (uiState.questMode === "BOARD") uiState.questTab = "BOARD"; // Papan Quest dibuka di tab Papan
    }
    if (name === "party") uiState.partySoloSora = String(tab || "").toUpperCase() === "SORA";

    const title = $("sheet-title");
    if (title) title.textContent = panel.dataset.title || name;
    if (title && name === "quest") title.textContent = uiState.questMode === "BOARD" ? "Papan Quest" : "Quest aktif";

    if (name === "explore") renderExplorePanel();
    else if (name === "quickmenu") renderQuickMenuPanel();
    else if (name === "warp") renderWarpPanel();
    else if (name === "inn") renderInnPanel();
    else if (name === "quest") renderQuestPanel();
    else if (name === "market") renderMarketPanel();
    else if (name === "party") renderPartyPanel();
    else if (name === "skills") renderSkillsPanel();
    else if (name === "gear") renderGearPanel();
    else if (name === "settings") renderSettingsPanel();
    refreshBattleLock();
  }

  // --- 1. Panel Explore ---
  function renderExplorePanel() {
    const st = Sis.state;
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

    // Mini dungeon tidak dipilih dari sini (D15): hanya lewat gerbangnya di peta.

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
      // Sistem.setLocation(TOWN) mengisi ulang pouch dari tas dan memberi toast sendiri bila ada yang terisi.
      if (typeof Sis.setLocation === "function") Sis.setLocation({ locationType: "TOWN" });
      switchScreen("TOWN");
      toast("Kembali ke " + (TOWNS[zone] ? TOWNS[zone].name : "Kota") + ".", "info");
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

  function renderQuickMenuPanel() {
    const panel = $("panel-quickmenu");
    if (!panel) return;
    panel.innerHTML = "";
    const wrap = document.createElement("div");
    wrap.className = "stack";
    panel.appendChild(wrap);

    const hasCompanion = getRecruitedChars().some((c) => c.id !== "sora");
    quickMenuButton(wrap, "Tas", function () { openPanel("gear"); });
    quickMenuButton(wrap, "Skill", function () { openPanel("skills"); });
    quickMenuButton(wrap, "Status & Equip", function () { openPanel("party", "SORA"); });
    if (hasCompanion) quickMenuButton(wrap, "Party", function () { openPanel("party"); });
    quickMenuButton(wrap, "Quest", function () { openPanel("quest", "VIEW"); });
    // TODO AR5-1: tunggu keputusan Arsitek. Pilih lantai dulu hanya ada di hub kota lama (#screen-town);
    // sementara dipindah ke sini.
    quickMenuButton(wrap, "Jelajahi (sementara)", function () { openPanel("explore"); }, "ghost");
    quickMenuButton(wrap, "Pengaturan", function () { openPanel("settings"); });
    quickMenuButton(wrap, "Simpan", function () {
      if (savePlayerGame() === false) return;
      toast("Permainan tersimpan.", "success");
    });
    // Tanpa hub kota lama, ini satu-satunya jalan ke layar judul dari peta.
    quickMenuButton(wrap, "Simpan & ke layar judul", function () {
      if (savePlayerGame() === false) return;
      switchScreen("TITLE");
    }, "ghost");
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
    { id: "TEMPA",     label: "Tempa",        service: "forge" },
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

  // Baris daftar: judul, keterangan, dan tombol [{ label, cls, disabled, onClick }].
  function listRow(title, sub, buttons) {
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
    li.appendChild(info);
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
    li.appendChild(info);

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
    const go = mk(o.actionLabel, "primary qty-go");
    li.appendChild(ctrl);

    let qty = 1;
    let quote = null;
    const refresh = function () {
      quote = sisCall("getPriceQuote", o.kind, o.ref, qty);
      if (!quote || !quote.ok) {
        totalLine.textContent = (quote && quote.message) || "Harga tidak tersedia.";
        [minus, plus, maxBtn, go].forEach((x) => { x.disabled = true; });
        val.textContent = "-";
        return;
      }
      const max = quote.maxQty;
      if (max >= 1 && qty > max) {
        qty = max;
        quote = sisCall("getPriceQuote", o.kind, o.ref, qty);
      }
      val.textContent = String(quote.qty);
      minus.disabled = quote.qty <= 1;
      plus.disabled = quote.qty >= max;
      maxBtn.disabled = max < 1 || quote.qty === max;
      go.disabled = max < 1 || !quote.valid;
      go.textContent = o.actionLabel + " " + quote.qty + " (" + quote.total + " K)";
      if (max < 1) {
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
    // Tempa hanya di kota (D82): tempatnya ditanyakan ke Sistem.
    const visible = MARKET_TABS.filter((t) => isServiceOn(t.service) &&
      (t.id !== "TEMPA" || Boolean(sisCall("isForgeLocation"))));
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

    addNote(body, "Koin tersedia: " + (st.world.coins || 0));
    const tab = uiState.marketTab;
    if (tab === "PASAR") renderMarketBuy(body, st);
    else if (tab === "JUAL") renderMarketSell(body, st);
    else if (tab === "APPRAISER") renderMarketAppraise(body, st);
    else if (tab === "TEMPA") renderMarketForge(body, st);
    else if (tab === "LEDGER") renderMarketLedger(body, st);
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
      ulG.appendChild(listRow(g.previewName, g.grade + " · " + (g.slot === "weapon" ? gearTypeName(g.subtype) : g.slot), [{
        label: (q && q.ok ? q.price : g.price) + " K",
        onClick: function () {
          const res = Sis.buyShopGear(g.slot, g.subtype, g.grade);
          showResult(res, res && res.ok ? "Membeli " + res.item.name + " (-" + res.spent + " K)." : null);
          afterMarketAction();
        }
      }]));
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
      ulC.appendChild(qtyRow({
        title: consumableName(id),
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
      ulG.appendChild(listRow(g.name + (g.reinforce ? " +" + g.reinforce : ""), (g.grade || "-") + " · " + g.slot, [{
        label: "Jual" + (price !== null ? " (" + price + " K)" : ""),
        onClick: function () {
          if (!confirmAction("Jual " + g.name + "?")) return;
          const res = Sis.sellGear(g.uid);
          showResult(res, res && res.ok ? "Terjual " + g.name + " (+" + res.earned + " K)." : null);
          afterMarketAction();
        }
      }]));
    });
    (inv.unappraised || []).forEach((u) => {
      ulG.appendChild(listRow(u.name, "Belum dinilai: nilai dulu di tab Nilai sebelum dijual.", []));
    });

    addHeading(body, "Material");
    const ulM = newList(body);
    const mats = Object.keys(inv.materials || {}).filter((k) => (inv.materials[k] || 0) > 0);
    if (!mats.length) addNote(ulM, "Kantong material kosong.", "li");
    mats.forEach((k) => {
      ulM.appendChild(qtyRow({
        title: materialLabel(k),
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
    if (svc && svc.appraiseMaxGrade) addNote(body, "Pasar menilai sampai grade " + svc.appraiseMaxGrade + ".");
    const list = st.inventory.unappraised || [];
    const ul = newList(body);
    if (!list.length) {
      addNote(ul, "Tidak ada item yang belum dinilai.", "li");
      return;
    }
    list.forEach((u) => {
      const q = sisCall("getPriceQuote", "APPRAISE", u.uid);
      const sub = "Zona " + (u.zone || 1) + " · Minimal " + (u.minGrade || "-");
      let btn;
      if (!q || !q.ok) {
        btn = { label: "Nilai", disabled: true, onClick: function () {} };
      } else if (q.service === "appraiser" && !q.available) {
        btn = { label: "Butuh Jinpei", cls: "ghost", disabled: true, onClick: function () {} };
      } else {
        btn = {
          label: (q.service === "appraiser" ? "Jinpei: " : "") + "Nilai (" + q.price + " K)",
          onClick: function () {
            showResult(Sis.appraiseItem(u.uid), null);
            afterMarketAction();
          }
        };
      }
      ul.appendChild(listRow(u.name, sub, [btn]));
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
    grades.filter((g) => D.GEAR_GRADES[g] && D.GEAR_GRADES[g].forgeFeeMult).forEach((grade) => {
      const chk = sisCall("canForgeGear", grade, zone, true) || { ok: false, reason: "Sistem belum mendukung Tempa." };
      const sub = chk.ok
        ? "Biaya " + chk.fee + " K · " + materialsText(chk.materials, chk.zone)
        : chk.reason;
      ulF.appendChild(listRow(grade + " · " + forgeLabel, sub, [{
        label: "Tempa",
        disabled: !chk.ok,
        onClick: function () {
          showResult(Sis.forgeGear({ grade: grade, slot: fslot.slot, subtype: subtype }), null);
          afterMarketAction();
        }
      }]));
    });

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
      ulR.appendChild(listRow(title, sub, [{
        label: info.ok ? "Perkuat +" + info.nextLv : "Tidak bisa",
        disabled: !info.ok,
        onClick: function () {
          showResult(Sis.reinforceGear(g.uid), null);
          afterMarketAction();
        }
      }]));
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

  // --- 4. Panel Party & Stat Allocation ---
  function resetPendingStats() {
    uiState.pendingStats = { might: 0, agi: 0, end: 0, ins: 0, res: 0 };
  }

  function renderPartyPanel() {
    const st = Sis.state;
    // PE-5b: "Status & Equip" dari menu cepat = hanya Sora (tanpa pilihan anggota).
    const recruited = getRecruitedChars().filter((c) => !uiState.partySoloSora || c.id === "sora");
    if (uiState.partySoloSora && uiState.partyCharId !== "sora") {
      uiState.partyCharId = "sora";
      resetPendingStats();
    }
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
    const derived = Sis.getDerivedStats(ch.id);
    const inParty = (st.world.activeParty || []).indexOf(ch.id) !== -1;
    const detail = $("party-detail");
    const expNeed = typeof Sis.expToNextLevel === "function" ? Sis.expToNextLevel(ch.lv) : "-";

    if (detail) {
      detail.innerHTML = ""
        + "<p><b>" + ch.name + "</b> · Lv " + ch.lv + " <small class='muted'>(EXP " + ch.exp + "/" + expNeed + ")</small></p>"
        + "<p class='muted'>HP " + ch.hp + "/" + derived.maxHp + " · FP " + ch.fp + "/" + derived.maxFp
        + " · ATK " + derived.atk + " · DEF " + derived.def + " · SPD " + derived.spd
        + " · CRIT " + derived.crit + "% · EVA " + derived.eva + "%</p>";

      if (ch.id === "sora") {
        const stances = ["BALANCED", "VANGUARD", "ASSAULT"];
        if (Sis.hasFlag("DUAL_WIELDER")) stances.push("TEMPEST");
        const row = document.createElement("div");
        row.className = "chips";
        stances.forEach((stc) => {
          const sb = document.createElement("button");
          sb.type = "button";
          sb.className = "chip" + (ch.stance === stc ? " on" : "");
          sb.textContent = stc;
          sb.addEventListener("click", function () {
            playClick();
            const res = typeof Sis.setSoraStance === "function" ? Sis.setSoraStance(stc) : null;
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
    const st = Sis.state;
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
      const res = typeof Sis.allocateStat === "function" ? Sis.allocateStat(ch.id, k, n) : null;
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
        nodes: ids.filter((sid) => data.skills[sid])
      };
    });
  }

  // Kunci cabang dibaca dari Sistem.canLearnSkill (kode BRANCH_LOCKED), bukan dihitung UI. null = terbuka.
  function getBranchLockReason(branch, ch) {
    if (!branch || !branch.nodes.length || typeof Sis.canLearnSkill !== "function") return null;
    const chk = Sis.canLearnSkill(ch.id, branch.nodes[0]) || {};
    return chk.code === "BRANCH_LOCKED" ? (chk.reason || chk.message || "Cabang terkunci.") : null;
  }

  // Power dari Sistem.getSkillPower (satu-satunya penghitung). "" bila skill tanpa efek damage.
  function skillPowerText(skillId, lv) {
    if (typeof Sis.getSkillPower !== "function") return "";
    const pw = Sis.getSkillPower(skillId, lv);
    if (!pw || !pw.power) return "";
    return "x" + pw.power + (pw.ignoreDefPct ? " (abaikan DEF " + pw.ignoreDefPct + "%)" : "");
  }

  // D1. Respec: biaya dari Sistem.getRespecCost, eksekusi & syarat dari Sistem.respecCharacter.
  function renderRespecButton(ch) {
    const learnBtn = $("btn-skill-learn");
    if (!learnBtn || !learnBtn.parentNode) return;
    let btn = $("btn-skill-respec");
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.id = "btn-skill-respec";
      btn.className = "btn ghost";
      learnBtn.parentNode.insertBefore(btn, learnBtn.nextSibling);
      btn.addEventListener("click", function () {
        playClick();
        const S = Sis;
        const target = S.state && S.state.roster[uiState.skillCharId];
        if (!target || typeof S.respecCharacter !== "function") return;
        if (!confirmAction("Respec " + target.name + "? " + btn.dataset.costText + ". Semua stat point & SP dikembalikan.")) return;
        // Berhasil: Sistem memberi toast sendiri. Gagal: tampilkan pesannya.
        showResult(S.respecCharacter(target.id), null);
        updateHUD();
        renderSkillsPanel();
      });
    }
    const S = Sis;
    if (typeof S.getRespecCost !== "function" || typeof S.respecCharacter !== "function") {
      btn.hidden = true;
      return;
    }
    const cost = S.getRespecCost() || {};
    const costText = cost.usesFreeToken ? "Gratis (token " + cost.freeCount + ")" : "Biaya " + cost.coins + " K";
    btn.hidden = false;
    btn.dataset.costText = costText;
    btn.textContent = "Respec " + ch.name + " (" + costText + ")";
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

  function renderSkillsPanel() {
    const sis = Sis;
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
    renderRespecButton(ch);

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
    const canFn = typeof sis.canLearnSkill === "function";
    const check = canFn ? (sis.canLearnSkill(ch.id, sk.id) || { ok: false }) : { ok: false, reason: "Sistem belum mendukung belajar skill." };
    // Alasan penolakan apa adanya dari Sistem (urutan cek: karakter, cabang, syarat node, level maks, SP).
    const blockReason = check.ok ? null : (check.reason || check.message || "Tidak bisa dipelajari.");
    const spCost = check.ok ? check.cost : (sk.spCost || 1);

    if (det) {
      det.innerHTML = "";
      addDetailLine(det, sk.name + " — " + (SKILL_KIND_LABEL[sk.kind] || sk.kind || "-") + " (Lv " + curLv + "/" + maxLv + ")");
      const costs = ["Biaya " + spCost + " SP"];
      if (typeof sk.fpCost === "number") costs.push(sk.fpCost + " FP");
      if (typeof sk.cd === "number") costs.push("CD " + sk.cd);
      addDetailLine(det, costs.join(" · "));
      const pwNow = curLv > 0 ? skillPowerText(sk.id, curLv) : "";
      const pwNext = curLv < maxLv ? skillPowerText(sk.id, curLv + 1) : "";
      if (pwNow || pwNext) {
        addDetailLine(det, "Power" + (pwNow ? " Lv " + curLv + ": " + pwNow : "")
          + (pwNext ? (pwNow ? " · " : " ") + "Lv " + (curLv + 1) + ": " + pwNext : ""));
      }
      if (sk.desc) addDetailLine(det, sk.desc);
      if (sk.milestoneLv5 && sk.milestoneLv5.desc) {
        addDetailLine(det, "Lv5 — " + sk.milestoneLv5.desc + (curLv >= 5 ? " (aktif)" : ""));
      }
      if (blockReason) addDetailLine(det, "🔒 " + blockReason);
    }
    if (learnBtn) {
      learnBtn.disabled = Boolean(blockReason);
      learnBtn.textContent = curLv >= maxLv ? "Sudah Maksimal"
        : (curLv === 0 ? "Pelajari" : "Tingkatkan") + " (" + spCost + " SP)";
    }
  }

  function learnSelectedSkill() {
    const sis = Sis;
    const data = getSkillData();
    if (!sis || !sis.state || !data) return;
    if (typeof sis.learnOrUpgradeSkill !== "function") {
      toast("Sistem belum mendukung belajar skill.", "warn");
      return;
    }
    const ch = sis.state.roster[uiState.skillCharId];
    const skillId = uiState.selectedSkillId;
    if (!ch || !skillId || !data.skills[skillId]) return;

    const res = sis.learnOrUpgradeSkill(ch.id, skillId);
    if (res && res.ok) {
      toast(data.skills[skillId].name + " kini Lv " + res.level + ".", "success");
    } else {
      toast((res && (res.message || res.reason)) || "Skill tidak bisa dipelajari.", "warn");
    }
    updateHUD();
    renderSkillsPanel();
  }

  // --- 6. Panel Tas (equipment, pouch, isi tas, material) ---
  // Angka & batas dari Sistem.getBagStatus / getPouchStatus; pindah barang hanya di zona aman (Sistem.isSafeZone).
  function afterBagAction() {
    updateHUD();
    if (currentPanel === "gear") renderGearPanel();
  }

  function renderGearPanel() {
    const st = Sis.state;
    if (!st || !st.roster) return;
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
        const starter = typeof val === "string" && global.AeternaData && global.AeternaData.STARTER_GEAR
          ? global.AeternaData.STARTER_GEAR[val] : null;
        const label = typeof val === "object" && val ? val.name : (starter ? starter.name : (val || "Kosong"));
        slotsEl.appendChild(listRow(sd.label + " · " + ch.name, label, [val ? {
          label: "Lepas",
          cls: "ghost",
          onClick: function () {
            showResult(sisCall("unequipGear", ch.id, sd.key), null);
            afterBagAction();
          }
        } : null]));
      });
    }

    const bag = sisCall("getBagStatus");
    const pouchSt = sisCall("getPouchStatus");
    const safe = Boolean(sisCall("isSafeZone"));
    const inv = st.inventory;

    const pouchEl = $("pouch-list");
    if (pouchEl) {
      pouchEl.innerHTML = "";
      if (!bag || !pouchSt) {
        addNote(pouchEl, "Isi tas membutuhkan sistem permainan (js/sistem.js).");
      } else {
        // #pouch-list = grid 2 kolom (style.css): dua kotak isi pouch, lalu blok selebar penuh (kantong Kebangkitan,
        // daftar barang, material).
        addNote(pouchEl, "Pouch Ramuan " + pouchSt.potUsed + "/" + pouchSt.potMax, "div");
        addNote(pouchEl, "Pouch Obat " + pouchSt.medUsed + "/" + pouchSt.medMax, "div");
        const wide = function () {
          const d = document.createElement("div");
          d.style.gridColumn = "1 / -1";
          pouchEl.appendChild(d);
          return d;
        };
        const reviveBox = wide();
        reviveBox.className = "muted";
        reviveBox.textContent = "Pouch Kebangkitan " + pouchSt.reviveUsed + "/" + pouchSt.reviveMax;
        const consWrap = wide();
        addNote(consWrap, safe
          ? "Zona aman: barang bisa dipindah antara tas dan pouch."
          : "Memindah tas/pouch hanya bisa di zona aman (kota, desa, Safe Spot).");
        const ul = newList(consWrap);
        Object.keys(bag.consumables).forEach((id) => {
          const c = bag.consumables[id];
          const inPouch = Number(inv.pouch[id]) || 0;
          ul.appendChild(listRow(c.name, "Tas " + c.qty + "/" + c.limit + (c.over ? " (melebihi batas)" : "") + " · Pouch " + inPouch, [
            {
              label: "Ke pouch", cls: "ghost", disabled: !safe || c.qty <= 0,
              onClick: function () {
                showResult(sisCall("transferConsumable", id, 1, "TO_POUCH"), null);
                afterBagAction();
              }
            },
            {
              label: "Ke tas", cls: "ghost", disabled: !safe || inPouch <= 0,
              onClick: function () {
                showResult(sisCall("transferConsumable", id, 1, "TO_BAG"), null);
                afterBagAction();
              }
            },
            {
              label: "Buang", cls: "danger", disabled: c.qty <= 0,
              onClick: function () {
                if (!confirmAction("Buang 1 " + c.name + " dari tas?")) return;
                const res = sisCall("discardItem", { kind: "consumable", id: id, qty: 1 });
                showResult(res, res && res.ok ? c.name + " dibuang." : null);
                afterBagAction();
              }
            }
          ]));
        });

        const matWrap = wide();
        addNote(matWrap, "Kantong material (tanpa batas). Material tidak bisa dibuang; jual di Pasar.");
        const ulM = newList(matWrap);
        const mats = Object.keys(bag.materials).filter((k) => (bag.materials[k] || 0) > 0);
        if (!mats.length) addNote(ulM, "Kosong.", "li");
        mats.forEach((k) => ulM.appendChild(listRow(materialLabel(k), "Punya " + bag.materials[k], [])));
      }
    }

    const refillBtn = $("btn-auto-refill");
    if (refillBtn) refillBtn.disabled = !safe;

    const bagEl = $("gear-bag");
    if (bagEl) {
      bagEl.innerHTML = "";
      if (bag) addNote(bagEl, "Slot gear terpakai: " + bag.gear.used + "/" + bag.gear.limit + (bag.gear.over ? " (melebihi batas)" : ""), "li");
      const gearBag = inv.gearBag || [];
      const unapp = inv.unappraised || [];
      if (!gearBag.length && !unapp.length) addNote(bagEl, "Tas gear kosong.", "li");
      gearBag.forEach((g) => {
        bagEl.appendChild(listRow(g.name + (g.reinforce ? " +" + g.reinforce : ""), (g.grade || "-") + " · " + g.slot, [
          {
            label: "Pasang",
            onClick: function () {
              const res = sisCall("equipGear", ch.id, g.uid);
              showResult(res, res && res.ok ? g.name + " dipasang ke " + ch.name + "." : null);
              afterBagAction();
            }
          },
          {
            label: "Buang", cls: "danger",
            onClick: function () {
              if (!confirmAction("Buang " + g.name + "? Gear akan hilang.")) return;
              const res = sisCall("discardItem", { kind: "gear", uid: g.uid });
              showResult(res, res && res.ok ? g.name + " dibuang." : null);
              afterBagAction();
            }
          }
        ]));
      });
      unapp.forEach((u) => {
        bagEl.appendChild(listRow(u.name, "Belum dinilai · Minimal " + (u.minGrade || "-"), [{
          label: "Buang", cls: "danger",
          onClick: function () {
            if (!confirmAction("Buang " + u.name + "?")) return;
            const res = sisCall("discardItem", { kind: "unappraised", uid: u.uid });
            showResult(res, res && res.ok ? u.name + " dibuang." : null);
            afterBagAction();
          }
        }]));
      });
    }
  }

  // --- 7. Panel Settings ---
  function renderSettingsPanel() {
    const st = Sis.state;
    const chk = $("opt-autotiming");
    if (chk) chk.checked = Boolean(st && st.meta && st.meta.autoTiming);
    renderVisualFxOption();
    renderMoveOption();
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

  // Cara gerak (P0 8.6): UI hanya menulis kunci moveControl; roaming.js yang membacanya.
  function readPwaSettings() {
    try {
      const o = JSON.parse(localStorage.getItem(PWA_SETTINGS_KEY) || "{}");
      return o && typeof o === "object" && !Array.isArray(o) ? o : {};
    } catch (_) {
      return {};
    }
  }

  function writeMoveControl(value) {
    const o = readPwaSettings();
    o.moveControl = value === "TAP" ? "TAP" : "JOYSTICK";
    try { localStorage.setItem(PWA_SETTINGS_KEY, JSON.stringify(o)); } catch (_) { /* ignore */ }
    return o.moveControl;
  }

  function renderMoveOption() {
    const box = $("opt-move");
    if (!box) return;
    const cur = readPwaSettings().moveControl === "TAP" ? "TAP" : "JOYSTICK";
    box.querySelectorAll("[data-move]").forEach((b) => b.classList.toggle("on", b.dataset.move === cur));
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
    const isDummy = Boolean(Sis && Sis._isDummy);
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
  registerDevAction("Party +1 level", devAction(function () {
    const res = Sis.devLevelUpParty();
    toast("Naik 1 level: " + res.names.join(", "), "success");
  }));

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
      if (ev.key === "Escape" && currentPanel) closeModal();
    });

    // Lanjutkan dari titik tersimpan (Sistem.getResumePoint, Bab 2.4). Posisi null = layar kota.
    const resumeFromSave = function () {
      const rp = typeof Sis.getResumePoint === "function" ? Sis.getResumePoint() : null;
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
      playClick();
      global.Sistem.newGame(mode);
      updateHUD();
      if (global.Cerita && global.AeternaStory && global.AeternaStory.arc1 && global.AeternaStory.arc1.z1_f1_intro) {
        global.Cerita.play("arc1", "z1_f1_intro", afterOpeningScene);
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
          const err = typeof Sis.getLastLoadError === "function" && Sis.getLastLoadError();
          toast(err || "Gagal memuat save.", "danger");
        }
      });
    }
    if ($("btn-new-standard")) {
      $("btn-new-standard").addEventListener("click", function () {
        if (hasSavedGame() && !global.confirm("Permainan baru (Mode Standar) akan menimpa save lama. Lanjutkan?")) return;
        startFresh("STANDARD");
      });
    }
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
    if ($("btn-menu-title")) {
      $("btn-menu-title").addEventListener("click", function () {
        playClick();
        if (savePlayerGame() === false) return;
        switchScreen("TITLE");
      });
    }
    if ($("btn-menu-back")) {
      $("btn-menu-back").addEventListener("click", function () {
        playClick();
        switchScreen(prevScreen || "TOWN");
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
        toast("Efek visual: " + (v === "FULL" ? "Penuh" : "Ringan"), "info");
      });
    }

    // Settings: Cara gerak
    if ($("opt-move")) {
      $("opt-move").addEventListener("click", function (ev) {
        const b = ev.target.closest("[data-move]");
        if (!b) return;
        playClick();
        const v = writeMoveControl(b.dataset.move);
        renderMoveOption();
        toast("Cara gerak: " + (v === "TAP" ? "Ketuk tujuan" : "Joystick"), "info");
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
    if ($("btn-export")) {
      $("btn-export").addEventListener("click", function () {
        playClick();
        if (!Sis.state) {
          toast("Mulai atau lanjutkan permainan dulu.", "warn");
          return;
        }
        const code = Sis.exportCode();
        if (isBattleReject(code)) { showResult(code); return; }
        const area = $("save-code");
        if (area) area.value = code;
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
        const res = area && Sis.importCode(area.value);
        // Sistem.importCode mengembalikan { ok }, dummy uji mengembalikan boolean.
        const ok = res === true || Boolean(res && res.ok);
        if (ok) {
          toast("Kode cadangan berhasil diimpor!", "success");
          updateHUD();
        } else {
          // Pesan penolakan dari Sistem (alasan + jaminan save lama tidak diubah).
          toast((res && res.message) || "Kode cadangan tidak valid. Save lama tidak diubah.", isBattleReject(res) ? "warn" : "danger");
        }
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
    applyBagLabels();
    bindGlobalEvents();
    // Boot: state masih null; tombol Lanjutkan hanya mengikuti keberadaan save (K1).
    refreshContinueButton();
    updateHUD();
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
      toast("File game tercampur antar versi. Tutup app lalu buka lagi.", "danger");
      return false;
    }
    try { sessionStorage.removeItem(RELOAD_KEY); } catch (_) { /* ignore */ }
    if (builds.length === 1 && $("title-ver")) {
      $("title-ver").textContent = "build " + builds[0];
    } else if (builds.length === 0 && navigator.serviceWorker.controller && typeof MessageChannel === "function") {
      // Peramban tanpa Server-Timing: tampilkan build service worker yang melayani halaman ini.
      const ch = new MessageChannel();
      ch.port1.onmessage = function (ev) {
        if (ev.data && ev.data.build && $("title-ver")) $("title-ver").textContent = "build " + ev.data.build;
      };
      navigator.serviceWorker.controller.postMessage({ type: "GET_BUILD" }, [ch.port2]);
    }
    return false;
  }

  // Daftarkan Service Worker (offline). Build baru diunduh di latar belakang dan langsung aktif;
  // pembukaan app berikutnya memakai file baru. Halaman yang sedang dimainkan tidak dimuat ulang paksa.
  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    const sw = navigator.serviceWorker;
    const hadController = Boolean(sw.controller);
    if (hadController && ensureSingleBuild()) return;

    sw.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
      // App yang dibuka lagi dari latar belakang (tanpa dimuat ulang) tetap memeriksa build baru.
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible") reg.update().catch(function () { /* offline */ });
      });
    }).catch(function () { /* tanpa offline bila gagal */ });

    let switched = false;
    sw.addEventListener("controllerchange", function () {
      // Pemasangan pertama (belum ada SW sebelumnya) tidak perlu dimuat ulang.
      if (!hadController || switched) return;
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
    hasPanel: hasPanel,
    registerDevAction: registerDevAction,
    questNotice: questNotice,
    questTarget: questTarget,
    skipQuestBox: skipQuestBox,
    isQuestBoxBlocking: isQuestBoxBlocking
  };

  global.UI = UI;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
