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

{{SEC:## Hasil V2 terpilih}}

**Aturan sekarang (V0) → V2 terpilih, gabungan semua kombinasi** (100 laga per kombinasi, profil dan benih sama). Tabel lengkap V0 per kombinasi ada di lampiran.

{{FILE:ringkas.md}}

## 4. Bahaya (V2 terpilih)

{{SEC:## Bahaya (V2 terpilih)}}

Catatan:
- Tidak ada laga dengan Sora tumbang di V0, V2 terpilih, maupun saat semua tuas di batas. Companion KO hanya muncul di Alpha Padang 3 anggota: 0,2% laga (terpilih) dan 0,3% (tuas di batas).
- Median damage sering 0 karena tangkis 85% per ketukan menahan seluruh jurus.
- Di V2, damage pindah dari Sora ke companion karena target SINGLE kini rata. Contoh Ksatria Penjaga 2 anggota: companion 29–58 per laga, di V0 0. Untuk Alpha Padang 2 anggota, Sora menerima 73 di V2 vs 34 di V0, karena laganya 2× lebih panjang.
- Damage terbesar ada di Alpha Padang solo: median 90, p90 182 dari 364 HP. Sisa HP Sora p10 = 182.

## 5. Porsi target per anggota: aturan sekarang vs V2

{{SEC:## Porsi target}}

- **Sasaran "Sora 20–30% SINGLE dengan 4 anggota hidup" tercapai di semua lawan: 24,8–26,5%** (n = 1054–3454 serangan SINGLE). Aturan sekarang memberi 71,2–75,4%.
- Pengaman beruntun bekerja: tidak ada anggota yang jadi sasaran SINGLE lebih dari 2 kali beruntun. Di V0 sampai 8 kali beruntun (Alpha Padang 2 anggota).
- RANDOM per ketukan memang sudah rata di kedua aturan (Sora 25–27% dengan 4 anggota).
- Pada 2 dan 3 anggota porsi Sora ±50% (49,8–52,9) dan 31,5–34,7%, sesuai undian rata (½ dan ⅓) plus pengaman beruntun.

## 6. Pengaman mob: aturan sekarang vs V2

{{SEC:## Pengaman mob}}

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

{{FILE:diag.md}}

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

{{FILE:maks.md}}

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

{{SEC:## Stat lawan}}

(HP V2 = skala regu kode × HP tambahan terpilih; mini bos ×1,30, Bos Labirin ×1,20.)

### Hasil V0 (aturan sekarang) per kombinasi

{{SEC:## Hasil aturan sekarang (V0)}}

### Bahaya V0

{{SEC:## Bahaya (V0)}}

### Giliran bos hilang per sumber dan sumber damage (V2 terpilih)

Persen token giliran bos. "Slot bangkit hilang" = giliran yang dipakai untuk bangkit dari Broken. Solo Tempo tidak menggeser token bos (≈13% analitik, tidak dihitung).

{{SEC:## Giliran bos hilang dan sumber damage (V2 terpilih)}}

### V2 dengan angka awal (Break dasar 4/5/6, damage 1,00, HP ×1,00, z 0)

{{SEC:## V2 angka awal}}

### Jejak pencarian (30 laga per kondisi)

{{SEC:## Jejak pencarian}}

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
