/* Membuat assets/daftar.json (P0 5.10 A butir 3): daftar semua berkas di assets/ untuk layar unduhan awal.
 * { files: [{ path, bytes, hash }] }: path dari akar repo, hash = 16 huruf pertama SHA-256 isi berkas.
 * Jalankan dari akar repo setiap kali isi assets/ bertambah, berubah, atau berkurang:
 *   node tests/buat_daftar.js
 */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const LIST = "assets/daftar.json"; // tidak mendaftar dirinya sendiri

function scan(dir) {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const p = dir + "/" + e.name;
    if (e.name.startsWith(".") || p === LIST) return [];
    return e.isDirectory() ? scan(p) : [p];
  });
}

function build() {
  return scan("assets").sort((a, b) => (a < b ? -1 : 1)).map((p) => {
    const data = fs.readFileSync(path.join(ROOT, p));
    return { path: p, bytes: data.length, hash: crypto.createHash("sha256").update(data).digest("hex").slice(0, 16) };
  });
}

module.exports = { build, LIST };

if (require.main === module) {
  const files = build();
  // Satu baris per berkas supaya perubahan mudah dibaca di git.
  fs.writeFileSync(path.join(ROOT, LIST), '{ "files": [\n' + files.map((f) => "  " + JSON.stringify(f)).join(",\n") + "\n] }\n");
  console.log(LIST + ": " + files.length + " berkas, " + files.reduce((n, f) => n + f.bytes, 0) + " byte");
}
