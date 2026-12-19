# SIM-RZ18d: verifikasi akhir RZ-18 (aturan V4)

Build acuan: HEAD `756e066` (v3.8-38), sama dengan SIM-RZ18b dan SIM-RZ18c.

Simulasi ini hanya membaca kode game:
- `js/*`, `index.html`, `sw.js`, `data_master.js` dan BUILD tidak diubah.
- Kait dipasang di salinan `tempur.js` di memori server uji.
- Tidak ada pencarian angka. Angka SIM-RZ18c dipakai apa adanya.

Skrip baru `tests/sim_rz18d*.js` diturunkan dari `tests/sim_rz18c*.js` (cabang `claude/sim-rz18c`). Skrip SIM-RZ18c tidak diubah.

## Ringkasan

**Jumlah kelompok yang memenuhi sasaran** (100 laga per kombinasi; V0, V3, dan V4 memakai benih yang sama):

| Sasaran | V0 (aturan sekarang) | V3 (SIM-RZ18c) | **V4** |
|---|---|---|---|
| Aksi bos regu 3–4 (mini bos 8–11, eboss_l5 9–12, boss_l10 16–20) | 0/12 | 12/12 | **9/12** |
| Aksi bos regu 2 (≥6 / ≥7 / ≥12) | 0/6 | 6/6 | **6/6** |
| Aksi bos mini bos solo Lv9 (6–9) | 0/4 | 2/4 | **2/4** |
| Broken pertama 35–60% (tanpa Kepala Penjarah Lv5) | 2/22 | 16/22 | **21/22** |
| 4+ aksi bos beruntun 0% | 24/24 | 24/24 | **24/24** |
| Maksimal 2 Broken | 5/24 | 24/24 | **24/24** |
| Sora SINGLE 20–30% (4 anggota) | 0/6 | 6/6 | **6/6** |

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

| Tingkat / objek | Break dasar | Break 1 / 2 / 3 / 4 anggota | HP tambahan | z | Slot 1 / 2 / 3 / 4 |
|---|---|---|---|---|---|
| Mini bos (nilai tingkat) | 4 | 4 / 6 / 8 / 10 | ×1,30 | 0,20 | 2 / 2 / 3 / 3 |
| ↳ isian objek `mon_z1_sentinel@9` | **5** | 5 / 8 / 10 / 13 | ×1,30 | 0,20 | 2 / 2 / 3 / 3 |
| ↳ isian objek `mon_z1_raider_chief@9` | **5** | 5 / 8 / 10 / 13 | ×1,30 | 0,20 | 2 / 2 / 3 / 3 |
| ↳ isian objek `mon_z1_sentinel@10` | **5** | 5 / 8 / 10 / 13 | ×1,30 | 0,20 | 2 / 2 / 3 / 3 |
| Extra Boss | 5 | 5 / 8 / 10 / 13 | ×1,20 | 0,30 | 2 / 2 / 3 / 3 |
| Bos Labirin | 7 | 7 / 11 / 14 / 18 | ×1,10 | 0,30 | 2 / 2 / 3 / 3 |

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

| Lawan | Profil | Anggota | Menang % | Aksi bos median (p10–p90) | Sasaran | Giliran Sora | Broken 0/1/2 % | Broken pertama % | % tepat 3 beruntun | % 4+ | Sora SINGLE % (4 hidup) | aksi · Broken · 4+ · ≤2 · SINGLE |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Penjaga pintu D5 | P-L5a | 2 | 100 | **6** (5–8) | ≥6 | 5 | 0/92/8 | 49,5 | 0 | 0 | – | ✓ ✓ ✓ ✓ – |
| Penjaga pintu D5 | P-L5a | 3 | 100 | **9** (7–11) | 8–11 | 4 | 0/97,8/2,2 | 55,7 | 44,7 | 0 | – | ✓ ✓ ✓ ✓ – |
| Penjaga pintu D5 | P-L5a | 4 | 100 | **8** (7–11) | 8–11 | 4 | 0/95,5/4,5 | 55,6 | 21,3 | 0 | 25,7 | ✓ ✓ ✓ ✓ ✓ |
| Penjaga pintu D5 | P-L5b | 2 | 100 | **7** (5–9) | ≥6 | 4 | 0,5/89,8/9,8 | 55,7 | 0 | 0 | – | ✓ ✓ ✓ ✓ – |
| Penjaga pintu D5 | P-L5b | 3 | 100 | **9** (7–12) | 8–11 | 4 | 0,2/92/7,8 | 57,5 | 39,7 | 0 | – | ✓ ✓ ✓ ✓ – |
| Penjaga pintu D5 | P-L5b | 4 | 100 | **9** (7–12) | 8–11 | 4 | 0/93,5/6,5 | 56,2 | 30,5 | 0 | 24,4 | ✓ ✓ ✓ ✓ ✓ |
| Ksatria Penjaga L10 | P-L10a | 2 | 100 | **9** (7–12,1) | ≥6 | 7 | 0/70,5/29,5 | 41,4 | 0 | 0 | – | ✓ ✓ ✓ ✓ – |
| Ksatria Penjaga L10 | P-L10a | 3 | 100 | **13** (10–15) | 8–11 | 7 | 0/70,5/29,5 | 45 | 44,7 | 0 | – | ✗ ✓ ✓ ✓ – |
| Ksatria Penjaga L10 | P-L10a | 4 | 100 | **13** (10–16) | 8–11 | 6 | 0/79,8/20,3 | 46,1 | 28,2 | 0 | 25,7 | ✗ ✓ ✓ ✓ ✓ |
| Kepala Penjarah Lv5 | P-L5a | 1 | 100 | **4** (2–4) | laporan | 3 | 0/91/9 | 43 | 0 | 0 | – | – ✓ ✓ ✓ – |
| Kepala Penjarah Lv5 | P-L5b | 1 | 100 | **3** (3–5) | laporan | 3 | 0/98/2 | 43,1 | 0 | 0 | – | – ✓ ✓ ✓ – |
| Kepala Penjarah Lv9 | P-L5a | 1 | 100 | **5** (4–7) | 6–9 | 4 | 0/99/1 | 55,6 | 0 | 0 | – | ✗ ✓ ✓ ✓ – |
| Kepala Penjarah Lv9 | P-L5b | 1 | 100 | **5** (5–7) | 6–9 | 4 | 1/99/0 | 55,8 | 0 | 0 | – | ✗ ✓ ✓ ✓ – |
| Penjaga Batu Lonceng Lv9 | P-L5a | 1 | 100 | **8** (7–10) | 6–9 | 7 | 0/69/31 | 33,6 | 0 | 0 | – | ✓ ✗ ✓ ✓ – |
| Penjaga Batu Lonceng Lv9 | P-L5b | 1 | 100 | **9** (7–10) | 6–9 | 6 | 0/88/12 | 38,7 | 0 | 0 | – | ✓ ✓ ✓ ✓ – |
| eboss_l5 | P-L5a | 2 | 100 | **9** (6–11) | ≥7 | 6 | 0/47,5/52,5 | 40,2 | 0 | 0 | – | ✓ ✓ ✓ ✓ – |
| eboss_l5 | P-L5a | 3 | 100 | **13** (10–16) | 9–12 | 6 | 0/73,3/26,7 | 48 | 33,7 | 0 | – | ✗ ✓ ✓ ✓ – |
| eboss_l5 | P-L5a | 4 | 100 | **12** (10–16) | 9–12 | 5 | 0/80,3/19,8 | 48,9 | 6,5 | 0 | 24,6 | ✓ ✓ ✓ ✓ ✓ |
| eboss_l5 | P-L5b | 2 | 100 | **10** (7–11) | ≥7 | 5 | 0/69/31 | 42,9 | 0 | 0 | – | ✓ ✓ ✓ ✓ – |
| eboss_l5 | P-L5b | 3 | 100 | **12** (9–16) | 9–12 | 5 | 0/86,8/13,2 | 52,9 | 18 | 0 | – | ✓ ✓ ✓ ✓ – |
| eboss_l5 | P-L5b | 4 | 100 | **12** (11–15) | 9–12 | 5 | 0/95,3/4,8 | 55,9 | 23,8 | 0 | 25,7 | ✓ ✓ ✓ ✓ ✓ |
| boss_l10 | P-L10a | 2 | 100 | **13** (10–16) | ≥12 | 9 | 0/74/26 | 47,2 | 0 | 0 | – | ✓ ✓ ✓ ✓ – |
| boss_l10 | P-L10a | 3 | 100 | **17** (14–22) | 16–20 | 8 | 0/75,3/24,7 | 48,4 | 51 | 0 | – | ✓ ✓ ✓ ✓ – |
| boss_l10 | P-L10a | 4 | 100 | **17** (14–21) | 16–20 | 8 | 0/87,3/12,8 | 52,9 | 20,3 | 0 | 25,4 | ✓ ✓ ✓ ✓ ✓ |

**V0 → V3 → V4 (gabungan).** 4+ selalu 0, jadi "3+ beruntun" = tepat 3.

| Lawan | Profil | Anggota | Aksi bos V0 → V3 → V4 | Broken pertama % V0 → V3 → V4 | % 3+ beruntun V0 → V3 → V4 | % 4+ V0 → V3 → V4 |
|---|---|---|---|---|---|---|
| Penjaga pintu D5 | P-L5a | 2 | 2 → 6 → **6** | 18,3 → 45,6 → 49,5 | 0 → 0 → 0 | 0 → 0 → 0 |
| Penjaga pintu D5 | P-L5a | 3 | 2 → 8 → **9** | 18,2 → 47,9 → 55,7 | 0 → 14,3 → 44,7 | 0 → 0 → 0 |
| Penjaga pintu D5 | P-L5a | 4 | 2 → 8 → **8** | 19,6 → 47,1 → 55,6 | 0 → 0,3 → 21,3 | 0 → 0 → 0 |
| Penjaga pintu D5 | P-L5b | 2 | 3 → 6 → **7** | 20,1 → 54,6 → 55,7 | 0 → 0 → 0 | 0 → 0 → 0 |
| Penjaga pintu D5 | P-L5b | 3 | 2 → 8 → **9** | 20 → 49,7 → 57,5 | 0 → 13,2 → 39,7 | 0 → 0 → 0 |
| Penjaga pintu D5 | P-L5b | 4 | 2 → 8 → **9** | 20,3 → 44,1 → 56,2 | 0 → 3,5 → 30,5 | 0 → 0 → 0 |
| Ksatria Penjaga L10 | P-L10a | 2 | 3 → 8 → **9** | 15 → 29,6 → 41,4 | 0 → 0 → 0 | 0 → 0 → 0 |
| Ksatria Penjaga L10 | P-L10a | 3 | 2 → 11 → **13** | 15 → 33,6 → 45 | 0 → 11,2 → 44,7 | 0 → 0 → 0 |
| Ksatria Penjaga L10 | P-L10a | 4 | 2 → 10 → **13** | 16,3 → 33,6 → 46,1 | 0 → 5,8 → 28,2 | 0 → 0 → 0 |
| Kepala Penjarah Lv5 | P-L5a | 1 | 2 → 4 → **4** | 47,2 → 43 → 43 | 0 → 0 → 0 | 0 → 0 → 0 |
| Kepala Penjarah Lv5 | P-L5b | 1 | 2 → 3 → **3** | 46,7 → 43,1 → 43,1 | 0 → 0 → 0 | 0 → 0 → 0 |
| Kepala Penjarah Lv9 | P-L5a | 1 | 4 → 4 → **5** | 29,8 → 27,8 → 55,6 | 0 → 0 → 0 | 0 → 0 → 0 |
| Kepala Penjarah Lv9 | P-L5b | 1 | 4 → 5 → **5** | 31,3 → 33,6 → 55,8 | 0 → 0 → 0 | 0 → 0 → 0 |
| Penjaga Batu Lonceng Lv9 | P-L5a | 1 | 4 → 7 → **8** | 23,5 → 33,6 → 33,6 | 0 → 0 → 0 | 0 → 0 → 0 |
| Penjaga Batu Lonceng Lv9 | P-L5b | 1 | 5 → 8 → **9** | 27,5 → 38,6 → 38,7 | 0 → 0 → 0 | 0 → 0 → 0 |
| eboss_l5 | P-L5a | 2 | 5 → 9 → **9** | 37,4 → 37,1 → 40,2 | 38,8 → 0 → 0 | 0 → 0 → 0 |
| eboss_l5 | P-L5a | 3 | 4 → 11 → **13** | 25,7 → 45,6 → 48 | 6,7 → 45,8 → 33,7 | 0 → 0 → 0 |
| eboss_l5 | P-L5a | 4 | 4 → 11 → **12** | 18,4 → 46,7 → 48,9 | 0 → 4 → 6,5 | 0 → 0 → 0 |
| eboss_l5 | P-L5b | 2 | 5 → 8 → **10** | 42,6 → 45,7 → 42,9 | 24 → 3,8 → 0 | 0 → 0 → 0 |
| eboss_l5 | P-L5b | 3 | 5 → 12 → **12** | 29,7 → 46 → 52,9 | 9,5 → 26 → 18 | 0 → 0 → 0 |
| eboss_l5 | P-L5b | 4 | 4 → 11 → **12** | 19,5 → 50,3 → 55,9 | 1 → 11,5 → 23,8 | 0 → 0 → 0 |
| boss_l10 | P-L10a | 2 | 8 → 12 → **13** | 30,7 → 43,6 → 47,2 | 71 → 0 → 0 | 0 → 0 → 0 |
| boss_l10 | P-L10a | 3 | 7 → 16 → **17** | 27,7 → 47,3 → 48,4 | 19,2 → 31 → 51 | 0 → 0 → 0 |
| boss_l10 | P-L10a | 4 | 6 → 16 → **17** | 21,4 → 49,5 → 52,9 | 0,8 → 17,5 → 20,3 | 0 → 0 → 0 |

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

| Lawan | Profil | Anggota | Sora % SINGLE saat 4 hidup: V0 → V3 → **V4** (n V4) | SINGLE V4: Sora · Toma · Nata · Shiori · Kensei (%) | RANDOM per ketukan V4: Sora · Toma · Nata · Shiori · Kensei (%) | Sasaran SINGLE sama beruntun maks V4 |
|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | – | 51 · 11,1 · 11,3 · 11,7 · 15 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | – | 32,5 · 16,1 · 15,6 · 17,2 · 18,6 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | 72,3 → 25,8 → **25,7** (2672) | 25,7 · 18,3 · 18,8 · 17,9 · 19,3 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | – | 50,7 · 11 · 10,8 · 12,5 · 15,1 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | – | 33,5 · 14,8 · 16,1 · 17,2 · 18,4 | - | 2 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | 75,4 → 26,4 → **24,4** (2888) | 24,4 · 17,9 · 18,6 · 18,7 · 20,3 | - | 2 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | – | 50,1 · 10,7 · 11,7 · 11,6 · 15,8 | - | 2 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | – | 33,5 · 16 · 16,2 · 15,9 · 18,4 | - | 2 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | 71,2 → 25,4 → **25,7** (3964) | 25,7 · 18,2 · 17,6 · 18,3 · 20,3 | - | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | – | 50,1 · 9,1 · 13,9 · 12,5 · 14,4 | 50,4 · 9,6 · 13,4 · 11,9 · 14,7 | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | – | 32,8 · 13,7 · 17,5 · 16,6 · 19,5 | 32,6 · 15,2 · 17 · 18,2 · 17,1 | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | 74,8 → 25,4 → **24,6** (2297) | 24,6 · 16,5 · 20,3 · 19,6 · 19 | 25,3 · 18,1 · 19,9 · 17,9 · 18,7 | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | – | 50,2 · 9,1 · 15 · 11,6 · 14,1 | 47,9 · 11,1 · 13 · 13,4 · 14,6 | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | – | 34,5 · 13,4 · 16,8 · 17 · 18,3 | 33,4 · 13,4 · 19,2 · 16,7 · 17,4 | 2 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | 72 → 25,8 → **25,7** (2230) | 25,7 · 18 · 18,4 · 18,3 · 19,5 | 23,6 · 18,4 · 20,1 · 18,6 · 19,3 | 2 |
| boss_l10 Alpha Padang | P-L10a | 2 | – | 50,7 · 9,8 · 14 · 11,1 · 14,4 | 50,9 · 9,5 · 14,7 · 11 · 13,9 | 2 |
| boss_l10 Alpha Padang | P-L10a | 3 | – | 33,7 · 14,8 · 18,2 · 15,5 · 17,7 | 33,8 · 15,1 · 16,8 · 16,1 · 18,2 | 2 |
| boss_l10 Alpha Padang | P-L10a | 4 | 74,1 → 25,8 → **25,4** (3407) | 25,5 · 17,3 · 18,5 · 19,5 · 19,2 | 24,1 · 17,4 · 19,5 · 19,1 · 19,9 | 2 |

- **Sora 24,4–25,7% SINGLE saat 4 anggota hidup** di keenam kelompok regu 4. Sasaran 20–30% tercapai. Aturan sekarang 71–75%.
- Tidak ada anggota yang jadi sasaran SINGLE lebih dari 2 kali beruntun (pengaman V2).

### 2.6 Pengaman mob

| Lawan | Profil | Menang % V0 / V4 | Giliran Sora median (p10–p90): V0 | V3 | V4 | Selisih median V4 − V0 | Broken 0/1/2: V0 → V4 |
|---|---|---|---|---|---|---|---|
| wolf_mob5 | P-L5a | 100 / 100 | 1 (1–1) | 1 (1–1) | 1 (1–1) | 0 | 97/3/0 → 97/3/0 |
| wolf_elite5 | P-L5a | 100 / 100 | 2 (1–2) | 2 (1–2) | 2 (1–2) | 0 | 19/81/0 → 95/5/0 |
| wolf_mob10 | P-L10a | 100 / 100 | 1 (1–2) | 1 (1–2) | 1 (1–2) | 0 | 63/34/3 → 63/33/4 |
| wolf_elite10 | P-L10a | 100 / 100 | 2 (2–3) | 2 (1–2) | 2 (1–2) | 0 | 6/77/17 → 92/8/0 |
| raider_mob5 | P-L5a | 100 / 100 | 2 (1,9–2) | 1 (1–1) | 1 (1–1) | -1 | 10/90/0 → 96/4/0 |
| raider_elite5 | P-L5a | 100 / 100 | 2 (2–2,1) | 2 (1–2) | 2 (1–2) | 0 | 0/100/0 → 93/7/0 |
| raider_mob10 | P-L10a | 100 / 100 | 2 (1–2) | 1 (1–2) | 1 (1–2) | -1 | 20/80/0 → 54/43/3 |
| raider_elite10 | P-L10a | 100 / 100 | 2 (2–3) | 2 (2–3) | 2 (2–3) | 0 | 0/100/0 → 85/15/0 |
| slime_mob5 | P-L5a | 100 / 100 | 2 (1–2) | 2 (1–2) | 2 (1–2) | 0 | 28/69/3 → 28/72/0 |
| slime_elite5 | P-L5a | 100 / 100 | 3 (2–4) | 2 (2–3) | 2 (2–3) | -1 | 0/89/11 → 80/20/0 |
| slime_mob10 | P-L10a | 100 / 100 | 2 (1–2) | 2 (1–3) | 2 (1–2,1) | 0 | 11/89/0 → 11/89/0 |
| slime_elite10 | P-L10a | 100 / 100 | 4 (3–4) | 3 (2–3) | 3 (2–3) | -1 | 0/46/54 → 23/77/0 |
| sentinel_mob5 | P-L5a | 100 / 100 | 2 (1–2) | 2 (1–2) | 2 (1–2) | 0 | 17/80/3 → 17/83/0 |
| sentinel_elite5 | P-L5a | 100 / 100 | 3 (2–3) | 2 (2–3) | 2 (2–3) | -1 | 0/94/6 → 56/43/1 |
| sentinel_mob10 | P-L10a | 100 / 100 | 2 (2–2) | 2 (2–2) | 2 (2–2) | 0 | 8/87/5 → 8/92/0 |
| sentinel_elite10 | P-L10a | 100 / 100 | 3 (3–4) | 3 (2–3) | 3 (2–3) | 0 | 0/54/46 → 11/89/0 |

Selisih median giliran Sora V4 − V0 di 16 kondisi: maks 0, min -1; naik di 0, sama di 11, turun di 5. **Lolos** (batas: naik paling banyak 1). Menang 100%.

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
| Kepala Penjarah Lv5 (md_z1_1) | V4 | 1272 / 1972 / 2608 / 3180 | 4 / 6 / 8 / 10 | 2 / 2 / 3 / 3 | 113 | PIERCE / SLASH |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | V4 | 1884 / 2920 / 3862 / 4709 | 5 / 8 / 10 / 13 | 2 / 2 / 3 / 3 | 113 | PIERCE / SLASH |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | V4 | 1884 / 2920 / 3862 / 4709 | 5 / 8 / 10 / 13 | 2 / 2 / 3 / 3 | 113 | BLUNT / SLASH,PIERCE |
| Penjaga Batu Lonceng Lv5 (pintu D5) | V4 | 1272 / 1972 / 2608 / 3180 | 4 / 6 / 8 / 10 | 2 / 2 / 3 / 3 | 113 | BLUNT / SLASH,PIERCE |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | V4 | 2037 / 3157 / 4175 / 5091 | 5 / 8 / 10 / 13 | 2 / 2 / 3 / 3 | 113 | BLUNT / SLASH,PIERCE |
| eboss_l5 Raja Serigala Lembah | V4 | 1817 / 2817 / 3726 / 4544 | 5 / 8 / 10 / 13 | 2 / 2 / 3 / 3 | 114 | SLASH / BLUNT |
| boss_l10 Alpha Padang | V4 | 3488 / 5406 / 7149 / 8719 | 7 / 11 / 14 / 18 | 2 / 2 / 3 / 3 | 121 | SLASH / BLUNT |

### Hasil V4 (gabungan, terkuat, terlemah)

| Lawan | Profil | Anggota | Baris | Menang % | Aksi bos / laga, median (p10–p90) | Sasaran | Giliran Sora | Broken 0 / 1 / 2 % | Broken pertama % laga, median (p10–p90) | % laga tepat 3 beruntun | % laga 4+ | aksi·Broken·4+·≤2 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | gabungan 4 kombinasi | 100 | 6 (5–8) | ≥6 | 5 | 0 / 92 / 8 | 49,5 (39,6–66,7) | 0 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | terkuat: toma | 100 | 6 (5–7) | ≥6 | 4 | 0 / 99 / 1 | 55,8 (46,1–71,5) | 0 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | terlemah: kensei | 100 | 8 (7–10) | ≥6 | 6 | 0 / 73 / 27 | 39,8 (33,4–49,5) | 0 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | gabungan 6 kombinasi | 100 | 9 (7–11) | 8–11 | 4 | 0 / 97,8 / 2,2 | 55,7 (45,5–67,4) | 44,7 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | terkuat: toma+nata | 100 | 8 (6–9,1) | 8–11 | 4 | 0 / 98 / 2 | 63,5 (48,9–71,6) | 35 | 0 | ✓✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | terlemah: shiori+kensei | 100 | 10 (8–13) | 8–11 | 5 | 0 / 98 / 2 | 48,8 (41,7–58,5) | 97 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | gabungan 4 kombinasi | 100 | 8 (7–11) | 8–11 | 4 | 0 / 95,5 / 4,5 | 55,6 (41,3–66,9) | 21,3 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | terkuat: toma+nata+shiori | 100 | 8 (6–10) | 8–11 | 4 | 0 / 99 / 1 | 65,3 (54,9–70,9) | 4 | 0 | ✓✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | terlemah: nata+shiori+kensei | 100 | 10 (8–11) | 8–11 | 5 | 0 / 86 / 14 | 46,9 (39,5–52,8) | 15 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | gabungan 4 kombinasi | 100 | 7 (5–9) | ≥6 | 4 | 0,5 / 89,8 / 9,8 | 55,7 (40,3–71,5) [n=398] | 0 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | terkuat: toma | 100 | 6 (5–8) | ≥6 | 4 | 2 / 98 / 0 | 56,1 (55,6–71,6) [n=98] | 0 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | terlemah: kensei | 100 | 8 (7–10) | ≥6 | 5 | 0 / 95 / 5 | 47,9 (39,7–59,5) | 0 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | gabungan 6 kombinasi | 100 | 9 (7–12) | 8–11 | 4 | 0,2 / 92 / 7,8 | 57,5 (42,1–72,7) [n=599] | 39,7 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | terkuat: toma+nata | 100 | 8 (6–9) | 8–11 | 3 | 1 / 99 / 0 | 64,7 (52,2–72,4) [n=99] | 3 | 0 | ✓✗✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | terlemah: shiori+kensei | 100 | 12 (9–14) | 8–11 | 4 | 0 / 100 / 0 | 57,8 (46,4–59) | 54 | 0 | ✗✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | gabungan 4 kombinasi | 100 | 9 (7–12) | 8–11 | 4 | 0 / 93,5 / 6,5 | 56,2 (41–68,2) | 30,5 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | terkuat: toma+nata+shiori | 100 | 8 (6–10) | 8–11 | 3 | 0 / 99 / 1 | 59,4 (49,9–66,9) | 18 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | terlemah: nata+shiori+kensei | 100 | 11 (9–12) | 8–11 | 4 | 0 / 85 / 15 | 41,2 (37–49,6) | 73 | 0 | ✓✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | gabungan 4 kombinasi | 100 | 9 (7–12,1) | ≥6 | 7 | 0 / 70,5 / 29,5 | 41,4 (33,4–54,1) | 0 | 0 | ✓✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | terkuat: toma | 100 | 8 (7–10) | ≥6 | 7 | 0 / 99 / 1 | 50,3 (43–52,4) | 0 | 0 | ✓✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | terlemah: kensei | 100 | 12 (11–14) | ≥6 | 10 | 0 / 56 / 44 | 36,8 (33,4–41,4) | 0 | 0 | ✓✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | gabungan 6 kombinasi | 100 | 13 (10–15) | 8–11 | 7 | 0 / 70,5 / 29,5 | 45 (33,4–56,6) | 44,7 | 0 | ✗✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | terkuat: toma+shiori | 100 | 11 (8–14) | 8–11 | 6 | 0 / 100 / 0 | 56,9 (47,5–67) | 22 | 0 | ✓✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | terlemah: nata+kensei | 100 | 15 (13–17) | 8–11 | 8 | 0 / 2 / 98 | 32,4 (27,5–35,8) | 59 | 0 | ✗✗✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | gabungan 4 kombinasi | 100 | 13 (10–16) | 8–11 | 6 | 0 / 79,8 / 20,3 | 46,1 (34,2–62,1) | 28,2 | 0 | ✗✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | terkuat: toma+nata+shiori | 100 | 10 (8–13) | 8–11 | 5 | 0 / 97 / 3 | 55,4 (45,7–63,3) | 24 | 0 | ✓✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | terlemah: toma+nata+kensei | 100 | 13 (13–15) | 8–11 | 7 | 0 / 51 / 49 | 37,5 (33,5–41,4) | 36 | 0 | ✗✓✓✓ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | solo | 100 | 4 (2–4) | laporan | 3 | 0 / 91 / 9 | 43 (33,4–43,5) | 0 | 0 | ·✓✓✓ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | solo | 100 | 3 (3–5) | laporan | 3 | 0 / 98 / 2 | 43,1 (33,7–43,4) | 0 | 0 | ·✓✓✓ |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5a | 1 | solo | 100 | 5 (4–7) | 6–9 | 4 | 0 / 99 / 1 | 55,6 (45,5–55,9) | 0 | 0 | ✗✓✓✓ |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5b | 1 | solo | 100 | 5 (5–7) | 6–9 | 4 | 1 / 99 / 0 | 55,8 (45,6–71,5) [n=99] | 0 | 0 | ✗✓✓✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | solo | 100 | 8 (7–10) | 6–9 | 7 | 0 / 69 / 31 | 33,6 (29,2–45,5) | 0 | 0 | ✓✗✓✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | solo | 100 | 9 (7–10) | 6–9 | 6 | 0 / 88 / 12 | 38,7 (33,4–45,8) | 0 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | gabungan 4 kombinasi | 100 | 9 (6–11) | ≥7 | 6 | 0 / 47,5 / 52,5 | 40,2 (29,6–50,3) | 0 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | terkuat: toma | 100 | 6 (6–7) | ≥7 | 5 | 0 / 15 / 85 | 40,2 (39,5–48,5) | 0 | 0 | ✗✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | terlemah: kensei | 100 | 10 (9–12) | ≥7 | 7 | 0 / 97 / 3 | 46,9 (46–55,2) | 0 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | gabungan 6 kombinasi | 100 | 13 (10–16) | 9–12 | 6 | 0 / 73,3 / 26,7 | 48 (40–55,8) | 33,7 | 0 | ✗✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | terkuat: toma+shiori | 100 | 10 (9–11) | 9–12 | 5 | 0 / 96 / 4 | 55,2 (46,4–55,9) | 0 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | terlemah: nata+kensei | 100 | 15 (14–17,1) | 9–12 | 7 | 0 / 82 / 18 | 48,6 (44,9–53,9) | 39 | 0 | ✗✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | gabungan 4 kombinasi | 100 | 12 (10–16) | 9–12 | 5 | 0 / 80,3 / 19,8 | 48,9 (40,3–53,1) | 6,5 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | terkuat: toma+shiori+kensei | 100 | 11 (10–12) | 9–12 | 5 | 0 / 99 / 1 | 50,3 (49,4–52,1) | 0 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | terlemah: nata+shiori+kensei | 100 | 15 (13,9–17) | 9–12 | 7 | 0 / 100 / 0 | 52,5 (46,5–54,1) | 25 | 0 | ✗✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | gabungan 4 kombinasi | 100 | 10 (7–11) | ≥7 | 5 | 0 / 69 / 31 | 42,9 (34,8–57) | 0 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | terkuat: toma | 100 | 7 (6–7,1) | ≥7 | 4 | 0 / 38 / 62 | 40,2 (33,5–40,6) | 0 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | terlemah: kensei | 100 | 10 (9–12) | ≥7 | 6 | 0 / 99 / 1 | 55,8 (53,3–66,9) | 0 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | gabungan 6 kombinasi | 100 | 12 (9–16) | 9–12 | 5 | 0 / 86,8 / 13,2 | 52,9 (43,9–69,2) | 18 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | terkuat: toma+shiori | 100 | 10 (9–11) | 9–12 | 4 | 0 / 86 / 14 | 54 (51,6–62) | 9 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | terlemah: nata+kensei | 100 | 16 (15–18) | 9–12 | 6 | 0 / 73 / 27 | 48,7 (41,7–53,3) | 6 | 0 | ✗✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | gabungan 4 kombinasi | 100 | 12 (11–15) | 9–12 | 5 | 0 / 95,3 / 4,8 | 55,9 (48–63,8) | 23,8 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | terkuat: toma+nata+shiori | 100 | 11 (10–12) | 9–12 | 4 | 0 / 96 / 4 | 55 (48,2–59,9) | 0 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | terlemah: nata+shiori+kensei | 100 | 15 (13–16) | 9–12 | 5 | 0 / 100 / 0 | 63,7 (59–68,9) | 10 | 0 | ✗✗✓✓ |
| boss_l10 Alpha Padang | P-L10a | 2 | gabungan 4 kombinasi | 100 | 13 (10–16) | ≥12 | 9 | 0 / 74 / 26 | 47,2 (38,3–60,3) | 0 | 0 | ✓✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 2 | terkuat: toma | 100 | 10 (8–11) | ≥12 | 7 | 0 / 85 / 15 | 50,1 (43–52,3) | 0 | 0 | ✗✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 2 | terlemah: kensei | 100 | 14 (13–16) | ≥12 | 10 | 0 / 86 / 14 | 47,1 (41,4–53) | 0 | 0 | ✓✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 3 | gabungan 6 kombinasi | 100 | 17 (14–22) | 16–20 | 8 | 0 / 75,3 / 24,7 | 48,4 (41,6–60,2) | 51 | 0 | ✓✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 3 | terkuat: toma+shiori | 100 | 14 (12–15) | 16–20 | 6 | 0 / 89 / 11 | 49,3 (42,8–58,7) | 46 | 0 | ✗✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 3 | terlemah: nata+kensei | 100 | 22 (21–24) | 16–20 | 10 | 0 / 69 / 31 | 45,9 (40,5–49) | 40 | 0 | ✗✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 4 | gabungan 4 kombinasi | 100 | 17 (14–21) | 16–20 | 8 | 0 / 87,3 / 12,8 | 52,9 (43,7–65,9) | 20,3 | 0 | ✓✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 4 | terkuat: toma+shiori+kensei | 100 | 15 (12–17) | 16–20 | 6 | 0 / 100 / 0 | 65,1 (55,7–76,9) | 13 | 0 | ✗✗✓✓ |
| boss_l10 Alpha Padang | P-L10a | 4 | terlemah: nata+shiori+kensei | 100 | 19,5 (16–23) | 16–20 | 9 | 0 / 100 / 0 | 57,2 (49,4–68,6) | 25 | 0 | ✓✓✓✓ |

### V0 → V3 → V4 lengkap

| Lawan | Profil | Anggota | Aksi bos: V0 → V3 → **V4** | Broken pertama %: V0 → V3 → V4 | Broken 2 %: V0 → V3 → V4 | % laga 3+ beruntun: V0 → V3 → V4 | % 4+: V0 → V3 → V4 | Giliran Sora: V0 → V3 → V4 |
|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | 2 → 6 → **6** | 18,3 → 45,6 → 49,5 | 63 → 20,5 → 8 | 0 → 0 → 0 | 0 → 0 → 0 | 3 → 5 → 5 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | 2 → 8 → **9** | 18,2 → 47,9 → 55,7 | 89,2 → 14,7 → 2,2 | 0 → 14,3 → 44,7 | 0 → 0 → 0 | 3 → 4 → 4 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | 2 → 8 → **8** | 19,6 → 47,1 → 55,6 | 90,6 → 19,3 → 4,5 | 0 → 0,3 → 21,3 | 0 → 0 → 0 | 3 → 4 → 4 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | 3 → 6 → **7** | 20,1 → 54,6 → 55,7 | 55,8 → 14,8 → 9,8 | 0 → 0 → 0 | 0 → 0 → 0 | 3 → 4 → 4 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | 2 → 8 → **9** | 20 → 49,7 → 57,5 | 70,3 → 14,5 → 7,8 | 0 → 13,2 → 39,7 | 0 → 0 → 0 | 3 → 4 → 4 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | 2 → 8 → **9** | 20,3 → 44,1 → 56,2 | 67,6 → 17 → 6,5 | 0 → 3,5 → 30,5 | 0 → 0 → 0 | 3 → 4 → 4 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | 3 → 8 → **9** | 15 → 29,6 → 41,4 | 86,5 → 71,5 → 29,5 | 0 → 0 → 0 | 0 → 0 → 0 | 5 → 7 → 7 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | 2 → 11 → **13** | 15 → 33,6 → 45 | 98 → 67,8 → 29,5 | 0 → 11,2 → 44,7 | 0 → 0 → 0 | 4 → 6 → 7 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | 2 → 10 → **13** | 16,3 → 33,6 → 46,1 | 99,8 → 64,8 → 20,3 | 0 → 5,8 → 28,2 | 0 → 0 → 0 | 4 → 6 → 6 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | 2 → 4 → **4** | 47,2 → 43 → 43 | 8 → 9 → 9 | 0 → 0 → 0 | 0 → 0 → 0 | 3 → 3 → 3 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | 2 → 3 → **3** | 46,7 → 43,1 → 43,1 | 1 → 2 → 2 | 0 → 0 → 0 | 0 → 0 → 0 | 2 → 3 → 3 |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5a | 1 | 4 → 4 → **5** | 29,8 → 27,8 → 55,6 | 53 → 70 → 1 | 0 → 0 → 0 | 0 → 0 → 0 | 5 → 5 → 4 |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5b | 1 | 4 → 5 → **5** | 31,3 → 33,6 → 55,8 | 31 → 40 → 0 | 0 → 0 → 0 | 0 → 0 → 0 | 4 → 4 → 4 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | 4 → 7 → **8** | 23,5 → 33,6 → 33,6 | 85 → 75 → 31 | 0 → 0 → 0 | 0 → 0 → 0 | 6 → 7 → 7 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | 5 → 8 → **9** | 27,5 → 38,6 → 38,7 | 81 → 54 → 12 | 0 → 0 → 0 | 0 → 0 → 0 | 5 → 6 → 6 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | 5 → 9 → **9** | 37,4 → 37,1 → 40,2 | 31,8 → 53,8 → 52,5 | 38,8 → 0 → 0 | 0 → 0 → 0 | 3 → 7 → 6 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | 4 → 11 → **13** | 25,7 → 45,6 → 48 | 70,5 → 34,8 → 26,7 | 6,7 → 45,8 → 33,7 | 0 → 0 → 0 | 3 → 6 → 6 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | 4 → 11 → **12** | 18,4 → 46,7 → 48,9 | 97,8 → 4,8 → 19,8 | 0 → 4 → 6,5 | 0 → 0 → 0 | 3 → 5 → 5 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | 5 → 8 → **10** | 42,6 → 45,7 → 42,9 | 14,8 → 24 → 31 | 24 → 3,8 → 0 | 0 → 0 → 0 | 3 → 5 → 5 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | 5 → 12 → **12** | 29,7 → 46 → 52,9 | 66 → 24,3 → 13,2 | 9,5 → 26 → 18 | 0 → 0 → 0 | 3 → 5 → 5 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | 4 → 11 → **12** | 19,5 → 50,3 → 55,9 | 96,8 → 9 → 4,8 | 1 → 11,5 → 23,8 | 0 → 0 → 0 | 3 → 5 → 5 |
| boss_l10 Alpha Padang | P-L10a | 2 | 8 → 12 → **13** | 30,7 → 43,6 → 47,2 | 86,7 → 42,8 → 26 | 71 → 0 → 0 | 0 → 0 → 0 | 5 → 9 → 9 |
| boss_l10 Alpha Padang | P-L10a | 3 | 7 → 16 → **17** | 27,7 → 47,3 → 48,4 | 93,7 → 27,8 → 24,7 | 19,2 → 31 → 51 | 0 → 0 → 0 | 5 → 7 → 8 |
| boss_l10 Alpha Padang | P-L10a | 4 | 6 → 16 → **17** | 21,4 → 49,5 → 52,9 | 98,3 → 14,8 → 12,8 | 0,8 → 17,5 → 20,3 | 0 → 0 → 0 | 5 → 8 → 8 |

### Hasil V4 per kombinasi

| Lawan | Profil | Anggota | Kombinasi | Aksi bos median (p10–p90) | Giliran Sora | Broken 0/1/2 | Broken pertama % | % tepat 3 beruntun | Aksi ke-4 ditunda / laga |
|---|---|---|---|---|---|---|---|---|---|
| sentinel5 | P-L5a | 2 | toma | 6 (5–7) | 4 | 0/99/1 | 55,8 | 0 | 0 |
| sentinel5 | P-L5a | 2 | nata | 6 (5–7) | 4 | 0/96/4 | 54,9 | 0 | 0 |
| sentinel5 | P-L5a | 2 | shiori | 6 (5–8) | 5 | 0/100/0 | 47,3 | 0 | 0 |
| sentinel5 | P-L5a | 2 | kensei | 8 (7–10) | 6 | 0/73/27 | 39,8 | 0 | 0 |
| sentinel5 | P-L5a | 3 | toma+nata | 8 (6–9,1) | 4 | 0/98/2 | 63,5 | 35 | 0 |
| sentinel5 | P-L5a | 3 | toma+shiori | 8 (6–10) | 4 | 0/100/0 | 59,9 | 33 | 0 |
| sentinel5 | P-L5a | 3 | toma+kensei | 9 (8–11) | 4 | 0/98/2 | 55,6 | 35 | 0 |
| sentinel5 | P-L5a | 3 | nata+shiori | 9 (7–10) | 4 | 0/99/1 | 50,8 | 35 | 0 |
| sentinel5 | P-L5a | 3 | nata+kensei | 10 (7–12) | 4 | 0/94/6 | 50,6 | 33 | 0 |
| sentinel5 | P-L5a | 3 | shiori+kensei | 10 (8–13) | 5 | 0/98/2 | 48,8 | 97 | 0 |
| sentinel5 | P-L5a | 4 | toma+nata+shiori | 8 (6–10) | 4 | 0/99/1 | 65,3 | 4 | 0 |
| sentinel5 | P-L5a | 4 | toma+nata+kensei | 9 (7–11) | 4 | 0/97/3 | 57,8 | 16 | 0 |
| sentinel5 | P-L5a | 4 | toma+shiori+kensei | 8 (7–11) | 4 | 0/100/0 | 60,8 | 50 | 0 |
| sentinel5 | P-L5a | 4 | nata+shiori+kensei | 10 (8–11) | 5 | 0/86/14 | 46,9 | 15 | 0 |
| sentinel5 | P-L5b | 2 | toma | 6 (5–8) | 4 | 2/98/0 | 56,1 | 0 | 0 |
| sentinel5 | P-L5b | 2 | nata | 7 (5–7) | 4 | 0/66/34 | 46,1 | 0 | 0 |
| sentinel5 | P-L5b | 2 | shiori | 7 (5–8,1) | 4 | 0/100/0 | 57 | 0 | 0 |
| sentinel5 | P-L5b | 2 | kensei | 8 (7–10) | 5 | 0/95/5 | 47,9 | 0 | 0 |
| sentinel5 | P-L5b | 3 | toma+nata | 8 (6–9) | 3 | 1/99/0 | 64,7 | 3 | 0 |
| sentinel5 | P-L5b | 3 | toma+shiori | 9 (7–10) | 3 | 0/100/0 | 71,6 | 52 | 0 |
| sentinel5 | P-L5b | 3 | toma+kensei | 10 (8–12) | 4 | 0/100/0 | 57,9 | 24 | 0 |
| sentinel5 | P-L5b | 3 | nata+shiori | 9 (7–11) | 4 | 0/74/26 | 47,9 | 52 | 0 |
| sentinel5 | P-L5b | 3 | nata+kensei | 11 (9–12) | 4 | 0/79/21 | 43,3 | 53 | 0 |
| sentinel5 | P-L5b | 3 | shiori+kensei | 12 (9–14) | 4 | 0/100/0 | 57,8 | 54 | 0 |
| sentinel5 | P-L5b | 4 | toma+nata+shiori | 8 (6–10) | 3 | 0/99/1 | 59,4 | 18 | 0 |
| sentinel5 | P-L5b | 4 | toma+nata+kensei | 9 (8–11) | 4 | 0/90/10 | 50,3 | 14 | 0 |
| sentinel5 | P-L5b | 4 | toma+shiori+kensei | 9 (7–12) | 4 | 0/100/0 | 58,2 | 17 | 0 |
| sentinel5 | P-L5b | 4 | nata+shiori+kensei | 11 (9–12) | 4 | 0/85/15 | 41,2 | 73 | 0 |
| gate10 | P-L10a | 2 | toma | 8 (7–10) | 7 | 0/99/1 | 50,3 | 0 | 0 |
| gate10 | P-L10a | 2 | nata | 9 (8–10) | 7 | 0/29/71 | 35,8 | 0 | 0 |
| gate10 | P-L10a | 2 | shiori | 9 (6–11,1) | 7 | 0/98/2 | 47,6 | 0 | 0 |
| gate10 | P-L10a | 2 | kensei | 12 (11–14) | 10 | 0/56/44 | 36,8 | 0 | 0 |
| gate10 | P-L10a | 3 | toma+nata | 12 (10–14) | 6 | 0/63/37 | 44,8 | 69 | 0 |
| gate10 | P-L10a | 3 | toma+shiori | 11 (8–14) | 6 | 0/100/0 | 56,9 | 22 | 0 |
| gate10 | P-L10a | 3 | toma+kensei | 13,5 (12–16) | 7 | 0/95/5 | 45,5 | 46 | 0 |
| gate10 | P-L10a | 3 | nata+shiori | 11 (9–13) | 6 | 0/67/33 | 38,8 | 17 | 0 |
| gate10 | P-L10a | 3 | nata+kensei | 15 (13–17) | 8 | 0/2/98 | 32,4 | 59 | 0 |
| gate10 | P-L10a | 3 | shiori+kensei | 13 (11–17) | 7 | 0/96/4 | 49,7 | 55 | 0 |
| gate10 | P-L10a | 4 | toma+nata+shiori | 10 (8–13) | 5 | 0/97/3 | 55,4 | 24 | 0 |
| gate10 | P-L10a | 4 | toma+nata+kensei | 13 (13–15) | 7 | 0/51/49 | 37,5 | 36 | 0 |
| gate10 | P-L10a | 4 | toma+shiori+kensei | 13 (10–16) | 6 | 0/100/0 | 54,1 | 45 | 0 |
| gate10 | P-L10a | 4 | nata+shiori+kensei | 13 (11–16) | 6 | 0/71/29 | 43,2 | 8 | 0 |
| eboss_l5 | P-L5a | 2 | toma | 6 (6–7) | 5 | 0/15/85 | 40,2 | 0 | 0 |
| eboss_l5 | P-L5a | 2 | nata | 10 (8–12) | 8 | 0/3/97 | 29,7 | 0 | 0 |
| eboss_l5 | P-L5a | 2 | shiori | 9 (8–10) | 6 | 0/75/25 | 41,1 | 0 | 0 |
| eboss_l5 | P-L5a | 2 | kensei | 10 (9–12) | 7 | 0/97/3 | 46,9 | 0 | 0 |
| eboss_l5 | P-L5a | 3 | toma+nata | 11 (9–11) | 5 | 0/64/36 | 48,1 | 0 | 0 |
| eboss_l5 | P-L5a | 3 | toma+shiori | 10 (9–11) | 5 | 0/96/4 | 55,2 | 0 | 0 |
| eboss_l5 | P-L5a | 3 | toma+kensei | 11 (10–12) | 5 | 0/72/28 | 47,6 | 0 | 0 |
| eboss_l5 | P-L5a | 3 | nata+shiori | 14 (13–15) | 6 | 0/27/73 | 43,1 | 79 | 0 |
| eboss_l5 | P-L5a | 3 | nata+kensei | 15 (14–17,1) | 7 | 0/82/18 | 48,6 | 39 | 0 |
| eboss_l5 | P-L5a | 3 | shiori+kensei | 14 (13–16) | 6 | 0/99/1 | 53,9 | 84 | 0 |
| eboss_l5 | P-L5a | 4 | toma+nata+shiori | 11 (10–13) | 5 | 0/69/31 | 45,6 | 1 | 0 |
| eboss_l5 | P-L5a | 4 | toma+nata+kensei | 12 (11–13) | 6 | 0/53/47 | 40,7 | 0 | 0 |
| eboss_l5 | P-L5a | 4 | toma+shiori+kensei | 11 (10–12) | 5 | 0/99/1 | 50,3 | 0 | 0 |
| eboss_l5 | P-L5a | 4 | nata+shiori+kensei | 15 (13,9–17) | 7 | 0/100/0 | 52,5 | 25 | 0 |
| eboss_l5 | P-L5b | 2 | toma | 7 (6–7,1) | 4 | 0/38/62 | 40,2 | 0 | 0 |
| eboss_l5 | P-L5b | 2 | nata | 10 (9–11) | 6 | 0/45/55 | 40,3 | 0 | 0 |
| eboss_l5 | P-L5b | 2 | shiori | 9 (8–10) | 5 | 0/94/6 | 48,5 | 0 | 0 |
| eboss_l5 | P-L5b | 2 | kensei | 10 (9–12) | 6 | 0/99/1 | 55,8 | 0 | 0 |
| eboss_l5 | P-L5b | 3 | toma+nata | 11 (8–11) | 4 | 0/71/29 | 52 | 38 | 0 |
| eboss_l5 | P-L5b | 3 | toma+shiori | 10 (9–11) | 4 | 0/86/14 | 54 | 9 | 0 |
| eboss_l5 | P-L5b | 3 | toma+kensei | 12 (9–12) | 4 | 0/100/0 | 57,5 | 55 | 0 |
| eboss_l5 | P-L5b | 3 | nata+shiori | 15 (12–15) | 5 | 0/91/9 | 45,6 | 0 | 0 |
| eboss_l5 | P-L5b | 3 | nata+kensei | 16 (15–18) | 6 | 0/73/27 | 48,7 | 6 | 0 |
| eboss_l5 | P-L5b | 3 | shiori+kensei | 14 (12–15) | 5 | 0/100/0 | 70,4 | 0 | 0 |
| eboss_l5 | P-L5b | 4 | toma+nata+shiori | 11 (10–12) | 4 | 0/96/4 | 55 | 0 | 0 |
| eboss_l5 | P-L5b | 4 | toma+nata+kensei | 12 (11–14) | 5 | 0/85/15 | 48,2 | 17 | 0 |
| eboss_l5 | P-L5b | 4 | toma+shiori+kensei | 12 (9–12) | 4 | 0/100/0 | 56,4 | 68 | 0 |
| eboss_l5 | P-L5b | 4 | nata+shiori+kensei | 15 (13–16) | 5 | 0/100/0 | 63,7 | 10 | 0 |
| boss_l10 | P-L10a | 2 | toma | 10 (8–11) | 7 | 0/85/15 | 50,1 | 0 | 0 |
| boss_l10 | P-L10a | 2 | nata | 14 (13–16) | 10 | 0/26/74 | 38,4 | 0 | 0 |
| boss_l10 | P-L10a | 2 | shiori | 11 (9,9–13,1) | 7 | 0/99/1 | 60,1 | 0 | 0 |
| boss_l10 | P-L10a | 2 | kensei | 14 (13–16) | 10 | 0/86/14 | 47,1 | 0 | 0 |
| boss_l10 | P-L10a | 3 | toma+nata | 15 (14–17) | 7 | 0/13/87 | 42,7 | 84 | 0 |
| boss_l10 | P-L10a | 3 | toma+shiori | 14 (12–15) | 6 | 0/89/11 | 49,3 | 46 | 0 |
| boss_l10 | P-L10a | 3 | toma+kensei | 17 (15–18) | 8 | 0/85/15 | 45,8 | 57 | 0 |
| boss_l10 | P-L10a | 3 | nata+shiori | 19 (14,9–21) | 8 | 0/96/4 | 53,1 | 76 | 0 |
| boss_l10 | P-L10a | 3 | nata+kensei | 22 (21–24) | 10 | 0/69/31 | 45,9 | 40 | 0 |
| boss_l10 | P-L10a | 3 | shiori+kensei | 17 (15–21) | 8 | 0/100/0 | 60,1 | 3 | 0 |
| boss_l10 | P-L10a | 4 | toma+nata+shiori | 16 (14–18) | 7 | 0/82/18 | 46,8 | 32 | 0 |
| boss_l10 | P-L10a | 4 | toma+nata+kensei | 19 (17–20) | 9 | 0/67/33 | 47,2 | 11 | 0 |
| boss_l10 | P-L10a | 4 | toma+shiori+kensei | 15 (12–17) | 6 | 0/100/0 | 65,1 | 13 | 0 |
| boss_l10 | P-L10a | 4 | nata+shiori+kensei | 19,5 (16–23) | 9 | 0/100/0 | 57,2 | 25 | 0 |

### Bahaya V4

| Lawan | Profil | Anggota | Damage diterima / laga, median (p90): Sora · Toma · Nata · Shiori · Kensei | Sora tumbang % | Companion KO % | HP Sora sisa median (p10) / maks |
|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | 0 (41) · 0 (40) · 0 (31) · 0 (41) · 15 (37) | 0 | 0 | 309 (268) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | 0 (36) · 0 (40) · 0 (37) · 0 (41) · 0 (34) | 0 | 0 | 309 (273) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | 0 (34) · 0 (38) · 0 (28) · 0 (39) · 0 (26) | 0 | 0 | 309 (275) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | 20 (44) · 0 (46) · 15 (40) · 0 (46) · 16 (41) | 0 | 0 | 289 (265) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | 0 (47) · 0 (44) · 0 (34) · 0 (42) · 0 (33) | 0 | 0 | 309 (262) / 309 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | 0 (36) · 0 (40) · 0 (32) · 0 (42) · 0 (27) | 0 | 0 | 309 (273) / 309 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | 37 (105) · 39 (105) · 29 (82) · 40 (80) · 32 (88) | 0 | 0 | 327 (259) / 364 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | 35 (98) · 0 (93) · 28 (71) · 41 (109) · 28 (80) | 0 | 0,2 | 329 (266) / 364 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | 0 (83) · 0 (77) · 0 (63) · 0 (83) · 0 (69) | 0 | 0 | 364 (281) / 364 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | 0 (48) · – · – · – · – | 0 | 0 | 309 (261) / 309 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | 0 (50) · – · – · – · – | 0 | 0 | 309 (259) / 309 |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5a | 1 | 33 (86) · – · – · – · – | 0 | 0 | 276 (223) / 309 |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5b | 1 | 34 (109) · – · – · – · – | 0 | 0 | 275 (200) / 309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | 41 (129) · – · – · – · – | 0 | 0 | 269 (180) / 309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | 73 (151) · – · – · – · – | 0 | 0 | 237 (158) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | 26 (89) · 27 (72) · 22 (93) · 28 (84) · 21 (120) | 0 | 0 | 283 (220) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | 24 (72) · 26 (76) · 21 (76) · 28 (85) · 21 (85) | 0 | 0 | 285 (237) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | 23 (72) · 24 (73) · 19 (63) · 24 (80) · 17 (57) | 0 | 0 | 287 (237) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | 27 (94) · 25 (73) · 23 (77) · 31 (88) · 16 (89) | 0 | 0 | 283 (215) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | 26 (92) · 24 (76) · 21 (76) · 28 (86) · 20 (74) | 0 | 0 | 283 (217) / 309 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | 24 (72) · 24 (77) · 19 (64) · 24 (74) · 18 (60) | 0 | 0 | 285 (237) / 309 |
| boss_l10 Alpha Padang | P-L10a | 2 | 45 (134) · 42 (120) · 56 (129) · 41 (146) · 50 (121) | 0 | 0 | 320 (230) / 364 |
| boss_l10 Alpha Padang | P-L10a | 3 | 45 (133) · 51 (146) · 48 (117) · 36 (118) · 46 (112) | 0 | 0 | 319 (231) / 364 |
| boss_l10 Alpha Padang | P-L10a | 4 | 31 (105) · 38 (119) · 34 (99) · 42 (124) · 31 (95) | 0 | 0,3 | 333 (259) / 364 |

### Giliran bos hilang, kunci, penundaan, sumber damage (V4)

Persen token giliran bos. "Mundur skill ditolak kunci" = AV_SHIFT dari skill yang ditolak per laga (dalam kurung: dari Sora). "Aksi ke-4 ditunda" = token yang dilewati butir 1 per laga (dalam kurung: % laga).

| Lawan | Profil | Anggota | Slot bangkit hilang | Dorongan Broken | Pengendali Jarak | Companion | Mundur skill ditolak kunci / laga (Sora) | Dorongan Broken dilewati / laga | Aksi ke-4 ditunda / laga (% laga) | Damage: Sora · companion · tangkis/balas · assist · DoT (%) |
|---|---|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | 13,6 | 2,1 | 2,2 | 0,4 | 0,7 (0,6) | 0 | 0 (0) | 41,8 · 30,1 · 16,4 · 0 · 11,7 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | 9,4 | 1,5 | 1,4 | 0,6 | 0,7 (0,5) | 0 | 0 (0) | 28,5 · 41,4 · 17,6 · 0 · 12,5 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | 10 | 1,5 | 1,5 | 1 | 0,8 (0,5) | 0 | 0 (0) | 23,9 · 49,3 · 14,2 · 0 · 12,6 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | 12,6 | 2 | 1,9 | 0,2 | 0,7 (0,4) | 0 | 0 (0) | 39 · 30,6 · 19,4 · 0 · 11 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | 8,8 | 1,5 | 1,6 | 0,5 | 0,7 (0,3) | 0 | 0 (0) | 26,9 · 42,2 · 20 · 0 · 10,9 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | 9,1 | 1,5 | 1,8 | 0,8 | 0,8 (0,2) | 0 | 0 (0) | 22,4 · 50,2 · 15,5 · 0 · 11,8 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | 10,4 | 1,5 | 3,3 | 0,5 | 0,4 (0,2) | 0,2 | 0 (0) | 47,1 · 31,5 · 18,9 · 0 · 2,5 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | 8,4 | 1 | 2,4 | 0,9 | 0,4 (0,3) | 0,3 | 0 (0) | 32,3 · 42,9 · 19,1 · 0 · 5,6 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | 7,9 | 0,9 | 2,3 | 1,3 | 0,5 (0,2) | 0,4 | 0 (0) | 23,8 · 52,4 · 15,6 · 0 · 8,2 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | 23,7 | 3,6 | 0 | 0 | 0 (0) | 0 | 0 (0) | 65,3 · 0 · 18,3 · 0 · 16,4 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | 21,1 | 3,2 | 0 | 0 | 0 (0) | 0 | 0 (0) | 63,4 · 0 · 22,7 · 0 · 13,9 |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5a | 1 | 16,6 | 2,5 | 0 | 0 | 0 (0) | 0 | 0 (0) | 59,7 · 0 · 18 · 0 · 22,3 |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5b | 1 | 14,6 | 2,2 | 0 | 0 | 0 (0) | 0 | 0 (0) | 54,5 · 0 · 23,1 · 0 · 22,3 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | 13,6 | 2 | 2,5 | 0 | 0,6 (0,6) | 0 | 0 (0) | 57,8 · 0 · 21,8 · 0 · 20,4 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | 10,9 | 1,6 | 2,4 | 0 | 0,5 (0,5) | 0 | 0 (0) | 54,6 · 0 · 26,1 · 0 · 19,3 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | 12,7 | 1,9 | 0 | 0,8 | 0 (0) | 0,2 | 0 (0) | 48,6 · 28,5 · 22,9 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | 8,1 | 1,3 | 0 | 0,9 | 0,1 (0) | 0 | 0 (0) | 33 · 43,3 · 23,7 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | 7,9 | 0,9 | 0 | 1,7 | 0 (0) | 0,4 | 0 (0) | 26,7 · 54,1 · 19,2 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | 12 | 1,7 | 0 | 0,8 | 0,1 (0) | 0,1 | 0 (0) | 46,3 · 27,5 · 26,2 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | 7,7 | 1,2 | 0 | 0,8 | 0,3 (0) | 0 | 0 (0) | 32,8 · 41,7 · 25,5 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | 7,5 | 1 | 0 | 1,5 | 0,2 (0) | 0,2 | 0 (0) | 29,1 · 50,2 · 20,6 · 0 · 0 |
| boss_l10 Alpha Padang | P-L10a | 2 | 8,7 | 1,4 | 0 | 0,6 | 0,2 (0) | 0 | 0 (0) | 43,7 · 23,1 · 20,9 · 10,5 · 1,9 |
| boss_l10 Alpha Padang | P-L10a | 3 | 6 | 0,9 | 0 | 1 | 0,1 (0) | 0,1 | 0 (0) | 31,4 · 33,2 · 21 · 10 · 4,4 |
| boss_l10 Alpha Padang | P-L10a | 4 | 5,6 | 0,9 | 0 | 1,3 | 0,4 (0) | 0 | 0 (0) | 25,6 · 41,7 · 17 · 9,7 · 6 |

### Giliran bos hilang (V3, pembanding)

| Lawan | Profil | Anggota | Slot bangkit hilang | Dorongan Broken | Pengendali Jarak | Companion | Mundur skill ditolak kunci / laga (Sora) | Dorongan Broken dilewati / laga | Aksi ke-4 ditunda / laga (% laga) | Damage: Sora · companion · tangkis/balas · assist · DoT (%) |
|---|---|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | 14,1 | 2,3 | 7,4 | 1,5 | 0,1 (0) | 0 | 0 (0) | 40,4 · 32 · 15 · 0 · 12,6 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | 10 | 1,7 | 7,8 | 3 | 0,1 (0) | 0 | 0 (0) | 27,1 · 45,1 · 15,4 · 0 · 12,4 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | 10,6 | 1,8 | 7,3 | 4,1 | 0,2 (0) | 0 | 0 (0) | 21,5 · 53,9 · 12,5 · 0 · 12 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | 13,7 | 2,1 | 6,6 | 1 | 0,1 (0) | 0 | 0 (0) | 39,4 · 31,8 · 17 · 0 · 11,7 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | 10,6 | 1,6 | 7,2 | 2,6 | 0,2 (0) | 0 | 0 (0) | 26,7 · 45 · 17,4 · 0 · 10,9 |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | 10,7 | 1,7 | 7,2 | 3,9 | 0,4 (0) | 0 | 0 (0) | 20,6 · 54,5 · 13,6 · 0 · 11,3 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | 14,7 | 2,3 | 7,5 | 1,4 | 0,2 (0) | 0 | 0 (0) | 45,3 · 35 · 16,7 · 0 · 3 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | 10,8 | 1,8 | 7,6 | 2,8 | 0,3 (0,1) | 0 | 0 (0) | 30,2 · 47,7 · 16,7 · 0 · 5,4 |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | 10,9 | 1,8 | 7,3 | 4,2 | 0,5 (0,2) | 0 | 0 (0) | 23,4 · 56,2 · 12,7 · 0 · 7,7 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | 23,7 | 3,6 | 0 | 0 | 0 (0) | 0 | 0 (0) | 65,3 · 0 · 18,3 · 0 · 16,4 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | 21,1 | 3,2 | 0 | 0 | 0 (0) | 0 | 0 (0) | 63,4 · 0 · 22,7 · 0 · 13,9 |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5a | 1 | 26,5 | 4 | 0 | 0 | 0 (0) | 0 | 0 (0) | 60,1 · 0 · 16,2 · 0 · 23,7 |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5b | 1 | 19,8 | 3 | 0 | 0 | 0 (0) | 0 | 0 (0) | 54,1 · 0 · 22,3 · 0 · 23,6 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | 17,5 | 2,6 | 8,3 | 0 | 0 (0) | 0 | 0 (0) | 58,7 · 0 · 20,2 · 0 · 21,2 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | 14,6 | 2,2 | 6,5 | 0 | 0 (0) | 0 | 0 (0) | 55,6 · 0 · 24,2 · 0 · 20,2 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | 14 | 2,2 | 0 | 1,6 | 0 (0) | 0 | 0 (0) | 46,8 · 30,7 · 22,5 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | 8,8 | 1,5 | 0 | 4 | 0 (0) | 0 | 0 (0) | 35 · 43,3 · 21,7 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | 7,4 | 1,2 | 0 | 5,3 | 0 (0) | 0 | 0 (0) | 25,8 · 55,9 · 18,2 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | 11,7 | 1,9 | 0 | 1,5 | 0 (0) | 0 | 0 (0) | 43,9 · 32,1 · 23,9 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | 8,6 | 1,4 | 0 | 3,6 | 0 (0) | 0 | 0 (0) | 32,1 · 43,9 · 24 · 0 · 0 |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | 7,7 | 1,2 | 0 | 4,9 | 0 (0) | 0 | 0 (0) | 28,2 · 53,2 · 18,5 · 0 · 0 |
| boss_l10 Alpha Padang | P-L10a | 2 | 9,4 | 1,6 | 0 | 1,7 | 0 (0) | 0 | 0 (0) | 43,3 · 23,8 · 20,2 · 10,7 · 2 |
| boss_l10 Alpha Padang | P-L10a | 3 | 6,5 | 1 | 0 | 3,3 | 0 (0) | 0 | 0 (0) | 30,4 · 35 · 19,9 · 10 · 4,7 |
| boss_l10 Alpha Padang | P-L10a | 4 | 5,8 | 0,9 | 0 | 5,3 | 0 (0) | 0 | 0 (0) | 24 · 44 · 16,1 · 10,2 · 5,7 |

### Hasil V3 (angka SIM-RZ18c, benih sama)

| Lawan | Profil | Anggota | Baris | Menang % | Aksi bos / laga, median (p10–p90) | Sasaran | Giliran Sora | Broken 0 / 1 / 2 % | Broken pertama % laga, median (p10–p90) | % laga tepat 3 beruntun | % laga 4+ | aksi·Broken·4+·≤2 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | gabungan 4 kombinasi | 100 | 6 (4–8) | ≥6 | 5 | 0 / 79,5 / 20,5 | 45,6 (33,9–63,6) | 0 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | gabungan 6 kombinasi | 100 | 8 (6–10) | 8–11 | 4 | 0 / 85,3 / 14,7 | 47,9 (34,3–64,3) | 14,3 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | gabungan 4 kombinasi | 100 | 8 (6–9) | 8–11 | 4 | 0 / 80,8 / 19,3 | 47,1 (38,2–63,5) | 0,3 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | gabungan 4 kombinasi | 100 | 6 (5–8) | ≥6 | 4 | 0 / 85,3 / 14,8 | 54,6 (34,3–64,9) | 0 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | gabungan 6 kombinasi | 100 | 8 (6–11) | 8–11 | 4 | 0 / 85,5 / 14,5 | 49,7 (34,5–68,6) | 13,2 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | gabungan 4 kombinasi | 100 | 8 (6–10) | 8–11 | 4 | 0 / 83 / 17 | 44,1 (34,6–61,5) | 3,5 | 0 | ✓✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | gabungan 4 kombinasi | 100 | 8 (6–11) | ≥6 | 7 | 0 / 28,5 / 71,5 | 29,6 (23,9–40,8) | 0 | 0 | ✓✗✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | gabungan 6 kombinasi | 100 | 11 (8–14) | 8–11 | 6 | 0 / 32,2 / 67,8 | 33,6 (27–42,9) | 11,2 | 0 | ✓✗✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | gabungan 4 kombinasi | 100 | 10 (8–13) | 8–11 | 6 | 0 / 35,3 / 64,8 | 33,6 (27,1–44,9) | 5,8 | 0 | ✓✗✓✓ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | solo | 100 | 4 (2–4) | laporan | 3 | 0 / 91 / 9 | 43 (33,4–43,5) | 0 | 0 | ·✓✓✓ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | solo | 100 | 3 (3–5) | laporan | 3 | 0 / 98 / 2 | 43,1 (33,7–43,4) | 0 | 0 | ·✓✓✓ |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5a | 1 | solo | 100 | 4 (4–6) | 6–9 | 5 | 0 / 30 / 70 | 27,8 (23,6–33,8) | 0 | 0 | ✗✗✓✓ |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5b | 1 | solo | 100 | 5 (5–6) | 6–9 | 4 | 0 / 60 / 40 | 33,6 (27,4–43,2) | 0 | 0 | ✗✗✓✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | solo | 100 | 7 (6–9) | 6–9 | 7 | 0 / 25 / 75 | 33,6 (26,6–38,9) | 0 | 0 | ✓✗✓✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | solo | 100 | 8 (6–10) | 6–9 | 6 | 0 / 46 / 54 | 38,6 (29,6–45,7) | 0 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | gabungan 4 kombinasi | 100 | 9 (6–11) | ≥7 | 7 | 0 / 46,3 / 53,8 | 37,1 (29,7–50,5) | 0 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | gabungan 6 kombinasi | 100 | 11 (9–15) | 9–12 | 6 | 0 / 65,2 / 34,8 | 45,6 (34,1–56,2) | 45,8 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | gabungan 4 kombinasi | 100 | 11 (10–15) | 9–12 | 5 | 0 / 95,3 / 4,8 | 46,7 (44,1–54) | 4 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | gabungan 4 kombinasi | 100 | 8 (6–10) | ≥7 | 5 | 0 / 76 / 24 | 45,7 (33,6–63,6) | 3,8 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | gabungan 6 kombinasi | 100 | 12 (9–15) | 9–12 | 5 | 0 / 75,7 / 24,3 | 46 (34,4–61,2) | 26 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | gabungan 4 kombinasi | 100 | 11 (10–14) | 9–12 | 5 | 0 / 91 / 9 | 50,3 (47–62,4) | 11,5 | 0 | ✓✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 2 | gabungan 4 kombinasi | 100 | 12 (9–15) | ≥12 | 9 | 0 / 57,3 / 42,8 | 43,6 (33,4–55,4) | 0 | 0 | ✓✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 3 | gabungan 6 kombinasi | 100 | 16 (13–21) | 16–20 | 7 | 0 / 72,2 / 27,8 | 47,3 (38,2–60,4) | 31 | 0 | ✓✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 4 | gabungan 4 kombinasi | 100 | 16 (13–19) | 16–20 | 8 | 0 / 85,3 / 14,8 | 49,5 (41,2–63,8) | 17,5 | 0 | ✓✓✓✓ |

### Hasil aturan sekarang (V0)

| Lawan | Profil | Anggota | Baris | Menang % | Aksi bos / laga, median (p10–p90) | Sasaran | Giliran Sora | Broken 0 / 1 / 2 % | Broken pertama % laga, median (p10–p90) | % laga tepat 3 beruntun | % laga 4+ | aksi·Broken·4+·≤2 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | gabungan 4 kombinasi | 100 | 2 (2–4) | ≥6 | 3 | 0 / 37 / 59 (3+: 4) | 18,3 (14,2–42,2) | 0 | 0 | ✗✗✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | gabungan 6 kombinasi | 100 | 2 (1–3) | 8–11 | 3 | 0 / 10,8 / 84,7 (3+: 4,5) | 18,2 (14,5–21,6) | 0 | 0 | ✗✗✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | gabungan 4 kombinasi | 100 | 2 (1–2) | 8–11 | 3 | 0 / 9,5 / 85,3 (3+: 5,3) | 19,6 (16,5–22,7) | 0 | 0 | ✗✗✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | gabungan 4 kombinasi | 100 | 3 (2–4) | ≥6 | 3 | 0 / 44,3 / 53,8 (3+: 2) | 20,1 (14,3–46) | 0 | 0 | ✗✗✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | gabungan 6 kombinasi | 100 | 2 (1–3) | 8–11 | 3 | 0 / 29,7 / 64,3 (3+: 6) | 20 (14,9–20,9) | 0 | 0 | ✗✗✓✗ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | gabungan 4 kombinasi | 100 | 2 (1–3) | 8–11 | 3 | 0 / 32,5 / 59,3 (3+: 8,3) | 20,3 (17,1–22,4) | 0 | 0 | ✗✗✓✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | gabungan 4 kombinasi | 100 | 3 (2–4) | ≥6 | 5 | 0 / 13,5 / 61 (3+: 25,5) | 15 (11,1–35,7) | 0 | 0 | ✗✗✓✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | gabungan 6 kombinasi | 100 | 2 (1–3) | 8–11 | 4 | 0 / 2 / 73,3 (3+: 24,7) | 15 (12,2–19,7) | 0 | 0 | ✗✗✓✗ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | gabungan 4 kombinasi | 100 | 2 (1–2) | 8–11 | 4 | 0 / 0,3 / 81,5 (3+: 18,3) | 16,3 (14,1–20,2) | 0 | 0 | ✗✗✓✗ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | 1 | solo | 100 | 2 (2–3,1) | laporan | 3 | 0 / 92 / 8 | 47,2 (33,5–64,7) | 0 | 0 | ·✓✓✓ |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | 1 | solo | 100 | 2 (2–4) | laporan | 2 | 0 / 99 / 1 | 46,7 (43–55,3) | 0 | 0 | ·✓✓✓ |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5a | 1 | solo | 100 | 4 (3–5) | 6–9 | 5 | 0 / 47 / 50 (3+: 3) | 29,8 (23,5–45,5) | 0 | 0 | ✗✗✓✗ |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5b | 1 | solo | 100 | 4 (3–5) | 6–9 | 4 | 0 / 69 / 31 | 31,3 (24,6–43,1) | 0 | 0 | ✗✗✓✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | solo | 100 | 4 (3–6) | 6–9 | 6 | 0 / 15 / 68 (3+: 17) | 23,5 (20,2–30,7) | 0 | 0 | ✗✗✓✗ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | solo | 100 | 5 (4–6) | 6–9 | 5 | 0 / 19 / 78 (3+: 3) | 27,5 (23,1–38,6) | 0 | 0 | ✗✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | gabungan 4 kombinasi | 100 | 5 (4–6) | ≥7 | 3 | 0 / 68,3 / 31,8 | 37,4 (27,4–48,7) | 38,8 | 0 | ✗✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | gabungan 6 kombinasi | 100 | 4 (3–6) | 9–12 | 3 | 0 / 29,5 / 63,8 (3+: 6,7) | 25,7 (16,3–42,4) | 6,7 | 0 | ✗✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | gabungan 4 kombinasi | 100 | 4 (2–5) | 9–12 | 3 | 0 / 2,3 / 74,5 (3+: 23,3) | 18,4 (14,8–25,1) | 0 | 0 | ✗✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | gabungan 4 kombinasi | 100 | 5 (3–7) | ≥7 | 3 | 0 / 85,3 / 14,8 | 42,6 (30,6–56,2) | 24 | 0 | ✗✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | gabungan 6 kombinasi | 100 | 5 (3–6) | 9–12 | 3 | 0 / 34 / 59,3 (3+: 6,7) | 29,7 (15,4–44,5) | 9,5 | 0 | ✗✗✓✗ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | gabungan 4 kombinasi | 100 | 4 (3–5) | 9–12 | 3 | 0 / 3,3 / 66,8 (3+: 30) | 19,5 (14,9–28,7) | 1 | 0 | ✗✗✓✗ |
| boss_l10 Alpha Padang | P-L10a | 2 | gabungan 4 kombinasi | 100 | 8 (6–9,1) | ≥12 | 5 | 0 / 13,3 / 79,5 (3+: 7,2) | 30,7 (24,6–40,1) | 71 | 0 | ✗✗✓✗ |
| boss_l10 Alpha Padang | P-L10a | 3 | gabungan 6 kombinasi | 100 | 7 (5–9) | 16–20 | 5 | 0 / 6,3 / 64,7 (3+: 29) | 27,7 (20,4–36,1) | 19,2 | 0 | ✗✗✓✗ |
| boss_l10 Alpha Padang | P-L10a | 4 | gabungan 4 kombinasi | 100 | 6 (4–8) | 16–20 | 5 | 0 / 1,8 / 44,8 (3+: 53,5) | 21,4 (12–32,5) | 0,8 | 0 | ✗✗✓✗ |

### Diagnosa (bukan aturan V4)

**V4 dengan Break dasar 4 untuk semua mini bos (isian objek dimatikan):**

Parameter: `{"v2":true,"v3":true,"soraDmg":1,"tier":{"MINI_BOSS":{"brk":4,"hp":1.3,"z":0.2},"EXTRA_BOSS":{"brk":5,"hp":1.2,"z":0.3},"LABYRINTH_BOSS":{"brk":7,"hp":1.1,"z":0.3}},"v4":true,"brkObj":{}}`

| Lawan | Profil | Anggota | Baris | Menang % | Aksi bos / laga, median (p10–p90) | Sasaran | Giliran Sora | Broken 0 / 1 / 2 % | Broken pertama % laga, median (p10–p90) | % laga tepat 3 beruntun | % laga 4+ | aksi·Broken·4+·≤2 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | gabungan 4 kombinasi | 100 | 8,5 (7–12) | ≥6 | 7 | 0 / 18,3 / 81,8 | 33,4 (26,3–38,9) | 0 | 0 | ✓✗✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | gabungan 6 kombinasi | 100 | 12 (10–15) | 8–11 | 7 | 0 / 30,3 / 69,7 | 38,1 (30,6–45,9) | 42,8 | 0 | ✗✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | gabungan 4 kombinasi | 100 | 12 (9–15) | 8–11 | 6 | 0 / 45,5 / 54,5 | 38,6 (31,5–47,1) | 21 | 0 | ✗✓✓✓ |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5a | 1 | solo | 100 | 4 (4–6) | 6–9 | 5 | 0 / 30 / 70 | 27,8 (23,6–33,8) | 0 | 0 | ✗✗✓✓ |
| Kepala Penjarah Lv9 (floor_7, proksi raider_chief) | P-L5b | 1 | solo | 100 | 5 (5–6) | 6–9 | 4 | 0 / 60 / 40 | 33,6 (27,4–43,2) | 0 | 0 | ✗✗✓✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | 1 | solo | 100 | 7 (7–9) | 6–9 | 7 | 0 / 31 / 69 | 33,6 (29,5–45,5) | 0 | 0 | ✓✗✓✓ |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | 1 | solo | 100 | 9 (7–10) | 6–9 | 6 | 0 / 61 / 39 | 38,7 (33,4–45,8) | 0 | 0 | ✓✓✓✓ |

**V4 tanpa sebar token party (butir 2 mati):**

Parameter: `{"v2":true,"v3":true,"soraDmg":1,"tier":{"MINI_BOSS":{"brk":4,"hp":1.3,"z":0.2},"EXTRA_BOSS":{"brk":5,"hp":1.2,"z":0.3},"LABYRINTH_BOSS":{"brk":7,"hp":1.1,"z":0.3}},"v4":true,"brkObj":{"mon_z1_sentinel@9":5,"mon_z1_raider_chief@9":5,"mon_z1_sentinel@10":5},"diagNoSpread":true}`

| Lawan | Profil | Anggota | Baris | Menang % | Aksi bos / laga, median (p10–p90) | Sasaran | Giliran Sora | Broken 0 / 1 / 2 % | Broken pertama % laga, median (p10–p90) | % laga tepat 3 beruntun | % laga 4+ | aksi·Broken·4+·≤2 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | gabungan 6 kombinasi | 100 | 8 (6–10) | 8–11 | 4 | 0 / 87,2 / 12,8 | 49,6 (38,4–65,7) | 60 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | gabungan 4 kombinasi | 100 | 8 (6–10) | 8–11 | 4 | 0 / 84,8 / 15,3 | 47,4 (38,6–63,5) | 47 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | gabungan 6 kombinasi | 100 | 9 (6–11) | 8–11 | 4 | 0 / 87,5 / 12,5 | 51,6 (34,5–69,9) | 26 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | gabungan 4 kombinasi | 100 | 9 (6–11) | 8–11 | 4 | 0 / 85,8 / 14,2 | 44,4 (34,6–63,8) | 1,3 | 0 | ✓✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | gabungan 6 kombinasi | 100 | 12 (10–15) | 8–11 | 6 | 0 / 66,2 / 33,8 | 41,5 (33,6–54,1) | 42,5 | 0 | ✗✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | gabungan 4 kombinasi | 100 | 12 (9–15) | 8–11 | 6 | 0 / 74,8 / 25,3 | 41,2 (33,7–57,1) | 21 | 0 | ✗✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | gabungan 6 kombinasi | 100 | 12 (9–15) | 9–12 | 6 | 0 / 67 / 33 | 45,7 (34,3–56,2) | 50 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | gabungan 4 kombinasi | 100 | 11 (10–15) | 9–12 | 5 | 0 / 94,3 / 5,8 | 46,8 (44,2–53,9) | 20,3 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | gabungan 6 kombinasi | 100 | 12 (9–15) | 9–12 | 5 | 0 / 77,7 / 22,3 | 46,3 (34,3–61,3) | 30,2 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | gabungan 4 kombinasi | 100 | 12 (11–15) | 9–12 | 5 | 0 / 87 / 13 | 50,2 (45,7–59,8) | 22,3 | 0 | ✓✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 3 | gabungan 6 kombinasi | 100 | 16 (13–21) | 16–20 | 7 | 0 / 74 / 26 | 47,5 (38,4–63,2) | 41 | 0 | ✓✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 4 | gabungan 4 kombinasi | 100 | 17 (13–20) | 16–20 | 8 | 0 / 80,5 / 19,5 | 50,7 (41,2–63,8) | 26 | 0 | ✓✓✓✓ |

**V4 dengan AV_SHIFT skill ke semua token (butir 4 mati; dorongan Broken tetap satu token, kunci tetap):**

Parameter: `{"v2":true,"v3":true,"soraDmg":1,"tier":{"MINI_BOSS":{"brk":4,"hp":1.3,"z":0.2},"EXTRA_BOSS":{"brk":5,"hp":1.2,"z":0.3},"LABYRINTH_BOSS":{"brk":7,"hp":1.1,"z":0.3}},"v4":true,"brkObj":{"mon_z1_sentinel@9":5,"mon_z1_raider_chief@9":5,"mon_z1_sentinel@10":5},"diagAllTok":true}`

| Lawan | Profil | Anggota | Baris | Menang % | Aksi bos / laga, median (p10–p90) | Sasaran | Giliran Sora | Broken 0 / 1 / 2 % | Broken pertama % laga, median (p10–p90) | % laga tepat 3 beruntun | % laga 4+ | aksi·Broken·4+·≤2 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 2 | gabungan 4 kombinasi | 100 | 6 (5–8) | ≥6 | 5 | 0 / 91,8 / 8,3 | 49,5 (39,6–58) | 0 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 3 | gabungan 6 kombinasi | 100 | 9 (7–11) | 8–11 | 4 | 0 / 96,3 / 3,7 | 55,6 (41,8–64) | 12,7 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5a | 4 | gabungan 4 kombinasi | 100 | 8 (7–10) | 8–11 | 4 | 0 / 96,8 / 3,3 | 55,2 (41,4–66,8) | 0 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 2 | gabungan 4 kombinasi | 100 | 7 (5–9) | ≥6 | 4 | 0,5 / 91 / 8,5 | 55,6 (43–70) [n=398] | 0 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 3 | gabungan 6 kombinasi | 100 | 9 (7–12) | 8–11 | 4 | 0 / 91 / 9 | 57,2 (42,1–72,5) | 23,3 | 0 | ✓✓✓✓ |
| Penjaga Batu Lonceng Lv5 (pintu D5) | P-L5b | 4 | gabungan 4 kombinasi | 100 | 9 (7–11) | 8–11 | 4 | 0 / 91,5 / 8,5 | 54 (40,8–67,8) | 9,8 | 0 | ✓✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 2 | gabungan 4 kombinasi | 100 | 9 (7–12) | ≥6 | 8 | 0 / 65,5 / 34,5 | 41,3 (32–54) | 0 | 0 | ✓✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 3 | gabungan 6 kombinasi | 100 | 12 (9–15) | 8–11 | 7 | 0 / 65,5 / 34,5 | 44,2 (32–58,1) | 11 | 0 | ✗✓✓✓ |
| Ksatria Penjaga L10 (sentinel MINI_BOSS Lv10) | P-L10a | 4 | gabungan 4 kombinasi | 100 | 12 (9–15) | 8–11 | 7 | 0 / 75,5 / 24,5 | 44,3 (33,7–60,8) | 4,8 | 0 | ✗✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 2 | gabungan 4 kombinasi | 100 | 9 (6–11) | ≥7 | 6 | 0 / 46,8 / 53,3 | 40,2 (29,6–50,3) | 0 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 3 | gabungan 6 kombinasi | 100 | 12 (10–16) | 9–12 | 6 | 0 / 69,3 / 30,7 | 47,8 (39,5–55,7) | 20,2 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5a | 4 | gabungan 4 kombinasi | 100 | 12 (10–15) | 9–12 | 6 | 0 / 78,5 / 21,5 | 49 (40,2–52,9) | 0,3 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 2 | gabungan 4 kombinasi | 100 | 9 (7–11) | ≥7 | 5 | 0 / 71,5 / 28,5 | 45,5 (34,8–57) | 0 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 3 | gabungan 6 kombinasi | 100 | 12 (9–15) | 9–12 | 5 | 0 / 86 / 14 | 52,2 (45–69,2) | 17,2 | 0 | ✓✓✓✓ |
| eboss_l5 Raja Serigala Lembah | P-L5b | 4 | gabungan 4 kombinasi | 100 | 12 (10–15) | 9–12 | 5 | 0 / 95,5 / 4,5 | 55,4 (48–63,7) | 21,3 | 0 | ✓✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 2 | gabungan 4 kombinasi | 100 | 12 (10–15,1) | ≥12 | 9 | 0 / 73,3 / 26,8 | 47,2 (37,7–60,3) | 0 | 0 | ✓✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 3 | gabungan 6 kombinasi | 100 | 17 (14–22) | 16–20 | 8 | 0 / 74 / 26 | 47,4 (40,5–60,1) | 32,2 | 0 | ✓✓✓✓ |
| boss_l10 Alpha Padang | P-L10a | 4 | gabungan 4 kombinasi | 100 | 17 (13–20) | 16–20 | 8 | 0 / 91,3 / 8,8 | 52,8 (43,9–70,2) | 8 | 0 | ✓✓✓✓ |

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
