// The agency site takes its pages, look and counter from bellapp.shop (~/dev/bellapp, the committed files):
//   node scripts/from-bellapp.mjs            pages, pictures, scripts
//   node scripts/from-bellapp.mjs --icons    the M in the new colours, all sizes (Chrome and ImageMagick)
//   node scripts/from-bellapp.mjs --og       link previews in 13 languages (the same tools)
// What stays the agency's own: the name, the M, the address, robots.txt, sitemap.xml, /meridian/, /zenno/, /uk/
// and its place in the counter (site "agency" on api.munister.com/sv).
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), SRC = process.env.BELLAPP || join(ROOT, "..", "bellapp");
const NAME = "Munister Agency", HOST = "https://agency.munister.com", SV = "https://api.munister.com/sv";
const ICON_V = 6, OG_V = 10;
const LANGS = ["", "de", "pl", "es", "it", "fr", "sr", "cs", "ro", "bg", "pt", "nl", "tr"];
const M = "M14 48V16h7l11 16 11-16h7v32h-7V28L32 44 21 28v20z", LIME = "#d9f27e", INK = "#0c1a1d";
const hash = (s) => createHash("md5").update(s).digest("hex").slice(0, 6);
const src = (f) => readFileSync(join(SRC, f), "utf8");
const put = (f, s) => { mkdirSync(dirname(join(ROOT, f)), { recursive: true }); writeFileSync(join(ROOT, f), s); };
// every change must find its place: a silent miss would leave the other site's name or address on the page
const swap = (s, from, to, where) => {
  const hit = typeof from === "string" ? s.includes(from) : new RegExp(from.source, from.flags.replace("g", "")).test(s);
  if (!hit) throw new Error(`${where}: not found: ${from}`);
  return typeof from === "string" ? s.replaceAll(from, to) : s.replace(from, to);
};

if (execFileSync("git", ["-C", SRC, "status", "--porcelain"], { encoding: "utf8" }).trim()) console.warn("! bellapp has uncommitted changes: they are taken too");

// 1. pictures and fonts, byte for byte
const own = /^(deploy\/|og\/|\.gitignore|robots\.txt|sitemap\.xml|cover\.png|favicon|icon-|apple-touch-icon|manifest\.json|404\.html|site\.(css|js)|sv\.js|(\w\w\/)?index\.html)/;
const files = execFileSync("git", ["-C", SRC, "ls-files"], { encoding: "utf8" }).trim().split("\n").filter((f) => !own.test(f));
for (const f of files) { mkdirSync(dirname(join(ROOT, f)), { recursive: true }); copyFileSync(join(SRC, f), join(ROOT, f)); }

// 2. scripts and styles
let siteJs = swap(src("site.js"), "/* Bellapp:", `/* ${NAME}:`, "site.js");
siteJs = swap(siteJs, /"bell_/g, '"ag_', "site.js");
// the word drawn for the fingerprint stays what it was here: with another one everybody known would look new
const svJs = swap(src("sv.js"), 'fillText("Bellapp ', 'fillText("Munister ', "sv.js");
put("site.js", siteJs); put("sv.js", svJs);
put("site.css", swap(src("site.css"), "/* Bellapp:", `/* ${NAME}:`, "site.css"));

// 3. pages
const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="${LIME}"/><path fill="${INK}" d="${M}"/></svg>`;
const icons = (s, w) => swap(s, /(\/(?:favicon[\w-]*\.(?:ico|svg|png)|apple-touch-icon\.png|manifest\.json|icon-[\w-]+\.png))\?v=\w+/g, `$1?v=${ICON_V}`, w);
const clean = (s, w) => { if (/bellapp|\bbell_/i.test(s)) throw new Error(`${w}: the other name is still there: ${/.{30}(bellapp|\bbell_).{30}/i.exec(s)?.[0]}`); return s; };
for (const l of LANGS) {
  const f = (l ? l + "/" : "") + "index.html";
  let s = src(f);
  // open to search, and the main address of these pages: bellapp.shop points here with its rel="canonical"
  if (!s.includes('<meta name="robots" content="index, follow')) throw new Error(`${f}: closed to search`);
  if (!s.includes(`<link rel="canonical" href="${HOST}/${l ? l + "/" : ""}">`)) throw new Error(`${f}: the canonical address is not this page`);
  s = swap(s, /(<a class="logo" href="[^"]*">)<svg.*?<\/svg><span>Bellapp<\/span>/s, `$1${logo}<span>Munister<i> Agency</i></span>`, f);
  s = swap(s, /(<script src="\/sv\.js)\?v=\w+(" data-site=")bellapp(" data-endpoint=")\/sv"/, `$1?v=${hash(svJs)}$2agency$3${SV}"`, f);
  s = swap(s, /(<script src="\/site\.js)\?v=\w+/, `$1?v=${hash(siteJs)}`, f);
  s = swap(s, 'action="/sv/l"', `action="${SV}/l"`, f);
  s = swap(s, 'src="/sv/p.gif?s=bellapp&amp;', `src="${SV}/p.gif?s=agency&amp;`, f);
  s = swap(s, 'name="site" value="bellapp"', 'name="site" value="agency"', f);
  s = swap(s, "https://bellapp.shop", HOST, f);
  s = swap(s, /(\/og\/\w\w\.jpg)\?v=\w+/g, `$1?v=${OG_V}`, f);
  s = swap(s, "Bellapp", NAME, f);
  // the name is longer than on bellapp: between the phone and the wide screen the menu needs the room, and the bar says "Munister"
  s = swap(s, "</head>", '<style>.logo span{white-space:nowrap}.logo i{font-style:normal}@media(min-width:901px) and (max-width:1180px){.logo i{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}}</style>\n</head>', f);
  put(f, clean(icons(s, f), f));
}
put("404.html", clean(icons(swap(src("404.html"), "Bellapp", NAME, "404.html"), "404.html"), "404.html"));
put("manifest.json", clean(icons(swap(swap(src("manifest.json"), '"short_name": "Bellapp"', '"short_name": "Munister"', "manifest"), "Bellapp", NAME, "manifest"), "manifest"), "manifest"));
put("favicon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${NAME}">
  <!-- The agency mark: a drawn M (paths, not text, so it never depends on a font). -->
  <rect width="64" height="64" rx="16" fill="${LIME}"/>
  <path fill="${INK}" d="${M}"/>
</svg>
`);
const alt = LANGS.map((l) => [l === "sr" ? "sr-Latn" : l || "en", l]).concat([["x-default", ""]]).map(([h, l]) => `    <xhtml:link rel="alternate" hreflang="${h}" href="${HOST}/${l ? l + "/" : ""}"/>`).join("\n");
const day = new Date().toISOString().slice(0, 10);
put("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.map((l) => `  <url>\n    <loc>${HOST}/${l ? l + "/" : ""}</loc>\n    <lastmod>${day}</lastmod>\n${alt}\n  </url>`).join("\n")}
</urlset>
`);
console.log(`${LANGS.length} pages, ${files.length} files from bellapp`);

// 4. icons and link previews
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const tmp = join(tmpdir(), "agency-" + process.pid);
const shot = (html, name, w, h) => {
  mkdirSync(tmp, { recursive: true });
  const page = join(tmp, name + ".html"), png = join(tmp, name + ".png");
  writeFileSync(page, html);
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", "--force-device-scale-factor=1", `--user-data-dir=${join(tmp, "profile")}`,
    `--window-size=${w},${h}`, "--default-background-color=00000000", "--virtual-time-budget=4000", `--screenshot=${png}`, "file://" + page], { stdio: "ignore" });
  return png;
};
const magick = (...a) => execFileSync("magick", a);
if (process.argv.includes("--icons")) {
  const mark = (rx, k) => `<!DOCTYPE html><style>*{margin:0}svg{display:block;width:1024px;height:1024px}</style><svg viewBox="0 0 64 64"><rect width="64" height="64" rx="${rx}" fill="${LIME}"/><path fill="${INK}" transform="translate(${32 - 32 * k} ${32 - 32 * k}) scale(${k})" d="${M}"/></svg>`;
  const round = shot(mark(16, 1), "round", 1024, 1024), full = shot(mark(0, 0.92), "full", 1024, 1024), safe = shot(mark(0, 0.74), "safe", 1024, 1024);
  const out = (from, size, name) => magick(from, "-resize", `${size}x${size}`, "-strip", join(ROOT, name));
  out(round, 512, "icon-512.png"); out(round, 192, "icon-192.png"); out(safe, 512, "icon-maskable-512.png"); out(full, 180, "apple-touch-icon.png");
  out(round, 32, "favicon-32x32.png"); out(round, 16, "favicon-16x16.png");
  magick(round, "-define", "icon:auto-resize=48,32,16", join(ROOT, "favicon.ico"));
  console.log("icons");
}
if (process.argv.includes("--og")) {
  const file = (p) => `url(file://${ROOT}/${p})`;
  const fonts = readFileSync(join(ROOT, "index.html"), "utf8").match(/@font-face\{[^}]*Manrope[^}]*\}/g).join("").replace(/url\(\/fonts\//g, `url(file://${ROOT}/fonts/`);
  for (const l of LANGS) {
    const s = readFileSync(join(ROOT, l, "index.html"), "utf8");
    const h1 = /<h1 id="h-top">(.*?)<\/h1>/s.exec(s)[1], lede = /<p class="lede">(.*?)<\/p>/s.exec(s)[1], code = l || "en";
    const size = ["bg", "fr", "ro", "pl", "cs", "nl", "it", "es", "pt"].includes(code) ? 70 : 78;
    const png = shot(`<!DOCTYPE html><html lang="${code}"><meta charset="utf-8"><style>${fonts}
*{box-sizing:border-box;margin:0}html,body{width:1200px;height:630px;overflow:hidden;background:#071315;color:#fff;font-family:'Manrope',sans-serif}
.bg{position:absolute;inset:0;background:linear-gradient(90deg,rgba(7,19,21,.62),rgba(7,19,21,.18) 58%,rgba(7,19,21,0)),${file("img/night/wide.webp")} center 58%/cover}
.bird{position:absolute;left:786px;top:62px;width:350px}.bird img{display:block;width:100%;height:auto}.bird img+img{margin-top:-1px}
.l{position:absolute;left:64px;top:0;bottom:0;width:680px;display:flex;flex-direction:column;justify-content:center}
.b{display:flex;align-items:center;gap:17px;font-size:36px;font-weight:750;letter-spacing:-.045em}.b svg{width:62px;height:62px}
h1{margin-top:38px;font-size:${size}px;line-height:1.05;font-weight:800;letter-spacing:-.055em;text-wrap:balance}h1 span{display:block}.amber{color:#ffc46b}
p{margin-top:28px;font-size:27px;line-height:1.35;font-weight:600;letter-spacing:-.01em}</style>
<div class="bg"></div><div class="bird"><img src="file://${ROOT}/img/heron/y0.webp"><img src="file://${ROOT}/img/heron/body.webp"></div><div class="l"><div class="b">${logo}${NAME}</div><h1>${h1}</h1><p>${lede}</p></div>`, "og-" + code, 1200, 630);
    magick(png, "-background", "#071315", "-flatten", "-strip", "-quality", "88", join(ROOT, "og", code + ".jpg"));
    if (code === "en") magick(png, "-background", "#071315", "-flatten", "-strip", "-colors", "256", "PNG8:" + join(ROOT, "cover.png"));
    console.log("og", code);
  }
}
rmSync(tmp, { recursive: true, force: true });
