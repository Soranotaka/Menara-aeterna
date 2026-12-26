/**
 * Menara Aeterna PWA
 * Naskah Cerita: Zona 1, Arc 1 (Lantai 1 - Lantai 5), dengan pemicunya (TU-5).
 * Format perintah: yang dibaca js/cerita_engine.js.
 */

window.AeternaStory = window.AeternaStory || {};
window.AeternaStory.arc1 = {

  // ======================================================================
  // LANTAI 1
  // ======================================================================
  "z1_f1_intro": [
    { type: "quest", action: "START", questId: "mq_z1_intro_hunt", title: "Pemanasan di Padang" },
    { type: "bgm", track: "town" },
    { type: "bg", id: "firstbell_plaza" },
    { type: "narasi", text: "6 November 2026. Udara dingin pagi menyapu alun-alun batu putih Kota Firstbell." },
    { type: "dialog", speaker: "Pemain A", text: "Gila... anginnya benar-benar terasa di pipi! Padahal aku cuma rebahan di kamar!" },
    { type: "dialog", speaker: "Pemain B", text: "Coba pegang gagang pedangmu. Beratnya nyata banget! Sepuluh ribu orang berebut tiket cuma buat ini—dan sumpah, sepadan!" },
    { type: "dialog", speaker: "Pemain C", text: "Ayo ke gerbang luar! Katanya padang Lantai 1 dekat sekali dari menara lonceng!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_senyum", text: "(Tiga bulan sejak masa uji coba berakhir... akhirnya aku kembali menginjak batu alun-alun ini lagi.)" },
    { type: "narasi", text: "Aku membuka telapak tangan kanan, lalu mengepalkannya perlahan. Sensor saraf merespons tanpa jeda." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Rasanya lebih halus dari yang terakhir kuingat. Saatnya pemanasan di luar gerbang." },
    { type: "sfx", id: "ui_click" }
  ],
  "z1_f1_intro_toma": [
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_plains_road" },
    { type: "narasi", text: "Serigala Padang itu pecah menjadi serpihan cahaya. Aku menyeka lengan bajuku—bekas cakarannya masih menyisakan rasa ngilu samar, meski kulitku utuh tanpa goresan." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Rasa sakitnya dibatasi jadi sekadar sensasi sentuhan. Bagus, ritme gerakku belum tumpul." },
    { type: "dialog", speaker: "Toma", portrait: "toma_terkejut", text: "Hei! Tunggu sebentar—kau barusan menangkis terkaman serigala itu cuma dengan satu tangan?!" },
    { type: "narasi", text: "Seorang pemuda berlari mendekat sambil memegang katana dua tangan yang tampak agak kebesaran di bahunya." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Cuma geser sudut bilah sedikit. Kenapa?" },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Aku Toma! Dari tadi aku mengayun pedang ini, tapi rasanya malah seperti mengangkat pipa besi. Gerakanmu luwes sekali—kau sudah biasa main game VR, ya?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Bukan soal VR-nya. Punggungmu terlalu tegang, makanya ayunannya telat." },
    { type: "dialog", speaker: "Toma", portrait: "toma_normal", text: "Eh, kelihatan sejauh itu? Boleh minta tips sedikit? Aku tidak mau seharian cuma jatuh bangun di rumput." },
    { type: "choice", prompt: "(Toma menatap penuh harap, menunggu tanggapanmu.)", options: [
      { label: "Ayo kulihat langsung gerakmu.", trust: [{ charId: "toma", delta: 1 }], next: "z1_f1_intro_toma_a" },
      { label: "Kendurkan bahu, jangan terlalu kaku.", trust: [{ charId: "toma", delta: 1 }], next: "z1_f1_intro_toma_b" },
      { label: "Aku juga masih menyesuaikan diri.", next: "z1_f1_intro_toma_c" }
    ] }
  ],
  "z1_f1_intro_toma_a": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Teori di mulut tidak akan banyak membantu. Lebih cepat kalau aku lihat langsung caramu bertarung." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Serius?! Boleh banget! Kebetulan di balik semak itu ada dua serigala lagi!" },
    { type: "jump", sceneId: "z1_f1_intro_toma_join" }
  ],
  "z1_f1_intro_toma_b": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kendurkan bahu dan tarik kakimu sejajar pinggul. Kalau mau hasil cepat, aku harus lihat langsung cara mainmu." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Siap, guru! Tuh, ada dua ekor di sebelah sana—aku maju duluan, ya?" },
    { type: "jump", sceneId: "z1_f1_intro_toma_join" }
  ],
  "z1_f1_intro_toma_c": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Aku juga masih membiasakan diri dengan sensor tubuhnya. Tapi kalau kau mau, aku bisa lihat sebentar di mana letak kakunya." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Terima kasih banyak! Ada dua serigala di dekat batu itu, ikut aku sebentar!" },
    { type: "jump", sceneId: "z1_f1_intro_toma_join" }
  ],
  "z1_f1_intro_toma_join": [
    { type: "recruit", charId: "toma" },
    { type: "setParty", charIds: ["sora", "toma"] },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Jangan lari lurus ke taringnya. Kita ambil satu-satu." },
    { type: "battle", encounter: {
      isBoss: false, isRaid: false, isDungeon: false, canFlee: false, supportGauge: false, arenaId: "z1_plains",
      enemies: [
        { speciesId: "mon_z1_wolf", level: 1 },
        { speciesId: "mon_z1_wolf", level: 1 }
      ] },
      nextWin: "z1_f1_intro_bell", nextLose: "z1_f1_intro_bell_defeat" }
  ],
  "z1_f1_intro_bell_defeat": [
    { type: "dialog", speaker: "Toma", portrait: "toma_sedih", text: "Aduh, aku malah bikin kacau langkahmu ya... Maaf, untung kita sempat mundur sebelum HP habis." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Tidak masalah. Justru dari situ kelihatan celahmu." },
    { type: "jump", sceneId: "z1_f1_intro_bell" }
  ],
  "z1_f1_intro_bell": [
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_plains_road" },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Hah... hah... akhirnya kena juga! Gimana tadi? Sudah mendingan, kan?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Ayunanmu lumayan kuat, tapi kuda-kudamu terbuka tiap habis memukul. Begitu bilahmu lewat, pinggang kirimu kosong hampir sedetik." },
    { type: "dialog", speaker: "Toma", portrait: "toma_terkejut", text: "Wah, sedetail itu? Pantas serigalanya selalu balik menerkam ke kiri!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Tarik kaki belakangmu sebelum menebas, bukan sesudahnya. Jaga celahmu dulu, baru kejar damage." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Dicatat! Kau ini benar-benar jago menjelaskan—eh, sebentar. Kenapa orang-orang di pinggir jalan itu ribut?" },
    { type: "dialog", speaker: "Pemain A", text: "Hei, kalian bisa keluar tidak? Tombol log out di menu sistemku hilang!" },
    { type: "dialog", speaker: "Pemain B", text: "Jangan ngawur, coba gulir ke bawah... lho, kosong?! Punyaku juga tidak ada!" },
    { type: "sfx", id: "ui_click" },
    { type: "narasi", text: "Aku dan Toma serempak menggeser jari membuka panel sistem. Di dasar daftar pengaturan, ruang tempat tombol keluar seharusnya berada benar-benar kosong." },
    { type: "dialog", speaker: "Toma", portrait: "toma_terkejut", text: "Lho, kok beneran tidak ada?! Padahal jam lima sore nanti aku harus bantu ibu di toko..." },
    { type: "choice", prompt: "(Toma menatap panel menunya yang kosong dengan wajah mulai gelisah.)", options: [
      { label: "Pasti cuma bug hari pertama.", trust: [{ charId: "toma", delta: 1 }], next: "z1_f1_intro_bug_a" },
      { label: "Tunggu dulu, ini agak janggal.", next: "z1_f1_intro_bug_b" }
    ] }
  ],
  "z1_f1_intro_bug_a": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Tenang saja. Ini kemungkinan cuma bug hari peluncuran. Sistem full-dive serumit ini hampir pasti memunculkan celah di jam-jam awal." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Ah... masuk akal juga! Server sepuluh ribu orang pasti lagi sesak. Tinggal tunggu pengembang menambalnya, ya." },
    { type: "jump", sceneId: "z1_f1_intro_bug_end" }
  ],
  "z1_f1_intro_bug_b": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Untuk sistem serumit ini, bug di hari peluncuran memang wajar. Tapi tombol log out seharusnya berdiri di lapisan keamanan terpisah..." },
    { type: "dialog", speaker: "Toma", portrait: "toma_normal", text: "Yah, jangan bikin takut dulu dong. Paling sebentar lagi tim teknis juga langsung memperbaikinya." },
    { type: "jump", sceneId: "z1_f1_intro_bug_end" }
  ],
  "z1_f1_intro_bug_end": [
    { type: "dialog", speaker: "Toma", portrait: "toma_normal", text: "Kalau begitu, kita duduk santai dulu saja sambil menunggu. Begitu tombolnya balik, aku langsung log out biar tidak diomeli." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Ide bagus. Aku juga—" },
    { type: "sfx", id: "bell_toll" },
    { type: "bgm", track: "tension" },
    { type: "bg", id: "firstbell_plaza" },
    { type: "narasi", text: "Dentang logam raksasa menggetarkan udara. Dalam sekejap, padang rumput lenyap digantikan cahaya biru yang menarik tubuh kami paksa ke tengah Alun-Alun Firstbell." },
    { type: "dialog", speaker: "Toma", portrait: "toma_terkejut", text: "Whoa—kita diteleportasi paksa?! Seluruh pemain dikumpulkan di sini!" },
    { type: "dialog", speaker: "Pemain A", text: "Apa-apaan ini?! Aku punya rapat penting setengah jam lagi! Kembalikan tombol log out sekarang!" },
    { type: "dialog", speaker: "Pemain B", text: "Woi, admin! Anakku menunggu makan malam di rumah! Jangan bercanda sama jadwal orang!" },
    { type: "dialog", speaker: "Pemain C", text: "Event peluncuran macam apa yang mengunci pemain begini?! Buka menunya!" },
    { type: "sfx", id: "bell_toll" },
    { type: "narasi", text: "Lonceng menara berdentang untuk kedua kalinya. Cahaya putih menyapu seluruh alun-alun, meretakkan avatar di sekeliling kami seperti cermin." },
    { type: "dialog", speaker: "Toma", portrait: "toma_terkejut", text: "Tunggu—apa yang terjadi pada wajah mereka?!" },
    { type: "dialog", speaker: "Pemain A", text: "Eh?! Kau... kau bukan perempuan?! Rambut panjangmu ke mana?!" },
    { type: "dialog", speaker: "Pemain B", text: "Mukaku... avatar yang kubuat dua jam balik jadi wajah asliku?! Dari mana sistem tahu rupa asliku?!" },
    { type: "dialog", speaker: "Toma", portrait: "toma_normal", text: "Hei, wajahmu tidak berubah sama sekali, kan? Punyaku juga tidak—soalnya aku memang memindai wajah asliku saat buat karakter." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Aku juga pakai wajah asli. Tapi kalau seluruh pemain dipaksa kembali ke wujud dunia nyata... ini bukan bug." },
    { type: "sfx", id: "bell_toll" },
    { type: "bg", id: "firstbell_plaza_crimson" },
    { type: "narasi", text: "Dentang ketiga membelah langit yang berubah merah tembaga. Di atas menara lonceng, sosok raksasa berjubah gelap terbentuk—seluruh tubuh dan wajahnya tertutup rapat, hanya menyisakan garis mulut yang tenang." },
    { type: "dialog", speaker: "Dr. Renji Kurosawa", portrait: "kurosawa_normal", text: "Selamat datang di duniaku, para pemain Aeterna Online. Aku adalah Dr. Renji Kurosawa." },
    { type: "dialog", speaker: "Pemain A", text: "Cukup sambutannya! Keluarkan kami sekarang juga! Kami punya urusan di dunia nyata!" },
    { type: "dialog", speaker: "Pemain C", text: "Kenapa kau mengubah paksa avatar kami?! Cepat perbaiki tombol log out!" },
    { type: "dialog", speaker: "Dr. Renji Kurosawa", portrait: "kurosawa_senyum", text: "Tidak ada yang perlu diperbaiki. Kehidupan lama kalian sudah berakhir hari ini." },
    { type: "dialog", speaker: "Dr. Renji Kurosawa", portrait: "kurosawa_normal", text: "Hilangnya tombol log out bukanlah kesalahan sistem—memang dirancang seperti itu. Mulai detik ini, Menara Aeterna adalah kehidupan baru kalian." },
    { type: "dialog", speaker: "Dr. Renji Kurosawa", portrait: "kurosawa_normal", text: "Wujud asli kalian kukembalikan agar kalian bisa hidup di sini tanpa topeng. Terbiasalah dengannya." },
    { type: "dialog", speaker: "Pemain B", text: "Gila! Berhenti bercanda! Ini penipuan—kami akan lapor polisi begitu keluar!" },
    { type: "dialog", speaker: "Dr. Renji Kurosawa", portrait: "kurosawa_normal", text: "Dengarkan satu kebenaran mutlak lainnya. Di dunia ini, tidak ada respawn." },
    { type: "setFlag", key: "PERMADEATH_ANNOUNCED", val: true },
    { type: "dialog", speaker: "Dr. Renji Kurosawa", portrait: "kurosawa_normal", text: "Saat bar HP kalian menyentuh nol, mesin full-dive akan menembakkan sinyal berdaya tinggi dan membakar jaringan otak kalian. Mati di sini berarti mati di dunia nyata." },
    { type: "dialog", speaker: "Toma", portrait: "toma_terkejut", text: "Apa... membakar otak?!" },
    { type: "dialog", speaker: "Dr. Renji Kurosawa", portrait: "kurosawa_normal", text: "Hal yang sama terjadi jika seseorang di dunia luar mencoba melepas perangkat kalian secara paksa. Faktanya, beberapa pemain sudah tiada karena itu—dan saat ini nama kalian sedang menjadi berita utama di luar sana." },
    { type: "dialog", speaker: "Pemain A", text: "Tidak mungkin... kau bohong... itu cuma gertakan, kan?!" },
    { type: "dialog", speaker: "Dr. Renji Kurosawa", portrait: "kurosawa_normal", text: "Namun, bagaimanapun juga, ini tetap sebuah permainan. Dan setiap permainan punya syarat kemenangan." },
    { type: "dialog", speaker: "Dr. Renji Kurosawa", portrait: "kurosawa_senyum", text: "Tembuslah hingga Lantai 100 dan taklukkan puncak menara. Sebagai hadiahnya, semua yang masih bernapas saat itu akan kupulangkan. Selamat berjuang." },
    { type: "narasi", text: "Jubah raksasa itu terurai menjadi debu merah, menyisakan langit kosong di atas menara lonceng." },
    { type: "narasi", text: "Selama beberapa detik, sepuluh ribu orang membeku dalam sunyi." },
    { type: "dialog", speaker: "Pemain C", text: "Haha... keren juga aktingnya. Ini cuma event pembukaan biar heboh, kan? ...Kan?!" },
    { type: "dialog", speaker: "Pemain A", text: "Sialan kau, Renji! Dasar gila! Keluarkan aku dari sini, brengsek!" },
    { type: "dialog", speaker: "Pemain B", text: "Tolong... siapa saja, bangun! Aku tidak mau mati di sini!" },
    { type: "narasi", text: "Jeritan dan umpatan pecah dari segala penjuru alun-alun. Tanganku ikut dingin, tapi satu perhitungan melintas cepat di kepalaku: kota ini sebentar lagi kehabisan ruang berburu dan pasokan." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Toma, dengar aku. Jangan diam di sini. Cepat siapkan barangmu dan kita langsung keluar dari kota sebelum semua orang sadar." },
    { type: "dialog", speaker: "Toma", portrait: "toma_sedih", text: "...Maaf, Sora. Aku tidak bisa ikut sekarang." },
    { type: "dialog", speaker: "Sora", portrait: "sora_terkejut", text: "Apa? Kau dengar sendiri tadi—" },
    { type: "dialog", speaker: "Toma", portrait: "toma_serius", text: "Justru karena aku dengar! Kalau semua omongan Dr. Renji itu benar, lihat orang-orang di sekitar kita." },
    { type: "dialog", speaker: "Toma", portrait: "toma_serius", text: "Separuh dari mereka bahkan belum tahu cara mengayun pedang. Begitu nekat keluar, mereka bisa mati konyol cuma karena Serigala Padang biasa." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kau sendiri barusan hampir jatuh bangun menghadapi dua ekor. Kau mau menolong mereka dengan apa?" },
    { type: "dialog", speaker: "Toma", portrait: "toma_normal", text: "Dengan tips yang baru kau ajarkan tadi. Aku tetap di kota sebentar untuk menenangkan dan membantu mereka yang panik. Nanti... aku pasti menyusulmu." },
    { type: "choice", prompt: "(Toma berdiri tegak di tengah kerumunan yang kacau, tidak goyah sedikit pun.)", options: [
      { label: "Kau terlalu baik untuk tempat ini.", trust: [{ charId: "toma", delta: 2 }], next: "z1_f1_intro_end_a" },
      { label: "Terserah kau. Jangan sampai mati.", trust: [{ charId: "toma", delta: 1 }], next: "z1_f1_intro_end_b" },
      { label: "Baik. Aku tunggu di lantai atas.", trust: [{ charId: "toma", delta: 1 }], next: "z1_f1_intro_end_c" }
    ] }
  ],
  "z1_f1_intro_end_a": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kau terlalu baik untuk tempat seperti ini, Toma." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Seseorang harus memulainya, kan? Hati-hati di luar sana, Sora." },
    { type: "jump", sceneId: "z1_f1_intro_finish" }
  ],
  "z1_f1_intro_end_b": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Terserah kau. Tapi jangan sampai mati konyol sebelum sempat menyusul." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Janji! Aku bakal latihan habis-habisan di sini." },
    { type: "jump", sceneId: "z1_f1_intro_finish" }
  ],
  "z1_f1_intro_end_c": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Baik. Selesaikan urusanmu di sini—aku tunggu di lantai atas." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Pasti! Tunggu aku ya!" },
    { type: "jump", sceneId: "z1_f1_intro_finish" }
  ],
  "z1_f1_intro_finish": [
    { type: "narasi", text: "Aku tidak sanggup membantah lebih jauh. Hanya decikan kecil lolos dari bibirku sebelum aku berbalik, menerobos kerumunan yang masih menjerit, dan melangkah keluar dari zona aman." },
    { type: "quest", action: "START", questId: "mq_z1_first_step", title: "Langkah Pertama di Firstbell" },
    { type: "goto", screen: "ROAMING", roamingConfig: { floor: 1, zone: 1, mapType: "FLOOR", spawn: "from_town" } }
  ],
  "z1_f1_plains_adapt": [
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_plains_road" },
    { type: "sfx", id: "slash" },
    { type: "narasi", text: "Monster terakhir pecah menjadi serpihan cahaya biru. Aku menurunkan pedang sambil menarik napas pelan." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "(Pola serangan dan tata letak padang ini masih persis seperti masa Beta Test. Untung ritme langkah dari latihan dojo masih menempel di ototku.)" },
    { type: "narasi", text: "Bayangan lantai kayu dojo dan hentakan kaki saat berlatih kuda-kuda melintas sekejap di benakku—tenang, terukur, tanpa gerakan berlebih." },
    { type: "sfx", id: "hit" },
    { type: "narasi", text: "Namun lengan kiriku berdenyut hebat. Di layar kulitku sudah kembali mulus, tetapi rasa perih bekas cakaran tadi terasa begitu nyata." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Sial... lukanya sudah menutup, tapi ngilunya tidak hilang. Apa ini efek kepalaku sendiri yang tahu kalau mati di sini berarti tamat?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Tidak bisa gegabah lagi. Sekali salah langkah, bukan cuma layar abu-abu yang menunggu." },
    { type: "dialog", speaker: "Pemain Terjebak A", text: "TOLONG! SIAPA SAJA—MEREKA TERLALU BANYAK!" },
    { type: "dialog", speaker: "Pemain Terjebak B", text: "JANGAN MUNDUR KE BATU ITU, KITA TERPOJOK!" },
    { type: "narasi", text: "Teriakan pecah dari balik bukit rendah di kejauhan. Tanganku langsung menggenggam erat gagang pedang, sementara langkahku tertahan di tempat." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "(Kalau aku ikut campur, waktuku terbuang—dan nyawaku sendiri ikut jadi taruhan. Tapi...)" },
    { type: "dialog", speaker: "Toma", portrait: "toma_serius", text: "(Gema ingatan) Begitu nekat keluar, mereka bisa mati konyol cuma karena Serigala Padang biasa." },
    { type: "choice", prompt: "(Teriakan minta tolong kembali terdengar dari balik bukit di depanmu.)", options: [
      { label: "Toma benar... aku harus cek.", next: "z1_f1_adapt_a" },
      { label: "Tahan dulu, ini bisa bahaya.", next: "z1_f1_adapt_b" },
      { label: "Cuma sekali ini. Lalu aku lanjut.", next: "z1_f1_adapt_c" }
    ] }
  ],
  "z1_f1_adapt_a": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Sialan kau, Toma... ucapanmu malah nyangkut di kepala." },
    { type: "jump", sceneId: "z1_f1_adapt_end" }
  ],
  "z1_f1_adapt_b": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kalau terlalu nekat, aku ikut tamat. Tapi membiarkan mereka mati begitu saja juga bukan pilihan." },
    { type: "jump", sceneId: "z1_f1_adapt_end" }
  ],
  "z1_f1_adapt_c": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Cuma sekali ini. Begitu mereka aman, aku langsung terus ke utara." },
    { type: "jump", sceneId: "z1_f1_adapt_end" }
  ],
  "z1_f1_adapt_end": [
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Aku mempercepat langkah menuju sumber teriakan di sisi timur padang." },
    { type: "quest", action: "START", questId: "mq_z1_f1_rescue", title: "Teriakan di Timur Padang" }
  ],
  "z1_f1_plains_rescue": [
    { type: "bgm", track: "tension" },
    { type: "bg", id: "z1_plains_road" },
    { type: "dialog", speaker: "Pemain Terjebak A", text: "Mundur! Jangan ada yang pisah!" },
    { type: "dialog", speaker: "Pemain Terjebak B", text: "Aku tidak sengaja injak wilayah mereka—kenapa langsung keluar satu kawanan begini?!" },
    { type: "dialog", speaker: "Pemain Terjebak C", text: "HP-ku tinggal setengah! Kaki—kakiku gemetar!" },
    { type: "narasi", text: "Tiga pemain pemula berdiri rapat membelakangi tebing batu, dikepung kawanan Serigala Padang yang menggeram rendah. Satu ekor melesat duluan menerkam pemain yang terjatuh." },
    { type: "dialog", speaker: "Pemain Terjebak C", text: "TIDAK—!" },
    { type: "sfx", id: "parry_perfect" },
    { type: "narasi", text: "Aku meluncur masuk dari samping, memiringkan bilah pedang tepat di depan taring serigala itu dan mementalkannya kembali ke rumput." },
    { type: "dialog", speaker: "Pemain Terjebak A", text: "Ka—kau?! Terima kasih, barusan nyaris kena leher dia!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Jangan cuma berdiri bengong! Kalian tidak sengaja memicu satu kawanan—dengan senjata dan posisi kalian sekarang, kalian tidak akan selamat!" },
    { type: "dialog", speaker: "Pemain Terjebak B", text: "Tapi kau sendirian! Kami bisa bantu dari belakang—" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kalian cuma akan jadi sasaran empuk. Cepat lari kembali ke zona aman Firstbell sekarang juga kalau tidak mau mati konyol!" },
    { type: "dialog", speaker: "Pemain Terjebak A", text: "Ta—tapi—" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "LARI!" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Tak ada lagi yang membantah. Ketiganya saling menarik bahu dan langsung lari tunggang-langgang menyusuri jalan setapak kembali ke arah Firstbell." },
    { type: "narasi", text: "Tiga Serigala Padang berbalik serempak, menutup jalur di depanku dengan geraman buas." },
    { type: "choice", prompt: "(Tiga pasang mata kuning mengunci gerakmu dari tiga arah sekaligus.)", options: [
      { label: "Tarik napas. Fokus ke yang terdekat.", next: "z1_f1_rescue_fight" },
      { label: "Ayo sini. Biar cepat selesai.", next: "z1_f1_rescue_fight" }
    ] }
  ],
  "z1_f1_rescue_fight": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Jangan sampai terkepung dari belakang. Maju!" },
    { type: "battle", encounter: {
      isBoss: false, isRaid: false, isDungeon: false, canFlee: false, supportGauge: false, arenaId: "z1_plains",
      enemies: [
        { speciesId: "mon_z1_wolf", level: 2 },
        { speciesId: "mon_z1_wolf", level: 2 },
        { speciesId: "mon_z1_wolf", level: 2 }
      ] },
      nextWin: "z1_f1_plains_aftermath", nextLose: "z1_f1_plains_aftermath_barely" }
  ],
  "z1_f1_plains_aftermath_barely": [
    { type: "sfx", id: "hit" },
    { type: "narasi", text: "Hantaman terakhir memaksaku berguling mundur jauh dari kepungan sebelum kawanan itu mundur perlahan ke semak tinggi." },
    { type: "jump", sceneId: "z1_f1_plains_aftermath" }
  ],
  "z1_f1_plains_aftermath": [
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_plains_road" },
    { type: "dialog", speaker: "Sora", portrait: "sora_sedih", text: "Hah... hah... sial. Nyaris saja." },
    { type: "narasi", text: "Aku menumpukan tangan di lutut sambil mengatur napas. Di sudut pandangku, bar HP berpendar kuning tajam." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "(Sudah lama sejak aku harus terus menangkis lalu membalas tanpa celah seperti barusan. Hilang fokus setengah detik saja, aku benar-benar sudah tamat.)" },
    { type: "dialog", speaker: "Pengamat A", text: "(Suara pelan dari balik gundukan) Hei... kau lihat barusan? Dia menahan tiga ekor sendirian." },
    { type: "dialog", speaker: "Pengamat B", text: "Gila. Lihat cara dia memutar kaki tiap serigalanya mau melompat—seperti sudah tahu persis kapan serangannya datang." },
    { type: "dialog", speaker: "Pengamat A", text: "Padahal game ini baru dibuka beberapa jam lalu. Mana mungkin pemula bisa gerak serapi itu..." },
    { type: "dialog", speaker: "Pengamat B", text: "Jangan-jangan... dia salah satu Beta Tester?" },
    { type: "narasi", text: "Aku melirik sekilas ke arah gundukan rumput di kejauhan. Dua pemain yang berbeda dari kelompok tadi berdiri terpaku di sana, langsung membuang muka begitu tatapan kami bertemu." },
    { type: "setFlag", key: "BETA_SUSPICION_L1", val: true },
    { type: "choice", prompt: "(Bisikan soal Beta Tester baru saja sampai ke telingamu.)", options: [
      { label: "Abaikan saja. Aku harus bergerak.", next: "z1_f1_after_a" },
      { label: "Beri tatapan tajam, lalu pergi.", next: "z1_f1_after_b" }
    ] }
  ],
  "z1_f1_after_a": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "(Biarkan mereka menebak. Makin lama aku berdiri di sini, makin banyak mulut yang bicara.)" },
    { type: "jump", sceneId: "z1_f1_after_night" }
  ],
  "z1_f1_after_b": [
    { type: "dialog", speaker: "Pengamat A", text: "Eh—dia melihat ke sini! Ayo cepat pergi!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "(Bagus. Jangan ada yang ikut campur urusanku.)" },
    { type: "jump", sceneId: "z1_f1_after_night" }
  ],
  "z1_f1_after_night": [
    { type: "setTime", time: "DUSK" },
    { type: "bg", id: "z1_plains_dusk" },
    { type: "narasi", text: "Aku menengadah. Cahaya matahari mulai miring ke ujung cakrawala, memanjangkan bayangan rumput di sepanjang padang." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Tidak ada waktu berlama-lama di Lantai 1. Begitu malam turun, monster di padang terbuka jadi jauh lebih agresif." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Ditambah pandangan yang gelap, membaca arah tebasan dan jarak serang bakal jauh lebih berisiko. Aku harus temukan jalan naik dan mencapai desa singgah terdekat di Lantai 2 sebelum malam." },
    { type: "sfx", id: "ui_click" },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_f1_rescue", title: "Teriakan di Timur Padang" },
    { type: "quest", action: "START", questId: "mq_z1_reach_f2_village", title: "Desa Sebelum Malam" }
  ],

  // ======================================================================
  // LANTAI 2
  // ======================================================================
  "z1_f2_dusk_arrival": [
    { type: "setTime", time: "NIGHT" },
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_f2_night_road" },
    { type: "narasi", text: "Malam di Lantai 2 turun lebih cepat dan jauh lebih gelap daripada yang kubayangkan. Dunia ini meniru jarak pandang asli terlalu rapi—hanya sinar bulan dan pendar kemerahan obor desa di kejauhan yang jadi patokan." },
    { type: "narasi", text: "Di masa Beta, monster malam yang agresif dan bergerombol bukan masalah karena mati tinggal respawn. Sekarang, satu salah langkah artinya selesai." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Aku melangkah cepat tanpa berlari agar tidak memancing keributan. Gerbang desa sudah terlihat di depan, sampai suara benturan baja memecah sunyi dari sisi kanan jalur." },
    { type: "bgm", track: "tension" },
    { type: "sfx", id: "parry_perfect" },
    { type: "dialog", speaker: "Nata", portrait: "nata_serius", text: "Tahan! Jangan menoleh ke belakang—bawa mereka langsung masuk gerbang desa!" },
    { type: "narasi", text: "Aku mendekat ke balik semak. Seorang gadis berpedang pendek menahan cakaran Serigala Padang dengan perisai bundar kecil, sementara dua pemain lain menarik beberapa pemula yang gemetar mundur ke arah desa." },
    { type: "sfx", id: "telegraph" },
    { type: "dialog", speaker: "Nata", portrait: "nata_serius", text: "Kalian duluan saja! Aku menyusul begitu serigala ini mundur!" },
    { type: "narasi", text: "Dia terlalu fokus pada satu serigala di depannya. Di sisi gelap belakang punggungnya, dua Serigala Padang lain sudah merunduk, siap menerjang bersamaan." },
    { type: "choice", options: [
      { label: "Amati gerak mereka sejenak", next: "z1_f2_dusk_observe" },
      { label: "Alihkan perhatian dua serigala", trust: [{ charId: "nata", delta: 1 }], next: "z1_f2_dusk_distract" },
      { label: "Langsung menerjang dari samping", trust: [{ charId: "nata", delta: 1 }], next: "z1_f2_dusk_charge" },
      { label: "Peringatkan sergapan di belakangnya!", trust: [{ charId: "nata", delta: 2 }], next: "z1_f2_dusk_warn" }
    ] }
  ],
  "z1_f2_dusk_observe": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Satu di depan, dua di belakang. Kalau dia bergeser dua langkah ke kiri, punggungnya terbuka penuh." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Begitu dua serigala di belakang mulai melompat, aku melesat keluar dan memotong jalur mereka dengan tebasan datar." },
    { type: "dialog", speaker: "Nata", portrait: "nata_terkejut", text: "Eh—?! Kau datang di waktu yang pas sekali!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Urus yang di depanmu. Dua di belakang biar aku yang tahan." },
    { type: "jump", sceneId: "z1_f2_dusk_battle" }
  ],
  "z1_f2_dusk_distract": [
    { type: "sfx", id: "slash" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Hei, sebelah sini!" },
    { type: "narasi", text: "Aku melempar kerikil tajam lalu menghentakkan bilah ke batu di samping jalur. Dua serigala di belakang langsung memalingkan kepala ke arahku." },
    { type: "dialog", speaker: "Nata", portrait: "nata_terkejut", text: "Ada dua lagi di belakangku?! Terima kasih sudah menarik mereka!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Jangan lengah dulu. Mereka belum mundur." },
    { type: "jump", sceneId: "z1_f2_dusk_battle" }
  ],
  "z1_f2_dusk_charge": [
    { type: "sfx", id: "slash" },
    { type: "narasi", text: "Tanpa membuang waktu, aku langsung menerjang dari sisi gelap dan menebas serigala terdekat sebelum taringnya menyentuh bahu gadis itu." },
    { type: "dialog", speaker: "Nata", portrait: "nata_terkejut", text: "Wah—tunggu, ada dua ekor di belakangku?!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Rapatkan punggungmu ke arahku. Kalau kita terpencar, kita habis." },
    { type: "dialog", speaker: "Nata", portrait: "nata_serius", text: "Siap! Aku jaga sisi kiri!" },
    { type: "jump", sceneId: "z1_f2_dusk_battle" }
  ],
  "z1_f2_dusk_warn": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Awas belakangmu! Dua ekor siap menerjang!" },
    { type: "dialog", speaker: "Nata", portrait: "nata_terkejut", text: "Di belakang?!" },
    { type: "sfx", id: "parry_perfect" },
    { type: "narasi", text: "Dia cepat memutar badan dan mengangkat perisai kecilnya tepat sebelum cakaran pertama tiba, memberi aku celah untuk masuk memotong serigala kedua." },
    { type: "dialog", speaker: "Nata", portrait: "nata_serius", text: "Hampir saja! Terima kasih peringatannya—kita habisi mereka bareng!" },
    { type: "jump", sceneId: "z1_f2_dusk_battle" }
  ],
  "z1_f2_dusk_battle": [
    { type: "recruit", charId: "nata" },
    { type: "setParty", charIds: ["sora", "nata"] },
    { type: "battle", encounter: {
      isBoss: false, isRaid: false, isDungeon: false, canFlee: false, supportGauge: false, arenaId: "z1_forest",
      enemies: [
        { speciesId: "mon_z1_wolf", level: 2 },
        { speciesId: "mon_z1_wolf", level: 2 },
        { speciesId: "mon_z1_wolf", level: 2 }
      ] },
      nextWin: "z1_f2_dusk_after" }
  ],
  "z1_f2_dusk_after": [
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_f2_night_road" },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Hah... syukurlah. Akhirnya selesai juga." },
    { type: "dialog", speaker: "Nata", portrait: "nata_normal", text: "Maaf merepotkan, dan terima kasih banyak sudah ikut turun tangan. Namaku Nata." },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Dengan waktu tadi, Riku dan Mina seharusnya sudah berhasil membawa orang-orang yang panik tadi masuk ke desa dengan selamat." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Aku Sora. Mereka kelihatannya memang sudah hampir sampai gerbang waktu aku datang." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Ngomong-ngomong, cara kamu memakai perisai tadi cukup rapi. Tapi aku agak heran—kenapa memilih perisai bundar sekecil itu?" },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Haha, ketahuan ya? Simpel saja sih, perisai besar itu terlalu berat buatku." },
    { type: "dialog", speaker: "Nata", portrait: "nata_normal", text: "Kalau pakai yang besar, langkahku malah lambat saat harus mundur atau mengejar orang. Setidaknya perisai kecil ini cukup buat menahan dan menepis serangan." },
    { type: "dialog", speaker: "Nata", portrait: "nata_terkejut", text: "Justru aku yang dari tadi heran. Kamu cuma membawa satu pedang pendek tanpa perisai atau apa pun di tangan kiri?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Itu pilihanku sendiri. Aku lebih terbiasa bergerak seperti ini." },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Begitu, ya... berani juga. Gerakanmu tadi juga tenang sekali." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Sebaiknya kita tidak berdiri lama di jalur terbuka. Sebelum kawanan malam yang lain terpancing suara pertarungan tadi, ayo cepat masuk ke desa." },
    { type: "dialog", speaker: "Nata", portrait: "nata_serius", text: "Betul juga! Ayo, gerbangnya tinggal beberapa langkah lagi." }
  ],
  "z1_f2_village_night": [
    { type: "bgm", track: "village" },
    { type: "bg", id: "z1_f2_village_night" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Begitu melewati gerbang kayu desa, suasana langsung berubah hangat oleh cahaya obor dan sapaan ramah para NPC. Namun di balik kehangatan itu, rasa muram menyelimuti segelintir pemain yang duduk diam di pinggir jalan." },
    { type: "dialog", speaker: "Nata", portrait: "nata_sedih", text: "Sepi sekali, ya... Padahal obor dan suara warga desanya hangat, tapi pemain di sini bisa dihitung jari." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Sebagian besar pasti masih bertahan di Firstbell. Mereka belum berani melangkah keluar zona aman." },
    { type: "dialog", speaker: "Nata", portrait: "nata_sedih", text: "Lihat yang duduk di dekat sumur itu. Dari tadi cuma terdengar keluhan dan napas berat... rasanya jauh sekali dari suasana game yang seharusnya." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Untuk malam ini, kita tidak perlu terlalu memikirkannya. Badanku mulai terasa berat—ayo cari penginapan dulu." },
    { type: "dialog", speaker: "Nata", portrait: "nata_normal", text: "Iya, betul juga. Penginapannya ada di sebelah sana, ayo masuk." },
    { type: "bg", id: "z1_inn_interior" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Kami masuk ke penginapan kayu yang sederhana. Di meja dekat pintu, kami duduk sebentar melepas lelah sambil mendengarkan gumaman cemas beberapa pemain lain." },
    { type: "dialog", speaker: "Nata", portrait: "nata_sedih", text: "Tadi siang setelah pengumuman selesai, ternyata banyak juga yang nekat langsung keluar kota. Entah karena panik atau mengira ini masih bisa dianggap main-main." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Dan begitu kena hantam monster di padang, mereka baru sadar situasinya tidak main-main. Kamu sendiri bagaimana bisa sampai di jalur Lantai 2 secepat ini?" },
    { type: "dialog", speaker: "Nata", portrait: "nata_sedih", text: "Jujur saja... awalnya aku juga syok berat. Kakiku seperti kaku, sama sekali tidak mau beranjak dari alun-alun Firstbell." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Lalu apa yang membuatmu akhirnya bergerak keluar?" },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Riku dan Mina. Mereka berdua membantuku tenang dan menguatkan diriku sampai aku sanggup memegang pedang lagi." },
    { type: "dialog", speaker: "Nata", portrait: "nata_normal", text: "Kami bertiga memang teman lama di dunia nyata, dan sudah sering main game bareng sejak dulu." },
    { type: "dialog", speaker: "Nata", portrait: "nata_sedih", text: "Tadinya kami semangat sekali mau menjelajahi Aeterna dari lantai pertama sampai puncak. Tapi siapa sangka... kenyataannya malah jadi seperti ini." },
    { type: "choice", options: [
      { label: "Wajar kalau masih terasa berat", trust: [{ charId: "nata", delta: 2 }], next: "z1_f2_inn_sympathy" },
      { label: "Lebih baik kita istirahat dulu", trust: [{ charId: "nata", delta: 1 }], next: "z1_f2_inn_divert" },
      { label: "Jangan paksakan diri di luar sana", trust: [{ charId: "nata", delta: 1 }], next: "z1_f2_inn_advice" },
      { label: "Dunia ini tak menunggu kita siap", next: "z1_f2_inn_realist" }
    ] }
  ],
  "z1_f2_inn_sympathy": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Wajar kalau semua ini masih terasa berat. Tidak ada seorang pun yang masuk ke sini sambil membayangkan hal seperti ini." },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Terima kasih, Sora. Dengar orang lain bicara tenang begitu lumayan bikin lega." },
    { type: "dialog", speaker: "Nata", portrait: "nata_normal", text: "Kamu juga pasti capek habis bertarung tadi. Ayo istirahat dulu, besok kita pikirkan langkah selanjutnya." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Ya. Selamat malam, Nata." },
    { type: "jump", sceneId: "z1_f2_village_morning" }
  ],
  "z1_f2_inn_divert": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kalau terus dipikirkan malam ini, kepala cuma makin penuh. Lebih baik kita isi tenaga dan istirahat dulu." },
    { type: "dialog", speaker: "Nata", portrait: "nata_terkejut", text: "Eh... iya juga, ya. Maaf malah jadi curhat panjang lebar begini." },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Kamu benar, kalau kurang tidur besok malah bahaya di luar. Selamat istirahat, Sora." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kau juga." },
    { type: "jump", sceneId: "z1_f2_village_morning" }
  ],
  "z1_f2_inn_advice": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Selama kalian bertiga saling jaga, itu sudah jauh lebih aman daripada kebanyakan orang. Tapi jangan paksakan diri menolong semua orang kalau posisi kalian sendiri terdesak." },
    { type: "dialog", speaker: "Nata", portrait: "nata_serius", text: "...Kamu benar. Tadi aku juga hampir ceroboh karena cuma memikirkan satu sisi." },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Aku akan ingat saranmu. Sekarang ayo tidur dulu biar besok pikiran lebih jernih." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Bagus. Sampai besok pagi." },
    { type: "jump", sceneId: "z1_f2_village_morning" }
  ],
  "z1_f2_inn_realist": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Mau kita siap atau tidak, dunia ini tidak akan menunggu. Yang bisa kita lakukan sekarang cuma beradaptasi dan bertahan hidup." },
    { type: "dialog", speaker: "Nata", portrait: "nata_serius", text: "Kedengarannya keras... tapi aku tahu kamu cuma mengatakan kenyataannya." },
    { type: "dialog", speaker: "Nata", portrait: "nata_normal", text: "Kalau begitu, cara bertahan paling masuk akal malam ini adalah memulihkan tenaga. Aku naik ke kamar dulu ya, Sora." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Ya. Istirahatlah." },
    { type: "jump", sceneId: "z1_f2_village_morning" }
  ],
  "z1_f2_village_morning": [
    { type: "rest", days: 1 },
    { type: "bgm", track: "village" },
    { type: "bg", id: "z1_inn_interior" },
    { type: "sfx", id: "heal" },
    { type: "narasi", text: "Mataku terbuka perlahan diterpa cahaya pagi dari celah jendela kayu. Untuk pertama kalinya, aku terbangun di dalam dunia ini." },
    { type: "narasi", text: "Biasanya saat mataku terpejam lalu terbuka lagi, itu artinya sesi sudah selesai dan pemandangan berganti menjadi langit-langit kamarku sendiri. Tapi pagi ini, yang kulihat masih sama—langit-langit penginapan, diiringi sapaan rutin para NPC di lantai bawah." },
    { type: "narasi", text: "Hari ke-2. Mencapai Desa Singgah Lantai 2 sejauh ini progres yang lumayan, tapi aku tahu ini baru permulaan. Perjalananku menuju puncak masih sangat jauh." },
    { type: "sfx", id: "step" },
    { type: "bg", id: "z1_f2_village_day" },
    { type: "narasi", text: "Begitu aku mendorong pintu keluar penginapan, Nata sudah berdiri di depan dengan pedang pendek dan perisai bundarnya terpasang rapi." },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Pagi, Sora! Syukurlah kamu sudah bangun, aku sempat mengira kamu bakal tidur lebih lama." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Pagi, Nata. Kelihatannya kamu sudah siap berangkat—di mana kedua temanmu?" },
    { type: "dialog", speaker: "Nata", portrait: "nata_normal", text: "Riku dan Mina baru saja jalan duluan buat mengisi stok potion mereka. Mereka menitipkan salam dan mengucapkan terima kasih banyak karena kamu sudah membantuku semalam." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Sampaikan saja sama-sama. Jadi hari ini kalian tidak langsung lanjut ke lantai atas?" },
    { type: "dialog", speaker: "Nata", portrait: "nata_serius", text: "Belum dulu. Aku dan mereka mau turun ke arah lantai bawah lagi, menyusuri jalur sekitar untuk mengecek kalau ada pemain lain yang butuh bantuan." },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Kalau suatu saat kita berpapasan lagi di lantai mana pun, jangan ragu-ragu buat menyapa, ya! Siapa tahu kita bisa saling bantu lagi." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Tentu. Kalian juga berhati-hatilah di jalur bawah—jangan sampai lengah lagi seperti semalam." },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Siap, aku ingat! Sampai ketemu lagi, Sora!" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Nata melambai singkat lalu berlari kecil menyusul arah kedua temannya. Aku berdiri sejenak menatap jalanan desa yang mulai ramai—sebelum bergerak naik lagi, ada baiknya aku berkeliling desa sebentar." },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_reach_f2_village", title: "Desa Sebelum Malam" },
    { type: "quest", action: "START", questId: "mq_z1_f2_village_pulse", title: "Kabar di Desa" }
  ],
  "z1_f2_day2_players": [
    { type: "bgm", track: "village" },
    { type: "bg", id: "z1_f2_village_day" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Matahari pagi menerangi jalan batu Desa Singgah Lantai 2. Di dekat papan pengumuman, dua pemain asing sedang berdiri berbisik dengan wajah tegang." },
    { type: "dialog", speaker: "Pemain Bertombak", text: "Jadi dari sepuluh ribu orang di Firstbell, yang berani lewat gerbang Lantai 2 baru segini?" },
    { type: "dialog", speaker: "Pemain Berpedang", text: "Wajar saja. Semalam saja banyak yang kabur balik ke kota begitu sadar rasa sakit di sini terasa nyata." },
    { type: "dialog", speaker: "Pemain Bertombak", text: "Lalu kita ini apa? Orang nekat?" },
    { type: "dialog", speaker: "Pemain Berpedang", text: "Orang yang tidak mau mati konyol kehabisan koin. Kalau semua orang cuma berdiam di Firstbell, siapa yang mau menaklukkan Lantai 100?" },
    { type: "narasi", text: "Aku berhenti beberapa langkah di samping mereka, pura-pura memeriksa tali sarung pedang sambil menyimak." },
    { type: "dialog", speaker: "Pemain Bertombak", text: "Aku dan dua temanku keluar juga karena kepalang tanggung—katanya monster Lantai 1 makin rebutan kalau semua orang akhirnya mulai gerak." },
    { type: "dialog", speaker: "Pemain Bertombak", text: "Tapi yang bikin aku kesal itu kabar dari jalur padang kemarin sore. Kau sudah dengar?" },
    { type: "dialog", speaker: "Pemain Berpedang", text: "Soal pemain solo yang menghajar tiga serigala sendirian tanpa ragu?" },
    { type: "dialog", speaker: "Pemain Bertombak", text: "Iya! Orang yang melihatnya bilang gerak-geriknya terlalu hafal jarak serang monster, persis seperti orang yang sudah pernah main jauh sebelum hari peluncuran." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "(...Dua pengamat di padang Lantai 1 kemarin. Cepat sekali kabar itu sampai ke sini.)" },
    { type: "dialog", speaker: "Pemain Bertombak", text: "Pasti Beta Tester. Sementara pemain baru masih gemetar di alun-alun, mereka diam-diam menyapu lantai bawah dan menyimpan semua peta buat diri sendiri." },
    { type: "dialog", speaker: "Pemain Berpedang", text: "Pelankan suaramu. Belum tentu juga semua mantan Beta Tester begitu." },
    { type: "dialog", speaker: "Pemain Bertombak", text: "Hei, kau yang baru datang dari arah penginapan! Menurutmu wajar tidak, orang yang punya informasi duluan malah kabur naik sendirian?" },
    { type: "narasi", text: "Kedua pemain itu menoleh ke arahku, menunggu jawaban." },
    { type: "choice", options: [
      { label: "Diam saja, biar mereka bicara", next: "z1_f2_day2_silent" },
      { label: "Beta Tester juga cuma pemain biasa", next: "z1_f2_day2_defend" },
      { label: "Info lantai atas lebih penting", next: "z1_f2_day2_focus" },
      { label: "Percuma menyalahkan orang lain", next: "z1_f2_day2_blunt" }
    ] }
  ],
  "z1_f2_day2_silent": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "...Aku tidak tahu apa yang terjadi di Lantai 1 kemarin sore. Jadi aku tidak bisa komentar." },
    { type: "dialog", speaker: "Pemain Bertombak", text: "Cih, jawaban aman. Tapi kalau kau nanti lihat orang bergerak terlalu aneh di luar sana, jangan kaget." },
    { type: "dialog", speaker: "Pemain Berpedang", text: "Sudahlah, jangan cari ribut sama orang yang baru bangun." },
    { type: "jump", sceneId: "z1_f2_day2_players_end" }
  ],
  "z1_f2_day2_defend": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kalau memang ada mantan Beta Tester di luar sana, nyawa mereka juga sama-sama cuma satu. Wajar kalau semua orang sekarang cuma memikirkan cara bertahan hidup." },
    { type: "dialog", speaker: "Pemain Bertombak", text: "Tunggu... kenapa nada bicaramu seperti membela mereka?" },
    { type: "dialog", speaker: "Pemain Berpedang", text: "Masuk akal juga sih. Tapi tetap saja, orang-orang di bawah pasti bakal curiga kalau ada yang melesat terlalu cepat sendirian." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "...Begitu rupanya." },
    { type: "jump", sceneId: "z1_f2_day2_players_end" }
  ],
  "z1_f2_day2_focus": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Urusan siapa Beta Tester atau bukan tidak bikin pintu lantai atas terbuka. Lebih berguna bahas monster apa yang menghadang di depan." },
    { type: "dialog", speaker: "Pemain Berpedang", text: "Nah, itu baru masuk akal. Percuma ribut soal rumor kalau tangga ke Lantai 3 saja belum tersentuh." },
    { type: "dialog", speaker: "Pemain Bertombak", text: "Hmph... tetap saja bikin kesal." },
    { type: "jump", sceneId: "z1_f2_day2_players_end" }
  ],
  "z1_f2_day2_blunt": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Mau ada Beta Tester atau tidak, monster di luar tidak peduli. Menyalahkan orang lain tidak akan membuat pedangmu lebih tajam." },
    { type: "dialog", speaker: "Pemain Bertombak", text: "Santai saja, aku cuma bertanya! Dingin sekali orang ini..." },
    { type: "dialog", speaker: "Pemain Berpedang", text: "Dia ada benarnya juga, sih. Kita sendiri saja masih ragu lewat jalur bukit di utara." },
    { type: "jump", sceneId: "z1_f2_day2_players_end" }
  ],
  "z1_f2_day2_players_end": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Jalur bukit ke arah tangga Lantai 3? Ada masalah di sana?" },
    { type: "dialog", speaker: "Pemain Berpedang", text: "Regu temanku tadi pagi sempat mengintip ke sana. Isinya bukan serigala lagi, tapi monster manusia berjubah lusuh—serangannya suka ditahan-tahan dan mereka lempar asap." },
    { type: "dialog", speaker: "Pemain Bertombak", text: "Katanya Sesepuh Desa sedang mencari orang yang sanggup membersihkan jalur itu, tapi kami belum siap maju hari ini. Lebih aman berburu di pinggir desa dulu." },
    { type: "dialog", speaker: "Pemain Berpedang", text: "Kalau kau memang berniat naik ke Lantai 3, coba temui langsung Sesepuh Desa di pondoknya. Kami mau berkumpul dengan rekan lain dulu." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Terima kasih infonya." },
    { type: "narasi", text: "Kedua pemain itu berlalu menuju sumur desa. Jika jalur tangga Lantai 3 memang diblokir, sebaiknya aku menemui Sesepuh Desa sekarang juga." },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_f2_village_pulse", title: "Kabar di Desa" },
    { type: "quest", action: "START", questId: "mq_z1_f2_visit_elder", title: "Temui Sesepuh Desa" }
  ],
  "z1_f2_day2_elder": [
    { type: "bgm", track: "village" },
    { type: "bg", id: "z1_f2_village_day" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Permisi, Pak Tua. Kudengar jalur bukit utara menuju tangga Lantai 3 sedang ada masalah?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Ah, seorang petualang muda yang berani melangkah jauh. Benar sekali, Nak—sejak tadi malam, kawanan Penjarah Padang menduduki jalan setapak menuju tangga Lantai 3." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Penjarah Padang... Berarti akses menuju Lantai 3 benar-benar terblokir oleh mereka?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Ya, pelancong desa tak ada yang berani lewat. Mereka memang tidak sekuat raksasa, tapi sangat licik—sering melempar bom asap untuk membutakan pandangan dan menahan ayunan senjata untuk memancing lengah." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Cukup jelas. Kalau aku mengusir mereka dari jalur bukit, jalan ke tangga Lantai 3 kembali aman, kan?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Tentu saja! Jika kau bersedia membersihkan jalur itu, desa ini akan memberimu upah koin sebagai tanda terima kasih." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Baik, aku yang akan mengurusnya." },
    { type: "narasi", text: "Gerakan tipuan dan bom asap—persis seperti pola Penjarah Padang di masa Beta, meski sekarang tak ada ruang untuk salah tebak. Sebaiknya aku pastikan persediaan potion cukup sebelum naik ke jalur bukit sendirian." },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_f2_visit_elder", title: "Temui Sesepuh Desa" },
    { type: "quest", action: "START", questId: "mq_z1_f2_clear_pass", title: "Jalur Bukit Utara, lalu lapor ke Sesepuh" }
  ],
  "z1_f2_clear_pass": [
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_f2_hill_pass" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Jalur tanah mulai menanjak di antara tebing batu dan semak kering. Di kejauhan di puncak celah bukit, siluet tangga batu menuju Lantai 3 sudah terlihat." },
    { type: "narasi", text: "Tepat di tikungan bawah, seorang pemain bersandar ke dinding batu sambil mengatur napas dengan terengah-engah." },
    { type: "dialog", speaker: "Pemain Pengintai", text: "Hei, tunggu! Jangan terus naik ke celah atas sendirian!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kau bagian dari regu yang mengintip jalur ini tadi pagi?" },
    { type: "dialog", speaker: "Pemain Pengintai", text: "Iya. Dua temanku sudah mundur duluan ke arah desa—di atas sana ada tiga Penjarah Padang menjaga jalan sempit." },
    { type: "dialog", speaker: "Pemain Pengintai", text: "Kami hampir terjebak karena ayunan mereka suka berhenti mendadak, lalu satu orang di belakang langsung melempar bom asap. Pandangan gelap total dan bahuku kena sabet telak!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kau masih bisa berjalan balik ke desa?" },
    { type: "dialog", speaker: "Pemain Pengintai", text: "Masih, cuma lenganku rasanya masih nyut-nyutan kena hantam tadi. Serius, jangan nekat naik sendiri—tunggu regu lain kumpul dulu saja!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Tetap di bawah sini saja. Aku sudah terima tugas dari Sesepuh Desa untuk membuka jalur ini." },
    { type: "dialog", speaker: "Pemain Pengintai", text: "Apa?! Kau gila—sendirian melawan tiga sekaligus?!" },
    { type: "bgm", track: "tension" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Aku melangkah melewati tikungan batu dan naik ke celah sempit. Tiga sosok berjubah lusuh segera melompat turun dari atas tebing, menutup akses menuju tangga Lantai 3." },
    { type: "sfx", id: "telegraph" },
    { type: "narasi", text: "Dua di depan mengangkat pisau berkarat dengan kuda-kuda rendah, menahan gerak mereka seolah memancingku menangkis terlalu cepat. Satu lagi mundur setengah langkah sambil menggenggam bola kain kelabu di tangannya." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "(Jangan lihat ujung bilahnya—lihat gerak bahunya, persis seperti latihan di dojo dulu.)" },
    { type: "choice", options: [
      { label: "Tunggu ayunan tipuan mereka dulu", next: "z1_f2_pass_wait" },
      { label: "Potong pelempar bom asap duluan", next: "z1_f2_pass_smoke" },
      { label: "Pancing satu-satu ke jalur sempit", next: "z1_f2_pass_lure" },
      { label: "Maju langsung sebelum terkepung", next: "z1_f2_pass_rush" }
    ] }
  ],
  "z1_f2_pass_wait": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Menahan ayunan cuma berguna kalau lawanmu panik." },
    { type: "sfx", id: "glint" },
    { type: "narasi", text: "Aku menjejak kuat dan menunggu sampai bahu penjarah terdepan benar-benar turun sebelum mengangkat bilahku." },
    { type: "jump", sceneId: "z1_f2_pass_battle" }
  ],
  "z1_f2_pass_smoke": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kalau pandangan hilang di celah sesempit ini, aku yang rugi. Yang di belakang harus kudesak duluan!" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Aku menerobos celah sisi kanan sebelum pelempar asap sempat mengayunkan lengannya." },
    { type: "jump", sceneId: "z1_f2_pass_battle" }
  ],
  "z1_f2_pass_lure": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Jalur ini terlalu sempit untuk tiga orang menyerang bersamaan. Tinggal paksa mereka maju satu per satu." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Aku mundur dua langkah ke leher tikungan batu, memaksa barisan mereka memecah formasi." },
    { type: "jump", sceneId: "z1_f2_pass_battle" }
  ],
  "z1_f2_pass_rush": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Jangan beri mereka waktu mengatur posisi!" },
    { type: "sfx", id: "slash" },
    { type: "narasi", text: "Aku langsung menerjang ke tengah sebelum bom asap terlempar, memaksa kedua penjarah di depan buru-buru menarik bilah untuk menahan tebasanku." },
    { type: "jump", sceneId: "z1_f2_pass_battle" }
  ],
  "z1_f2_pass_battle": [
    { type: "battle", encounter: {
      isBoss: false, isRaid: false, isDungeon: false, canFlee: false, supportGauge: false, arenaId: "z1_plains",
      enemies: [
        { speciesId: "mon_z1_raider", level: 2 },
        { speciesId: "mon_z1_raider", level: 2 },
        { speciesId: "mon_z1_raider", level: 3 }
      ] },
      nextWin: "z1_f2_pass_after" }
  ],
  "z1_f2_pass_after": [
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_f2_hill_pass" },
    { type: "sfx", id: "slash" },
    { type: "narasi", text: "Penjarah terakhir terjungkal mundur dan pecah menjadi serpihan cahaya. Aku menurunkan pedang sambil mengembuskan napas panjang; bahu dan lenganku terasa pegal menahan rangkaian tipuan mereka tadi." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Dari balik tikungan bawah, pemain pengintai tadi melongok naik dengan mata terbelalak." },
    { type: "dialog", speaker: "Pemain Pengintai", text: "Tidak mungkin... kau baru saja membereskan tiga Penjarah Padang sendirian?!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Jalan ke tangga Lantai 3 sudah kosong. Kalau regumu mau naik nanti, jalurnya aman untuk sementara." },
    { type: "dialog", speaker: "Pemain Pengintai", text: "Tunggu dulu... tadi aku lihat kau sama sekali tidak terpancing tipuan ayunan mereka. Padahal di sini baru Hari ke-2—bagaimana kau bisa hafal pola serangan mereka secepat itu?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Cukup perhatikan bahu mereka sebelum bergerak." },
    { type: "dialog", speaker: "Pemain Pengintai", text: "...Jangan-jangan rumor dari Lantai 1 yang dibicarakan orang di desa tadi pagi—itu tentang kau?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Anggap saja aku cuma tidak mau mati konyol di lantai dua. Aku duluan." },
    { type: "narasi", text: "Aku menyarungkan pedang tanpa menunggu jawabannya. Tatapan curiga di belakang punggungku terasa makin jelas—tetapi semakin lama aku bertahan di lantai bawah, semakin banyak orang yang akan memperhatikan." },
    { type: "narasi", text: "Jalur menuju tangga Lantai 3 sudah bersih. Sebelum naik ke lantai berikutnya, aku harus kembali ke Desa Singgah Lantai 2 untuk melapor ke Sesepuh Desa dan mengambil upahku." },
    { type: "setFlag", key: "F2_PASS_CLEARED", val: true }
  ],
  "z1_f2_elder_report": [
    { type: "bgm", track: "village" },
    { type: "bg", id: "z1_f2_village_day" },
    { type: "sfx", id: "step" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Pak Tua, kawanan Penjarah Padang di jalur bukit utara sudah kubereskan. Jalan menuju tangga Lantai 3 kembali terbuka." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Sungguh luar biasa! Kau menghalau mereka seorang diri? Terima kasih banyak, Nak—akhirnya para pelancong tidak perlu lagi takut melintas di sana." },
    { type: "sfx", id: "coin" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Sesuai janji, ini upah koin dan sebotol ramuan dari desa kami. Semoga berguna untuk perjalananmu." },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_f2_clear_pass", title: "Jalur Bukit Utara, lalu lapor ke Sesepuh" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Terima kasih, ini sangat membantu." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Kau berniat langsung naik ke Lantai 3 setelah ini?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Ya. Semakin cepat aku bergerak naik, semakin baik." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Kalau begitu berhati-hatilah, Nak. Di balik tangga atas, jalur hutan Lantai 3 jauh lebih lebat dan monsternya tak segan mengepung petualang yang berjalan sendirian." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Akan kuingat peringatannya. Terima kasih, Pak Tua." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Saat berbalik dari pondok Sesepuh, beberapa pemain di tepi jalan sempat terdiam dan melirik ke arahku sebelum kembali berbisik pelan. Rumor dari Lantai 1 jelas belum berhenti." },
    { type: "narasi", text: "Tak ada gunanya berlama-lama di lantai bawah. Jalur bukit sudah aman—saatnya menuju tangga dan naik ke Lantai 3." },
    { type: "quest", action: "START", questId: "mq_z1_ascend_f3", title: "Naik ke Lantai 3" }
  ],

  // ======================================================================
  // LANTAI 3
  // ======================================================================
  "z1_f3_forest_entry": [
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_f3_forest_path" },
    { type: "sfx", id: "step" },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_ascend_f3", title: "Naik ke Lantai 3" },
    { type: "narasi", text: "Begitu melangkah keluar dari tangga Lantai 3, udara lembap dan bau lumut basah langsung menyambut. Pepohonan tinggi merapat di kiri-kanan, memotong jarak pandang hingga beberapa langkah saja." },
    { type: "sfx", id: "slash" },
    { type: "sfx", id: "hit" },
    { type: "bgm", track: "tension" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Suara pedang? Dari balik kelokan depan… ada yang sedang bertarung sendirian." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Aku mempercepat langkah menembus semak rendah. Di celah jalan berlumut, seorang pemain perempuan bersenjata rapier sedang mundur selangkah demi selangkah di hadapan dua Lendir Embun." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Cih… tusukan dangkal nyaris tidak menembus lapisan luarnya. Kalau jarakku tertutup di sini, aku habis." },
    { type: "sfx", id: "slash" },
    { type: "sfx", id: "hit" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_terkejut", text: "Ngh—! Cairan asamnya perih sekali…!" },
    { type: "sfx", id: "telegraph" },
    { type: "narasi", text: "Lendir kedua merunduk rendah di balik akar semak, tubuh kentalnya bergetar pelan menahan dorongan. Sebelum sempat berpikir, suaraku sudah lebih dulu keluar." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Jangan langsung menghindar! Tahan setengah detik, lalu lompat ke kiri!" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_terkejut", text: "Apa—?!" },
    { type: "sfx", id: "step" },
    { type: "sfx", id: "hit" },
    { type: "narasi", text: "Ia sempat tertegun, namun tetap menuruti teriakanku. Tubuh lendir itu melesat menerjang tepat ke titik tempat kakinya berpijak setengah detik lalu." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "…Tepat waktu. Siapa kau?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Urusan kenalan nanti! Rapier tidak efektif menembus lendir, biar aku yang potong jarak dari depan!" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Mengerti. Aku kunci gerakannya dari sisi kanan—jangan sampai kau kena semburannya!" },
    { type: "recruit", charId: "shiori" },
    { type: "setParty", charIds: ["sora", "shiori"] },
    { type: "battle", encounter: {
      isBoss: false, isRaid: false, isDungeon: false, canFlee: false, supportGauge: false, arenaId: "z1_forest",
      enemies: [
        { speciesId: "mon_z1_slime", level: 3 },
        { speciesId: "mon_z1_slime", level: 3 }
      ] },
      nextWin: "z1_f3_forest_entry_after" }
  ],
  "z1_f3_forest_entry_after": [
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_f3_forest_path" },
    { type: "sfx", id: "glint" },
    { type: "narasi", text: "Dua Lendir Embun itu akhirnya pecah menjadi serpihan cahaya. Perempuan itu mengembuskan napas pendek, lalu menyeka ujung rapiernya sebelum menyarungkannya kembali." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Lenganku masih terasa panas kena cipratan tadi, tapi bukan masalah besar. Terima kasih sudah ikut campur." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Sama-sama. Kau baik-baik saja? Aku Sora." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Shiori. Harus kuakui, tebasanmu bersih dan kau tahu persis kapan harus mundur dari semburan asamnya." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Asal tidak buru-buru maju waktu tubuhnya menggembung, celahnya cukup jelas." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Benarkah? Kalau begitu, ada satu hal yang menggangguku sejak tadi." },
    { type: "dialog", speaker: "Sora", portrait: "sora_terkejut", text: "Mengganggu?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Waktu kau berteriak \"tahan setengah detik, lalu lompat ke kiri\", monster kedua itu masih tertutup semak dari sudut pandangmu." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Bahkan aku yang berdiri tepat di depannya baru sadar itu lompatan tunda setelah hampir terlambat. Dari mana kau tahu jeda serangnya sepresisi itu?" },
    { type: "choice", options: [
      { label: "Tubuhnya menegang sebelum melompat.", trust: [{ charId: "shiori", delta: 2 }], next: "z1_f3_forest_entry_opt1" },
      { label: "Cuma naluri, tidak ada yang istimewa.", next: "z1_f3_forest_entry_opt2" },
      { label: "Kenapa kau masuk hutan ini sendirian?", trust: [{ charId: "shiori", delta: 1 }], next: "z1_f3_forest_entry_opt3" }
    ] }
  ],
  "z1_f3_forest_entry_opt1": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Bagian atas tubuhnya kelihatan bergetar dan memadat di balik daun. Kalau makhluk sebesar itu menahan beban sebelum melesat, pasti ada jeda sebentar." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "…Begitu. Kau sempat membaca perubahan bentuknya sambil berlari menembus semak?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kebiasaan memperhatikan gerak lawan saja. Di tempat seperti ini, lengah sedikit taruhannya nyawa." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Jawaban yang masuk akal. Pengamatan yang sangat tajam… untuk ukuran hari kedua kita terjebak di menara ini." },
    { type: "jump", sceneId: "z1_f3_forest_entry_end" }
  ],
  "z1_f3_forest_entry_opt2": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Cuma naluri. Aku lihat gerakannya agak aneh, jadi asal teriak saja sebelum terlambat." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "\"Asal teriak\" jarang meleset kurang dari setengah detik, Sora." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Anggap saja kita berdua sedang beruntung hari ini." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Aku tidak terlalu percaya pada keberuntungan. Tapi kalau kau belum mau bicara, aku tidak akan memaksa." },
    { type: "jump", sceneId: "z1_f3_forest_entry_end" }
  ],
  "z1_f3_forest_entry_opt3": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Sebelum menanyai aku, boleh aku balik bertanya? Kenapa pengguna rapier masuk ke hutan berlendir sendirian?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_terkejut", text: "…Kau mengalihkan topik dengan tenang sekali." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Aku sedang memetakan jalur dan mencatat jenis monster lantai tiga. Menunggu orang-orang di lantai bawah selesai panik hanya akan membuang waktu." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Masuk akal. Kurasa alasan kita naik ke sini tidak jauh berbeda." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Mungkin. Meski tetap saja, tidak banyak orang yang berani menapak lantai tiga sendirian di hari kedua." },
    { type: "jump", sceneId: "z1_f3_forest_entry_end" }
  ],
  "z1_f3_forest_entry_end": [
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Sudahlah. Kalau kau mencari tempat aman, ikuti saja jalan tanah berlumut ke arah timur." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Desa Singgah Lantai 3 ada di sana?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Ya, tidak jauh sebelum kanopi makin gelap menjelang sore. Di dalam hutan ini, jarak pandang cepat sekali turun begitu matahari miring." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kau tidak sekalian jalan bareng ke desa?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Tidak dulu. Aku masih harus memeriksa dua persimpangan dekat tangga untuk catatanku, dan aku lebih efisien bergerak dengan ritmeku sendiri." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Aku mengerti. Aku juga lebih terbiasa jalan sendiri." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Satu saran saja—siapkan penawar racun sebelum masuk lebih dalam. Sampai jumpa di desa, Sora." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Shiori melangkah cepat menghilang di balik batang pohon besar. Tatapan tajamnya tadi masih terasa menempel—aku harus lebih berhati-hati supaya kebiasaan lamaku tidak kelepasan lagi." },
    { type: "quest", action: "START", questId: "mq_z1_f3_reach_village", title: "Desa di Ceruk Hutan" }
  ],
  "z1_f3_village_arrive": [
    { type: "setTime", time: "DUSK" },
    { type: "bgm", track: "village" },
    { type: "bg", id: "z1_f3_village_dusk" },
    { type: "sfx", id: "step" },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_f3_reach_village", title: "Desa di Ceruk Hutan" },
    { type: "narasi", text: "Pagar kayu Desa Singgah Lantai 3 berdiri di ceruk hutan yang mulai berkabut tipis. Dibanding Lantai 2, halaman desa ini jauh lebih sepi—hanya segelintir pemain duduk mengelilingi perapian depan penginapan." },
    { type: "bgm", track: "tension" },
    { type: "dialog", speaker: "Pemain A", text: "Kau dengar kabar dari lantai dua? Ada pemain solo yang tadi pagi menghabisi tiga Penjarah Padang sendirian di bukit utara." },
    { type: "dialog", speaker: "Pemain B", text: "Serius? Orang yang sama dengan yang menolong pemula di padang lantai satu kemarin sore?" },
    { type: "dialog", speaker: "Pemain A", text: "Pengintai di kaki bukit bilang gerakannya terlalu bersih, tidak sekali pun tertipu ayunan tipuan mereka. Kalau bukan mantan Beta Tester, mustahil." },
    { type: "dialog", speaker: "Pemain B", text: "Kalau benar dia sudah hafal pola monster sampai lantai atas, kenapa tidak dibagi di Firstbell saja? Banyak orang masih ketakutan di bawah." },
    { type: "dialog", speaker: "Pemain A", text: "Mana mau orang begitu berbagi informasi. Sudahlah, ayo masuk penginapan sebelum gelap—kabut luar pagar makin tebal." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Kedua pemain itu bergegas masuk ke penginapan. Dari sisi lain bangku kayu, terdengar suara buku kecil ditutup pelan." },
    { type: "bgm", track: "village" },
    { type: "sfx", id: "ui_click" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Kau akhirnya sampai juga, Sora." },
    { type: "dialog", speaker: "Sora", portrait: "sora_terkejut", text: "Shiori? Sejak kapan kau duduk di situ?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Lima menit sebelum kau lewat gerbang. Cukup lama untuk mendengar kabar menarik dari lantai dua tadi." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Cepat sekali ya cerita menyebar, padahal yang naik sampai lantai tiga baru sedikit." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Bukan cuma cepat, tapi rinciannya terlalu kebetulan. Pemain solo, merobohkan tiga Penjarah Padang tanpa tertipu jeda ayunannya." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Mirip sekali dengan seseorang yang tadi siang menebak lompatan tunda Lendir Embun dari balik semak. Menurutmu bagaimana, Sora?" },
    { type: "choice", options: [
      { label: "Rumor selalu dibesar-besarkan orang.", trust: [{ charId: "shiori", delta: 1 }], next: "z1_f3_village_arrive_opt1" },
      { label: "Bukan urusanku siapa orang itu.", next: "z1_f3_village_arrive_opt2" },
      { label: "Kau ikut percaya gosip seperti itu?", trust: [{ charId: "shiori", delta: 1 }], next: "z1_f3_village_arrive_opt3" }
    ] }
  ],
  "z1_f3_village_arrive_opt1": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Orang yang lagi panik biasanya cepat membesar-besarkan cerita. Dari mulut ke mulut, hal biasa pun jadi terdengar hebat." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Benar. Biasanya begitu—kecuali jika dua saksi dari dua lantai berbeda menggambarkan pola gerak yang sama persis." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kau menyimpulkan terlalu jauh dari obrolan orang lewat." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Aku tidak menyimpulkan. Aku cuma mencatat kemungkinan." },
    { type: "jump", sceneId: "z1_f3_village_arrive_end" }
  ],
  "z1_f3_village_arrive_opt2": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Bukan urusanku siapa orang yang mereka bicarakan. Aku naik ke sini untuk mencari jalan keluar, bukan mengurusi rumor." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Jawaban yang dingin sekali. Kau bahkan tidak repot-repot menyangkalnya." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Menyangkal gosip orang asing cuma membuang tenaga." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "…Adil juga. Kalau begitu, aku simpan dulu pertanyaanku." },
    { type: "jump", sceneId: "z1_f3_village_arrive_end" }
  ],
  "z1_f3_village_arrive_opt3": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Aku kira orang sepertimu hanya percaya hal yang dilihat langsung, bukan gosip pinggir jalan." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_terkejut", text: "…Kau tepat sasaran juga." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Aku memang tidak percaya gosip mentah-mentah. Masalahnya, setengah dari cerita itu cocok dengan apa yang kulihat sendiri tadi siang." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kalau begitu lihat saja nanti, mana yang fakta dan mana yang cuma kebetulan." },
    { type: "jump", sceneId: "z1_f3_village_arrive_end" }
  ],
  "z1_f3_village_arrive_end": [
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Tenang saja, aku tidak berniat menyebarkan dugaan yang belum pasti. Sekarang ada urusan yang lebih mendesak." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Soal jalur naik ke lantai empat?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Tepat. Jalur utara hutan ini sedang buntu oleh kelompok monster, dan Sesepuh Desa mencari petarung untuk memeriksanya." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kau belum menemui dia?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Aku baru selesai merapikan catatan rute timur. Kalau kau memang mau naik lebih cepat, temui saja Sesepuh Desa dulu di dekat balai." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Baik, aku ke sana sekarang." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Aku akan mampir ke penginapan setelah urusanku beres. Kita mungkin ketemu lagi di sana malam ini." },
    { type: "quest", action: "START", questId: "mq_z1_f3_visit_elder", title: "Temui Sesepuh Desa" }
  ],
  "z1_f3_elder_task": [
    { type: "bgm", track: "village" },
    { type: "bg", id: "z1_f3_village_dusk" },
    { type: "sfx", id: "step" },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_f3_visit_elder", title: "Temui Sesepuh Desa" },
    { type: "narasi", text: "Lentera kayu di depan balai desa mulai dinyalakan satu per satu. Di balik pagar desa, kabut hutan perlahan merapat seiring langit berubah gelap." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Permisi, Sesepuh. Saya dengar jalur utara menuju tangga Lantai 4 sedang terhambat monster?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Ah, seorang petarung baru. Benar sekali, Nak—sejak kemarin jalur utara benar-benar buntu." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Monster apa saja yang menahan jalan di sana?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Gerombolan Penjarah Padang bersarang di celah akar pohon besar, persis di sebelah kubangan Lendir Embun." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Sudah dua kali petualang mencoba menerobos, tapi keduanya terpaksa mundur dalam keadaan kelelahan dan perih terkena semburan asam." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Celah akar yang sempit, ditambah asap dan cairan asam… wajar saja sulit ditembus kalau tidak hati-hati." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Persis. Barusan seorang nona berpedang tipis juga kemari menanyakan jalur yang sama sambil menggambar peta kecil." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Bahkan dia yang kelihatan tenang itu bilang, menerobos celah sempit sendirian terlalu berisiko." },
    { type: "choice", options: [
      { label: "Bagaimana pola serangan mereka?", next: "z1_f3_elder_task_opt1" },
      { label: "Saya terbiasa bergerak sendiri.", next: "z1_f3_elder_task_opt2" },
      { label: "Nona tadi juga mengincar jalur ini?", next: "z1_f3_elder_task_opt3" }
    ] }
  ],
  "z1_f3_elder_task_opt1": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Apa ada keterangan lebih rinci soal posisi mereka di celah akar itu?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Katanya Penjarah bersembunyi di balik kabut rendah, lalu memancing petualang mundur ke arah Lendir Embun." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Jadi kuncinya jangan terpancing mundur sembarangan. Terima kasih infonya, Sesepuh." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Kau mendengarkan dengan tenang. Itu pertanda baik untuk orang yang mau masuk hutan utara." },
    { type: "jump", sceneId: "z1_f3_elder_task_end" }
  ],
  "z1_f3_elder_task_opt2": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Saya terbiasa bergerak sendiri. Di jalur sempit, terlalu banyak orang kadang malah saling menghalangi ruang gerak." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Hmph, percaya diri boleh saja, Nak. Tapi kalau kakimu terpeleset lumpur asam di sana, tidak ada yang menarikmu keluar." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Saya akan memperhitungkannya sebelum melangkah." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Semoga saja kau sehati-hati ucapanmu." },
    { type: "jump", sceneId: "z1_f3_elder_task_end" }
  ],
  "z1_f3_elder_task_opt3": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Nona berpedang tipis tadi juga berniat membuka jalur utara?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Dia bilang mau menuntaskan catatan rutenya besok pagi, sekaligus memastikan tangga ke Lantai 4 aman dilalui." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Besok pagi, ya… sepertinya tujuan kami memang searah." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Kalau kau mau bekerja sama dengannya besok, jauh lebih baik daripada nekat sendirian." },
    { type: "jump", sceneId: "z1_f3_elder_task_end" }
  ],
  "z1_f3_elder_task_end": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kalau saya bantu membersihkan penghalang di jalur utara itu, desa menyediakan upahnya?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Tentu. Jika jalur tangga kembali terbuka, aku siapkan imbalan koin dan perbekalan dari kas desa." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Baik, saya ambil tugasnya. Saya cek jalurnya sebelum terlalu larut—" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Tunggu dulu! Jangan berani-berani masuk hutan saat hari sudah mulai gelap begini!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_terkejut", text: "Kenapa? Jaraknya tidak terlalu jauh dari pagar desa, kan?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Begitu malam turun, kabut hutan Lantai 3 menelan semua patokan jalan dan monster jauh lebih agresif. Yang nekat keluar malam jarang pulang dengan utuh." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "…Mengerti. Tidak ada gunanya mengambil risiko konyol di dalam gelap." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Bagus. Pergilah ke penginapan desa dan istirahat sampai fajar. Pulihkan tenagamu penuh dulu, baru berangkat saat matahari naik." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Baik, Sesepuh. Terima kasih sarannya." },
    { type: "sfx", id: "ui_click" },
    { type: "quest", action: "START", questId: "mq_z1_f3_rest_inn", title: "Bermalam di Penginapan" }
  ],
  "z1_f3_inn_talk": [
    { type: "setTime", time: "NIGHT" },
    { type: "bgm", track: "village" },
    { type: "bg", id: "z1_inn_interior" },
    { type: "sfx", id: "step" },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_f3_rest_inn", title: "Bermalam di Penginapan" },
    { type: "narasi", text: "Ruang makan penginapan Lantai 3 jauh lebih lengang dibanding Lantai 2. Hanya ada bunyi kayu terbakar di perapian dan suara pena yang menggores kertas dari meja paling sudut." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kursi di seberangmu kosong?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Silakan. Aku sudah menduga kau akan berakhir di sini juga malam ini." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Sesepuh melarang keras masuk hutan setelah gelap. Katanya kabut malam di lantai ini memutus semua patokan jalan." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Dia tidak melebih-lebihkan. Dua pemain yang memaksa pulang selepas senja kemarin hampir tersesat di kubangan Lendir Embun." },
    { type: "sfx", id: "ui_click" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Itu peta jalur Lantai 3 yang sedang kau gambar?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Baru sisi selatan dan timur. Bagian utara masih kosong karena jalurnya buntu di celah akar." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kau bekerja cepat sekali. Padahal sebagian besar pemain masih tertahan di Firstbell atau baru sampai Lantai 2." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Bukan karena aku ingin jadi pahlawan, Sora. Tombol keluar tidak ada, dan menara ini punya seratus lantai." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Satu-satunya cara supaya tidak mati konyol adalah punya catatan yang akurat—jalur aman, posisi monster, sampai jeda serangnya." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "…Pendekatan yang rapi." },
    { type: "bgm", track: "tension" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Ngomong-ngomong, soal obrolan dua pemain di luar tadi sore. Aku tidak akan menanyakan siapa dirimu lagi malam ini." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Lalu apa yang mau kau tanyakan?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Anggap saja ini pertanyaan biasa. Andaikan benar ada seseorang yang tahu pola menara ini lebih dulu dari orang lain…" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Menurutmu, apakah dia wajib turun dan menggendong semua pemain di bawah, atau cukup menjaga jalan naik tetap terbuka?" },
    { type: "choice", options: [
      { label: "Membuka jalan ke atas itu yang utama.", trust: [{ charId: "shiori", delta: 2 }], next: "z1_f3_inn_talk_opt1" },
      { label: "Semua orang harus belajar bertahan.", trust: [{ charId: "shiori", delta: 1 }], next: "z1_f3_inn_talk_opt2" },
      { label: "Aku tak bisa memikul semua orang.", trust: [{ charId: "shiori", delta: 2 }], next: "z1_f3_inn_talk_opt3" }
    ] }
  ],
  "z1_f3_inn_talk_opt1": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kalau semua orang berhenti di lantai bawah untuk saling menjaga, tidak akan ada yang pernah sampai ke puncak." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Menjaga jalur naik tetap terbuka dan mencari jalan pulang itu hal paling berguna yang bisa dilakukan di baris depan." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Jawaban yang sangat praktis. Tidak banyak orang mau mengakuinya terus terang tanpa terdengar egois." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Di sini, kata-kata manis tidak mengubah fakta." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "…Setuju." },
    { type: "jump", sceneId: "z1_f3_inn_talk_deal" }
  ],
  "z1_f3_inn_talk_opt2": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Menggendong semua orang cuma membuat mereka bergantung dan makin mudah tumbang begitu sendirian." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Mau tidak mau, tiap orang di menara ini harus belajar bertahan dengan kakinya sendiri." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Keras juga prinsipmu. Tapi kalau melihat situasi dua hari ini, tidak sepenuhnya salah." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Aku cuma bicara dari apa yang kulihat di padang kemarin." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Ya. Yang panik di bawah memang tidak bisa diselamatkan terus-menerus oleh satu orang." },
    { type: "jump", sceneId: "z1_f3_inn_talk_deal" }
  ],
  "z1_f3_inn_talk_opt3": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Aku bahkan belum tentu sanggup menjaga diriku sendiri sampai lantai seratus. Mustahil aku memikul ribuan orang sekaligus." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Paling jauh, aku cuma bisa menolong yang kebetulan ada di depan mata, lalu terus naik." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_terkejut", text: "…Kau menjawabnya pakai sudut pandang dirimu sendiri, bukan \"seseorang\"." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Pertanyaanmu dari awal memang ditujukan ke aku, kan?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Jujur dan tahu batas diri sendiri. Itu jauh lebih meyakinkan daripada orang yang mengumbar janji besar." },
    { type: "jump", sceneId: "z1_f3_inn_talk_deal" }
  ],
  "z1_f3_inn_talk_deal": [
    { type: "bgm", track: "village" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Baiklah. Aku rasa aku cukup paham caramu berpikir—kau bukan tipe gegabah, dan bukan pula orang yang cari untung dari celaka orang lain." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Jadi, penutup dari interogasi kecilmu ini apa?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Tawaran kerja sama untuk besok pagi. Sesepuh pasti sudah bilang jalur utara diblokir Penjarah Padang dan Lendir Embun di celah akar." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Ya. Rapier memang susah menembus tubuh kental Lendir Embun di ruang sempit." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Sebaliknya, kalau kau maju sendirian menebas lendir, Penjarah di balik kabut bisa menyergapmu dari sisi samping." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kau butuh aku di depan untuk memecah lendir, sementara kau mengunci gerak Penjarah dari samping?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Tepat. Kerja sama murni teknis sampai jalur menuju tangga Lantai 4 bersih. Sesudah itu, kita kembali ke ritme masing-masing." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Tidak ada ikatan aneh-aneh?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_senyum", text: "Tidak ada. Aku juga tidak suka dibebani orang lain. Sepakat?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Sepakat. Besok pagi di jalur utara." },
    { type: "narasi", text: "Shiori menutup buku catatannya dengan rapi lalu beranjak ke kamar atas. Aku menyusul tak lama kemudian—malam kedua di Aeterna terasa jauh lebih sunyi dan dingin daripada kemarin." },
    { type: "rest", days: 1 },
    { type: "sfx", id: "heal" },
    { type: "narasi", text: "Hari ke-3, 8 November 2026. Cahaya pagi menembus celah jendela kayu. Tubuhku terasa pulih sepenuhnya, meski sisa kaku di bahu masih mengingatkan bahwa setiap serangan di sini nyata." },
    { type: "sfx", id: "step" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Pagi, Sora. Kau sudah siap?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kau sudah bangun dari tadi?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Sudah setengah jam lalu. Aku berangkat duluan ke persimpangan celah akar utara untuk memantau batas kabut paginya." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Pastikan perbekalan dan penawar racunmu cukup sebelum keluar pagar desa. Jangan buat aku menunggu terlalu lama." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Mengerti. Aku menyusul sebentar lagi." },
    { type: "sfx", id: "step" },
    { type: "quest", action: "START", questId: "mq_z1_f3_clear_north", title: "Celah Akar Utara, lalu lapor ke Sesepuh" }
  ],
  "z1_f3_north_clear": [
    { type: "bgm", track: "tension" },
    { type: "bg", id: "z1_f3_root_choke" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Kabut pagi menggantung tipis di antara akar pohon raksasa yang menyempitkan jalur utara. Di balik batu berlumut dekat persimpangan, Shiori sudah berjongkok memantau ke depan." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Tepat waktu. Menunduk sedikit, mereka peka terhadap gerakan di celah ini." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Bagaimana susunan mereka di depan?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Persis seperti catatan Sesepuh. Satu Lendir Embun menutup dasar celah yang licin, sementara dua Penjarah Padang bersiap di akar tinggi sisi kiri dan kanan." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Begitu ada yang terpaksa mundur menghindari asap Penjarah, kakinya langsung masuk jarak semburan lendir." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Tepat. Aku tidak bisa menembus lendir itu dengan cepat, jadi tugasmu memecah jalur tengah dan menarik perhatiannya." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Lalu kau langsung naik ke sisi akar memotong dua Penjarah sebelum mereka sempat melempar bom asap?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Aku hanya bisa mengunci satu dulu di detik pertama—yang satunya pasti mencoba menyergap punggungmu. Kau sanggup menahannya?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Asal gerakannya tidak tertutup asap, aku bisa baca ayunannya. Kita mulai sekarang?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Mulai. Jangan sampai salah langkah di akar basah itu!" },
    { type: "sfx", id: "step" },
    { type: "sfx", id: "telegraph" },
    { type: "setParty", charIds: ["sora", "shiori"] },
    { type: "battle", encounter: {
      isBoss: false, isRaid: false, isDungeon: false, canFlee: false, supportGauge: false, arenaId: "z1_forest",
      enemies: [
        { speciesId: "mon_z1_raider", level: 3 },
        { speciesId: "mon_z1_raider", level: 3 },
        { speciesId: "mon_z1_slime", level: 3 }
      ] },
      nextWin: "z1_f3_north_clear_after" }
  ],
  "z1_f3_north_clear_after": [
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_f3_root_choke" },
    { type: "sfx", id: "parry_perfect" },
    { type: "sfx", id: "slash" },
    { type: "sfx", id: "glint" },
    { type: "narasi", text: "Tebasan terakhirku memecah Penjarah kedua yang melompat dari sisi akar, tepat saat tusukan rapier Shiori menuntaskan lawannya di seberang. Kabut tipis perlahan mereda bersama serpihan cahaya monster yang lenyap." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "…Selesai. Kau tidak terkena cipratan asamnya?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Cuma bahu sedikit pegal waktu menahan terjangan terakhir tadi. Kau sendiri aman?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Aman. Harus kuakui, rencana tadi berjalan jauh lebih mulus daripada perkiraanku." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Penguncianmu di sisi kiri tadi cepat sekali. Penjarah itu bahkan tidak sempat membuka kantung asapnya." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Dan penangkisanmu terhadap ayunan tipuan Penjarah kedua tadi… itu bukan gerakan orang yang baru memegang pedang dua hari, Sora." },
    { type: "dialog", speaker: "Sora", portrait: "sora_terkejut", text: "…Kau sempat melihat itu sambil bertarung?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Cara kakimu bergeser setengah langkah sebelum memutus bahu lawan—terlalu terlatih, terlalu rapi. Itu jelas bukan kebetulan." },
    { type: "choice", options: [
      { label: "Aku memang berlatih pedang sebelumnya.", trust: [{ charId: "shiori", delta: 2 }], next: "z1_f3_north_clear_opt1" },
      { label: "Yang penting jalurnya sudah terbuka.", next: "z1_f3_north_clear_opt2" },
      { label: "Gerakan rapier-mu juga tidak amatir.", trust: [{ charId: "shiori", delta: 2 }], next: "z1_f3_north_clear_opt3" }
    ] }
  ],
  "z1_f3_north_clear_opt1": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Aku memang sudah cukup lama berlatih pedang di dunia nyata. Jadi soal membaca gerak bahu dan jarak langkah, tubuhku masih ingat." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_terkejut", text: "…Ah. Pantesan kuda-kudamu tidak terlihat seperti gerakan sistem bawaan game biasa." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Itu menjelaskan sebagian besar hal yang membuatku penasaran. Walau aku masih merasa masih ada satu-dua hal lain yang belum kau ceritakan." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Setiap orang punya hal yang disimpan sendiri, kan?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_senyum", text: "Fair. Aku tidak akan mengorek lebih jauh untuk sekarang." },
    { type: "jump", sceneId: "z1_f3_north_clear_end" }
  ],
  "z1_f3_north_clear_opt2": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Soal bagaimana caraku bertarung tidak terlalu penting. Jalur utara sudah bersih dan kita berdua tidak terluka parah." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Kau benar-benar keras kepala kalau sudah menyangkut dirimu sendiri, ya." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Aku cuma tidak melihat gunanya membahas detail masa lalu di tengah hutan." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "…Baiklah. Setidaknya aku tahu kau bisa diandalkan saat bertarung sungguhan." },
    { type: "jump", sceneId: "z1_f3_north_clear_end" }
  ],
  "z1_f3_north_clear_opt3": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Aku rasa kau juga bukan pemula biasa. Jarak tusuk dan cara kau memotong sudut gerak musuh tadi terlalu presisi." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_terkejut", text: "Kau memperhatikan sejauh itu di tengah kepungan?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Aku cuma terbiasa membaca pola dan menjaga jarak aman. Kalau aku mengandalkan tenaga kasar, aku pasti kalah cepat." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kalau begitu kita sama-sama cuma memakai apa yang kita kuasai." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_senyum", text: "…Touché. Jawaban yang cukup cerdas untuk menutup pembicaraan." },
    { type: "jump", sceneId: "z1_f3_north_clear_end" }
  ],
  "z1_f3_north_clear_end": [
    { type: "sfx", id: "ui_click" },
    { type: "setFlag", key: "F3_PATH_CLEARED", val: true },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Jalur menuju tangga Lantai 4 sudah terbuka bersih. Aku akan tinggal di sini sebentar untuk menuntaskan catatan peta sisi utara." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kau tidak langsung naik ke Lantai 4 hari ini?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Belum. Masih ada dua cabang hutan dekat sini yang belum kucatat, dan aku tidak mau naik dengan data setengah matang." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Mengerti. Kalau begitu, aku kembali ke desa dulu untuk melapor ke Sesepuh, lalu bersiap naik." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Tunggu sebentar, Sora." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Ya?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Seperti yang kubilang semalam, aku tetap lebih nyaman bergerak sendiri. Tapi kalau nanti di lantai atas ada jalur buntu atau dungeon yang butuh rekan yang bisa membaca situasi…" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_senyum", text: "Kau boleh memanggilku. Setidaknya denganmu, aku tidak perlu khawatir mati karena rekan yang panik." },
    { type: "dialog", speaker: "Sora", portrait: "sora_senyum", text: "…Terima kasih, Shiori. Aku pasti akan menghubungimu kalau memang butuh." },
    { type: "sfx", id: "glint" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Jangan lupa ambil upahmu dari Sesepuh Desa sebelum naik. Hati-hati di Lantai 4, Sora." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Shiori melangkah menyisir sisi timur celah akar sambil membuka buku catatannya lagi. Aku menarik napas, lalu berbalik menuju Desa Singgah Lantai 3 untuk melapor ke Sesepuh." }
  ],
  "z1_f3_ascend_f4": [
    { type: "bgm", track: "village" },
    { type: "bg", id: "z1_f3_village_day" },
    { type: "sfx", id: "step" },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_f3_clear_north", title: "Celah Akar Utara, lalu lapor ke Sesepuh" },
    { type: "narasi", text: "Sinar matahari pagi menembus celah dedaunan di atas desa. Kabut malam sudah menipis, membuat halaman balai jauh lebih terang dibanding kemarin sore." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Ah, kau sudah kembali! Melihatmu berdiri tanpa kehabisan napas begitu, jalur utara sudah bersih?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Sudah, Sesepuh. Penjarah Padang dan Lendir Embun di celah akar sudah kami singkirkan—tangga menuju Lantai 4 sekarang bisa dilalui lagi." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Syukurlah! \"Kami\"… artinya kau benar-benar bekerja sama dengan nona berpedang tipis itu tadi pagi?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Ya, bersama Shiori. Dia masih tinggal sebentar di sisi utara untuk merapikan catatan petanya." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Keputusan yang bijak, Nak. Ini upah dan perbekalan dari kas desa seperti yang kujanjikan." },
    { type: "sfx", id: "coin" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Terima kasih, Sesepuh. Saya akan langsung bersiap naik ke Lantai 4 setelah ini." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Tunggu sebentar sebelum kau berangkat. Kalau kau naik ke Lantai 4 hari ini, ada dua hal yang perlu kau tahu." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Apa itu?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Pertama, dua hari lalu—sebelum jalur utara buntu—segelintir petarung tangguh sempat melintas naik menuju Lantai 4." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Di depan mereka ada seorang pria tenang berpedang panjang dan perisai besar. Dia terlihat mengatur barisan beberapa pemain sukarelawan supaya tidak bergerak terpencar." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Jadi di atas sana sudah ada kelompok pemain yang mulai bergerak teratur…" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Bukan perkumpulan resmi, katanya hanya barisan sementara agar tidak ada yang tumbang sendirian. Kedua, medan Lantai 4 sangat berbeda dari hutan ini." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Di atas kanopi sana jalurnya dipenuhi tebing dan reruntuhan batu tua. Monster di sekitar reruntuhan itu bertubuh jauh lebih keras daripada serigala atau penjarah." },
    { type: "choice", options: [
      { label: "Siapa pria berpedang dan perisai itu?", next: "z1_f3_ascend_f4_opt1" },
      { label: "Monster apa yang ada di Lantai 4?", next: "z1_f3_ascend_f4_opt2" },
      { label: "Saya tetap lebih cocok jalan sendiri.", next: "z1_f3_ascend_f4_opt3" }
    ] }
  ],
  "z1_f3_ascend_f4_opt1": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Sesepuh sempat tahu siapa nama pria berpedang panjang dan perisai besar itu?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Aku tidak sempat mendengar namanya. Tapi caranya menenangkan pemain yang gugup dan membagi giliran jaga terlihat sangat terbiasa memimpin." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Orang seperti itu pasti akan cepat jadi tumpuan kalau jalur di atas makin berat." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Betul sekali. Kalau kau bertemu rombongannya di Lantai 4 nanti, tidak ada salahnya bertukar kabar." },
    { type: "jump", sceneId: "z1_f3_ascend_f4_end" }
  ],
  "z1_f3_ascend_f4_opt2": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Monster bertubuh keras di reruntuhan itu—seperti apa bentuknya?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Pemain yang sempat turun menyebutnya semacam penjaga batu tua yang bergerak di antara pilar reruntuhan. Tebasan biasa sering memantul kalau tidak mengincar celahnya." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Batu keras, ya… berarti aku harus sabar menunggu bukaan dan tidak asal mengayunkan pedang." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Persis. Jangan sampai senjatamu tumpul atau tanganmu kebas sebelum pertarungan selesai." },
    { type: "jump", sceneId: "z1_f3_ascend_f4_end" }
  ],
  "z1_f3_ascend_f4_opt3": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Bagus kalau ada yang mau mengatur barisan di atas. Tapi saya tetap lebih nyaman bergerak sendiri." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Aku menghormati pilihanmu, Nak. Kau sudah membuktikan sendiri kemampuanmu di jalur utara tadi." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Hanya saja, semakin tinggi kau naik, ada penghalang yang tidak cukup ditembus dengan kecepatan satu orang saja. Ingat-ingat itu." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "…Akan saya ingat, Sesepuh." },
    { type: "jump", sceneId: "z1_f3_ascend_f4_end" }
  ],
  "z1_f3_ascend_f4_end": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kalau begitu saya pamit dulu. Terima kasih untuk upah dan informasinya." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Hati-hati di perjalanan, Nak. Pastikan bekalmu penuh sebelum melangkah naik ke tangga utara." },
    { type: "sfx", id: "ui_click" },
    { type: "quest", action: "START", questId: "mq_z1_ascend_f4", title: "Naik ke Lantai 4" },
    { type: "narasi", text: "Aku melangkah menjauh dari balai desa. Di atas hutan ini, medan baru dan para petarung garis depan pertama sudah menunggu—ruang untuk lengah semakin sempit." }
  ],

  // ======================================================================
  // LANTAI 4
  // ======================================================================
  "z1_f4_cliff_entry": [
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_f4_cliff_ruins" },
    { type: "sfx", id: "step" },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_ascend_f4", title: "Naik ke Lantai 4" },
    { type: "narasi", text: "Angin dingin lembah langsung menghantam wajahku begitu keluar dari tangga Lantai 3. Hutan lebat berganti jalur tebing sempit dan pilar batu runtuh." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Sepi sekali. Jalannya juga jauh lebih terbuka dari Lantai 3." },
    { type: "sfx", id: "hit" },
    { type: "bgm", track: "tension" },
    { type: "narasi", text: "Dentuman berat logam membentur batu bergema dari balik lengkungan reruntuhan di depan." },
    { type: "dialog", speaker: "Sukarelawan A", text: "Hah—hah… lenganku mati rasa! Tebasanku cuma mental di tameng batunya!" },
    { type: "dialog", speaker: "Sukarelawan B", text: "Kensei, bahuku sudah kaku! Kami tidak kuat menahan hantaman berikutnya!" },
    { type: "narasi", text: "Dua pemain mundur terhuyung sambil memegangi lengan masing-masing. Di depan mereka, satu pria tegap berpedang panjang dan perisai besar melangkah maju, berdiri tepat di jalur monster batu berlapis zirah." },
    { type: "sfx", id: "parry_perfect" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Mundur ke tikungan tebing, tarik napas dulu. Aku tahan di sini sampai kalian lewat." },
    { type: "dialog", speaker: "Sukarelawan A", text: "Tapi kau sendiri—" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Cepat. Kalau kalian jatuh di celah sempit ini, aku malah tidak punya ruang gerak." },
    { type: "narasi", text: "Penjaga Batu Lonceng mengangkat perisai batunya tinggi-tinggi. Dua sukarelawan itu buru-buru menyingkir ke arah timur tebing." },
    { type: "sfx", id: "step" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Butuh celah untuk memutar balik, atau kita habisi sekalian di sini?" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_terkejut", text: "…Pendatang baru dari tangga bawah?" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Kalau aku mundur sekarang, benda ini bakal mengejar sampai tikungan. Kita jatuhkan saja di sini." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Boleh. Kulit batunya keras, jadi tebasan tipis tidak akan banyak tembus." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Tepat. Harus dipatahkan kuda-kudanya dulu, baru pukul di celah sambungannya." },
    { type: "sfx", id: "telegraph" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Dia ancang-ancang lagi. Bagaimana maumu ambil posisi?" },
    { type: "choice", options: [
      { label: "Tahan depan, aku incar sampingnya", trust: [{ charId: "kensei", delta: 1 }], next: "z1_f4_cliff_entry_flank" },
      { label: "Aku ikuti aba-aba perisaimu saja", trust: [{ charId: "kensei", delta: 1 }], next: "z1_f4_cliff_entry_sync" },
      { label: "Biar aku pancing hantamannya dulu", next: "z1_f4_cliff_entry_bait" }
    ] }
  ],
  "z1_f4_cliff_entry_flank": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kau kunci mukanya dengan perisai. Begitu ayunannya meleset, aku masuk dari samping." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Pembagian yang rapi. Aku pegang garis depan—jangan sampai terjepit ke dinding tebing." },
    { type: "jump", sceneId: "z1_f4_cliff_entry_fight" }
  ],
  "z1_f4_cliff_entry_sync": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kau sudah duluan baca geraknya. Aku ikut ritme perisaimu saja." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Bagus. Dengarkan suara perisaiku—setiap dia tertahan, langsung hajar sendinya." },
    { type: "jump", sceneId: "z1_f4_cliff_entry_fight" }
  ],
  "z1_f4_cliff_entry_bait": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Perisaimu sudah menerima banyak benturan. Biar aku pancing ayunan pertamanya." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Berani, tapi jangan paksakan tangkis frontal tanpa perisai besar. Aku tetap tutup kirimu." },
    { type: "jump", sceneId: "z1_f4_cliff_entry_fight" }
  ],
  "z1_f4_cliff_entry_fight": [
    { type: "recruit", charId: "kensei" },
    { type: "setParty", charIds: ["sora", "kensei"] },
    { type: "bgm", track: "battle" },
    { type: "sfx", id: "slash" },
    { type: "battle", encounter: {
      isBoss: false, isRaid: false, isDungeon: false, canFlee: false, supportGauge: false, arenaId: "z1_plains",
      enemies: [
        { speciesId: "mon_z1_sentinel", level: 4 }
      ] },
      nextWin: "z1_f4_cliff_entry_after" }
  ],
  "z1_f4_cliff_entry_after": [
    { type: "bgm", track: "explore" },
    { type: "sfx", id: "hit" },
    { type: "narasi", text: "Pecahan batu berhamburan sebelum sosok Penjaga Batu Lonceng pudar menjadi serpihan cahaya. Aku mengembuskan napas panjang sambil melemaskan pergelangan tangan yang ikut bergetar." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Hah… selesai juga. Kerja bagus, gerak kakimu tenang sekali untuk orang yang baru naik ke sini." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Perisaimu yang menahan bagian paling beratnya. Aku Sora." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Kensei. Terima kasih sudah turun tangan, Sora." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Dua orang tadi rekan satu kelompokmu?" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Hanya sukarelawan yang kebetulan naik bareng ke lantai ini. Kami belum punya ikatan apa-apa—cuma sepakat saling jaga supaya tidak ada yang jatuh konyol." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Masuk akal. Jalur batu di sini memang tidak ramah buat jalan sendirian tanpa persiapan." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Betul. Kalau kau mencari tempat berhenti, Desa Singgah ada di balik tikungan timur tebing. Tidak jauh dari sini." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Aku akan ke sana dulu. Kau tidak sekalian jalan bareng?" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Aku harus menyusul dua orang tadi dulu—tangan mereka masih gemetar hebat. Kita ketemu lagi di desa nanti." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Kensei menyarungkan pedang panjangnya, mengangguk singkat, lalu berjalan cepat menyusuri sisi tebing ke arah desa." },
    { type: "quest", action: "START", questId: "mq_z1_f4_reach_village", title: "Desa di Lekuk Tebing" }
  ],
  "z1_f4_village_arrival": [
    { type: "setTime", time: "DUSK" },
    { type: "bgm", track: "village" },
    { type: "bg", id: "z1_f4_village_dusk" },
    { type: "sfx", id: "step" },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_f4_reach_village", title: "Desa di Lekuk Tebing" },
    { type: "narasi", text: "Desa Singgah Lantai 4 berdiri rapat di lekukan tebing batu, diterangi lentera senja yang bergoyang ditiup angin dingin. Jumlah pemain di pelataran jauh lebih sedikit daripada di Lantai 2 atau 3." },
    { type: "bgm", track: "tension" },
    { type: "dialog", speaker: "Pemain Garis Depan A", text: "Sudah kuduga! Pantas saja orang itu bisa melenggang sendirian dari Lantai 1 sampai Lantai 3 tanpa lecet sedikit pun!" },
    { type: "dialog", speaker: "Pemain Garis Depan B", text: "Pelankan suaramu! Kau sendiri belum pernah melihat wajahnya, cuma ikut-ikutan cerita dari bawah." },
    { type: "dialog", speaker: "Pemain Garis Depan A", text: "Dari bawah atau bukan, jelas-jelas ada mantan Beta Tester yang menyimpan semua info medan buat dirinya sendiri! Sementara kita di sini habis-habisan menahan monster batu!" },
    { type: "dialog", speaker: "Pemain Garis Depan B", text: "Kalau tenagamu masih sisa buat teriak-teriak soal gosip, pakai buat jaga formasi besok! Mencari kambing hitam tidak bikin tebing ini jadi aman!" },
    { type: "sfx", id: "step" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Sudah. Cukup sampai di situ." },
    { type: "narasi", text: "Kensei melangkah di antara keduanya dengan bahu rileks, namun suaranya cukup datar untuk membuat pelataran mendadak senyap." },
    { type: "dialog", speaker: "Pemain Garis Depan A", text: "Kensei, tapi kalau benar ada orang yang tahu peta lantai ini dan sengaja diam—" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Dan kalau pun ada, berdebat di depan penginapan tidak akan membelah zirah Penjaga Batu Lonceng besok pagi." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Lengan kalian berdua masih kaku dari patroli siang tadi. Masuk, makan sesuatu yang hangat, dan simpan tenaga untuk hal yang benar-benar di depan mata." },
    { type: "dialog", speaker: "Pemain Garis Depan B", text: "…Maaf, Kensei. Aku cuma muak dengar tuduhan tidak jelas terus-terusan." },
    { type: "dialog", speaker: "Pemain Garis Depan A", text: "Tsk… baiklah. Aku masuk dulu." },
    { type: "bgm", track: "village" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Kedua pemain itu berbalik menuju beranda penginapan. Kensei mengembuskan napas perlahan, lalu menoleh ke arahku." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Kau sampai juga, Sora. Maaf langsung disambut ribut-ribut begini." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Tidak masalah. Bagaimana keadaan dua orang dari tebing tadi?" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Sudah aman di dalam penginapan. Pegal di lengan mereka mulai turun setelah istirahat sebentar." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Syukurlah. Suasana di sini terasa jauh lebih tegang dibanding desa di bawah." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Semakin tinggi lantai, semakin sedikit orang yang berani naik. Saat badan lelah dan jalan buntu, rumor selalu jadi tempat paling gampang untuk melampiaskan panik." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Kau sendiri bagaimana? Di bawah juga sudah ramai soal kabar Beta Tester itu?" },
    { type: "choice", options: [
      { label: "Rumor cuma bikin orang makin panik", trust: [{ charId: "kensei", delta: 1 }], next: "z1_f4_village_arrival_calm" },
      { label: "Wajar mereka kesal, lantai ini keras", trust: [{ charId: "kensei", delta: 1 }], next: "z1_f4_village_arrival_empathy" },
      { label: "Aku tidak peduli soal kabar angin", next: "z1_f4_village_arrival_aloof" }
    ] }
  ],
  "z1_f4_village_arrival_calm": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Dari Lantai 2 juga sudah mulai terdengar. Ujung-ujungnya cuma bikin orang saling curiga padahal musuhnya di luar desa." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Persis. Fokus kita masih cukup berat tanpa harus memusuhi sesama pemain sendiri." },
    { type: "jump", sceneId: "z1_f4_village_arrival_end" }
  ],
  "z1_f4_village_arrival_empathy": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Wajar saja mereka kesal. Monster di lantai ini keras, sementara tidak ada yang tahu pasti apa yang menunggu di atas." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Aku mengerti rasa takut mereka. Cuma kalau dibiarkan meledak di desa, besok tidak akan ada yang bisa berdiri tenang di tebing." },
    { type: "jump", sceneId: "z1_f4_village_arrival_end" }
  ],
  "z1_f4_village_arrival_aloof": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Aku tidak terlalu peduli soal kabar angin. Selama pedangku cukup untuk naik, urusan orang lain bukan urusanku." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Pendirian yang simpel. Asal jangan kaget kalau makin ke atas, orang-orang makin cepat menaruh curiga pada siapa pun yang jalan sendirian." },
    { type: "jump", sceneId: "z1_f4_village_arrival_end" }
  ],
  "z1_f4_village_arrival_end": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Ngomong-ngomong, jalur naik ke Lantai 5 sebelah mana?" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Di reruntuhan utara, tapi pintunya sedang dijaga rapat oleh beberapa Penjaga Batu Lonceng sekaligus." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Sebaiknya kau temui Sesepuh Desa dulu sebelum langit benar-benar gelap. Beliau yang mencatat kondisi jalur utara dan memberi tugas pembersihannya." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Baik, aku temui beliau sekarang." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Aku periksa perisai dan tali sabuk sebentar di depan penginapan. Sampai nanti, Sora." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Kensei melangkah menuju bangku kayu dekat pintu penginapan. Aku menoleh ke rumah batu besar di sisi utara pelataran tempat Sesepuh Desa berdiri." },
    { type: "quest", action: "START", questId: "mq_z1_f4_visit_elder", title: "Temui Sesepuh Desa" }
  ],
  "z1_f4_elder_brief": [
    { type: "setTime", time: "NIGHT" },
    { type: "bgm", track: "village" },
    { type: "bg", id: "z1_f4_village_dusk" },
    { type: "sfx", id: "step" },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_f4_visit_elder", title: "Temui Sesepuh Desa" },
    { type: "narasi", text: "Langit di atas tebing mulai menghitam. Lentera di teras rumah batu bergoyang ditiup angin malam saat aku menghampiri Sesepuh Desa." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Wajah baru lagi. Kau baru saja naik dari hutan bawah, anak muda?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Iya, baru tiba sore ini. Namaku Sora. Katanya jalur naik ke Lantai 5 sedang terhalang?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Benar. Gerbang reruntuhan di sisi utara sudah tiga hari ini diduduki Penjaga Batu Lonceng." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Celakanya, beberapa Penjarah Padang ikut bersarang di balik pilar-pilar runtuh di sana. Jalan sempit itu jadi tertutup rapat." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Jadi bukan cuma satu monster batu yang berjaga di depan tangga." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Tepat sekali. Sudah dua rombongan pendaki mencoba menerobos sejak kemarin, tapi semuanya terpaksa mundur dengan tangan kaku dan napas habis." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kalau jalurnya jelas, aku bisa mengecek ke sana dulu untuk melihat susunan mereka." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Tahan dulu, anak muda. Jangan pernah nekat masuk reruntuhan tebing setelah matahari tenggelam." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Angin lembah makin kencang saat gelap, dan embun dingin membuat batu pijakan jadi licin. Kau tidak akan sempat membaca ayunan batu di tengah gelap." },
    { type: "choice", options: [
      { label: "Baik, aku bermalam dulu sampai pagi", next: "z1_f4_elder_brief_agree" },
      { label: "Kensei juga mengincar jalur utara?", next: "z1_f4_elder_brief_kensei" },
      { label: "Aku biasa jalan sendiri saat gelap", next: "z1_f4_elder_brief_bold" }
    ] }
  ],
  "z1_f4_elder_brief_agree": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Masuk akal. Percuma memaksa naik kalau pijakan saja tidak bisa dibaca jelas." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Syukurlah kau mau mendengar. Anak muda yang tenang biasanya lebih panjang langkahnya di menara ini." },
    { type: "jump", sceneId: "z1_f4_elder_brief_end" }
  ],
  "z1_f4_elder_brief_kensei": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Tadi aku bertemu pria berperisai besar bernama Kensei. Apa dia juga sudah melapor soal gerbang utara?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Oh, pemuda tegap itu. Sudah—dia bahkan sempat meninjau ujung tebing tadi siang, lalu memilih menahan diri sampai fajar." },
    { type: "jump", sceneId: "z1_f4_elder_brief_end" }
  ],
  "z1_f4_elder_brief_bold": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Aku sudah terbiasa bergerak sendiri di malam hari. Selama jaraknya terjaga, aku masih bisa baca arah serangan." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Di hutan mungkin masih bisa menghindar, tapi di tepi jurang Lantai 4 satu langkah terpeleset sudah cukup mengakhiri semuanya. Tunggu sampai pagi." },
    { type: "jump", sceneId: "z1_f4_elder_brief_end" }
  ],
  "z1_f4_elder_brief_end": [
    { type: "dialog", speaker: "Sesepuh Desa", text: "Pemuda berperisai besar itu juga menyuruh orang-orangnya beristirahat di penginapan dulu. Dia berencana mencoba membuka gerbang utara besok pagi." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Berarti kalau jalurnya dibersihkan besok, desa ini juga aman dari gangguan mereka?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Benar. Bila kau bersedia membuka gerbang reruntuhan utara esok pagi, aku akan menyiapkan upah yang pantas sekembalinya kau melapor." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Aku terima tugasnya. Kalau begitu aku ke penginapan dulu malam ini." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Istirahatlah yang cukup, Sora. Pintu penginapan masih terbuka di seberang pelataran." },
    { type: "sfx", id: "ui_click" },
    { type: "narasi", text: "Sesepuh Desa mengangguk pelan sebelum masuk ke rumah batunya. Angin malam bertiup makin menusuk—saatnya mencari tempat berteduh di penginapan." },
    { type: "quest", action: "START", questId: "mq_z1_f4_rest_inn", title: "Bermalam di Penginapan" }
  ],
  "z1_f4_inn_night": [
    { type: "bgm", track: "village" },
    { type: "bg", id: "z1_inn_interior" },
    { type: "sfx", id: "step" },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_f4_rest_inn", title: "Bermalam di Penginapan" },
    { type: "narasi", text: "Ruang istirahat penginapan sudah sepi saat aku masuk. Hanya ada Kensei yang duduk di meja sudut sambil mengelap permukaan perisai besarnya dengan kain." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Baru selesai menemui Sesepuh Desa?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Iya. Beliau melarang siapa pun mendekati reruntuhan utara sebelum pagi." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Sama persis dengan yang kubilang tadi siang. Duduklah dulu, tehnya masih hangat." },
    { type: "sfx", id: "step" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Terima kasih. Anak-anak yang lain sudah tidur semua?" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Sudah. Dua orang yang kutemani di tebing tadi baru bisa memejamkan mata setengah jam lalu." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_sedih", text: "Jujur saja, rasa pegal di lengan mereka sebenarnya sudah hilang. Yang masih tertinggal itu rasa takutnya." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Wajar. Benturan Penjaga Batu Lonceng memang bikin tangan seperti mau lepas." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_sedih", text: "Masalahnya, makin banyak pemain di lantai ini yang mulai menunggu aba-abaku sebelum melangkah. Padahal kami bahkan bukan kelompok resmi—cuma orang-orang yang kebetulan ingin pulang." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kau tidak keberatan menanggung beban mereka sendirian?" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Kalau aku bilang tidak berat, itu bohong. Tapi kalau tidak ada satu orang pun yang mau berdiri paling depan, semuanya bakal berhenti di Lantai 4." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "…Pantas kau langsung memotong keributan di pelataran tadi sore." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Soal rumor Beta Tester itu? Menurutku sederhana saja, Sora." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Entah orang yang mereka bicarakan itu benar-benar ada atau cuma pelampiasan panik, aku tidak peduli siapa tahu apa duluan." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Di depan monster batu, yang penting cuma satu—apakah orang di sebelahmu bisa dipercaya waktu perisaimu mulai retak." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Pandangan yang jarang kudengar di menara ini." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Habisnya, mencurigai sesama pemain tidak membuat kita lebih dekat ke Lantai 100." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Ngomong-ngomong, gerak langkahmu di tebing siang tadi terlalu rapi untuk orang yang baru tiga hari memegang pedang. Kenapa kau tetap memilih naik sendirian?" },
    { type: "choice", options: [
      { label: "Jalan sendiri lebih gampang jaga ritme", trust: [{ charId: "kensei", delta: 1 }], next: "z1_f4_inn_night_rhythm" },
      { label: "Aku belum mau membebani orang lain", trust: [{ charId: "kensei", delta: 1 }], next: "z1_f4_inn_night_burden" },
      { label: "Aku memang lebih cocok bergerak solo", next: "z1_f4_inn_night_solo" }
    ] }
  ],
  "z1_f4_inn_night_rhythm": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Sebelum terjebak di sini aku terbiasa latihan sendiri. Kalau jalan solo, aku cukup membaca jarak dan ritmeku sendiri tanpa takut salah langkah dengan orang lain." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Masuk akal. Gaya bertarung yang tenang seperti itu memang butuh ruang gerak sendiri." },
    { type: "jump", sceneId: "z1_f4_inn_night_plan" }
  ],
  "z1_f4_inn_night_burden": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Aku tidak terbiasa menanggung keselamatan banyak orang. Lebih aman buat semuanya kalau aku mengurus jalanku sendiri dulu." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Setidaknya kau jujur soal batasmu sendiri. Itu jauh lebih baik daripada memaksakan diri lalu panik di tengah laga." },
    { type: "jump", sceneId: "z1_f4_inn_night_plan" }
  ],
  "z1_f4_inn_night_solo": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Tidak ada alasan rumit. Aku memang lebih cocok bergerak sendiri daripada terikat aturan rombongan." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Baiklah, aku tidak akan memaksamu ikut barisan. Setiap orang punya cara sendiri untuk bertahan hidup di sini." },
    { type: "jump", sceneId: "z1_f4_inn_night_plan" }
  ],
  "z1_f4_inn_night_plan": [
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Tapi kalau boleh minta tolong sekali saja untuk besok pagi—bagaimana kalau kita buka gerbang reruntuhan utara berdua?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Sukarelawan yang lain tidak ikut?" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Biar mereka berjaga di belakang dan menyusul setelah jalur aman. Di celah batu sesempit itu, dua orang yang bisa menjaga jarak jauh lebih efektif daripada rombongan yang saling menghalangi." },
    { type: "dialog", speaker: "Sora", portrait: "sora_senyum", text: "Deal. Perisaimu menahan depan, aku urus sisanya dari samping." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Bagus. Aku akan berangkat sedikit lebih awal dan menunggu di dekat lengkungan gerbang utara." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Sekarang istirahatlah dulu. Besok tenaga kita bakal terkuras habis." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kau juga, Kensei. Selamat malam." },
    { type: "sfx", id: "ui_click" },
    { type: "rest", days: 1 },
    { type: "sfx", id: "heal" },
    { type: "narasi", text: "Malam berlalu tenang di balik dinding batu penginapan. Saat fajar Hari ke-4 masuk lewat celah jendela, rasa kaku di bahu dan lenganku sudah benar-benar hilang." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Badan terasa jauh lebih ringan. Saatnya menyusul Kensei ke gerbang reruntuhan utara." },
    { type: "quest", action: "START", questId: "mq_z1_f4_clear_gate", title: "Gerbang Reruntuhan Utara, lalu lapor ke Sesepuh" }
  ],
  "z1_f4_north_ruins": [
    { type: "bgm", track: "tension" },
    { type: "bg", id: "z1_f4_north_gate" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Cahaya pagi menyapu pilar-pilar batu runtuh di depan lengkungan gerbang utara. Kensei sudah berjongkok di balik dinding rendah, mengawasi celah sempit menuju tangga Lantai 5." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Tepat waktu, Sora. Lihat di depan lengkungan itu." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Satu Penjaga Batu Lonceng di tengah jalan, dan dua Penjarah Padang di balik pilar kiri-kanan." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Posisi mereka menyebalkan. Begitu perisaiku sibuk menahan hantaman batu, dua Penjarah itu pasti langsung menusuk dari samping." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Sebaliknya, kalau kita mengejar Penjarahnya dulu tanpa mengunci si Penjaga Batu, dia bakal menghantam punggung kita di celah sempit itu." },
    { type: "sfx", id: "telegraph" },
    { type: "narasi", text: "Penjaga Batu Lonceng mengetukkan tameng batunya ke lantai reruntuhan. Dua Penjarah Padang di sisi pilar ikut menegakkan tombak mereka." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Mereka mulai sadar ada gerakan di sini. Mau ambil pembagian seperti apa, Sora?" },
    { type: "choice", options: [
      { label: "Kau tahan batu, aku sikat Penjarah", trust: [{ charId: "kensei", delta: 1 }], next: "z1_f4_north_ruins_split" },
      { label: "Pancing maju, kita habisi satu-satu", trust: [{ charId: "kensei", delta: 1 }], next: "z1_f4_north_ruins_lure" },
      { label: "Biar aku patahkan sisi Penjarah dulu", next: "z1_f4_north_ruins_rush" }
    ] }
  ],
  "z1_f4_north_ruins_split": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kau kunci Penjaga Batu di tengah gerbang. Aku potong gerak dua Penjarahnya supaya mereka tidak sempat menusuk sisimu." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Persis yang kupikirkan. Jangan biarkan mereka menjepitmu ke dinding pilar." },
    { type: "jump", sceneId: "z1_f4_north_ruins_fight" }
  ],
  "z1_f4_north_ruins_lure": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Jangan langsung masuk ke mulut gerbang. Kita pancing mereka maju ke pelataran luar, lalu habisi satu per satu." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Pilihan aman. Aku buka langkah pertama buat tarik perhatian mereka keluar." },
    { type: "jump", sceneId: "z1_f4_north_ruins_fight" }
  ],
  "z1_f4_north_ruins_rush": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Begitu mereka bergerak, aku langsung terobos sisi kiri untuk memutus formasi Penjarahnya duluan." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Agresif juga. Aku langsung kunci si Penjaga Batu di belakangmu—jangan sampai telat menghindar!" },
    { type: "jump", sceneId: "z1_f4_north_ruins_fight" }
  ],
  "z1_f4_north_ruins_fight": [
    { type: "setParty", charIds: ["sora", "kensei"] },
    { type: "bgm", track: "battle" },
    { type: "sfx", id: "parry_perfect" },
    { type: "battle", encounter: {
      isBoss: false, isRaid: false, isDungeon: false, canFlee: false, supportGauge: false, arenaId: "z1_plains",
      enemies: [
        { speciesId: "mon_z1_sentinel", level: 4 },
        { speciesId: "mon_z1_raider", level: 4 },
        { speciesId: "mon_z1_raider", level: 4 }
      ] },
      nextWin: "z1_f4_north_ruins_after" }
  ],
  "z1_f4_north_ruins_after": [
    { type: "bgm", track: "explore" },
    { type: "sfx", id: "slash" },
    { type: "sfx", id: "hit" },
    { type: "narasi", text: "Penjaga Batu Lonceng terakhir runtuh menjadi serpihan cahaya tepat di ambang lengkungan gerbang. Aku menurunkan pedang sambil mengibas-ngibaskan tangan kanan yang terasa pegal dan kebas." },
    { type: "setFlag", key: "F4_GATE_CLEARED", val: true },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Hah… gerbangnya bersih. Bahumu tidak apa-apa, Sora?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Cuma pegal sedikit kena getaran batu. Perisaimu sendiri bagaimana?" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Masih utuh, meski lenganku serasa baru memikul batu sekuintal." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Jujur saja, kerja sama kita tadi jauh lebih mulus dari perkiraanku. Kau membaca celah tanpa perlu banyak aba-aba." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Itu juga karena posisimu stabil. Aku tidak perlu khawatir punggungku kosong saat maju." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Haha, terima kasih. Dengan ini tangga ke Lantai 5 sudah terbuka." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kau langsung mau membawa para sukarelawanmu naik hari ini?" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Belum secepat itu. Aku mau turun dulu mengajak mereka melihat jalur ini supaya mental mereka pulih, baru kami naik pelan-pelan setelah semua siap." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Tapi kalau nanti di lantai atas kau ketemu dinding yang tidak bisa kau tahan sendirian, panggil aku." },
    { type: "dialog", speaker: "Sora", portrait: "sora_senyum", text: "Kau serius mau repot-repot datang untuk pemain solo?" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Aku sudah tahu punggung siapa yang aman kujaga. Kapan pun kau butuh perisai di depanmu, aku siap ikut." },
    { type: "sfx", id: "glint" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Oh ya—sebelum kau langsung naik tangga ke Lantai 5, sebaiknya mampir lapor ke Sesepuh Desa dulu." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Sekalian mengabari jalur utara sudah aman?" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Iya, sekaligus dengar kabarnya soal Lantai 5. Kemarin Sesepuh sempat menyinggung ada sesuatu yang tidak biasa di sana, tapi belum sempat bercerita panjang." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Baik, aku ke desa dulu kalau begitu. Hati-hati di jalan turun, Kensei." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Kau juga, Sora. Sampai ketemu lagi di atas." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Kensei menyampirkan perisai besarnya ke punggung lalu berbalik menuruni jalur tebing. Jalur tangga ke Lantai 5 kini terbuka lebar di hadapanku, tapi lebih baik aku melapor ke Sesepuh Desa L4 terlebih dahulu." }
  ],
  "z1_f4_elder_report": [
    { type: "bgm", track: "village" },
    { type: "bg", id: "z1_f4_village_day" },
    { type: "sfx", id: "step" },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_f4_clear_gate", title: "Gerbang Reruntuhan Utara, lalu lapor ke Sesepuh" },
    { type: "narasi", text: "Cahaya siang menerangi pelataran batu desa dengan angin yang jauh lebih tenang dibanding kemarin. Sesepuh Desa sedang merapikan catatan di teras rumah batunya saat aku menghampiri." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Oh, Sora! Wajahmu tampak lega—berarti gerbang reruntuhan utara sudah terbuka?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Sudah bersih. Satu Penjaga Batu Lonceng dan dua Penjarah Padang di depan lengkungan tangga sudah kami jatuhkan pagi tadi." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Luar biasa. Tadi pemuda berperisai besar itu sempat melintas sebentar memberi kabar ke anak-anaknya, lalu mereka langsung bersiap mengecek jalur utara." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Sesuai janjiku, ini upah untukmu. Terima kasih sudah membuat jalan di tebing ini bisa dilewati lagi." },
    { type: "sfx", id: "coin" },
    { type: "dialog", speaker: "Sora", portrait: "sora_senyum", text: "Terima kasih, Sesepuh. Ini sangat membantu buat bekal naik nanti." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Oh ya, tadi Kensei sempat menyinggung ada kabar tidak biasa dari Lantai 5. Sebenarnya ada apa di atas sana?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Begini, Sora. Di Lantai 5 jalurnya memang terbuka seperti biasa sampai ke tangga Lantai 6." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Tapi di salah satu lembah terpencilnya, ada sebuah gerbang batu kuno yang sangat besar. Beberapa hari terakhir, hawa bahaya dari baliknya makin kuat." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Ada pemain yang sudah mencoba masuk ke sana?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Dua regu pengintai sempat mendekat, tapi baru sampai di pintu masuk saja mereka sudah dipukul mundur oleh penjaga di depan gerbang." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Mereka bilang ruangan di balik gerbang itu tertutup rapat—siapa pun yang masuk tidak akan sanggup menembusnya sendirian." },
    { type: "choice", options: [
      { label: "Aku harus lihat sendiri di atas", next: "z1_f4_elder_report_check" },
      { label: "Aku punya rekan yang bisa dipanggil", next: "z1_f4_elder_report_allies" },
      { label: "Fokusku cari jalan naik dulu", next: "z1_f4_elder_report_focus" }
    ] }
  ],
  "z1_f4_elder_report_check": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kedengarannya bukan tempat yang bisa dianggap enteng. Aku akan memastikan kondisinya langsung begitu tiba di Lantai 5." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Bagus kalau kau tetap waspada. Jangan terburu-buru melangkah masuk sebelum menilai situasinya." },
    { type: "jump", sceneId: "z1_f4_elder_report_end" }
  ],
  "z1_f4_elder_report_allies": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kalau memang tidak bisa ditembus sendirian, setidaknya aku sudah mengenal beberapa orang yang bisa kuandalkan saat dibutuhkan." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Syukurlah. Di menara setinggi ini, tahu kapan harus memanggil rekan sama pentingnya dengan kekuatan pedangmu sendiri." },
    { type: "jump", sceneId: "z1_f4_elder_report_end" }
  ],
  "z1_f4_elder_report_focus": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Yang penting tangga ke Lantai 6 tetap ada. Soal gerbang batu itu, nanti kuputuskan setelah melihat jalurnya langsung." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Pilihan yang bijak. Tidak ada yang memaksamu mengambil risiko kalau memang belum siap." },
    { type: "jump", sceneId: "z1_f4_elder_report_end" }
  ],
  "z1_f4_elder_report_end": [
    { type: "dialog", speaker: "Sesepuh Desa", text: "Satu pesanku sebelum kau berangkat: periksa dulu ramuan dan perbekalanmu di desa ini." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Kalau nanti kau benar-benar berniat membuka gerbang batu di Lantai 5, pastikan kau membawa rekan yang kau percaya." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Akan kuingat, Sesepuh. Aku pamit naik ke Lantai 5." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Hati-hati di perjalanan, Sora. Semoga langkahmu sampai di puncak." },
    { type: "sfx", id: "ui_click" },
    { type: "narasi", text: "Toma di Firstbell, Nata di rute bawah, Shiori di hutan Lantai 3, dan Kensei di tebing ini—tanpa sadar, aku tidak lagi benar-benar sendirian di menara ini. Saatnya memeriksa bekal lalu naik ke Lantai 5." },
    { type: "quest", action: "START", questId: "mq_z1_ascend_f5", title: "Naik ke Lantai 5" }
  ],

  // ======================================================================
  // LANTAI 5
  // ======================================================================
  "z1_f5_valley_arrival": [
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_f5_valley_path" },
    { type: "sfx", id: "step" },
    { type: "quest", action: "COMPLETE", questId: "mq_z1_ascend_f5", title: "Naik ke Lantai 5" },
    { type: "narasi", text: "Udara dingin langsung menerpa begitu aku menginjak jalan batu Lantai 5. Tebing tinggi menjulang di kiri kanan, hanya kabut tipis tanpa tanda-tanda desa." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Tidak ada pemukiman di sekitar sini. Jadi memang tidak ada penginapan di lantai ini." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Dari balik tikungan utara, dua pemain berjalan terpincang-pincang mendekat. Satu memegangi bahu kanannya yang kaku, satunya lagi membungkuk mengatur napas berat." },
    { type: "dialog", speaker: "Pengintai A", text: "Tahan sebentar, lututku masih gemetar. Hantaman batu tadi benar-benar bikin sekujur punggung ngilu." },
    { type: "dialog", speaker: "Pengintai B", text: "Hati-hati, kawan! Kalau kau mau naik ke utara, sebaiknya jangan sendirian." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kalian dari gerbang batu kuno yang dibilang Sesepuh Lantai 4? Separah apa di sana?" },
    { type: "dialog", speaker: "Pengintai A", text: "Parah. Regu kami baru empat orang, baru mendekat ke pelataran saja sudah dipukul mundur penjaga batu di dekat gerbang." },
    { type: "dialog", speaker: "Pengintai B", text: "Rasanya seperti dihantam balok besi sungguhan. Tidak ada luka berdarah, tapi rasa sakitnya bikin tangan susah angkat pedang." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Masih ada yang bertahan di depan gerbang?" },
    { type: "dialog", speaker: "Pengintai A", text: "Ada. Kensei sudah lebih dulu di sana menahan jalur bersama sukarelawannya." },
    { type: "dialog", speaker: "Pengintai B", text: "Di dekatnya juga ada perempuan ber-rapier yang sibuk mencatat pola gerbang, sama pasangan petarung ber-halberd yang mulutnya keras betul." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Mereka menunggu orang lain?" },
    { type: "dialog", speaker: "Pengintai A", text: "Katanya gerbang itu tidak bisa dibuka regu kecil. Mereka menunggu rombongan yang menyisir rute dari bawah supaya jumlahnya cukup untuk masuk." },
    { type: "dialog", speaker: "Pengintai B", text: "Tangga ke Lantai 6 sebenarnya ada di sisi lain lembah. Tapi tidak ada yang berani lewat jauh sebelum urusan gerbang kuno itu beres." },
    { type: "narasi", text: "Pengintai itu berhenti sejenak, lalu menatap pedang di pinggangku dan kenyataan bahwa aku berdiri sendirian di jalur ini." },
    { type: "dialog", speaker: "Pengintai B", text: "Tunggu dulu... kau naik dari Lantai 4 sendirian? Jangan-jangan kau pemain solo dari Lantai 1 sampai 4 yang sedang ramai dibicarakan?" },
    { type: "dialog", speaker: "Pengintai A", text: "Yang katanya bergerak seperti sudah hafal isi menara dan pola serang monster sejak hari pertama?" },
    { type: "choice", options: [
      { label: "Cuma terbiasa baca gerak lawan.", next: "z1_f5_valley_arrival_a" },
      { label: "Rumor di bawah sering berlebihan.", next: "z1_f5_valley_arrival_b" },
      { label: "Kita bahas gerbang di utara saja.", next: "z1_f5_valley_arrival_c" }
    ] }
  ],
  "z1_f5_valley_arrival_a": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Bukan hafal menara. Aku cuma terbiasa membaca ancang-ancang lawan sebelum ayunannya jatuh." },
    { type: "dialog", speaker: "Pengintai A", text: "Kalau begitu kau jelas punya dasar latihan. Di atas sini, orang yang tenang jauh lebih berharga dari yang cuma berani teriak." },
    { type: "jump", sceneId: "z1_f5_valley_arrival_out" }
  ],
  "z1_f5_valley_arrival_b": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Rumor di lantai bawah selalu makin aneh tiap naik satu lantai. Aku cuma beruntung belum ketemu musuh yang terlalu cepat." },
    { type: "dialog", speaker: "Pengintai B", text: "Hm, entahlah. Kalau orang-orang sudah mulai ribut soal mantan penguji beta, biasanya rumor itu tidak cepat padam." },
    { type: "jump", sceneId: "z1_f5_valley_arrival_out" }
  ],
  "z1_f5_valley_arrival_c": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Siapa aku tidak penting sekarang. Yang penting, gerbang di utara itu posisinya lurus mengikuti jalan batu ini?" },
    { type: "dialog", speaker: "Pengintai B", text: "Lurus terus ke utara sampai lembah melebar. Tidak mungkin terlewat, gerbang batunya setinggi rumah." },
    { type: "jump", sceneId: "z1_f5_valley_arrival_out" }
  ],
  "z1_f5_valley_arrival_out": [
    { type: "dialog", speaker: "Pengintai A", text: "Kami turun dulu ke Desa Lantai 4 buat memulihkan tenaga. Kalau kau memang mau bantu Kensei, sampaikan salam kami." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Hati-hati di jalan turun. Pastikan jangan lengah di tikungan tebing." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Kedua pengintai itu perlahan menghilang ke arah tangga turun. Aku merapikan pegangan pedang lalu melangkah ke utara." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kensei, Shiori, dan rombongan dari bawah... semuanya berkumpul di depan gerbang itu." }
  ],
  "z1_f5_gate_reunion": [
    { type: "bgm", track: "tension" },
    { type: "bg", id: "z1_l5_entrance" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Gerbang batu kuno itu menjulang di celah tebing utara, ukirannya samar memantulkan cahaya dingin. Kensei berdiri di pelataran bersama seorang sukarelawannya, Shiori, dan sepasang petarung asing." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Sora. Syukurlah kau naik dengan selamat." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Dua pengintai di jalur masuk tadi bilang kalian menahan area depan gerbang ini." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Tepatnya kami menunggu jumlah orang mencukupi. Kau datang di saat yang pas, Sora." },
    { type: "dialog", speaker: "Goro", portrait: "goro_senyum", text: "Oh, jadi ini petarung solo yang bikin mulut orang di lantai bawah berisik terus? Kelihatannya biasa saja." },
    { type: "dialog", speaker: "Reina", portrait: "reina_normal", text: "Goro, jaga bicaramu. Kita butuh setiap bilah yang bisa diandalkan di depan gerbang ini." },
    { type: "dialog", speaker: "Goro", portrait: "goro_normal", text: "Aku cuma mengecek, Reina. Jangan sampai kita masuk bawa beban yang cuma menang rumor." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kalau aku jadi beban, kau boleh nilai sendiri setelah kita di dalam." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Cukup. Sora, mereka Goro dan Reina. Mereka sudah beberapa kali membantu membuka jalur di lantai bawah." },
    { type: "dialog", speaker: "Reina", portrait: "reina_senyum", text: "Senang akhirnya bertemu langsung, Sora. Maaf soal sikap kasar rekanku, tapi halberd-nya bisa dipercaya saat terdesak." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Langkah kaki ramai terdengar dari jalan batu selatan. Enam sosok muncul dari balik kabut tipis menuju pelataran." },
    { type: "dialog", speaker: "Raiden", portrait: "raiden_senyum", text: "Maaf bikin menunggu, Kensei! Aku dan Baku baru tuntas menyisir rute dari bawah sampai atas." },
    { type: "dialog", speaker: "Raiden", portrait: "raiden_normal", text: "Di jalur naik tadi kami berpapasan dengan rombongan mereka, jadi sekalian kami kawal sampai ke sini." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Sora! Akhirnya kita ketemu lagi di atas sini!" },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Sora! Riku dan Mina juga ikut naik. Begitu dengar jalur Lantai 4 sudah terbuka, kami langsung menyusul ke sini." },
    { type: "dialog", speaker: "Sora", portrait: "sora_senyum", text: "Toma, Nata. Kalian semua kelihatan jauh lebih siap dibanding hari pertama." },
    { type: "dialog", speaker: "Toma", portrait: "toma_normal", text: "Jelas dong. Aku tidak mau cuma jaga gerbang Firstbell terus sementara kau lari sampai Lantai 5." },
    { type: "dialog", speaker: "Nata", portrait: "nata_normal", text: "Riku dan Mina sudah banyak berlatih di rute Lantai 2. Mereka siap jaga barisan tengah kalau dibutuhkan." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Aku, Raiden, Baku, satu sukarelawanku, Shiori, Goro, Reina, Nata, Riku, Mina, Toma, dan Sora. Pas dua belas orang." },
    { type: "bgm", track: "explore" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Jumlahnya lebih dari cukup untuk memicu gerbang ini. Sebelum masuk, dengarkan baik-baik hasil pembacaanku pada ukiran ambang batu ini." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Gerbang ini bukan lorong biasa, melainkan pintu teleportasi. Begitu diaktifkan, kita berdua belas akan dipindahkan ke peta khusus yang tertutup hanya untuk rombongan kita." },
    { type: "dialog", speaker: "Toma", portrait: "toma_terkejut", text: "Maksudnya cuma kita di dalam? Bagaimana kalau ada rombongan lain yang mau masuk dari luar?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Mereka tetap bisa masuk bersamaan, tapi akan dilempar ke ruang terpisah. Jadi di dalam nanti jangan berharap ada bantuan dari luar, tidak ada titik istirahat, dan tidak ada jalan pulang instan." },
    { type: "dialog", speaker: "Goro", portrait: "goro_normal", text: "Hei, coba lihat wajah si pemain solo itu. Kau tidak kaget sedikit pun dengar aturan gerbang teleportasi begitu?" },
    { type: "dialog", speaker: "Goro", portrait: "goro_senyum", text: "Jangan-jangan rumor di lantai bawah benar. Kau memang sudah tahu cara kerja tempat ini dari dulu?" },
    { type: "dialog", speaker: "Reina", portrait: "reina_normal", text: "Goro, hentikan. Ini bukan waktunya memicu ribut." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Meski caranya kasar, pertanyaannya masuk akal. Sejak Lantai 3 aku memperhatikanmu, Sora—gerakanmu dan caramu menerima informasi di sini selalu terlalu tenang." },
    { type: "dialog", speaker: "Toma", portrait: "toma_serius", text: "Hei, jangan asal menuduh! Sora cuma orang yang fokus bertarung daripada panik di tempat!" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Semua tenang dulu. Di depan kita ada gerbang yang belum pernah ditembus siapa pun. Sora, biar tidak ada ganjalan sebelum kita masuk, apa jawabanmu?" },
    { type: "choice", options: [
      { label: "Fokus selamat, rumor urusan nanti.", trust: [{ charId: "kensei", delta: 1 }, { charId: "shiori", delta: 1 }], next: "z1_f5_gate_reunion_a" },
      { label: "Aku cuma baca pola di depan mata.", trust: [{ charId: "shiori", delta: -1 }, { charId: "toma", delta: 1 }], next: "z1_f5_gate_reunion_b" },
      { label: "Kalau ragu, jaga sisimu sendiri.", trust: [{ charId: "kensei", delta: -1 }], next: "z1_f5_gate_reunion_c" }
    ] }
  ],
  "z1_f5_gate_reunion_a": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kalau kita semua mau keluar hidup-hidup dari dalam sana, rumor tidak akan menahan taring monster. Buktikan saja di medan tempur." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Jawaban yang waras. Aku setuju." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Pragmatis. Baiklah, pertanyaanku kutunda sampai kita keluar dengan utuh." },
    { type: "jump", sceneId: "z1_f5_gate_reunion_out" }
  ],
  "z1_f5_gate_reunion_b": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kaget pun tidak mengubah aturan gerbangnya. Aku cuma membaca situasi yang ada di depan mata, sama seperti waktu di Lantai 3." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Nah, dengar itu! Dari dulu kepala Sora memang dingin begitu." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Begitu, ya. Jawaban yang terlalu rapi... tapi sudahlah, kita simpan untuk nanti." },
    { type: "jump", sceneId: "z1_f5_gate_reunion_out" }
  ],
  "z1_f5_gate_reunion_c": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Aku tidak pernah memaksa siapa pun mempercayaiku. Kalau kau masih ragu, cukup jaga punggungmu sendiri di dalam nanti." },
    { type: "dialog", speaker: "Goro", portrait: "goro_senyum", text: "Hah, lumayan juga nyalimu. Baik, aku pegang omonganmu itu." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Jaga emosi kalian berdua. Di dalam sana kita saling jaga, bukan saling pamer keras kepala." },
    { type: "jump", sceneId: "z1_f5_gate_reunion_out" }
  ],
  "z1_f5_gate_reunion_out": [
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Sekarang bagi peran. Semua masuk bersama. Raiden, kau dan Baku kawal barisan belakang bersama sukarelawanku." },
    { type: "dialog", speaker: "Raiden", portrait: "raiden_normal", text: "Beres. Tidak ada monster yang bakal lolos memotong dari belakang." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Goro dan Reina jaga sayap untuk memotong kepungan. Nata pastikan Riku dan Mina tetap rapat di tengah." },
    { type: "dialog", speaker: "Nata", portrait: "nata_serius", text: "Siap! Aku tidak akan membiarkan mereka terpisah." },
    { type: "dialog", speaker: "Reina", portrait: "reina_normal", text: "Sayap serahkan pada kami. Ayo bergerak rapi, Goro." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Sora, kau pegang ujung tombak bersama regu inti yang akan kau pilih di ambang gerbang. Begitu siap, sentuh gerbangnya." },
    { type: "quest", action: "START", questId: "mq_z1_dungeon_l5", title: "Gerbang Batu Kuno" },
    { type: "sfx", id: "glint" },
    { type: "narasi", text: "Pendar dingin mengalir di sepanjang ukiran batu kuno. Gerbang Dungeon Lantai 5 kini terbuka menunggu sentuhan." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Aku periksa perlengkapan sebentar, lalu kita langsung masuk." }
  ],
  "z1_f5_dungeon_enter": [
    { type: "bgm", track: "dungeon" },
    { type: "bg", id: "z1_l5_corridor" },
    { type: "sfx", id: "glint" },
    { type: "narasi", text: "Pendar dingin dari gerbang batu menelan pandanganku sejenak. Begitu cahaya memudar, angin lembah Lantai 5 sudah lenyap, digantikan udara lembap lorong bawah tanah yang diterangi obor redup." },
    { type: "sfx", id: "step" },
    { type: "dialog", speaker: "Toma", portrait: "toma_terkejut", text: "Hei... pintu masuknya hilang! Di belakang kita cuma tembok batu rapat!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Berarti teleportasinya bekerja. Semua lengkap?" },
    { type: "dialog", speaker: "Nata", portrait: "nata_normal", text: "Aku di sini. Riku dan Mina tepat di belakangku, keduanya aman." },
    { type: "dialog", speaker: "Raiden", portrait: "raiden_normal", text: "Aku, Baku, dan sukarelawan Kensei lengkap di barisan belakang. Tidak ada yang terpencar." },
    { type: "dialog", speaker: "Reina", portrait: "reina_normal", text: "Aku dan Goro di sisi kanan. Lengkap dua belas orang." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Lihat debu di lantai lorong ini—tidak ada satu pun jejak kaki lain. Sama seperti dugaanku, kita benar-benar berada di ruang khusus rombongan kita sendiri." },
    { type: "dialog", speaker: "Toma", portrait: "toma_serius", text: "Jadi kalau mau keluar, kita harus cari portal keluar atau menumbangkan inti tempat ini?" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Betul. Tidak ada titik istirahat, dan tidak ada rombongan lain yang bisa menyusul ke ruang ini." },
    { type: "dialog", speaker: "Goro", portrait: "goro_senyum", text: "Baguslah, malah tidak ada yang berebut jalan. Ayo cepat maju, berdiri bengong di sini cuma bikin badan dingin." },
    { type: "dialog", speaker: "Reina", portrait: "reina_normal", text: "Pelankan suaramu, Goro. Lorong batu ini memantulkan gema sampai jauh ke dalam." },
    { type: "dialog", speaker: "Raiden", portrait: "raiden_senyum", text: "Santai, selama sayap tidak ceroboh, aku dan Baku jaga punggung rombongan. Jangan sampai ada yang terpisah dari barisan." },
    { type: "dialog", speaker: "Nata", portrait: "nata_serius", text: "Riku dan Mina sudah pegang potion cadangan di tangan. Kami siap bergerak mengikuti irama depan." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Ingat, tidak ada penginapan di dalam sini. Jaga napas, hemat barang, dan jangan sampai ada yang tumbang. Sora, kau di ujung depan—bagaimana arahanmu sebelum kita masuk lorong utama?" },
    { type: "choice", options: [
      { label: "Siap. Jaga jarak, jangan terpancing.", trust: [{ charId: "kensei", delta: 1 }], next: "z1_f5_dungeon_enter_a" },
      { label: "Jangan buang potion terlalu cepat.", trust: [{ charId: "shiori", delta: 1 }], next: "z1_f5_dungeon_enter_b" },
      { label: "Ayo cepat selesaikan tempat ini.", next: "z1_f5_dungeon_enter_c" }
    ] }
  ],
  "z1_f5_dungeon_enter_a": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Jangan terpancing monster yang mundur ke tikungan gelap. Jaga jarak antar baris dan maju perlahan." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Tepat. Semua dengar itu—jangan ada yang memutus barisan." },
    { type: "jump", sceneId: "z1_f5_dungeon_enter_out" }
  ],
  "z1_f5_dungeon_enter_b": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kita belum tahu seberapa berat ruangan terdalam nanti. Jangan boros potion untuk goresan kecil, tapi juga jangan menahan diri kalau kondisi mulai gawat." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_senyum", text: "Manajemen perbekalan yang masuk akal. Aku ikut mengawasi kondisi rombongan." },
    { type: "jump", sceneId: "z1_f5_dungeon_enter_out" }
  ],
  "z1_f5_dungeon_enter_c": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Makin lama kita di lorong lembap ini, makin cepat tenaga terkuras. Lebih baik langsung dorong sampai pintu inti." },
    { type: "dialog", speaker: "Goro", portrait: "goro_senyum", text: "Nah, itu baru omongan petarung garis depan. Aku ikut di sampingmu." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Cepat boleh, tapi tetap jaga mata. Jangan sampai kecepatan malah membawa kita masuk jebakan." },
    { type: "jump", sceneId: "z1_f5_dungeon_enter_out" }
  ],
  "z1_f5_dungeon_enter_out": [
    { type: "narasi", text: "Dari kedalaman lorong utara, terdengar dentuman batu pelan yang teratur, seolah sesuatu yang berat sedang berjaga di depan pintu dalam." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Dengar itu? Ada penjaga di ujung koridor." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Rapatkan formasi. Kita bergerak maju." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Ayo." }
  ],
  "z1_f5_gatekeeper": [
    { type: "bgm", track: "tension" },
    { type: "bg", id: "z1_l5_corridor" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Koridor batu melebar menjadi ruang berpilar di depan sebuah pintu raksasa. Tepat di ambangnya, sosok batu kuno yang jauh lebih besar dari penjaga Lantai 4 berdiri menghalangi jalan sambil menghentakkan perisai lonceng retaknya." },
    { type: "sfx", id: "telegraph" },
    { type: "dialog", speaker: "Toma", portrait: "toma_terkejut", text: "Besar sekali! Yang di Lantai 4 saja sudah berat, ini hampir dua kali lipatnya!" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Itu penjaga pintu ruang inti. Lihat retakan di perisainya—kalau dia mengangkat lengan tinggi, dia akan memicu dentaman beruntun yang bisa melumpuhkan keseimbangan." },
    { type: "dialog", speaker: "Goro", portrait: "goro_senyum", text: "Bagus, sasarannya jelas. Biar aku potong duluan dari depan!" },
    { type: "dialog", speaker: "Reina", portrait: "reina_normal", text: "Tahan kakimu, Goro! Kalau kau menerjang sendirian di ruang sesempit ini, ayunan perisainya bakal menghantam kita semua." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Reina benar. Jangan ada yang maju sendiri-sendiri. Raiden, kau bersama Baku dan sukarelawanku kunci lorong belakang—jangan biarkan monster koridor menyusup." },
    { type: "dialog", speaker: "Raiden", portrait: "raiden_normal", text: "Siap! Punggung rombongan aman di tangan kami." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Nata, jaga Riku dan Mina di balik pilar belakang, siap lempar bantuan kalau ada yang terpental. Goro dan Reina, tekan dari sayap begitu perisainya meleset." },
    { type: "dialog", speaker: "Nata", portrait: "nata_serius", text: "Mengerti! Kami tidak akan lengah!" },
    { type: "dialog", speaker: "Reina", portrait: "reina_normal", text: "Sayap siap. Ayo, Goro, tunggu celah—jangan asal tubruk." },
    { type: "dialog", speaker: "Goro", portrait: "goro_normal", text: "Iya, iya, cerewet betul. Aku cuma butuh celah sedetik." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Sora, regu depan bergerak ikut komandomu. Penjaga ini cuma pembuka sebelum ruang bos—jangan habiskan semua tenaga di sini!" },
    { type: "choice", options: [
      { label: "Tunggu dentangnya, baru potong!", trust: [{ charId: "shiori", delta: 1 }], next: "z1_f5_gatekeeper_a" },
      { label: "Kunci perisainya, jangan kepung rapat!", trust: [{ charId: "kensei", delta: 1 }], next: "z1_f5_gatekeeper_b" },
      { label: "Maju sekarang, aku buka duluan!", trust: [{ charId: "toma", delta: 1 }], next: "z1_f5_gatekeeper_c" }
    ] }
  ],
  "z1_f5_gatekeeper_a": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Jangan paksa pukul perisainya! Biarkan dia mengayun, hindari dentangnya, baru potong celah sendinya!" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_senyum", text: "Persis seperti catatanku. Aku siap memberi tanda tiap ancang-ancangnya turun." },
    { type: "jump", sceneId: "z1_f5_gatekeeper_fight" }
  ],
  "z1_f5_gatekeeper_b": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Jaga jarak antar langkah! Jangan berkumpul di satu titik biar satu ayunan tidak menyapu barisan kita!" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Formasi renggang, masuk bergantian. Bagus—semua ikuti arahan Sora!" },
    { type: "jump", sceneId: "z1_f5_gatekeeper_fight" }
  ],
  "z1_f5_gatekeeper_c": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Makin lama menunggu, makin banyak ruang yang dia kuasai. Aku buka gerak duluan, sisanya susul dari celah yang kubuat!" },
    { type: "dialog", speaker: "Toma", portrait: "toma_serius", text: "Aku langsung di belakangmu, Sora! Jangan sampai kau dikepung sendirian!" },
    { type: "jump", sceneId: "z1_f5_gatekeeper_fight" }
  ],
  "z1_f5_gatekeeper_fight": [
    { type: "sfx", id: "telegraph" },
    { type: "narasi", text: "Penjaga Lonceng Tua menghentakkan perisai batunya ke lantai sampai debu berhamburan. Aku menurunkan kuda-kuda dan melesat maju." }
  ],
  "z1_f5_gatekeeper_lose": [
    { type: "bg", id: "z1_l5_corridor" },
    { type: "bgm", track: "tension" },
    { type: "sfx", id: "hit" },
    { type: "narasi", text: "Hantaman perisai batu itu menghantam bahuku keras. Tidak ada darah, tapi rasa ngilu tajam langsung menjalar sampai ujung jari hingga pegangan pedangku goyah." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Barisan depan goyah! Raiden, buka jalan mundur—tarik semua keluar gerbang sekarang sebelum ada yang tumbang!" },
    { type: "dialog", speaker: "Reina", portrait: "reina_sedih", text: "Mundur rapi! Goro, bantu tutup belakang, jangan memaksa!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Sial... pertahanannya lebih berat dari perkiraan. Kita atur ulang di luar." },
    { type: "sfx", id: "glint" },
    { type: "narasi", text: "Rombongan mundur teratur menuju celah pemulang darurat di pangkal koridor hingga cahaya dingin menarik kami kembali ke pelataran Lantai 5." }
  ],
  "z1_f5_gatekeeper_win": [
    { type: "setFlag", key: "L5_GATEKEEPER_CLEARED", val: true },
    { type: "bg", id: "z1_l5_corridor" },
    { type: "bgm", track: "dungeon" },
    { type: "sfx", id: "break" },
    { type: "narasi", text: "Retakan menjalar cepat di seluruh perisai lonceng raksasa itu. Dengan satu tebasan pemutus, Penjaga Lonceng Tua ambruk dan pecah menjadi kepingan cahaya dingin." },
    { type: "sfx", id: "glint" },
    { type: "narasi", text: "Kunci batu di pintu raksasa berderak keras, lalu dua daun pintunya perlahan bergeser membuka celah gelap menuju ruang terdalam." },
    { type: "dialog", speaker: "Toma", portrait: "toma_sedih", text: "Hah... hah... tanganku masih bergetar. Rasanya kayak habis menangkis tiang besi sungguhan." },
    { type: "dialog", speaker: "Nata", portrait: "nata_normal", text: "Semuanya aman? Riku dan Mina tidak apa-apa, mereka masih pegang cadangan potion." },
    { type: "dialog", speaker: "Raiden", portrait: "raiden_normal", text: "Lorong belakang bersih. Tidak ada monster lain yang menyusul dari koridor." },
    { type: "sfx", id: "telegraph" },
    { type: "narasi", text: "Belum sempat napas kami benar-benar pulih, lolongan berat yang menggetarkan dinding batu terdengar dari kegelapan di balik pintu yang baru terbuka." },
    { type: "dialog", speaker: "Goro", portrait: "goro_senyum", text: "Hah... jadi itu penghuni aslinya. Pantas saja penjaga pintunya sekeras tadi." },
    { type: "dialog", speaker: "Reina", portrait: "reina_normal", text: "Suaranya besar sekali. Bukan serigala padang biasa." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Tidak ada ruang aman di antara sini dan aula dalam. Begitu kita melangkah melewati pintu itu, tidak ada lagi jalan mundur." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Siapa pun yang butuh potion, minum sekarang. Rapikan pegangan senjata kalian. Sora, begitu kau siap, kita langsung masuk ke aula inti." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Aku cek perbekalan sebentar, lalu kita langsung masuk." }
  ],
  "z1_f5_extra_boss": [
    { type: "bgm", track: "tension" },
    { type: "bg", id: "z1_l5_boss_room" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Begitu langkah terakhir melewati ambang, dua daun pintu batu raksasa di belakang kami membanting menutup dengan dentuman berat yang mengguncang debu langit-langit." },
    { type: "sfx", id: "hit" },
    { type: "dialog", speaker: "Toma", portrait: "toma_terkejut", text: "Pintunya terkunci rapat! Tidak ada celah buat mundur!" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Sudah kuduga. Ruang inti tidak akan terbuka lagi sebelum penghuninya tumbang." },
    { type: "sfx", id: "telegraph" },
    { type: "narasi", text: "Dari ceruk gelap di ujung aula bundar, geraman rendah menggema. Seekor serigala raksasa berbulu kelabu gelap melangkah keluar, diikuti beberapa serigala padang yang mengitari tepi pilar mencoba mengepung." },
    { type: "dialog", speaker: "Goro", portrait: "goro_senyum", text: "Akhirnya muncul juga. Ukurannya jauh di atas serigala padang biasa." },
    { type: "dialog", speaker: "Reina", portrait: "reina_normal", text: "Lihat di balik pilar—anak buahnya ikut mengepung dari pinggir aula." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Jangan biarkan kawanan kecil itu mengganggu barisan tengah! Raiden, Baku, dan sukarelawanku potong jalur belakang!" },
    { type: "dialog", speaker: "Raiden", portrait: "raiden_normal", text: "Siap! Tidak ada satu ekor pun yang bakal lolos ke punggung kalian!" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Nata, jaga Riku dan Mina rapat di balik pilar timur, siapkan bantuan obat saat dibutuhkan. Goro dan Reina, kunci kepungan di kedua sayap!" },
    { type: "dialog", speaker: "Nata", portrait: "nata_serius", text: "Baik! Riku, Mina, tetap di belakang perisaiku!" },
    { type: "dialog", speaker: "Reina", portrait: "reina_normal", text: "Sayap kami pegang. Jangan lengah, Goro." },
    { type: "dialog", speaker: "Goro", portrait: "goro_normal", text: "Tenang saja! Hei, pemain solo—jangan sampai kau kalah cepat denganku mengurus kepala besar di tengah itu!" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Sora, regu inti ikut komandomu untuk menjatuhkan Raja Serigala Lembah. Kita habisi sekarang!" },
    { type: "choice", options: [
      { label: "Jangan sampai kepungannya bocor!", trust: [{ charId: "kensei", delta: 1 }], next: "z1_f5_extra_boss_a" },
      { label: "Serahkan kepalanya pada kami.", trust: [{ charId: "toma", delta: 1 }], next: "z1_f5_extra_boss_b" },
      { label: "Tunggu jeda setelah terkamannya.", trust: [{ charId: "shiori", delta: 1 }], next: "z1_f5_extra_boss_c" }
    ] }
  ],
  "z1_f5_extra_boss_a": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kalian tahan kawanan kecil di pinggir jangan sampai masuk ke tengah! Biar kami yang mengunci gerak bosnya!" },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Sepakat! Semua tahan garis masing-masing!" },
    { type: "jump", sceneId: "z1_f5_extra_boss_fight" }
  ],
  "z1_f5_extra_boss_b": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kau urus saja sayapmu, Goro. Kepala di tengah ini bagian kami!" },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Ayo, Sora! Tunjukkan kalau kita bisa menembus lantai ini sampai tuntas!" },
    { type: "jump", sceneId: "z1_f5_extra_boss_fight" }
  ],
  "z1_f5_extra_boss_c": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Gerakannya cepat, tapi tiap habis menerkam pasti ada jeda napas singkat. Jangan buru-buru tukar serangan!" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_senyum", text: "Analisa yang tepat. Aku siap memotong ritmenya begitu celah itu terbuka." },
    { type: "jump", sceneId: "z1_f5_extra_boss_fight" }
  ],
  "z1_f5_extra_boss_fight": [
    { type: "sfx", id: "telegraph" },
    { type: "narasi", text: "Raja Serigala Lembah merendahkan tubuhnya dan melolong panjang sampai udara aula bergetar. Aku mengencangkan pegangan pedang dan melangkah maju." }
  ],
  "z1_f5_extra_boss_lose": [
    { type: "bg", id: "z1_l5_boss_room" },
    { type: "bgm", track: "tension" },
    { type: "sfx", id: "hit" },
    { type: "narasi", text: "Terkaman beruntun Raja Serigala menghantam pertahananku hingga terpental ke pilar batu. Tidak ada darah, namun rasa nyeri tajam dan kelelahan berat membuat lenganku nyaris mati rasa." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_serius", text: "Barisan depan tumbang! Semua merapat—pakai celah darurat mundur sebelum terkepung!" },
    { type: "dialog", speaker: "Raiden", portrait: "raiden_sedih", text: "Mundur! Tutup jalan keluarnya!" },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Sial... kurang sedikit lagi. Kita harus tarik napas dan atur ulang di luar." },
    { type: "sfx", id: "glint" },
    { type: "narasi", text: "Cahaya dingin darurat menyelimuti rombongan sebelum taring berikutnya menyambar, menarik kami kembali ke pelataran luar Lantai 5." }
  ],
  "z1_f5_extra_boss_win": [
    { type: "quest", action: "COMPLETE", questId: "mq_z1_dungeon_l5", title: "Gerbang Batu Kuno" },
    { type: "bg", id: "z1_l5_boss_room" },
    { type: "bgm", track: "explore" },
    { type: "sfx", id: "break" },
    { type: "narasi", text: "Tebasan terakhir menembus pertahanan Raja Serigala Lembah. Tubuh raksasa itu melolong tertahan sebelum runtuh dan pecah menjadi hujan cahaya biru di tengah aula." },
    { type: "sfx", id: "glint" },
    { type: "narasi", text: "Kawanan serigala kecil di tepi ruangan ikut buyar menjadi serpihan cahaya. Suasana aula mendadak hening, hanya menyisakan deru napas berat dua belas orang." },
    { type: "dialog", speaker: "Toma", portrait: "toma_sedih", text: "Ber... berhasil? Kita benar-benar menumbangkannya..." },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Tidak ada yang gugur! Riku dan Mina juga aman, cuma kelelahan!" },
    { type: "dialog", speaker: "Raiden", portrait: "raiden_senyum", text: "Punggung bersih! Kerja bagus semuanya!" },
    { type: "dialog", speaker: "Reina", portrait: "reina_senyum", text: "Akhirnya selesai juga. Lenganku sampai kaku menahan serbuan sayap tadi." },
    { type: "dialog", speaker: "Goro", portrait: "goro_normal", text: "Cih... gerakanmu barusan memang bukan kebetulan. Aku akui rumor soal kemampuanmu tidak semuanya omong kosong." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "..." },
    { type: "narasi", text: "Shiori tidak ikut bersorak keras. Tatapannya tertuju lurus pada pedangku dan cara napasku kembali stabil secepat itu." },
    { type: "sfx", id: "glint" },
    { type: "narasi", text: "Di tengah lantai aula, lingkaran cahaya biru muncul berputar pelan—portal keluar menuju pelataran gerbang Lantai 5." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Jalan keluar sudah terbuka. Ayo melangkah masuk bersama sebelum ruang khusus ini runtuh." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Ayo keluar. Udara lembah di luar jauh lebih enak daripada lorong ini." },
    { type: "sfx", id: "glint" }
  ],
  "z1_f5_aftermath": [
    { type: "setTime", time: "DUSK" },
    { type: "bgm", track: "explore" },
    { type: "bg", id: "z1_l5_entrance" },
    { type: "sfx", id: "glint" },
    { type: "narasi", text: "Cahaya biru portal memudar, mengembalikan kami ke pelataran berangin Lantai 5. Cahaya jingga senja mulai turun di antara puncak tebing." },
    { type: "sfx", id: "hit" },
    { type: "narasi", text: "Di belakang kami, ukiran di gerbang batu kuno padam sepenuhnya. Dua daun batunya mengatup rapat tanpa celah sedikit pun—tersegel mati." },
    { type: "dialog", speaker: "Toma", portrait: "toma_senyum", text: "Kita benar-benar keluar! Lihat gerbangnya, lampunya mati total." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Tersegel permanen untuk rombongan kita. Dungeon ini sudah tuntas dan tidak bisa dimasuki lagi." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Satu, dua... semua dua belas orang lengkap. Tidak ada satu pun yang gugur di dalam sana." },
    { type: "dialog", speaker: "Nata", portrait: "nata_senyum", text: "Riku dan Mina juga langsung segar begitu kena angin luar! Cuma bahu dan kaki masih terasa pegal semua." },
    { type: "dialog", speaker: "Raiden", portrait: "raiden_senyum", text: "Sama, lenganku serasa habis mengayun besi seharian. Aku dan Baku siap kapan saja kalau harus turun mengabari pemain lain." },
    { type: "dialog", speaker: "Reina", portrait: "reina_normal", text: "Lebih baik kita naik dulu ke Lantai 6 sebelum hari gelap, Kensei. Di atas ada desa singgah tempat semua bisa istirahat." },
    { type: "dialog", speaker: "Goro", portrait: "goro_normal", text: "Aku setuju dengan Reina. Tidak ada gunanya bermalam di lembah dingin begini tanpa penginapan." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_normal", text: "Benar. Tangga menuju Lantai 6 ada di sisi timur lembah ini. Kita bergerak bersama sampai Desa Singgah Lantai 6 supaya jalur tetap aman." },
    { type: "dialog", speaker: "Kensei", portrait: "kensei_senyum", text: "Sora, bagaimana denganmu? Mau ikut berjalan bersama rombongan ke atas?" },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Kalian duluan saja. Aku terbiasa bergerak sendiri supaya tidak tertahan irama rombongan besar." },
    { type: "dialog", speaker: "Toma", portrait: "toma_sedih", text: "Masih saja jalan sendirian... Tapi ya sudah, kalau kau butuh bantuan di atas nanti, jangan sungkan memanggil." },
    { type: "dialog", speaker: "Goro", portrait: "goro_senyum", text: "Terserah kau sajalah, pemain solo. Kalau ketemu lagi di lantai atas, pastikan kemampuanmu tidak turun." },
    { type: "dialog", speaker: "Reina", portrait: "reina_senyum", text: "Sampai jumpa di atas, Sora. Jaga dirimu baik-baik." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Kensei memimpin sebelas orang lainnya bergerak menyusuri jalan batu ke arah timur lembah. Namun baru beberapa langkah, satu sosok berhenti dan berbalik menghampiriku." },
    { type: "bgm", track: "tension" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Tunggu sebentar, Sora. Ada satu hal yang tidak bisa kutinggalkan begitu saja." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Soal pembagian hasil tadi? Kau boleh ambil bagian lebih untuk catatanmu." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Bukan soal koin. Sejak Lantai 3 sampai ruang bos tadi, aku mencatat semua gerakmu." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Kau tidak kaget mendengar aturan gerbang teleportasi, kau tahu persis jeda setelah terkaman Raja Serigala sebelum serangan itu muncul, dan kau selalu memilih langkah paling efisien tanpa ragu sedetik pun." },
    { type: "narasi", text: "Tatapan tajam Shiori menembus lurus ke mataku, seolah sedang menyusun kepingan terakhir dari sebuah teka-teki." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Katakan yang jujur padaku, Sora. Apa kau sudah pernah melihat isi lantai-lantai ini... sebelum tanggal 6 November?" },
    { type: "choice", options: [
      { label: "Anggap saja aku cepat belajar pola.", trust: [{ charId: "shiori", delta: 1 }], next: "z1_f5_aftermath_a" },
      { label: "Semua orang punya masa lalu sendiri.", next: "z1_f5_aftermath_b" },
      { label: "Yang penting tidak ada yang mati.", trust: [{ charId: "shiori", delta: 1 }], next: "z1_f5_aftermath_c" }
    ] }
  ],
  "z1_f5_aftermath_a": [
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Menara ini memang kejam, tapi setiap monster tetap bergerak mengikuti pola yang sama. Aku cuma membiasakan diri membacanya lebih cepat dari kebanyakan orang." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Belajar secepat itu dalam empat hari tanpa satu pun kesalahan langkah... Jawaban yang sangat rapi, Sora." },
    { type: "jump", sceneId: "z1_f5_aftermath_out" }
  ],
  "z1_f5_aftermath_b": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Di tempat seperti ini, semua orang menyimpan sesuatu sebelum terjebak di sini. Selama pedangku tidak mengarah ke kalian, kurasa itu sudah cukup." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_serius", text: "Kau tidak membantahnya, tapi juga tidak mengiyakan. Baiklah, aku tidak akan memaksamu bicara hari ini." },
    { type: "jump", sceneId: "z1_f5_aftermath_out" }
  ],
  "z1_f5_aftermath_c": [
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Dari mana pun pengalamanku berasal, dua belas orang baru saja keluar hidup-hidup dari dungeon pertama. Buatku, cuma itu yang penting." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "...Kau selalu tahu cara menutup celah percakapan dengan alasan yang sulit dibantah." },
    { type: "jump", sceneId: "z1_f5_aftermath_out" }
  ],
  "z1_f5_aftermath_out": [
    { type: "bgm", track: "explore" },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_normal", text: "Aku tidak akan membocorkan dugaanku ke orang lain—setidaknya selama tindakanmu tetap menyelamatkan nyawa di garis depan." },
    { type: "dialog", speaker: "Shiori", portrait: "shiori_senyum", text: "Tapi jangan harap aku berhenti mengawasimu di lantai atas, Sora. Sampai bertemu di Lantai 6." },
    { type: "dialog", speaker: "Sora", portrait: "sora_senyum", text: "Aku pegang janjimu, Shiori. Hati-hati di jalan." },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Shiori berbalik dan berjalan cepat menyusul rombongan Kensei ke arah timur. Aku berdiri sejenak menatap langit senja Lantai 5 yang memerah di balik puncak menara." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Lima lantai selesai. Di atas sana bukan lagi sekadar fase kaget hari pertama... Saatnya naik ke Lantai 6." },
    { type: "quest", action: "START", questId: "mq_z1_ascend_f6", title: "Naik ke Lantai 6" }
  ],
  "z1_f5_interlude": [
    { type: "bgm", track: "town" },
    { type: "bg", id: "firstbell_plaza" },
    { type: "sfx", id: "glint" },
    { type: "narasi", text: "Malam Hari ke-4 di Alun-Alun Firstbell, Lantai 1. Pendar biru baru saja menyala di pilar batu Warp Point pusat kota, mengundang kerumunan pemain yang sejak sore hanya duduk gelisah di pinggir jalan." },
    { type: "dialog", speaker: "Pemain A", text: "Lihat daftar tujuan di pilar warp itu! Desa Singgah Lantai 6 sudah menyala!" },
    { type: "dialog", speaker: "Pemain B", text: "Serius?! Cepat sekali! Bukannya rombongan Kensei tertahan di depan gerbang batu kuno Lantai 5 sejak siang tadi?" },
    { type: "dialog", speaker: "Pemain A", text: "Bukan rombongan mereka yang membukanya. Kata kurir yang baru turun dari Lantai 4, ada kelompok garis depan lain yang memilih melewati gerbang kuno itu dan langsung menerobos jalur naik sampai menemukan desa di Lantai 6." },
    { type: "dialog", speaker: "Pemain B", text: "Berarti jalur atas tidak sepenuhnya buntu! Lima lantai sudah tembus cuma dalam empat hari!" },
    { type: "sfx", id: "step" },
    { type: "narasi", text: "Di tengah riuh rendah kerumunan, seorang pemain baru saja berlari masuk dari arah gerbang kota sambil mengatur napas yang tersengal." },
    { type: "dialog", speaker: "Pemain C", text: "Tunggu dulu, bukan cuma Lantai 6 yang terbuka. Gerbang batu kuno di Lantai 5 juga baru saja ditaklukkan!" },
    { type: "dialog", speaker: "Pemain A", text: "Apa?! Bukannya regu pengintai tadi siang dipukul mundur habis-habisan dari sana?" },
    { type: "dialog", speaker: "Pemain C", text: "Rombongan dua belas orang masuk bersama ke dalamnya—dan semuanya keluar hidup-hidup! Tidak ada satu pun yang gugur!" },
    { type: "dialog", speaker: "Pemain B", text: "Dua belas orang... tanpa korban? Jadi monster besar di atas sana benar-benar bisa dikalahkan asal formasi dan persiapannya rapi!" },
    { type: "narasi", text: "Kabar beruntun itu menjalar cepat ke seluruh sudut alun-alun. Beberapa pemain yang selama empat hari terakhir hanya berdiam diri di kota mulai bangkit, memeriksa bilah pedang, dan mengecek kantong potion mereka." },
    { type: "dialog", speaker: "Pemain A", text: "Lihat di dekat gerbang kota—banyak yang mulai bergerak keluar sekarang. Kalau kita terus berdiam diri di Lantai 1, kita tidak akan pernah pulang." },
    { type: "dialog", speaker: "Pemain B", text: "Besok pagi aku juga akan ikut rombongan naik ke Lantai 2. Setidaknya sekarang jelas jalan ke atas bukan jalan buntu." },
    { type: "bgm", track: "tension" },
    { type: "dialog", speaker: "Pemain C", text: "Jangan terlalu cepat lega dulu. Di balik kabar cepat itu, ada bisik-bisik lain yang makin panas di seluruh lantai." },
    { type: "dialog", speaker: "Pemain A", text: "Maksudmu soal rumor mantan Beta Tester?" },
    { type: "dialog", speaker: "Pemain C", text: "Iya. Pikirkan saja—bagaimana bisa ada rombongan yang langsung tahu arah aman menembus Lantai 5 sampai menemukan desa di Lantai 6 secepat itu?" },
    { type: "dialog", speaker: "Pemain B", text: "Mungkin mereka memang pemain berpengalaman atau beruntung menemukan jalurnya..." },
    { type: "dialog", speaker: "Pemain C", text: "Orang-orang di atas tidak berpikir begitu. Banyak yang curiga para penguji lama diam-diam menyimpan peta dan informasi lantai demi melesat lebih dulu, sementara pemain baru cuma kebagian sisanya." },
    { type: "dialog", speaker: "Pemain A", text: "Bukan cuma rombongan perintis Lantai 6 itu. Di jalur Lantai 1 sampai Lantai 5 juga ramai dibicarakan soal seorang petarung solo yang bergerak sendirian tanpa kelompok tetap, tapi selalu muncul di titik paling krusial." },
    { type: "dialog", speaker: "Pemain C", text: "Tepat. Entah itu rombongan yang melesat ke depan atau si pemain solo itu, kecurigaan terhadap para bekas penguji beta sudah telanjur menyebar ke mana-mana." },
    { type: "dialog", speaker: "Pemain B", text: "...Tetap saja, tanpa terobosan mereka hari ini, mungkin separuh kota masih terlalu takut melangkah keluar gerbang." },
    { type: "narasi", text: "Di bawah cahaya lentera Firstbell malam itu, harapan baru untuk menembus menara dan kecurigaan terhadap para mantan penguji tumbuh berdampingan—menunggu di puncak tangga yang baru saja kupijak menuju Lantai 6." }
  ],

  // Adegan cerita Sesepuh Desa (JK-3): hanya cerita, quest desa diurus papan quest.
  "z1_f2_sq_slime_ambil": [
    { type: "bg", id: "z1_f2_village_day" },
    { type: "narasi", text: "Sesepuh Desa menatap ke arah jalan berdebu di luar gerbang sambil mengetuk tongkatnya pelan ke tanah." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Jalan masuk di depan gerbang kerap kedatangan Lendir Embun, Sora." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Di tanah kering begini, jejak racun mereka justru membuat pijakan jadi licin dan merepotkan pendaki yang melintas." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Mereka sampai merayap dekat sekali dengan pagar desa?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Iya. Makanya warga selalu mengingatkan para pelintas supaya memperhatikan tapak kaki di luar gerbang." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Medannya memang gampang bikin lengah kalau tidak awas melihat tanah." }
  ],
  "z1_f2_sq_slime_lapor": [
    { type: "bg", id: "z1_f2_village_day" },
    { type: "narasi", text: "Sesepuh Desa duduk santai di beranda kayu sambil merapikan ikatan tongkat jalannya saat aku melintas." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Di bukit berdebu seperti ini, langkah yang tenang selalu lebih awet daripada lari terburu-buru, Sora." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Jalur luar memang banyak kerikil lepas, jadi pijakan mudah goyah kalau memaksa cepat." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Benar. Banyak pendaki baru mengira medan kering tidak merepotkan, padahal debu dan lereng cepat menguras tenaga." },
    { type: "dialog", speaker: "Sora", portrait: "sora_senyum", text: "Menjaga tempo langkah memang lebih aman daripada memaksakan diri." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Pegang terus kebiasaan itu. Selama pijakan tetap rata, jalan sepanjang apa pun bisa dilalui." }
  ],
  "z1_f3_sq_sentinel_ambil": [
    { type: "bg", id: "z1_f3_village_day" },
    { type: "narasi", text: "Sesepuh Desa berdiri diam di ambang pintu, menyimak bunyi gemerisik dari balik pepohonan berkabut." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Kalau suasana sedang hening, getaran langkah Penjaga Batu Lonceng kadang terasa sampai ke ceruk desa ini, Sora." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Mereka sering berkeliaran di dekat reruntuhan luar. Di tengah kabut tebal, pendaki yang letih mudah terdesak bila tak sengaja berpapasan." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Tubuh batu mereka pasti susah terlihat dari jauh di balik kabut." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Tepat sekali. Di hutan lembap begini, telinga sering kali lebih dulu memberi tanda daripada mata." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Berarti di jalan setapak luar, mendengarkan langkah berat lebih penting daripada terburu-buru melaju." }
  ],
  "z1_f3_sq_sentinel_lapor": [
    { type: "bg", id: "z1_f3_village_day" },
    { type: "narasi", text: "Kabut tipis menggantung rendah di antara pepohonan saat aku menghampiri Sesepuh Desa di tepi pelataran." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Banyak orang cemas begitu masuk ceruk berkabut ini, Sora, seolah-olah jarak pandang pendek selalu berarti bahaya besar." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Wajar juga, sih. Hutan yang rapat bikin sulit membaca sekeliling dengan cepat." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Justru di situ gunanya menenangkan napas. Begitu hati tidak gaduh, bunyi daun dan langkah di tanah jadi jauh lebih jelas." },
    { type: "dialog", speaker: "Sora", portrait: "sora_senyum", text: "Ketenangan memang membuat situasi lebih mudah dibaca." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Simpan keteduhan itu di kepalamu, Sora. Hutan tidak pernah ramah kepada langkah yang panik." }
  ],
  "z1_f3_sq_lair_ambil": [
    { type: "bg", id: "z1_f3_village_day" },
    { type: "narasi", text: "Sesepuh Desa melipat tangan di dada dengan raut serius sambil memandang ke arah rimbun pepohonan di sisi barat." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Para pelintas sering membawa kabar kurang sedap dari reruntuhan sisi barat hutan, Sora." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Konon para Penjarah menjadikan reruntuhan itu sebagai sarang, lengkap dengan pemimpin yang mengatur gerak mereka." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Jadi gangguan di jalur barat bukan cuma ulah kelompok yang lewat acak?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Begitulah cerita yang beredar di desa. Karena itu, warga selalu mewanti-wanti agar tidak melenggang sembarangan ke arah reruntuhan barat." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Kelompok yang teratur memang jauh lebih merepotkan untuk dihadapi." }
  ],
  "z1_f3_sq_lair_lapor": [
    { type: "bg", id: "z1_f3_village_day" },
    { type: "narasi", text: "Sesepuh Desa berdiri di dekat pagar kayu yang lembap, mengamati peta jalur hutan sederhana di tangannya." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Reruntuhan tua di lantai ini dulunya cuma bangunan batu kosong yang dilewati angin, Sora." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Sekarang justru banyak sudutnya yang jadi tempat singgah berbagai pengganggu." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Begitulah sifat tempat yang dibiarkan sepi. Siapa pun yang mencari perlindungan di celah batu akan memanfaatkannya." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Jadi setiap kali mendekati reruntuhan, lebih baik selalu bersiap menghadapi perlawanan teratur." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Benar. Mengenal tabiat penghuni jalur sama pentingnya dengan mengenal jalannya sendiri." }
  ],
  "z1_f4_sq_wolf_ambil": [
    { type: "bg", id: "z1_f4_village_day" },
    { type: "narasi", text: "Angin tebing berembus dingin melewati teras rumah batu tempat Sesepuh Desa mengawasi jalur luar." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Jalur lekuk tebing menuju desa ini kerap dilewati kawanan Serigala Padang, Sora." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Di jalan sempit dengan jurang di sisinya, dikejar kawanan yang bergerak cepat bisa membuat pendaki salah melangkah." },
    { type: "dialog", speaker: "Sora", portrait: "sora_serius", text: "Ruang geraknya terbatas sekali di pinggiran tebing." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Betul. Itu sebabnya penduduk desa sangat berhati-hati tiap kali turun ke jalur batu di luar gerbang." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Di jalur seperti itu, satu langkah keliru memang langsung berisiko." }
  ],
  "z1_f4_sq_wolf_lapor": [
    { type: "bg", id: "z1_f4_village_day" },
    { type: "narasi", text: "Sesepuh Desa merapikan gulungan catatan di atas meja batu lalu menoleh kepadaku dengan senyum tipis." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Hidup di lekukan tebing mengajarkan satu hal sederhana, Sora: jangan pernah meremehkan ruang sempit." },
    { type: "dialog", speaker: "Sora", portrait: "sora_normal", text: "Karena di sini tidak banyak tempat untuk menghindar ke samping?" },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Tepat. Orang yang terbiasa di padang luas sering lupa kalau batu tepi tebing tidak memberi banyak ruang mundur." },
    { type: "dialog", speaker: "Sora", portrait: "sora_senyum", text: "Pelajaran yang penting buat siapa saja yang lewat lantai ini." },
    { type: "dialog", speaker: "Sesepuh Desa", text: "Selalu ukur jarak sebelum bergerak, Sora. Pijakan yang cermat jauh lebih berharga daripada ayunan yang tergesa." }
  ]
};

// ========================================================================
// PEMICU ARC 1. Urutan penting: entri pertama yang cocok dipakai.
// once bawaannya true (flag SEEN_<sceneId>). z1_f1_intro diputar New Game (ui.js).
// ========================================================================
window.AeternaStory.triggers = window.AeternaStory.triggers || [];
window.AeternaStory.triggers.push(
  { arc: "arc1", sceneId: "z1_f1_intro_toma", event: "QUEST_DONE", match: { questId: "mq_z1_intro_hunt" } },
  { arc: "arc1", sceneId: "z1_f1_plains_adapt", event: "QUEST_DONE", match: { questId: "mq_z1_first_step" } },
  { arc: "arc1", sceneId: "z1_f1_plains_rescue", event: "OBJECT_USED", match: { objectId: "obj_block_f1", floor: 1 }, reqFlag: "SEEN_z1_f1_plains_adapt" },
  { arc: "arc1", sceneId: "z1_f2_dusk_arrival", event: "ENTER_MAP", match: { floor: 2, mapType: "FLOOR", mapId: "floor_2" } },
  { arc: "arc1", sceneId: "z1_f2_village_night", event: "ENTER_MAP", match: { floor: 2, mapType: "VILLAGE", mapId: "village_2" }, reqFlag: "SEEN_z1_f2_dusk_arrival" },
  { arc: "arc1", sceneId: "z1_f2_elder_report", event: "TALK_NPC", match: { npcId: "npc_elder_f2", floor: 2 }, reqFlag: "F2_PASS_CLEARED" },
  { arc: "arc1", sceneId: "z1_f2_day2_elder", event: "TALK_NPC", match: { npcId: "npc_elder_f2", floor: 2 }, reqFlag: "SEEN_z1_f2_day2_players" },
  { arc: "arc1", sceneId: "z1_f2_day2_players", event: "TALK_NPC", match: { npcId: "npc_player_f2_1", floor: 2 }, reqFlag: "SEEN_z1_f2_village_night" },
  { arc: "arc1", sceneId: "z1_f2_day2_players", event: "TALK_NPC", match: { npcId: "npc_player_f2_2", floor: 2 }, reqFlag: "SEEN_z1_f2_village_night" },
  { arc: "arc1", sceneId: "z1_f2_clear_pass", event: "OBJECT_USED", match: { objectId: "obj_block_f2", floor: 2 }, reqFlag: "SEEN_z1_f2_day2_elder" },
  { arc: "arc1", sceneId: "z1_f3_forest_entry", event: "ENTER_MAP", match: { floor: 3, mapType: "FLOOR", mapId: "floor_3" } },
  { arc: "arc1", sceneId: "z1_f3_village_arrive", event: "ENTER_MAP", match: { floor: 3, mapType: "VILLAGE", mapId: "village_3" }, reqFlag: "SEEN_z1_f3_forest_entry" },
  { arc: "arc1", sceneId: "z1_f3_ascend_f4", event: "TALK_NPC", match: { npcId: "npc_elder_f3", floor: 3 }, reqFlag: "F3_PATH_CLEARED" },
  { arc: "arc1", sceneId: "z1_f3_elder_task", event: "TALK_NPC", match: { npcId: "npc_elder_f3", floor: 3 }, reqFlag: "SEEN_z1_f3_village_arrive" },
  { arc: "arc1", sceneId: "z1_f3_inn_talk", event: "TALK_NPC", match: { npcId: "npc_innkeeper_f3", floor: 3 }, reqFlag: "SEEN_z1_f3_elder_task" },
  { arc: "arc1", sceneId: "z1_f3_north_clear", event: "OBJECT_USED", match: { objectId: "obj_block_f3", floor: 3 }, reqFlag: "SEEN_z1_f3_inn_talk" },
  { arc: "arc1", sceneId: "z1_f4_cliff_entry", event: "ENTER_MAP", match: { floor: 4, mapType: "FLOOR", mapId: "floor_4" } },
  { arc: "arc1", sceneId: "z1_f4_village_arrival", event: "ENTER_MAP", match: { floor: 4, mapType: "VILLAGE", mapId: "village_4" }, reqFlag: "SEEN_z1_f4_cliff_entry" },
  { arc: "arc1", sceneId: "z1_f4_elder_report", event: "TALK_NPC", match: { npcId: "npc_elder_f4", floor: 4 }, reqFlag: "F4_GATE_CLEARED" },
  { arc: "arc1", sceneId: "z1_f4_elder_brief", event: "TALK_NPC", match: { npcId: "npc_elder_f4", floor: 4 }, reqFlag: "SEEN_z1_f4_village_arrival" },
  { arc: "arc1", sceneId: "z1_f4_inn_night", event: "TALK_NPC", match: { npcId: "npc_innkeeper_f4", floor: 4 }, reqFlag: "SEEN_z1_f4_elder_brief" },
  { arc: "arc1", sceneId: "z1_f4_north_ruins", event: "OBJECT_USED", match: { objectId: "obj_block_f4", floor: 4 }, reqFlag: "SEEN_z1_f4_inn_night" },
  { arc: "arc1", sceneId: "z1_f5_valley_arrival", event: "ENTER_MAP", match: { floor: 5, mapType: "FLOOR", mapId: "floor_5" } },
  { arc: "arc1", sceneId: "z1_f5_aftermath", event: "ENTER_MAP", match: { floor: 5, mapType: "FLOOR", mapId: "floor_5" }, reqFlag: "L5_BOSS_CLEARED" },
  { arc: "arc1", sceneId: "z1_f5_gate_reunion", event: "TALK_NPC", match: { npcId: "kensei", floor: 5 }, reqFlag: "SEEN_z1_f5_valley_arrival" },
  { arc: "arc1", sceneId: "z1_f5_gate_reunion", event: "TALK_NPC", match: { npcId: "shiori", floor: 5 }, reqFlag: "SEEN_z1_f5_valley_arrival" },
  { arc: "arc1", sceneId: "z1_f5_dungeon_enter", event: "ENTER_MAP", match: { floor: 5, mapType: "DUNGEON_L5", mapId: "dungeon_l5" } },
  { arc: "arc1", sceneId: "z1_f5_gatekeeper", event: "OBJECT_USED", match: { objectId: "obj_mboss_d5", floor: 5 } },
  { arc: "arc1", sceneId: "z1_f5_gatekeeper_win", event: "BATTLE_END", match: { objectId: "obj_mboss_d5", outcome: "WIN" } },
  { arc: "arc1", sceneId: "z1_f5_gatekeeper_lose", event: "BATTLE_END", match: { objectId: "obj_mboss_d5", outcome: "DEFEAT" }, once: false },
  { arc: "arc1", sceneId: "z1_f5_extra_boss", event: "OBJECT_USED", match: { objectId: "obj_boss_d5", floor: 5 } },
  { arc: "arc1", sceneId: "z1_f5_extra_boss_win", event: "BATTLE_END", match: { bossId: "eboss_l5", outcome: "WIN" } },
  { arc: "arc1", sceneId: "z1_f5_extra_boss_lose", event: "BATTLE_END", match: { bossId: "eboss_l5", outcome: "DEFEAT" }, once: false },
  { arc: "arc1", sceneId: "z1_f5_interlude", event: "OBJECT_USED", match: { objectId: "obj_stairs_5", floor: 5 }, reqFlag: "SEEN_z1_f5_aftermath" },
  // Adegan menginap juga terputar dari bangunan penginapan (SEEN_<sceneId> sama: sekali saja lewat jalur mana pun).
  { arc: "arc1", sceneId: "z1_f3_inn_talk", event: "OBJECT_USED", match: { objectId: "obj_fac_inn_v3", floor: 3 }, reqFlag: "SEEN_z1_f3_elder_task" },
  { arc: "arc1", sceneId: "z1_f4_inn_night", event: "OBJECT_USED", match: { objectId: "obj_fac_inn_v4", floor: 4 }, reqFlag: "SEEN_z1_f4_elder_brief" }
);

// Pemicu adegan Sesepuh Desa. Sengaja paling akhir: pemicu cerita utama npc yang sama selalu menang.
window.AeternaStory.triggers.push(
  { arc: "arc1", sceneId: "z1_f2_sq_slime_ambil", event: "TALK_NPC", match: { npcId: "npc_elder_f2", floor: 2 }, reqFlag: "SEEN_z1_f2_day2_elder" },
  { arc: "arc1", sceneId: "z1_f2_sq_slime_lapor", event: "TALK_NPC", match: { npcId: "npc_elder_f2", floor: 2 }, reqFlag: "SEEN_z1_f2_sq_slime_ambil" },
  { arc: "arc1", sceneId: "z1_f3_sq_sentinel_ambil", event: "TALK_NPC", match: { npcId: "npc_elder_f3", floor: 3 }, reqFlag: "SEEN_z1_f3_elder_task" },
  { arc: "arc1", sceneId: "z1_f3_sq_sentinel_lapor", event: "TALK_NPC", match: { npcId: "npc_elder_f3", floor: 3 }, reqFlag: "SEEN_z1_f3_sq_sentinel_ambil" },
  { arc: "arc1", sceneId: "z1_f3_sq_lair_ambil", event: "TALK_NPC", match: { npcId: "npc_elder_f3", floor: 3 }, reqFlag: "SEEN_z1_f3_sq_sentinel_lapor" },
  { arc: "arc1", sceneId: "z1_f3_sq_lair_lapor", event: "TALK_NPC", match: { npcId: "npc_elder_f3", floor: 3 }, reqFlag: "SEEN_z1_f3_sq_lair_ambil" },
  { arc: "arc1", sceneId: "z1_f4_sq_wolf_ambil", event: "TALK_NPC", match: { npcId: "npc_elder_f4", floor: 4 }, reqFlag: "SEEN_z1_f4_elder_brief" },
  { arc: "arc1", sceneId: "z1_f4_sq_wolf_lapor", event: "TALK_NPC", match: { npcId: "npc_elder_f4", floor: 4 }, reqFlag: "SEEN_z1_f4_sq_wolf_ambil" }
);
