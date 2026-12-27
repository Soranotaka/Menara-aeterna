# LAPORAN AUDIT: cek menyeluruh sebelum uji HP

* **Dasar:** `main` @ `cb4654d`, BUILD v3.13-99, ASSET_VERSION 12. Cabang `claude/audit`.
* **Yang diubah:** hanya `tests/`. Kode game, `assets/`, `sw.js`, dan BUILD tidak disentuh.
* **Hasil uji:** lulus **12 dari 53** berkas sebelum perbaikan, **52 dari 53** sesudahnya.
* **Zona 1 bisa ditamatkan.** Tidak ada bug yang menghalangi dari New Game sampai "Akhir Zona 1".

| Tingkat | Jumlah |
|---|---|
| Menghalangi tamat | 0 |
| Mengganggu | 1 |
| Kosmetik / pelanggaran P0 tanpa akibat bagi pemain sekarang | 10 |
| Belum jelas (d) | 0 |

---

## 1. Bug game dan pelanggaran P0

Tidak ada yang diperbaiki di sini. Nomor baris menurut `cb4654d`.

### Menghalangi tamat

Tidak ada.

### Mengganggu

| No | Temuan | Tempat | Akibat |
|---|---|---|---|
| M1 | `TOWN_GATE` tidak ditandai di minimap. P0 3.3: di kota dan desa, jalan keluar ditandai | `js/roaming.js:9314` (daftar), dipakai di `:9358` | Di Firstbell, gerbang ke Padang Lantai 1 tidak kelihatan di minimap; pemain baru mencari sendiri |

### Kosmetik dan pelanggaran P0 tanpa akibat bagi pemain sekarang

| No | Temuan | Tempat |
|---|---|---|
| K1 | Kanvas cap segi enam menulis font cadangan `sans-serif` sendiri. P0 5.9h butir 1: nama font ditulis sekali di `:root`. Ini satu-satunya sebab `font_uji.js` masih gagal | `js/ui.js:2331` |
| K2 | UI menghitung sendiri syarat cabang skill (`meta.reqFlag` lewat `hasFlag`). P0: UI dilarang menghitung syarat | `js/ui.js:4298` |
| K3 | `getPriceQuote("BUY_GEAR")` tidak menolak jenis senjata yang tidak bisa dipakai siapa pun, padahal `buyShopGear` menolak. Tidak kelihatan karena Pasar hanya menawarkan jenis yang bisa dipakai | `js/sistem.js:2439` dan `:2620` |
| K4 | Vanguard II dan III menjanjikan Riposte +15% dan +20%, tetapi `riposteBonusPct` milik stance tidak pernah dibaca. Belum terjangkau di Zona 1 (butuh Lv 25), jadi harus beres sebelum Zona 2 | `js/data_master.js:300`, `:306`; rumusnya `js/tempur.js:3885` |
| K5 | Quest BOND tanpa `objective` (P0 6.3: setiap quest wajib punya): `bq_toma_1`, `bq_shiori_1`, `bq_akane_1` | `js/data_master.js:7846`, `:7861`, `:7876` |
| K6 | Isi bicara NPC kota dan desa ditulis di kode mesin, bukan di data | `js/roaming.js:1751` |
| K7 | Objek peta memakai campuran `type` dan `kind`, sedangkan P0 8.4 meminta `kind` | `js/peta_z1.js` |
| K8 | `material_node.webp` masih ada dan ikut diunduh, padahal P0 5.3 menyatakan tidak dipakai lagi | `assets/props/material_node.webp` |
| K9 | Lembar lama `mon_arch_beast.png` masih menjadi gambar cadangan arketipe serigala | `js/data_master.js:5335`, `js/tempur.js:258` |
| K10 | Aplikasi ditutup sesudah tidur tetapi sebelum adegannya selesai: saat adegan diulang, hari bertambah sekali lagi. Naskah menyimpan `rest` seketika, sedangkan adegan baru tercatat di akhir. Terukur: hari 6 (seharusnya 5) dan hari 9 (seharusnya 8). Cerita, quest, dan hadiah tetap benar | Penginapan L6 dan rapat besar L9; `js/cerita_arc2.js:175` dan `:1670` |

---

## 2. Status daftar "PERIKSA JUGA"

| No | Catatan | Status | Bukti |
|---|---|---|---|
| 1 | `TOWN_GATE` tidak di minimap | **Masih berlaku** | M1 |
| 2 | "Tentang" menyebut semua CC0 | **Sudah beres** | `js/ui.js:778`–`802` menyebut "Won!" CC-BY 4.0 |
| 3 | `isBranchHidden` menghitung sendiri | **Masih berlaku** | K2 |
| 4 | `getPriceQuote` BUY_GEAR | **Masih berlaku** | K3 |
| 5 | Riposte Vanguard II/III | **Masih berlaku**, belum terjangkau di Zona 1 | K4 |
| 6 | `obj_block_f9` | **Aman** | `js/cerita_arc2.js:1060`–`1068`; diputar sampai lewat di tu6 |
| 7 | Mesin lama dan `zone<N>_tiles.png` | **Tidak terjangkau pemain** | Semua peta Zona 1 ada; 0 berkas 404 sepanjang permainan penuh |
| 8 | Tutup aplikasi sesudah tidur menambah hari | **Masih berlaku** | K10 |

---

## 3. Kesesuaian dengan P0

| Yang diperiksa | Hasil |
|---|---|
| Urutan script di `index.html` | Sesuai |
| `SHELL_FILES` di `sw.js` | Lengkap (14 berkas) |
| Namespace global | Hanya 9 yang diizinkan |
| ID layar dan panel | Semua ada, tidak ada yang dobel |
| Fungsi antar modul | Semua panggilan punya tujuan |
| Event dan pemicu cerita | Semua adegan, objek, NPC, quest, dan peta yang dirujuk ada. Semua flag yang dibaca ada yang menyalakan, kecuali `ZONE2_OPEN` (memang belum) |
| Hanya Sistem yang mengubah `GameState` | Sesuai. Selain dibaca dari kode, setiap penulisan dicatat saat bermain New Game sampai Interlude: **0** penulisan dari modul lain. Pencatatnya diuji dulu dengan penulisan palsu dan menangkapnya |
| Batas ukuran aset (P0 5.7) | Tidak ada yang lewat batas |
| Ukuran gambar | Latar, arena, potret, ikon, tile, dan logo sesuai |
| `assets/daftar.json` | Cocok dengan isi `assets/` (341 berkas, 32.138.534 byte) |

---

## 4. Bermain otomatis Zona 1

Tanpa tombol lewati cerita dan tanpa menyalakan flag. Pemain berjalan dengan mengetuk peta, adegan diketuk satu per satu, dan pilihan diambil di layar. Hasil laga dipaksa lewat jalur uji Tempur.

| Jalan | Hasil |
|---|---|
| New Game sampai Lantai 6 (`tu5_uji.js` D2) | Selesai: 31 adegan akar berurutan, tangga L1–L5 terbuka tepat waktu |
| Lantai 6 sampai Interlude (`tu6_uji.js` D2) | Selesai: 17 quest utama Arc 2, 105 adegan |
| Rute yang sama dengan transisi layar dan tutorial **menyala** | Selesai: 37 quest, hari 12, 0 galat konsol, 0 berkas 404 |
| Kalah dan Mundur di laga cerita, lalu mengulang (D3) | Selesai: kalah di laga penghadang, duel, dan bos; Mundur ke tempat aman; diulang sampai menang; tidak ada yang terkunci |
| Aplikasi ditutup di tengah adegan (D4) | Selesai: ditutup di 5 titik Arc 1, 14 titik Arc 2, dan 8 titik rawan (sesudah tidur, adegan Makoto, 6 titik rapat besar); cerita selalu bisa diteruskan, hadiah tidak dobel. Satu-satunya cacat: K10 |

Jalan buntu (pintu, tangga, flag, pemicu): **tidak ditemukan**.

**Tidak bisa diuji otomatis, perlu HP:**

1. Rasa dan kesulitan tangkisan, karena hasil laga dipaksa. Apakah Zona 1 bisa ditamatkan dengan kemampuan pemain biasa belum terbukti.
2. Kelancaran (fps), panas, dan memori di Redmi 10C.
3. Kualitas suara di pengeras suara HP, termasuk jeda bunyi.
4. Kenyamanan joystick dan ukuran tombol di jempol. Alur penuh memakai ketuk; joystick hanya diuji terpisah di `kontrol_uji.js`.
5. Pemasangan ke layar utama dan pembaruan versi di Chrome Android sungguhan.

**Catatan keseimbangan** dari `pe10a_uji.js` (uji lulus, ini angka laporan): sasaran lama laga masuk 17 dari 23. Yang meleset: Kepala Penjarah Lv 5 melawan Sora sendirian, Kepala Penjarah L9, dan bos L10 dengan regu 2, 3, dan 4 orang.

---

## 5. Hasil setiap berkas uji

Golongan: (a) uji usang, (b) bug game, (c) lingkungan uji, (d) belum jelas. "Berhenti" = uji mati sebelum selesai menghitung.

| Berkas | Sebelum | Sesudah | Golongan | Sebab |
|---|---|---|---|---|
| ar3a_uji.js | GAGAL (berhenti di awal) | LULUS 24/24 | (a) | Panel **Permainan Baru** harus dibuka dulu (RU-3) |
| ar3b_uji.js | GAGAL (berhenti di awal) | LULUS 39/39 | (a) | Panel **Permainan Baru** harus dibuka dulu (RU-3) |
| ar3c_uji.js | GAGAL (berhenti di awal) | LULUS 49/49 | (a) | Panel **Permainan Baru** harus dibuka dulu (RU-3) |
| aturan_uji.js | GAGAL (46/50) | LULUS 50/50 | (a) | Label tombol tempur kini Indonesia (Bertahan, Kuda-kuda) |
| bangkit_uji.js | GAGAL (berhenti sesudah 44 lulus) | LULUS 71/71 | (a) | BUILD ditulis tetap; tombol kalah baru aktif ±1 detik; Mundur ditanya lagi (D121) |
| bgm_uji.js | LULUS (22/22) | LULUS 22/22 | — |  |
| codex_uji.js | LULUS (74/74) | LULUS 74/74 | — |  |
| desa_uji.js | LULUS (83/83) | LULUS 83/83 | — |  |
| fix3_uji.js | GAGAL (8/11) | LULUS 77/77 | (a) | Panel **Permainan Baru** harus dibuka dulu (RU-3); teks kotak quest; kotak Level up; tinggi baris tujuan 44 px; BUILD ditulis tetap |
| font_uji.js | GAGAL (432/434) | GAGAL 435/436 | (a)+(b) | BUILD ditulis tetap. Sisa 1 gagal = **bug game K1** |
| gerak_uji.js | LULUS (19/19) | LULUS 19/19 | — |  |
| jelajah_uji.js | GAGAL (43/48) | LULUS 48/48 | (a) | Label barang menggantikan toast (P0 5.9f); BUILD ditulis tetap |
| jingle_uji.js | GAGAL (berhenti sesudah 41 lulus) | LULUS 66/66 | (a) | Panel **Permainan Baru** harus dibuka dulu (RU-3); panel hasil menang harus diketuk |
| keseimbangan_uji.js | LULUS (24/24) | LULUS 24/24 | — |  |
| kontrol_uji.js | GAGAL (59/60) | LULUS 60/60 | (a) | BUILD ditulis tetap |
| kota_uji.js | GAGAL (314/370) | LULUS 374/374 | (a) | cara gerak bawaan kini JOYSTICK dan tutorial menyala; tugas sampingan Sesepuh L9 ikut menandai gerbang desa |
| lantai2_uji.js | GAGAL (berhenti sesudah 56 lulus) | LULUS 65/65 | (a) | cara gerak bawaan kini JOYSTICK dan tutorial menyala; BUILD ditulis tetap |
| lembar_uji.js | LULUS (117/117) | LULUS 117/117 | — |  |
| monster_uji.js | GAGAL (42/45) | LULUS 51/51 | (a) | cara gerak bawaan kini JOYSTICK dan tutorial menyala; Safe Spot membuka pilih party; BUILD ditulis tetap |
| nama_uji.js | GAGAL (40/41) | LULUS 41/41 | (a) | Teks "masih cooldown" kini "masih jeda N giliran" |
| pe10a_uji.js | LULUS (37/37) | LULUS 37/37 | — |  |
| pe10a_kunci_uji.js | GAGAL (berhenti di awal) | LULUS 9/9 | (a) | Tas kini petak + rincian + "Dipakai siapa?" (RU-1); Mundur ditanya lagi |
| pe10a_retry_uji.js | GAGAL (berhenti sesudah 1 lulus) | LULUS 26/26 | (a) | Mundur ditanya lagi; panel hasil menang; Simpan & ke layar judul pindah ke Pengaturan |
| pe10b_uji.js | LULUS (21/21) | LULUS 21/21 | — |  |
| pe4c_cerita_uji.js | GAGAL (berhenti di awal) | LULUS 41/41 | (a) | Panel **Permainan Baru** harus dibuka dulu (RU-3); teks kotak quest; layar hitam Mundur 3 detik |
| pe7_tempur_uji.js | GAGAL (berhenti di awal) | LULUS 67/67 | (a) | Panel **Permainan Baru** harus dibuka dulu (RU-3); ukuran bos baru 288/480 px (P0 5.2b); panel hasil menang |
| pe8a_sistem_roaming_uji.js | GAGAL (berhenti di awal) | LULUS 66/66 | (a) | Panel **Permainan Baru** harus dibuka dulu (RU-3); layar hitam Mundur (P0 8.10) menggantikan toast |
| pe8b2_uji.js | GAGAL (berhenti di awal) | LULUS 53/53 | (a) | Panel **Permainan Baru** harus dibuka dulu (RU-3) |
| pe8b3_uji.js | GAGAL (berhenti di awal) | LULUS 50/50 | (a) | Panel **Permainan Baru** harus dibuka dulu (RU-3); label tombol Indonesia |
| pe8b_break_uji.js | GAGAL (berhenti di awal) | LULUS 39/39 | (a) | Panel **Permainan Baru** harus dibuka dulu (RU-3); label tombol Indonesia |
| pe8b_tempur_uji.js | GAGAL (berhenti di awal) | LULUS 53/53 | (a) | Panel **Permainan Baru** harus dibuka dulu (RU-3); label tombol Indonesia |
| pe8d_uji.js | GAGAL (berhenti di awal) | LULUS 43/43 | (a) | Panel **Permainan Baru** harus dibuka dulu (RU-3) |
| pe9a1_uji.js | GAGAL (berhenti sesudah 37 lulus) | LULUS 57/57 | (a) | cara gerak bawaan kini JOYSTICK dan tutorial menyala; label barang menggantikan toast |
| pe9a2_uji.js | GAGAL (55/56) | LULUS 56/56 | (a) | 404 `zone1_tiles.png`: dihapus di TU-8, hanya diminta mesin lama yang sengaja dipaksa uji |
| pe9b_uji.js | GAGAL (berhenti sesudah 279 lulus) | LULUS 337/337 | (a)+(c) | cara gerak bawaan kini JOYSTICK dan tutorial menyala; label barang; panel menang mini bos dan bos harus diketuk; dijalankan per peta (lihat bawah) |
| pe9c_uji.js | GAGAL (202/210) | LULUS 210/210 | (a) | cara gerak bawaan kini JOYSTICK dan tutorial menyala; label barang menggantikan toast |
| peti_uji.js | GAGAL (berhenti sesudah 10 lulus) | LULUS 30/30 | (a) | Label barang menggantikan toast; Mundur ditanya lagi; BUILD ditulis tetap |
| poles_uji.js | GAGAL (32/36) | LULUS 36/36 | (a) | Titik masuk floor_5 tanpa teks peta; 404 mesin lama; BUILD ditulis tetap |
| quest_uji.js | GAGAL (78/80) | LULUS 81/81 | (a) | Toast di peta selalu di bawah minimap (P0 3.1); BUILD ditulis tetap |
| ru1_uji.js | GAGAL (69/72) | LULUS 72/72 | (a) | Ikon menu keenam, Codex (TU-9) |
| ru2_uji.js | GAGAL (53/55) | LULUS 55/55 | (a)+(c) | (a) BUILD ditulis tetap; (c) jeda tombol diukur sesudah `sleep`, meleset saat mesin sibuk |
| ru3_uji.js | GAGAL (104/109) | LULUS 109/109 | (a) | Kalimat di bawah logo berubah (D135); BUILD ditulis tetap |
| senjata_uji.js | GAGAL (berhenti sesudah 78 lulus) | LULUS 81/81 | (a) | Tas kini petak + rincian + "Dipakai siapa?" (RU-1) |
| sesepuh_uji.js | LULUS (74/74) | LULUS 74/74 | — |  |
| stres_uji.js | GAGAL (40/41) | LULUS 41/41 | (a) | BUILD ditulis tetap |
| suara_uji.js | LULUS (55/55) | LULUS 55/55 | — |  |
| suasana_uji.js | LULUS (51/51) | LULUS 51/51 | — |  |
| transisi_uji.js | GAGAL (305/308) | LULUS 308/308 | (c) | Batas waktu meleset karena mesin sibuk; berkas **tidak diubah**, lulus saat dijalankan sendiri |
| tu5_uji.js | GAGAL (9/12) | LULUS 62/62 | (a)+(c) | Panel **Permainan Baru** harus dibuka dulu (RU-3); cara gerak bawaan kini JOYSTICK dan tutorial menyala; 16 adegan tugas Sesepuh belum terdaftar; panel hasil menang; D3 dipecah tiga, dijalankan per bagian (lihat bawah) |
| tu6_uji.js | GAGAL (17/22) | LULUS 82/82 | (a) | Sama dengan tu5; teks kotak quest akhir zona; dijalankan per bagian (lihat bawah) |
| tumbang_uji.js | GAGAL (19/22) | LULUS 22/22 | (a) | Tokoh berdiri memakai lembar tempur (P0 5.2); tombol kalah baru aktif ±1 detik |
| tutorial_uji.js | LULUS (114/114) | LULUS 114/114 | — |  |
| unduhan_uji.js | GAGAL (60/64) | LULUS 67/67 | (a) | BUILD dan ASSET_VERSION ditulis tetap |

**Cara menjalankan**

* Putaran "sebelum" memakai berkas uji asli `cb4654d`, batas 10 menit per berkas. Dua sampai lima uji berjalan bersamaan, jadi kegagalan yang bergantung waktu diulang sebelum digolongkan.
* Lebih dari 10 menit bila dijalankan utuh, jadi dijalankan per bagian dan jumlahnya dijumlahkan: `pe9b_uji.js` (`node tests/pe9b_uji.js x floor_6`, lalu `floor_7`, `floor_8`, `floor_9`, `md_z1_2`, `labyrinth_l10`), `tu5_uji.js` (`TU5_BAGIAN=D1,D2,D3,D3B,D3C,D4`), dan `tu6_uji.js` (`TU6_BAGIAN=D1,D2,D3,D4`). Beberapa bagian sendiri masih melewati 10 menit saat dua uji berjalan bersamaan: tu5 D3 ±11 menit, tu6 D2 ±11 menit, tu6 D4 ±16 menit. Bagian itu dibiarkan sampai selesai.
* Pemeriksaan tidak ada yang dihapus. Jumlah pemeriksaan tetap, kecuali di empat berkas yang bertambah satu (`quest`, `senjata`, `tu5`, `tu6`).
* Berkas baru `tests/bantu_uji_umum.js`: membaca BUILD dan ASSET_VERSION dari `sw.js` (format wajib sah dan tidak lebih kecil dari kartu asalnya), dan memilih cara gerak ketuk untuk uji yang berjalan dengan mengetuk.
