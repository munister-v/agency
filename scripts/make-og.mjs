// Link previews (1200x630), one per language: node scripts/make-og.mjs
// Renders a small page with the site's own fonts and phone pictures in headless Chrome, then saves og/<lang>.jpg
// (and cover.png for the English one). Needs Google Chrome and ImageMagick (magick).
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { LANGS, T } from "./strings.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const css = readFileSync(join(ROOT, "site.css"), "utf8");
const fonts = css.split("\n").filter((l) => l.startsWith("@font-face")).join("\n").replaceAll("url(/fonts/", `url(file://${ROOT}/fonts/`);
const img = (n) => `file://${ROOT}/img/${n}.webp`; // the PNG is a palette one: its gradients would show
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const html = (l) => `<!DOCTYPE html><html lang="${l}"><meta charset="utf-8"><style>
${fonts}
*{box-sizing:border-box;margin:0}
html,body{width:1200px;height:630px;overflow:hidden;background:#fff;font-family:'Nunito',sans-serif;color:#111}
.l{position:absolute;left:68px;top:0;bottom:0;width:590px;display:flex;flex-direction:column;justify-content:center}
.pill{align-self:flex-start;padding:11px 26px;border-radius:999px;background:#000;color:#fff;font:700 19px 'Cousine',monospace;letter-spacing:.2em;text-transform:uppercase}
h1{margin-top:38px;font:400 ${l === "bg" || l === "tr" || l === "pl" || l === "cs" || l === "ro" ? 62 : 70}px/1.04 'Cousine',monospace;letter-spacing:-.05em;text-wrap:balance}
p{margin-top:26px;font:600 27px/1.32 'Nunito',sans-serif;color:#3f74cc;max-width:520px}
.dom{position:absolute;left:68px;bottom:40px;font:400 20px 'Cousine',monospace;color:rgba(17,17,17,.6)}
.r{position:absolute;left:700px;top:0;right:0;bottom:0;background:#0a0a0b;overflow:hidden}
.r:before{content:"";position:absolute;inset:0;background:radial-gradient(60% 55% at 50% 62%,rgba(63,116,204,.55),transparent 72%),radial-gradient(40% 35% at 95% 4%,rgba(255,255,255,.08),transparent 70%)}
.r img{position:absolute;width:auto;filter:drop-shadow(0 24px 36px rgba(0,0,0,.7))}
.a{height:470px;left:-34px;top:118px;transform:rotate(-7deg);filter:brightness(.62) drop-shadow(0 24px 36px rgba(0,0,0,.7))!important}
.c{height:590px;left:108px;top:56px;z-index:2}
.b{height:470px;left:276px;top:118px;transform:rotate(7deg);filter:brightness(.62) drop-shadow(0 24px 36px rgba(0,0,0,.7))!important}
.price{position:absolute;left:50%;transform:translateX(-50%);bottom:24px;z-index:3;white-space:nowrap;padding:9px 18px;border-radius:999px;background:#3f74cc;color:#fff;font:700 18px 'Cousine',monospace;letter-spacing:.04em}
</style><body>
<div class="l"><span class="pill">Munister Agency</span><h1>${esc(T[l].h1)}</h1><p>${esc(T[l].coverLede)}</p></div>
<div class="dom">agency.munister.com</div>
<div class="r"><img class="a" src="${img("epris")}"><img class="b" src="${img("mist")}"><img class="c" src="${img("irpin")}"><span class="price">App Store · Google Play</span></div>
</body></html>`;

mkdirSync(join(ROOT, "og"), { recursive: true });
const tmp = join(tmpdir(), "og-" + process.pid);
mkdirSync(tmp, { recursive: true });
for (const l of LANGS) {
  const page = join(tmp, l + ".html"), png = join(tmp, l + ".png");
  writeFileSync(page, html(l));
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1200,630",
    "--virtual-time-budget=4000", `--screenshot=${png}`, "file://" + page], { stdio: "ignore" });
  execFileSync("magick", [png, "-strip", "-quality", "88", join(ROOT, "og", l + ".jpg")]);
  if (l === "en") execFileSync("magick", [png, "-strip", "-colors", "256", "PNG8:" + join(ROOT, "cover.png")]);
  console.log("og", l);
}
rmSync(tmp, { recursive: true, force: true });
