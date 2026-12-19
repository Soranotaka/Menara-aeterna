# SIM-RZ18d: verifikasi akhir RZ-18 (aturan V4)

Build acuan: HEAD `756e066` (v3.8-38), sama dengan SIM-RZ18b dan SIM-RZ18c.

Simulasi ini hanya membaca kode game:
- `js/*`, `index.html`, `sw.js`, `data_master.js` dan BUILD tidak diubah.
- Kait dipasang di salinan `tempur.js` di memori server uji.
- Tidak ada pencarian angka. Angka SIM-RZ18c dipakai apa adanya.

Skrip baru `tests/sim_rz18d*.js` diturunkan dari `tests/sim_rz18c*.js` (cabang `claude/sim-rz18c`). Skrip SIM-RZ18c tidak diubah.

## Ringkasan

**Jumlah kelompok yang memenuhi sasaran** (100 laga per kombinasi; V0, V3, dan V4 memakai benih yang sama):

{{FILE:tally.md}}

**Tercapai:**
- 4+ aksi bos beruntun 0% di semua kelompok, di V4 dan juga di V0/V3. Lihat bagian 2.1.
- Regu 2 di semua lawan: Penjaga D5 6–7, Ksatria Penjaga 9, eboss_l5 9–10, Bos Labirin 13.
- Broken pertama 35–60% di 21 dari 22 kelompok. SIM-RZ18c 16/22.
  - Mini bos Lv9–10 kini 41–56%; di V3 28–34%.
- Maksimal 2 Broken di semua kelompok.
- Porsi SINGLE Sora dengan 4 anggota 24,4–25,7%.
- Pengaman mob lolos: median giliran Sora tidak naik di satu pun dari 16 kondisi (11 sama, 5 turun 1).
- Menang 100%. Sora tidak pernah tumbang. Companion KO paling banyak 0,3% laga.

**Tidak tercapai:**
1. **Laga terlalu panjang di 3 kelompok regu 3–4:**
   - Ksatria Penjaga L10 regu 3 dan regu 4: 13 aksi, sasaran 8–11 (V3: 11 dan 10).
   - eboss_l5 P-L5a regu 3: 13 aksi, sasaran 9–12 (V3: 11).
2. **Mini bos solo Lv9: Kepala Penjarah Lv9 tetap 5 aksi (P-L5a dan P-L5b), sasaran 6–9.** Penjaga Batu Lonceng Lv9 8–9 aksi, tercapai.
3. **Broken pertama Penjaga Batu Lonceng Lv9 P-L5a tetap 33,6%**, kurang dari 35%. Break 5 tidak menggeser median, hanya menurunkan laga dengan 2 Broken dari 69% ke 31%.

**Laga dengan tepat 3 aksi bos beruntun naik:**
- Regu 3: 18–51% (V3: 11–46%).
- Regu 4: 6,5–30,5% (V3: 0,3–17,5%).
- Solo dan regu 2: 0%.
- Penyebab utamanya butir 4 (mundur hanya satu token), bukan sebar token party. Lihat bagian 3.

**Kepala Penjarah Lv5 solo** (hanya laporan): 4 aksi (P-L5a) dan 3 aksi (P-L5b), sama dengan V3. Broken pertama 43%.

## 0. Cara kerja

**Mesin** sama dengan SIM-RZ18c:
- Game sungguhan berjalan di Chromium tanpa layar (Playwright).
- Profil dibangun lewat API `Sistem`, tempur lewat `Tempur.start` dan `Tempur._test`.
- Phase Gate aktif.
- eboss_l5 lewat jalur naskah (tanpa Support Gauge), boss_l10 lewat objek BOSS peta (dengan assist_squad).
- RNG mesin dan RNG kebijakan berbenih tetap per laga. V0, V3, V4 memakai benih yang sama.
- 100 laga per kondisi.
- Profil, companion, kombinasi, lawan, dan kebijakan main sama dengan SIM-RZ18c (P-L5a, P-L5b, P-L10a; tangkis 85% per ketukan; QTE 50% Perfect).

**Tiga set aturan:**
- **V0:** aturan sekarang, `tempur.js` apa adanya.
- **V3:** aturan V3 dengan angka terpilih SIM-RZ18c. Ini titik pembanding.
- **V4:** V3 ditambah lima butir di bawah.

**Angka (tetap, tidak dicari ulang):**

{{SEC:## Angka V4}}

- Damage Sora ×1,00. HP = HP dasar × skala regu dari kode (1 / 1,55 / 2,05 / 2,50) × HP tambahan. z hanya berlaku selama bos belum Broken.
- Isian objek dikenali dari `speciesId@level`: Penjaga Batu Lonceng `md_z1_2` Lv9, proksi Kepala Penjarah `floor_7` Lv9, proksi Ksatria Penjaga L10 Lv10. Penjaga pintu D5 (Lv5) dan Kepala Penjarah Lv5 tetap memakai nilai tingkat 4.

**Cara memasang V4:**

| Butir V4 | Cara dipasang |
|---|---|
| 1. Batas 3 aksi beruntun | Di `advanceTurn` (`js/tempur.js:2460`), baris `const nextToken = B.ctbTokens[0];` diganti `__SIM.pickToken`. Token paling depan dilewati bila miliknya musuh yang tidak Broken dan sudah 3 aksi beruntun. Token itu tetap di antrean: AV-nya menjadi 0 saat waktu maju, lalu bertindak tepat sesudah anggota regu beraksi. Hitungan aksi (`onTurnStart`, sesudah `B.activeUnit = u;`) naik di tiap giliran musuh yang bukan giliran bangkit dari Broken. Hitungan kembali 0 di tiap giliran anggota regu. |
| 2. Sebar token awal party | Baris yang ditimpa: `const offset = (s * (baseAv / slots)) + trueRandom() * 3;` di `initCTB` (`js/tempur.js:2364`). Untuk anggota regu ditambah `k × baseAv / n`. k = urutan anggota di regu (Sora 0, lalu companion sesuai urutan `activeParty`), n = jumlah anggota hidup. Ini cara yang sama dengan token bos ke-s dari `slots` (`s × baseAv / slots`). Token awal anggota ke-k jadi di (0,5 + k/n) × giliran sendiri. Regu 4: 0,5 / 0,75 / 1,0 / 1,25. Regu 3: 0,5 / 0,83 / 1,17. Regu 2: 0,5 / 1,0. Solo tetap 0,5. Jitter 0–3 AV dan pemanggilan `trueRandom()` tetap, jadi urutan RNG tidak bergeser. |
| 3. Break dasar per objek | `scaleBS` kini menerima `spec`. `brkObj["speciesId@level"]` menimpa Break dasar tingkat, lalu dikali skala regu. |
| 4. Mundur satu token | `AV_SHIFT` positif ke musuh (bonus Perfect Pengendali Jarak +25%, bonus Perfect `nata_bash` +15%) memakai `__simShiftNear`. Yang digeser hanya token dengan AV terkecil milik musuh itu. Dorongan Broken 15% sudah satu token sejak V2. `shiori_u_intercept` (+30%) juga termasuk, tetapi tidak dipelajari di profil simulasi. |
| 5. Kunci satu kali mundur | Satu kunci per musuh untuk semua sumber: Sora, companion, dan dorongan Broken. Kunci dibuka di `onTurnStart` tiap kali musuh itu beraksi, dari slot mana pun. Giliran bangkit dari Broken bukan aksi, jadi tidak membuka kunci. Kalau kunci sudah terpakai, dorongan Broken dilewati, tetapi Broken tetap terjadi dan slot bangkitnya tetap hilang. |

Akibat butir 5 pada Pengendali Jarak Perfect yang memicu Broken: efek BREAK dijalankan lebih dulu dari bonus Perfect. Jadi dorongan Broken 15% (satu token) yang memakai kunci, dan bonus Perfect 25% ditolak. Di V3 keduanya berlaku.

**Uji kait** (`node tests/sim_rz18d_uji.js`, log di `sim_rz18d_out/uji.log`): 20 dari 20 lulus.
- **Semua penimpa dimatikan = `tempur.js` asli.** Salinan berkait (kait SIM-RZ18c + 5 kait V4) dengan `__SIM.v2 = false` dibandingkan dengan `tempur.js` tanpa kait. 12 kondisi × 8 laga: solo, regu 2/3/4, Extra Boss, Bos Labirin, mini bos, elite, mob. AV awal semua token, urutan giliran, menang, giliran Sora, aksi bos, dan HP akhir Sora dan musuh identik.
- **V3 di skrip ini = skrip SIM-RZ18c.** 12 kondisi × 6 laga identik dengan angka SIM-RZ18c dan V4 dimatikan.
- **Butir V4:**
  - Break 5/8/10/13 untuk ketiga objek Lv9–10. Penjaga D5 dan Kepala Penjarah Lv5 4/6/8/10. Slot 2/2/3/3.
  - Token awal regu 4 di 0,52 / 0,76 / 1,00 / 1,28. Token bos tidak berubah. Solo 0,5.
  - Pengendali Jarak Perfect [25, 0, 0] (V3: [25, 25, 25]). Nata [15, 0, 0].
  - Kunci: kedua kali 0. Giliran bangkit Broken tidak membuka. Aksi musuh membuka.
  - Dorongan Broken memakai kunci. Bila kunci terpakai, dorongan dilewati dan Broken tetap.
  - Batas beruntun: token party dijauhkan, urutan menjadi `BBBSBBBSS`. V3 memberi `BBBBBBBBB`.

**Definisi kolom** sama dengan SIM-RZ18c:
- **Aksi bos:** giliran bos yang dipakai bertindak, termasuk mengisi Telegraph. Slot yang hilang karena Broken tidak dihitung.
- **Broken pertama:** waktu CTB saat Broken pertama ÷ waktu CTB seluruh laga.
- **Beruntun:** aksi bos berturut-turut tanpa giliran anggota di antaranya. Slot hilang diabaikan.
  - "Tepat 3" = % laga yang runtunan terpanjangnya 3.
  - "4+" = % laga dengan runtunan 4 atau lebih.
- **Gabungan:** semua kombinasi companion digabung.

**Sasaran yang dipakai:**
- Aksi bos regu 3–4: Penjaga D5 dan Ksatria Penjaga 8–11, eboss_l5 9–12, boss_l10 16–20.
- Regu 2: minimal 75% batas bawah, yaitu ≥6 / ≥7 / ≥12.
- Mini bos solo Lv9 (Kepala Penjarah Lv9, Penjaga Lv9): 6–9.
- Kepala Penjarah Lv5 solo: hanya laporan.
- Untuk semua kelompok:
  - Broken pertama 35–60%.
  - Maksimal 2 Broken.
  - 4+ beruntun 0%.
  - Sora SINGLE 20–30% (khusus 4 anggota).

## 1. Hasil V4 per lawan × ukuran regu × profil

Kolom terakhir: ✓/✗ per sasaran (aksi bos · Broken pertama · 4+ beruntun · maksimal 2 Broken · SINGLE Sora). "–" berarti tidak berlaku.

{{FILE:inti.md}}

**V0 → V3 → V4 (gabungan).** 4+ selalu 0, jadi "3+ beruntun" = tepat 3.

{{FILE:ringkas.md}}

Kombinasi terkuat dan terlemah ada di lampiran "Hasil V4", semua kombinasi di "Hasil V4 per kombinasi".

## 2. Hasil per sasaran

### 2.1 4+ aksi bos beruntun: 0%, dijamin

- 4+ beruntun 0% di semua kelompok V4. Runtunan terpanjang 3.
- **Batas keras butir 1 tidak pernah terpicu.** Tidak ada token yang ditunda di 10.600 laga V4 (kolom "Aksi ke-4 ditunda" di lampiran selalu 0).
- **Di V0 dan V3, 4+ juga sudah 0%** (runtunan terpanjang 3), karena:
  - Bos paling banyak punya 3 slot.
  - Tiap token kembali ke giliran penuh (AV = 10000/SPD) sesudah bertindak.
  - SPD bos (113–121) tidak cukup cepat untuk menyalip satu anggota regu dengan token keempat.
- Jadi butir 1 adalah jaminan untuk lawan yang lebih cepat atau punya lebih banyak slot. Di Zona 1 butir ini tidak mengubah hasil.

**% laga dengan tepat 3 aksi beruntun** (gabungan):

| Ukuran regu | V0 | V3 | V4 |
|---|---|---|---|
| Solo | 0 | 0 | **0** |
| Regu 2 | 0–71 | 0–3,8 | **0** |
| Regu 3 | 0–19,2 | 11–46 | **18–51** |
| Regu 4 | 0–1 | 0,3–17,5 | **6,5–30,5** |

Di V0, mini bos selalu 2 slot dan Extra Boss/Bos Labirin selalu 3 slot. Rincian per kelompok ada di lampiran "V0 → V3 → V4 lengkap".


### 2.2 Panjang laga

- **Regu 2: semua tercapai.**
  - Penjaga D5: 6 (P-L5a), 7 (P-L5b).
  - Ksatria Penjaga: 9.
  - eboss_l5: 9, 10.
  - Bos Labirin: 13.
- **Regu 3–4: 9 dari 12.** Rata-rata naik 0–2 aksi dari V3.
  - Gagal karena terlalu panjang: Ksatria Penjaga regu 3 dan regu 4 (13; V3 11 dan 10), eboss_l5 P-L5a regu 3 (13; V3 11).
  - Yang lain tercapai: Penjaga D5 8–9, eboss_l5 12 (tiga kelompok), Bos Labirin 17.
- **Solo Lv9:**
  - Penjaga Batu Lonceng Lv9 8 dan 9: tercapai.
  - Kepala Penjarah Lv9 5 dan 5: tidak tercapai, naik 0–1 dari V3.
  - Laga Kepala Penjarah tetap selesai dalam 4 giliran Sora. Tusukan Presisi mengenai kelemahan PIERCE (damage ×1,25, Break −2).

**Sebab kenaikan**, dari diagnosa (100 laga; tiap diagnosa mematikan satu butir V4; bukan aturan V4):

| Kelompok | V3 | V4 | V4 tanpa Break 5 objek | V4 tanpa sebar (butir 2) | V4 mundur semua token (tanpa butir 4) |
|---|---|---|---|---|---|
| Ksatria Penjaga regu 3 | 11 | 13 | 12 | 12 | 12 |
| Ksatria Penjaga regu 4 | 10 | 13 | 12 | 12 | 12 |
| eboss_l5 P-L5a regu 3 | 11 | 13 | – | 12 | 12 |
| Kepala Penjarah Lv9 P-L5a / P-L5b | 4 / 5 | 5 / 5 | 4 / 5 | – | – |

- Tiap butir V4 menambah sekitar 1 aksi. Tidak ada satu butir yang menjadi penyebab tunggal.
- **Break 5:** Broken lebih jarang dua kali. Contoh Ksatria Penjaga regu 3: laga dengan 2 Broken 70% dengan Break 4, 30% dengan Break 5. Slot hilang karena Broken turun dari 10,8% token (V3) ke 8,4% (V4).
- **Butir 4:** Pengendali Jarak menghapus 2,4% token bos (V3: 7,6%), companion 0,9% (V3: 2,8%).
- **Butir 2:** companion kini mulai lebih belakang (sampai 1,25 giliran di regu 4), jadi regu bertindak lebih jarang di awal laga. Ini dugaan dari pola data, belum dibuktikan langkah demi langkah.

### 2.3 Broken pertama

- **21 dari 22 kelompok di 35–60%.** SIM-RZ18c 16/22.
- **Break 5 untuk Lv9–10 bekerja:**
  - Ksatria Penjaga 29,6–33,6% → 41–46%.
  - Kepala Penjarah Lv9 27,8–33,6% → 55,6–55,8%.
- Diagnosa "tanpa Break 5 objek" memisahkan kedua sumbernya:
  - Ksatria Penjaga: 33,4–38,6% dengan Break 4. Butir V4 lain sudah memundurkan Broken pertama sekitar 4–5 poin. Break 5 menambah 7–8 poin lagi.
  - Kepala Penjarah Lv9: 27,8 / 33,6% tanpa Break 5, sama dengan V3. Di sana seluruh kenaikan dari Break 5.
- **Satu-satunya yang gagal: Penjaga Batu Lonceng Lv9 P-L5a, 33,6%** (p10–p90 29–46%).
  - Mediannya sama di V3, V4, dan V4 dengan Break 4.
  - Break 5 hanya menurunkan laga dengan Broken kedua: 69% dengan Break 4 → 31% (V3: 75%).
  - Broken pertama terjadi pada giliran Sora yang sama. Pengendali Jarak (BLUNT lemah) −2 per aksi, ditambah Tebasan/Tusukan −1.
- Penjaga D5 (Break tetap 4) naik dari 44–55% ke 50–58%: tetap di dalam rentang.
- Kenaikan lain berasal dari butir 2, 4, dan 5 (butir 1 tidak pernah terpicu): laga lebih panjang dengan Break yang sama.

### 2.4 Maksimal 2 Broken, menang, bahaya

- Broken 3+ tidak pernah terjadi (kebal sesudah Broken kedua, V2).
- Menang 100% di semua kelompok. Sora tidak pernah tumbang.
- Companion KO: Ksatria Penjaga regu 3 0,2%, Bos Labirin regu 4 0,3%. Lainnya 0.
- HP Sora sisa p10 terendah: Penjaga Lv9 solo P-L5b 158 dari 309. Rincian di lampiran "Bahaya V4".

### 2.5 Porsi target SINGLE

{{SEC:## Porsi target}}

- **Sora 24,4–25,7% SINGLE saat 4 anggota hidup** di keenam kelompok regu 4. Sasaran 20–30% tercapai. Aturan sekarang 71–75%.
- Tidak ada anggota yang jadi sasaran SINGLE lebih dari 2 kali beruntun (pengaman V2).

### 2.6 Pengaman mob

{{SEC:## Pengaman mob}}

{{FILE:mobsum.md}} **Lolos** (batas: naik paling banyak 1). Menang 100%.

Butir V4 hampir tidak terasa pada mob:
- Mob punya 1 token, jadi butir 4 tidak mengubah apa-apa.
- Mob dilawan solo, jadi butir 2 juga tidak berlaku.
- Batas beruntun (butir 1) tidak terpicu.

## 3. Mengapa "tepat 3 beruntun" naik

Diagnosa yang sama dengan 2.2, kolom % laga tepat 3 beruntun:

| Kelompok | V3 | V4 | V4 tanpa sebar | V4 mundur semua token |
|---|---|---|---|---|
| Penjaga D5 P-L5a regu 3 / 4 | 14,3 / 0,3 | 44,7 / 21,3 | 60 / 47 | 12,7 / 0 |
| Penjaga D5 P-L5b regu 3 / 4 | 13,2 / 3,5 | 39,7 / 30,5 | 26 / 1,3 | 23,3 / 9,8 |
| Ksatria Penjaga regu 3 / 4 | 11,2 / 5,8 | 44,7 / 28,2 | 42,5 / 21 | 11 / 4,8 |
| eboss_l5 P-L5a regu 3 / 4 | 45,8 / 4 | 33,7 / 6,5 | 50 / 20,3 | 20,2 / 0,3 |
| eboss_l5 P-L5b regu 3 / 4 | 26 / 11,5 | 18 / 23,8 | 30,2 / 22,3 | 17,2 / 21,3 |
| Bos Labirin regu 3 / 4 | 31 / 17,5 | 51 / 20,3 | 41 / 26 | 32,2 / 8 |

- **Penyebab utamanya butir 4.** Kalau AV_SHIFT dari skill kembali memundurkan semua token, tepat 3 beruntun kembali ke kisaran V3 atau lebih rendah. Contoh: Ksatria Penjaga regu 3 11% (V4 45%), Penjaga D5 P-L5a 13% (V4 45%).
  - Dugaan sebab (dari pola data, belum dibuktikan langkah demi langkah): mundur satu token mendorong token bos terdekat ke arah dua token bos lain. Tiga token bos yang semula tersebar sepertiga giliran menjadi berkumpul dan bertindak berurutan.
  - Mundur semua token menggeser ketiganya bersama, jadi jarak antar-token tetap.
- **Butir 2 (sebar) tidak menurunkan tepat 3 beruntun secara umum.** Dengan sebar dibanding tanpa sebar:
  - Turun: Penjaga D5 P-L5a, eboss_l5 P-L5a, eboss_l5 P-L5b regu 3, Bos Labirin regu 4.
  - Naik: Penjaga D5 P-L5b (26% → 40%, 1,3% → 30,5%), Bos Labirin regu 3 (41% → 51%), Ksatria Penjaga sedikit (42,5% → 44,7%, 21% → 28,2%).
- **Ketergantungan pada kombinasi companion tetap ada, hanya pindah.**

  | Regu 3 | V3 | V4 |
  |---|---|---|
  | eboss_l5 P-L5a Toma+Shiori | 95% | 0% |
  | eboss_l5 P-L5a Nata+Shiori | 0% | 79% |
  | Bos Labirin Toma+Nata | 10% | 84% |
  | Bos Labirin Nata+Kensei | 86% | 40% |

  Rinciannya di lampiran "Hasil V4 per kombinasi".

  - Sebar memakai urutan regu (Sora lalu companion), jadi posisi awal bergantung pada siapa duduk di urutan berapa.
  - Dua anggota ber-SPD hampir sama tetap bergerak berdampingan sepanjang laga (janggal SIM-RZ18c no. 1).
- Pada regu 2 dan solo, tepat 3 beruntun 0% di V4. Bos 2 slot tidak bisa membentuk runtunan 3 tanpa token ketiga.

## 4. Hal janggal baru (tidak diperbaiki)

1. **Butir 1 tidak pernah terpicu di Zona 1** (bagian 2.1).
   - Dengan slot ≤ 3 dan SPD bos setara party, runtunan 4 tidak mungkin terjadi di V0, V3, maupun V4.
   - Kalau sasaran sebenarnya menurunkan 3 beruntun, batasnya perlu 2, bukan 3. Simulasi tidak menguji batas 2 karena kartu menyebut 3.
2. **Butir 4 menaikkan tepat 3 beruntun.** Mundur satu token mengumpulkan token bos (bagian 3). Ini berlawanan dengan arah butir 1 dan 2.
3. **Sebar memakai urutan regu.** Anggota terakhir di `activeParty` mulai di 1,25 giliran (regu 4).
   - Urutan regu di layar ikut menentukan tempo awal dan pola beruntun.
   - Kartu tidak menyebut urutan. Simulasi memakai urutan `B.allies`, yaitu Sora lalu `activeParty`.
4. **Kunci tidak dibuka oleh giliran bangkit dari Broken** (tafsiran "beraksi").
   - Sesudah Broken, mundur dari Sora atau companion ditolak sampai bos benar-benar bertindak.
   - Mundur yang ditolak kunci: 0–0,8 per laga. Dorongan Broken yang dilewati: 0–0,4 per laga. Lihat lampiran "Giliran bos hilang (V4)".
5. **Pengendali Jarak Perfect yang memicu Broken kini hanya mendorong 15%.** Dorongan Broken memakai kunci lebih dulu, lalu bonus Perfect 25% ditolak. Ini menjawab janggal SIM-RZ18c no. 3 dengan tafsiran "satu sumber".
6. **Break dasar 5 tidak menggeser Broken pertama Penjaga Batu Lonceng Lv9 P-L5a** (33,6% di Break 4 dan 5). Waktu Broken pertama di sana ditentukan oleh giliran Sora, bukan besar Break: 2 aksi Pengendali Jarak + 1 aksi lain.

Janggal SIM-RZ18b dan SIM-RZ18c lainnya masih berlaku (kode tempur tidak berubah).

## Lampiran

### Stat lawan per ukuran regu (sekarang, V3, V4)

{{SEC:## Stat lawan}}

### Hasil V4 (gabungan, terkuat, terlemah)

{{SEC:## Hasil V4}}

### V0 → V3 → V4 lengkap

{{SEC:## V0 V3 V4}}

### Hasil V4 per kombinasi

{{SEC:## Hasil V4 per kombinasi}}

### Bahaya V4

{{SEC:## Bahaya V4}}

### Giliran bos hilang, kunci, penundaan, sumber damage (V4)

Persen token giliran bos. "Mundur skill ditolak kunci" = AV_SHIFT dari skill yang ditolak per laga (dalam kurung: dari Sora). "Aksi ke-4 ditunda" = token yang dilewati butir 1 per laga (dalam kurung: % laga).

{{SEC:## Giliran bos hilang (V4)}}

### Giliran bos hilang (V3, pembanding)

{{SEC:## Giliran bos hilang (V3)}}

### Hasil V3 (angka SIM-RZ18c, benih sama)

{{SEC:## Hasil V3}}

### Hasil aturan sekarang (V0)

{{SEC:## Hasil V0}}

### Diagnosa (bukan aturan V4)

**V4 dengan Break dasar 4 untuk semua mini bos (isian objek dimatikan):**

{{SEC:## Diagnosa diag_brk4}}

**V4 tanpa sebar token party (butir 2 mati):**

{{SEC:## Diagnosa diag_tanpa_sebar}}

**V4 dengan AV_SHIFT skill ke semua token (butir 4 mati; dorongan Broken tetap satu token, kunci tetap):**

{{SEC:## Diagnosa diag_semua_token}}

### Berkas dan cara menjalankan

Semua di `tests/`, cabang `claude/sim-rz18d`:

| Berkas | Isi |
|---|---|
| `sim_rz18d.js` | Penggerak: kait `PATCHES` (SIM-RZ18c + 5 kait V4), kelompok, sasaran V4, mode `cek` / `akhir` / `diag` |
| `sim_rz18d_halaman.js` | Kode di halaman: aturan V2 + V3 + V4 (`window.__SIM`), profil, kebijakan, satu laga |
| `sim_rz18d_uji.js` | Uji kait: V0 = asli, V3 = skrip SIM-RZ18c, butir V4 |
| `sim_rz18d_tabel.js`, `sim_rz18d_laporan.js` | Penyusun `sim_rz18d_out/tabel.md` dan laporan ini dari `SIM-RZ18d-laporan.src.md` |
| `sim_rz18d_out/*.json`, `*.log` | Hasil mentah: `akhir` (V0, V3, V4), `diag_brk4`, `diag_tanpa_sebar`, `diag_semua_token`, `uji.log` |

```
node tests/sim_rz18d_uji.js          # uji kait
node tests/sim_rz18d.js akhir 100    # V4, V3, V0 (100 laga per kondisi)
SIM_DIAG_NAME=diag_brk4 SIM_DIAG='{"top":{"brkObj":{}},"enemies":["gate10","chief9","sentinel9"]}' node tests/sim_rz18d.js diag 100
SIM_DIAG_NAME=diag_tanpa_sebar SIM_DIAG='{"top":{"diagNoSpread":true},"sizes":[3,4]}' node tests/sim_rz18d.js diag 100
SIM_DIAG_NAME=diag_semua_token SIM_DIAG='{"top":{"diagAllTok":true},"sizes":[2,3,4]}' node tests/sim_rz18d.js diag 100
node tests/sim_rz18d_tabel.js && node tests/sim_rz18d_laporan.js
```

Waktu jalan (4 halaman Chromium): akhir 24 menit (V4 10, V3 9, V0 5), diag 2 + 5 + 2 menit, uji 2 menit.
