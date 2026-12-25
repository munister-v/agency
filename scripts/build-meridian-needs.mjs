// The matrix on /meridian/: its words, weights and rows, taken from the program, and a check that the page counts as the program does.
// node scripts/build-meridian-needs.mjs <folder of the program>
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const root = path.resolve(process.argv[2]), out = path.join(import.meta.dirname, "../meridian"), load = (f) => import(path.join(root, f));
const { GROUPS, OFFERS, PRIORITY, wordOf } = await load("web/needs-text.js"), { matrix, WANT } = await load("lib/needs.mjs"), { SPHERES } = await load("lib/places.mjs"), { scoreOf } = await import(path.join(out, "score.js"));
const src = fs.readFileSync(path.join(root, "lib/needs.mjs"), "utf8"), take = (k) => { const m = new RegExp(`(?:const |, )${k} = ([{[][\\s\\S]*?[}\\]])(?:;|, [A-Z]+ = )`).exec(src); if (!m) throw new Error("no " + k); return new Function("return " + m[1])(); };
const M = { weight: take("WEIGHT"), fit: take("FIT"), pull: take("PULL"), state: take("STATE"), fault: take("FAULT"), age: take("AGE"), craft: take("CRAFT"), work: take("WORK"), only: { nobook: WANT.book, noshop: WANT.shop, nomenu: WANT.menu, nolangs: WANT.langs }, levels: PRIORITY.map(([k, t, , n]) => [k, t, n]) };

// ---- the page against the program: the same signs, spheres and contacts must give the same number and the same reasons
const db = new DatabaseSync(":memory:"), { score, why } = matrix();
db.function("regexp", { deterministic: true }, (re, s) => Number(new RegExp(re, "i").test(String(s ?? ""))));
db.exec("CREATE TABLE contacts (id INTEGER PRIMARY KEY, name, sphere, kind, domain, status, phone, email, social, why, traits, flaws, platform, chain, need, needs)");
const pick = (l) => l[Math.floor(Math.random() * l.length)], some = (l, p) => l.filter(() => Math.random() < p), spheres = [...Object.keys(SPHERES), ""], N = 4000;
const add = db.prepare("INSERT INTO contacts VALUES (?, 'Moser', ?, '', ?, ?, ?, ?, ?, '', ?, ?, ?, ?, NULL, NULL)"), want = [];
for (let i = 0; i < N; i++) {
  const sphere = pick(spheres), state = Math.random() < 0.35 ? pick(M.state) : "", on = new Set([...some(M.age, 0.35), ...some(M.fault, 0.25), ...some(M.craft, 0.3), ...some(M.work, 0.4)]), none = ["page", "nosite", "guess"].includes(state), dir = state === "dir", net = Math.random() < 0.2;
  if (on.has("ancient")) on.delete("stale"); if (on.has("free")) on.delete("maker");
  if (state) on.add(state);
  let good = Math.random() < 0.6, phone = Math.random() < 0.7; if (on.has("mail") && !good) good = true;
  const T = { taken: "taken,", dir: "dir,", gone: "", stub: "stub,", down: "", cert: "" }, open = !state || ["stub", "dir", "taken"].includes(state), w = M.only, off = (k, t) => (on.has(k) && (!w[k] || w[k].includes(sphere)) ? "" : t + ",");
  const traits = none ? (state === "guess" ? null : ",sought,") : state === "gone" ? ",gone," : state === "down" ? ",down:503," : state === "cert" ? ",cert," : `,ok,${T[state] || ""}${on.has("old") ? "old," : ""}${on.has("nodesc") ? "nodesc," : ""}${on.has("thin") ? "thin," : ""}${off("nobook", "book")}${off("noshop", "shop")}${off("nomenu", "menu")}${off("nowrite", "write")}${off("nolangs", "langs")}${on.has("notel") ? "num," : ""}${on.has("noindex") ? "noindex," : ""}${on.has("half") ? "half:www.a.at," : ""}${on.has("broken") ? "broken:/a," : ""}${on.has("ancient") ? "since:2001," : on.has("stale") ? `since:${new Date().getFullYear() - 5},` : ""}deep:3,`;
  add.run(i, sphere, none ? "" : dir ? "facebook.com" : on.has("free") ? `f${i}.jimdo.com` : `f${i}.at`, good ? "OK" : "NO_EMAIL", phone ? "+43 1" : "", on.has("mail") ? "a@gmail.com" : "office@f.at", state === "page" ? "https://facebook.com/moser" : "", traits, [on.has("mobile") && "не для телефона", on.has("https") && "нет https"].filter(Boolean).join(), on.has("maker") && !none ? "Jimdo" : "", net ? 1 : 0);
  want.push(scoreOf(M, on, sphere, phone && good ? 1.1 : phone || good ? 1 : 0.4, net));
}
db.exec(`UPDATE contacts SET (need, needs) = (${score}, ${why})`);
let bad = 0;
for (const r of db.prepare("SELECT id, need, needs, sphere, traits FROM contacts ORDER BY id").all()) { const w = want[r.id], a = r.needs.split(",").filter(Boolean).map((x) => x.split(":")[0]).join(), b = w.why.join(); if ((r.need !== w.score || a !== b) && bad++ < 5) console.log("differs", { ...r }, w); }
if (bad) throw new Error(`${bad} of ${N} differ from the program`);

// ---- the files
const copy = (f, t) => fs.writeFileSync(path.join(out, f), t);
copy("needs-text.js", fs.readFileSync(path.join(root, "web/needs-text.js"), "utf8"));
copy("needs-why.js", fs.readFileSync(path.join(root, "web/needs-why.js"), "utf8"));
copy("needs.json", JSON.stringify(M));

const START = ["noindex", "nobook", "nolangs", "nodesc"], esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;"), CAP = ["самый сильный", "до 50", "до 70", "до 25", "до 34"], ORDER = [0, 3, 1, 2, 4], top = Math.max(...Object.values(M.weight));
const first = scoreOf(M, new Set(START), "Гостиницы"), rows = ORDER.map((i) => [i, ...GROUPS[i]]).map(([i, name, keys]) => `      <fieldset>
        <legend>${esc(name)}<span>${CAP[i]}</span></legend>
${keys.map((k) => `        <label style="--w:${Math.round((M.weight[k] / top) * 100)}%"><input type="checkbox" value="${k}"${START.includes(k) ? " checked" : ""}><span>${esc(wordOf(k))}</span><b>${M.weight[k]}</b></label>`).join("\n")}
      </fieldset>`).join("\n");
if (GROUPS.length !== CAP.length) throw new Error("another number of groups: look at CAP");
if (PRIORITY.map((p) => p[3]).join() !== "60,40,22") throw new Error("other levels: look at the scale in index.html");
const page = path.join(out, "index.html"), html = fs.readFileSync(page, "utf8"), put = (h, k, t) => { const re = new RegExp(`(<!-- ${k} -->)[\\s\\S]*?(\\s*<!-- /${k} -->)`); if (!re.test(h)) throw new Error("no place for " + k); return h.replace(re, (_, a, b) => `${a}\n${t}${b}`); };
fs.writeFileSync(page, put(put(html, "signs", rows), "spheres", Object.keys(SPHERES).map((s) => `          <option${s === "Гостиницы" ? " selected" : ""}>${esc(s)}</option>`).join("\n") + `\n          <option value="">Другая</option>`));
console.log(`${N} random companies counted alike; the page starts with ${first.score}, ${Object.keys(M.weight).length} signs, ${OFFERS.length} kinds of work`);
