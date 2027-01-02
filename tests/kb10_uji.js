/* Uji kartu KB-10: material langka (L) berlaku sampai dua zona berikutnya (P0 r1, Bab 9.2c butir 5).
 * Jalankan dari akar repo:  node tests/kb10_uji.js
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webp": "image/webp", ".png": "image/png", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".mp4": "video/mp4"
};
const J = JSON.stringify;
const EXPECTED_DESC = "Material langka dari Zona 1. Simpan untuk tempaan istimewa di zona yang lebih tinggi.";
let total = 0, fails = 0;

function check(name, ok, info) {
  total++;
  if (!ok) fails++;
  console.log((ok ? "  LULUS " : "  GAGAL ") + name + (ok || info === undefined ? "" : "  -> " + J(info)));
}

function serve() {
  const srv = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html"));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(r);
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok(srv)));
}

(async () => {
  const srv = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, serviceWorkers: "block" });
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text() + " " + (m.location().url || "")); });
    page.on("pageerror", (e) => errors.push(String(e)));

    await page.goto("http://127.0.0.1:" + srv.address().port + "/index.html");
    await page.waitForFunction(() => window.Sistem && window.AeternaData);

    const res = await page.evaluate(() => {
      const S = Sistem, D = AeternaData, need = D.GEAR_GRADES.EPIC.materials;
      const setup = (z, mats) => {
        S.newGame("STANDARD");
        const st = S.state;
        st.world.locationType = "TOWN";
        st.world.zone = z;
        st.world.coins = 1e6;
        st.flags.AKANE_ACTIVE = true;
        st.inventory.gearBag.length = 0;
        st.inventory.materials = Object.assign({
          mat_z1_u: 0, mat_z1_e: 0, mat_z1_l: 0,
          mat_z2_u: 0, mat_z2_e: 0, mat_z2_l: 0,
          mat_z3_u: 0, mat_z3_e: 0, mat_z3_l: 0,
          mat_z4_u: 0, mat_z4_e: 0, mat_z4_l: 0
        }, mats || {});
        return st;
      };

      const out = { need };

      // 1. Zona 3 bisa menempa Epic dengan L Zona 1.
      {
        const st = setup(3, { mat_z3_u: need.U, mat_z3_e: need.E, mat_z1_l: need.L });
        const chk = S.canForgeGear("EPIC", 3, true);
        const r = S.forgeGear({ grade: "EPIC", slot: "armor", subtype: "armor", zone: 3 });
        out.z3WithZ1 = {
          canOk: chk.ok,
          forgeOk: r.ok,
          uses: chk.ok ? chk.uses : null,
          leftZ1L: st.inventory.materials.mat_z1_l
        };
      }

      // 2. Bila L Zona 1, 2, dan 3 tersedia di Zona 3, yang dipakai lebih dulu Zona 1, lalu Zona 2.
      {
        const st = setup(3, {
          mat_z3_u: need.U * 2, mat_z3_e: need.E * 2,
          mat_z1_l: need.L, mat_z2_l: need.L, mat_z3_l: need.L
        });
        const r1 = S.forgeGear({ grade: "EPIC", slot: "armor", subtype: "armor", zone: 3 });
        const after1 = [st.inventory.materials.mat_z1_l, st.inventory.materials.mat_z2_l, st.inventory.materials.mat_z3_l];
        const r2 = S.forgeGear({ grade: "EPIC", slot: "armor", subtype: "armor", zone: 3 });
        const after2 = [st.inventory.materials.mat_z1_l, st.inventory.materials.mat_z2_l, st.inventory.materials.mat_z3_l];
        out.priority = { r1: r1.ok, after1, r2: r2.ok, after2 };
      }

      // 3. Zona 4 menolak L Zona 1, tetapi menerima L Zona 2.
      {
        const st1 = setup(4, { mat_z4_u: need.U, mat_z4_e: need.E, mat_z1_l: 5 });
        const rej = S.forgeGear({ grade: "EPIC", slot: "armor", subtype: "armor", zone: 4 });
        const leftRej = st1.inventory.materials.mat_z1_l;

        const st2 = setup(4, { mat_z4_u: need.U, mat_z4_e: need.E, mat_z2_l: need.L });
        const acc = S.forgeGear({ grade: "EPIC", slot: "armor", subtype: "armor", zone: 4 });
        const leftAcc = st2.inventory.materials.mat_z2_l;
        out.z4 = { rejOk: rej.ok, leftRej, accOk: acc.ok, leftAcc };
      }

      // 4. Zona 1 dan Zona 2 tidak menghitung L Zona 1 dua kali (butuh 2, punya 1 -> ditolak & jumlah tidak berubah).
      {
        const origMin = D.GEAR_GRADES.EPIC.minZone;
        const origL = D.GEAR_GRADES.EPIC.materials.L;
        try {
          D.GEAR_GRADES.EPIC.minZone = 1;
          D.GEAR_GRADES.EPIC.materials.L = 2;

          const st1 = setup(1, { mat_z1_u: need.U, mat_z1_e: need.E, mat_z1_l: 1 });
          const chk1 = S.canForgeGear("EPIC", 1, true);
          const r1 = S.forgeGear({ grade: "EPIC", slot: "armor", subtype: "armor", zone: 1 });
          const left1 = st1.inventory.materials.mat_z1_l;

          const st2 = setup(2, { mat_z2_u: need.U, mat_z2_e: need.E, mat_z1_l: 1, mat_z2_l: 0 });
          const chk2 = S.canForgeGear("EPIC", 2, true);
          const r2 = S.forgeGear({ grade: "EPIC", slot: "armor", subtype: "armor", zone: 2 });
          const left2 = st2.inventory.materials.mat_z1_l;

          out.noDouble = {
            z1: { canOk: chk1.ok, forgeOk: r1.ok, left: left1, reason: chk1.reason },
            z2: { canOk: chk2.ok, forgeOk: r2.ok, left: left2, reason: chk2.reason }
          };
        } finally {
          D.GEAR_GRADES.EPIC.minZone = origMin;
          D.GEAR_GRADES.EPIC.materials.L = origL;
        }
      }

      // 5. U dan E dari zona lain tetap ditolak.
      {
        setup(3, { mat_z1_u: 99, mat_z2_u: 99, mat_z3_u: 0, mat_z3_e: need.E, mat_z3_l: need.L });
        const noU = S.forgeGear({ grade: "EPIC", slot: "armor", subtype: "armor", zone: 3 });

        setup(3, { mat_z3_u: need.U, mat_z1_e: 99, mat_z2_e: 99, mat_z3_e: 0, mat_z3_l: need.L });
        const noE = S.forgeGear({ grade: "EPIC", slot: "armor", subtype: "armor", zone: 3 });

        out.ueStrict = { noU: noU.ok, noE: noE.ok };
      }

      // 6. Pesan "Material kurang" di Zona 3 menyebut nama L Zona 2 dan Zona 1.
      {
        setup(3, { mat_z3_u: need.U, mat_z3_e: need.E });
        const chk = S.canForgeGear("EPIC", 3, true);
        out.msgZ3 = {
          ok: chk.ok,
          reason: chk.reason,
          nameL1: D.helpers.getMaterialName("mat_z1_l"),
          nameL2: D.helpers.getMaterialName("mat_z2_l")
        };
      }

      // 7. Keterangan mat_z1_l.
      out.desc = D.CODEX.materials.mat_z1_l;

      return out;
    });

    check(
      "Zona 3 bisa menempa Epic dengan L Zona 1",
      res.z3WithZ1.canOk && res.z3WithZ1.forgeOk && res.z3WithZ1.leftZ1L === 0,
      res.z3WithZ1
    );
    check(
      "Bila L Zona 1, 2, dan 3 tersedia, dipakai lebih dulu Zona 1 lalu Zona 2",
      res.priority.r1 && J(res.priority.after1) === J([0, res.need.L, res.need.L]) &&
      res.priority.r2 && J(res.priority.after2) === J([0, 0, res.need.L]),
      res.priority
    );
    check(
      "Zona 4 menolak L Zona 1, tetapi menerima L Zona 2",
      !res.z4.rejOk && res.z4.leftRej === 5 && res.z4.accOk && res.z4.leftAcc === 0,
      res.z4
    );
    check(
      "Zona 1 dan Zona 2 tidak menghitung L Zona 1 dua kali (ditolak, material tidak berubah; Zona 1 tanpa tambahan zona bawah)",
      !res.noDouble.z1.canOk && !res.noDouble.z1.forgeOk && res.noDouble.z1.left === 1 &&
      !/juga bisa dipakai/.test(res.noDouble.z1.reason) &&
      !res.noDouble.z2.canOk && !res.noDouble.z2.forgeOk && res.noDouble.z2.left === 1,
      res.noDouble
    );
    check(
      "U dan E dari zona lain tetap ditolak",
      !res.ueStrict.noU && !res.ueStrict.noE,
      res.ueStrict
    );
    check(
      "Pesan Material kurang di Zona 3 menyebut nama L Zona 2 dan Zona 1",
      !res.msgZ3.ok && /Material kurang/.test(res.msgZ3.reason) &&
      res.msgZ3.reason.includes(res.msgZ3.nameL1) && res.msgZ3.reason.includes(res.msgZ3.nameL2),
      res.msgZ3
    );
    check(
      "Keterangan mat_z1_l sama persis dengan aturan KB-10",
      res.desc === EXPECTED_DESC,
      res.desc
    );
    check("tanpa galat konsol/halaman", errors.length === 0, errors);
  } finally {
    await browser.close();
    srv.close();
  }

  console.log("Ringkasan KB-10: " + (total - fails) + "/" + total + " lulus.");
  process.exit(fails ? 1 : 0);
})();
