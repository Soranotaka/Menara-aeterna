# SIM-RZ18b: simulasi ulang RZ-18 dengan keputusan terbaru (aturan V2)

Build acuan: HEAD `756e066` (v3.8-38). Kode tempur dan data sama dengan v3.8-37 yang dipakai SIM-RZ18.

Simulasi ini hanya membaca kode game. `js/*`, `index.html`, `sw.js`, `data_master.js` dan BUILD tidak diubah. Semua aturan V2 dipasang sebagai penimpa di skrip simulasi:
- salinan `tempur.js` yang ditambal di memori dan disajikan server uji (berkas di disk tetap utuh),
- penimpaan data `AeternaData` di memori halaman.

Skrip baru `tests/sim_rz18b*.js` diturunkan dari `tests/sim_rz18*.js` (cabang `claude/sim-rz18`); skrip lama tidak diubah.

## Ringkasan

- **A1. Ya, Sora diberi bobot.**
  - Bos berarketipe `arch_beast` (Raja Serigala, Alpha Padang) dan `arch_armored` (Penjaga Batu Lonceng / Ksatria Penjaga) punya aiTag `AGGRO_HIGH`: Sora diincar 65% + bagian undian. Dengan 4 anggota hidup itu menjadi 73,75%; terukur 71–75%.
  - Kepala Penjarah (`HP_LOW`) memilih Sora setiap kali HP semua anggota sama, karena pengurutannya stabil dan Sora selalu urutan pertama.
  - RANDOM sudah rata per ketukan.
- **A2.** Pengali HP N sudah ada di kode dengan angka yang sama (1 / 1,55 / 2,05 / 2,50), berlaku untuk semua tingkat termasuk mob. Simulasi memakai pengali dari kode.
- **A3.** Slot tidak bergantung jumlah anggota. Raja Serigala dan Alpha Padang selalu 3 slot (juga saat SOLO), mini bos selalu 2.
- **Angka terpilih:**
  - Damage Sora ×1,00.
  - Break dasar mini bos 4, Extra Boss 3, Bos Labirin 6.
  - HP tambahan mini bos ×1,30, Extra Boss ×1,00, Bos Labirin ×1,20.
  - Zirah z mini bos 0,20, Extra Boss 0, Bos Labirin 0,30.
  - Dengan skala regu, Break per ukuran 1/2/3/4 anggota: mini bos 4/6/8/10, Extra Boss 3/5/6/8, Bos Labirin 6/9/12/15.
- **Yang tercapai:**
  - Bos Labirin regu: 17–18 aksi bos per laga.
  - Mini bos regu L5: 8 aksi; Ksatria Penjaga L10 regu: 10–11.
  - Broken pertama di 35–60% laga untuk hampir semua regu L5 dan Bos Labirin regu.
  - Porsi SINGLE Sora dengan 4 anggota hidup 24,8–26,5% (sekarang 71–75%).
  - Pengaman mob aman: median giliran Sora tidak naik di 16 kondisi.
  - Menang 100%, Sora tidak pernah tumbang.
- **Yang tidak tercapai, dan sebabnya struktural:**
  1. **3+ aksi bos beruntun pada regu 2 anggota: 41–89% laga.** Sebabnya 3 slot melawan 2 anggota. Diagnosa dengan 2 slot untuk regu 2 anggota menurunkan angka ini ke 0% di keenam kelompok. Tidak ada tuas yang memperbaikinya; laga yang lebih panjang justru menaikkannya.
  2. **Extra Boss tidak pernah mencapai 12–15 aksi.** Angka terpilih memberi 4–7. Di batas tuas (HP ×1,30, z 0,30, damage 0,90) regu mencapai 11–13, tetapi Broken pertama jatuh di 20–29% laga dan 3+ beruntun naik ke 11–91%.
  3. **SOLO selalu jauh lebih pendek dari REGU dalam hitungan aksi bos.** Contoh: Alpha Padang solo 9 aksi vs regu 17–18, dengan lama laga yang sama (±8 giliran Sora). Bos solo punya 2 slot, regu 3, dan Solo Tempo +15%. Satu set angka per tingkat tidak bisa menempatkan solo dan regu di rentang yang sama.
  4. Mini bos solo (Kepala Penjarah, Penjaga Lv5/Lv9, Ksatria Penjaga solo) 3–8 aksi, sasaran 8–11.
  5. Di Lv10 solo dan Lv9, Broken pertama terlalu awal (28–34%): dengan Break 4 dan dua skill BREAK yang kena kelemahan (−2), Sora membuat Broken dalam 2 aksi.
- **Tuas paling berpengaruh:** z untuk panjang laga (Bos Labirin +4,8 aksi dari 0 ke 0,30), lalu HP. Break dasar hampir hanya menggeser waktu Broken pertama. Damage Sora 0,90–1,00 nyaris tidak berpengaruh, dan uji ulang 100 laga memilih ×1,00.

## 0. Cara kerja

**Mesin.** Sama dengan SIM-RZ18:
- Game sungguhan dijalankan di Chromium tanpa layar (Playwright) dari server http lokal. Game baru dibuat lewat `#btn-new-standard`, profil dibangun lewat API `Sistem` asli, tempur lewat `Tempur.start` dan `Tempur._test`.
- Phase Gate aktif (boss_l10 50%).
- eboss_l5 lewat jalur naskah (tanpa Support Gauge), boss_l10 lewat jalur objek BOSS peta (dengan assist_squad).
- `crypto.getRandomValues` diganti xorshift berbenih tetap per laga; kebijakan pemain memakai xorshift terpisah. V0 dan V2 memakai benih yang sama.

**Penimpa aturan V2** (`tests/sim_rz18b.js` daftar `PATCHES`, tiap tambalan harus cocok tepat satu kali di `tempur.js`; data di `tests/sim_rz18b_halaman.js` `applyParams`):

| Butir | Cara dipasang |
|---|---|
| 1. Break hanya dari efek BREAK skill | Di `applyBreakDamage`, bila V2: Break hanya berkurang lewat efek BREAK skill (bukan assist, bukan bonus Perfect). Per target per aksi: −1, +1 bila `dmgType` skill termasuk kelemahan target, maksimal −2. Nilai 0 untuk: tangkis penuh, serangan dasar, serangan balik, assist, Exposed, bonus Perfect BREAK, pasif (Razor Timing, Vanguard III, Assault, GUARD_BREAK Gaya Perisai, Ikatan Balasan), dan `ue_wpn_break1`. Damage tidak diubah. |
| 2. Kebal sesudah Broken kedua | `onBroken` menghitung Broken; sesudah yang ke-2, Break musuh itu tidak berkurang lagi. |
| 3. Broken | Slot bangkit hilang (kode asli) dan +40% damage (kode asli). Dorongan diganti: hanya **satu** token musuh itu (av terkecil = terdekat) mundur 15% dari satu giliran penuh; token lain tidak bergeser. |
| 4. Solo Tempo | Kode asli sudah memberi +15% SPD hanya bila party tempur = Sora saja (`tempur.js:929`, `:938`). Tidak diubah, dibuktikan uji. |
| 5. Tidak menumpuk | `AV_SHIFT` dari companion ke satu musuh hanya berlaku sekali di antara dua giliran musuh itu. Debuff SPD dari skill yang sama sudah tidak menumpuk di kode (tag `std_n`). Di Zona 1 tidak ada skill penurun SPD. |
| 6. Skala regu | Break = Break dasar × pengali (1 / 1,55 / 2,05 / 2,50 dari `DYNAMIC_SCALING`), dibulatkan ke terdekat. Slot 2 saat SOLO, 3 saat REGU (kait sesudah `resolveBreakAndSlots`). HP memakai pengali kode (A2) × HP tambahan. Berlaku untuk MINI_BOSS, EXTRA_BOSS, LABYRINTH_BOSS (duelist tidak ada datanya). |
| 7. Kelemahan | `MONSTER_SPECIES.mon_z1_sentinel.weak = ["BLUNT"]` (GUARD_BREAK dihapus); `SKILLS.sora_thrust.effects` + `{tag:"BREAK", val:1}`. |
| 8. Target | `chooseEnemyTarget` V2: undian rata di antara anggota hidup (Taunt tetap menang, tetapi tidak pernah dipakai kebijakan). Anggota yang sudah 2 kali beruntun jadi sasaran SINGLE dikeluarkan dari undian selama ada anggota lain hidup; hitungan beruntun diperbarui di `launchEnemyAttack` hanya untuk jurus SINGLE. RANDOM tidak diubah (rata per ketukan, tanpa pengaman). |
| 9. Tuas | Damage Sora: pengali di `computeDamage` sebelum varians. HP: `ENEMY_CLASS_MULTS[tier].hp` × tuas. Zirah z: damage ke bos × (1 − z) selama tidak Broken (kait di `dealDamageToUnit`). Break dasar per tingkat (butir 6). |

**Uji kait** (`node tests/sim_rz18b_uji.js`): semua lulus.
- **V0 netral = `tempur.js` asli.** Penimpa dimatikan, lalu dibandingkan dengan tempur.js tanpa tambalan di 10 kondisi × 8 laga: urutan giliran, menang, giliran Sora, aksi bos, HP akhir Sora dan musuh identik. Kondisinya: solo, regu 2/3/4, Extra Boss, Bos Labirin, mini bos, elite.
- **Aturan V2:**
  - Tusukan Presisi Perfect ke Kepala Penjarah (lemah PIERCE) = 2; V0 = 0.
  - Pengendali Jarak ke Penjaga = 2; Tebasan Pembelah Perfect ke Penjaga = 1.
  - Serangan dasar, assist, dan tangkis penuh + Razor Timing 3 = 0.
  - Broken: dorongan token [15, 0, 0]%.
  - Kebal sesudah Broken ke-2.
  - Break per ukuran regu: 4/6/8/10, 5/8/10/13, 6/9/12/15.
  - Slot 2/3/3/3. HP = skala regu kode × tuas.
  - Mundur giliran companion: 15% lalu 0%.
  - Solo Tempo 148 vs 129 SPD.
  - Undian SINGLE rata: ±2000 per anggota dari 8000, masing-masing dalam ±2% dari 25% (undian ini tidak berbenih, angkanya berubah tiap jalan).
  - Anggota yang 2× beruntun tidak terpilih (0/500).
  - Data dipulihkan sesudah V2 dimatikan.

**Main wajar.**
- Tiap ketukan tangkis sukses 85%. QTE skill 50% Perfect, sisanya Good. Serangan dasar tidak punya QTE di kode.
- Kebijakan skill: selama musuh bisa di-Break (hidup, tidak Broken, tidak kebal), pakai skill BREAK yang jenis damage-nya kelemahan target. Kalau tidak ada, pakai skill BREAK dengan damage perkiraan terbesar, bila FP dan cooldown cukup. Sesudah itu skill damage terbaik, lalu serangan dasar.
- Companion memakai kebijakan yang sama. Assist dipakai bila gauge ≥ 100.

**Profil Sora** (dibangun lewat API Sistem; sisa poin stat 0, sisa SP 0):

| Profil | Sora | Set skill (level) |
|---|---|---|
| P-L5a | Lv8 MIGHT 16 / AGI 15, HP 309 ATK 135 DEF 69 SPD 129, set Uncommon Tempaan Z1 | Tebasan Pembelah 2, Tusukan Presisi 2, Pengendali Jarak 1, Counter Mastery 1, Razor Timing 3 |
| P-L5b | Lv8 MIGHT 26 / AGI 5, HP 309 ATK 151 DEF 69 SPD 107, set sama | sama dengan P-L5a |
| P-L10a | Lv11 MIGHT 20 / AGI 20, HP 364 ATK 168 DEF 80 SPD 142, set Rare Perintis Z1 | Tebasan Pembelah 5, Tusukan Presisi 2, Pengendali Jarak 1, Counter Mastery 1, Razor Timing 3 |

Catatan set skill: Sora mulai dengan Tusukan Presisi Lv1 (`startSkills`), jadi 8 SP di Lv8 menjadi Tebasan +2, Tusukan +1, Pengendali Jarak +1, Counter Mastery +1, Razor Timing +3. Dibanding SIM-RZ18, Tebasan Pembelah Lv8 turun dari 3 ke 2 untuk memberi tempat bagi Pengendali Jarak (wajib). Di Lv11 Tusukan Presisi tetap 2 dan Tebasan tetap 5; satu SP yang dulu untuk Tusukan ke-3 kini untuk Pengendali Jarak.

**Companion** (siap penuh, sama dengan SIM-RZ18):
- Level dari Reserve EXP 75%: Lv7 untuk L5, Lv9 untuk L10.
- Pembagian stat per peran: Toma MIGHT 2/3 + AGI 1/3, Nata END/MIGHT, Shiori AGI 2/3 + INS 1/3, Kensei MIGHT/END.
- Gear: Uncommon Tempaan Z1 untuk L5, Rare Perintis Z1 untuk L10.

| Companion | L5 (Lv7) HP / ATK / DEF / SPD | L10 (Lv9) HP / ATK / DEF / SPD | Skill L10 |
|---|---|---|---|
| Toma | 309 / 157 / 57 / 119 | 366 / 197 / 63 / 126 | kesa 5, muscle 3, iai 1, sweep 1 |
| Nata | 381 / 111 / 105 / 104 | 443 / 130 / 129 / 106 | bash 5, sturdy 3, twin 2 |
| Shiori | 247 / 97 / 52 / 141 | 284 / 113 / 58 / 152 | feint 5, keen 3, flurry 1, lunge 1 |
| Kensei | 465 / 109 / 113 / 102 | 538 / 129 / 132 / 104 | slam 5, plate 3, slash 2 |

**Lawan dan ukuran regu.**
- Penjaga Batu Lonceng pintu D5 (`mon_z1_sentinel` MINI_BOSS Lv5) dan eboss_l5: P-L5a dan P-L5b.
- Ksatria Penjaga L10 (`mon_z1_sentinel` MINI_BOSS Lv10, proksi; tidak ada data penjaga gerbang) dan boss_l10: P-L10a.
- Tiap lawan diuji dengan 1, 2, 3, 4 anggota, semua kombinasi companion: 2 anggota = 4 kombinasi, 3 anggota = 6 kombinasi. Untuk 4 anggota (Sora + 3 dari 4 companion) juga 4 kombinasi, karena party maksimal 4.
- "Gabungan" = semua laga semua kombinasi digabung, lalu diambil median. "Terkuat" = kombinasi dengan median aksi bos terkecil (laga terpendek), "terlemah" = terbesar.
- Lawan SOLO: Kepala Penjarah Lv5 (`md_z1_1`) dan Lv9 (floor_7; lihat janggal no. 7), Penjaga Batu Lonceng mini bos Lv9 (`md_z1_2`), dengan P-L5a dan P-L5b.
- Pengaman mob: 4 spesies Z1 × MOB/ELITE, Lv5 dengan P-L5a dan Lv10 dengan P-L10a.

**Jumlah laga.** 100 laga per kondisi (per kombinasi) untuk semua tabel. 30 laga per kondisi saat mencari angka; uji ulang damage Sora 100 laga.

**Definisi kolom.**
- *Aksi bos per laga*: giliran bos yang dipakai bertindak, termasuk giliran "mengisi Telegraph". Slot yang hilang karena Broken tidak dihitung.
- *Broken pertama, % laga*: waktu CTB (jumlah AV yang berlalu) saat Broken pertama dibagi waktu CTB seluruh laga. Ukuran ini berlaku sama untuk solo dan regu. `[n=…]` = jumlah laga yang punya Broken, bila tidak semua.
- *3+ aksi bos beruntun*: % laga yang punya ≥ 3 aksi bos berturut-turut tanpa giliran anggota party di antaranya. Slot yang hilang diabaikan.
- *Sasaran aksi·Broken·beruntun*: ✓/✗ untuk aksi bos di rentang tingkat, Broken pertama 35–60%, dan 3+ beruntun ≤ 5%.

## 1. Bagian A: cek kode (hanya membaca)

Kode yang dibaca: `js/tempur.js`, `js/data_master.js`, `js/roaming.js` di HEAD cabang ini (`756e066`, build v3.8-38; berkas tempur dan data sama dengan v3.8-37 yang dipakai SIM-RZ18).

### A1. Pemilihan target SINGLE dan RANDOM

- **SINGLE**: `chooseEnemyTarget(enemy)` di `js/tempur.js:2777-2793`, dipanggil sekali di awal tiap giliran musuh (`runEnemyTurn`, `js/tempur.js:2837`), *sebelum* jurus dipilih. Urutannya:
  1. Taunt menang (`tempur.js:2782-2784`).
  2. aiTag `HP_LOW`: anggota dengan persen HP terendah (`tempur.js:2786-2788`).
  3. aiTag `AGGRO_HIGH`: Sora dengan peluang 65% (`tempur.js:2789-2792`); sisanya undian rata termasuk Sora.
  4. Selain itu undian rata di antara anggota hidup (`tempur.js:2793`).
- **RANDOM**: `chooseRandomTarget()` di `js/tempur.js:2796-2802`, dipanggil di `startBeat` untuk tiap ketukan (`tempur.js:3005-3007`): Taunt dulu, lalu undian rata. Tidak ada bobot Sora dan tidak ada pengaman beruntun. AOE mengenai semua anggota (`tempur.js:3003-3004`).
- **Ya, Sora diberi bobot.** aiTag diambil dari arketipe (`tempur.js:1122`), bukan dari spesies atau bos:
  - `arch_beast` (eboss_l5, boss_l10): `["AGGRO_HIGH", "BLEED"]` (`data_master.js:4986-4996`).
  - `arch_armored` (Penjaga Batu Lonceng / Ksatria Penjaga): `["AGGRO_HIGH", "DEF_PLUS_25"]` (`data_master.js:5107-5119`).
  - Dengan 4 anggota hidup Sora jadi sasaran SINGLE 0,65 + 0,35 × ¼ = 73,75%. Simulasi mengukur 71–75% (bagian 5).
- **Sebab lain untuk `HP_LOW`** (`arch_skirmisher`: Kepala Penjarah, `data_master.js:5027-5037`). Pengurutan `sort` itu stabil, jadi bila semua anggota sama-sama penuh, anggota pertama party (selalu Sora, `tempur.js:5272-5288`) yang terpilih. Tangkis sukses tidak mengurangi HP, jadi Sora bisa tetap jadi sasaran terus. Begitu Sora terkena damage, ia menjadi yang terendah dan kembali diincar. Kepala Penjarah hanya dilawan solo di kartu ini, jadi efeknya belum terlihat di tabel.
- Pemilihan target juga dilakukan sebelum jurus dipilih (`tempur.js:2837` lalu `pickEnemyMove`). Untuk jurus RANDOM/AOE dan giliran "mengisi Telegraph", target hasil `chooseEnemyTarget` dibuang. Saat Telegraph dilepas, target diundi ulang di giliran itu (`tempur.js:2851-2855`).

### A2. Pengali HP menurut jumlah anggota (pengali N)

**Sudah ada di kode, dengan angka yang sama dengan kartu.**
- `DYNAMIC_SCALING` = `{1: 1.0, 2: 1.55, 3: 2.05, 4: 2.5}` di `js/data_master.js:96-101`. Cadangan yang sama ada di `js/tempur.js:42`.
- Dipakai di `buildEnemyUnit`: `scaleN = getDynamicScale(partySize)` lalu `maxHp = round(baseHp × mult.hp × statMod.hp × scaleN)` (`js/tempur.js:1113-1114`; `getDynamicScale` di `tempur.js:508-511`).
- `partySize` = `B.allies.length` (`tempur.js:5334`), yaitu party aktif sesudah companion ber-HP 0 dibuang (`tempur.js:5277-5282`).
- Pengali berlaku untuk **semua tingkat**, termasuk MOB dan ELITE, dan hanya untuk HP (ATK/DEF/SPD tidak).
- Simulasi memakai pengali dari kode dan menambahkan tuas "HP tambahan" di atasnya.

### A3. Slot giliran bos menurut jumlah anggota

**Tidak.** Slot (dan Break) ditentukan `resolveBreakAndSlots(spec, def, tier, zone)` (`js/tempur.js:453-480`), yang tidak menerima ukuran party. Urutan sumbernya:
1. isian encounter,
2. data bos/duelist: eboss_l5 `slots: 3` (`data_master.js:5733`), boss_l10 `slots: 3` (`data_master.js:5480`),
3. tabel tingkat `ENEMY_CLASS_MULTS[tier].slots`: MINI_BOSS / EXTRA_BOSS / LABYRINTH_BOSS = 2 (`data_master.js:4919-4954`).

Token dibuat di `initCTB` sebanyak `u.slots` (`tempur.js:2360-2364`). Jadi saat ini Raja Serigala dan Alpha Padang punya 3 slot bahkan saat SOLO, dan mini bos selalu 2. Break juga tetap: mini bos 6, Extra Boss 8, Bos Labirin 10.

## 2. Angka terpilih (Bagian D)

| Tuas | Mini bos (juga Ksatria Penjaga) | Extra Boss | Bos Labirin |
|---|---|---|---|
| Pengali damage Sora (sama untuk semua lawan) | **×1,00** | ×1,00 | ×1,00 |
| Break dasar (SOLO) | **4** | **3** | **6** |
| → Break 1 / 2 / 3 / 4 anggota (× 1 / 1,55 / 2,05 / 2,50) | 4 / 6 / 8 / 10 | 3 / 5 / 6 / 8 | 6 / 9 / 12 / 15 |
| Pengali HP tambahan (di atas skala regu kode) | **×1,30** | **×1,00** | **×1,20** |
| Zirah z (selama belum Broken) | **0,20** | **0** | **0,30** |
| Slot SOLO / REGU | 2 / 3 | 2 / 3 | 2 / 3 |

**Cara mencari.** Urutannya sesuai kartu: damage Sora → Break dasar → HP → z. Tiap tahap memindai ulang Break dasar 3–6.
- Nilai satu set angka per tingkat = jumlah sasaran tercapai di semua kelompok tingkat itu (lawan × profil × ukuran regu; mini bos 18 kelompok, Extra Boss 8, Bos Labirin 4). Tiap kelompok punya 3 sasaran: aksi bos, Broken pertama 35–60%, 3+ beruntun ≤ 5%.
- Pemecah seri = jarak ke sasaran.
- Satu set angka per tingkat dipakai untuk semua ukuran regu; skala regu (Break, HP, slot) yang menyesuaikan.
- Pengaman mob diperiksa per pengali damage: 1,00 / 0,95 / 0,90 semuanya lolos (kenaikan median terbesar 0 / 1 / 1).
- Tahap 1 memilih damage ×1,00 dengan selisih tipis (42 vs 41 sasaran, 30 laga), jadi diuji ulang dengan 100 laga memakai angka tingkat akhir. Hasilnya ×1,00 tercapai 51 sasaran, ×0,90 tercapai 47. ×1,00 dipertahankan.

**Pengaruh tiap tuas** (rata-rata median antar-kelompok, dari jejak pencarian, 30 laga):

| Tingkat | Damage Sora 1,00 → 0,90 | Break dasar 3 → 6 | HP tambahan 1,00 → 1,30 | z 0 → 0,30 |
|---|---|---|---|---|
| Mini bos | aksi bos +0,2 | aksi +0,7; Broken pertama 44% → 72% | aksi +1,2 (4,5 → 5,7) | aksi +2,3 (5,7 → 8,0); Broken pertama 49% → 38%; 3+ beruntun 7,7% → 10,7% |
| Extra Boss | aksi +0,1 | aksi +0,4; Broken pertama 45% → 73% | aksi +1,4 (5,8 → 7,1); Broken pertama 45% → 36%; 3+ beruntun 16% → 23% | aksi +2,1 (5,8 → 7,8); Broken pertama 45% → 35%; 3+ beruntun 16% → 24% |
| Bos Labirin | aksi +0,5 | aksi +0,5; Broken pertama 30% → 56% | aksi +2,3 (9,0 → 11,3) | aksi +4,8 (10,8 → 15,5, HP ×1,2); 3+ beruntun 29% → 40% |

Kesimpulan:
- **z paling berpengaruh pada panjang laga**, disusul HP. Keduanya memajukan Broken pertama dan menaikkan 3+ beruntun.
- **Break dasar** hampir hanya mengatur kapan Broken pertama jatuh.
- **Damage Sora** dalam batas 0,90–1,00 nyaris tidak berpengaruh: di regu, companion dan tangkis/serangan balik memberi 55–75% damage.

## 3. Hasil per lawan × ukuran regu × profil

**V2 angka terpilih, 100 laga per kondisi**

| Lawan | Profil | Anggota | Baris | Menang % | Aksi bos / laga, median (p10–p90) | Giliran Sora (median) | Broken 0 / 1 / 2 (% laga) | Broken pertama, % laga (p10–p90) | % laga 3+ aksi bos beruntun | Sasaran aksi·Broken·beruntun |
|---|---|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 1 | solo | 100 | 5 (4–6) | 5 | 0 / 92 / 8 | 45,7 (38,6–55,8) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | gabungan 4 kombinasi | 100 | 8 (6–10) | 4 | 0 / 92,8 / 7,2 | 53,4 (41,4–66) | 43 | ✓✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | terkuat: nata | 100 | 7 (5–8) | 4 | 0 / 82 / 18 | 42,9 (34–52,9) | 12 | ✗✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | terlemah: kensei | 100 | 9 (8–11) | 5 | 0 / 89 / 11 | 45,8 (38,7–56,5) | 46 | ✓✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | gabungan 6 kombinasi | 100 | 8 (6–10) | 4 | 0 / 85,5 / 14,5 | 48,8 (37,9–64,3) | 13,5 | ✓✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | terkuat: toma+nata | 100 | 7 (5–8,1) | 4 | 0 / 84 / 16 | 43,1 (38,4–49,7) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | terlemah: shiori+kensei | 100 | 9 (8–12) | 5 | 0 / 99 / 1 | 52,1 (43,6–56,8) | 1 | ✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | gabungan 4 kombinasi | 100 | 8 (6–9) | 4 | 0 / 82,3 / 17,8 | 46,3 (38,3–63,5) | 0,3 | ✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | terkuat: toma+nata+shiori | 100 | 7 (5–8) | 4 | 0 / 92 / 8 | 47,5 (41–59,6) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | terlemah: nata+shiori+kensei | 100 | 8 (6–9) | 4 | 0 / 60 / 40 | 41,5 (33,7–47,7) | 1 | ✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 1 | solo | 100 | 6 (4–7) | 4 | 0 / 97 / 3 | 55,6 (45,5–55,9) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | gabungan 4 kombinasi | 100 | 8 (6–11) | 4 | 1,3 / 91,8 / 7 | 55,7 (34,7–71,6) [n=395] | 41 | ✓✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | terkuat: toma | 100 | 8 (6–9,1) | 3 | 0 / 100 / 0 | 64,3 (55,6–71,6) | 2 | ✓✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | terlemah: kensei | 100 | 10 (8–12) | 4 | 0 / 98 / 2 | 55,7 (52–68,3) | 100 | ✓✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | gabungan 6 kombinasi | 100 | 8 (6–11) | 4 | 0 / 84,8 / 15,2 | 49,7 (34,4–68,6) | 12 | ✓✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | terkuat: toma+nata | 100 | 7 (5–8) | 3,5 | 0 / 85 / 15 | 43,7 (34,8–49,8) | 1 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | terlemah: shiori+kensei | 100 | 10 (8–12) | 4 | 0 / 100 / 0 | 58,8 (51,9–68,6) | 3 | ✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | gabungan 4 kombinasi | 100 | 8 (6–10) | 4 | 0 / 81,3 / 18,8 | 44,1 (34,4–61,5) | 2,5 | ✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | terkuat: toma+nata+shiori | 100 | 7 (5–8) | 3 | 0 / 94 / 6 | 44,7 (38,5–60,1) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | terlemah: toma+shiori+kensei | 100 | 8 (7–11) | 4 | 0 / 98 / 2 | 61 (49,9–69,4) | 0 | ✓✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 1 | solo | 100 | 4 (3–4) | 4 | 0 / 74 / 26 | 33,5 (27,4–43,1) | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | gabungan 4 kombinasi | 100 | 7 (5–8,1) | 3 | 0 / 83 / 17 | 42,9 (33,7–56,3) | 51,2 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | terkuat: toma | 100 | 5 (3–5) | 3 | 0 / 100 / 0 | 56 (43,1–60,5) | 91 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | terlemah: kensei | 100 | 7 (6–10) | 4 | 0 / 95 / 5 | 34,3 (33,8–43,3) | 13 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | gabungan 6 kombinasi | 100 | 6 (5–8) | 3 | 0 / 80 / 20 | 43 (33,8–55,7) | 16,7 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | terkuat: toma+shiori | 100 | 5 (5–6) | 3 | 0 / 98 / 2 | 55,3 (48,1–60,3) | 95 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | terlemah: nata+kensei | 100 | 8 (7–9) | 4 | 0 / 49 / 51 | 34,2 (27,3–35,1) | 5 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | gabungan 4 kombinasi | 100 | 6 (5–8) | 3 | 0 / 96,5 / 3,5 | 47,8 (40,1–49,3) | 0 | ✗✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | terkuat: toma+nata+shiori | 100 | 5 (4,9–6) | 3 | 0 / 100 / 0 | 48,8 (43,2–55,6) | 0 | ✗✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | terlemah: nata+shiori+kensei | 100 | 8 (6–9) | 4 | 0 / 96 / 4 | 45,1 (42–47,8) | 0 | ✗✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 1 | solo | 100 | 4 (3–5) | 3 | 0 / 98 / 2 | 43 (33,5–43,4) | 0 | ✗✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | gabungan 4 kombinasi | 100 | 6 (4–8) | 3 | 0 / 98,8 / 1,3 | 54,7 (42,9–60,3) | 42 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | terkuat: toma | 100 | 5 (3–5) | 2 | 0 / 100 / 0 | 60,2 (53,8–60,5) | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | terlemah: nata | 100 | 7 (5–9) | 3 | 0 / 95 / 5 | 43,1 (41,7–58,9) | 67 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | gabungan 6 kombinasi | 100 | 6 (5–9) | 3 | 0 / 97,3 / 2,7 | 51,9 (41,8–58,4) | 16,2 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | terkuat: toma+shiori | 100 | 5 (4–6) | 2 | 0 / 100 / 0 | 54,2 (52,2–60,4) | 0 | ✗✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | terlemah: nata+kensei | 100 | 8 (6–9) | 4 | 0 / 88 / 12 | 42,5 (33,7–43,3) | 75 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | gabungan 4 kombinasi | 100 | 6 (5–8) | 3 | 0 / 99,5 / 0,5 | 52,2 (43–54,7) | 2,5 | ✗✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | terkuat: toma+nata+shiori | 100 | 5 (5–6) | 3 | 0 / 100 / 0 | 53,4 (43,3–54,9) | 0 | ✗✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | terlemah: nata+shiori+kensei | 100 | 8 (6–9) | 3 | 0 / 100 / 0 | 44,6 (43–59,1) | 9 | ✗✓✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 1 | solo | 100 | 6 (5–8) | 7 | 0 / 6 / 94 | 33,4 (26,6–33,7) | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | gabungan 4 kombinasi | 100 | 11 (9–15) | 6 | 0 / 36 / 64 | 33,6 (27,4–45,7) | 41,5 | ✓✗✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | terkuat: nata | 100 | 9,5 (8–12) | 6,5 | 0 / 1 / 99 | 29,2 (26,9–33,6) | 58 | ✓✗✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | terlemah: kensei | 100 | 14 (12–17) | 8 | 0 / 1 / 99 | 29,6 (26,6–33,6) | 57 | ✗✗✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | gabungan 6 kombinasi | 100 | 11 (8–14) | 6 | 0 / 34,3 / 65,7 | 33,6 (27–43,1) | 10,2 | ✓✗✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | terkuat: toma+nata | 100 | 9 (7–11) | 6 | 0 / 7 / 93 | 32,8 (27,7–36,7) | 1 | ✓✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | terlemah: shiori+kensei | 100 | 13 (10–16) | 7 | 0 / 60 / 40 | 33,8 (28,8–42,1) | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | gabungan 4 kombinasi | 100 | 10 (7,9–13) | 6 | 0 / 39,8 / 60,3 | 33,6 (27,3–45) | 2,3 | ✓✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | terkuat: toma+nata+shiori | 100 | 8 (6–10) | 5 | 0 / 42 / 58 | 37,1 (31,3–44,9) | 0 | ✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | terlemah: toma+shiori+kensei | 100 | 11 (9–13,1) | 6 | 0 / 85 / 15 | 41,4 (33,5–49,7) | 0 | ✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 1 | solo | 100 | 9 (9–11) | 8,5 | 0 / 0 / 100 | 28,1 (23,9–33,6) | 0 | ✗✗✓ |
| boss_l10 Alpha Padang | P-L10a | 2 | gabungan 4 kombinasi | 100 | 17 (12–20) | 8 | 0 / 21,8 / 78,3 | 39,4 (34,1–50,9) | 89 | ✓✓✗ |
| boss_l10 Alpha Padang | P-L10a | 2 | terkuat: toma | 100 | 13 (12–15) | 7 | 0 / 0 / 100 | 34,5 (33,4–39) | 95 | ✗✗✗ |
| boss_l10 Alpha Padang | P-L10a | 2 | terlemah: kensei | 100 | 19 (17–21) | 9 | 0 / 5 / 95 | 39,4 (34,3–41,3) | 100 | ✓✓✗ |
| boss_l10 Alpha Padang | P-L10a | 3 | gabungan 6 kombinasi | 100 | 17 (14–22) | 8 | 0 / 23,8 / 76,2 | 36,8 (29,7–48,7) | 46,5 | ✓✓✗ |
| boss_l10 Alpha Padang | P-L10a | 3 | terkuat: toma+shiori | 100 | 14 (12–16) | 7 | 0 / 20 / 80 | 37 (32,4–45,6) | 90 | ✗✓✗ |
| boss_l10 Alpha Padang | P-L10a | 3 | terlemah: nata+kensei | 100 | 22 (20–25) | 11 | 0 / 0 / 100 | 31 (28,2–35) | 92 | ✗✗✗ |
| boss_l10 Alpha Padang | P-L10a | 4 | gabungan 4 kombinasi | 100 | 18 (14–21) | 8 | 0 / 25,5 / 74,5 | 36,5 (29,6–47,5) | 19,8 | ✓✓✗ |
| boss_l10 Alpha Padang | P-L10a | 4 | terkuat: toma+nata+shiori | 100 | 16 (13–18) | 8 | 0 / 6 / 94 | 33,6 (31,8–41,1) | 1 | ✓✗✓ |
| boss_l10 Alpha Padang | P-L10a | 4 | terlemah: nata+shiori+kensei | 100 | 19 (16–23) | 9 | 0 / 64 / 36 | 46,4 (38,8–54,7) | 6 | ✓✓✗ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | solo | 100 | 4 (2–4) | 3 | 0 / 91 / 9 | 43 (33,4–43,5) | 0 | ✗✓✓ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | solo | 100 | 3 (3–5) | 3 | 0 / 98 / 2 | 43,1 (33,7–43,4) | 0 | ✗✓✓ |
| Kepala Penjarah Lv9 (floor_7) | P-L5a | 1 | solo | 100 | 4 (4–6) | 5 | 0 / 30 / 70 | 27,8 (23,6–33,8) | 0 | ✗✗✓ |
| Kepala Penjarah Lv9 (floor_7) | P-L5b | 1 | solo | 100 | 5 (5–6) | 4 | 0 / 60 / 40 | 33,6 (27,4–43,2) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | solo | 100 | 7 (6–9) | 7 | 0 / 25 / 75 | 33,6 (26,6–38,9) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | solo | 100 | 8 (6–10) | 6 | 0 / 46 / 54 | 38,6 (29,6–45,7) | 0 | ✓✓✓ |

**Aturan sekarang (V0) → V2 terpilih, gabungan semua kombinasi** (100 laga per kombinasi, profil dan benih sama). Tabel lengkap V0 per kombinasi ada di lampiran.

| Lawan | Profil | Anggota | Aksi bos: sekarang → V2 | Broken pertama %: sekarang → V2 | Broken 0/1/2(/3+): sekarang → V2 | % 3+ beruntun: sekarang → V2 | Giliran Sora: sekarang → V2 |
|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 1 | 3 → **5** | 33,9 → 45,7 | 0/90/10 → 0/92/8 | 0 → 0 | 4 → 5 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | 2 → **8** | 18,3 → 53,4 | 0/37/59/4 → 0/92,8/7,2 | 0 → 43 | 3 → 4 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | 2 → **8** | 18,2 → 48,8 | 0/10,8/84,7/4,5 → 0/85,5/14,5 | 0 → 13,5 | 3 → 4 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | 2 → **8** | 19,6 → 46,3 | 0/9,5/85,3/5,3 → 0/82,3/17,8 | 0 → 0,3 | 3 → 4 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 1 | 3 → **6** | 43 → 55,6 | 0/96/4 → 0/97/3 | 0 → 0 | 3 → 4 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | 3 → **8** | 20,1 → 55,7 | 0/44,3/53,8/2 → 1,3/91,8/7 | 0 → 41 | 3 → 4 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | 2 → **8** | 20 → 49,7 | 0/29,7/64,3/6 → 0/84,8/15,2 | 0 → 12 | 3 → 4 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | 2 → **8** | 20,3 → 44,1 | 0/32,5/59,3/8,3 → 0/81,3/18,8 | 0 → 2,5 | 3 → 4 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 1 | 4 → **4** | 43,1 → 33,5 | 0/100/0 → 0/74/26 | 19 → 0 | 3 → 4 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | 5 → **7** | 37,4 → 42,9 | 0/68,3/31,8 → 0/83/17 | 38,8 → 51,2 | 3 → 3 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | 4 → **6** | 25,7 → 43 | 0/29,5/63,8/6,7 → 0/80/20 | 6,7 → 16,7 | 3 → 3 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | 4 → **6** | 18,4 → 47,8 | 0/2,3/74,5/23,3 → 0/96,5/3,5 | 0 → 0 | 3 → 3 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 1 | 4 → **4** | 43,4 → 43 | 0/100/0 → 0/98/2 | 100 → 0 | 3 → 3 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | 5 → **6** | 42,6 → 54,7 | 0/85,3/14,8 → 0/98,8/1,3 | 24 → 42 | 3 → 3 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | 5 → **6** | 29,7 → 51,9 | 0/34/59,3/6,7 → 0/97,3/2,7 | 9,5 → 16,2 | 3 → 3 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | 4 → **6** | 19,5 → 52,2 | 0/3,3/66,8/30 → 0/99,5/0,5 | 1 → 2,5 | 3 → 3 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 1 | 4 → **6** | 32,1 → 33,4 | 0/62/38 → 0/6/94 | 0 → 0 | 5 → 7 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | 3 → **11** | 15 → 33,6 | 0/13,5/61/25,5 → 0/36/64 | 0 → 41,5 | 5 → 6 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | 2 → **11** | 15 → 33,6 | 0/2/73,3/24,7 → 0/34,3/65,7 | 0 → 10,2 | 4 → 6 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | 2 → **10** | 16,3 → 33,6 | 0/0,3/81,5/18,3 → 0/39,8/60,3 | 0 → 2,3 | 4 → 6 |
| boss_l10 Alpha Padang | P-L10a | 1 | 7 → **9** | 45 → 28,1 | 0/77/23 → 0/0/100 | 45 → 0 | 5 → 8,5 |
| boss_l10 Alpha Padang | P-L10a | 2 | 8 → **17** | 30,7 → 39,4 | 0/13,3/79,5/7,2 → 0/21,8/78,3 | 71 → 89 | 5 → 8 |
| boss_l10 Alpha Padang | P-L10a | 3 | 7 → **17** | 27,7 → 36,8 | 0/6,3/64,7/29 → 0/23,8/76,2 | 19,2 → 46,5 | 5 → 8 |
| boss_l10 Alpha Padang | P-L10a | 4 | 6 → **18** | 21,4 → 36,5 | 0/1,8/44,8/53,5 → 0/25,5/74,5 | 0,8 → 19,8 | 5 → 8 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | 2 → **4** | 47,2 → 43 | 0/92/8 → 0/91/9 | 0 → 0 | 3 → 3 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | 2 → **3** | 46,7 → 43,1 | 0/99/1 → 0/98/2 | 0 → 0 | 2 → 3 |
| Kepala Penjarah Lv9 (floor_7) | P-L5a | 1 | 4 → **4** | 29,8 → 27,8 | 0/47/50/3 → 0/30/70 | 0 → 0 | 5 → 5 |
| Kepala Penjarah Lv9 (floor_7) | P-L5b | 1 | 4 → **5** | 31,3 → 33,6 | 0/69/31 → 0/60/40 | 0 → 0 | 4 → 4 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | 4 → **7** | 23,5 → 33,6 | 0/15/68/17 → 0/25/75 | 0 → 0 | 6 → 7 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | 5 → **8** | 27,5 → 38,6 | 0/19/78/3 → 0/46/54 | 0 → 0 | 5 → 6 |

## 4. Bahaya (V2 terpilih)

**V2 terpilih**

| Lawan | Profil | Anggota | Damage diterima / laga, median (p90): Sora · Toma · Nata · Shiori · Kensei | % laga Sora tumbang | % laga ada companion KO | HP Sora sisa, median (p10) / maks |
|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 1 | 20 (56) · – · – · – · – | 0 | 0 | 289 (253) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | 20 (47) · 0 (46) · 0 (32) · 23 (46) · 15 (43) | 0 | 0 | 289 (262) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | 0 (36) · 0 (39) · 0 (29) · 0 (42) · 0 (35) | 0 | 0 | 309 (273) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | 0 (34) · 0 (37) · 0 (27) · 0 (29) · 0 (26) | 0 | 0 | 309 (275) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 1 | 24 (69) · – · – · – · – | 0 | 0 | 286 (240) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | 20 (57) · 22 (45) · 16 (42) · 23 (53) · 15 (45) | 0 | 0 | 289 (252) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | 0 (37) · 0 (39) · 0 (29) · 0 (41) · 0 (32) | 0 | 0 | 309 (272) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | 0 (36) · 0 (40) · 0 (26) · 0 (40) · 0 (26) | 0 | 0 | 309 (273) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 1 | 20 (70) · – · – · – · – | 0 | 0 | 289 (239) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | 0 (65) · 0 (76) · 19 (57) · 0 (57) · 20 (63) | 0 | 0 | 309 (244) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | 0 (46) · 0 (49) · 0 (45) · 0 (55) · 0 (45) | 0 | 0 | 309 (263) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | 0 (29) · 0 (47) · 0 (33) · 0 (47) · 0 (33) | 0 | 0 | 309 (280) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 1 | 10 (72) · – · – · – · – | 0 | 0 | 299 (237) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | 0 (65) · 0 (51) · 0 (42) · 0 (62) · 16 (50) | 0 | 0 | 309 (244) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | 0 (47) · 0 (50) · 0 (37) · 0 (58) · 0 (42) | 0 | 0 | 309 (262) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | 0 (46) · 0 (45) · 0 (34) · 0 (38) · 0 (33) | 0 | 0 | 309 (263) / 309 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 1 | 42 (112) · – · – · – · – | 0 | 0 | 323 (252) / 364 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | 38 (115) · 44 (117) · 29 (93) · 47 (113) · 58 (105) | 0 | 0 | 326 (249) / 364 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | 0 (80) · 0 (87) · 0 (63) · 0 (92) · 28 (76) | 0 | 0 | 364 (284) / 364 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | 0 (72) · 0 (71) · 0 (58) · 0 (71) · 0 (59) | 0 | 0 | 364 (292) / 364 |
| boss_l10 Alpha Padang | P-L10a | 1 | 90 (182) · – · – · – · – | 0 | 0 | 274 (182) / 364 |
| boss_l10 Alpha Padang | P-L10a | 2 | 73 (166) · 72 (157) · 62 (147) · 70 (162) · 72 (174) | 0 | 0 | 291 (198) / 364 |
| boss_l10 Alpha Padang | P-L10a | 3 | 44 (129) · 49 (135) · 48 (118) · 49 (130) · 44 (127) | 0 | 0,2 | 320 (235) / 364 |
| boss_l10 Alpha Padang | P-L10a | 4 | 33 (106) · 47 (129) · 35 (101) · 47 (112) · 33 (105) | 0 | 0 | 331 (258) / 364 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | 0 (48) · – · – · – · – | 0 | 0 | 309 (261) / 309 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | 0 (50) · – · – · – · – | 0 | 0 | 309 (259) / 309 |
| Kepala Penjarah Lv9 (floor_7) | P-L5a | 1 | 20 (70) · – · – · – · – | 0 | 0 | 289 (239) / 309 |
| Kepala Penjarah Lv9 (floor_7) | P-L5b | 1 | 36 (108) · – · – · – · – | 0 | 0 | 273 (201) / 309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | 40 (109) · – · – · – · – | 0 | 0 | 269 (200) / 309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | 57 (153) · – · – · – · – | 0 | 0 | 252 (156) / 309 |

Catatan:
- Tidak ada laga dengan Sora tumbang di V0, V2 terpilih, maupun saat semua tuas di batas. Companion KO hanya muncul di Alpha Padang 3 anggota: 0,2% laga (terpilih) dan 0,3% (tuas di batas).
- Median damage sering 0 karena tangkis 85% per ketukan menahan seluruh jurus.
- Di V2, damage pindah dari Sora ke companion karena target SINGLE kini rata. Contoh Ksatria Penjaga 2 anggota: companion 29–58 per laga, di V0 0. Untuk Alpha Padang 2 anggota, Sora menerima 73 di V2 vs 34 di V0, karena laganya 2× lebih panjang.
- Damage terbesar ada di Alpha Padang solo: median 90, p90 182 dari 364 HP. Sisa HP Sora p10 = 182.

## 5. Porsi target per anggota: aturan sekarang vs V2

| Lawan | Profil | Anggota | Aturan | Sora % SINGLE saat 4 hidup (n) | SINGLE: Sora · Toma · Nata · Shiori · Kensei (%) | RANDOM per ketukan: Sora · Toma · Nata · Shiori · Kensei (%) | Sasaran SINGLE sama beruntun, maks |
|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | sekarang | - | 80,5 · 2,8 · 3 · 5,4 · 8,3 | - | 4 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | V2 | - | 49,8 · 11,4 · 10,4 · 13,4 · 15 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | sekarang | - | 76,6 · 5,3 · 4,6 · 7,4 · 6 | - | 3 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | V2 | - | 33,7 · 16,1 · 15,2 · 16,4 · 18,6 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | sekarang | 72,3 (426) | 72,3 · 4,7 · 8 · 6,3 · 8,7 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | V2 | 24,8 (2275) | 24,8 · 18 · 18,8 · 18,9 · 19,5 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | sekarang | - | 83 · 3,9 · 3,4 · 5 · 4,7 | - | 5 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | V2 | - | 50,6 · 11 · 11,6 · 12,1 · 14,8 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | sekarang | - | 77,5 · 6,8 · 4 · 6 · 5,7 | - | 3 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | V2 | - | 34,2 · 16 · 15 · 17,2 · 17,6 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | sekarang | 75,4 (553) | 75,4 · 5,6 · 4,7 · 7,2 · 7,1 | - | 3 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | V2 | 25,5 (2416) | 25,5 · 19,5 · 18,1 · 17,7 · 19,1 | - | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | sekarang | - | 84,6 · 3,1 · 5,2 · 3,2 · 3,9 | 49,2 · 10,9 · 14 · 12,4 · 13,5 | 5 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | V2 | - | 50,8 · 9,7 · 13,4 · 11,6 · 14,6 | 50,4 · 8,7 · 13,9 · 11,8 · 15,2 | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | sekarang | - | 77,5 · 5,1 · 5,2 · 6,1 · 6,2 | 33,2 · 12 · 17 · 17,9 · 20 | 5 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | V2 | - | 31,5 · 15,2 · 17,9 · 15,9 · 19,5 | 32,7 · 13 · 17,6 · 17,2 · 19,6 | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | sekarang | 74,8 (714) | 74,8 · 5,6 · 4,8 · 6,4 · 8,4 | 25,9 · 17,4 · 18,6 · 17,4 · 20,8 | 5 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | V2 | 25 (1054) | 25 · 18,3 · 18,8 · 18 · 19,8 | 25 · 19 · 18,7 · 18,2 · 19,2 | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | sekarang | - | 83,1 · 3,4 · 4,2 · 3,6 · 5,7 | 48,6 · 8,4 · 14,9 · 13,3 · 14,9 | 6 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | V2 | - | 52,9 · 9,1 · 13,1 · 11 · 13,9 | 50,4 · 8,3 · 14,6 · 12,1 · 14,5 | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | sekarang | - | 77,4 · 4,6 · 5,6 · 6,4 · 5,9 | 32,4 · 13,5 · 17,1 · 19 · 18 | 5 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | V2 | - | 34,7 · 15 · 17,4 · 15 · 17,9 | 34 · 14,3 · 16,9 · 17,3 · 17,6 | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | sekarang | 72 (724) | 72 · 5 · 8,4 · 6,9 · 7,7 | 26,7 · 17 · 18,6 · 16,2 · 21,5 | 4 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | V2 | 26,5 (1056) | 26,5 · 16,9 · 18,2 · 18,8 · 19,6 | 25,9 · 17,9 · 17,8 · 18,4 · 20 | 2 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | sekarang | - | 82 · 3,8 · 4,3 · 3,8 · 6,1 | - | 5 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | V2 | - | 49,9 · 11,1 · 10,8 · 12,3 · 15,9 | - | 2 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | sekarang | - | 75,8 · 6,4 · 5,3 · 5,6 · 6,9 | - | 3 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | V2 | - | 32,9 · 15,2 · 15,9 · 16,9 · 19,1 | - | 2 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | sekarang | 71,2 (455) | 71,2 · 6,4 · 7,3 · 7,7 · 7,5 | - | 3 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | V2 | 24,9 (3126) | 24,9 · 18,6 · 18 · 18,1 · 20,4 | - | 2 |
| boss_l10 Alpha Padang | P-L10a | 2 | sekarang | - | 82,9 · 3,1 · 4,9 · 3,8 · 5,3 | 50,8 · 8,8 · 14,4 · 11,4 · 14,6 | 8 |
| boss_l10 Alpha Padang | P-L10a | 2 | V2 | - | 50,9 · 11 · 12,6 · 11,3 · 14,3 | 49,6 · 10,6 · 12,4 · 12 · 15,4 | 2 |
| boss_l10 Alpha Padang | P-L10a | 3 | sekarang | - | 76,2 · 5 · 5,7 · 6,1 · 7 | 31,7 · 14,4 · 19 · 17,3 · 17,6 | 7 |
| boss_l10 Alpha Padang | P-L10a | 3 | V2 | - | 33,8 · 15,1 · 18,1 · 15,8 · 17,2 | 33,4 · 14,8 · 18,1 · 16,3 · 17,3 | 2 |
| boss_l10 Alpha Padang | P-L10a | 4 | sekarang | 74,1 (1177) | 74,1 · 5,8 · 6,1 · 7,4 · 6,6 | 25,5 · 19,1 · 18,6 · 15,8 · 21 | 6 |
| boss_l10 Alpha Padang | P-L10a | 4 | V2 | 25,5 (3454) | 25,5 · 18,5 · 19,3 · 18,3 · 18,4 | 24,9 · 18 · 19,6 · 18,8 · 18,7 | 2 |

- **Sasaran "Sora 20–30% SINGLE dengan 4 anggota hidup" tercapai di semua lawan: 24,8–26,5%** (n = 1054–3454 serangan SINGLE). Aturan sekarang memberi 71,2–75,4%.
- Pengaman beruntun bekerja: tidak ada anggota yang jadi sasaran SINGLE lebih dari 2 kali beruntun. Di V0 sampai 8 kali beruntun (Alpha Padang 2 anggota).
- RANDOM per ketukan memang sudah rata di kedua aturan (Sora 25–27% dengan 4 anggota).
- Pada 2 dan 3 anggota porsi Sora ±50% (49,8–52,9) dan 31,5–34,7%, sesuai undian rata (½ dan ⅓) plus pengaman beruntun.

## 6. Pengaman mob: aturan sekarang vs V2

| Lawan | Profil | Menang % sekarang / V2 | Giliran Sora median (p10–p90) sekarang | V2 | Selisih median | Broken 0/1/2 sekarang | V2 |
|---|---|---|---|---|---|---|---|
| wolf_mob5 | P-L5a | 100 / 100 | 1 (1–1) | 1 (1–1) | +0 | 97/3/0 | 97/3/0 |
| wolf_elite5 | P-L5a | 100 / 100 | 2 (1–2) | 2 (1–2) | +0 | 19/81/0 | 95/5/0 |
| wolf_mob10 | P-L10a | 100 / 100 | 1 (1–2) | 1 (1–2) | +0 | 63/34/3 | 63/33/4 |
| wolf_elite10 | P-L10a | 100 / 100 | 2 (2–3) | 2 (1–2) | +0 | 6/77/17 | 92/8/0 |
| raider_mob5 | P-L5a | 100 / 100 | 2 (1,9–2) | 1 (1–1) | -1 | 10/90/0 | 96/4/0 |
| raider_elite5 | P-L5a | 100 / 100 | 2 (2–2,1) | 2 (1–2) | +0 | 0/100/0 | 93/7/0 |
| raider_mob10 | P-L10a | 100 / 100 | 2 (1–2) | 1 (1–2) | -1 | 20/80/0 | 54/43/3 |
| raider_elite10 | P-L10a | 100 / 100 | 2 (2–3) | 2 (2–3) | +0 | 0/100/0 | 85/15/0 |
| slime_mob5 | P-L5a | 100 / 100 | 2 (1–2) | 2 (1–2) | +0 | 28/69/3 | 28/72/0 |
| slime_elite5 | P-L5a | 100 / 100 | 3 (2–4) | 2 (2–3) | -1 | 0/89/11 | 80/20/0 |
| slime_mob10 | P-L10a | 100 / 100 | 2 (1–2) | 2 (1–3) | +0 | 11/89/0 | 11/89/0 |
| slime_elite10 | P-L10a | 100 / 100 | 4 (3–4) | 3 (2–3) | -1 | 0/46/54 | 23/77/0 |
| sentinel_mob5 | P-L5a | 100 / 100 | 2 (1–2) | 2 (1–2) | +0 | 17/80/3 | 17/83/0 |
| sentinel_elite5 | P-L5a | 100 / 100 | 3 (2–3) | 2 (2–3) | -1 | 0/94/6 | 56/43/1 |
| sentinel_mob10 | P-L10a | 100 / 100 | 2 (2–2) | 2 (2–2) | +0 | 8/87/5 | 8/92/0 |
| sentinel_elite10 | P-L10a | 100 / 100 | 3 (3–4) | 3 (2–3) | +0 | 0/54/46 | 11/89/0 |

**Lolos.** Median giliran Sora tidak naik di 16 kondisi; 5 kondisi malah turun 1 giliran (raider_mob5/10, slime_elite5/10, sentinel_elite5). Menang 100%. Penurunan datang dari dua efek V2:
- **Penjarah:** Tusukan Presisi kini skill BREAK, jadi kebijakan memilihnya melawan Penjarah yang lemah PIERCE, menggantikan Tebasan yang ditahan SLASH.
- **Elite:** Broken jauh lebih jarang di V2 (tangkis dan serangan dasar tidak lagi mengurangi Break). Elite jadi lebih sering menyerang dan tidak terdorong mundur, sehingga tangkis + serangan balik memberi 12–21% damage (V0: 0–10%).

Mob dan elite tidak memakai tuas HP/z, dan Break-nya tetap 2/3.

## 7. Sasaran yang tidak tercapai dan alasannya

Jumlah kelompok yang memenuhi tiap sasaran (V2 terpilih / semua tuas di batas / V0):

| Tingkat (kelompok) | Aksi bos di rentang | Broken pertama 35–60% | 3+ beruntun ≤ 5% |
|---|---|---|---|
| Mini bos (18) | 10 / 9 / 0 | 11 / 9 / 3 | 12 / 11 / 18 |
| Extra Boss (8) | 0 / 5 / 0 | 7 / 0 / 4 | 4 / 2 / 2 |
| Bos Labirin (4) | 3 / 3 / 0 | 3 / 0 / 1 | 1 / 1 / 1 |

Broken per laga tidak pernah lebih dari 2 (batas keras V2). Sasaran itu tercapai di semua kelompok.

**1. Laga dengan 3+ aksi bos beruntun > 5% pada REGU 2 anggota (dan sebagian 3 anggota).**
- Angkanya: 41–89% laga di 2 anggota (semua lawan); 10–47% di 3 anggota (semua lawan); 4 anggota 0–20%.
- Sebab: 3 slot bos melawan 2 anggota. SPD bos (113–121) setara anggota party, jadi bos mendapat 3 token per putaran melawan 2 token party.
- Diagnosa (bukan aturan V2, tidak dipakai untuk angka): regu 2 anggota dengan 2 slot.

| Lawan (2 anggota, gabungan 4 kombinasi) | Profil | Aksi bos: 3 slot → 2 slot | Broken pertama %: 3 slot → 2 slot | % 3+ beruntun: 3 slot → 2 slot |
|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 8 → 6 | 53,4 → 45,6 | 43 → 0 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 8 → 6 | 55,7 → 54,6 | 41 → 0 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 11 → 8 | 33,6 → 29,6 | 41,5 → 0 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 7 → 5 | 42,9 → 34,4 | 51,2 → 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 6 → 5 | 54,7 → 43,2 | 42 → 0 |
| boss_l10 Alpha Padang | P-L10a | 17 → 13 | 39,4 → 34,2 | 89 → 0 |

- Dengan 2 slot, 3+ beruntun menjadi 0% di keenam kelompok, tetapi aksi bos turun 1–4 per laga.
- Tidak ada tuas dalam batas yang menurunkan angka ini. Semua tuas yang memanjangkan laga (HP, z, damage) menaikkannya.
- Variasinya besar antar-kombinasi, bergantung SPD companion. Contoh Raja Serigala P-L5a 2 anggota: dengan Toma 91%, dengan Kensei 13%.

**2. Extra Boss (eboss_l5): aksi bos 4–7, sasaran 12–15.**
- Dalam batas tuas, panjang laga hanya bisa dibeli dengan mengorbankan dua sasaran lain. Di batas tuas (damage 0,90, HP ×1,30, z 0,30, Break dasar 3) regu mencapai 11–13 aksi, tetapi:
  - Broken pertama jatuh di 23–29% laga.
  - 3+ beruntun 11–91% (4 anggota P-L5b 32%).
  - Solo tetap 8 aksi.
- Mesin pencari memilih HP ×1,00 dan z 0 karena versi itu memenuhi 11 dari 24 sasaran, sedangkan versi tuas maks hanya 7.
- Break dasar 5–6 bisa mengembalikan Broken pertama ke tengah laga. Menurut jejak pencarian (rata-rata kelompok, 30 laga), dengan HP ×1,30 saja atau z 0,30 saja Broken pertama 55–65%, tetapi aksi bos tetap ≤ 8,4 dan 3+ beruntun 20–24%. Panjang 11–13 baru tercapai bila semua tuas di batas sekaligus (tabel pembanding di bawah).

**3. SOLO jauh lebih pendek dari REGU dalam aksi bos, untuk angka yang sama.**
- Contoh: Alpha Padang solo 9 aksi vs regu 17–18, padahal lama laga dalam giliran Sora sama (8–8,5). Ksatria Penjaga solo 6 vs regu 10–11. Raja Serigala solo 4 vs regu 6–7.
- Sebab: slot (2 vs 3) dan Solo Tempo (+15% SPD Sora). Bos solo bertindak ±⅔ kali per satuan waktu dibanding bos regu.
- Karena tuas HP/z berlaku per tingkat (bukan per ukuran regu), menaikkan solo ke rentang sasaran membuat regu melewati batas atas, dan sebaliknya.
- Mini bos solo (Kepala Penjarah 3–5, Penjaga Lv5 5–6, Penjaga Lv9 7–8, Ksatria Penjaga 6) di bawah 8–11. Hanya Penjaga Lv9 P-L5b yang masuk (8).

**4. Broken pertama terlalu awal di laga SOLO Lv9–Lv10 dan Raja Serigala solo P-L5a (28–34%).**
- Break dasar mini bos 4 (dipilih karena regu L5 butuh Broken di tengah laga) habis dalam 2 aksi Sora. Sebabnya kedua skill BREAK Sora kena kelemahan: Pengendali Jarak (BLUNT) ke Penjaga, Tusukan Presisi (PIERCE) ke Kepala Penjarah.
- Break dasar 5 memperbaiki sebagian solo (Kepala Penjarah Lv9 → 56%), tetapi Broken pertama regu L5 jadi telat (60–72%). Ksatria Penjaga solo dan Penjaga Lv9 P-L5a tetap 33–34% (jejak pencarian, HP ×1,30, z 0,20).
- Satu Break dasar per tingkat tidak bisa menempatkan Broken pertama solo dan regu di 35–60% sekaligus untuk semua lawan mini bos.

**5. Mini bos regu: aksi bos 8 (L5) dan 10–11 (L10) tercapai di median gabungan**, tetapi kombinasi terkuat di L5 (Nata atau Toma; Toma+Nata; Toma+Nata+Shiori) hanya 7. Di Ksatria Penjaga L10 regu, Broken pertama 33,6% gabungan (✗; kombinasi 29–41%).

**Tuas paling berpengaruh:**
- Panjang laga: **z** (Bos Labirin +4,8 aksi, Extra Boss +2,1, mini bos +2,3), disusul **HP**.
- Waktu Broken pertama: **Break dasar**.
- 3+ aksi bos beruntun: tidak ada tuas yang membantu. Penentunya jumlah slot terhadap jumlah anggota.

### Pembanding: semua tuas di batas (damage 0,90, HP ×1,30, z 0,30, Break dasar terpilih)

| Lawan | Profil | Anggota | Aksi bos: terpilih → tuas di batas | Broken pertama %: terpilih → batas | % 3+ beruntun: terpilih → batas | Menang % (batas) | Sora tumbang % (batas) |
|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 1 | 5 → 6 | 45,7 → 38,7 | 0 → 0 | 100 | 0 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | 8 → 9 | 53,4 → 44,4 | 43 → 46,8 | 100 | 0 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | 8 → 9 | 48,8 → 43 | 13,5 → 16 | 100 | 0 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | 8 → 8 | 46,3 → 41,9 | 0,3 → 1 | 100 | 0 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 1 | 6 → 7 | 55,6 → 45,6 | 0 → 0 | 100 | 0 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | 8 → 10 | 55,7 → 50,2 | 41 → 44,5 | 100 | 0 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | 8 → 10 | 49,7 → 43,2 | 12 → 14,2 | 100 | 0 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | 8 → 9 | 44,1 → 38,6 | 2,5 → 4 | 100 | 0 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 1 | 4 → 8 | 33,5 → 20,1 | 0 → 0 | 100 | 0 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | 7 → 13 | 42,9 → 23,2 | 51,2 → 90,8 | 100 | 0 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | 6 → 12 | 43 → 23,2 | 16,7 → 38,2 | 100 | 0 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | 6 → 12 | 47,8 → 27,2 | 0 → 11,3 | 100 | 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 1 | 4 → 8 | 43 → 23,3 | 0 → 0 | 100 | 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | 6 → 12 | 54,7 → 27,6 | 42 → 60,5 | 100 | 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | 6 → 12 | 51,9 → 27,7 | 16,2 → 43,8 | 100 | 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | 6 → 11 | 52,2 → 28,9 | 2,5 → 31,8 | 100 | 0 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 1 | 6 → 9 | 33,4 → 26,4 | 0 → 0 | 100 | 0 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | 11 → 13 | 33,6 → 28,3 | 41,5 → 48,5 | 100 | 0 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | 11 → 13 | 33,6 → 29,4 | 10,2 → 17,2 | 100 | 0 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | 10 → 12 | 33,6 → 28,9 | 2,3 → 7,5 | 100 | 0 |
| boss_l10 Alpha Padang | P-L10a | 1 | 9 → 12 | 28,1 → 24 | 0 → 0 | 100 | 0 |
| boss_l10 Alpha Padang | P-L10a | 2 | 17 → 19 | 39,4 → 34,2 | 89 → 94,3 | 100 | 0 |
| boss_l10 Alpha Padang | P-L10a | 3 | 17 → 19 | 36,8 → 32,1 | 46,5 → 62,2 | 100 | 0 |
| boss_l10 Alpha Padang | P-L10a | 4 | 18 → 20 | 36,5 → 32,9 | 19,8 → 30,5 | 100 | 0 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | 4 → 4 | 43 → 33,7 | 0 → 0 | 100 | 0 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | 3 → 5 | 43,1 → 43 | 0 → 0 | 100 | 0 |
| Kepala Penjarah Lv9 (floor_7) | P-L5a | 1 | 4 → 6 | 27,8 → 27,4 | 0 → 0 | 100 | 0 |
| Kepala Penjarah Lv9 (floor_7) | P-L5b | 1 | 5 → 6 | 33,6 → 27,6 | 0 → 0 | 100 | 0 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | 7 → 9 | 33,6 → 29,5 | 0 → 0 | 100 | 0 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | 8 → 9 | 38,6 → 33,4 | 0 → 0 | 100 | 0 |

## 8. Hal janggal baru di kode (tidak diperbaiki)

1. **`HP_LOW` memihak Sora saat seri.** `chooseEnemyTarget` mengurutkan anggota hidup menurut persen HP lalu mengambil yang pertama (`js/tempur.js:2786-2788`). Pengurutan stabil, jadi saat semua penuh yang terpilih anggota pertama party, yaitu Sora. Tangkis sukses tidak mengurangi HP, jadi seri bisa bertahan lama. Berlaku untuk semua arketipe `HP_LOW` (Kepala Penjarah dan spesies `arch_skirmisher`, `arch_insect`, `arch_phantom`, `arch_pk`).
2. **Target dipilih sebelum jurus.** `runEnemyTurn` memanggil `chooseEnemyTarget` (`tempur.js:2837`), baru kemudian `pickEnemyMove`. Target itu dibuang untuk jurus RANDOM/AOE dan untuk giliran "mengisi Telegraph". Saat Telegraph dilepas giliran berikutnya, target diundi ulang (`tempur.js:2851-2855`), jadi peringatan Telegraph tidak menunjuk siapa yang akan kena.
3. **`GUARD_BREAK` di daftar kelemahan tidak pernah terpakai.** Kelemahan hanya dicocokkan dengan `dmgType` (damage `tempur.js:1427`, Break `tempur.js:2031`), dan tidak ada skill dengan `dmgType` GUARD_BREAK. GUARD_BREAK hanya bekerja sebagai *flag* hit (Iron Bulwark `tempur.js:1446-1448`, pasif Gaya Perisai `tempur.js:2005-2011`). Jadi menghapus GUARD_BREAK dari kelemahan Penjaga Batu Lonceng (butir 7) tidak mengubah apa pun secara mekanik. Hal sama berlaku untuk `arch_armored`, `arch_mech`, `arch_colossus`, boss_l30, boss_l70.
4. **Skala HP regu berlaku juga untuk MOB dan ELITE** (`tempur.js:1113`). Mob yang dilawan regu 4 orang punya HP ×2,50. Kartu menyebut skala regu untuk mini bos sampai Bos Labirin; kode tidak membedakan.
5. **Raja Serigala dan Alpha Padang selalu 3 slot, juga saat SOLO** (data `slots: 3`, `data_master.js:5733`, `:5480`). Di V0, Raja Serigala solo P-L5b punya 3+ aksi bos beruntun di 100% laga.
6. **Bonus Perfect Pengendali Jarak (`AV_SHIFT` musuh +25%) memundurkan semua token target** (`shiftAV`, `tempur.js:1385-1389`). Pada bos 3 slot itu 0,75 giliran sekaligus. Butir 5 V2 hanya membatasi companion, jadi skill Sora ini tidak terbatas. Di simulasi Pengendali Jarak hanya dipakai ke Penjaga Batu Lonceng (satu-satunya lawan lemah BLUNT) dan menghapus 7–9% token giliran bos.
7. **Kepala Penjarah Lv9 di lantai 7 tidak ada di data.** Mini dungeon lantai 7 (`md_z1_2`, `data_master.js:5869-5878`) dijaga Penjaga Batu Lonceng; Kepala Penjarah hanya di `md_z1_1` lantai 3, Lv5 (level = lantai + 2, `roaming.js:3404`). Selain itu Kepala Penjarah hanya ada di objek uji `boss_test_obj_mini` (`peta_z1.js:288`, level ikut lantai peta uji). Simulasi tetap memakai MINI_BOSS Lv9 sesuai kartu. "Ksatria Penjaga L10" juga belum punya data; dipakai proksi `mon_z1_sentinel` MINI_BOSS Lv10, seperti di SIM-RZ18.
8. **Nama mini bos dari spesies memakai `elite.name`.** Contoh: Penjaga Batu Lonceng MINI_BOSS tampil sebagai "Penjaga Lonceng Tua" bila encounter tidak membawa `customName` (`tempur.js:1136-1139`). Jalur peta mengisi `customName` (`roaming.js:3405`), jadi hanya encounter uji/naskah tanpa nama yang terdampak.
9. **Butir 3 V2 dan slot bangkit mengenai token yang sama.** Token terdekat bos saat Broken hampir selalu token yang akan dipakai untuk "bangkit" (slot hilang). Dorongan 15% satu token hanya menunda bangkit itu dan menggeser putaran token tersebut; terukur 1,3–4% token giliran bos per laga. Ini bukan galat kode, tetapi efek aturan yang perlu diketahui saat menilai kekuatan Broken.

Janggal SIM-RZ18 no. 1–12 masih berlaku: `basicAttackPerfect` tidak terpakai, `ue_wpn_break1` mati, eboss_l5 naskah tanpa Support Gauge, dan seterusnya. Kode tempur tidak berubah sejak itu.

## Lampiran

### Stat lawan per ukuran regu

| Lawan | Aturan | HP 1 / 2 / 3 / 4 anggota | Break 1 / 2 / 3 / 4 | Slot 1 / 2 / 3 / 4 | SPD | Lemah / tahan |
|---|---|---|---|---|---|---|
| Kepala Penjarah Lv5 (md_z1_1) | sekarang | 979 / 1517 / 2006 / 2447 | 6 / 6 / 6 / 6 | 2 / 2 / 2 / 2 | 113 | PIERCE / SLASH |
| Kepala Penjarah Lv9 (floor_7) | sekarang | 1449 / 2246 / 2970 / 3623 | 6 / 6 / 6 / 6 | 2 / 2 / 2 / 2 | 113 | PIERCE / SLASH |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | sekarang | 1449 / 2246 / 2970 / 3623 | 6 / 6 / 6 / 6 | 2 / 2 / 2 / 2 | 113 | BLUNT,GUARD_BREAK / SLASH,PIERCE |
| Penjaga Batu Lonceng Lv5 (pintu D5) | sekarang | 979 / 1517 / 2006 / 2447 | 6 / 6 / 6 / 6 | 2 / 2 / 2 / 2 | 113 | BLUNT,GUARD_BREAK / SLASH,PIERCE |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | sekarang | 1567 / 2428 / 3212 / 3917 | 6 / 6 / 6 / 6 | 2 / 2 / 2 / 2 | 113 | BLUNT,GUARD_BREAK / SLASH,PIERCE |
| eboss_l5 Raja Serigala Lembah | sekarang | 1515 / 2347 / 3105 / 3786 | 8 / 8 / 8 / 8 | 3 / 3 / 3 / 3 | 114 | SLASH / BLUNT |
| boss_l10 Alpha Padang | sekarang | 3171 / 4914 / 6500 / 7926 | 10 / 10 / 10 / 10 | 3 / 3 / 3 / 3 | 121 | SLASH / BLUNT |
| Kepala Penjarah Lv5 (md_z1_1) | V2 | 1272 / 1972 / 2608 / 3180 | 4 / 6 / 8 / 10 | 2 / 3 / 3 / 3 | 113 | PIERCE / SLASH |
| Kepala Penjarah Lv9 (floor_7) | V2 | 1884 / 2920 / 3862 / 4709 | 4 / 6 / 8 / 10 | 2 / 3 / 3 / 3 | 113 | PIERCE / SLASH |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | V2 | 1884 / 2920 / 3862 / 4709 | 4 / 6 / 8 / 10 | 2 / 3 / 3 / 3 | 113 | BLUNT / SLASH,PIERCE |
| Penjaga Batu Lonceng Lv5 (pintu D5) | V2 | 1272 / 1972 / 2608 / 3180 | 4 / 6 / 8 / 10 | 2 / 3 / 3 / 3 | 113 | BLUNT / SLASH,PIERCE |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | V2 | 2037 / 3157 / 4175 / 5091 | 4 / 6 / 8 / 10 | 2 / 3 / 3 / 3 | 113 | BLUNT / SLASH,PIERCE |
| eboss_l5 Raja Serigala Lembah | V2 | 1515 / 2347 / 3105 / 3786 | 3 / 5 / 6 / 8 | 2 / 3 / 3 / 3 | 114 | SLASH / BLUNT |
| boss_l10 Alpha Padang | V2 | 3805 / 5897 / 7799 / 9512 | 6 / 9 / 12 / 15 | 2 / 3 / 3 / 3 | 121 | SLASH / BLUNT |

(HP V2 = skala regu kode × HP tambahan terpilih; mini bos ×1,30, Bos Labirin ×1,20.)

### Hasil V0 (aturan sekarang) per kombinasi

**V0, profil dan benih sama**

| Lawan | Profil | Anggota | Baris | Menang % | Aksi bos / laga, median (p10–p90) | Giliran Sora (median) | Broken 0 / 1 / 2 (% laga) | Broken pertama, % laga (p10–p90) | % laga 3+ aksi bos beruntun | Sasaran aksi·Broken·beruntun |
|---|---|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 1 | solo | 100 | 3 (2–4) | 4 | 0 / 90 / 10 | 33,9 (27,8–47,6) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | gabungan 4 kombinasi | 100 | 2 (2–4) | 3 | 0 / 37 / 59 (3+: 4) | 18,3 (14,2–42,2) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | terkuat: nata | 100 | 2 (1–2) | 3 | 0 / 12 / 88 | 17,9 (14,4–20,3) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | terlemah: kensei | 100 | 4 (2,9–4) | 4 | 0 / 5 / 80 (3+: 15) | 14,5 (11,6–14,9) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | gabungan 6 kombinasi | 100 | 2 (1–3) | 3 | 0 / 10,8 / 84,7 (3+: 4,5) | 18,2 (14,5–21,6) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | terkuat: toma+nata | 100 | 1 (0,9–2) | 3 | 0 / 14 / 71 (3+: 15) | 18,7 (16,7–23,2) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | terlemah: shiori+kensei | 100 | 3 (2–4) | 4 | 0 / 5 / 92 (3+: 3) | 16,1 (14,3–19) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | gabungan 4 kombinasi | 100 | 2 (1–2) | 3 | 0 / 9,5 / 85,3 (3+: 5,3) | 19,6 (16,5–22,7) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | terkuat: toma+nata+shiori | 100 | 1 (1–2) | 3 | 0 / 12 / 84 (3+: 4) | 20,2 (17,6–23,7) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | terlemah: toma+shiori+kensei | 100 | 2 (1–2) | 3 | 0 / 2 / 97 (3+: 1) | 17,8 (15–20,9) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 1 | solo | 100 | 3 (2–4) | 3 | 0 / 96 / 4 | 43 (31,4–54,2) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | gabungan 4 kombinasi | 100 | 3 (2–4) | 3 | 0 / 44,3 / 53,8 (3+: 2) | 20,1 (14,3–46) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | terkuat: nata | 100 | 2 (2–3) | 3 | 0 / 24 / 72 (3+: 4) | 15,4 (14,7–20,8) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | terlemah: kensei | 100 | 4 (3–4) | 4 | 0 / 4 / 92 (3+: 4) | 14,6 (11,7–15,7) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | gabungan 6 kombinasi | 100 | 2 (1–3) | 3 | 0 / 29,7 / 64,3 (3+: 6) | 20 (14,9–20,9) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | terkuat: toma+nata | 100 | 2 (1–2) | 3 | 0 / 35 / 58 (3+: 7) | 20,4 (16,7–22,6) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | terlemah: shiori+kensei | 100 | 3 (3–4) | 3 | 0 / 15 / 85 | 19,1 (14,3–20,6) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | gabungan 4 kombinasi | 100 | 2 (1–3) | 3 | 0 / 32,5 / 59,3 (3+: 8,3) | 20,3 (17,1–22,4) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | terkuat: toma+nata+shiori | 100 | 1 (1–2) | 2 | 0 / 36 / 63 (3+: 1) | 20,6 (19,7–23,3) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | terlemah: toma+shiori+kensei | 100 | 3 (2–3) | 3 | 0 / 33 / 67 | 20,3 (19–20,9) | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 1 | solo | 100 | 4 (3–5) | 3 | 0 / 100 / 0 | 43,1 (33,7–55,7) | 19 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | gabungan 4 kombinasi | 100 | 5 (4–6) | 3 | 0 / 68,3 / 31,8 | 37,4 (27,4–48,7) | 38,8 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | terkuat: toma | 100 | 4 (3–4) | 3 | 0 / 90 / 10 | 42,9 (34,9–54) | 62 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | terlemah: kensei | 100 | 6 (5–7) | 4 | 0 / 63 / 37 | 30,7 (26,5–38,6) | 2 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | gabungan 6 kombinasi | 100 | 4 (3–6) | 3 | 0 / 29,5 / 63,8 (3+: 6,7) | 25,7 (16,3–42,4) | 6,7 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | terkuat: toma+nata | 100 | 4 (2–4) | 3 | 0 / 29 / 64 (3+: 7) | 20,5 (17–43,1) | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | terlemah: nata+kensei | 100 | 5,5 (4–7) | 4 | 0 / 0 / 71 (3+: 29) | 21,2 (14,1–30,9) | 7 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | gabungan 4 kombinasi | 100 | 4 (2–5) | 3 | 0 / 2,3 / 74,5 (3+: 23,3) | 18,4 (14,8–25,1) | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | terkuat: toma+nata+shiori | 100 | 3 (2–4) | 3 | 0 / 4 / 89 (3+: 7) | 19 (16,5–31,9) | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | terlemah: nata+shiori+kensei | 100 | 5 (4–6) | 4 | 0 / 0 / 77 (3+: 23) | 16,3 (14,5–28,8) | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 1 | solo | 100 | 4 (3–6) | 3 | 0 / 100 / 0 | 43,4 (42,9–60,1) | 100 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | gabungan 4 kombinasi | 100 | 5 (3–7) | 3 | 0 / 85,3 / 14,8 | 42,6 (30,6–56,2) | 24 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | terkuat: toma | 100 | 4 (2–4) | 2 | 0 / 93 / 7 | 44,6 (24,6–54,7) | 0 | ✗✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | terlemah: kensei | 100 | 5 (5–8) | 3 | 0 / 79 / 21 | 41,1 (28,9–53,5) | 59 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | gabungan 6 kombinasi | 100 | 5 (3–6) | 3 | 0 / 34 / 59,3 (3+: 6,7) | 29,7 (15,4–44,5) | 9,5 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | terkuat: toma+nata | 100 | 3 (3–5) | 3 | 0 / 18 / 73 (3+: 9) | 20,7 (15,4–39) | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | terlemah: nata+kensei | 100 | 6 (5–7) | 4 | 0 / 2 / 73 (3+: 25) | 21,9 (14,8–34,2) | 37 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | gabungan 4 kombinasi | 100 | 4 (3–5) | 3 | 0 / 3,3 / 66,8 (3+: 30) | 19,5 (14,9–28,7) | 1 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | terkuat: toma+nata+shiori | 100 | 3 (2,9–4) | 3 | 0 / 7 / 80 (3+: 13) | 20,2 (16–31) | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | terlemah: nata+shiori+kensei | 100 | 5 (4–6) | 3 | 0 / 2 / 58 (3+: 40) | 15,7 (14,6–34) | 4 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 1 | solo | 100 | 4 (2–5) | 5 | 0 / 62 / 38 | 32,1 (26,7–40) | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | gabungan 4 kombinasi | 100 | 3 (2–4) | 5 | 0 / 13,5 / 61 (3+: 25,5) | 15 (11,1–35,7) | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | terkuat: toma | 100 | 3 (2–3) | 4 | 0 / 15 / 84 (3+: 1) | 27,7 (16,1–37,9) | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | terlemah: kensei | 100 | 4 (3–6) | 6 | 0 / 0 / 57 (3+: 43) | 11,5 (9,5–14,8) | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | gabungan 6 kombinasi | 100 | 2 (1–3) | 4 | 0 / 2 / 73,3 (3+: 24,7) | 15 (12,2–19,7) | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | terkuat: toma+nata | 100 | 2 (1–2) | 4 | 0 / 0 / 78 (3+: 22) | 15,5 (14–19,1) | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | terlemah: toma+kensei | 100 | 3 (2–4) | 5 | 0 / 0 / 70 (3+: 30) | 14,5 (12,6–15,9) | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | gabungan 4 kombinasi | 100 | 2 (1–2) | 4 | 0 / 0,3 / 81,5 (3+: 18,3) | 16,3 (14,1–20,2) | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | terkuat: toma+nata+shiori | 100 | 1 (1–2) | 3 | 0 / 1 / 92 (3+: 7) | 17,3 (14,8–20,6) | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | terlemah: toma+shiori+kensei | 100 | 2 (1–3) | 4 | 0 / 0 / 97 (3+: 3) | 16,4 (13,2–20,2) | 0 | ✗✗✓ |
| boss_l10 Alpha Padang | P-L10a | 1 | solo | 100 | 7 (5–9) | 5 | 0 / 77 / 23 | 45 (29,4–55,1) | 45 | ✗✓✗ |
| boss_l10 Alpha Padang | P-L10a | 2 | gabungan 4 kombinasi | 100 | 8 (6–9,1) | 5 | 0 / 13,3 / 79,5 (3+: 7,2) | 30,7 (24,6–40,1) | 71 | ✗✗✗ |
| boss_l10 Alpha Padang | P-L10a | 2 | terkuat: toma | 100 | 6 (5–7) | 4 | 0 / 14 / 86 | 34,3 (28,8–38,8) | 88 | ✗✗✗ |
| boss_l10 Alpha Padang | P-L10a | 2 | terlemah: kensei | 100 | 9 (7–11) | 6 | 0 / 1 / 88 (3+: 11) | 27,5 (24,4–33,8) | 69 | ✗✗✗ |
| boss_l10 Alpha Padang | P-L10a | 3 | gabungan 6 kombinasi | 100 | 7 (5–9) | 5 | 0 / 6,3 / 64,7 (3+: 29) | 27,7 (20,4–36,1) | 19,2 | ✗✗✗ |
| boss_l10 Alpha Padang | P-L10a | 3 | terkuat: toma+shiori | 100 | 6 (5–7) | 4 | 0 / 24 / 76 | 34,7 (25,1–42,5) | 71 | ✗✗✗ |
| boss_l10 Alpha Padang | P-L10a | 3 | terlemah: nata+kensei | 100 | 9 (8–11) | 6 | 0 / 0 / 6 (3+: 94) | 21 (16,5–25,1) | 29 | ✗✗✗ |
| boss_l10 Alpha Padang | P-L10a | 4 | gabungan 4 kombinasi | 100 | 6 (4–8) | 5 | 0 / 1,8 / 44,8 (3+: 53,5) | 21,4 (12–32,5) | 0,8 | ✗✗✓ |
| boss_l10 Alpha Padang | P-L10a | 4 | terkuat: toma+nata+shiori | 100 | 5 (4–7) | 4 | 0 / 4 / 55 (3+: 41) | 24,8 (14,8–35,2) | 0 | ✗✗✓ |
| boss_l10 Alpha Padang | P-L10a | 4 | terlemah: nata+shiori+kensei | 100 | 7 (5–9) | 5 | 0 / 0 / 41 (3+: 59) | 22 (11,9–31,5) | 3 | ✗✗✓ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | solo | 100 | 2 (2–3,1) | 3 | 0 / 92 / 8 | 47,2 (33,5–64,7) | 0 | ✗✓✓ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | solo | 100 | 2 (2–4) | 2 | 0 / 99 / 1 | 46,7 (43–55,3) | 0 | ✗✓✓ |
| Kepala Penjarah Lv9 (floor_7) | P-L5a | 1 | solo | 100 | 4 (3–5) | 5 | 0 / 47 / 50 (3+: 3) | 29,8 (23,5–45,5) | 0 | ✗✗✓ |
| Kepala Penjarah Lv9 (floor_7) | P-L5b | 1 | solo | 100 | 4 (3–5) | 4 | 0 / 69 / 31 | 31,3 (24,6–43,1) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | solo | 100 | 4 (3–6) | 6 | 0 / 15 / 68 (3+: 17) | 23,5 (20,2–30,7) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | solo | 100 | 5 (4–6) | 5 | 0 / 19 / 78 (3+: 3) | 27,5 (23,1–38,6) | 0 | ✗✗✓ |

### Bahaya V0

**V0**

| Lawan | Profil | Anggota | Damage diterima / laga, median (p90): Sora · Toma · Nata · Shiori · Kensei | % laga Sora tumbang | % laga ada companion KO | HP Sora sisa, median (p10) / maks |
|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 1 | 0 (34) · – · – · – · – | 0 | 0 | 309 (275) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | 0 (35) · 0 (0) · 0 (0) · 0 (2) · 0 (15) | 0 | 0 | 309 (274) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | 0 (22) · 0 (0) · 0 (0) · 0 (0) · 0 (0) | 0 | 0 | 309 (287) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | 0 (23) · 0 (0) · 0 (0) · 0 (0) · 0 (0) | 0 | 0 | 309 (286) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 1 | 0 (45) · – · – · – · – | 0 | 0 | 309 (264) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | 0 (36) · 0 (2) · 0 (0) · 0 (24) · 0 (16) | 0 | 0 | 309 (273) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | 0 (24) · 0 (0) · 0 (0) · 0 (0) · 0 (0) | 0 | 0 | 309 (285) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | 0 (24) · 0 (0) · 0 (0) · 0 (0) · 0 (0) | 0 | 0 | 309 (285) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 1 | 20 (71) · – · – · – · – | 0 | 0 | 289 (238) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | 20 (70) · 0 (30) · 0 (44) · 0 (45) · 0 (22) | 0 | 0 | 289 (239) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | 0 (47) · 0 (29) · 0 (22) · 0 (32) · 0 (21) | 0 | 0 | 309 (262) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | 0 (49) · 0 (29) · 0 (22) · 0 (29) · 0 (20) | 0 | 0 | 309 (260) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 1 | 22 (87) · – · – · – · – | 0 | 0 | 288 (222) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | 20 (72) · 0 (33) · 0 (42) · 0 (32) · 0 (35) | 0 | 0 | 289 (237) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | 0 (63) · 0 (30) · 0 (22) · 0 (33) · 0 (22) | 0 | 0 | 309 (246) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | 0 (46) · 0 (29) · 0 (21) · 0 (28) · 0 (18) | 0 | 0 | 309 (263) / 309 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 1 | 0 (97) · – · – · – · – | 0 | 0 | 364 (267) / 364 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | 0 (65) · 0 (0) · 0 (0) · 0 (4) · 0 (26) | 0 | 0 | 364 (299) / 364 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | 0 (38) · 0 (0) · 0 (0) · 0 (0) · 0 (0) | 0 | 0 | 364 (326) / 364 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | 0 (36) · 0 (0) · 0 (0) · 0 (0) · 0 (0) | 0 | 0 | 364 (328) / 364 |
| boss_l10 Alpha Padang | P-L10a | 1 | 52 (128) · – · – · – · – | 0 | 0 | 312 (236) / 364 |
| boss_l10 Alpha Padang | P-L10a | 2 | 34 (121) · 0 (74) · 0 (64) · 0 (85) · 0 (57) | 0 | 0 | 331 (243) / 364 |
| boss_l10 Alpha Padang | P-L10a | 3 | 26 (94) · 0 (53) · 0 (39) · 0 (51) · 0 (47) | 0 | 0 | 338 (270) / 364 |
| boss_l10 Alpha Padang | P-L10a | 4 | 0 (91) · 0 (46) · 0 (35) · 0 (50) · 0 (32) | 0 | 0 | 364 (273) / 364 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | 0 (33) · – · – · – · – | 0 | 0 | 309 (276) / 309 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | 0 (40) · – · – · – · – | 0 | 0 | 309 (269) / 309 |
| Kepala Penjarah Lv9 (floor_7) | P-L5a | 1 | 20 (82) · – · – · – · – | 0 | 0 | 290 (227) / 309 |
| Kepala Penjarah Lv9 (floor_7) | P-L5b | 1 | 21 (88) · – · – · – · – | 0 | 0 | 289 (221) / 309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | 34 (90) · – · – · – · – | 0 | 0 | 276 (219) / 309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | 39 (127) · – · – · – · – | 0 | 0 | 270 (182) / 309 |

### Giliran bos hilang per sumber dan sumber damage (V2 terpilih)

Persen token giliran bos. "Slot bangkit hilang" = giliran yang dipakai untuk bangkit dari Broken. Solo Tempo tidak menggeser token bos (≈13% analitik, tidak dihitung).

| Lawan | Profil | Anggota | Slot bangkit hilang | Dorongan Broken | Pengendali Jarak | Companion | Damage: Sora · companion · tangkis/balas · assist · DoT (%) |
|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 1 | 15,5 | 2,3 | 8,5 | 0 | 65,7 · 0 · 21,7 · 0 · 12,6 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | 9,4 | 1,6 | 8,4 | 1,8 | 36,6 · 29,9 · 21 · 0 · 12,5 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | 10 | 1,7 | 7,8 | 3,6 | 27,3 · 45 · 15,3 · 0 · 12,5 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | 10,5 | 1,8 | 7,6 | 5,2 | 21,5 · 54,4 · 12,2 · 0 · 11,9 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 1 | 14,1 | 2,1 | 7,5 | 0 | 63,1 · 0 · 26 · 0 · 11 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | 9,5 | 1,5 | 6,8 | 1,6 | 37 · 29,4 · 23,8 · 0 · 9,8 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | 10,6 | 1,6 | 7,2 | 3,5 | 26,8 · 45,2 · 17,2 · 0 · 10,7 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | 10,9 | 1,7 | 7,5 | 5,4 | 20,8 · 54,9 · 13,4 · 0 · 10,9 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 1 | 23,3 | 3,5 | 0 | 0 | 70,4 · 0 · 29,6 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | 14,3 | 2,2 | 0 | 1,6 | 43 · 29 · 28 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | 14,6 | 2,3 | 0 | 2,9 | 32,8 · 47,4 · 19,9 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | 13,4 | 2 | 0 | 4,3 | 25,7 · 58,5 · 15,8 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 1 | 20 | 3 | 0 | 0 | 66,6 · 0 · 33,4 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | 12,7 | 2,1 | 0 | 1,3 | 42,5 · 28,5 · 29 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | 13,1 | 2 | 0 | 2,5 | 33,1 · 45,7 · 21,2 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | 13,2 | 2 | 0 | 4,5 | 28,2 · 55,6 · 16,2 · 0 · 0 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 1 | 18 | 3 | 9,4 | 0 | 77,5 · 0 · 22,5 · 0 · 0 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | 10,9 | 1,7 | 8,4 | 1,8 | 43 · 31,4 · 22,3 · 0 · 3,2 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | 10,7 | 1,7 | 8,1 | 3,6 | 30,4 · 47,7 · 16,5 · 0 · 5,4 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | 10,7 | 1,8 | 8,2 | 5,4 | 23,4 · 56,2 · 12,3 · 0 · 8 |
| boss_l10 Alpha Padang | P-L10a | 1 | 16,6 | 2,5 | 0 | 0 | 63 · 0 · 26,7 · 10,4 · 0 |
| boss_l10 Alpha Padang | P-L10a | 2 | 9 | 1,4 | 0 | 1,9 | 40,6 · 21,4 · 24,7 · 10,8 · 2,6 |
| boss_l10 Alpha Padang | P-L10a | 3 | 8,5 | 1,3 | 0 | 3,3 | 30,3 · 34,7 · 19,4 · 10,1 · 5,5 |
| boss_l10 Alpha Padang | P-L10a | 4 | 8,2 | 1,3 | 0 | 4,7 | 24,7 · 42,7 · 15,5 · 10,2 · 6,9 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | 23,7 | 3,6 | 0 | 0 | 65,3 · 0 · 18,3 · 0 · 16,4 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | 21,1 | 3,2 | 0 | 0 | 63,4 · 0 · 22,7 · 0 · 13,9 |
| Kepala Penjarah Lv9 (floor_7) | P-L5a | 1 | 26,5 | 4 | 0 | 0 | 60,1 · 0 · 16,2 · 0 · 23,7 |
| Kepala Penjarah Lv9 (floor_7) | P-L5b | 1 | 19,8 | 3 | 0 | 0 | 54,1 · 0 · 22,3 · 0 · 23,6 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | 17,5 | 2,6 | 8,3 | 0 | 58,7 · 0 · 20,2 · 0 · 21,2 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | 14,6 | 2,2 | 6,5 | 0 | 55,6 · 0 · 24,2 · 0 · 20,2 |

### V2 dengan angka awal (Break dasar 4/5/6, damage 1,00, HP ×1,00, z 0)

**V2 awal: damage 1,00, Break dasar 4/5/6, HP x1,00, z 0**

| Lawan | Profil | Anggota | Baris | Menang % | Aksi bos / laga, median (p10–p90) | Giliran Sora (median) | Broken 0 / 1 / 2 (% laga) | Broken pertama, % laga (p10–p90) | % laga 3+ aksi bos beruntun | Sasaran aksi·Broken·beruntun |
|---|---|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 1 | solo | 100 | 3 (3–4) | 3 | 46 / 54 / 0 | 55,9 (45,8–71,6) [n=54] | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | gabungan 4 kombinasi | 100 | 5 (4–7) | 3 | 43,8 / 56,3 / 0 | 60,4 (53,2–71,7) [n=225] | 28 | ✗✗✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | terkuat: nata | 100 | 4 (3–5) | 3 | 4 / 96 / 0 | 60,2 (52,7–74,5) [n=96] | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | terlemah: kensei | 100 | 6 (5–8) | 3,5 | 35 / 65 / 0 | 56,8 (55,7–71,6) [n=65] | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | gabungan 6 kombinasi | 100 | 5 (4–6) | 3 | 26,7 / 73,3 / 0 | 60,6 (53–79,4) [n=440] | 9,5 | ✗✗✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | terkuat: toma+nata | 100 | 4 (3–5) | 3 | 5 / 95 / 0 | 60,5 (56,2–74,1) [n=95] | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | terlemah: shiori+kensei | 100 | 6 (5–7) | 3 | 43 / 57 / 0 | 64,2 (56,7–79,1) [n=57] | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | gabungan 4 kombinasi | 100 | 5 (3–6) | 3 | 12 / 88 / 0 | 60,5 (58,4–80) [n=352] | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | terkuat: toma+nata+shiori | 100 | 4 (3–5) | 3 | 0 / 100 / 0 | 68,7 (60,1–74,9) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | terlemah: toma+shiori+kensei | 100 | 5,5 (5–6) | 3 | 48 / 52 / 0 | 80,3 (78,8–80,9) [n=52] | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 1 | solo | 100 | 4 (4–5) | 3 | 78 / 22 / 0 | 55,8 (46,8–71,7) [n=22] | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | gabungan 4 kombinasi | 100 | 6 (5–7) | 3 | 53,5 / 46,5 / 0 | 62,2 (44,5–71,7) [n=186] | 32 | ✗✗✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | terkuat: nata | 100 | 5 (4–6) | 3 | 4 / 96 / 0 | 60,4 (44,2–62,2) [n=96] | 27 | ✗✗✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | terlemah: kensei | 100 | 7 (6–8) | 3 | 60 / 40 / 0 | 71,4 (55,7–71,6) [n=40] | 97 | ✗✗✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | gabungan 6 kombinasi | 100 | 5 (4–7) | 3 | 27,3 / 72,7 / 0 | 62,1 (58,5–87,2) [n=436] | 3,8 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | terkuat: toma+nata | 100 | 4 (3–5) | 2 | 4 / 96 / 0 | 62 (60–69,3) [n=96] | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | terlemah: shiori+kensei | 100 | 6 (6–8) | 3 | 48 / 52 / 0 | 76,8 (68,7–95,6) [n=52] | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | gabungan 4 kombinasi | 100 | 5 (4–6) | 2 | 10,5 / 89,5 / 0 | 61,9 (59,4–86,2) [n=358] | 0,8 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | terkuat: toma+nata+shiori | 100 | 4 (3–5) | 2 | 1 / 99 / 0 | 62,9 (60,4–69,4) [n=99] | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | terlemah: toma+shiori+kensei | 100 | 6 (5–6) | 3 | 41 / 59 / 0 | 86,6 (70,9–88,9) [n=59] | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 1 | solo | 100 | 4 (3–5) | 4 | 24 / 76 / 0 | 55,7 (45,6–71,5) [n=76] | 0 | ✗✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | gabungan 4 kombinasi | 100 | 7 (5–9) | 3 | 31,3 / 68,8 / 0 | 60,1 (46,4–71,7) [n=275] | 51,7 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | terkuat: toma | 100 | 5 (5–5,1) | 3 | 1 / 99 / 0 | 60,2 (46,4–65,4) [n=99] | 91 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | terlemah: kensei | 100 | 8 (7–9) | 4 | 85 / 15 / 0 | 78,8 (77,8–79,2) [n=15] | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | gabungan 6 kombinasi | 100 | 7 (5–8,1) | 3 | 16 / 84 / 0 | 70,6 (53,6–80,1) [n=504] | 16,2 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | terkuat: toma+shiori | 100 | 5 (5–6) | 3 | 5 / 95 / 0 | 70,9 (66,4–81,5) [n=95] | 95 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | terlemah: nata+kensei | 100 | 8 (7–9) | 4 | 0 / 100 / 0 | 71,5 (56,5–71,7) | 2 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | gabungan 4 kombinasi | 100 | 6 (5–8) | 3 | 14,2 / 85,8 / 0 | 80,1 (66,1–81,1) [n=343] | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | terkuat: toma+nata+shiori | 100 | 6 (5–6) | 3 | 6 / 94 / 0 | 80,6 (66,2–81,3) [n=94] | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | terlemah: nata+shiori+kensei | 100 | 8 (7–9) | 4 | 42 / 58 / 0 | 80,2 (72,2–81,1) [n=58] | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 1 | solo | 100 | 4 (4–5) | 3 | 72 / 28 / 0 | 55,8 (55,6–71,6) [n=28] | 0 | ✗✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | gabungan 4 kombinasi | 100 | 7 (5–9) | 3 | 56,5 / 43,5 / 0 | 68,2 (55,8–76,5) [n=174] | 46,3 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | terkuat: toma | 100 | 5 (4–6) | 2 | 24 / 76 / 0 | 60,4 (48–66,9) [n=76] | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | terlemah: kensei | 100 | 7 (7–10) | 3 | 99 / 1 / 0 | 77,9 (77,9–77,9) [n=1] | 100 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | gabungan 6 kombinasi | 100 | 7 (5–9) | 3 | 26,2 / 73,8 / 0 | 71,6 (57,2–85,9) [n=443] | 21,2 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | terkuat: toma+shiori | 100 | 5 (5–6) | 2 | 19 / 81 / 0 | 72,8 (70,6–73,5) [n=81] | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | terlemah: nata+kensei | 100 | 8 (7–10) | 4 | 6 / 94 / 0 | 71,6 (57,3–73,6) [n=94] | 85 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | gabungan 4 kombinasi | 100 | 6 (6–9) | 3 | 30,5 / 69,5 / 0 | 86,9 (71,4–88,5) [n=278] | 10,3 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | terkuat: toma+nata+shiori | 100 | 6 (5–6) | 3 | 27 / 73 / 0 | 87,2 (71,5–88) [n=73] | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | terlemah: nata+shiori+kensei | 100 | 8 (7–9) | 3 | 71 / 29 / 0 | 90,7 (90–91,1) [n=29] | 40 | ✗✗✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 1 | solo | 100 | 4 (3–5,1) | 5 | 0 / 96 / 4 | 45,7 (38,8–55,9) | 0 | ✗✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | gabungan 4 kombinasi | 100 | 7 (5–9) | 4 | 2,8 / 94,3 / 3 | 52,8 (43,2–71,6) [n=389] | 26 | ✗✓✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | terkuat: toma | 100 | 6 (5–7) | 4 | 0 / 100 / 0 | 63,8 (55,7–71,7) | 51 | ✗✗✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | terlemah: kensei | 100 | 9 (8–10) | 5 | 0 / 100 / 0 | 45,8 (41,1–55,6) | 27 | ✓✓✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | gabungan 6 kombinasi | 100 | 6 (4–8) | 4 | 1,5 / 96,7 / 1,8 | 52,8 (42,9–71,7) [n=591] | 7,2 | ✗✓✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | terkuat: toma+shiori | 100 | 5 (4–7) | 3 | 7 / 93 / 0 | 71,5 (60,7–77,1) [n=93] | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | terlemah: nata+kensei | 100 | 7 (6–8) | 5 | 0 / 94 / 6 | 43 (36,9–44,9) | 43 | ✗✓✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | gabungan 4 kombinasi | 100 | 5 (4–8) | 4 | 0,3 / 99,5 / 0,3 | 52,5 (43,1–73,4) [n=399] | 0,3 | ✗✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | terkuat: toma+nata+shiori | 100 | 4,5 (3–6) | 3 | 0 / 100 / 0 | 58 (49,2–71,4) | 0 | ✗✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | terlemah: toma+nata+kensei | 100 | 6 (5–8) | 4 | 0 / 100 / 0 | 44,8 (42,2–51,2) | 0 | ✗✓✓ |
| boss_l10 Alpha Padang | P-L10a | 1 | solo | 100 | 6 (5–7) | 5 | 0 / 89 / 11 | 45,6 (38,5–45,9) | 0 | ✗✓✓ |
| boss_l10 Alpha Padang | P-L10a | 2 | gabungan 4 kombinasi | 100 | 10 (8–12) | 5 | 6,8 / 92,8 / 0,5 | 60,7 (52–71,5) [n=373] | 84,3 | ✗✗✗ |
| boss_l10 Alpha Padang | P-L10a | 2 | terkuat: toma | 100 | 8 (7–10) | 4 | 0 / 98 / 2 | 55,9 (49,6–63,9) | 95 | ✗✓✗ |
| boss_l10 Alpha Padang | P-L10a | 2 | terlemah: kensei | 100 | 12 (10–13) | 6 | 0 / 100 / 0 | 63,6 (54,1–73,2) | 100 | ✗✗✗ |
| boss_l10 Alpha Padang | P-L10a | 3 | gabungan 6 kombinasi | 100 | 10 (8–13) | 5 | 5,2 / 94,2 / 0,7 | 57,8 (46,8–76,3) [n=569] | 23,5 | ✗✓✗ |
| boss_l10 Alpha Padang | P-L10a | 3 | terkuat: toma+shiori | 100 | 8 (6–10) | 4 | 0 / 100 / 0 | 60,9 (49,8–76,3) | 90 | ✗✗✗ |
| boss_l10 Alpha Padang | P-L10a | 3 | terlemah: nata+kensei | 100 | 13 (12–16) | 7 | 0 / 100 / 0 | 53,9 (46,8–57,3) | 51 | ✗✓✗ |
| boss_l10 Alpha Padang | P-L10a | 4 | gabungan 4 kombinasi | 100 | 10 (8–12) | 5 | 1,8 / 98,3 / 0 | 59,6 (47,1–81,8) [n=393] | 1 | ✗✓✓ |
| boss_l10 Alpha Padang | P-L10a | 4 | terkuat: toma+nata+shiori | 100 | 9 (7–11) | 5 | 0 / 100 / 0 | 60,1 (51,1–71,6) | 0 | ✗✗✓ |
| boss_l10 Alpha Padang | P-L10a | 4 | terlemah: nata+shiori+kensei | 100 | 11 (9–13) | 5 | 7 / 93 / 0 | 74,7 (63,4–88,3) [n=93] | 4 | ✗✗✓ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | solo | 100 | 2 (2–2) | 2 | 42 / 58 / 0 | 43,4 (43–60,5) [n=58] | 0 | ✗✓✓ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | solo | 100 | 2 (2–3) | 2 | 58 / 42 / 0 | 60,2 (43,1–60,5) [n=42] | 0 | ✗✗✓ |
| Kepala Penjarah Lv9 (floor_7) | P-L5a | 1 | solo | 100 | 3 (2–4) | 3 | 0 / 96 / 4 | 43,1 (33,6–43,5) | 0 | ✗✓✓ |
| Kepala Penjarah Lv9 (floor_7) | P-L5b | 1 | solo | 100 | 3 (3–5) | 3 | 0 / 97 / 3 | 43,2 (33,7–60,1) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | solo | 100 | 5 (4–6) | 5 | 0 / 94 / 6 | 45,8 (38,8–55,9) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | solo | 100 | 5 (4–7) | 4 | 6 / 93 / 1 | 55,6 (45,5–71,4) [n=94] | 0 | ✗✓✓ |

### Jejak pencarian (30 laga per kondisi)

| Tingkat | Damage Sora | Break dasar | HP tambahan | z | Sasaran tercapai | Jarak |
|---|---|---|---|---|---|---|
| mini bos | 1 | 3 | 1 | 0 | 25/54 | 21,6 |
| mini bos | 1 | 4 | 1 | 0 | 25/54 | 20,3 |
| mini bos | 1 | 5 | 1 | 0 | 18/54 | 26,8 |
| mini bos | 1 | 6 | 1 | 0 | 13/54 | 27,7 |
| Extra Boss | 1 | 3 | 1 | 0 | 11/24 | 17,8 |
| Extra Boss | 1 | 4 | 1 | 0 | 8/24 | 18,5 |
| Extra Boss | 1 | 5 | 1 | 0 | 5/24 | 21,2 |
| Extra Boss | 1 | 6 | 1 | 0 | 5/24 | 22,3 |
| Bos Labirin | 1 | 3 | 1 | 0 | 2/12 | 11,9 |
| Bos Labirin | 1 | 4 | 1 | 0 | 5/12 | 10,9 |
| Bos Labirin | 1 | 5 | 1 | 0 | 6/12 | 11 |
| Bos Labirin | 1 | 6 | 1 | 0 | 5/12 | 10,6 |
| mini bos | 1 | 3 | 1 | 0 | 23/54 | 21,6 |
| mini bos | 1 | 4 | 1 | 0 | 24/54 | 20,1 |
| mini bos | 1 | 5 | 1 | 0 | 20/54 | 25,3 |
| mini bos | 1 | 6 | 1 | 0 | 14/54 | 26,1 |
| Extra Boss | 1 | 3 | 1 | 0 | 11/24 | 18,1 |
| Extra Boss | 1 | 4 | 1 | 0 | 9/24 | 17,9 |
| Extra Boss | 1 | 5 | 1 | 0 | 6/24 | 21,1 |
| Extra Boss | 1 | 6 | 1 | 0 | 5/24 | 22,1 |
| Bos Labirin | 1 | 3 | 1 | 0 | 2/12 | 12,1 |
| Bos Labirin | 1 | 4 | 1 | 0 | 5/12 | 11,1 |
| Bos Labirin | 1 | 5 | 1 | 0 | 6/12 | 11 |
| Bos Labirin | 1 | 6 | 1 | 0 | 5/12 | 10,6 |
| mini bos | 0,9 | 3 | 1 | 0 | 25/54 | 21,9 |
| mini bos | 0,9 | 4 | 1 | 0 | 25/54 | 19,6 |
| mini bos | 0,9 | 5 | 1 | 0 | 20/54 | 24,3 |
| mini bos | 0,9 | 6 | 1 | 0 | 15/54 | 25 |
| Extra Boss | 0,9 | 3 | 1 | 0 | 10/24 | 18,3 |
| Extra Boss | 0,9 | 4 | 1 | 0 | 9/24 | 17,9 |
| Extra Boss | 0,9 | 5 | 1 | 0 | 6/24 | 21 |
| Extra Boss | 0,9 | 6 | 1 | 0 | 5/24 | 21,8 |
| Bos Labirin | 0,9 | 3 | 1 | 0 | 2/12 | 12,1 |
| Bos Labirin | 0,9 | 4 | 1 | 0 | 5/12 | 11,1 |
| Bos Labirin | 0,9 | 5 | 1 | 0 | 6/12 | 10,7 |
| Bos Labirin | 0,9 | 6 | 1 | 0 | 6/12 | 10,2 |
| mini bos | 1 | 3 | 1,1 | 0 | 25/54 | 21,4 |
| mini bos | 1 | 4 | 1,1 | 0 | 25/54 | 19,9 |
| mini bos | 1 | 5 | 1,1 | 0 | 21/54 | 23,6 |
| mini bos | 1 | 6 | 1,1 | 0 | 15/54 | 24,5 |
| mini bos | 1 | 3 | 1,2 | 0 | 24/54 | 19,4 |
| mini bos | 1 | 4 | 1,2 | 0 | 26/54 | 16,9 |
| mini bos | 1 | 5 | 1,2 | 0 | 24/54 | 20,7 |
| mini bos | 1 | 6 | 1,2 | 0 | 17/54 | 23,5 |
| mini bos | 1 | 3 | 1,3 | 0 | 24/54 | 18,8 |
| mini bos | 1 | 4 | 1,3 | 0 | 30/54 | 16,4 |
| mini bos | 1 | 5 | 1,3 | 0 | 27/54 | 17,8 |
| mini bos | 1 | 6 | 1,3 | 0 | 21/54 | 19,2 |
| mini bos | 1 | 3 | 1,3 | 0,1 | 26/54 | 17,4 |
| mini bos | 1 | 4 | 1,3 | 0,1 | 31/54 | 14,9 |
| mini bos | 1 | 5 | 1,3 | 0,1 | 27/54 | 15,6 |
| mini bos | 1 | 6 | 1,3 | 0,1 | 23/54 | 17,6 |
| mini bos | 1 | 3 | 1,3 | 0,2 | 27/54 | 16,9 |
| mini bos | 1 | 4 | 1,3 | 0,2 | 32/54 | 13,7 |
| mini bos | 1 | 5 | 1,3 | 0,2 | 28/54 | 14 |
| mini bos | 1 | 6 | 1,3 | 0,2 | 30/54 | 15,8 |
| mini bos | 1 | 3 | 1,3 | 0,3 | 22/54 | 18,5 |
| mini bos | 1 | 4 | 1,3 | 0,3 | 30/54 | 14,9 |
| mini bos | 1 | 5 | 1,3 | 0,3 | 30/54 | 13,2 |
| mini bos | 1 | 6 | 1,3 | 0,3 | 31/54 | 15,3 |
| Extra Boss | 1 | 3 | 1,1 | 0 | 10/24 | 17,8 |
| Extra Boss | 1 | 4 | 1,1 | 0 | 10/24 | 17,9 |
| Extra Boss | 1 | 5 | 1,1 | 0 | 6/24 | 19,7 |
| Extra Boss | 1 | 6 | 1,1 | 0 | 5/24 | 21,2 |
| Extra Boss | 1 | 3 | 1,2 | 0 | 7/24 | 17,9 |
| Extra Boss | 1 | 4 | 1,2 | 0 | 9/24 | 18,2 |
| Extra Boss | 1 | 5 | 1,2 | 0 | 7/24 | 17,7 |
| Extra Boss | 1 | 6 | 1,2 | 0 | 5/24 | 19,1 |
| Extra Boss | 1 | 3 | 1,3 | 0 | 7/24 | 18,1 |
| Extra Boss | 1 | 4 | 1,3 | 0 | 9/24 | 17,8 |
| Extra Boss | 1 | 5 | 1,3 | 0 | 7/24 | 16,9 |
| Extra Boss | 1 | 6 | 1,3 | 0 | 5/24 | 17,8 |
| Extra Boss | 1 | 3 | 1 | 0,1 | 10/24 | 17,9 |
| Extra Boss | 1 | 4 | 1 | 0,1 | 10/24 | 18 |
| Extra Boss | 1 | 5 | 1 | 0,1 | 6/24 | 19,4 |
| Extra Boss | 1 | 6 | 1 | 0,1 | 5/24 | 20,9 |
| Extra Boss | 1 | 3 | 1 | 0,2 | 7/24 | 18 |
| Extra Boss | 1 | 4 | 1 | 0,2 | 9/24 | 18,1 |
| Extra Boss | 1 | 5 | 1 | 0,2 | 7/24 | 17,5 |
| Extra Boss | 1 | 6 | 1 | 0,2 | 5/24 | 18,8 |
| Extra Boss | 1 | 3 | 1 | 0,3 | 7/24 | 17,2 |
| Extra Boss | 1 | 4 | 1 | 0,3 | 9/24 | 16,7 |
| Extra Boss | 1 | 5 | 1 | 0,3 | 9/24 | 15,5 |
| Extra Boss | 1 | 6 | 1 | 0,3 | 5/24 | 16,2 |
| Bos Labirin | 1 | 3 | 1,1 | 0 | 2/12 | 12 |
| Bos Labirin | 1 | 4 | 1,1 | 0 | 3/12 | 11 |
| Bos Labirin | 1 | 5 | 1,1 | 0 | 6/12 | 10,5 |
| Bos Labirin | 1 | 6 | 1,1 | 0 | 6/12 | 10,1 |
| Bos Labirin | 1 | 3 | 1,2 | 0 | 2/12 | 11,3 |
| Bos Labirin | 1 | 4 | 1,2 | 0 | 2/12 | 10,4 |
| Bos Labirin | 1 | 5 | 1,2 | 0 | 6/12 | 9,7 |
| Bos Labirin | 1 | 6 | 1,2 | 0 | 6/12 | 9,5 |
| Bos Labirin | 1 | 3 | 1,3 | 0 | 2/12 | 11,2 |
| Bos Labirin | 1 | 4 | 1,3 | 0 | 2/12 | 10,6 |
| Bos Labirin | 1 | 5 | 1,3 | 0 | 5/12 | 9,6 |
| Bos Labirin | 1 | 6 | 1,3 | 0 | 5/12 | 9,2 |
| Bos Labirin | 1 | 3 | 1,2 | 0,1 | 2/12 | 11,4 |
| Bos Labirin | 1 | 4 | 1,2 | 0,1 | 2/12 | 10,5 |
| Bos Labirin | 1 | 5 | 1,2 | 0,1 | 3/12 | 9,5 |
| Bos Labirin | 1 | 6 | 1,2 | 0,1 | 5/12 | 8,9 |
| Bos Labirin | 1 | 3 | 1,2 | 0,2 | 2/12 | 10,9 |
| Bos Labirin | 1 | 4 | 1,2 | 0,2 | 1/12 | 10,4 |
| Bos Labirin | 1 | 5 | 1,2 | 0,2 | 3/12 | 8,7 |
| Bos Labirin | 1 | 6 | 1,2 | 0,2 | 4/12 | 8,2 |
| Bos Labirin | 1 | 3 | 1,2 | 0,3 | 4/12 | 10,9 |
| Bos Labirin | 1 | 4 | 1,2 | 0,3 | 4/12 | 10,3 |
| Bos Labirin | 1 | 5 | 1,2 | 0,3 | 4/12 | 9,4 |
| Bos Labirin | 1 | 6 | 1,2 | 0,3 | 7/12 | 8,6 |

### Berkas dan cara menjalankan

Semua di `tests/` (cabang `claude/sim-rz18b`):

| Berkas | Isi |
|---|---|
| `sim_rz18b.js` | penggerak: kait `PATCHES`, server uji, kondisi, pencarian |
| `sim_rz18b_halaman.js` | kode di halaman: aturan V2 (`window.__SIM`), profil, kebijakan, satu laga |
| `sim_rz18b_uji.js` | uji kait (V0 = asli, aturan V2) |
| `sim_rz18b_tabel.js` | penyusun `sim_rz18b_out/tabel.md` |
| `sim_rz18b_laporan.js` | penyusun laporan ini dari `SIM-RZ18b-laporan.src.md` + tabel |
| `sim_rz18b_out/*.json` | hasil mentah: `banding` (V0 vs V2 awal), `cari` (jejak), `pilih` (uji ulang damage), `akhir` (V0 vs terpilih), `maks` (tuas di batas), `diag_slot2` (diagnosa), `terpilih` |

```
node tests/sim_rz18b_uji.js           # uji kait
node tests/sim_rz18b.js banding 100   # V0 vs V2 awal
node tests/sim_rz18b.js cari 30       # pencarian Bagian D -> terpilih.json
node tests/sim_rz18b.js pilih 100     # uji ulang damage Sora 1,00 vs 0,90
node tests/sim_rz18b.js akhir 100     # V0 vs terpilih
node tests/sim_rz18b.js maks 100      # semua tuas di batas
node tests/sim_rz18b.js diag 100      # diagnosa 2 slot untuk regu 2 anggota
node tests/sim_rz18b_tabel.js && node tests/sim_rz18b_laporan.js
```

Waktu jalan di mesin uji (4 halaman Chromium): banding 12 menit, cari 60 menit, pilih 16 menit, akhir 13 menit, maks 11 menit.
