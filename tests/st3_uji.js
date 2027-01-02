/* Uji kartu ST-3: pelari "Uji semua" (.github/jalankan_semua_uji.js) dan workflow-nya. Tanpa peramban.
 * Hanya menjalankan uji PALSU di folder sementara; uji asli di tests tidak pernah dijalankan dari sini.
 * Jalankan dari akar repo:  node tests/st3_uji.js
 */
"use strict";
const fs = require("fs"), os = require("os"), path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const PELARI = path.join(ROOT, ".github/jalankan_semua_uji.js");
const { cariUji, bagi } = require(PELARI);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "st3-"));

let total = 0, fails = 0;
function check(name, ok, info) {
  total++;
  if (!ok) fails++;
  console.log((ok ? "  LULUS " : "  GAGAL ") + name + (ok || info === undefined ? "" : "  -> " + JSON.stringify(info)));
}

function folderUji(nama, isi) {
  const d = path.join(tmp, nama);
  fs.mkdirSync(d);
  for (const f of Object.keys(isi)) fs.writeFileSync(path.join(d, f), isi[f]);
  return d;
}

let nomor = 0;
function pelari(args) {
  const sum = path.join(tmp, "ringkasan-" + ++nomor + ".md");
  const env = Object.assign({}, process.env, { GITHUB_STEP_SUMMARY: sum });
  for (const k of ["UJI_FOLDER", "UJI_BAGIAN", "UJI_BATAS_MENIT", "UJI_HASIL"]) delete env[k];
  const r = spawnSync(process.execPath, [PELARI].concat(args), { cwd: ROOT, env, encoding: "utf8", timeout: 120000 });
  return { kode: r.status, keluaran: r.stdout + r.stderr, ringkasan: fs.existsSync(sum) ? fs.readFileSync(sum, "utf8") : "" };
}

const LULUS = (tanda) => `require("fs").writeFileSync(__filename + ".jalan", "1"); console.log("${tanda}");`;
const GAGAL = `require("fs").writeFileSync(__filename + ".jalan", "1"); console.log("pesan-khas-gagal"); process.exit(1);`;
const MACET = `setInterval(() => {}, 1000);`;

try {
  console.log("Satu gagal tidak menghentikan yang lain");
  const a = folderUji("a", {
    "a1_uji.js": LULUS("satu"), "a2_uji.js": GAGAL, "a3_uji.js": LULUS("tiga"),
    "a4_ukur.js": GAGAL, "bantu_uji_umum.js": GAGAL, "buat_daftar.js": GAGAL
  });
  const r = pelari(["--folder", a]);
  check("ketiga uji dijalankan", ["a1", "a2", "a3"].every((n) => fs.existsSync(path.join(a, n + "_uji.js.jalan"))));
  check("berkas bukan uji tidak dijalankan", ["a4_ukur.js", "bantu_uji_umum.js", "buat_daftar.js"].every((f) => !fs.existsSync(path.join(a, f + ".jalan"))));
  check("kode keluar 1", r.kode === 1, r.kode);
  check("ringkasan: 2 lulus, 1 gagal", /- Lulus: 2\n- Gagal: 1\n/.test(r.ringkasan), r.ringkasan);
  check("ringkasan memuat nama dan keluaran uji gagal", r.ringkasan.includes("`a2_uji.js`") && r.ringkasan.includes("pesan-khas-gagal"), r.ringkasan);
  check("uji lulus tidak tercantum sebagai gagal", !r.ringkasan.includes("a1_uji.js") && !r.ringkasan.includes("a3_uji.js"));

  console.log("Semua lulus");
  const b = folderUji("b", { "b1_uji.js": LULUS("satu") });
  const rb = pelari(["--folder", b]);
  check("kode keluar 0", rb.kode === 0, rb.kode);
  const kosong = pelari(["--folder", folderUji("kosong", {})]);
  check("folder tanpa uji dianggap gagal", kosong.kode === 1, kosong.kode);

  console.log("Pembagian bagian");
  const nyata = cariUji(__dirname);
  for (const n of [1, 3, 4, 7]) {
    const gabungan = [];
    for (let k = 1; k <= n; k++) gabungan.push(...bagi(nyata, k, n));
    check("dibagi " + n + ": tidak ada yang terlewat atau ganda", gabungan.length === nyata.length && new Set(gabungan).size === nyata.length && nyata.every((f) => gabungan.includes(f)));
  }

  console.log("Batas waktu");
  const c = folderUji("c", { "c1_uji.js": MACET, "c2_uji.js": LULUS("dua") });
  const rc = pelari(["--folder", c, "--batas", "0.02"]);
  check("habis waktu dihitung gagal", rc.kode === 1 && rc.ringkasan.includes("`c1_uji.js` (habis waktu)"), rc.ringkasan);
  check("uji sesudahnya tetap dijalankan", fs.existsSync(path.join(c, "c2_uji.js.jalan")));

  console.log("Gabungan bagian");
  const hasil = path.join(tmp, "hasil");
  for (const k of [1, 2]) pelari(["--folder", a, "--bagian", k + "/2", "--hasil", path.join(hasil, "hasil-" + k + ".json")]);
  const g = pelari(["--folder", a, "--gabung", hasil, "--jumlah", "2"]);
  check("gabungan: 2 lulus, 1 gagal, kode 1", g.kode === 1 && /- Lulus: 2\n- Gagal: 1\n/.test(g.ringkasan) && !g.ringkasan.includes("⚠️"), g.ringkasan);
  fs.unlinkSync(path.join(hasil, "hasil-2.json"));
  const h = pelari(["--folder", a, "--gabung", hasil, "--jumlah", "2"]);
  check("bagian yang hilang tampak gagal", h.kode === 1 && h.ringkasan.includes("Bagian 2 GAGAL"), h.ringkasan);
  fs.writeFileSync(path.join(hasil, "hasil-1.json"), JSON.stringify({ bagian: 1, jumlah: 1, commit: "", rencana: ["a1_uji.js", "a3_uji.js"], hasil: [{ nama: "a1_uji.js", lulus: true }], selesai: false }));
  const t = pelari(["--folder", a, "--gabung", hasil, "--jumlah", "1"]);
  check("bagian yang terhenti tampak gagal", t.kode === 1 && t.ringkasan.includes("Bagian 1 GAGAL") && t.ringkasan.includes("`a3_uji.js` (tidak sempat dijalankan)"), t.ringkasan);

  console.log("Workflow");
  const yml = fs.readFileSync(path.join(ROOT, ".github/workflows/uji-semua.yml"), "utf8").replace(/\r/g, "");
  const on = /^on:\n((?:[ \t]+.*\n|\n)+)/m.exec(yml);
  check("pemicu hanya workflow_dispatch", !!on && on[1].trim() === "workflow_dispatch:", on && on[1]);
  check("tidak memakai secrets", !yml.includes("secrets.") && !/secrets:/.test(yml));
  check("izin hanya baca", /^permissions:\n  contents: read\n\n/m.test(yml) && !/:\s*write\b/.test(yml));
  check("main dengan riwayat penuh, 4 bagian, fail-fast mati", /ref: main\n\s+fetch-depth: 0/.test(yml) && yml.includes("bagian: [1, 2, 3, 4]") && yml.includes("fail-fast: false") && yml.includes("--jumlah 4"));
  check("ringkasan selalu jalan", /needs: uji\n\s+if: always\(\)/.test(yml));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log("\n" + (total - fails) + "/" + total + " lulus");
process.exit(fails ? 1 : 0);
