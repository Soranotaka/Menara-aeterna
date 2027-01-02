/* Pelari "Uji semua (akhir gelombang)". Menjalankan tiap *_uji.js satu per satu; satu kegagalan tidak menghentikan yang lain.
 *   node .github/jalankan_semua_uji.js [--folder tests] [--bagian k/n] [--batas menit] [--hasil berkas.json]
 *   node .github/jalankan_semua_uji.js --gabung <folder hasil> --jumlah n [--folder tests]
 * Variabel lingkungan pengganti argumen: UJI_FOLDER, UJI_BAGIAN, UJI_BATAS_MENIT, UJI_HASIL.
 */
"use strict";
const fs = require("fs"), path = require("path");
const { spawn, execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const BARIS_AKHIR = 15, PANJANG_BARIS = 300, SIMPAN = 20000;

function argumen(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i += 2) {
    const nama = argv[i].replace(/^--/, "");
    if (!argv[i].startsWith("--") || !["folder", "bagian", "batas", "hasil", "gabung", "jumlah"].includes(nama) || argv[i + 1] === undefined)
      throw new Error("Argumen tidak dikenal atau tanpa nilai: " + argv[i]);
    a[nama] = argv[i + 1];
  }
  return a;
}

const cariUji = (folder) => fs.readdirSync(folder).filter((f) => f.endsWith("_uji.js") && fs.statSync(path.join(folder, f)).isFile()).sort();

// Bagian k dari n: berkas ke-i masuk bagian (i mod n) + 1, jadi tidak ada yang terlewat atau ganda.
const bagi = (daftar, k, n) => daftar.filter((_, i) => i % n === k - 1);

function commit() {
  try { return execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); }
  catch (e) { return ""; }
}

const ekor = (teks) => teks.replace(/\x1b\[[0-9;]*m/g, "").split(/\r?\n/).filter((b) => b.trim()).slice(-BARIS_AKHIR)
  .map((b) => (b.length > PANJANG_BARIS ? b.slice(0, PANJANG_BARIS) + " …" : b)).join("\n");

function jalankanSatu(berkas, batasMs) {
  return new Promise((selesai) => {
    const env = Object.assign({}, process.env);
    for (const k of ["GITHUB_STEP_SUMMARY", "UJI_FOLDER", "UJI_BAGIAN", "UJI_BATAS_MENIT", "UJI_HASIL"]) delete env[k];
    const mulai = Date.now();
    let keluaran = "", habis = false, sudah = false;
    // detached: uji punya kelompok proses sendiri, sehingga anak prosesnya ikut bisa dihentikan.
    const p = spawn(process.execPath, [berkas], { cwd: ROOT, env, detached: true, stdio: ["ignore", "pipe", "pipe"] });
    const bunuh = () => { try { process.kill(-p.pid, "SIGKILL"); } catch (e) { p.kill("SIGKILL"); } };
    const terima = (d) => { process.stdout.write(d); keluaran = (keluaran + d).slice(-SIMPAN); };
    p.stdout.on("data", terima);
    p.stderr.on("data", terima);
    const jam = setTimeout(() => { habis = true; bunuh(); }, batasMs);
    const akhiri = (kode, sinyal) => {
      if (sudah) return;
      sudah = true;
      clearTimeout(jam);
      p.stdout.destroy();
      p.stderr.destroy();
      const lulus = !habis && kode === 0;
      const sebab = lulus ? "" : habis ? "habis waktu" : kode === null ? "dihentikan (" + sinyal + ")" : "kode keluar " + kode;
      selesai({ lulus, sebab, detik: Math.round((Date.now() - mulai) / 1000), ekor: lulus ? "" : ekor(keluaran) });
    };
    p.on("error", (e) => { keluaran += "\n" + e.message; akhiri(1, null); });
    // Sesudah proses uji keluar, beri waktu sebentar untuk sisa keluaran; sisa anak proses yang menahan pipa dihentikan.
    p.on("exit", (kode, sinyal) => {
      const tunda = setTimeout(() => { bunuh(); akhiri(kode, sinyal); }, 3000);
      p.on("close", () => { clearTimeout(tunda); bunuh(); akhiri(kode, sinyal); });
    });
  });
}

function ringkasan(judul, lulus, gagal, catatan) {
  let t = "## " + judul + "\n\n- Lulus: " + lulus + "\n- Gagal: " + gagal.length + "\n";
  for (const c of catatan) t += "- ⚠️ " + c + "\n";
  if (gagal.length) {
    t += "\n### Uji yang gagal\n\n" + gagal.map((g) => "- `" + g.nama + "` (" + g.sebab + ")").join("\n") + "\n";
    for (const g of gagal) if (g.ekor) t += "\n#### " + g.nama + "\n\n~~~~text\n" + g.ekor + "\n~~~~\n";
  } else if (!catatan.length) t += "\nSemua uji lulus.\n";
  return t;
}

function tulisRingkasan(teks) {
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, teks);
  console.log("\n" + teks);
}

async function jalankan(a, folder) {
  const [k, n] = String(a.bagian || process.env.UJI_BAGIAN || "1/1").split("/").map(Number);
  if (!Number.isInteger(k) || !Number.isInteger(n) || n < 1 || k < 1 || k > n) throw new Error("Bagian harus berbentuk k/n, misalnya 2/4.");
  const menit = Number(a.batas || process.env.UJI_BATAS_MENIT || 30);
  if (!(menit > 0)) throw new Error("Batas waktu harus angka menit lebih dari 0.");
  const semua = cariUji(folder), rencana = bagi(semua, k, n);
  const data = { bagian: k, jumlah: n, commit: commit(), total: semua.length, rencana, hasil: [], selesai: false };
  const berkasHasil = a.hasil || process.env.UJI_HASIL;
  // Disimpan sesudah tiap uji, supaya bagian yang terhenti di tengah tetap melaporkan yang sudah berjalan.
  const simpan = () => { if (berkasHasil) { fs.mkdirSync(path.dirname(path.resolve(berkasHasil)), { recursive: true }); fs.writeFileSync(berkasHasil, JSON.stringify(data)); } };
  simpan();
  for (const nama of rencana) {
    console.log("::group::" + nama);
    const h = await jalankanSatu(path.join(folder, nama), menit * 60000);
    console.log("\n::endgroup::");
    console.log((h.lulus ? "LULUS " : "GAGAL ") + nama + " (" + h.detik + " dtk" + (h.sebab ? ", " + h.sebab : "") + ")");
    data.hasil.push(Object.assign({ nama }, h));
    simpan();
  }
  data.selesai = true;
  simpan();
  const gagal = data.hasil.filter((h) => !h.lulus);
  // Tidak ada satu pun uji ditemukan berarti ada yang salah, bukan "semua lulus".
  const catatan = semua.length ? [] : ["Tidak ada berkas *_uji.js di folder uji."];
  tulisRingkasan(ringkasan("Hasil uji bagian " + k + " dari " + n, data.hasil.length - gagal.length, gagal, catatan));
  return gagal.length || catatan.length ? 1 : 0;
}

function gabung(a, folder) {
  const n = Number(a.jumlah);
  if (!Number.isInteger(n) || n < 1) throw new Error("--jumlah harus bilangan bulat mulai 1.");
  const berkas = [];
  const telusuri = (d) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) telusuri(p); else if (e.name.endsWith(".json")) berkas.push(p);
    }
  };
  telusuri(a.gabung);
  const laporan = new Map(), catatan = [], gagal = [], commits = new Set();
  for (const f of berkas) {
    try { const d = JSON.parse(fs.readFileSync(f, "utf8")); laporan.set(d.bagian, d); }
    catch (e) { catatan.push("Berkas hasil rusak: " + path.basename(f)); }
  }
  let lulus = 0;
  const tercakup = new Set();
  for (let k = 1; k <= n; k++) {
    const d = laporan.get(k);
    if (!d) { catatan.push("Bagian " + k + " GAGAL: tidak mengirim hasil (mati, kehabisan waktu, atau pemasangan gagal). Lihat log bagian itu."); continue; }
    if (d.commit) commits.add(d.commit);
    if (!d.selesai) catatan.push("Bagian " + k + " GAGAL: terhenti sebelum selesai.");
    const ada = new Set();
    for (const h of d.hasil) { ada.add(h.nama); tercakup.add(h.nama); if (h.lulus) lulus++; else gagal.push(h); }
    for (const nama of d.rencana) if (!ada.has(nama)) { tercakup.add(nama); gagal.push({ nama, sebab: "tidak sempat dijalankan", ekor: "" }); }
  }
  const semua = cariUji(folder);
  if (!semua.length) catatan.push("Tidak ada berkas *_uji.js di folder uji.");
  const luput = semua.filter((nama) => !tercakup.has(nama));
  if (luput.length) catatan.push("Belum tercatat dijalankan (" + luput.length + "): " + luput.join(", "));
  if (commits.size > 1) catatan.push("Bagian-bagian menguji versi main yang berbeda (main berubah saat berjalan). Jalankan ulang.");
  gagal.sort((x, y) => x.nama.localeCompare(y.nama));
  const versi = commits.size === 1 ? " (main " + [...commits][0].slice(0, 7) + ")" : "";
  tulisRingkasan(ringkasan("Ringkasan semua uji" + versi, lulus, gagal, catatan));
  return gagal.length || catatan.length ? 1 : 0;
}

async function utama() {
  const a = argumen(process.argv.slice(2));
  const folder = path.resolve(ROOT, a.folder || process.env.UJI_FOLDER || "tests");
  return a.gabung ? gabung(a, folder) : jalankan(a, folder);
}

if (require.main === module) {
  utama().then((kode) => { process.exitCode = kode; }, (e) => { console.error(e.message); process.exitCode = 2; });
}
module.exports = { cariUji, bagi };
