# SIM-RZ18c: simulasi penutup RZ-18 (aturan V3)

Build acuan: HEAD `756e066` (v3.8-38), sama dengan SIM-RZ18b.

Simulasi ini hanya membaca kode game:
- `js/*`, `index.html`, `sw.js`, `data_master.js` dan BUILD tidak diubah.
- Kait `tempur.js` sama persis dengan SIM-RZ18b. Kait dipasang di salinan di memori server uji.
- Aturan V3 dipasang di `tests/sim_rz18c_halaman.js` (`params.v3`).

Skrip baru `tests/sim_rz18c*.js` diturunkan dari `tests/sim_rz18b*.js` (cabang `claude/sim-rz18b`). Skrip lama tidak diubah.

## Ringkasan

- **Angka terpilih** (pengali damage Sora tetap ×1,00):

  | Tingkat | Break dasar | HP tambahan | z |
  |---|---|---|---|
  | Mini bos | **4** | **×1,30** | **0,20** |
  | Extra Boss | **5** | **×1,20** | **0,30** |
  | Bos Labirin | **7** | **×1,10** | **0,30** |

  - Break per 1/2/3/4 anggota: mini bos 4/6/8/10, Extra Boss 5/8/10/13, Bos Labirin 7/11/14/18.
  - Slot 2/2/3/3.
- **Tercapai:**
  - eboss_l5: 9–12 aksi di 5 dari 6 kelompok.
  - Mini bos regu 3–4 anggota: 8–11 aksi.
  - Bos Labirin 3–4 anggota: 16 aksi.
  - Penjaga Batu Lonceng Lv9 solo: 7–8 aksi.
  - Broken pertama 35–60% di semua Extra Boss, Bos Labirin, dan Penjaga pintu D5.
  - Tidak pernah lebih dari 2 Broken.
  - Porsi SINGLE Sora dengan 4 anggota 25,4–26,4%.
  - Pengaman mob lolos: median giliran Sora tidak naik di 16 kondisi.
  - Menang 100%. Sora tidak pernah tumbang, companion tidak pernah KO.
- **Tidak tercapai:**
  1. **3+ aksi bos beruntun pada regu 3 anggota: 11–46% laga, di semua lawan.**
     - Masalah SIM-RZ18b pindah dari regu 2 ke regu 3: 3 slot melawan 3 anggota.
     - Regu 2 anggota kini 0–3,8%.
     - Diagnosa 2 slot untuk regu 3 membuatnya 0%, tetapi aksi bos turun 2–4.
     - Sebagian regu 4 juga lewat batas: Bos Labirin 17,5%, Extra Boss P-L5b 11,5%, Ksatria Penjaga 5,8%.
     - Angka per kombinasi sangat bervariasi, 0–98%. Yang tertinggi hampir selalu regu yang memuat Nata dan Kensei sekaligus (SPD 102–106, hampir sama).
  2. **Regu 2 anggota terlalu pendek di tiga lawan:**
     - Penjaga pintu D5: 6 aksi, sasaran 8–11.
     - Bos Labirin: 12, sasaran 16–20.
     - eboss_l5 P-L5b: 8, sasaran 9–12.
     - Dengan HP ×1,30 dan z 0,30 sekaligus pun Penjaga D5 tetap 6–7 dan Bos Labirin 14.
  3. **Kepala Penjarah solo (Lv5 dan Lv9): 3–5 aksi, sasaran 6–9.** Sora menyelesaikannya dalam 3–5 giliran. Di batas tuas paling banyak 4–7.
  4. **Broken pertama terlalu awal di Lv9–Lv10: 28–34%.** Kelompoknya Ksatria Penjaga regu, Kepala Penjarah Lv9, dan Penjaga Lv9 P-L5a. Satu Break dasar untuk semua mini bos tidak cukup: Break 5 memperbaiki Lv10 (39%), tetapi Penjaga D5 jadi 60–72%.
- **Tuas paling berpengaruh:**
  - Panjang laga: z, lalu HP.
  - Waktu Broken pertama: Break dasar.
  - 3+ beruntun: tidak ada tuas yang menolong. Penentunya slot terhadap jumlah anggota dan susunan SPD regu.

## 0. Cara kerja

**Mesin** sama dengan SIM-RZ18b:
- Game sungguhan berjalan di Chromium tanpa layar (Playwright).
- Profil dibangun lewat API `Sistem`, tempur lewat `Tempur.start` dan `Tempur._test`.
- Phase Gate aktif.
- eboss_l5 lewat jalur naskah (tanpa Support Gauge). boss_l10 lewat jalur objek BOSS peta (dengan assist_squad).
- RNG mesin dan RNG kebijakan berbenih tetap per laga. V0 dan V3 memakai benih yang sama.
- 100 laga per kondisi.

**Aturan V3** = semua aturan V2 SIM-RZ18b, kecuali enam perubahan:

| Butir V3 | Cara dipasang |
|---|---|
| 1. Slot | `scaleBS`: 2 slot untuk 1–2 anggota, 3 untuk 3–4. Berlaku untuk MINI_BOSS (duelist juga ber-tier MINI_BOSS, `tempur.js:544`), EXTRA_BOSS, LABYRINTH_BOSS. |
| 2. Wajib companion | Penjaga pintu D5 (`mon_z1_sentinel` MINI_BOSS Lv5), eboss_l5, Ksatria Penjaga L10 (proksi `mon_z1_sentinel` MINI_BOSS Lv10), boss_l10: hanya 2/3/4 anggota, semua kombinasi companion. |
| 3. Damage Sora | ×1,00 tetap. |
| 4. Tidak menumpuk | `allowAvShift` berlaku untuk semua pelaku, Sora juga, termasuk bonus Perfect Pengendali Jarak. Satu musuh hanya bisa dimundurkan sekali sampai giliran musuh itu berikutnya. Penurunan SPD sudah tidak menumpuk di kode (lihat di bawah). |
| 5. Break dasar | Rentang pencarian: mini bos 4–6, Extra Boss 3–6, Bos Labirin 4–8. Break = dasar × 1 / 1,55 / 2,05 / 2,50, dibulatkan. |
| 6. Sasaran | Median aksi bos per laga per lawan (tabel bagian 2). Ditambah: Broken pertama 35–60%, maksimal 2 Broken, 3+ beruntun ≤ 5%. |

Catatan butir 4:
- **Penurunan SPD:** `applyBuff` memberi semua debuff negatif satu stat tag yang sama (`std_n`). Debuff baru hanya menyegarkan yang lama, tidak menumpuk (`tempur.js:1311-1326`). Ini lebih ketat dari "skill yang sama". Tidak ada pelaku di simulasi yang punya skill penurun SPD: `aoi_smoke`, `kite_snare`, `bento_u_key` milik companion lain.
- **Dorongan Broken 15%** (V2 butir 3) adalah efek Broken, bukan efek skill, jadi tidak ikut dikunci. Ini tafsiran simulasi. Lihat janggal no. 3.
- **Ukuran dampak:** pergeseran yang ditolak hanya 0–0,5 per laga, dari Sora 0–0,2. Kolom "Mundur ditolak" di lampiran.

**Uji kait** (`node tests/sim_rz18c_uji.js`): semua lulus.
- **V0 berkait = `tempur.js` asli.** Penimpa dimatikan, dibandingkan dengan `tempur.js` tanpa kait di 10 kondisi × 8 laga. Urutan giliran, menang, giliran Sora, aksi bos, dan HP akhir identik.
- **V3:**
  - Slot [2, 2, 3, 3].
  - Pengendali Jarak Perfect dua kali berturut-turut: semua token mundur 25%, lalu 0%. Sesudah giliran musuh: 25% lagi.
  - Nata lalu Sora: 15%, lalu 0%.
  - Pembanding V2 (Sora tidak terkunci): 25%, lalu 25%.
- **Semua uji V2 SIM-RZ18b tetap lulus:** Break dari efek BREAK saja, kebal sesudah Broken ke-2, dorongan satu token, Solo Tempo, undian SINGLE rata dan pengaman beruntun, data dipulihkan.

**Profil, set skill, companion, kebijakan main** sama dengan SIM-RZ18b:
- P-L5a: Lv8, MIGHT 16 / AGI 15, SPD 129.
- P-L5b: Lv8, MIGHT 26 / AGI 5, SPD 107.
- P-L10a: Lv11, SPD 142.
- Companion Lv7 (L5) / Lv9 (L10), gear Uncommon / Rare.
- Tangkis 85% per ketukan. QTE 50% Perfect.

SPD party:

| Profil | Sora | Toma | Nata | Shiori | Kensei |
|---|---|---|---|---|---|
| P-L5a | 129 | 119 | 104 | 141 | 102 |
| P-L5b | 107 | 119 | 104 | 141 | 102 |
| P-L10a | 142 | 126 | 106 | 152 | 104 |

**Lawan solo:**
- Kepala Penjarah Lv5 (`md_z1_1`).
- Kepala Penjarah Lv9 "floor_7": proksi `mon_z1_raider_chief` MINI_BOSS Lv9. Di data, lantai 7 dijaga Penjaga Batu Lonceng (janggal SIM-RZ18b no. 7).
- Penjaga Batu Lonceng Lv9 (`md_z1_2`).
- Masing-masing dengan P-L5a dan P-L5b.

**Pencarian angka** (`node tests/sim_rz18c.js cari 30`):
- Kisi penuh per tingkat: Break dasar (rentang V3) × HP {1,00; 1,10; 1,20; 1,30} × z {0; 0,10; 0,20; 0,30}, 30 laga per kondisi.
- Nilai satu titik = jumlah sasaran tercapai di semua kelompok tingkat itu. Kelompok = lawan × profil × ukuran regu. Jumlahnya: mini bos 15, Extra Boss 6, Bos Labirin 3.
- Tiap kelompok punya 4 sasaran: aksi bos, Broken pertama, 3+ beruntun, ≤ 2 Broken. Pemecah seri: jarak ke sasaran.
- **Pilihan bertahap sesuai urutan kartu:**
  1. Break dasar (HP 1, z 0).
  2. HP × Break.
  3. z × Break, dengan HP dari tahap 2.
- Mini bos: pilihan bertahap = terbaik di kisi.
- Extra Boss dan Bos Labirin: terbaik-kisi seri dalam jumlah sasaran dengan pilihan bertahap, tetapi jaraknya lebih kecil. Keduanya diuji ulang dengan 100 laga (`pilih`); terbaik-kisi menang:
  - Extra Boss: 20 vs 19 sasaran.
  - Bos Labirin: 9 = 9, jarak 2,73 vs 2,80.
- Perbedaannya hanya di HP: Extra Boss ×1,20 bukan ×1,30, Bos Labirin ×1,10 + z 0,30 bukan ×1,30 + z 0,20.

**Definisi kolom** sama dengan SIM-RZ18b:
- **Aksi bos:** giliran bos yang dipakai bertindak, termasuk mengisi Telegraph. Slot hilang karena Broken tidak dihitung.
- **Broken pertama:** waktu CTB saat Broken pertama ÷ waktu CTB seluruh laga.
- **3+ beruntun:** % laga dengan ≥ 3 aksi bos berturut-turut tanpa giliran anggota di antaranya. Slot hilang diabaikan.
- **Gabungan:** semua kombinasi companion digabung. Terkuat/terlemah = kombinasi dengan median aksi bos terkecil/terbesar.

## 1. Angka terpilih per tingkat

| Tingkat | Break dasar (SOLO) | Break 1 / 2 / 3 / 4 anggota | Pengali HP tambahan | Zirah z | Slot 1 / 2 / 3 / 4 anggota |
|---|---|---|---|---|---|
| mini bos | **4** | 4 / 6 / 8 / 10 | **×1,30** | **0,20** | 2 / 2 / 3 / 3 |
| Extra Boss | **5** | 5 / 8 / 10 / 13 | **×1,20** | **0,30** | 2 / 2 / 3 / 3 |
| Bos Labirin | **7** | 7 / 11 / 14 / 18 | **×1,10** | **0,30** | 2 / 2 / 3 / 3 |

- Pengali damage Sora ×1,00 (tetap, V3 butir 3).
- HP = HP dasar × pengali regu dari kode (1 / 1,55 / 2,05 / 2,50) × HP tambahan.
- z hanya berlaku selama bos belum Broken.

Stat lawan per ukuran regu (aturan sekarang vs V3) ada di lampiran.

**Jalan pencarian** (30 laga; baris terakhir per tingkat = terbaik di kisi):

| Tingkat | Tahap | Break | HP | z | Sasaran tercapai | Jarak |
|---|---|---|---|---|---|---|
| mini bos | Break | 4 | 1 | 0 | 37/60 | 11,6 |
| mini bos | HP | 4 | 1,3 | 0 | 43/60 | 7,8 |
| mini bos | z | 4 | 1,3 | 0,2 | 45/60 | 5 |
| mini bos | terbaik di kisi | 4 | 1,3 | 0,2 | 45/60 | 5 |
| Extra Boss | Break | 3 | 1 | 0 | 15/24 | 6,1 |
| Extra Boss | HP | 4 | 1,3 | 0 | 17/24 | 4,4 |
| Extra Boss | z | 5 | 1,3 | 0,3 | 20/24 | 3,8 |
| Extra Boss | terbaik di kisi | 5 | 1,2 | 0,3 | 20/24 | 3,5 |
| Bos Labirin | Break | 6 | 1 | 0 | 8/12 | 4,9 |
| Bos Labirin | HP | 6 | 1,3 | 0 | 8/12 | 3,7 |
| Bos Labirin | z | 7 | 1,3 | 0,2 | 9/12 | 2,7 |
| Bos Labirin | terbaik di kisi | 7 | 1,1 | 0,3 | 9/12 | 2,6 |

## 2. Hasil per lawan × ukuran regu × profil (V3 terpilih, 100 laga per kombinasi)

Kolom "aksi·Broken·beruntun": ✓/✗ untuk sasaran aksi bos, Broken pertama 35–60%, dan 3+ beruntun ≤ 5%. Sasaran maksimal 2 Broken tercapai di semua kelompok (kolom Broken 3+ selalu 0).

| Lawan | Profil | Anggota | Menang % | Aksi bos median (p10–p90) | Sasaran | Giliran Sora | Broken 0/1/2 % | Broken pertama % laga | % 3+ beruntun | aksi·Broken·beruntun |
|---|---|---|---|---|---|---|---|---|---|---|
| Penjaga pintu D5 | P-L5a | 2 | 100 | **6** (4–8) | 8–11 | 5 | 0/79,5/20,5 | 45,6 | 0 | ✗✓✓ |
| Penjaga pintu D5 | P-L5a | 3 | 100 | **8** (6–10) | 8–11 | 4 | 0/85,3/14,7 | 47,9 | 14,3 | ✓✓✗ |
| Penjaga pintu D5 | P-L5a | 4 | 100 | **8** (6–9) | 8–11 | 4 | 0/80,8/19,3 | 47,1 | 0,3 | ✓✓✓ |
| Penjaga pintu D5 | P-L5b | 2 | 100 | **6** (5–8) | 8–11 | 4 | 0/85,3/14,8 | 54,6 | 0 | ✗✓✓ |
| Penjaga pintu D5 | P-L5b | 3 | 100 | **8** (6–11) | 8–11 | 4 | 0/85,5/14,5 | 49,7 | 13,2 | ✓✓✗ |
| Penjaga pintu D5 | P-L5b | 4 | 100 | **8** (6–10) | 8–11 | 4 | 0/83/17 | 44,1 | 3,5 | ✓✓✓ |
| Ksatria Penjaga L10 | P-L10a | 2 | 100 | **8** (6–11) | 8–11 | 7 | 0/28,5/71,5 | 29,6 | 0 | ✓✗✓ |
| Ksatria Penjaga L10 | P-L10a | 3 | 100 | **11** (8–14) | 8–11 | 6 | 0/32,2/67,8 | 33,6 | 11,2 | ✓✗✗ |
| Ksatria Penjaga L10 | P-L10a | 4 | 100 | **10** (8–13) | 8–11 | 6 | 0/35,3/64,8 | 33,6 | 5,8 | ✓✗✗ |
| Kepala Penjarah Lv5 | P-L5a | 1 | 100 | **4** (2–4) | 6–9 | 3 | 0/91/9 | 43 | 0 | ✗✓✓ |
| Kepala Penjarah Lv5 | P-L5b | 1 | 100 | **3** (3–5) | 6–9 | 3 | 0/98/2 | 43,1 | 0 | ✗✓✓ |
| Kepala Penjarah Lv9 | P-L5a | 1 | 100 | **4** (4–6) | 6–9 | 5 | 0/30/70 | 27,8 | 0 | ✗✗✓ |
| Kepala Penjarah Lv9 | P-L5b | 1 | 100 | **5** (5–6) | 6–9 | 4 | 0/60/40 | 33,6 | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv9 | P-L5a | 1 | 100 | **7** (6–9) | 6–9 | 7 | 0/25/75 | 33,6 | 0 | ✓✗✓ |
| Penjaga Batu Lonceng Lv9 | P-L5b | 1 | 100 | **8** (6–10) | 6–9 | 6 | 0/46/54 | 38,6 | 0 | ✓✓✓ |
| eboss_l5 | P-L5a | 2 | 100 | **9** (6–11) | 9–12 | 7 | 0/46,3/53,8 | 37,1 | 0 | ✓✓✓ |
| eboss_l5 | P-L5a | 3 | 100 | **11** (9–15) | 9–12 | 6 | 0/65,2/34,8 | 45,6 | 45,8 | ✓✓✗ |
| eboss_l5 | P-L5a | 4 | 100 | **11** (10–15) | 9–12 | 5 | 0/95,3/4,8 | 46,7 | 4 | ✓✓✓ |
| eboss_l5 | P-L5b | 2 | 100 | **8** (6–10) | 9–12 | 5 | 0/76/24 | 45,7 | 3,8 | ✗✓✓ |
| eboss_l5 | P-L5b | 3 | 100 | **12** (9–15) | 9–12 | 5 | 0/75,7/24,3 | 46 | 26 | ✓✓✗ |
| eboss_l5 | P-L5b | 4 | 100 | **11** (10–14) | 9–12 | 5 | 0/91/9 | 50,3 | 11,5 | ✓✓✗ |
| boss_l10 | P-L10a | 2 | 100 | **12** (9–15) | 16–20 | 9 | 0/57,3/42,8 | 43,6 | 0 | ✗✓✓ |
| boss_l10 | P-L10a | 3 | 100 | **16** (13–21) | 16–20 | 7 | 0/72,2/27,8 | 47,3 | 31 | ✓✓✗ |
| boss_l10 | P-L10a | 4 | 100 | **16** (13–19) | 16–20 | 8 | 0/85,3/14,8 | 49,5 | 17,5 | ✓✓✗ |

Gabungan dengan kombinasi terkuat dan terlemah ada di lampiran "Hasil V3 terpilih"; semua kombinasi di "Hasil V3 per kombinasi".

**Aturan sekarang (V0) → V3, gabungan:**

| Lawan | Profil | Anggota | Aksi bos: sekarang → V3 | Broken pertama %: sekarang → V3 | Broken 0/1/2(/3+): sekarang → V3 | % 3+ beruntun: sekarang → V3 | Giliran Sora: sekarang → V3 |
|---|---|---|---|---|---|---|---|
| Penjaga pintu D5 | P-L5a | 2 | 2 → **6** | 18,3 → 45,6 | 0/37/59/4 → 0/79,5/20,5 | 0 → 0 | 3 → 5 |
| Penjaga pintu D5 | P-L5a | 3 | 2 → **8** | 18,2 → 47,9 | 0/10,8/84,7/4,5 → 0/85,3/14,7 | 0 → 14,3 | 3 → 4 |
| Penjaga pintu D5 | P-L5a | 4 | 2 → **8** | 19,6 → 47,1 | 0/9,5/85,3/5,3 → 0/80,8/19,3 | 0 → 0,3 | 3 → 4 |
| Penjaga pintu D5 | P-L5b | 2 | 3 → **6** | 20,1 → 54,6 | 0/44,3/53,8/2 → 0/85,3/14,8 | 0 → 0 | 3 → 4 |
| Penjaga pintu D5 | P-L5b | 3 | 2 → **8** | 20 → 49,7 | 0/29,7/64,3/6 → 0/85,5/14,5 | 0 → 13,2 | 3 → 4 |
| Penjaga pintu D5 | P-L5b | 4 | 2 → **8** | 20,3 → 44,1 | 0/32,5/59,3/8,3 → 0/83/17 | 0 → 3,5 | 3 → 4 |
| Ksatria Penjaga L10 | P-L10a | 2 | 3 → **8** | 15 → 29,6 | 0/13,5/61/25,5 → 0/28,5/71,5 | 0 → 0 | 5 → 7 |
| Ksatria Penjaga L10 | P-L10a | 3 | 2 → **11** | 15 → 33,6 | 0/2/73,3/24,7 → 0/32,2/67,8 | 0 → 11,2 | 4 → 6 |
| Ksatria Penjaga L10 | P-L10a | 4 | 2 → **10** | 16,3 → 33,6 | 0/0,3/81,5/18,3 → 0/35,3/64,8 | 0 → 5,8 | 4 → 6 |
| Kepala Penjarah Lv5 | P-L5a | 1 | 2 → **4** | 47,2 → 43 | 0/92/8 → 0/91/9 | 0 → 0 | 3 → 3 |
| Kepala Penjarah Lv5 | P-L5b | 1 | 2 → **3** | 46,7 → 43,1 | 0/99/1 → 0/98/2 | 0 → 0 | 2 → 3 |
| Kepala Penjarah Lv9 | P-L5a | 1 | 4 → **4** | 29,8 → 27,8 | 0/47/50/3 → 0/30/70 | 0 → 0 | 5 → 5 |
| Kepala Penjarah Lv9 | P-L5b | 1 | 4 → **5** | 31,3 → 33,6 | 0/69/31 → 0/60/40 | 0 → 0 | 4 → 4 |
| Penjaga Batu Lonceng Lv9 | P-L5a | 1 | 4 → **7** | 23,5 → 33,6 | 0/15/68/17 → 0/25/75 | 0 → 0 | 6 → 7 |
| Penjaga Batu Lonceng Lv9 | P-L5b | 1 | 5 → **8** | 27,5 → 38,6 | 0/19/78/3 → 0/46/54 | 0 → 0 | 5 → 6 |
| eboss_l5 | P-L5a | 2 | 5 → **9** | 37,4 → 37,1 | 0/68,3/31,8 → 0/46,3/53,8 | 38,8 → 0 | 3 → 7 |
| eboss_l5 | P-L5a | 3 | 4 → **11** | 25,7 → 45,6 | 0/29,5/63,8/6,7 → 0/65,2/34,8 | 6,7 → 45,8 | 3 → 6 |
| eboss_l5 | P-L5a | 4 | 4 → **11** | 18,4 → 46,7 | 0/2,3/74,5/23,3 → 0/95,3/4,8 | 0 → 4 | 3 → 5 |
| eboss_l5 | P-L5b | 2 | 5 → **8** | 42,6 → 45,7 | 0/85,3/14,8 → 0/76/24 | 24 → 3,8 | 3 → 5 |
| eboss_l5 | P-L5b | 3 | 5 → **12** | 29,7 → 46 | 0/34/59,3/6,7 → 0/75,7/24,3 | 9,5 → 26 | 3 → 5 |
| eboss_l5 | P-L5b | 4 | 4 → **11** | 19,5 → 50,3 | 0/3,3/66,8/30 → 0/91/9 | 1 → 11,5 | 3 → 5 |
| boss_l10 | P-L10a | 2 | 8 → **12** | 30,7 → 43,6 | 0/13,3/79,5/7,2 → 0/57,3/42,8 | 71 → 0 | 5 → 9 |
| boss_l10 | P-L10a | 3 | 7 → **16** | 27,7 → 47,3 | 0/6,3/64,7/29 → 0/72,2/27,8 | 19,2 → 31 | 5 → 7 |
| boss_l10 | P-L10a | 4 | 6 → **16** | 21,4 → 49,5 | 0/1,8/44,8/53,5 → 0/85,3/14,8 | 0,8 → 17,5 | 5 → 8 |

Jumlah kelompok yang memenuhi sasaran:

| Tingkat (kelompok) | Aksi bos | Broken pertama 35–60% | 3+ beruntun ≤ 5% | ≤ 2 Broken |
|---|---|---|---|---|
| Mini bos (15): V3 terpilih / HP dan z di batas / V0 | 9 / 8 / 0 | 9 / 7 / 2 | 11 / 11 / 15 | 15 / 15 / 3 |
| Extra Boss (6) | 5 / 5 / 0 | 6 / 5 / 2 | 3 / 3 / 2 | 6 / 6 / 2 |
| Bos Labirin (3) | 2 / 2 / 0 | 3 / 3 / 0 | 1 / 1 / 1 | 3 / 3 / 0 |

## 3. Bahaya (V3 terpilih)

| Lawan | Profil | Anggota | Damage diterima / laga, median (p90): Sora · Toma · Nata · Shiori · Kensei | Sora tumbang % | Companion KO % | HP Sora sisa median (p10) / maks |
|---|---|---|---|---|---|---|
| Penjaga pintu D5 | P-L5a | 2 | 0 (37) · 0 (40) · 0 (29) · 0 (41) · 15 (43) | 0 | 0 | 309 (272) / 309 |
| Penjaga pintu D5 | P-L5a | 3 | 0 (37) · 0 (39) · 0 (35) · 0 (42) · 0 (34) | 0 | 0 | 309 (272) / 309 |
| Penjaga pintu D5 | P-L5a | 4 | 0 (34) · 0 (37) · 0 (27) · 0 (28) · 0 (26) | 0 | 0 | 309 (275) / 309 |
| Penjaga pintu D5 | P-L5b | 2 | 0 (44) · 0 (49) · 0 (29) · 0 (43) · 15 (44) | 0 | 0 | 309 (265) / 309 |
| Penjaga pintu D5 | P-L5b | 3 | 0 (37) · 0 (40) · 0 (29) · 0 (41) · 0 (32) | 0 | 0 | 309 (272) / 309 |
| Penjaga pintu D5 | P-L5b | 4 | 0 (36) · 0 (39) · 0 (27) · 0 (40) · 0 (26) | 0 | 0 | 309 (273) / 309 |
| Ksatria Penjaga L10 | P-L10a | 2 | 35 (95) · 0 (87) · 29 (74) · 0 (85) · 33 (84) | 0 | 0 | 329 (269) / 364 |
| Ksatria Penjaga L10 | P-L10a | 3 | 0 (78) · 0 (91) · 0 (63) · 0 (92) · 28 (76) | 0 | 0 | 364 (286) / 364 |
| Ksatria Penjaga L10 | P-L10a | 4 | 0 (71) · 0 (72) · 0 (59) · 0 (71) · 0 (59) | 0 | 0 | 364 (293) / 364 |
| Kepala Penjarah Lv5 | P-L5a | 1 | 0 (48) · – · – · – · – | 0 | 0 | 309 (261) / 309 |
| Kepala Penjarah Lv5 | P-L5b | 1 | 0 (50) · – · – · – · – | 0 | 0 | 309 (259) / 309 |
| Kepala Penjarah Lv9 | P-L5a | 1 | 20 (70) · – · – · – · – | 0 | 0 | 289 (239) / 309 |
| Kepala Penjarah Lv9 | P-L5b | 1 | 36 (108) · – · – · – · – | 0 | 0 | 273 (201) / 309 |
| Penjaga Batu Lonceng Lv9 | P-L5a | 1 | 40 (109) · – · – · – · – | 0 | 0 | 269 (200) / 309 |
| Penjaga Batu Lonceng Lv9 | P-L5b | 1 | 57 (153) · – · – · – · – | 0 | 0 | 252 (156) / 309 |
| eboss_l5 | P-L5a | 2 | 25 (74) · 0 (80) · 22 (58) · 29 (76) · 21 (79) | 0 | 0 | 284 (235) / 309 |
| eboss_l5 | P-L5a | 3 | 24 (73) · 26 (80) · 20 (69) · 27 (84) · 21 (88) | 0 | 0 | 285 (236) / 309 |
| eboss_l5 | P-L5a | 4 | 17 (55) · 22 (61) · 17 (51) · 23 (68) · 16 (57) | 0 | 0 | 293 (254) / 309 |
| eboss_l5 | P-L5b | 2 | 24 (75) · 0 (61) · 21 (56) · 26 (82) · 23 (89) | 0 | 0 | 285 (234) / 309 |
| eboss_l5 | P-L5b | 3 | 25 (82) · 27 (89) · 20 (74) · 28 (83) · 21 (83) | 0 | 0 | 284 (227) / 309 |
| eboss_l5 | P-L5b | 4 | 23 (71) · 23 (72) · 16 (60) · 25 (72) · 18 (58) | 0 | 0 | 287 (238) / 309 |
| boss_l10 | P-L10a | 2 | 44 (134) · 49 (137) · 51 (117) · 66 (145) · 49 (128) | 0 | 0 | 320 (230) / 364 |
| boss_l10 | P-L10a | 3 | 43 (122) · 48 (142) · 44 (110) · 48 (136) · 39 (112) | 0 | 0 | 321 (242) / 364 |
| boss_l10 | P-L10a | 4 | 31 (105) · 47 (129) · 33 (95) · 38 (112) · 33 (85) | 0 | 0 | 333 (259) / 364 |

- **Sora tidak pernah tumbang** dan companion tidak pernah KO. Dengan HP ×1,30 dan z 0,30 (batas tuas), companion KO 0,2–0,3% di Bos Labirin; Sora tetap tidak tumbang.
- Median damage sering 0 karena tangkis 85% per ketukan menahan seluruh jurus.
- Damage terbesar ada di Bos Labirin 2 anggota: median 44–66 per anggota, p90 117–145. HP Sora sisa p10 = 230 dari 364.
- Mini bos solo Lv9: Penjaga Lv9 P-L5b p90 153 dari 309, HP Sora sisa p10 = 156.

## 4. Porsi target SINGLE per anggota

| Lawan | Profil | Anggota | Sora % SINGLE saat 4 hidup: sekarang → V3 (n V3) | SINGLE V3: Sora · Toma · Nata · Shiori · Kensei (%) | Sasaran SINGLE sama beruntun maks: sekarang → V3 |
|---|---|---|---|---|---|
| Penjaga pintu D5 | P-L5a | 2 | – | 51,8 · 10,4 · 10,1 · 13,3 · 14,3 | 4 → 2 |
| Penjaga pintu D5 | P-L5a | 3 | – | 33,8 · 15,9 · 15,2 · 16,8 · 18,3 | 3 → 2 |
| Penjaga pintu D5 | P-L5a | 4 | 72,3 → **25,8** (2322) | 25,8 · 18,3 · 18 · 18,4 · 19,5 | 2 → 2 |
| Penjaga pintu D5 | P-L5b | 2 | – | 49,6 · 11,6 · 10,6 · 12,4 · 15,9 | 5 → 2 |
| Penjaga pintu D5 | P-L5b | 3 | – | 33,7 · 16,2 · 15,2 · 17,3 · 17,5 | 3 → 2 |
| Penjaga pintu D5 | P-L5b | 4 | 75,4 → **26,4** (2472) | 26,4 · 19,1 · 18 · 18,2 · 18,3 | 3 → 2 |
| Ksatria Penjaga L10 | P-L10a | 2 | – | 49,4 · 10,5 · 11,4 · 11,8 · 17 | 5 → 2 |
| Ksatria Penjaga L10 | P-L10a | 3 | – | 32,8 · 15,5 · 15,9 · 16,9 · 18,9 | 3 → 2 |
| Ksatria Penjaga L10 | P-L10a | 4 | 71,2 → **25,4** (3233) | 25,4 · 18,5 · 17,4 · 18,2 · 20,4 | 3 → 2 |
| eboss_l5 | P-L5a | 2 | – | 50,4 · 9,1 · 13 · 12,3 · 15,2 | 5 → 2 |
| eboss_l5 | P-L5a | 3 | – | 32,7 · 14,5 · 17,1 · 16,7 · 19 | 5 → 2 |
| eboss_l5 | P-L5a | 4 | 74,8 → **25,4** (2050) | 25,4 · 17,3 · 18 · 19,2 · 20,1 | 5 → 2 |
| eboss_l5 | P-L5b | 2 | – | 50,5 · 9 · 14,1 · 13 · 13,4 | 6 → 2 |
| eboss_l5 | P-L5b | 3 | – | 34,4 · 14,9 · 16 · 16,8 · 17,9 | 5 → 2 |
| eboss_l5 | P-L5b | 4 | 72 → **25,8** (2025) | 25,8 · 18,1 · 17,3 · 18,6 · 20,1 | 4 → 2 |
| boss_l10 | P-L10a | 2 | – | 50,8 · 9,9 · 13,7 · 11,4 · 14,2 | 8 → 2 |
| boss_l10 | P-L10a | 3 | – | 32,6 · 15,7 · 17,8 · 15,7 · 18,2 | 7 → 2 |
| boss_l10 | P-L10a | 4 | 74,1 → **25,8** (3153) | 25,8 · 18,8 · 19,1 · 17,2 · 19,1 | 6 → 2 |

- **Sasaran Sora 20–30% SINGLE saat 4 anggota hidup tercapai di semua lawan: 25,4–26,4%** (n = 2025–3233 serangan). Aturan sekarang: 71–75% untuk arketipe `AGGRO_HIGH`.
- Tidak ada anggota yang jadi sasaran SINGLE lebih dari 2 kali beruntun. Di aturan sekarang sampai 8 kali.
- RANDOM per ketukan dan rincian per anggota: lampiran "Porsi target".

## 5. Pengaman mob

| Lawan | Profil | Menang % sekarang / V3 | Giliran Sora median (p10–p90) sekarang | V3 | Selisih median | Broken 0/1/2 sekarang | V3 |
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

**Lolos.**
- Median giliran Sora tidak naik di 16 kondisi; 5 kondisi turun 1 giliran (raider_mob5/10, slime_elite5/10, sentinel_elite5). Menang 100%.
- Sebabnya sama dengan SIM-RZ18b:
  - Tusukan Presisi kini skill BREAK, jadi dipakai melawan Penjarah yang lemah PIERCE.
  - Elite lebih jarang Broken, jadi lebih sering menyerang dan kena serangan balik.
- Kunci "tidak menumpuk" untuk Sora tidak terasa di mob: mob punya satu token, dan Pengendali Jarak hanya dipakai ke Penjaga Batu Lonceng.

## 6. Sasaran yang tidak tercapai, alasannya, dan tuas

**Pengaruh tuas** (rata-rata perubahan median antar-kelompok dan antar-titik kisi bila satu tuas naik dari batas bawah ke batas atas, tuas lain tetap; 30 laga):

| Tingkat | Tuas (dari → ke) | Δ aksi bos median | Δ Broken pertama % | Δ % 3+ beruntun | Δ giliran Sora | Δ sasaran tercapai |
|---|---|---|---|---|---|---|
| mini bos | Break dasar 4 → 6 | +0,4 | +20,2 | -0,1 | -0,1 | -4,9 |
| mini bos | HP tambahan 1 → 1,3 | +1,5 | -7,6 | +0,8 | +0,9 | +4,7 |
| mini bos | z 0 → 0,3 | +2,1 | -10,5 | +1,1 | +1,3 | +6 |
| Extra Boss | Break dasar 3 → 6 | +1 | +31,7 | +0,9 | +0,1 | -0,3 |
| Extra Boss | HP tambahan 1 → 1,3 | +2,2 | -10,7 | +3,3 | +1,1 | +2,8 |
| Extra Boss | z 0 → 0,3 | +2,8 | -13,5 | +4,1 | +1,4 | +4,1 |
| Bos Labirin | Break dasar 4 → 8 | +1 | +30,9 | -1,5 | +0 | +1,7 |
| Bos Labirin | HP tambahan 1 → 1,3 | +3,3 | -10 | +7,4 | +1,7 | +0,5 |
| Bos Labirin | z 0 → 0,3 | +4,7 | -13,3 | +10,4 | +2,4 | +0,6 |

- **Panjang laga: z paling berpengaruh**, lalu HP. Bos Labirin +4,7 aksi (z) dan +3,3 (HP). Extra Boss +2,8 dan +2,2. Mini bos +2,1 dan +1,5.
- **Waktu Broken pertama: Break dasar** (+20 sampai +32 poin persen dari batas bawah ke batas atas). Pengaruhnya ke panjang laga kecil (+0,4 sampai +1 aksi).
- **3+ beruntun: tidak ada tuas yang menurunkannya.** HP dan z justru menaikkannya (Bos Labirin +7 sampai +10 poin), karena laga lebih panjang memberi lebih banyak kesempatan.

### 6.1 3+ aksi bos beruntun > 5%, terutama regu 3 anggota

- **Angka:**
  - Regu 3: 11–46% di semua lawan (Penjaga D5 13–14%, Ksatria Penjaga 11%, eboss_l5 26–46%, Bos Labirin 31%).
  - Regu 4: Bos Labirin 17,5%, eboss_l5 P-L5b 11,5%, Ksatria Penjaga 5,8%.
  - Regu 2 kini 0–3,8% (SIM-RZ18b: 41–89%).
- **Sebab:**
  - 3 slot melawan 3 anggota. SPD bos (113–121) setara party, jadi bos mendapat token sebanyak party.
  - Butir V3 no. 1 memindahkan masalah dari regu 2 ke regu 3.
- **Per kombinasi angkanya sangat bervariasi (0–98%)**, bergantung susunan SPD regu (janggal no. 1):

  | Regu | Nata+Kensei ada | Kombinasi lain |
  |---|---|---|
  | Penjaga D5, 3 anggota | 31% (P-L5a), 71% (P-L5b) | 0–54% (Toma+Shiori P-L5a 54%, sisanya 0–3%) |
  | Ksatria Penjaga, 3 anggota | 62% | 0–3% |
  | eboss_l5, 3 anggota | 83% (P-L5a), 98% (P-L5b) | 0–97% (Toma+Shiori 95%, Shiori+Kensei 97%, Nata+Shiori 44%) |
  | Bos Labirin, 3 anggota | 86% | 0–90% (Toma+Shiori 90%, Toma+Nata 10%) |
  | 4 anggota (semua lawan) | 0–57% (Toma+Nata+Kensei Bos Labirin 57%; Nata+Shiori+Kensei eboss_l5 P-L5b 45%) | 0–2% |

  - Regu 4 anggota tanpa Nata+Kensei tidak pernah lewat 2%.
  - Regu 3 tanpa Nata+Kensei tetap bisa tinggi bila dua anggota cepat ber-SPD mirip (Toma+Shiori).
- **Diagnosa** (bukan aturan V3): regu 3 anggota dengan 2 slot.

| Lawan (3 anggota, gabungan 6 kombinasi) | Profil | Aksi bos: 3 slot → 2 slot | Broken pertama %: 3 slot → 2 slot | % 3+ beruntun: 3 slot → 2 slot |
|---|---|---|---|---|
| Penjaga pintu D5 | P-L5a | 8 → 5 | 47,9 → 43,9 | 14,3 → 0 |
| Penjaga pintu D5 | P-L5b | 8 → 6 | 49,7 → 45,4 | 13,2 → 0 |
| Ksatria Penjaga L10 | P-L10a | 11 → 8 | 33,6 → 30,9 | 11,2 → 0 |
| eboss_l5 | P-L5a | 11 → 8 | 45,6 → 40 | 45,8 → 0 |
| eboss_l5 | P-L5b | 12 → 9 | 46 → 41 | 26 → 0,2 |
| boss_l10 | P-L10a | 16 → 12 | 47,3 → 41,3 | 31 → 0 |

  - Dengan 2 slot, 3+ beruntun menjadi 0–0,2% di keenam kelompok.
  - Tetapi aksi bos turun 2–4: Penjaga D5 5–6, Ksatria Penjaga 8, eboss_l5 8–9, Bos Labirin 12.
  - Broken pertama maju 3–6 poin.

### 6.2 Regu 2 anggota terlalu pendek

| Lawan | Regu 2 (V3) | HP dan z di batas | Terpanjang di kisi | Sasaran |
|---|---|---|---|---|
| Penjaga pintu D5 | 6 | 6–7 | 6–7 | 8–11 |
| Bos Labirin | 12 | 14 | 14 | 16–20 |
| eboss_l5 P-L5b | 8 | 10 | 10 | 9–12 |

- **Sebab:** regu 2 kini 2 slot dan tanpa Solo Tempo, padahal lama laga dalam giliran Sora hampir sama dengan regu 3–4:
  - Penjaga D5: 4–5 giliran vs 4.
  - Bos Labirin: 9 vs 7–8.
  - Dengan 2 slot, bos bertindak ±⅔ dari kekerapannya di regu 3–4.
- **Tuas per tingkat tidak bisa memisahkan ukuran regu.** Menaikkan HP/z untuk regu 2 membuat regu 3–4 melewati batas atas (Ksatria Penjaga 3 anggota 13 di batas) dan menaikkan 3+ beruntun.
- **eboss_l5 P-L5b 2 anggota** mencapai 10 di batas tuas (HP ×1,30, z 0,30). Tetapi pada titik itu eboss_l5 P-L5a 2 anggota mendapat Broken pertama 33,6% (✗), jadi jumlah sasaran tidak bertambah.

### 6.3 Kepala Penjarah solo: 3–5 aksi, sasaran 6–9

| Lawan solo | Aksi bos V3 (P-L5a / P-L5b) | Terpanjang di kisi |
|---|---|---|
| Kepala Penjarah Lv5 | 4 / 3 | 4 / 5 |
| Kepala Penjarah Lv9 | 4 / 5 | 5 / 7 |
| Penjaga Batu Lonceng Lv9 | 7 / 8 ✓ | — |

- Sora menyelesaikan Kepala Penjarah dalam 3 giliran (Lv5) atau 4–5 giliran (Lv9). Sebabnya:
  - Tusukan Presisi kena kelemahan PIERCE: damage ×1,25 dan Break −2.
  - Solo Tempo +15% SPD.
  - Bos solo hanya 2 slot.
  - Sora memberi 54–65% damage, tangkis/serangan balik 16–23%.
- Untuk 6 aksi, laga Lv5 perlu ±1,7× lebih panjang. HP ×1,30 dan z 0,30 sekaligus hanya memberi +1 aksi.
- Penjaga Batu Lonceng Lv9 masuk sasaran (7–8) karena resist SLASH/PIERCE dan DEF lebih tinggi.

### 6.4 Broken pertama terlalu awal di Lv9–Lv10

- **Kelompok:**
  - Ksatria Penjaga L10 regu: 29,6 / 33,6 / 33,6%.
  - Kepala Penjarah Lv9: 27,8 / 33,6%.
  - Penjaga Lv9 P-L5a: 33,6%.
- **Sebab:**
  - Pengendali Jarak (BLUNT, lemah) dan Tusukan Presisi (PIERCE, lemah) masing-masing memberi −2 per aksi.
  - Di Lv9–10, laganya lebih panjang (4–7 giliran Sora vs 3–5 di Lv5), jadi Break yang sama habis lebih awal dalam ukuran persen laga.
- **Break dasar mini bos per titik** (HP ×1,30, z 0,20, kisi 30 laga):

  | Break dasar | Ksatria Penjaga | Penjaga D5 | Kepala Penjarah Lv5 | Kepala Penjarah Lv9 |
  |---|---|---|---|---|
  | 4 | 30–34% | 44–54% | 43% | 28–34% |
  | 5 | 39% | **60–72%** (terlalu telat) | **72%** | 56% |
  | 6 | 53–55% | 70–72% | 72% | 56% |

- Satu Break dasar per tingkat tidak bisa melayani mini bos L5 dan L10 sekaligus. Ini kekurangan yang sama dengan SIM-RZ18b no. 4.

### 6.5 Yang tidak berubah dari SIM-RZ18b

- Menaikkan semua tuas ke batas tidak menambah jumlah sasaran tercapai (bagian 2 dan tabel pembanding di bawah).
- Jumlah sasaran tercapai di titik terpilih:
  - Mini bos: 45/60 di kisi, 44/60 di laga akhir 100.
  - Extra Boss: 20/24.
  - Bos Labirin: 9/12.

**Pembanding: HP ×1,30 dan z 0,30 di batas (Break terpilih), 100 laga**

| Lawan | Profil | Anggota | Aksi bos: terpilih → batas | Broken pertama %: terpilih → batas | % 3+ beruntun: terpilih → batas | Menang % (batas) | Sora tumbang % (batas) |
|---|---|---|---|---|---|---|---|
| Penjaga pintu D5 | P-L5a | 2 | 6 → 6 | 45,6 → 43,1 | 0 → 0 | 100 | 0 |
| Penjaga pintu D5 | P-L5a | 3 | 8 → 9 | 47,9 → 43,3 | 14,3 → 16,8 | 100 | 0 |
| Penjaga pintu D5 | P-L5a | 4 | 8 → 8 | 47,1 → 42,4 | 0,3 → 0,5 | 100 | 0 |
| Penjaga pintu D5 | P-L5b | 2 | 6 → 7 | 54,6 → 49,7 | 0 → 0 | 100 | 0 |
| Penjaga pintu D5 | P-L5b | 3 | 8 → 9 | 49,7 → 44,6 | 13,2 → 15,3 | 100 | 0 |
| Penjaga pintu D5 | P-L5b | 4 | 8 → 9 | 44,1 → 38,8 | 3,5 → 4 | 100 | 0 |
| Ksatria Penjaga L10 | P-L10a | 2 | 8 → 9 | 29,6 → 26,6 | 0 → 0 | 100 | 0 |
| Ksatria Penjaga L10 | P-L10a | 3 | 11 → 13 | 33,6 → 29,7 | 11,2 → 16,3 | 100 | 0 |
| Ksatria Penjaga L10 | P-L10a | 4 | 10 → 12 | 33,6 → 29,2 | 5,8 → 12,5 | 100 | 0 |
| Kepala Penjarah Lv5 | P-L5a | 1 | 4 → 4 | 43 → 33,8 | 0 → 0 | 100 | 0 |
| Kepala Penjarah Lv5 | P-L5b | 1 | 3 → 4 | 43,1 → 43,1 | 0 → 0 | 100 | 0 |
| Kepala Penjarah Lv9 | P-L5a | 1 | 4 → 5 | 27,8 → 27,5 | 0 → 0 | 100 | 0 |
| Kepala Penjarah Lv9 | P-L5b | 1 | 5 → 6 | 33,6 → 33,4 | 0 → 0 | 100 | 0 |
| Penjaga Batu Lonceng Lv9 | P-L5a | 1 | 7 → 8 | 33,6 → 29,6 | 0 → 0 | 100 | 0 |
| Penjaga Batu Lonceng Lv9 | P-L5b | 1 | 8 → 9 | 38,6 → 33,6 | 0 → 0 | 100 | 0 |
| eboss_l5 | P-L5a | 2 | 9 → 10 | 37,1 → 33,6 | 0 → 0 | 100 | 0 |
| eboss_l5 | P-L5a | 3 | 11 → 13 | 45,6 → 44,1 | 45,8 → 47 | 100 | 0 |
| eboss_l5 | P-L5a | 4 | 11 → 12 | 46,7 → 45,3 | 4 → 4,3 | 100 | 0 |
| eboss_l5 | P-L5b | 2 | 8 → 10 | 45,7 → 44,5 | 3,8 → 3,8 | 100 | 0 |
| eboss_l5 | P-L5b | 3 | 12 → 12 | 46 → 45,3 | 26 → 30,5 | 100 | 0 |
| eboss_l5 | P-L5b | 4 | 11 → 12 | 50,3 → 48,7 | 11,5 → 12 | 100 | 0 |
| boss_l10 | P-L10a | 2 | 12 → 14 | 43,6 → 38,5 | 0 → 0 | 100 | 0 |
| boss_l10 | P-L10a | 3 | 16 → 18 | 47,3 → 41 | 31 → 40,7 | 100 | 0 |
| boss_l10 | P-L10a | 4 | 16 → 19 | 49,5 → 41,5 | 17,5 → 27 | 100 | 0 |

## 7. Hal janggal baru (tidak diperbaiki)

1. **Token party mulai berkumpul, token bos tersebar; 3+ beruntun terbelah per kombinasi.**
   - `initCTB` (`js/tempur.js:2352-2368`) menaruh token pertama tiap unit di 50% gilirannya sendiri (+ jitter 0–3 AV).
   - Unit multi-slot mendapat token tambahan tersebar rata sepanjang satu giliran (`offset = s × baseAv / slots`).
   - Akibatnya party bergerak berkelompok di awal laga, sedangkan 3 token bos mengisi jeda di antaranya.
   - Dua anggota ber-SPD hampir sama (Nata 104–106 dan Kensei 102–104) tetap bergerak berdampingan sepanjang laga. Jeda sesudah mereka cukup panjang untuk 3 token bos.
   - Hasilnya 3+ beruntun sangat bergantung kombinasi (bagian 6.1). Contoh Bos Labirin 3 anggota: Nata+Kensei 86%, Toma+Kensei 0%.
   - Ini dugaan sebab dari pola data, belum diuji dengan mengubah `initCTB`.
2. **Kunci "tidak menumpuk" dibuka oleh token mana pun.**
   - Simulasi membuka kunci di setiap giliran musuh. Bos 3 slot mendapat 3 giliran per putaran, jadi bisa dimundurkan sampai 3 kali per putaran party.
   - Satu `AV_SHIFT` memundurkan semua token bos (`shiftAV`, `js/tempur.js:1376-1389`). Pengendali Jarak Perfect = 0,75 giliran pada bos 3 slot vs 0,50 pada 2 slot.
   - Kartu V3 menyebut "di antara dua gilirannya". Untuk bos multi-slot perlu ditetapkan apakah "giliran" = tiap token atau satu putaran.
   - Pengendali Jarak tetap menghapus 6,5–8,3% token bos Penjaga Batu Lonceng. Yang ditolak kunci hanya 0–0,2 per laga, karena cooldown 1 membuat Sora jarang memakainya dua kali sebelum bos bergerak.
3. **Pengendali Jarak Perfect yang memicu Broken mendorong token terdekat dua kali.**
   - Dorongan Broken 15% (satu token) tidak termasuk kunci. Bonus Perfect 25% (semua token) termasuk.
   - Dalam satu aksi, token terdekat bisa mundur 40%.
   - Kalau dorongan Broken dianggap "sumber" juga, salah satunya harus hilang. Simulasi memakai tafsiran pertama.
4. **Regu 2 anggota kini lebih pendek dari solo untuk lawan setara.** Contoh Penjaga pintu D5 regu 2 = 6 aksi, Penjaga Lv9 solo = 7–8 aksi; keduanya 2 slot. Lawan solo Lv9 lebih kuat, jadi ini bukan galat, tetapi angka per tingkat tidak bisa menyamakannya (6.2).
5. **Bonus Perfect Nata (`nata_bash` +15%) dan Pengendali Jarak berebut kunci yang sama.** Pada Penjaga D5 3–4 anggota (gabungan semua kombinasi), mundur dari companion 2,6–4,1% token dan dari Pengendali Jarak 7,2–7,8%. Siapa yang lebih dulu bertindak sesudah giliran bos yang mendapat dorongannya; yang kedua hilang. Urutan ini ditentukan SPD, bukan pilihan pemain.

Janggal SIM-RZ18b no. 1–9 masih berlaku (kode tempur tidak berubah). Antara lain:
- `HP_LOW` memihak Sora saat seri.
- Target dipilih sebelum jurus.
- `GUARD_BREAK` di daftar kelemahan tidak terpakai.
- Skala HP regu juga untuk mob.
- Kepala Penjarah Lv9 dan Ksatria Penjaga L10 tidak ada di data.

## Lampiran

### Stat lawan per ukuran regu

| Lawan | Aturan | HP 1 / 2 / 3 / 4 anggota | Break 1 / 2 / 3 / 4 | Slot 1 / 2 / 3 / 4 | SPD | Lemah / tahan |
|---|---|---|---|---|---|---|
| Kepala Penjarah Lv5 (md_z1_1) | sekarang | 979 / 1517 / 2006 / 2447 | 6 / 6 / 6 / 6 | 2 / 2 / 2 / 2 | 113 | PIERCE / SLASH |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | sekarang | 1449 / 2246 / 2970 / 3623 | 6 / 6 / 6 / 6 | 2 / 2 / 2 / 2 | 113 | PIERCE / SLASH |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | sekarang | 1449 / 2246 / 2970 / 3623 | 6 / 6 / 6 / 6 | 2 / 2 / 2 / 2 | 113 | BLUNT,GUARD_BREAK / SLASH,PIERCE |
| Penjaga Batu Lonceng Lv5 (pintu D5) | sekarang | 979 / 1517 / 2006 / 2447 | 6 / 6 / 6 / 6 | 2 / 2 / 2 / 2 | 113 | BLUNT,GUARD_BREAK / SLASH,PIERCE |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | sekarang | 1567 / 2428 / 3212 / 3917 | 6 / 6 / 6 / 6 | 2 / 2 / 2 / 2 | 113 | BLUNT,GUARD_BREAK / SLASH,PIERCE |
| eboss_l5 Raja Serigala Lembah | sekarang | 1515 / 2347 / 3105 / 3786 | 8 / 8 / 8 / 8 | 3 / 3 / 3 / 3 | 114 | SLASH / BLUNT |
| boss_l10 Alpha Padang | sekarang | 3171 / 4914 / 6500 / 7926 | 10 / 10 / 10 / 10 | 3 / 3 / 3 / 3 | 121 | SLASH / BLUNT |
| Kepala Penjarah Lv5 (md_z1_1) | V3 | 1272 / 1972 / 2608 / 3180 | 4 / 6 / 8 / 10 | 2 / 2 / 3 / 3 | 113 | PIERCE / SLASH |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | V3 | 1884 / 2920 / 3862 / 4709 | 4 / 6 / 8 / 10 | 2 / 2 / 3 / 3 | 113 | PIERCE / SLASH |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | V3 | 1884 / 2920 / 3862 / 4709 | 4 / 6 / 8 / 10 | 2 / 2 / 3 / 3 | 113 | BLUNT / SLASH,PIERCE |
| Penjaga Batu Lonceng Lv5 (pintu D5) | V3 | 1272 / 1972 / 2608 / 3180 | 4 / 6 / 8 / 10 | 2 / 2 / 3 / 3 | 113 | BLUNT / SLASH,PIERCE |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | V3 | 2037 / 3157 / 4175 / 5091 | 4 / 6 / 8 / 10 | 2 / 2 / 3 / 3 | 113 | BLUNT / SLASH,PIERCE |
| eboss_l5 Raja Serigala Lembah | V3 | 1817 / 2817 / 3726 / 4544 | 5 / 8 / 10 / 13 | 2 / 2 / 3 / 3 | 114 | SLASH / BLUNT |
| boss_l10 Alpha Padang | V3 | 3488 / 5406 / 7149 / 8719 | 7 / 11 / 14 / 18 | 2 / 2 / 3 / 3 | 121 | SLASH / BLUNT |

### Hasil V3 terpilih (gabungan, terkuat, terlemah)

| Lawan | Profil | Anggota | Baris | Menang % | Aksi bos / laga, median (p10–p90) | Sasaran | Giliran Sora (median) | Broken 0 / 1 / 2 (% laga) | Broken pertama, % laga, median (p10–p90) | % laga 3+ aksi bos beruntun | aksi·Broken·beruntun |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | gabungan 4 kombinasi | 100 | 6 (4–8) | 8–11 | 5 | 0 / 79,5 / 20,5 | 45,6 (33,9–63,6) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | terkuat: nata | 100 | 5 (4–6) | 8–11 | 4 | 0 / 54 / 46 | 41,1 (33,7–43,2) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | terlemah: kensei | 100 | 7 (6–9) | 8–11 | 6 | 0 / 66 / 34 | 44,2 (33,1–55,6) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | gabungan 6 kombinasi | 100 | 8 (6–10) | 8–11 | 4 | 0 / 85,3 / 14,7 | 47,9 (34,3–64,3) | 14,3 | ✓✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | terkuat: toma+nata | 100 | 7 (5–8,1) | 8–11 | 4 | 0 / 88 / 12 | 43,1 (38,5–53) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | terlemah: shiori+kensei | 100 | 9 (8–12) | 8–11 | 5 | 0 / 99 / 1 | 52,1 (43,6–56,8) | 1 | ✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | gabungan 4 kombinasi | 100 | 8 (6–9) | 8–11 | 4 | 0 / 80,8 / 19,3 | 47,1 (38,2–63,5) | 0,3 | ✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | terkuat: toma+nata+shiori | 100 | 7 (5–8) | 8–11 | 4 | 0 / 90 / 10 | 47,8 (38,8–54) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | terlemah: nata+shiori+kensei | 100 | 8 (7–10) | 8–11 | 4 | 0 / 59 / 41 | 41,5 (33,7–47,7) | 1 | ✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | gabungan 4 kombinasi | 100 | 6 (5–8) | 8–11 | 4 | 0 / 85,3 / 14,8 | 54,6 (34,3–64,9) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | terkuat: toma | 100 | 5 (4–7) | 8–11 | 4 | 0 / 100 / 0 | 55,9 (55,6–71,5) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | terlemah: kensei | 100 | 8 (6–10) | 8–11 | 5 | 0 / 88 / 12 | 53,1 (38,6–55,8) | 0 | ✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | gabungan 6 kombinasi | 100 | 8 (6–11) | 8–11 | 4 | 0 / 85,5 / 14,5 | 49,7 (34,5–68,6) | 13,2 | ✓✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | terkuat: toma+nata | 100 | 7 (5–8,1) | 8–11 | 3 | 0 / 86 / 14 | 44,1 (37,9–49,8) | 2 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | terlemah: shiori+kensei | 100 | 10 (8–12) | 8–11 | 4 | 0 / 100 / 0 | 58,8 (51,9–68,6) | 3 | ✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | gabungan 4 kombinasi | 100 | 8 (6–10) | 8–11 | 4 | 0 / 83 / 17 | 44,1 (34,6–61,5) | 3,5 | ✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | terkuat: toma+nata+shiori | 100 | 7 (5–9) | 8–11 | 3 | 0 / 96 / 4 | 44,6 (38,6–60,3) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | terlemah: toma+shiori+kensei | 100 | 8 (7–11) | 8–11 | 4 | 0 / 98 / 2 | 61 (49,9–69,4) | 0 | ✓✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | gabungan 4 kombinasi | 100 | 8 (6–11) | 8–11 | 7 | 0 / 28,5 / 71,5 | 29,6 (23,9–40,8) | 0 | ✓✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | terkuat: toma | 100 | 7 (6–8) | 8–11 | 6 | 0 / 52 / 48 | 38,7 (33,5–40,8) | 0 | ✗✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | terlemah: kensei | 100 | 11 (9–13) | 8–11 | 9 | 0 / 2 / 98 | 26,4 (24–28,5) | 0 | ✓✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | gabungan 6 kombinasi | 100 | 11 (8–14) | 8–11 | 6 | 0 / 32,2 / 67,8 | 33,6 (27–42,9) | 11,2 | ✓✗✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | terkuat: nata+shiori | 100 | 9 (7–12) | 8–11 | 6 | 0 / 13 / 87 | 33,6 (27,1–40,3) | 0 | ✓✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | terlemah: shiori+kensei | 100 | 13 (10–16) | 8–11 | 7 | 0 / 60 / 40 | 33,8 (28,8–42,1) | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | gabungan 4 kombinasi | 100 | 10 (8–13) | 8–11 | 6 | 0 / 35,3 / 64,8 | 33,6 (27,1–44,9) | 5,8 | ✓✗✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | terkuat: toma+nata+shiori | 100 | 8 (7–10) | 8–11 | 5 | 0 / 31 / 69 | 36,8 (32,2–44,6) | 0 | ✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | terlemah: toma+nata+kensei | 100 | 11 (10–13) | 8–11 | 7 | 0 / 0 / 100 | 27,7 (26,9–32,9) | 19 | ✓✗✗ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | solo | 100 | 4 (2–4) | 6–9 | 3 | 0 / 91 / 9 | 43 (33,4–43,5) | 0 | ✗✓✓ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | solo | 100 | 3 (3–5) | 6–9 | 3 | 0 / 98 / 2 | 43,1 (33,7–43,4) | 0 | ✗✓✓ |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5a | 1 | solo | 100 | 4 (4–6) | 6–9 | 5 | 0 / 30 / 70 | 27,8 (23,6–33,8) | 0 | ✗✗✓ |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5b | 1 | solo | 100 | 5 (5–6) | 6–9 | 4 | 0 / 60 / 40 | 33,6 (27,4–43,2) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | solo | 100 | 7 (6–9) | 6–9 | 7 | 0 / 25 / 75 | 33,6 (26,6–38,9) | 0 | ✓✗✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | solo | 100 | 8 (6–10) | 6–9 | 6 | 0 / 46 / 54 | 38,6 (29,6–45,7) | 0 | ✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | gabungan 4 kombinasi | 100 | 9 (6–11) | 9–12 | 7 | 0 / 46,3 / 53,8 | 37,1 (29,7–50,5) | 0 | ✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | terkuat: toma | 100 | 6 (5–7) | 9–12 | 5 | 0 / 8 / 92 | 30 (27,4–33,8) | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | terlemah: kensei | 100 | 10 (10–11) | 9–12 | 7 | 0 / 96 / 4 | 50,4 (42,7–54) | 0 | ✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | gabungan 6 kombinasi | 100 | 11 (9–15) | 9–12 | 6 | 0 / 65,2 / 34,8 | 45,6 (34,1–56,2) | 45,8 | ✓✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | terkuat: toma+shiori | 100 | 9 (8–10) | 9–12 | 4 | 0 / 98 / 2 | 48,8 (40,4–56,2) | 95 | ✓✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | terlemah: nata+kensei | 100 | 14 (12–15) | 9–12 | 7 | 0 / 77 / 23 | 45,7 (41,3–54,8) | 83 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | gabungan 4 kombinasi | 100 | 11 (10–15) | 9–12 | 5 | 0 / 95,3 / 4,8 | 46,7 (44,1–54) | 4 | ✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | terkuat: toma+nata+shiori | 100 | 10 (9–12) | 9–12 | 5 | 0 / 97 / 3 | 45,8 (44,8–52,5) | 0 | ✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | terlemah: nata+shiori+kensei | 100 | 15 (12–16) | 9–12 | 7 | 0 / 99 / 1 | 51,6 (46,7–54,1) | 16 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | gabungan 4 kombinasi | 100 | 8 (6–10) | 9–12 | 5 | 0 / 76 / 24 | 45,7 (33,6–63,6) | 3,8 | ✗✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | terkuat: toma | 100 | 6 (6–7) | 9–12 | 4 | 0 / 42 / 58 | 33,7 (30,3–42,9) | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | terlemah: kensei | 100 | 10 (8–11,1) | 9–12 | 6 | 0 / 100 / 0 | 60,9 (53,9–74,2) | 0 | ✓✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | gabungan 6 kombinasi | 100 | 12 (9–15) | 9–12 | 5 | 0 / 75,7 / 24,3 | 46 (34,4–61,2) | 26 | ✓✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | terkuat: toma+nata | 100 | 9,5 (8–11) | 9–12 | 4 | 0 / 7 / 93 | 34,3 (31,2–34,9) | 6 | ✓✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | terlemah: nata+kensei | 100 | 15 (13–16) | 9–12 | 6 | 0 / 67 / 33 | 45,5 (38,7–47,1) | 98 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | gabungan 4 kombinasi | 100 | 11 (10–14) | 9–12 | 5 | 0 / 91 / 9 | 50,3 (47–62,4) | 11,5 | ✓✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | terkuat: toma+nata+shiori | 100 | 10 (8–12) | 9–12 | 4 | 0 / 92 / 8 | 50,3 (48,3–62,9) | 0 | ✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | terlemah: nata+shiori+kensei | 100 | 13 (11–16) | 9–12 | 5,5 | 0 / 100 / 0 | 59,2 (56,3–69,4) | 45 | ✗✓✗ |
| boss_l10 Alpha Padang | P-L10a | 2 | gabungan 4 kombinasi | 100 | 12 (9–15) | 16–20 | 9 | 0 / 57,3 / 42,8 | 43,6 (33,4–55,4) | 0 | ✗✓✓ |
| boss_l10 Alpha Padang | P-L10a | 2 | terkuat: toma | 100 | 9 (9–10) | 16–20 | 7 | 0 / 32 / 68 | 38,8 (37,5–45,5) | 0 | ✗✓✓ |
| boss_l10 Alpha Padang | P-L10a | 2 | terlemah: kensei | 100 | 13 (13–16) | 16–20 | 9 | 0 / 97 / 3 | 50,7 (39,3–53,1) | 0 | ✗✓✓ |
| boss_l10 Alpha Padang | P-L10a | 3 | gabungan 6 kombinasi | 100 | 16 (13–21) | 16–20 | 7 | 0 / 72,2 / 27,8 | 47,3 (38,2–60,4) | 31 | ✓✓✗ |
| boss_l10 Alpha Padang | P-L10a | 3 | terkuat: toma+shiori | 100 | 13,5 (11–15) | 16–20 | 6 | 0 / 79 / 21 | 45,6 (38,7–51,5) | 90 | ✗✓✗ |
| boss_l10 Alpha Padang | P-L10a | 3 | terlemah: nata+kensei | 100 | 20,5 (18–23) | 16–20 | 9 | 0 / 93 / 7 | 47,4 (42,9–51,9) | 86 | ✗✓✗ |
| boss_l10 Alpha Padang | P-L10a | 4 | gabungan 4 kombinasi | 100 | 16 (13–19) | 16–20 | 8 | 0 / 85,3 / 14,8 | 49,5 (41,2–63,8) | 17,5 | ✓✓✗ |
| boss_l10 Alpha Padang | P-L10a | 4 | terkuat: toma+shiori+kensei | 100 | 14 (12–17) | 16–20 | 7 | 0 / 100 / 0 | 57,3 (52,5–66,4) | 2 | ✗✓✓ |
| boss_l10 Alpha Padang | P-L10a | 4 | terlemah: nata+shiori+kensei | 100 | 18 (15–21) | 16–20 | 9 | 0 / 100 / 0 | 54,5 (48,4–63,8) | 11 | ✓✓✗ |

### Hasil V3 per kombinasi

| Lawan | Profil | Anggota | Kombinasi | Menang % | Aksi bos median (p10–p90) | Giliran Sora | Broken 0/1/2 | Broken pertama % | % 3+ beruntun |
|---|---|---|---|---|---|---|---|---|---|
| sentinel5 | P-L5a | 2 | toma | 100 | 5 (4–6) | 4 | 0/100/0 | 55,8 | 0 |
| sentinel5 | P-L5a | 2 | nata | 100 | 5 (4–6) | 4 | 0/54/46 | 41,1 | 0 |
| sentinel5 | P-L5a | 2 | shiori | 100 | 6 (5–8) | 5 | 0/98/2 | 51,5 | 0 |
| sentinel5 | P-L5a | 2 | kensei | 100 | 7 (6–9) | 6 | 0/66/34 | 44,2 | 0 |
| sentinel5 | P-L5a | 3 | toma+nata | 100 | 7 (5–8,1) | 4 | 0/88/12 | 43,1 | 0 |
| sentinel5 | P-L5a | 3 | toma+shiori | 100 | 7 (6–9) | 4 | 0/100/0 | 63,9 | 54 |
| sentinel5 | P-L5a | 3 | toma+kensei | 100 | 8 (6–10) | 4 | 0/99/1 | 56,5 | 0 |
| sentinel5 | P-L5a | 3 | nata+shiori | 100 | 8 (5,9–9) | 4 | 0/73/27 | 43,1 | 0 |
| sentinel5 | P-L5a | 3 | nata+kensei | 100 | 8 (7–10) | 4 | 0/53/47 | 41,2 | 31 |
| sentinel5 | P-L5a | 3 | shiori+kensei | 100 | 9 (8–12) | 5 | 0/99/1 | 52,1 | 1 |
| sentinel5 | P-L5a | 4 | toma+nata+shiori | 100 | 7 (5–8) | 4 | 0/90/10 | 47,8 | 0 |
| sentinel5 | P-L5a | 4 | toma+nata+kensei | 100 | 8 (6–9) | 4 | 0/74/26 | 42,8 | 0 |
| sentinel5 | P-L5a | 4 | toma+shiori+kensei | 100 | 8 (6–10) | 4 | 0/100/0 | 57 | 0 |
| sentinel5 | P-L5a | 4 | nata+shiori+kensei | 100 | 8 (7–10) | 4 | 0/59/41 | 41,5 | 1 |
| sentinel5 | P-L5b | 2 | toma | 100 | 5 (4–7) | 4 | 0/100/0 | 55,9 | 0 |
| sentinel5 | P-L5b | 2 | nata | 100 | 6 (5–6) | 4 | 0/53/47 | 34,5 | 0 |
| sentinel5 | P-L5b | 2 | shiori | 100 | 6 (5–8) | 4 | 0/100/0 | 62,2 | 0 |
| sentinel5 | P-L5b | 2 | kensei | 100 | 8 (6–10) | 5 | 0/88/12 | 53,1 | 0 |
| sentinel5 | P-L5b | 3 | toma+nata | 100 | 7 (5–8,1) | 3 | 0/86/14 | 44,1 | 2 |
| sentinel5 | P-L5b | 3 | toma+shiori | 100 | 7,5 (6–10) | 3 | 0/100/0 | 64,5 | 0 |
| sentinel5 | P-L5b | 3 | toma+kensei | 100 | 9 (7–11) | 4 | 0/98/2 | 55,8 | 0 |
| sentinel5 | P-L5b | 3 | nata+shiori | 100 | 8 (5,9–9) | 4 | 0/75/25 | 42,9 | 3 |
| sentinel5 | P-L5b | 3 | nata+kensei | 100 | 8 (7,9–10) | 4 | 0/54/46 | 34,7 | 71 |
| sentinel5 | P-L5b | 3 | shiori+kensei | 100 | 10 (8–12) | 4 | 0/100/0 | 58,8 | 3 |
| sentinel5 | P-L5b | 4 | toma+nata+shiori | 100 | 7 (5–9) | 3 | 0/96/4 | 44,6 | 0 |
| sentinel5 | P-L5b | 4 | toma+nata+kensei | 100 | 8 (6–9) | 4 | 0/66/34 | 42,3 | 3 |
| sentinel5 | P-L5b | 4 | toma+shiori+kensei | 100 | 8 (7–11) | 4 | 0/98/2 | 61 | 0 |
| sentinel5 | P-L5b | 4 | nata+shiori+kensei | 100 | 8 (7–10) | 4 | 0/72/28 | 41,8 | 11 |
| gate10 | P-L10a | 2 | toma | 100 | 7 (6–8) | 6 | 0/52/48 | 38,7 | 0 |
| gate10 | P-L10a | 2 | nata | 100 | 8 (6–9,1) | 7 | 0/0/100 | 27 | 0 |
| gate10 | P-L10a | 2 | shiori | 100 | 8 (6–10) | 7 | 0/60/40 | 36,1 | 0 |
| gate10 | P-L10a | 2 | kensei | 100 | 11 (9–13) | 9 | 0/2/98 | 26,4 | 0 |
| gate10 | P-L10a | 3 | toma+nata | 100 | 10 (8–11) | 6 | 0/0/100 | 32,7 | 2 |
| gate10 | P-L10a | 3 | toma+shiori | 100 | 10 (8–12,1) | 6 | 0/93/7 | 42,8 | 0 |
| gate10 | P-L10a | 3 | toma+kensei | 100 | 12 (10–14) | 7 | 0/27/73 | 34,3 | 3 |
| gate10 | P-L10a | 3 | nata+shiori | 100 | 9 (7–12) | 6 | 0/13/87 | 33,6 | 0 |
| gate10 | P-L10a | 3 | nata+kensei | 100 | 12 (10–14) | 7 | 0/0/100 | 27,1 | 62 |
| gate10 | P-L10a | 3 | shiori+kensei | 100 | 13 (10–16) | 7 | 0/60/40 | 33,8 | 0 |
| gate10 | P-L10a | 4 | toma+nata+shiori | 100 | 8 (7–10) | 5 | 0/31/69 | 36,8 | 0 |
| gate10 | P-L10a | 4 | toma+nata+kensei | 100 | 11 (10–13) | 7 | 0/0/100 | 27,7 | 19 |
| gate10 | P-L10a | 4 | toma+shiori+kensei | 100 | 11 (9–13,1) | 6 | 0/85/15 | 41,4 | 0 |
| gate10 | P-L10a | 4 | nata+shiori+kensei | 100 | 10 (8–13) | 6 | 0/25/75 | 31,1 | 4 |
| eboss_l5 | P-L5a | 2 | toma | 100 | 6 (5–7) | 5 | 0/8/92 | 30 | 0 |
| eboss_l5 | P-L5a | 2 | nata | 100 | 9 (8–11) | 7 | 0/6/94 | 33,5 | 0 |
| eboss_l5 | P-L5a | 2 | shiori | 100 | 9 (8–10) | 6 | 0/75/25 | 38,7 | 0 |
| eboss_l5 | P-L5a | 2 | kensei | 100 | 10 (10–11) | 7 | 0/96/4 | 50,4 | 0 |
| eboss_l5 | P-L5a | 3 | toma+nata | 100 | 9 (8,9–10) | 5 | 0/2/98 | 34,2 | 0 |
| eboss_l5 | P-L5a | 3 | toma+shiori | 100 | 9 (8–10) | 4 | 0/98/2 | 48,8 | 95 |
| eboss_l5 | P-L5a | 3 | toma+kensei | 100 | 10 (9,9–13) | 5 | 0/98/2 | 51,3 | 0 |
| eboss_l5 | P-L5a | 3 | nata+shiori | 100 | 12 (11–14) | 6 | 0/16/84 | 38,5 | 0 |
| eboss_l5 | P-L5a | 3 | nata+kensei | 100 | 14 (12–15) | 7 | 0/77/23 | 45,7 | 83 |
| eboss_l5 | P-L5a | 3 | shiori+kensei | 100 | 13 (13–15) | 6 | 0/100/0 | 54 | 97 |
| eboss_l5 | P-L5a | 4 | toma+nata+shiori | 100 | 10 (9–12) | 5 | 0/97/3 | 45,8 | 0 |
| eboss_l5 | P-L5a | 4 | toma+nata+kensei | 100 | 11 (10–12,1) | 5 | 0/86/14 | 45,5 | 0 |
| eboss_l5 | P-L5a | 4 | toma+shiori+kensei | 100 | 11 (10–12) | 5 | 0/99/1 | 51,4 | 0 |
| eboss_l5 | P-L5a | 4 | nata+shiori+kensei | 100 | 15 (12–16) | 7 | 0/99/1 | 51,6 | 16 |
| eboss_l5 | P-L5b | 2 | toma | 100 | 6 (6–7) | 4 | 0/42/58 | 33,7 | 0 |
| eboss_l5 | P-L5b | 2 | nata | 100 | 9 (8–10) | 6 | 0/62/38 | 44,3 | 15 |
| eboss_l5 | P-L5b | 2 | shiori | 100 | 8 (8–10) | 5 | 0/100/0 | 53 | 0 |
| eboss_l5 | P-L5b | 2 | kensei | 100 | 10 (8–11,1) | 6 | 0/100/0 | 60,9 | 0 |
| eboss_l5 | P-L5b | 3 | toma+nata | 100 | 9,5 (8–11) | 4 | 0/7/93 | 34,3 | 6 |
| eboss_l5 | P-L5b | 3 | toma+shiori | 100 | 10 (9–11) | 4 | 0/90/10 | 45,4 | 0 |
| eboss_l5 | P-L5b | 3 | toma+kensei | 100 | 11 (10–12) | 4 | 0/92/8 | 50,1 | 0 |
| eboss_l5 | P-L5b | 3 | nata+shiori | 100 | 12 (11–15) | 5 | 0/98/2 | 53,2 | 44 |
| eboss_l5 | P-L5b | 3 | nata+kensei | 100 | 15 (13–16) | 6 | 0/67/33 | 45,5 | 98 |
| eboss_l5 | P-L5b | 3 | shiori+kensei | 100 | 13 (12–16) | 5 | 0/100/0 | 59,9 | 8 |
| eboss_l5 | P-L5b | 4 | toma+nata+shiori | 100 | 10 (8–12) | 4 | 0/92/8 | 50,3 | 0 |
| eboss_l5 | P-L5b | 4 | toma+nata+kensei | 100 | 11 (10–13) | 5 | 0/73/27 | 48,5 | 1 |
| eboss_l5 | P-L5b | 4 | toma+shiori+kensei | 100 | 11 (10–13) | 4 | 0/99/1 | 50,1 | 0 |
| eboss_l5 | P-L5b | 4 | nata+shiori+kensei | 100 | 13 (11–16) | 5,5 | 0/100/0 | 59,2 | 45 |
| boss_l10 | P-L10a | 2 | toma | 100 | 9 (9–10) | 7 | 0/32/68 | 38,8 | 0 |
| boss_l10 | P-L10a | 2 | nata | 100 | 13 (12–16) | 10 | 0/0/100 | 33,5 | 0 |
| boss_l10 | P-L10a | 2 | shiori | 100 | 11 (9–13) | 7 | 0/100/0 | 54,9 | 0 |
| boss_l10 | P-L10a | 2 | kensei | 100 | 13 (13–16) | 9 | 0/97/3 | 50,7 | 0 |
| boss_l10 | P-L10a | 3 | toma+nata | 100 | 15 (13–17) | 7 | 0/0/100 | 38 | 10 |
| boss_l10 | P-L10a | 3 | toma+shiori | 100 | 13,5 (11–15) | 6 | 0/79/21 | 45,6 | 90 |
| boss_l10 | P-L10a | 3 | toma+kensei | 100 | 16 (15–17) | 7 | 0/74/26 | 47 | 0 |
| boss_l10 | P-L10a | 3 | nata+shiori | 100 | 17 (13–20) | 8 | 0/87/13 | 49,1 | 0 |
| boss_l10 | P-L10a | 3 | nata+kensei | 100 | 20,5 (18–23) | 9 | 0/93/7 | 47,4 | 86 |
| boss_l10 | P-L10a | 3 | shiori+kensei | 100 | 17 (13–20) | 8 | 0/100/0 | 60,2 | 0 |
| boss_l10 | P-L10a | 4 | toma+nata+shiori | 100 | 15 (12–18) | 7 | 0/87/13 | 47,7 | 0 |
| boss_l10 | P-L10a | 4 | toma+nata+kensei | 100 | 17 (15–19) | 8 | 0/54/46 | 41,4 | 57 |
| boss_l10 | P-L10a | 4 | toma+shiori+kensei | 100 | 14 (12–17) | 7 | 0/100/0 | 57,3 | 2 |
| boss_l10 | P-L10a | 4 | nata+shiori+kensei | 100 | 18 (15–21) | 9 | 0/100/0 | 54,5 | 11 |

### Hasil aturan sekarang (V0)

| Lawan | Profil | Anggota | Baris | Menang % | Aksi bos / laga, median (p10–p90) | Sasaran | Giliran Sora (median) | Broken 0 / 1 / 2 (% laga) | Broken pertama, % laga, median (p10–p90) | % laga 3+ aksi bos beruntun | aksi·Broken·beruntun |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | gabungan 4 kombinasi | 100 | 2 (2–4) | 8–11 | 3 | 0 / 37 / 59 (3+: 4) | 18,3 (14,2–42,2) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | gabungan 6 kombinasi | 100 | 2 (1–3) | 8–11 | 3 | 0 / 10,8 / 84,7 (3+: 4,5) | 18,2 (14,5–21,6) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | gabungan 4 kombinasi | 100 | 2 (1–2) | 8–11 | 3 | 0 / 9,5 / 85,3 (3+: 5,3) | 19,6 (16,5–22,7) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | gabungan 4 kombinasi | 100 | 3 (2–4) | 8–11 | 3 | 0 / 44,3 / 53,8 (3+: 2) | 20,1 (14,3–46) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | gabungan 6 kombinasi | 100 | 2 (1–3) | 8–11 | 3 | 0 / 29,7 / 64,3 (3+: 6) | 20 (14,9–20,9) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | gabungan 4 kombinasi | 100 | 2 (1–3) | 8–11 | 3 | 0 / 32,5 / 59,3 (3+: 8,3) | 20,3 (17,1–22,4) | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | gabungan 4 kombinasi | 100 | 3 (2–4) | 8–11 | 5 | 0 / 13,5 / 61 (3+: 25,5) | 15 (11,1–35,7) | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | gabungan 6 kombinasi | 100 | 2 (1–3) | 8–11 | 4 | 0 / 2 / 73,3 (3+: 24,7) | 15 (12,2–19,7) | 0 | ✗✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | gabungan 4 kombinasi | 100 | 2 (1–2) | 8–11 | 4 | 0 / 0,3 / 81,5 (3+: 18,3) | 16,3 (14,1–20,2) | 0 | ✗✗✓ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | solo | 100 | 2 (2–3,1) | 6–9 | 3 | 0 / 92 / 8 | 47,2 (33,5–64,7) | 0 | ✗✓✓ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | solo | 100 | 2 (2–4) | 6–9 | 2 | 0 / 99 / 1 | 46,7 (43–55,3) | 0 | ✗✓✓ |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5a | 1 | solo | 100 | 4 (3–5) | 6–9 | 5 | 0 / 47 / 50 (3+: 3) | 29,8 (23,5–45,5) | 0 | ✗✗✓ |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5b | 1 | solo | 100 | 4 (3–5) | 6–9 | 4 | 0 / 69 / 31 | 31,3 (24,6–43,1) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | solo | 100 | 4 (3–6) | 6–9 | 6 | 0 / 15 / 68 (3+: 17) | 23,5 (20,2–30,7) | 0 | ✗✗✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | solo | 100 | 5 (4–6) | 6–9 | 5 | 0 / 19 / 78 (3+: 3) | 27,5 (23,1–38,6) | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | gabungan 4 kombinasi | 100 | 5 (4–6) | 9–12 | 3 | 0 / 68,3 / 31,8 | 37,4 (27,4–48,7) | 38,8 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | gabungan 6 kombinasi | 100 | 4 (3–6) | 9–12 | 3 | 0 / 29,5 / 63,8 (3+: 6,7) | 25,7 (16,3–42,4) | 6,7 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | gabungan 4 kombinasi | 100 | 4 (2–5) | 9–12 | 3 | 0 / 2,3 / 74,5 (3+: 23,3) | 18,4 (14,8–25,1) | 0 | ✗✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | gabungan 4 kombinasi | 100 | 5 (3–7) | 9–12 | 3 | 0 / 85,3 / 14,8 | 42,6 (30,6–56,2) | 24 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | gabungan 6 kombinasi | 100 | 5 (3–6) | 9–12 | 3 | 0 / 34 / 59,3 (3+: 6,7) | 29,7 (15,4–44,5) | 9,5 | ✗✗✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | gabungan 4 kombinasi | 100 | 4 (3–5) | 9–12 | 3 | 0 / 3,3 / 66,8 (3+: 30) | 19,5 (14,9–28,7) | 1 | ✗✗✓ |
| boss_l10 Alpha Padang | P-L10a | 2 | gabungan 4 kombinasi | 100 | 8 (6–9,1) | 16–20 | 5 | 0 / 13,3 / 79,5 (3+: 7,2) | 30,7 (24,6–40,1) | 71 | ✗✗✗ |
| boss_l10 Alpha Padang | P-L10a | 3 | gabungan 6 kombinasi | 100 | 7 (5–9) | 16–20 | 5 | 0 / 6,3 / 64,7 (3+: 29) | 27,7 (20,4–36,1) | 19,2 | ✗✗✗ |
| boss_l10 Alpha Padang | P-L10a | 4 | gabungan 4 kombinasi | 100 | 6 (4–8) | 16–20 | 5 | 0 / 1,8 / 44,8 (3+: 53,5) | 21,4 (12–32,5) | 0,8 | ✗✗✓ |

### Bahaya V0

| Lawan | Profil | Anggota | Damage diterima / laga, median (p90): Sora · Toma · Nata · Shiori · Kensei | % laga Sora tumbang | % laga ada companion KO | HP Sora sisa, median (p10) / maks |
|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | 0 (35) · 0 (0) · 0 (0) · 0 (2) · 0 (15) | 0 | 0 | 309 (274) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | 0 (22) · 0 (0) · 0 (0) · 0 (0) · 0 (0) | 0 | 0 | 309 (287) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | 0 (23) · 0 (0) · 0 (0) · 0 (0) · 0 (0) | 0 | 0 | 309 (286) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | 0 (36) · 0 (2) · 0 (0) · 0 (24) · 0 (16) | 0 | 0 | 309 (273) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | 0 (24) · 0 (0) · 0 (0) · 0 (0) · 0 (0) | 0 | 0 | 309 (285) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | 0 (24) · 0 (0) · 0 (0) · 0 (0) · 0 (0) | 0 | 0 | 309 (285) / 309 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | 0 (65) · 0 (0) · 0 (0) · 0 (4) · 0 (26) | 0 | 0 | 364 (299) / 364 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | 0 (38) · 0 (0) · 0 (0) · 0 (0) · 0 (0) | 0 | 0 | 364 (326) / 364 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | 0 (36) · 0 (0) · 0 (0) · 0 (0) · 0 (0) | 0 | 0 | 364 (328) / 364 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | 0 (33) · – · – · – · – | 0 | 0 | 309 (276) / 309 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | 0 (40) · – · – · – · – | 0 | 0 | 309 (269) / 309 |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5a | 1 | 20 (82) · – · – · – · – | 0 | 0 | 290 (227) / 309 |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5b | 1 | 21 (88) · – · – · – · – | 0 | 0 | 289 (221) / 309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | 34 (90) · – · – · – · – | 0 | 0 | 276 (219) / 309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | 39 (127) · – · – · – · – | 0 | 0 | 270 (182) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | 20 (70) · 0 (30) · 0 (44) · 0 (45) · 0 (22) | 0 | 0 | 289 (239) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | 0 (47) · 0 (29) · 0 (22) · 0 (32) · 0 (21) | 0 | 0 | 309 (262) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | 0 (49) · 0 (29) · 0 (22) · 0 (29) · 0 (20) | 0 | 0 | 309 (260) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | 20 (72) · 0 (33) · 0 (42) · 0 (32) · 0 (35) | 0 | 0 | 289 (237) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | 0 (63) · 0 (30) · 0 (22) · 0 (33) · 0 (22) | 0 | 0 | 309 (246) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | 0 (46) · 0 (29) · 0 (21) · 0 (28) · 0 (18) | 0 | 0 | 309 (263) / 309 |
| boss_l10 Alpha Padang | P-L10a | 2 | 34 (121) · 0 (74) · 0 (64) · 0 (85) · 0 (57) | 0 | 0 | 331 (243) / 364 |
| boss_l10 Alpha Padang | P-L10a | 3 | 26 (94) · 0 (53) · 0 (39) · 0 (51) · 0 (47) | 0 | 0 | 338 (270) / 364 |
| boss_l10 Alpha Padang | P-L10a | 4 | 0 (91) · 0 (46) · 0 (35) · 0 (50) · 0 (32) | 0 | 0 | 364 (273) / 364 |

### Porsi target (lengkap)

| Lawan | Profil | Anggota | Aturan | Sora % SINGLE saat 4 hidup (n) | SINGLE: Sora · Toma · Nata · Shiori · Kensei (%) | RANDOM per ketukan: Sora · Toma · Nata · Shiori · Kensei (%) | Sasaran SINGLE sama beruntun, maks |
|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | sekarang | - | 80,5 · 2,8 · 3 · 5,4 · 8,3 | - | 4 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | V3 | - | 51,8 · 10,4 · 10,1 · 13,3 · 14,3 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | sekarang | - | 76,6 · 5,3 · 4,6 · 7,4 · 6 | - | 3 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | V3 | - | 33,8 · 15,9 · 15,2 · 16,8 · 18,3 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | sekarang | 72,3 (426) | 72,3 · 4,7 · 8 · 6,3 · 8,7 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | V3 | 25,8 (2322) | 25,8 · 18,3 · 18 · 18,4 · 19,5 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | sekarang | - | 83 · 3,9 · 3,4 · 5 · 4,7 | - | 5 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | V3 | - | 49,6 · 11,6 · 10,6 · 12,4 · 15,9 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | sekarang | - | 77,5 · 6,8 · 4 · 6 · 5,7 | - | 3 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | V3 | - | 33,7 · 16,2 · 15,2 · 17,3 · 17,5 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | sekarang | 75,4 (553) | 75,4 · 5,6 · 4,7 · 7,2 · 7,1 | - | 3 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | V3 | 26,4 (2472) | 26,4 · 19,1 · 18 · 18,2 · 18,3 | - | 2 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | sekarang | - | 82 · 3,8 · 4,3 · 3,8 · 6,1 | - | 5 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | V3 | - | 49,4 · 10,5 · 11,4 · 11,8 · 17 | - | 2 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | sekarang | - | 75,8 · 6,4 · 5,3 · 5,6 · 6,9 | - | 3 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | V3 | - | 32,8 · 15,5 · 15,9 · 16,9 · 18,9 | - | 2 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | sekarang | 71,2 (455) | 71,2 · 6,4 · 7,3 · 7,7 · 7,5 | - | 3 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | V3 | 25,4 (3233) | 25,4 · 18,5 · 17,4 · 18,2 · 20,4 | - | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | sekarang | - | 84,6 · 3,1 · 5,2 · 3,2 · 3,9 | 49,2 · 10,9 · 14 · 12,4 · 13,5 | 5 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | V3 | - | 50,4 · 9,1 · 13 · 12,3 · 15,2 | 51,1 · 9 · 12,2 · 12,7 · 15,1 | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | sekarang | - | 77,5 · 5,1 · 5,2 · 6,1 · 6,2 | 33,2 · 12 · 17 · 17,9 · 20 | 5 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | V3 | - | 32,7 · 14,5 · 17,1 · 16,7 · 19 | 33,1 · 14 · 17,1 · 17,8 · 17,9 | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | sekarang | 74,8 (714) | 74,8 · 5,6 · 4,8 · 6,4 · 8,4 | 25,9 · 17,4 · 18,6 · 17,4 · 20,8 | 5 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | V3 | 25,4 (2050) | 25,4 · 17,3 · 18 · 19,2 · 20,1 | 24,2 · 17,9 · 18,9 · 19,2 · 19,7 | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | sekarang | - | 83,1 · 3,4 · 4,2 · 3,6 · 5,7 | 48,6 · 8,4 · 14,9 · 13,3 · 14,9 | 6 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | V3 | - | 50,5 · 9 · 14,1 · 13 · 13,4 | 50,8 · 9,4 · 14,2 · 11 · 14,6 | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | sekarang | - | 77,4 · 4,6 · 5,6 · 6,4 · 5,9 | 32,4 · 13,5 · 17,1 · 19 · 18 | 5 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | V3 | - | 34,4 · 14,9 · 16 · 16,8 · 17,9 | 33,6 · 14,5 · 15,6 · 17,4 · 18,9 | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | sekarang | 72 (724) | 72 · 5 · 8,4 · 6,9 · 7,7 | 26,7 · 17 · 18,6 · 16,2 · 21,5 | 4 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | V3 | 25,8 (2025) | 25,8 · 18,1 · 17,3 · 18,6 · 20,1 | 26 · 16,9 · 18,1 · 18,7 · 20,2 | 2 |
| boss_l10 Alpha Padang | P-L10a | 2 | sekarang | - | 82,9 · 3,1 · 4,9 · 3,8 · 5,3 | 50,8 · 8,8 · 14,4 · 11,4 · 14,6 | 8 |
| boss_l10 Alpha Padang | P-L10a | 2 | V3 | - | 50,8 · 9,9 · 13,7 · 11,4 · 14,2 | 51,2 · 9,6 · 14,9 · 9,3 · 14,9 | 2 |
| boss_l10 Alpha Padang | P-L10a | 3 | sekarang | - | 76,2 · 5 · 5,7 · 6,1 · 7 | 31,7 · 14,4 · 19 · 17,3 · 17,6 | 7 |
| boss_l10 Alpha Padang | P-L10a | 3 | V3 | - | 32,6 · 15,7 · 17,8 · 15,7 · 18,2 | 33,6 · 14,9 · 16,7 · 16,6 · 18,2 | 2 |
| boss_l10 Alpha Padang | P-L10a | 4 | sekarang | 74,1 (1177) | 74,1 · 5,8 · 6,1 · 7,4 · 6,6 | 25,5 · 19,1 · 18,6 · 15,8 · 21 | 6 |
| boss_l10 Alpha Padang | P-L10a | 4 | V3 | 25,8 (3153) | 25,8 · 18,8 · 19,1 · 17,2 · 19,1 | 25,4 · 18,5 · 18,9 · 19,1 · 18,2 | 2 |

### Giliran bos hilang per sumber dan sumber damage (V3 terpilih)

Persen token giliran bos. "Mundur ditolak" = pergeseran AV_SHIFT yang ditolak kunci V3 per laga (dalam kurung: yang berasal dari Sora).

| Lawan | Profil | Anggota | Slot bangkit hilang | Dorongan Broken | Pengendali Jarak | Companion | Mundur ditolak / laga (dari Sora) | Damage: Sora · companion · tangkis/balas · assist · DoT (%) |
|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | 14,1 | 2,3 | 7,4 | 1,5 | 0,1 (0) | 40,4 · 32 · 15 · 0 · 12,6 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | 10 | 1,7 | 7,8 | 3 | 0,1 (0) | 27,1 · 45,1 · 15,4 · 0 · 12,4 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | 10,6 | 1,8 | 7,3 | 4,1 | 0,2 (0) | 21,5 · 53,9 · 12,5 · 0 · 12 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | 13,7 | 2,1 | 6,6 | 1 | 0,1 (0) | 39,4 · 31,8 · 17 · 0 · 11,7 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | 10,6 | 1,6 | 7,2 | 2,6 | 0,2 (0) | 26,7 · 45 · 17,4 · 0 · 10,9 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | 10,7 | 1,7 | 7,2 | 3,9 | 0,4 (0) | 20,6 · 54,5 · 13,6 · 0 · 11,3 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | 14,7 | 2,3 | 7,5 | 1,4 | 0,2 (0) | 45,3 · 35 · 16,7 · 0 · 3 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | 10,8 | 1,8 | 7,6 | 2,8 | 0,3 (0,1) | 30,2 · 47,7 · 16,7 · 0 · 5,4 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | 10,9 | 1,8 | 7,3 | 4,2 | 0,5 (0,2) | 23,4 · 56,2 · 12,7 · 0 · 7,7 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | 23,7 | 3,6 | 0 | 0 | 0 (0) | 65,3 · 0 · 18,3 · 0 · 16,4 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | 21,1 | 3,2 | 0 | 0 | 0 (0) | 63,4 · 0 · 22,7 · 0 · 13,9 |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5a | 1 | 26,5 | 4 | 0 | 0 | 0 (0) | 60,1 · 0 · 16,2 · 0 · 23,7 |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5b | 1 | 19,8 | 3 | 0 | 0 | 0 (0) | 54,1 · 0 · 22,3 · 0 · 23,6 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | 17,5 | 2,6 | 8,3 | 0 | 0 (0) | 58,7 · 0 · 20,2 · 0 · 21,2 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | 14,6 | 2,2 | 6,5 | 0 | 0 (0) | 55,6 · 0 · 24,2 · 0 · 20,2 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | 14 | 2,2 | 0 | 1,6 | 0 (0) | 46,8 · 30,7 · 22,5 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | 8,8 | 1,5 | 0 | 4 | 0 (0) | 35 · 43,3 · 21,7 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | 7,4 | 1,2 | 0 | 5,3 | 0 (0) | 25,8 · 55,9 · 18,2 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | 11,7 | 1,9 | 0 | 1,5 | 0 (0) | 43,9 · 32,1 · 23,9 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | 8,6 | 1,4 | 0 | 3,6 | 0 (0) | 32,1 · 43,9 · 24 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | 7,7 | 1,2 | 0 | 4,9 | 0 (0) | 28,2 · 53,2 · 18,5 · 0 · 0 |
| boss_l10 Alpha Padang | P-L10a | 2 | 9,4 | 1,6 | 0 | 1,7 | 0 (0) | 43,3 · 23,8 · 20,2 · 10,7 · 2 |
| boss_l10 Alpha Padang | P-L10a | 3 | 6,5 | 1 | 0 | 3,3 | 0 (0) | 30,4 · 35 · 19,9 · 10 · 4,7 |
| boss_l10 Alpha Padang | P-L10a | 4 | 5,8 | 0,9 | 0 | 5,3 | 0 (0) | 24 · 44 · 16,1 · 10,2 · 5,7 |

### HP ×1,30 dan z 0,30 di batas (lengkap)

| Lawan | Profil | Anggota | Baris | Menang % | Aksi bos / laga, median (p10–p90) | Sasaran | Giliran Sora (median) | Broken 0 / 1 / 2 (% laga) | Broken pertama, % laga, median (p10–p90) | % laga 3+ aksi bos beruntun | aksi·Broken·beruntun |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | gabungan 4 kombinasi | 100 | 6 (5–9) | 8–11 | 5 | 0 / 65,3 / 34,8 | 43,1 (33,4–55,7) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | gabungan 6 kombinasi | 100 | 9 (7–11) | 8–11 | 5 | 0 / 70,3 / 29,7 | 43,3 (33,7–56,5) | 16,8 | ✓✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | gabungan 4 kombinasi | 100 | 8 (7–10) | 8–11 | 5 | 0 / 60,8 / 39,3 | 42,4 (33,6–55,9) | 0,5 | ✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | gabungan 4 kombinasi | 100 | 7 (5–10) | 8–11 | 4,5 | 0 / 74,8 / 25,3 | 49,7 (33,4–62) | 0 | ✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | gabungan 6 kombinasi | 100 | 9 (7–12) | 8–11 | 4 | 0 / 67,8 / 32,2 | 44,6 (33,7–61,6) | 15,3 | ✓✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | gabungan 4 kombinasi | 100 | 9 (7–11) | 8–11 | 4 | 0 / 60,5 / 39,5 | 38,8 (33,1–55,8) | 4 | ✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | gabungan 4 kombinasi | 100 | 9 (7–13) | 8–11 | 8 | 0 / 11,3 / 88,8 | 26,6 (21,5–36,8) | 0 | ✓✗✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | gabungan 6 kombinasi | 100 | 13 (9–16) | 8–11 | 7 | 0 / 14,5 / 85,5 | 29,7 (23,6–38,8) | 16,3 | ✗✗✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | gabungan 4 kombinasi | 100 | 12 (9–15) | 8–11 | 7 | 0 / 20,3 / 79,8 | 29,2 (23,7–39,6) | 12,5 | ✗✗✗ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | solo | 100 | 4 (3–4) | 6–9 | 4 | 0 / 75 / 25 | 33,8 (27,7–43,4) | 0 | ✗✗✓ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | solo | 100 | 4 (3–5) | 6–9 | 3 | 0 / 93 / 7 | 43,1 (33,6–43,4) | 0 | ✗✓✓ |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5a | 1 | solo | 100 | 5 (4–6) | 6–9 | 5 | 0 / 6 / 94 | 27,5 (23,3–33,6) | 0 | ✗✗✓ |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5b | 1 | solo | 100 | 6 (5–8) | 6–9 | 4 | 0 / 29 / 71 | 33,4 (27,3–33,8) | 0 | ✓✗✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | solo | 100 | 8 (6–10) | 6–9 | 8 | 0 / 7 / 93 | 29,6 (26,1–38,6) | 0 | ✓✗✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | solo | 100 | 9 (7–12) | 6–9 | 7 | 0 / 20 / 80 | 33,6 (29,5–38,8) | 0 | ✓✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | gabungan 4 kombinasi | 100 | 10 (6–12) | 9–12 | 7 | 0 / 34 / 66 | 33,6 (27,5–46,9) | 0 | ✓✗✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | gabungan 6 kombinasi | 100 | 13 (9–16) | 9–12 | 6 | 0 / 56,5 / 43,5 | 44,1 (33,6–53,3) | 47 | ✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | gabungan 4 kombinasi | 100 | 12 (10–16) | 9–12 | 6 | 0 / 81,3 / 18,8 | 45,3 (38,7–51,5) | 4,3 | ✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | gabungan 4 kombinasi | 100 | 10 (6–11) | 9–12 | 5 | 0 / 62,5 / 37,5 | 44,5 (33,4–60,8) | 3,8 | ✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | gabungan 6 kombinasi | 100 | 12 (10–16) | 9–12 | 5 | 0 / 60,2 / 39,8 | 45,3 (33,5–59,1) | 30,5 | ✓✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | gabungan 4 kombinasi | 100 | 12 (11–16) | 9–12 | 5 | 0 / 79,8 / 20,3 | 48,7 (41–57,8) | 12 | ✓✓✗ |
| boss_l10 Alpha Padang | P-L10a | 2 | gabungan 4 kombinasi | 100 | 14 (10–18) | 16–20 | 10 | 0 / 35 / 65 | 38,5 (28–48,3) | 0 | ✗✓✓ |
| boss_l10 Alpha Padang | P-L10a | 3 | gabungan 6 kombinasi | 100 | 18 (14–24) | 16–20 | 9 | 0 / 33,5 / 66,5 | 41 (32,7–53,1) | 40,7 | ✓✓✗ |
| boss_l10 Alpha Padang | P-L10a | 4 | gabungan 4 kombinasi | 100 | 19 (15–23) | 16–20 | 9 | 0 / 55,5 / 44,5 | 41,5 (34,8–54) | 27 | ✓✓✗ |

### Kisi pencarian (30 laga per kondisi)

Sel kelompok: aksi bos median · Broken pertama % · % 3+ beruntun.

| Break | HP | z | Sasaran | Jarak | sentinel5·P-L5a·2 | sentinel5·P-L5a·3 | sentinel5·P-L5a·4 | sentinel5·P-L5b·2 | sentinel5·P-L5b·3 | sentinel5·P-L5b·4 | gate10·P-L10a·2 | gate10·P-L10a·3 | gate10·P-L10a·4 | chief5·P-L5a·1 | chief5·P-L5b·1 | chief9·P-L5a·1 | chief9·P-L5b·1 | sentinel9·P-L5a·1 | sentinel9·P-L5b·1 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 4 | 1,3 | 0,2 | 45/60 | 5 | 6 · 45,5 · 0 | 8 · 49,2 · 15 | 8 · 47,4 · 0 | 6 · 53,5 · 0 | 8 · 49,2 · 13,9 | 8 · 44,2 · 3,3 | 8 · 29,6 · 0 | 11 · 33,5 · 10,6 | 10 · 33,5 · 5 | 4 · 43 · 0 | 3 · 43,1 · 0 | 4 · 27,8 · 0 | 5 · 33,7 · 0 | 7 · 33,6 · 0 | 8,5 · 38,5 · 0 |
| 4 | 1,2 | 0,2 | 45/60 | 5,4 | 5 · 51,5 · 0 | 7 · 53,8 · 15 | 7 · 49,1 · 0 | 5 · 55,6 · 0 | 8 · 53,4 · 11,1 | 8 · 47,9 · 3,3 | 8 · 33,4 · 0 | 10 · 36,4 · 8,9 | 9 · 36,5 · 2,5 | 3,5 · 43 · 0 | 3 · 43,2 · 0 | 4 · 33,3 · 0 | 5 · 33,9 · 0 | 7 · 33,7 · 0 | 8 · 38,7 · 0 |
| 4 | 1,1 | 0,3 | 44/60 | 5,3 | 5 · 45,6 · 0 | 8 · 50,5 · 15 | 7 · 47,7 · 0 | 6 · 53,6 · 0 | 8 · 50,3 · 13,3 | 8 · 44,6 · 3,3 | 8 · 31,9 · 0 | 10 · 34,1 · 10,6 | 10 · 34,3 · 2,5 | 4 · 43 · 0 | 3 · 43,1 · 0 | 4 · 27,8 · 0 | 5 · 33,6 · 0 | 7 · 33,6 · 0 | 8 · 38,6 · 0 |
| 4 | 1,3 | 0,1 | 44/60 | 6,1 | 5 · 52,8 · 0 | 7 · 55,6 · 15 | 7 · 49,4 · 0 | 5 · 55,8 · 0 | 8 · 55,9 · 10,6 | 7 · 49,3 · 2,5 | 7 · 33,6 · 0 | 10 · 36,8 · 8,3 | 9 · 36,8 · 1,7 | 2 · 43,3 · 0 | 3 · 43,3 · 0 | 4 · 33,4 · 0 | 5 · 42,9 · 0 | 6 · 33,7 · 0 | 8 · 38,8 · 0 |
| 6 | 1,2 | 0,3 | 44/60 | 6,8 | 6 · 71,8 · 0 | 8 · 71,5 · 11,7 | 8 · 71,5 · 3,3 | 7 · 69,8 · 0 | 9 · 71,6 · 18,3 | 9 · 70,5 · 4,2 | 9 · 48,5 · 0 | 13 · 49,2 · 7,8 | 11 · 51,9 · 4,2 | 4 · 55,9 · 0 | 4 · 71,6 · 0 | 5 · 45,9 · 0 | 6 · 55,7 · 0 | 8 · 46,8 · 0 | 9 · 54 · 0 |
| 6 | 1,1 | 0,3 | 44/60 | 7,3 | 6 · 77,8 · 0 | 8 · 71,7 · 9,4 | 8 · 71,6 · 2,5 | 6 · 70 · 0 | 9 · 73,2 · 17,2 | 8 · 71,6 · 4,2 | 8 · 54 · 0 | 11 · 54 · 5 | 10 · 55,8 · 1,7 | 4 · 71,5 · 0 | 4 · 71,6 · 0 | 5 · 50,7 · 0 | 5 · 55,8 · 0 | 8 · 46,9 · 0 | 8 · 54 · 0 |
| 5 | 1,2 | 0,3 | 43/60 | 5,4 | 6 · 56,8 · 0 | 8 · 57,6 · 11,1 | 8 · 58,1 · 0 | 7 · 63,1 · 0 | 8 · 64,7 · 17,2 | 8 · 70,1 · 4,2 | 9 · 37 · 0 | 13 · 38,5 · 8,9 | 12 · 38,6 · 0 | 4 · 55,9 · 0 | 4 · 71,6 · 0 | 5 · 45,9 · 0 | 6 · 55,7 · 0 | 8 · 33,4 · 0 | 10 · 33,6 · 0 |
| 4 | 1 | 0,3 | 43/60 | 6,1 | 5 · 52,1 · 0 | 7 · 54 · 15 | 7 · 49,3 · 0 | 5 · 55,8 · 0 | 7 · 55,9 · 11,1 | 7 · 49,4 · 2,5 | 7 · 33,7 · 0 | 9 · 38,5 · 8,3 | 9 · 38,9 · 0,8 | 3 · 43,2 · 0 | 3 · 43,3 · 0 | 4 · 33,4 · 0 | 5 · 38,4 · 0 | 6 · 33,7 · 0 | 8 · 38,7 · 0 |
| 4 | 1,1 | 0,2 | 43/60 | 6,8 | 5 · 53,3 · 0 | 6 · 56,3 · 13,9 | 6 · 53,5 · 0 | 5 · 55,9 · 0 | 7 · 60,1 · 10,6 | 7 · 58,8 · 2,5 | 7 · 33,7 · 0 | 9 · 39,6 · 8,3 | 8 · 39,8 · 0 | 2 · 43,3 · 0 | 3 · 43,3 · 0 | 4 · 33,6 · 0 | 5 · 42,9 · 0 | 6 · 38,5 · 0 | 8 · 38,8 · 0 |
| 4 | 1,2 | 0,1 | 43/60 | 7,3 | 5 · 55,6 · 0 | 6 · 57,2 · 13,3 | 6 · 56,8 · 0 | 5 · 62,2 · 0 | 7 · 60,2 · 8,9 | 6 · 59,5 · 2,5 | 6,5 · 36,3 · 0 | 9 · 40,2 · 8,3 | 8 · 39,8 · 0 | 2 · 43,4 · 0 | 3 · 43,3 · 0 | 4 · 33,6 · 0 | 4 · 43 · 0 | 6 · 38,8 · 0 | 7 · 45,5 · 0 |
| 4 | 1,3 | 0 | 43/60 | 7,8 | 4,5 · 55,7 · 0 | 6 · 59,2 · 13,3 | 6 · 59,3 · 0 | 5 · 61,9 · 0 | 6 · 60,3 · 8,3 | 6 · 60 · 2,5 | 6 · 37 · 0 | 9 · 40,7 · 8,3 | 8 · 40,5 · 0 | 2 · 43,4 · 0 | 3 · 43,4 · 0 | 4 · 33,6 · 0 | 4 · 43 · 0 | 6 · 38,8 · 0 | 7 · 45,6 · 0 |
| 5 | 1,3 | 0,3 | 42/60 | 5 | 6 · 55,7 · 0 | 9 · 55,8 · 11,7 | 9 · 56,7 · 0 | 7 · 59,2 · 0 | 9 · 62,1 · 17,2 | 9 · 67,5 · 4,2 | 10 · 33,5 · 0 | 14 · 34,6 · 11,7 | 12 · 34,2 · 0 | 4 · 55,9 · 0 | 5 · 55,8 · 0 | 5 · 45,7 · 0 | 7 · 55,7 · 0 | 8 · 29,7 · 0 | 10 · 33,5 · 0 |
| 5 | 1,3 | 0,2 | 42/60 | 5,7 | 6 · 60,2 · 0 | 8 · 60,3 · 11,1 | 8 · 62,7 · 0 | 6 · 63,8 · 0 | 8 · 69,2 · 16,7 | 8 · 71,6 · 4,2 | 8 · 38,6 · 0 | 12 · 38,8 · 5 | 11 · 38,8 · 0 | 4 · 71,5 · 0 | 4 · 71,6 · 0 | 5 · 55,6 · 0 | 5 · 55,8 · 0 | 8 · 33,7 · 0 | 9 · 38,5 · 0 |
| 5 | 1,1 | 0,3 | 42/60 | 6,4 | 6 · 60,4 · 0 | 8 · 61 · 11,1 | 7 · 64,4 · 0 | 6 · 69,4 · 0 | 8 · 71,5 · 16,7 | 8 · 76,9 · 4,2 | 8 · 39,7 · 0 | 11 · 41,4 · 3,9 | 10 · 41,1 · 0 | 4 · 71,5 · 0 | 4 · 71,6 · 0 | 5 · 50,7 · 0 | 5 · 55,8 · 0 | 7 · 33,7 · 0 | 9 · 38,6 · 0 |
| 6 | 1,3 | 0,3 | 42/60 | 6,6 | 6 · 68,3 · 0 | 9 · 69,3 · 11,7 | 9 · 69,5 · 4,2 | 7 · 63,8 · 0 | 10 · 70,2 · 20,6 | 9 · 63,9 · 5 | 10 · 45,5 · 0 | 14 · 45,7 · 10,6 | 13 · 46,1 · 8,3 | 4 · 55,9 · 0 | 5 · 55,8 · 0 | 5 · 45,7 · 0 | 7 · 55,7 · 0 | 9 · 44,1 · 0 | 10 · 46,8 · 0 |
| 6 | 1,3 | 0,2 | 42/60 | 7,2 | 6 · 71,7 · 0 | 8 · 71,6 · 10,6 | 8 · 71,6 · 3,3 | 7 · 69,8 · 0 | 9 · 72,3 · 17,2 | 8 · 71,5 · 4,2 | 8 · 52,5 · 0 | 12 · 52,8 · 7,2 | 11 · 54,8 · 2,5 | 4 · 71,5 · 0 | 4 · 71,6 · 0 | 5 · 55,6 · 0 | 5 · 55,8 · 0 | 8 · 46,9 · 0 | 8 · 54 · 0 |
| 4 | 1 | 0,2 | 42/60 | 8 | 4 · 55,8 · 0 | 6 · 60 · 13,3 | 6 · 59,9 · 0 | 5 · 64,1 · 0 | 6 · 61,2 · 8,3 | 6 · 60,1 · 2,5 | 6 · 38,7 · 0 | 8 · 43 · 8,3 | 8 · 43 · 0 | 2 · 43,4 · 0 | 3 · 43,3 · 0 | 4 · 33,6 · 0 | 4 · 43 · 0 | 6 · 38,8 · 0 | 7 · 45,6 · 0 |
| 4 | 1,2 | 0,3 | 41/60 | 5,5 | 6 · 45,5 · 0 | 8 · 47,1 · 16,7 | 8 · 43,1 · 0 | 6 · 53,1 · 0 | 8 · 47,2 · 13,9 | 8 · 43,1 · 3,3 | 9 · 28,5 · 0 | 12 · 32,1 · 12,8 | 11 · 32,9 · 5,8 | 4 · 33,9 · 0 | 4 · 43,1 · 0 | 4 · 27,6 · 0 | 5 · 33,5 · 0 | 7,5 · 31,5 · 0 | 9 · 33,5 · 0 |
| 4 | 1,3 | 0,3 | 41/60 | 6,2 | 6 · 43,8 · 0 | 8 · 44,3 · 18,3 | 8 · 42,9 · 0 | 7 · 45,8 · 0 | 9 · 44,1 · 15 | 9 · 41,3 · 3,3 | 9,5 · 26,5 · 0 | 13 · 29,4 · 16,7 | 12 · 29 · 10 | 4 · 33,9 · 0 | 4 · 43,1 · 0 | 5 · 27,5 · 0 | 6 · 33,4 · 0 | 8 · 29,6 · 0 | 9 · 33,5 · 0 |
| 5 | 1,2 | 0,2 | 41/60 | 7,8 | 5 · 61,2 · 0 | 7 · 61,9 · 10,6 | 7 · 66,1 · 0 | 6 · 71,5 · 0 | 8 · 71,5 · 16,7 | 7 · 76,8 · 4,2 | 8 · 41,4 · 0 | 11 · 43,5 · 2,2 | 10 · 41,7 · 0 | 3 · 71,5 · 0 | 4 · 71,6 · 0 | 4 · 55,7 · 0 | 5 · 55,8 · 0 | 7 · 36,1 · 0 | 8 · 38,7 · 0 |
| 4 | 1,2 | 0 | 41/60 | 8,1 | 4 · 56,3 · 0 | 6 · 60,3 · 12,2 | 5 · 60,2 · 0 | 5 · 62,6 · 0 | 6 · 61,6 · 6,7 | 6 · 60,2 · 2,5 | 6 · 40,9 · 0 | 8 · 44,7 · 8,3 | 8 · 44,6 · 0 | 2 · 43,4 · 0 | 3 · 43,4 · 0 | 4 · 38,3 · 0 | 4 · 43,1 · 0 | 6 · 45,5 · 0 | 7 · 45,7 · 0 |
| 5 | 1,1 | 0,2 | 41/60 | 8,4 | 5 · 63,8 · 0 | 7 · 71,4 · 10 | 6 · 72,1 · 0 | 6 · 71,6 · 0 | 7 · 72,1 · 16,7 | 7 · 79,4 · 4,2 | 7 · 45,8 · 0 | 10 · 46,1 · 2,2 | 9 · 49 · 0 | 3 · 55,9 · 0 | 4 · 55,8 · 0 | 4 · 55,7 · 0 | 5 · 55,9 · 0 | 7 · 38,7 · 0 | 8 · 38,8 · 0 |
| 6 | 1,2 | 0,2 | 41/60 | 8,5 | 6 · 75 · 0 | 8 · 71,7 · 9,4 | 7 · 78,8 · 2,5 | 6 · 70,8 · 0 | 8 · 71,7 · 17,2 | 8 · 71,6 · 4,2 | 7 · 55,6 · 0 | 11 · 56,1 · 3,9 | 10 · 60,7 · 0,8 | 3 · 71,5 · 0 | 4 · 71,6 · 0 | 4 · 55,7 · 0 | 5 · 55,8 · 0 | 7 · 46,9 · 0 | 8 · 54,1 · 0 |
| 4 | 1,1 | 0,1 | 40/60 | 7,9 | 4 · 55,8 · 0 | 6 · 60,2 · 12,8 | 6 · 60,1 · 0 | 5 · 62,7 · 0 | 6 · 60,5 · 8,3 | 6 · 60,2 · 2,5 | 6 · 40,5 · 0 | 8 · 43,8 · 8,3 | 8 · 43,3 · 0 | 2 · 43,4 · 0 | 3 · 60 · 0 | 4 · 33,6 · 0 | 4 · 43,1 · 0 | 6 · 38,8 · 0 | 7 · 45,7 · 0 |
| 5 | 1 | 0,3 | 40/60 | 8,4 | 5 · 63,7 · 0 | 7 · 65,9 · 10 | 7 · 71,6 · 0 | 6 · 71,6 · 0 | 7 · 71,7 · 16,7 | 7 · 79,3 · 4,2 | 7 · 45,5 · 0 | 10 · 45,7 · 2,2 | 9 · 45,7 · 0 | 3 · 56 · 0 | 4 · 71,5 · 0 | 4 · 55,7 · 0 | 5 · 55,9 · 0 | 7 · 38,5 · 0 | 8 · 38,7 · 0 |
| 5 | 1,2 | 0,1 | 40/60 | 9,6 | 5 · 67,6 · 0 | 7 · 71,5 · 10 | 6 · 78,8 · 0 | 5 · 71,7 · 0 | 7 · 71,7 · 16,7 | 7 · 80,1 · 4,2 | 7 · 46,8 · 0 | 9 · 48,2 · 2,2 | 8 · 49,7 · 0 | 3 · 55,8 · 0 | 4 · 55,8 · 0 | 4 · 55,8 · 0 | 5 · 71,4 · 0 | 6 · 38,8 · 0 | 7 · 45,5 · 0 |
| 5 | 1,3 | 0 | 40/60 | 10,3 | 5 · 71,4 · 0 | 6 · 71,5 · 10 | 6 · 77,9 · 0 | 5 · 71,6 · 0 | 7 · 76 · 16,7 | 7 · 79,7 · 4,2 | 6 · 46,9 · 0 | 9 · 49,7 · 2,2 | 8 · 50 · 0 | 3 · 63,7 · 0 | 4 · 55,8 · 0 | 4 · 56 · 0 | 4 · 55,9 · 0 | 6 · 38,8 · 0 | 7 · 45,6 · 0 |
| 5 | 1 | 0,2 | 40/60 | 11,3 | 5 · 71,6 · 0 | 6 · 71,6 · 10 | 6 · 79,3 · 0 | 5 · 71,7 · 0 | 7 · 77,1 · 16,7 | 6 · 92,3 · 4,2 | 6 · 51,2 · 0 | 9 · 51,7 · 2,2 | 8 · 52,9 · 0 | 3 · 63,7 · 0 | 3 · 55,8 · 0 | 4 · 56 · 0 | 4,5 · 55,9 · 0 | 6 · 38,8 · 0 | 7 · 45,6 · 0 |
| 5 | 1,3 | 0,1 | 39/60 | 8,3 | 5 · 63,7 · 0 | 7 · 63,8 · 10 | 7 · 71,5 · 0 | 6 · 71,5 · 0 | 7 · 71,6 · 16,7 | 7 · 77,3 · 4,2 | 7 · 43,8 · 0 | 10 · 45,5 · 2,2 | 9 · 44,2 · 0 | 3 · 63,7 · 0 | 4 · 71,6 · 0 | 4 · 55,7 · 0 | 5 · 55,9 · 0 | 7 · 38,7 · 0 | 8 · 38,8 · 0 |
| 6 | 1,3 | 0,1 | 38/60 | 9,5 | 5 · 77,8 · 0 | 7 · 77,1 · 9,4 | 7 · 79,2 · 1,7 | 6 · 71,7 · 0 | 8 · 71,6 · 17,2 | 7 · 73,3 · 4,2 | 7 · 56,6 · 0 | 10 · 56,3 · 3,3 | 9 · 61 · 0,8 | 3 · 63,7 · 0 | 4 · 71,6 · 0 | 4 · 55,7 · 0 | 5 · 55,9 · 0 | 7 · 54 · 0 | 7 · 63,7 · 0 |
| 4 | 1,1 | 0 | 38/60 | 10,8 | 4 · 60,2 · 0 | 5 · 60,4 · 10 | 5 · 60,3 · 0 | 4 · 64,4 · 0 | 5 · 61,8 · 4,4 | 5 · 61,6 · 0,8 | 5 · 45,6 · 0 | 7 · 45,6 · 8,3 | 7 · 48,4 · 0 | 2 · 43,4 · 0 | 2 · 60 · 0 | 3 · 42,9 · 0 | 3 · 43,2 · 0 | 5 · 45,7 · 0 | 6 · 45,8 · 0 |
| 6 | 1 | 0,3 | 37/60 | 9,4 | 5 · 77,9 · 0 | 7,5 · 77,3 · 8,9 | 7 · 79,4 · 1,7 | 6 · 71,7 · 0 | 8 · 73,9 · 17,2 | 7,5 · 73,3 · 4,2 | 7 · 60,1 · 0 | 10 · 60,8 · 2,2 | 9 · 64,3 · 0 | 3 · 56 · 0 | 4 · 71,5 · 0 | 4 · 55,7 · 0 | 5 · 55,9 · 0 | 7 · 54 · 0 | 7 · 63,7 · 0 |
| 6 | 1,1 | 0,2 | 37/60 | 9,4 | 5 · 77,9 · 0 | 7 · 78,1 · 8,3 | 7 · 79,3 · 1,7 | 6 · 71,7 · 0 | 7,5 · 74 · 17,2 | 7 · 73,4 · 4,2 | 7 · 60,2 · 0 | 10 · 61 · 1,1 | 8 · 66,1 · 0 | 3 · 55,9 · 0 | 4 · 55,8 · 0 | 4 · 55,7 · 0 | 5 · 55,9 · 0 | 7 · 54 · 0 | 7 · 63,8 · 0 |
| 4 | 1 | 0,1 | 37/60 | 10,2 | 4 · 60,1 · 0 | 5 · 60,5 · 10 | 5 · 60,3 · 0 | 4 · 66,3 · 0 | 5 · 61,8 · 4,4 | 5 · 61,2 · 0,8 | 5 · 45,6 · 0 | 7 · 45,8 · 8,3 | 7 · 48,4 · 0 | 2 · 43,4 · 0 | 3 · 60,1 · 0 | 4 · 38,4 · 0 | 3 · 43,2 · 0 | 5,5 · 45,7 · 0 | 6 · 45,8 · 0 |
| 4 | 1 | 0 | 37/60 | 11,6 | 4 · 60,3 · 0 | 5 · 60,5 · 8,3 | 5 · 68,3 · 0 | 4 · 62,5 · 0 | 5 · 62 · 3,3 | 5 · 61,9 · 0 | 5 · 49,7 · 0 | 6 · 52,2 · 8,3 | 6 · 52,4 · 0 | 2 · 43,3 · 0 | 2 · 51,7 · 0 | 3 · 43,2 · 0 | 3 · 43,2 · 0 | 5 · 45,7 · 0 | 5,5 · 55,6 · 0 |
| 5 | 1,2 | 0 | 37/60 | 12,5 | 5 · 71,7 · 0 | 6 · 71,6 · 8,9 | 6 · 79,6 · 0 | 5 · 71,7 · 0 | 6 · 76,9 · 15,6 | 6 · 80 · 4,2 | 6 · 53,6 · 0 | 8 · 53,7 · 2,2 | 7 · 53,3 · 0 | 3 · 71,6 · 0 | 3 · 71,6 · 0 | 4 · 71,5 · 0 | 4 · 55,9 · 0 | 6 · 45,5 · 0 | 7 · 45,7 · 0 |
| 5 | 1,1 | 0,1 | 37/60 | 13,1 | 5 · 71,7 · 0 | 6 · 71,6 · 8,9 | 6 · 79,8 · 0 | 5 · 71,7 · 0 | 6 · 78,1 · 16,1 | 6 · 87,9 · 4,2 | 6 · 51,3 · 0 | 9 · 53 · 2,2 | 8 · 53,4 · 0 | 3 · 71,6 · 0 | 3 · 71,6 · 0 | 4 · 71,4 · 0 | 4 · 71,5 · 0 | 6 · 38,8 · 0 | 7 · 45,7 · 0 |
| 6 | 1,3 | 0 | 36/60 | 10,1 | 5 · 71,7 · 0 | 7 · 77,5 · 8,3 | 6 · 79,3 · 0,8 | 6 · 71,7 · 0 | 7 · 73,8 · 16,7 | 7 · 73,6 · 4,2 | 6 · 60,2 · 0 | 9 · 61,4 · 1,1 | 8 · 66,7 · 0 | 3 · 63,7 · 0 | 4 · 55,8 · 0 | 4 · 56 · 0 | 4 · 55,9 · 0 | 6 · 54,1 · 0 | 6,5 · 63,8 · 0 |
| 6 | 1,2 | 0,1 | 36/60 | 10,1 | 5 · 77,8 · 0 | 7 · 77,5 · 8,3 | 7 · 79 · 1,7 | 6 · 71,7 · 0 | 7 · 74 · 16,7 | 7 · 73,3 · 4,2 | 6 · 60,2 · 0 | 9 · 61,1 · 1,1 | 8 · 66,2 · 0 | 3 · 55,8 · 0 | 4 · 55,8 · 0 | 4 · 55,8 · 0 | 5 · 71,4 · 0 | 6,5 · 54,1 · 0 | 7 · 63,8 · 0 |
| 6 | 1 | 0,2 | 36/60 | 11,3 | 5 · 71,7 · 0 | 7 · 77,6 · 8,3 | 6 · 81,4 · 0 | 5 · 71,7 · 0 | 7 · 73,8 · 16,7 | 7 · 74,2 · 4,2 | 6 · 68,8 · 0 | 9 · 64,5 · 1,1 | 8 · 71,5 · 0 | 3 · 63,7 · 0 | 3 · 55,8 · 0 | 4 · 56 · 0 | 4,5 · 55,9 · 0 | 6 · 54,1 · 0 | 7 · 63,7 · 0 |
| 5 | 1 | 0,1 | 36/60 | 14,4 | 4 · 71,6 · 0 | 6 · 74,4 · 8,3 | 5 · 80,1 · 0 | 5 · 71,6 · 0 | 6 · 80,7 · 15,6 | 6 · 95,4 · 4,2 | 5 · 55,7 · 0 | 8 · 55,8 · 2,2 | 7 · 55,8 · 0 | 3 · 71,6 · 0 | 3 · 71,6 · 0 | 3,5 · 71,5 · 0 | 4 · 63,7 · 0 | 6 · 45,7 · 0 | 6 · 45,8 · 0 |
| 5 | 1,1 | 0 | 36/60 | 14,6 | 4 · 71,6 · 0 | 6 · 77,1 · 8,3 | 5 · 79,9 · 0 | 5 · 71,6 · 0 | 6 · 80,1 · 14,4 | 6 · 94,9 · 2,5 | 5 · 55,7 · 0 | 8 · 55,8 · 2,2 | 7 · 55,7 · 0 | 3 · 71,6 · 0 | 3 · 71,6 · 0 | 3 · 71,5 · 0 | 4 · 55,9 · 0 | 5 · 45,7 · 0 | 6 · 45,8 · 0 |
| 6 | 1,1 | 0,1 | 33/60 | 13,6 | 5 · 71,7 · 0 | 6 · 77,1 · 8,3 | 6 · 81,4 · 0 | 5 · 71,6 · 0 | 7 · 73,9 · 16,1 | 6 · 74,2 · 4,2 | 6 · 68,8 · 0 | 8 · 64,5 · 1,1 | 8 · 71,5 · 0 | 3 · 71,6 · 0 | 3 · 71,6 · 0 | 4 · 71,4 · 0 | 4 · 71,5 · 0 | 6 · 58,9 · 0 | 6 · 63,8 · 0 |
| 6 | 1,2 | 0 | 32/60 | 13,5 | 5 · 71,7 · 0 | 6 · 77 · 8,3 | 6 · 81,5 · 0 | 5 · 71,6 · 0 | 7 · 73,8 · 15,6 | 6 · 74,2 · 4,2 | 6 · 68,7 · 0 | 8 · 66,1 · 1,1 | 7 · 71,6 · 0 | 3 · 71,6 · 0 | 3 · 71,6 · 0 | 4 · 71,5 · 0 | 4 · 55,9 · 0 | 6 · 63,7 · 0 | 6 · 63,7 · 0 |
| 6 | 1,1 | 0 | 31/60 | 14,9 | 4 · 71,6 · 0 | 6 · 71,6 · 8,3 | 6 · 79,3 · 0 | 5 · 71,5 · 0 | 6 · 73,6 · 14,4 | 6 · 79 · 2,5 | 6 · 73,2 · 0 | 8 · 71,5 · 1,1 | 7 · 74,6 · 0 | 3 · 71,6 · 0 | 3 · 71,6 · 0 | 3 · 71,5 · 0 | 4 · 55,9 · 0 | 5 · 63,8 · 0 | 6 · 63,9 · 0 |
| 5 | 1 | 0 | 31/60 | 18,1 | 4 · 71,7 · 0 | 5 · 77,4 · 8,3 | 5 · 80,3 · 0 | 4 · 71,6 · 0 | 6 · 87,8 · 13,9 | 6 · 95,4 · 2,5 | 5 · 59,9 · 0 | 7 · 61,2 · 2,2 | 6 · 60,8 · 0 | 2,5 · - · 0 | 2 · - · 0 | 3 · 71,5 · 0 | 4 · 71,5 · 0 | 5 · 45,7 · 0 | 5,5 · 55,6 · 0 |
| 6 | 1 | 0,1 | 30/60 | 14,9 | 4,5 · 71,6 · 0 | 6 · 71,7 · 8,3 | 6 · 79,4 · 0 | 5 · 71,5 · 0 | 6 · 73,7 · 15,6 | 6 · 79,2 · 4,2 | 6 · 73,3 · 0 | 8 · 71,6 · 1,1 | 7 · 74,7 · 0 | 3 · 71,6 · 0 | 3 · 71,6 · 0 | 3,5 · 71,5 · 0 | 4 · 63,7 · 0 | 5 · 63,7 · 0 | 6 · 63,7 · 0 |
| 6 | 1 | 0 | 29/60 | 18,9 | 4 · 71,6 · 0 | 5 · 78,8 · 8,3 | 5 · 79,3 · 0 | 4 · 71,5 · 0 | 6 · 73,5 · 13,9 | 6 · 81,5 · 2,5 | 5 · 73,5 · 0 | 7 · 71,7 · 1,1 | 6 · 81 · 0 | 2,5 · - · 0 | 2 · - · 0 | 3 · 71,5 · 0 | 4 · 71,5 · 0 | 5 · 63,8 · 0 | 6 · 63,7 · 0 |

Sel kelompok: aksi bos median · Broken pertama % · % 3+ beruntun.

| Break | HP | z | Sasaran | Jarak | eboss_l5·P-L5a·2 | eboss_l5·P-L5a·3 | eboss_l5·P-L5a·4 | eboss_l5·P-L5b·2 | eboss_l5·P-L5b·3 | eboss_l5·P-L5b·4 |
|---|---|---|---|---|---|---|---|---|---|---|
| 5 | 1,2 | 0,3 | 20/24 | 3,5 | 9 · 36,9 · 0 | 11,5 · 45,6 · 46,1 | 11 · 46,8 · 4,2 | 8,5 · 45,6 · 5 | 12 · 46,8 · 27,2 | 11 · 51,2 · 9,2 |
| 5 | 1,3 | 0,3 | 20/24 | 3,8 | 10 · 33,5 · 0 | 12 · 44,2 · 46,7 | 12 · 45,2 · 5 | 10 · 44,3 · 5 | 12 · 45,4 · 32,8 | 12 · 48,8 · 9,2 |
| 6 | 1,2 | 0,3 | 19/24 | 3 | 9 · 50,9 · 0 | 12 · 53 · 26,7 | 12 · 49,6 · 1,7 | 9 · 55,7 · 5 | 11 · 61,7 · 30,6 | 11 · 61,6 · 14,2 |
| 4 | 1,3 | 0,1 | 19/24 | 3,3 | 7 · 37,3 · 0 | 9 · 39,4 · 30,6 | 9 · 36,9 · 0 | 8 · 40,5 · 0 | 9 · 43,2 · 17,8 | 9 · 42 · 16,7 |
| 4 | 1,2 | 0,2 | 19/24 | 3,3 | 7 · 36,3 · 0 | 10 · 38,2 · 31,1 | 9 · 36,4 · 0 | 8 · 39 · 0 | 9 · 43,2 · 18,3 | 9 · 41,9 · 16,7 |
| 4 | 1 | 0,3 | 19/24 | 3,5 | 6 · 38,8 · 0 | 9 · 40,1 · 30,6 | 9 · 37,4 · 0 | 8 · 40,8 · 0 | 9 · 45,7 · 17,8 | 9 · 43,1 · 16,7 |
| 5 | 1,1 | 0,3 | 19/24 | 3,6 | 8 · 38,6 · 0 | 10 · 49,3 · 42,2 | 10 · 53 · 4,2 | 8 · 49,2 · 5 | 11 · 52,5 · 26,1 | 10 · 59,8 · 9,2 |
| 6 | 1,3 | 0,3 | 19/24 | 3,7 | 10 · 45,8 · 0 | 13 · 49,9 · 26,7 | 13 · 48 · 2,5 | 10 · 51,9 · 5 | 12 · 55,8 · 31,1 | 12 · 54,3 · 20,8 |
| 5 | 1,3 | 0,2 | 19/24 | 3,7 | 8 · 38,6 · 0 | 11 · 45,8 · 43,9 | 10 · 51,6 · 4,2 | 8 · 45,7 · 5 | 11 · 50 · 26,1 | 11 · 55,9 · 9,2 |
| 4 | 1,1 | 0,2 | 19/24 | 3,7 | 6 · 39,7 · 0 | 9 · 41,9 · 30,6 | 9 · 37,9 · 0 | 7 · 41,9 · 0 | 9 · 46,5 · 17,2 | 9 · 44,5 · 16,7 |
| 6 | 1,3 | 0,2 | 18/24 | 3,2 | 8 · 53,2 · 0 | 11 · 55,6 · 26,1 | 11 · 54,1 · 1,7 | 9 · 59,9 · 5 | 11 · 63,7 · 30 | 11 · 62,1 · 12,5 |
| 5 | 1,3 | 0,1 | 18/24 | 3,4 | 8 · 44,8 · 0 | 10 · 54,8 · 35,6 | 9 · 55,9 · 4,2 | 7,5 · 53,8 · 5 | 10 · 55,8 · 25 | 9 · 62,4 · 8,3 |
| 5 | 1,2 | 0,2 | 18/24 | 3,4 | 8 · 43,9 · 0 | 10 · 51,8 · 38,3 | 10 · 53,9 · 4,2 | 8 · 52,9 · 5 | 10 · 55,1 · 25 | 10 · 61,3 · 9,2 |
| 5 | 1,1 | 0,2 | 18/24 | 3,5 | 7 · 45,6 · 0 | 9 · 56,4 · 29,4 | 9 · 59,8 · 2,5 | 7 · 54,4 · 5 | 9 · 57,4 · 24,4 | 9 · 64,7 · 8,3 |
| 5 | 1 | 0,3 | 18/24 | 3,7 | 7 · 45 · 0 | 10 · 56 · 32,8 | 9 · 57,7 · 4,2 | 7 · 54,3 · 5 | 9 · 56 · 24,4 | 9 · 64,3 · 8,3 |
| 4 | 1,1 | 0,3 | 17/24 | 3,5 | 7 · 33,8 · 0 | 10 · 36,9 · 31,7 | 9,5 · 33,8 · 0 | 8 · 38,6 · 0 | 10 · 42,9 · 18,9 | 9 · 40,8 · 17,5 |
| 4 | 1,3 | 0,2 | 17/24 | 3,7 | 7 · 33,7 · 0 | 11 · 36,1 · 32,2 | 10 · 33,6 · 0 | 8 · 38,2 · 0 | 11 · 40,9 · 19,4 | 10 · 37,5 · 20 |
| 4 | 1,2 | 0,1 | 17/24 | 4,2 | 6 · 40 · 0 | 9 · 43,2 · 30 | 8 · 39,8 · 0 | 7 · 43 · 0 | 9 · 47,5 · 16,7 | 8 · 45,9 · 16,7 |
| 4 | 1,3 | 0 | 17/24 | 4,4 | 6 · 40,1 · 0 | 9 · 43,4 · 29,4 | 8 · 41,3 · 0 | 6 · 43,1 · 0 | 9 · 48,1 · 16,7 | 8 · 46 · 15,8 |
| 6 | 1,1 | 0,3 | 16/24 | 3,4 | 8 · 54,1 · 0 | 11 · 57,6 · 26,1 | 10 · 55,9 · 1,7 | 8 · 61 · 5 | 10 · 64,7 · 29,4 | 10 · 64,2 · 10 |
| 4 | 1,2 | 0,3 | 16/24 | 3,5 | 8 · 33,5 · 0 | 11,5 · 34,1 · 32,2 | 10 · 31,2 · 0 | 9 · 33,6 · 0 | 11 · 38,7 · 19,4 | 10 · 35,4 · 21,7 |
| 6 | 1,2 | 0,2 | 15/24 | 3,9 | 8 · 55,7 · 0 | 11 · 60,9 · 25,6 | 10 · 56,5 · 1,7 | 8 · 63,8 · 5 | 10 · 68,6 · 29,4 | 10 · 68,6 · 10 |
| 4 | 1,3 | 0,3 | 15/24 | 4 | 9 · 30,6 · 0 | 12 · 31 · 32,8 | 12 · 29,6 · 0 | 9,5 · 33,5 · 0 | 11,5 · 33,7 · 20 | 11 · 32,7 · 26,7 |
| 5 | 1,2 | 0,1 | 15/24 | 4,1 | 7 · 45,6 · 0 | 9 · 56,5 · 28,3 | 8 · 62,5 · 2,5 | 7 · 55,6 · 5 | 9 · 58,3 · 24,4 | 8 · 65 · 8,3 |
| 4 | 1,2 | 0 | 15/24 | 4,7 | 6 · 43,1 · 0 | 8 · 45,7 · 27,8 | 8 · 43,1 · 0 | 6 · 44,3 · 0 | 8 · 53,9 · 15,6 | 8 · 47,7 · 15,8 |
| 4 | 1 | 0,2 | 15/24 | 4,7 | 6 · 43 · 0 | 8 · 45,1 · 28,3 | 8 · 42,9 · 0 | 6 · 43,4 · 0 | 8 · 50,8 · 15,6 | 8 · 47,6 · 15,8 |
| 4 | 1,1 | 0,1 | 15/24 | 4,7 | 6 · 43,1 · 0 | 8 · 45,5 · 28,3 | 8 · 43 · 0 | 6 · 43,4 · 0 | 8 · 51 · 15,6 | 8 · 47,7 · 15,8 |
| 4 | 1 | 0,1 | 15/24 | 5,5 | 5 · 44,2 · 0 | 7 · 47,2 · 25,6 | 7 · 46,3 · 0 | 6 · 52,3 · 0 | 8 · 58,7 · 15 | 6 · 57,6 · 8,3 |
| 4 | 1,1 | 0 | 15/24 | 5,5 | 5 · 44,2 · 0 | 7 · 49,3 · 25,6 | 7 · 46,3 · 0 | 6 · 52,2 · 0 | 8 · 58,7 · 15 | 6 · 57,2 · 8,3 |
| 3 | 1 | 0 | 15/24 | 6,1 | 5 · 34,5 · 0 | 6 · 43,1 · 17,2 | 6 · 47,8 · 0 | 5 · 43,2 · 0 | 6 · 46,6 · 13,9 | 6 · 52,1 · 3,3 |
| 6 | 1,3 | 0,1 | 14/24 | 4,3 | 7 · 55,8 · 0 | 10 · 62,5 · 25 | 10 · 60,5 · 0 | 8 · 64,5 · 5 | 9 · 69,8 · 29,4 | 9 · 71,4 · 9,2 |
| 3 | 1,2 | 0,2 | 14/24 | 4,6 | 7 · 26,4 · 0 | 9 · 30,9 · 22,2 | 9 · 33,9 · 0 | 7 · 32,4 · 0 | 9 · 36,6 · 24,4 | 8 · 36,9 · 21,7 |
| 3 | 1,1 | 0 | 14/24 | 5,7 | 5 · 33,6 · 0 | 7 · 38,8 · 17,8 | 7 · 43 · 0 | 5 · 42,3 · 0 | 7,5 · 43,3 · 20 | 6 · 43,3 · 7,5 |
| 3 | 1 | 0,1 | 14/24 | 5,8 | 5 · 33,5 · 0 | 7 · 38,8 · 17,8 | 7 · 43,1 · 0 | 5 · 42,3 · 0 | 7 · 43,3 · 19,4 | 6 · 43,4 · 6,7 |
| 4 | 1 | 0 | 14/24 | 6,3 | 5 · 47,3 · 0 | 6 · 52,9 · 23,3 | 6 · 52,2 · 0 | 5 · 54 · 0 | 6,5 · 60,3 · 13,9 | 6 · 59,1 · 6,7 |
| 3 | 1,3 | 0,3 | 14/24 | 6,7 | 9 · 21 · 0 | 12 · 26,5 · 33,9 | 11 · 27,5 · 7,5 | 9 · 27 · 0 | 11 · 29,4 · 38,9 | 10 · 29,3 · 34,2 |
| 5 | 1,3 | 0 | 13/24 | 4,6 | 7 · 45,8 · 0 | 8 · 56,6 · 28,3 | 8 · 63,2 · 0,8 | 7 · 55,6 · 5 | 9 · 61 · 24,4 | 8 · 69 · 8,3 |
| 6 | 1 | 0,3 | 13/24 | 4,6 | 7 · 61,3 · 0 | 10 · 63 · 25 | 9 · 61,2 · 0 | 7,5 · 64,6 · 5 | 9 · 71,6 · 29,4 | 9 · 71,5 · 8,3 |
| 3 | 1,3 | 0,1 | 13/24 | 4,7 | 7 · 26,8 · 0 | 9 · 31,3 · 21,1 | 8 · 34 · 0 | 6,5 · 32,8 · 0 | 9 · 37 · 23,9 | 8 · 36,9 · 19,2 |
| 6 | 1,1 | 0,2 | 13/24 | 4,9 | 7 · 61,5 · 0 | 10 · 63,7 · 24,4 | 9 · 62,4 · 0 | 7 · 65 · 5 | 9 · 71,6 · 29,4 | 9 · 75,3 · 8,3 |
| 3 | 1,1 | 0,3 | 13/24 | 5 | 7 · 23,5 · 0 | 9 · 29,2 · 23,3 | 9 · 33,8 · 0 | 7 · 32 · 0 | 9 · 33,7 · 24,4 | 8 · 36,7 · 23,3 |
| 3 | 1 | 0,3 | 13/24 | 5 | 6 · 27,3 · 0 | 9 · 33,4 · 21,1 | 8 · 35,2 · 0 | 6 · 33,4 · 0 | 8 · 37,9 · 23,3 | 8 · 37,9 · 16,7 |
| 3 | 1,3 | 0,2 | 13/24 | 5,2 | 8 · 23,2 · 0 | 10 · 27,5 · 25,6 | 9 · 31,3 · 0 | 7 · 27,7 · 0 | 10 · 33,4 · 26,7 | 9 · 33,5 · 25,8 |
| 3 | 1,2 | 0,3 | 13/24 | 5,3 | 8 · 23,1 · 0 | 10 · 27,3 · 26,7 | 10 · 31 · 1,7 | 8 · 27,6 · 0 | 10 · 32,2 · 27,8 | 10 · 33,5 · 28,3 |
| 3 | 1,2 | 0 | 13/24 | 5,3 | 5 · 29,3 · 0 | 7 · 34,6 · 19,4 | 7 · 39,5 · 0 | 6 · 38,9 · 0 | 8 · 42,3 · 21,1 | 8 · 42,1 · 10,8 |
| 3 | 1,1 | 0,1 | 13/24 | 5,3 | 5 · 27,7 · 0 | 7 · 34,5 · 19,4 | 7 · 39,6 · 0 | 6 · 38,5 · 0 | 8 · 42,3 · 21,1 | 8 · 41,9 · 10 |
| 3 | 1 | 0,2 | 13/24 | 5,4 | 5 · 27,7 · 0 | 7 · 34,4 · 20,6 | 7 · 39,6 · 0 | 6 · 37,7 · 0 | 8 · 42,3 · 21,7 | 8 · 41,9 · 10 |
| 3 | 1,3 | 0 | 12/24 | 5,1 | 6 · 27,6 · 0 | 8 · 34 · 21,1 | 8 · 38,1 · 0 | 6 · 33,7 · 0 | 8 · 38,8 · 23,3 | 8 · 38,6 · 15 |
| 3 | 1,2 | 0,1 | 12/24 | 5,2 | 6 · 27,5 · 0 | 8 · 33,9 · 21,1 | 8 · 38 · 0 | 6 · 33,7 · 0 | 8 · 38,5 · 23,3 | 8 · 38,5 · 15,8 |
| 3 | 1,1 | 0,2 | 12/24 | 5,2 | 6 · 27,5 · 0 | 8 · 33,7 · 21,1 | 8 · 36,7 · 0 | 6 · 33,5 · 0 | 8 · 38,3 · 23,3 | 8 · 38,5 · 15,8 |
| 5 | 1 | 0,2 | 12/24 | 5,3 | 6 · 47,1 · 0 | 8 · 56,9 · 23,9 | 8 · 63,9 · 0,8 | 6 · 55,8 · 5 | 8 · 64,2 · 24,4 | 8 · 70,7 · 8,3 |
| 6 | 1,2 | 0,1 | 12/24 | 5,6 | 7 · 62,8 · 0 | 9 · 63,9 · 22,2 | 9 · 68,4 · 0 | 7 · 69,5 · 5 | 9 · 71,6 · 29,4 | 8 · 76 · 8,3 |
| 5 | 1,1 | 0,1 | 12/24 | 5,6 | 6 · 47,1 · 0 | 8 · 57 · 23,9 | 7 · 64,3 · 0 | 6 · 58 · 5 | 8 · 64,6 · 23,9 | 8 · 71,4 · 8,3 |
| 6 | 1,3 | 0 | 12/24 | 5,9 | 6 · 63,7 · 0 | 9 · 63,9 · 21,7 | 9 · 69,2 · 0 | 7 · 69,5 · 5 | 9 · 71,6 · 29,4 | 8 · 76,3 · 8,3 |
| 5 | 1,2 | 0 | 11/24 | 5,6 | 6 · 47,3 · 0 | 8 · 57,4 · 23,3 | 7 · 64,9 · 0 | 6 · 60,3 · 5 | 8 · 64,7 · 23,9 | 8 · 71,5 · 8,3 |
| 6 | 1 | 0,2 | 10/24 | 6,9 | 6 · 63,8 · 0 | 9 · 71,5 · 20,6 | 8 · 69,5 · 0 | 7 · 71,5 · 5 | 8,5 · 77,8 · 29,4 | 8 · 77,8 · 8,3 |
| 5 | 1 | 0,1 | 10/24 | 7 | 6 · 55,6 · 0 | 7 · 65,7 · 16,7 | 7 · 71,6 · 0 | 6 · 62 · 5 | 8 · 71,5 · 22,8 | 7 · 81,3 · 8,3 |
| 5 | 1,1 | 0 | 10/24 | 7,3 | 6 · 55,6 · 0 | 7 · 65,8 · 16,7 | 7 · 71,6 · 0 | 6 · 62 · 5 | 7 · 71,5 · 22,8 | 7 · 83,2 · 8,3 |
| 5 | 1 | 0 | 10/24 | 9 | 5 · 57,6 · 0 | 7 · 70,6 · 16,1 | 6 · 80 · 0 | 5 · 62,2 · 5 | 7 · 71,7 · 22,2 | 6 · 87,2 · 8,3 |
| 6 | 1,2 | 0 | 9/24 | 7,5 | 6 · 63,8 · 0 | 8 · 71,6 · 19,4 | 8 · 71,5 · 0 | 6 · 71,5 · 5 | 8 · 77,9 · 28,9 | 8 · 77,8 · 8,3 |
| 6 | 1,1 | 0,1 | 9/24 | 7,6 | 6 · 63,8 · 0 | 8 · 71,5 · 20 | 8 · 71,4 · 0 | 6 · 71,5 · 5 | 8 · 77,9 · 28,9 | 8 · 77,9 · 8,3 |
| 6 | 1 | 0,1 | 9/24 | 8,9 | 6 · 69,3 · 0 | 8 · 77,8 · 17,8 | 7 · 71,7 · 0 | 6 · 71,5 · 5 | 8 · 86,8 · 28,9 | 7 · 80,1 · 8,3 |
| 6 | 1,1 | 0 | 9/24 | 9,1 | 6 · 68,7 · 0 | 8 · 77,8 · 17,8 | 7 · 77 · 0 | 6 · 71,5 · 5 | 8 · 86,8 · 28,9 | 7 · 80 · 8,3 |
| 6 | 1 | 0 | 9/24 | 10,3 | 5,5 · 71,5 · 0 | 7 · 80,1 · 16,1 | 6 · 77,9 · 0 | 5 · 71,5 · 5 | 7 · 86,9 · 28,3 | 7 · 80,3 · 8,3 |

Sel kelompok: aksi bos median · Broken pertama % · % 3+ beruntun.

| Break | HP | z | Sasaran | Jarak | boss_l10·P-L10a·2 | boss_l10·P-L10a·3 | boss_l10·P-L10a·4 |
|---|---|---|---|---|---|---|---|
| 7 | 1,1 | 0,3 | 9/12 | 2,6 | 12 · 43,8 · 0 | 16 · 47,2 · 31,7 | 16 · 50,6 · 13,3 |
| 7 | 1,3 | 0,2 | 9/12 | 2,7 | 13 · 41,1 · 0 | 16 · 46,6 · 32,8 | 16 · 48,2 · 20 |
| 7 | 1,2 | 0,3 | 9/12 | 2,8 | 13 · 39,1 · 0 | 17 · 43,5 · 36,1 | 17 · 47,1 · 17,5 |
| 8 | 1,1 | 0,3 | 9/12 | 3,1 | 13 · 46,8 · 0 | 17 · 52,8 · 49,4 | 17 · 56,1 · 10 |
| 8 | 1,3 | 0,2 | 9/12 | 3,2 | 13 · 45 · 0 | 17 · 50,5 · 50,6 | 17 · 54,9 · 10,8 |
| 6 | 1,3 | 0,2 | 9/12 | 3,2 | 12 · 35,4 · 0 | 16 · 37,5 · 41,7 | 16 · 38,4 · 15,8 |
| 8 | 1,2 | 0,3 | 9/12 | 3,4 | 14 · 43 · 0 | 17 · 47,5 · 55 | 18 · 52,5 · 14,2 |
| 7 | 1,3 | 0,3 | 9/12 | 3,4 | 14 · 37,8 · 0 | 19 · 39,8 · 42,2 | 18 · 42 · 28,3 |
| 8 | 1,3 | 0,3 | 9/12 | 3,9 | 14 · 40,5 · 0 | 20 · 45,2 · 60,6 | 20 · 48 · 19,2 |
| 8 | 1,2 | 0,2 | 8/12 | 3,1 | 12 · 47,5 · 0 | 15 · 54 · 44,4 | 16 · 59,5 · 6,7 |
| 6 | 1 | 0,3 | 8/12 | 3,2 | 10,5 · 39,7 · 0 | 14 · 41,2 · 30 | 14 · 43,5 · 5 |
| 6 | 1,1 | 0,3 | 8/12 | 3,2 | 11 · 38,7 · 0 | 15 · 38,5 · 37,2 | 16 · 38,7 · 12,5 |
| 6 | 1,1 | 0,2 | 8/12 | 3,2 | 10 · 40,6 · 0 | 14 · 43,5 · 28,9 | 14 · 45,8 · 2,5 |
| 6 | 1,2 | 0,1 | 8/12 | 3,5 | 10 · 43 · 0 | 13 · 45,5 · 27,8 | 13 · 46,7 · 0 |
| 6 | 1,2 | 0,3 | 8/12 | 3,6 | 13 · 34,2 · 0 | 17 · 37 · 46,7 | 18 · 37,1 · 21,7 |
| 6 | 1 | 0,2 | 8/12 | 3,7 | 10 · 45,7 · 0 | 12 · 46,5 · 27,8 | 13 · 48 · 0 |
| 6 | 1,3 | 0 | 8/12 | 3,7 | 10 · 45 · 0 | 12 · 45,8 · 27,8 | 13 · 47,3 · 0 |
| 6 | 1,1 | 0,1 | 8/12 | 3,9 | 10 · 45,7 · 0 | 12 · 46,8 · 27,8 | 12 · 51 · 0 |
| 6 | 1,2 | 0 | 8/12 | 3,9 | 10 · 46,1 · 0 | 12 · 47,4 · 27,8 | 12 · 51,2 · 0 |
| 5 | 1 | 0,1 | 8/12 | 4,5 | 8,5 · 36,7 · 0 | 11 · 45,7 · 23,9 | 11 · 48,5 · 0 |
| 6 | 1,1 | 0 | 8/12 | 4,6 | 8 · 49,4 · 0 | 11 · 51,1 · 25,6 | 11 · 55,8 · 0 |
| 6 | 1 | 0,1 | 8/12 | 4,7 | 8 · 49,4 · 0 | 11 · 50,8 · 26,1 | 11 · 55,8 · 0 |
| 5 | 1,1 | 0 | 8/12 | 4,7 | 8 · 38,2 · 0 | 11 · 45,7 · 24,4 | 10,5 · 49,4 · 0 |
| 6 | 1 | 0 | 8/12 | 4,9 | 8 · 55,8 · 0 | 10 · 58,1 · 22,8 | 10 · 59,6 · 0 |
| 5 | 1 | 0 | 8/12 | 5 | 8 · 41,6 · 0 | 10 · 52,1 · 24,4 | 10 · 53,2 · 0 |
| 7 | 1,2 | 0,2 | 7/12 | 2,9 | 12 · 44,8 · 0 | 15 · 47,8 · 30 | 15 · 52,9 · 13,3 |
| 7 | 1 | 0,3 | 7/12 | 3 | 11 · 45,8 · 0 | 15 · 51,4 · 29,4 | 14,5 · 54 · 10,8 |
| 7 | 1,1 | 0,2 | 7/12 | 3 | 11 · 48 · 0 | 14 · 52,8 · 28,9 | 14 · 57,3 · 5,8 |
| 7 | 1,3 | 0,1 | 7/12 | 3,1 | 11 · 45,6 · 0 | 15 · 50,7 · 30 | 15 · 54 · 13,3 |
| 6 | 1,2 | 0,2 | 7/12 | 3,2 | 11 · 39,4 · 0 | 15 · 38,8 · 36,1 | 15 · 41 · 10 |
| 6 | 1,3 | 0,1 | 7/12 | 3,2 | 11 · 39,6 · 0 | 14 · 40,4 · 31,7 | 14 · 43,3 · 6,7 |
| 8 | 1,3 | 0,1 | 7/12 | 3,3 | 11 · 51,5 · 0 | 15 · 54 · 42,2 | 15 · 61,2 · 4,2 |
| 8 | 1 | 0,3 | 7/12 | 3,4 | 11 · 51,8 · 0 | 15 · 55 · 41,7 | 15 · 63,2 · 4,2 |
| 8 | 1,1 | 0,2 | 7/12 | 3,6 | 11 · 53 · 0 | 14 · 58,4 · 36,1 | 14 · 65,3 · 2,5 |
| 7 | 1,2 | 0,1 | 7/12 | 3,6 | 10 · 51,1 · 0 | 13 · 53,9 · 28,9 | 13 · 60,2 · 2,5 |
| 7 | 1,3 | 0 | 7/12 | 3,8 | 10 · 51,2 · 0 | 13 · 55,7 · 28,3 | 12 · 60,9 · 2,5 |
| 7 | 1 | 0,2 | 7/12 | 3,9 | 10 · 53 · 0 | 13 · 56,8 · 28,3 | 12 · 63,7 · 1,7 |
| 7 | 1,1 | 0,1 | 7/12 | 3,9 | 10 · 51,7 · 0 | 13 · 57,4 · 28,3 | 12 · 63,8 · 1,7 |
| 5 | 1,3 | 0 | 7/12 | 4 | 10 · 33 · 0 | 12 · 40 · 27,8 | 12 · 41,4 · 2,5 |
| 5 | 1,1 | 0,1 | 7/12 | 4,1 | 9 · 33,8 · 0 | 12 · 43 · 26,1 | 12 · 42,3 · 1,7 |
| 5 | 1 | 0,2 | 7/12 | 4,1 | 9 · 33,6 · 0 | 12 · 41,5 · 26,1 | 12 · 42,1 · 2,5 |
| 7 | 1,2 | 0 | 7/12 | 4,1 | 10 · 53 · 0 | 12 · 58,6 · 28,3 | 12 · 63,8 · 0 |
| 5 | 1,2 | 0 | 7/12 | 4,1 | 9 · 34 · 0 | 12 · 43 · 26,7 | 12 · 45,5 · 1,7 |
| 4 | 1 | 0 | 7/12 | 5,5 | 7 · 33,6 · 0 | 10 · 38 · 26,1 | 9 · 36,3 · 0 |
| 5 | 1 | 0,3 | 6/12 | 3,5 | 11 · 29,3 · 0 | 14 · 38,5 · 30 | 14 · 38,6 · 10 |
| 5 | 1,2 | 0,2 | 6/12 | 3,6 | 11,5 · 28,8 · 0 | 15 · 36,2 · 34,4 | 15 · 36,5 · 15,8 |
| 5 | 1,2 | 0,1 | 6/12 | 3,8 | 10 · 31 · 0 | 13 · 39,7 · 28,9 | 13 · 40,8 · 6,7 |
| 5 | 1,3 | 0,1 | 6/12 | 3,9 | 11 · 29,2 · 0 | 14 · 37,9 · 33,3 | 14 · 38,6 · 13,3 |
| 8 | 1,2 | 0,1 | 6/12 | 3,9 | 10 · 53,1 · 0 | 14 · 60,7 · 35 | 13,5 · 66,1 · 2,5 |
| 5 | 1,1 | 0,2 | 6/12 | 3,9 | 10 · 30,6 · 0 | 13 · 38,7 · 28,9 | 13 · 40,4 · 7,5 |
| 5 | 1,3 | 0,2 | 6/12 | 4,1 | 12 · 26,2 · 0 | 16 · 33,6 · 43,3 | 17 · 33,7 · 23,3 |
| 8 | 1,3 | 0 | 6/12 | 4,1 | 10 · 53,1 · 0 | 13 · 61,1 · 33,3 | 13 · 66,4 · 2,5 |
| 5 | 1,2 | 0,3 | 6/12 | 4,2 | 13 · 25,9 · 0 | 17 · 33,3 · 46,1 | 17 · 32,1 · 24,2 |
| 6 | 1,3 | 0,3 | 6/12 | 4,2 | 13 · 33,1 · 0 | 19 · 33,4 · 54,4 | 19 · 33,6 · 24,2 |
| 8 | 1 | 0,2 | 6/12 | 4,3 | 10 · 56,4 · 0 | 13 · 63,7 · 31,7 | 13 · 70,7 · 0,8 |
| 5 | 1,3 | 0,3 | 6/12 | 4,7 | 14 · 23,7 · 0 | 18 · 29,6 · 50,6 | 18,5 · 29,7 · 27,5 |
| 8 | 1,2 | 0 | 6/12 | 4,7 | 10 · 56,7 · 0 | 12 · 64,2 · 31,1 | 12 · 71,4 · 0,8 |
| 4 | 1,3 | 0,2 | 6/12 | 5 | 12 · 23,3 · 0 | 16 · 24,8 · 50 | 16 · 23 · 15,8 |
| 7 | 1 | 0,1 | 6/12 | 5,2 | 8,5 · 55,9 · 0 | 11 · 61,5 · 28,3 | 11 · 71,3 · 0 |
| 7 | 1,1 | 0 | 6/12 | 5,2 | 8 · 55,8 · 0 | 11 · 61,5 · 28,3 | 11 · 70,2 · 0 |
| 4 | 1,2 | 0,3 | 6/12 | 5,4 | 12 · 21,5 · 0 | 16 · 23,4 · 50 | 18 · 22 · 20,8 |
| 4 | 1,3 | 0,3 | 6/12 | 6 | 13 · 20,4 · 0 | 19 · 22 · 56,1 | 19 · 20,2 · 27,5 |
| 5 | 1,1 | 0,3 | 5/12 | 3,7 | 12 · 27,9 · 0 | 15 · 34,9 · 37,2 | 16 · 34,4 · 20,8 |
| 8 | 1,1 | 0,1 | 5/12 | 4,5 | 10 · 60,1 · 0 | 13 · 64 · 31,1 | 12 · 71,1 · 0,8 |
| 4 | 1,1 | 0,1 | 5/12 | 5,1 | 9 · 29,4 · 0 | 12 · 33,4 · 36,1 | 12 · 29,6 · 1,7 |
| 4 | 1,1 | 0,3 | 5/12 | 5,1 | 11 · 23,9 · 0 | 16 · 25,6 · 48,9 | 15 · 23,3 · 13,3 |
| 4 | 1,2 | 0 | 5/12 | 5,2 | 9 · 29,4 · 0 | 11 · 33,5 · 35 | 12 · 30,1 · 1,7 |
| 4 | 1 | 0,2 | 5/12 | 5,3 | 9 · 28,2 · 0 | 12 · 31,5 · 37,8 | 12 · 28,8 · 1,7 |
| 4 | 1,2 | 0,1 | 5/12 | 5,3 | 9 · 27,2 · 0 | 13 · 28,9 · 42,2 | 13 · 27,8 · 2,5 |
| 4 | 1,1 | 0,2 | 5/12 | 5,5 | 9 · 26,7 · 0 | 13 · 28,4 · 43,9 | 13 · 27,3 · 5 |
| 8 | 1 | 0,1 | 5/12 | 5,5 | 9 · 61,3 · 0 | 11 · 65,1 · 29,4 | 11 · 74,5 · 0 |
| 4 | 1,1 | 0 | 5/12 | 5,5 | 8 · 32,2 · 0 | 10 · 34 · 30 | 10 · 33,6 · 0,8 |
| 4 | 1,3 | 0 | 5/12 | 5,5 | 9 · 27,4 · 0 | 12 · 29,5 · 38,3 | 12 · 27,9 · 1,7 |
| 4 | 1 | 0,1 | 5/12 | 5,6 | 8 · 31,1 · 0 | 10 · 34 · 31,1 | 10 · 33,6 · 0,8 |
| 8 | 1,1 | 0 | 5/12 | 5,8 | 8 · 61,3 · 0 | 11 · 69,1 · 29,4 | 11 · 74,5 · 0 |
| 7 | 1 | 0 | 5/12 | 6,2 | 8 · 62,3 · 0 | 10 · 69,3 · 28,3 | 10 · 74,8 · 0 |
| 8 | 1 | 0 | 5/12 | 6,8 | 8 · 64,1 · 0 | 10 · 74,7 · 28,9 | 10 · 81,5 · 0 |
| 4 | 1,2 | 0,2 | 4/12 | 5 | 11 · 24,2 · 0 | 15 · 26,4 · 47,2 | 15 · 24,8 · 10,8 |
| 4 | 1,3 | 0,1 | 4/12 | 5,2 | 11 · 24,4 · 0 | 13 · 27,6 · 45 | 14 · 26,2 · 7,5 |
| 4 | 1 | 0,3 | 4/12 | 5,5 | 9 · 26,5 · 0 | 14 · 28 · 45,6 | 13 · 26,5 · 7,5 |

### Berkas dan cara menjalankan

Semua di `tests/`, cabang `claude/sim-rz18c`:

| Berkas | Isi |
|---|---|
| `sim_rz18c.js` | Penggerak: kait `PATCHES` (sama dengan SIM-RZ18b), kelompok, sasaran, pencarian kisi |
| `sim_rz18c_halaman.js` | Kode di halaman: aturan V2 + V3 (`window.__SIM`), profil, kebijakan, satu laga |
| `sim_rz18c_uji.js` | Uji kait (V0 = asli, V2, V3) |
| `sim_rz18c_tabel.js`, `sim_rz18c_laporan.js` | Penyusun `sim_rz18c_out/tabel.md` dan laporan ini dari `SIM-RZ18c-laporan.src.md` |
| `sim_rz18c_out/*.json` | Hasil mentah: `cari` (kisi), `pilih` (uji ulang), `terpilih`, `akhir` (V0 vs V3), `maks`, `diag_slot3` |

```
node tests/sim_rz18c_uji.js          # uji kait
node tests/sim_rz18c.js cari 30      # kisi penuh -> terpilih.json (bisa dilanjutkan bila terputus)
node tests/sim_rz18c.js pilih 100    # uji ulang bertahap vs terbaik-kisi
node tests/sim_rz18c.js akhir 100    # V0 vs V3 terpilih
node tests/sim_rz18c.js maks 100     # HP x1,30 dan z 0,30 di batas
SIM_DIAG_NAME=diag_slot3 SIM_DIAG='{"top":{"diagSlots":{"3":2}},"sizes":[3]}' node tests/sim_rz18c.js diag 100
node tests/sim_rz18c_tabel.js && node tests/sim_rz18c_laporan.js
```

Waktu jalan (4 halaman Chromium): cari ±2 jam, pilih 11 menit, akhir 14 menit, maks 11 menit, diag 3 menit.
- Halaman Chromium menumpuk memori.
- Pencarian membuka ulang halaman tiap 10 titik dan menyimpan tiap titik.
