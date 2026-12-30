/* ============================================================================
 * js/data_master.js — window.AeternaData (Menara Aeterna PWA v3.0)
 * Konversi penuh P2 (24 Node Sora, 64 Node 8 Companion, 5 Raid Assist, 15 Tag)
 * dan P3 (12 Arketipe Monster, 10 Boss Labirin, 9 Extra Boss, Gear Common-Myth)
 * Patuh mutlak P0_Kontrak_Teknis_PWA.md — Vanilla JS tanpa bundler/npm
 * ============================================================================ */
(function (global) {
  "use strict";

  const DATA = {
  "VERSION": "3.0",
  "DMG_TYPES": [
    "SLASH",
    "PIERCE",
    "BLUNT"
  ],
  "COMBAT_FLAGS": [
    "GUARD_BREAK",
    "ANTI_FLANK",
    "IGNORE_EVA"
  ],
  "AILMENTS": {
    "BLEED": {
      "id": "BLEED",
      "name": "Pendarahan",
      "dotPct": 0.08,
      "maxTurns": 3,
      "bossDotPct": 0.03,
      "blockRegen": true,
      "desc": "DoT 8% Max HP/giliran (3% pada mini bos dan bos, maks 3t), jeda regenerasi."
    },
    "POISON": {
      "id": "POISON",
      "name": "Racun",
      "dotPct": 0.07,
      "bossDotPct": 0.03,
      "defPct": -0.1,
      "maxTurns": 3,
      "desc": "DoT 7% Max HP/giliran (3% pada mini bos dan bos) + DEF -10% (maks 3t)."
    },
    "BLIND": {
      "id": "BLIND",
      "name": "Buta",
      "missPct": 25,
      "maxTurns": 2,
      "desc": "Serangan 25% lebih sering meleset (2 giliran)."
    },
    "WOUNDED": {
      "id": "WOUNDED",
      "name": "Luka Dalam",
      "atkPct": -0.15,
      "healRecvPct": -0.25,
      "maxTurns": 2,
      "desc": "ATK -15% & efektivitas Heal diterima -25% (2t)."
    },
    "BROKEN": {
      "id": "BROKEN",
      "name": "Pertahanan Hancur",
      "turns": 1,
      "avShiftPct": 15,
      "dmgTakenMult": 1.4,
      "cancelTelegraph": true,
      "desc": "Break Gauge = 0: 1t, AV +15%, batal Telegraph, terima damage 1.40x."
    }
  },
  "EFFECT_PRIMITIVES": [
    "DMG",
    "BREAK",
    "CANCEL_TELEGRAPH",
    "AV_SHIFT",
    "BUFF",
    "DEBUFF",
    "HEAL",
    "SHIELD",
    "AILMENT",
    "CLEANSE",
    "DISPEL",
    "RESOURCE",
    "GUARD_COVER",
    "COUNTER",
    "PARRY_MOD",
    "STANCE_STYLE",
    "FIELD_MOD",
    "PASSIVE_HOOK"
  ],
  "QTE_CONFIG": {
    "missMult": 1.0,
    "goodMult": 1.15,
    "perfectMult": 1.3,
    "autoTimingMult": 1.1,
    "patterns": [
      "SINGLE",
      "DOUBLE",
      "TRIPLE",
      "HOLD_RELEASE"
    ]
  },
  "DYNAMIC_SCALING": {
    "1": 1.0,
    "2": 1.55,
    "3": 2.05,
    "4": 2.5
  },
  "SOLO_TEMPO": {
    "spdPct": 15
  },
  // Bertahan (P0 10.17): berlaku sampai giliran berikutnya. windowMs = tambahan jendela tangkis.
  "GUARD_CONFIG": {
    "dmgTakenMult": 0.60,
    "windowMs": 25,
    "fp": 1
  },
  // Kalimat layar Mundur (P0 6.1), menurut Sistem.getDefeatPoint().messageKey. {kota} = ZONES[z].townName.
  "DEFEAT_TEXTS": {
    "VILLAGE": "Aku siuman di kamar penginapan desa. Napasku mulai teratur lagi.",
    "TOWN": "Aku sudah kembali di Kota {kota}. Sebaiknya aku periksa perlengkapanku.",
    "DUNGEON_GATE": "Aku membuka mata di depan gerbang Dungeon. Aku belum boleh menyerah.",
    "LABYRINTH_STAIRS": "Aku siuman tepat di depan tangga Labirin. Angin dataran terasa dingin.",
    "RECOVERY": "HP dan FP pulih 50%"
  },
  // Kartu tempat (P0 5.10 B): gambar assets/bg/<nama>.webp per peta. bgDusk / bgNight hanya untuk senja / malam.
  // Peta yang tidak ditulis memakai latar biru tua polos.
  "PLACE_CARDS": {
    "town_z1": { "bg": "firstbell_plaza" },
    "floor_1": { "bg": "z1_plains_road" },
    "floor_2": { "bg": "z1_f2_hill_pass" },
    "floor_3": { "bg": "z1_f3_forest_path" },
    "floor_4": { "bg": "z1_f4_cliff_ruins" },
    "floor_5": { "bg": "z1_f5_valley_path" },
    "floor_6": { "bg": "z1_f6_highland" },
    "floor_7": { "bg": "z1_f7_stone_road" },
    "floor_8": { "bg": "z1_f8_windy_ridge" },
    "floor_9": { "bg": "z1_f9_border_plains" },
    "village_2": { "bg": "z1_f2_village_day", "bgNight": "z1_f2_village_night" },
    "village_3": { "bg": "z1_f3_village_day", "bgDusk": "z1_f3_village_dusk" },
    "village_4": { "bg": "z1_f4_village_day", "bgDusk": "z1_f4_village_dusk" },
    "village_6": { "bg": "z1_f6_village_warp" },
    "village_7": { "bg": "z1_f7_village_camp" },
    "village_8": { "bg": "z1_f8_village_square" },
    "village_9": { "bg": "z1_f9_village_hall" },
    "md_z1_1": { "bg": "zone1_ruins" },
    "md_z1_2": { "bg": "z1_l5_corridor" },
    "dungeon_l5": { "bg": "z1_l5_entrance" },
    "labyrinth_l10": { "bg": "z1_l10_gate_hall" }
  },
  // Semua angka waktu kartu tempat dan transisi laga (P0 5.10 B dan C), dalam milidetik. ...At = dihitung dari awal.
  "BATTLE_INTRO": {
    // maxMs = batas menyiapkan: lewat dari ini kartu tetap terbuka. zoomMs = lama gambar membesar.
    "CARD": { "inMs": 280, "outMs": 380, "minMs": 1200, "maxMs": 8000, "zoomMs": 9000 },
    // Delapan lembar: tiap lembar mulai stepMs sesudah yang sebelumnya.
    "SHEETS": { "count": 8, "stepMs": 24, "closeMs": 240, "openMs": 270 },
    "PANEL": { "textAt": 280, "textInMs": 200, "textOutAt": 1420, "textOutMs": 140, "openAt": 1560, "endAt": 2000 },
    "ALERT": { "redAt": 560, "shakeMs": 340, "flashMs": 220, "textInMs": 240, "textOutAt": 1820, "textOutMs": 140, "openAt": 1960, "endAt": 2400 },
    // fillMs = segi enam muncul sampai penuh; breakAt = pecah; revealAt = wujud dan nama; leaveAt = mulai masuk arena.
    "BOSS": { "fillMs": 1500, "popMs": 110, "breakAt": 1900, "shardMs": 950, "arenaAt": 2900, "revealAt": 3000, "leaveAt": 4050, "endAt": 4600,
      "flashMs": 300, "approachMs": 1150 },
    // Ulangi pertarungan bos: mulai dari siluet.
    "BOSS_AGAIN": { "inMs": 150, "arenaAt": 200, "revealAt": 450, "leaveAt": 950, "endAt": 1500 },
    "AGAIN": { "inMs": 150, "endAt": 300 },
    // Efek visual Ringan atau gerak dikurangi: memudar biasa dengan nama musuh.
    "LITE": { "inMs": 150, "leaveAt": 650, "endAt": 800 },
    "SKIP": { "guardMs": 300, "inMs": 120, "endAt": 350 },
    "BACK_MS": 300,
    // Pudar ke hitam (P0 4.2, 5.10 D): ganti latar adegan, dan keluar masuk adegan fase bos. stillMs = efek visual Ringan
    // atau gerak dikurangi. loadMaxMs = batas menunggu gambar latar selama gelap.
    "SCENE": { "ms": 350, "stillMs": 150, "loadMaxMs": 1500 },
    "PHASE": { "ms": 400, "stillMs": 150, "loadMaxMs": 1500 }
  },
  // Suara suasana (P0 5.5c, D130): tingkat 0..1 menurut suasana yang digambar. master = pengali semua suara.
  // windyMaps = peta berangin; tingkatnya dikali windyMult (paling besar 1).
  "AMBIENCE": {
    "master": 0.40,
    "levels": {
      "DAY": { "amb_wind": 0.35, "amb_birds": 0.60 },
      "DUSK": { "amb_wind": 0.45, "amb_birds": 0.20, "amb_crickets": 0.35 },
      "NIGHT": { "amb_wind": 0.40, "amb_crickets": 0.70 }
    },
    "windyMaps": ["floor_4", "floor_7", "floor_8", "village_4", "village_8"],
    "windyMult": { "amb_wind": 1.8, "amb_birds": 0.5 }
  },
  // Tutorial (P0 5.9g), berurutan: nomor kecil lebih dulu. lines = satu teks per kalimat; linesTap = Cara gerak
  // "Ketuk tujuan"; linesNoAid = Bantuan tangkis mati. keys = kata kunci berwarna. targets = elemen yang disorot (tokoh dan
  // bangunan di kanvas dikirim pemanggil). tap, skip, fails: latihan menangkis dan pelajaran terpandu.
  // steps = pelajaran terpandu: { text, target, until }. target = pemilih CSS, atau daftar pemilih (yang pertama ada di
  // layar dipakai); hanya bagian itu yang bisa diketuk. until: PANEL:<nama>, TAB:<tab>, ITEM_PICKED, ITEM_MOVED,
  // GEAR_PICKED, GEAR_WORN, STAT_SPENT, SKILL_LEARNED (mungkin tidaknya: Sistem.canDoLessonStep).
  "TUTORIALS": [
    {
      "id": "move", "title": "Gerak & Interaksi", "textAt": "TOP",
      "lines": ["Geser dan tahan joystick untuk berjalan.", "Ketuk tombol Periksa untuk bicara atau memeriksa yang di depanmu."],
      "linesTap": ["Di mode Ketuk tujuan, kamu cukup mengetuk tanah untuk berjalan.", "Ketuk orang atau benda untuk memakainya."],
      "keys": ["joystick", "tombol Periksa", "mengetuk tanah", "orang atau benda"],
      "targets": ["#joy-rest", "#btn-roam-act"]
    },
    {
      "id": "parry", "title": "Menangkis Serangan", "textAt": "TOP",
      "lines": ["Ketuk TANGKIS tepat saat serangan kena, saat segitiga di atas kepala menyala.", "Berhasil, tanpa luka."],
      "linesNoAid": ["Baca gerak musuh, lalu ketuk TANGKIS tepat saat serangan kena.", "Kilau menandai detik itu."],
      "keys": ["TANGKIS", "segitiga", "Kilau"],
      "targets": ["#battle-parry"],
      "tap": "Ketuk untuk mulai", "skip": "Lewati",
      "fails": { "EARLY": "Terlalu cepat", "LATE": "Terlambat", "NONE": "Belum diketuk" }
    },
    {
      "id": "skill", "title": "Skill & Bilah FP", "textAt": "MIDDLE",
      "lines": ["Memakai skill mengurangi bilah FP.", "Kamu bisa mengisi ulang FP lewat menangkis dan serangan biasa."],
      "keys": ["bilah FP", "menangkis", "serangan biasa"],
      "targets": ["#battle-actions .a-skill", "#battle-party [data-char=sora] .bar.fp"]
    },
    {
      "id": "break", "title": "Break Pertahanan", "textAt": "TOP",
      "lines": ["Hanya skill ber-Break yang memecah pertahanan.", "Lebih cepat pecah jika jenis serangannya kelemahan musuh."],
      "keys": ["skill ber-Break", "kelemahan musuh"],
      "targets": ["#battle-actions .a-skill"]
    },
    {
      "id": "stats", "title": "Poin Stat & Skill", "textAt": "MIDDLE",
      "lines": ["Naik level memberimu poin stat dan SP.", "Kamu bisa membagi poin stat dan memakai SP untuk mempelajari skill."],
      "keys": ["Naik level", "poin stat", "SP", "skill"],
      "skip": "Lewati",
      "steps": [
        { "text": "Ketuk tombol Menu untuk mulai mengatur status dan skill.", "until": "PANEL:quickmenu",
          "target": "#btn-hud-menu" },
        { "text": "Ketuk Karakter untuk melihat status dan skill tokohmu.", "until": "PANEL:character",
          "target": "#panel-quickmenu [data-tile=character]" },
        { "text": "Di tab Status, bagikan satu poin ke stat mana pun yang kamu inginkan.", "until": "STAT_SPENT",
          "target": ["#stat-alloc>.row:has(#btn-stat-apply:not(:disabled))", "#stat-rows:has(button:not(:disabled))", "#char-picker"] },
        { "text": "Sekarang buka tab Skill untuk melihat daftar skill.", "until": "TAB:SKILL",
          "target": "#char-tabs [data-tab=SKILL]" },
        { "text": "Pilih lalu pelajari satu skill mana pun yang kamu mau.", "until": "SKILL_LEARNED",
          "target": ["#skill-tree:has([data-can]), #btn-skill-learn:not(:disabled)", "#skill-branches:has([data-can])", "#char-picker"] }
      ]
    },
    {
      "id": "bag", "title": "Tas & Pouch", "textAt": "MIDDLE",
      "lines": ["Barang temuan masuk tas.", "Saat tempur hanya isi pouch bisa dipakai; pouch terisi di kota dan desa."],
      "keys": ["tas", "pouch"],
      "targets": ["#btn-hud-menu"]
    },
    {
      "id": "quest_board", "title": "Papan Quest", "textAt": "BOTTOM",
      "lines": ["Kamu bisa mengambil quest di papan quest.", "Setelah selesai, klaim hadiahnya di papan yang sama."],
      "keys": ["papan quest", "klaim hadiahnya"],
      "targets": ["#quest-list li:not(.muted)"]
    },
    {
      "id": "market", "title": "Membeli di Pasar", "textAt": "MIDDLE",
      "lines": ["Di tab Beli, kamu bisa membeli ramuan, obat, dan barang kebangkitan.", "Pasar juga menjual gear sampai Uncommon."],
      "keys": ["Beli", "ramuan", "obat", "barang kebangkitan", "gear", "Uncommon"],
      "targets": ["#market-tabs [data-tab=PASAR]", "#market-body .list li:not(.muted)"]
    },
    {
      "id": "forge", "title": "Menempa Gear", "textAt": "BOTTOM",
      "lines": ["Kamu bisa menempa dan memperkuat gear memakai bahan dan koin.", "Gear Rare hasil tempa mendapat 1 efek acak.", "Tempa gear hanya ada di kota."],
      "keys": ["Gear Rare", "1 efek acak", "gear", "bahan", "koin", "kota"],
      "targets": ["#market-body .list li:not(.muted)"]
    },
    {
      "id": "warp", "title": "Pindah Cepat (Warp)", "textAt": "TOP",
      "lines": ["Pilih tujuan untuk pindah cepat ke kota atau desa ber-warp yang sudah pernah kamu buka."],
      "keys": ["Pilih tujuan", "sudah pernah kamu buka"],
      "targets": ["#panel-warp .list"]
    },
    {
      "id": "facility", "title": "Layanan Bangunan", "textAt": "BOTTOM",
      "lines": ["Periksa bangunannya untuk membuka layanan.", "Kamu juga bisa mengajak bicara Pedagang dan Pandai Besi."],
      "keys": ["bangunannya", "layanan", "Pedagang", "Pandai Besi"]
    },
    {
      "id": "pouch", "title": "Atur Isi Pouch", "textAt": "MIDDLE",
      "lines": ["Hanya isi pouch yang bisa kamu pakai saat tempur.", "Pindahkan barang antara pouch dan tas di kota dan desa."],
      "keys": ["pouch", "tas", "kota", "desa"],
      "skip": "Lewati",
      "steps": [
        { "text": "Ketuk Menu untuk mulai mengatur isi pouch.", "until": "PANEL:quickmenu",
          "target": "#btn-hud-menu" },
        { "text": "Ketuk Tas untuk melihat barang di tas dan pouch.", "until": "PANEL:gear",
          "target": "#panel-quickmenu [data-tile=gear]" },
        { "text": "Pilih satu ramuan mana pun yang ingin kamu pindahkan.", "until": "ITEM_PICKED",
          "target": "#gear-bag [data-potion]" },
        { "text": "Pindahkan ramuan itu antara pouch dan tas.", "until": "ITEM_MOVED",
          "target": "#bag-detail [data-move]" }
      ]
    },
    {
      "id": "equip", "title": "Memasang Gear", "textAt": "MIDDLE",
      "lines": ["Gear di tas belum dipakai siapa pun.", "Ketuk tombol Pakai untuk memasangnya ke tokoh yang kamu pilih."],
      "keys": ["Gear", "tas", "Pakai"],
      "skip": "Lewati",
      "steps": [
        { "text": "Ketuk Menu untuk mulai memasang gear.", "until": "PANEL:quickmenu",
          "target": "#btn-hud-menu" },
        { "text": "Ketuk Tas untuk melihat gear yang kamu simpan.", "until": "PANEL:gear",
          "target": "#panel-quickmenu [data-tile=gear]" },
        { "text": "Pilih satu gear mana pun yang ingin kamu pasang.", "until": "GEAR_PICKED",
          "target": "#gear-bag [data-wear]" },
        { "text": "Ketuk Pakai untuk memasangnya ke tokoh yang kamu pilih.", "until": "GEAR_WORN",
          "target": ["#who-box .option:not(:disabled)", "#bag-detail [data-use]"] }
      ]
    },
    {
      "id": "sell", "title": "Menjual Barang", "textAt": "MIDDLE",
      "lines": ["Di tab Jual, kamu bisa menjual ramuan, barang pakai, gear, dan bahan milikmu."],
      "keys": ["Jual", "ramuan", "barang pakai", "gear", "bahan"],
      "targets": ["#market-tabs [data-tab=JUAL]", "#market-body .list li:not(.muted)"]
    },
    {
      "id": "appraise", "title": "Menilai Relik", "textAt": "MIDDLE",
      "lines": ["Relik dari musuh elite dan mini bos bisa dinilai dengan koin.", "Hasilnya gear Uncommon, atau Rare berefek acak."],
      "keys": ["Relik", "musuh elite", "mini bos", "koin", "Uncommon", "Rare", "efek acak"],
      "targets": ["#market-tabs [data-tab=APPRAISER]", "#market-body .list li:not(.muted)"]
    },
    {
      "id": "melt", "title": "Lebur Bahan & Gear", "textAt": "MIDDLE",
      "lines": ["Lebur 8 bahan biasa dan koin jadi 1 bahan elit.", "Melebur gear gratis, tetapi gear itu hilang."],
      "keys": ["8 bahan biasa", "koin", "1 bahan elit", "gear", "gratis", "hilang"],
      "targets": ["#market-tabs [data-tab=LEBUR]", "#market-body .list li:not(.muted)"]
    },
    {
      "id": "support", "title": "Bantuan Regu", "textAt": "TOP",
      "lines": ["Meteran bantuan terisi dari menyerang, Break, dan tangkisan sukses.", "Saat penuh, kamu bisa memanggil bantuan.", "Bantuan tidak memakan giliran atau FP."],
      "keys": ["Meteran bantuan", "Break", "tangkisan sukses", "giliran", "FP"],
      "targets": ["#battle-actions .a-assist"]
    }
  ],
  // Gambar layar judul (P0 5.9d), berurutan, di assets/bg/. Dipakai entri TERAKHIR yang flag save-nya menyala
  // (tanpa reqFlag = selalu). Entri pertama = tanpa save, atau bila berkas entri lain tidak ada.
  "TITLE_SCREENS": [
    { "file": "title_1.webp", "video": "title_1.mp4" }
  ],
  // Bingkai potret kecil (P0 5.9f), diukur pada assets/portraits/<id>_normal.webp (512 x 512 piksel):
  // top = puncak rambut, x dan y = tengah kepala. Dipakai semua potret kecil lewat UI.faceEl.
  "PORTRAIT_FRAMES": {
    "sora": { "top": 51, "x": 254, "y": 158 },
    "toma": { "top": 56, "x": 262, "y": 161 },
    "nata": { "top": 50, "x": 258, "y": 167 },
    "shiori": { "top": 47, "x": 256, "y": 159 },
    "kensei": { "top": 66, "x": 265, "y": 174 },
    "bento": { "top": 53, "x": 252, "y": 160 }
  },
  // Kuda-kuda Sora (P0 10.15): dmgMult ke semua damage Sora, dmgTakenMult ke semua damage serangan musuh ke Sora.
  "STANCES": {
    "BALANCED": {
      "id": "BALANCED",
      "name": "Balanced Stance",
      "tiers": {
        "1": {
          "dmgMult": 1.0,
          "dmgTakenMult": 1.0,
          "desc": "Serang dan bertahan seimbang. Cocok jika sebagian besar serangan bisa kamu tangkis."
        },
        "2": {
          "basicFpBonus": 1,
          "dmgMult": 1.0,
          "dmgTakenMult": 1.0,
          "desc": "Serangan dasar yang kena +1 FP tambahan (total +2)."
        },
        "3": {
          "basicFpBonus": 1,
          "dmgMult": 1.05,
          "dmgTakenMult": 1.0,
          "failNoDamageOnce": true,
          "desc": "Serangan dasar yang kena +1 FP tambahan; 1x/laga satu ketukan gagal tidak memberi damage."
        }
      }
    },
    "VANGUARD": {
      "id": "VANGUARD",
      "name": "Vanguard Stance",
      "tiers": {
        "1": {
          "dmgMult": 0.85,
          "dmgTakenMult": 0.75,
          "riposteBonusPct": 0.0,
          "desc": "Damage masuk -25%, damage keluar -15%. Untuk yang masih sering gagal menangkis."
        },
        "2": {
          "dmgMult": 0.87,
          "dmgTakenMult": 0.72,
          "riposteBonusPct": 0.15,
          "desc": "Damage masuk -28%, damage keluar -13%, Riposte +15%."
        },
        "3": {
          "dmgMult": 0.9,
          "dmgTakenMult": 0.68,
          "riposteBonusPct": 0.2,
          "reflectPct": 15,
          "desc": "Damage masuk -32%, damage keluar -10%, Riposte +20%, pantulkan 15% damage tangkisan."
        }
      }
    },
    "ASSAULT": {
      "id": "ASSAULT",
      "name": "Assault Stance",
      "tiers": {
        "1": {
          "dmgMult": 1.3,
          "dmgTakenMult": 1.35,
          "desc": "Damage keluar +30%, damage masuk +35%. Untuk yang jago menangkis."
        },
        "2": {
          "dmgMult": 1.35,
          "dmgTakenMult": 1.35,
          "ignoreDefPct": 10,
          "desc": "Damage keluar +35%, damage masuk +35%, abaikan 10% DEF."
        },
        "3": {
          "dmgMult": 1.4,
          "dmgTakenMult": 1.35,
          "avShiftSelfOnCritPct": -10,
          "ignoreFlank": true,
          "desc": "Damage keluar +40%, damage masuk +35%, Crit memajukan giliran 10%, abaikan Flank."
        }
      }
    },
    "TEMPEST": {
      "id": "TEMPEST",
      "name": "Tempest Stance",
      "reqDualWield": true,
      "tiers": {
        "1": {
          "dmgTakenOnFailParryMult": 1.15,
          "critChainGain": 2,
          "chainDmgBonus": [
            0,
            0.15,
            0.25,
            0.35
          ],
          "desc": "Chain +2 saat Crit; +15/25/35% dmg per Chain; +15% dmg terima jika gagal parry."
        },
        "2": {
          "dmgTakenOnFailParryMult": 1.15,
          "critChainGain": 2,
          "chainDmgBonus": [
            0,
            0.15,
            0.25,
            0.35
          ],
          "doubleConnectFp": 2,
          "protectChainOnce": true,
          "desc": "Double Connect 2 FP; 1x/laga gagal parry hanya kurangi Chain -1."
        }
      }
    }
  },
  "LEFT_HAND_STYLES": {
    "FREE_HAND": {
      "id": "FREE_HAND",
      "name": "Free-Hand (Kosong)",
      "desc": "Tangan kiri kosong untuk kelincahan & parry presisi."
    },
    "SHIELD": {
      "id": "SHIELD",
      "name": "Perisai",
      "desc": "Menggunakan perisai di tangan kiri untuk pertahanan kokoh."
    },
    "DUAL": {
      "id": "DUAL",
      "name": "Dual Wielder",
      "reqFlag": "DUAL_WIELDER",
      "desc": "Dua bilah pedang; membuka Tempest Stance & Seni Dua Bilah."
    }
  },
  "ZONES": {
    "1": {
      "zone": 1,
      "name": "Zona 1 — Padang Lonceng",
      "townName": "Firstbell",
      "floors": [
        1,
        10
      ],
      "tint": "#6da365",
      "hazard": null
    },
    "2": {
      "zone": 2,
      "name": "Zona 2 — Rawa Kabut",
      "townName": "Mirewatch",
      "floors": [
        11,
        20
      ],
      "tint": "#548c7e",
      "hazard": "POISON_MIST"
    },
    "3": {
      "zone": 3,
      "name": "Zona 3 — Reruntuhan Pasir",
      "townName": "Sunvault",
      "floors": [
        21,
        30
      ],
      "tint": "#c49b57",
      "hazard": null
    },
    "4": {
      "zone": 4,
      "name": "Zona 4 — Menara Terbalik",
      "townName": "Invertia",
      "floors": [
        31,
        40
      ],
      "tint": "#7c6ea8",
      "hazard": "GRAVITY_SHIFT"
    },
    "5": {
      "zone": 5,
      "name": "Zona 5 — Kepulauan Awan",
      "townName": "Skyharbor",
      "floors": [
        41,
        50
      ],
      "tint": "#6ca6cd",
      "hazard": null
    },
    "6": {
      "zone": 6,
      "name": "Zona 6 — Puncak Beku",
      "townName": "Frosthold",
      "floors": [
        51,
        60
      ],
      "tint": "#89c4e1",
      "hazard": "BLIZZARD_COLD"
    },
    "7": {
      "zone": 7,
      "name": "Zona 7 — Bengkel Roda Gigi",
      "townName": "Gearhaven",
      "floors": [
        61,
        70
      ],
      "tint": "#b87346",
      "hazard": null
    },
    "8": {
      "zone": 8,
      "name": "Zona 8 — Koridor Gema",
      "townName": "Echogate",
      "floors": [
        71,
        80
      ],
      "tint": "#64748b",
      "hazard": "BLIND_SIGNAL"
    },
    "9": {
      "zone": 9,
      "name": "Zona 9 — Kubah Sunyi",
      "townName": "Silent Bastion",
      "floors": [
        81,
        90
      ],
      "tint": "#9e5a63",
      "hazard": null
    },
    "10": {
      "zone": 10,
      "name": "Zona 10 — Takhta Aeterna",
      "townName": "Apex Sanctuary",
      "floors": [
        91,
        100
      ],
      "tint": "#d4af37",
      "hazard": "APEX_PRESSURE"
    }
  },
  "ROSTER_TEMPLATES": {
    "sora": {
      "id": "sora",
      "name": "Sora",
      "role": "Solo Frontliner",
      "guild": "Independen",
      "guildFrontline": false,
      "weaponType": "sword",
      "canShield": true,
      "canDual": true,
      "uniqueSkill": "Dual Wielder",
      "recruitedDefault": true,
      "baseHp": 85,
      "baseFp": 8,
      "stats": {
        "might": 5,
        "agi": 5,
        "end": 5,
        "ins": 5,
        "res": 5
      },
      "startSkills": {
        "sora_thrust": 1
      },
      "startEquip": {
        "weapon": "wpn_z1_c_sword",
        "offhand": null,
        "armor": "arm_z1_c_vest",
        "acc": null
      }
    },
    "shiori": {
      "id": "shiori",
      "name": "Shiori",
      "role": "Rapier Duelist",
      "guild": "Silver Compass",
      "guildFrontline": true,
      "weaponType": "rapier",
      "canShield": false,
      "canDual": false,
      "uniqueSkill": "Foresight",
      "recruitedDefault": false,
      "baseHp": 72,
      "baseFp": 8,
      "stats": {
        "might": 3,
        "agi": 7,
        "end": 4,
        "ins": 7,
        "res": 4
      },
      "startSkills": {
        "shiori_lunge": 1
      },
      "startEquip": {
        "weapon": null,
        "offhand": null,
        "armor": null,
        "acc": null
      }
    },
    "toma": {
      "id": "toma",
      "name": "Toma",
      "role": "Katana Striker",
      "guild": "Aegis Vanguard",
      "guildFrontline": true,
      "weaponType": "katana",
      "canShield": false,
      "canDual": false,
      "uniqueSkill": null,
      "branchBUnlockLv": 15,
      "recruitedDefault": false,
      "baseHp": 92,
      "baseFp": 8,
      "stats": {
        "might": 8,
        "agi": 5,
        "end": 6,
        "ins": 3,
        "res": 3
      },
      "startSkills": {
        "toma_kesa": 1
      },
      "startEquip": {
        "weapon": null,
        "offhand": null,
        "armor": null,
        "acc": null
      }
    },
    "nata": {
      "id": "nata",
      "name": "Nata",
      "role": "Shield Guardian",
      "guild": "Iron Lotus",
      "guildFrontline": true,
      "weaponType": "sword",
      "canShield": true,
      "usesShieldDefault": true,
      "canDual": false,
      "uniqueSkill": "Bond",
      "recruitedDefault": false,
      "baseHp": 94,
      "baseFp": 8,
      "stats": {
        "might": 5,
        "agi": 4,
        "end": 7,
        "ins": 4,
        "res": 5
      },
      "startSkills": {
        "nata_bash": 1
      },
      "startEquip": {
        "weapon": null,
        "offhand": null,
        "armor": null,
        "acc": null
      }
    },
    "kensei": {
      "id": "kensei",
      "name": "Kensei",
      "role": "Vanguard Commander",
      "guild": "Aegis Vanguard",
      "guildFrontline": true,
      "weaponType": "sword",
      "canShield": true,
      "usesShieldDefault": true,
      "canDual": false,
      "uniqueSkill": "Commander",
      "recruitedDefault": false,
      "baseHp": 100,
      "baseFp": 8,
      "stats": {
        "might": 5,
        "agi": 3,
        "end": 8,
        "ins": 4,
        "res": 5
      },
      "startSkills": {
        "kensei_slash": 1
      },
      "startEquip": {
        "weapon": null,
        "offhand": null,
        "armor": null,
        "acc": null
      }
    },
    "aoi": {
      "id": "aoi",
      "name": "Aoi",
      "role": "Field Medic",
      "guild": "Iron Lotus",
      "guildFrontline": true,
      "weaponType": "dagger",
      "canShield": false,
      "canDual": false,
      "uniqueSkill": "Medic",
      "recruitedDefault": false,
      "baseHp": 74,
      "baseFp": 8,
      "stats": {
        "might": 3,
        "agi": 7,
        "end": 4,
        "ins": 5,
        "res": 6
      },
      "startSkills": {
        "aoi_cut": 1
      },
      "startEquip": {
        "weapon": null,
        "offhand": null,
        "armor": null,
        "acc": null
      }
    },
    "kite": {
      "id": "kite",
      "name": "Kite",
      "role": "Scout & Exploiter",
      "guild": "Silver Compass",
      "guildFrontline": true,
      "weaponType": "sword",
      "canShield": false,
      "canDual": false,
      "uniqueSkill": "Detect",
      "recruitedDefault": false,
      "baseHp": 76,
      "baseFp": 8,
      "stats": {
        "might": 4,
        "agi": 8,
        "end": 4,
        "ins": 6,
        "res": 3
      },
      "startSkills": {
        "kite_slash": 1
      },
      "startEquip": {
        "weapon": null,
        "offhand": null,
        "armor": null,
        "acc": null
      }
    },
    "bento": {
      "id": "bento",
      "name": "Bento",
      "role": "Camp Quartermaster",
      "guild": "Moss Lantern",
      "guildFrontline": false,
      "weaponType": "mace",
      "canShield": false,
      "canDual": false,
      "uniqueSkill": "Chef",
      "recruitedDefault": false,
      "baseHp": 96,
      "baseFp": 8,
      "stats": {
        "might": 6,
        "agi": 3,
        "end": 7,
        "ins": 4,
        "res": 5
      },
      "startSkills": {
        "bento_bonk": 1
      },
      "startEquip": {
        "weapon": null,
        "offhand": null,
        "armor": null,
        "acc": null
      }
    },
    "akane": {
      "id": "akane",
      "name": "Akane",
      "role": "Master Blacksmith",
      "guild": "Independen",
      "guildFrontline": false,
      "weaponType": "hammer",
      "canShield": false,
      "canDual": false,
      "uniqueSkill": "Blacksmith",
      "recruitedDefault": false,
      "baseHp": 94,
      "baseFp": 8,
      "stats": {
        "might": 7,
        "agi": 3,
        "end": 7,
        "ins": 4,
        "res": 4
      },
      "startSkills": {
        "akane_strike": 1
      },
      "startEquip": {
        "weapon": null,
        "offhand": null,
        "armor": null,
        "acc": null
      }
    }
  },
  "SKILLS": {
    "sora_heavy": {
      "id": "sora_heavy",
      "owner": "sora",
      "branch": "blade_arts",
      "name": "Tebasan Pembelah",
      "desc": "Tebasan berat ke satu lawan sekaligus mengurangi Break musuh.",
      "kind": "ACTIVE",
      "anim": "LEAP",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 0,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "SLASH",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.35
        },
        {
          "tag": "BREAK",
          "val": 1
        }
      ],
      "milestoneLv5": {
        "desc": "Tahap II: tebasan lebih kuat dan menurunkan DEF musuh.",
        "overridePower": 1.90,
        "extraEffects": [
          {
            "tag": "DEBUFF",
            "stat": "DEF",
            "pct": -15,
            "turns": 2,
            "target": "ENEMY"
          }
        ]
      },
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": []
      }
    },
    "sora_cleave": {
      "id": "sora_cleave",
      "owner": "sora",
      "branch": "blade_arts",
      "name": "Tebasan Sapuan",
      "desc": "Tebasan lebar mengenai semua musuh dan mematahkan kepungan kawanan.",
      "kind": "ACTIVE",
      "anim": "SPIN",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 1,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT_AGI",
          "dmgType": "SLASH",
          "target": "AOE",
          "hits": 1,
          "power": 1.15,
          "flags": [
            "ANTI_FLANK"
          ]
        }
      ],
      "milestoneLv5": {
        "desc": "Tahap II: tebasan lebih kuat dan mengurangi Break semua musuh.",
        "overridePower": 1.65,
        "extraEffects": [
          {
            "tag": "BREAK",
            "val": 1,
            "target": "AOE"
          }
        ]
      },
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": [
          {
            "tag": "AV_SHIFT",
            "target": "SELF",
            "pct": -15
          }
        ]
      }
    },
    "sora_parry_skill": {
      "id": "sora_parry_skill",
      "owner": "sora",
      "branch": "blade_arts",
      "name": "Tangkisan Balas",
      "desc": "Memasang kuda-kuda balas tebasan sambil melebarkan jendela tangkis.",
      "kind": "ACTIVE",
      "anim": "CHARGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 2,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "COUNTER",
          "turns": 1,
          "power": 1.3,
          "scale": "AGI",
          "dmgType": "SLASH"
        },
        {
          "tag": "PARRY_MOD",
          "windowMs": 60,
          "turns": 1
        }
      ],
      "milestoneLv5": {
        "desc": "Tahap II: balasan lebih kuat, mengurangi Break musuh, dan memulihkan FP.",
        "overridePower": 1.85,
        "extraEffects": [
          {
            "tag": "BREAK",
            "val": 1
          },
          {
            "tag": "RESOURCE",
            "type": "FP",
            "delta": 1
          }
        ]
      },
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "onCounter": true,
        "perfectBonus": [
          {
            "tag": "BUFF",
            "stat": "CRIT",
            "pct": 100,
            "turns": 1,
            "target": "SELF"
          }
        ]
      }
    },
    "sora_thrust": {
      "id": "sora_thrust",
      "owner": "sora",
      "branch": "blade_arts",
      "name": "Tusukan Presisi",
      "desc": "Tusukan penembus DEF dengan bonus CRIT yang mengurangi Break musuh.",
      "kind": "ACTIVE",
      "anim": "LUNGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 0,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "PIERCE",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.3,
          "ignoreDefPct": 15,
          "critBonusPct": 15
        },
        {
          "tag": "BREAK",
          "val": 1
        }
      ],
      "milestoneLv5": {
        "desc": "Tahap II: menembus DEF lebih dalam dengan peluang menimbulkan Bleed.",
        "overrideIgnoreDefPct": 30,
        "extraEffects": [
          {
            "tag": "AILMENT",
            "type": "BLEED",
            "chance": 70,
            "turns": 3,
            "target": "ENEMY"
          }
        ]
      },
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "AILMENT",
            "type": "BLEED",
            "chance": 100,
            "turns": 3,
            "target": "ENEMY"
          }
        ]
      }
    },
    "sora_guardbreak": {
      "id": "sora_guardbreak",
      "owner": "sora",
      "branch": "blade_arts",
      "name": "Pengendali Jarak",
      "desc": "Hantaman pemecah pertahanan yang menghapus buff dan mengurangi Break musuh.",
      "kind": "ACTIVE",
      "anim": "CHARGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 1,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "BLUNT",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.2,
          "flags": [
            "GUARD_BREAK"
          ]
        },
        {
          "tag": "BREAK",
          "val": 1
        },
        {
          "tag": "DISPEL",
          "target": "ENEMY",
          "count": 1
        }
      ],
      "milestoneLv5": {
        "desc": "Tahap II: mengurangi Break semua musuh.",
        "extraEffects": [
          {
            "tag": "BREAK",
            "val": 1,
            "target": "ALL_BREAKABLE"
          }
        ]
      },
      "qte": {
        "hits": 1,
        "pattern": "HOLD_RELEASE",
        "perfectBonus": [
          {
            "tag": "AV_SHIFT",
            "target": "ENEMY",
            "pct": 25
          }
        ]
      }
    },
    "sora_apex": {
      "id": "sora_apex",
      "owner": "sora",
      "branch": "blade_arts",
      "name": "Teknik Puncak Pedang",
      "desc": "Tebasan pamungkas berkekuatan tinggi yang mengurangi Break musuh.",
      "kind": "ACTIVE",
      "anim": "DOUBLE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 3,
      "cd": 2,
      "powerPerLv": 0.1,
      "req": {
        "lv": 20
      },
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT_AGI",
          "dmgType": "SLASH",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.95
        },
        {
          "tag": "BREAK",
          "val": 1
        }
      ],
      "milestoneLv5": {
        "desc": "Tahap II: tebasan lebih kuat, terutama ke musuh yang sedang Broken.",
        "overridePower": 2.75,
        "extraEffects": [
          {
            "tag": "PASSIVE_HOOK",
            "trigger": "ON_BROKEN_TARGET",
            "dmgBonusPct": 25
          }
        ]
      },
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": [
          {
            "tag": "RESOURCE",
            "type": "FP",
            "delta": 1
          }
        ]
      }
    },
    "sora_stance_2": {
      "id": "sora_stance_2",
      "owner": "sora",
      "branch": "stance_parry",
      "name": "Evolusi Stance II",
      "desc": "Meningkatkan semua kuda-kuda dasar Sora ke tingkat lanjutan.",
      "kind": "STANCE",
      "maxLv": 1,
      "spCost": 2,
      "req": {
        "lv": 25
      },
      "effects": [
        {
          "tag": "STANCE_STYLE",
          "stance": "ALL_BASE",
          "tier": 2
        }
      ]
    },
    "sora_stance_3": {
      "id": "sora_stance_3",
      "owner": "sora",
      "branch": "stance_parry",
      "name": "Evolusi Stance III",
      "desc": "Meningkatkan semua kuda-kuda dasar Sora ke tingkat puncak.",
      "kind": "STANCE",
      "maxLv": 1,
      "spCost": 2,
      "req": {
        "lv": 55,
        "node": {
          "id": "sora_stance_2",
          "lv": 1
        }
      },
      "effects": [
        {
          "tag": "STANCE_STYLE",
          "stance": "ALL_BASE",
          "tier": 3
        }
      ]
    },
    "sora_style_free": {
      "id": "sora_style_free",
      "owner": "sora",
      "branch": "stance_parry",
      "name": "Gaya Free-Hand",
      "desc": "Saat tangan kiri kosong, melebarkan waktu tangkis serta menaikkan SPD dan Riposte.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {},
      "activeWhenLeftHand": "FREE_HAND",
      "effects": [
        {
          "tag": "PARRY_MOD",
          "windowMsPerLv": 15,
          "ripostePowerPctPerLv": 8
        },
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "STAT_MOD",
          "spdPerLv": 4
        }
      ]
    },
    "sora_style_shield": {
      "id": "sora_style_shield",
      "owner": "sora",
      "branch": "stance_parry",
      "name": "Gaya Perisai",
      "desc": "Saat memakai perisai, menaikkan DEF dan RES serta meredam damage saat gagal tangkis.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {},
      "activeWhenLeftHand": "SHIELD",
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "STAT_MOD",
          "defPctPerLv": 6
        },
        {
          "tag": "PARRY_MOD",
          "failMitigatePctByLv": [
            10,
            20,
            30
          ]
        },
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "STAT_MOD",
          "resPctPerLv": 6
        }
      ]
    },
    "sora_counter_mastery": {
      "id": "sora_counter_mastery",
      "owner": "sora",
      "branch": "stance_parry",
      "name": "Counter Mastery",
      "desc": "Meningkatkan kekuatan serangan balik Riposte setelah menangkis penuh.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {},
      "effects": [
        {
          "tag": "PARRY_MOD",
          "ripostePowerPctPerLv": 20
        }
      ]
    },
    "sora_razor_timing": {
      "id": "sora_razor_timing",
      "owner": "sora",
      "branch": "stance_parry",
      "name": "Razor Timing",
      "desc": "Tangkisan penuh menaikkan ATK sementara dan menjamin CRIT di level maksimal.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {
        "node": {
          "id": "sora_counter_mastery",
          "lv": 1
        }
      },
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "ON_FULL_PARRY",
          "atkPctByLv": [
            8,
            14,
            20
          ],
          "atkTurns": 1,
          "guaranteedNextCritAtLv3": true
        }
      ]
    },
    "sora_deflect_impact": {
      "id": "sora_deflect_impact",
      "owner": "sora",
      "branch": "stance_parry",
      "name": "Keystone: Deflect Impact",
      "desc": "Memantulkan damage tumpul saat menangkis dan memajukan giliran saat tangkis penuh.",
      "kind": "KEYSTONE",
      "maxLv": 1,
      "spCost": 2,
      "req": {
        "node": {
          "id": "sora_razor_timing",
          "lv": 2
        }
      },
      "effects": [
        {
          "tag": "PARRY_MOD",
          "reflectPct": 25,
          "reflectDmgType": "BLUNT"
        },
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "ON_FULL_PARRY",
          "avShiftSelfPct": -15
        }
      ]
    },
    "sora_lantern": {
      "id": "sora_lantern",
      "owner": "sora",
      "branch": "fieldcraft",
      "name": "Mata Penjelajah",
      "desc": "Memperluas jangkauan cahaya lentera di dungeon dan meningkatkan peluang CRIT.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {},
      "effects": [
        {
          "tag": "FIELD_MOD",
          "lanternRadiusPctPerLv": 15
        },
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "STAT_MOD",
          "critPctPerLv": 2
        }
      ]
    },
    "sora_feint_read": {
      "id": "sora_feint_read",
      "owner": "sora",
      "branch": "fieldcraft",
      "name": "Bacaan Feint",
      "desc": "Memperlambat gerak tipuan musuh dan membuat serangan Sora menembus sebagian DEF.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {
        "node": {
          "id": "sora_lantern",
          "lv": 1
        }
      },
      "effects": [
        {
          "tag": "PARRY_MOD",
          "feintSlowPctPerLv": 10
        },
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "STAT_MOD",
          "ignoreDefPctPerLv": 4
        }
      ]
    },
    "sora_pouch_exp": {
      "id": "sora_pouch_exp",
      "owner": "sora",
      "branch": "fieldcraft",
      "name": "Sabuk Logistik",
      "desc": "Menambah kapasitas simpan ramuan dan obat di Pouch lapangan.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {},
      "effects": [
        {
          "tag": "FIELD_MOD",
          "pouchPotMaxPerLv": 2,
          "pouchMedMaxPerLv": 1
        }
      ]
    },
    "sora_quick_med": {
      "id": "sora_quick_med",
      "owner": "sora",
      "branch": "fieldcraft",
      "name": "Tangan Cekatan",
      "desc": "Mempercepat jeda pakai ramuan dan obat serta meningkatkan pemulihan ramuan.",
      "kind": "PASSIVE",
      "maxLv": 2,
      "spCost": 1,
      "req": {
        "node": {
          "id": "sora_pouch_exp",
          "lv": 1
        }
      },
      "effects": [
        {
          "tag": "FIELD_MOD",
          "potCdDeltaLv1": -1,
          "medCdDeltaLv2": -1,
          "potEffPctLv2": 15
        }
      ]
    },
    "sora_iron_nerve": {
      "id": "sora_iron_nerve",
      "owner": "sora",
      "branch": "fieldcraft",
      "name": "Ketahanan Medan",
      "desc": "Menaikkan RES dan mengurangi damage berkala seperti racun atau pendarahan.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {
        "node": {
          "id": "sora_feint_read",
          "lv": 1
        }
      },
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "STAT_MOD",
          "resPctPerLv": 10,
          "dotDmgReducePctPerLv": 20,
          "stressReducePctLv3": 20
        }
      ]
    },
    "sora_dw_tempest": {
      "id": "sora_dw_tempest",
      "owner": "sora",
      "branch": "dual_wield",
      "name": "Tempest Stance I & II",
      "desc": "Membuka dan meningkatkan kuda-kuda Tempest khusus gaya bertarung bilah ganda.",
      "kind": "STANCE",
      "maxLv": 2,
      "spCost": 2,
      "req": {
        "flag": "DUAL_WIELDER"
      },
      "activeWhenLeftHand": "DUAL",
      "effects": [
        {
          "tag": "STANCE_STYLE",
          "stance": "TEMPEST",
          "style": "DUAL",
          "tierByLv": [
            1,
            2
          ]
        }
      ]
    },
    "sora_dw_cross": {
      "id": "sora_dw_cross",
      "owner": "sora",
      "branch": "dual_wield",
      "name": "Tebasan Silang",
      "desc": "Tebasan cepat beruntun dengan bilah ganda sambil menambah Chain.",
      "kind": "ACTIVE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 1,
      "powerPerLv": 0.1,
      "req": {
        "flag": "DUAL_WIELDER"
      },
      "activeWhenLeftHand": "DUAL",
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "SLASH",
          "target": "MULTI",
          "hits": 2,
          "power": 0.8
        },
        {
          "tag": "RESOURCE",
          "type": "CHAIN",
          "delta": 2
        }
      ],
      "milestoneLv5": {
        "desc": "Memajukan giliran Sora berikutnya.",
        "extraEffects": [
          {
            "tag": "AV_SHIFT",
            "target": "SELF",
            "pct": -15
          }
        ]
      },
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": []
      }
    },
    "sora_dw_connect": {
      "id": "sora_dw_connect",
      "owner": "sora",
      "branch": "dual_wield",
      "name": "Double Connect",
      "desc": "Tebasan beruntun kuat dengan bilah ganda yang mengurangi Break musuh.",
      "kind": "ACTIVE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 3,
      "cd": 2,
      "powerPerLv": 0.1,
      "req": {
        "flag": "DUAL_WIELDER"
      },
      "activeWhenLeftHand": "DUAL",
      "reqChain": 3,
      "consumeChain": true,
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "SLASH",
          "target": "MULTI",
          "hits": 2,
          "power": 1.25
        },
        {
          "tag": "BREAK",
          "val": 1
        }
      ],
      "milestoneLv5": {
        "desc": "Menembus sebagian DEF musuh.",
        "overrideIgnoreDefPct": 25
      },
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": [
          {
            "tag": "CANCEL_TELEGRAPH",
            "cancelNonUltTelegraph": true
          }
        ]
      }
    },
    "sora_dw_deflect": {
      "id": "sora_dw_deflect",
      "owner": "sora",
      "branch": "dual_wield",
      "name": "Tangkis Bilah Ganda",
      "desc": "Siaga membalas tebasan sambil melebarkan jendela tangkis dan menambah Chain.",
      "kind": "ACTIVE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 2,
      "powerPerLv": 0.1,
      "req": {
        "flag": "DUAL_WIELDER",
        "zone": 5
      },
      "activeWhenLeftHand": "DUAL",
      "effects": [
        {
          "tag": "COUNTER",
          "turns": 1,
          "power": 1.35,
          "scale": "AGI",
          "dmgType": "SLASH"
        },
        {
          "tag": "RESOURCE",
          "type": "CHAIN",
          "delta": 1
        },
        {
          "tag": "PARRY_MOD",
          "windowMs": 70,
          "turns": 1
        }
      ],
      "milestoneLv5": {
        "desc": "Menambah lebih banyak Chain.",
        "extraEffects": [
          {
            "tag": "RESOURCE",
            "type": "CHAIN",
            "delta": 1
          }
        ]
      },
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": [
          {
            "tag": "RESOURCE",
            "type": "FP",
            "delta": 1
          }
        ]
      }
    },
    "sora_dw_flow": {
      "id": "sora_dw_flow",
      "owner": "sora",
      "branch": "dual_wield",
      "name": "Aliran Dua Bilah",
      "desc": "Saat memakai bilah ganda, menaikkan SPD dan memajukan giliran tiap mencetak CRIT.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {
        "flag": "DUAL_WIELDER"
      },
      "activeWhenLeftHand": "DUAL",
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "ON_CRIT",
          "avShiftSelfPctPerLv": -6
        },
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "STAT_MOD",
          "spdPerLv": 4
        }
      ]
    },
    "sora_dw_storm": {
      "id": "sora_dw_storm",
      "owner": "sora",
      "branch": "dual_wield",
      "name": "Ultimate: Tebasan Badai",
      "desc": "Rentetan tebasan bilah ganda yang menghapus semua buff dan mengurangi Break musuh.",
      "kind": "ULTIMATE",
      "maxLv": 1,
      "spCost": 2,
      "fpCost": 6,
      "cd": 99,
      "req": {
        "flag": "DUAL_WIELDER",
        "zone": 6
      },
      "activeWhenLeftHand": "DUAL",
      "reqChain": 3,
      "consumeChain": true,
      "oncePerBattle": true,
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "SLASH",
          "target": "MULTI",
          "hits": 4,
          "power": 0.95
        },
        {
          "tag": "BREAK",
          "val": 1
        },
        {
          "tag": "DISPEL",
          "target": "ENEMY",
          "count": 99
        }
      ],
      "qte": {
        "hits": 3,
        "pattern": "TRIPLE",
        "perfectBonus": [
          {
            "tag": "CANCEL_TELEGRAPH",
            "cancelAllTelegraph": true
          }
        ]
      }
    },
    "shiori_lunge": {
      "id": "shiori_lunge",
      "owner": "shiori",
      "branch": "branchA",
      "name": "Tusukan Kilat",
      "desc": "Tusukan cepat ke satu lawan yang mempercepat datangnya giliran Shiori.",
      "kind": "ACTIVE",
      "anim": "LUNGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 0,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "PIERCE",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.3
        },
        {
          "tag": "AV_SHIFT",
          "target": "SELF",
          "pct": -10
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "BUFF",
            "stat": "CRIT",
            "pct": 30,
            "turns": 1,
            "target": "SELF"
          }
        ]
      }
    },
    "shiori_feint": {
      "id": "shiori_feint",
      "owner": "shiori",
      "branch": "branchA",
      "name": "Tusukan Penembus",
      "desc": "Tusukan penembus DEF ke satu musuh sekaligus mengurangi Break musuh.",
      "kind": "ACTIVE",
      "anim": "LUNGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 1,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "PIERCE",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.4,
          "ignoreDefPct": 25
        },
        {
          "tag": "BREAK",
          "val": 1
        }
      ],
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": [
          {
            "tag": "DEBUFF",
            "stat": "DEF",
            "pct": -20,
            "turns": 2,
            "target": "ENEMY"
          }
        ]
      }
    },
    "shiori_flurry": {
      "id": "shiori_flurry",
      "owner": "shiori",
      "branch": "branchA",
      "name": "Serangkaian Rapier",
      "desc": "Rentetan tusukan rapier ke satu lawan dengan peluang menimbulkan Bleed.",
      "kind": "ACTIVE",
      "anim": "DOUBLE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 3,
      "cd": 2,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "PIERCE",
          "target": "MULTI",
          "hits": 3,
          "power": 0.65
        },
        {
          "tag": "AILMENT",
          "type": "BLEED",
          "chance": 60,
          "turns": 3,
          "target": "ENEMY"
        }
      ],
      "qte": {
        "hits": 3,
        "pattern": "TRIPLE",
        "perfectBonus": []
      }
    },
    "shiori_keen": {
      "id": "shiori_keen",
      "owner": "shiori",
      "branch": "branchA",
      "name": "Analis Celah",
      "desc": "Meningkatkan peluang CRIT dan Insight Shiori secara permanen.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {},
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "STAT_MOD",
          "critPctPerLv": 4,
          "insPerLv": 2
        }
      ]
    },
    "shiori_u_peek": {
      "id": "shiori_u_peek",
      "owner": "shiori",
      "branch": "branchB",
      "name": "Intip Jalur",
      "desc": "Menaikkan EVA seluruh tim dan menyingkap rencana aksi musuh berikutnya.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "PARTY_AURA",
          "evaPctPerLv": 4,
          "revealNextEnemyActions": 2
        }
      ]
    },
    "shiori_u_slow": {
      "id": "shiori_u_slow",
      "owner": "shiori",
      "branch": "branchB",
      "name": "Bacaan Prediksi",
      "desc": "Memperlambat tipuan musuh dan melebarkan jendela tangkis seluruh tim.",
      "kind": "ACTIVE",
      "anim": "CHARGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 3,
      "cd": 2,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "PARRY_MOD",
          "target": "ALL_ALLIES",
          "feintSlowPct": 35,
          "windowMs": 60,
          "turns": 2
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "BUFF",
            "stat": "CRIT",
            "pct": 20,
            "turns": 2,
            "target": "ALL_ALLIES"
          }
        ]
      }
    },
    "shiori_u_intercept": {
      "id": "shiori_u_intercept",
      "owner": "shiori",
      "branch": "branchB",
      "name": "Potong Irama",
      "desc": "Tusukan yang menunda giliran lawan sekaligus menghapus buff mereka.",
      "kind": "ACTIVE",
      "anim": "LUNGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 2,
      "powerPerLv": 0.1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "PIERCE",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.35
        },
        {
          "tag": "AV_SHIFT",
          "target": "ENEMY",
          "pct": 30
        },
        {
          "tag": "DISPEL",
          "target": "ENEMY",
          "count": 1
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": []
      }
    },
    "shiori_u_key": {
      "id": "shiori_u_key",
      "owner": "shiori",
      "branch": "branchB",
      "name": "Keystone: Garis Takdir",
      "desc": "Tusukan kuat penembus DEF sambil menyiapkan tangkisan penuh otomatis.",
      "kind": "KEYSTONE",
      "anim": "LUNGE",
      "maxLv": 1,
      "spCost": 2,
      "fpCost": 4,
      "cd": 4,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "PIERCE",
          "target": "SINGLE",
          "hits": 1,
          "power": 2.0,
          "ignoreDefPct": 35
        },
        {
          "tag": "PARRY_MOD",
          "target": "SELF",
          "autoFullParryCharges": 1
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "AV_SHIFT",
            "target": "SELF",
            "pct": -20
          }
        ]
      }
    },
    "toma_kesa": {
      "id": "toma_kesa",
      "owner": "toma",
      "branch": "branchA",
      "name": "Tebasan Kesa",
      "desc": "Tebasan berat ke satu lawan sekaligus mengurangi Break musuh.",
      "kind": "ACTIVE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 0,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "SLASH",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.4
        },
        {
          "tag": "BREAK",
          "val": 1
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": []
      }
    },
    "toma_sweep": {
      "id": "toma_sweep",
      "owner": "toma",
      "branch": "branchA",
      "name": "Sapuan Lebar",
      "desc": "Sapuan lebar mengenai semua musuh dan mematahkan kepungan kawanan.",
      "kind": "ACTIVE",
      "anim": "SPIN",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 1,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "SLASH",
          "target": "AOE",
          "hits": 1,
          "power": 1.25,
          "flags": [
            "ANTI_FLANK"
          ]
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "AILMENT",
            "type": "WOUNDED",
            "chance": 70,
            "turns": 2,
            "target": "AOE"
          }
        ]
      }
    },
    "toma_iai": {
      "id": "toma_iai",
      "owner": "toma",
      "branch": "branchA",
      "name": "Tarik Bilah Iai",
      "desc": "Tebasan cepat satu target yang lebih mematikan saat HP lawan masih tinggi.",
      "kind": "ACTIVE",
      "anim": "LUNGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 3,
      "cd": 2,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "SLASH",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.9,
          "bonusVsHighHpPct": 25
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "HOLD_RELEASE",
        "perfectBonus": [
          {
            "tag": "PASSIVE_HOOK",
            "trigger": "ON_HIT",
            "ignoreDefPct": 30
          }
        ]
      }
    },
    "toma_muscle": {
      "id": "toma_muscle",
      "owner": "toma",
      "branch": "branchA",
      "name": "Tempaan Murni",
      "desc": "Meningkatkan ATK dan Max HP Toma secara permanen.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {},
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "STAT_MOD",
          "atkPctPerLv": 6,
          "maxHpPctPerLv": 5
        }
      ]
    },
    "toma_u_grit": {
      "id": "toma_u_grit",
      "owner": "toma",
      "branch": "branchB",
      "name": "Napas Garis Depan",
      "desc": "Meningkatkan ATK dan DEF secara drastis saat HP Toma berada di bawah separuh.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {
        "lv": 15
      },
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "ON_LOW_HP_50",
          "atkPctPerLv": 8,
          "defPctPerLv": 8
        }
      ]
    },
    "toma_u_shatter": {
      "id": "toma_u_shatter",
      "owner": "toma",
      "branch": "branchB",
      "name": "Pembelah Baja",
      "desc": "Hantaman keras pemecah pertahanan yang juga mengurangi Break musuh.",
      "kind": "ACTIVE",
      "anim": "LEAP",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 3,
      "cd": 2,
      "powerPerLv": 0.1,
      "req": {
        "lv": 15
      },
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "BLUNT",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.65,
          "flags": [
            "GUARD_BREAK"
          ]
        },
        {
          "tag": "BREAK",
          "val": 1
        }
      ],
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": [
          {
            "tag": "DEBUFF",
            "stat": "DEF",
            "pct": -25,
            "turns": 2,
            "target": "ENEMY"
          }
        ]
      }
    },
    "toma_u_stand": {
      "id": "toma_u_stand",
      "owner": "toma",
      "branch": "branchB",
      "name": "Tekad Tanpa Bakat",
      "desc": "Menaikkan ATK dan DEF sendiri, menghapus debuff, lalu memulihkan HP.",
      "kind": "ACTIVE",
      "anim": "CHARGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 3,
      "req": {
        "lv": 15
      },
      "effects": [
        {
          "tag": "BUFF",
          "stat": "ATK",
          "pct": 30,
          "turns": 3,
          "target": "SELF"
        },
        {
          "tag": "BUFF",
          "stat": "DEF",
          "pct": 30,
          "turns": 3,
          "target": "SELF"
        },
        {
          "tag": "CLEANSE",
          "target": "SELF",
          "count": 2
        },
        {
          "tag": "HEAL",
          "target": "SELF",
          "pctMaxHp": 20,
          "source": "REGEN"
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "RESOURCE",
            "type": "FP",
            "delta": 2
          }
        ]
      }
    },
    "toma_u_key": {
      "id": "toma_u_key",
      "owner": "toma",
      "branch": "branchB",
      "name": "Keystone: Tebasan Manusia Biasa",
      "desc": "Tebasan kuat yang mengurangi Break musuh dan memberi bonus damage ke bos.",
      "kind": "KEYSTONE",
      "anim": "LEAP",
      "maxLv": 1,
      "spCost": 2,
      "fpCost": 4,
      "cd": 3,
      "req": {
        "lv": 15
      },
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "SLASH",
          "target": "SINGLE",
          "hits": 1,
          "power": 2.5,
          "bonusVsBossOrUniquePct": 30
        },
        {
          "tag": "BREAK",
          "val": 1
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "HOLD_RELEASE",
        "perfectBonus": []
      }
    },
    "nata_bash": {
      "id": "nata_bash",
      "owner": "nata",
      "branch": "branchA",
      "name": "Hantam Perisai",
      "desc": "Hantaman perisai ke satu lawan sekaligus mengurangi Break musuh.",
      "kind": "ACTIVE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 0,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "BLUNT",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.2
        },
        {
          "tag": "BREAK",
          "val": 1
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "AV_SHIFT",
            "target": "ENEMY",
            "pct": 15
          }
        ]
      }
    },
    "nata_taunt": {
      "id": "nata_taunt",
      "owner": "nata",
      "branch": "branchA",
      "name": "Tahan Garis",
      "desc": "Memancing perhatian musuh ke arah Nata sambil memasang perisai pelindung.",
      "kind": "ACTIVE",
      "anim": "CHARGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 2,
      "req": {},
      "effects": [
        {
          "tag": "GUARD_COVER",
          "mode": "TAUNT",
          "turns": 2
        },
        {
          "tag": "SHIELD",
          "target": "SELF",
          "scale": "END",
          "power": 1.4,
          "turns": 2
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "BUFF",
            "stat": "DEF",
            "pct": 25,
            "turns": 2,
            "target": "SELF"
          }
        ]
      }
    },
    "nata_twin": {
      "id": "nata_twin",
      "owner": "nata",
      "branch": "branchA",
      "name": "Tebasan Pelindung",
      "desc": "Menebas satu lawan sambil memberi perisai ke rekan dengan HP terendah.",
      "kind": "ACTIVE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 1,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "SLASH",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.35
        },
        {
          "tag": "SHIELD",
          "target": "LOWEST_ALLY",
          "scale": "END",
          "power": 0.9,
          "turns": 2
        }
      ],
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": [
          {
            "tag": "RESOURCE",
            "type": "FP",
            "delta": 1
          }
        ]
      }
    },
    "nata_sturdy": {
      "id": "nata_sturdy",
      "owner": "nata",
      "branch": "branchA",
      "name": "Kuda-Kuda Penjaga",
      "desc": "Meningkatkan DEF serta memperkuat serangan balik Riposte milik Nata.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {},
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "STAT_MOD",
          "defPctPerLv": 6
        },
        {
          "tag": "PARRY_MOD",
          "ripostePowerPctPerLv": 15
        }
      ]
    },
    "nata_u_cover": {
      "id": "nata_u_cover",
      "owner": "nata",
      "branch": "branchB",
      "name": "Perisai Ikatan",
      "desc": "Otomatis melindungi rekan ber-HP kritis sambil meredam damage yang masuk.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "GUARD_COVER",
          "mode": "COVER_LOW_HP",
          "hpThresholdPct": 35,
          "mitigatePctByLv": [
            25,
            35,
            45
          ]
        }
      ]
    },
    "nata_u_link": {
      "id": "nata_u_link",
      "owner": "nata",
      "branch": "branchB",
      "name": "Ikatan Balasan",
      "desc": "Melancarkan tebasan susulan setiap kali Sora berhasil menangkis penuh.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "ON_SORA_FULL_PARRY",
          "followUpPowerByLv": [
            0.65,
            0.8,
            0.95
          ],
          "dmgType": "SLASH"
        }
      ]
    },
    "nata_u_rally": {
      "id": "nata_u_rally",
      "owner": "nata",
      "branch": "branchB",
      "name": "Sumpah Penyelamat",
      "desc": "Memberi perisai pelindung dan menghapus debuff dari seluruh anggota tim.",
      "kind": "ACTIVE",
      "anim": "CHARGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 3,
      "cd": 2,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "SHIELD",
          "target": "ALL_ALLIES",
          "scale": "END",
          "power": 1.25,
          "turns": 2
        },
        {
          "tag": "CLEANSE",
          "target": "ALL_ALLIES",
          "count": 1
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "HEAL",
            "target": "ALL_ALLIES",
            "pctMaxHp": 12,
            "source": "REGEN"
          }
        ]
      }
    },
    "nata_u_key": {
      "id": "nata_u_key",
      "owner": "nata",
      "branch": "branchB",
      "name": "Keystone: Serangan Serentak",
      "desc": "Menebas lawan, memajukan giliran Sora, dan menaikkan ATK Nata serta Sora.",
      "kind": "KEYSTONE",
      "anim": "LUNGE",
      "maxLv": 1,
      "spCost": 2,
      "fpCost": 4,
      "cd": 3,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "SLASH",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.7
        },
        {
          "tag": "AV_SHIFT",
          "target": "SORA",
          "pct": -45
        },
        {
          "tag": "BUFF",
          "stat": "ATK",
          "pct": 20,
          "turns": 2,
          "target": "SELF_AND_SORA"
        }
      ],
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": []
      }
    },
    "kensei_slash": {
      "id": "kensei_slash",
      "owner": "kensei",
      "branch": "branchA",
      "name": "Tebasan Barisan",
      "desc": "Tebasan ke satu musuh sambil mengisi meteran dukungan tim.",
      "kind": "ACTIVE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 0,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "SLASH",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.3
        },
        {
          "tag": "RESOURCE",
          "type": "SUPPORT_GAUGE",
          "delta": 12
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": []
      }
    },
    "kensei_wall": {
      "id": "kensei_wall",
      "owner": "kensei",
      "branch": "branchA",
      "name": "Benteng Aegis",
      "desc": "Memancing serangan musuh sambil memasang perisai tebal dan menaikkan DEF.",
      "kind": "ACTIVE",
      "anim": "CHARGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 2,
      "req": {},
      "effects": [
        {
          "tag": "GUARD_COVER",
          "mode": "TAUNT",
          "turns": 2
        },
        {
          "tag": "SHIELD",
          "target": "SELF",
          "scale": "END",
          "power": 1.7,
          "turns": 2
        },
        {
          "tag": "BUFF",
          "stat": "DEF",
          "pct": 30,
          "turns": 2,
          "target": "SELF"
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "PARRY_MOD",
            "reflectPct": 20,
            "turns": 2
          }
        ]
      }
    },
    "kensei_slam": {
      "id": "kensei_slam",
      "owner": "kensei",
      "branch": "branchA",
      "name": "Guncangan Perisai",
      "desc": "Hantaman area yang melukai dan mengurangi Break musuh secara serentak.",
      "kind": "ACTIVE",
      "anim": "LEAP",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 3,
      "cd": 2,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "BLUNT",
          "target": "AOE",
          "hits": 1,
          "power": 1.2
        },
        {
          "tag": "BREAK",
          "val": 1,
          "target": "AOE"
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "DEBUFF",
            "stat": "ATK",
            "pct": -20,
            "turns": 2,
            "target": "AOE"
          }
        ]
      }
    },
    "kensei_plate": {
      "id": "kensei_plate",
      "owner": "kensei",
      "branch": "branchA",
      "name": "Zirah Komandan",
      "desc": "Meningkatkan Max HP dan DEF Kensei secara permanen.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {},
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "STAT_MOD",
          "maxHpPctPerLv": 6,
          "defPctPerLv": 6
        }
      ]
    },
    "kensei_u_aura": {
      "id": "kensei_u_aura",
      "owner": "kensei",
      "branch": "branchB",
      "name": "Disiplin Formasi",
      "desc": "Menaikkan ATK dan DEF seluruh tim serta mempercepat pengisian meteran dukungan.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "PARTY_AURA",
          "atkPctPerLv": 4,
          "defPctPerLv": 4,
          "supportGaugeBonusPct": 25
        }
      ]
    },
    "kensei_u_advance": {
      "id": "kensei_u_advance",
      "owner": "kensei",
      "branch": "branchB",
      "name": "Komando Serbu",
      "desc": "Memajukan giliran seluruh tim sekaligus meningkatkan ATK mereka.",
      "kind": "ACTIVE",
      "anim": "CHARGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 3,
      "cd": 3,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "AV_SHIFT",
          "target": "ALL_ALLIES",
          "pct": -30
        },
        {
          "tag": "BUFF",
          "stat": "ATK",
          "pct": 25,
          "turns": 2,
          "target": "ALL_ALLIES"
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "RESOURCE",
            "type": "FP",
            "delta": 1,
            "target": "ALL_ALLIES"
          }
        ]
      }
    },
    "kensei_u_formguard": {
      "id": "kensei_u_formguard",
      "owner": "kensei",
      "branch": "branchB",
      "name": "Formasi Tahan Gempur",
      "desc": "Meredam damage yang masuk ke tim sambil memasang perisai untuk semua rekan.",
      "kind": "ACTIVE",
      "anim": "CHARGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 3,
      "cd": 3,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "GUARD_COVER",
          "mode": "FORMATION_GUARD",
          "mitigatePct": 40,
          "turns": 1
        },
        {
          "tag": "SHIELD",
          "target": "ALL_ALLIES",
          "scale": "END",
          "power": 1.0,
          "turns": 2
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "CLEANSE",
            "target": "ALL_ALLIES",
            "count": 1
          }
        ]
      }
    },
    "kensei_u_key": {
      "id": "kensei_u_key",
      "owner": "kensei",
      "branch": "branchB",
      "name": "Keystone: Serangan Koalisi",
      "desc": "Tebasan kuat yang mengurangi Break musuh dan mengisi besar meteran dukungan.",
      "kind": "KEYSTONE",
      "anim": "LUNGE",
      "maxLv": 1,
      "spCost": 2,
      "fpCost": 4,
      "cd": 4,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "SLASH",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.85
        },
        {
          "tag": "BREAK",
          "val": 1
        },
        {
          "tag": "RESOURCE",
          "type": "SUPPORT_GAUGE",
          "delta": 40
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "RESOURCE",
            "type": "SUPPORT_GAUGE",
            "delta": 15
          }
        ]
      }
    },
    "aoi_cut": {
      "id": "aoi_cut",
      "owner": "aoi",
      "branch": "branchA",
      "name": "Sayatan Nadi",
      "desc": "Sayatan cepat ke satu lawan dengan peluang menimbulkan efek Bleed.",
      "kind": "ACTIVE",
      "anim": "LUNGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 0,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "PIERCE",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.2
        },
        {
          "tag": "AILMENT",
          "type": "BLEED",
          "chance": 70,
          "turns": 3,
          "target": "ENEMY"
        }
      ],
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": [
          {
            "tag": "DEBUFF",
            "stat": "ATK",
            "pct": -15,
            "turns": 2,
            "target": "ENEMY"
          }
        ]
      }
    },
    "aoi_bandage": {
      "id": "aoi_bandage",
      "owner": "aoi",
      "branch": "branchA",
      "name": "Perban Darurat",
      "desc": "Memulihkan HP dan menghapus efek status buruk dari satu rekan.",
      "kind": "ACTIVE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 1,
      "req": {},
      "effects": [
        {
          "tag": "HEAL",
          "target": "ALLY",
          "pctMaxHp": 28,
          "source": "FIELD_STIM"
        },
        {
          "tag": "CLEANSE",
          "target": "ALLY",
          "count": 1
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "HEAL",
            "target": "ALLY",
            "pctMaxHp": 10,
            "source": "FIELD_STIM"
          }
        ]
      }
    },
    "aoi_smoke": {
      "id": "aoi_smoke",
      "owner": "aoi",
      "branch": "branchA",
      "name": "Serbuk Pengalih",
      "desc": "Menebar serbuk pembuta ke semua musuh sambil memajukan giliran Aoi.",
      "kind": "ACTIVE",
      "anim": "SPIN",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 2,
      "req": {},
      "effects": [
        {
          "tag": "AILMENT",
          "type": "BLIND",
          "chance": 75,
          "turns": 2,
          "target": "AOE"
        },
        {
          "tag": "AV_SHIFT",
          "target": "SELF",
          "pct": -20
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "DEBUFF",
            "stat": "SPD",
            "pct": -15,
            "turns": 2,
            "target": "AOE"
          }
        ]
      }
    },
    "aoi_nimble": {
      "id": "aoi_nimble",
      "owner": "aoi",
      "branch": "branchA",
      "name": "Langkah Medis",
      "desc": "Meningkatkan SPD dan RES Aoi secara permanen.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {},
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "STAT_MOD",
          "spdPerLv": 4,
          "resPctPerLv": 8
        }
      ]
    },
    "aoi_u_kit": {
      "id": "aoi_u_kit",
      "owner": "aoi",
      "branch": "branchB",
      "name": "Tas Triage Khusus",
      "desc": "Menambah kuota stimulan lapangan dan meningkatkan daya pulih Aoi.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "FIELD_MOD",
          "fieldStimQuotaByLv": [
            3,
            4,
            5
          ],
          "healEffPctPerLv": 12
        }
      ]
    },
    "aoi_u_stim": {
      "id": "aoi_u_stim",
      "owner": "aoi",
      "branch": "branchB",
      "name": "Injeksi Stimulan",
      "desc": "Memulihkan HP, menghapus semua debuff, dan menaikkan RES satu rekan.",
      "kind": "ACTIVE",
      "anim": "CHARGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 1,
      "stimCost": 1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "HEAL",
          "target": "ALLY",
          "pctMaxHp": 50,
          "source": "FIELD_STIM"
        },
        {
          "tag": "CLEANSE",
          "target": "ALLY",
          "count": 99
        },
        {
          "tag": "BUFF",
          "stat": "RES",
          "pct": 40,
          "turns": 2,
          "target": "ALLY"
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "AV_SHIFT",
            "target": "ALLY",
            "pct": -25
          }
        ]
      }
    },
    "aoi_u_triage": {
      "id": "aoi_u_triage",
      "owner": "aoi",
      "branch": "branchB",
      "name": "Triage Lapangan",
      "desc": "Memulihkan HP seluruh tim sekaligus menyembuhkan Bleed dan Poison.",
      "kind": "ACTIVE",
      "anim": "CHARGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 3,
      "cd": 2,
      "stimCost": 1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "HEAL",
          "target": "ALL_ALLIES",
          "pctMaxHp": 32,
          "source": "FIELD_STIM"
        },
        {
          "tag": "CLEANSE",
          "target": "ALL_ALLIES",
          "types": [
            "BLEED",
            "POISON"
          ]
        }
      ],
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": [
          {
            "tag": "SHIELD",
            "target": "ALL_ALLIES",
            "scale": "MAX_HP",
            "power": 0.15,
            "turns": 2
          }
        ]
      }
    },
    "aoi_u_key": {
      "id": "aoi_u_key",
      "owner": "aoi",
      "branch": "branchB",
      "name": "Keystone: Adrenalin Darurat",
      "desc": "Memulihkan HP seluruh tim secara besar dan membangkitkan rekan yang tumbang.",
      "kind": "KEYSTONE",
      "anim": "CHARGE",
      "maxLv": 1,
      "spCost": 2,
      "fpCost": 4,
      "cd": 4,
      "stimCost": 1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "HEAL",
          "target": "ALL_ALLIES",
          "pctMaxHp": 45,
          "source": "FIELD_STIM",
          "reviveStandardPct": 40,
          "ironmanDeathSavePct": 25
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "CLEANSE",
            "target": "ALL_ALLIES",
            "count": 99
          }
        ]
      }
    },
    "kite_slash": {
      "id": "kite_slash",
      "owner": "kite",
      "branch": "branchA",
      "name": "Tebasan Ringan",
      "desc": "Tebasan lincah ke satu lawan yang memajukan giliran Kite berikutnya.",
      "kind": "ACTIVE",
      "anim": "LUNGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 0,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "SLASH",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.3
        },
        {
          "tag": "AV_SHIFT",
          "target": "SELF",
          "pct": -15
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "BUFF",
            "stat": "CRIT",
            "pct": 25,
            "turns": 1,
            "target": "SELF"
          }
        ]
      }
    },
    "kite_venom": {
      "id": "kite_venom",
      "owner": "kite",
      "branch": "branchA",
      "name": "Bilah Racun",
      "desc": "Tusukan beracun ke satu lawan dengan peluang tinggi menimbulkan Poison.",
      "kind": "ACTIVE",
      "anim": "LUNGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 1,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "PIERCE",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.25
        },
        {
          "tag": "AILMENT",
          "type": "POISON",
          "chance": 80,
          "turns": 3,
          "target": "ENEMY"
        }
      ],
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": []
      }
    },
    "kite_snare": {
      "id": "kite_snare",
      "owner": "kite",
      "branch": "branchA",
      "name": "Kait Kaki",
      "desc": "Serangan area yang melukai dan menunda giliran seluruh musuh.",
      "kind": "ACTIVE",
      "anim": "SPIN",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 2,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "BLUNT",
          "target": "AOE",
          "hits": 1,
          "power": 1.05
        },
        {
          "tag": "AV_SHIFT",
          "target": "ALL_ENEMIES",
          "pct": 20
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "DEBUFF",
            "stat": "SPD",
            "pct": -20,
            "turns": 2,
            "target": "AOE"
          }
        ]
      }
    },
    "kite_scout": {
      "id": "kite_scout",
      "owner": "kite",
      "branch": "branchA",
      "name": "Kaki Sunyi",
      "desc": "Meningkatkan SPD dan EVA Kite secara permanen.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {},
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "STAT_MOD",
          "spdPerLv": 5,
          "evaPctPerLv": 4
        }
      ]
    },
    "kite_u_map": {
      "id": "kite_u_map",
      "owner": "kite",
      "branch": "branchB",
      "name": "Radar Bayangan",
      "desc": "Memperluas jangkauan cahaya lentera di dungeon.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "FIELD_MOD",
          "detectTrap": true,
          "detectSecret": true,
          "lanternRadiusPct": 25
        }
      ]
    },
    "kite_u_scan": {
      "id": "kite_u_scan",
      "owner": "kite",
      "branch": "branchB",
      "name": "Pindai Titik Lemah",
      "desc": "Menandai satu musuh dengan status Exposed agar lebih rentan terkena CRIT.",
      "kind": "ACTIVE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "DEBUFF",
          "stat": "EXPOSED",
          "critBonusPct": 20,
          "turns": 3,
          "target": "ENEMY"
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "AV_SHIFT",
            "target": "SELF",
            "pct": -35
          }
        ]
      }
    },
    "kite_u_exploit": {
      "id": "kite_u_exploit",
      "owner": "kite",
      "branch": "branchB",
      "name": "Tusukan Celah",
      "desc": "Tusukan mematikan yang memberi bonus damage ke lawan Exposed atau terkena DoT.",
      "kind": "ACTIVE",
      "anim": "LUNGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 3,
      "cd": 2,
      "powerPerLv": 0.1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "PIERCE",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.85,
          "bonusVsExposedOrDotPct": 35
        }
      ],
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": []
      }
    },
    "kite_u_key": {
      "id": "kite_u_key",
      "owner": "kite",
      "branch": "branchB",
      "name": "Keystone: Mata Pengintai",
      "desc": "Serangan area yang menandai Exposed dan menghapus buff seluruh musuh.",
      "kind": "KEYSTONE",
      "anim": "SPIN",
      "maxLv": 1,
      "spCost": 2,
      "fpCost": 4,
      "cd": 3,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "PIERCE",
          "target": "AOE",
          "hits": 1,
          "power": 1.45
        },
        {
          "tag": "DEBUFF",
          "stat": "EXPOSED",
          "critBonusPct": 20,
          "turns": 2,
          "target": "ALL_ENEMIES"
        },
        {
          "tag": "DISPEL",
          "target": "ALL_ENEMIES",
          "count": 2
        }
      ],
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": [
          {
            "tag": "AV_SHIFT",
            "target": "ALL_ENEMIES",
            "pct": 15
          }
        ]
      }
    },
    "bento_bonk": {
      "id": "bento_bonk",
      "owner": "bento",
      "branch": "branchA",
      "name": "Hantaman Gada",
      "desc": "Hantaman gada ke satu lawan sekaligus mengurangi Break musuh.",
      "kind": "ACTIVE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 0,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "BLUNT",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.3
        },
        {
          "tag": "BREAK",
          "val": 1
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "AILMENT",
            "type": "WOUNDED",
            "chance": 60,
            "turns": 2,
            "target": "ENEMY"
          }
        ]
      }
    },
    "bento_crush": {
      "id": "bento_crush",
      "owner": "bento",
      "branch": "branchA",
      "name": "Pecah Pertahanan",
      "desc": "Hantaman pemecah pertahanan yang menurunkan DEF satu lawan.",
      "kind": "ACTIVE",
      "anim": "LEAP",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 1,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "BLUNT",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.35,
          "flags": [
            "GUARD_BREAK"
          ]
        },
        {
          "tag": "DEBUFF",
          "stat": "DEF",
          "pct": -20,
          "turns": 2,
          "target": "ENEMY"
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": []
      }
    },
    "bento_snack": {
      "id": "bento_snack",
      "owner": "bento",
      "branch": "branchA",
      "name": "Bekal Cepat",
      "desc": "Memulihkan HP dan menambah FP satu rekan dengan bekal cepat.",
      "kind": "ACTIVE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 2,
      "req": {},
      "effects": [
        {
          "tag": "HEAL",
          "target": "ALLY",
          "pctMaxHp": 22,
          "source": "RATION"
        },
        {
          "tag": "RESOURCE",
          "type": "FP",
          "delta": 2,
          "target": "ALLY"
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "BUFF",
            "stat": "ATK",
            "pct": 15,
            "turns": 2,
            "target": "ALLY"
          }
        ]
      }
    },
    "bento_hearty": {
      "id": "bento_hearty",
      "owner": "bento",
      "branch": "branchA",
      "name": "Tubuh Tangguh",
      "desc": "Meningkatkan Max HP dan RES Bento secara permanen.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {},
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "STAT_MOD",
          "maxHpPctPerLv": 6,
          "resPctPerLv": 8
        }
      ]
    },
    "bento_u_ration": {
      "id": "bento_u_ration",
      "owner": "bento",
      "branch": "branchB",
      "name": "Ransum Hangat",
      "desc": "Menaikkan Max HP tim, kebal dingin, dan pulih gratis di tempat istirahat aman.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "FIELD_MOD",
          "preBattleRation": true,
          "partyMaxHpPctByLv": [
            10,
            15,
            20
          ],
          "immuneColdZ6": true,
          "freeSafeAlcoveHeal": true
        }
      ]
    },
    "bento_u_feast": {
      "id": "bento_u_feast",
      "owner": "bento",
      "branch": "branchB",
      "name": "Sup Pemulih Tenaga",
      "desc": "Memulihkan HP, menambah FP, dan menaikkan DEF seluruh anggota tim.",
      "kind": "ACTIVE",
      "anim": "CHARGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 3,
      "cd": 3,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "HEAL",
          "target": "ALL_ALLIES",
          "pctMaxHp": 25,
          "source": "RATION"
        },
        {
          "tag": "RESOURCE",
          "type": "FP",
          "delta": 2,
          "target": "ALL_ALLIES"
        },
        {
          "tag": "BUFF",
          "stat": "DEF",
          "pct": 20,
          "turns": 2,
          "target": "ALL_ALLIES"
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "CLEANSE",
            "target": "ALL_ALLIES",
            "count": 1
          }
        ]
      }
    },
    "bento_u_spice": {
      "id": "bento_u_spice",
      "owner": "bento",
      "branch": "branchB",
      "name": "Lada Pembakar",
      "desc": "Serangan area yang menurunkan ATK dan berpeluang membutakan semua musuh.",
      "kind": "ACTIVE",
      "anim": "SPIN",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 2,
      "powerPerLv": 0.1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "BLUNT",
          "target": "AOE",
          "hits": 1,
          "power": 1.15
        },
        {
          "tag": "AILMENT",
          "type": "BLIND",
          "chance": 80,
          "turns": 2,
          "target": "AOE"
        },
        {
          "tag": "DEBUFF",
          "stat": "ATK",
          "pct": -20,
          "turns": 2,
          "target": "AOE"
        }
      ],
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": []
      }
    },
    "bento_u_key": {
      "id": "bento_u_key",
      "owner": "bento",
      "branch": "branchB",
      "name": "Keystone: Hidangan Legenda",
      "desc": "Memulihkan HP, menambah FP, serta menaikkan ATK, DEF, dan SPD seluruh tim.",
      "kind": "KEYSTONE",
      "anim": "CHARGE",
      "maxLv": 1,
      "spCost": 2,
      "fpCost": 4,
      "cd": 4,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "HEAL",
          "target": "ALL_ALLIES",
          "pctMaxHp": 40,
          "source": "RATION"
        },
        {
          "tag": "BUFF",
          "stat": "ATK",
          "pct": 20,
          "turns": 3,
          "target": "ALL_ALLIES"
        },
        {
          "tag": "BUFF",
          "stat": "DEF",
          "pct": 20,
          "turns": 3,
          "target": "ALL_ALLIES"
        },
        {
          "tag": "BUFF",
          "stat": "SPD",
          "pct": 20,
          "turns": 3,
          "target": "ALL_ALLIES"
        },
        {
          "tag": "RESOURCE",
          "type": "FP",
          "delta": 3,
          "target": "ALL_ALLIES"
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "CLEANSE",
            "target": "ALL_ALLIES",
            "count": 2
          }
        ]
      }
    },
    "akane_strike": {
      "id": "akane_strike",
      "owner": "akane",
      "branch": "branchA",
      "name": "Pukulan Landasan",
      "desc": "Hantaman pemecah pertahanan ke satu lawan sekaligus mengurangi Break musuh.",
      "kind": "ACTIVE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 0,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "BLUNT",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.4,
          "flags": [
            "GUARD_BREAK"
          ]
        },
        {
          "tag": "BREAK",
          "val": 1
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "HOLD_RELEASE",
        "perfectBonus": []
      }
    },
    "akane_quake": {
      "id": "akane_quake",
      "owner": "akane",
      "branch": "branchA",
      "name": "Hantam Lantai",
      "desc": "Hantaman tanah yang melukai semua musuh dan menunda giliran mereka.",
      "kind": "ACTIVE",
      "anim": "LEAP",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 3,
      "cd": 2,
      "powerPerLv": 0.1,
      "req": {},
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "BLUNT",
          "target": "AOE",
          "hits": 1,
          "power": 1.3
        },
        {
          "tag": "AV_SHIFT",
          "target": "ALL_ENEMIES",
          "pct": 15
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "DEBUFF",
            "stat": "DEF",
            "pct": -15,
            "turns": 2,
            "target": "AOE"
          }
        ]
      }
    },
    "akane_brace": {
      "id": "akane_brace",
      "owner": "akane",
      "branch": "branchA",
      "name": "Tempaan Baja",
      "desc": "Memasang perisai pelindung pada diri sendiri sambil menaikkan ATK.",
      "kind": "ACTIVE",
      "anim": "CHARGE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 2,
      "req": {},
      "effects": [
        {
          "tag": "SHIELD",
          "target": "SELF",
          "scale": "END",
          "power": 1.5,
          "turns": 2
        },
        {
          "tag": "BUFF",
          "stat": "ATK",
          "pct": 25,
          "turns": 2,
          "target": "SELF"
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "RESOURCE",
            "type": "FP",
            "delta": 1
          }
        ]
      }
    },
    "akane_arm": {
      "id": "akane_arm",
      "owner": "akane",
      "branch": "branchA",
      "name": "Lengan Pandai Besi",
      "desc": "Meningkatkan ATK dan kekuatan serangan tumpul Akane secara permanen.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {},
      "effects": [
        {
          "tag": "PASSIVE_HOOK",
          "trigger": "STAT_MOD",
          "atkPctPerLv": 5,
          "bluntDmgPctPerLv": 6
        }
      ]
    },
    "akane_u_forge": {
      "id": "akane_u_forge",
      "owner": "akane",
      "branch": "branchB",
      "name": "Bengkel Mahakarya",
      "desc": "Membuka tempa tingkat tinggi, memberi diskon tempa, dan menyetel bilah ganda.",
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "FIELD_MOD",
          "unlockHighForge": true,
          "reinforceDiscountPctByLv": [
            10,
            20,
            30
          ],
          "dualBladeTuning": true
        }
      ]
    },
    "akane_u_shatter": {
      "id": "akane_u_shatter",
      "owner": "akane",
      "branch": "branchB",
      "name": "Armor Shatter",
      "desc": "Hantaman keras yang menurunkan DEF, menghapus buff, dan mengurangi Break musuh.",
      "kind": "ACTIVE",
      "anim": "LEAP",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 3,
      "cd": 2,
      "powerPerLv": 0.1,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "BLUNT",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.65
        },
        {
          "tag": "DEBUFF",
          "stat": "DEF",
          "pct": -35,
          "turns": 3,
          "target": "ENEMY"
        },
        {
          "tag": "DISPEL",
          "target": "ENEMY",
          "count": 2
        },
        {
          "tag": "BREAK",
          "val": 1
        }
      ],
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": []
      }
    },
    "akane_u_whet": {
      "id": "akane_u_whet",
      "owner": "akane",
      "branch": "branchB",
      "name": "Field Whetting",
      "desc": "Mengasah senjata satu rekan untuk menaikkan ATK dan peluang CRIT sementara.",
      "kind": "ACTIVE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 2,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "BUFF",
          "stat": "ATK",
          "pct": 30,
          "turns": 3,
          "target": "ALLY"
        },
        {
          "tag": "BUFF",
          "stat": "CRIT",
          "pct": 20,
          "turns": 3,
          "target": "ALLY"
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "SINGLE",
        "perfectBonus": [
          {
            "tag": "AV_SHIFT",
            "target": "ALLY",
            "pct": -20
          }
        ]
      }
    },
    "akane_u_key": {
      "id": "akane_u_key",
      "owner": "akane",
      "branch": "branchB",
      "name": "Keystone: Palu Penghancur Baja",
      "desc": "Hantaman penembus DEF yang menurunkan DEF dan mengurangi Break musuh.",
      "kind": "KEYSTONE",
      "anim": "LEAP",
      "maxLv": 1,
      "spCost": 2,
      "fpCost": 4,
      "cd": 4,
      "req": {
        "flag": "UNIQUE_AWAKENED"
      },
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "BLUNT",
          "target": "SINGLE",
          "hits": 1,
          "power": 2.35,
          "ignoreDefPct": 40
        },
        {
          "tag": "BREAK",
          "val": 1
        },
        {
          "tag": "DEBUFF",
          "stat": "DEF",
          "pct": -30,
          "turns": 2,
          "target": "ENEMY"
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "HOLD_RELEASE",
        "perfectBonus": []
      }
    }
  },
  "SKILL_BRANCHES": {
    "sora": {
      "blade_arts": {
        "name": "Seni Pedang"
      },
      "stance_parry": {
        "name": "Kuda-Kuda, Tangan Kiri & Parry Mastery"
      },
      "fieldcraft": {
        "name": "Naluri Lapangan"
      },
      "dual_wield": {
        "name": "Seni Dua Bilah (Dual Wielder)",
        "reqFlag": "DUAL_WIELDER"
      }
    },
    "shiori": {
      "branchA": {
        "name": "Teknik Rapier"
      },
      "branchB": {
        "name": "Unique Skill: Foresight",
        "reqFlag": "UNIQUE_AWAKENED"
      }
    },
    "toma": {
      "branchA": {
        "name": "Katana Dua Tangan"
      },
      "branchB": {
        "name": "Unbroken Grit",
        "reqLv": 15
      }
    },
    "nata": {
      "branchA": {
        "name": "Pedang & Perisai Ringan"
      },
      "branchB": {
        "name": "Unique Skill: Bond",
        "reqFlag": "UNIQUE_AWAKENED"
      }
    },
    "kensei": {
      "branchA": {
        "name": "Ksatria Perisai Besar"
      },
      "branchB": {
        "name": "Unique Skill: Commander",
        "reqFlag": "UNIQUE_AWAKENED"
      }
    },
    "aoi": {
      "branchA": {
        "name": "Belati Cepat & P3K Dasar"
      },
      "branchB": {
        "name": "Unique Skill: Medic",
        "reqFlag": "UNIQUE_AWAKENED"
      }
    },
    "kite": {
      "branchA": {
        "name": "Pedang Ringan & Pengintaian"
      },
      "branchB": {
        "name": "Unique Skill: Detect",
        "reqFlag": "UNIQUE_AWAKENED"
      }
    },
    "bento": {
      "branchA": {
        "name": "Gada Pendek & Logistik"
      },
      "branchB": {
        "name": "Unique Skill: Chef",
        "reqFlag": "UNIQUE_AWAKENED"
      }
    },
    "akane": {
      "branchA": {
        "name": "Palu Tempa Berat"
      },
      "branchB": {
        "name": "Unique Skill: Blacksmith",
        "reqFlag": "UNIQUE_AWAKENED"
      }
    }
  },
  "SKILL_TREES": {
    "sora": {
      "blade_arts": [
        "sora_heavy",
        "sora_cleave",
        "sora_parry_skill",
        "sora_thrust",
        "sora_guardbreak",
        "sora_apex"
      ],
      "stance_parry": [
        "sora_stance_2",
        "sora_stance_3",
        "sora_style_free",
        "sora_style_shield",
        "sora_counter_mastery",
        "sora_razor_timing",
        "sora_deflect_impact"
      ],
      "fieldcraft": [
        "sora_lantern",
        "sora_feint_read",
        "sora_pouch_exp",
        "sora_quick_med",
        "sora_iron_nerve"
      ],
      "dual_wield": [
        "sora_dw_tempest",
        "sora_dw_cross",
        "sora_dw_connect",
        "sora_dw_deflect",
        "sora_dw_flow",
        "sora_dw_storm"
      ]
    },
    "shiori": {
      "branchA": [
        "shiori_lunge",
        "shiori_feint",
        "shiori_flurry",
        "shiori_keen"
      ],
      "branchB": [
        "shiori_u_peek",
        "shiori_u_slow",
        "shiori_u_intercept",
        "shiori_u_key"
      ]
    },
    "toma": {
      "branchA": [
        "toma_kesa",
        "toma_sweep",
        "toma_iai",
        "toma_muscle"
      ],
      "branchB": [
        "toma_u_grit",
        "toma_u_shatter",
        "toma_u_stand",
        "toma_u_key"
      ]
    },
    "nata": {
      "branchA": [
        "nata_bash",
        "nata_taunt",
        "nata_twin",
        "nata_sturdy"
      ],
      "branchB": [
        "nata_u_cover",
        "nata_u_link",
        "nata_u_rally",
        "nata_u_key"
      ]
    },
    "kensei": {
      "branchA": [
        "kensei_slash",
        "kensei_wall",
        "kensei_slam",
        "kensei_plate"
      ],
      "branchB": [
        "kensei_u_aura",
        "kensei_u_advance",
        "kensei_u_formguard",
        "kensei_u_key"
      ]
    },
    "aoi": {
      "branchA": [
        "aoi_cut",
        "aoi_bandage",
        "aoi_smoke",
        "aoi_nimble"
      ],
      "branchB": [
        "aoi_u_kit",
        "aoi_u_stim",
        "aoi_u_triage",
        "aoi_u_key"
      ]
    },
    "kite": {
      "branchA": [
        "kite_slash",
        "kite_venom",
        "kite_snare",
        "kite_scout"
      ],
      "branchB": [
        "kite_u_map",
        "kite_u_scan",
        "kite_u_exploit",
        "kite_u_key"
      ]
    },
    "bento": {
      "branchA": [
        "bento_bonk",
        "bento_crush",
        "bento_snack",
        "bento_hearty"
      ],
      "branchB": [
        "bento_u_ration",
        "bento_u_feast",
        "bento_u_spice",
        "bento_u_key"
      ]
    },
    "akane": {
      "branchA": [
        "akane_strike",
        "akane_quake",
        "akane_brace",
        "akane_arm"
      ],
      "branchB": [
        "akane_u_forge",
        "akane_u_shatter",
        "akane_u_whet",
        "akane_u_key"
      ]
    }
  },
  "RAID_ASSISTS": {
    "assist_squad": {
      "id": "assist_squad",
      "name": "Bantuan Regu",
      "reqFlags": [],
      "supportGaugeCost": 100,
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "SLASH",
          "target": "AOE",
          "hits": 1,
          "power": 1.4
        }
      ]
    },
    "assist_limit": {
      "id": "assist_limit",
      "reqFlags": ["UNIQUE_AWAKENED"],
      "owners": [
        "Raiden",
        "Dante"
      ],
      "uniqueSkill": "Limit Break",
      "guild": "Aegis Vanguard / Ashwake",
      "supportGaugeCost": 100,
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "SLASH",
          "target": "SINGLE",
          "hits": 1,
          "power": 2.6,
          "scaleByZone": true
        }
      ]
    },
    "assist_laststand": {
      "id": "assist_laststand",
      "reqFlags": ["UNIQUE_AWAKENED"],
      "owners": [
        "Goro"
      ],
      "uniqueSkill": "Last Stand",
      "guild": "Iron Lotus",
      "supportGaugeCost": 100,
      "effects": [
        {
          "tag": "DMG",
          "scale": "MIGHT",
          "dmgType": "SLASH",
          "target": "AOE",
          "hits": 1,
          "power": 1.9,
          "bonusIfPartyAvgHpBelow50Pct": 40
        }
      ]
    },
    "assist_guardian": {
      "id": "assist_guardian",
      "reqFlags": ["UNIQUE_AWAKENED"],
      "owners": [
        "Baku",
        "Reina"
      ],
      "uniqueSkill": "Guardian",
      "guild": "Aegis Vanguard / Iron Lotus",
      "supportGaugeCost": 100,
      "effects": [
        {
          "tag": "GUARD_COVER",
          "mode": "FORMATION_GUARD",
          "mitigatePct": 60,
          "turns": 1
        },
        {
          "tag": "SHIELD",
          "target": "ALL_ALLIES",
          "scale": "MAX_HP",
          "power": 0.25,
          "turns": 2
        },
        {
          "tag": "CLEANSE",
          "target": "ALL_ALLIES",
          "count": 1
        }
      ]
    },
    "assist_medic": {
      "id": "assist_medic",
      "reqFlags": ["UNIQUE_AWAKENED"],
      "owners": [
        "Satsuki"
      ],
      "uniqueSkill": "Medic",
      "guild": "Iron Lotus",
      "supportGaugeCost": 100,
      "effects": [
        {
          "tag": "HEAL",
          "target": "ALL_ALLIES",
          "pctMaxHp": 45,
          "source": "FIELD_STIM"
        },
        {
          "tag": "CLEANSE",
          "target": "ALL_ALLIES",
          "count": 99
        },
        {
          "tag": "BUFF",
          "stat": "RES",
          "pct": 30,
          "turns": 2,
          "target": "ALL_ALLIES"
        }
      ]
    },
    "assist_pettamer": {
      "id": "assist_pettamer",
      "reqFlags": ["UNIQUE_AWAKENED"],
      "owners": [
        "Mikan"
      ],
      "uniqueSkill": "Pet Tamer",
      "guild": "Independen",
      "supportGaugeCost": 100,
      "effects": [
        {
          "tag": "DMG",
          "scale": "AGI",
          "dmgType": "PIERCE",
          "target": "MULTI",
          "hits": 3,
          "power": 0.7
        },
        {
          "tag": "AV_SHIFT",
          "target": "ENEMY",
          "pct": 30
        },
        {
          "tag": "AILMENT",
          "type": "BLEED",
          "chance": 100,
          "turns": 3,
          "target": "ENEMY"
        }
      ]
    }
  },
  "SPECIAL_ENEMY_TAGS": {
    "kagerou": {
      "id": "kagerou",
      "name": "Kagerou",
      "uniqueSkill": "Mimic",
      "tag": "MIMIC_COPY",
      "desc": "Mencatat lastSoraSkillId & pola QTE-nya lalu membalas salinan persis jurus tersebut."
    },
    "yomi": {
      "id": "yomi",
      "name": "Yomi",
      "uniqueSkill": "Phantom Step",
      "tag": "PARRY_FEINT_DOUBLE",
      "endTurnAvShiftSelfPct": -25,
      "disableRetreatZone": 8,
      "desc": "2 cincin bayangan acak (FEINT_DOUBLE), AV Self -25% tiap akhir giliran; Retreat nonaktif di Z8."
    },
    "sable": {
      "id": "sable",
      "name": "Sable",
      "uniqueSkill": "Trapbreaker (PK)",
      "tag": "HAZARD_BLEED",
      "trapName": "Chime Snare",
      "hpDrainPct": 10,
      "avPenaltyPct": 15,
      "turns": 2,
      "desc": "Menanam Chime Snare: -10% HP & AV +15% tiap Basic Attack selama 2t sebelum di-DISPEL."
    },
    "mugen": {
      "id": "mugen",
      "name": "Mugen",
      "uniqueSkill": "Guardian (Jangkar Aeterna)",
      "tag": "IRON_BULWARK",
      "dmgMitigatePct": 40,
      "brokenBy": [
        "GUARD_BREAK",
        "BROKEN"
      ],
      "desc": "Memulai laga dengan Iron Bulwark (-40% dmg masuk hingga terkena GUARD_BREAK atau BROKEN)."
    }
  },
  "TOWN_SERVICES": {
    "market": {
      "name": "Pasar Umum",
      "shopMaxGrade": "UNCOMMON",
      "appraiseMaxGrade": "RARE"
    },
    "forge": {
      "name": "Tempa"
    },
    "quest_board": {
      "name": "Papan Quest"
    },
    "inn": {
      "name": "Penginapan",
      "cost": 35
    },
    "glass_ledger": {
      "name": "Glass Ledger",
      "reqFlag": "GUILD_ACCESS"
    },
    "silver_compass": {
      "name": "Silver Compass",
      "reqFlag": "GUILD_ACCESS"
    },
    "bell_chronicle": {
      "name": "Bell Chronicle",
      "reqFlag": "GUILD_ACCESS"
    },
    "appraiser": {
      "name": "Jinpei",
      "reqFlag": "JINPEI_ACTIVE",
      "appraiseMaxGrade": "MYTH"
    }
  },
  "BAG_LIMITS": {"perConsumable":10,"gearSlots":12,"pouch":{"potion":7,"med":5,"revive":3}},
  "BEAT_TEMPOS": {
    "LAMBAT": {
      "windup": 380,
      "hold": 220,
      "swing": 260
    },
    "NORMAL": {
      "windup": 360,
      "hold": 150,
      "swing": 200
    },
    "CEPAT": {
      "windup": 300,
      "hold": 90,
      "swing": 170
    }
  },
  "PARRY_CONFIG": {"windowBeforeMs":140,"windowAfterMs":70,"fpPerBeat":1,"riposteBasePower":1.2,"breakOnFull":0,"approachMs":400,"approachPct":45,"riposteAoeBonusPct":0,"fpOnBasicAttack":1},
  "MONSTER_SPECIES": {
    "mon_z1_wolf": {
      "id": "mon_z1_wolf",
      "strikePoint": {"xPct":2,"yPct":68},
      "archetypeId": "arch_beast",
      "zone": 1,
      "role": "MOB",
      "name": "Serigala Padang",
      "desc": "Pemburu lincah yang berkeliaran di padang rumput dan menyerang dengan gigitan serta cakaran ganda. Kulitnya cukup liat menahan benturan tumpul, tetapi mudah terbelah oleh tebasan tajam.",
      "weak": [
        "SLASH"
      ],
      "resist": [
        "BLUNT"
      ],
      "tags": [
        "BLEED"
      ],
      "statMod": {},
      "moves": [
        "mv_z1_wolf_bite",
        "mv_z1_wolf_claw"
      ],
      "elite": {
        "name": "Serigala Padang Pemimpin",
        "addMoves": [
          "mv_z1_wolf_pounce"
        ]
      }
    },
    "mon_z1_raider": {
      "id": "mon_z1_raider",
      "strikePoint": {"xPct":7,"yPct":42},
      "archetypeId": "arch_skirmisher",
      "zone": 1,
      "role": "MOB",
      "name": "Penjarah Padang",
      "desc": "Bandit bersenjata karat yang gemar menipu lawan dengan tebasan tipuan dan bom asap. Pakaian lapisnya meredam tebasan lebar, namun celahnya terbuka lebar terhadap tusukan cepat.",
      "weak": [
        "PIERCE"
      ],
      "resist": [
        "SLASH"
      ],
      "tags": [
        "BLIND"
      ],
      "statMod": {},
      "moves": [
        "mv_z1_raider_stab",
        "mv_z1_raider_feint",
        "mv_z1_raider_smoke"
      ],
      "elite": {
        "name": "Penjarah Veteran",
        "tempoMult": 0.9
      }
    },
    "mon_z1_slime": {
      "id": "mon_z1_slime",
      "strikePoint": {"xPct":6,"yPct":87},
      "archetypeId": "arch_ooze",
      "zone": 1,
      "role": "MOB",
      "name": "Lendir Embun",
      "desc": "Makhluk kenyal yang melontarkan ludah asam dan melompat menghantam mangsanya. Tubuh gelnya menyerap tusukan dengan mudah, tetapi hancur seketika jika dihantam senjata tumpul.",
      "weak": [
        "BLUNT"
      ],
      "resist": [
        "PIERCE"
      ],
      "tags": [
        "POISON"
      ],
      "statMod": {},
      "moves": [
        "mv_z1_slime_slam",
        "mv_z1_slime_spit",
        "mv_z1_slime_bounce"
      ],
      "elite": {
        "name": "Lendir Embun Pekat",
        "statMod": {
          "hp": 1.2
        },
        "addMoves": [
          "mv_z1_slime_burst"
        ]
      }
    },
    "mon_z1_sentinel": {
      "id": "mon_z1_sentinel",
      "strikePoint": {"xPct":7,"yPct":69},
      "archetypeId": "arch_armored",
      "zone": 1,
      "role": "MOB",
      "name": "Penjaga Batu Lonceng",
      "desc": "Konstruk batu kuno yang berjaga dengan perisai tebal dan tebasan dua arah. Cangkang batunya menangkis bilah tajam, sehingga hanya hantaman tumpul yang mampu meretakkannya.",
      "weak": [
        "BLUNT"
      ],
      "resist": [
        "SLASH",
        "PIERCE"
      ],
      "tags": [
        "DEF_HIGH"
      ],
      "statMod": {},
      "moves": [
        "mv_z1_sentinel_bash",
        "mv_z1_sentinel_double"
      ],
      "elite": {
        "name": "Penjaga Lonceng Tua",
        "addMoves": [
          "mv_z1_sentinel_toll"
        ]
      }
    },
    "mon_z1_raider_chief": {
      "id": "mon_z1_raider_chief",
      "strikePoint": {"xPct":9,"yPct":77},
      "archetypeId": "arch_skirmisher",
      "zone": 1,
      "role": "MINI_BOSS",
      "name": "Kepala Penjarah",
      "desc": "Pemimpin gerombolan penjarah yang mengayunkan rangkaian kapak sambil menutup pandangan dengan bom asap. Pertahanannya tangguh menahan tebasan, tetapi rentan ditembus serangan tusuk.",
      "weak": [
        "PIERCE"
      ],
      "resist": [
        "SLASH"
      ],
      "tags": [
        "LEADER"
      ],
      "statMod": {"hp":1.8},
      "moves": [
        "mv_z1_raider_stab",
        "mv_z1_chief_combo",
        "mv_z1_raider_smoke"
      ],
      "shift": {
        "on": "HP_BELOW",
        "hpPct": 50,
        "tempoMult": 0.85
      }
    }
  },
  "DUELISTS": {
    "duel_masaru": {"id":"duel_masaru","name":"Masaru","archetypeId":"arch_skirmisher","zone":1,"sprite":"char_npc_player","weak":["BLUNT"],"resist":[],"breakGauge":5,"statMod":{"hp":2.6,"atk":0.6},"moves":["mv_duel_masaru_cross","mv_duel_masaru_chain","mv_duel_masaru_probe"],"shift":{"on":"HP_BELOW","hpPct":70,"tempoMult":0.9}}
  },
  "MONSTER_MOVES": {
    "mv_z1_wolf_bite": {
      "id": "mv_z1_wolf_bite",
      "owner": "mon_z1_wolf",
      "name": "Gigitan",
      "target": "SINGLE",
      "power": 1,
      "dmgType": "SLASH",
      "beats": [
        {
          "tempo": "CEPAT"
        }
      ]
    },
    "mv_z1_wolf_claw": {
      "id": "mv_z1_wolf_claw",
      "owner": "mon_z1_wolf",
      "name": "Cakar Ganda",
      "target": "SINGLE",
      "power": 0.6,
      "dmgType": "SLASH",
      "effects": [
        {
          "tag": "AILMENT",
          "type": "BLEED",
          "chance": 30,
          "turns": 2,
          "target": "ENEMY"
        }
      ],
      "beats": [
        {
          "tempo": "CEPAT",
          "gap": 220
        },
        {
          "tempo": "CEPAT"
        }
      ]
    },
    "mv_z1_wolf_pounce": {
      "id": "mv_z1_wolf_pounce",
      "owner": "mon_z1_wolf",
      "name": "Terkam",
      "target": "SINGLE",
      "power": 1.4,
      "dmgType": "PIERCE",
      "beats": [
        {
          "tempo": "CEPAT",
          "hold": 200,
          "holdMax": 550
        }
      ]
    },
    "mv_z1_raider_stab": {
      "id": "mv_z1_raider_stab",
      "owner": "mon_z1_raider",
      "name": "Tusukan Karat",
      "target": "SINGLE",
      "power": 1,
      "dmgType": "PIERCE",
      "beats": [
        {
          "tempo": "NORMAL"
        }
      ]
    },
    "mv_z1_raider_feint": {
      "id": "mv_z1_raider_feint",
      "owner": "mon_z1_raider",
      "name": "Tebasan Tipu",
      "target": "SINGLE",
      "power": 1.2,
      "dmgType": "SLASH",
      "beats": [
        {
          "tempo": "NORMAL",
          "hold": 150,
          "holdMax": 650
        }
      ]
    },
    "mv_z1_raider_smoke": {
      "id": "mv_z1_raider_smoke",
      "owner": "mon_z1_raider",
      "name": "Bom Asap",
      "target": "AOE",
      "power": 0.4,
      "dmgType": "BLUNT",
      "stay": true,
      "projectile": "bomb",
      "flight": ["EVEN","DART"],
      "fx": "smoke",
      "effects": [
        {
          "tag": "AILMENT",
          "type": "BLIND",
          "chance": 50,
          "turns": 2,
          "target": "ENEMY"
        }
      ],
      "beats": [
        {
          "tempo": "LAMBAT",
          "swing": 900
        }
      ]
    },
    "mv_z1_slime_slam": {
      "id": "mv_z1_slime_slam",
      "owner": "mon_z1_slime",
      "name": "Hantaman Lendir",
      "target": "SINGLE",
      "power": 1.1,
      "dmgType": "BLUNT",
      "beats": [
        {
          "tempo": "LAMBAT"
        }
      ]
    },
    "mv_z1_slime_spit": {
      "id": "mv_z1_slime_spit",
      "owner": "mon_z1_slime",
      "name": "Ludah Asam",
      "target": "SINGLE",
      "power": 0.8,
      "dmgType": "BLUNT",
      "stay": true,
      "projectile": "spit",
      "flight": ["EVEN","DART"],
      "fx": "splash",
      "effects": [
        {
          "tag": "AILMENT",
          "type": "POISON",
          "chance": 40,
          "turns": 3,
          "target": "ENEMY"
        }
      ],
      "beats": [
        {
          "tempo": "NORMAL",
          "swing": 800
        }
      ]
    },
    "mv_z1_slime_bounce": {
      "id": "mv_z1_slime_bounce",
      "owner": "mon_z1_slime",
      "name": "Lompatan Tunda",
      "target": "SINGLE",
      "power": 1.3,
      "dmgType": "BLUNT",
      "beats": [
        {
          "tempo": "LAMBAT",
          "hold": 300,
          "holdMax": 800
        }
      ]
    },
    "mv_z1_slime_burst": {
      "id": "mv_z1_slime_burst",
      "owner": "mon_z1_slime",
      "name": "Pecahan Embun",
      "target": "AOE",
      "power": 0.6,
      "dmgType": "BLUNT",
      "stay": true,
      "projectile": "spit",
      "flight": ["EVEN","DART"],
      "fx": "splash",
      "effects": [
        {
          "tag": "AILMENT",
          "type": "POISON",
          "chance": 50,
          "turns": 3,
          "target": "ENEMY"
        }
      ],
      "beats": [
        {
          "tempo": "LAMBAT",
          "swing": 900
        }
      ]
    },
    "mv_z1_sentinel_bash": {
      "id": "mv_z1_sentinel_bash",
      "owner": "mon_z1_sentinel",
      "name": "Hantam Perisai",
      "target": "SINGLE",
      "power": 1.2,
      "dmgType": "BLUNT",
      "beats": [
        {
          "tempo": "LAMBAT"
        }
      ]
    },
    "mv_z1_sentinel_double": {
      "id": "mv_z1_sentinel_double",
      "owner": "mon_z1_sentinel",
      "name": "Tebasan Dua Arah",
      "target": "SINGLE",
      "power": 0.7,
      "dmgType": "SLASH",
      "beats": [
        {
          "tempo": "NORMAL",
          "gap": 300
        },
        {
          "tempo": "NORMAL"
        }
      ]
    },
    "mv_z1_sentinel_toll": {
      "id": "mv_z1_sentinel_toll",
      "owner": "mon_z1_sentinel",
      "name": "Dentang Lonceng",
      "target": "SINGLE",
      "power": 0.8,
      "dmgType": "BLUNT",
      "stay": true,
      "projectile": "blunt",
      "flight": ["EVEN","DART"],
      "fx": "blunt",
      "beats": [
        {
          "tempo": "NORMAL",
          "swing": 700
        },
        {
          "tempo": "NORMAL",
          "swing": 700
        },
        {
          "tempo": "LAMBAT",
          "swing": 900
        }
      ],
      "telegraph": true
    },
    "mv_z1_chief_combo": {
      "id": "mv_z1_chief_combo",
      "owner": "mon_z1_raider_chief",
      "name": "Rangkaian Kapak",
      "target": "SINGLE",
      "power": 0.7,
      "dmgType": "SLASH",
      "beats": [
        {
          "tempo": "NORMAL"
        },
        {
          "tempo": "CEPAT"
        },
        {
          "tempo": "NORMAL",
          "hold": 150,
          "holdMax": 600
        }
      ]
    },
    "mv_generic_1": {
      "id": "mv_generic_1",
      "owner": "generic",
      "name": "Serangan",
      "target": "SINGLE",
      "power": 1,
      "dmgType": "BLUNT",
      "beats": [
        {
          "tempo": "NORMAL"
        }
      ]
    },
    "mv_generic_2": {
      "id": "mv_generic_2",
      "owner": "generic",
      "name": "Serangan Ganda",
      "target": "SINGLE",
      "power": 0.6,
      "dmgType": "BLUNT",
      "beats": [
        {
          "tempo": "NORMAL"
        },
        {
          "tempo": "NORMAL"
        }
      ]
    },
    "mv_eboss_l5_pounce": {
      "id": "mv_eboss_l5_pounce",
      "owner": "eboss_l5",
      "name": "Terkaman Raja",
      "target": "SINGLE",
      "power": 0.85,
      "dmgType": "PIERCE",
      "fx": "claw",
      "beats": [
        {
          "tempo": "CEPAT",
          "gap": 300
        },
        {
          "tempo": "CEPAT",
          "hold": 250,
          "holdMax": 900
        }
      ]
    },
    "mv_eboss_l5_frenzy": {
      "id": "mv_eboss_l5_frenzy",
      "owner": "eboss_l5",
      "name": "Amukan Taring",
      "target": "SINGLE",
      "power": 0.6,
      "dmgType": "SLASH",
      "fx": "bite",
      "effects": [
        {
          "tag": "AILMENT",
          "type": "BLEED",
          "chance": 40,
          "turns": 2,
          "target": "ENEMY"
        }
      ],
      "beats": [
        {
          "tempo": "CEPAT",
          "gap": 200
        },
        {
          "tempo": "CEPAT",
          "gap": 200
        },
        {
          "tempo": "CEPAT"
        }
      ]
    },
    "mv_eboss_l5_pack": {
      "id": "mv_eboss_l5_pack",
      "owner": "eboss_l5",
      "name": "Serbuan Kawanan",
      "target": "RANDOM",
      "power": 0.8,
      "dmgType": "SLASH",
      "fx": "dust",
      "beats": [
        {
          "tempo": "NORMAL"
        },
        {
          "tempo": "NORMAL"
        },
        {
          "tempo": "NORMAL"
        }
      ]
    },
    "mv_eboss_l5_howl": {
      "id": "mv_eboss_l5_howl",
      "owner": "eboss_l5",
      "name": "Lolongan Lembah",
      "target": "AOE",
      "power": 0.7,
      "dmgType": "BLUNT",
      "fx": "dust",
      "effects": [
        {
          "tag": "DEBUFF",
          "stat": "DEF",
          "pct": -15,
          "turns": 2,
          "target": "ENEMY"
        }
      ],
      "beats": [
        {
          "tempo": "LAMBAT",
          "hold": 250,
          "holdMax": 700
        }
      ],
      "telegraph": true
    },
    "mv_eboss_l5_hunt": {
      "id": "mv_eboss_l5_hunt",
      "owner": "eboss_l5",
      "name": "Incar yang Lemah",
      "target": "SINGLE",
      "targetRule": "LOWEST_HP",
      "power": 1.5,
      "dmgType": "PIERCE",
      "fx": "bite",
      "beats": [
        {
          "tempo": "LAMBAT"
        }
      ],
      "telegraph": true
    },
    "mv_boss_l10_rend": {
      "id": "mv_boss_l10_rend",
      "owner": "boss_l10",
      "name": "Koyakan",
      "target": "SINGLE",
      "power": 0.8,
      "dmgType": "SLASH",
      "fx": "claw",
      "effects": [
        {
          "tag": "AILMENT",
          "type": "BLEED",
          "chance": 40,
          "turns": 2,
          "target": "ENEMY"
        }
      ],
      "beats": [
        {
          "tempo": "CEPAT",
          "gap": 220
        },
        {
          "tempo": "CEPAT"
        }
      ]
    },
    "mv_boss_l10_feint": {
      "id": "mv_boss_l10_feint",
      "owner": "boss_l10",
      "name": "Langkah Hampa",
      "target": "SINGLE",
      "power": 1.5,
      "dmgType": "SLASH",
      "fx": "bite",
      "beats": [
        {
          "tempo": "NORMAL",
          "hold": 300,
          "holdMax": 900
        }
      ]
    },
    "mv_boss_l10_storm": {
      "id": "mv_boss_l10_storm",
      "owner": "boss_l10",
      "name": "Badai Taring",
      "target": "RANDOM",
      "power": 0.7,
      "dmgType": "SLASH",
      "fx": "bite",
      "beats": [
        {
          "tempo": "CEPAT"
        },
        {
          "tempo": "NORMAL"
        },
        {
          "tempo": "CEPAT"
        }
      ]
    },
    "mv_boss_l10_roar": {
      "id": "mv_boss_l10_roar",
      "owner": "boss_l10",
      "name": "Raungan Padang",
      "target": "AOE",
      "power": 1,
      "dmgType": "BLUNT",
      "fx": "dust",
      "beats": [
        {
          "tempo": "LAMBAT"
        }
      ],
      "telegraph": true
    },
    "mv_boss_l10_charge": {
      "id": "mv_boss_l10_charge",
      "owner": "boss_l10",
      "name": "Terjangan Alpha",
      "target": "AOE",
      "power": 0.45,
      "dmgType": "BLUNT",
      "fx": "dust",
      "beats": [
        {
          "tempo": "NORMAL"
        },
        {
          "tempo": "NORMAL"
        },
        {
          "tempo": "NORMAL"
        },
        {
          "tempo": "LAMBAT",
          "hold": 250,
          "holdMax": 800
        }
      ],
      "telegraph": true
    },
    "mv_duel_masaru_cross": {
      "id": "mv_duel_masaru_cross",
      "owner": "duel_masaru",
      "name": "Tebasan Menyilang",
      "target": "SINGLE",
      "power": 1.5,
      "dmgType": "SLASH",
      "beats": [
        {
          "tempo": "LAMBAT",
          "hold": 200,
          "holdMax": 800
        }
      ],
      "telegraph": true
    },
    "mv_duel_masaru_chain": {
      "id": "mv_duel_masaru_chain",
      "owner": "duel_masaru",
      "name": "Tebasan Beruntun",
      "target": "SINGLE",
      "power": 0.65,
      "dmgType": "SLASH",
      "beats": [
        {
          "tempo": "NORMAL"
        },
        {
          "tempo": "CEPAT"
        },
        {
          "tempo": "NORMAL"
        }
      ]
    },
    "mv_duel_masaru_probe": {
      "id": "mv_duel_masaru_probe",
      "owner": "duel_masaru",
      "name": "Tusukan Penguji",
      "target": "SINGLE",
      "power": 1.0,
      "dmgType": "PIERCE",
      "beats": [
        {
          "tempo": "CEPAT"
        }
      ]
    }
  },
  // Lembar tempur (P0 5.2d), kunci = nama lembar dasar. battle: karakter 4 baris (siaga; serangan; siap, tangkis, balas,
  // kembali; terkena, terhuyung, tumbang, bangkit), bos 3 baris (diam; terkena; Broken/tumbang). skill: moves = ID per
  // baris dari atas, cols = jumlah frame serangan, strikePoints = titik kena (atau titik lepas) dalam persen sel.
  "BATTLE_SHEETS": {
    "char_sora": {
      "battle": {"file":"char_sora_battle.webp","cell":128,"cols":4,"rows":4},
      "skill": {"file":"char_sora_skill.webp","cell":128,"cols":4,"moves":["sora_heavy","sora_cleave","sora_thrust","sora_guardbreak","sora_parry_skill"]}
    },
    "char_toma": {"battle": {"file":"char_toma_battle.webp","cell":128,"cols":4,"rows":4}},
    "char_shiori": {"battle": {"file":"char_shiori_battle.webp","cell":128,"cols":4,"rows":4}},
    "char_nata": {"battle": {"file":"char_nata_battle.webp","cell":128,"cols":4,"rows":4}},
    "char_kensei": {"battle": {"file":"char_kensei_battle.webp","cell":128,"cols":4,"rows":4}},
    "char_npc_player": {"battle": {"file":"char_npc_player_battle.webp","cell":128,"cols":4,"rows":4}},
    "mon_eboss_l5": {
      "battle": {"file":"mon_eboss_l5_battle.webp","cell":256,"cols":4,"rows":3},
      "skill": {
        "file": "mon_eboss_l5_skill.webp", "cell": 256, "cols": 6,
        "moves": ["mv_eboss_l5_pounce","mv_eboss_l5_frenzy","mv_eboss_l5_pack","mv_eboss_l5_howl","mv_eboss_l5_hunt"],
        "strikePoints": {
          "mv_eboss_l5_pounce": {"xPct":2,"yPct":70},
          "mv_eboss_l5_frenzy": {"xPct":6,"yPct":63},
          "mv_eboss_l5_pack": {"xPct":5,"yPct":74},
          "mv_eboss_l5_howl": {"xPct":8,"yPct":42},
          "mv_eboss_l5_hunt": {"xPct":8,"yPct":57}
        }
      }
    },
    "mon_boss_l10": {
      "battle": {"file":"mon_boss_l10_battle.webp","cell":256,"cols":4,"rows":3},
      "skill": {
        "file": "mon_boss_l10_skill.webp", "cell": 256, "cols": 6,
        "moves": ["mv_boss_l10_rend","mv_boss_l10_feint","mv_boss_l10_storm","mv_boss_l10_roar","mv_boss_l10_charge"],
        "strikePoints": {
          "mv_boss_l10_rend": {"xPct":6,"yPct":87},
          "mv_boss_l10_feint": {"xPct":19,"yPct":66},
          "mv_boss_l10_storm": {"xPct":19,"yPct":66},
          "mv_boss_l10_roar": {"xPct":19,"yPct":66},
          "mv_boss_l10_charge": {"xPct":7,"yPct":69}
        }
      }
    },
    "mon_z1_raider": {
      "skill": {"file":"mon_z1_raider_skill.webp","cell":96,"cols":4,"moves":["mv_z1_raider_smoke"],"strikePoints":{"mv_z1_raider_smoke":{"xPct":35,"yPct":12}}}
    },
    "mon_z1_raider_chief": {
      "skill": {"file":"mon_z1_raider_chief_skill.webp","cell":128,"cols":4,"moves":["mv_z1_raider_smoke"],"strikePoints":{"mv_z1_raider_smoke":{"xPct":29,"yPct":48}}}
    },
    "mon_z1_slime": {
      "skill": {
        "file": "mon_z1_slime_skill.webp", "cell": 96, "cols": 4,
        "moves": ["mv_z1_slime_spit","mv_z1_slime_burst"],
        "strikePoints": {"mv_z1_slime_spit":{"xPct":22,"yPct":67},"mv_z1_slime_burst":{"xPct":49,"yPct":56}}
      }
    },
    "mon_z1_sentinel": {
      "skill": {"file":"mon_z1_sentinel_skill.webp","cell":96,"cols":4,"moves":["mv_z1_sentinel_toll"],"strikePoints":{"mv_z1_sentinel_toll":{"xPct":55,"yPct":22}}}
    }
  },
  // Lembar efek tempur (P0 5.2e): rows = nama efek dari baris atas ke bawah.
  "BATTLE_FX": {
    "file": "fx_battle.webp", "cell": 192, "cols": 4,
    "rows": ["slash","thrust","blunt","hit","parry","claw","bite","dust","bomb","smoke","spit","splash"]
  },
  "ENEMY_CLASS_MULTS": {
    "MOB": {
      "hp": 1.0,
      "atk": 1.7,
      "def": 1.0,
      "spdBase": 95,
      "spdPerZone": 5,
      "spdPerIndex": 3,
      "expPerZone": 40,
      "coinPerZone": 30,
      "relicDropPct": 0
    },
    "ELITE": {
      "hp": 2.1,
      "atk": 2.3,
      "def": 1.15,
      "spdBase": 95,
      "spdPerZone": 5,
      "spdPerIndex": 3,
      "expPerZone": 95,
      "coinPerZone": 65,
      "matEDropPct": 25,
      "relicDropPct": 35
    },
    "MINI_BOSS": {
      "hp": 4.2,
      "atk": 2.75,
      "def": 1.2,
      "spdBase": 108,
      "spdPerZone": 5,
      "spdPerIndex": 3,
      "expPerZone": 220,
      "coinPerZone": 130,
      "matEDropPct": 50,
      "relicDropPct": 100
    },
    "EXTRA_BOSS": {
      "hp": 6.5,
      "atk": 3.4,
      "def": 1.25,
      "spdBase": 109,
      "spdPerZone": 5,
      "spdPerIndex": 3,
      "expPerZone": 420,
      "coinPerZone": 240,
      "relicDropPct": 0
    },
    "LABYRINTH_BOSS": {
      "hp": 8.5,
      "atk": 2.45,
      "def": 1.3,
      "spdBase": 116,
      "spdPerZone": 5,
      "spdPerIndex": 3,
      "expPerZone": 750,
      "coinPerZone": 400,
      "relicDropPct": 0
    }
  },
  "ENEMY_TIER_DEFAULTS": {
    "MOB": {"breakGauge":2,"slotsByParty":[1,1,1,1],"hpMult":2.0,"armorPct":0},
    "ELITE": {"breakGauge":3,"slotsByParty":[1,1,1,1],"hpMult":1.25,"armorPct":0},
    "MINI_BOSS": {"breakGauge":4,"slotsByParty":[2,2,3,3],"hpMult":1.3,"armorPct":20,"displayPx":288},
    "EXTRA_BOSS": {"breakGauge":5,"slotsByParty":[2,2,3,3],"hpMult":1.2,"armorPct":30,"displayPx":320},
    "LABYRINTH_BOSS": {"breakGauge":7,"slotsByParty":[2,2,3,3],"hpMult":1.1,"armorPct":30,"displayPx":384}
  },
  "BREAK_RULES": {"maxPerAction":2,"weakBonus":1,"maxBrokenPerBattle":2,"brokenPushPct":15,"brokenDamagePct":40,"maxEnemyStreak":3,"maxSingleTargetStreak":2},
  // Perisai skill (SHIELD): power x DEF dasar pemakai x defMult (scale MAX_HP: power x Max HP target), minimal min.
  "SHIELD_RULES": {"defMult":2.2,"min":10},
  // Tiga jenis damage: nama tampilan dan gambar penandanya (jalur SVG 24 x 24, dipakai kanvas dan DOM).
  // Sabit = Tebas, panah = Tusuk, palu = Tumpul.
  "DMG_TYPES": {
    "SLASH": {"name":"Tebas","mark":"M20.5 3.5C10.5 3.5 3.5 10.5 4 20.5C5.2 21 6.4 21 7.2 20.6C7.6 13.6 12.4 8.6 20.2 7C21.2 5.8 21.2 4.4 20.5 3.5Z"},
    "PIERCE": {"name":"Tusuk","mark":"M4 10.2H12.4V6.2L20.4 12L12.4 17.8V13.8H4Z"},
    "BLUNT": {"name":"Tumpul","mark":"M4.6 5H19.4V11.2H14.2V19.6H9.8V11.2H4.6Z"}
  },
  "STAT_RULES": {
    "milestoneStep": 10,
    "endurance": {"dmgPctPerPoint":1,"minHpPct":40},
    "resolve": {"ripostePctPerPoint":3,"maxFpEveryPoints":3,"maxFpPerStep":1,"basicFpPerMilestone":1},
    "insight": {"baseCritDmgPct":50,"critDmgPctPerPoint":4,"critBase":5,"critPerAgi":0.5,"critPerStartInsight":0.7,"critPerMilestone":5}
  },
  "MELT_CONFIG": {
    "material": {"from":"U","to":"E","needQty":8,"coinPerZone":250},
    "gear": {"COMMON":{"U":1},"UNCOMMON":{"U":2},"RARE":{"U":1,"E":1}}
  },
  "ENCOUNTER_WEIGHTS": [
    {
      "id": "LIGHT",
      "weight": 0.45,
      "composition": [
        "MOB",
        "MOB"
      ]
    },
    {
      "id": "MIXED",
      "weight": 0.35,
      "composition": [
        "MOB",
        "MOB",
        "MOB_ALT"
      ]
    },
    {
      "id": "HEAVY",
      "weight": 0.2,
      "composition": [
        "ELITE",
        "MOB"
      ]
    }
  ],
  "MONSTER_ARCHETYPES": {
    "arch_beast": {
      "id": "arch_beast",
      "name": "Serigala / Predator",
      "sprite": "mon_z1_wolf",
      "weak": [
        "SLASH"
      ],
      "resist": [
        "BLUNT"
      ],
      "aiTags": [
        "AGGRO_HIGH",
        "BLEED"
      ],
      "zones": [
        1,
        3,
        6,
        9
      ],
      "moves": [
        {
          "id": "bite",
          "name": "Terkaman Taring",
          "dmgType": "PIERCE",
          "power": 1.05,
          "ailment": {
            "type": "BLEED",
            "chance": 35,
            "turns": 3
          }
        },
        {
          "id": "rend_twin",
          "name": "Cakaran Ganda",
          "dmgType": "SLASH",
          "power": 0.7,
          "hits": 2
        }
      ]
    },
    "arch_skirmisher": {
      "id": "arch_skirmisher",
      "name": "Goblin / Penjarah",
      "sprite": "mon_arch_skirmisher",
      "weak": [
        "PIERCE"
      ],
      "resist": [
        "SLASH"
      ],
      "aiTags": [
        "HP_LOW",
        "BLIND"
      ],
      "zones": [
        1,
        2,
        5
      ],
      "moves": [
        {
          "id": "shiv",
          "name": "Tikaman Licik",
          "dmgType": "PIERCE",
          "power": 1.0
        },
        {
          "id": "ash_feint",
          "name": "Tipuan Abu",
          "dmgType": "SLASH",
          "power": 1.1,
          "ailment": {
            "type": "BLIND",
            "chance": 45,
            "turns": 2
          }
        }
      ]
    },
    "arch_ooze": {
      "id": "arch_ooze",
      "name": "Lendir / Jamur Rawa",
      "sprite": "mon_arch_ooze",
      "weak": [
        "BLUNT"
      ],
      "resist": [
        "PIERCE"
      ],
      "aiTags": [
        "AOE_3T",
        "POISON"
      ],
      "zones": [
        1,
        2,
        4
      ],
      "moves": [
        {
          "id": "sludge_slap",
          "name": "Hantam Lendir",
          "dmgType": "BLUNT",
          "power": 0.95
        },
        {
          "id": "spore_burst",
          "name": "Semburan Spora",
          "dmgType": "BLUNT",
          "target": "AOE",
          "power": 0.85,
          "cd": 3,
          "ailment": {
            "type": "POISON",
            "chance": 55,
            "turns": 3
          }
        }
      ]
    },
    "arch_armored": {
      "id": "arch_armored",
      "name": "Penjaga Berzirah",
      "sprite": "mon_arch_armored",
      "weak": [
        "BLUNT"
      ],
      "resist": [
        "SLASH",
        "PIERCE"
      ],
      "aiTags": [
        "AGGRO_HIGH",
        "DEF_PLUS_25"
      ],
      "defBonusPct": 25,
      "zones": [
        1,
        3,
        6,
        7
      ],
      "moves": [
        {
          "id": "halberd_chop",
          "name": "Tebasan Tombak",
          "dmgType": "SLASH",
          "power": 1.15
        },
        {
          "id": "shield_combo",
          "name": "Hantam Perisai Ganda",
          "dmgType": "BLUNT",
          "power": 0.75,
          "hits": 2
        }
      ]
    },
    "arch_insect": {
      "id": "arch_insect",
      "name": "Kalajengking / Serangga",
      "sprite": "mon_arch_insect",
      "weak": [
        "BLUNT"
      ],
      "resist": [
        "SLASH"
      ],
      "aiTags": [
        "HP_LOW",
        "POISON"
      ],
      "zones": [
        2,
        3,
        5
      ],
      "moves": [
        {
          "id": "sting",
          "name": "Sengatan Ekor",
          "dmgType": "PIERCE",
          "power": 1.05,
          "ailment": {
            "type": "POISON",
            "chance": 50,
            "turns": 3
          }
        },
        {
          "id": "pincer_snap",
          "name": "Jepitan Ganda",
          "dmgType": "SLASH",
          "power": 0.7,
          "hits": 2
        }
      ]
    },
    "arch_undead": {
      "id": "arch_undead",
      "name": "Rangka / Penjaga Makam",
      "sprite": "mon_arch_undead",
      "weak": [
        "BLUNT"
      ],
      "resist": [
        "PIERCE"
      ],
      "aiTags": [
        "AGGRO_HIGH",
        "WOUNDED"
      ],
      "zones": [
        2,
        4,
        8
      ],
      "moves": [
        {
          "id": "rust_blade",
          "name": "Bilah Karat",
          "dmgType": "SLASH",
          "power": 1.1,
          "ailment": {
            "type": "WOUNDED",
            "chance": 45,
            "turns": 2
          }
        },
        {
          "id": "grave_feint",
          "name": "Tebasan Bayang Makam",
          "dmgType": "SLASH",
          "power": 1.25
        }
      ]
    },
    "arch_avian": {
      "id": "arch_avian",
      "name": "Harpy / Burung Langit",
      "sprite": "mon_arch_avian",
      "weak": [
        "PIERCE"
      ],
      "resist": [
        "BLUNT"
      ],
      "aiTags": [
        "EVA_PLUS_15",
        "AOE_3T"
      ],
      "evaBonusPct": 15,
      "zones": [
        3,
        5,
        9
      ],
      "moves": [
        {
          "id": "talon_dive",
          "name": "Tukikan Cakar",
          "dmgType": "SLASH",
          "power": 1.05
        },
        {
          "id": "gale_wings",
          "name": "Hempasan Sayap",
          "dmgType": "BLUNT",
          "target": "AOE",
          "power": 0.85,
          "cd": 3
        }
      ]
    },
    "arch_brute": {
      "id": "arch_brute",
      "name": "Ogre / Raksasa Batu",
      "sprite": "mon_arch_brute",
      "weak": [
        "PIERCE"
      ],
      "resist": [
        "BLUNT"
      ],
      "aiTags": [
        "TELEGRAPH_3T",
        "WOUNDED"
      ],
      "zones": [
        3,
        6,
        9
      ],
      "moves": [
        {
          "id": "club_smash",
          "name": "Gada Raksasa",
          "dmgType": "BLUNT",
          "power": 1.25,
          "ailment": {
            "type": "WOUNDED",
            "chance": 45,
            "turns": 2
          }
        },
        {
          "id": "earth_crush",
          "name": "Hantaman Gempa",
          "dmgType": "BLUNT",
          "target": "AOE",
          "power": 1.35,
          "telegraph": true,
          "cd": 3
        }
      ]
    },
    "arch_mech": {
      "id": "arch_mech",
      "name": "Automaton / Mesin",
      "sprite": "mon_arch_mech",
      "weak": [
        "BLUNT"
      ],
      "resist": [
        "SLASH"
      ],
      "aiTags": [
        "ADAPT_DEF",
        "AOE_3T"
      ],
      "zones": [
        4,
        7,
        10
      ],
      "moves": [
        {
          "id": "piston_punch",
          "name": "Tumbukan Piston",
          "dmgType": "BLUNT",
          "power": 1.15
        },
        {
          "id": "gear_barrage",
          "name": "Rentetan Roda Gigi",
          "dmgType": "PIERCE",
          "target": "AOE",
          "power": 0.6,
          "hits": 3,
          "cd": 3
        }
      ]
    },
    "arch_phantom": {
      "id": "arch_phantom",
      "name": "Bayangan / Rekaman",
      "sprite": "mon_arch_phantom",
      "weak": [
        "SLASH",
        "PIERCE"
      ],
      "resist": [
        "BLUNT"
      ],
      "aiTags": [
        "HP_LOW",
        "DRAIN_FP"
      ],
      "zones": [
        4,
        8,
        10
      ],
      "moves": [
        {
          "id": "echo_slice",
          "name": "Sayatan Gema",
          "dmgType": "SLASH",
          "power": 1.1,
          "drainFp": 1
        },
        {
          "id": "mirage_pair",
          "name": "Bayangan Kembar",
          "dmgType": "PIERCE",
          "power": 0.72,
          "hits": 2
        }
      ]
    },
    "arch_pk": {
      "id": "arch_pk",
      "name": "Pemain PK (Crimson Chime)",
      "sprite": "mon_arch_pk",
      "weak": [
        "PIERCE"
      ],
      "resist": [
        "SLASH"
      ],
      "aiTags": [
        "HP_LOW",
        "BLEED",
        "POISON"
      ],
      "zones": [
        2,
        5,
        7,
        8
      ],
      "moves": [
        {
          "id": "crimson_slash",
          "name": "Sayatan Lonceng Merah",
          "dmgType": "SLASH",
          "power": 0.75,
          "hits": 2,
          "ailment": {
            "type": "BLEED",
            "chance": 50,
            "turns": 3
          }
        },
        {
          "id": "venom_needle",
          "name": "Jarum Racun PK",
          "dmgType": "PIERCE",
          "power": 1.05,
          "ailment": {
            "type": "POISON",
            "chance": 55,
            "turns": 3
          }
        }
      ]
    },
    "arch_colossus": {
      "id": "arch_colossus",
      "name": "Naga Darat / Wyvern",
      "sprite": "mon_arch_colossus",
      "weak": [
        "PIERCE"
      ],
      "resist": [
        "SLASH"
      ],
      "aiTags": [
        "TELEGRAPH_3T",
        "AOE_3T"
      ],
      "zones": [
        5,
        6,
        9,
        10
      ],
      "moves": [
        {
          "id": "tail_whip",
          "name": "Cambuk Ekor Baja",
          "dmgType": "BLUNT",
          "power": 0.8,
          "hits": 2
        },
        {
          "id": "sky_crash",
          "name": "Hempasan Wyvern",
          "dmgType": "BLUNT",
          "target": "AOE",
          "power": 0.65,
          "hits": 3,
          "telegraph": true,
          "cd": 3
        }
      ]
    }
  },
  "LABYRINTH_BOSSES": {
    "boss_l10": {
      "id": "boss_l10",
      "zone": 1,
      "floor": 10,
      "name": "Alpha Padang",
      "recommendedLv": 10,
      "archetypeId": "arch_beast",
      "weak": [
        "SLASH"
      ],
      "resist": [
        "BLUNT"
      ],
      "phaseGates": [
        50
      ],
      "blindFight": false,
      "sprite": "mon_boss_l10",
      "strikePoint": {"xPct":0,"yPct":73},
      "breakGauge": 5,
      "hpMult": 1.3,
      "moves": ["mv_boss_l10_rend","mv_boss_l10_feint","mv_boss_l10_storm","mv_boss_l10_roar"],
      "shift": {"on":"HP_BELOW","hpPct":50,"addMoves":["mv_boss_l10_charge"],"removeMoves":["mv_boss_l10_roar"],"tempoMult":0.9},
      "specialRules": [
        "PHASE_CUTSCENE_50_HOLLOW"
      ],
      "desc": "Penguasa puncak Zona 1 yang menerjang dengan kecepatan langkah hampa dan badai taring ganas. Ia tahan terhadap benturan tumpul, namun tebasan presisi dapat mematahkan dominasinya."
    },
    "boss_l20": {
      "id": "boss_l20",
      "zone": 2,
      "floor": 20,
      "name": "Ratu Rawa",
      "archetypeId": "arch_ooze",
      "weak": [
        "SLASH",
        "BLUNT"
      ],
      "resist": [
        "PIERCE"
      ],
      "breakGauge": 4,
      "slots": 2,
      "phaseGates": [
        50
      ],
      "blindFight": false,
      "specialRules": [
        "POISON_MIST_AOE_3T"
      ],
      "desc": "Tiap 3t menyebar kabut POISON AoE; batas akhir ingatan Beta Test."
    },
    "boss_l30": {
      "id": "boss_l30",
      "zone": 3,
      "floor": 30,
      "name": "Penjaga Reruntuhan",
      "archetypeId": "arch_armored",
      "weak": [
        "BLUNT"
      ],
      "resist": [
        "SLASH",
        "PIERCE"
      ],
      "breakGauge": 4,
      "slots": 2,
      "phaseGates": [
        50
      ],
      "blindFight": false,
      "specialRules": [
        "MONOLITH_SEALS_3"
      ],
      "desc": "Memiliki 3 Segel Monolit (-1 tiap Broken; semua hancur -> DEF -30% permanen)."
    },
    "boss_l40": {
      "id": "boss_l40",
      "zone": 4,
      "floor": 40,
      "name": "Arsitek Terbalik",
      "archetypeId": "arch_phantom",
      "weak": [
        "PIERCE"
      ],
      "resist": [
        "BLUNT"
      ],
      "breakGauge": 5,
      "slots": 2,
      "phaseGates": [
        50
      ],
      "blindFight": false,
      "specialRules": [
        "ARENA_FLIP_AV_3T"
      ],
      "desc": "Tiap 3t memutar pijakan arena (mengacak AV seluruh unit +-15% kecuali Insight tinggi)."
    },
    "boss_l50": {
      "id": "boss_l50",
      "zone": 5,
      "floor": 50,
      "name": "Leviathan Langit",
      "archetypeId": "arch_colossus",
      "weak": [
        "PIERCE"
      ],
      "resist": [
        "SLASH"
      ],
      "breakGauge": 5,
      "slots": 2,
      "phaseGates": [
        66,
        33
      ],
      "blindFight": false,
      "specialRules": [
        "RAID_PRESSURE_DIVE"
      ],
      "desc": "Serangan tukik AoE menguras Bar Tekanan Raid jika tidak di-Perfect Parry."
    },
    "boss_l60": {
      "id": "boss_l60",
      "zone": 6,
      "floor": 60,
      "name": "Raja Beku",
      "archetypeId": "arch_brute",
      "weak": [
        "BLUNT",
        "SLASH"
      ],
      "resist": [
        "PIERCE"
      ],
      "breakGauge": 5,
      "slots": 2,
      "phaseGates": [
        66,
        33
      ],
      "blindFight": false,
      "specialRules": [
        "BLIZZARD_DMG_PLUS_10",
        "PHASE_CUTSCENE_50_ZEROSUM"
      ],
      "desc": "Badai salju (+10% dmg masuk sejak G1); di 50% HP memicu PHASE_CUTSCENE (Dilema Zero-Sum)."
    },
    "boss_l70": {
      "id": "boss_l70",
      "zone": 7,
      "floor": 70,
      "name": "Mesin Pembelajar",
      "archetypeId": "arch_mech",
      "weak": [
        "BLUNT"
      ],
      "resist": [
        "SLASH"
      ],
      "breakGauge": 5,
      "slots": 2,
      "phaseGates": [
        66,
        33
      ],
      "blindFight": false,
      "specialRules": [
        "ADAPTIVE_DEF_REPEAT_SKILL",
        "PHASE_CUTSCENE_33_KAGEROU"
      ],
      "desc": "Mengulang skill sama 2x beruntun -> DEF +20% (maks +60%); di 33% HP memicu Pengorbanan Kagerou."
    },
    "boss_l80": {
      "id": "boss_l80",
      "zone": 8,
      "floor": 80,
      "name": "Rekaman Kagerou",
      "archetypeId": "arch_phantom",
      "weak": [
        "SLASH",
        "PIERCE"
      ],
      "resist": [
        "BLUNT"
      ],
      "breakGauge": 5,
      "slots": 2,
      "phaseGates": [
        66,
        33
      ],
      "blindFight": true,
      "specialRules": [
        "BLIND_FIGHT",
        "MIMIC_COPY"
      ],
      "desc": "Blind Fight (tanpa Dossier); memakai MIMIC_COPY (menyalin jurus terakhir Sora & pola QTE-nya)."
    },
    "boss_l90": {
      "id": "boss_l90",
      "zone": 9,
      "floor": 90,
      "name": "Penjaga Sunyi",
      "archetypeId": "arch_colossus",
      "weak": [
        "SLASH"
      ],
      "resist": [
        "BLUNT"
      ],
      "breakGauge": 6,
      "slots": 2,
      "phaseGates": [
        66,
        33
      ],
      "blindFight": false,
      "specialRules": [
        "ISOLATION_1V1_AT_50"
      ],
      "desc": "Di 50% HP memicu ISOLATION_1V1: party keluar arena, Support Gauge nonaktif, duel 1v1 Dual Wielder."
    },
    "boss_l100": {
      "id": "boss_l100",
      "zone": 10,
      "floor": 100,
      "name": "Penguasa Tower (Dr. Renji Kurosawa)",
      "archetypeId": "arch_mech",
      "weak": [
        "SLASH",
        "PIERCE",
        "BLUNT"
      ],
      "resist": [],
      "breakGauge": 6,
      "slots": 3,
      "phaseGates": [
        66,
        33
      ],
      "blindFight": true,
      "specialRules": [
        "BLIND_FIGHT",
        "WEAKNESS_ROTATION_PER_PHASE",
        "NO_RESPAWN"
      ],
      "desc": "Final Boss (Blind Fight); 3 Slot AV; rotasi kelemahan tiap Phase Gate; tanpa respawn."
    }
  },
  "EXTRA_BOSSES": {
    "eboss_l5": {
      "id": "eboss_l5",
      "dungeonId": "l5",
      "zone": 1,
      "floor": 5,
      "name": "Raja Serigala Lembah",
      "recommendedLv": 6,
      "archetypeId": "arch_beast",
      "weak": [
        "SLASH"
      ],
      "resist": [
        "BLUNT"
      ],
      "bonusSp": 1,
      "questId": "mq_z1_dungeon_l5",
      "sprite": "mon_eboss_l5",
      "strikePoint": {"xPct":0,"yPct":82},
      "breakGauge": 4,
      "hpMult": 1.2,
      "moves": ["mv_eboss_l5_pounce","mv_eboss_l5_frenzy","mv_eboss_l5_pack","mv_eboss_l5_howl"],
      "shift": {"on":"HP_BELOW","hpPct":50,"tempoMult":0.9,"addMoves":["mv_eboss_l5_hunt"]},
      "desc": "Pemimpin kawanan bertubuh besar yang memanggil serbuan lewat lolongan lembah dan amukan taringnya. Hantaman tumpul sulit menghentikannya, sehingga tebasan tajam menjadi kunci melumpuhkannya."
    },
    "eboss_l15": {
      "id": "eboss_l15",
      "dungeonId": "l15",
      "zone": 2,
      "floor": 15,
      "name": "Penjaga Sumur Lumpur",
      "archetypeId": "arch_ooze",
      "weak": [
        "BLUNT"
      ],
      "breakGauge": 4,
      "slots": 2,
      "bonusSp": 1
    },
    "eboss_l25": {
      "id": "eboss_l25",
      "dungeonId": "l25",
      "zone": 3,
      "floor": 25,
      "name": "Kalajengking Pasir Purba",
      "archetypeId": "arch_insect",
      "weak": [
        "BLUNT"
      ],
      "breakGauge": 4,
      "slots": 2,
      "bonusSp": 1
    },
    "eboss_l35": {
      "id": "eboss_l35",
      "dungeonId": "l35",
      "zone": 4,
      "floor": 35,
      "name": "Ksatria Jam Terbalik",
      "archetypeId": "arch_undead",
      "weak": [
        "BLUNT"
      ],
      "breakGauge": 4,
      "slots": 2,
      "bonusSp": 1
    },
    "eboss_l45": {
      "id": "eboss_l45",
      "dungeonId": "l45",
      "zone": 5,
      "floor": 45,
      "name": "Ratu Harpy Awan",
      "archetypeId": "arch_avian",
      "weak": [
        "PIERCE"
      ],
      "breakGauge": 4,
      "slots": 2,
      "bonusSp": 1
    },
    "eboss_l55": {
      "id": "eboss_l55",
      "dungeonId": "l55",
      "zone": 6,
      "floor": 55,
      "name": "Yeti Puncak Beku",
      "archetypeId": "arch_brute",
      "weak": [
        "PIERCE"
      ],
      "breakGauge": 4,
      "slots": 2,
      "bonusSp": 1
    },
    "eboss_l65": {
      "id": "eboss_l65",
      "dungeonId": "l65",
      "zone": 7,
      "floor": 65,
      "name": "Golem Inti Roda Gigi",
      "archetypeId": "arch_mech",
      "weak": [
        "BLUNT"
      ],
      "breakGauge": 4,
      "slots": 2,
      "bonusSp": 1
    },
    "eboss_l75": {
      "id": "eboss_l75",
      "dungeonId": "l75",
      "zone": 8,
      "floor": 75,
      "name": "Bayangan Regu Pertama",
      "archetypeId": "arch_phantom",
      "weak": [
        "SLASH",
        "PIERCE"
      ],
      "breakGauge": 4,
      "slots": 2,
      "bonusSp": 1
    },
    "eboss_l85": {
      "id": "eboss_l85",
      "dungeonId": "l85",
      "zone": 9,
      "floor": 85,
      "name": "Wyvern Cakrawala",
      "archetypeId": "arch_colossus",
      "weak": [
        "PIERCE"
      ],
      "breakGauge": 5,
      "slots": 2,
      "bonusSp": 1
    }
  },
  // access "QUEST" (terlihat lewat questId) | "HIDDEN" (ditemukan dengan insightReq). Kosong = "HIDDEN" (Zona 2-10).
  "MINI_DUNGEONS": {
    "md_z1_1": {
      "id": "md_z1_1",
      "zone": 1,
      "floor": 3,
      "name": "Sarang Penjarah Reruntuhan",
      "access": "QUEST",
      "questId": "sq_z1_f3_lair",
      "bonusSp": 1,
      "bossSpeciesId": "mon_z1_raider_chief",
      "archetypeId": "arch_skirmisher",
      "ledgerCost": 150
    },
    "md_z1_2": {
      "id": "md_z1_2",
      "zone": 1,
      "floor": 7,
      "name": "Ruang Bawah Tanah Suaka",
      "access": "HIDDEN",
      "insightReq": 14,
      "bonusSp": 2,
      "bossSpeciesId": "mon_z1_sentinel",
      "archetypeId": "arch_armored",
      "ledgerCost": 150
    },
    "md_z2_1": {
      "id": "md_z2_1",
      "zone": 2,
      "floor": 13,
      "name": "Sumur Spora Gelap",
      "insightReq": 10,
      "archetypeId": "arch_ooze",
      "ledgerCost": 300
    },
    "md_z2_2": {
      "id": "md_z2_2",
      "zone": 2,
      "floor": 17,
      "name": "Makam Kabut Terlupakan",
      "insightReq": 12,
      "archetypeId": "arch_undead",
      "ledgerCost": 300
    },
    "md_z3_1": {
      "id": "md_z3_1",
      "zone": 3,
      "floor": 23,
      "name": "Sarang Pasir Berduri",
      "insightReq": 14,
      "archetypeId": "arch_insect",
      "ledgerCost": 450
    },
    "md_z3_2": {
      "id": "md_z3_2",
      "zone": 3,
      "floor": 28,
      "name": "Kuil Batu Terkubur",
      "insightReq": 16,
      "archetypeId": "arch_armored",
      "ledgerCost": 450
    },
    "md_z4_1": {
      "id": "md_z4_1",
      "zone": 4,
      "floor": 33,
      "name": "Lorong Cermin Terbalik",
      "insightReq": 18,
      "archetypeId": "arch_phantom",
      "ledgerCost": 600
    },
    "md_z4_2": {
      "id": "md_z4_2",
      "zone": 4,
      "floor": 38,
      "name": "Ruang Mesin Pendulum",
      "insightReq": 20,
      "archetypeId": "arch_mech",
      "ledgerCost": 600
    },
    "md_z5_1": {
      "id": "md_z5_1",
      "zone": 5,
      "floor": 43,
      "name": "Tebing Sarang Harpy",
      "insightReq": 22,
      "archetypeId": "arch_avian",
      "ledgerCost": 750
    },
    "md_z5_2": {
      "id": "md_z5_2",
      "zone": 5,
      "floor": 48,
      "name": "Dermaga Awan Runtuh",
      "insightReq": 24,
      "archetypeId": "arch_colossus",
      "ledgerCost": 750
    },
    "md_z6_1": {
      "id": "md_z6_1",
      "zone": 6,
      "floor": 53,
      "name": "Gua Es Bergema",
      "insightReq": 26,
      "archetypeId": "arch_beast",
      "ledgerCost": 900
    },
    "md_z6_2": {
      "id": "md_z6_2",
      "zone": 6,
      "floor": 58,
      "name": "Benteng Beku Terkubur",
      "insightReq": 28,
      "archetypeId": "arch_brute",
      "ledgerCost": 900
    },
    "md_z7_1": {
      "id": "md_z7_1",
      "zone": 7,
      "floor": 63,
      "name": "Tungku Uap Terlarang",
      "insightReq": 30,
      "archetypeId": "arch_mech",
      "ledgerCost": 1050
    },
    "md_z7_2": {
      "id": "md_z7_2",
      "zone": 7,
      "floor": 68,
      "name": "Gudang Zirah Pengawas",
      "insightReq": 32,
      "archetypeId": "arch_armored",
      "ledgerCost": 1050
    },
    "md_z8_1": {
      "id": "md_z8_1",
      "zone": 8,
      "floor": 73,
      "name": "Arsip Gema Pecah",
      "insightReq": 34,
      "archetypeId": "arch_phantom",
      "ledgerCost": 1200
    },
    "md_z8_2": {
      "id": "md_z8_2",
      "zone": 8,
      "floor": 78,
      "name": "Sarang Lonceng Merah",
      "insightReq": 36,
      "archetypeId": "arch_pk",
      "ledgerCost": 1200
    },
    "md_z9_1": {
      "id": "md_z9_1",
      "zone": 9,
      "floor": 83,
      "name": "Kubah Batu Sunyi",
      "insightReq": 38,
      "archetypeId": "arch_brute",
      "ledgerCost": 1350
    },
    "md_z9_2": {
      "id": "md_z9_2",
      "zone": 9,
      "floor": 88,
      "name": "Puncak Sarang Naga",
      "insightReq": 40,
      "archetypeId": "arch_colossus",
      "ledgerCost": 1350
    },
    "md_z10_1": {
      "id": "md_z10_1",
      "zone": 10,
      "floor": 94,
      "name": "Ruang Kalibrasi Awal",
      "insightReq": 42,
      "archetypeId": "arch_mech",
      "ledgerCost": 1500
    },
    "md_z10_2": {
      "id": "md_z10_2",
      "zone": 10,
      "floor": 98,
      "name": "Galeri Memori Aeterna",
      "insightReq": 45,
      "archetypeId": "arch_phantom",
      "ledgerCost": 1500
    }
  },
  "GEAR_GRADES": {
    "COMMON": {
      "id": "COMMON",
      "rank": 1,
      "minZone": 1,
      "statMult": 1.0,
      "uniqueSlots": 0,
      "shopPriceMult": 100,
      "forgeFeeMult": null,
      "materials": null,
      "crafter": "SHOP",
      "npcMinZone": 1
    },
    "UNCOMMON": {
      "id": "UNCOMMON",
      "rank": 2,
      "minZone": 1,
      "statMult": 1.15,
      "uniqueSlots": 0,
      "shopPriceMult": 220,
      "forgeFeeMult": 120,
      "materials": {
        "U": 3,
        "E": 0,
        "L": 0
      },
      "crafter": "NPC_OR_AKANE",
      "npcMinZone": 1
    },
    "RARE": {
      "id": "RARE",
      "rank": 3,
      "minZone": 1,
      "statMult": 1.3,
      "uniqueSlots": 1,
      "shopPriceMult": 450,
      "forgeFeeMult": 220,
      "materials": {
        "U": 3,
        "E": 2,
        "L": 0
      },
      "crafter": "NPC_OR_AKANE",
      "npcMinZone": 1
    },
    "EPIC": {
      "id": "EPIC",
      "rank": 4,
      "minZone": 2,
      "statMult": 1.48,
      "uniqueSlots": 1,
      "shopPriceMult": null,
      "forgeFeeMult": 350,
      "materials": {
        "U": 4,
        "E": 3,
        "L": 1
      },
      "crafter": "AKANE_EARLY",
      "npcMinZone": 4
    },
    "UNIQUE": {
      "id": "UNIQUE",
      "rank": 5,
      "minZone": 3,
      "statMult": 1.65,
      "uniqueSlots": 1,
      "shopPriceMult": null,
      "forgeFeeMult": 450,
      "materials": {
        "U": 4,
        "E": 4,
        "L": 1
      },
      "crafter": "AKANE_EARLY",
      "npcMinZone": 5
    },
    "MASTER": {
      "id": "MASTER",
      "rank": 6,
      "minZone": 5,
      "statMult": 1.85,
      "uniqueSlots": 1,
      "shopPriceMult": null,
      "forgeFeeMult": 550,
      "materials": {
        "U": 5,
        "E": 4,
        "L": 2
      },
      "crafter": "AKANE_EARLY",
      "npcMinZone": 7
    },
    "LEGEND": {
      "id": "LEGEND",
      "rank": 7,
      "minZone": 7,
      "statMult": 2.1,
      "uniqueSlots": 1,
      "shopPriceMult": null,
      "forgeFeeMult": 700,
      "materials": {
        "U": 6,
        "E": 5,
        "L": 2
      },
      "crafter": "AKANE_EARLY",
      "npcMinZone": 9
    },
    "MYTH": {
      "id": "MYTH",
      "rank": 8,
      "minZone": 9,
      "statMult": 2.4,
      "uniqueSlots": 2,
      "shopPriceMult": null,
      "forgeFeeMult": 900,
      "materials": {
        "U": 6,
        "E": 6,
        "L": 3
      },
      "crafter": "AKANE_ONLY",
      "npcMinZone": 99
    }
  },
  "GEAR_GRADE_ORDER": [
    "COMMON",
    "UNCOMMON",
    "RARE",
    "EPIC",
    "UNIQUE",
    "MASTER",
    "LEGEND",
    "MYTH"
  ],
  "UNIQUE_EFFECTS": {
    "weapon": [
      {
        "id": "ue_wpn_crit",
        "label": "CRIT +8%",
        "mod": {
          "crit": 8
        }
      },
      {
        "id": "ue_wpn_bleed",
        "label": "Serangan: 20% BLEED (2 giliran)",
        "mod": {
          "bleedChancePct": 20,
          "bleedTurns": 2
        }
      },
      {
        "id": "ue_wpn_break1",
        "label": "Dmg ke Broken +15%",
        "mod": {
          "dmgVsBrokenPct": 15
        }
      },
      {
        "id": "ue_wpn_riposte",
        "label": "Riposte +15%",
        "mod": {
          "riposteBonusPct": 15
        }
      },
      {
        "id": "ue_wpn_ignoredef",
        "label": "ignoreDef +10%",
        "mod": {
          "ignoreDefPct": 10
        }
      }
    ],
    "armor": [
      {
        "id": "ue_arm_hp",
        "label": "Max HP +10%",
        "mod": {
          "maxHpPct": 10
        }
      },
      {
        "id": "ue_arm_res",
        "label": "RES +20%",
        "mod": {
          "res": 20
        }
      },
      {
        "id": "ue_arm_regen",
        "label": "Pulih 5% HP tiap 2 giliran",
        "mod": {
          "regenPct2t": 5
        }
      },
      {
        "id": "ue_arm_immune1",
        "label": "Tahan BLEED/POISON pertama tiap laga",
        "mod": {
          "immuneFirstDot": true
        }
      }
    ],
    "acc": [
      {
        "id": "ue_acc_spd",
        "label": "SPD +8",
        "mod": {
          "spd": 8
        }
      },
      {
        "id": "ue_acc_parry",
        "label": "Parry Window +25 ms",
        "mod": {
          "parryWindowBonus": 25
        }
      },
      {
        "id": "ue_acc_fp",
        "label": "FP Awal +2",
        "mod": {
          "startFpBonus": 2
        }
      },
      {
        "id": "ue_acc_lantern",
        "label": "Radius Lentera +20%",
        "mod": {
          "lanternRadiusPct": 20
        }
      },
      {
        "id": "ue_acc_coin",
        "label": "Koin Drop +15%",
        "mod": {
          "coinDropPct": 15
        }
      }
    ]
  },
  "STARTER_GEAR": {
    "wpn_z1_c_sword": {
      "uid": "wpn_z1_c_sword",
      "baseId": "wpn_z1_c_sword",
      "name": "Pedang Uji Firstbell",
      "slot": "weapon",
      "subtype": "sword",
      "zone": 1,
      "grade": "COMMON",
      "reinforce": 0,
      "uniqueEffect": null
    },
    "arm_z1_c_vest": {
      "uid": "arm_z1_c_vest",
      "baseId": "arm_z1_c_vest",
      "name": "Rompi Kelana Firstbell",
      "slot": "armor",
      "subtype": "armor",
      "zone": 1,
      "grade": "COMMON",
      "reinforce": 0,
      "uniqueEffect": null
    }
  },
  // Gear bernama (P0 v3.11): nama dan efek tetap. Hanya dibuat dari ID dasar (Sistem.grantLoot), tidak
  // pernah muncul di toko, tempa, drop, atau penilaian.
  "NAMED_GEAR": {
    "acc_z1_r_gema": {
      "baseId": "acc_z1_r_gema",
      "name": "Jimat Gema Sunyi",
      "slot": "acc",
      "subtype": "acc",
      "zone": 1,
      "grade": "RARE",
      "reinforce": 0,
      "uniqueEffect": ["ue_acc_spd", "ue_acc_fp"],
      "desc": "Lonceng kecil tanpa lidah. Digoyangkan pun tak bersuara, tetapi pemakainya selalu selangkah lebih awal."
    }
  },
  "GEAR_NAME_PREFIXES": {
    "COMMON": "Besi",
    "UNCOMMON": "Tempaan",
    "RARE": "Perintis",
    "EPIC": "Garda",
    "UNIQUE": "Sumpah",
    "MASTER": "Adipati",
    "LEGEND": "Kronik",
    "MYTH": "Aeterna"
  },
  // Nama resmi per zona, jenis, dan tingkat (P0 v3.13 Bab 6.8). Dibaca lewat helpers.getGearName dan
  // helpers.getMaterialName; yang tidak ada di tabel memakai pola lama.
  "GEAR_NAMES": {
    "z1": {
      "sword": { "COMMON": "Pedang Rintis Padang", "UNCOMMON": "Pedang Tempa Cadas", "RARE": "Pedang Taring Lembah" },
      "rapier": { "COMMON": "Rapier Duri Ilalang", "UNCOMMON": "Rapier Sepuh Embun", "RARE": "Rapier Penembus Kabut" },
      "katana": { "COMMON": "Katana Rantau Bukit", "UNCOMMON": "Katana Lipat Abu", "RARE": "Katana Pembelah Angin" },
      "shield": { "COMMON": "Perisai Papan Gerbang", "UNCOMMON": "Perisai Lapis Perunggu", "RARE": "Perisai Benteng Lonceng" },
      "armor": { "COMMON": "Zirah Samak Lembah", "UNCOMMON": "Zirah Sisik Kelabu", "RARE": "Zirah Dentang Lembah" },
      "acc": { "COMMON": "Bros Timah Firstbell", "UNCOMMON": "Liontin Serpih Batu", "RARE": "Bandul Lidah Lonceng" }
    }
  },
  "MATERIAL_NAMES": {
    "mat_z1_u": "Bijih Besi Padang",
    "mat_z1_e": "Pecahan Batu Lonceng",
    "mat_z1_l": "Inti Taring Padang"
  },
  "GEAR_SUBTYPES": {
    "sword": {
      "slot": "weapon",
      "name": "Pedang",
      "atkMult": 1.0,
      "defMult": 0.0
    },
    "rapier": {
      "slot": "weapon",
      "name": "Rapier",
      "atkMult": 0.94,
      "spdBonus": 4,
      "critBonus": 4
    },
    "katana": {
      "slot": "weapon",
      "name": "Katana",
      "atkMult": 1.08,
      "critBonus": 3
    },
    "dagger": {
      "slot": "weapon",
      "name": "Belati",
      "atkMult": 0.88,
      "spdBonus": 6,
      "critBonus": 5
    },
    "mace": {
      "slot": "weapon",
      "name": "Gada",
      "atkMult": 1.02,
      "hpBonus": 10
    },
    "hammer": {
      "slot": "weapon",
      "name": "Palu Tempa",
      "atkMult": 1.1,
      "spdBonus": -2
    },
    "shield": {
      "slot": "offhand",
      "name": "Perisai",
      "atkMult": 0.0,
      "defMult": 0.65,
      "hpMult": 0.45
    },
    "off_sword": {
      "slot": "offhand",
      "name": "Bilah Kedua",
      "atkMult": 0.65,
      "defMult": 0.0,
      "reqDualWield": true
    },
    "armor": {
      "slot": "armor",
      "name": "Zirah",
      "defMult": 1.0,
      "hpMult": 1.0
    },
    "acc": {
      "slot": "acc",
      "name": "Jimat / Aksesori",
      "spdBonus": 3,
      "resBonus": 5
    }
  },
  "REINFORCE_CONFIG": {
    "1": {
      "level": 1,
      "coinPerZone": 80,
      "materials": {
        "U": 2,
        "E": 0,
        "L": 0
      },
      "statBonusPct": 0.08
    },
    "2": {
      "level": 2,
      "coinPerZone": 160,
      "materials": {
        "U": 2,
        "E": 1,
        "L": 0
      },
      "statBonusPct": 0.18
    }
  },
  "MATERIAL_SELL_MULT": {
    "U": 15,
    "E": 45,
    "L": 120
  },
  "CONSUMABLES": {
    "potion": {
      "id": "potion",
      "name": "Ramuan Embun Padang",
      "pouchGroup": "potion",
      "minZone": 1,
      "pricePerZone": 35,
      "baseCd": 3,
      "healPct": 30,
      "desc": "Ramuan herba segar khas padang. Memulihkan 30% HP."
    },
    "high_potion": {
      "id": "high_potion",
      "name": "Ramuan Embun Pekat",
      "pouchGroup": "potion",
      "minZone": 2,
      "pricePerZone": 70,
      "baseCd": 3,
      "healPct": 50,
      "desc": "Ramuan pekat yang memulihkan 50% HP."
    },
    "antidote": {
      "id": "antidote",
      "name": "Penawar Kabut Padang",
      "pouchGroup": "med",
      "minZone": 1,
      "pricePerZone": 30,
      "baseCd": 2,
      "cures": [
        "POISON",
        "BLIND"
      ],
      "desc": "Cairan penawar jernih yang langsung menghapus efek racun dan kebutaan dari satu rekan."
    },
    "bandage": {
      "id": "bandage",
      "name": "Perban Kain Padang",
      "pouchGroup": "med",
      "minZone": 1,
      "pricePerZone": 25,
      "baseCd": 2,
      "cures": [
        "BLEED",
        "WOUNDED"
      ],
      "healPct": 10,
      "desc": "Perban lapangan untuk menghentikan pendarahan serta luka dalam, sekaligus memulihkan 10% HP."
    },
    "smoke_bomb": {
      "id": "smoke_bomb",
      "name": "Bom Asap Padang",
      "pouchGroup": "med",
      "minZone": 1,
      "pricePerZone": 40,
      "baseCd": 1,
      "guaranteedFlee": true,
      "desc": "Bola asap pekat pengalih pandangan yang menjamin tim dapat kabur dari monster biasa."
    },
    "revive_item": {
      "id": "revive_item",
      "name": "Garam Sadar Firstbell",
      "pouchGroup": "revive",
      "minZone": 1,
      "pricePerZone": 200,
      "baseCd": 0,
      "revivePct": 30,
      "desc": "Aroma tajam yang menyadarkan rekan tumbang selama laga berjalan, pulih dengan 30% HP."
    }
  },
  // Codex (TU-9). monsters: urutan daftar; terbuka bila highestFloor >= floor, atau bila clearedDungeons memuat ID bos
  // (cleared). Nama, kelemahan, dan deskripsi monster dibaca dari tabelnya masing-masing. gearTypes = jenis yang tampil.
  "CODEX": {
    "monsters": [
      {"id":"mon_z1_wolf","floor":1},
      {"id":"mon_z1_raider","floor":2},
      {"id":"mon_z1_slime","floor":2},
      {"id":"mon_z1_sentinel","floor":3},
      {"id":"mon_z1_raider_chief","floor":7},
      {"id":"eboss_l5","cleared":true},
      {"id":"boss_l10","cleared":true}
    ],
    "materials": {
      "mat_z1_u": "Material tempa dasar dari Zona 1 untuk memperkuat perlengkapan tingkat awal.",
      "mat_z1_e": "Serpihan batu padat dari Zona 1 yang digunakan untuk menempa perlengkapan kelas menengah.",
      "mat_z1_l": "Material langka dari Zona 1. Simpan untuk tempaan Epic di Zona 2."
    },
    "gearTypes": {
      "sword": "Senjata seimbang untuk serangan tebasan yang andal di berbagai situasi pertarungan.",
      "rapier": "Bilah ramping dan ringan yang dirancang khusus untuk tusukan presisi berkecepatan tinggi.",
      "katana": "Bilah melengkung tajam yang mengutamakan daya tebas tinggi dan tarikan cepat.",
      "shield": "Perlengkapan tangan kiri yang menambah daya tahan serta meredam serangan musuh.",
      "armor": "Pelindung tubuh utama yang meningkatkan pertahanan fisik dan ketahanan pemakainya.",
      "acc": "Perlengkapan pendukung yang memberikan berbagai efek khusus di luar stat senjata dan zirah."
    },
    "effects": {
      "ue_wpn_crit": "Meningkatkan peluang serangan menghasilkan pukulan kritis.",
      "ue_wpn_bleed": "Meningkatkan peluang serangan menimbulkan efek pendarahan pada musuh.",
      "ue_wpn_break1": "Memberikan tambahan damage saat menyerang musuh yang sedang dalam kondisi Broken.",
      "ue_wpn_riposte": "Memperkuat daya serang balasan Riposte setelah berhasil menangkis.",
      "ue_wpn_ignoredef": "Membuat sebagian pertahanan DEF musuh terabaikan saat menyerang.",
      "ue_arm_hp": "Meningkatkan batas maksimum HP pemakainya selama bertarung.",
      "ue_arm_res": "Meningkatkan ketahanan pemakai terhadap berbagai efek status buruk.",
      "ue_arm_regen": "Memulihkan sebagian kecil HP pemakai secara berkala setiap dua giliran.",
      "ue_arm_immune1": "Menangkal efek Bleed atau Poison pertama yang mengenai pemakai dalam pertarungan.",
      "ue_acc_spd": "Meningkatkan kecepatan pemakai agar giliran bertindak datang lebih awal.",
      "ue_acc_parry": "Melebarkan jendela waktu untuk melakukan tangkisan penuh dengan lebih mudah.",
      "ue_acc_fp": "Memberikan tambahan poin FP sejak awal pertarungan dimulai.",
      "ue_acc_lantern": "Memperluas jangkauan cahaya lentera saat menjelajahi lorong dungeon.",
      "ue_acc_coin": "Meningkatkan jumlah koin yang diperoleh setelah memenangkan pertarungan."
    }
  },
  "QUEST_CATALOG": {
    "mq_z1_intro_hunt": {
      "id": "mq_z1_intro_hunt",
      "type": "MAIN",
      "zone": 1,
      "title": "Pemanasan di Padang",
      "desc": "Kalahkan seekor Serigala Padang untuk pemanasan.",
      "target": 1,
      "objective": {
        "kind": "KILL",
        "speciesId": "mon_z1_wolf"
      },
      "rewards": {},
      "autoComplete": true
    },
    "mq_z1_f1_rescue": {
      "id": "mq_z1_f1_rescue",
      "type": "MAIN",
      "zone": 1,
      "title": "Teriakan di Timur Padang",
      "desc": "Dengar teriakan minta tolong dari timur padang dan selidiki.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_reach_f2_village": {
      "id": "mq_z1_reach_f2_village",
      "type": "MAIN",
      "zone": 1,
      "title": "Desa Sebelum Malam",
      "desc": "Capai desa di Lantai 2 sebelum malam tiba.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {
        "coins": 40,
        "exp": 60
      },
      "autoComplete": false
    },
    "mq_z1_f2_village_pulse": {
      "id": "mq_z1_f2_village_pulse",
      "type": "MAIN",
      "zone": 1,
      "title": "Kabar di Desa",
      "desc": "Dengarkan kabar terbaru dari warga desa.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {
        "coins": 15,
        "exp": 20
      },
      "autoComplete": false
    },
    "mq_z1_f2_visit_elder": {
      "id": "mq_z1_f2_visit_elder",
      "type": "MAIN",
      "zone": 1,
      "title": "Temui Sesepuh Desa",
      "desc": "Temui Sesepuh Desa di Lantai 2.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {
        "coins": 10,
        "exp": 15
      },
      "autoComplete": false
    },
    "mq_z1_f2_clear_pass": {
      "id": "mq_z1_f2_clear_pass",
      "type": "MAIN",
      "zone": 1,
      "title": "Jalur Bukit Utara, lalu lapor ke Sesepuh",
      "desc": "Bersihkan Jalur Bukit Utara, lalu lapor ke Sesepuh.",
      "target": 1,
      "objective": {
        "kind": "FLAG",
        "flag": "F2_PASS_CLEARED"
      },
      "rewards": {
        "coins": 60,
        "exp": 80,
        "items": [
          {
            "id": "potion",
            "qty": 1
          }
        ]
      },
      "autoComplete": false
    },
    "mq_z1_ascend_f3": {
      "id": "mq_z1_ascend_f3",
      "type": "MAIN",
      "zone": 1,
      "title": "Naik ke Lantai 3",
      "desc": "Temukan tangga dan naik ke Lantai 3.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f3_reach_village": {
      "id": "mq_z1_f3_reach_village",
      "type": "MAIN",
      "zone": 1,
      "title": "Desa di Ceruk Hutan",
      "desc": "Capai desa di ceruk hutan Lantai 3.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f3_visit_elder": {
      "id": "mq_z1_f3_visit_elder",
      "type": "MAIN",
      "zone": 1,
      "title": "Temui Sesepuh Desa",
      "desc": "Temui Sesepuh Desa di Lantai 3.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f3_rest_inn": {
      "id": "mq_z1_f3_rest_inn",
      "type": "MAIN",
      "zone": 1,
      "title": "Bermalam di Penginapan",
      "desc": "Bermalamlah di penginapan desa.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f3_clear_north": {
      "id": "mq_z1_f3_clear_north",
      "type": "MAIN",
      "zone": 1,
      "title": "Celah Akar Utara, lalu lapor ke Sesepuh",
      "desc": "Bersihkan Celah Akar Utara, lalu lapor ke Sesepuh.",
      "target": 1,
      "objective": {
        "kind": "FLAG",
        "flag": "F3_PATH_CLEARED"
      },
      "rewards": {
        "coins": 60,
        "exp": 100,
        "items": [
          {
            "id": "potion",
            "qty": 2
          }
        ]
      },
      "autoComplete": false
    },
    "mq_z1_ascend_f4": {
      "id": "mq_z1_ascend_f4",
      "type": "MAIN",
      "zone": 1,
      "title": "Naik ke Lantai 4",
      "desc": "Temukan tangga dan naik ke Lantai 4.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f4_reach_village": {
      "id": "mq_z1_f4_reach_village",
      "type": "MAIN",
      "zone": 1,
      "title": "Desa di Lekuk Tebing",
      "desc": "Capai desa di lekuk tebing Lantai 4.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f4_visit_elder": {
      "id": "mq_z1_f4_visit_elder",
      "type": "MAIN",
      "zone": 1,
      "title": "Temui Sesepuh Desa",
      "desc": "Temui Sesepuh Desa di Lantai 4.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f4_rest_inn": {
      "id": "mq_z1_f4_rest_inn",
      "type": "MAIN",
      "zone": 1,
      "title": "Bermalam di Penginapan",
      "desc": "Bermalamlah di penginapan desa.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f4_clear_gate": {
      "id": "mq_z1_f4_clear_gate",
      "type": "MAIN",
      "zone": 1,
      "title": "Gerbang Reruntuhan Utara, lalu lapor ke Sesepuh",
      "desc": "Bersihkan Gerbang Reruntuhan Utara, lalu lapor ke Sesepuh.",
      "target": 1,
      "objective": {
        "kind": "FLAG",
        "flag": "F4_GATE_CLEARED"
      },
      "rewards": {
        "coins": 120,
        "exp": 150,
        "items": [
          {
            "id": "potion",
            "qty": 2
          }
        ]
      },
      "autoComplete": false
    },
    "mq_z1_ascend_f5": {
      "id": "mq_z1_ascend_f5",
      "type": "MAIN",
      "zone": 1,
      "title": "Naik ke Lantai 5",
      "desc": "Temukan tangga dan naik ke Lantai 5.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_dungeon_l5": {
      "id": "mq_z1_dungeon_l5",
      "type": "MAIN",
      "zone": 1,
      "title": "Gerbang Batu Kuno",
      "desc": "Tembus Gerbang Batu Kuno dan kalahkan penjaganya.",
      "target": 1,
      "objective": {
        "kind": "CLEAR",
        "bossId": "eboss_l5"
      },
      "rewards": {
        "coins": 300,
        "exp": 300,
        "items": [
          {
            "id": "potion",
            "qty": 2
          }
        ],
        "gear": [
          "wpn_z1_r_sword"
        ],
        "setFlag": "L5_BOSS_CLEARED"
      },
      "autoComplete": true
    },
    "mq_z1_ascend_f6": {
      "id": "mq_z1_ascend_f6",
      "type": "MAIN",
      "zone": 1,
      "title": "Naik ke Lantai 6",
      "desc": "Temukan tangga dan naik ke Lantai 6.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f6_reach_village": {
      "id": "mq_z1_f6_reach_village",
      "type": "MAIN",
      "zone": 1,
      "title": "Menuju Desa Singgah Lantai 6",
      "desc": "Temukan Desa Singgah di Lantai 6 dan aktifkan titik warp.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f6_rest_inn": {
      "id": "mq_z1_f6_rest_inn",
      "type": "MAIN",
      "zone": 1,
      "title": "Beristirahat di Penginapan Desa L6",
      "desc": "Temui penjaga penginapan di Desa Singgah Lantai 6 untuk beristirahat.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f6_rescue": {
      "id": "mq_z1_f6_rescue",
      "type": "MAIN",
      "zone": 1,
      "title": "Selamatkan Pemain di Cekungan Utara L6",
      "desc": "Hadapi kepungan monster di cekungan utara Lantai 6 untuk menyelamatkan pemain yang terjebak.",
      "target": 1,
      "objective": {
        "kind": "FLAG",
        "flag": "F6_TRAP_CLEARED"
      },
      "rewards": {
        "coins": 150,
        "exp": 300,
        "items": [
          {
            "id": "potion",
            "qty": 2
          }
        ]
      },
      "autoComplete": true
    },
    "mq_z1_ascend_f7": {
      "id": "mq_z1_ascend_f7",
      "type": "MAIN",
      "zone": 1,
      "title": "Naik ke Lantai 7",
      "desc": "Naik melalui tangga utara Lantai 6 menuju Lantai 7.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f7_reach_village": {
      "id": "mq_z1_f7_reach_village",
      "type": "MAIN",
      "zone": 1,
      "title": "Menuju Desa Singgah Lantai 7",
      "desc": "Capai Desa Singgah Lantai 7 dan cari kabar terbaru.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f7_rest_inn": {
      "id": "mq_z1_f7_rest_inn",
      "type": "MAIN",
      "zone": 1,
      "title": "Beristirahat di Penginapan Desa L7",
      "desc": "Beristirahat di penginapan Desa Singgah Lantai 7 sebelum menerobos jalur utara.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f7_clear_pass": {
      "id": "mq_z1_f7_clear_pass",
      "type": "MAIN",
      "zone": 1,
      "title": "Buka Jalur Lintas Utara L7",
      "desc": "Kalahkan Kepala Penjarah Bukit yang menghadang jalur utara Lantai 7.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {
        "coins": 150,
        "exp": 350,
        "items": [
          {
            "id": "high_potion",
            "qty": 1
          }
        ]
      },
      "autoComplete": false
    },
    "mq_z1_ascend_f8": {
      "id": "mq_z1_ascend_f8",
      "type": "MAIN",
      "zone": 1,
      "title": "Naik ke Lantai 8",
      "desc": "Lanjutkan pendakian menuju Lantai 8.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f8_reach_village": {
      "id": "mq_z1_f8_reach_village",
      "type": "MAIN",
      "zone": 1,
      "title": "Menuju Desa Singgah Lantai 8",
      "desc": "Capai Desa Singgah Lantai 8 di tengah memanasnya rumor Beta Tester.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f8_confront": {
      "id": "mq_z1_f8_confront",
      "type": "MAIN",
      "zone": 1,
      "title": "Hampiri Masaru di Alun-alun Desa L8",
      "desc": "Temui Masaru di depan batu penanda alun-alun Desa Lantai 8.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f8_duel": {
      "id": "mq_z1_f8_duel",
      "type": "MAIN",
      "zone": 1,
      "title": "Hadapi Masaru dalam Duel Zona Aman",
      "desc": "Selesaikan duel konsensual melawan Masaru di alun-alun Desa Lantai 8.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {
        "coins": 100,
        "exp": 350
      },
      "autoComplete": false
    },
    "mq_z1_f8_rest_inn": {
      "id": "mq_z1_f8_rest_inn",
      "type": "MAIN",
      "zone": 1,
      "title": "Beristirahat di Penginapan Desa L8",
      "desc": "Beristirahat di penginapan Desa Singgah Lantai 8 setelah duel.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_ascend_f9": {
      "id": "mq_z1_ascend_f9",
      "type": "MAIN",
      "zone": 1,
      "title": "Naik ke Lantai 9",
      "desc": "Naik melalui tangga utara Lantai 8 menuju Lantai 9.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f9_hall": {
      "id": "mq_z1_f9_hall",
      "type": "MAIN",
      "zone": 1,
      "title": "Temui Kensei di Aula Desa Lantai 9",
      "desc": "Temui Kensei di aula Desa Singgah Lantai 9.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_f9_crisis": {
      "id": "mq_z1_f9_crisis",
      "type": "MAIN",
      "zone": 1,
      "title": "Selamatkan Perintis di Celah Timur, lalu Lapor ke Kensei",
      "desc": "Bantu regu perintis di Celah Timur Lantai 9, lalu laporkan hasilnya kepada Kensei.",
      "target": 1,
      "objective": {
        "kind": "FLAG",
        "flag": "F9_CRISIS_CLEARED"
      },
      "rewards": {
        "coins": 180,
        "exp": 450,
        "items": [
          {
            "id": "potion",
            "qty": 2
          }
        ]
      },
      "autoComplete": false
    },
    "mq_z1_f9_briefing": {
      "id": "mq_z1_f9_briefing",
      "type": "MAIN",
      "zone": 1,
      "title": "Ikuti Rapat Besar di Aula Desa Lantai 9",
      "desc": "Hadiri rapat besar persiapan menembus Labirin Lantai 10 di aula Desa Lantai 9.",
      "target": 1,
      "objective": {
        "kind": "STORY"
      },
      "rewards": {},
      "autoComplete": false
    },
    "mq_z1_labyrinth_l10": {
      "id": "mq_z1_labyrinth_l10",
      "type": "MAIN",
      "zone": 1,
      "title": "Menembus Labirin Lantai 10",
      "desc": "Tembus Labirin Lantai 10 dan tumbangkan Alpha Padang bersama pasukan.",
      "target": 1,
      "objective": {
        "kind": "CLEAR",
        "bossId": "boss_l10"
      },
      "rewards": {
        "coins": 500,
        "exp": 500,
        "items": [
          {
            "id": "potion",
            "qty": 3
          }
        ],
        "gear": [
          "arm_z1_r_armor"
        ]
      },
      "autoComplete": true
    },
    "mq_z1_first_step": {
      "id": "mq_z1_first_step",
      "type": "MAIN",
      "zone": 1,
      "title": "Langkah Pertama di Firstbell",
      "desc": "Keluar dari gerbang Firstbell dan kalahkan monster pengintai di Lantai 1.",
      "target": 1,
      "objective": {
        "kind": "KILL",
        "zone": 1
      },
      "rewards": {},
      "autoComplete": true
    },
    "brd_z1_hunt": {
      "id": "brd_z1_hunt",
      "type": "BOARD",
      "zone": 1,
      "board": "town_z1",
      "minFloor": 1,
      "title": "Perburuan Serigala Padang",
      "desc": "Kawanan Serigala Padang kerap berkeliaran di jalur padang luar Firstbell. Tumbangkan 4 Serigala Padang untuk menjaga keamanan rute awal.",
      "target": 4,
      "objective": {
        "kind": "KILL",
        "speciesId": "mon_z1_wolf"
      },
      "rewards": {
        "coins": 40,
        "exp": 50,
        "items": [
          {
            "id": "potion",
            "qty": 1
          }
        ]
      },
      "autoComplete": false
    },
    "brd_z1_raider": {
      "id": "brd_z1_raider",
      "type": "BOARD",
      "zone": 1,
      "board": "town_z1",
      "minFloor": 2,
      "title": "Penertiban Penjarah Padang",
      "desc": "Penjarah Padang sering menghadang pendaki di jalur padang dan perbukitan. Tumbangkan 4 Penjarah Padang untuk melonggarkan jalur pendakian.",
      "target": 4,
      "objective": {
        "kind": "KILL",
        "speciesId": "mon_z1_raider"
      },
      "rewards": {
        "coins": 60,
        "exp": 70
      },
      "autoComplete": false
    },
    "brd_z1_slime": {
      "id": "brd_z1_slime",
      "type": "BOARD",
      "zone": 1,
      "board": "town_z1",
      "minFloor": 2,
      "title": "Pembersihan Lendir Embun",
      "desc": "Lendir Embun yang beracun mulai menumpuk di jalur lembap sejak Lantai 2. Tumbangkan 5 Lendir Embun agar jalur menuju desa singgah tetap aman.",
      "target": 5,
      "objective": {
        "kind": "KILL",
        "speciesId": "mon_z1_slime"
      },
      "rewards": {
        "coins": 75,
        "exp": 90,
        "items": [
          {
            "id": "potion",
            "qty": 1
          }
        ]
      },
      "autoComplete": false
    },
    "brd_z1_sentinel": {
      "id": "brd_z1_sentinel",
      "type": "BOARD",
      "zone": 1,
      "board": "town_z1",
      "minFloor": 3,
      "title": "Penghancuran Penjaga Batu",
      "desc": "Penjaga Batu Lonceng berperisai keras kerap menghalangi jalur reruntuhan mulai Lantai 3. Tumbangkan 3 Penjaga Batu Lonceng untuk membuka ruang gerak pendaki.",
      "target": 3,
      "objective": {
        "kind": "KILL",
        "speciesId": "mon_z1_sentinel"
      },
      "rewards": {
        "coins": 100,
        "exp": 110,
        "items": [
          {
            "id": "potion",
            "qty": 1
          }
        ],
        "materials": {
          "mat_z1_e": 1
        }
      },
      "autoComplete": false
    },
    "brd_z1_sweep_mid": {
      "id": "brd_z1_sweep_mid",
      "type": "BOARD",
      "zone": 1,
      "board": "town_z1",
      "minFloor": 4,
      "title": "Sapu Bersih Dataran Mula",
      "desc": "Tekanan monster di sepanjang Dataran Mula meningkat di berbagai lantai. Tumbangkan 8 monster jenis apa pun di Zona 1 untuk membantu menstabilkan jalur.",
      "target": 8,
      "objective": {
        "kind": "KILL",
        "zone": 1
      },
      "rewards": {
        "coins": 120,
        "exp": 130,
        "items": [
          {
            "id": "potion",
            "qty": 1
          }
        ],
        "materials": {
          "mat_z1_e": 1
        }
      },
      "autoComplete": false
    },
    "brd_z1_vanguard_cull": {
      "id": "brd_z1_vanguard_cull",
      "type": "BOARD",
      "zone": 1,
      "board": "town_z1",
      "minFloor": 6,
      "title": "Pengamanan Jalur Atas Zona 1",
      "desc": "Monster di lantai atas Dataran Mula mengganas dan menyulitkan pendaki yang melintas dari jalur Lantai 6. Tumbangkan 12 monster jenis apa pun di Zona 1 untuk mengamankan jalur atas.",
      "target": 12,
      "objective": {
        "kind": "KILL",
        "zone": 1
      },
      "rewards": {
        "coins": 150,
        "exp": 160,
        "items": [
          {
            "id": "potion",
            "qty": 2
          }
        ],
        "materials": {
          "mat_z1_e": 2
        }
      },
      "autoComplete": false
    },
    "sq_z1_f2_slime": {
      "id": "sq_z1_f2_slime",
      "type": "BOARD",
      "zone": 1,
      "board": "village_2",
      "giver": "npc_elder_f2",
      "title": "Lendir di Tepi Desa",
      "desc": "Lendir Embun kerap merayap mendekati gerbang Desa Singgah Lantai 2. Tumbangkan 3 Lendir Embun, lalu ambil hadiah di papan quest desa.",
      "target": 3,
      "objective": {
        "kind": "KILL",
        "speciesId": "mon_z1_slime"
      },
      "rewards": {
        "coins": 30,
        "exp": 30,
        "items": [
          {
            "id": "antidote",
            "qty": 1
          }
        ]
      },
      "autoComplete": false
    },
    "sq_z1_f3_sentinel": {
      "id": "sq_z1_f3_sentinel",
      "type": "BOARD",
      "zone": 1,
      "board": "village_3",
      "giver": "npc_elder_f3",
      "title": "Langkah Berat di Ceruk Hutan",
      "desc": "Penjaga Batu Lonceng mulai berkeliaran di sekitar reruntuhan dekat Desa Singgah Lantai 3. Tumbangkan 2 Penjaga Batu Lonceng, lalu ambil hadiah di papan quest desa.",
      "target": 2,
      "objective": {
        "kind": "KILL",
        "speciesId": "mon_z1_sentinel"
      },
      "rewards": {
        "coins": 45,
        "exp": 40,
        "items": [
          {
            "id": "potion",
            "qty": 1
          }
        ]
      },
      "autoComplete": false
    },
    "sq_z1_f3_lair": {
      "id": "sq_z1_f3_lair",
      "type": "BOARD",
      "zone": 1,
      "board": "village_3",
      "giver": "npc_elder_f3",
      "title": "Sarang di Reruntuhan Barat",
      "desc": "Para penjarah di Lantai 3 ternyata punya sarang di reruntuhan sisi barat. Masuki sarang itu dan kalahkan pemimpinnya, lalu ambil hadiah di papan quest desa.",
      "target": 1,
      "objective": {
        "kind": "CLEAR",
        "mdId": "md_z1_1"
      },
      "rewards": {
        "coins": 60,
        "exp": 60,
        "items": [
          {
            "id": "potion",
            "qty": 1
          }
        ]
      },
      "autoComplete": false
    },
    "sq_z1_f4_wolf": {
      "id": "sq_z1_f4_wolf",
      "type": "BOARD",
      "zone": 1,
      "board": "village_4",
      "giver": "npc_elder_f4",
      "title": "Taring di Jalur Tebing",
      "desc": "Kawanan Serigala Padang kerap turun ke jalur lekuk tebing sekitar Desa Singgah Lantai 4. Tumbangkan 4 Serigala Padang, lalu ambil hadiah di papan quest desa.",
      "target": 4,
      "objective": {
        "kind": "KILL",
        "speciesId": "mon_z1_wolf"
      },
      "rewards": {
        "coins": 60,
        "exp": 60,
        "items": [
          {
            "id": "bandage",
            "qty": 1
          }
        ]
      },
      "autoComplete": false
    },
    "sq_z1_f6_raider": {
      "id": "sq_z1_f6_raider",
      "type": "BOARD",
      "zone": 1,
      "board": "village_6",
      "giver": "npc_elder_f6",
      "title": "Penghadang Jalur Hutan",
      "desc": "Penjarah Padang kerap mengintai pendaki di jalur hutan luar Desa Singgah Lantai 6. Tumbangkan 5 Penjarah Padang, lalu ambil hadiah di papan quest desa.",
      "target": 5,
      "objective": {
        "kind": "KILL",
        "speciesId": "mon_z1_raider"
      },
      "rewards": {
        "coins": 75,
        "exp": 70,
        "items": [
          {
            "id": "smoke_bomb",
            "qty": 1
          }
        ]
      },
      "autoComplete": false
    },
    "sq_z1_f7_sentinel": {
      "id": "sq_z1_f7_sentinel",
      "type": "BOARD",
      "zone": 1,
      "board": "village_7",
      "giver": "npc_elder_f7",
      "title": "Reruntuhan yang Terjaga",
      "desc": "Penjaga Batu Lonceng di sekitar suaka reruntuhan Lantai 7 semakin sering menghadang jalur luar desa. Tumbangkan 4 Penjaga Batu Lonceng, lalu ambil hadiah di papan quest desa.",
      "target": 4,
      "objective": {
        "kind": "KILL",
        "speciesId": "mon_z1_sentinel"
      },
      "rewards": {
        "coins": 90,
        "exp": 90,
        "items": [
          {
            "id": "potion",
            "qty": 1
          },
          {
            "id": "bandage",
            "qty": 1
          }
        ]
      },
      "autoComplete": false
    },
    "sq_z1_f8_slime": {
      "id": "sq_z1_f8_slime",
      "type": "BOARD",
      "zone": 1,
      "board": "village_8",
      "giver": "npc_elder_f8",
      "title": "Embun Racun Dataran Tinggi",
      "desc": "Lendir Embun pekat menyebar di jalur batu berangin luar Desa Singgah Lantai 8. Tumbangkan 5 Lendir Embun, lalu ambil hadiah di papan quest desa.",
      "target": 5,
      "objective": {
        "kind": "KILL",
        "speciesId": "mon_z1_slime"
      },
      "rewards": {
        "coins": 105,
        "exp": 100,
        "items": [
          {
            "id": "potion",
            "qty": 1
          },
          {
            "id": "antidote",
            "qty": 1
          }
        ]
      },
      "autoComplete": false
    },
    "sq_z1_f9_clear": {
      "id": "sq_z1_f9_clear",
      "type": "BOARD",
      "zone": 1,
      "board": "village_9",
      "giver": "npc_elder_f9",
      "title": "Menjaga Pos Terakhir",
      "desc": "Kawanan monster di padang Lantai 9 kerap mendesak hingga dekat gerbang Desa Singgah. Tumbangkan 6 monster di Zona 1, lalu ambil hadiah di papan quest desa.",
      "target": 6,
      "objective": {
        "kind": "KILL",
        "zone": 1
      },
      "rewards": {
        "coins": 120,
        "exp": 120,
        "items": [
          {
            "id": "potion",
            "qty": 2
          }
        ],
        "materials": {
          "mat_z1_e": 2
        }
      },
      "autoComplete": false
    },
    "bq_toma_1": {
      "id": "bq_toma_1",
      "type": "BOND",
      "zone": 1,
      "charId": "toma",
      "title": "Latihan Garis Depan Toma",
      "desc": "Bantu Toma menyelesaikan patroli bersama di Zona 1.",
      "target": 1,
      "rewards": {
        "coins": 150,
        "exp": 200,
        "trust": 1,
        "sp": 1
      }
    },
    "bq_shiori_1": {
      "id": "bq_shiori_1",
      "type": "BOND",
      "zone": 2,
      "charId": "shiori",
      "title": "Kompas Perak & Kebangkitan Foresight",
      "desc": "Selidiki anomali Rawa Kabut bersama Shiori untuk membangkitkan Cabang B.",
      "target": 1,
      "rewards": {
        "coins": 300,
        "exp": 420,
        "trust": 1,
        "sp": 1
      }
    },
    "bq_akane_1": {
      "id": "bq_akane_1",
      "type": "BOND",
      "zone": 2,
      "charId": "akane",
      "title": "Paron Pertama Akane",
      "desc": "Antarkan bijih langka dari Zona 2 untuk membuka Bengkel Mahakarya Akane.",
      "target": 1,
      "rewards": {
        "coins": 320,
        "exp": 400,
        "trust": 1,
        "sp": 1,
        "setFlag": {
          "AKANE_ACTIVE": true
        }
      }
    }
  },
  // Isi bicara NPC kota dan desa Zona 1 menurut ID NPC. NPC tanpa isian di sini memakai fallbackText petanya.
  "SAFE_NPC_TALK": {
    "npc_merchant_town1": [
      "Cari perbekalan sebelum naik lantai? Semua barang di sini pilihan terbaik.",
      "Jangan pelit membawa ramuan, perjalanan di Dataran Mula sering tak terduga.",
      "Silakan lihat-lihat dulu, tidak usah terburu-buru."
    ],
    "npc_blacksmith_town1": [
      "Bilah yang tumpul hanya akan merepotkanmu di luar gerbang kota.",
      "Kalau senjatamu terasa kurang mantap, bawa saja ke mejaku untuk ditempa.",
      "Besi yang bagus butuh perawatan, sama seperti tekad petualang."
    ],
    "npc_innkeeper_town1": [
      "Selamat datang di penginapan Firstbell. Silakan istirahat jika tubuhmu mulai lelah.",
      "Banyak petualang singgah di sini sekadar melepas penat dari bisingnya pasar.",
      "Kamar kami selalu rapi dan siap kapan pun kamu butuh tempat tenang."
    ],
    "npc_guard_town1_1": [
      "Gerbang Firstbell selalu dijaga ketat, jadi kamu bisa beristirahat tenang di dalam.",
      "Di luar sana jalannya masih panjang. Pastikan perlengkapanmu tidak ada yang tertinggal."
    ],
    "npc_guard_town1_2": [
      "Banyak wajah baru lewat gerbang ini, semuanya membawa tekad masing-masing.",
      "Jangan memaksakan diri kalau tenaga sudah habis. Kota ini selalu terbuka untukmu kembali."
    ],
    "npc_innkeeper_f2": [
      "Debu bukit gersang ini memang bikin tenggorokan kering. Masuklah, ada air bersih di dalam.",
      "Tempat kami sederhana, tapi cukup sejuk untuk berteduh dari terik dataran ini."
    ],
    "npc_innkeeper_f3": [
      "Kabut di hutan luar sana sering bikin arah jadi samar. Syukurlah kamu sampai ke desa.",
      "Gantungkan jubah lembapmu di dekat perapian, lalu istirahatlah sejenak."
    ],
    "npc_innkeeper_f4": [
      "Mendaki jalur tebing pasti menguras tenaga. Kakimu butuh istirahat di tempat yang datar.",
      "Dinding penginapan ini kokoh menahan angin tebing, jadi kamu bisa tidur nyenyak."
    ],
    "npc_innkeeper_f6": [
      "Udara dataran tinggi ini memang tipis dan sejuk. Silakan hangatkan badan di dalam.",
      "Banyak pelancong mampir setelah melintasi pilar warp di dekat sini."
    ],
    "npc_innkeeper_f7": [
      "Syukurlah kamu tiba dengan selamat. Jalur perbukitan di luar sana memang rawan gangguan.",
      "Di dalam desa ini aman. Taruh tasmu dan lepaskan lelahmu dulu."
    ],
    "npc_innkeeper_f8": [
      "Tutup pintunya rapat-rapat, angin punggung bukit ini kencang sekali menerpa wajah.",
      "Minumlah teh hangat di dalam, biar tubuhmu tidak kaku kena embusan angin."
    ],
    "npc_innkeeper_f9": [
      "Dataran seluas ini kadang bikin langkah terasa tak ada ujungnya. Singgahlah sebentar.",
      "Penginapan ini tempat terakhir yang tenang sebelum kamu melangkah lebih jauh lagi."
    ],
    "npc_elder_f2": [
      "Tanah di bukit ini memang kering, tapi rumput liar tetap sanggup tumbuh di sela batu.",
      "Begitu pula petualang. Selama langkahmu mantap, medan gersang bukan halangan."
    ],
    "npc_elder_f3": [
      "Jangan tergesa-gesa saat melangkah di hutan berkabut. Dengarkan sekelilingmu baik-baik.",
      "Kabut tidak pernah berniat jahat, ia hanya menguji seberapa tenang pikiranmu."
    ],
    "npc_elder_f4": [
      "Dari tepi tebing ini, Dataran Mula terlihat begitu luas dan dalam.",
      "Setiap pijakan di jalur sempit mengajarkan kita untuk tidak meremehkan langkah kecil."
    ],
    "npc_elder_f6": [
      "Pilar warp di dataran tinggi ini sudah berdiri jauh sebelum desa kami ramai.",
      "Ia memudahkan perjalanan, tapi tetap saja kaki sendiri yang menentukan seberapa jauh kita pergi."
    ],
    "npc_elder_f7": [
      "Perbukitan ini dulunya tenang, sebelum banyak pengacau berkeliaran di jalur utama.",
      "Tetap waspada di jalan, anak muda. Jangan mudah lengah di tempat yang sepi."
    ],
    "npc_elder_f8": [
      "Angin di punggung bukit ini tak pernah berhenti bertiup, membawa kabar dari kejauhan.",
      "Kalau kamu melawannya dengan kaku, kamu cepat lelah. Ikuti saja iramanya."
    ],
    "npc_elder_f9": [
      "Hamparan luas di lantai ini membuat langit terasa begitu dekat dengan tanah.",
      "Banyak yang terpesona oleh lapangnya pandangan, hingga lupa memeriksa bekal di punggungnya."
    ]
  },
  // Bicara NPC kota dan desa buatan generator peta (Zona 2-10). {floor} = nomor lantai, {town} = nama kota zona itu.
  "GENERATED_NPC_LINES": {
    "merchant_town": "Selamat datang! Ramuan dan perlengkapan ada di Pasar.",
    "blacksmith_town": "Bawa material, nanti kutempa jadi senjata yang layak.",
    "innkeeper_town": "Kamar selalu siap. Istirahatlah sebelum naik lagi.",
    "guard_town_1": "Di balik gerbang ini Lantai {floor}. Hati-hati di luar sana.",
    "guard_town_2": "{town} aman selama kami berjaga.",
    "elder_village": "Selamat datang di desa Lantai {floor}. Beristirahatlah sebelum melanjutkan.",
    "innkeeper_village": "Kamar kecil, tapi hangat. Mau menginap?",
    "villager_village": "Jalan keluar desa ada di selatan.",
    "elder_stopover": "Selamat datang di Desa Singgah Lantai {floor}. Istirahatlah, pouch-mu sudah kami isi ulang!",
    "scout_stopover_z1": "Jalur utara menuju tangga naik.",
    "scout_stopover": "Jalur utara menuju tangga naik, sementara barat dan timur menyimpan peti serta pintu dungeon."
  }
};

  /* --------------------------------------------------------------------------
   * Fungsi Rumus Parametrik P3 (Monster & Gear)
   * -------------------------------------------------------------------------- */
  function clampZone(z) {
    const n = Number(z) || 1;
    return Math.max(1, Math.min(10, Math.floor(n)));
  }

  function floorToZone(floor) {
    const f = Math.max(1, Math.min(100, Math.floor(Number(floor) || 1)));
    return Math.ceil(f / 10);
  }

  /**
   * Rumus Stat Dasar Monster P3 Bab 1.1:
   * BaseHP(L) = 75 + (L * 28) + (Z^2 * 18)
   * BaseATK(L) = 18 + (L * 4.2)
   * BaseDEF(L) = 10 + (L * 2.6)
   * BaseSPD(Z) = 95 + (Z * 5)
   */
  function calcBaseEnemyUnit(level, zone) {
    const L = Math.max(1, Math.min(100, Math.floor(Number(level) || 1)));
    const Z = zone ? clampZone(zone) : floorToZone(L);
    return {
      hp: Math.round(75 + L * 28 + Z * Z * 18),
      atk: Math.round(18 + L * 4.2),
      def: Math.round(10 + L * 2.6),
      spd: Math.round(95 + Z * 5)
    };
  }

  /**
   * Membangun objek statistik musuh siap pakai untuk tempur.js & roaming.js
   * dengan Dynamic Scaling HP berdasarkan ukuran party (1..4).
   */
  function buildEnemyInstance(opts) {
    const options = opts || {};
    let bossDef = null;
    let classKey = options.classKey || "MOB";

    if (options.bossId && DATA.LABYRINTH_BOSSES[options.bossId]) {
      bossDef = DATA.LABYRINTH_BOSSES[options.bossId];
      classKey = "LABYRINTH_BOSS";
    } else if (options.bossId && DATA.EXTRA_BOSSES[options.bossId]) {
      bossDef = DATA.EXTRA_BOSSES[options.bossId];
      classKey = "EXTRA_BOSS";
    }

    const archId = options.archetypeId || (bossDef ? bossDef.archetypeId : "arch_beast");
    const arch = DATA.MONSTER_ARCHETYPES[archId] || DATA.MONSTER_ARCHETYPES.arch_beast;
    const level = Math.max(1, Math.min(100, Number(options.level || (bossDef ? bossDef.floor : 1))));
    const zone = clampZone(options.zone || (bossDef ? bossDef.zone : floorToZone(level)));
    const partySize = Math.max(1, Math.min(4, Math.floor(Number(options.partySize) || 1)));

    const base = calcBaseEnemyUnit(level, zone);
    const mult = DATA.ENEMY_CLASS_MULTS[classKey] || DATA.ENEMY_CLASS_MULTS.MOB;
    const dynMult = DATA.DYNAMIC_SCALING[String(partySize)] || 1.0;

    let defVal = Math.round(base.def * mult.def);
    if (arch.defBonusPct) {
      defVal = Math.round(defVal * (1 + arch.defBonusPct / 100));
    }

    // Tingkat: isian pemanggil, lalu data bos, lalu ENEMY_TIER_DEFAULTS (sama dengan tempur.js).
    const tierDef = DATA.ENEMY_TIER_DEFAULTS[classKey] || DATA.ENEMY_TIER_DEFAULTS.MOB;
    const pick = (k) => (options[k] !== undefined ? options[k]
      : (bossDef && bossDef[k] !== undefined ? bossDef[k] : tierDef[k]));
    const scaled = classKey === "MINI_BOSS" || classKey === "EXTRA_BOSS" || classKey === "LABYRINTH_BOSS";
    const maxHp = Math.round(base.hp * mult.hp * dynMult * pick("hpMult"));
    const breakGauge = scaled ? Math.round(pick("breakGauge") * dynMult) : pick("breakGauge");

    return {
      id: options.bossId || arch.id,
      archetypeId: arch.id,
      bossId: bossDef ? bossDef.id : null,
      classKey,
      name: options.customName || (bossDef ? bossDef.name : arch.name),
      level,
      zone,
      sprite: arch.sprite,
      tint: (DATA.ZONES[String(zone)] && DATA.ZONES[String(zone)].tint) || "#6da365",
      maxHp,
      hp: maxHp,
      atk: Math.round(base.atk * mult.atk),
      def: defVal,
      spd: base.spd,
      eva: arch.evaBonusPct || 5,
      weak: (bossDef && bossDef.weak) ? bossDef.weak.slice() : arch.weak.slice(),
      resist: (bossDef && bossDef.resist) ? bossDef.resist.slice() : arch.resist.slice(),
      breakGauge,
      maxBreakGauge: breakGauge,
      slots: options.slotsByParty ? options.slotsByParty[partySize - 1]
        : ((bossDef && bossDef.slots) || pick("slotsByParty")[partySize - 1]),
      armorPct: pick("armorPct"),
      phaseGates: bossDef && bossDef.phaseGates ? bossDef.phaseGates.slice() : [],
      specialRules: bossDef && bossDef.specialRules ? bossDef.specialRules.slice() : [],
      aiTags: arch.aiTags.slice(),
      moves: arch.moves.map((m) => Object.assign({}, m)),
      expReward: mult.expPerZone * zone,
      coinReward: mult.coinPerZone * zone
    };
  }

  /**
   * Rumus Stat Dasar Equipment P3 Bab 4.2:
   * BaseWeaponATK(Z) = 12 + (Z * 14)
   * BaseArmorDEF(Z)  = 8 + (Z * 10)
   * BaseArmorHP(Z)   = 20 + (Z * 35)
   */
  function calcGearBaseStats(zone) {
    const Z = clampZone(zone);
    return {
      weaponAtk: 12 + Z * 14,
      armorDef: 8 + Z * 10,
      armorHp: 20 + Z * 35
    };
  }

  function getZoneArchetypes(zone) {
    const Z = clampZone(zone);
    const list = Object.values(DATA.MONSTER_ARCHETYPES).filter((a) => a.zones.includes(Z));
    return list.length ? list : [DATA.MONSTER_ARCHETYPES.arch_beast];
  }

  // PE-7: daftar ID spesies satu zona dari MONSTER_SPECIES (urutan tabel). role opsional
  // ("MOB", "MINI_BOSS", ...) menyaring field role spesies (kosong dianggap "MOB").
  function getZoneSpecies(zone, role) {
    const Z = clampZone(zone);
    const table = DATA.MONSTER_SPECIES || {};
    const wantRole = role ? String(role).toUpperCase() : null;
    return Object.keys(table).filter((id) => {
      const sp = table[id];
      if (!sp || Number(sp.zone) !== Z) return false;
      return !wantRole || String(sp.role || "MOB").toUpperCase() === wantRole;
    });
  }

  // PE-7: keluarga (archetypeId, mis. arch_beast) + zona + tier musuh -> ID spesies, atau null.
  // Keluarga dibaca dari field archetypeId di MONSTER_SPECIES. Tier MINI_BOSS memilih spesies role
  // MINI_BOSS keluarga itu bila ada, selain itu role MOB; tier lain (MOB, ELITE) memilih role MOB
  // (ELITE = spesies MOB dengan blok elite). Bila lebih dari satu calon: null (ambigu, tidak ditebak).
  function resolveSpecies(archetypeId, zone, tier) {
    if (!archetypeId) return null;
    const table = DATA.MONSTER_SPECIES || {};
    const t = String(tier || "MOB").toUpperCase();
    const ofFamily = (role) => getZoneSpecies(zone, role).filter((id) => table[id].archetypeId === archetypeId);
    let hits = t === "MINI_BOSS" ? ofFamily("MINI_BOSS") : [];
    if (!hits.length) hits = ofFamily("MOB");
    return hits.length === 1 ? hits[0] : null;
  }

  function getUniqueEffectById(effectId) {
    if (!effectId) return null;
    const pools = [DATA.UNIQUE_EFFECTS.weapon, DATA.UNIQUE_EFFECTS.armor, DATA.UNIQUE_EFFECTS.acc];
    for (let i = 0; i < pools.length; i++) {
      const found = pools[i].find((e) => e.id === effectId);
      if (found) return found;
    }
    return null;
  }

  function getGradeInfo(grade) {
    return DATA.GEAR_GRADES[String(grade || "COMMON").toUpperCase()] || DATA.GEAR_GRADES.COMMON;
  }

  // Nama resmi gear biasa dari GEAR_NAMES, atau null bila tidak ada di tabel.
  function findGearName(zone, subtype, grade) {
    const zoneTable = DATA.GEAR_NAMES["z" + clampZone(zone)];
    const row = zoneTable && Object.prototype.hasOwnProperty.call(zoneTable, subtype) ? zoneTable[subtype] : null;
    const key = String(grade || "COMMON").toUpperCase();
    return row && Object.prototype.hasOwnProperty.call(row, key) ? row[key] : null;
  }

  // Satu-satunya pembuat nama gear biasa. Tidak ada di tabel = pola lama (jenis + awalan tingkat).
  function getGearName(zone, subtype, grade) {
    const official = findGearName(zone, subtype, grade);
    if (official) return official;
    const sub = DATA.GEAR_SUBTYPES[subtype] || DATA.GEAR_SUBTYPES.sword;
    return sub.name + " " + (DATA.GEAR_NAME_PREFIXES[String(grade || "COMMON").toUpperCase()] || "Besi");
  }

  // Nama gear dari ID dasar: gear awal, gear bernama, lalu pola "<slot3>_z<zona>_<grade>_<subtipe>".
  // Tak dikenal = "".
  function getGearNameByBaseId(baseId) {
    const fixed = DATA.STARTER_GEAR[baseId] || DATA.NAMED_GEAR[baseId];
    if (fixed) return fixed.name;
    const m = /^[a-z]{3}_z(\d+)_([curelm])_([a-z_]+)$/i.exec(String(baseId || ""));
    if (!m || !DATA.GEAR_SUBTYPES[m[3].toLowerCase()]) return "";
    const grade = { c: "COMMON", u: "UNCOMMON", r: "RARE", e: "EPIC", l: "LEGEND", m: "MASTER" }[m[2].toLowerCase()];
    return getGearName(Number(m[1]), m[3].toLowerCase(), grade);
  }

  // Satu-satunya pembuat nama material. Tidak ada di tabel = pola lama.
  function getMaterialName(id) {
    if (Object.prototype.hasOwnProperty.call(DATA.MATERIAL_NAMES, id)) return DATA.MATERIAL_NAMES[id];
    const m = /^mat_z(\d+)_([uel])$/i.exec(String(id || ""));
    return m ? "Material " + { u: "Umum", e: "Elit", l: "Langka" }[m[2].toLowerCase()] + " Z" + m[1] : String(id);
  }

  DATA.helpers = {
    findGearName,
    getGearName,
    getGearNameByBaseId,
    getMaterialName,
    clampZone,
    floorToZone,
    calcBaseEnemyUnit,
    buildEnemyInstance,
    calcGearBaseStats,
    getZoneArchetypes,
    getZoneSpecies,
    resolveSpecies,
    getUniqueEffectById,
    getGradeInfo
  };

  global.AeternaData = DATA;
})(typeof window !== "undefined" ? window : globalThis);
