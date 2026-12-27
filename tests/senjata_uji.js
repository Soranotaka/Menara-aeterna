/* Uji otomatis kartu senjata (D103): canEquip, getUsableWeaponTypes, Pasar/Tempa/penilaian, migrasi save, tombol jenis.
 * A-E di Node (Sistem asli); F di browser 360 px.
 * Jalankan dari akar repo:  node tests/senjata_uji.js   (Playwright + Chromium)
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".webp": "image/webp" };
const J = JSON.stringify;
const SAVE = "aeterna_pwa_save_v3";
const results = [];
function check(name, cond, info) {
  results.push({ name, ok: !!cond });
  console.log((cond ? "  LULUS " : "  GAGAL ") + name + (cond || info === undefined ? "" : "  -> " + J(info)));
}
const eq = (name, got, want) => check(name, J(got) === J(want), { got, want });

const store = {};
global.window = global;
global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
require(path.join(ROOT, "js/data_master.js"));
require(path.join(ROOT, "js/sistem.js"));
const D = window.AeternaData, S = window.Sistem;
const mk = (slot, subtype, grade) => S.createGearItem({ slot, subtype, zone: 1, grade: grade || "COMMON" });
const WEAPON = { sora: "sword", toma: "katana", shiori: "rapier", nata: "sword", kensei: "sword" };
const SHIELD = { sora: true, toma: false, shiori: false, nata: true, kensei: true };
const CHARS = Object.keys(WEAPON);

console.log("A. canEquip");
S.newGame();
let before = J(S.state);
CHARS.forEach((id) => {
  const got = ["sword", "rapier", "katana"].map((t) => S.canEquip(id, mk("weapon", t)).ok);
  eq(id + ": sword/rapier/katana", got, ["sword", "rapier", "katana"].map((t) => t === WEAPON[id]));
  eq(id + ": perisai", S.canEquip(id, mk("offhand", "shield")).ok, SHIELD[id]);
  check(id + ": zirah dan aksesori bebas", S.canEquip(id, mk("armor", "armor")).ok && S.canEquip(id, mk("acc", "acc")).ok);
  check(id + ": off_sword ditolak tanpa DUAL_WIELDER", !S.canEquip(id, mk("offhand", "off_sword")).ok);
});
eq("pesan tolak", S.canEquip("toma", mk("weapon", "sword")).message, "Toma hanya memakai katana.");
check("menerima ID gear", S.canEquip("sora", "wpn_z1_c_sword").ok && !S.canEquip("toma", "wpn_z1_c_sword").ok);
check("gear atau tokoh tak dikenal ditolak", !S.canEquip("sora", "tidak_ada").ok && !S.canEquip("x", mk("acc", "acc")).ok && !S.canEquip("sora", null).ok);
check("canEquip tidak mengubah state", J(S.state) === before);
S.state.flags.DUAL_WIELDER = true;
eq("off_sword dengan DUAL_WIELDER: hanya Sora", CHARS.filter((id) => S.canEquip(id, mk("offhand", "off_sword")).ok), ["sora"]);

console.log("B. equipGear");
S.newGame();
S.recruitCompanion("toma");
const bag = () => S.state.inventory.gearBag;
const items = { sword: mk("weapon", "sword"), katana: mk("weapon", "katana"), shield: mk("offhand", "shield"), off: mk("offhand", "off_sword") };
bag().push(items.sword, items.katana, items.shield, items.off);
before = J([S.state.roster, bag()]);
[["toma", "sword"], ["toma", "shield"], ["toma", "off"], ["sora", "katana"], ["sora", "off"]].forEach(([id, k]) => {
  const r = S.equipGear(id, items[k].uid);
  check(id + " + " + k + " ditolak, tas dan equip tetap", !r.ok && r.message && J([S.state.roster, bag()]) === before, r);
});
check("belum direkrut tetap ditolak", !S.equipGear("nata", items.sword.uid).ok);
const oldUid = S.state.roster.toma.equip.weapon.uid;
check("toma + katana berhasil, gear lama masuk tas", S.equipGear("toma", items.katana.uid).ok && S.state.roster.toma.equip.weapon.uid === items.katana.uid && bag().some((g) => g.uid === oldUid) && bag().length === 4);

console.log("C. getUsableWeaponTypes, Pasar, Tempa");
S.newGame();
S.state.world.coins = 999999;
["u", "e", "l"].forEach((k) => S.addMaterial(1, k, 500));
const types = () => S.getUsableWeaponTypes();
const offers = () => S.getShopCatalog().gearOffers;
const shopTypes = (grade) => offers().filter((g) => g.slot === "weapon" && g.grade === grade).map((g) => g.subtype);
const money = () => J([S.state.world.coins, S.state.inventory]);
const tryAll = (t) => [S.buyShopGear("weapon", t, "COMMON"), S.forgeGear({ slot: "weapon", subtype: t, grade: "UNCOMMON" })];
eq("awal: hanya sword", types(), ["sword"]);
const others = J(offers().filter((g) => g.slot !== "weapon"));
["rapier", "katana", "dagger", "mace", "hammer"].forEach((t) => {
  const m = money(), r = tryAll(t);
  check(t + " ditolak Pasar dan Tempa tanpa biaya", r.every((x) => !x.ok && x.message) && money() === m, r);
});
const def = [S.buyShopGear("weapon", undefined, "COMMON"), S.forgeGear({ grade: "UNCOMMON" })];
check("jenis kosong = sword", def.every((r) => r.ok && r.item.subtype === "sword"), def);
[["toma", ["sword", "katana"]], ["shiori", null], ["nata", null], ["kensei", null]].forEach(([id, want]) => {
  S.recruitCompanion(id);
  const got = types();
  check("sesudah " + id + ": Sora dulu, tanpa kembar", got[0] === "sword" && new Set(got).size === got.length && got.includes(WEAPON[id]) && (!want || J(got) === J(want)), got);
  ["COMMON", "UNCOMMON"].forEach((g) => eq("katalog " + g + " mengikuti daftar", shopTypes(g), got));
});
eq("semua direkrut: tiga jenis", types().slice().sort(), ["katana", "rapier", "sword"]);
check("nama tawaran dari getGearName", offers().every((g) => g.previewName === D.helpers.getGearName(1, g.subtype, g.grade)));
eq("perisai, zirah, aksesori di katalog tetap", J(offers().filter((g) => g.slot !== "weapon")), others);
["rapier", "katana"].forEach((t) => {
  bag().length = 0;
  const r = tryAll(t);
  check(t + " diterima sesudah direkrut", r.every((x) => x.ok && x.item.subtype === t && x.spent > 0), r);
});

console.log("D. appraiseItem");
const appraise = (n) => {
  const seen = new Set();
  let ok = 0;
  for (let i = 0; i < n; i++) {
    bag().length = 0;
    const r = S.appraiseItem(S.addUnappraised(1, "RARE").uid);
    if (r.ok) ok++;
    if (r.ok && r.item.slot === "weapon") seen.add(r.item.subtype);
  }
  return { ok, seen: [...seen].sort() };
};
eq("200 kali dengan semua tokoh", appraise(200), { ok: 200, seen: ["katana", "rapier", "sword"] });
S.newGame();
S.state.world.coins = 999999;
eq("200 kali Sora sendiri", appraise(200), { ok: 200, seen: ["sword"] });

console.log("E. Save lama");
S.newGame();
["toma", "shiori", "nata"].forEach((id) => S.recruitCompanion(id));
for (let i = 0; i < 12; i++) bag().push(mk("weapon", i ? "sword" : "dagger"));
const raw = JSON.parse(J(S.state));
const tomaOld = mk("weapon", "sword", "RARE"), soraOld = Object.assign(mk("weapon", "katana", "RARE"), { reinforce: 2 });
soraOld.uid = raw.inventory.gearBag[3].uid; // uid sama dengan isi tas: tidak boleh kembar
raw.roster.toma.equip.weapon = tomaOld;
raw.roster.sora.equip.weapon = soraOld;
raw.roster.shiori.equip.weapon = "wpn_z1_c_sword";
raw.roster.nata.equip.weapon = null;
const acak = { uid: "aneh", baseId: "aneh", name: "Senjata Aneh", slot: "weapon", zone: 1, grade: "COMMON" };
raw.roster.kensei.equip.weapon = acak;
const verify = (label) => {
  const R = S.state.roster, b = bag(), uids = b.map((g) => g.uid);
  check(label + ": 12 isi lama + 3 senjata di tas, uid tidak kembar", b.length === 15 && new Set(uids).size === 15 && b[0].subtype === "dagger", uids);
  check(label + ": senjata lama utuh", b.some((g) => g.uid === tomaOld.uid && g.grade === "RARE" && J(g.uniqueEffect) === J(tomaOld.uniqueEffect)) &&
    b.some((g) => g.subtype === "katana" && g.grade === "RARE" && g.reinforce === 2) && b.some((g) => g.baseId === "wpn_z1_c_sword" && g.uid !== "wpn_z1_c_sword"));
  const t = R.toma.equip.weapon, s = R.shiori.equip.weapon;
  check(label + ": pengganti terpasang", S.canEquip("sora", R.sora.equip.weapon).ok && R.sora.equip.weapon === "wpn_z1_c_sword" &&
    t.subtype === "katana" && t.grade === "UNCOMMON" && t.zone === 1 && s.subtype === "rapier" && s.grade === "UNCOMMON", R);
  check(label + ": slot kosong tetap kosong, jenis tak terbaca dibiarkan", R.nata.equip.weapon === null && R.kensei.equip.weapon.uid === "aneh");
};
store[SAVE] = J(raw);
S.load();
verify("muat");
const first = J([S.state.roster, bag()]);
S.save();
S.load();
eq("muat ulang tidak mengubah apa pun", J([S.state.roster, bag()]), first);
const imp = S.importCode("AET3:" + Buffer.from(J(raw), "utf8").toString("base64"));
check("importCode diterima", imp.ok, imp);
verify("importCode");
const teks = JSON.parse(J(raw));
teks.roster.sora.equip.weapon = "wpn_z1_u_katana";                    // ID dasar yang tidak ada di tas
teks.roster.toma.equip.weapon = teks.inventory.gearBag[5].uid;        // ID teks yang menunjuk isi tas
teks.roster.shiori.equip.weapon = null;
store[SAVE] = J(teks);
S.load();
check("ID teks: katana masuk tas, rujukan ke isi tas tidak digandakan", bag().length === 13 && bag()[12].baseId === "wpn_z1_u_katana" &&
  S.state.roster.sora.equip.weapon === "wpn_z1_c_sword" && S.state.roster.toma.equip.weapon.subtype === "katana", bag().map((g) => g.baseId));

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
      const f = path.join(ROOT, u === "/" ? "index.html" : u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("404"); return; }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve(srv));
  });
}

(async () => {
  console.log("F. Browser 360 px");
  const srv = await startServer(), browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("http://127.0.0.1:" + srv.address().port + "/");
  await page.waitForFunction(() => window.Sistem && window.UI && window.Roaming && window.AeternaData);
  const chips = () => page.$$eval("#forge-weapon-types button", (l) => l.map((b) => b.textContent + (b.classList.contains("on") ? "*" : "")));
  const click = (sel, text) => page.locator(sel, { hasText: text }).first().click();

  await page.evaluate(() => {
    Sistem.newGame();
    Sistem.state.world.coins = 99999;
    ["u", "e", "l"].forEach((k) => Sistem.addMaterial(1, k, 50));
    UI.openPanel("market", "TEMPA");
  });
  eq("Sora sendiri: tanpa tombol jenis", await chips(), []);
  await page.evaluate(() => { ["toma", "shiori"].forEach((id) => Sistem.recruitCompanion(id)); UI.openPanel("market", "TEMPA"); });
  const all = await chips();
  check("tiga tombol jenis, Pedang terpilih", all.length === 3 && all[0] === "Pedang*" && all.includes("Rapier") && all.includes("Katana"), all);
  await click("#forge-weapon-types button", "Katana");
  check("Katana terpilih", (await chips()).includes("Katana*"));
  const fit = await page.evaluate(() => document.documentElement.scrollWidth <= 360 && document.getElementById("market-body").scrollWidth <= document.getElementById("market-body").clientWidth &&
    [...document.querySelectorAll("#forge-weapon-types button")].every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= 360 && r.height >= 44; }));
  check("muat di 360 px", fit);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await click("#market-body li button:not([disabled])", "Tempa");
  eq("Tempa memakai jenis terpilih", await page.evaluate(() => Sistem.state.inventory.gearBag.map((g) => g.subtype)), ["katana"]);
  await click("#market-body .chips button", "Zirah");
  eq("slot lain: tanpa tombol jenis", await chips(), []);
  await click("#market-body li button:not([disabled])", "Tempa");
  eq("Tempa zirah", await page.evaluate(() => Sistem.state.inventory.gearBag.map((g) => g.subtype)), ["katana", "armor"]);
  await click("#market-body .chips button", "Senjata");
  await page.evaluate(() => { Sistem.state.roster.toma.recruited = false; UI.openPanel("market", "TEMPA"); });
  eq("pilihan di luar daftar kembali ke jenis pertama", await chips(), ["Pedang*", "Rapier"]);

  const rows = await page.evaluate(() => {
    Sistem.state.roster.toma.recruited = true;
    UI.openPanel("market", "PASAR");
    return [...document.querySelectorAll("#market-body li small")].map((x) => x.textContent);
  });
  check("Pasar: baris senjata menampilkan jenis", ["Pedang", "Rapier", "Katana"].every((t) => rows.includes("COMMON · " + t)) && !rows.some((t) => / · weapon$/.test(t)), rows);
  await page.evaluate(() => { UI.openPanel("gear"); });
  // Sejak RU-1: pilih barang di petak Tas, tekan Pakai. Ada companion = kotak "Dipakai siapa?" (alasan tolak di tombolnya); hanya Sora = toast.
  const wear = async () => {
    await page.evaluate(() => { const g = Sistem.state.inventory.gearBag.find((x) => x.subtype === "katana"); document.querySelector('#gear-bag .slot[data-key*="' + g.uid + '"]').click(); });
    await page.locator("#bag-detail button", { hasText: "Pakai" }).click();
  };
  await wear();
  eq("Tas: alasan tolak tampil di pilihan Sora, tombolnya mati", await page.evaluate(() => { const b = document.querySelector("#who-box [data-char=sora]"); return [b.disabled, b.innerText.includes("Sora hanya memakai pedang.")]; }), [true, true]);
  await page.locator("#who-box button", { hasText: "Batal" }).click();
  await page.evaluate(() => { ["toma", "shiori"].forEach((id) => { Sistem.state.roster[id].recruited = false; }); document.getElementById("toast-root").innerHTML = ""; UI.openPanel("gear"); });
  await wear();
  check("Tas: pesan tolak tampil lewat toast", (await page.locator("#toast-root").innerText()).includes("Sora hanya memakai pedang."), await page.evaluate(() => [document.getElementById("toast-root").textContent, !!document.getElementById("who-box"), Sistem.getPartyCandidates(), document.getElementById("bag-detail").textContent]));
  eq("tanpa error konsol", errors, []);

  await browser.close();
  srv.close();
  const bad = results.filter((r) => !r.ok).length;
  console.log("\nHasil: " + (results.length - bad) + "/" + results.length + " lulus");
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
