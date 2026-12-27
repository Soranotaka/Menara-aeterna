// Alat kecil bersama untuk berkas uji.
// Versi: tiap kartu menaikkan BUILD dan tidak pernah menurunkannya, jadi uji sebuah kartu memeriksa "BUILD sah dan tidak
// lebih rendah dari BUILD kartu itu", bukan angka yang langsung usang di kartu berikutnya.
const fs = require("fs"), path = require("path");
const sw = fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8");
const builds = [...sw.matchAll(/^const BUILD = "v3\.13-(\d+)";$/gm)];
const assets = [...sw.matchAll(/^const ASSET_VERSION = (\d+);$/gm)];
exports.BUILD_N = builds.length === 1 ? Number(builds[0][1]) : NaN;
exports.BUILD = "v3.13-" + exports.BUILD_N;
exports.ASSET_VERSION = assets.length === 1 ? Number(assets[0][1]) : NaN;
exports.ASSET_CACHE = "aeterna-assets-v" + exports.ASSET_VERSION;
exports.buildMin = (n) => exports.BUILD_N >= n;
exports.assetMin = (n) => exports.ASSET_VERSION >= n;

// Uji yang menggerakkan Sora dengan mengetuk peta: kendali "TAP" (bawaan game sekarang joystick) dan tanpa tutorial (diuji
// tersendiri di tutorial_uji.js), bila uji tidak menulis pengaturan sendiri.
// target = page atau context; panggil sebelum halaman dibuka.
exports.kendaliKetuk = (target) => target.addInitScript(() => {
  if (!localStorage.getItem("aeterna_pwa_settings")) localStorage.setItem("aeterna_pwa_settings", JSON.stringify({ moveControl: "TAP", tutorial: false }));
});
