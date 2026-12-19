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
      "blockRegen": true,
      "desc": "DoT 8% Max HP/giliran (maks 3t), jeda regenerasi."
    },
    "POISON": {
      "id": "POISON",
      "name": "Racun",
      "dotPct": 0.07,
      "defPct": -0.1,
      "maxTurns": 3,
      "desc": "DoT 7% Max HP/giliran + DEF -10% (maks 3t)."
    },
    "BLIND": {
      "id": "BLIND",
      "name": "Buta",
      "accPct": -0.25,
      "targetEvaPct": 0.15,
      "maxTurns": 2,
      "desc": "Akurasi -25% / EVA target +15% (2t)."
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
      "avShiftPct": 30,
      "dmgTakenMult": 1.4,
      "cancelTelegraph": true,
      "desc": "Break Gauge = 0: 1t, AV +30%, batal Telegraph, terima damage 1.40x."
    }
  },
  "EFFECT_PRIMITIVES": [
    "DMG",
    "BREAK",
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
  "STANCES": {
    "BALANCED": {
      "id": "BALANCED",
      "name": "Balanced Stance",
      "tiers": {
        "1": {
          "dmgMult": 1.0,
          "dmgTakenMult": 1.0,
          "desc": "Kuda-kuda seimbang standar."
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
          "dmgMult": 0.9,
          "dmgTakenMult": 0.85,
          "riposteBonusPct": 0.0,
          "desc": "Reduksi damage masuk -15%, damage keluar -10%."
        },
        "2": {
          "dmgMult": 0.92,
          "dmgTakenMult": 0.8,
          "riposteBonusPct": 0.15,
          "desc": "Damage masuk -20%, Riposte +15%."
        },
        "3": {
          "dmgMult": 0.95,
          "dmgTakenMult": 0.75,
          "riposteBonusPct": 0.2,
          "breakOnFullParry": 1,
          "desc": "Damage masuk -25%, parry penuh menambah -1 Break."
        }
      }
    },
    "ASSAULT": {
      "id": "ASSAULT",
      "name": "Assault Stance",
      "tiers": {
        "1": {
          "dmgMult": 1.2,
          "dmgTakenMult": 1.15,
          "desc": "Damage keluar +20%, damage masuk +15%."
        },
        "2": {
          "dmgMult": 1.3,
          "dmgTakenMult": 1.15,
          "critBreakBonus": 1,
          "desc": "Damage keluar +30%, Crit menambah -1 Break."
        },
        "3": {
          "dmgMult": 1.4,
          "dmgTakenMult": 1.15,
          "critBreakBonus": 1,
          "ignoreFlank": true,
          "desc": "Damage keluar +40%, Crit -1 Break, abaikan Flank."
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
      "name": "Soranotaka",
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
          "power": 1.35
        },
        {
          "tag": "BREAK",
          "val": 1
        }
      ],
      "milestoneLv5": {
        "desc": "Tahap II: Power 1.75 + DEBUFF DEF -15% (2t).",
        "overridePower": 1.75,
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
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 1
          }
        ]
      }
    },
    "sora_cleave": {
      "id": "sora_cleave",
      "owner": "sora",
      "branch": "blade_arts",
      "name": "Tebasan Sapuan",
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
        "desc": "Tahap II: Power 1.50 + BREAK[1] ke semua musuh.",
        "overridePower": 1.5,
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
      "kind": "ACTIVE",
      "maxLv": 5,
      "spCost": 1,
      "fpCost": 2,
      "cd": 1,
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
        "desc": "Tahap II: COUNTER 1.65 + BREAK[2] + +1 FP.",
        "overridePower": 1.65,
        "extraEffects": [
          {
            "tag": "BREAK",
            "val": 2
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
          "scale": "AGI",
          "dmgType": "PIERCE",
          "target": "SINGLE",
          "hits": 1,
          "power": 1.3,
          "ignoreDefPct": 15,
          "critBonusPct": 15
        }
      ],
      "milestoneLv5": {
        "desc": "Tahap II: ignoreDef 30% + BLEED 70% (3t).",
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
          "val": 2,
          "bonusVsArmored": 1
        },
        {
          "tag": "DISPEL",
          "target": "ENEMY",
          "count": 1
        }
      ],
      "milestoneLv5": {
        "desc": "Tahap II: BREAK[3] ke semua musuh ber-Break.",
        "extraEffects": [
          {
            "tag": "BREAK",
            "val": 3,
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
      "kind": "ACTIVE",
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
          "val": 2
        }
      ],
      "milestoneLv5": {
        "desc": "Tahap II: Power 2.50 + BREAK[3] + bonus +25% vs Broken.",
        "overridePower": 2.5,
        "extraEffects": [
          {
            "tag": "BREAK",
            "val": 1
          },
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
          "trigger": "ON_GUARD_BREAK",
          "breakBonus": 1
        }
      ]
    },
    "sora_counter_mastery": {
      "id": "sora_counter_mastery",
      "owner": "sora",
      "branch": "stance_parry",
      "name": "Counter Mastery",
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
          "breakChanceByLv": [
            35,
            70,
            100
          ],
          "breakVal": 1,
          "guaranteedNextCritAtLv3": true
        }
      ]
    },
    "sora_deflect_impact": {
      "id": "sora_deflect_impact",
      "owner": "sora",
      "branch": "stance_parry",
      "name": "Keystone: Deflect Impact",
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
      "kind": "PASSIVE",
      "maxLv": 3,
      "spCost": 1,
      "req": {},
      "effects": [
        {
          "tag": "FIELD_MOD",
          "lanternRadiusPctPerLv": 15,
          "detectNearSecret": true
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
        "desc": "Lv 5: AV_SHIFT Self -15%.",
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
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 1
          }
        ]
      }
    },
    "sora_dw_connect": {
      "id": "sora_dw_connect",
      "owner": "sora",
      "branch": "dual_wield",
      "name": "Double Connect",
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
          "val": 2
        }
      ],
      "milestoneLv5": {
        "desc": "Lv 5: ignoreDef 25%.",
        "overrideIgnoreDefPct": 25
      },
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 1,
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
        "desc": "Lv 5: Chain +2.",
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
          "val": 3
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
            "tag": "BREAK",
            "val": 1,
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
      "kind": "ACTIVE",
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
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 1
          }
        ]
      }
    },
    "shiori_keen": {
      "id": "shiori_keen",
      "owner": "shiori",
      "branch": "branchA",
      "name": "Analis Celah",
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
      "kind": "ACTIVE",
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
      "kind": "ACTIVE",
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
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 2
          }
        ]
      }
    },
    "shiori_u_key": {
      "id": "shiori_u_key",
      "owner": "shiori",
      "branch": "branchB",
      "name": "Keystone: Garis Takdir",
      "kind": "KEYSTONE",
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
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 1
          }
        ]
      }
    },
    "toma_sweep": {
      "id": "toma_sweep",
      "owner": "toma",
      "branch": "branchA",
      "name": "Sapuan Lebar",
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
      "kind": "ACTIVE",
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
      "kind": "ACTIVE",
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
          "val": 3,
          "bonusVsArmored": 1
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
      "kind": "ACTIVE",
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
      "kind": "KEYSTONE",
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
          "val": 3
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "HOLD_RELEASE",
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 1
          }
        ]
      }
    },
    "nata_bash": {
      "id": "nata_bash",
      "owner": "nata",
      "branch": "branchA",
      "name": "Hantam Perisai",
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
          "val": 2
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
      "kind": "ACTIVE",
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
          "dmgType": "SLASH",
          "breakVal": 1
        }
      ]
    },
    "nata_u_rally": {
      "id": "nata_u_rally",
      "owner": "nata",
      "branch": "branchB",
      "name": "Sumpah Penyelamat",
      "kind": "ACTIVE",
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
      "kind": "KEYSTONE",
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
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 1
          }
        ]
      }
    },
    "kensei_slash": {
      "id": "kensei_slash",
      "owner": "kensei",
      "branch": "branchA",
      "name": "Tebasan Barisan",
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
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 1
          }
        ]
      }
    },
    "kensei_wall": {
      "id": "kensei_wall",
      "owner": "kensei",
      "branch": "branchA",
      "name": "Benteng Aegis",
      "kind": "ACTIVE",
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
      "kind": "ACTIVE",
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
          "val": 2,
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
      "kind": "ACTIVE",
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
      "kind": "ACTIVE",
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
      "kind": "KEYSTONE",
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
          "val": 3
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
      "kind": "ACTIVE",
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
      "kind": "ACTIVE",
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
      "kind": "ACTIVE",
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
      "kind": "KEYSTONE",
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
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 1
          }
        ]
      }
    },
    "kite_snare": {
      "id": "kite_snare",
      "owner": "kite",
      "branch": "branchA",
      "name": "Kait Kaki",
      "kind": "ACTIVE",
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
          "breakBonus": 1,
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
      "kind": "ACTIVE",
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
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 2
          }
        ]
      }
    },
    "kite_u_key": {
      "id": "kite_u_key",
      "owner": "kite",
      "branch": "branchB",
      "name": "Keystone: Mata Pengintai",
      "kind": "KEYSTONE",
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
          "breakBonus": 1,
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
          "val": 2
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
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 1
          }
        ]
      }
    },
    "bento_snack": {
      "id": "bento_snack",
      "owner": "bento",
      "branch": "branchA",
      "name": "Bekal Cepat",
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
      "kind": "ACTIVE",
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
      "kind": "ACTIVE",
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
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 1
          }
        ]
      }
    },
    "bento_u_key": {
      "id": "bento_u_key",
      "owner": "bento",
      "branch": "branchB",
      "name": "Keystone: Hidangan Legenda",
      "kind": "KEYSTONE",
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
          "val": 2
        }
      ],
      "qte": {
        "hits": 1,
        "pattern": "HOLD_RELEASE",
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 1
          }
        ]
      }
    },
    "akane_quake": {
      "id": "akane_quake",
      "owner": "akane",
      "branch": "branchA",
      "name": "Hantam Lantai",
      "kind": "ACTIVE",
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
      "kind": "ACTIVE",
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
      "kind": "ACTIVE",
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
          "val": 2
        }
      ],
      "qte": {
        "hits": 2,
        "pattern": "DOUBLE",
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 2
          }
        ]
      }
    },
    "akane_u_whet": {
      "id": "akane_u_whet",
      "owner": "akane",
      "branch": "branchB",
      "name": "Field Whetting",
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
      "kind": "KEYSTONE",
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
          "val": 4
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
        "perfectBonus": [
          {
            "tag": "BREAK",
            "val": 1
          }
        ]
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
        },
        {
          "tag": "BREAK",
          "val": 1,
          "target": "AOE"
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
        },
        {
          "tag": "BREAK",
          "val": 2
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
        },
        {
          "tag": "BREAK",
          "val": 2,
          "target": "AOE"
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
  "BAG_LIMITS": {"perConsumable":10,"gearSlots":12},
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
  "PARRY_CONFIG": {"windowBeforeMs":140,"windowAfterMs":70,"fpPerBeat":1,"riposteBasePower":1.2,"breakOnFull":1,"approachMs":400,"approachPct":45,"riposteAoeBonusPct":0,"fpOnBasicAttack":1},
  "MONSTER_SPECIES": {
    "mon_z1_wolf": {
      "id": "mon_z1_wolf",
      "strikePoint": {"xPct":2,"yPct":68},
      "archetypeId": "arch_beast",
      "zone": 1,
      "role": "MOB",
      "name": "Serigala Padang",
      "desc": "Serigala Padang — spesies Zona 1.",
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
      "desc": "Penjarah Padang — spesies Zona 1.",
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
      "desc": "Lendir Embun — spesies Zona 1.",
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
      "desc": "Penjaga Batu Lonceng — spesies Zona 1.",
      "weak": [
        "BLUNT",
        "GUARD_BREAK"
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
      "desc": "Kepala Penjarah — spesies Zona 1.",
      "weak": [
        "PIERCE"
      ],
      "resist": [
        "SLASH"
      ],
      "tags": [
        "LEADER"
      ],
      "statMod": {},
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
          "tempo": "LAMBAT"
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
          "tempo": "NORMAL"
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
          "tempo": "LAMBAT"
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
      "beats": [
        {
          "tempo": "NORMAL"
        },
        {
          "tempo": "NORMAL"
        },
        {
          "tempo": "LAMBAT"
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
    "mv_eboss_l5_bite": {
      "id": "mv_eboss_l5_bite",
      "owner": "eboss_l5",
      "name": "Gigitan Raja",
      "target": "SINGLE",
      "power": 1.3,
      "dmgType": "PIERCE",
      "beats": [
        {
          "tempo": "CEPAT"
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
    "mv_boss_l10_rend": {
      "id": "mv_boss_l10_rend",
      "owner": "boss_l10",
      "name": "Koyakan",
      "target": "SINGLE",
      "power": 0.8,
      "dmgType": "SLASH",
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
      "beats": [
        {
          "tempo": "LAMBAT"
        }
      ],
      "telegraph": true
    },
    "mv_boss_l10_hollow": {
      "id": "mv_boss_l10_hollow",
      "owner": "boss_l10",
      "name": "Taring Hampa",
      "target": "SINGLE",
      "power": 0.6,
      "dmgType": "SLASH",
      "beats": [
        {
          "tempo": "CEPAT"
        },
        {
          "tempo": "CEPAT"
        },
        {
          "tempo": "CEPAT"
        },
        {
          "tempo": "NORMAL",
          "hold": 300,
          "holdMax": 800
        }
      ]
    }
  },
  "ENEMY_CLASS_MULTS": {
    "MOB": {
      "hp": 1.0,
      "atk": 1.0,
      "def": 1.0,
      "breakGauge": 2,
      "slots": 1,
      "spdBase": 95,
      "spdPerZone": 5,
      "spdPerIndex": 3,
      "expPerZone": 40,
      "coinPerZone": 30
    },
    "ELITE": {
      "hp": 2.1,
      "atk": 1.15,
      "def": 1.15,
      "breakGauge": 3,
      "slots": 1,
      "spdBase": 95,
      "spdPerZone": 5,
      "spdPerIndex": 3,
      "expPerZone": 95,
      "coinPerZone": 65
    },
    "MINI_BOSS": {
      "hp": 4.2,
      "atk": 1.58,
      "def": 1.2,
      "breakGauge": 6,
      "slots": 2,
      "spdBase": 108,
      "spdPerZone": 5,
      "spdPerIndex": 3,
      "expPerZone": 220,
      "coinPerZone": 130
    },
    "EXTRA_BOSS": {
      "hp": 6.5,
      "atk": 1.76,
      "def": 1.25,
      "breakGauge": 8,
      "slots": 2,
      "spdBase": 109,
      "spdPerZone": 5,
      "spdPerIndex": 3,
      "expPerZone": 420,
      "coinPerZone": 240
    },
    "LABYRINTH_BOSS": {
      "hp": 8.5,
      "atk": 1.4,
      "def": 1.3,
      "breakGauge": 10,
      "slots": 2,
      "spdBase": 116,
      "spdPerZone": 5,
      "spdPerIndex": 3,
      "expPerZone": 750,
      "coinPerZone": 400
    }
  },
  "BREAK_RULES": {"maxPerAction":3,"weakBonus":1,"exposedBonus":1,"basicAttackPerfect":1},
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
      "sprite": "mon_arch_beast",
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
        "BLUNT",
        "GUARD_BREAK"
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
        "BLUNT",
        "GUARD_BREAK"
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
        "PIERCE",
        "GUARD_BREAK"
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
      "archetypeId": "arch_beast",
      "weak": [
        "SLASH"
      ],
      "resist": [
        "BLUNT"
      ],
      "slots": 3,
      "phaseGates": [
        50
      ],
      "blindFight": false,
      "sprite": "mon_boss_l10",
      "strikePoint": {"xPct":0,"yPct":73},
      "moves": ["mv_boss_l10_rend","mv_boss_l10_feint","mv_boss_l10_storm","mv_boss_l10_roar"],
      "shift": {"on":"HP_BELOW","hpPct":50,"addMoves":["mv_boss_l10_hollow"],"tempoMult":0.9},
      "specialRules": [
        "PHASE_CUTSCENE_50_HOLLOW"
      ],
      "desc": "Di 50% HP memicu PHASE_CUTSCENE (Titik Balik Wajib L10 — lahirnya julukan Hollow)."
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
        "BLUNT",
        "GUARD_BREAK"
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
        "BLUNT",
        "GUARD_BREAK"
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
      "archetypeId": "arch_beast",
      "weak": [
        "SLASH"
      ],
      "resist": [
        "BLUNT"
      ],
      "slots": 3,
      "bonusSp": 1,
      "questId": "mq_z1_dungeon_l5",
      "sprite": "mon_eboss_l5",
      "strikePoint": {"xPct":0,"yPct":82},
      "moves": ["mv_eboss_l5_bite","mv_eboss_l5_frenzy","mv_eboss_l5_pack","mv_eboss_l5_howl"],
      "shift": {"on":"AFTER_BROKEN","tempoMult":0.85}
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
        "BLUNT",
        "GUARD_BREAK"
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
        "PIERCE",
        "GUARD_BREAK"
      ],
      "breakGauge": 5,
      "slots": 2,
      "bonusSp": 1
    }
  },
  "MINI_DUNGEONS": {
    "md_z1_1": {
      "id": "md_z1_1",
      "zone": 1,
      "floor": 3,
      "name": "Gua Akar Firstbell",
      "insightReq": 6,
      "miniBossName": "Kepala Penjarah",
      "bossSpeciesId": "mon_z1_raider_chief",
      "archetypeId": "arch_skirmisher",
      "ledgerCost": 150
    },
    "md_z1_2": {
      "id": "md_z1_2",
      "zone": 1,
      "floor": 7,
      "name": "Gudang Penjarah Lama",
      "insightReq": 8,
      "miniBossName": "Penjaga Batu Lonceng", // nama tampil akhir (customName) menyusul, menunggu kartu PU-1c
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
      "miniBossName": "Jamur Induk Rawa",
      "archetypeId": "arch_ooze",
      "ledgerCost": 300
    },
    "md_z2_2": {
      "id": "md_z2_2",
      "zone": 2,
      "floor": 17,
      "name": "Makam Kabut Terlupakan",
      "insightReq": 12,
      "miniBossName": "Ksatria Tulang Rawa",
      "archetypeId": "arch_undead",
      "ledgerCost": 300
    },
    "md_z3_1": {
      "id": "md_z3_1",
      "zone": 3,
      "floor": 23,
      "name": "Sarang Pasir Berduri",
      "insightReq": 14,
      "miniBossName": "Kalajengking Emas",
      "archetypeId": "arch_insect",
      "ledgerCost": 450
    },
    "md_z3_2": {
      "id": "md_z3_2",
      "zone": 3,
      "floor": 28,
      "name": "Kuil Batu Terkubur",
      "insightReq": 16,
      "miniBossName": "Penjaga Monolit Kecil",
      "archetypeId": "arch_armored",
      "ledgerCost": 450
    },
    "md_z4_1": {
      "id": "md_z4_1",
      "zone": 4,
      "floor": 33,
      "name": "Lorong Cermin Terbalik",
      "insightReq": 18,
      "miniBossName": "Rekaman Pengembara",
      "archetypeId": "arch_phantom",
      "ledgerCost": 600
    },
    "md_z4_2": {
      "id": "md_z4_2",
      "zone": 4,
      "floor": 38,
      "name": "Ruang Mesin Pendulum",
      "insightReq": 20,
      "miniBossName": "Automaton Jam",
      "archetypeId": "arch_mech",
      "ledgerCost": 600
    },
    "md_z5_1": {
      "id": "md_z5_1",
      "zone": 5,
      "floor": 43,
      "name": "Tebing Sarang Harpy",
      "insightReq": 22,
      "miniBossName": "Harpy Penjaga Badai",
      "archetypeId": "arch_avian",
      "ledgerCost": 750
    },
    "md_z5_2": {
      "id": "md_z5_2",
      "zone": 5,
      "floor": 48,
      "name": "Dermaga Awan Runtuh",
      "insightReq": 24,
      "miniBossName": "Wyvern Muda Langit",
      "archetypeId": "arch_colossus",
      "ledgerCost": 750
    },
    "md_z6_1": {
      "id": "md_z6_1",
      "zone": 6,
      "floor": 53,
      "name": "Gua Es Bergema",
      "insightReq": 26,
      "miniBossName": "Serigala Salju Purba",
      "archetypeId": "arch_beast",
      "ledgerCost": 900
    },
    "md_z6_2": {
      "id": "md_z6_2",
      "zone": 6,
      "floor": 58,
      "name": "Benteng Beku Terkubur",
      "insightReq": 28,
      "miniBossName": "Raksasa Gletser",
      "archetypeId": "arch_brute",
      "ledgerCost": 900
    },
    "md_z7_1": {
      "id": "md_z7_1",
      "zone": 7,
      "floor": 63,
      "name": "Tungku Uap Terlarang",
      "insightReq": 30,
      "miniBossName": "Golem Tungku",
      "archetypeId": "arch_mech",
      "ledgerCost": 1050
    },
    "md_z7_2": {
      "id": "md_z7_2",
      "zone": 7,
      "floor": 68,
      "name": "Gudang Zirah Pengawas",
      "insightReq": 32,
      "miniBossName": "Ksatria Roda Baja",
      "archetypeId": "arch_armored",
      "ledgerCost": 1050
    },
    "md_z8_1": {
      "id": "md_z8_1",
      "zone": 8,
      "floor": 73,
      "name": "Arsip Gema Pecah",
      "insightReq": 34,
      "miniBossName": "Bayangan Tanpa Nama",
      "archetypeId": "arch_phantom",
      "ledgerCost": 1200
    },
    "md_z8_2": {
      "id": "md_z8_2",
      "zone": 8,
      "floor": 78,
      "name": "Sarang Lonceng Merah",
      "insightReq": 36,
      "miniBossName": "Algojo Crimson Chime",
      "archetypeId": "arch_pk",
      "ledgerCost": 1200
    },
    "md_z9_1": {
      "id": "md_z9_1",
      "zone": 9,
      "floor": 83,
      "name": "Kubah Batu Sunyi",
      "insightReq": 38,
      "miniBossName": "Titan Penjaga Gerbang",
      "archetypeId": "arch_brute",
      "ledgerCost": 1350
    },
    "md_z9_2": {
      "id": "md_z9_2",
      "zone": 9,
      "floor": 88,
      "name": "Puncak Sarang Naga",
      "insightReq": 40,
      "miniBossName": "Wyvern Badai Sunyi",
      "archetypeId": "arch_colossus",
      "ledgerCost": 1350
    },
    "md_z10_1": {
      "id": "md_z10_1",
      "zone": 10,
      "floor": 94,
      "name": "Ruang Kalibrasi Awal",
      "insightReq": 42,
      "miniBossName": "Unit Prototipe Zero",
      "archetypeId": "arch_mech",
      "ledgerCost": 1500
    },
    "md_z10_2": {
      "id": "md_z10_2",
      "zone": 10,
      "floor": 98,
      "name": "Galeri Memori Aeterna",
      "insightReq": 45,
      "miniBossName": "Gema Para Perintis",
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
        "label": "BLEED +20%",
        "mod": {
          "bleedChancePct": 20
        }
      },
      {
        "id": "ue_wpn_break1",
        "label": "BREAK +1 (Serangan ke-1)",
        "mod": {
          "firstHitBreak": 1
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
        "label": "Regen +5% HP tiap 2t",
        "mod": {
          "regenPct2t": 5
        }
      },
      {
        "id": "ue_arm_immune1",
        "label": "Tahan BLEED/POISON ke-1",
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
      "name": "Pedang Latihan Besi",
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
      "name": "Rompi Penjelajah Dasar",
      "slot": "armor",
      "subtype": "armor",
      "zone": 1,
      "grade": "COMMON",
      "reinforce": 0,
      "uniqueEffect": null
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
      "name": "Potion",
      "pouchGroup": "potion",
      "minZone": 1,
      "pricePerZone": 35,
      "baseCd": 3,
      "healPct": 30,
      "desc": "Memulihkan 30% Max HP."
    },
    "high_potion": {
      "id": "high_potion",
      "name": "High Potion",
      "pouchGroup": "potion",
      "minZone": 2,
      "pricePerZone": 70,
      "baseCd": 3,
      "healPct": 50,
      "desc": "Memulihkan 50% Max HP (Zona 2+)."
    },
    "antidote": {
      "id": "antidote",
      "name": "Antidote",
      "pouchGroup": "med",
      "minZone": 1,
      "pricePerZone": 30,
      "baseCd": 2,
      "cures": [
        "POISON"
      ],
      "desc": "Menghapus status POISON."
    },
    "bandage": {
      "id": "bandage",
      "name": "Bandage",
      "pouchGroup": "med",
      "minZone": 1,
      "pricePerZone": 25,
      "baseCd": 2,
      "cures": [
        "BLEED",
        "WOUNDED"
      ],
      "healPct": 10,
      "desc": "Menghapus BLEED/WOUNDED & pulihkan 10% HP."
    },
    "smoke_bomb": {
      "id": "smoke_bomb",
      "name": "Smoke Bomb",
      "pouchGroup": "med",
      "minZone": 1,
      "pricePerZone": 40,
      "baseCd": 1,
      "guaranteedFlee": true,
      "desc": "Menjamin 100% kabur dari monster biasa."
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
        "items": [
          {
            "id": "potion",
            "qty": 2
          }
        ],
        "setFlag": "L5_BOSS_CLEARED"
      },
      "autoComplete": false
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
        "coins": 100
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
        "items": [
          {
            "id": "potion",
            "qty": 3
          }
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
      "title": "Pembersihan Padang Lonceng",
      "desc": "Kalahkan 5 monster di Zona 1 untuk menjaga jalur logistik Firstbell.",
      "target": 5,
      "objective": {
        "kind": "KILL",
        "zone": 1
      },
      "rewards": {
        "coins": 160,
        "exp": 180,
        "materials": {
          "mat_z1_u": 2
        }
      }
    },
    "brd_z1_herb": {
      "id": "brd_z1_herb",
      "type": "BOARD",
      "zone": 1,
      "title": "Pasokan Material Awal",
      "desc": "Kumpulkan 3 Material Umum Zona 1 (mat_z1_u) dari eksplorasi.",
      "target": 3,
      "objective": {
        "kind": "COLLECT",
        "materialId": "mat_z1_u"
      },
      "rewards": {
        "coins": 140,
        "exp": 140,
        "items": {
          "bandage": 2,
          "antidote": 2
        }
      }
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

    const maxHp = Math.round(base.hp * mult.hp * dynMult);
    const breakGauge = (bossDef && typeof bossDef.breakGauge === "number") ? bossDef.breakGauge
      : mult.breakGauge + (typeof mult.breakPerZone === "number" ? mult.breakPerZone * (zone - 1) : 0);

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
      slots: (bossDef && bossDef.slots) || mult.slots,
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

  DATA.helpers = {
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
