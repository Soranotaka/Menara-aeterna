/* ============================================================================
 * js/sistem.js — window.Sistem (Menara Aeterna PWA v3.0)
 * Mesin Inti GameState, Save/Load, Base64 Export/Import, Derived Stats,
 * Soft EXP Scaling & 75% Reserve EXP, Stat/SP/Respec, Pouch vs Tas,
 * Pasar, Appraisal, Tempa, Reinforce, Glass Ledger, Quest 3-Jalur,
 * dan Auto-Upgrade Gear Guild (enterZone).
 * Patuh mutlak P0_Kontrak_Teknis_PWA.md — Vanilla JS tanpa bundler/npm.
 * ============================================================================ */
(function (global) {
  "use strict";

  const SAVE_KEY = "aeterna_pwa_save_v3";
  const EXPORT_PREFIX = "AET3:";
  const MAX_LEVEL = 100;
  const STAT_POINTS_PER_LEVEL = 3;
  const START_DATE_UTC = Date.UTC(2026, 10, 6); // 6 November 2026 = Hari ke-1

  const validStats = ["might", "agi", "end", "ins", "res"];

  // Skema save P0 v3.6 (Bab 2.1). Kunci localStorage tetap SAVE_KEY.
  const SAVE_VERSION = "3.12";
  // Migrasi v3.4/v3.5 (quest ber-ID lama, PERMADEATH_ANNOUNCED pemain lama) hanya untuk save di bawah 3.6.
  const LEGACY_MIGRATION_BELOW = "3.6";
  // Pengaturan PWA (bukan bagian save): { visualFx, parryAid, mute, volume }.
  const PWA_SETTINGS_KEY = "aeterna_pwa_settings";
  // Lantai warp Zona 1 (Bab 2.2 butir 9), dipakai migrasi save lama tanpa world.warps.
  // Aturan umum lantai warp (PE-5a): 1, 6, 11, 16, ... (lantai mod 5 = 1), lihat isWarpFloor.
  const WARP_FLOORS_Z1 = [1, 6];
  // ID quest lama (v3.4) yang sudah diganti katalog quest Arc 1.
  const OBSOLETE_QUEST_PREFIXES = ["bq_z1_", "bond_"];
  // ID quest persis yang sudah dihapus dari katalog (PE-4a). Dibuang dari save versi apa pun saat dimuat.
  const REMOVED_QUEST_IDS = ["mq_z1_boss"];
  // TU-4b: quest papan yang sudah dihapus (brd_z1_herb dan kontrak dinamis brd_z<Z>_patrol).
  const isRemovedQuestId = (id) => REMOVED_QUEST_IDS.indexOf(id) !== -1 || /^brd_z1_herb$|^brd_z\d+_patrol$/.test(id);
  // Jenis peta yang dikenal posisi pemain (Bab 2.4).
  const MAP_TYPES = ["TOWN", "VILLAGE", "FLOOR", "LABYRINTH", "MINI_DUNGEON", "DUNGEON_L5"];
  // Peta dungeon yang memakai party dungeon (Bab 9.1). Mini dungeon: Sora solo.
  const PARTY_DUNGEON_MAP_TYPES = ["DUNGEON_L5", "LABYRINTH"];
  const PARTY_CONTEXTS = ["SCENE", "DUNGEON"];
  const DIRS = ["UP", "DOWN", "LEFT", "RIGHT"];
  // Waktu dunia (P0 v3.12, D78): satu waktu untuk seluruh dunia, hanya tampilan.
  const TIMES_OF_DAY = ["DAY", "DUSK", "NIGHT"];

  let uidCounter = 1;
  let currentState = null;
  // Party dungeon yang ditimpa party adegan di dalam dungeon (memori saja), dipulihkan endSceneParty().
  let scenePartyBackup = null;

  /* --------------------------------------------------------------------------
   * Utilitas Internal
   * -------------------------------------------------------------------------- */
  function getData() {
    if (!global.AeternaData) {
      throw new Error("AeternaData (js/data_master.js) wajib dimuat sebelum js/sistem.js.");
    }
    return global.AeternaData;
  }

  function deepClone(obj) {
    return obj === undefined ? undefined : JSON.parse(JSON.stringify(obj));
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function nextUid(prefix) {
    uidCounter += 1;
    return prefix + "_" + Date.now().toString(36) + "_" + uidCounter.toString(36) + "_" + Math.floor(Math.random() * 1000).toString(36);
  }

  function notifyUI(msg, type) {
    if (global.UI && typeof global.UI.toast === "function" && msg) {
      global.UI.toast(msg, type || "info");
    }
  }

  // FIX-3: "quest baru" / "quest selesai" tampil sebagai kotak di tengah layar (antrean di UI), bukan toast.
  function notifyQuest(kind, questId) {
    if (global.UI && typeof global.UI.questNotice === "function") {
      global.UI.questNotice(kind, questId);
    }
  }

  // Target quest papan baru saja terpenuhi: toast ditampilkan UI saat pemain di peta.
  function notifyQuestTarget(questId) {
    if (global.UI && typeof global.UI.questTarget === "function") {
      global.UI.questTarget(questId);
    }
  }

  // P0 3.1: layar naik level (antrean yang sama dengan kotak quest). Hanya dipanggil dari sini.
  function notifyLevelUps(levelUps) {
    if (levelUps.length && global.UI && typeof global.UI.levelUpNotice === "function") {
      global.UI.levelUpNotice(levelUps);
    }
  }

  // FIX-3: nama gear tampil tanpa akhiran zona (" Z1" dst.). ID tidak berubah.
  function cleanGearName(name) {
    return typeof name === "string" ? name.replace(/\s+Z(?:10|[1-9])$/, "") : name;
  }

  function refreshHUD() {
    if (global.UI && typeof global.UI.updateHUD === "function") {
      global.UI.updateHUD();
    }
  }

  function playSfx(id) {
    if (global.AudioFX && typeof global.AudioFX.playSFX === "function") {
      global.AudioFX.playSFX(id);
    }
  }

  // Membaca state tidak boleh membuat game baru atau menulis save (K1).
  // Sebelum newGame()/load()/importCode() berhasil, state bernilai null.
  function ensureState() {
    return currentState;
  }

  // Penjaga state null (K1, Bab 2.2 butir 1 & 5): tanpa permainan aktif (mis. run Ironman sudah berakhir),
  // fungsi pengubah state tidak menulis apa pun, tidak melempar galat, dan tidak membuat game baru.
  function noActiveRun() {
    return { ok: false, message: "Tidak ada permainan aktif." };
  }

  function getMaterialKey(zone, tier) {
    const z = getData().helpers.clampZone(zone);
    return "mat_z" + z + "_" + String(tier || "u").toLowerCase();
  }

  function getMaterialCount(zone, tier) {
    const st = ensureState();
    const key = getMaterialKey(zone, tier);
    return Math.max(0, Math.floor(Number(st.inventory.materials[key]) || 0));
  }

  // { U, E, L } -> "2 Bijih Besi Padang + 1 Pecahan Batu Lonceng".
  function materialNeedText(zone, mats) {
    return ["U", "E", "L"]
      .filter((t) => (mats[t] || 0) > 0)
      .map((t) => mats[t] + " " + getData().helpers.getMaterialName(getMaterialKey(zone, t)))
      .join(" + ");
  }

  function addMaterial(zone, tier, delta) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const key = getMaterialKey(zone, tier);
    const prev = Math.max(0, Math.floor(Number(st.inventory.materials[key]) || 0));
    const next = Math.max(0, prev + Math.floor(Number(delta) || 0));
    st.inventory.materials[key] = next;
    return next;
  }

  /* --------------------------------------------------------------------------
   * Base64 UTF-8 Safe Codec (Export / Import Manual 1 Klik)
   * -------------------------------------------------------------------------- */
  function encodeBase64Utf8(str) {
    if (typeof global.TextEncoder === "function") {
      const bytes = new global.TextEncoder().encode(str);
      let bin = "";
      for (let i = 0; i < bytes.length; i++) {
        bin += String.fromCharCode(bytes[i]);
      }
      return global.btoa(bin);
    }
    return global.btoa(unescape(encodeURIComponent(str)));
  }

  function decodeBase64Utf8(b64) {
    const bin = global.atob(b64);
    if (typeof global.TextDecoder === "function") {
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      return new global.TextDecoder().decode(bytes);
    }
    return decodeURIComponent(escape(bin));
  }

  /* --------------------------------------------------------------------------
   * Gear Factory & Stat Calculator (P3 Bab 4.2)
   * -------------------------------------------------------------------------- */
  // Kumpulan efek acak untuk satu slot gear (UNIQUE_EFFECTS); perisai memakai kumpulan senjata.
  function getUniquePool(slot) {
    const U = getData().UNIQUE_EFFECTS;
    return (slot === "armor" ? U.armor : slot === "acc" ? U.acc : U.weapon) || [];
  }

  function rollUniqueEffects(slot, count) {
    const pool = getUniquePool(slot);
    if (!pool.length || count <= 0) return null;

    const chosen = [];
    const available = pool.slice();
    const n = Math.min(count, available.length);
    for (let i = 0; i < n; i++) {
      const idx = Math.floor(Math.random() * available.length);
      chosen.push(available.splice(idx, 1)[0].id);
    }
    return chosen.length === 1 ? chosen[0] : chosen;
  }

  function createGearItem(opts) {
    const D = getData();
    const o = opts || {};
    const slot = o.slot || "weapon";
    const subtype = o.subtype || (slot === "weapon" ? "sword" : (slot === "offhand" ? "shield" : slot));
    const zone = D.helpers.clampZone(o.zone || 1);
    const grade = String(o.grade || "COMMON").toUpperCase();
    const gradeInfo = D.helpers.getGradeInfo(grade);

    let uniqueEffect = o.uniqueEffect !== undefined ? o.uniqueEffect : null;
    if (o.rollUnique && gradeInfo.uniqueSlots > 0 && !uniqueEffect) {
      uniqueEffect = rollUniqueEffects(slot, gradeInfo.uniqueSlots);
    }

    const baseId = o.baseId || (slot.slice(0, 3) + "_z" + zone + "_" + grade.toLowerCase().slice(0, 1) + "_" + subtype);
    const name = cleanGearName(o.name || D.helpers.getGearName(zone, subtype, gradeInfo.id));

    return {
      uid: o.uid || nextUid("gear"),
      baseId,
      name,
      slot,
      subtype,
      zone,
      grade: gradeInfo.id,
      reinforce: clamp(Math.floor(Number(o.reinforce) || 0), 0, 2),
      uniqueEffect
    };
  }

  function resolveEquipObject(equipRef) {
    if (!equipRef) return null;
    if (typeof equipRef === "object") return equipRef;
    if (typeof equipRef === "string") {
      const D = getData();
      if (D.STARTER_GEAR[equipRef]) {
        return D.STARTER_GEAR[equipRef];
      }
      const st = currentState;
      if (st && st.inventory && Array.isArray(st.inventory.gearBag)) {
        const found = st.inventory.gearBag.find((g) => g.uid === equipRef || g.baseId === equipRef);
        if (found) return found;
      }
    }
    return null;
  }

  // Salinan gear untuk masuk tas. Gear starter memakai uid = ID dasar, jadi diberi uid baru agar tidak kembar.
  function toBagGear(gear) {
    const g = deepClone(gear);
    if (!g.uid || getData().STARTER_GEAR[g.uid]) g.uid = nextUid("gear");
    return g;
  }

  function getGearStats(gearRef) {
    const gear = resolveEquipObject(gearRef);
    if (!gear) return { atk: 0, def: 0, hp: 0, spd: 0, crit: 0, res: 0, uniqueEffects: [] };

    const D = getData();
    const base = D.helpers.calcGearBaseStats(gear.zone || 1);
    const gradeInfo = D.helpers.getGradeInfo(gear.grade);
    const sub = D.GEAR_SUBTYPES[gear.subtype] || D.GEAR_SUBTYPES[gear.slot] || {};
    const reinCfg = gear.reinforce > 0 ? D.REINFORCE_CONFIG[String(clamp(gear.reinforce, 1, 2))] : null;
    const reinMult = 1 + (reinCfg ? reinCfg.statBonusPct : 0);
    const totalMult = gradeInfo.statMult * reinMult;

    let atk = 0;
    let def = 0;
    let hp = 0;
    let spd = sub.spdBonus || 0;
    let crit = sub.critBonus || 0;
    let res = sub.resBonus || 0;

    if (gear.slot === "weapon") {
      atk = Math.round(base.weaponAtk * (sub.atkMult || 1.0) * totalMult);
      hp += sub.hpBonus || 0;
    } else if (gear.slot === "offhand") {
      if (gear.subtype === "off_sword") {
        atk = Math.round(base.weaponAtk * (sub.atkMult || 0.65) * totalMult);
      } else {
        def = Math.round(base.armorDef * (sub.defMult || 0.65) * totalMult);
        hp = Math.round(base.armorHp * (sub.hpMult || 0.45) * totalMult);
      }
    } else if (gear.slot === "armor") {
      def = Math.round(base.armorDef * (sub.defMult || 1.0) * totalMult);
      hp = Math.round(base.armorHp * (sub.hpMult || 1.0) * totalMult);
    } else if (gear.slot === "acc") {
      spd = Math.round((sub.spdBonus || 3) * gradeInfo.statMult);
      res = Math.round((sub.resBonus || 5) * gradeInfo.statMult);
    }

    const ueIds = Array.isArray(gear.uniqueEffect)
      ? gear.uniqueEffect
      : (gear.uniqueEffect ? [gear.uniqueEffect] : []);
    const uniqueEffects = ueIds
      .map((id) => D.helpers.getUniqueEffectById(id))
      .filter(Boolean);

    return { atk, def, hp, spd, crit, res, uniqueEffects };
  }

  function getGearBasePrice(gearRef) {
    const gear = resolveEquipObject(gearRef);
    if (!gear) return 0;
    const D = getData();
    const z = D.helpers.clampZone(gear.zone || 1);
    const gradeInfo = D.helpers.getGradeInfo(gear.grade);
    const unit = gradeInfo.shopPriceMult || (gradeInfo.forgeFeeMult ? Math.round(gradeInfo.forgeFeeMult * 1.6) : 100);
    return Math.round(unit * z);
  }

  /* --------------------------------------------------------------------------
   * Inisialisasi Roster & GameState Baru (P0 Bab 2 & Bab 3.2)
   * -------------------------------------------------------------------------- */
  function buildFreshRoster() {
    const D = getData();
    const roster = {};

    Object.keys(D.ROSTER_TEMPLATES).forEach((charId) => {
      const tpl = D.ROSTER_TEMPLATES[charId];
      const charObj = {
        id: tpl.id,
        name: tpl.name,
        alive: true,
        recruited: Boolean(tpl.recruitedDefault),
        lv: 1,
        exp: 0,
        statPoints: 0,
        sp: 1,
        hp: 100,
        maxHp: 100,
        fp: tpl.baseFp || 8,
        maxFp: tpl.baseFp || 8,
        stats: deepClone(tpl.stats),
        skills: deepClone(tpl.startSkills),
        equip: deepClone(tpl.startEquip),
        skin: 1
      };

      if (charId === "sora") {
        charObj.stance = "BALANCED";
        charObj.leftHand = "FREE_HAND";
      } else {
        charObj.trust = 1;
      }

      roster[charId] = charObj;
    });

    return roster;
  }

  function syncCharacterVitals(charId, fullHeal) {
    const st = ensureState();
    const c = st.roster[charId];
    if (!c) return;
    const d = getDerivedStats(charId);
    c.maxHp = d.maxHp;
    c.maxFp = d.maxFp;
    if (fullHeal) {
      c.hp = c.maxHp;
      c.fp = c.maxFp;
    } else {
      c.hp = clamp(c.hp, c.alive ? 1 : 0, c.maxHp);
      c.fp = clamp(c.fp, 0, c.maxFp);
    }
  }

  function newGame(mode) {
    const normalizedMode = String(mode || "STANDARD").toUpperCase() === "IRONMAN" ? "IRONMAN" : "STANDARD";

    currentState = {
      meta: {
        version: SAVE_VERSION,
        mode: normalizedMode,
        autoTiming: false,
        savedAt: Date.now()
      },
      world: {
        day: 1,
        timeOfDay: "DAY",
        zone: 1,
        floor: 1,
        highestFloor: 1,
        locationType: "TOWN",
        position: null,
        checkpoint: null,
        warps: [1],
        usedObjects: [],
        revealedObjects: [],
        exploredMaps: {},
        population: 10000,
        coins: 150,
        stress: 0,
        activeArc: "arc1",
        activeParty: ["sora"],
        partyContext: null,
        activeDossier: null,
        unlockedMiniDungeons: [],
        clearedDungeons: []
      },
      roster: buildFreshRoster(),
      inventory: {
        pouch: { potion: 4, high_potion: 0, antidote: 2, bandage: 2, smoke_bomb: 0, revive_item: 1 },
        bag: { potion: 0, high_potion: 0, antidote: 0, bandage: 0, smoke_bomb: 0, revive_item: 0 },
        materials: { mat_z1_u: 0, mat_z1_e: 0, mat_z1_l: 0 },
        gearBag: [],
        unappraised: []
      },
      quests: {
        active: [],
        completed: []
      },
      flags: {
        UNIQUE_AWAKENED: false,
        DUAL_WIELDER: false,
        JINPEI_ACTIVE: false,
        AKANE_ACTIVE: false,
        HOLLOW_TITLE: false,
        KAGEROU_MET: false,
        PERMADEATH_ANNOUNCED: false,
        GUILD_ACCESS: false
      }
    };
    scenePartyBackup = null;

    Object.keys(currentState.roster).forEach((cid) => syncCharacterVitals(cid, true));
    save();
    refreshHUD();
    return currentState;
  }

  /* --------------------------------------------------------------------------
   * Save / Load localStorage & Export / Import Base64 (P0 Bab 3.2)
   * -------------------------------------------------------------------------- */
  // Versi save sebagai angka yang bisa dibandingkan: mayor x 1000 + minor ("3.8" -> 3008, "3.10" -> 3010).
  // Bukan desimal: 3.10 lebih baru daripada 3.9. Tanpa versi = save sangat lama (0).
  function parseSaveVersion(v) {
    const m = /^\s*(\d+)(?:\.(\d+))?/.exec(String(v === undefined || v === null ? "" : v));
    return m ? Number(m[1]) * 1000 + Math.min(999, Number(m[2] || 0)) : 0;
  }

  function isPlainObject(v) {
    return Boolean(v) && typeof v === "object" && !Array.isArray(v);
  }

  function toInt(v, fallback, min, max) {
    const n = Math.floor(Number(v));
    if (!Number.isFinite(n)) return fallback;
    return clamp(n, min, max);
  }

  // Daftar consumable { id: qty } yang aman (angka bulat >= 0).
  function sanitizeQtyMap(src, defaults) {
    const out = Object.assign({}, defaults || {});
    if (isPlainObject(src)) {
      Object.keys(src).forEach((k) => {
        out[k] = Math.max(0, Math.floor(Number(src[k]) || 0));
      });
    }
    return out;
  }

  /* PE-6a: ID peta resmi. Kota town_z<Z>, lantai floor_<F>, desa village_<F>, dungeon dungeon_l<F>,
   * labirin labyrinth_l<F>, mini dungeon md_z<Z>_<N>, peta uji test_<nama>. ID lama Roaming
   * "<TIPE>:<lantai>:<customMapId|->" dikonversi bila jelas; yang tidak bisa dipetakan = null (dibuang). */
  function isOfficialMapId(id) {
    const s = String(id || "");
    let m;
    if ((m = /^town_z(\d+)$/.exec(s))) return Number(m[1]) >= 1 && Number(m[1]) <= 10;
    if ((m = /^(?:floor_|dungeon_l|labyrinth_l)(\d+)$/.exec(s))) return Number(m[1]) >= 1 && Number(m[1]) <= 100;
    if (/^village_/.test(s)) return Boolean(getSafeMapInfo(s));
    if (/^md_z\d+_\d+$/.test(s)) return true;
    return /^test_[a-z0-9_]+$/.test(s);
  }

  function convertLegacyMapId(raw) {
    const s = String(raw || "");
    if (!s) return null;
    if (isOfficialMapId(s)) return s;
    const parts = s.split(":");
    if (parts.length !== 3 || !MAP_TYPES.includes(parts[0]) || !/^\d+$/.test(parts[1])) return null;
    const type = parts[0];
    const floor = Number(parts[1]);
    const custom = parts[2] && parts[2] !== "-" ? parts[2] : null;
    if (!(floor >= 1 && floor <= 100)) return null;
    let out = null;
    if (type === "TOWN" || type === "VILLAGE") {
      const info = getSafeMapInfo(custom || (type === "TOWN" ? "town_z" + Math.ceil(floor / 10) : "village_" + floor));
      out = info && info.mapType === type ? info.mapId : null;
    } else if (type === "FLOOR") {
      out = custom ? null : "floor_" + floor;
    } else if (type === "DUNGEON_L5") {
      out = custom ? null : "dungeon_l" + floor;
    } else if (type === "LABYRINTH") {
      out = custom ? null : "labyrinth_l" + floor;
    } else if (type === "MINI_DUNGEON") {
      const table = getData().MINI_DUNGEONS || {};
      if (custom) {
        out = table[custom] ? custom : null;
      } else {
        const onFloor = Object.keys(table).filter((k) => table[k] && table[k].floor === floor);
        out = onFloor.length === 1 ? onFloor[0] : null;
      }
    }
    return out && isOfficialMapId(out) ? out : null;
  }

  // Satu kunci usedObjects "<mapId>:<objectId>": kunci lama "<TIPE>:<lantai>:<id|->:<objectId>" dikonversi.
  function convertUsedObjectKey(key) {
    if (typeof key !== "string" || !key) return null;
    const parts = key.split(":");
    if (MAP_TYPES.includes(parts[0])) {
      if (parts.length < 4) return null;
      const mapId = convertLegacyMapId(parts.slice(0, 3).join(":"));
      const objId = parts.slice(3).join(":");
      return mapId && objId ? mapId + ":" + objId : null;
    }
    if (parts.length < 2 || !isOfficialMapId(parts[0]) || !parts.slice(1).join(":")) return null;
    return key;
  }

  // Objek peta terpakai: daftar teks "<mapId>:<objectId>". Bentuk lama { mapId: { objectId: true } } diubah.
  // PE-6a: kunci ber-ID lama dikonversi ke ID resmi; yang tidak bisa dipetakan dibuang tanpa galat.
  function normalizeUsedObjects(raw) {
    const out = [];
    const push = (rawKey) => {
      const key = convertUsedObjectKey(rawKey);
      if (key && !out.includes(key)) out.push(key);
    };
    if (Array.isArray(raw)) {
      raw.forEach(push);
    } else if (isPlainObject(raw)) {
      Object.keys(raw).forEach((mapId) => {
        const m = raw[mapId];
        if (isPlainObject(m)) {
          Object.keys(m).forEach((objId) => { if (m[objId]) push(mapId + ":" + objId); });
        }
      });
    }
    return out;
  }

  /* Kartu Jelajah (P0 v3.12): world.exploredMaps = { "floor_<F>": base64 }. Satu bit per petak 4x4 sel, dihitung
   * per baris dari kiri atas (petak tepi boleh tidak penuh); petak n = bit (n mod 8, dari bit terkecil) byte ke
   * floor(n / 8). */
  const EXPLORE_PATCH = 4;     // sel per sisi petak
  const GENERATED_FLOOR = 48;  // sisi peta lantai hasil generator Roaming (lantai tanpa AeternaMaps)
  const MAX_FLOOR_SIDE = 96;   // batas sisi peta lantai; sama dengan MAX_FLOOR_SIDE di roaming.js
  const EXPLORED_CODE = /^[A-Za-z0-9+/]{1,96}={0,2}$/; // 96x96 sel = 576 petak = 72 byte = 96 huruf

  function isFloorMapId(id) {
    return /^floor_\d+$/.test(String(id || "")) && isOfficialMapId(id);
  }

  // Jumlah petak peta lantai, dari ukuran peta yang sekarang.
  function explorePatchCount(mapId) {
    const maps = global.AeternaMaps;
    const src = maps && Object.prototype.hasOwnProperty.call(maps, mapId) ? maps[mapId] : null;
    const size = (v) => Math.ceil(clamp(Math.floor(Number(v)) || 1, 1, MAX_FLOOR_SIDE) / EXPLORE_PATCH);
    return src ? size(src.w) * size(src.h) : size(GENERATED_FLOOR) * size(GENERATED_FLOOR);
  }

  // Isi save: hanya teks base64 milik peta lantai. Kecocokan panjang diperiksa saat dibaca (readExploredBytes).
  function normalizeExploredMaps(raw) {
    const out = {};
    if (!isPlainObject(raw)) return out;
    Object.keys(raw).forEach((id) => {
      if (isFloorMapId(id) && typeof raw[id] === "string" && EXPLORED_CODE.test(raw[id])) out[id] = raw[id];
    });
    return out;
  }

  // Byte catatan satu peta. Tidak ada, rusak, atau panjangnya tidak cocok dengan ukuran peta = kosong semua.
  function readExploredBytes(st, mapId) {
    const bytes = new Uint8Array(Math.ceil(explorePatchCount(mapId) / 8));
    const code = isPlainObject(st.world.exploredMaps) ? st.world.exploredMaps[mapId] : null;
    if (typeof code !== "string") return bytes;
    try {
      const bin = global.atob(code);
      if (bin.length === bytes.length) for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } catch (_) {}
    return bytes;
  }

  // Nomor petak yang sudah terbuka (urut naik) di peta lantai. Peta lain = []. Hanya membaca.
  function getExplored(mapId) {
    const st = ensureState();
    if (!st || !isFloorMapId(mapId)) return [];
    const bytes = readExploredBytes(st, mapId);
    const out = [];
    for (let n = 0, total = explorePatchCount(mapId); n < total; n++) if (bytes[n >> 3] & (1 << (n & 7))) out.push(n);
    return out;
  }

  // Tambah petak terbuka (satu nomor atau daftar). Aman diulang; petak terbuka tidak pernah ditutup.
  // TIDAK menulis save: ikut save berikutnya.
  function markExplored(mapId, petak) {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (!isFloorMapId(mapId)) return { ok: false, message: "Hanya peta lantai yang dicatat." };
    const total = explorePatchCount(mapId);
    const bytes = readExploredBytes(st, mapId);
    let added = 0;
    (Array.isArray(petak) ? petak : [petak]).forEach((n) => {
      if (!Number.isInteger(n) || n < 0 || n >= total || (bytes[n >> 3] & (1 << (n & 7)))) return;
      bytes[n >> 3] |= 1 << (n & 7);
      added++;
    });
    if (added > 0) {
      if (!isPlainObject(st.world.exploredMaps)) st.world.exploredMaps = {};
      st.world.exploredMaps[mapId] = global.btoa(String.fromCharCode.apply(null, bytes));
    }
    return { ok: true, added };
  }

  // Lantai warp terbuka: semua lantai warp yang sudah dicapai (Zona 1: 1 dan 6). Lantai 1 selalu ada.
  function warpsReachedUpTo(highestFloor) {
    return WARP_FLOORS_Z1.filter((f) => f <= Math.max(1, highestFloor));
  }

  // Lantai warp hanya 1, 6, 11, 16, ... (lantai mod 5 = 1). Hanya membaca.
  function isWarpFloor(floor) {
    const n = Number(floor);
    return Number.isInteger(n) && n >= 1 && n <= 100 && n % 5 === 1;
  }

  function normalizeWarps(raw, highestFloor) {
    const list = Array.isArray(raw) ? raw : warpsReachedUpTo(highestFloor);
    const out = [];
    list.forEach((f) => {
      const n = Math.floor(Number(f));
      if (isWarpFloor(n) && !out.includes(n)) out.push(n);
    });
    if (!out.includes(1)) out.unshift(1);
    return out.sort((a, b) => a - b);
  }

  // Posisi pemain (Bab 2.4): null atau { mapType, floor, zone, mapId, col, row, dir }. Tidak sah = null.
  function normalizePosition(raw) {
    if (!isPlainObject(raw)) return null;
    const mapType = String(raw.mapType || "").toUpperCase();
    if (!MAP_TYPES.includes(mapType)) return null;
    const col = Math.floor(Number(raw.col));
    const row = Math.floor(Number(raw.row));
    if (!Number.isFinite(col) || !Number.isFinite(row) || col < 0 || row < 0) return null;
    const floor = toInt(raw.floor, 1, 1, 100);
    const zone = getData().helpers.clampZone(raw.zone || Math.ceil(floor / 10));
    const dir = DIRS.includes(String(raw.dir || "").toUpperCase()) ? String(raw.dir).toUpperCase() : "DOWN";
    // PE-6a: mapId resmi; ID lama dikonversi, yang tidak bisa dipetakan = posisi dibuang (titik awal kota).
    const mapId = convertLegacyMapId(typeof raw.mapId === "string" && raw.mapId ? raw.mapId : (mapType + ":" + floor + ":-"));
    if (!mapId) return null;
    return { mapType, floor, zone, mapId, col, row, dir };
  }

  // Checkpoint Safe Spot: null atau { mapId, spawn }. spawn = nama titik di peta atau { col, row, dir? }.
  function normalizeCheckpoint(raw) {
    if (!isPlainObject(raw) || typeof raw.mapId !== "string" || !raw.mapId) return null;
    const cpMapId = convertLegacyMapId(raw.mapId);
    if (!cpMapId) return null;
    let spawn = null;
    if (typeof raw.spawn === "string" && raw.spawn) {
      spawn = raw.spawn;
    } else if (isPlainObject(raw.spawn)) {
      const col = Math.floor(Number(raw.spawn.col));
      const row = Math.floor(Number(raw.spawn.row));
      if (Number.isFinite(col) && Number.isFinite(row) && col >= 0 && row >= 0) {
        spawn = { col, row };
        const d = String(raw.spawn.dir || "").toUpperCase();
        if (DIRS.includes(d)) spawn.dir = d;
      }
    }
    return { mapId: cpMapId, spawn };
  }

  function isObsoleteQuestId(id) {
    return typeof id === "string" && OBSOLETE_QUEST_PREFIXES.some((p) => id.indexOf(p) === 0);
  }

  // Muat save + migrasi ke skema v3.6 (Bab 2.1 & 2.2 butir 9). Mengembalikan state baru atau null bila
  // save tidak sah. Tidak menulis localStorage: save ditulis ulang saat pemain melakukan aksi yang menyimpan.
  function validateAndMigrateState(raw) {
    if (!isPlainObject(raw)) return null;
    if (!isPlainObject(raw.world) || !isPlainObject(raw.roster) || !isPlainObject(raw.roster.sora)) return null;
    if (raw.inventory !== undefined && !isPlainObject(raw.inventory)) return null;

    const D = getData();
    const rawMeta = isPlainObject(raw.meta) ? raw.meta : {};
    const fromVersion = parseSaveVersion(rawMeta.version);
    const isLegacy = fromVersion < parseSaveVersion(LEGACY_MIGRATION_BELOW);
    const rw = raw.world;
    const rinv = raw.inventory || {};
    const consumableDefaults = { potion: 0, high_potion: 0, antidote: 0, bandage: 0, smoke_bomb: 0, revive_item: 0 };

    const highestFloor = toInt(rw.highestFloor, 1, 1, 100);
    const floor = toInt(rw.floor, 1, 1, 100);
    const mode = String(rawMeta.mode || "STANDARD").toUpperCase();

    const base = {
      meta: Object.assign({}, rawMeta, {
        version: SAVE_VERSION,
        mode: ["STANDARD", "IRONMAN", "AETERNA"].includes(mode) ? mode : "STANDARD",
        autoTiming: Boolean(rawMeta.autoTiming),
        savedAt: Number(rawMeta.savedAt) || Date.now()
      }),
      world: Object.assign({}, rw, {
        day: toInt(rw.day, 1, 1, 1000000),
        // Tidak ada atau tidak sah (termasuk save 3.12 lama) = "DAY".
        timeOfDay: TIMES_OF_DAY.includes(rw.timeOfDay) ? rw.timeOfDay : "DAY",
        zone: D.helpers.clampZone(rw.zone || Math.ceil(floor / 10)),
        floor: floor,
        highestFloor: Math.max(highestFloor, floor),
        locationType: typeof rw.locationType === "string" && rw.locationType ? rw.locationType : "TOWN",
        position: normalizePosition(rw.position),
        checkpoint: normalizeCheckpoint(rw.checkpoint),
        warps: normalizeWarps(rw.warps, Math.max(highestFloor, floor)),
        usedObjects: normalizeUsedObjects(rw.usedObjects),
        // v3.11: objek tersembunyi yang sudah ditemukan, format kunci sama. Save lama = [].
        revealedObjects: normalizeUsedObjects(rw.revealedObjects),
        // v3.12: petak Zona Lantai yang sudah terungkap. Save lama = {} (semua lantai mulai tertutup).
        exploredMaps: normalizeExploredMaps(rw.exploredMaps),
        population: Number.isFinite(Number(rw.population)) ? Math.max(0, Math.floor(Number(rw.population))) : 10000,
        coins: Math.max(0, Math.floor(Number(rw.coins) || 0)),
        // Stress dibekukan di v3.6: save apa pun dengan stress > 0 direset ke 0.
        stress: 0,
        activeArc: typeof rw.activeArc === "string" && rw.activeArc ? rw.activeArc : "arc1",
        activeParty: Array.isArray(rw.activeParty) ? rw.activeParty.slice() : ["sora"],
        partyContext: PARTY_CONTEXTS.includes(rw.partyContext) ? rw.partyContext : null,
        activeDossier: isPlainObject(rw.activeDossier) ? rw.activeDossier : null,
        unlockedMiniDungeons: Array.isArray(rw.unlockedMiniDungeons) ? rw.unlockedMiniDungeons.filter((x) => typeof x === "string") : [],
        clearedDungeons: Array.isArray(rw.clearedDungeons) ? rw.clearedDungeons.filter((x) => typeof x === "string") : []
      }),
      roster: {},
      inventory: {
        pouch: sanitizeQtyMap(rinv.pouch, consumableDefaults),
        // v3.4: storage dipindah ke bag (boleh melebihi batas tas), lalu storage dihapus.
        bag: sanitizeQtyMap(rinv.bag, consumableDefaults),
        materials: sanitizeQtyMap(rinv.materials, { mat_z1_u: 0, mat_z1_e: 0, mat_z1_l: 0 }),
        gearBag: Array.isArray(rinv.gearBag) ? rinv.gearBag.filter(isPlainObject) : [],
        unappraised: Array.isArray(rinv.unappraised) ? rinv.unappraised.filter(isPlainObject) : []
      },
      quests: {
        active: (raw.quests && Array.isArray(raw.quests.active)) ? raw.quests.active.filter((q) => isPlainObject(q) && q.id) : [],
        completed: (raw.quests && Array.isArray(raw.quests.completed)) ? raw.quests.completed.filter((q) => typeof q === "string") : []
      },
      flags: Object.assign({
        UNIQUE_AWAKENED: false, DUAL_WIELDER: false, JINPEI_ACTIVE: false,
        AKANE_ACTIVE: false, HOLLOW_TITLE: false, KAGEROU_MET: false,
        PERMADEATH_ANNOUNCED: false, GUILD_ACCESS: false
      }, isPlainObject(raw.flags) ? raw.flags : {})
    };

    const bagUids = new Set();
    base.inventory.gearBag = base.inventory.gearBag.map((g) => {
      const item = bagUids.has(g.uid) ? Object.assign({}, g, { uid: nextUid("gear") }) : toBagGear(g);
      bagUids.add(item.uid);
      return item;
    });

    if (isPlainObject(rinv.storage)) {
      Object.keys(rinv.storage).forEach((k) => {
        const q = Math.max(0, Math.floor(Number(rinv.storage[k]) || 0));
        base.inventory.bag[k] = (base.inventory.bag[k] || 0) + q;
      });
    }

    // PE-4a: quest yang dihapus dari katalog dibuang untuk semua versi save (skema tidak berubah).
    base.quests.active = base.quests.active.filter((q) => !isRemovedQuestId(q.id));
    base.quests.completed = base.quests.completed.filter((id) => !isRemovedQuestId(id));
    // TU-4b: quest papan aktif mengikuti judul dan target katalog; progres dipertahankan (maks target).
    base.quests.active = base.quests.active.map((q) => {
      const def = D.QUEST_CATALOG[q.id];
      if (!def || def.type !== "BOARD") return q;
      const progress = clamp(Math.floor(Number(q.progress) || 0), 0, def.target);
      return Object.assign({}, q, { title: def.title, target: def.target, progress });
    });

    if (isLegacy) {
      // v3.4: quest ber-ID lama dibuang dari daftar aktif dan selesai.
      base.quests.active = base.quests.active.filter((q) => !isObsoleteQuestId(q.id));
      base.quests.completed = base.quests.completed.filter((id) => !isObsoleteQuestId(id));
      // v3.5: pemain lama dianggap sudah melewati pengumuman permadeath.
      if (base.flags.PERMADEATH_ANNOUNCED !== true) {
        base.flags.PERMADEATH_ANNOUNCED = Boolean(base.flags.SEEN_z1_f1_intro_toma) || base.world.highestFloor >= 2;
      }
    }
    base.flags.PERMADEATH_ANNOUNCED = Boolean(base.flags.PERMADEATH_ANNOUNCED);
    base.flags.GUILD_ACCESS = Boolean(base.flags.GUILD_ACCESS);

    // Pastikan seluruh karakter roster ada dan lengkap (skin bawaan 1, companion punya trust).
    const freshRoster = buildFreshRoster();
    Object.keys(D.ROSTER_TEMPLATES).forEach((cid) => {
      const savedChar = raw.roster[cid];
      if (isPlainObject(savedChar)) {
        const c = Object.assign({}, freshRoster[cid], savedChar, {
          stats: Object.assign({}, freshRoster[cid].stats, isPlainObject(savedChar.stats) ? savedChar.stats : {}),
          skills: Object.assign({}, isPlainObject(savedChar.skills) ? savedChar.skills : freshRoster[cid].skills),
          equip: Object.assign({}, freshRoster[cid].equip, isPlainObject(savedChar.equip) ? savedChar.equip : {})
        });
        const skin = Math.floor(Number(c.skin));
        c.skin = Number.isFinite(skin) && skin >= 1 ? skin : 1;
        if (cid !== "sora") c.trust = Math.max(0, Number.isFinite(Number(c.trust)) ? Number(c.trust) : 1);
        base.roster[cid] = c;
      } else {
        base.roster[cid] = freshRoster[cid];
      }
    });
    base.roster.sora.name = "Sora";

    // v3.8 (D46): di Zona 1 companion tidak pernah gugur permanen. Companion alive:false dari save lama
    // dengan world.zone = 1 dihidupkan lagi dengan HP 1.
    if (base.world.zone === 1) {
      Object.keys(base.roster).forEach((cid) => {
        const c = base.roster[cid];
        if (cid !== "sora" && c && c.alive === false) {
          c.alive = true;
          c.hp = 1;
        }
      });
    }

    // v3.8: meta.parryAid pindah ke pengaturan PWA (localStorage aeterna_pwa_settings), lalu dihapus dari save.
    if (Object.prototype.hasOwnProperty.call(base.meta, "parryAid")) {
      migrateParryAidSetting(base.meta.parryAid);
      delete base.meta.parryAid;
    }

    // Party situasional (Bab 9.1). Party adegan tidak bertahan setelah muat (adegan tidak dilanjutkan).
    if (base.world.partyContext === "SCENE") base.world.partyContext = null;
    if (base.world.partyContext === null) {
      base.world.activeParty = ["sora"];
    } else {
      const party = [];
      base.world.activeParty.forEach((id) => {
        const c = base.roster[id];
        if (party.length < 4 && !party.includes(id) && c && c.recruited && c.alive !== false) party.push(id);
      });
      if (!party.includes("sora")) {
        party.unshift("sora");
        if (party.length > 4) party.pop();
      }
      base.world.activeParty = party;
    }

    // D103 (Bab 2.2 butir 9): senjata terpasang yang bukan jenis tokohnya pindah ke tas (boleh melewati batas),
    // slotnya diisi senjata dasar. Slot kosong dan senjata yang jenisnya tidak terbaca dibiarkan.
    // ID teks dibaca dari save ini, bukan dari state yang sedang berjalan.
    Object.keys(base.roster).forEach((cid) => {
      const tpl = D.ROSTER_TEMPLATES[cid];
      const equip = base.roster[cid].equip;
      const ref = equip.weapon;
      if (!ref) return;
      let gear = ref;
      let inBag = false;
      if (typeof ref === "string") {
        gear = D.STARTER_GEAR[ref] || null;
        if (!gear) {
          gear = base.inventory.gearBag.find((g) => g.uid === ref || g.baseId === ref) || null;
          inBag = Boolean(gear);
        }
        if (!gear) gear = createGearFromBaseId(ref);
      }
      if (!gear || !D.GEAR_SUBTYPES[gear.subtype] || gear.subtype === tpl.weaponType) return;
      if (!inBag) {
        const item = toBagGear(gear);
        if (bagUids.has(item.uid)) item.uid = nextUid("gear");
        bagUids.add(item.uid);
        base.inventory.gearBag.push(item);
      }
      equip.weapon = cid === "sora"
        ? "wpn_z1_c_sword"
        : createGearItem({ slot: "weapon", subtype: tpl.weaponType, zone: base.world.zone, grade: "UNCOMMON" });
    });

    // Nama gear di save lama disusun ulang: gear awal dan gear bernama mengikuti datanya, gear biasa dari
    // zona, jenis, dan tingkat (hanya bila ada di GEAR_NAMES). Field lain tidak diubah.
    const officialName = (g) => {
      if (!g || typeof g !== "object" || typeof g.name !== "string") return;
      const fixed = D.STARTER_GEAR[g.baseId] || D.NAMED_GEAR[g.baseId];
      const name = fixed ? fixed.name : D.helpers.findGearName(g.zone || 1, g.subtype, g.grade);
      if (name) g.name = name;
    };
    // FIX-3: barang di save lama kehilangan akhiran zona pada namanya (terpasang, tas, belum dinilai).
    const stripName = (g) => {
      if (g && typeof g === "object" && typeof g.name === "string") g.name = cleanGearName(g.name);
    };
    Object.keys(base.roster).forEach((cid) => {
      const equip = base.roster[cid] && base.roster[cid].equip;
      if (equip && typeof equip === "object") {
        Object.keys(equip).forEach((slot) => { stripName(equip[slot]); officialName(equip[slot]); });
      }
    });
    base.inventory.gearBag.forEach((g) => { stripName(g); officialName(g); });
    base.inventory.unappraised.forEach((u) => {
      stripName(u);
      if (OLD_RELIC_NAMES.includes(u.name)) u.name = RELIC_NAME;
    });

    return base;
  }

  // Salin parryAid lama ke pengaturan PWA hanya bila kunci itu belum berisi nilai. Kunci lain dibiarkan.
  // Galat penyimpanan perangkat diabaikan (migrasi save tetap jalan).
  function migrateParryAidSetting(value) {
    if (value === undefined) return;
    try {
      if (!global.localStorage) return;
      let obj = {};
      const raw = global.localStorage.getItem(PWA_SETTINGS_KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (isPlainObject(parsed)) obj = parsed;
        } catch (_) { obj = {}; }
      }
      if (obj.parryAid !== undefined && obj.parryAid !== null) return;
      obj.parryAid = Boolean(value);
      global.localStorage.setItem(PWA_SETTINGS_KEY, JSON.stringify(obj));
    } catch (_) {}
  }

  function save() {
    if (!currentState) return false;
    try {
      currentState.meta.savedAt = Date.now();
      if (global.localStorage) {
        global.localStorage.setItem(SAVE_KEY, JSON.stringify(currentState));
      }
      return true;
    } catch (err) {
      notifyUI("Gagal menyimpan ke localStorage.", "danger");
      return false;
    }
  }

  // Pesan penolakan muat terakhir (save rusak / tidak sah), untuk UI. null bila muat terakhir berhasil.
  let lastLoadError = null;

  // Muat save dari localStorage. Save rusak/tidak sah ditolak dengan pesan: state yang sedang berjalan
  // tidak diganti, save lama tidak ditimpa, dan tidak ada game baru. Muat tidak menulis save.
  function load() {
    lastLoadError = null;
    let str = null;
    try {
      if (!global.localStorage) return null;
      str = global.localStorage.getItem(SAVE_KEY);
    } catch (_) {
      lastLoadError = "Penyimpanan perangkat tidak bisa dibaca.";
      return null;
    }
    if (!str) return null;
    let migrated = null;
    try {
      migrated = validateAndMigrateState(JSON.parse(str));
    } catch (_) {
      migrated = null;
    }
    if (!migrated) {
      lastLoadError = "Save rusak atau tidak sah. Save tidak dimuat dan tidak diubah.";
      notifyUI(lastLoadError, "danger");
      return null;
    }
    currentState = migrated;
    scenePartyBackup = null;
    Object.keys(currentState.roster).forEach((cid) => syncCharacterVitals(cid, false));
    refreshHUD();
    return currentState;
  }

  function getLastLoadError() {
    return lastLoadError;
  }

  function hasSave() {
    try {
      return Boolean(global.localStorage && global.localStorage.getItem(SAVE_KEY));
    } catch (_) {
      return false;
    }
  }

  // Ringkasan save untuk layar judul (RU-3): { floor, lv, dateText, mode, flags }, atau null bila save tidak
  // ada / rusak. Hanya membaca: Sistem.state tidak diisi dan tidak ada yang ditulis. Karena itu tidak memakai
  // validateAndMigrateState (migrasi bisa menulis pengaturan PWA); syarat sah dan nilai bawaannya disamakan.
  function getSaveSummary() {
    let raw = null;
    try {
      raw = JSON.parse(global.localStorage.getItem(SAVE_KEY));
    } catch (_) {
      return null;
    }
    if (!isPlainObject(raw) || !isPlainObject(raw.world) || !isPlainObject(raw.roster) || !isPlainObject(raw.roster.sora)) return null;
    if (raw.inventory !== undefined && !isPlainObject(raw.inventory)) return null;
    const mode = String((isPlainObject(raw.meta) && raw.meta.mode) || "STANDARD").toUpperCase();
    return {
      floor: toInt(raw.world.floor, 1, 1, 100),
      lv: toInt(raw.roster.sora.lv, 1, 1, 100),
      dateText: getDateString(toInt(raw.world.day, 1, 1, 1000000)),
      mode: ["STANDARD", "IRONMAN", "AETERNA"].includes(mode) ? mode : "STANDARD",
      flags: isPlainObject(raw.flags) ? raw.flags : {}
    };
  }

  function deleteSave() {
    try {
      if (global.localStorage) global.localStorage.removeItem(SAVE_KEY);
    } catch (_) {}
  }

  function exportCode() {
    const st = ensureState();
    if (!st) return "";
    st.meta.savedAt = Date.now();
    const json = JSON.stringify(st);
    return EXPORT_PREFIX + encodeBase64Utf8(json);
  }

  // Pemeriksaan ketat khusus impor (TU-3, S2). Mengembalikan teks alasan penolakan, atau null bila sah.
  // Tidak mengubah skema: hanya menolak kode yang bagian wajibnya hilang, versinya tidak dikenal,
  // atau isinya bertipe salah, sebelum migrasi biasa (validateAndMigrateState) dijalankan.
  function checkImportShape(raw) {
    const isNum = (v) => typeof v === "number" && Number.isFinite(v);
    const badNum = (obj, keys, where) => {
      const k = keys.find((key) => obj[key] !== undefined && !isNum(obj[key]));
      return k ? where + "." + k + " bukan angka" : null;
    };
    const badNumMap = (obj, where) => {
      if (obj === undefined) return null;
      if (!isPlainObject(obj)) return where + " bukan objek";
      const k = Object.keys(obj).find((key) => !isNum(obj[key]));
      return k ? where + "." + k + " bukan angka" : null;
    };
    const badArr = (obj, keys, where) => {
      const k = keys.find((key) => obj[key] !== undefined && obj[key] !== null && !Array.isArray(obj[key]));
      return k ? where + "." + k + " bukan daftar" : null;
    };
    const missing = (what) => "Kode cadangan tidak lengkap: bagian " + what + " hilang.";
    const wrongType = (what) => "Kode cadangan rusak: " + what + ".";

    if (!isPlainObject(raw)) return "Kode cadangan rusak: isinya bukan data save.";
    if (raw.meta === undefined) return missing("meta");
    if (!isPlainObject(raw.meta)) return wrongType("meta bukan objek");
    const v = raw.meta.version;
    if (v === undefined || v === null || v === "") return missing("meta.version");
    const vNum = (typeof v === "number" || typeof v === "string") && /^\d+(\.\d+)?$/.test(String(v).trim()) ? parseSaveVersion(v) : NaN;
    if (!Number.isFinite(vNum) || vNum < parseSaveVersion("3.0") || vNum > parseSaveVersion(SAVE_VERSION)) {
      return "Versi kode cadangan \"" + String(v).slice(0, 12) + "\" tidak dikenali (game ini memakai save " + SAVE_VERSION + ").";
    }
    if (raw.meta.mode !== undefined && typeof raw.meta.mode !== "string") return wrongType("meta.mode bukan teks");

    if (raw.world === undefined) return missing("world");
    if (!isPlainObject(raw.world)) return wrongType("world bukan objek");
    const w = raw.world;
    const wErr = badNum(w, ["day", "zone", "floor", "highestFloor", "coins", "population", "stress"], "world") ||
      badArr(w, ["warps", "activeParty", "unlockedMiniDungeons", "clearedDungeons", "revealedObjects"], "world");
    if (wErr) return wrongType(wErr);
    if (w.exploredMaps !== undefined && w.exploredMaps !== null && !isPlainObject(w.exploredMaps)) {
      return wrongType("world.exploredMaps bukan objek");
    }

    if (raw.roster === undefined) return missing("roster");
    if (!isPlainObject(raw.roster)) return wrongType("roster bukan objek");
    if (raw.roster.sora === undefined) return missing("roster.sora");
    for (const cid of Object.keys(raw.roster)) {
      const c = raw.roster[cid];
      const at = "roster." + cid;
      if (!isPlainObject(c)) return wrongType(at + " bukan objek");
      const cErr = badNum(c, ["lv", "exp", "statPoints", "sp"], at) ||
        badNumMap(c.stats, at + ".stats") || badNumMap(c.skills, at + ".skills") ||
        (c.equip !== undefined && !isPlainObject(c.equip) ? at + ".equip bukan objek" : null);
      if (cErr) return wrongType(cErr);
    }

    if (raw.inventory !== undefined) {
      if (!isPlainObject(raw.inventory)) return wrongType("inventory bukan objek");
      const inv = raw.inventory;
      const iErr = badNumMap(inv.pouch, "inventory.pouch") || badNumMap(inv.bag, "inventory.bag") ||
        badNumMap(inv.materials, "inventory.materials") || badNumMap(inv.storage, "inventory.storage") ||
        badArr(inv, ["gearBag", "unappraised"], "inventory");
      if (iErr) return wrongType(iErr);
    }
    if (raw.quests !== undefined) {
      if (!isPlainObject(raw.quests)) return wrongType("quests bukan objek");
      const qErr = badArr(raw.quests, ["active", "completed"], "quests");
      if (qErr) return wrongType(qErr);
    }
    if (raw.flags !== undefined && !isPlainObject(raw.flags)) return wrongType("flags bukan objek");
    return null;
  }

  // Impor kode cadangan. Kode ditolak (pesan jelas) tanpa mengubah state yang berjalan maupun save
  // di localStorage. Save hanya ditulis setelah seluruh pemeriksaan lolos.
  function importCode(base64Str) {
    const KEPT = " Save lama tidak diubah.";
    const reject = (msg) => ({ ok: false, message: msg + KEPT });
    if (typeof base64Str !== "string" || !base64Str.trim()) {
      return reject("Kode cadangan kosong.");
    }
    const trimmed = base64Str.trim();
    const payload = (trimmed.startsWith(EXPORT_PREFIX) ? trimmed.slice(EXPORT_PREFIX.length) : trimmed).replace(/\s+/g, "");
    let json;
    try {
      json = decodeBase64Utf8(payload);
    } catch (_) {
      return reject("Kode cadangan rusak: bukan kode dari game ini (Base64 tidak terbaca).");
    }
    let parsed;
    try {
      parsed = JSON.parse(json);
    } catch (_) {
      return reject("Kode cadangan rusak: isi data terpotong atau tidak terbaca (JSON rusak).");
    }
    const shapeError = checkImportShape(parsed);
    if (shapeError) return reject(shapeError);

    let migrated = null;
    try {
      migrated = validateAndMigrateState(parsed);
    } catch (_) {
      migrated = null;
    }
    if (!migrated) return reject("Struktur data cadangan tidak sah.");

    // Uji coba di atas state calon. Bila gagal atau stat turunan tidak masuk akal, kembalikan state lama.
    const prevState = currentState;
    const prevBackup = scenePartyBackup;
    const restore = () => { currentState = prevState; scenePartyBackup = prevBackup; };
    currentState = migrated;
    scenePartyBackup = null;
    try {
      Object.keys(currentState.roster).forEach((cid) => {
        syncCharacterVitals(cid, false);
        const d = getDerivedStats(cid);
        const c = currentState.roster[cid];
        const nums = [d.maxHp, d.maxFp, d.atk, d.def, d.spd, c.hp, c.fp];
        if (!nums.every((n) => typeof n === "number" && Number.isFinite(n)) || !(d.maxHp > 0)) {
          throw new Error("stat " + cid);
        }
      });
    } catch (_) {
      restore();
      return reject("Kode cadangan rusak: stat karakter tidak bisa dihitung.");
    }
    if (!save()) {
      restore();
      return reject("Gagal menyimpan ke perangkat.");
    }
    refreshHUD();
    notifyUI("Data cadangan berhasil dimuat!", "success");
    return { ok: true, message: "Impor berhasil.", state: currentState };
  }

  /* --------------------------------------------------------------------------
   * Perhitungan Derived Stats Lengkap (P0 Bab 3.2 + P2 + P3)
   * -------------------------------------------------------------------------- */
  function getSkillLv(charObj, skillId) {
    if (!charObj || !charObj.skills) return 0;
    return Math.max(0, Math.floor(Number(charObj.skills[skillId]) || 0));
  }

  // Efek skill selalu aktif milik karakter (aturan sama dengan Tempur forEachAlwaysOnEffect):
  // PASSIVE / STANCE / KEYSTONE tanpa fpCost, pemilik = charId, activeWhenLeftHand dihormati.
  function forEachOwnPassiveEffect(D, charId, charObj, fn) {
    const table = (D && D.SKILLS) || {};
    const skills = (charObj && charObj.skills) || {};
    Object.keys(skills).forEach((sid) => {
      const lv = getSkillLv(charObj, sid);
      if (!(lv > 0)) return;
      const def = table[sid];
      if (!def || def.kind === "ACTIVE" || def.kind === "ULTIMATE" || typeof def.fpCost === "number") return;
      if (def.owner && def.owner !== charId) return;
      if (def.activeWhenLeftHand && def.activeWhenLeftHand !== charObj.leftHand) return;
      (def.effects || []).forEach((e) => { if (e) fn(e, lv, def); });
    });
  }

  // Nilai efek per level (sama dengan Tempur lvValue): key + keyPerLv x lv + keyByLv[lv-1].
  function passiveLvValue(e, key, lv) {
    let v = (Number(e[key]) || 0) + (Number(e[key + "PerLv"]) || 0) * lv;
    const byLv = e[key + "ByLv"];
    if (Array.isArray(byLv) && byLv.length) v += Number(byLv[clamp(lv, 1, byLv.length) - 1]) || 0;
    return v;
  }

  // Nilai bertingkat ambang (sama dengan Tempur lvGateValue): key + "Lv<n>" berlaku bila lv >= n.
  function passiveLvGateValue(e, key, lv) {
    let v = 0;
    const re = new RegExp("^" + key + "Lv(\\d+)$");
    Object.keys(e).forEach((k) => {
      const m = re.exec(k);
      if (m && lv >= Number(m[1])) v += Number(e[k]) || 0;
    });
    return v;
  }

  // Pasif stat dan parry milik karakter dari SKILLS (P0 Bab 3.2, PE-8d): PASSIVE_HOOK STAT_MOD dan
  // PARRY_MOD. PARTY_AURA tidak dibaca di sini: aura bergantung anggota hidup saat tempur, jadi hanya
  // dihitung Tempur (getEffectiveStat). Pasif bersyarat (ON_LOW_HP_n, ON_HIT, dll.) juga hanya di Tempur.
  function sumOwnPassiveMods(D, charId, charObj) {
    const p = {
      atkPct: 0, defPct: 0, maxHpPct: 0, spd: 0, crit: 0, eva: 0, res: 0, ins: 0,
      ignoreDefPct: 0, bluntDmgPct: 0, dotDmgReducePct: 0, stressReducePct: 0,
      windowMs: 0, ripostePct: 0, feintSlowPct: 0, reflectPct: 0
    };
    forEachOwnPassiveEffect(D, charId, charObj, (e, lv) => {
      if (e.tag === "PASSIVE_HOOK" && e.trigger === "STAT_MOD") {
        p.atkPct += passiveLvValue(e, "atkPct", lv);
        p.defPct += passiveLvValue(e, "defPct", lv);
        p.maxHpPct += passiveLvValue(e, "maxHpPct", lv);
        p.spd += passiveLvValue(e, "spd", lv);
        p.crit += passiveLvValue(e, "critPct", lv);
        p.eva += passiveLvValue(e, "evaPct", lv);
        p.res += passiveLvValue(e, "resPct", lv);
        p.ins += passiveLvValue(e, "ins", lv);
        p.ignoreDefPct += passiveLvValue(e, "ignoreDefPct", lv);
        p.bluntDmgPct += passiveLvValue(e, "bluntDmgPct", lv);
        p.dotDmgReducePct += passiveLvValue(e, "dotDmgReducePct", lv);
        p.stressReducePct += passiveLvGateValue(e, "stressReducePct", lv);
      } else if (e.tag === "PARRY_MOD") {
        p.windowMs += passiveLvValue(e, "windowMs", lv);
        p.ripostePct += passiveLvValue(e, "ripostePowerPct", lv);
        p.feintSlowPct += passiveLvValue(e, "feintSlowPct", lv);
        p.reflectPct += passiveLvValue(e, "reflectPct", lv);
      }
    });
    return p;
  }

  // Batas awal pouch per kantong { potion, med, revive }: hanya dari BAG_LIMITS.pouch.
  function getPouchBase() {
    const P = (getData().BAG_LIMITS || {}).pouch || {};
    const n = (v) => Math.max(0, Math.floor(Number(v) || 0));
    return { potion: n(P.potion), med: n(P.med), revive: n(P.revive) };
  }

  // Aturan stat P0 v3.13 (D145): angkanya hanya di AeternaData.STAT_RULES. Hasil dipakai rumus stat di bawah
  // (maxFp, crit), Tempur (statBonus di getDerivedStats), dan lembar tokoh.
  // Poin tambahan = stat sekarang - stat awal template (minimal 0). Insight memakai Insight efektif.
  function computeStatBonus(charId, stats, tplStats, effIns) {
    const R = getData().STAT_RULES;
    const start = tplStats || stats;
    const extra = (now, first) => Math.max(0, (Number(now) || 0) - (Number(first) || 0));
    const step = (v) => Math.max(0, Math.floor((Number(v) || 0) / R.milestoneStep));
    const endPts = extra(stats.end, start.end);
    const resPts = extra(stats.res, start.res);
    const isSora = charId === "sora";
    const insPts = isSora ? 0 : extra(effIns, start.ins);
    const insSteps = isSora ? 0 : step(effIns);
    return {
      endPoints: endPts,
      resPoints: resPts,
      insPoints: insPts,
      resMilestones: step(stats.res),
      insMilestones: insSteps,
      hpDmgPct: endPts * R.endurance.dmgPctPerPoint,       // damage, selama HP >= hpDmgMinPct
      hpDmgMinPct: R.endurance.minHpPct,
      ripostePct: resPts * R.resolve.ripostePctPerPoint,   // dikalikan sesudah ripostePowerPct
      maxFp: Math.floor(resPts / R.resolve.maxFpEveryPoints) * R.resolve.maxFpPerStep,
      basicFp: step(stats.res) * R.resolve.basicFpPerMilestone,
      critDmgPct: R.insight.baseCritDmgPct + insPts * R.insight.critDmgPctPerPoint,
      crit: insSteps * R.insight.critPerMilestone
    };
  }

  function getDerivedStats(charId) {
    return computeDerivedStats(charId, null);
  }

  // Rumus getDerivedStats. charObj (opsional) = salinan tokoh yang diandaikan (previewEquip); kosong = tokoh di state.
  // Hanya membaca.
  function computeDerivedStats(charId, charObj) {
    const st = ensureState();
    const D = getData();
    const c = charObj || st.roster[charId];
    const pouchBase = getPouchBase();
    if (!c) {
      return {
        maxHp: 100, maxFp: 8, atk: 20, def: 10, spd: 100,
        crit: 5, eva: 5, res: 10, lanternRadius: 100,
        pouchPotMax: pouchBase.potion, pouchMedMax: pouchBase.med, pouchReviveMax: pouchBase.revive
      };
    }

    const tpl = D.ROSTER_TEMPLATES[charId] || {};
    const lv = Math.max(1, Number(c.lv) || 1);
    const s = c.stats || { might: 5, agi: 5, end: 5, ins: 5, res: 5 };

    // Pasif skill pribadi (STAT_MOD, PARRY_MOD) dari SKILLS. Satu-satunya tempat pasif stat dihitung;
    // Tempur memakai hasil fungsi ini sebagai stat dasar unit (PE-8d).
    const pas = sumOwnPassiveMods(D, charId, c);

    // 1. Insight efektif (termasuk pasif Shiori Analis Celah: STAT_MOD insPerLv)
    let effIns = s.ins + pas.ins;
    const SR = D.STAT_RULES;
    const startStats = tpl.stats || s;
    const statBonus = computeStatBonus(charId, s, tpl.stats, effIns);

    // 2. Stat dasar dari Level & Atribut
    let baseHp = (tpl.baseHp || 80) + (lv - 1) * 14 + s.end * 7;
    let maxFp = (tpl.baseFp || 8) + Math.floor((lv - 1) / 20) + statBonus.maxFp;
    let baseAtk = 14 + (lv - 1) * 3.2 + s.might * 3.0 + s.agi * 1.4;
    let baseDef = 8 + (lv - 1) * 2.2 + s.end * 2.4;
    let spd = 90 + Math.floor(lv * 0.4) + s.agi * 2.2;
    // CRIT dasar (P0 v3.13): Sora tanpa Insight; companion memakai Insight AWAL tokoh dan kelipatan 10 Insight.
    let crit = charId === "sora"
      ? 8.5 + s.agi * 0.5
      : SR.insight.critBase + s.agi * SR.insight.critPerAgi + startStats.ins * SR.insight.critPerStartInsight + statBonus.crit;
    let eva = 5 + s.agi * 0.6;
    let res = 10 + s.res * 2.5;

    // Pengali persen & modifier taktis
    let maxHpPct = 0;
    let atkPct = 0;
    let defPct = 0;
    let lanternPct = 0;
    let pouchPotMax = pouchBase.potion;
    let pouchMedMax = pouchBase.med;
    const pouchReviveMax = pouchBase.revive; // tidak bertambah oleh Sabuk Logistik
    let potCd = 3;
    let medCd = 2;
    let potEffMult = 1.0;

    let parryWindowBonus = 0;
    let riposteBonusPct = 0;
    let feintSlowPct = 0;
    let ignoreDefPct = 0;
    let reflectPct = 0;
    let startFpBonus = 0;
    let coinDropPct = 0;
    let dotDmgReducePct = 0;
    let stressReducePct = 0;
    let detectTrap = false;
    let detectSecret = false;
    let preBattleRationPct = 0;
    let bluntDmgBonusPct = 0;
    let healEffBonusPct = 0;
    let fieldStimQuota = 0;
    const uniqueMods = {};

    // 3. Jumlahkan Gear + Reinforce + Efek Unik
    const slots = ["weapon", "offhand", "armor", "acc"];
    slots.forEach((slot) => {
      const eq = resolveEquipObject(c.equip && c.equip[slot]);
      if (!eq) return;
      const gs = getGearStats(eq);
      baseAtk += gs.atk;
      baseDef += gs.def;
      baseHp += gs.hp;
      spd += gs.spd;
      crit += gs.crit;
      res += gs.res;

      gs.uniqueEffects.forEach((ue) => {
        const m = ue.mod || {};
        if (m.crit) crit += m.crit;
        if (m.riposteBonusPct) riposteBonusPct += m.riposteBonusPct;
        if (m.ignoreDefPct) ignoreDefPct += m.ignoreDefPct;
        if (m.maxHpPct) maxHpPct += m.maxHpPct;
        if (m.res) res += m.res;
        if (m.spd) spd += m.spd;
        if (m.parryWindowBonus) parryWindowBonus += m.parryWindowBonus;
        if (m.startFpBonus) startFpBonus += m.startFpBonus;
        if (m.lanternRadiusPct) lanternPct += m.lanternRadiusPct;
        if (m.coinDropPct) coinDropPct += m.coinDropPct;
        if (m.bleedChancePct) uniqueMods.bleedChancePct = (uniqueMods.bleedChancePct || 0) + m.bleedChancePct;
        if (m.dmgVsBrokenPct) uniqueMods.dmgVsBrokenPct = (uniqueMods.dmgVsBrokenPct || 0) + m.dmgVsBrokenPct;
        if (m.regenPct2t) uniqueMods.regenPct2t = (uniqueMods.regenPct2t || 0) + m.regenPct2t;
        if (m.immuneFirstDot) uniqueMods.immuneFirstDot = true;
      });
    });

    // 4. Pasif Skill Tree Pribadi (P2 Bab 2 & Bab 3)
    // 4a. STAT_MOD dan PARRY_MOD dari SKILLS (Gaya Free-Hand/Perisai, Aliran Dua Bilah, Counter Mastery,
    //     Deflect Impact, Mata Penjelajah, Bacaan Feint, Ketahanan Medan/Saraf Baja, Analis Celah,
    //     Tempaan Murni, Kuda-Kuda Penjaga, Zirah Komandan, Langkah Medis, Kaki Sunyi, Tubuh Tangguh,
    //     Lengan Pandai Besi). activeWhenLeftHand dihormati.
    atkPct += pas.atkPct;
    defPct += pas.defPct;
    maxHpPct += pas.maxHpPct;
    spd += pas.spd;
    crit += pas.crit;
    eva += pas.eva;
    res += pas.res;
    ignoreDefPct += pas.ignoreDefPct;
    bluntDmgBonusPct += pas.bluntDmgPct;
    dotDmgReducePct += pas.dotDmgReducePct;
    stressReducePct += pas.stressReducePct;
    parryWindowBonus += pas.windowMs;
    riposteBonusPct += pas.ripostePct;
    feintSlowPct += pas.feintSlowPct;
    reflectPct += pas.reflectPct;

    // 4b. Tingkat stance dan pasif lapangan (FIELD_MOD: lentera, sabuk, jeda item, kuota stimulan).
    let stanceTier = 1;
    if (charId === "sora") {
      if (getSkillLv(c, "sora_stance_3") > 0) stanceTier = 3;
      else if (getSkillLv(c, "sora_stance_2") > 0) stanceTier = 2;

      const lvLantern = getSkillLv(c, "sora_lantern");
      if (lvLantern > 0) {
        lanternPct += lvLantern * 15;
        detectSecret = true;
      }

      const lvPouch = getSkillLv(c, "sora_pouch_exp");
      pouchPotMax = pouchBase.potion + lvPouch * 2;
      pouchMedMax = pouchBase.med + lvPouch * 1;

      const lvQuick = getSkillLv(c, "sora_quick_med");
      if (lvQuick >= 1) potCd = 2;
      if (lvQuick >= 2) {
        medCd = 1;
        potEffMult = 1.15;
      }
    } else if (charId === "aoi") {
      const lvKit = getSkillLv(c, "aoi_u_kit");
      if (lvKit > 0) {
        fieldStimQuota = [3, 4, 5][clamp(lvKit - 1, 0, 2)];
        healEffBonusPct += lvKit * 12;
      }
    }

    // 5. Pasif lapangan party dari anggota activeParty yang hidup (FIELD_MOD Radar Bayangan, Ransum Hangat).
    // Aura stat PARTY_AURA (Intip Jalur EVA, Disiplin Formasi ATK/DEF) TIDAK dihitung di sini: aura
    // bergantung anggota yang hidup saat tempur dan hanya dihitung Tempur (getEffectiveStat), PE-8d.
    const activeIds = st.world.activeParty || ["sora"];
    const inParty = activeIds.includes(charId);
    if (inParty) {
      activeIds.forEach((allyId) => {
        const ally = st.roster[allyId];
        if (!ally || !ally.alive || !ally.recruited) return;

        if (allyId === "kite") {
          const lvMap = getSkillLv(ally, "kite_u_map");
          if (lvMap > 0) {
            detectTrap = true;
            detectSecret = true;
            lanternPct += 25;
          }
        }
        if (allyId === "bento") {
          const lvRat = getSkillLv(ally, "bento_u_ration");
          if (lvRat > 0) {
            preBattleRationPct = Math.max(preBattleRationPct, [10, 15, 20][clamp(lvRat - 1, 0, 2)]);
          }
        }
      });
    }

    // Finalisasi angka bulat
    const finalMaxHp = Math.max(50, Math.round(baseHp * (1 + maxHpPct / 100)));
    const finalAtk = Math.max(5, Math.round(baseAtk * (1 + atkPct / 100)));
    const finalDef = Math.max(1, Math.round(baseDef * (1 + defPct / 100)));
    const finalSpd = Math.max(40, Math.round(spd));
    const finalCrit = clamp(Math.round(crit * 10) / 10, 0, 95);
    const finalEva = clamp(Math.round(eva * 10) / 10, 0, 75);
    const finalRes = clamp(Math.round(res * 10) / 10, 0, 95);
    const lanternRadius = Math.round((120 + effIns * 8) * (1 + lanternPct / 100));
    const soloTempoActive = charId === "sora" && activeIds.length === 1;

    return {
      maxHp: finalMaxHp,
      maxFp,
      atk: finalAtk,
      def: finalDef,
      spd: finalSpd,
      crit: finalCrit,
      eva: finalEva,
      res: finalRes,
      lanternRadius,
      pouchPotMax,
      pouchMedMax,
      pouchReviveMax,

      // Metrik taktis tambahan untuk tempur.js & roaming.js
      insight: effIns,
      // Insight efektif (nama kontrak PE-3a; sama dengan insight).
      ins: effIns,
      statBonus,
      stanceTier,
      soloTempoActive,
      soloTempoSpd: soloTempoActive ? Math.round(finalSpd * 1.15) : finalSpd,
      potCd,
      medCd,
      potEffMult,
      parryWindowBonus,
      riposteBonusPct,
      feintSlowPct,
      ignoreDefPct,
      reflectPct,
      startFpBonus,
      coinDropMult: 1 + coinDropPct / 100,
      dotDmgMult: Math.max(0.2, 1 - dotDmgReducePct / 100),
      stressGainMult: Math.max(0.5, 1 - stressReducePct / 100),
      detectTrap,
      detectSecret,
      preBattleRationPct,
      bluntDmgBonusPct,
      healEffBonusPct,
      fieldStimQuota,
      uniqueMods
    };
  }

  /* --------------------------------------------------------------------------
   * Sistem EXP, Soft EXP Scaling, 75% Reserve EXP & Level Up (P0 Bab 3.2)
   * -------------------------------------------------------------------------- */
  function expToNextLevel(lv) {
    const L = clamp(Math.floor(Number(lv) || 1), 1, MAX_LEVEL);
    if (L >= MAX_LEVEL) return 0;
    return 200 * L; // P0 v3.11
  }

  // Pengurang EXP (P0 v3.11) terhadap Level Target T = zona x 10, bukan lantai atau level musuh. Tanpa bonus di atas 100%.
  function calcSoftExpMultiplier(charLv, zone) {
    const over = charLv - getData().helpers.clampZone(zone) * 10;
    if (over >= 7) return 0.10;
    if (over >= 4) return 0.25;
    if (over >= 1) return 0.60;
    return 1.00;
  }

  function applyExpToChar(charObj, rawGain) {
    if (!charObj || !charObj.alive || charObj.lv >= MAX_LEVEL) {
      return { expGained: 0, levelsGained: 0, newLv: charObj ? charObj.lv : 1 };
    }
    const gain = Math.max(1, Math.round(rawGain));
    charObj.exp += gain;
    let levelsGained = 0;

    while (charObj.lv < MAX_LEVEL) {
      const req = expToNextLevel(charObj.lv);
      if (charObj.exp < req) break;
      charObj.exp -= req;
      charObj.lv += 1;
      charObj.statPoints += STAT_POINTS_PER_LEVEL;
      charObj.sp += 1; // P2 Bab 1.4: +1 SP tiap naik Level (Lv 2-100)
      levelsGained += 1;
    }

    if (charObj.lv >= MAX_LEVEL) {
      charObj.exp = 0;
    }

    if (levelsGained > 0) {
      syncCharacterVitals(charObj.id, true);
    }

    return { expGained: gain, levelsGained, newLv: charObj.lv };
  }

  // Pencatat naik level (P0 5.9f): add(charObj, hasil applyExpToChar) lalu done() = levelUps:
  // [{ charId, name, fromLv, toLv, statPoints, sp, before?, after? }]; before/after = { hp, atk, def } Sora.
  function trackLevelUps() {
    const stats = () => {
      const d = getDerivedStats("sora") || {};
      return { hp: d.maxHp, atk: d.atk, def: d.def };
    };
    const before = stats();
    const list = [];
    return {
      add: (c, res) => {
        if (!(res.levelsGained > 0)) return;
        list.push({
          charId: c.id, name: c.name, fromLv: c.lv - res.levelsGained, toLv: c.lv,
          statPoints: res.levelsGained * STAT_POINTS_PER_LEVEL, sp: res.levelsGained
        });
      },
      done: () => {
        const sora = list.find((u) => u.charId === "sora");
        if (sora) { sora.before = before; sora.after = stats(); }
        return list;
      }
    };
  }

  // Naik beberapa kali sebelum layarnya sempat tampil: digabung per karakter (level awal lama, level akhir baru).
  function mergeLevelUps(older, newer) {
    const out = (older || []).map((u) => Object.assign({}, u));
    (newer || []).forEach((u) => {
      const same = out.find((x) => x.charId === u.charId);
      if (!same) { out.push(Object.assign({}, u)); return; }
      same.toLv = u.toLv;
      same.statPoints += u.statPoints;
      same.sp += u.sp;
      if (u.after) same.after = u.after;
    });
    return out;
  }

  // Khusus panel TES: tepat +1 level untuk Sora dan semua companion yang sudah direkrut dan hidup.
  function devLevelUpParty() {
    const st = ensureState();
    if (!st) return noActiveRun();
    const names = [];
    const ups = trackLevelUps();
    Object.keys(st.roster).forEach((cid) => {
      const c = st.roster[cid];
      if (!c || !c.recruited || !c.alive || c.lv >= MAX_LEVEL) return;
      ups.add(c, applyExpToChar(c, expToNextLevel(c.lv) - c.exp));
      names.push(c.name);
    });
    save();
    refreshHUD();
    notifyLevelUps(ups.done());
    return { ok: true, names };
  }

  // zone kosong = world.zone.
  function addExp(amount, isPartyBattle, zone) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const baseAmt = Math.max(0, Number(amount) || 0);
    if (baseAmt <= 0) return { gains: {}, anyLevelUp: false };

    const expZone = Number(zone) || st.world.zone || 1;
    const activeSet = new Set(st.world.activeParty || ["sora"]);
    const gains = {};
    let anyLevelUp = false;
    const ups = trackLevelUps();

    Object.keys(st.roster).forEach((cid) => {
      const c = st.roster[cid];
      if (!c || !c.recruited || !c.alive) return;

      const isActive = activeSet.has(cid);
      const softMult = calcSoftExpMultiplier(c.lv, expZone);
      const shareMult = isActive ? 1.00 : 0.75; // 100% activeParty, 75% Reserve EXP
      const finalGain = Math.max(1, Math.round(baseAmt * softMult * shareMult));

      const res = applyExpToChar(c, finalGain);
      res.isReserve = !isActive;
      res.softMult = softMult;
      gains[cid] = res;
      ups.add(c, res);
      if (res.levelsGained > 0) anyLevelUp = true;
    });

    const levelUps = ups.done();
    save();
    refreshHUD();
    notifyLevelUps(levelUps);
    return { gains, anyLevelUp, levelUps, isPartyBattle: Boolean(isPartyBattle) };
  }

  /* --------------------------------------------------------------------------
   * Alokasi Stat Point, Skill Tree SP & Respec Total (P2 Bab 1.4)
   * -------------------------------------------------------------------------- */
  function allocateStat(charId, statKey, points) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const c = st.roster[charId];
    const pts = points === undefined ? 1 : Math.floor(Number(points));

    if (!c || !c.recruited || !c.alive) return { ok: false, message: "Karakter tidak tersedia." };
    if (!validStats.includes(statKey)) return { ok: false, message: "Atribut tidak dikenali." };
    if (!(pts > 0)) return { ok: false, message: "Jumlah Stat Point harus lebih dari 0." };
    if (c.statPoints < pts) return { ok: false, message: "Stat Point tidak mencukupi." };

    c.stats[statKey] += pts;
    c.statPoints -= pts;
    syncCharacterVitals(charId, false);
    playSfx("ui_click");
    save();
    refreshHUD();
    return { ok: true, stats: deepClone(c.stats), statPoints: c.statPoints };
  }

  // Kunci cabang skill (reqFlag, lalu reqLv); null = terbuka.
  function branchLockReason(st, c, br) {
    if (br && br.reqFlag && !st.flags[br.reqFlag]) return "Cabang " + br.name + " terkunci hingga syarat cerita (" + br.reqFlag + ") aktif.";
    if (br && br.reqLv && c.lv < br.reqLv) return "Cabang " + br.name + " terbuka mulai Level " + br.reqLv + ".";
    return null;
  }

  // Cabang skill tokoh ini sudah terbuka? Yang terkunci tidak ditampilkan sama sekali (P0 3.1). Hanya membaca.
  function isSkillBranchOpen(charId, branchId) {
    const st = ensureState();
    const c = st && st.roster[charId];
    if (!c) return false;
    const branches = (getData().SKILL_BRANCHES || {})[charId] || {};
    return !branchLockReason(st, c, branches[branchId]);
  }

  // Urutan cek wajib (PE-3a D1, Bab 3.2): (1) karakter direkrut & hidup; (2) kunci cabang SKILL_BRANCHES
  // (reqFlag, reqLv); (3) syarat node (req.lv, req.zone, req.flag, req.node) lalu level maksimal; (4) SP.
  // Alasan penolakan = syarat pertama yang gagal. Hanya membaca.
  function canLearnSkill(charId, skillId) {
    const st = ensureState();
    if (!st) return { ok: false, code: "NO_RUN", reason: "Tidak ada permainan aktif." };
    const D = getData();
    const c = st.roster[charId];
    const sk = D.SKILLS[skillId];

    // (1) Karakter
    if (!c || !c.recruited) return { ok: false, code: "NOT_RECRUITED", reason: "Karakter belum direkrut." };
    if (c.alive === false) return { ok: false, code: "NOT_ALIVE", reason: "Karakter tidak hidup." };
    if (!sk || sk.owner !== charId) return { ok: false, code: "INVALID_SKILL", reason: "Skill tidak milik karakter ini." };

    // (2) Kunci cabang
    const branches = (D.SKILL_BRANCHES && D.SKILL_BRANCHES[charId]) || {};
    const lock = branchLockReason(st, c, sk.branch ? branches[sk.branch] : null);
    if (lock) return { ok: false, code: "BRANCH_LOCKED", reason: lock };

    // (3) Syarat node & level maksimal
    const req = sk.req || {};
    if (req.lv && c.lv < req.lv) {
      return { ok: false, code: "NODE_REQ", reason: "Minimal Level " + req.lv + "." };
    }
    if (req.zone && st.world.zone < req.zone) {
      return { ok: false, code: "NODE_REQ", reason: "Terbuka di Zona " + req.zone + "+." };
    }
    if (req.flag && !st.flags[req.flag]) {
      return { ok: false, code: "NODE_REQ", reason: "Terkunci hingga syarat cerita (" + req.flag + ") aktif." };
    }
    if (req.node) {
      const preLv = getSkillLv(c, req.node.id);
      if (preLv < (req.node.lv || 1)) {
        const preSkill = D.SKILLS[req.node.id];
        return { ok: false, code: "NODE_REQ", reason: "Butuh " + (preSkill ? preSkill.name : req.node.id) + " Lv " + (req.node.lv || 1) + "." };
      }
    }
    const curLv = getSkillLv(c, skillId);
    if (curLv >= sk.maxLv) return { ok: false, code: "MAX_LV", reason: "Level skill sudah maksimal." };

    // (4) SP
    const cost = sk.spCost || 1;
    if (c.sp < cost) return { ok: false, code: "SP", reason: "SP tidak mencukupi (butuh " + cost + " SP)." };

    return { ok: true, cost, nextLv: curLv + 1 };
  }

  // Satu-satunya penghitung power skill (PE-3a D3, N24). Efek utama = efek DMG/COUNTER pertama.
  // Lv 1–4: power dasar x (1 + (lv-1) x powerPerLv). Lv 5 dengan milestoneLv5.overridePower: power AKHIR,
  // bonus level TIDAK dikalikan lagi (Tebasan Pembelah Lv5 = 1.75, bukan 2.45).
  // ignoreDefPct: overrideIgnoreDefPct di Lv 5 bila ada, selain itu nilai efek utama.
  // Hasil: { power, ignoreDefPct } ({0, 0} untuk skill tanpa efek damage); null bila skill tidak dikenal.
  function getSkillPower(skillId, lv) {
    let D;
    try { D = getData(); } catch (_) { return null; }
    const sk = D.SKILLS && D.SKILLS[skillId];
    if (!sk) return null;
    const maxLv = Math.max(1, Math.floor(Number(sk.maxLv) || 1));
    const L = clamp(Math.floor(Number(lv) || 1), 1, maxLv);
    const main = (sk.effects || []).find((e) => e && (e.tag === "DMG" || e.tag === "COUNTER"));
    if (!main) return { power: 0, ignoreDefPct: 0 };
    const m = sk.milestoneLv5 || null;
    const perLv = typeof sk.powerPerLv === "number" ? sk.powerPerLv : 0.10;
    let power;
    if (L >= 5 && m && typeof m.overridePower === "number") {
      power = m.overridePower;
    } else {
      power = (typeof main.power === "number" ? main.power : 1.0) * (1 + (L - 1) * perLv);
    }
    let ignoreDefPct = Number(main.ignoreDefPct) || 0;
    if (L >= 5 && m && typeof m.overrideIgnoreDefPct === "number") ignoreDefPct = m.overrideIgnoreDefPct;
    return { power: Math.round(power * 10000) / 10000, ignoreDefPct };
  }

  /* --------------------------------------------------------------------------
   * Penjelasan skill, bantuan, dan stat (D145, D147)
   * Satu-satunya penyusun teks angka skill: dipakai layar tempur dan layar Karakter. Angka diambil dari data
   * dan penghitung yang sama dengan tempur; desc di data hanya kalimat kegunaan tanpa angka.
   * -------------------------------------------------------------------------- */
  // Angka tampilan: paling banyak 1 desimal, koma sebagai pemisah.
  function fmtNum(v) {
    return String(Math.round((Number(v) || 0) * 10) / 10).replace("-", "−").replace(".", ",");
  }
  function fmtSigned(v) { return (v > 0 ? "+" : "") + fmtNum(v); }

  function dmgTypeName(t) {
    const d = (getData().DMG_TYPES || {})[t];
    return d ? d.name : String(t || "");
  }
  function ailmentName(t) {
    const d = (getData().AILMENTS || {})[t];
    return d ? d.name : String(t || "");
  }
  function joinNames(list) {
    return list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " dan " + list[list.length - 1];
  }

  const FOE_AREA = { AOE: true, ALL_ENEMIES: true, ALL_BREAKABLE: true };
  // Sasaran efek di tengah kalimat ("DEF musuh −15%", "ATK tim +25%"); SELF tanpa kata.
  const TARGET_WORD = {
    ALLY: "rekan", LOWEST_ALLY: "rekan ber-HP terendah", ALL_ALLIES: "tim", SELF_AND_SORA: "diri dan Sora", SORA: "Sora",
    ENEMY: "musuh", SINGLE: "musuh", MULTI: "musuh", AOE: "semua musuh", ALL_ENEMIES: "semua musuh", ALL_BREAKABLE: "semua musuh"
  };
  function ofTarget(t) { return TARGET_WORD[t] ? " " + TARGET_WORD[t] : ""; }
  function forTurns(n) { return ", " + n + " giliran"; }

  // Break satu skill ke satu musuh (P0 Bab 10.12): 1, ditambah weakBonus bila kena kelemahan, dibatasi per aksi.
  function breakPerSkill(weak) {
    const R = getData().BREAK_RULES || {};
    const total = 1 + (weak ? Math.max(0, Number(R.weakBonus) || 0) : 0);
    return typeof R.maxPerAction === "number" ? Math.min(total, R.maxPerAction) : total;
  }

  // Nilai perisai skill (SHIELD) memakai DEF dasar pemakai; dipakai tempur dan teks skill.
  // baseStat = DEF pemakai, atau Max HP target bila scale MAX_HP.
  function getSkillShield(scale, power, baseStat) {
    const R = getData().SHIELD_RULES;
    return Math.max(R.min, Math.round((Number(baseStat) || 0) * (scale === "MAX_HP" ? 1 : R.defMult) * (Number(power) || 1)));
  }

  // Efek skill pada level itu: power dan tembus DEF dari getSkillPower, ditambah tahap Lv 5 bila aktif.
  // Sumber daya sejenis dijumlah (Chain +1 dan Chain +1 = Chain +2).
  function skillEffectsAt(sk, lv) {
    const list = (sk.effects || []).concat(lv >= 5 && sk.milestoneLv5 ? sk.milestoneLv5.extraEffects || [] : []).filter(Boolean).map((e) => Object.assign({}, e));
    const main = list.find((e) => e.tag === "DMG" || e.tag === "COUNTER");
    if (main) Object.assign(main, getSkillPower(sk.id, lv));
    return list.filter((e, i) => {
      if (e.tag !== "RESOURCE") return true;
      const first = list.findIndex((x) => x.tag === "RESOURCE" && x.type === e.type && x.target === e.target);
      if (first === i) return true;
      list[first].delta += e.delta;
      return false;
    });
  }

  // Pasif: [kunci nilai, teks]. %s = angka bertanda, %n = angka, %m = angka negatif (pengurangan).
  const STAT_MOD_TEXT = [
    ["atkPct", "ATK %s%"], ["defPct", "DEF %s%"], ["maxHpPct", "Max HP %s%"], ["spd", "SPD %s"], ["critPct", "CRIT %s%"],
    ["evaPct", "EVA %s%"], ["resPct", "RES %s%"], ["ins", "Insight %s"], ["ignoreDefPct", "Tembus DEF %n%"],
    ["bluntDmgPct", "Damage Tumpul %s%"], ["dotDmgReducePct", "Damage Racun dan Pendarahan %m%"]
  ];
  const AURA_TEXT = [
    ["atkPct", "ATK tim %s%"], ["defPct", "DEF tim %s%"], ["evaPct", "EVA tim %s%"], ["supportGaugeBonusPct", "Pengisian Dukungan %s%"]
  ];
  const PARRY_TEXT = [
    ["windowMs", "Waktu tangkis %s ms"], ["ripostePowerPct", "Serangan balik %s%"], ["feintSlowPct", "Gerak tipuan musuh melambat %n%"],
    ["reflectPct", "Pantulkan %n% damage tangkisan"], ["failMitigatePct", "Damage gagal tangkis %m%"], ["fpOnParry", "FP %s tiap tangkis"]
  ];
  const FIELD_TEXT = [
    ["lanternRadiusPct", "Cahaya lentera %s%"], ["pouchPotMax", "Ramuan di Pouch %s"], ["pouchMedMax", "Obat di Pouch %s"],
    ["fieldStimQuota", "Stimulan %n per laga"], ["healEffPct", "Daya pulih %s%"], ["partyMaxHpPct", "Max HP tim %s%"],
    ["reinforceDiscountPct", "Biaya tempa %m%"]
  ];
  const FIELD_GATE_TEXT = [["potCdDelta", "Jeda ramuan %s"], ["medCdDelta", "Jeda obat %s"], ["potEffPct", "Pemulihan ramuan %s%"]];

  function fillText(text, v) {
    return text.replace("%s", fmtSigned(v)).replace("%n", fmtNum(v)).replace("%m", fmtNum(-v));
  }

  // Fakta satu daftar efek. ctx = { lv, target: { weak, resist }, derived (stat pemakai), assist }.
  function effectFacts(effects, ctx) {
    const D = getData();
    const facts = [];
    const add = (text, tone, extra) => facts.push(Object.assign({ text }, tone ? { tone } : {}, extra || {}));
    const lv = ctx.lv;
    const main = effects.find((e) => e.tag === "DMG" || e.tag === "COUNTER");
    const mainType = main ? main.dmgType || null : null;
    const has = (list, t) => Array.isArray(list) && list.indexOf(t) >= 0;
    const weak = Boolean(ctx.target && mainType && has(ctx.target.weak, mainType));
    const addValues = (table, e, read, prefix) => table.forEach((row) => {
      const v = read(e, row[0], lv);
      if (v) add((prefix || "") + fillText(row[1], v));
    });
    const typeFact = (t) => {
      if (!t) return;
      const isWeak = ctx.target && has(ctx.target.weak, t);
      const isResist = ctx.target && !isWeak && has(ctx.target.resist, t);
      add(dmgTypeName(t) + (isWeak ? " lemah" : isResist ? " ditahan" : ""), isWeak ? "weak" : isResist ? "resist" : "", { dmgType: t });
    };

    // Damage, jenis, dan Break selalu di depan supaya bisa dibandingkan antar kartu.
    effects.forEach((e) => {
      if (e.tag !== "DMG" && e.tag !== "COUNTER") return;
      const pct = fmtNum((e.power || 1) * 100) + "%";
      add(e.tag === "COUNTER" ? "Balasan " + pct : (e.hits > 1 ? "Damage " + e.hits + " × " + pct : "Damage " + pct));
      typeFact(e.dmgType);
      if (e.tag === "DMG" && FOE_AREA[e.target]) add("Semua musuh");
    });
    const breaks = ctx.assist ? [] : effects.filter((e) => e.tag === "BREAK");
    if (breaks.length) {
      add("Break " + fmtNum(-breakPerSkill(weak)) + (breaks.some((e) => FOE_AREA[e.target]) ? " semua musuh" : ""), weak ? "weak" : "");
    }

    effects.forEach((e) => {
      const turns = e.turns || 2; // bawaan sama dengan tempur
      switch (e.tag) {
        case "DMG":
          if (e.ignoreDefPct) add("Tembus DEF " + fmtNum(e.ignoreDefPct) + "%");
          if (e.critBonusPct) add("Kritikal +" + fmtNum(e.critBonusPct) + "%");
          if (e.bonusVsHighHpPct) add("Damage +" + e.bonusVsHighHpPct + "% saat HP musuh penuh");
          if (e.bonusVsBossOrUniquePct) add("Damage +" + e.bonusVsBossOrUniquePct + "% ke bos dan lawan Unique");
          if (e.bonusVsExposedOrDotPct) add("Damage +" + e.bonusVsExposedOrDotPct + "% ke musuh Exposed, Racun, atau Pendarahan");
          if (e.bonusIfPartyAvgHpBelow50Pct) add("Damage +" + e.bonusIfPartyAvgHpBelow50Pct + "% saat rata-rata HP tim di bawah 50%");
          break;
        case "COUNTER":
          add("Siaga " + (e.turns || 1) + " giliran");
          break;
        case "AILMENT": {
          const cap = (D.AILMENTS[e.type] || {}).maxTurns;
          add(ailmentName(e.type) + (FOE_AREA[e.target] ? " semua musuh" : "") + " " + (e.chance || 70) + "%" + forTurns(cap ? Math.min(cap, turns) : turns));
          break;
        }
        case "BUFF":
        case "DEBUFF":
          if (e.stat === "EXPOSED") {
            add("Exposed" + (FOE_AREA[e.target] ? " semua musuh" : "") + ": kritikal +" + (e.critBonusPct || 0) + "%" + forTurns(turns));
          } else {
            add(e.stat + ofTarget(e.target || (e.tag === "BUFF" ? "SELF" : "ENEMY")) + " " + fmtSigned(e.pct) + "%" + forTurns(turns));
          }
          break;
        case "SHIELD":
          if (e.scale === "MAX_HP") add("Perisai" + ofTarget(e.target) + " " + fmtNum(e.power * 100) + "% Max HP" + forTurns(turns));
          else if (ctx.derived) add("Perisai" + ofTarget(e.target) + " " + getSkillShield(e.scale, e.power, ctx.derived.def) + forTurns(turns));
          else add("Perisai" + ofTarget(e.target) + " " + fmtNum(e.power * D.SHIELD_RULES.defMult * 100) + "% DEF" + forTurns(turns));
          break;
        case "HEAL": {
          const eff = 1 + Math.max(0, (ctx.derived && ctx.derived.healEffBonusPct) || 0) / 100;
          if (e.pctMaxHp) add("Pulih " + fmtNum(e.pctMaxHp * eff) + "% HP" + ofTarget(e.target || "ALLY"));
          const mode = String((currentState && currentState.meta && currentState.meta.mode) || "STANDARD").toUpperCase();
          if (mode === "IRONMAN" || mode === "AETERNA") {
            if (e.ironmanDeathSavePct) add("Sekali bertahan di " + e.ironmanDeathSavePct + "% HP");
          } else if (e.reviveStandardPct) add("Sekali bangkit dengan " + e.reviveStandardPct + "% HP");
          break;
        }
        case "AV_SHIFT": {
          const who = ofTarget(e.target);
          add("Giliran" + who + (e.pct < 0 ? " maju " : " mundur ") + fmtNum(Math.min(50, Math.abs(e.pct))) + "%");
          break;
        }
        case "CLEANSE":
          if (Array.isArray(e.types) && e.types.length) add("Hapus " + joinNames(e.types.map(ailmentName)) + ofTarget(e.target));
          else add("Hapus " + ((e.count || 1) >= 99 ? "semua" : e.count || 1) + " efek buruk" + ofTarget(e.target || "ALLY"));
          break;
        case "DISPEL":
          add("Hapus " + ((e.count || 1) >= 99 ? "semua" : e.count || 1) + " buff" + ofTarget(e.target || "ENEMY"));
          break;
        case "RESOURCE":
          if (e.type === "FP") add("FP" + ofTarget(e.target) + " " + fmtSigned(e.delta));
          else if (e.type === "CHAIN") add("Chain " + fmtSigned(e.delta));
          else if (e.type === "SUPPORT_GAUGE") add("Dukungan " + fmtSigned(e.delta));
          break;
        case "GUARD_COVER":
          if (e.mode === "TAUNT") add("Pancing musuh" + forTurns(turns));
          else if (e.mode === "FORMATION_GUARD") add("Damage area ke tim −" + (e.mitigatePct || 40) + "%" + forTurns(e.turns || 1));
          else if (e.mode === "COVER_LOW_HP") {
            add("Lindungi rekan ber-HP di bawah " + e.hpThresholdPct + "%");
            add("Damage lindungan " + fmtNum(-passiveLvValue(e, "mitigatePct", lv)) + "%");
          }
          break;
        case "PARRY_MOD": {
          const active = e.turns ? forTurns(e.turns) : "";
          const who = e.target === "ALL_ALLIES" ? "Tim: " : "";
          PARRY_TEXT.forEach((row) => {
            const v = passiveLvValue(e, row[0], lv);
            if (v) add(who + fillText(row[1], v) + active);
          });
          if (e.autoFullParryCharges) add(e.autoFullParryCharges + " tangkisan penuh otomatis");
          break;
        }
        case "STANCE_STYLE": {
          const tier = Array.isArray(e.tierByLv) ? e.tierByLv[clamp(lv, 1, e.tierByLv.length) - 1] : e.tier;
          const st = D.STANCES[e.stance];
          add((st ? st.name : "Kuda-kuda dasar") + " tingkat " + tier);
          break;
        }
        case "FIELD_MOD":
          addValues(FIELD_TEXT, e, passiveLvValue);
          addValues(FIELD_GATE_TEXT, e, passiveLvGateValue);
          break;
        case "PASSIVE_HOOK": {
          const low = /^ON_LOW_HP_(\d+)$/.exec(String(e.trigger || ""));
          if (e.trigger === "STAT_MOD") addValues(STAT_MOD_TEXT, e, passiveLvValue);
          else if (e.trigger === "PARTY_AURA") addValues(AURA_TEXT, e, passiveLvValue);
          else if (low) addValues(STAT_MOD_TEXT, e, passiveLvValue, "HP di bawah " + low[1] + "%: ");
          else if (e.trigger === "ON_BROKEN_TARGET") add("Damage +" + e.dmgBonusPct + "% ke musuh Broken");
          else if (e.trigger === "ON_CRIT") add("Tiap kritikal: giliran maju " + fmtNum(-passiveLvValue(e, "avShiftSelfPct", lv)) + "%");
          else if (e.trigger === "ON_SORA_FULL_PARRY") {
            add("Sora tangkis penuh: susulan " + fmtNum(passiveLvValue(e, "followUpPower", lv) * 100) + "%");
            typeFact(e.dmgType);
          } else if (e.trigger === "ON_FULL_PARRY") {
            const atk = passiveLvValue(e, "atkPct", lv);
            if (atk) add("Tangkis penuh: ATK +" + fmtNum(atk) + "%" + forTurns(e.atkTurns || 1));
            if (e.guaranteedNextCritAtLv3 && lv >= 3) add("Tangkis penuh: 1 serangan berikutnya pasti kritikal");
            if (e.avShiftSelfPct) add("Tangkis penuh: giliran maju " + fmtNum(-e.avShiftSelfPct) + "%");
          }
          break;
        }
      }
    });
    return facts;
  }

  // Penjelasan satu skill pada satu level. opts.charId: pemakainya (perisai jadi angka, daya pulih, biaya FP);
  // opts.target = { weak, resist } musuh terpilih. Hanya membaca.
  // Hasil: { id, name, kind, lv, maxLv, fp, cd, once, stim, facts: [{ text, tone?, dmgType? }], desc, lv5?, next? }.
  //  - fp / cd: null bila skill tidak memakainya (pasif) atau sekali per laga (once).
  //  - tone: "weak" / "resist" mengikuti opts.target.
  //  - lv5: fakta yang baru muncul di Lv 5, selama tahap itu belum aktif.
  //  - next: { lv, facts } level berikutnya; tidak ada bila level sudah maksimal.
  function getSkillInfo(skillId, lv, opts) {
    const D = getData();
    const sk = D.SKILLS && D.SKILLS[skillId];
    if (!sk) return null;
    const o = opts || {};
    const maxLv = Math.max(1, Math.floor(Number(sk.maxLv) || 1));
    const L = clamp(Math.floor(Number(lv) || 1), 1, maxLv);
    const c = o.charId && currentState && currentState.roster ? currentState.roster[o.charId] : null;
    const derived = c ? computeDerivedStats(o.charId, null) : null;
    const factsAt = (n) => effectFacts(skillEffectsAt(sk, n), { lv: n, target: o.target || null, derived });
    const facts = factsAt(L);
    let fp = typeof sk.fpCost === "number" ? sk.fpCost : null;
    // Tempest II: Double Connect lebih murah (sama dengan tempur).
    if (skillId === "sora_dw_connect" && c && getSkillLv(c, "sora_dw_tempest") >= 2) fp = D.STANCES.TEMPEST.tiers["2"].doubleConnectFp;
    const info = {
      id: skillId, name: sk.name, kind: sk.kind, lv: L, maxLv,
      fp,
      cd: typeof sk.cd === "number" && !sk.oncePerBattle ? sk.cd : null,
      once: Boolean(sk.oncePerBattle),
      stim: Math.max(0, Math.round(Number(sk.stimCost) || 0)),
      facts,
      desc: sk.desc || ""
    };
    const seen = facts.map((f) => f.text);
    if (L < 5 && maxLv >= 5 && sk.milestoneLv5) info.lv5 = factsAt(5).filter((f) => seen.indexOf(f.text) < 0);
    if (L < maxLv) info.next = { lv: L + 1, facts: factsAt(L + 1) };
    return info;
  }

  // Penjelasan satu Bantuan (RAID_ASSISTS), bentuk sama dengan getSkillInfo. cost = isi meteran Dukungan.
  function getAssistInfo(assistId, opts) {
    const def = (getData().RAID_ASSISTS || {})[assistId];
    if (!def) return null;
    const owners = Array.isArray(def.owners) ? def.owners : [];
    return {
      id: assistId,
      name: def.name || (def.uniqueSkill || def.id) + (owners.length ? " (" + owners.join("/") + ")" : ""),
      cost: Number(def.supportGaugeCost) || 0,
      facts: effectFacts(def.effects || [], { lv: 1, target: (opts && opts.target) || null, derived: null, assist: true }),
      desc: owners.length ? "Bantuan " + joinNames(owners) + " dari " + String(def.guild || "").replace(/ \/ /g, " dan ") + "." : "Serangan bersama seluruh regu."
    };
  }

  const STAT_LABEL = { might: "Might", agi: "Agility", end: "Endurance", ins: "Insight", res: "Resolve" };
  // Stat turunan yang dipengaruhi tiap stat: [kunci getDerivedStats, label, satuan].
  const STAT_DERIVED = {
    might: [["atk", "ATK", ""]],
    agi: [["spd", "SPD", ""], ["crit", "CRIT", "%"], ["eva", "EVA", "%"], ["atk", "ATK", ""]],
    end: [["maxHp", "Max HP", ""], ["def", "DEF", ""]],
    ins: [["crit", "CRIT", "%"]],
    res: [["res", "RES", "%"], ["maxFp", "Max FP", ""]]
  };

  // Penjelasan satu stat tokoh (D145), dari STAT_RULES dan perhitungan stat yang dipakai tempur.
  // add: poin yang sedang direncanakan di layar Karakter (belum dipakai). Hanya membaca.
  // now = hasil stat sekarang, next = tambahan satu poin berikutnya dan bonus kelipatan berikutnya.
  function getStatInfo(charId, stat, add) {
    const st = ensureState();
    const c = st && st.roster[charId];
    if (!c || !STAT_LABEL[stat]) return null;
    // Insight Sora tidak memberi angka tempur; angkanya sengaja tidak ditampilkan (D145).
    if (charId === "sora" && stat === "ins") {
      return { now: ["Memperluas cahaya lentera. Membuka sesuatu yang tersembunyi."], next: [] };
    }
    const R = getData().STAT_RULES;
    const at = (extra) => {
      const copy = deepClone(c);
      copy.stats[stat] = (Number(copy.stats[stat]) || 0) + extra;
      return { value: copy.stats[stat], d: computeDerivedStats(charId, copy) };
    };
    const plan = Math.max(0, Math.floor(Number(add) || 0));
    const cur = at(plan);
    const one = at(plan + 1);
    const b = cur.d.statBonus, b1 = one.d.statBonus;

    const now = STAT_DERIVED[stat].map((s) => s[1] + " " + fmtNum(cur.d[s[0]]) + s[2]);
    const step = STAT_DERIVED[stat].map((s) => [s[1], one.d[s[0]] - cur.d[s[0]], s[2]]);
    const next = [];
    if (stat === "end") {
      const cond = " selama HP minimal " + R.endurance.minHpPct + "%";
      if (b.hpDmgPct) now.push("Damage +" + fmtNum(b.hpDmgPct) + "%" + cond);
      step.push(["Damage", b1.hpDmgPct - b.hpDmgPct, "%" + cond]);
    } else if (stat === "res") {
      if (b.ripostePct) now.push("Serangan balik +" + fmtNum(b.ripostePct) + "%");
      if (b.basicFp) now.push("Serangan dasar +" + b.basicFp + " FP");
      step.push(["Serangan balik", b1.ripostePct - b.ripostePct, "%"]);
    } else if (stat === "ins") {
      now.push("Damage kritikal +" + fmtNum(b.critDmgPct) + "%");
      step.push(["Damage kritikal", b1.critDmgPct - b.critDmgPct, "%"]);
    }
    const gains = step.filter((s) => Math.round(s[1] * 10) > 0).map((s) => s[0] + " +" + fmtNum(s[1]) + s[2]);
    if (gains.length) next.push("+1 poin: " + gains.join(", "));

    // Bonus berjenjang berikutnya: Max FP tiap maxFpEveryPoints poin, dan kelipatan milestoneStep.
    const away = (pts, every) => every - (Math.floor(pts) % every);
    if (stat === "res") {
      const f = away(b.resPoints, R.resolve.maxFpEveryPoints);
      if (f > 1) next.push(f + " poin lagi: Max FP +" + R.resolve.maxFpPerStep);
      next.push(STAT_LABEL.res + " " + (cur.value + away(cur.value, R.milestoneStep)) + ": serangan dasar +" + R.resolve.basicFpPerMilestone + " FP");
    } else if (stat === "ins") {
      const m = away(cur.d.ins, R.milestoneStep);
      next.push(STAT_LABEL.ins + " " + (cur.d.ins + m) + ": CRIT +" + R.insight.critPerMilestone + "%");
    }
    return { now, next };
  }

  function learnOrUpgradeSkill(charId, skillId) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const check = canLearnSkill(charId, skillId);
    if (!check.ok) {
      playSfx("fail");
      return { ok: false, message: check.reason };
    }

    const c = st.roster[charId];
    c.sp -= check.cost;
    c.skills[skillId] = check.nextLv;
    syncCharacterVitals(charId, false);
    playSfx("ui_click");
    save();
    refreshHUD();
    return { ok: true, skillId, level: check.nextLv, remainingSp: c.sp };
  }

  function getRespecCost() {
    const st = ensureState();
    const freeCount = Math.max(0, Math.floor(Number(st.flags.FREE_RESPEC_COUNT) || 0));
    if (freeCount > 0) return { coins: 0, usesFreeToken: true, freeCount };
    return { coins: 50 * st.world.zone, usesFreeToken: false, freeCount: 0 };
  }

  function respecCharacter(charId) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const c = st.roster[charId];
    const tpl = D.ROSTER_TEMPLATES[charId];

    if (!c || !tpl || !c.recruited) return { ok: false, message: "Karakter belum direkrut." };
    if (c.alive === false) return { ok: false, message: c.name + " tidak hidup." };
    if (!SAFE_LOCATION_TYPES.includes(st.world.locationType)) {
      return { ok: false, message: "Respec hanya tersedia di kota atau desa." };
    }

    const costInfo = getRespecCost();
    if (!costInfo.usesFreeToken && st.world.coins < costInfo.coins) {
      playSfx("fail");
      return { ok: false, message: "Koin tidak cukup (butuh " + costInfo.coins + " Koin)." };
    }

    // Hitung Stat Point yang terpakai di atas nilai dasar template
    let spentStats = 0;
    validStats.forEach((k) => {
      spentStats += Math.max(0, (c.stats[k] || 0) - (tpl.stats[k] || 0));
      c.stats[k] = tpl.stats[k];
    });
    c.statPoints += spentStats;

    // Hitung SP yang terpakai di luar skill awal (Lv 1)
    let spentSp = 0;
    Object.keys(c.skills).forEach((sid) => {
      const sk = D.SKILLS[sid];
      const lv = getSkillLv(c, sid);
      const startLv = (tpl.startSkills && tpl.startSkills[sid]) || 0;
      const diffLv = Math.max(0, lv - startLv);
      if (diffLv > 0) {
        spentSp += diffLv * ((sk && sk.spCost) || 1);
      }
    });
    c.skills = deepClone(tpl.startSkills);
    c.sp += spentSp;

    if (costInfo.usesFreeToken) {
      st.flags.FREE_RESPEC_COUNT = Math.max(0, (Number(st.flags.FREE_RESPEC_COUNT) || 1) - 1);
    } else {
      st.world.coins -= costInfo.coins;
    }

    syncCharacterVitals(charId, false);
    playSfx("heal");
    save();
    refreshHUD();
    notifyUI("Respec " + c.name + " berhasil!", "success");
    return { ok: true, statPoints: c.statPoints, sp: c.sp, paidCoins: costInfo.coins };
  }

  /* --------------------------------------------------------------------------
   * Tas, Pouch & Zona Aman (P0 v3.6 Bab 11, PE-3a A). Gudang dihapus (D34).
   * -------------------------------------------------------------------------- */
  const SAFE_LOCATION_TYPES = ["TOWN", "VILLAGE"];

  function getPouchStatus() {
    const st = ensureState();
    if (!st) return { potUsed: 0, potMax: 0, medUsed: 0, medMax: 0, reviveUsed: 0, reviveMax: 0 };
    const d = getDerivedStats("sora");
    const p = st.inventory.pouch;
    const potUsed = (p.potion || 0) + (p.high_potion || 0);
    const medUsed = (p.antidote || 0) + (p.bandage || 0) + (p.smoke_bomb || 0);
    return {
      potUsed,
      potMax: d.pouchPotMax,
      medUsed,
      medMax: d.pouchMedMax,
      reviveUsed: p.revive_item || 0,
      reviveMax: d.pouchReviveMax
    };
  }

  function pouchSpaceFor(status, item) {
    if (item.pouchGroup === "potion") return Math.max(0, status.potMax - status.potUsed);
    if (item.pouchGroup === "revive") return Math.max(0, status.reviveMax - status.reviveUsed);
    return Math.max(0, status.medMax - status.medUsed);
  }

  // Sementara, hilang di PE-9: Roaming lama memanggil autoRefillPouch() tanpa konteks dari Desa Singgah
  // (petak aman di peta FLOOR) dan Safe Alcove. Panggilan saat peta Roaming sedang berjalan (tidak dijeda
  // menu/adegan/tempur) dianggap berasal dari salah satunya. Hanya membaca Roaming.getState().
  function isLegacyRoamingSafeCall() {
    try {
      const R = global.Roaming;
      if (!R || typeof R.getState !== "function") return false;
      const rs = R.getState();
      return Boolean(rs && rs.active && !rs.paused);
    } catch (_) {
      return false;
    }
  }

  // Zona aman (Bab 11): locationType TOWN/VILLAGE, atau Safe Spot yang checkpoint-nya aktif di peta tempat
  // pemain berada (checkpoint.mapId === position.mapId). Ditambah jalur sementara Roaming lama (lihat atas).
  function isSafeZone() {
    const st = ensureState();
    if (!st) return false;
    const w = st.world;
    if (SAFE_LOCATION_TYPES.includes(w.locationType)) return true;
    if (w.checkpoint && w.position && w.checkpoint.mapId && w.checkpoint.mapId === w.position.mapId) return true;
    return isLegacyRoamingSafeCall();
  }

  function rejectOutsideSafeZone(what) {
    return { ok: false, notSafeZone: true, message: what + " hanya bisa di zona aman (kota, desa, atau Safe Spot)." };
  }

  // Isi tas (hanya membaca): konsumabel per jenis dengan batasnya, slot gear (gearBag + unappraised; gear
  // yang sedang dipakai tidak dihitung) dengan batasnya, dan kantong material (tanpa batas).
  function getBagStatus() {
    const st = ensureState();
    if (!st) return null;
    const D = getData();
    const limits = getBagLimits();
    const bag = st.inventory.bag || {};
    const consumables = {};
    let anyOver = false;
    const ids = Object.keys(D.CONSUMABLES).concat(Object.keys(bag).filter((k) => !D.CONSUMABLES[k]));
    ids.forEach((id) => {
      const qty = Math.max(0, Math.floor(Number(bag[id]) || 0));
      const over = qty > limits.perConsumable;
      if (over) anyOver = true;
      consumables[id] = {
        id,
        name: itemLabel(id),
        qty,
        limit: limits.perConsumable,
        full: qty >= limits.perConsumable,
        over
      };
    });
    const gearUsed = getGearSlotsUsed(st);
    const gearOver = gearUsed > limits.gearSlots;
    return {
      consumables,
      gear: {
        used: gearUsed,
        limit: limits.gearSlots,
        gearBag: (st.inventory.gearBag || []).length,
        unappraised: (st.inventory.unappraised || []).length,
        full: gearUsed >= limits.gearSlots,
        over: gearOver
      },
      materials: Object.assign({}, st.inventory.materials || {}),
      overLimit: anyOver || gearOver
    };
  }

  // Tas -> pouch sampai batas pouch (pouchPotMax / pouchMedMax / pouchReviveMax). Tidak gratis: tas kosong = pouch tetap
  // kurang. Hanya di zona aman. Dipanggil otomatis saat masuk zona aman (setLocation TOWN/VILLAGE),
  // sesudah membeli konsumabel, saat istirahat di penginapan, dan saat menyentuh Safe Spot.
  function autoRefillPouch() {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (!isSafeZone()) return rejectOutsideSafeZone("Isi ulang pouch");
    return refillPouchFromBag(st);
  }

  // Inti isi ulang (tanpa cek zona aman). Hanya dipanggil autoRefillPouch, touchSafeSpot, dan pos istirahat (CAMP).
  function refillPouchFromBag(st) {
    const p = st.inventory.pouch;
    const s = st.inventory.bag;
    const status = getPouchStatus();

    const refilled = { potion: 0, high_potion: 0, antidote: 0, bandage: 0, smoke_bomb: 0, revive_item: 0 };
    let totalMoved = 0;

    // 1. Isi grup Potion (prioritaskan High Potion lalu Potion)
    let potSpace = Math.max(0, status.potMax - status.potUsed);
    ["high_potion", "potion"].forEach((key) => {
      if (potSpace <= 0) return;
      const avail = Math.max(0, Math.floor(Number(s[key]) || 0));
      const take = Math.min(avail, potSpace);
      if (take > 0) {
        s[key] = avail - take;
        p[key] = (p[key] || 0) + take;
        refilled[key] += take;
        potSpace -= take;
        totalMoved += take;
      }
    });

    // 2. Isi grup Med (round-robin agar bandage, antidote, smoke_bomb terisi seimbang)
    let medSpace = Math.max(0, status.medMax - status.medUsed);
    const medKeys = ["bandage", "antidote", "smoke_bomb"];
    let movedInPass = true;
    while (medSpace > 0 && movedInPass) {
      movedInPass = false;
      for (let i = 0; i < medKeys.length && medSpace > 0; i++) {
        const key = medKeys[i];
        const avail = Math.max(0, Math.floor(Number(s[key]) || 0));
        if (avail > 0) {
          s[key] = avail - 1;
          p[key] = (p[key] || 0) + 1;
          refilled[key] += 1;
          medSpace -= 1;
          totalMoved += 1;
          movedInPass = true;
        }
      }
    }

    // 3. Isi grup Kebangkitan
    let reviveSpace = Math.max(0, status.reviveMax - status.reviveUsed);
    const reviveTake = Math.min(Math.max(0, Math.floor(Number(s.revive_item) || 0)), reviveSpace);
    if (reviveTake > 0) {
      s.revive_item -= reviveTake;
      p.revive_item = (p.revive_item || 0) + reviveTake;
      refilled.revive_item += reviveTake;
      reviveSpace -= reviveTake;
      totalMoved += reviveTake;
    }

    if (totalMoved > 0) {
      playSfx("ui_click");
      notifyUI("Pouch diisi ulang (+" + totalMoved + " item dari Tas).", "success");
    }
    save();
    refreshHUD();
    const short = potSpace > 0 || medSpace > 0 || reviveSpace > 0;
    return {
      ok: true,
      refilled,
      totalMoved,
      short,
      message: totalMoved > 0
        ? "Pouch diisi ulang (+" + totalMoved + " dari Tas)."
        : (short ? "Tas kosong: pouch belum penuh." : "Pouch sudah penuh.")
    };
  }

  // Pindah konsumabel antara tas dan pouch. direction: "TO_POUCH" | "TO_BAG". Hanya di zona aman.
  // Semua-atau-tidak-sama-sekali: ditolak bila jumlah tidak cukup atau tidak muat (batas pouch / batas tas).
  function transferConsumable(itemId, qty, direction) {
    const check = canTransferConsumable(itemId, qty, direction);
    if (!check.ok) return check;
    const inv = ensureState().inventory;
    const from = check.direction === "TO_BAG" ? inv.pouch : inv.bag;
    const to = check.direction === "TO_BAG" ? inv.bag : inv.pouch;
    from[itemId] = Math.floor(Number(from[itemId])) - check.count;
    to[itemId] = Math.max(0, Math.floor(Number(to[itemId]) || 0)) + check.count;
    save();
    refreshHUD();
    return { ok: true, moved: check.count, direction: check.direction };
  }

  // Syarat transferConsumable: { ok, count, direction } atau penolakannya. Hanya membaca.
  function canTransferConsumable(itemId, qty, direction) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const item = D.CONSUMABLES[itemId];
    const count = Math.max(1, Math.floor(Number(qty) || 1));
    const dir = String(direction || "").toUpperCase();
    if (!item) return { ok: false, message: "Item tidak valid." };
    if (dir !== "TO_POUCH" && dir !== "TO_BAG") return { ok: false, message: "Arah pemindahan tidak dikenal." };
    if (!isSafeZone()) return rejectOutsideSafeZone("Memindah barang tas/pouch");

    const p = st.inventory.pouch;
    const s = st.inventory.bag;

    if (dir === "TO_BAG") {
      const have = Math.max(0, Math.floor(Number(p[itemId]) || 0));
      if (have < count) return { ok: false, message: "Di pouch hanya ada " + have + " " + item.name + "." };
      const limits = getBagLimits();
      const inBag = Math.max(0, Math.floor(Number(s[itemId]) || 0));
      if (inBag + count > limits.perConsumable) {
        return { ok: false, message: "Tas penuh: " + item.name + " " + inBag + "/" + limits.perConsumable + "." };
      }
      return { ok: true, count, direction: dir };
    }

    // TO_POUCH
    const have = Math.max(0, Math.floor(Number(s[itemId]) || 0));
    if (have < count) return { ok: false, message: "Di tas hanya ada " + have + " " + item.name + "." };
    const space = pouchSpaceFor(getPouchStatus(), item);
    if (count > space) {
      return { ok: false, message: "Pouch tidak muat (sisa ruang " + space + ")." };
    }
    return { ok: true, count, direction: dir };
  }

  // Langkah pelajaran terpandu (AeternaData.TUTORIALS steps[].until) masih mungkin dikerjakan sekarang? Langkah yang
  // hanya membuka panel atau tab selalu mungkin. Hanya membaca.
  function canDoLessonStep(until) {
    const st = ensureState();
    if (!st) return false;
    if (until === "STAT_SPENT") return getPartyCandidates().some((cid) => st.roster[cid].statPoints > 0);
    if (until === "SKILL_LEARNED") return getPartyCandidates().some(hasLearnableSkill);
    if (until === "ITEM_PICKED" || until === "ITEM_MOVED") {
      const items = getData().CONSUMABLES;
      return Object.keys(items).some((id) => items[id].pouchGroup === "potion" &&
        (canTransferConsumable(id, 1, "TO_POUCH").ok || canTransferConsumable(id, 1, "TO_BAG").ok));
    }
    if (until === "GEAR_PICKED" || until === "GEAR_WORN") return getWearableGear().length > 0;
    return true;
  }

  function hasLearnableSkill(charId) {
    const S = getData().SKILLS;
    return Object.keys(S).some((sid) => S[sid].owner === charId && canLearnSkill(charId, sid).ok);
  }

  // Menyentuh Safe Spot: checkpoint peta ini aktif (mapId, spawn), lalu pouch diisi ulang dari tas.
  // Belum ada pemanggil (Safe Spot di Roaming datang di PE-9). mapId bawaan = posisi pemain saat ini.
  function touchSafeSpot(mapId, spawn) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const id = mapId || (st.world.position && st.world.position.mapId);
    const cp = normalizeCheckpoint({ mapId: id, spawn: spawn });
    if (!cp) return { ok: false, message: "Safe Spot tidak sah." };
    st.world.checkpoint = cp;
    const refill = refillPouchFromBag(st); // ikut menyimpan
    return { ok: true, checkpoint: Object.assign({}, cp), refill };
  }

  // PE-6b (Roaming, Safe Spot Labirin): tulis checkpoint saja { mapId, spawn }. Pouch diisi lewat
  // autoRefillPouch dan posisi lewat setPlayerPosition (urutan diatur pemanggil). Lalu simpan.
  function setCheckpoint(mapId, spawn) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const cp = normalizeCheckpoint({ mapId: mapId, spawn: spawn });
    if (!cp) return { ok: false, message: "Checkpoint tidak sah." };
    st.world.checkpoint = cp;
    save();
    return { ok: true, checkpoint: Object.assign({}, cp) };
  }

  // PE-6b: keluar dari labirin (portal, tangga, kalah) atau peta uji: checkpoint dihapus, lalu simpan.
  function clearCheckpoint() {
    const st = ensureState();
    if (!st) return noActiveRun();
    st.world.checkpoint = null;
    save();
    return { ok: true };
  }

  // PE-6b: peta uji test_* tidak meninggalkan catatan objek terpakai di save. Hanya menerima ID test_*.
  function forgetTestMapObjects(mapId) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const id = String(mapId || "");
    if (!/^test_[a-z0-9_]+$/.test(id)) return { ok: false, message: "Hanya peta uji test_*." };
    let removed = 0;
    ["usedObjects", "revealedObjects"].forEach((field) => {
      const list = Array.isArray(st.world[field]) ? st.world[field] : [];
      const kept = list.filter((k) => String(k).indexOf(id + ":") !== 0);
      removed += list.length - kept.length;
      st.world[field] = kept;
    });
    if (removed > 0) save();
    return { ok: true, removed };
  }

  /* --------------------------------------------------------------------------
   * Equipment, Stance & Left-Hand Style Management
   * -------------------------------------------------------------------------- */
  // Satu-satunya aturan siapa boleh memakai apa (Bab 3.2 & 6.6). gear: objek atau ID. Hanya membaca.
  function canEquip(charId, gear) {
    const D = getData();
    const st = ensureState();
    const tpl = D.ROSTER_TEMPLATES[charId];
    if (!tpl) return { ok: false, message: "Karakter tidak dikenal." };
    const g = resolveEquipObject(gear);
    if (!g) return { ok: false, message: "Gear tidak ditemukan." };

    if (g.slot === "weapon" && g.subtype !== tpl.weaponType) {
      return { ok: false, message: tpl.name + " hanya memakai " + weaponTypeName(tpl.weaponType) + "." };
    }
    if (g.slot === "offhand") {
      if (g.subtype === "off_sword") {
        if (charId !== "sora" || !st || !st.flags.DUAL_WIELDER) {
          return { ok: false, message: "Hanya Sora dengan Dual Wielder yang dapat memakai bilah kedua." };
        }
      } else if (!tpl.canShield) {
        return { ok: false, message: tpl.name + " tidak menggunakan perisai." };
      }
    }
    return { ok: true, message: "" };
  }

  function weaponTypeName(subtype) {
    const sub = getData().GEAR_SUBTYPES[subtype];
    return sub ? sub.name.toLowerCase() : String(subtype);
  }

  // Jenis senjata tokoh yang sudah direkrut, tanpa kembar, Sora lebih dulu (Bab 3.2). Dipakai Pasar, Tempa, dan penilaian.
  function getUsableWeaponTypes() {
    const T = getData().ROSTER_TEMPLATES;
    const st = ensureState();
    const types = [T.sora.weaponType];
    Object.keys(T).forEach((cid) => {
      const c = st && st.roster[cid];
      if (c && c.recruited && !types.includes(T[cid].weaponType)) types.push(T[cid].weaponType);
    });
    return types;
  }

  // Penolakan Pasar/Tempa untuk senjata yang jenisnya belum dipakai siapa pun, atau null bila boleh.
  // Slot dan jenis kosong mengikuti createGearItem (weapon, sword).
  function checkWeaponType(slot, subtype) {
    if ((slot || "weapon") !== "weapon" || getUsableWeaponTypes().includes(subtype || "sword")) return null;
    return { ok: false, message: "Belum ada anggota yang memakai " + weaponTypeName(subtype) + "." };
  }

  function rejectWeaponType(slot, subtype) {
    const bad = checkWeaponType(slot, subtype);
    if (bad) playSfx("fail");
    return bad;
  }

  // uid gear di tas yang bisa dipasang ke sedikitnya satu tokoh yang ikut. Hanya membaca.
  function getWearableGear() {
    const st = ensureState();
    if (!st) return [];
    const who = getPartyCandidates();
    return st.inventory.gearBag.filter((g) => who.some((cid) => canEquip(cid, g).ok)).map((g) => g.uid);
  }

  function equipGear(charId, gearUid) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const c = st.roster[charId];
    if (!c || !c.recruited || c.alive === false) return { ok: false, message: "Karakter tidak tersedia." };

    const bagIdx = st.inventory.gearBag.findIndex((g) => g.uid === gearUid);
    if (bagIdx === -1) return { ok: false, message: "Gear tidak ditemukan di tas." };
    const gear = st.inventory.gearBag[bagIdx];

    const allowed = canEquip(charId, gear);
    if (!allowed.ok) return allowed;

    // Kembalikan gear lama ke gearBag (jika bukan null)
    const oldEquip = resolveEquipObject(c.equip[gear.slot]);
    if (oldEquip) {
      st.inventory.gearBag.push(toBagGear(oldEquip));
    }

    st.inventory.gearBag.splice(bagIdx, 1);
    c.equip[gear.slot] = gear;

    // Sinkronkan leftHand Sora otomatis
    if (charId === "sora" && gear.slot === "offhand") {
      c.leftHand = leftHandForOffhand(gear);
    }

    syncCharacterVitals(charId, false);
    playSfx("ui_click");
    save();
    refreshHUD();
    return { ok: true, equipped: gear };
  }

  // Pratinjau memasang gear dari tas (RU-1). Hanya membaca: ok/message dari canEquip, before/after dari rumus
  // getDerivedStats dengan salinan tokoh yang sudah memakai gear itu. after = null bila tidak boleh dipakai.
  function previewEquip(charId, gearUid) {
    const st = ensureState();
    if (!st) return Object.assign(noActiveRun(), { before: null, after: null });
    const c = st.roster[charId];
    if (!c) return { ok: false, message: "Karakter tidak dikenal.", before: null, after: null };
    const before = getDerivedStats(charId);
    const gear = st.inventory.gearBag.find((g) => g.uid === gearUid);
    if (!gear) return { ok: false, message: "Gear tidak ditemukan di tas.", before, after: null };
    const allowed = canEquip(charId, gear);
    if (!allowed.ok) return { ok: false, message: allowed.message, before, after: null };

    const worn = Object.assign({}, c, { equip: Object.assign({}, c.equip, { [gear.slot]: gear }) });
    if (charId === "sora" && gear.slot === "offhand") worn.leftHand = leftHandForOffhand(gear);
    return { ok: true, message: allowed.message, before, after: computeDerivedStats(charId, worn) };
  }

  function leftHandForOffhand(gear) {
    return gear.subtype === "off_sword" ? "DUAL" : "SHIELD";
  }

  const LEFT_HAND_NAMES = { FREE_HAND: "Tangan Kosong", SHIELD: "Gaya Perisai", DUAL: "Dua Bilah" };

  // Gaya tangan kiri dan kuda-kuda Sora yang sedang berlaku (RU-1). Hanya membaca.
  // leftHand.bonus: jumlah pasif ber-activeWhenLeftHand yang aktif sekarang (aturan forEachOwnPassiveEffect).
  // stances: desc tingkat yang berlaku; tingkat yang tidak ada memakai tingkat tertinggi di bawahnya (sama dengan
  // Tempur getStanceTierDef). Kuda-kuda dua bilah tidak ikut sebelum DUAL_WIELDER terbuka.
  function getSoraStyleInfo() {
    const st = ensureState();
    if (!st) return null;
    const D = getData();
    const sora = st.roster.sora;
    const style = sora.leftHand || "FREE_HAND";

    const sum = {};
    const add = (key, v) => { if (v) sum[key] = (sum[key] || 0) + v; };
    forEachOwnPassiveEffect(D, "sora", sora, (e, lv, def) => {
      if (!def.activeWhenLeftHand) return;
      const statMod = e.tag === "PASSIVE_HOOK" && e.trigger === "STAT_MOD";
      if (!statMod && e.tag !== "PARRY_MOD") return;
      STYLE_BONUS_TEXT.forEach((b) => { if (b.stat === statMod) add(b.key, passiveLvValue(e, b.key, lv)); });
    });
    const parts = STYLE_BONUS_TEXT.filter((b) => sum[b.key]).map((b) => b.text.replace("%n", sum[b.key]));

    const tier = getDerivedStats("sora").stanceTier;
    const stances = {};
    Object.keys(D.STANCES).forEach((id) => {
      if (D.STANCES[id].reqDualWield && !st.flags.DUAL_WIELDER) return;
      const tiers = D.STANCES[id].tiers || {};
      for (let n = tier; n >= 1; n--) {
        if (tiers[String(n)]) { stances[id] = tiers[String(n)].desc; break; }
      }
    });
    return {
      leftHand: { name: LEFT_HAND_NAMES[style] || style, bonus: parts.length ? parts.join(" · ") : "Belum ada bonus." },
      stances
    };
  }

  // Kunci efek pasif gaya tangan kiri dan tulisannya. stat: true = STAT_MOD, false = PARRY_MOD.
  const STYLE_BONUS_TEXT = [
    { key: "atkPct", stat: true, text: "ATK +%n%" },
    { key: "defPct", stat: true, text: "DEF +%n%" },
    { key: "maxHpPct", stat: true, text: "Max HP +%n%" },
    { key: "spd", stat: true, text: "SPD +%n" },
    { key: "critPct", stat: true, text: "CRIT +%n%" },
    { key: "evaPct", stat: true, text: "EVA +%n%" },
    { key: "resPct", stat: true, text: "RES +%n%" },
    { key: "windowMs", stat: false, text: "Waktu tangkis +%n ms" },
    { key: "ripostePowerPct", stat: false, text: "Riposte +%n%" },
    { key: "failMitigatePct", stat: false, text: "Damage gagal tangkis -%n%" }
  ];

  function unequipGear(charId, slot) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const c = st.roster[charId];
    if (!c || !c.equip || !c.equip[slot]) return { ok: false, message: "Slot kosong." };
    // Gear yang dilepas masuk tas: ditolak bila slot gear tas sudah penuh (PE-3b F1).
    if (isGearSlotsFull(st)) {
      playSfx("fail");
      return gearSlotsFullResult(st);
    }

    const oldEquip = resolveEquipObject(c.equip[slot]);
    if (oldEquip) {
      st.inventory.gearBag.push(toBagGear(oldEquip));
    }
    c.equip[slot] = null;

    if (charId === "sora" && slot === "offhand") {
      c.leftHand = "FREE_HAND";
      if (c.stance === "TEMPEST") c.stance = "BALANCED";
    }

    syncCharacterVitals(charId, false);
    playSfx("ui_click");
    save();
    refreshHUD();
    return { ok: true };
  }

  function setSoraStance(stance) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const sora = st.roster.sora;
    const key = String(stance || "BALANCED").toUpperCase();
    if (!D.STANCES[key]) return { ok: false, message: "Stance tidak dikenal." };
    if (key === "TEMPEST") {
      if (!st.flags.DUAL_WIELDER || sora.leftHand !== "DUAL" || getSkillLv(sora, "sora_dw_tempest") < 1) {
        return { ok: false, message: "Tempest Stance memerlukan Dual Wielder & 2 bilah aktif." };
      }
    }
    sora.stance = key;
    playSfx("ui_click");
    save();
    return { ok: true, stance: key };
  }

  function setSoraLeftHand(style) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const sora = st.roster.sora;
    const key = String(style || "FREE_HAND").toUpperCase();
    if (!["FREE_HAND", "SHIELD", "DUAL"].includes(key)) {
      return { ok: false, message: "Gaya tangan kiri tidak valid." };
    }
    if (key === "DUAL" && !st.flags.DUAL_WIELDER) {
      return { ok: false, message: "Dual Wielder belum terbuka." };
    }
    if (key === "SHIELD") {
      const off = resolveEquipObject(sora.equip.offhand);
      if (!off || off.subtype === "off_sword") return { ok: false, message: "Tidak ada perisai terpasang." };
    }
    if (key === "FREE_HAND" && sora.equip.offhand) {
      const un = unequipGear("sora", "offhand");
      if (!un.ok) return un; // tas penuh: tangan kiri tetap seperti semula
    }
    sora.leftHand = key;
    if (key !== "DUAL" && sora.stance === "TEMPEST") {
      sora.stance = "BALANCED";
    }
    syncCharacterVitals("sora", false);
    playSfx("ui_click");
    save();
    return { ok: true, leftHand: key };
  }

  /* --------------------------------------------------------------------------
   * Layanan Kota (P0 v3.6 Bab 9.2, PE-3a C). Data: AeternaData.TOWN_SERVICES.
   * -------------------------------------------------------------------------- */
  function getTownService(serviceId) {
    const T = getData().TOWN_SERVICES || {};
    return Object.prototype.hasOwnProperty.call(T, serviceId) ? T[serviceId] : null;
  }

  // true hanya jika layanan ada dan (tanpa reqFlag atau flag itu menyala). Hanya membaca.
  function isServiceAvailable(serviceId) {
    const svc = getTownService(serviceId);
    if (!svc) return false;
    if (!svc.reqFlag) return true;
    const st = ensureState();
    return Boolean(st && st.flags && st.flags[svc.reqFlag]);
  }

  function serviceUnavailable() {
    return { ok: false, message: "Layanan belum tersedia." };
  }

  function gradeRank(grade) {
    const g = getData().GEAR_GRADES[String(grade || "").toUpperCase()];
    return g ? g.rank : 0;
  }

  // Grade tertinggi yang dijual Pasar (TOWN_SERVICES.market.shopMaxGrade; Zona 1 = UNCOMMON).
  function getShopMaxRank() {
    const m = getTownService("market");
    return gradeRank((m && m.shopMaxGrade) || "UNCOMMON") || gradeRank("UNCOMMON");
  }

  // Grade gear dari ID dasar (STARTER_GEAR atau pola "<slot3>_z<zona>_<grade>_<subtipe>"). Tak dikenal = null.
  function gradeOfBaseId(baseId) {
    const D = getData();
    if (D.STARTER_GEAR && D.STARTER_GEAR[baseId]) return String(D.STARTER_GEAR[baseId].grade || "COMMON").toUpperCase();
    const m = /^([a-z]{3})_z(\d+)_([a-z])_([a-z_]+)$/i.exec(String(baseId || ""));
    return m ? (GRADE_LETTERS[m[3].toLowerCase()] || "COMMON") : null;
  }

  // Semua harga jual dibulatkan KE BAWAH ke koin utuh (PE-3a B6).
  function getConsumableSellPrice(itemId, zone) {
    const D = getData();
    const item = D.CONSUMABLES[itemId];
    if (!item) return 0;
    const z = D.helpers.clampZone(zone || (ensureState() ? ensureState().world.zone : 1));
    return Math.floor(item.pricePerZone * z * 0.5);
  }

  function getGearSellPrice(gearRef) {
    return Math.max(1, Math.floor(getGearBasePrice(gearRef) * 0.5));
  }

  // Harga jual satu material "mat_z<zona>_<u|e|l>". null bila kunci tidak sah.
  function getMaterialSellPrice(matKey) {
    const D = getData();
    const match = /^mat_z(\d+)_([uel])$/i.exec(String(matKey || ""));
    if (!match) return null;
    const z = D.helpers.clampZone(Number(match[1]));
    const tier = match[2].toUpperCase();
    return Math.floor((D.MATERIAL_SELL_MULT[tier] || 15) * z);
  }

  // Biaya penilaian satu relik: layanan "appraiser" (grade minimal EPIC ke atas) atau "market".
  function getAppraisalInfo(unapp) {
    const D = getData();
    const z = D.helpers.clampZone(unapp.zone);
    const minGradeInfo = D.helpers.getGradeInfo(unapp.minGrade);
    const needsAppraiser = minGradeInfo.rank >= D.GEAR_GRADES.EPIC.rank;
    return {
      zone: z,
      minGradeInfo,
      needsAppraiser,
      serviceId: needsAppraiser ? "appraiser" : "market",
      cost: (needsAppraiser ? 150 : 60) * z
    };
  }

  // Kemungkinan grade hasil penilaian: naik satu tingkat dari grade minimal bila zona mendukung dan masih dalam
  // batas layanannya. [{ id, chance }] dari grade terendah; dipakai appraiseItem dan getAppraisalOdds.
  const APPRAISE_UPGRADE_CHANCE = 0.20;
  const APPRAISE_SLOTS = ["weapon", "armor", "acc"];
  function appraisalGrades(ainfo) {
    const D = getData();
    const min = ainfo.minGradeInfo;
    const svc = getTownService(ainfo.serviceId);
    const maxRank = gradeRank(svc && svc.appraiseMaxGrade) || gradeRank("RARE");
    const nextId = D.GEAR_GRADE_ORDER[D.GEAR_GRADE_ORDER.indexOf(min.id) + 1];
    const next = nextId ? D.GEAR_GRADES[nextId] : null;
    if (!next || next.rank > maxRank || ainfo.zone < next.minZone) return [{ id: min.id, chance: 1 }];
    return [{ id: min.id, chance: 1 - APPRAISE_UPGRADE_CHANCE }, { id: nextId, chance: APPRAISE_UPGRADE_CHANCE }];
  }

  // Kemungkinan hasil menilai satu relik, untuk kartu di tab Nilai. Hanya membaca.
  // { ok, cost, zone, grades: [{ id, pct, effects }], slots: [weapon, armor, acc] (peluang sama besar) }.
  function getAppraisalOdds(uid) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const unapp = st.inventory.unappraised.find((u) => u.uid === uid);
    if (!unapp) return { ok: false, message: "Item belum dinilai tidak ditemukan." };
    const ainfo = getAppraisalInfo(unapp);
    return {
      ok: true, cost: ainfo.cost, zone: ainfo.zone,
      grades: appraisalGrades(ainfo).map((g) => ({
        id: g.id, pct: Math.round(g.chance * 100), effects: Number(D.GEAR_GRADES[g.id].uniqueSlots) || 0
      })),
      slots: APPRAISE_SLOTS.slice()
    };
  }

  function getDossierCost(boss) { return 400 * boss.zone; }
  function getMiniDungeonCoordsCost(md) { return 150 * md.zone; }

  // PE-3b: pembaca harga untuk UI (hanya membaca; angka sama dengan yang ditagih/dibayar fungsi tulisnya).
  // kind: SELL_CONSUMABLE (id), SELL_GEAR (uid gearBag), SELL_MATERIAL (mat key), APPRAISE (uid relik),
  //       DOSSIER (bossId), MD_COORDS (mdId). Hasil { ok, price, ... } atau { ok:false, message }.
  // PE-3c: argumen ketiga qty (opsional) dan jenis beli BUY_CONSUMABLE (id) & BUY_GEAR ({ slot, subtype, grade }).
  //   Jenis beli selalu, dan jenis SELL_* bila qty diisi, menambah rincian transaksi (lihat quoteDeal):
  //   { qty, total, coinsBefore, coinsAfter, maxQty, owned/space, limitedBy, valid }.
  //   Tanpa qty, hasil SELL_* sama persis dengan PE-3b. qty dinormalkan sama seperti fungsi tulis (min 1, bulat ke bawah).
  function quoteQty(qty) {
    return Math.max(1, Math.floor(Number(qty) || 1));
  }

  // Rincian transaksi: total = harga satuan x jumlah (sama dengan fungsi tulis). maxQty >= 0.
  function quoteDeal(base, unit, qty, coins, maxQty, isBuy, extra) {
    const count = quoteQty(qty);
    const total = unit * count;
    const max = Math.max(0, Math.floor(maxQty));
    return Object.assign(base, {
      qty: count,
      total,
      coinsBefore: coins,
      coinsAfter: isBuy ? coins - total : coins + total,
      maxQty: max,
      valid: count <= max
    }, extra || {});
  }

  function getPriceQuote(kind, ref, qty) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const k = String(kind || "").toUpperCase();
    const coins = Number(st.world.coins) || 0;
    const hasQty = qty !== undefined && qty !== null;
    if (k === "BUY_CONSUMABLE") {
      // Sama dengan buyConsumable: harga = pricePerZone x zona; muat bila tas + jumlah <= batas per jenis.
      const item = D.CONSUMABLES[ref];
      if (!item) return { ok: false, message: "Item tidak ditemukan." };
      const z = st.world.zone;
      if (z < item.minZone) return { ok: false, message: item.name + " tersedia mulai Zona " + item.minZone + "." };
      const unit = item.pricePerZone * z;
      const limits = getBagLimits();
      const inBag = Math.max(0, Math.floor(Number(st.inventory.bag[ref]) || 0));
      const space = Math.max(0, limits.perConsumable - inBag);
      const byCoins = unit > 0 ? Math.floor(coins / unit) : space;
      return quoteDeal({ ok: true, price: unit }, unit, qty, coins, Math.min(byCoins, space), true, {
        space,
        limitedBy: space <= byCoins ? "bag" : "coins"
      });
    }
    if (k === "BUY_GEAR") {
      // Sama dengan buyShopGear: harga = shopPriceMult x zona; satu gear = satu slot tas.
      const r = ref || {};
      const gKey = String(r.grade || "COMMON").toUpperCase();
      const gInfo = D.GEAR_GRADES[gKey];
      const z = D.helpers.clampZone(st.world.zone);
      if (!gInfo || !gInfo.shopPriceMult || gInfo.rank > getShopMaxRank()) {
        return { ok: false, message: "Gear grade ini tidak dijual di Pasar (hanya lewat Tempa, hadiah bos, atau hadiah quest)." };
      }
      if (z < (gInfo.minZone || 1)) return { ok: false, message: "Grade " + gKey + " baru tersedia mulai Zona " + gInfo.minZone + "." };
      const badType = checkWeaponType(r.slot, r.subtype);
      if (badType) return badType;
      const unit = gInfo.shopPriceMult * z;
      const space = Math.max(0, getBagLimits().gearSlots - getGearSlotsUsed(st));
      const byCoins = unit > 0 ? Math.floor(coins / unit) : space;
      return quoteDeal({ ok: true, price: unit }, unit, qty, coins, Math.min(byCoins, space), true, {
        space,
        limitedBy: space <= byCoins ? "bag" : "coins"
      });
    }
    if (k === "SELL_CONSUMABLE") {
      if (!D.CONSUMABLES[ref]) return { ok: false, message: "Item tidak valid." };
      const unit = getConsumableSellPrice(ref, st.world.zone);
      if (!hasQty) return { ok: true, price: unit };
      const owned = Math.max(0, Math.floor(Number(st.inventory.bag[ref]) || 0)) +
        Math.max(0, Math.floor(Number(st.inventory.pouch[ref]) || 0));
      return quoteDeal({ ok: true, price: unit }, unit, qty, coins, owned, false, { owned });
    }
    if (k === "SELL_GEAR") {
      const g = (st.inventory.gearBag || []).find((x) => x.uid === ref);
      if (!g) return { ok: false, message: "Gear tidak ditemukan di tas." };
      const unit = getGearSellPrice(g);
      if (!hasQty) return { ok: true, price: unit };
      return quoteDeal({ ok: true, price: unit }, unit, qty, coins, 1, false, { owned: 1 });
    }
    if (k === "SELL_MATERIAL") {
      const unit = getMaterialSellPrice(ref);
      if (unit === null) return { ok: false, message: "Format kunci material tidak valid." };
      if (!hasQty) return { ok: true, price: unit };
      const owned = Math.max(0, Math.floor(Number(st.inventory.materials[ref]) || 0));
      return quoteDeal({ ok: true, price: unit }, unit, qty, coins, owned, false, { owned });
    }
    if (k === "APPRAISE") {
      const u = (st.inventory.unappraised || []).find((x) => x.uid === ref);
      if (!u) return { ok: false, message: "Item belum dinilai tidak ditemukan." };
      const info = getAppraisalInfo(u);
      return { ok: true, price: info.cost, service: info.serviceId, available: isServiceAvailable(info.serviceId) };
    }
    if (k === "DOSSIER") {
      const boss = D.LABYRINTH_BOSSES[ref];
      if (!boss) return { ok: false, message: "Target Boss Labirin tidak valid." };
      return { ok: true, price: getDossierCost(boss), blindFight: Boolean(boss.blindFight) };
    }
    if (k === "MD_COORDS") {
      const md = D.MINI_DUNGEONS[ref];
      if (!md) return { ok: false, message: "Koordinat Mini Dungeon tidak valid." };
      return { ok: true, price: getMiniDungeonCoordsCost(md) };
    }
    return { ok: false, message: "Jenis harga tidak dikenal." };
  }

  function gearSlotsFullResult(st) {
    const limits = getBagLimits();
    return { ok: false, bagFull: true, message: "Tas penuh: slot gear " + getGearSlotsUsed(st) + "/" + limits.gearSlots + "." };
  }

  function isGearSlotsFull(st) {
    return getGearSlotsUsed(st) >= getBagLimits().gearSlots;
  }

  /* --------------------------------------------------------------------------
   * Pasar (Beli/Jual Konsumabel, Gear, Material) — Bab 9.2 & 11.3
   * -------------------------------------------------------------------------- */
  function getShopCatalog(zoneOverride) {
    const st = ensureState();
    const D = getData();
    const z = D.helpers.clampZone(zoneOverride || (st ? st.world.zone : 1));

    const consumables = Object.values(D.CONSUMABLES)
      .filter((c) => z >= c.minZone)
      .map((c) => ({
        id: c.id,
        name: c.name,
        pouchGroup: c.pouchGroup,
        price: c.pricePerZone * z,
        sellPrice: getConsumableSellPrice(c.id, z),
        desc: c.desc
      }));

    // Hanya grade sampai shopMaxGrade (Zona 1: UNCOMMON). Rare ke atas tidak dijual.
    const maxRank = getShopMaxRank();
    const weaponTypes = getUsableWeaponTypes();
    const gearOffers = [];
    D.GEAR_GRADE_ORDER.forEach((grade) => {
      const gInfo = D.GEAR_GRADES[grade];
      if (!gInfo || !gInfo.shopPriceMult || gInfo.rank > maxRank || z < (gInfo.minZone || 1)) return;
      const price = gInfo.shopPriceMult * z;
      [
        ...weaponTypes.map((subtype) => ({ slot: "weapon", subtype })),
        { slot: "offhand", subtype: "shield" },
        { slot: "armor", subtype: "armor" },
        { slot: "acc", subtype: "acc" }
      ].forEach((tpl) => {
        gearOffers.push({
          slot: tpl.slot,
          subtype: tpl.subtype,
          zone: z,
          grade,
          price,
          previewName: D.helpers.getGearName(z, tpl.subtype, grade)
        });
      });
    });

    return { zone: z, consumables, gearOffers, shopMaxGrade: D.GEAR_GRADE_ORDER.find((g) => gradeRank(g) === maxRank) || null };
  }

  // Beli konsumabel: masuk TAS (bukan pouch), lalu pouch diisi ulang dari tas (bila di zona aman).
  // Ditolak "Tas penuh" bila jumlah di tas akan melebihi BAG_LIMITS.perConsumable (termasuk bila tas sedang
  // melebihi batas karena hadiah bos/quest/naskah: jenis itu ditolak sampai jumlahnya turun).
  function buyConsumable(itemId, qty) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const item = D.CONSUMABLES[itemId];
    const count = Math.max(1, Math.floor(Number(qty) || 1));
    const z = st.world.zone;

    if (!item) return { ok: false, message: "Item tidak ditemukan." };
    if (z < item.minZone) return { ok: false, message: item.name + " tersedia mulai Zona " + item.minZone + "." };

    const limits = getBagLimits();
    const inBag = Math.max(0, Math.floor(Number(st.inventory.bag[itemId]) || 0));
    if (inBag + count > limits.perConsumable) {
      playSfx("fail");
      return { ok: false, bagFull: true, message: "Tas penuh (" + item.name + " " + inBag + "/" + limits.perConsumable + ")." };
    }

    const totalCost = item.pricePerZone * z * count;
    if (st.world.coins < totalCost) {
      playSfx("fail");
      return { ok: false, message: "Koin tidak cukup (butuh " + totalCost + ")." };
    }

    st.world.coins -= totalCost;
    st.inventory.bag[itemId] = inBag + count;
    playSfx("coin");
    save();

    const refill = autoRefillPouch(); // ditolak di luar zona aman: barang tetap di tas
    refreshHUD();
    const toPouch = refill.ok ? (refill.refilled[itemId] || 0) : 0;
    return { ok: true, spent: totalCost, toBag: count, toPouch, refill };
  }

  // Jual konsumabel: diambil dari TAS lebih dulu, lalu dari pouch. Harga jual dibulatkan ke bawah.
  // Argumen source (lama) diabaikan.
  function sellConsumable(itemId, qty) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const item = D.CONSUMABLES[itemId];
    const count = Math.max(1, Math.floor(Number(qty) || 1));

    if (!item) return { ok: false, message: "Item tidak valid." };
    const inBag = Math.max(0, Math.floor(Number(st.inventory.bag[itemId]) || 0));
    const inPouch = Math.max(0, Math.floor(Number(st.inventory.pouch[itemId]) || 0));
    if (inBag + inPouch < count) return { ok: false, message: "Jumlah item tidak mencukupi." };

    const unitSell = getConsumableSellPrice(itemId, st.world.zone);
    const earned = unitSell * count;
    const fromBag = Math.min(inBag, count);
    const fromPouch = count - fromBag;

    st.inventory.bag[itemId] = inBag - fromBag;
    st.inventory.pouch[itemId] = inPouch - fromPouch;
    st.world.coins += earned;
    playSfx("coin");
    save();
    refreshHUD();
    return { ok: true, earned, unitPrice: unitSell, fromBag, fromPouch };
  }

  function buyShopGear(slot, subtype, grade, zoneOverride) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const z = D.helpers.clampZone(zoneOverride || st.world.zone);
    const gKey = String(grade || "COMMON").toUpperCase();
    const gInfo = D.GEAR_GRADES[gKey];

    if (!gInfo || !gInfo.shopPriceMult || gInfo.rank > getShopMaxRank()) {
      return { ok: false, message: "Gear grade ini tidak dijual di Pasar (hanya lewat Tempa, hadiah bos, atau hadiah quest)." };
    }
    if (z < (gInfo.minZone || 1)) {
      return { ok: false, message: "Grade " + gKey + " baru tersedia mulai Zona " + gInfo.minZone + "." };
    }
    const badType = rejectWeaponType(slot, subtype);
    if (badType) return badType;
    if (isGearSlotsFull(st)) {
      playSfx("fail");
      return gearSlotsFullResult(st);
    }

    const price = gInfo.shopPriceMult * z;
    if (st.world.coins < price) {
      playSfx("fail");
      return { ok: false, message: "Koin tidak cukup (butuh " + price + ")." };
    }

    st.world.coins -= price;
    const item = createGearItem({ slot, subtype, zone: z, grade: gKey, rollUnique: false });
    st.inventory.gearBag.push(item);

    playSfx("coin");
    save();
    refreshHUD();
    return { ok: true, item, spent: price };
  }

  function sellGear(gearUid) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const idx = st.inventory.gearBag.findIndex((g) => g.uid === gearUid);
    if (idx === -1) return { ok: false, message: "Gear tidak ditemukan di tas." };

    const gear = st.inventory.gearBag[idx];
    const earned = getGearSellPrice(gear);
    st.inventory.gearBag.splice(idx, 1);
    st.world.coins += earned;

    playSfx("coin");
    save();
    refreshHUD();
    return { ok: true, earned, sold: gear };
  }

  function sellMaterial(matKey, qty) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const count = Math.max(1, Math.floor(Number(qty) || 1));
    const have = Math.max(0, Math.floor(Number(st.inventory.materials[matKey]) || 0));
    if (have < count) return { ok: false, message: "Material tidak mencukupi." };

    const unitPrice = getMaterialSellPrice(matKey);
    if (unitPrice === null) return { ok: false, message: "Format kunci material tidak valid." };
    const earned = unitPrice * count;

    st.inventory.materials[matKey] -= count;
    st.world.coins += earned;
    playSfx("coin");
    save();
    refreshHUD();
    return { ok: true, earned, unitPrice };
  }

  /* --------------------------------------------------------------------------
   * Appraisal (relik belum dinilai — Pasar Umum vs Jinpei Z2 L16+)
   * -------------------------------------------------------------------------- */
  const RELIC_NAME = "Relik Samar Lembah Batu";
  const OLD_RELIC_NAMES = ["Relik Belum Dinilai", "Relik [Belum Dinilai]"]; // save lama, diganti saat dimuat
  function addUnappraised(zone, minGrade, customName) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const z = D.helpers.clampZone(zone || st.world.zone);
    const grade = String(minGrade || "RARE").toUpperCase();
    const entry = {
      uid: nextUid("unapp"),
      name: cleanGearName(customName || RELIC_NAME),
      zone: z,
      minGrade: D.GEAR_GRADES[grade] ? grade : "RARE"
    };
    st.inventory.unappraised.push(entry);
    save();
    return entry;
  }

  // Penilaian (Bab 9.2): grade minimal EPIC ke atas hanya lewat layanan "appraiser" (reqFlag JINPEI_ACTIVE);
  // selain itu lewat "market". Hasil tidak melebihi appraiseMaxGrade layanannya (market: RARE).
  // Layanan tidak tersedia = "Layanan belum tersedia." tanpa perubahan state.
  function appraiseItem(uid) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const idx = st.inventory.unappraised.findIndex((u) => u.uid === uid);
    if (idx === -1) return { ok: false, message: "Item belum dinilai tidak ditemukan." };

    const unapp = st.inventory.unappraised[idx];
    const ainfo = getAppraisalInfo(unapp);
    const z = ainfo.zone;
    const minGradeInfo = ainfo.minGradeInfo;
    const serviceId = ainfo.serviceId;

    if (!isServiceAvailable(serviceId)) {
      playSfx("fail");
      return serviceUnavailable();
    }
    const svc = getTownService(serviceId);
    const maxRank = gradeRank(svc.appraiseMaxGrade) || gradeRank("RARE");
    if (minGradeInfo.rank > maxRank) {
      playSfx("fail");
      return { ok: false, message: svc.name + " hanya bisa menilai sampai grade " + svc.appraiseMaxGrade + "." };
    }

    const cost = ainfo.cost;
    if (st.world.coins < cost) {
      playSfx("fail");
      return { ok: false, message: "Koin tidak cukup untuk Appraisal (butuh " + cost + ")." };
    }

    st.world.coins -= cost;
    st.inventory.unappraised.splice(idx, 1);

    // Grade minimal, atau satu tingkat di atasnya (appraisalGrades).
    const grades = appraisalGrades(ainfo);
    const finalGrade = grades.length > 1 && Math.random() < grades[1].chance ? grades[1].id : grades[0].id;

    const slot = APPRAISE_SLOTS[Math.floor(Math.random() * APPRAISE_SLOTS.length)];
    const weaponTypes = getUsableWeaponTypes();
    const subtype = slot === "weapon"
      ? weaponTypes[Math.floor(Math.random() * weaponTypes.length)]
      : slot;

    const gear = createGearItem({
      slot,
      subtype,
      zone: z,
      grade: finalGrade,
      rollUnique: true
    });
    st.inventory.gearBag.push(gear);

    playSfx("forge");
    save();
    refreshHUD();
    return { ok: true, item: gear, spent: cost, service: serviceId };
  }

  /* --------------------------------------------------------------------------
   * Tempa (Forge) & Reinforce (+1 / +2) — P3 Bab 4.2 & 4.3
   * -------------------------------------------------------------------------- */
  function getAkaneForgeLv() {
    const st = ensureState();
    const akane = st.roster.akane;
    if (!akane || !akane.recruited || !akane.alive) return 0;
    return getSkillLv(akane, "akane_u_forge");
  }

  function isAkaneWorkshopAvailable() {
    const st = ensureState();
    return Boolean(st.flags.AKANE_ACTIVE || getAkaneForgeLv() > 0);
  }

  // D82: Tempa dan Reinforce hanya di kota (desa punya Pasar tanpa Tempa).
  const FORGE_TOWN_ONLY = "Tempa hanya bisa dilakukan di kota.";
  function isForgeLocation() {
    const st = ensureState();
    return Boolean(st && st.world && st.world.locationType === "TOWN");
  }

  // Material yang dipakai menempa di zona z: [{ id, qty }], atau null bila kurang. U dan E dari zona gearnya;
  // L (P0 v3.13, D149) juga sah dari satu zona di bawahnya, dan zona yang lebih rendah dipakai lebih dulu.
  function planForgeMaterials(z, mats) {
    const uses = [];
    const take = (zones, tier, need) => {
      let left = need || 0;
      zones.forEach((mz) => {
        const qty = Math.min(left, getMaterialCount(mz, tier));
        if (qty > 0) uses.push({ id: getMaterialKey(mz, tier), zone: mz, tier, qty });
        left -= qty;
      });
      return left <= 0;
    };
    const enough = [take([z], "u", mats.U), take([z], "e", mats.E), take(z > 1 ? [z - 1, z] : [z], "l", mats.L)];
    return enough.every(Boolean) ? uses : null;
  }

  function canForgeGear(grade, zone, useAkane) {
    const st = ensureState();
    if (!st) return { ok: false, reason: "Tidak ada permainan aktif." };
    if (!isForgeLocation()) return { ok: false, reason: FORGE_TOWN_ONLY };
    const D = getData();
    const z = D.helpers.clampZone(zone || st.world.zone);
    const gInfo = D.GEAR_GRADES[String(grade || "").toUpperCase()];

    if (!gInfo || !gInfo.forgeFeeMult || !gInfo.materials) {
      return { ok: false, reason: "Grade ini tidak dapat ditempa." };
    }
    if (z < gInfo.minZone) {
      return { ok: false, reason: "Grade " + gInfo.id + " baru terbuka mulai Zona " + gInfo.minZone + "." };
    }

    const akaneReady = Boolean(useAkane) && isAkaneWorkshopAvailable();
    if (gInfo.crafter === "AKANE_ONLY" && !akaneReady) {
      return { ok: false, reason: "Grade Myth hanya bisa ditempa oleh Akane." };
    }
    if (gInfo.crafter === "AKANE_EARLY" && !akaneReady && z < gInfo.npcMinZone) {
      return { ok: false, reason: "Penempa NPC baru bisa menempa " + gInfo.id + " di Zona " + gInfo.npcMinZone + "+ (atau gunakan Bengkel Akane)." };
    }
    if (isGearSlotsFull(st)) {
      return { ok: false, bagFull: true, reason: gearSlotsFullResult(st).message };
    }

    const fee = gInfo.forgeFeeMult * z;
    if (st.world.coins < fee) {
      return { ok: false, reason: "Koin tidak cukup (butuh " + fee + ")." };
    }

    const uses = planForgeMaterials(z, gInfo.materials);
    if (!uses) {
      const lowerL = (gInfo.materials.L || 0) > 0 && z > 1
        ? "; " + D.helpers.getMaterialName(getMaterialKey(z - 1, "l")) + " juga bisa dipakai" : "";
      return {
        ok: false,
        reason: "Material kurang (butuh " + materialNeedText(z, gInfo.materials) + lowerL + ")."
      };
    }

    return { ok: true, fee, materials: gInfo.materials, uses, zone: z, gradeInfo: gInfo };
  }

  function forgeGear(opts) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const o = opts || {};
    const check = canForgeGear(o.grade, o.zone || st.world.zone, o.useAkane !== false);
    if (!check.ok) {
      playSfx("fail");
      return { ok: false, bagFull: Boolean(check.bagFull), message: check.reason };
    }
    const badType = rejectWeaponType(o.slot, o.subtype);
    if (badType) return badType;

    st.world.coins -= check.fee;
    check.uses.forEach((m) => addMaterial(m.zone, m.tier, -m.qty));

    const item = createGearItem({
      slot: o.slot || "weapon",
      subtype: o.subtype,
      zone: check.zone,
      grade: check.gradeInfo.id,
      name: o.customName,
      rollUnique: true
    });
    st.inventory.gearBag.push(item);

    playSfx("forge");
    save();
    refreshHUD();
    return { ok: true, item, spent: check.fee };
  }

  /* Lebur (P0 v3.13, D149): hanya di kota, angka dari AeternaData.MELT_CONFIG. getMeltQuote satu-satunya
   * sumber hasil dan biaya; meltMaterial dan meltGear menagih persis hasil fungsi itu.
   * ref: "mat_z<Z>_u" atau { zone, times } = material; uid gear (tas atau terpasang) atau { uid } = gear.
   * Hasil: { ok, message?, kind, takes: [{ id, qty, have }], gives: [{ id, qty }], coins, ... }.
   *   material: + zone, times, maxTimes (paling banyak sekarang). gear: + uid, zone, gear.
   * ok:false tetap memuat rincian yang sudah diketahui, agar layar bisa menampilkannya. Hanya membaca. */
  const MELT_TOWN_ONLY = "Lebur hanya bisa dilakukan di kota.";
  function getMeltQuote(ref) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const cfg = D.MELT_CONFIG;
    const no = (message, extra) => Object.assign({}, extra, { ok: false, message });
    const isObj = isPlainObject(ref);

    const matRef = /^mat_z(\d+)_([uel])$/.exec(String(isObj ? ref.id || "" : ref || ""));
    if (matRef && matRef[2].toUpperCase() !== cfg.material.from) {
      return no(D.helpers.getMaterialName(matRef[0]) + " tidak bisa dilebur.", { kind: "MATERIAL" });
    }
    if (matRef || (isObj && ref.zone !== undefined && ref.uid === undefined)) {
      const M = cfg.material;
      const zone = Number(matRef ? matRef[1] : ref.zone);
      if (!Number.isInteger(zone) || zone !== D.helpers.clampZone(zone)) return no("Zona material tidak valid.", { kind: "MATERIAL" });
      const rawTimes = isObj && ref.times !== undefined ? Number(ref.times) : 1;
      if (!Number.isInteger(rawTimes) || rawTimes < 1) return no("Jumlah lebur tidak valid.", { kind: "MATERIAL", zone });
      const have = getMaterialCount(zone, M.from);
      const unitCoins = M.coinPerZone * zone;
      const q = {
        kind: "MATERIAL",
        zone,
        times: rawTimes,
        maxTimes: Math.min(Math.floor(have / M.needQty), Math.floor(st.world.coins / unitCoins)),
        takes: [{ id: getMaterialKey(zone, M.from), qty: M.needQty * rawTimes, have }],
        gives: [{ id: getMaterialKey(zone, M.to), qty: rawTimes }],
        coins: unitCoins * rawTimes
      };
      if (!isForgeLocation()) return no(MELT_TOWN_ONLY, q);
      if (have < q.takes[0].qty) {
        return no("Material kurang (butuh " + q.takes[0].qty + " " + D.helpers.getMaterialName(q.takes[0].id) + ").", q);
      }
      if (st.world.coins < q.coins) return no("Koin tidak cukup (butuh " + q.coins + ").", q);
      return Object.assign({ ok: true }, q);
    }

    const uid = isObj ? ref.uid : ref;
    if (typeof uid !== "string" || !uid) return no("Gear tidak ditemukan di tas.", { kind: "GEAR" });
    const gear = st.inventory.gearBag.find((g) => g.uid === uid);
    if (!gear) {
      const worn = Object.keys(st.roster).some((cid) => {
        const equip = (st.roster[cid] && st.roster[cid].equip) || {};
        return Object.keys(equip).some((slot) => equip[slot] && (equip[slot] === uid || equip[slot].uid === uid));
      });
      return no(worn ? "Gear yang terpasang tidak bisa dilebur." : "Gear tidak ditemukan di tas.", { kind: "GEAR", uid });
    }
    const zone = D.helpers.clampZone(gear.zone || 1);
    const base = { kind: "GEAR", uid, zone, gear, takes: [], gives: [], coins: 0 };
    if (Object.prototype.hasOwnProperty.call(D.NAMED_GEAR || {}, gear.baseId)) return no(gear.name + " tidak bisa dilebur.", base);
    const out = cfg.gear[String(gear.grade || "").toUpperCase()];
    if (!out) return no("Gear grade " + gear.grade + " tidak bisa dilebur.", base);
    base.gives = Object.keys(out).map((tier) => ({ id: getMaterialKey(zone, tier), qty: out[tier] }));
    if (!isForgeLocation()) return no(MELT_TOWN_ONLY, base);
    return Object.assign({ ok: true }, base);
  }

  function finishMelt(st, q) {
    st.world.coins -= q.coins;
    q.takes.forEach((m) => { st.inventory.materials[m.id] = m.have - m.qty; });
    q.gives.forEach((m) => { st.inventory.materials[m.id] = (Number(st.inventory.materials[m.id]) || 0) + m.qty; });
    playSfx("forge");
    save();
    refreshHUD();
    const name = getData().helpers.getMaterialName;
    notifyUI("Lebur selesai: " + q.gives.map((m) => "+" + m.qty + " " + name(m.id)).join(", ") + ".", "success");
    return { ok: true, spent: q.coins, taken: q.takes.map((m) => ({ id: m.id, qty: m.qty })), gained: q.gives };
  }

  // 8 material U + 250 x zona koin -> 1 material E, sebanyak kali (bawaan 1).
  function meltMaterial(zona, kali) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const q = getMeltQuote({ zone: zona, times: kali === undefined ? 1 : kali });
    if (!q.ok) {
      playSfx("fail");
      return { ok: false, message: q.message };
    }
    return finishMelt(st, q);
  }

  // Gear di tas -> material zona gear itu, gratis. Bahan Reinforce tidak kembali.
  function meltGear(uid) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const q = getMeltQuote({ uid });
    if (!q.ok) {
      playSfx("fail");
      return { ok: false, message: q.message };
    }
    st.inventory.gearBag.splice(st.inventory.gearBag.findIndex((g) => g.uid === uid), 1);
    return Object.assign(finishMelt(st, q), { melted: q.gear });
  }

  function findGearReference(ref) {
    const st = ensureState();
    if (!ref) return null;
    if (typeof ref === "string") {
      const bagItem = st.inventory.gearBag.find((g) => g.uid === ref);
      if (bagItem) return { gear: bagItem, location: "bag" };
      // Cari juga pada slot equip seluruh roster
      const cids = Object.keys(st.roster);
      for (let i = 0; i < cids.length; i++) {
        const c = st.roster[cids[i]];
        const slots = ["weapon", "offhand", "armor", "acc"];
        for (let j = 0; j < slots.length; j++) {
          const eq = c.equip[slots[j]];
          if (eq && typeof eq === "object" && eq.uid === ref) {
            return { gear: eq, location: "equip", charId: c.id, slot: slots[j] };
          }
          if (typeof eq === "string" && eq === ref) {
            // Materialisasi starter gear ke objek agar bisa di-Reinforce
            const resolved = deepClone(resolveEquipObject(eq));
            if (resolved) {
              c.equip[slots[j]] = resolved;
              return { gear: resolved, location: "equip", charId: c.id, slot: slots[j] };
            }
          }
        }
      }
      return null;
    }
    if (ref.charId && ref.slot && st.roster[ref.charId]) {
      const c = st.roster[ref.charId];
      const eq = c.equip[ref.slot];
      if (!eq) return null;
      if (typeof eq === "string") {
        const resolved = deepClone(resolveEquipObject(eq));
        if (!resolved) return null;
        c.equip[ref.slot] = resolved;
        return { gear: resolved, location: "equip", charId: c.id, slot: ref.slot };
      }
      return { gear: eq, location: "equip", charId: c.id, slot: ref.slot };
    }
    return null;
  }

  function getReinforceCost(gearRef) {
    const D = getData();
    const found = findGearReference(gearRef);
    if (!found) return { ok: false, reason: "Gear tidak ditemukan." };
    const gear = found.gear;

    if (gear.slot === "acc") return { ok: false, reason: "Aksesori tidak dapat di-Reinforce." };
    if ((gear.reinforce || 0) >= 2) return { ok: false, reason: "Reinforce sudah maksimal (+2)." };

    const nextLv = (gear.reinforce || 0) + 1;
    const cfg = D.REINFORCE_CONFIG[String(nextLv)];
    const z = D.helpers.clampZone(gear.zone || 1);

    // Diskon Bengkel Mahakarya Akane (-10% / -20% / -30%)
    const akaneLv = getAkaneForgeLv();
    const discountPct = akaneLv > 0 ? [10, 20, 30][clamp(akaneLv - 1, 0, 2)] : 0;
    const coins = Math.round(cfg.coinPerZone * z * (1 - discountPct / 100));

    return {
      ok: true,
      nextLv,
      zone: z,
      coins,
      discountPct,
      materials: cfg.materials,
      target: found
    };
  }

  function reinforceGear(gearRef) {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (!isForgeLocation()) {
      playSfx("fail");
      return { ok: false, message: FORGE_TOWN_ONLY };
    }
    const info = getReinforceCost(gearRef);
    if (!info.ok) {
      playSfx("fail");
      return { ok: false, message: info.reason };
    }

    if (st.world.coins < info.coins) {
      playSfx("fail");
      return { ok: false, message: "Koin tidak cukup (butuh " + info.coins + ")." };
    }
    const needU = info.materials.U || 0;
    const needE = info.materials.E || 0;
    if (getMaterialCount(info.zone, "u") < needU || getMaterialCount(info.zone, "e") < needE) {
      playSfx("fail");
      return { ok: false, message: "Material kurang (butuh " + materialNeedText(info.zone, info.materials) + ")." };
    }

    st.world.coins -= info.coins;
    addMaterial(info.zone, "u", -needU);
    addMaterial(info.zone, "e", -needE);
    info.target.gear.reinforce = info.nextLv;

    if (info.target.location === "equip" && info.target.charId) {
      syncCharacterVitals(info.target.charId, false);
    }

    playSfx("forge");
    save();
    refreshHUD();
    notifyUI(info.target.gear.name + " berhasil diperkuat ke +" + info.nextLv + "!", "success");
    return { ok: true, gear: info.target.gear, spent: info.coins };
  }

  /* --------------------------------------------------------------------------
   * Glass Ledger (Kariya) & Layanan Sewa Silver Compass (P2 Bab 4.3)
   * -------------------------------------------------------------------------- */
  function buyMiniDungeonCoords(mdId) {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (!isServiceAvailable("glass_ledger")) return serviceUnavailable();
    const D = getData();
    const md = D.MINI_DUNGEONS[mdId];
    if (!md) return { ok: false, message: "Koordinat Mini Dungeon tidak valid." };
    if (st.world.unlockedMiniDungeons.includes(mdId)) {
      return { ok: false, message: "Koordinat Mini Dungeon sudah dimiliki." };
    }

    const cost = getMiniDungeonCoordsCost(md);
    if (st.world.coins < cost) {
      playSfx("fail");
      return { ok: false, message: "Koin tidak cukup (butuh " + cost + ")." };
    }

    st.world.coins -= cost;
    st.world.unlockedMiniDungeons.push(mdId);
    playSfx("coin");
    save();
    refreshHUD();
    notifyUI("Koordinat " + md.name + " terbuka di Lantai " + md.floor + "!", "success");
    return { ok: true, mdId, spent: cost };
  }

  function buyBossDossier(bossId, effect) {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (!isServiceAvailable("glass_ledger")) return serviceUnavailable();
    const D = getData();
    const boss = D.LABYRINTH_BOSSES[bossId];
    const eff = String(effect || "").toUpperCase();

    if (!boss) return { ok: false, message: "Target Boss Labirin tidak valid." };
    if (boss.blindFight) {
      playSfx("fail");
      return { ok: false, message: boss.name + " adalah Blind Fight — Dossier tidak tersedia di Glass Ledger." };
    }
    if (!["DEF_DOWN", "BREAK_DOWN"].includes(eff)) {
      return { ok: false, message: "Pilih efek Dossier: DEF_DOWN atau BREAK_DOWN." };
    }

    const cost = getDossierCost(boss);
    if (st.world.coins < cost) {
      playSfx("fail");
      return { ok: false, message: "Koin tidak cukup (butuh " + cost + ")." };
    }

    st.world.coins -= cost;
    st.world.activeDossier = { bossId: boss.id, effect: eff };
    playSfx("coin");
    save();
    refreshHUD();
    notifyUI("Dossier " + boss.name + " aktif (" + eff + ")!", "success");
    return { ok: true, activeDossier: st.world.activeDossier, spent: cost };
  }

  function hireFieldService(serviceType) {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (!isServiceAvailable("silver_compass")) return serviceUnavailable();
    const key = String(serviceType || "").toUpperCase();
    if (!["PATHFINDER", "TRAPBREAKER"].includes(key)) {
      return { ok: false, message: "Layanan lapangan tidak dikenal." };
    }
    const cost = 120 * st.world.zone;
    if (st.world.coins < cost) {
      playSfx("fail");
      return { ok: false, message: "Koin tidak cukup (butuh " + cost + ")." };
    }

    st.world.coins -= cost;
    st.flags["SERVICE_" + key + "_ACTIVE"] = true;
    playSfx("coin");
    save();
    refreshHUD();
    return { ok: true, service: key, spent: cost };
  }

  /* --------------------------------------------------------------------------
   * Rahasia peta (P0 v3.11): mini dungeon HIDDEN dan jebakan ber-insightReq
   * -------------------------------------------------------------------------- */
  function getMiniDungeonDef(mdId) {
    const table = getData().MINI_DUNGEONS || {};
    return mdId && Object.prototype.hasOwnProperty.call(table, mdId) ? table[mdId] : null;
  }

  // "QUEST" | "HIDDEN". Isian kosong (Zona 2-10) = HIDDEN.
  function miniDungeonAccess(md) {
    return String((md && md.access) || "HIDDEN").toUpperCase();
  }

  // Gerbang mini dungeon tampil: sudah ditemukan/dibuka, sudah selesai, atau quest pembukanya aktif/selesai.
  // Insight tinggi saja belum cukup untuk HIDDEN (lihat revealHidden). Hanya membaca.
  function isMiniDungeonVisible(mdId) {
    const st = ensureState();
    const md = getMiniDungeonDef(mdId);
    if (!st || !md) return false;
    if ((st.world.unlockedMiniDungeons || []).includes(mdId)) return true;
    if ((st.world.clearedDungeons || []).includes(mdId)) return true;
    if (miniDungeonAccess(md) !== "QUEST" || !md.questId) return false;
    return st.quests.active.some((q) => q.id === md.questId) || st.quests.completed.includes(md.questId);
  }

  // Objek tersembunyi (jebakan ber-insightReq) sudah pernah ditemukan? Hanya membaca.
  function isObjectRevealed(mapId, objectId) {
    const st = ensureState();
    if (!st || !Array.isArray(st.world.revealedObjects)) return false;
    return st.world.revealedObjects.includes(usedObjectKey(mapId, objectId));
  }

  function isAlreadyRevealed(ref) {
    return ref.mdId ? isMiniDungeonVisible(ref.mdId) : isObjectRevealed(ref.mapId, ref.objectId);
  }

  // Insight efektif tertinggi di antara anggota party aktif yang hidup (P0 v3.13, D146). Selama adegan di dalam
  // dungeon, party adegan menimpa party dungeon: yang dihitung tetap party dungeonnya. Hanya membaca.
  function getPartyInsight() {
    const st = ensureState();
    if (!st) return 0;
    const inScene = st.world.partyContext === "SCENE" && scenePartyBackup;
    const ids = (inScene ? scenePartyBackup : st.world.activeParty) || ["sora"];
    return ids.reduce((best, cid) => {
      const c = st.roster[cid];
      if (!c || c.alive === false || (typeof c.hp === "number" && c.hp <= 0)) return best;
      return Math.max(best, Number(getDerivedStats(cid).ins) || 0);
    }, 0);
  }

  // ref = { mdId } atau { mapId, objectId, insightReq }. True bila Insight memenuhi syarat (di Labirin: Insight
  // party, di tempat lain: Insight efektif Sora) dan
  // rahasianya belum ditemukan. Tanpa syarat Insight (jebakan tanpa insightReq, gerbang QUEST) = false.
  // Hanya membaca.
  function canReveal(ref) {
    const st = ensureState();
    if (!st || !isPlainObject(ref)) return false;
    let req;
    if (ref.mdId) {
      const md = getMiniDungeonDef(ref.mdId);
      if (!md || miniDungeonAccess(md) !== "HIDDEN") return false;
      req = md.insightReq;
    } else {
      if (!ref.mapId || !ref.objectId) return false;
      req = ref.insightReq;
    }
    if (typeof req !== "number" || !Number.isFinite(req)) return false;
    if (isAlreadyRevealed(ref)) return false;
    const ins = st.world.locationType === "LABYRINTH" ? getPartyInsight() : Number(getDerivedStats("sora").ins) || 0;
    return ins >= req;
  }

  // Catat rahasia yang ditemukan (tampil selamanya), lalu simpan. Ditolak bila canReveal false; yang sudah
  // ditemukan = { ok: true, already: true } tanpa perubahan.
  function revealHidden(ref) {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (!isPlainObject(ref)) return { ok: false, message: "Belum bisa ditemukan." };
    if (isAlreadyRevealed(ref)) return { ok: true, already: true };
    if (!canReveal(ref)) return { ok: false, message: "Belum bisa ditemukan." };
    if (ref.mdId) {
      st.world.unlockedMiniDungeons.push(ref.mdId);
    } else {
      if (!Array.isArray(st.world.revealedObjects)) st.world.revealedObjects = [];
      st.world.revealedObjects.push(usedObjectKey(ref.mapId, ref.objectId));
    }
    save();
    return { ok: true };
  }

  // Khusus panel TES: buka gerbang mini dungeon tanpa quest atau Insight.
  function devUnlockMiniDungeon(mdId) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const md = getMiniDungeonDef(mdId);
    if (!md) return { ok: false, message: "Mini dungeon tidak dikenal." };
    if (!st.world.unlockedMiniDungeons.includes(mdId)) st.world.unlockedMiniDungeons.push(mdId);
    save();
    return { ok: true, name: md.name, floor: md.floor };
  }

  // Khusus panel TES: tambah Insight dasar Sora.
  function devAddInsight(amount) {
    const st = ensureState();
    if (!st) return noActiveRun();
    st.roster.sora.stats.ins += Math.max(0, Math.floor(Number(amount) || 0));
    syncCharacterVitals("sora", false);
    save();
    refreshHUD();
    return { ok: true, ins: getDerivedStats("sora").ins };
  }

  /* --------------------------------------------------------------------------
   * Sistem Quest 3-Jalur (MAIN / BOARD / BOND)
   * -------------------------------------------------------------------------- */
  function startQuest(questId, customDef) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    // Pengulangan dari naskah tidak boleh error: quest aktif/selesai diabaikan tanpa perubahan.
    if (st.quests.completed.includes(questId)) {
      return { ok: true, ignored: true, alreadyCompleted: true, message: "Quest sudah selesai." };
    }
    if (st.quests.active.some((q) => q.id === questId)) {
      return { ok: true, ignored: true, alreadyActive: true, message: "Quest sudah aktif." };
    }

    const def = customDef || D.QUEST_CATALOG[questId];
    // Quest papan hanya bisa diambil di papan miliknya, saat sudah terbuka (TU-4b).
    if (isRemovedQuestId(questId) || (def && def.type === "BOARD" && !getAvailableBoardQuests().some((q) => q.id === questId))) {
      return { ok: false, questId, message: "Quest tidak tersedia di papan ini." };
    }
    if (!def) {
      // Buat kerangka dinamis agar naskah cerita bisa memicu quest ID baru tanpa error
      const fallback = { id: questId, type: "MAIN", progress: 0, target: 1 };
      st.quests.active.push(fallback);
      save();
      notifyQuest("new", questId);
      return { ok: true, quest: fallback };
    }

    const entry = {
      id: def.id,
      type: def.type || "MAIN",
      title: def.title || def.id,
      progress: 0,
      target: Math.max(1, Number(def.target) || 1)
    };
    // Quest FLAG: flag sudah menyala saat quest dimulai = progres langsung penuh (siap dilapor).
    // Quest REACH_FLOOR: lantai itu sudah pernah dicapai = progres langsung penuh.
    const obj = def.objective || {};
    const kind = String(obj.kind || "").toUpperCase();
    if ((kind === "FLAG" && obj.flag && isFlagOn(st.flags[obj.flag])) ||
        (kind === "REACH_FLOOR" && (Number(st.world.highestFloor) || 1) >= (Number(obj.floor) || 1))) {
      entry.progress = entry.target;
    }
    st.quests.active.push(entry);
    playSfx("ui_click");
    save();
    notifyQuest("new", entry.id);
    if (entry.progress >= entry.target && def.autoComplete === true) {
      completeQuest(entry.id, { source: "AUTO" });
    }
    return { ok: true, quest: entry };
  }

  function updateQuestProgress(questId, deltaOrVal, isAbsolute) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const q = st.quests.active.find((item) => item.id === questId);
    if (!q) return { ok: false, message: "Quest tidak aktif." };

    const val = Number(deltaOrVal);
    const before = Number(q.progress) || 0;
    if (isAbsolute) {
      q.progress = clamp(Math.floor(val || 0), 0, q.target);
    } else {
      q.progress = clamp(before + Math.floor(Number.isNaN(val) ? 1 : val), 0, q.target);
    }
    save();
    const ready = q.progress >= q.target;
    // autoComplete (spesifikasi D): progres bertambah + autoComplete + progres >= target = langsung selesai.
    if (q.progress > before && ready && isAutoCompleteQuest(questId)) {
      const done = completeQuest(questId, { source: "AUTO" });
      return { ok: true, quest: q, readyToComplete: true, autoCompleted: Boolean(done && done.ok) };
    }
    return { ok: true, quest: q, readyToComplete: ready };
  }

  function isAutoCompleteQuest(questId) {
    const def = getData().QUEST_CATALOG[questId];
    return Boolean(def && def.autoComplete === true);
  }

  // Flag dianggap menyala bila nilainya bukan false/0/kosong.
  function isFlagOn(v) {
    return Boolean(v);
  }

  /* --------------------------------------------------------------------------
   * PE-4a: Pencatat event quest. Sistem.recordEvent(evt), evt = { type, ...isian }.
   * Event (P0 v3.6): ENEMY_DEFEATED {speciesId?, archetypeId, zone} · MATERIAL_GATHERED {id, qty}
   *                  FLOOR_REACHED {floor} · BOSS_CLEARED {bossId, mdId?} · FLAG_SET {flag}
   * Mencocokkan event dengan objective quest aktif dari QUEST_CATALOG, menaikkan progres, lalu
   * autoComplete bila perlu. Sistem TIDAK memanggil modul Cerita dari sini.
   * -------------------------------------------------------------------------- */
  const QUEST_EVENT_TYPES = ["ENEMY_DEFEATED", "MATERIAL_GATHERED", "FLOOR_REACHED", "BOSS_CLEARED", "FLAG_SET"];

  // Berapa progres yang ditambahkan event ini pada objective. 0 = tidak cocok. "FULL" = langsung penuh.
  function matchObjective(obj, evt) {
    const kind = String((obj && obj.kind) || "").toUpperCase();
    switch (evt.type) {
      case "ENEMY_DEFEATED":
        if (kind !== "KILL") return 0;
        if (obj.speciesId && evt.speciesId !== obj.speciesId) return 0;
        if (obj.archetypeId && evt.archetypeId !== obj.archetypeId) return 0;
        if (obj.zone !== undefined && obj.zone !== null && Number(evt.zone) !== Number(obj.zone)) return 0;
        return 1;
      case "MATERIAL_GATHERED":
        if (kind !== "COLLECT" || !obj.materialId || evt.id !== obj.materialId) return 0;
        return Math.max(1, Math.floor(Number(evt.qty) || 1));
      case "FLOOR_REACHED":
        if (kind !== "REACH_FLOOR") return 0;
        return (Number(evt.floor) || 0) >= (Number(obj.floor) || 1) ? "FULL" : 0;
      case "BOSS_CLEARED":
        if (kind !== "CLEAR") return 0;
        if (obj.bossId && evt.bossId === obj.bossId) return "FULL";
        if (obj.mdId && evt.mdId === obj.mdId) return "FULL";
        return 0;
      case "FLAG_SET":
        if (kind !== "FLAG" || !obj.flag || evt.flag !== obj.flag) return 0;
        return isFlagOn(evt.value === undefined ? true : evt.value) ? "FULL" : 0;
      default:
        return 0;
    }
  }

  function recordEvent(evt, payloadArg) {
    // Bentuk lama recordEvent(type, payload) tetap diterima.
    const e = typeof evt === "string" ? Object.assign({}, payloadArg || {}, { type: evt }) : Object.assign({}, evt || {});
    e.type = String(e.type || "").toUpperCase();
    if (QUEST_EVENT_TYPES.indexOf(e.type) === -1) {
      return { ok: false, message: "Event tidak dikenal: " + e.type };
    }
    const st = ensureState();
    if (!st || !st.quests) return { ok: false, message: "Belum ada permainan." };
    const D = getData();
    const updated = [];
    const completed = [];
    let changed = false;

    // Salinan daftar: completeQuest (autoComplete) mengubah quests.active selama perulangan.
    st.quests.active.slice().forEach((snap) => {
      const q = st.quests.active.find((x) => x.id === snap.id);
      if (!q) return; // sudah ditutup oleh event bersarang (mis. FLAG_SET dari hadiah quest lain)
      const def = D.QUEST_CATALOG[q.id];
      if (!def || !def.objective) return;
      const add = matchObjective(def.objective, e);
      if (!add) return;
      const target = Math.max(1, Number(q.target) || 1);
      const before = Math.max(0, Number(q.progress) || 0);
      const after = add === "FULL" ? target : clamp(before + add, 0, target);
      if (after <= before) return;
      q.progress = after;
      changed = true;
      updated.push(q.id);
      // Hanya pada peralihan "belum penuh" -> "penuh", jadi sekali per quest (bukan saat memuat save).
      if (def.type === "BOARD" && before < target && after >= target) notifyQuestTarget(q.id);
      if (after >= target && def.autoComplete === true) {
        const res = completeQuest(q.id, { source: "AUTO" });
        if (res && res.ok) completed.push(q.id);
      }
    });

    if (changed) save();
    return { ok: true, type: e.type, updated, completed };
  }

  // Gerbang Dungeon L5/L15/... (spesifikasi H). Hanya membaca.
  // SEALED = bos sudah dikalahkan; OPEN = quest dungeon sedang aktif; selain itu LOCKED.
  function getDungeonGateState(floor) {
    const st = ensureState();
    const D = getData();
    const f = Math.floor(Number(floor) || 0);
    const bossId = "eboss_l" + f;
    const boss = (D.EXTRA_BOSSES || {})[bossId];
    const questId = boss && boss.questId ? boss.questId : null;
    if (!st || !st.world || !st.quests) return "LOCKED";
    if ((st.world.clearedDungeons || []).indexOf(bossId) !== -1) return "SEALED";
    if (questId && (st.quests.active || []).some((q) => q.id === questId)) return "OPEN";
    return "LOCKED";
  }

  // Khusus panel TES: paksa gerbang Dungeon L5 ke "OPEN" atau "SEALED".
  function devSetDungeonGate(floor, gate) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const bossId = "eboss_l" + floor;
    const boss = (getData().EXTRA_BOSSES || {})[bossId];
    if (!boss || !boss.questId) return { ok: false, message: "Dungeon tidak dikenal." };
    const cleared = st.world.clearedDungeons.filter((id) => id !== bossId);
    if (gate === "SEALED") cleared.push(bossId);
    st.world.clearedDungeons = cleared;
    if (gate === "OPEN") {
      st.quests.completed = st.quests.completed.filter((id) => id !== boss.questId);
      startQuest(boss.questId);
    }
    save();
    return { ok: true, gate: getDungeonGateState(floor) };
  }

  // completeQuest(questId, opts). opts.source:
  //   "SCRIPT" = naskah cerita (perintah quest COMPLETE): target tidak diperiksa, quest boleh belum aktif.
  //   "AUTO"   = autoComplete dari Sistem (target sudah dicek pemanggil): perlakuan target sama dengan SCRIPT.
  //   tanpa opsi = panel Quest / Papan Quest / NPC: quest harus aktif dan progress >= target;
  //               quest MAIN ditolak (diselesaikan lewat cerita), hanya BOARD/BOND yang boleh.
  // Quest yang sudah selesai ditolak tanpa error (ok:false, alreadyCompleted).
  // Hadiah barang/koin/EXP lewat grantLoot sumber QUEST (selalu masuk walau tas penuh).
  function completeQuest(questId, opts) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const o = opts || {};
    const src = String(o.source || "").toUpperCase();
    const skipTarget = src === "SCRIPT" || src === "AUTO";

    if (st.quests.completed.includes(questId)) {
      return { ok: false, alreadyCompleted: true, questId, message: "Quest sudah selesai." };
    }
    const idx = st.quests.active.findIndex((q) => q.id === questId);
    if (!skipTarget) {
      if (idx === -1) return { ok: false, message: "Quest tidak aktif." };
      const q = st.quests.active[idx];
      const cdef = D.QUEST_CATALOG[questId];
      const qType = String((cdef && cdef.type) || q.type || "MAIN").toUpperCase();
      const full = (Number(q.progress) || 0) >= (Number(q.target) || 1);
      if (qType === "MAIN") {
        return {
          ok: false, storyOnly: true, questId,
          message: full ? "Siap dilapor. Selesaikan lewat cerita." : "Selesaikan lewat cerita."
        };
      }
      if (!full) {
        return { ok: false, message: "Target quest belum tercapai." };
      }
      if (qType === "BOARD" && cdef && cdef.board && getBoardMapId() !== cdef.board) {
        const place = getSafeMapInfo(cdef.board);
        const name = place ? place.name : cdef.board;
        return { ok: false, wrongPlace: true, questId, message: "Klaim quest ini di Papan Quest " + name + "." };
      }
    }

    if (idx !== -1) {
      st.quests.active.splice(idx, 1);
    }
    st.quests.completed.push(questId);

    const def = D.QUEST_CATALOG[questId];
    const granted = { coins: 0, exp: 0, sp: 0 };

    if (def && def.rewards) {
      const r = def.rewards;
      const loot = {};
      if (r.coins) loot.coins = r.coins;
      if (r.exp) loot.exp = r.exp;
      if (r.items) loot.items = r.items;
      if (r.materials) loot.materials = r.materials;
      if (r.gear) loot.gear = r.gear;
      if (Object.keys(loot).length) {
        grantLootInternal(loot, "QUEST", { silentSave: true });
        granted.coins = Number(r.coins) || 0;
        granted.exp = Number(r.exp) || 0;
      }
      if (r.sp) {
        st.roster.sora.sp += r.sp;
        if (def.charId && st.roster[def.charId]) {
          st.roster[def.charId].sp += r.sp;
        }
        granted.sp = r.sp;
      }
      if (r.trust && def.charId && st.roster[def.charId]) {
        st.roster[def.charId].trust = (st.roster[def.charId].trust || 1) + r.trust;
      }
      if (r.setFlag) {
        if (typeof r.setFlag === "string") {
          setFlag(r.setFlag, true);
        } else if (typeof r.setFlag === "object") {
          Object.keys(r.setFlag).forEach((fk) => setFlag(fk, r.setFlag[fk]));
        }
      }
    }

    save();
    refreshHUD();
    // Semua sumber, termasuk autoComplete (FIX-3).
    notifyQuest("done", questId);
    return { ok: true, questId, rewards: granted };
  }

  // ID peta kota/desa tempat pemain berada ("town_z1", "village_3"). Di tempat lain = null. Hanya membaca.
  function getBoardMapId() {
    const st = ensureState();
    if (!st || !st.world) return null;
    if (st.world.locationType === "TOWN") return "town_z" + st.world.zone;
    if (st.world.locationType === "VILLAGE") return "village_" + st.world.floor;
    return null;
  }

  // Quest BOARD milik papan peta mapId (kosong = peta sekarang) yang bisa diambil. Hanya membaca.
  function getAvailableBoardQuests(mapId) {
    const st = ensureState();
    if (!st) return [];
    const info = getSafeMapInfo(mapId || getBoardMapId());
    if (!info) return [];
    const highest = Number(st.world.highestFloor) || 1;
    return Object.values(getData().QUEST_CATALOG).filter((q) =>
      q.type === "BOARD" && q.board === (info.parentMapId || info.mapId) && (Number(q.minFloor) || 1) <= highest &&
      !st.quests.completed.includes(q.id) && !st.quests.active.some((a) => a.id === q.id));
  }

  /* --------------------------------------------------------------------------
   * Flag Cerita & Transisi Zona + Auto-Upgrade Gear Guild (P0 Bab 3.2 & P3 4.1)
   * -------------------------------------------------------------------------- */
  function setFlag(key, val) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const prev = st.flags[key];
    st.flags[key] = val;

    // P2 Bab 1.4: Respec gratis 1x saat membuka Dual Wielder atau Kebangkitan Unique Skill
    if ((key === "DUAL_WIELDER" || key === "UNIQUE_AWAKENED") && val === true && !prev) {
      st.flags.FREE_RESPEC_COUNT = (Number(st.flags.FREE_RESPEC_COUNT) || 0) + 1;
      notifyUI("Respec Total gratis 1x terbuka di Kota Aman!", "success");
    }

    save();
    // Event quest (PE-4a): sesudah flag tersimpan, agar quest FLAG yang selesai otomatis melihat nilai baru.
    emitEvent("FLAG_SET", { flag: key, value: val });
    return st.flags[key];
  }

  function hasFlag(key) {
    const st = ensureState();
    return Boolean(st.flags && st.flags[key]);
  }

  function upgradeGuildCompanionGear(charId, targetZone) {
    const st = ensureState();
    const D = getData();
    const c = st.roster[charId];
    const tpl = D.ROSTER_TEMPLATES[charId];
    if (!c || !tpl || !tpl.guildFrontline) return false;

    const rareRank = D.GEAR_GRADES.RARE.rank;
    let upgraded = false;

    const slotsToCheck = [
      { slot: "weapon", subtype: tpl.weaponType || "sword" },
      { slot: "armor", subtype: "armor" }
    ];
    if (tpl.usesShieldDefault) {
      slotsToCheck.push({ slot: "offhand", subtype: "shield" });
    }

    slotsToCheck.forEach(({ slot, subtype }) => {
      const cur = resolveEquipObject(c.equip[slot]);
      const curRank = cur ? D.helpers.getGradeInfo(cur.grade).rank : 0;
      const curZone = cur ? (cur.zone || 1) : 0;

      // Jangan pernah menimpa gear Rare+ yang sudah dipasangkan pemain!
      if (cur && curRank >= rareRank) return;

      if (!cur || curZone < targetZone || curRank < D.GEAR_GRADES.UNCOMMON.rank) {
        c.equip[slot] = createGearItem({
          slot,
          subtype,
          zone: targetZone,
          grade: "UNCOMMON",
          rollUnique: false
        });
        upgraded = true;
      }
    });

    if (upgraded) {
      syncCharacterVitals(charId, true);
    }
    return upgraded;
  }

  // Catat lantai yang benar-benar dicapai pemain (tangga atau perpindahan cerita): naikkan highestFloor.
  // Tidak menurunkan highestFloor dan tidak mengubah lantai aktif. K1: tanpa state tidak menulis apa pun.
  function reachFloor(floor) {
    const st = ensureState();
    if (!st || !st.world) return { ok: false, message: "Belum ada permainan." };
    const f = clamp(Math.floor(Number(floor)) || 1, 1, 100);
    if (f <= (st.world.highestFloor || 1)) return { ok: true, raised: false, highestFloor: st.world.highestFloor || 1 };
    st.world.highestFloor = f;
    save();
    refreshHUD();
    // Event quest (PE-4a): hanya saat lantai baru pertama kali dicapai (tidak ganda untuk lantai yang sama).
    emitEvent("FLOOR_REACHED", { floor: f });
    return { ok: true, raised: true, highestFloor: f };
  }

  function enterZone(newZone) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const z = D.helpers.clampZone(newZone);
    const minFloor = (z - 1) * 10 + 1;

    st.world.zone = z;
    if (st.world.floor < minFloor || Math.ceil(st.world.floor / 10) !== z) {
      st.world.floor = minFloor;
    }
    if (st.world.highestFloor < minFloor) {
      st.world.highestFloor = minFloor;
    }
    st.world.locationType = "TOWN";

    // Auto-Upgrade Gear Guild gratis untuk 6 Companion Frontline (Shiori, Toma, Nata, Kensei, Aoi, Kite)
    const upgradedNames = [];
    Object.keys(D.ROSTER_TEMPLATES).forEach((cid) => {
      if (upgradeGuildCompanionGear(cid, z)) {
        upgradedNames.push(st.roster[cid].name);
      }
    });

    save();
    refreshHUD();

    const zInfo = D.ZONES[String(z)];
    if (upgradedNames.length) {
      notifyUI(
        "Memasuki " + (zInfo ? zInfo.name : "Zona " + z) + " — Gear Guild diperbarui (Uncommon).",
        "success"
      );
    }

    return { ok: true, zone: z, floor: st.world.floor, upgradedCompanions: upgradedNames };
  }

  /* --------------------------------------------------------------------------
   * Party, Rekrutmen, Istirahat Kota & Integrasi Hasil Tempur
   * -------------------------------------------------------------------------- */
  function recruitCompanion(charId) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const c = st.roster[charId];
    if (!c) return { ok: false, message: "Karakter tidak ditemukan." };
    // Idempoten: companion yang sudah direkrut (termasuk yang gugur permanen) tidak diubah sama sekali.
    if (c.recruited) {
      return { ok: true, alreadyRecruited: true, fallen: c.alive === false && charId !== "sora" };
    }
    // Companion yang gugur permanen (Mode Aeterna, N34) tidak bisa direkrut ulang.
    if (c.alive === false && charId !== "sora") {
      return { ok: false, fallen: true, message: c.name + " telah gugur dan tidak bisa kembali." };
    }

    c.recruited = true;
    c.alive = true;
    // Level bergabung (P0 v3.13, D144): level Sora - 2, paling rendah (nomor lantai - 1) dan 1.
    const joinLv = Math.max(1, st.world.floor - 1, (Number(st.roster.sora.lv) || 1) - 2);
    while (c.lv < joinLv && c.lv < MAX_LEVEL) {
      c.lv += 1;
      c.statPoints += STAT_POINTS_PER_LEVEL;
      c.sp += 1;
    }

    const tpl = D.ROSTER_TEMPLATES[charId];
    if (tpl && tpl.guildFrontline) {
      upgradeGuildCompanionGear(charId, st.world.zone);
    } else if (!c.equip.weapon) {
      c.equip.weapon = createGearItem({ slot: "weapon", subtype: tpl.weaponType || "sword", zone: st.world.zone, grade: "UNCOMMON" });
      c.equip.armor = createGearItem({ slot: "armor", subtype: "armor", zone: st.world.zone, grade: "UNCOMMON" });
    }

    syncCharacterVitals(charId, true);
    if (charId === "akane") {
      st.flags.AKANE_ACTIVE = true;
    }

    save();
    refreshHUD();
    notifyUI(c.name + " bergabung ke daftar Companion!", "success");
    return { ok: true, char: c };
  }

  // Party situasional (P0 v3.6 Bab 9.1). Bawaan: activeParty ["sora"], partyContext null (Sora solo).
  // Cadangan party dungeon: lihat scenePartyBackup di atas.

  // setActiveParty(charIds, context): context wajib "SCENE" atau "DUNGEON". Tanpa context hanya
  // ["sora"] yang diterima. Hanya companion yang sudah direkrut DAN hidup yang diterima; sisanya
  // dilewati tanpa error. Sora selalu ikut, maksimal 4 orang.
  // "DUNGEON" (Dungeon L5 dan Labirin) wajib minimal 1 companion: tanpa companion ditolak
  // ({ ok:false, needCompanion:true, message }) dan party tidak berubah.
  function setActiveParty(charIds, context) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const ctx = String(context || "").toUpperCase();
    const list = Array.isArray(charIds) ? charIds : ["sora"];
    const unique = [];
    const skipped = [];
    if (!PARTY_CONTEXTS.includes(ctx)) {
      list.forEach((cid) => { if (cid !== "sora" && !skipped.includes(cid)) skipped.push(cid); });
      applyParty(st, ["sora"], null);
      save();
      refreshHUD();
      return { ok: true, activeParty: ["sora"], partyContext: null, skipped };
    }
    list.forEach((cid) => {
      const c = st.roster[cid];
      if (unique.length < 4 && !unique.includes(cid) && c && c.recruited && c.alive !== false) {
        unique.push(cid);
      } else if (!unique.includes(cid) && !skipped.includes(cid)) {
        skipped.push(cid);
      }
    });
    if (!unique.includes("sora")) {
      unique.unshift("sora");
      if (unique.length > 4) skipped.push(unique.pop());
    }
    if (ctx === "DUNGEON" && unique.length < 2) {
      return {
        ok: false, needCompanion: true, skipped,
        activeParty: (st.world.activeParty || ["sora"]).slice(), partyContext: st.world.partyContext,
        message: "Dungeon ini terlalu berbahaya sendirian. Bawa minimal satu companion."
      };
    }
    if (ctx === "SCENE" && st.world.partyContext === "DUNGEON" && !scenePartyBackup) {
      scenePartyBackup = (st.world.activeParty || ["sora"]).slice();
    }
    if (ctx === "DUNGEON") scenePartyBackup = null;
    applyParty(st, unique, ctx);
    save();
    refreshHUD();
    return { ok: true, activeParty: unique.slice(), partyContext: ctx, skipped };
  }

  function applyParty(st, ids, ctx) {
    st.world.activeParty = ids.slice();
    st.world.partyContext = ctx;
  }

  // Bubarkan party: Sora solo, partyContext null.
  function resetParty() {
    scenePartyBackup = null;
    const st = ensureState();
    if (!st) return noActiveRun();
    applyParty(st, ["sora"], null);
    save();
    refreshHUD();
    return { ok: true, activeParty: ["sora"], partyContext: null };
  }

  // Adegan selesai (cerita_engine): party adegan bubar. Bila adegan dimainkan di dalam dungeon dan
  // menimpa party dungeon, party dungeon itu dipulihkan. Tanpa party adegan: tidak berbuat apa-apa.
  function endSceneParty() {
    const st = ensureState();
    if (!st) { scenePartyBackup = null; return noActiveRun(); }
    if (st.world.partyContext !== "SCENE") {
      return { ok: true, unchanged: true, activeParty: (st.world.activeParty || []).slice(), partyContext: st.world.partyContext };
    }
    const backup = scenePartyBackup;
    scenePartyBackup = null;
    if (backup && PARTY_DUNGEON_MAP_TYPES.includes(st.world.locationType)) {
      const res = setActiveParty(backup, "DUNGEON");
      if (!res.needCompanion) return res;
      // Semua companion party itu sudah tidak ada: Sora tetap di dalam dungeon sendirian.
      applyParty(st, ["sora"], "DUNGEON");
      save();
      refreshHUD();
      return { ok: true, activeParty: ["sora"], partyContext: "DUNGEON", skipped: res.skipped };
    }
    return resetParty();
  }

  // Party dungeon bubar (keluar portal, kalah, mundur, pindah ke peta bukan dungeon). Tanpa simpan.
  function disbandDungeonParty(st) {
    if (st.world.partyContext !== "DUNGEON") return false;
    scenePartyBackup = null;
    applyParty(st, ["sora"], null);
    return true;
  }

  // Penginapan (kota atau desa, P0 v3.6 Bab 9.2): bayar TOWN_SERVICES.inn.cost (Zona 1: 35), lalu HP/FP penuh
  // roster hidup, ailment hilang, companion KO pulih (Mode Standar saja). TIDAK mengubah hari dan TIDAK
  // mengubah Stress. Koin kurang = ditolak tanpa perubahan apa pun.
  function restAtTown() {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (!isServiceAvailable("inn")) return serviceUnavailable();
    const inn = getTownService("inn");
    const cost = Math.max(0, Math.floor(Number(inn.cost) || 0));
    if ((Number(st.world.coins) || 0) < cost) {
      playSfx("fail");
      return { ok: false, cost, message: "Koin tidak cukup untuk menginap (butuh " + cost + " Koin)." };
    }
    st.world.coins -= cost;
    // Penginapan hanya ada di kota/desa. Desa tetap VILLAGE; hub kota lama (locationType belum aman,
    // mis. sesudah goto TOWN dari naskah) dianggap TOWN seperti sebelumnya.
    if (!SAFE_LOCATION_TYPES.includes(st.world.locationType)) st.world.locationType = "TOWN";

    restoreRecruitedVitals(st);

    autoRefillPouch();
    playSfx("heal");
    save();
    refreshHUD();
    return {
      ok: true,
      spent: cost,
      coins: st.world.coins,
      day: st.world.day,
      dateStr: getDateString(st.world.day),
      message: "Beristirahat di penginapan (-" + cost + " Koin). HP dan FP party pulih penuh."
    };
  }

  // Pos istirahat (CAMP): berlaku hanya bila peta yang sedang dibuka Roaming punya objek CAMP yang tampil.
  // Hanya membaca Roaming.getState() dan AeternaMaps.
  function isCampMap(st) {
    try {
      const R = global.Roaming;
      const rs = R && typeof R.getState === "function" ? R.getState() : null;
      const maps = global.AeternaMaps;
      const src = rs && rs.active && maps && isPlainObject(maps[rs.mapId]) ? maps[rs.mapId] : null;
      const on = (key) => isFlagOn(st.flags && st.flags[key]);
      return Boolean(src && Array.isArray(src.objects) && src.objects.some((o) =>
        o && (o.kind || o.type) === "CAMP" && (!o.showFlag || on(o.showFlag)) && (!o.hideFlag || !on(o.hideFlag))));
    } catch (_) {
      return false;
    }
  }

  function rejectWithoutCamp() {
    return { ok: false, message: "Tidak ada pos istirahat di peta ini." };
  }

  // Pouch diisi dari tas di pos istirahat, gratis. Lokasi, waktu, dan hari tidak berubah.
  function refillAtCamp() {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (!isCampMap(st)) return rejectWithoutCamp();
    return refillPouchFromBag(st);
  }

  // Istirahat berbayar di pos istirahat: biaya dan pemulihan sama dengan restAtTown, tetapi locationType, waktu,
  // dan hari TIDAK berubah. Koin kurang = ditolak tanpa perubahan apa pun.
  function restAtCamp() {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (!isCampMap(st)) return rejectWithoutCamp();
    const quote = getInnQuote();
    if (!quote.canAfford) {
      playSfx("fail");
      return { ok: false, cost: quote.cost, message: quote.available ? "Koin tidak cukup untuk beristirahat (butuh " + quote.cost + " Koin)." : quote.message };
    }
    st.world.coins -= quote.cost;
    restoreRecruitedVitals(st);
    refillPouchFromBag(st);
    playSfx("heal");
    save();
    refreshHUD();
    return {
      ok: true,
      spent: quote.cost,
      coins: st.world.coins,
      message: "Beristirahat di pos (-" + quote.cost + " Koin). HP dan FP party pulih penuh."
    };
  }

  // PE-5b: penawaran penginapan untuk kotak konfirmasi UI (biaya dari TOWN_SERVICES.inn.cost, sama
  // dengan restAtTown). HANYA MEMBACA: tidak mengubah koin, HP/FP, hari, atau save.
  // { ok, available, name, cost, coins, canAfford, message }
  function getInnQuote() {
    const st = ensureState();
    if (!st) return Object.assign(noActiveRun(), { available: false, cost: 0, coins: 0, canAfford: false });
    const inn = getTownService("inn");
    const available = isServiceAvailable("inn") || Boolean(inn && isCampMap(st));
    const cost = Math.max(0, Math.floor(Number(inn && inn.cost) || 0));
    const coins = Math.max(0, Math.floor(Number(st.world.coins) || 0));
    const canAfford = available && coins >= cost;
    let message = "Menginap: " + cost + " Koin.";
    if (!available) message = serviceUnavailable().message;
    else if (!canAfford) message = "Koin tidak cukup untuk menginap (butuh " + cost + " Koin).";
    return { ok: available, available, name: (inn && inn.name) || "Penginapan", cost, coins, canAfford, message };
  }

  // Pemulihan bersama restAtTown & restStory. Mode Standar: companion KO dihidupkan lagi (perilaku lama).
  // Mode Aeterna: hanya yang masih hidup yang pulih; alive:false (gugur permanen, N34) dilewati.
  // Ailment yang tersimpan di roster (bila ada) ikut dibersihkan.
  function restoreRecruitedVitals(st) {
    Object.keys(st.roster).forEach((cid) => {
      const c = st.roster[cid];
      if (!c.recruited) return;
      if (c.alive || st.meta.mode === "STANDARD") {
        c.alive = true;
        syncCharacterVitals(cid, true);
        if (Array.isArray(c.ailments)) c.ailments = [];
      }
    });
  }

  // Hari yang benar-benar bertambah. onceKey = flag penanda perintah naskah ini: hari dan penandanya tersimpan bersamaan, jadi
  // adegan yang diulang (aplikasi ditutup sebelum adegannya selesai) tidak menambah hari lagi.
  function claimDays(st, n, onceKey) {
    if (!onceKey) return n;
    if (st.flags[onceKey]) return 0;
    st.flags[onceKey] = true;
    return n;
  }

  // Istirahat dari adegan cerita: gratis. HP/FP penuh roster hidup, ailment hilang, companion KO pulih
  // (Standar saja), hari dunia bertambah `days` (bawaan 1). SATU-SATUNYA jalan hari bertambah.
  // Waktu dunia kembali ke "DAY" (D78).
  // Tidak memindah lokasi dan tidak mengisi pouch.
  // onceKey (opsional): lihat claimDays.
  function restStory(days, onceKey) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const n = claimDays(st, days === undefined || days === null ? 1 : Math.max(0, Math.floor(Number(days) || 0)), onceKey);
    restoreRecruitedVitals(st);
    st.world.timeOfDay = "DAY";
    st.world.day = Math.max(1, Math.floor(Number(st.world.day) || 1)) + n;
    playSfx("heal");
    save();
    refreshHUD();
    return { ok: true, day: st.world.day, daysAdded: n, dateStr: getDateString(st.world.day) };
  }

  // Daftar id karakter yang boleh dipilih masuk party: sudah direkrut dan masih hidup.
  function getPartyCandidates() {
    const st = ensureState();
    if (!st) return [];
    return Object.keys(st.roster).filter((cid) => st.roster[cid].recruited && st.roster[cid].alive);
  }

  // P0 v3.6 Bab 2.2 butir 6 (N34): gugur permanen berlaku hanya di Mode Aeterna (kode: IRONMAN)
  // DAN setelah flag cerita PERMADEATH_ANNOUNCED menyala. Selain itu perilaku sama dengan Standar.
  // Satu sumber syarat juga untuk "HP Sora 0 mengakhiri run" (PE-1 bagian B).
  function isCompanionPermadeathActive() {
    const st = ensureState();
    if (!st) return false;
    const mode = String(st.meta && st.meta.mode || "").toUpperCase();
    return (mode === "IRONMAN" || mode === "AETERNA") && Boolean(st.flags && st.flags.PERMADEATH_ANNOUNCED);
  }

  // D46: di Zona 1 (world.zone = 1) companion HP 0 hanya KO, juga di Mode Aeterna setelah
  // PERMADEATH_ANNOUNCED. Gugur permanen hanya bila world.zone >= 2.
  function isZoneOneKoOnly(st) {
    return getData().helpers.clampZone(st.world && st.world.zone) < 2;
  }

  // Laga yang sedang berjalan (Tempur.getState().sessionId), atau null: tidak ada laga atau hasilnya sudah keluar.
  function runningBattleId() {
    try {
      const T = global.Tempur;
      const b = T && typeof T.getState === "function" ? T.getState() : null;
      return b && b.active && b.phase !== "ENDED" && b.sessionId !== undefined ? b.sessionId : null;
    } catch (_) {
      return null;
    }
  }

  // Companion yang gugur permanen di laga terakhir: { battleId, order (activeParty sebelum yang pertama gugur),
  // ids }. Hanya di memori; dipakai undoCompanionFallen.
  let battleFallen = null;

  // Satu-satunya penulis status gugur companion. Dipanggil Tempur saat HP companion mencapai 0.
  // Sora tidak lewat sini: kematian Sora di Mode Aeterna ditangani applyBattleResult (DEFEAT).
  // Selama laga berjalan gugurnya masih bisa dibatalkan, jadi pesannya ditampilkan Tempur di akhir laga.
  function markCompanionFallen(charId) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const c = st.roster[charId];
    if (!c || charId === "sora") return { ok: false, permanent: false, message: "Bukan companion." };
    if (!isCompanionPermadeathActive() || isZoneOneKoOnly(st)) {
      // Standar / Aeterna sebelum pengumuman / Zona 1 (D46): KO biasa. Pulih lewat penginapan,
      // istirahat cerita, Safe Spot, atau pemulihan setelah kalah.
      return { ok: true, permanent: false };
    }
    if (c.alive === false) return { ok: true, permanent: true, already: true };

    const battleId = runningBattleId();
    if (battleId !== null) {
      if (!battleFallen || battleFallen.battleId !== battleId) {
        battleFallen = { battleId, order: (st.world.activeParty || []).slice(), ids: [] };
      }
      battleFallen.ids.push(charId);
    }

    c.alive = false;
    c.hp = 0;
    st.world.activeParty = (st.world.activeParty || []).filter((id) => id !== charId);
    if (!st.world.activeParty.length && st.roster.sora && st.roster.sora.alive) {
      st.world.activeParty = ["sora"];
    }
    save();
    refreshHUD();
    if (battleId === null) notifyUI(c.name + " gugur. Ia tidak akan kembali.", "danger");
    return { ok: true, permanent: true, charId };
  }

  // Batalkan gugur permanen yang terjadi di laga yang SEDANG berjalan (Barang Kebangkitan). Hanya dipanggil Tempur.
  // Companion hidup lagi di urutan party semula; HP dan FP dari Tempur (syncBattleVitals), minimal 1. Save ditulis.
  function undoCompanionFallen(charId) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const c = st.roster[charId];
    const battleId = runningBattleId();
    if (!c || c.alive !== false || battleId === null || !battleFallen || battleFallen.battleId !== battleId ||
        !battleFallen.ids.includes(charId)) {
      return { ok: false, message: "Hanya untuk companion yang gugur di laga yang sedang berjalan." };
    }
    battleFallen.ids = battleFallen.ids.filter((id) => id !== charId);
    c.alive = true;
    c.hp = Math.max(1, Math.round(Number(c.hp) || 0));
    const now = st.world.activeParty || [];
    st.world.activeParty = battleFallen.order.filter((id) => id === charId || now.includes(id));
    save();
    refreshHUD();
    return { ok: true, charId };
  }

  // Stress dibekukan (P0 v3.6): Stress selalu 0 di Zona 1. Tidak mengubah apa pun.
  function adjustStress() {
    return { ok: true, frozen: true };
  }

  // Run Mode Aeterna berakhir: save dihapus dan state dikosongkan agar tidak ada jalur yang menulis lagi.
  function endIronmanRun(st) {
    st.roster.sora.alive = false;
    st.roster.sora.hp = 0;
    deleteSave();
    currentState = null;
    scenePartyBackup = null;
    notifyUI("IRONMAN FALLEN — Perjalanan berakhir permanen.", "danger");
    return { ok: true, message: "IRONMAN FALLEN — Perjalanan berakhir permanen.", gameOver: true, mode: "IRONMAN" };
  }

  // ENEMY_DEFEATED untuk tiap musuh yang dikalahkan (hanya saat WIN).
  // result.defeatedSpecies (PE-7, urutan sama dengan defeatedArchetypes) dipakai bila ada. speciesId
  // DITEBAK dari archetype + zona hanya bila defeatedSpecies tidak ada — dan hanya bila tepat satu spesies
  // MOB zona itu memakai archetype tersebut, tidak pernah di pertempuran bos (bos tidak ditebak).
  function emitDefeatEvents(st, D, res) {
    const zone = Number(res.zone) || Number(st.world.zone) || 1;
    const archs = Array.isArray(res.defeatedArchetypes) ? res.defeatedArchetypes : [];
    if (Array.isArray(res.defeatedSpecies)) {
      const n = Math.max(res.defeatedSpecies.length, archs.length);
      for (let i = 0; i < n; i++) {
        const sp = res.defeatedSpecies[i];
        const speciesId = typeof sp === "string" ? sp : (sp && sp.speciesId) || null;
        const spDef = speciesId && D.MONSTER_SPECIES ? D.MONSTER_SPECIES[speciesId] : null;
        const archetypeId = (sp && typeof sp === "object" && sp.archetypeId) || (spDef && spDef.archetypeId) || archs[i] || null;
        const evt = { archetypeId: archetypeId, zone: zone };
        if (speciesId) evt.speciesId = speciesId;
        emitEvent("ENEMY_DEFEATED", evt);
      }
      return;
    }
    const isBossBattle = Boolean(res.bossClearedId);
    archs.forEach((archetypeId) => {
      const evt = { archetypeId: archetypeId || null, zone: zone };
      if (!isBossBattle && archetypeId) {
        const guess = guessSpeciesId(D, archetypeId, zone);
        if (guess) evt.speciesId = guess;
      }
      emitEvent("ENEMY_DEFEATED", evt);
    });
  }

  // Tebakan lama (hanya bila hasil tempur tanpa defeatedSpecies): satu-satunya spesies MOB di zona itu dengan archetype yang sama.
  function guessSpeciesId(D, archetypeId, zone) {
    const table = D.MONSTER_SPECIES || {};
    const hits = Object.keys(table).filter((k) => {
      const s = table[k];
      return s && s.archetypeId === archetypeId && Number(s.zone) === Number(zone) &&
        String(s.role || "MOB").toUpperCase() === "MOB";
    });
    return hits.length === 1 ? hits[0] : null;
  }

  // D52: pemulihan setelah kalah biasa. Roster yang direkrut dan masih hidup (termasuk KO); companion yang
  // gugur permanen (alive:false di luar Mode Standar) dilewati, sama dengan restoreRecruitedVitals.
  function recoverAfterDefeat(st) {
    const out = [];
    Object.keys(st.roster).forEach((cid) => {
      const c = st.roster[cid];
      if (!c || !c.recruited) return;
      if (c.alive === false && st.meta.mode !== "STANDARD") return;
      c.alive = true;
      const d = getDerivedStats(cid);
      c.maxHp = d.maxHp;
      c.maxFp = d.maxFp;
      c.hp = Math.max(1, Math.ceil((Number(c.maxHp) || 0) * 0.5));
      c.fp = Math.max(1, Math.ceil((Number(c.maxFp) || 0) * 0.5));
      if (Array.isArray(c.ailments)) c.ailments = [];
      out.push(cid);
    });
    return out;
  }

  // PE-10a (Ulangi pertarungan): keadaan party sebelum laga. Hanya HP, FP, KO, dan ailment anggota activeParty
  // serta isi pouch. Tidak menulis save.
  function takeBattleSnapshot() {
    const st = ensureState();
    if (!st) return null;
    const members = {};
    (st.world.activeParty || []).forEach((cid) => {
      const c = st.roster[cid];
      if (c) members[cid] = { hp: c.hp, fp: c.fp, alive: c.alive, ailments: Array.isArray(c.ailments) ? JSON.parse(JSON.stringify(c.ailments)) : c.ailments };
    });
    return { members, pouch: Object.assign({}, st.inventory.pouch) };
  }

  function restoreBattleSnapshot(snap) {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (!snap || !snap.members || !snap.pouch) return { ok: false, message: "Snapshot tempur tidak sah." };
    Object.keys(snap.members).forEach((cid) => {
      if (st.roster[cid]) Object.assign(st.roster[cid], JSON.parse(JSON.stringify(snap.members[cid])));
    });
    st.inventory.pouch = Object.assign({}, snap.pouch);
    refreshHUD();
    return { ok: true };
  }

  // Isi panel hasil (P0 3.2): { exp, coins, items:[{id,name,qty,icon,grade}], leftBehind:[{name,qty}],
  // sora:{lv,exp,expNext} }. exp = yang benar-benar diterima Sora. Barang yang sama dijumlahkan.
  function newBattleSummary() {
    return { exp: 0, coins: 0, items: [], leftBehind: [], sora: null };
  }

  function addToSummary(list, entry, key) {
    const same = list.find((e) => e[key] === entry[key] && !e.grade && !entry.grade);
    if (same) same.qty += entry.qty;
    else list.push(Object.assign({}, entry));
  }

  function soraExpState(st) {
    const s = st.roster.sora;
    return { lv: s.lv, exp: s.exp, expNext: s.lv >= MAX_LEVEL ? 0 : expToNextLevel(s.lv) };
  }

  // Satu ringkasan untuk beberapa laga (gelombang Trap Zone), menurut urutan.
  function mergeBattleSummaries(list) {
    const out = newBattleSummary();
    (Array.isArray(list) ? list : []).forEach((s) => {
      if (!s) return;
      out.exp += s.exp;
      out.coins += s.coins;
      s.items.forEach((e) => addToSummary(out.items, e, "id"));
      s.leftBehind.forEach((e) => addToSummary(out.leftBehind, e, "name"));
      out.sora = s.sora;
    });
    return out;
  }

  function applyBattleResult(result) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const res = result || {};

    // Duel (PE-8a butir 4): tanpa EXP, koin, drop, event quest, dan akibat kalah. HP/FP sudah dikembalikan
    // Tempur. Hanya softLose (bila ada) yang diterapkan: HP 0 anggota party naik ke 1.
    if (res.duel === true) {
      let softLose = false;
      if (res.outcome === "DEFEAT" && res.softLose) {
        softLose = true;
        (st.world.activeParty || []).forEach((cid) => {
          const c = st.roster[cid];
          if (c && c.alive !== false && (Number(c.hp) || 0) <= 0) c.hp = 1;
        });
      }
      save();
      refreshHUD();
      const msg = res.outcome === "WIN" ? "Duel dimenangkan." : (res.outcome === "DEFEAT" ? "Duel berakhir dengan kekalahan." : "Duel berakhir.");
      return { ok: true, duel: true, message: msg, gameOver: false, softLose };
    }

    if (res.outcome === "DEFEAT") {
      const permadeath = isCompanionPermadeathActive();
      const soraHp = Math.max(0, Number(st.roster.sora && st.roster.sora.hp) || 0);

      // Kalah lunak (adegan/encounter softLose): HP anggota party yang 0 naik ke 1, tanpa akibat lain.
      // Pengecualian: Aeterna + PERMADEATH_ANNOUNCED + HP Sora 0 tetap mengakhiri run.
      if (res.softLose) {
        if (permadeath && soraHp <= 0) return endIronmanRun(st);
        (st.world.activeParty || []).forEach((cid) => {
          const c = st.roster[cid];
          if (c && c.alive !== false && (Number(c.hp) || 0) <= 0) c.hp = 1;
        });
        save();
        refreshHUD();
        return { ok: true, message: "Kalah, tetapi cerita berlanjut.", gameOver: false, softLose: true };
      }

      // Aturan Ironman (PE-1 B): HP Sora 0 mengakhiri run hanya setelah PERMADEATH_ANNOUNCED menyala.
      // Sebelum flag, kalah di Mode Aeterna diperlakukan persis seperti Mode Standar (save tidak dihapus).
      if (permadeath) return endIronmanRun(st);

      // Kalah biasa (D52; Mode Standar dan Aeterna sebelum flag): HP & FP roster hidup = 50% maksimal
      // (dibulatkan ke atas, minimal 1), ailment hilang, companion KO ikut pulih. Tanpa denda: koin, barang,
      // material, EXP, dan hari tidak berubah; pouch tidak diisi. Lokasi, posisi, dan party TIDAK diubah di
      // sini: pemindahan ke titik aman (getDefeatPoint) dilakukan pemanggil (Roaming).
      const recovered = recoverAfterDefeat(st);
      save();
      refreshHUD();
      return {
        ok: true,
        message: "Tumbang — party dipulihkan sebagian.",
        gameOver: false,
        defeatRecovered: true,
        recovered
      };
    }

    if (res.outcome === "WIN") {
      const soraDerived = getDerivedStats("sora");
      const coinsEarned = Math.round((Number(res.coinsTotal) || 0) * soraDerived.coinDropMult);
      st.world.coins += coinsEarned;

      const isParty = typeof res.isPartyBattle === "boolean" ? res.isPartyBattle : st.world.activeParty.length > 1;
      const expResult = addExp(Number(res.expTotal) || 0, isParty, st.world.zone);
      let materialCount = 0;
      let bossJustCleared = null;
      const leftBehind = [];
      const summary = newBattleSummary();
      summary.exp = (expResult.gains.sora && expResult.gains.sora.expGained) || 0;
      summary.coins = coinsEarned;
      const leave = (name, qty) => {
        leftBehind.push(name + (qty ? " x" + qty : ""));
        addToSummary(summary.leftBehind, { name, qty: qty || 1 }, "name");
      };

      // Proses Drops: yang muat di tas masuk, sisanya tertinggal (material selalu muat).
      if (Array.isArray(res.drops)) {
        const limits = getBagLimits();
        res.drops.forEach((drop) => {
          if (!drop) return;
          if (drop.type === "material" && drop.id) {
            const q = Math.max(1, Math.floor(Number(drop.qty) || 1));
            st.inventory.materials[drop.id] = (Number(st.inventory.materials[drop.id]) || 0) + q;
            materialCount += q;
            addToSummary(summary.items, { id: drop.id, name: D.helpers.getMaterialName(drop.id), qty: q, icon: drop.id }, "id");
            emitEvent("MATERIAL_GATHERED", { id: drop.id, qty: q });
          } else if (drop.type === "unappraised") {
            // drop.always (relik mini bos): selalu masuk walau tas penuh.
            if (drop.always || getGearSlotsUsed(st) < limits.gearSlots) {
              addUnappraised(drop.zone || st.world.zone, drop.minGrade || "RARE", drop.name);
              const u = st.inventory.unappraised[st.inventory.unappraised.length - 1];
              if (u) summary.items.push({ id: u.uid, name: u.name, qty: 1, icon: "" });
            } else {
              leave(drop.name || RELIC_NAME);
            }
          } else if (drop.type === "gear") {
            const g = drop.item || createGearItem(drop);
            if (getGearSlotsUsed(st) < limits.gearSlots) {
              st.inventory.gearBag.push(g);
              summary.items.push({ id: g.uid, name: cleanGearName(g.name) || "Perlengkapan", qty: 1, icon: g.subtype, grade: g.grade });
            } else {
              leave(cleanGearName(g.name) || "Perlengkapan");
            }
          } else if (drop.type === "consumable" && drop.id) {
            const q = Math.max(1, Math.floor(Number(drop.qty) || 1));
            const have = Math.max(0, Math.floor(Number(st.inventory.bag[drop.id]) || 0));
            const fit = Math.max(0, Math.min(q, limits.perConsumable - have));
            if (fit > 0) {
              st.inventory.bag[drop.id] = have + fit;
              addToSummary(summary.items, { id: drop.id, name: itemLabel(drop.id), qty: fit, icon: drop.id }, "id");
            }
            if (fit < q) leave(itemLabel(drop.id), q - fit);
          }
        });
      }

      // Proses Boss / Extra Boss / Dungeon Cleared
      if (res.bossClearedId) {
        const bid = res.bossClearedId;
        if (!st.world.clearedDungeons.includes(bid)) {
          st.world.clearedDungeons.push(bid);
          bossJustCleared = bid;
          awardMiniDungeonSp(st, bid);
          // Bonus +1 SP (Skill Book) untuk Boss Labirin & Extra Boss pertama kali (P2 Bab 1.4 & P3 Bab 3.2)
          if (D.LABYRINTH_BOSSES[bid] || D.EXTRA_BOSSES[bid]) {
            st.roster.sora.sp += 1;
            notifyUI("Tonggak Boss tercapai! +1 SP Bonus untuk Sora.", "success");
          }
          if (D.LABYRINTH_BOSSES[bid]) {
            const clearedZone = D.LABYRINTH_BOSSES[bid].zone;
            if (clearedZone < 10) {
              const nextFloor = clearedZone * 10 + 1;
              if (st.world.highestFloor < nextFloor) st.world.highestFloor = nextFloor;
            }
          }
        }
        if (st.world.activeDossier && st.world.activeDossier.bossId === bid) {
          st.world.activeDossier = null;
        }
      }

      // Event quest (PE-4a): satu ENEMY_DEFEATED per musuh yang kalah, lalu BOSS_CLEARED (hanya clear pertama).
      emitDefeatEvents(st, D, res);
      if (bossJustCleared) emitEvent("BOSS_CLEARED", bossClearedPayload(bossJustCleared));

      save();
      refreshHUD();
      let winMsg = "Menang! +" + (Number(res.expTotal) || 0) + " EXP, +" + coinsEarned + " Koin" +
        (materialCount > 0 ? ", +" + materialCount + " Material" : "");
      if (leftBehind.length) {
        winMsg += ". Tas penuh, tertinggal: " + leftBehind.join(", ");
      }
      summary.sora = soraExpState(st);
      return { ok: true, message: winMsg, coinsEarned, expResult, leftBehind, summary };
    }

    // FLEE
    save();
    refreshHUD();
    return { ok: true, message: "Berhasil melarikan diri dari pertempuran.", fled: true };
  }

  /* --------------------------------------------------------------------------
   * PE-1: Sistem satu-satunya penulis state — Loot, Tas, HP, Objek Peta, Lokasi
   * -------------------------------------------------------------------------- */
  const LOOT_SOURCES = ["CHEST", "MATERIAL", "SCRIPT", "QUEST", "BOSS"];

  // Pengirim event quest (PE-4a): diteruskan ke recordEvent. Galat di pencatat tidak boleh memutus alur.
  function emitEvent(type, payload) {
    try {
      recordEvent(Object.assign({}, payload || {}, { type: type }));
    } catch (err) {
      if (global.console) console.warn("[Sistem.recordEvent] gagal:", type, err);
    }
  }

  function getBagLimits() {
    const D = getData();
    const L = D.BAG_LIMITS || {};
    return {
      perConsumable: Math.max(0, Math.floor(Number(L.perConsumable) || 10)),
      gearSlots: Math.max(0, Math.floor(Number(L.gearSlots) || 12))
    };
  }

  // Slot gear tas = gear di gearBag + relik belum dinilai.
  function getGearSlotsUsed(st) {
    return (st.inventory.gearBag || []).length + (st.inventory.unappraised || []).length;
  }

  function itemLabel(id) {
    const D = getData();
    return (D.CONSUMABLES[id] && D.CONSUMABLES[id].name) || id;
  }

  function isBattleActive() {
    try {
      return Boolean(global.Tempur && typeof global.Tempur.getState === "function" && global.Tempur.getState().active);
    } catch (_) {
      return false;
    }
  }

  // [{id, qty}] | {id: qty} | ["id"] → [{id, qty}] (qty bulat >= 1), digabung per id.
  function normalizeQtyList(list) {
    const out = {};
    const add = (id, qty) => {
      if (!id) return;
      const q = Math.max(1, Math.floor(Number(qty) || 1));
      out[id] = (out[id] || 0) + q;
    };
    if (Array.isArray(list)) {
      list.forEach((it) => {
        if (typeof it === "string") add(it, 1);
        else if (it && it.id) add(it.id, it.qty !== undefined ? it.qty : it.count);
      });
    } else if (list && typeof list === "object") {
      Object.keys(list).forEach((k) => add(k, list[k]));
    }
    return Object.keys(out).map((id) => ({ id, qty: out[id] }));
  }

  // Pisahkan loot menjadi bagian-bagian yang sah. items ber-id "mat_..." dianggap material.
  function normalizeLoot(loot) {
    const D = getData();
    const l = loot || {};
    const items = [];
    const materials = normalizeQtyList(l.materials);
    const skipped = [];
    normalizeQtyList(l.items).forEach((it) => {
      if (/^mat_/i.test(it.id)) materials.push(it);
      else if (D.CONSUMABLES[it.id]) items.push(it);
      else skipped.push(it.id);
    });
    const gear = [];
    (Array.isArray(l.gear) ? l.gear : (l.gear ? [l.gear] : [])).forEach((g) => {
      const baseId = typeof g === "string" ? g : (g && typeof g.baseId === "string" ? g.baseId : null);
      if (baseId) gear.push(baseId);
      else skipped.push("gear?");
    });
    return {
      coins: Math.floor(Number(l.coins) || 0),
      exp: Math.max(0, Math.floor(Number(l.exp) || 0)),
      items,
      materials,
      gear,
      skipped
    };
  }

  const GRADE_LETTERS = { c: "COMMON", u: "UNCOMMON", r: "RARE", e: "EPIC", l: "LEGEND", m: "MASTER" };

  // Gear bernama (NAMED_GEAR, P0 v3.11) dari ID dasar, atau null.
  function getNamedGear(baseId) {
    const table = getData().NAMED_GEAR || {};
    return typeof baseId === "string" && Object.prototype.hasOwnProperty.call(table, baseId) ? table[baseId] : null;
  }

  // Objek gear dibuat Sistem dari ID dasar: STARTER_GEAR, lalu NAMED_GEAR (nama dan efek tetap), lalu pola
  // "<slot3>_z<zona>_<grade>_<subtipe>".
  function createGearFromBaseId(baseId) {
    const D = getData();
    if (D.STARTER_GEAR && D.STARTER_GEAR[baseId]) {
      const g = deepClone(D.STARTER_GEAR[baseId]);
      g.uid = nextUid("gear");
      return g;
    }
    const named = getNamedGear(baseId);
    if (named) {
      return createGearItem({
        baseId, name: named.name, slot: named.slot, subtype: named.subtype, zone: named.zone, grade: named.grade,
        uniqueEffect: deepClone(named.uniqueEffect)
      });
    }
    const m = /^([a-z]{3})_z(\d+)_([a-z])_([a-z_]+)$/i.exec(String(baseId || ""));
    if (!m) return null;
    const subtype = m[4].toLowerCase();
    const sub = D.GEAR_SUBTYPES[subtype];
    if (!sub) return null;
    const grade = GRADE_LETTERS[m[3].toLowerCase()] || "COMMON";
    const gradeInfo = D.helpers.getGradeInfo(grade);
    return createGearItem({
      slot: sub.slot || "weapon",
      subtype,
      zone: Number(m[2]) || 1,
      grade,
      baseId,
      rollUnique: Boolean(gradeInfo && gradeInfo.uniqueSlots > 0)
    });
  }

  function canCarryNormalized(st, n) {
    const limits = getBagLimits();
    for (let i = 0; i < n.items.length; i++) {
      const it = n.items[i];
      const have = Math.max(0, Math.floor(Number(st.inventory.bag[it.id]) || 0));
      if (have + it.qty > limits.perConsumable) return false;
    }
    if (n.gear.length && getGearSlotsUsed(st) + n.gear.length > limits.gearSlots) return false;
    return true;
  }

  // Hanya membaca: true jika SELURUH loot muat di tas (material selalu muat).
  function canCarry(loot) {
    const st = ensureState();
    if (!st) return false;
    return canCarryNormalized(st, normalizeLoot(loot));
  }

  function grantLootInternal(loot, source, opts) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const o = opts || {};
    const src = String(source || "").toUpperCase();
    const n = normalizeLoot(loot);

    // Peti tidak berisi gear di atas grade Pasar (Zona 1: tidak ada Rare dari peti, PE-3a B1), kecuali NAMED_GEAR.
    if (src === "CHEST" && n.gear.length) {
      const maxRank = getShopMaxRank();
      n.gear = n.gear.filter((baseId) => {
        if (getNamedGear(baseId)) return true;
        const g = gradeOfBaseId(baseId);
        if (g && gradeRank(g) > maxRank) { n.skipped.push(baseId); return false; }
        return true;
      });
    }

    // CHEST: tidak muat = peti tetap tertutup, tidak ada yang diambil atau hilang.
    if (src === "CHEST" && !canCarryNormalized(st, n)) {
      return { ok: false, bagFull: true, source: src, message: "Tas penuh" };
    }

    const limits = getBagLimits();
    const granted = { coins: 0, exp: 0, items: [], materials: [], gear: [] };
    const labels = []; // untuk label barang di peta (P0 5.9f): { kind, name, qty, icon, grade? }

    if (n.coins) {
      st.world.coins = Math.max(0, (Number(st.world.coins) || 0) + n.coins);
      granted.coins = n.coins;
      labels.push({ kind: "coins", name: "Koin", qty: n.coins, icon: "ui_koin" });
    }
    n.items.forEach((it) => {
      st.inventory.bag[it.id] = Math.max(0, Math.floor(Number(st.inventory.bag[it.id]) || 0)) + it.qty;
      granted.items.push({ id: it.id, qty: it.qty });
      labels.push({ kind: "item", name: itemLabel(it.id), qty: it.qty, icon: it.id });
    });
    n.materials.forEach((m) => {
      st.inventory.materials[m.id] = Math.max(0, Math.floor(Number(st.inventory.materials[m.id]) || 0)) + m.qty;
      granted.materials.push({ id: m.id, qty: m.qty });
      labels.push({ kind: "material", name: getData().helpers.getMaterialName(m.id), qty: m.qty, icon: m.id });
      // MATERIAL_GATHERED hanya untuk titik material dan peti; hadiah QUEST/SCRIPT/BOSS tidak dihitung.
      if (src === "MATERIAL" || src === "CHEST") emitEvent("MATERIAL_GATHERED", { id: m.id, qty: m.qty });
    });
    n.gear.forEach((baseId) => {
      const g = createGearFromBaseId(baseId);
      if (!g) { n.skipped.push(baseId); return; }
      st.inventory.gearBag.push(g);
      granted.gear.push(g.uid);
      labels.push({ kind: "gear", name: cleanGearName(g.name) || "Perlengkapan", qty: 1, icon: g.subtype, grade: g.grade });
    });
    if (n.skipped.length && global.console) {
      console.warn("[Sistem.grantLoot] Isian loot tidak dikenal, dilewati:", n.skipped);
    }

    // BOSS / QUEST / SCRIPT (dan MATERIAL) selalu masuk walau melebihi batas; tandai bila lewat batas.
    const overLimit = getGearSlotsUsed(st) > limits.gearSlots ||
      Object.keys(st.inventory.bag).some((k) => (Number(st.inventory.bag[k]) || 0) > limits.perConsumable);

    if (n.exp > 0) {
      addExp(n.exp, (st.world.activeParty || []).length > 1, st.world.zone); // addExp ikut menyimpan
      granted.exp = n.exp;
      labels.push({ kind: "exp", name: "EXP", qty: n.exp, icon: "" });
    }
    if (!o.silentSave) {
      save();
      refreshHUD();
    }
    return { ok: true, source: src, granted, labels, overLimit, skipped: n.skipped };
  }

  // grantLoot(loot, source) — satu pintu hadiah. source: CHEST | MATERIAL | SCRIPT | QUEST | BOSS.
  // loot: { coins?, exp?, items?: [{id, qty}], materials?: [{id, qty}], gear?: ["id dasar"] }.
  function grantLoot(loot, source) {
    const src = String(source || "").toUpperCase();
    if (LOOT_SOURCES.indexOf(src) === -1) {
      return { ok: false, message: "Sumber loot tidak dikenal: " + source };
    }
    return grantLootInternal(loot, src);
  }

  // HP satu karakter berubah sebanyak delta; tidak pernah di bawah 1 (jebakan HP tidak membunuh).
  function adjustHp(charId, delta) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const c = st.roster[charId];
    if (!c || !c.recruited || c.alive === false) return { ok: false, message: "Karakter tidak tersedia." };
    const maxHp = Math.max(1, Number(c.maxHp) || getDerivedStats(charId).maxHp || 1);
    const before = Math.max(0, Number(c.hp) || 0);
    c.hp = clamp(Math.round(before + (Number(delta) || 0)), 1, maxHp);
    save();
    refreshHUD();
    return { ok: true, charId, hp: c.hp, change: c.hp - before };
  }

  // Pulihkan party aktif yang hidup: hpPct = persen Max HP yang dipulihkan (100 = penuh),
  // fpFull = FP penuh, cleanse = ailment tersimpan dibersihkan.
  function restoreParty(opts) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const o = opts || {};
    const pct = Math.max(0, Number(o.hpPct) || 0);
    const restored = [];
    (st.world.activeParty || []).forEach((cid) => {
      const c = st.roster[cid];
      if (!c || !c.recruited || c.alive === false) return;
      const d = getDerivedStats(cid);
      c.maxHp = d.maxHp;
      c.maxFp = d.maxFp;
      if (pct > 0) c.hp = clamp(Math.round((Number(c.hp) || 0) + c.maxHp * pct / 100), 1, c.maxHp);
      if (o.fpFull) c.fp = c.maxFp;
      if (o.cleanse && Array.isArray(c.ailments)) c.ailments = [];
      restored.push(cid);
    });
    save();
    refreshHUD();
    return { ok: true, restored };
  }

  // Pakai item dari pouch (dipanggil Tempur). Menolak bila stok 0. Disimpan saat hasil tempur diterapkan.
  function consumePouchItem(itemId) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const p = st.inventory.pouch;
    const have = Math.max(0, Math.floor(Number(p[itemId]) || 0));
    if (have <= 0) return { ok: false, message: "Stok " + itemLabel(itemId) + " habis." };
    p[itemId] = have - 1;
    return { ok: true, itemId, left: p[itemId] };
  }

  // Buang dari tas: consumable (bag), gear (uid), unappraised (uid). Material tidak bisa dibuang.
  // Ditolak saat tempur berlangsung.
  function discardItem(opts) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const o = opts || {};
    const kind = String(o.kind || "").toLowerCase();
    if (isBattleActive()) return { ok: false, message: "Tidak bisa membuang barang saat tempur." };
    if (kind === "material" || /^mat_/i.test(String(o.id || ""))) {
      return { ok: false, message: "Material tidak bisa dibuang." };
    }
    if (kind === "consumable") {
      const have = Math.max(0, Math.floor(Number(st.inventory.bag[o.id]) || 0));
      if (!o.id || have <= 0) return { ok: false, message: "Barang tidak ada di tas." };
      const q = Math.min(have, Math.max(1, Math.floor(Number(o.qty) || 1)));
      st.inventory.bag[o.id] = have - q;
      save();
      refreshHUD();
      return { ok: true, kind, id: o.id, discarded: q };
    }
    if (kind === "gear" || kind === "unappraised") {
      const list = kind === "gear" ? st.inventory.gearBag : st.inventory.unappraised;
      const idx = list.findIndex((g) => g.uid === o.uid);
      if (idx === -1) return { ok: false, message: "Barang tidak ada di tas." };
      const removed = list.splice(idx, 1)[0];
      save();
      refreshHUD();
      return { ok: true, kind, uid: o.uid, discarded: removed };
    }
    return { ok: false, message: "Jenis barang tidak dikenal." };
  }

  // Objek peta terpakai (peti, titik material, jebakan, dll.), tahan simpan/muat.
  // Disimpan sebagai daftar teks "<mapId>:<objectId>" (skema v3.6).
  function usedObjectKey(mapId, objectId) {
    return String(mapId) + ":" + String(objectId);
  }

  function markObjectUsed(mapId, objectId) {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (!mapId || !objectId) return { ok: false, message: "mapId/objectId kosong." };
    if (!Array.isArray(st.world.usedObjects)) st.world.usedObjects = normalizeUsedObjects(st.world.usedObjects);
    const key = usedObjectKey(mapId, objectId);
    if (st.world.usedObjects.includes(key)) return { ok: true, already: true };
    st.world.usedObjects.push(key);
    save();
    return { ok: true };
  }

  function isObjectUsed(mapId, objectId) {
    const st = ensureState();
    if (!st || !Array.isArray(st.world.usedObjects)) return false;
    return st.world.usedObjects.includes(usedObjectKey(mapId, objectId));
  }

  // Bonus SP Sora saat mini dungeon PERTAMA kali masuk clearedDungeons (MINI_DUNGEONS.bonusSp). Dipanggil
  // tepat setelah ID-nya ditambahkan, jadi hanya sekali per save. Dungeon lain: tidak berbuat apa pun.
  function awardMiniDungeonSp(st, dungeonId) {
    const md = getMiniDungeonDef(dungeonId);
    const bonus = md ? Math.max(0, Math.floor(Number(md.bonusSp) || 0)) : 0;
    if (!bonus) return;
    st.roster.sora.sp += bonus;
    notifyUI(md.name + " ditaklukkan! +" + bonus + " SP Bonus untuk Sora.", "success");
  }

  // Isian event BOSS_CLEARED { bossId, mdId? } dari ID yang baru masuk clearedDungeons.
  function bossClearedPayload(dungeonId) {
    return getMiniDungeonDef(dungeonId) ? { bossId: dungeonId, mdId: dungeonId } : { bossId: dungeonId };
  }

  // Catat dungeon/mini dungeon selesai (mis. Mini Boss dikalahkan). Clear pertama mini dungeon memberi bonusSp.
  function markDungeonCleared(dungeonId) {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (!dungeonId) return { ok: false, message: "ID dungeon kosong." };
    if (st.world.clearedDungeons.includes(dungeonId)) return { ok: true, already: true };
    st.world.clearedDungeons.push(dungeonId);
    awardMiniDungeonSp(st, dungeonId);
    save();
    refreshHUD();
    // Event quest (PE-4a): mini dungeon membawa mdId; objective CLEAR cocok dengan bossId atau mdId.
    emitEvent("BOSS_CLEARED", bossClearedPayload(dungeonId));
    return { ok: true };
  }

  // Lokasi aktif (lantai, zona, jenis peta). Tidak menaikkan highestFloor (itu reachFloor).
  function setLocation(loc) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const D = getData();
    const l = loc || {};
    if (l.floor !== undefined) st.world.floor = clamp(Math.floor(Number(l.floor)) || 1, 1, 100);
    if (l.zone !== undefined) st.world.zone = D.helpers.clampZone(l.zone);
    if (typeof l.locationType === "string" && l.locationType) {
      st.world.locationType = l.locationType;
      // Party dungeon bubar saat keluar dari peta dungeon dengan cara apa pun (Bab 9.1).
      if (!PARTY_DUNGEON_MAP_TYPES.includes(l.locationType)) disbandDungeonParty(st);
      // Kembali ke kota (layar kota): titik lanjut = titik awal kota. Roaming yang membuka peta
      // TOWN menulis posisinya sendiri sesudah ini (Roaming.start -> setPlayerPosition).
      if (l.locationType === "TOWN") setPlayerPosition(null);
    }
    // Masuk zona aman (TOWN/VILLAGE): pouch otomatis diisi ulang dari tas (PE-3a A2, PE-5a).
    // keepPouch: pindah di dalam desa yang sama (ruangan dalam), pouch tidak diisi lagi.
    const refill = (typeof l.locationType === "string" && SAFE_LOCATION_TYPES.includes(l.locationType) && !l.keepPouch)
      ? autoRefillPouch() : null;
    save();
    refreshHUD();
    return {
      ok: true,
      message: "Lokasi: " + st.world.locationType + " L" + st.world.floor + ".",
      floor: st.world.floor,
      zone: st.world.zone,
      locationType: st.world.locationType,
      refill
    };
  }

  /* --------------------------------------------------------------------------
   * PE-5a: Kota, Desa & Warp. ID peta resmi: town_z<Z> (kota zona Z, lantai (Z-1)*10+1) dan
   * village_<F> (desa lantai F; lantai mod 10 bukan 0, 1, atau 5). Contoh Zona 1: town_z1 "Firstbell",
   * village_2..4 dan village_6..9. Warp hanya di kota/desa lantai 1, 6, 11, 16, ... (isWarpFloor).
   * -------------------------------------------------------------------------- */
  // Ruangan dalam (P0 Bab 8.2g): bagian dari desa induknya; hanya mapId dan namanya yang berbeda.
  const SAFE_ROOMS = { village_9_hall: { parentMapId: "village_9", name: "Aula Desa Lantai 9" } };

  // Info peta aman dari ID resmi ("town_z1", "village_6") atau nomor lantai. Tidak sah = null. Hanya membaca.
  // Ruangan dalam juga membawa parentMapId (desa induknya).
  function getSafeMapInfo(ref) {
    const D = getData();
    let mapType = null;
    let floor = null;
    const s = String(ref === undefined || ref === null ? "" : ref).trim();
    let m;
    const room = Object.prototype.hasOwnProperty.call(SAFE_ROOMS, s) ? SAFE_ROOMS[s] : null;
    if (room) return Object.assign(getSafeMapInfo(room.parentMapId), { mapId: s, hasWarp: false }, room);
    if (/^\d+$/.test(s)) {
      floor = Number(s);
      mapType = floor % 10 === 1 ? "TOWN" : "VILLAGE";
    } else if ((m = /^town_z(\d+)$/.exec(s))) {
      const z = Number(m[1]);
      if (z < 1 || z > 10) return null;
      mapType = "TOWN";
      floor = (z - 1) * 10 + 1;
    } else if ((m = /^village_(\d+)$/.exec(s))) {
      floor = Number(m[1]);
      mapType = "VILLAGE";
      if (floor % 10 === 1) return null; // lantai x1 adalah kota, bukan desa
    } else {
      return null;
    }
    if (!(floor >= 1 && floor <= 100)) return null;
    if (floor % 10 === 0 || floor % 10 === 5) return null; // Labirin / Dungeon L5: tanpa desa
    const zone = D.helpers.clampZone(Math.ceil(floor / 10));
    const zd = D.ZONES && D.ZONES[String(zone)];
    const isTown = mapType === "TOWN";
    return {
      mapId: isTown ? "town_z" + zone : "village_" + floor,
      mapType,
      zone,
      floor,
      name: isTown ? ((zd && zd.townName) || "Kota Zona " + zone) : "Desa Lantai " + floor,
      hasWarp: isWarpFloor(floor)
    };
  }

  // Masuk peta kota/desa (Roaming.start): locationType = jenis peta, setLocation, lalu pouch diisi dari tas.
  // Ruangan dalam, dan opts.keepPouch (keluar dari ruangan ke desanya): pouch tidak diisi lagi.
  function enterSafeMap(mapId, opts) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const info = getSafeMapInfo(mapId);
    if (!info) return { ok: false, message: "Peta kota/desa tidak dikenal: " + mapId };
    const keepPouch = Boolean(info.parentMapId || (opts && opts.keepPouch));
    const loc = setLocation({ floor: info.floor, zone: info.zone, locationType: info.mapType, keepPouch });
    return Object.assign({}, info, {
      ok: true,
      locationType: st.world.locationType,
      refill: loc.refill,
      message: "Memasuki " + info.name + "."
    });
  }

  // Titik warp terbuka (sentuh pertama kali). Aman dipanggil berulang: lantai yang sudah ada tidak ditambah lagi.
  function unlockWarp(floor) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const f = Number(floor);
    if (!isWarpFloor(f)) return { ok: false, message: "Lantai " + floor + " tidak punya titik warp." };
    if (!Array.isArray(st.world.warps)) st.world.warps = normalizeWarps(st.world.warps, st.world.highestFloor);
    const info = getSafeMapInfo(f);
    const base = { floor: f, mapId: info.mapId, name: info.name };
    if (st.world.warps.includes(f)) {
      return Object.assign(base, { ok: true, added: false, warps: st.world.warps.slice(), message: "Warp " + info.name + " sudah terdaftar." });
    }
    st.world.warps.push(f);
    st.world.warps.sort((a, b) => a - b);
    save();
    return Object.assign(base, { ok: true, added: true, warps: st.world.warps.slice(), message: "Titik warp " + info.name + " terbuka." });
  }

  // Daftar tujuan warp dari world.warps: [{ floor, mapId, name }], urut lantai. Hanya membaca.
  function getWarpList() {
    const st = ensureState();
    if (!st || !Array.isArray(st.world.warps)) return [];
    return st.world.warps
      .filter(isWarpFloor)
      .slice()
      .sort((a, b) => a - b)
      .map((f) => {
        const info = getSafeMapInfo(f);
        return { floor: f, mapId: info.mapId, name: info.name };
      });
  }

  /* --------------------------------------------------------------------------
   * PE-2: Posisi Pemain & Titik Lanjut (P0 v3.6 Bab 2.4)
   * -------------------------------------------------------------------------- */
  // Satu-satunya penulis world.position. pos null = di kota (titik awal kota zona saat ini).
  // Tidak menyimpan sendiri: pemanggil memanggil Sistem.save() sesudahnya.
  function setPlayerPosition(pos) {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (pos === null || pos === undefined) {
      st.world.position = null;
      return { ok: true, position: null };
    }
    const p = normalizePosition(pos);
    if (!p) return { ok: false, message: "Posisi tidak sah." };
    st.world.position = p;
    return { ok: true, position: Object.assign({}, p) };
  }

  // customMapId untuk Roaming.start dari mapId resmi (PE-6a): kota/desa, mini dungeon, dan peta uji
  // membawa ID-nya sendiri; lantai, dungeon L5, dan labirin cukup lantai + jenis (null).
  function customMapIdFromMapId(mapId) {
    const id = convertLegacyMapId(mapId);
    if (!id) return null;
    return /^(town_z|village_|md_z|test_)/.test(id) ? id : null;
  }

  // Konfigurasi Roaming.start untuk tombol Lanjutkan. spawn null = titik masuk peta (spawns.default).
  // atTown true = posisi null: mulai dari titik awal kota zona saat ini (layar kota).
  // Hanya membaca: tidak mengubah party, posisi, atau save.
  function getResumePoint() {
    const st = ensureState();
    if (!st) return null;
    const w = st.world;
    // PE-6a: posisi ber-ID lama dikonversi; yang tidak bisa dipetakan = mulai dari titik awal kota zona.
    const posMapId = w.position ? convertLegacyMapId(w.position.mapId) : null;
    const pos = posMapId ? Object.assign({}, w.position, { mapId: posMapId }) : null;
    if (!pos) {
      const zone = getData().helpers.clampZone(w.zone || 1);
      const minFloor = (zone - 1) * 10 + 1;
      const floor = (Number(w.floor) >= minFloor && Number(w.floor) <= minFloor + 9) ? Number(w.floor) : minFloor;
      return { atTown: true, mapType: "TOWN", floor, zone, customMapId: null, mapId: null, spawn: null };
    }
    const out = {
      atTown: false,
      mapType: pos.mapType,
      floor: pos.floor,
      zone: pos.zone,
      mapId: pos.mapId,
      customMapId: customMapIdFromMapId(pos.mapId),
      spawn: null
    };
    if (pos.mapType === "TOWN" || pos.mapType === "VILLAGE" || pos.mapType === "FLOOR") {
      out.spawn = { col: pos.col, row: pos.row, dir: pos.dir };
    } else if (pos.mapType === "LABYRINTH") {
      // Safe Spot hanya bila checkpoint tercatat di peta labirin yang sama.
      const cp = w.checkpoint;
      if (cp && convertLegacyMapId(cp.mapId) === pos.mapId && cp.spawn) {
        out.spawn = typeof cp.spawn === "string" ? cp.spawn : Object.assign({}, cp.spawn);
      }
    }
    // MINI_DUNGEON & DUNGEON_L5: titik masuk peta. Party dungeon tetap (tidak disentuh di sini).
    return out;
  }

  /* --------------------------------------------------------------------------
   * PE-8a: titik bangun setelah kalah biasa (D52)
   * -------------------------------------------------------------------------- */
  // Peta tempat pemain berada: { mapType, floor, zone, mapId }. mapRef (opsional, ID peta yang sedang
  // dibuka Roaming) dipakai bila sah: peta uji test_* tidak pernah tercatat di world.position. Tanpa mapRef:
  // world.position, lalu world.locationType + world.floor.
  function getCurrentMapRef(st, mapRef) {
    const D = getData();
    const w = st.world;
    const id = typeof mapRef === "string" && mapRef ? convertLegacyMapId(mapRef) : null;
    let m;
    if (id) {
      if (/^test_/.test(id)) {
        const maps = global.AeternaMaps;
        const src = maps && isPlainObject(maps[id]) ? maps[id] : null;
        const floor = toInt(src && src.floor, toInt(w.floor, 1, 1, 100), 1, 100);
        const type = src && MAP_TYPES.includes(src.mapType) ? src.mapType : (MAP_TYPES.includes(w.locationType) ? w.locationType : "FLOOR");
        return { mapType: type, floor, zone: D.helpers.clampZone((src && src.zone) || w.zone || D.helpers.floorToZone(floor)), mapId: id };
      }
      const safe = getSafeMapInfo(id);
      if (safe) return { mapType: safe.mapType, floor: safe.floor, zone: safe.zone, mapId: safe.mapId };
      if ((m = /^floor_(\d+)$/.exec(id))) return { mapType: "FLOOR", floor: Number(m[1]), zone: D.helpers.floorToZone(m[1]), mapId: id };
      if ((m = /^dungeon_l(\d+)$/.exec(id))) return { mapType: "DUNGEON_L5", floor: Number(m[1]), zone: D.helpers.floorToZone(m[1]), mapId: id };
      if ((m = /^labyrinth_l(\d+)$/.exec(id))) return { mapType: "LABYRINTH", floor: Number(m[1]), zone: D.helpers.floorToZone(m[1]), mapId: id };
      if (/^md_z\d+_\d+$/.test(id)) {
        const md = (D.MINI_DUNGEONS || {})[id];
        const floor = md && Number(md.floor) ? Number(md.floor) : toInt(w.floor, 1, 1, 100);
        return { mapType: "MINI_DUNGEON", floor, zone: D.helpers.floorToZone(floor), mapId: id };
      }
    }
    const pos = w.position;
    if (pos && MAP_TYPES.includes(pos.mapType)) {
      const posId = convertLegacyMapId(pos.mapId);
      if (posId && posId !== id) return getCurrentMapRef(st, posId);
      return { mapType: pos.mapType, floor: toInt(pos.floor, 1, 1, 100), zone: D.helpers.clampZone(pos.zone), mapId: posId };
    }
    const floor = toInt(w.floor, 1, 1, 100);
    const type = MAP_TYPES.includes(w.locationType) ? w.locationType : "TOWN";
    return { mapType: type, floor, zone: D.helpers.floorToZone(floor), mapId: null };
  }

  // Tujuan Zona Lantai F: lantai berakhiran 1 atau 5 = kota zona; 2-4 dan 6-9 = desa lantai itu.
  function floorSafeDestination(floor) {
    const D = getData();
    const f = Math.max(1, Math.min(100, Math.floor(Number(floor) || 1)));
    const d = f % 10;
    const info = (d === 1 || d === 5 || d === 0)
      ? getSafeMapInfo("town_z" + D.helpers.floorToZone(f))
      : getSafeMapInfo("village_" + f);
    const safe = info || getSafeMapInfo("town_z" + D.helpers.floorToZone(f));
    return { mapType: safe.mapType, floor: safe.floor, zone: safe.zone, mapId: safe.mapId, spawn: "default" };
  }

  // Nama titik muncul pertama yang ada di peta mapId (AeternaMaps); tidak ada = "default".
  function pickMapSpawn(mapId, names) {
    const maps = global.AeternaMaps;
    const src = maps && isPlainObject(maps[mapId]) ? maps[mapId] : null;
    const spawns = src && isPlainObject(src.spawns) ? src.spawns : {};
    for (let i = 0; i < names.length; i++) {
      if (isPlainObject(spawns[names[i]])) return names[i];
    }
    return "default";
  }

  // D52: konfigurasi Roaming.start untuk titik bangun setelah kalah biasa, dari peta tempat tempur terjadi.
  // HANYA MEMBACA. Hasil: { mapType, floor, zone, mapId, spawn }.
  //   FLOOR lantai x2-x4, x6-x9 -> village_<F>; x1 dan x5 -> town_z<zona>.
  //   MINI_DUNGEON -> tujuan Zona Lantai lantainya. DUNGEON_L5 -> floor_<F> titik from_dungeon.
  //   LABYRINTH -> floor_<F-1> titik before_stairs / from_above / default. test_* -> peta uji itu, default.
  //   TOWN / VILLAGE -> peta itu sendiri, titik default. Ruangan dalam -> desa induknya, titik default.
  function getDefeatPoint(mapRef) {
    const st = ensureState();
    if (!st) return null;
    const D = getData();
    const cur = getCurrentMapRef(st, mapRef);
    if (cur.mapId && /^test_/.test(cur.mapId)) {
      return { mapType: cur.mapType, floor: cur.floor, zone: cur.zone, mapId: cur.mapId, spawn: "default", messageKey: "" };
    }
    if (cur.mapType === "DUNGEON_L5") {
      return { mapType: "FLOOR", floor: cur.floor, zone: D.helpers.floorToZone(cur.floor), mapId: "floor_" + cur.floor, spawn: "from_dungeon", messageKey: "DUNGEON_GATE" };
    }
    if (cur.mapType === "LABYRINTH") {
      const f = Math.max(1, cur.floor - 1);
      const mapId = "floor_" + f;
      return { mapType: "FLOOR", floor: f, zone: D.helpers.floorToZone(f), mapId, spawn: pickMapSpawn(mapId, ["before_stairs", "from_above"]), messageKey: "LABYRINTH_STAIRS" };
    }
    if (cur.mapType === "TOWN" || cur.mapType === "VILLAGE") {
      const safe = (cur.mapId && getSafeMapInfo(cur.mapId)) ||
        getSafeMapInfo(cur.mapType === "TOWN" ? "town_z" + D.helpers.floorToZone(cur.floor) : "village_" + cur.floor);
      if (safe) return { mapType: safe.mapType, floor: safe.floor, zone: safe.zone, mapId: safe.parentMapId || safe.mapId, spawn: "default", messageKey: safe.mapType };
    }
    // FLOOR dan MINI_DUNGEON (lantai mini dungeon dari MINI_DUNGEONS).
    const dest = floorSafeDestination(cur.floor);
    return Object.assign(dest, { messageKey: dest.mapType });
  }

  /* --------------------------------------------------------------------------
   * PE-8a: hari & populasi (hanya untuk perintah naskah, PE-4c), assist Support Gauge
   * -------------------------------------------------------------------------- */
  // world.day bertambah `days` (bilangan bulat >= 0). Tanpa pemulihan atau efek lain. onceKey: lihat claimDays.
  function skipDays(days, onceKey) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const n = claimDays(st, Math.max(0, Math.floor(Number(days) || 0)), onceKey);
    st.world.day = Math.max(1, Math.floor(Number(st.world.day) || 1)) + n;
    save();
    refreshHUD();
    return { ok: true, day: st.world.day, daysAdded: n, dateStr: getDateString(st.world.day) };
  }

  // world.timeOfDay = "DAY" | "DUSK" | "NIGHT" (D78). Hanya untuk perintah naskah setTime. Nilai lain ditolak
  // tanpa perubahan. Tidak mengubah hari, HP, atau hal lain.
  function setTimeOfDay(time) {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (!TIMES_OF_DAY.includes(time)) return { ok: false, message: "Waktu tidak sah: " + time };
    st.world.timeOfDay = time;
    save();
    return { ok: true, timeOfDay: time };
  }

  // world.population = bilangan bulat 0..10000. Nilai bukan angka ditolak tanpa perubahan.
  function setPopulation(value) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const n = Number(value);
    if (!Number.isFinite(n)) return { ok: false, message: "Populasi tidak sah: " + value };
    st.world.population = clamp(Math.floor(n), 0, 10000);
    save();
    refreshHUD();
    return { ok: true, population: st.world.population };
  }

  // ID assist RAID_ASSISTS yang semua reqFlags-nya aktif (reqFlags kosong / tidak ada = selalu tersedia).
  // HANYA MEMBACA. Urutan mengikuti tabel.
  function getAvailableAssists() {
    const st = ensureState();
    if (!st) return [];
    const table = getData().RAID_ASSISTS || {};
    return Object.keys(table).filter((id) => {
      const a = table[id];
      if (!a) return false;
      const req = Array.isArray(a.reqFlags) ? a.reqFlags : [];
      return req.every((flag) => isFlagOn(st.flags && st.flags[flag]));
    });
  }

  // Sinkron HP/FP/stance dari tempur ke roster agar HUD akurat. Tanpa simpan (hasil tempur yang menyimpan).
  function syncBattleVitals(units) {
    const st = ensureState();
    if (!st) return noActiveRun();
    (Array.isArray(units) ? units : []).forEach((u) => {
      const c = u && st.roster[u.id];
      if (!c) return;
      if (u.hp !== undefined) c.hp = Math.max(0, Math.round(Number(u.hp) || 0));
      if (u.fp !== undefined) c.fp = Math.max(0, Math.round(Number(u.fp) || 0));
      if (u.stance && u.id === "sora") c.stance = u.stance;
    });
    return { ok: true };
  }

  // Kepercayaan companion (naskah cerita). Tidak pernah di bawah 0.
  function adjustTrust(charId, delta) {
    const st = ensureState();
    if (!st) return noActiveRun();
    const c = st.roster[charId];
    if (!c || charId === "sora") return { ok: false, message: "Companion tidak dikenal." };
    c.trust = Math.max(0, (Number(c.trust) || 0) + (Number(delta) || 0));
    save();
    return { ok: true, charId, trust: c.trust };
  }

  function setActiveArc(arcId) {
    const st = ensureState();
    if (!st) return noActiveRun();
    if (!arcId || typeof arcId !== "string") return { ok: false, message: "Arc tidak valid." };
    if (st.world.activeArc === arcId) return { ok: true, unchanged: true };
    st.world.activeArc = arcId;
    save();
    return { ok: true, activeArc: arcId };
  }

  function setAutoTiming(on) {
    const st = ensureState();
    if (!st) return noActiveRun();
    st.meta.autoTiming = Boolean(on);
    save();
    return { ok: true, autoTiming: st.meta.autoTiming };
  }

  function getDateString(dayNum) {
    const d = Math.max(1, Math.floor(Number(dayNum) || 1));
    const date = new Date(START_DATE_UTC + (d - 1) * 86400000);
    const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    return date.getUTCDate() + " " + months[date.getUTCMonth()] + " " + date.getUTCFullYear() + " (Hari " + d + ")";
  }

  /* --------------------------------------------------------------------------
   * Ekspor Namespace Global window.Sistem (Patuh P0 Bab 3.2)
   * -------------------------------------------------------------------------- */
  const SistemAPI = {
    // Hanya getter: modul lain tidak bisa mengganti seluruh state (PE-1, Sistem satu-satunya penulis).
    get state() {
      return currentState;
    },

    // Kontrak Wajib P0 Bab 3.2
    newGame,
    save,
    load,
    hasSave,
    getSaveSummary,
    deleteSave,
    exportCode,
    importCode,
    getDerivedStats,
    addExp,
    autoRefillPouch,
    setFlag,
    hasFlag,
    enterZone,
    reachFloor,

    // Progresi, Stat, SP & Respec
    expToNextLevel,
    allocateStat,
    canLearnSkill,
    isSkillBranchOpen,
    canDoLessonStep,
    canTransferConsumable,
    getWearableGear,
    learnOrUpgradeSkill,
    getSkillPower,
    getSkillInfo,
    getAssistInfo,
    getSkillShield,
    getStatInfo,
    getRespecCost,
    respecCharacter,

    // Tas, Pouch & Equipment (Gudang dihapus, D34)
    getPouchStatus,
    getBagStatus,
    isSafeZone,
    touchSafeSpot,
    setCheckpoint,
    clearCheckpoint,
    forgetTestMapObjects,
    transferConsumable,
    createGearItem,
    getGearStats,
    canEquip,
    getUsableWeaponTypes,
    equipGear,
    unequipGear,
    previewEquip,
    getSoraStyleInfo,
    setSoraStance,
    setSoraLeftHand,

    // Ekonomi Kota: Pasar, Appraisal, Tempa, Reinforce, Glass Ledger
    getShopCatalog,
    getPriceQuote,
    buyConsumable,
    sellConsumable,
    buyShopGear,
    sellGear,
    sellMaterial,
    addMaterial,
    getMaterialCount,
    addUnappraised,
    appraiseItem,
    isForgeLocation,
    canForgeGear,
    forgeGear,
    getMeltQuote,
    getAppraisalOdds,
    getUniquePool,
    meltMaterial,
    meltGear,
    getReinforceCost,
    reinforceGear,
    buyMiniDungeonCoords,
    buyBossDossier,
    hireFieldService,

    // PE-3a: layanan kota & mini dungeon
    isServiceAvailable,
    isMiniDungeonVisible,

    // PE-9a-1: rahasia peta (P0 v3.11)
    canReveal,
    getPartyInsight,
    revealHidden,
    isObjectRevealed,

    // Kartu Jelajah (P0 v3.12): petak minimap Zona Lantai
    getExplored,
    markExplored,

    // Quest 3-Jalur
    startQuest,
    updateQuestProgress,
    completeQuest,
    getAvailableBoardQuests,
    getBoardMapId,
    recordEvent,
    getDungeonGateState,

    // Khusus panel TES
    devSetDungeonGate,
    devLevelUpParty,
    devUnlockMiniDungeon,
    devAddInsight,

    // Party, Kota & Hasil Tempur
    recruitCompanion,
    setActiveParty,
    getPartyCandidates,
    restAtTown,
    getInnQuote,
    refillAtCamp,
    restAtCamp,
    restStory,
    skipDays,
    setTimeOfDay,
    setPopulation,
    getAvailableAssists,
    getDefeatPoint,
    isCompanionPermadeathActive,
    markCompanionFallen,
    undoCompanionFallen,
    adjustStress,
    applyBattleResult,
    mergeBattleSummaries,
    mergeLevelUps,
    takeBattleSnapshot,
    restoreBattleSnapshot,
    getDateString,

    // PE-1: satu pintu penulisan state (loot, tas, HP, objek peta, lokasi, adegan)
    grantLoot,
    canCarry,
    adjustHp,
    restoreParty,
    consumePouchItem,
    discardItem,
    markObjectUsed,
    isObjectUsed,
    markDungeonCleared,
    setLocation,
    syncBattleVitals,
    adjustTrust,
    setActiveArc,
    setAutoTiming,
    resetParty,
    endSceneParty,

    // PE-2: save v3.6, posisi pemain & titik lanjut
    getLastLoadError,
    setPlayerPosition,
    getResumePoint,

    // PE-5a: kota, desa & warp
    getSafeMapInfo,
    enterSafeMap,
    isWarpFloor,
    unlockWarp,
    getWarpList
  };

  global.Sistem = SistemAPI;
})(typeof window !== "undefined" ? window : globalThis);
