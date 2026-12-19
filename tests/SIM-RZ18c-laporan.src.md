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

{{SEC:## Angka terpilih}}

- Pengali damage Sora ×1,00 (tetap, V3 butir 3).
- HP = HP dasar × pengali regu dari kode (1 / 1,55 / 2,05 / 2,50) × HP tambahan.
- z hanya berlaku selama bos belum Broken.

Stat lawan per ukuran regu (aturan sekarang vs V3) ada di lampiran.

**Jalan pencarian** (30 laga; baris terakhir per tingkat = terbaik di kisi):

{{SEC:## Pilihan bertahap}}

## 2. Hasil per lawan × ukuran regu × profil (V3 terpilih, 100 laga per kombinasi)

Kolom "aksi·Broken·beruntun": ✓/✗ untuk sasaran aksi bos, Broken pertama 35–60%, dan 3+ beruntun ≤ 5%. Sasaran maksimal 2 Broken tercapai di semua kelompok (kolom Broken 3+ selalu 0).

{{FILE:inti.md}}

Gabungan dengan kombinasi terkuat dan terlemah ada di lampiran "Hasil V3 terpilih"; semua kombinasi di "Hasil V3 per kombinasi".

**Aturan sekarang (V0) → V3, gabungan:**

{{FILE:ringkas.md}}

Jumlah kelompok yang memenuhi sasaran:

| Tingkat (kelompok) | Aksi bos | Broken pertama 35–60% | 3+ beruntun ≤ 5% | ≤ 2 Broken |
|---|---|---|---|---|
| Mini bos (15): V3 terpilih / HP dan z di batas / V0 | 9 / 8 / 0 | 9 / 7 / 2 | 11 / 11 / 15 | 15 / 15 / 3 |
| Extra Boss (6) | 5 / 5 / 0 | 6 / 5 / 2 | 3 / 3 / 2 | 6 / 6 / 2 |
| Bos Labirin (3) | 2 / 2 / 0 | 3 / 3 / 0 | 1 / 1 / 1 | 3 / 3 / 0 |

## 3. Bahaya (V3 terpilih)

{{FILE:bahaya.md}}

- **Sora tidak pernah tumbang** dan companion tidak pernah KO. Dengan HP ×1,30 dan z 0,30 (batas tuas), companion KO 0,2–0,3% di Bos Labirin; Sora tetap tidak tumbang.
- Median damage sering 0 karena tangkis 85% per ketukan menahan seluruh jurus.
- Damage terbesar ada di Bos Labirin 2 anggota: median 44–66 per anggota, p90 117–145. HP Sora sisa p10 = 230 dari 364.
- Mini bos solo Lv9: Penjaga Lv9 P-L5b p90 153 dari 309, HP Sora sisa p10 = 156.

## 4. Porsi target SINGLE per anggota

{{FILE:share.md}}

- **Sasaran Sora 20–30% SINGLE saat 4 anggota hidup tercapai di semua lawan: 25,4–26,4%** (n = 2025–3233 serangan). Aturan sekarang: 71–75% untuk arketipe `AGGRO_HIGH`.
- Tidak ada anggota yang jadi sasaran SINGLE lebih dari 2 kali beruntun. Di aturan sekarang sampai 8 kali.
- RANDOM per ketukan dan rincian per anggota: lampiran "Porsi target".

## 5. Pengaman mob

{{SEC:## Pengaman mob}}

**Lolos.**
- Median giliran Sora tidak naik di 16 kondisi; 5 kondisi turun 1 giliran (raider_mob5/10, slime_elite5/10, sentinel_elite5). Menang 100%.
- Sebabnya sama dengan SIM-RZ18b:
  - Tusukan Presisi kini skill BREAK, jadi dipakai melawan Penjarah yang lemah PIERCE.
  - Elite lebih jarang Broken, jadi lebih sering menyerang dan kena serangan balik.
- Kunci "tidak menumpuk" untuk Sora tidak terasa di mob: mob punya satu token, dan Pengendali Jarak hanya dipakai ke Penjaga Batu Lonceng.

## 6. Sasaran yang tidak tercapai, alasannya, dan tuas

**Pengaruh tuas** (rata-rata perubahan median antar-kelompok dan antar-titik kisi bila satu tuas naik dari batas bawah ke batas atas, tuas lain tetap; 30 laga):

{{SEC:## Pengaruh tuas}}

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

{{FILE:diag.md}}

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

{{FILE:maks.md}}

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

{{SEC:## Stat lawan}}

### Hasil V3 terpilih (gabungan, terkuat, terlemah)

{{SEC:## Hasil V3 terpilih}}

### Hasil V3 per kombinasi

{{SEC:## Hasil V3 per kombinasi}}

### Hasil aturan sekarang (V0)

{{SEC:## Hasil aturan sekarang (V0)}}

### Bahaya V0

{{SEC:## Bahaya (V0)}}

### Porsi target (lengkap)

{{SEC:## Porsi target}}

### Giliran bos hilang per sumber dan sumber damage (V3 terpilih)

Persen token giliran bos. "Mundur ditolak" = pergeseran AV_SHIFT yang ditolak kunci V3 per laga (dalam kurung: yang berasal dari Sora).

{{SEC:## Giliran bos hilang dan sumber damage (V3 terpilih)}}

### HP ×1,30 dan z 0,30 di batas (lengkap)

{{SEC:## Tuas di batas}}

### Kisi pencarian (30 laga per kondisi)

{{SEC:## Kisi mini bos}}

{{SEC:## Kisi Extra Boss}}

{{SEC:## Kisi Bos Labirin}}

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
