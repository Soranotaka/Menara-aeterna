/**
 * Menara Aeterna PWA (v3.0)
 * Naskah Cerita: Zona 1 — Dataran Mula (Arc 1: Lantai 1 – Lantai 5)
 * Mengikuti P0 Kontrak Teknis Bab 4 (Format Baku Naskah Cerita)
 */

window.AeternaStory = window.AeternaStory || {};
window.AeternaStory.arc1 = {
  // =========================================================================
  // ADEGAN UTAMA 1: z1_intro (Hari Pertama & Dentang Firstbell - Lantai 1)
  // =========================================================================
  "z1_intro": [
    { type: "bgm", track: "town" },
    { type: "bg", id: "firstbell_plaza" },
    { type: "narasi", text: "6 November 2026. Angin pagi Dataran Mula menyapu Alun-Alun Firstbell, terasa terlalu nyata di kulit untuk sekadar simulasi VRMMO." },
    { type: "narasi", text: "Aku mengepalkan tangan kananku—tangan dominanku—menikmati hari pertama peluncuran resmi Aeterna Online di tengah ribuan pemain baru." },
    { type: "sfx", id: "break" },
    { type: "bgm", track: "tension" },
    { type: "narasi", text: "Tiba-tiba lonceng raksasa di puncak menara berdentang tiga kali. Langit biru di atas kota berubah menjadi kubah sistem merah tua yang mengunci seluruh cakrawala." },
    { type: "dialog", speaker: "Sora", portrait: "sora_terkejut", text: "Tombol log out... hilang? Tidak, seluruh menu keluar baru saja dihapus dari sistem!" },
    { type: "narasi", text: "Cahaya putih menyelimuti tubuh sepuluh ribu pemain di alun-alun, memaksa avatar kami berubah mengikuti postur dan wajah asli di dunia nyata." },
    { type: "dialog", speaker: "Dr. Renji Kurosawa", portrait: "kurosawa_serius", text: "Selamat datang di dunia baruku, sepuluh ribu penantang. Di Menara Aeterna, HP nol berarti kematian permanen di dunia nyata." },
    { type: "dialog", speaker: "Dr. Renji Kurosawa", portrait: "kurosawa_serius", text: "Tidak ada jalan keluar selain menaklukkan Lantai 100. Buktikan bahwa kalian layak hidup." },
    { type: "narasi", text: "Proyeksi raksasa itu lenyap, meninggalkan kepanikan yang meledak seperti gelombang pasang. Orang-orang berteriak, saling dorong, dan merosot lemas ke batu jalan." },
    { type: "narasi", text: "Jantungku berdegup kencang, tapi kepalaku tetap dingin. Sebagai salah satu Beta Tester yang pernah menjajal hingga Lantai 20, aku tahu diam di tempat hanya mempercepat ajal." },
    { type: "sfx", id: "parry_guard" },
    { type: "dialog", speaker: "Toma", portrait: "toma_serius", text: "Minggir! Jangan lari membabi buta begitu, kalian bisa menginjak orang yang jatuh!" },
    { type: "narasi", text: "Seorang pemuda ber-katana dua tangan terikat di punggungnya menahan bahu dua pemain yang panik. Napasnya memburu, namun sorot matanya jernih." },
    { type: "dialog", speaker: "Toma", portrait: "toma_terkejut", text: "Hei, kau di sana. Kau tidak gemetar sama sekali—apa kau sudah tahu apa yang terjadi?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Aku hanya tahu satu hal: berteriak di alun-alun tidak akan membuat tombol keluar kembali. Kita harus bersiap." },
    { type: "narasi", text: "Jika aku membocorkan statusku sebagai Beta Tester sekarang, kerumunan ini bisa menuntutku atau malah menuduhku kaki tangan pencipta game. Aku harus memilih langkah pertama dengan cermat." },
    {
      type: "choice",
      options: [
        {
          label: "Ajak Toma memeriksa papan persediaan kota dengan tenang",
          setFlag: { "CALM_START": true },
          trust: { charId: "toma", delta: 1 },
          next: "z1_intro_calm"
        },
        {
          label: "Segera menuju gerbang luar sebelum titik berburu penuh",
          stress: 4,
          setFlag: { "RUSH_START": true },
          next: "z1_intro_rush"
        }
      ]
    }
  ],

  "z1_intro_calm": [
    { type: "sfx", id: "ui_click" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Namaku Sora. Sebelum keluar tembok kota, kita cek dulu stok obat dan perlengkapan dasar." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Aku Toma. Masuk akal—kalau nyawa jadi taruhannya, maju tanpa bekal sama saja bunuh diri." },
    { type: "narasi", text: "Kami menyusuri kios logistik di sisi barat plaza yang masih sepi. Aku memastikan koin awal cukup untuk obat pemulih tanpa menarik perhatian sekitar." },
    { type: "recruit", charId: "toma" },
    { type: "reward", coins: 30, items: { potion: 1 } },
    { type: "quest", action: "START", questId: "mq_z1_first_step" },
    { type: "dialog", speaker: "Toma", portrait: "toma_serius", text: "Pedangku siap. Ayo kita lihat seperti apa monster di luar gerbang Lantai 1." },
    { type: "goto", screen: "TOWN" }
  ],

  "z1_intro_rush": [
    { type: "sfx", id: "step" },
    { type: "bg", id: "firstbell_gate" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Pemain yang cepat sadar akan segera menguasai padang luar. Kita harus mengamankan ruang gerak lebih dulu." },
    { type: "dialog", speaker: "Toma", portrait: "toma_serius", text: "Tunggu aku! Namaku Toma—kalau kau mau keluar gerbang sekarang, setidaknya kita saling jaga punggung!" },
    { type: "narasi", text: "Di depan gerbang utara, beberapa pemain nekat sudah berlari keluar tanpa memeriksa bilah senjata mereka. Aku menahan langkah Toma agar tidak ikut terseret arus ceroboh." },
    { type: "recruit", charId: "toma" },
    { type: "quest", action: "START", questId: "mq_z1_first_step" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Baik, Toma. Ikuti ritmeku dan jangan terpancing mengejar monster terlalu jauh." },
    { type: "goto", screen: "TOWN" }
  ],

  // =========================================================================
  // ADEGAN UTAMA 2: z1_first_floor (Padang Rumput Lantai 1 & Dasar Gerak)
  // =========================================================================
  "z1_first_floor": [
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_plains_road" },
    { type: "narasi", text: "Padang rumput hijau Lantai 1 membentang luas di luar tembok batu Firstbell. Kincir angin tua berputar pelan di kejauhan, persis seperti yang kuingat." },
    { type: "narasi", text: "Dalam ingatanku dari masa Beta Test, jalur selatan ini dipenuhi monster pemula berlevel rendah. Namun sekarang, setiap goresan cakar bisa berakibat fatal." },
    { type: "dialog", speaker: "Toma", portrait: "toma_serius", text: "Katana dua tangan ini terasa berat di ayunan akhir. Kalau meleset sedikit saja, tubuhku terbuka lebar." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Jangan ayunkan dengan tenaga bahu penuh. Kencangkan genggaman, maju setengah langkah, lalu berhenti tepat saat bilah melewati sasaran." },
    { type: "narasi", text: "Aku memperagakan kuda-kuda dasar Kendo dengan tangan kananku. Gerakan itu sudah mendarah daging di tubuh asliku jauh sebelum aku menyentuh helm VR." },
    { type: "dialog", speaker: "Toma", portrait: "toma_terkejut", text: "Gerakanmu rapi sekali, Sora. Kau memang praktisi pedang di dunia nyata?" },
    {
      type: "choice",
      options: [
        {
          label: "Jawab jujur soal latihan Kendo, lalu bimbing posturnya",
          trust: { charId: "toma", delta: 1 },
          next: "z1_first_floor_teach"
        },
        {
          label: "Tunjuk semak di depan: ada Serigala Padang yang mengintai",
          next: "z1_first_floor_spot"
        }
      ]
    }
  ],

  "z1_first_floor_teach": [
    { type: "dialog", speaker: "Sora", portrait: "sora_senyum", text: "Ya, aku berlatih Kendo cukup lama. Di sini sistem membantu postur kita, tapi keseimbangan tetap datang dari kakimu sendiri." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Begitu rupanya. Aku cuma ikut klub olahraga sekolah, jadi bimbinganmu sangat membantu!" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Semak setinggi pinggang di sisi jalan bergetar keras. Sepasang mata kuning menyala dari balik rerumputan." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Dia datang! Tahan napasmu, Toma—kita habisi satu per satu!" },
    {
      type: "battle",
      encounter: {
        isBoss: false,
        isRaid: false,
        isDungeon: false,
        canFlee: true,
        enemies: [
          { archetypeId: "arch_beast", level: 1, customName: "Serigala Padang Liar" }
        ]
      },
      nextWin: "z1_first_floor_after",
      nextLose: "z1_first_floor_after"
    }
  ],

  "z1_first_floor_spot": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Simpan obrolannya nanti. Lihat bayangan kelabu di balik semak kanan—dia mengincar titik butamu." },
    { type: "dialog", speaker: "Toma", portrait: "toma_serius", text: "Sial, cepat sekali! Aku siap di posisi!" },
    {
      type: "battle",
      encounter: {
        isBoss: false,
        isRaid: false,
        isDungeon: false,
        canFlee: true,
        enemies: [
          { archetypeId: "arch_beast", level: 1, customName: "Serigala Padang Liar" }
        ]
      },
      nextWin: "z1_first_floor_after",
      nextLose: "z1_first_floor_after"
    }
  ],

  "z1_first_floor_after": [
    { type: "bgm", track: "explore" },
    { type: "sfx", id: "ui_click" },
    { type: "narasi", text: "Serigala itu pecah menjadi serpihan cahaya biru setelah tebasan terakhir pedangku. Tidak ada darah, hanya angka pengalaman yang naik perlahan." },
    { type: "reward", coins: 45, exp: 40, items: { potion: 1 } },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Berhasil! Rasanya menegangkan sekali, tapi sekarang aku mulai paham ritme menangkis dan membalas." },
    { type: "sfx", id: "parry_guard" },
    { type: "narasi", text: "Belum sempat kami beristirahat, denting logam dan teriakan minta tolong menggema dari arah jalan setapak menuju perbatasan Lantai 2." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Ada pemain lain terkepung di pos perbatasan! Ayo cepat, Toma!" },
    {
      type: "goto",
      screen: "ROAMING",
      roamingConfig: {
        floor: 2,
        zone: 1,
        mapType: "FLOOR"
      }
    }
  ],

  // =========================================================================
  // ADEGAN UTAMA 3: z1_meet_companions (Perkenalan Nata, Shiori, & Kensei)
  // =========================================================================
  "z1_meet_companions": [
    { type: "bgm", track: "battle" },
    { type: "bg", id: "z1_forest_camp" },
    { type: "narasi", text: "Di reruntuhan pos batu antara Lantai 2 dan Lantai 3, tiga ekor babi hutan bertaring mengepung dua pemula yang jatuh terduduk." },
    { type: "sfx", id: "parry_perfect" },
    { type: "dialog", speaker: "Nata", portrait: "nata_serius", text: "Jangan mundur ke tebing! Berlindung di belakang perisaiku—aku akan menahan serudukannya!" },
    { type: "narasi", text: "Seorang gadis berpedang pendek dan perisai bundar kecil berdiri teguh di garis depan. Ia menahan benturan keras dengan seluruh bobot tubuhnya." },
    { type: "sfx", id: "crit" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Sisi kirinya terbuka setengah detik setelah menyeruduk. Jangan panik, tusuk celahnya!" },
    { type: "narasi", text: "Dari sudut kanan, seorang gadis ber-rapier melesat maju dengan langkah ringan, menusuk bahu monster itu lalu langsung mundur menjaga jarak aman." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Barisan tengah, rapatkan perisai! Aku akan mengunci monster ketiga agar tidak memutar ke belakang!" },
    { type: "narasi", text: "Seorang pemuda tegap dengan pedang panjang dan Kite Shield besar melangkah masuk, memblokir jalur monster terakhir dengan tenang dan terukur." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Toma, bantu sisi tengah! Aku akan memotong jalur monster yang mengincar mereka dari samping!" },
    {
      type: "choice",
      options: [
        {
          label: "Bergerak di sayap kanan mengimbangi tusukan rapier Shiori",
          trust: { charId: "shiori", delta: 1 },
          setFlag: { "FLANKED_WITH_SHIORI": true },
          next: "z1_meet_flank"
        },
        {
          label: "Perkuat dinding perisai bersama Nata dan Kensei",
          trust: { charId: "nata", delta: 1 },
          trust: { charId: "kensei", delta: 1 },
          setFlag: { "SHIELD_WALL_Z1": true },
          next: "z1_meet_shield"
        }
      ]
    }
  ],

  "z1_meet_flank": [
    { type: "sfx", id: "slash" },
    { type: "narasi", text: "Aku meluncur masuk dari sisi kanan tepat saat rapier Shiori memaksa babi hutan itu berputar. Tebasan tangan kananku menyapu titik butanya dengan bersih." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_terkejut", text: "Koordinasi yang pas... padahal kita baru bertemu sedetik lalu." },
    { type: "jump", sceneId: "z1_meet_camp" }
  ],

  "z1_meet_shield": [
    { type: "sfx", id: "parry_guard" },
    { type: "narasi", text: "Aku menangkis taring monster di celah antara Kite Shield Kensei dan perisai bundar Nata, memberi ruang bagi Toma untuk melancarkan tebasan balasan." },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Terima kasih! Perisaiku nyaris retak kalau kalian tidak datang tepat waktu!" },
    { type: "jump", sceneId: "z1_meet_camp" }
  ],

  "z1_meet_camp": [
    { type: "bgm", track: "explore" },
    { type: "narasi", text: "Setelah monster terakhir lenyap menjadi cahaya, kedua pemula yang diselamatkan segera diantar mundur menuju kota. Kami berlima berkumpul di pos batu yang kini tenang." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Terima kasih atas bantuannya. Namaku Kensei—aku sedang mengumpulkan pemain yang berani menembus jalur menuju Lantai 5." },
    { type: "dialog", speaker: "Nata", portrait: "nata_normal", text: "Aku Nata! Aku berkeliling di sekitar Lantai 1 sampai 3 supaya tidak ada pemain baru yang gugur sendirian karena belum paham cara bertahan." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Shiori. Aku hanya mencatat pola gerak monster dan tata ruang lantai ini... supaya kita tidak mati konyol." },
    { type: "narasi", text: "Shiori menatapku sejenak dengan sorot mata analitis. Ia tampak memperhatikan caraku berpijak dan menyarungkan pedang." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Sora, tadi kau mundur setengah langkah sebelum babi hutan itu sempat menundukkan kepalanya. Bagaimana kau bisa tahu?" },
    { type: "narasi", text: "Pertanyaan tajam. Shiori jelas bukan orang yang mudah dibohongi dengan alasan asal-asalan, tapi aku tetap tidak boleh mengungkap status Beta Tester-ku." },
    {
      type: "choice",
      options: [
        {
          label: "Jelaskan bahwa otot bahu monster turun sepersekian detik sebelum menerjang",
          trust: { charId: "shiori", delta: 1 },
          next: "z1_meet_resolve"
        },
        {
          label: "Alihkan pembicaraan ke rencana Kensei menuju Dungeon Lantai 5",
          setFlag: { "SHIORI_SUSPICIOUS": true },
          next: "z1_meet_resolve"
        },
        {
          label: "Tunjukkan sudut pijakan batu yang membatasi arah lari monster",
          reqStat: { stat: "ins", min: 6 },
          trust: { charId: "shiori", delta: 2 },
          setFlag: { "SHIORI_IMPRESSED": true },
          next: "z1_meet_resolve"
        }
      ]
    }
  ],

  "z1_meet_resolve": [
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Begitu... pengamatan yang tajam. Untuk sementara, alasan itu cukup masuk akal." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Jika menara ini tidak segera didaki, kepanikan di kota bawah hanya akan memakan korban. Aku berencana menembus Dungeon Lantai 5." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Hitung aku masuk! Daripada menunggu di kota tanpa kepastian, lebih baik kita buka jalannya." },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Aku juga ikut! Semakin cepat kita memahami pola lantai atas, semakin banyak orang yang bisa kita lindungi." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Aku tidak terikat kelompok mana pun, tapi untuk menembus Lantai 5, kita butuh kerja sama yang rapi. Ayo siapkan perlengkapan di kota dulu." },
    { type: "recruit", charId: "nata" },
    { type: "recruit", charId: "shiori" },
    { type: "recruit", charId: "kensei" },
    { type: "reward", coins: 80, exp: 65, items: { potion: 1, bandage: 1 } },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_first_step" },
    { type: "quest", action: "START", questId: "mq_z1_dungeon_l5" },
    { type: "goto", screen: "TOWN" }
  ],

  // =========================================================================
  // ADEGAN UTAMA 4: z1_dungeon_l5_intro (Menyusuri Dungeon Lantai 5)
  // =========================================================================
  "z1_dungeon_l5_intro": [
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_l5_entrance" },
    { type: "narasi", text: "Kabut tipis menyelimuti dasar lembah Lantai 5. Di hadapan kami berdiri gerbang batu berlumut dengan obor biru redup di kedua sisinya—pintu masuk Dungeon pertama." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Lorong di dalam terlalu sempit untuk lima petarung sekaligus. Aku akan menjaga persimpangan belakang agar jalur mundur kita tidak diputus monster." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Setuju. Aku akan maju bersama Toma, Nata, dan Shiori untuk membuka jalan menuju ruang Boss." },
    { type: "setParty", charIds: ["sora", "toma", "nata", "shiori"] },
    { type: "sfx", id: "step" },
    { type: "bg", id: "z1_l5_corridor" },
    { type: "narasi", text: "Udara di dalam lorong batu terasa lembap dan dingin. Dari memoriku di masa Beta Test, koridor ini dipenuhi serigala penyergap sebelum mencapai pintu ruang penjaga." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Hati-hati di persimpangan depan. Ada bekas cakaran baru di dinding batu setinggi bahu." },
    { type: "dialog", speaker: "Nata", portrait: "nata_serius", text: "Perisaiku siap di depan! Jangan sampai ada yang terpisah dari barisan!" },
    {
      type: "battle",
      encounter: {
        isBoss: false,
        isRaid: false,
        isDungeon: true,
        canFlee: false,
        enemies: [
          { archetypeId: "arch_beast", level: 3, customName: "Serigala Kabut Lembah" },
          { archetypeId: "arch_beast", level: 3, customName: "Serigala Pengintai" }
        ]
      },
      nextWin: "z1_dungeon_l5_puzzle",
      nextLose: "z1_dungeon_l5_retreat"
    }
  ],

  "z1_dungeon_l5_puzzle": [
    { type: "bgm", track: "tension" },
    { type: "narasi", text: "Di ujung koridor utama, sebuah pintu batu raksasa menghalangi jalan. Tiga tuas besi tertanam di depan pintu, masing-masing berukir lambang Bulan Sabit, Angin, dan Taring." },
    { type: "dialog", speaker: "Toma", portrait: "toma_terkejut", text: "Terkunci rapat! Kalau asal menarik tuas, jebakan panah di dinding itu pasti aktif." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Lihat ukiran sajak di ambang pintu: 'Saat malam turun, embusan lembah membangunkan taring sang penguasa.' Urutannya harus tepat." },
    { type: "narasi", text: "Sajak itu persis seperti yang kutemukan dulu di Beta Test. Malam adalah Bulan Sabit, embusan lembah adalah Angin, dan taring sang penguasa adalah Taring." },
    {
      type: "puzzle",
      prompt: "Tentukan urutan tarikan tuas untuk membuka segel pintu Boss Lantai 5:",
      hintStat: "ins",
      answers: [
        { label: "Bulan Sabit -> Angin -> Taring", correct: true, next: "z1_dungeon_l5_gate_open" },
        { label: "Taring -> Bulan Sabit -> Angin", correct: false, next: "z1_dungeon_l5_trap" },
        { label: "Angin -> Taring -> Bulan Sabit", correct: false, next: "z1_dungeon_l5_trap" }
      ]
    }
  ],

  "z1_dungeon_l5_trap": [
    { type: "sfx", id: "hit" },
    { type: "narasi", text: "Suara roda gigi berderit sumbang! Jarum-jarum tumpul melesat dari celah dinding, memaksa kami melompat mundur dengan napas terengah." },
    { type: "dialog", speaker: "Nata", portrait: "nata_terkejut", text: "Semuanya baik-baik saja?! Coba baca ulang petunjuk sajak di atas pintu!" },
    { type: "jump", sceneId: "z1_dungeon_l5_puzzle" }
  ],

  "z1_dungeon_l5_gate_open": [
    { type: "sfx", id: "ui_click" },
    { type: "narasi", text: "Ketiga tuas mengunci pada tempatnya dengan bunyi klik berat. Pintu batu raksasa bergeser terbuka, mengembuskan hawa dingin dari aula di baliknya." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Terbuka tanpa satu pun jebakan aktif! Pilihanmu tepat sasaran, Sora!" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Tanpa ragu sedetik pun... kau memang menyimpan banyak hal yang belum kau ceritakan, Sora." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Simpan kecurigaanmu sampai kita keluar hidup-hidup dari ruangan ini. Di balik pintu ini ada penjaga Lantai 5." },
    {
      type: "goto",
      screen: "ROAMING",
      roamingConfig: {
        floor: 5,
        zone: 1,
        mapType: "DUNGEON_L5"
      }
    }
  ],

  // =========================================================================
  // ADEGAN UTAMA 5: z1_dungeon_l5_boss (Extra Boss: Raja Serigala Lembah)
  // =========================================================================
  "z1_dungeon_l5_boss": [
    { type: "bgm", track: "boss" },
    { type: "bg", id: "z1_l5_boss_room" },
    { type: "narasi", text: "Begitu kami melangkah masuk ke aula melingkar bermandikan cahaya pucat, pintu batu di belakang tertutup rapat dengan dentuman memekakkan telinga." },
    { type: "narasi", text: "Di atas altar batu di tengah ruangan, sesosok serigala raksasa berbulu kelabu perak bangkit berdiri. Bilah HP merah panjang muncul di udara: Raja Serigala Lembah." },
    { type: "dialog", speaker: "Toma", portrait: "toma_terkejut", text: "Besar sekali! Itu bukan monster biasa—itu Boss Dungeon Lantai 5!" },
    { type: "dialog", speaker: "Nata", portrait: "nata_serius", text: "Aku akan menahan serbuan depannya! Kalian cari celah di sisi samping!" },
    { type: "narasi", text: "Aku menggenggam gagang pedang di tangan kananku erat-erat. Dari ingatan Beta Test, cakar kanannya selalu menyapu dua kali sebelum berhenti sepersekian detik di sisi kiri." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Dengarkan aku! Jangan pernah berdiri diam di depan rahangnya saat dia menarik napas untuk mengaum!" },
    {
      type: "choice",
      options: [
        {
          label: "Instruksikan Shiori dan Toma mematahkan kuda-kuda saat Boss mengaum",
          trust: { charId: "shiori", delta: 1 },
          trust: { charId: "toma", delta: 1 },
          setFlag: { "L5_BOSS_BREAK_PLAN": true },
          next: "z1_dungeon_l5_boss_fight"
        },
        {
          label: "Maju memancing sapuan cakar kanannya agar barisan tim aman",
          stress: 3,
          trust: { charId: "nata", delta: 1 },
          setFlag: { "L5_BOSS_BAIT_PLAN": true },
          next: "z1_dungeon_l5_boss_fight"
        }
      ]
    }
  ],

  "z1_dungeon_l5_boss_fight": [
    { type: "sfx", id: "slash" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Formasi siap—kita tumbangkan Raja Serigala Lembah sekarang!" },
    {
      type: "battle",
      encounter: {
        isBoss: true,
        isRaid: false,
        isDungeon: true,
        canFlee: false,
        enemies: [
          { bossId: "eboss_l5", level: 5, customName: "Raja Serigala Lembah" }
        ]
      },
      nextWin: "z1_dungeon_l5_victory",
      nextLose: "z1_dungeon_l5_retreat"
    }
  ],

  "z1_dungeon_l5_victory": [
    { type: "bgm", track: "town" },
    { type: "sfx", id: "crit" },
    { type: "narasi", text: "Pedang di tangan kananku menembus celah pertahanan terakhir sang raja binatang. Tubuh raksasa itu membeku sejenak sebelum pecah menjadi ribuan partikel cahaya." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Kita menang... kita benar-benar mengalahkan Boss Lantai 5!" },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Tidak ada yang gugur! Semua selamat! Ayo cepat obati luka gores sebelum keluar!" },
    { type: "narasi", text: "Pintu di kedua sisi aula terbuka. Kensei berlari masuk dari koridor belakang dengan perisai terangkat, lalu menghela napas lega melihat kami berdiri utuh." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Kerja bagus, semuanya. Kemenangan ini akan memberi harapan baru bagi ratusan pemain di Firstbell." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Cara kau membaca sapuan ganda cakar kanannya tadi... suatu hari kau harus jujur padaku, Sora. Tapi hari ini, terima kasih." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kita semua bertahan karena saling percaya di medan tempur. Itu saja yang terpenting sekarang." },
    { type: "narasi", text: "Di ujung aula, tangga spiral menuju Lantai 6 kini terbuka lebar. Dungeon pertama telah runtuh, namun satu pertanyaan dingin menetap di benakku." },
    { type: "narasi", text: "Jika lantai-lantai berikutnya mulai berubah dari ingatanku saat Beta Test... sejauh mana pengetahuanku bisa terus melindungi mereka?" },
    { type: "setFlag", key: "Z1_L5_CLEARED", val: true },
    { type: "reward", coins: 250, exp: 180, items: { potion: 2, high_potion: 1 } },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_dungeon_l5" },
    { type: "goto", screen: "TOWN" }
  ],

  "z1_dungeon_l5_retreat": [
    { type: "bgm", track: "tension" },
    { type: "narasi", text: "Tekanan cakar Raja Serigala Lembah terlalu berat untuk ditahan lebih lama. Kensei menerobos masuk dari pintu belakang dan melemparkan bom asap untuk menarik kami mundur." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Mundur dulu ke kota! Tidak ada gunanya memaksakan diri kalau nyawa jadi taruhannya!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Benar. Kita perkuat senjata, isi ulang obat, dan kembali menantangnya saat benar-benar siap." },
    { type: "goto", screen: "TOWN" }
  ]
};

// =========================================================================
// PEMICU SEMENTARA ARC 1 (P0 Bab 4.1 – 4.3, perbaikan K3)
// SEMENTARA: berlaku sampai Juru Kisah dan Arsitek membuat tabel pemicu resmi.
// Diturunkan dari tautan lama (isian onTriggerScene di goto yang sudah dihapus kontrak)
// dan dari urutan quest Zona 1. Format: { arc, sceneId, event, match, reqFlag?, once? }.
// once bawaannya true (SEEN_<sceneId>); bila beberapa entri cocok, entri pertama yang dipakai.
// =========================================================================
window.AeternaStory.triggers = window.AeternaStory.triggers || [];
window.AeternaStory.triggers.push(
  // Masuk Padang Lantai 1 untuk pertama kali (sesudah intro di Firstbell).
  { arc: "arc1", sceneId: "z1_first_floor", event: "ENTER_MAP", match: { floor: 1, mapType: "FLOOR" } },
  // Dulu: goto Lantai 2 di z1_first_floor_after membawa onTriggerScene "z1_meet_companions".
  { arc: "arc1", sceneId: "z1_meet_companions", event: "ENTER_MAP", match: { floor: 2, mapType: "FLOOR" }, reqFlag: "SEEN_z1_first_floor" },
  // Quest mq_z1_dungeon_l5 dimulai di z1_meet_resolve: adegan pembuka saat masuk Dungeon L5.
  { arc: "arc1", sceneId: "z1_dungeon_l5_intro", event: "ENTER_MAP", match: { floor: 5, mapType: "DUNGEON_L5" }, reqFlag: "SEEN_z1_meet_companions" },
  // Dulu: goto Dungeon L5 di z1_dungeon_l5_gate_open membawa onTriggerScene "z1_dungeon_l5_boss".
  // Dipicu saat bos di ruang bos diajak bertarung; tempur dimulai oleh perintah battle di adegan.
  { arc: "arc1", sceneId: "z1_dungeon_l5_boss", event: "OBJECT_USED", match: { objectId: "boss_encounter", floor: 5 }, reqFlag: "SEEN_z1_dungeon_l5_intro" },
  // Coba lagi sesudah kalah dari Raja Serigala Lembah: langsung ke adegan tempur (bos hilang dari peta setelah menang).
  { arc: "arc1", sceneId: "z1_dungeon_l5_boss_fight", event: "OBJECT_USED", match: { objectId: "boss_encounter", floor: 5 }, reqFlag: "SEEN_z1_dungeon_l5_boss", once: false }
);
