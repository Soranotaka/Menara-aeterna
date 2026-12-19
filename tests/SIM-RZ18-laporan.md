# SIM-RZ18: simulasi untuk mengunci keputusan RZ-18 butir 1–4

Build acuan v3.8-37. Simulasi ini hanya membaca kode game: `js/*`, `index.html`, `sw.js`, `data_master.js` dan BUILD tidak diubah. Semua aturan V1 dipasang sebagai penimpa di dalam skrip simulasi (salinan `tempur.js` yang ditambal di memori, disajikan oleh server uji; berkas di disk tetap utuh).

## Ringkasan

- **A1–A4:** keempat API Sistem menerima charId companion. Stat companion punya panel (Party), equip companion hanya lewat jalan memutar (Party → chip → Tas). `pickParty` boleh 0 companion; Solo Tempo +15% lalu aktif di Dungeon L5 dan Labirin L10. Sebelum L5 keempat companion Z1 (Toma, Nata, Shiori, Kensei) pasti sudah direkrut. Untuk L10 tidak ada naskah yang mengubahnya.
- **V0 (sekarang):** profil patokan menang 100% di semua laga. Mini bos dan Extra Boss tumbang dalam median 3 giliran Sora, Bos Labirin 5. Regu sering membuat bos Broken 2–3+ kali per laga (boss_l10 regu: 53,5% laga 3+ Broken).
- **V1 dengan angka awal (Break 4/5/6):** panjang laga hampir tidak berubah (3 / 3 / 5). Solo hampir tidak pernah Broken di mini bos dan eboss_l5, sedangkan regu sudah Broken di putaran pertama (Broken pertama di 33% laga). Aturan "kebal sesudah Broken ke-2" bekerja: 3+ Broken turun ke 0%.
- **Angka terpilih (Bagian D):** damage Sora ×0,90 untuk semua. MINI_BOSS (dan duelist): Break 10, HP ×1,20, z 0,20. EXTRA_BOSS: Break 7, HP ×1,10, z 0,30. LABYRINTH_BOSS: Break 10, HP ×1,10, z 0. Hasilnya: regu mini 5–6 giliran, Broken pertama di 40–50% laga, rasio giliran bos 1,74–1,79 untuk Extra/Labirin. Pengaman mob aman (median paling banyak +1 giliran).
- **Sasaran yang tidak tercapai:** panjang laga Extra Boss (5, sasaran 7–9) dan Bos Labirin (6, sasaran 9–12) bersama regu, rasio giliran bos mini bos regu (1,16–1,25), dan Break mini bos solo (Sora sendirian tidak pernah membuat Broken dengan Break 10). Satu angka Break per tingkat tidak bisa melayani solo dan regu sekaligus. Rinciannya di bagian 6.

## 0. Cara kerja dan asumsi

**Mesin.** Game sungguhan dijalankan di Chromium tanpa layar (Playwright) dari server http lokal: game baru lewat `#btn-new-standard`, profil dibangun lewat API `Sistem` asli, tempur lewat `Tempur.start` dan `Tempur._test` (jam manual, `nextTurn`, `stepParry`, `input`, `skillGraded`, `basicAttack`, `assist`), seperti CEK-PROFIL dan CEK-GILIRAN. Phase Gate aktif (boss_l10 50%), Dynamic Scaling asli (HP ×1 / 1,55 / 2,05 / 2,50 untuk party 1–4 orang).

**Penimpa aturan V1** (`tests/sim_rz18.js`, daftar `PATCHES`; tiap tambalan harus cocok tepat satu kali di `tempur.js`):

| Butir | Cara dipasang |
|---|---|
| 1. Break hanya dari skill ber-efek BREAK | Di `applyBreakDamage`: bila V1, Break hanya dari efek BREAK milik skill (bukan assist, bukan bonus Perfect). Tiap target: −1 sekali per aksi, +1 bila `dmgType` skill termasuk kelemahan target, maksimal −2 per aksi per target. Tangkis penuh, serangan dasar, serangan balik, assist, Exposed, bonus Perfect BREAK, pasif (Razor Timing, Vanguard III, Assault II–III, GUARD_BREAK Gaya Perisai) dan `ue_wpn_break1` = 0. Damage tidak diubah. |
| 2. Break per tingkat | `AeternaData.ENEMY_CLASS_MULTS[tier].break` ditimpa di memori: MOB 2, ELITE 3, MINI 4, EXTRA 5, LAB 6 (awal); MINI/EXTRA/LAB lalu dicari. |
| 3. Kebal sesudah Broken ke-2 | Kait `onBroken` menghitung Broken; sesudah yang ke-2 Break musuh itu tidak berkurang lagi. |
| 4. Broken | Slot bangkit tetap hilang (kode asli), dorongan token 30% → 15%, +40% damage tetap (kode asli). |
| 5–6. Solo Tempo, Pengendali Jarak | Tidak diubah. |
| 7. Mundur giliran companion tidak menumpuk | `AV_SHIFT` dari companion ke satu musuh hanya berlaku sekali di antara dua giliran musuh itu (penanda direset saat musuh bertindak). Debuff SPD skill yang sama memang sudah tidak menumpuk di kode (lihat janggal no. 8). |
| 8. Tuas | Damage Sora: pengali di `computeDamage` sebelum varians. HP: pengali `hp` tingkat di `ENEMY_CLASS_MULTS`. Zirah bos z: damage ke bos ×(1−z) selama tidak Broken (kait di `dealDamageToUnit`). |

Dengan penanda V1 mati, salinan yang ditambal terbukti sama persis dengan `tempur.js` asli (urutan giliran dan HP identik di 4 kondisi × 6 laga). Uji kait lain (`node tests/sim_rz18_uji.js`) semuanya lolos: Tebasan Pembelah Perfect ke target lemah V0 = 3, V1 = 2; Hantam Perisai Nata tanpa kelemahan V1 = 1; serangan dasar dan assist V1 = 0; tangkis penuh + Razor Timing III V1 = 0; dorongan Broken 15%; kebal sesudah Broken ke-2; mundur giliran companion 15% lalu 0%.

**Acak.** `crypto.getRandomValues` diganti xorshift berbenih tetap per laga; kebijakan pemain memakai xorshift terpisah. V0 dan V1 memakai benih yang sama.

**Main wajar.** Tiap ketukan tangkis berhasil 85%; QTE skill 50% Perfect, sisanya Good. Serangan dasar tidak punya QTE di kode (janggal no. 1). Kebijakan skill seperti CEK-PROFIL: selama musuh bisa di-Break (hidup, tidak Broken, tidak kebal), pakai skill BREAK (kelemahan dulu, lalu damage perkiraan terbesar) bila FP dan cooldown cukup. Kalau tidak bisa, pakai skill damage terbaik, atau serangan dasar. Skill utilitas tidak dipakai. Companion memakai kebijakan yang sama. Assist dipakai di awal giliran sekutu bila gauge ≥ 100.

**Profil** (`tests/sim_rz18_out/profil.json`, cocok dengan kartu):

| Profil | Sora | Companion (siap penuh) |
|---|---|---|
| P-L5a | Lv8 MIGHT16/AGI15, HP309 ATK135 DEF69 SPD129, set Uncommon Tempaan Z1 | Lv7 |
| P-L5b | Lv8 MIGHT26 (semua MIGHT), HP309 ATK151 SPD107, set sama | Lv7 |
| P-L10a | Lv11 MIGHT20/AGI20, HP364 ATK168 DEF80 SPD142, set Rare Perintis Z1 | Lv9 |

Skill Sora: Lv8 Tebasan Pembelah 3, Tusukan Presisi 2, Counter Mastery 1, Razor Timing 3; Lv11 Tebasan Pembelah 5, Tusukan Presisi 3, Counter Mastery 1, Razor Timing 3. Pengendali Jarak tidak ada di set skill profil, jadi sumbernya selalu 0%.

Level companion dari 75% EXP cadangan: EXP kumulatif Sora ke Lv8 = 2452 → 1839 → Lv7; ke Lv11 = 5010 → 3757 → Lv9 (`expToNextLevel = round(80 + 45L + 4,5L²)`, Soft EXP diabaikan). Tiap level +3 poin stat dan +1 SP, semuanya dihabiskan. Pembagian stat per peran: Toma MIGHT 2/3 + AGI 1/3; Nata END 1/2 + MIGHT 1/2; Shiori AGI 2/3 + INS 1/3; Kensei MIGHT 1/2 + END 1/2. Gear ditempa Uncommon (L5) atau Rare (L10): senjata, zirah, aksesori, perisai untuk Nata/Kensei.

| Companion | L5 (Lv7) HP / ATK / DEF / SPD | L10 (Lv9) HP / ATK / DEF / SPD | Skill L10 |
|---|---|---|---|
| Toma | 309 / 157 / 57 / 119 | 366 / 197 / 63 / 126 | kesa 5, muscle 3, iai 1, sweep 1 |
| Nata | 381 / 111 / 105 / 104 | 443 / 130 / 129 / 106 | bash 5, sturdy 3, twin 2 |
| Shiori | 247 / 97 / 52 / 141 | 284 / 113 / 58 / 152 | feint 5, keen 3, flurry 1, lunge 1 |
| Kensei | 465 / 109 / 113 / 102 | 538 / 129 / 132 / 104 | slam 5, plate 3, slash 2 |

Semua kombinasi 3 dari 4 companion dijalankan. "Median" = gabungan 4 kombinasi; "terkuat" = kombinasi dengan median giliran Sora paling sedikit.

**Lawan.**

| Kartu | Yang dipakai | Catatan |
|---|---|---|
| Kepala Penjarah | `mon_z1_raider_chief` MINI_BOSS Lv5 (mini dungeon `md_z1_1`, lantai 3) | solo P-L5a, P-L5b |
| Mini bos lokasi tetap | Penjaga Batu Lonceng `mon_z1_sentinel` MINI_BOSS Lv9 (`md_z1_2`, lantai 7) | solo P-L5a, P-L5b |
| Duelist | **tidak ada data** (`DUELISTS` tidak ada di `data_master.js`) | tidak disimulasikan |
| Penjaga Batu Lonceng (pintu L5) | `mon_z1_sentinel` MINI_BOSS Lv5 | tidak ada objek penjaga pintu di peta L5; ini proksi |
| eboss_l5 Raja Serigala Lembah | EXTRA_BOSS, 3 slot | jalur naskah `z1_f5_boss_fight`: **tanpa** Support Gauge (janggal no. 4) |
| Penjaga Gerbang Labirin L10 | **tidak ada data**; proksi `mon_z1_sentinel` MINI_BOSS Lv10 | |
| boss_l10 Alpha Padang | LABYRINTH_BOSS, 3 slot, Phase Gate 50% | jalur objek BOSS peta: Support Gauge aktif (assist_squad) |
| Pengaman mob | 4 spesies Z1 (serigala, penjarah, slime, penjaga) × MOB/ELITE, Lv5 dengan P-L5a dan Lv10 dengan P-L10a | |

Sora resist: Kepala Penjarah dan Penjaga Batu Lonceng menahan SLASH, satu-satunya jenis skill BREAK Sora di profil (Tebasan Pembelah). Jadi di V1 Sora sendirian hanya mengurangi 1 Break per aksi ke kedua mini bos itu. eboss_l5 lemah SLASH (2 per aksi).

**Jumlah laga.** 100 laga per kondisi untuk semua tabel; 40 laga per kondisi saat mencari angka.

**Definisi kolom.**
- *Giliran Sora*: jumlah giliran Sora sampai laga selesai.
- *Giliran bos / giliran Sora*: total aksi bos dibagi total giliran Sora.
- *Broken pertama, % laga*: giliran Sora saat Broken pertama dibagi panjang laga (Broken sesudah giliran Sora ke-1 dari 3 = 33,3%).
- *Beruntun maks*: aksi bos berturut-turut tanpa giliran sekutu di antaranya.
- *Giliran bos hilang*: token giliran yang hilang dibagi (aksi bos + yang hilang). Solo Tempo tidak menggeser token bos, jadi ditulis analitik: 1 − 1/1,15 ≈ 13% dan tidak masuk Total.

## 1. Bagian A: cek kode (hanya membaca)

Build kode tempur: `js/tempur.js`, `js/sistem.js`, `js/data_master.js`, `js/ui.js` di HEAD (`v3.8-38`, PE-4c) sama persis dengan v3.8-37 (`git diff 063505f HEAD` hanya menyentuh `audio.js`, `cerita_engine.js`, `sw.js`, uji PE-4c). Jadi angka di laporan ini berlaku untuk v3.8-37.

**A1. Apakah API Sistem menerima charId companion?** Ya, keempatnya. Tidak ada pembatasan ke `"sora"`.
- `Sistem.allocateStat(charId, statKey, points)`: `js/sistem.js:1323`; syaratnya hanya karakter direkrut dan hidup (`sistem.js:1329`).
- `Sistem.equipGear(charId, gearUid)`: `js/sistem.js:1771`; syarat direkrut (`sistem.js:1776`); perisai hanya untuk template `canShield` (Nata, Kensei; Toma dan Shiori ditolak, `sistem.js:1783-1791`).
- `Sistem.unequipGear(charId, slot)`: `js/sistem.js:1815`; tidak memeriksa direkrut/hidup sama sekali, hanya slot tidak kosong (`sistem.js:1819`).
- `Sistem.respecCharacter(charId)`: `js/sistem.js:1450`; syarat direkrut, hidup, dan berada di kota/desa (`sistem.js:1457-1461`).
- Dibuktikan di simulasi: profil companion di bawah dibangun hanya lewat `recruitCompanion`, `allocateStat`, `learnOrUpgradeSkill`, `forgeGear`, `equipGear` untuk toma, nata, shiori, kensei tanpa satu galat pun.

**A2. Panel UI untuk stat dan equip companion?** Ada, tetapi equip companion tersembunyi.
- Panel Party (`index.html:168`, digambar oleh `renderPartyPanel`, `js/ui.js:1506`) dibuka dari menu cepat tombol "Party" (`js/ui.js:902`, hanya muncul bila sudah ada companion). Chip di atas memilih karakter (`ui.js:1520-1537`), lalu baris +/− dan "Terapkan" memanggil `Sistem.allocateStat(ch.id, …)` (`ui.js:1627-1639`); tombol Respec ada di `ui.js:1688`.
- Equip: panel Tas (`renderGearPanel`, `js/ui.js:1916`) memasang gear ke `uiState.partyCharId` (`ui.js:1919`, tombol "Pasang" `ui.js:2023`). Panel Tas tidak punya pemilih karakter sendiri; karakter yang dipakai adalah chip terakhir yang dipilih di panel Party. Tombol menu cepat "Status & Equip" malah memaksa Sora (`openPanel("party","SORA")`, `ui.js:901` dan `ui.js:1509-1513`). Jadi equip companion hanya bisa lewat jalan memutar: Party → ketuk chip companion → tutup → Tas → Pasang.

**A3. `UI.pickParty` dengan 0 companion?** Diizinkan.
- `pickParty` (`js/ui.js:409`) tidak punya batas minimum; tombol "Berangkat" dengan pilihan kosong memanggil `Sistem.setActiveParty(["sora"], "DUNGEON")` (`ui.js:484`). Dipakai untuk Dungeon L5 dan Labirin (`ui.js:720-726`) dan di Safe Spot (`roaming.js` `safeSpotBehavior`).
- Solo Tempo aktif bila party tempur hanya Sora: `isSoloSora = totalParty === 1 && charId === "sora"` (`js/tempur.js:929-935`), `totalParty` = jumlah `partyIds` sesudah companion ber-HP 0 dibuang (`tempur.js:5273-5287`). Jadi: boss_l10 (objek BOSS peta) dengan 0 companion = Solo Tempo +15% aktif. eboss_l5: tempurnya dimulai adegan `z1_f5_boss_fight` (`js/cerita_arc1.js:368-385`) yang tidak memakai `setParty`, sehingga memakai party dungeon yang dipilih di `pickParty`; dengan 0 companion Solo Tempo juga aktif. (Catatan: adegan `z1_f5_intro` memasang party adegan sora+toma+nata+shiori hanya untuk tempur koridor; `endSceneParty` memulihkan party dungeon sesudahnya.) Companion yang KO (HP 0) juga dibuang sebelum tempur, jadi regu yang semua companion-nya KO pun mendapat Solo Tempo.

**A4. Companion Zona 1 yang direkrut sebelum Dungeon L5 / Labirin L10.**
- Sebelum Dungeon L5: pasti keempatnya. Toma direkrut di adegan awal (`cerita_arc1.js:56` atau `:69`), Nata, Shiori, Kensei di `z1_f2_meet_companions` Lantai 2 (`cerita_arc1.js:252-254`). Naskah L5 sendiri memasang party sora+toma+nata+shiori dan Kensei menjaga belakang (`cerita_arc1.js:268-270`).
- Sebelum Labirin L10: tidak ada naskah Arc 2 di repo yang merekrut atau mengeluarkan companion, jadi dari data yang ada keempatnya tetap tersedia (kecuali gugur permanen di Mode Aeterna). Siapa yang dibawa ke L10 = pilihan pemain di `pickParty`. Karena itu semua kombinasi 3 dari 4 tetap dijalankan dan dilaporkan median dan kombinasi terkuat.

## 2. V0 vs V1 (angka awal)

V1 awal = butir 1–7 dengan Break MOB 2 / ELITE 3 / MINI 4 / EXTRA 5 / LAB 6, damage Sora ×1,00, HP ×1,00, z 0.

| Lawan | Profil | Varian | Menang % | Median giliran Sora (p10–p90) | Giliran bos / giliran Sora | Broken 0/1/2/3+ (% laga) | Broken pertama, % laga (p10–p90) | Beruntun maks / % laga 3+ | Damage diterima Sora (median) | HP Sora sisa (median/maks) |
|---|---|---|---|---|---|---|---|---|---|---|
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | V0 | 100 | 3 (2–4) | 0,91 | 0 / 100 / 0 / 0 | 50% (33,3–75) | 2 / 0% | 0 | 309/309 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | V1 awal | 100 | 3 (3–4) | 1,21 | 99 / 1 / 0 / 0 | 80% (80–80) | 2 / 0% | 0 | 309/309 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | V0 | 100 | 3 (2–4) | 1,04 | 0 / 100 / 0 / 0 | 66,7% (50–66,7) | 2 / 0% | 0 | 309/309 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | V1 awal | 100 | 3 (2–3) | 1,58 | 99 / 1 / 0 / 0 | 80% (80–80) | 2 / 0% | 20 | 289/309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | V0 | 100 | 6 (4–7) | 0,97 | 0 / 39 / 61 / 0 | 40% (25–50) | 2 / 0% | 36 | 273/309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | V1 awal | 100 | 6 (5–7) | 1,22 | 0 / 100 / 0 / 0 | 66,7% (57,1–80) | 2 / 0% | 41 | 268/309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | V0 | 100 | 5 (4–6) | 1,18 | 0 / 43 / 55 / 2 | 40% (25–50) | 2 / 0% | 40 | 269/309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | V1 awal | 100 | 5 (4–6) | 1,4 | 30 / 70 / 0 / 0 | 80% (66,7–80) | 2 / 0% | 49 | 260/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | regu-L5 (median 4 kombinasi) | V0 | 100 | 3 (2–4) | 0,65 | 0 / 21,8 / 75,8 / 2,5 | 33,3% (25–50) | 1 / 0% | 0 | 309/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | regu-L5 terkuat: toma+nata+shiori | V0 | 100 | 3 (2–3) | 0,6 | 0 / 41 / 57 / 2 | 33,3% (33,3–50) | 1 / 0% | 0 | 309/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | regu-L5 (median 4 kombinasi) | V1 awal | 100 | 3 (3–4) | 0,73 | 0 / 0,8 / 99,3 / 0 | 33,3% (25–33,3) | 1 / 0% | 0 | 309/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | regu-L5 terkuat: toma+nata+shiori | V1 awal | 100 | 3 (3–3) | 0,58 | 0 / 0 / 100 / 0 | 33,3% (33,3–33,3) | 1 / 0% | 0 | 309/309 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | regu-L10 (median 4 kombinasi) | V0 | 100 | 3 (3–4) | 0,6 | 0 / 6,5 / 85,5 / 8 | 33,3% (25–33,3) | 1 / 0% | 0 | 364/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | regu-L10 terkuat: toma+nata+shiori | V0 | 100 | 3 (3–4) | 0,58 | 0 / 12 / 85 / 3 | 33,3% (25–33,3) | 1 / 0% | 0 | 364/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | regu-L10 (median 4 kombinasi) | V1 awal | 100 | 3 (3–4,1) | 0,69 | 0 / 0 / 100 / 0 | 33,3% (24,5–33,3) | 1 / 0% | 0 | 364/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | regu-L10 terkuat: toma+nata+shiori | V1 awal | 100 | 3 (3–4) | 0,63 | 0 / 0 / 100 / 0 | 33,3% (25–33,3) | 1 / 0% | 0 | 364/364 |
| eboss_l5 Raja Serigala Lembah | regu-L5 (median 4 kombinasi) | V0 | 100 | 3 (3–4) | 1,05 | 0 / 3,8 / 76,8 / 19,5 | 33,3% (25–33,3) | 2 / 0% | 0 | 309/309 |
| eboss_l5 Raja Serigala Lembah | regu-L5 terkuat: toma+nata+shiori | V0 | 100 | 3 (3–4) | 0,95 | 0 / 9 / 85 / 6 | 33,3% (25–33,3) | 2 / 0% | 0 | 309/309 |
| eboss_l5 Raja Serigala Lembah | regu-L5 (median 4 kombinasi) | V1 awal | 100 | 3 (3–4) | 1,34 | 0 / 0 / 100 / 0 | 33,3% (25–33,3) | 2 / 0% | 0 | 309/309 |
| eboss_l5 Raja Serigala Lembah | regu-L5 terkuat: toma+nata+shiori | V1 awal | 100 | 3 (3–4) | 1,19 | 0 / 0 / 100 / 0 | 33,3% (25–33,3) | 1 / 0% | 0 | 309/309 |
| boss_l10 Alpha Padang | regu-L10 (median 4 kombinasi) | V0 | 100 | 5 (4–6) | 1,24 | 0 / 1,8 / 44,8 / 53,5 | 20% (16,7–33,3) | 3 / 0,8% | 0 | 364/364 |
| boss_l10 Alpha Padang | regu-L10 terkuat: toma+nata+shiori | V0 | 100 | 4 (3–5) | 1,2 | 0 / 4 / 55 / 41 | 25% (20–40) | 2 / 0% | 0 | 364/364 |
| boss_l10 Alpha Padang | regu-L10 (median 4 kombinasi) | V1 awal | 100 | 5 (4–6) | 1,63 | 0 / 0 / 100 / 0 | 20% (16,7–40) | 3 / 1,8% | 25 | 339/364 |
| boss_l10 Alpha Padang | regu-L10 terkuat: toma+shiori+kensei | V1 awal | 100 | 4 (4–5) | 1,62 | 0 / 0 / 100 / 0 | 25% (20–25) | 1 / 0% | 0 | 364/364 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5a | V0 | 100 | 3 (3–4) | 1,26 | 0 / 100 / 0 / 0 | 66,7% (50–66,7) | 3 / 19% | 20 | 289/309 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5a | V1 awal | 100 | 3 (2–4) | 1,78 | 80 / 20 / 0 / 0 | 75% (75–100) | 3 / 92% | 25 | 285/309 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5b | V0 | 100 | 3 (2–3) | 1,55 | 2 / 98 / 0 / 0 | 66,7% (50–100) | 3 / 100% | 21 | 288/309 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5b | V1 awal | 100 | 2 (2–3) | 2,22 | 96 / 4 / 0 / 0 | 75% (75–92,5) | 3 / 100% | 24 | 285/309 |
| boss_l10 Alpha Padang | solo-P-L10a | V0 | 100 | 5 (4–6) | 1,46 | 0 / 77 / 23 / 0 | 50% (40–60) | 3 / 45% | 52 | 312/364 |
| boss_l10 Alpha Padang | solo-P-L10a | V1 awal | 100 | 5 (4–5,1) | 1,69 | 0 / 100 / 0 / 0 | 60% (59–75) | 3 / 98% | 59 | 306/364 |

Yang terbaca:
- **Panjang laga hampir tidak berubah.** Damage tidak diubah V1, jadi mini bos dan eboss_l5 tetap tumbang dalam ~3 giliran Sora, boss_l10 dalam 5.
- **Solo hampir tidak pernah Broken lagi** di Kepala Penjarah (99% laga tanpa Broken) dan eboss_l5 (80–96% tanpa Broken). Sora hanya punya satu skill BREAK (−1, atau −2 bila lemah) per giliran, dan laga keburu selesai. Di Penjaga Lonceng Lv9 (laga lebih panjang) Broken jatuh di 67–80% laga.
- **Regu justru Broken di putaran pertama** (Broken pertama median 20–33%) dan selalu tepat 2 kali. Butir 3 bekerja: 3+ Broken turun dari 2,5–53,5% laga (V0) ke 0%.
- **Rasio giliran bos naik** (eboss regu 1,05 → 1,34, boss_l10 regu 1,24 → 1,63, eboss solo 1,26 → 1,78) karena dorongan Broken turun ke 15% dan Broken lebih jarang. Di eboss_l5 solo, 92–100% laga punya 3+ aksi bos beruntun (3 slot).
- Damage yang diterima Sora tetap kecil (median 0–59 dari 309/364 HP).

## 3. Angka terpilih (Bagian D)

Urutan pencarian sesuai kartu: damage Sora dulu (sama untuk semua), lalu HP, lalu z, dengan Break 4–10 per tingkat di tiap tahap. Nilai per kombinasi = jumlah sasaran tercapai (giliran Sora, Broken pertama 35–60%, tidak ada laga >2 Broken, rasio 1,5–1,9) di semua kondisi tingkat itu, dengan jarak ke sasaran sebagai pemecah seri. Jejaknya ada di lampiran.

| Tuas | MINI_BOSS (mini bos, penjaga, duelist) | EXTRA_BOSS | LABYRINTH_BOSS | MOB | ELITE |
|---|---|---|---|---|---|
| Damage Sora | ×0,90 | ×0,90 | ×0,90 | ×0,90 | ×0,90 |
| Break | **10** (batas atas) | **7** | **10** (batas atas) | 2 | 3 |
| HP | ×1,20 | ×1,10 | ×1,10 | ×1,00 | ×1,00 |
| Zirah z (selama tidak Broken) | 0,20 | 0,30 (batas atas) | 0 | – | – |

Damage Sora ×0,90 lolos pengaman mob (median paling banyak +1 giliran; ×1,00 dan ×0,95 juga lolos, tetapi ×0,90 memberi nilai sasaran tertinggi).

**Sasaran Bagian D per kondisi (V1 terpilih):**

| Kondisi | Tingkat | Median giliran Sora | Broken pertama | Broken >2 | Giliran bos / Sora | Tercapai |
|---|---|---|---|---|---|---|
| Kepala Penjarah Lv5 (md_z1_1) · P-L5a | MINI_BOSS | 5 (sasaran 5–7) | tidak Broken (35–60) | 0% laga >2 | 1,33 (1,5–1,9) | 2/4 |
| Kepala Penjarah Lv5 (md_z1_1) · P-L5b | MINI_BOSS | 4 (sasaran 5–7) | tidak Broken (35–60) | 0% laga >2 | 1,67 (1,5–1,9) | 2/4 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) · P-L5a | MINI_BOSS | 9 (sasaran 5–7) | 90,9% (35–60) | 0% laga >2 | 1,41 (1,5–1,9) | 1/4 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) · P-L5b | MINI_BOSS | 7 (sasaran 5–7) | tidak Broken (35–60) | 0% laga >2 | 1,68 (1,5–1,9) | 3/4 |
| Penjaga Batu Lonceng Lv5 (pintu L5) · regu-L5 | MINI_BOSS | 5 (sasaran 5–7) | 50% (35–60) | 0% laga >2 | 1,25 (1,5–1,9) | 3/4 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) · regu-L10 | MINI_BOSS | 6 (sasaran 5–7) | 40% (35–60) | 0% laga >2 | 1,16 (1,5–1,9) | 3/4 |
| eboss_l5 Raja Serigala Lembah · regu-L5 | EXTRA_BOSS | 5 (sasaran 7–9) | 40% (35–60) | 0% laga >2 | 1,74 (1,5–1,9) | 3/4 |
| boss_l10 Alpha Padang · regu-L10 | LABYRINTH_BOSS | 6 (sasaran 9–12) | 40% (35–60) | 0% laga >2 | 1,79 (1,5–1,9) | 3/4 |

**V0 vs V1 terpilih, 100 laga per kondisi:**

| Lawan | Profil | Varian | Menang % | Median giliran Sora (p10–p90) | Giliran bos / giliran Sora | Broken 0/1/2/3+ (% laga) | Broken pertama, % laga (p10–p90) | Beruntun maks / % laga 3+ | Damage diterima Sora (median) | HP Sora sisa (median/maks) |
|---|---|---|---|---|---|---|---|---|---|---|
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | V0 | 100 | 3 (2–4) | 0,91 | 0 / 100 / 0 / 0 | 50% (33,3–75) | 2 / 0% | 0 | 309/309 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | V1 terpilih | 100 | 5 (4–5) | 1,33 | 100 / 0 / 0 / 0 | - | 2 / 0% | 21 | 288/309 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | V0 | 100 | 3 (2–4) | 1,04 | 0 / 100 / 0 / 0 | 66,7% (50–66,7) | 2 / 0% | 0 | 309/309 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | V1 terpilih | 100 | 4 (3–5) | 1,67 | 100 / 0 / 0 / 0 | - | 2 / 0% | 21 | 288/309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | V0 | 100 | 6 (4–7) | 0,97 | 0 / 39 / 61 / 0 | 40% (25–50) | 2 / 0% | 36 | 273/309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | V1 terpilih | 99 | 9 (8–10) | 1,41 | 96 / 4 / 0 / 0 | 90,9% (85,6–90,9) | 2 / 0% | 99 | 210/309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | V0 | 100 | 5 (4–6) | 1,18 | 0 / 43 / 55 / 2 | 40% (25–50) | 2 / 0% | 40 | 269/309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | V1 terpilih | 97 | 7 (6–8) | 1,68 | 100 / 0 / 0 / 0 | - | 2 / 0% | 94 | 215/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | regu-L5 (median 4 kombinasi) | V0 | 100 | 3 (2–4) | 0,65 | 0 / 21,8 / 75,8 / 2,5 | 33,3% (25–50) | 1 / 0% | 0 | 309/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | regu-L5 terkuat: toma+nata+shiori | V0 | 100 | 3 (2–3) | 0,6 | 0 / 41 / 57 / 2 | 33,3% (33,3–50) | 1 / 0% | 0 | 309/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | regu-L5 (median 4 kombinasi) | V1 terpilih | 100 | 5 (4–6) | 1,25 | 0 / 78,8 / 21,3 / 0 | 50% (33,3–60) | 2 / 0% | 20 | 289/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | regu-L5 terkuat: toma+nata+shiori | V1 terpilih | 100 | 4 (4–5) | 1,21 | 0 / 99 / 1 / 0 | 50% (40–50) | 2 / 0% | 20 | 289/309 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | regu-L10 (median 4 kombinasi) | V0 | 100 | 3 (3–4) | 0,6 | 0 / 6,5 / 85,5 / 8 | 33,3% (25–33,3) | 1 / 0% | 0 | 364/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | regu-L10 terkuat: toma+nata+shiori | V0 | 100 | 3 (3–4) | 0,58 | 0 / 12 / 85 / 3 | 33,3% (25–33,3) | 1 / 0% | 0 | 364/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | regu-L10 (median 4 kombinasi) | V1 terpilih | 100 | 6 (4–7) | 1,16 | 0 / 73,8 / 26,3 / 0 | 40% (28,6–50) | 2 / 0% | 36 | 328/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | regu-L10 terkuat: toma+nata+shiori | V1 terpilih | 100 | 5 (4–6) | 1,11 | 0 / 96 / 4 / 0 | 40% (33,3–50) | 1 / 0% | 18 | 347/364 |
| eboss_l5 Raja Serigala Lembah | regu-L5 (median 4 kombinasi) | V0 | 100 | 3 (3–4) | 1,05 | 0 / 3,8 / 76,8 / 19,5 | 33,3% (25–33,3) | 2 / 0% | 0 | 309/309 |
| eboss_l5 Raja Serigala Lembah | regu-L5 terkuat: toma+nata+shiori | V0 | 100 | 3 (3–4) | 0,95 | 0 / 9 / 85 / 6 | 33,3% (25–33,3) | 2 / 0% | 0 | 309/309 |
| eboss_l5 Raja Serigala Lembah | regu-L5 (median 4 kombinasi) | V1 terpilih | 100 | 5 (4–6) | 1,74 | 0 / 0,8 / 99,3 / 0 | 40% (33,3–50) | 2 / 0% | 21 | 288/309 |
| eboss_l5 Raja Serigala Lembah | regu-L5 terkuat: toma+nata+shiori | V1 terpilih | 100 | 4 (4–5) | 1,68 | 0 / 3 / 97 / 0 | 50% (40–50) | 2 / 0% | 0 | 309/309 |
| boss_l10 Alpha Padang | regu-L10 (median 4 kombinasi) | V0 | 100 | 5 (4–6) | 1,24 | 0 / 1,8 / 44,8 / 53,5 | 20% (16,7–33,3) | 3 / 0,8% | 0 | 364/364 |
| boss_l10 Alpha Padang | regu-L10 terkuat: toma+nata+shiori | V0 | 100 | 4 (3–5) | 1,2 | 0 / 4 / 55 / 41 | 25% (20–40) | 2 / 0% | 0 | 364/364 |
| boss_l10 Alpha Padang | regu-L10 (median 4 kombinasi) | V1 terpilih | 100 | 6 (4–7) | 1,79 | 0 / 21,8 / 78,3 / 0 | 40% (33,3–50) | 2 / 0% | 31 | 333/364 |
| boss_l10 Alpha Padang | regu-L10 terkuat: toma+nata+shiori | V1 terpilih | 100 | 5 (4–6) | 1,73 | 0 / 19 / 81 / 0 | 40% (33,3–50) | 2 / 0% | 26 | 338/364 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5a | V0 | 100 | 3 (3–4) | 1,26 | 0 / 100 / 0 / 0 | 66,7% (50–66,7) | 3 / 19% | 20 | 289/309 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5a | V1 terpilih | 100 | 5 (4–6) | 1,75 | 16 / 84 / 0 / 0 | 80% (66,7–94) | 3 / 100% | 44 | 266/309 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5b | V0 | 100 | 3 (2–3) | 1,55 | 2 / 98 / 0 / 0 | 66,7% (50–100) | 3 / 100% | 21 | 288/309 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5b | V1 terpilih | 100 | 4 (3–5) | 2,37 | 75 / 25 / 0 / 0 | 80% (80–100) | 3 / 100% | 47 | 262/309 |
| boss_l10 Alpha Padang | solo-P-L10a | V0 | 100 | 5 (4–6) | 1,46 | 0 / 77 / 23 / 0 | 50% (40–60) | 3 / 45% | 52 | 312/364 |
| boss_l10 Alpha Padang | solo-P-L10a | V1 terpilih | 100 | 5 (5–6) | 1,79 | 44 / 56 / 0 / 0 | 83,3% (77,4–100) | 3 / 100% | 69 | 295/364 |

**Rincian per kombinasi regu (V1 terpilih):**

| Lawan | Kombinasi | Varian | Menang % | Median giliran Sora (p10–p90) | Giliran bos / Sora | Broken 0/1/2/3+ | Broken pertama | Companion hidup (median) | HP Sora sisa |
|---|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu L5) | toma+nata+shiori | V1 terpilih | 100 | 4 (4–5) | 1,21 | 0 / 99 / 1 / 0 | 50% (40–50) | 3 | 289/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | toma+nata+kensei | V1 terpilih | 100 | 5 (4–5) | 1,15 | 0 / 41 / 59 / 0 | 40% (40–50) | 3 | 309/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | toma+shiori+kensei | V1 terpilih | 100 | 5 (5–6) | 1,38 | 0 / 100 / 0 / 0 | 60% (50–60) | 3 | 287/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | nata+shiori+kensei | V1 terpilih | 100 | 6 (4–6) | 1,22 | 0 / 75 / 25 / 0 | 33,3% (33,3–50) | 3 | 289/309 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | toma+nata+shiori | V1 terpilih | 100 | 5 (4–6) | 1,11 | 0 / 96 / 4 / 0 | 40% (33,3–50) | 3 | 347/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | toma+nata+kensei | V1 terpilih | 100 | 7 (5–8) | 1,11 | 0 / 31 / 69 / 0 | 28,6% (25–40) | 3 | 326/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | toma+shiori+kensei | V1 terpilih | 100 | 6 (5–8) | 1,3 | 0 / 98 / 2 / 0 | 50% (37,5–60) | 3 | 328/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | nata+shiori+kensei | V1 terpilih | 100 | 6 (5–8) | 1,13 | 0 / 70 / 30 / 0 | 33,3% (25–40) | 3 | 326/364 |
| eboss_l5 Raja Serigala Lembah | toma+nata+shiori | V1 terpilih | 100 | 4 (4–5) | 1,68 | 0 / 3 / 97 / 0 | 50% (40–50) | 3 | 309/309 |
| eboss_l5 Raja Serigala Lembah | toma+nata+kensei | V1 terpilih | 100 | 5 (4–5) | 1,72 | 0 / 0 / 100 / 0 | 40% (40–50) | 3 | 288/309 |
| eboss_l5 Raja Serigala Lembah | toma+shiori+kensei | V1 terpilih | 100 | 4 (4–5) | 1,78 | 0 / 0 / 100 / 0 | 50% (40–50) | 3 | 287/309 |
| eboss_l5 Raja Serigala Lembah | nata+shiori+kensei | V1 terpilih | 100 | 6 (5–7) | 1,79 | 0 / 0 / 100 / 0 | 33,3% (28,6–40) | 3 | 284/309 |
| boss_l10 Alpha Padang | toma+nata+shiori | V1 terpilih | 100 | 5 (4–6) | 1,73 | 0 / 19 / 81 / 0 | 40% (33,3–50) | 3 | 338/364 |
| boss_l10 Alpha Padang | toma+nata+kensei | V1 terpilih | 100 | 6 (5–7) | 1,77 | 0 / 0 / 100 / 0 | 33,3% (28,6–40) | 3 | 334/364 |
| boss_l10 Alpha Padang | toma+shiori+kensei | V1 terpilih | 100 | 5 (4–6) | 1,83 | 0 / 26 / 74 / 0 | 40% (33,3–50) | 3 | 333/364 |
| boss_l10 Alpha Padang | nata+shiori+kensei | V1 terpilih | 100 | 6,5 (5–8) | 1,82 | 0 / 42 / 58 / 0 | 46,4% (37,5–60) | 3 | 321/364 |

### Pembanding: semua tuas di batas

Untuk melihat seberapa jauh tuas bisa mendorong panjang laga: damage Sora ×0,90, HP ×1,30, z 0,30 untuk ketiga tingkat (Break tetap seperti terpilih).

| Lawan | Profil | Varian | Menang % | Median giliran Sora (p10–p90) | Giliran bos / giliran Sora | Broken 0/1/2/3+ (% laga) | Broken pertama, % laga (p10–p90) | Beruntun maks / % laga 3+ | Damage diterima Sora (median) | HP Sora sisa (median/maks) |
|---|---|---|---|---|---|---|---|---|---|---|
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | V1 terpilih | 100 | 5 (4–5) | 1,33 | 100 / 0 / 0 / 0 | - | 2 / 0% | 21 | 288/309 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | V1 tuas maks | 100 | 6 (5–7) | 1,4 | 100 / 0 / 0 / 0 | - | 2 / 0% | 29 | 281/309 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | V1 terpilih | 100 | 4 (3–5) | 1,67 | 100 / 0 / 0 / 0 | - | 2 / 0% | 21 | 288/309 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | V1 tuas maks | 100 | 5 (4–6) | 1,73 | 100 / 0 / 0 / 0 | - | 2 / 0% | 32 | 277/309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | V1 terpilih | 99 | 9 (8–10) | 1,41 | 96 / 4 / 0 / 0 | 90,9% (85,6–90,9) | 2 / 0% | 99 | 210/309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | V1 tuas maks | 99 | 11 (9–12) | 1,37 | 40 / 60 / 0 / 0 | 90,9% (83,3–90,9) | 2 / 0% | 116 | 193/309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | V1 terpilih | 97 | 7 (6–8) | 1,68 | 100 / 0 / 0 / 0 | - | 2 / 0% | 94 | 215/309 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | V1 tuas maks | 94 | 9 (8–10) | 1,72 | 97 / 3 / 0 / 0 | 90,9% (90,9–90,9) | 2 / 0% | 128 | 181/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | regu-L5 (median 4 kombinasi) | V1 terpilih | 100 | 5 (4–6) | 1,25 | 0 / 78,8 / 21,3 / 0 | 50% (33,3–60) | 2 / 0% | 20 | 289/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | regu-L5 terkuat: toma+nata+shiori | V1 terpilih | 100 | 4 (4–5) | 1,21 | 0 / 99 / 1 / 0 | 50% (40–50) | 2 / 0% | 20 | 289/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | regu-L5 (median 4 kombinasi) | V1 tuas maks | 100 | 6 (5–7) | 1,26 | 0 / 49,8 / 50,2 / 0 | 33,3% (28,6–50) | 2 / 0% | 21 | 288/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | regu-L5 terkuat: toma+nata+kensei | V1 tuas maks | 100 | 6 (4–7) | 1,13 | 0 / 14 / 86 / 0 | 33,3% (28,6–50) | 2 / 0% | 0 | 309/309 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | regu-L10 (median 4 kombinasi) | V1 terpilih | 100 | 6 (4–7) | 1,16 | 0 / 73,8 / 26,3 / 0 | 40% (28,6–50) | 2 / 0% | 36 | 328/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | regu-L10 terkuat: toma+nata+shiori | V1 terpilih | 100 | 5 (4–6) | 1,11 | 0 / 96 / 4 / 0 | 40% (33,3–50) | 1 / 0% | 18 | 347/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | regu-L10 (median 4 kombinasi) | V1 tuas maks | 100 | 7 (6–9) | 1,2 | 0 / 42,5 / 57,5 / 0 | 30% (22,2–42,9) | 2 / 0% | 40 | 324/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | regu-L10 terkuat: toma+nata+shiori | V1 tuas maks | 100 | 6 (5–7) | 1,13 | 0 / 58 / 42 / 0 | 33,3% (28,6–40) | 1 / 0% | 35 | 329/364 |
| eboss_l5 Raja Serigala Lembah | regu-L5 (median 4 kombinasi) | V1 terpilih | 100 | 5 (4–6) | 1,74 | 0 / 0,8 / 99,3 / 0 | 40% (33,3–50) | 2 / 0% | 21 | 288/309 |
| eboss_l5 Raja Serigala Lembah | regu-L5 terkuat: toma+nata+shiori | V1 terpilih | 100 | 4 (4–5) | 1,68 | 0 / 3 / 97 / 0 | 50% (40–50) | 2 / 0% | 0 | 309/309 |
| eboss_l5 Raja Serigala Lembah | regu-L5 (median 4 kombinasi) | V1 tuas maks | 100 | 6 (5–7) | 1,83 | 0 / 0 / 100 / 0 | 33,3% (28,6–40) | 2 / 0% | 25 | 284/309 |
| eboss_l5 Raja Serigala Lembah | regu-L5 terkuat: toma+nata+shiori | V1 tuas maks | 100 | 5 (5–6) | 1,76 | 0 / 0 / 100 / 0 | 40% (33,3–40) | 2 / 0% | 20 | 289/309 |
| boss_l10 Alpha Padang | regu-L10 (median 4 kombinasi) | V1 terpilih | 100 | 6 (4–7) | 1,79 | 0 / 21,8 / 78,3 / 0 | 40% (33,3–50) | 2 / 0% | 31 | 333/364 |
| boss_l10 Alpha Padang | regu-L10 terkuat: toma+nata+shiori | V1 terpilih | 100 | 5 (4–6) | 1,73 | 0 / 19 / 81 / 0 | 40% (33,3–50) | 2 / 0% | 26 | 338/364 |
| boss_l10 Alpha Padang | regu-L10 (median 4 kombinasi) | V1 tuas maks | 100 | 9 (7–11) | 2,02 | 0 / 0 / 100 / 0 | 22,2% (20–30) | 3 / 13% | 72 | 292/364 |
| boss_l10 Alpha Padang | regu-L10 terkuat: toma+nata+shiori | V1 tuas maks | 100 | 9 (7–10) | 1,96 | 0 / 0 / 100 / 0 | 22,2% (20–28,6) | 2 / 0% | 66 | 299/364 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5a | V1 terpilih | 100 | 5 (4–6) | 1,75 | 16 / 84 / 0 / 0 | 80% (66,7–94) | 3 / 100% | 44 | 266/309 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5a | V1 tuas maks | 100 | 6 (5–6) | 1,78 | 0 / 100 / 0 / 0 | 66,7% (66,7–80) | 3 / 100% | 56 | 254/309 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5b | V1 terpilih | 100 | 4 (3–5) | 2,37 | 75 / 25 / 0 / 0 | 80% (80–100) | 3 / 100% | 47 | 262/309 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5b | V1 tuas maks | 100 | 5 (4–5) | 2,25 | 36 / 64 / 0 / 0 | 80% (80–100) | 3 / 100% | 57 | 253/309 |
| boss_l10 Alpha Padang | solo-P-L10a | V1 terpilih | 100 | 5 (5–6) | 1,79 | 44 / 56 / 0 / 0 | 83,3% (77,4–100) | 3 / 100% | 69 | 295/364 |
| boss_l10 Alpha Padang | solo-P-L10a | V1 tuas maks | 96 | 8 (8–9) | 1,87 | 0 / 99 / 1 / 0 | 62,5% (55,6–62,5) | 3 / 100% | 125 | 239/364 |

### Alternatif "giliran dulu" untuk Extra Boss dan Bos Labirin (regu, 60 laga per kondisi)

HP ×1,30, z 0,30, damage Sora ×0,90, Break 4–10. Ini menunjukkan apa yang dikorbankan bila sasaran panjang laga didahulukan.

| Tingkat | Break | Median giliran Sora (p10–p90) | Broken pertama (median) | Broken 0/1/2/3+ | Giliran bos / Sora | % laga 3+ beruntun | Menang % | Sasaran tercapai |
|---|---|---|---|---|---|---|---|---|
| EXTRA_BOSS | 4 | 6 (5–7) | 16,7% | 0 / 0 / 100 / 0 | 1,86 | 0% | 100 | 2/4 |
| EXTRA_BOSS | 5 | 6 (5–8) | 16,7% | 0 / 0 / 100 / 0 | 1,89 | 0,4% | 100 | 2/4 |
| EXTRA_BOSS | 6 | 6 (5–7) | 16,7% | 0 / 0 / 100 / 0 | 1,86 | 0% | 100 | 2/4 |
| EXTRA_BOSS | 7 | 6 (5–7) | 33,3% | 0 / 0 / 100 / 0 | 1,82 | 0% | 100 | 2/4 |
| EXTRA_BOSS | 8 | 6 (5–7) | 33,3% | 0 / 0 / 100 / 0 | 1,82 | 0% | 100 | 2/4 |
| EXTRA_BOSS | 9 | 6 (5–7) | 33,3% | 0 / 0 / 100 / 0 | 1,87 | 0,4% | 100 | 2/4 |
| EXTRA_BOSS | 10 | 6 (5–7) | 33,3% | 0 / 0 / 100 / 0 | 1,85 | 0% | 100 | 2/4 |
| LABYRINTH_BOSS | 4 | 9 (7–11) | 11,1% | 0 / 0 / 100 / 0 | 2,02 | 10% | 100 | 2/4 |
| LABYRINTH_BOSS | 5 | 9 (7–11) | 11,1% | 0 / 0 / 100 / 0 | 2,04 | 8,8% | 100 | 2/4 |
| LABYRINTH_BOSS | 6 | 9 (7–11) | 12,5% | 0 / 0 / 100 / 0 | 2,03 | 15,8% | 100 | 2/4 |
| LABYRINTH_BOSS | 7 | 9 (7–11) | 22,2% | 0 / 0 / 100 / 0 | 2,01 | 14,2% | 100 | 2/4 |
| LABYRINTH_BOSS | 8 | 9 (7–10) | 22,2% | 0 / 0 / 100 / 0 | 2 | 13,3% | 100 | 2/4 |
| LABYRINTH_BOSS | 9 | 9 (7–11) | 22,2% | 0 / 0 / 100 / 0 | 2,02 | 13,3% | 100 | 2/4 |
| LABYRINTH_BOSS | 10 | 9 (7–11) | 22,2% | 0 / 0 / 100 / 0 | 2,01 | 12,9% | 100 | 2/4 |

Bos Labirin regu baru mencapai 9 giliran (batas bawah sasaran) bila HP dan z di batas. Akibatnya rasio giliran bos jadi 2,0 (sasaran ≤ 1,9), Broken pertama jatuh di 11–22% laga (sasaran 35–60%), dan 9–16% laga punya 3+ aksi bos beruntun. Extra Boss regu tetap 6 giliran di batas tuas. Angka Break tidak berpengaruh ke panjang laga di sini, hanya ke waktu Broken pertama. Mesin pencari memilih HP ×1,10 karena versi itu memenuhi 3 dari 4 sasaran, versi ini hanya 2. Kalau panjang laga lebih penting, LABYRINTH_BOSS HP ×1,30 + z 0,30 + Break 10 adalah pilihannya.

## 4. Pengaman mob: V0 vs angka terpilih

| Mob / Elite | Profil | V0 median giliran Sora (p10–p90) | V1 terpilih median (p10–p90) | Selisih median | V0 menang % | V1 terpilih menang % | V0 Broken 0/1/2/3+ | V1 terpilih Broken 0/1/2/3+ |
|---|---|---|---|---|---|---|---|---|
| wolf_mob5 | P-L5a | 1 (1–1) | 1 (1–1) | 0 | 100 | 100 | 97 / 3 / 0 / 0 | 96 / 4 / 0 / 0 |
| wolf_elite5 | P-L5a | 2 (1–2) | 2 (1–2) | 0 | 100 | 100 | 19 / 81 / 0 / 0 | 97 / 3 / 0 / 0 |
| wolf_mob10 | P-L10a | 1 (1–2) | 2 (1–2) | 1 | 100 | 100 | 63 / 34 / 3 / 0 | 21 / 74 / 5 / 0 |
| wolf_elite10 | P-L10a | 2 (2–3) | 2 (2–3) | 0 | 100 | 100 | 6 / 77 / 17 / 0 | 87 / 13 / 0 / 0 |
| raider_mob5 | P-L5a | 1 (1–2) | 1 (1–2) | 0 | 100 | 100 | 59 / 40 / 1 / 0 | 98 / 2 / 0 / 0 |
| raider_elite5 | P-L5a | 2 (2–2) | 2 (2–3) | 0 | 100 | 100 | 2 / 98 / 0 / 0 | 95 / 5 / 0 / 0 |
| raider_mob10 | P-L10a | 2 (1–2) | 2 (1–2) | 0 | 100 | 100 | 20 / 80 / 0 / 0 | 97 / 3 / 0 / 0 |
| raider_elite10 | P-L10a | 2 (2–3) | 3 (2–4) | 1 | 100 | 100 | 0 / 100 / 0 / 0 | 89 / 11 / 0 / 0 |
| slime_mob5 | P-L5a | 1 (1–2) | 1 (1–2) | 0 | 100 | 100 | 92 / 8 / 0 / 0 | 100 / 0 / 0 / 0 |
| slime_elite5 | P-L5a | 2 (2–3) | 2 (2–3) | 0 | 100 | 100 | 4 / 96 / 0 / 0 | 95 / 5 / 0 / 0 |
| slime_mob10 | P-L10a | 1 (1–2) | 1 (1–2) | 0 | 100 | 100 | 58 / 39 / 3 / 0 | 99 / 1 / 0 / 0 |
| slime_elite10 | P-L10a | 2 (2–3) | 2 (2–3) | 0 | 100 | 100 | 0 / 100 / 0 / 0 | 98 / 2 / 0 / 0 |
| sentinel_mob5 | P-L5a | 2 (1–2) | 1 (1–2) | -1 | 100 | 100 | 50 / 48 / 2 / 0 | 99 / 1 / 0 / 0 |
| sentinel_elite5 | P-L5a | 2 (2–3) | 3 (2–4) | 1 | 100 | 100 | 4 / 96 / 0 / 0 | 80 / 20 / 0 / 0 |
| sentinel_mob10 | P-L10a | 2 (1,9–2) | 2 (1–2) | 0 | 100 | 100 | 18 / 79 / 3 / 0 | 97 / 3 / 0 / 0 |
| sentinel_elite10 | P-L10a | 3 (2–4) | 3 (2,9–4) | 0 | 100 | 100 | 0 / 100 / 0 / 0 | 65 / 35 / 0 / 0 |

Semua lolos: median giliran Sora paling banyak +1 (wolf_mob10, raider_elite10, sentinel_elite5); menang 100%. Kenaikan di wolf_mob10 datang dari damage ×0,90 (di V1 awal dengan ×1,00 selisihnya 0), bukan dari aturan Break. Broken mob/elite jauh lebih jarang di V1 karena serangan dasar dan tangkis tidak lagi mengurangi Break.

## 5. Giliran bos yang hilang per sumber (V1 terpilih)

| Lawan | Profil | Varian | Slot hilang saat Broken | Dorongan Broken (15%) | Companion (mundur giliran) | Pengendali Jarak | Assist | Solo Tempo* | Total | Bagian damage: Sora / companion / serangan balik & tangkis / assist / DoT |
|---|---|---|---|---|---|---|---|---|---|---|
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | V1 terpilih | 0% | 0% | 0% | 0% | 0% | 13% | 0% | 60,8 / 0 / 39,2 / 0 / 0 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | V1 terpilih | 0% | 0% | 0% | 0% | 0% | 13% | 0% | 56,4 / 0 / 43,6 / 0 / 0 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | V1 terpilih | 0,3% | 0,1% | 0% | 0% | 0% | 13% | 0,4% | 66,7 / 0 / 33,3 / 0 / 0 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | V1 terpilih | 0% | 0% | 0% | 0% | 0% | 13% | 0% | 63,4 / 0 / 36,6 / 0 / 0 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | regu-L5 | V1 terpilih | 13,4% | 4,6% | 5,1% | 0% | 0% | – | 23,1% | 24,8 / 61,7 / 10,8 / 0 / 2,7 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | regu-L10 | V1 terpilih | 13,6% | 4,3% | 4,6% | 0% | 0% | – | 22,5% | 24,7 / 53,4 / 8,8 / 0 / 13,1 |
| eboss_l5 Raja Serigala Lembah | regu-L5 | V1 terpilih | 15,8% | 7,8% | 3,5% | 0% | 0% | – | 27,1% | 25,2 / 60,5 / 14,4 / 0 / 0 |
| boss_l10 Alpha Padang | regu-L10 | V1 terpilih | 13,2% | 6,1% | 4,2% | 0% | 0% | – | 23,5% | 23,9 / 45 / 14,8 / 9,7 / 6,6 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5a | V1 terpilih | 8,6% | 3,9% | 0% | 0% | 0% | 13% | 12,5% | 61,6 / 0 / 38,4 / 0 / 0 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5b | V1 terpilih | 2,7% | 1,2% | 0% | 0% | 0% | 13% | 3,9% | 54,3 / 0 / 45,7 / 0 / 0 |
| boss_l10 Alpha Padang | solo-P-L10a | V1 terpilih | 5,3% | 2,4% | 0% | 0% | 0% | 13% | 7,7% | 54,2 / 0 / 36,5 / 9,3 / 0 |

- **Solo Tempo** (≈13% analitik) menjadi sumber terbesar di laga solo, karena Broken hampir tidak terjadi di mini bos solo (0–0,4%). Di bos solo: eboss_l5 4–13%, boss_l10 8%.
- **Broken** di regu: slot hilang 13–16% + dorongan 15% sebesar 4–8%.
- **Companion** (mundur giliran Hantam Perisai Perfect dan sejenisnya, butir 7): 3,5–5%. Pembatas butir 7 jarang memotong karena satu musuh jarang kena dua kali di antara dua gilirannya.
- **Pengendali Jarak**: 0%, karena skill ini tidak ada di set profil kartu. Aturannya tidak diubah.
- **Assist**: 0% giliran. Assist Z1 (assist_squad) tidak menggeser giliran, hanya memberi damage: ~9–10% damage ke boss_l10.
- Serangan balik dan tangkis tetap menyumbang 33–46% damage di laga solo (janggal no. 9).

## 6. Sasaran yang tidak tercapai dan sebabnya

| Sasaran | Hasil terpilih | Hasil terbaik dalam batas tuas | Sebab |
|---|---|---|---|
| Mini bos solo: Broken pertama 35–60% | Kepala Penjarah: tidak pernah Broken. Penjaga Lv9: 0–4% laga Broken, di 91% laga | Break 4 (V1 awal): masih 99% tanpa Broken di Kepala Penjarah | Sora sendirian −1 Break per giliran (kedua mini bos menahan SLASH) dan laga 4–9 giliran. Break 10 dipilih demi regu. |
| Mini bos regu: rasio 1,5–1,9 | 1,16–1,25 | 1,26 (tuas maks) | MINI_BOSS hanya 2 slot, regu 4 orang, ditambah Broken. Slot dan SPD bukan tuas kartu. |
| Mini bos solo: rasio 1,5–1,9 | P-L5a 1,33–1,41 (P-L5b 1,67–1,68 tercapai) | P-L5a 1,37–1,40 (maks) | 2 slot melawan Sora SPD 129 ×1,15 Solo Tempo. |
| Penjaga Lonceng Lv9 solo P-L5a: giliran 5–7 | 9 | 9 di Break 10 dengan HP ×1,20 dan z 0,20 | Angka HP/z sama untuk solo dan regu. Agar regu mencapai 5–6, solo P-L5a jadi lebih panjang (P-L5b 7 tercapai). |
| Kepala Penjarah P-L5b: giliran 5–7 | 4 | 5 (tuas maks) | Tuas terpilih tidak cukup. Dengan tuas maks tercapai, tetapi Penjaga Lv9 solo lalu jadi 9–11. |
| Extra Boss regu: giliran 7–9 | 5 (4–6) | 6 di semua tuas maks | Regu 4 orang memberi ~3× damage dan Broken ×1,40. HP ×1,30 + z 0,30 + damage ×0,90 baru menambah ~1 giliran. Kurang 1–3 giliran di luar batas tuas. |
| Bos Labirin regu: giliran 9–12 | 6 (4–7) | 9 (HP ×1,30, z 0,30) | Tercapai hanya bila rasio (2,0), Broken pertama (11–22%) dan beruntun 3+ (9–16%) dikorbankan. Lihat alternatif di bagian 3. |
| Extra Boss solo: rasio 1,5–1,9 | P-L5a 1,75 tercapai, P-L5b 2,37 | 2,25 (maks) | P-L5b SPD 107: bos 3 slot SPD 114 bertindak hampir 3× per giliran Sora. Di bos 3 slot, 3+ aksi beruntun terjadi di 100% laga solo. |
| Broken ≤ 2 | tercapai di semua laga V1 (3+ = 0%) | | butir 3 |
| Pengaman mob +1 | tercapai | | |

Inti masalahnya:
1. **Break per tingkat tidak bisa melayani solo dan regu sekaligus.** Regu memberi 4–6 Break per putaran (4 penyerang, masing-masing −1/−2), Sora sendirian 1–2 per giliran. Dengan Break 4 regu sudah Broken di putaran pertama; dengan Break 10 solo tidak pernah Broken. Saran (tidak disimulasikan): Break ikut jumlah anggota party seperti Dynamic Scaling HP, atau Break dasar lebih rendah plus tambahan per anggota.
2. **Regu 4 orang jauh lebih kuat dari pengali HP ×2,50.** Panjang laga Extra Boss dan Bos Labirin regu tidak bisa sampai sasaran dengan HP ≤ ×1,30 dan z ≤ 0,30, kecuali dengan mengorbankan rasio dan waktu Broken (Labirin).
3. **Rasio giliran bos ditentukan jumlah slot.** Mini bos 2 slot tidak bisa mencapai 1,5 melawan regu. Bos 3 slot melawan solo SPD rendah melewati 1,9.

## 7. Hal janggal di kode (tidak diperbaiki)

1. **`BREAK_RULES.basicAttackPerfect` = 1 tidak pernah terpakai.** Serangan dasar tidak punya QTE; `doBasicAttack` selalu memanggil `getBasicAttackBreak(null, false)` = 0 (`js/tempur.js:3719-3721`, `:1549-1554`). Di V0 pun serangan dasar Perfect tidak mengurangi Break. "QTE serangan 50% Perfect" di kartu hanya berlaku untuk skill.
2. **Efek unik `ue_wpn_break1` ("BREAK +1 serangan ke-1") mati.** Sistem menjumlahkannya ke `uniqueMods.firstHitBreak` (`js/sistem.js:1098`), tetapi `tempur.js` tidak pernah membacanya. Gear ini bisa ditempa dan dijual sebagai efek yang tidak berbuat apa-apa.
3. **Dorongan Broken memundurkan SEMUA token musuh.** `shiftAV(enemy, 30)` (`tempur.js:1587`) menggeser tiap token unit itu (`tempur.js:1385-1389`). Bos 3 slot (eboss_l5, boss_l10) kehilangan 3 x 30% = 0,9 giliran per Broken, ditambah satu slot bangkit (`tempur.js:2491-2506`). Di V1 (15%) menjadi 0,45 + 1. Mundur giliran dari skill (Hantam Perisai Perfect +15%) juga kena ke semua token (3 x 15% = 0,45 giliran).
4. **Laga eboss_l5 sungguhan berjalan tanpa Support Gauge.** Adegan `z1_f5_boss_fight` memakai encounter tanpa `supportGauge` (`js/cerita_arc1.js:371-381`), dan `cerita_engine.js:1180-1187` hanya mengisi assist bila `supportGauge === true`. Jalur objek BOSS peta (`roaming.js:3377`) menyalakan Support Gauge. Simulasi mengikuti jalur naskah (eboss_l5 tanpa assist); boss_l10 lewat jalur peta (dengan assist_squad).
5. **Tidak ada data "Penjaga Gerbang Labirin L10" dan tidak ada penjaga pintu di peta Dungeon L5.** Peta L5/Labirin hanya punya objek `boss_encounter` (`roaming.js:2012-2022`). Penjaga Batu Lonceng hanya ada sebagai mini bos `md_z1_2` (lantai 7). Simulasi memakai `mon_z1_sentinel` tingkat MINI_BOSS Lv5 (pintu L5) dan Lv10 (proksi gerbang L10). `DUELISTS` tidak ada di data (tidak ada data duelist).
6. **Equip companion tidak punya jalan langsung di UI** (lihat A2): panel Tas memasang ke karakter terakhir yang dipilih di panel Party; "Status & Equip" memaksa Sora.
7. **Validasi tidak seragam.** `unequipGear` tidak memeriksa direkrut/hidup (`sistem.js:1815-1820`); `equipGear` tidak memeriksa hidup (`sistem.js:1776`); `allocateStat` memeriksa keduanya.
8. **Debuff stat yang sama dari skill berbeda juga tidak menumpuk.** `applyBuff` tanpa tag memakai tag `std_n` untuk semua debuff negatif, jadi debuff kedua pada stat yang sama menimpa yang pertama walau skill-nya berbeda (`tempur.js:1311-1328`). Butir 7 V1 ("penurunan SPD dari skill yang sama tidak menumpuk") sudah berlaku, bahkan lebih ketat. Di Zona 1 tidak ada skill penurun SPD (cabang A companion maupun set Sora).
9. **Serangan balik sangat besar.** Serangan balik Sora (power 1,2 x 1,2 Counter Mastery, crit pasti dari Razor Timing Lv3 di giliran berikutnya) menyumbang 24–46% damage ke bos di laga solo (tabel bagian 5). Ini salah satu penyebab laga sangat pendek, dan tidak tersentuh tuas V1 selain pengali damage Sora.
10. **Party 4 orang jauh lebih kuat dari Dynamic Scaling x2,50.** HP bos regu x2,5, tetapi regu memberi ~3x damage dan 3–4 aksi BREAK per putaran; eboss_l5 regu tumbang dalam median 3 giliran Sora (V0).
11. **Profil patokan menghabisi mini bos dan Extra Boss dalam 2–3 giliran Sora di V0** (Kepala Penjarah, eboss_l5 solo). Sasaran 5–7 / 7–9 jauh dari keadaan sekarang, bukan hanya dari V1.
12. **Level companion dari Reserve EXP bisa sedikit lebih tinggi dari hitungan.** `calcSoftExpMultiplier` memberi x1,12 bila karakter 3+ level di bawah lantai acuan (`sistem.js:1244-1252`); hitungan di laporan mengabaikan Soft EXP untuk Sora maupun companion.

## Lampiran

### Rincian per kombinasi regu (V0 dan V1 awal)

| Lawan | Kombinasi | Varian | Menang % | Median giliran Sora (p10–p90) | Giliran bos / Sora | Broken 0/1/2/3+ | Broken pertama | Companion hidup (median) | HP Sora sisa |
|---|---|---|---|---|---|---|---|---|---|
| Penjaga Batu Lonceng Lv5 (pintu L5) | toma+nata+shiori | V0 | 100 | 3 (2–3) | 0,6 | 0 / 41 / 57 / 2 | 33,3% (33,3–50) | 3 | 309/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | toma+nata+kensei | V0 | 100 | 3 (3–4) | 0,63 | 0 / 26 / 67 / 7 | 33,3% (25–33,3) | 3 | 309/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | toma+shiori+kensei | V0 | 100 | 3 (3–4) | 0,73 | 0 / 9 / 91 / 0 | 33,3% (25–33,3) | 3 | 309/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | nata+shiori+kensei | V0 | 100 | 3 (3–4) | 0,65 | 0 / 11 / 88 / 1 | 33,3% (25–33,3) | 3 | 309/309 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | toma+nata+shiori | V0 | 100 | 3 (3–4) | 0,58 | 0 / 12 / 85 / 3 | 33,3% (25–33,3) | 3 | 364/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | toma+nata+kensei | V0 | 100 | 4 (3–5) | 0,55 | 0 / 3 / 81 / 16 | 25% (20–33,3) | 3 | 364/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | toma+shiori+kensei | V0 | 100 | 3 (3–4) | 0,68 | 0 / 10 / 88 / 2 | 33,3% (25–33,3) | 3 | 364/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | nata+shiori+kensei | V0 | 100 | 3 (3–5) | 0,6 | 0 / 1 / 88 / 11 | 33,3% (20–33,3) | 3 | 364/364 |
| eboss_l5 Raja Serigala Lembah | toma+nata+shiori | V0 | 100 | 3 (3–4) | 0,95 | 0 / 9 / 85 / 6 | 33,3% (25–33,3) | 3 | 309/309 |
| eboss_l5 Raja Serigala Lembah | toma+nata+kensei | V0 | 100 | 4 (3–4) | 0,94 | 0 / 0 / 52 / 48 | 25% (25–33,3) | 3 | 309/309 |
| eboss_l5 Raja Serigala Lembah | toma+shiori+kensei | V0 | 100 | 3 (3–3) | 1,09 | 0 / 6 / 89 / 5 | 33,3% (33,3–33,3) | 3 | 309/309 |
| eboss_l5 Raja Serigala Lembah | nata+shiori+kensei | V0 | 100 | 4 (3–4) | 1,19 | 0 / 0 / 81 / 19 | 25% (25–33,3) | 3 | 309/309 |
| boss_l10 Alpha Padang | toma+nata+shiori | V0 | 100 | 4 (3–5) | 1,2 | 0 / 4 / 55 / 41 | 25% (20–40) | 3 | 364/364 |
| boss_l10 Alpha Padang | toma+nata+kensei | V0 | 100 | 5 (5–6) | 1,15 | 0 / 0 / 16 / 84 | 20% (16,7–20) | 3 | 364/364 |
| boss_l10 Alpha Padang | toma+shiori+kensei | V0 | 100 | 4 (3–5) | 1,35 | 0 / 3 / 67 / 30 | 25% (20–34) | 3 | 364/364 |
| boss_l10 Alpha Padang | nata+shiori+kensei | V0 | 100 | 5 (4–6) | 1,29 | 0 / 0 / 41 / 59 | 20% (16,7–33,3) | 3 | 338/364 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | toma+nata+shiori | V1 awal | 100 | 3 (3–3) | 0,58 | 0 / 0 / 100 / 0 | 33,3% (33,3–33,3) | 3 | 309/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | toma+nata+kensei | V1 awal | 100 | 3 (3–4) | 0,71 | 0 / 1 / 99 / 0 | 33,3% (25–33,3) | 3 | 309/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | toma+shiori+kensei | V1 awal | 100 | 3 (3–4) | 0,93 | 0 / 0 / 100 / 0 | 33,3% (25–33,3) | 3 | 309/309 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | nata+shiori+kensei | V1 awal | 100 | 3 (3–4) | 0,69 | 0 / 2 / 98 / 0 | 33,3% (25–33,3) | 3 | 309/309 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | toma+nata+shiori | V1 awal | 100 | 3 (3–4) | 0,63 | 0 / 0 / 100 / 0 | 33,3% (25–33,3) | 3 | 364/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | toma+nata+kensei | V1 awal | 100 | 4 (3–5) | 0,71 | 0 / 0 / 100 / 0 | 25% (20–33,3) | 3 | 364/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | toma+shiori+kensei | V1 awal | 100 | 4 (3–4) | 0,74 | 0 / 0 / 100 / 0 | 25% (25–33,3) | 3 | 364/364 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | nata+shiori+kensei | V1 awal | 100 | 3 (3–5) | 0,69 | 0 / 0 / 100 / 0 | 33,3% (20–33,3) | 3 | 364/364 |
| eboss_l5 Raja Serigala Lembah | toma+nata+shiori | V1 awal | 100 | 3 (3–4) | 1,19 | 0 / 0 / 100 / 0 | 33,3% (25–33,3) | 3 | 309/309 |
| eboss_l5 Raja Serigala Lembah | toma+nata+kensei | V1 awal | 100 | 3 (3–4) | 1,33 | 0 / 0 / 100 / 0 | 33,3% (25–33,3) | 3 | 309/309 |
| eboss_l5 Raja Serigala Lembah | toma+shiori+kensei | V1 awal | 100 | 3 (3–4) | 1,22 | 0 / 0 / 100 / 0 | 33,3% (25–33,3) | 3 | 299/309 |
| eboss_l5 Raja Serigala Lembah | nata+shiori+kensei | V1 awal | 100 | 4 (4–4,1) | 1,55 | 0 / 0 / 100 / 0 | 25% (24,5–25) | 3 | 309/309 |
| boss_l10 Alpha Padang | toma+nata+shiori | V1 awal | 100 | 5 (4–5) | 1,54 | 0 / 0 / 100 / 0 | 20% (20–25) | 3 | 364/364 |
| boss_l10 Alpha Padang | toma+nata+kensei | V1 awal | 100 | 5 (5–6) | 1,67 | 0 / 0 / 100 / 0 | 20% (16,7–20) | 3 | 334/364 |
| boss_l10 Alpha Padang | toma+shiori+kensei | V1 awal | 100 | 4 (4–5) | 1,62 | 0 / 0 / 100 / 0 | 25% (20–25) | 3 | 364/364 |
| boss_l10 Alpha Padang | nata+shiori+kensei | V1 awal | 100 | 6 (5–6,1) | 1,66 | 0 / 0 / 100 / 0 | 33,3% (32,9–40) | 3 | 338/364 |

### Stat lawan

| Lawan | V0: HP / ATK / DEF / SPD x slot / Break | V1 awal: HP / Break |
|---|---|---|
| Kepala Penjarah Lv5 (md_z1_1) | 979 / 62 / 28 / 113 x2 / 6 | 979 / 4 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | 1449 / 88 / 50 / 113 x2 / 6 | 1449 / 4 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | 979 / 62 / 35 / 113 x2 / 6 | 979 / 4 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | 1567 / 95 / 54 / 113 x2 / 6 | 1567 / 4 |
| eboss_l5 Raja Serigala Lembah | 1515 / 69 / 29 / 114 x3 / 8 | 1515 / 5 |
| boss_l10 Alpha Padang | 3171 / 84 / 47 / 121 x3 / 10 | 3171 / 6 |

(HP di tabel ini untuk party 1 orang; regu 4 orang = x2,50 Dynamic Scaling.)

### Pengaman mob: V0 vs V1 awal

| Mob / Elite | Profil | V0 median giliran Sora (p10–p90) | V1 awal median (p10–p90) | Selisih median | V0 menang % | V1 awal menang % | V0 Broken 0/1/2/3+ | V1 awal Broken 0/1/2/3+ |
|---|---|---|---|---|---|---|---|---|
| wolf_mob5 | P-L5a | 1 (1–1) | 1 (1–1) | 0 | 100 | 100 | 97 / 3 / 0 / 0 | 97 / 3 / 0 / 0 |
| wolf_elite5 | P-L5a | 2 (1–2) | 1 (1–2) | -1 | 100 | 100 | 19 / 81 / 0 / 0 | 97 / 3 / 0 / 0 |
| wolf_mob10 | P-L10a | 1 (1–2) | 1 (1–2) | 0 | 100 | 100 | 63 / 34 / 3 / 0 | 63 / 34 / 3 / 0 |
| wolf_elite10 | P-L10a | 2 (2–3) | 2 (1–2) | 0 | 100 | 100 | 6 / 77 / 17 / 0 | 93 / 7 / 0 / 0 |
| raider_mob5 | P-L5a | 1 (1–2) | 1 (1–2) | 0 | 100 | 100 | 59 / 40 / 1 / 0 | 98 / 2 / 0 / 0 |
| raider_elite5 | P-L5a | 2 (2–2) | 2 (2–3) | 0 | 100 | 100 | 2 / 98 / 0 / 0 | 99 / 1 / 0 / 0 |
| raider_mob10 | P-L10a | 2 (1–2) | 1 (1–2) | -1 | 100 | 100 | 20 / 80 / 0 / 0 | 97 / 3 / 0 / 0 |
| raider_elite10 | P-L10a | 2 (2–3) | 2 (2–3) | 0 | 100 | 100 | 0 / 100 / 0 / 0 | 96 / 4 / 0 / 0 |
| slime_mob5 | P-L5a | 1 (1–2) | 1 (1–2) | 0 | 100 | 100 | 92 / 8 / 0 / 0 | 100 / 0 / 0 / 0 |
| slime_elite5 | P-L5a | 2 (2–3) | 2 (2–2,1) | 0 | 100 | 100 | 4 / 96 / 0 / 0 | 100 / 0 / 0 / 0 |
| slime_mob10 | P-L10a | 1 (1–2) | 1 (1–2) | 0 | 100 | 100 | 58 / 39 / 3 / 0 | 99 / 1 / 0 / 0 |
| slime_elite10 | P-L10a | 2 (2–3) | 2 (2–3) | 0 | 100 | 100 | 0 / 100 / 0 / 0 | 98 / 2 / 0 / 0 |
| sentinel_mob5 | P-L5a | 2 (1–2) | 1 (1–2) | -1 | 100 | 100 | 50 / 48 / 2 / 0 | 99 / 1 / 0 / 0 |
| sentinel_elite5 | P-L5a | 2 (2–3) | 2 (2–4) | 0 | 100 | 100 | 4 / 96 / 0 / 0 | 89 / 11 / 0 / 0 |
| sentinel_mob10 | P-L10a | 2 (1,9–2) | 2 (1–2) | 0 | 100 | 100 | 18 / 79 / 3 / 0 | 99 / 1 / 0 / 0 |
| sentinel_elite10 | P-L10a | 3 (2–4) | 3 (2–4) | 0 | 100 | 100 | 0 / 100 / 0 / 0 | 72 / 28 / 0 / 0 |

### Giliran bos yang hilang per sumber (V0 dan V1 awal)

| Lawan | Profil | Varian | Slot hilang saat Broken | Dorongan Broken (15%) | Companion (mundur giliran) | Pengendali Jarak | Assist | Solo Tempo* | Total | Bagian damage: Sora / companion / serangan balik & tangkis / assist / DoT |
|---|---|---|---|---|---|---|---|---|---|---|
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | V0 | 12,6% | 15,5% | 0% | 0% | 0% | 13% | 28,1% | 73,5 / 0 / 26,5 / 0 / 0 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | V0 | 13,1% | 14,6% | 0% | 0% | 0% | 13% | 27,7% | 70,7 / 0 / 29,3 / 0 / 0 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | V0 | 18,1% | 12,6% | 0% | 0% | 0% | 13% | 30,7% | 71 / 0 / 23,6 / 0 / 5,4 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | V0 | 16,2% | 11,4% | 0% | 0% | 0% | 13% | 27,6% | 71,7 / 0 / 28,3 / 0 / 0 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | regu-L5 | V0 | 29,9% | 22,9% | 5,3% | 0% | 0% | – | 58,1% | 24,6 / 66,5 / 5 / 0 / 4 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | regu-L10 | V0 | 29,9% | 23,8% | 5,5% | 0% | 0% | – | 59,2% | 25,4 / 58,1 / 4,1 / 0 / 12,4 |
| eboss_l5 Raja Serigala Lembah | regu-L5 | V0 | 23,6% | 25,2% | 4,9% | 0% | 0% | – | 53,7% | 31,3 / 59 / 9,6 / 0 / 0 |
| boss_l10 Alpha Padang | regu-L10 | V0 | 20% | 21,1% | 4,5% | 0% | 0% | – | 45,6% | 27,4 / 45,6 / 10,4 / 10,3 / 6,4 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5a | V0 | 14,5% | 15,4% | 0% | 0% | 0% | 13% | 29,9% | 67,4 / 0 / 32,6 / 0 / 0 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5b | V0 | 12,5% | 15,3% | 0% | 0% | 0% | 13% | 27,8% | 64,2 / 0 / 35,8 / 0 / 0 |
| boss_l10 Alpha Padang | solo-P-L10a | V0 | 11,8% | 12,1% | 0% | 0% | 0% | 13% | 23,9% | 58,3 / 0 / 31,6 / 10,1 / 0 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5a | V1 awal | 0,3% | 0,1% | 0% | 0% | 0% | 13% | 0,4% | 61,9 / 0 / 38,1 / 0 / 0 |
| Kepala Penjarah Lv5 (md_z1_1) | P-L5b | V1 awal | 0,2% | 0,1% | 0% | 0% | 0% | 13% | 0,3% | 56,3 / 0 / 43,7 / 0 / 0 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5a | V1 awal | 12% | 3,6% | 0% | 0% | 0% | 13% | 15,6% | 68,6 / 0 / 31,4 / 0 / 0 |
| Penjaga Batu Lonceng Lv9 (md_z1_2) | P-L5b | V1 awal | 8,9% | 2,7% | 0% | 0% | 0% | 13% | 11,6% | 67,1 / 0 / 32,9 / 0 / 0 |
| Penjaga Batu Lonceng Lv5 (pintu L5) | regu-L5 | V1 awal | 36,2% | 12% | 5,3% | 0% | 0% | – | 53,5% | 23,5 / 67,7 / 6,1 / 0 / 2,7 |
| Penjaga Gerbang Labirin L10 (proksi: sentinel MINI_BOSS Lv10) | regu-L10 | V1 awal | 36,3% | 11,3% | 5,5% | 0% | 0% | – | 53,1% | 24 / 57,2 / 4,8 / 0 / 14 |
| eboss_l5 Raja Serigala Lembah | regu-L5 | V1 awal | 25,7% | 11,6% | 3,4% | 0% | 0% | – | 40,7% | 28,9 / 58,5 / 12,6 / 0 / 0 |
| boss_l10 Alpha Padang | regu-L10 | V1 awal | 17,4% | 7,8% | 4,1% | 0% | 0% | – | 29,3% | 25,4 / 44,4 / 14,1 / 9,9 / 6,2 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5a | V1 awal | 3,7% | 1,7% | 0% | 0% | 0% | 13% | 5,4% | 59,4 / 0 / 40,6 / 0 / 0 |
| eboss_l5 Raja Serigala Lembah | solo-P-L5b | V1 awal | 0,8% | 0,3% | 0% | 0% | 0% | 13% | 1,1% | 54 / 0 / 46 / 0 / 0 |
| boss_l10 Alpha Padang | solo-P-L10a | V1 awal | 10,6% | 4,8% | 0% | 0% | 0% | 13% | 15,4% | 56,4 / 0 / 34,6 / 9 / 0 |

### Pengaman mob: V0 vs V1 tuas maks

| Mob / Elite | Profil | V0 median giliran Sora (p10–p90) | V1 maks median (p10–p90) | Selisih median | V0 menang % | V1 maks menang % | V0 Broken 0/1/2/3+ | V1 maks Broken 0/1/2/3+ |
|---|---|---|---|---|---|---|---|---|
| wolf_mob5 | P-L5a | 1 (1–1) | 1 (1–1) | 0 | 100 | 100 | 97 / 3 / 0 / 0 | 96 / 4 / 0 / 0 |
| wolf_elite5 | P-L5a | 2 (1–2) | 2 (1–2) | 0 | 100 | 100 | 19 / 81 / 0 / 0 | 97 / 3 / 0 / 0 |
| wolf_mob10 | P-L10a | 1 (1–2) | 2 (1–2) | 1 | 100 | 100 | 63 / 34 / 3 / 0 | 21 / 74 / 5 / 0 |
| wolf_elite10 | P-L10a | 2 (2–3) | 2 (2–3) | 0 | 100 | 100 | 6 / 77 / 17 / 0 | 87 / 13 / 0 / 0 |
| raider_mob5 | P-L5a | 1 (1–2) | 1 (1–2) | 0 | 100 | 100 | 59 / 40 / 1 / 0 | 98 / 2 / 0 / 0 |
| raider_elite5 | P-L5a | 2 (2–2) | 2 (2–3) | 0 | 100 | 100 | 2 / 98 / 0 / 0 | 95 / 5 / 0 / 0 |
| raider_mob10 | P-L10a | 2 (1–2) | 2 (1–2) | 0 | 100 | 100 | 20 / 80 / 0 / 0 | 97 / 3 / 0 / 0 |
| raider_elite10 | P-L10a | 2 (2–3) | 3 (2–4) | 1 | 100 | 100 | 0 / 100 / 0 / 0 | 89 / 11 / 0 / 0 |
| slime_mob5 | P-L5a | 1 (1–2) | 1 (1–2) | 0 | 100 | 100 | 92 / 8 / 0 / 0 | 100 / 0 / 0 / 0 |
| slime_elite5 | P-L5a | 2 (2–3) | 2 (2–3) | 0 | 100 | 100 | 4 / 96 / 0 / 0 | 95 / 5 / 0 / 0 |
| slime_mob10 | P-L10a | 1 (1–2) | 1 (1–2) | 0 | 100 | 100 | 58 / 39 / 3 / 0 | 99 / 1 / 0 / 0 |
| slime_elite10 | P-L10a | 2 (2–3) | 2 (2–3) | 0 | 100 | 100 | 0 / 100 / 0 / 0 | 98 / 2 / 0 / 0 |
| sentinel_mob5 | P-L5a | 2 (1–2) | 1 (1–2) | -1 | 100 | 100 | 50 / 48 / 2 / 0 | 99 / 1 / 0 / 0 |
| sentinel_elite5 | P-L5a | 2 (2–3) | 3 (2–4) | 1 | 100 | 100 | 4 / 96 / 0 / 0 | 80 / 20 / 0 / 0 |
| sentinel_mob10 | P-L10a | 2 (1,9–2) | 2 (1–2) | 0 | 100 | 100 | 18 / 79 / 3 / 0 | 97 / 3 / 0 / 0 |
| sentinel_elite10 | P-L10a | 3 (2–4) | 3 (2,9–4) | 0 | 100 | 100 | 0 / 100 / 0 / 0 | 65 / 35 / 0 / 0 |

### Jejak pencarian (40 laga per kondisi saat mencari)

Pengaman mob per pengali damage Sora: {"1":{"ok":true,"worst":0},"0.95":{"ok":true,"worst":1},"0.9":{"ok":true,"worst":1}}

| Tahap | Tingkat | Pengali damage Sora | Break | HP | z | Sasaran tercapai | Jarak |
|---|---|---|---|---|---|---|---|
| 1 (terbaik per d) | MINI_BOSS | 1 | 6 | 1 | 0 | 11 | 10,69 |
| 1 (terbaik per d) | EXTRA_BOSS | 1 | 7 | 1 | 0 | 2 | 1,6 |
| 1 (terbaik per d) | LABYRINTH_BOSS | 1 | 7 | 1 | 0 | 3 | 1 |
| 1 (terbaik per d) | MINI_BOSS | 0.95 | 6 | 1 | 0 | 12 | 10,47 |
| 1 (terbaik per d) | EXTRA_BOSS | 0.95 | 7 | 1 | 0 | 2 | 1,6 |
| 1 (terbaik per d) | LABYRINTH_BOSS | 0.95 | 7 | 1 | 0 | 3 | 1 |
| 1 (terbaik per d) | MINI_BOSS | 0.9 | 6 | 1 | 0 | 12 | 10,04 |
| 1 (terbaik per d) | EXTRA_BOSS | 0.9 | 7 | 1 | 0 | 2 | 1,6 |
| 1 (terbaik per d) | LABYRINTH_BOSS | 0.9 | 7 | 1 | 0 | 3 | 1 |
| 3 (akhir) | MINI_BOSS | 0.9 | 10 | 1.2 | 0.2 | 14 | 7,15 |
| 3 (akhir) | EXTRA_BOSS | 0.9 | 7 | 1.1 | 0.3 | 3 | 0,67 |
| 3 (akhir) | LABYRINTH_BOSS | 0.9 | 10 | 1.1 | 0 | 3 | 0,88 |

### Berkas dan cara menjalankan

Semua di `tests/` (cabang `claude/sim-rz18`):

| Berkas | Isi |
|---|---|
| `sim_rz18.js` | pengatur: server uji (menyajikan `tempur.js` yang ditambal di memori), kumpulan halaman Playwright, ringkasan, mode `cek`, `banding`, `cari`, `akhir`, `maks` |
| `sim_rz18_halaman.js` | dalam halaman: RNG berbenih, `window.__SIM` (kait aturan V1 dan tuas), pembangun profil, kebijakan main wajar, `runOne` |
| `sim_rz18_uji.js` | uji kait (V0 tambalan = asli, Break V1, dorongan 15%, kebal, mundur giliran) |
| `sim_rz18_profil.js` | cetak profil ke `sim_rz18_out/profil.json` |
| `sim_rz18_alt.js` | alternatif "giliran dulu" (`sim_rz18_out/alt.json`) |
| `sim_rz18_tabel.js` | bangun `sim_rz18_out/tabel.md` dari JSON |
| `sim_rz18_out/` | `banding.json`, `cari.json` + `cari.log`, `terpilih.json`, `akhir.json`, `maks.json`, `alt.json`, `profil.json`, `tabel.md` |

```
node tests/sim_rz18_uji.js          # uji kait
node tests/sim_rz18.js banding 100  # V0 vs V1 awal
node tests/sim_rz18.js cari 40      # pencarian Bagian D -> terpilih.json
node tests/sim_rz18.js akhir 100    # V0 vs terpilih
node tests/sim_rz18.js maks 100     # semua tuas di batas
node tests/sim_rz18_alt.js 60
node tests/sim_rz18_tabel.js
```
