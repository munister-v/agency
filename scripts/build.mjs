// Builds agency.munister.com: one page per language from scripts/strings.mjs.
//   node scripts/build.mjs
// Writes index.html (English) and one folder per other language (de/, pl/, ... tr/) with index.html, plus sitemap.xml.
import { writeFileSync, mkdirSync, statSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LANGS, NAMES, LOCALE, APPS, T } from "./strings.mjs";
import { FX, SERVICES, BUDGETS, WHENS, VIAS } from "./strings-form.mjs";

// Serbian is written in Latin script here: say so in hreflang and lang
const HL = (x) => (x === "sr" ? "sr-Latn" : x);

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://agency.munister.com";
const SV = process.env.SV || "https://api.munister.com/sv"; // visit counter and briefs (VPS, munister-pulse)
const MAIL = "munister@outlook.com";

// cache-busting stamp from the file's own change time
const v = (f) => Math.floor(statSync(join(ROOT, f)).mtimeMs / 1000).toString(36);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// payments: what each chip shows. A drawn mark where we have one (simple-icons, CC0), otherwise the name set in type.
const PAY = {
  applepay: { name: "Apple Pay", svg: "applepay", h: 21 },
  googlepay: { name: "Google Pay", svg: "googlepay", h: 21 },
  stripe: { name: "Stripe", svg: "stripe", text: "Stripe", h: 20 },
  paypal: { name: "PayPal", svg: "paypal", text: "PayPal", h: 20 },
  liqpay: { name: "LiqPay", text: "LiqPay" },
  wayforpay: { name: "WayForPay", text: "WayForPay" },
  fondy: { name: "Fondy", text: "Fondy" },
  monobank: { name: "monobank", text: "monobank" },
  privatbank: { name: "PrivatBank", text: "PrivatBank" },
  visa: { name: "Visa", svg: "visa", h: 15 },
  mastercard: { name: "Mastercard", svg: "mastercard", text: "Mastercard", h: 22 },
  revolut: { name: "Revolut", svg: "revolut", text: "Revolut", h: 18 },
  wise: { name: "Wise", svg: "wise", text: "Wise", h: 16 },
  n26: { name: "N26", svg: "n26", h: 15 },
  monzo: { name: "Monzo", svg: "monzo", text: "Monzo", h: 20 },
  hsbc: { name: "HSBC", svg: "hsbc", text: "HSBC", h: 17 },
  deutschebank: { name: "Deutsche Bank", svg: "deutschebank", text: "Deutsche Bank", h: 18 },
};
const PAY_GROUPS = [["applepay", "googlepay"], ["stripe", "paypal", "visa", "mastercard"], ["liqpay", "wayforpay", "fondy"], ["monobank", "privatbank"], ["revolut", "wise", "n26", "monzo", "hsbc", "deutschebank"]];
// browser languages we send to a close relative we have a page for
const NEAR = { sk: "cs", hr: "sr", bs: "sr", me: "sr", mo: "ro", mk: "bg", ca: "es", gl: "pt" };
const path = (l) => (l === "en" ? "/" : `/${l}/`);

// Browsers before 2020 (iOS 13 and older, old Android) cannot show WebP. Every WebP picture gets a <picture> with a PNG
// (phone screens) or JPEG (portraits) of the same name for them; the others still take the WebP.
// the copy-protection script is a kilobyte: inline, it costs no request and does not hold up the page
const PROTECT = readFileSync(join(ROOT, "site-protection.js"), "utf8").replace(/\/\/[^\n]*\n/g, "\n").replace(/\n\s*/g, "\n").trim();

function legacyPictures(html) {
  return html.replace(/<img ([^>]*?)src="([^"]+)\.webp(\?v=\d+)"([^>]*)>/g, (m, pre, base, v, post) => {
    const attrs = pre + post;
    const srcset = (attrs.match(/srcset="([^"]*)"/) || [])[1];
    const sizes = (attrs.match(/sizes="([^"]*)"/) || [])[1];
    const rest = attrs.replace(/srcset="[^"]*"\s*/, "").replace(/sizes="[^"]*"\s*/, "").trim();
    const avatar = base.startsWith("/avatars/");
    const fallback = avatar ? `${base}.jpg${v}` : `${base.replace(/-\d+$/, "")}-560.png${v}`;
    const set = srcset || `${base}.webp${v}`;
    return `<picture><source type="image/webp" srcset="${set}"${sizes ? ` sizes="${sizes}"` : ""}><img ${rest} src="${fallback}"></picture>`;
  });
}

function page(l) {
  const t = T[l];
  const fx = FX[l];
  const url = SITE + path(l);
  const alt = LANGS.map((x) => `<link rel="alternate" hreflang="${HL(x)}" href="${SITE}${path(x)}">`).join("\n") +
    `\n<link rel="alternate" hreflang="x-default" href="${SITE}/">`;
  const ld = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: "Munister Agency",
    url,
    description: t.desc,
    email: MAIL,
    inLanguage: HL(l),
    areaServed: ["EU", "UA", "US"],
    makesOffer: [
      {
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: t.h1 },
        priceSpecification: { "@type": "PriceSpecification", minPrice: 400, priceCurrency: "EUR" },
      },
      ...t.serv.map(([name, text]) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name, description: text } })),
    ],
  };
  const langMenu = LANGS.map((x) =>
    `<li><a href="${path(x)}" hreflang="${HL(x)}" lang="${HL(x)}" data-lang="${x}"${x === l ? ' aria-current="page"' : ""}>${NAMES[x]}<span>${x.toUpperCase()}</span></a></li>`).join("");
  const langFoot = LANGS.map((x) =>
    `<a href="${path(x)}" hreflang="${HL(x)}" lang="${HL(x)}" data-lang="${x}"${x === l ? ' aria-current="page"' : ""}>${x.toUpperCase()}</a>`).join("");
  const facts = t.facts.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("");
  const apps = APPS.map((a) => {
    const [k, line] = t.apps[a.id];
    return `<li class="app app--${a.id}"><a href="${a.url}" target="_blank" rel="noopener" data-sv="app:${a.id}"><figure><img src="/img/${a.id}-380.webp?v=${a.v || 5}" srcset="/img/${a.id}-380.webp?v=${a.v || 5} 380w, /img/${a.id}-560.webp?v=${a.v || 5} 560w, /img/${a.id}.webp?v=${a.v || 5} 760w" sizes="(max-width:640px) 70vw, (max-width:1100px) 34vw, 380px" alt="${esc(a.name)}" width="760" height="1526" loading="lazy" decoding="async"></figure><span class="k">${esc(k)}</span><b>${esc(a.name)}</b><p>${esc(line)}</p><span class="st"><img src="/img/app-store.svg" alt="${esc(t.store)}" width="120" height="40" loading="lazy" decoding="async"></span></a></li>`;
  }).join("");
  const chip = (id) => {
    const c = PAY[id];
    const inner = (c.svg ? `<img src="/img/pay/${c.svg}.svg" alt="" height="${c.h || 20}" decoding="async">` : "") + (c.text ? `<span>${esc(c.text)}</span>` : "");
    return `<li class="chip chip--${id}"${c.svg && !c.text ? ` role="img" aria-label="${esc(c.name)}"` : ""}>${inner}</li>`;
  };
  const pays = t.pay.map(([k, line], i) =>
    `<li><h3>${esc(k)}</h3><ul class="chips" aria-label="${esc(k)}">${PAY_GROUPS[i].map(chip).join("")}</ul><p>${esc(line)}</p></li>`).join("");
  const servs = t.serv.map(([h, p], i) => `<li><i>0${i + 1}</i><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");
  const steps = t.steps.map(([h, p], i) => `<li><i>0${i + 1}</i><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");
  // On the English root only: a first visit from a browser set to one of our other languages goes there,
  // unless the visitor has picked a language before (kept in localStorage by site.js).
  const pick = l === "en" ? `<script>(function(){try{if(localStorage.getItem("lang")||location.search)return;var L=${JSON.stringify(LANGS.filter((x) => x !== "en"))},M=${JSON.stringify(NEAR)},n=(navigator.languages||[navigator.language||""]);for(var i=0;i<n.length;i++){var c=String(n[i]).slice(0,2).toLowerCase();if(c==="en")return;c=M[c]||c;if(L.indexOf(c)>-1){try{sessionStorage.setItem("svref",document.referrer)}catch(e){}location.replace("/"+c+"/"+location.hash);return}}}catch(e){}})();</script>\n` : "";

  return `<!DOCTYPE html>
<html lang="${HL(l)}" prefix="og: https://ogp.me/ns#">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
${pick}<script>${PROTECT}</script>
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.desc)}">
<meta name="robots" content="noindex, nofollow, noarchive, nosnippet">
<link rel="canonical" href="${url}">
${alt}
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(t.title)}">
<meta property="og:description" content="${esc(t.desc)}">
<meta property="og:image" content="${SITE}/og/${l}.jpg?v=7">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(t.h1)}">
<meta property="og:locale" content="${LOCALE[l]}">
${LANGS.filter((x) => x !== l).map((x) => `<meta property="og:locale:alternate" content="${LOCALE[x]}">`).join("\n")}
<meta property="og:site_name" content="Munister Agency">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(t.title)}">
<meta name="twitter:description" content="${esc(t.desc)}">
<meta name="twitter:image" content="${SITE}/og/${l}.jpg?v=7">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/favicon.ico?v=5" sizes="48x48">
<link rel="icon" href="/favicon.svg?v=5" type="image/svg+xml">
<link rel="icon" href="/favicon-32x32.png?v=5" type="image/png" sizes="32x32">
<link rel="icon" href="/favicon-16x16.png?v=5" type="image/png" sizes="16x16">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=5" sizes="180x180">
<link rel="manifest" href="/manifest.json?v=5">
<link rel="preload" href="/fonts/cousine-400-${l === "bg" ? "cyrillic" : "latin"}.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/nunito-${l === "bg" ? "cyrillic" : "latin"}.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" as="image" type="image/webp" href="/img/irpin-560.webp?v=6" imagesrcset="/img/irpin-560.webp?v=6 560w, /img/irpin.webp?v=6 760w" imagesizes="(max-width:760px) 70vw, 400px" fetchpriority="high">
<link rel="stylesheet" href="/site.css?v=${v("site.css")}">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script src="/sv.js?v=${v("sv.js")}" data-site="agency" data-endpoint="${SV}" defer></script>
<script src="/site.js?v=${v("site.js")}" defer></script>
</head>
<body>
<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="head">
  <a class="wordmark" href="${path(l)}">Munister Agency</a>
  <details class="lang">
    <summary data-sv="menu:lang" aria-label="${esc(t.langLabel)}: ${NAMES[l]}">${l.toUpperCase()}</summary>
    <ul>${langMenu}</ul>
  </details>
</header>
<main id="main">

<section class="spread cover" id="top" data-sec="cover" aria-labelledby="h-top">
  <div class="pg tp">
    <div class="ctop"><span class="a">MUNISTER</span><span>iOS · Android</span></div>
    <h1 id="h-top">${esc(t.h1)}</h1>
    <p class="lede">${esc(t.coverLede)}</p>
    <div class="go"><a class="bt bt--solid" href="#brief" data-sv="cta:cover">${esc(t.getPrice)}</a><a class="bt bt--line" href="#work" data-sv="cta:apps">${esc(t.ourApps)}</a></div>
    <p class="by"><b>Viacheslav Munister &amp; Edward Nesterov</b>${esc(t.by)}</p>
  </div>
  <div class="pg plate dark"><figure>
    <div class="screens fan" aria-hidden="false">
      <img class="f f1" src="/img/cassiopeia-560.webp?v=5" srcset="/img/cassiopeia-380.webp?v=5 380w, /img/cassiopeia-560.webp?v=5 560w" sizes="(max-width:760px) 40vw, 300px" alt="Cassiopeia" width="760" height="1526" decoding="async">
      <img class="f f2" src="/img/epris-560.webp?v=6" srcset="/img/epris-380.webp?v=6 380w, /img/epris-560.webp?v=6 560w" sizes="(max-width:760px) 40vw, 300px" alt="EPRIS Journal" width="760" height="1526" decoding="async">
      <img class="f f3" src="/img/irpin-560.webp?v=6" srcset="/img/irpin-560.webp?v=6 560w, /img/irpin.webp?v=6 760w" sizes="(max-width:760px) 70vw, 400px" alt="Irpin City" width="760" height="1526" fetchpriority="high" decoding="async">
      <img class="f f4" src="/img/mist-560.webp?v=5" srcset="/img/mist-380.webp?v=5 380w, /img/mist-560.webp?v=5 560w" sizes="(max-width:760px) 40vw, 300px" alt="MIST Diamond" width="760" height="1526" decoding="async">
      <img class="f f5" src="/img/teached-560.webp?v=6" srcset="/img/teached-380.webp?v=6 380w, /img/teached-560.webp?v=6 560w" sizes="(max-width:760px) 40vw, 300px" alt="TeachEd" width="760" height="1526" decoding="async">
    </div>
    <figcaption>Irpin City · EPRIS Journal · MIST Diamond</figcaption>
  </figure></div>
</section>

<section class="spread" id="price" data-sec="price" aria-labelledby="h-price">
  <div class="pg txt"><div>
    <p class="kick">${esc(t.priceKick)}</p>
    <h2 id="h-price">${esc(t.priceH2)}</h2>
    <p class="lede">${esc(t.priceLede)}</p>
    <dl class="facts">${facts}</dl>
    <p class="small">${esc(t.priceNote)}</p>
    <div class="go"><a class="bt bt--solid" href="#brief" data-sv="cta:price">${esc(t.getPrice)}</a></div>
  </div></div>
  <div class="pg plate sky price-pg" aria-hidden="true"><div class="price"><span class="from">${esc(t.from)}</span><span class="num">${esc(t.num).replace(" ", "&#8239;")}</span><span class="cap">${esc(t.priceCap)}</span></div></div>
</section>

<section class="spread" id="work" data-sec="work" aria-labelledby="h-work">
  <div class="pg wide">
    <div class="top"><div><p class="kick">${esc(t.workKick)}</p><h2 id="h-work">${esc(t.workH2)}</h2></div><p class="lede">${esc(t.workLede)}</p></div>
    <ul class="apps">${apps}</ul>
  </div>
</section>

<section class="spread pay" id="pay" data-sec="pay" aria-labelledby="h-pay">
  <div class="pg txt"><div>
    <p class="kick">${esc(t.payKick)}</p>
    <h2 id="h-pay">${esc(t.payH2)}</h2>
    <p class="lede">${esc(t.payLede)}</p>
    <p class="small">${esc(t.payNote)}</p>
    <div class="go"><a class="bt bt--solid" href="#brief" data-sv="cta:pay">${esc(t.getPrice)}</a></div>
  </div></div>
  <div class="pg paypg pale"><ul class="pays">${pays}</ul></div>
</section>

<section class="spread" id="services" data-sec="services" aria-labelledby="h-serv">
  <div class="pg wide">
    <div class="top"><div><p class="kick">${esc(t.servKick)}</p><h2 id="h-serv">${esc(t.servH2)}</h2></div><p class="lede">${esc(t.servLede)}</p></div>
    <ol class="serv">${servs}</ol>
    <div class="servfoot"><p class="small">${esc(t.servNote)}</p><a class="bt bt--line" href="#brief" data-sv="cta:services">${esc(t.servCta)}</a></div>
  </div>
</section>

<section class="spread" id="how" data-sec="how" aria-labelledby="h-how">
  <div class="pg txt"><div>
    <p class="kick">${esc(t.howKick)}</p>
    <h2 id="h-how">${esc(t.howH2)}</h2>
    <ol class="steps">${steps}</ol>
  </div></div>
  <div class="pg team pale">
    <p class="kick">${esc(t.teamKick)}</p>
    <ul class="people">
      <li><img src="/avatars/viacheslav-munister.webp?v=5" alt="" width="320" height="320" loading="lazy" decoding="async"><h3>Viacheslav Munister</h3><p>${esc(t.roleV)}</p><p><a class="site" href="https://munister.com" target="_blank" rel="me noopener" data-sv="team:munister.com">munister.com</a></p></li>
      <li><img src="/avatars/edward-nesterov.webp?v=5" alt="" width="320" height="320" loading="lazy" decoding="async"><h3>Edward Nesterov</h3><p>${esc(t.roleE)}</p></li>
    </ul>
  </div>
</section>

<section class="back" id="brief" data-sec="brief" aria-labelledby="h-brief">
  <div class="back-in">
    <div>
      <h2 id="h-brief">${esc(t.briefH2)}</h2>
      <p class="note">${esc(t.briefNote)}</p>
      <p class="small" style="color:#fff;opacity:.85;margin-top:28px">${esc(t.orWrite)}</p>
      <a class="mail" href="mailto:${MAIL}?subject=App" data-sv="cta:mail">${MAIL}</a>
    </div>
    <form class="form" id="brief-form" action="${SV}/l" method="post" accept-charset="UTF-8" data-ok="${esc(t.ok)}" data-err="${esc(t.err)}" data-sending="${esc(t.sending)}">
      <input type="hidden" name="lang" value="${l}">
      <input type="hidden" name="site" value="agency">
      <fieldset class="need" data-need>
        <legend>${esc(fx.need)} <span class="hint">${esc(fx.pick)}</span></legend>
        ${SERVICES.map((v, i) => `<label class="opt opt--sm"><input type="checkbox" name="services" value="${v}"${v === "app" ? " checked" : ""}><span>${esc(fx.svc[i])}</span></label>`).join("\n        ")}
      </fieldset>
      <fieldset id="f-platform" data-platform>
        <legend>${esc(t.platform)}</legend>
        <label class="opt"><input type="radio" name="platform" value="ios"><span>iOS</span></label>
        <label class="opt"><input type="radio" name="platform" value="android"><span>Android</span></label>
        <label class="opt"><input type="radio" name="platform" value="both" checked><span>${esc(t.both)}</span></label>
      </fieldset>
      <div><label for="f-what">${esc(t.what)}</label><textarea id="f-what" name="text" maxlength="2000" required placeholder="${esc(t.whatPh)}"></textarea></div>
      <div class="two">
        <div><label for="f-budget">${esc(fx.budget)}</label><select id="f-budget" name="budget">${BUDGETS.map((v, i) => `<option value="${i ? v : ""}">${esc(fx.b[i])}</option>`).join("")}</select></div>
        <div><label for="f-when">${esc(fx.when)}</label><select id="f-when" name="timeline"><option value="">${esc(fx.b[0])}</option>${WHENS.map((v, i) => `<option value="${v}">${esc(fx.w[i])}</option>`).join("")}</select></div>
      </div>
      <div><label for="f-contact">${esc(t.contact)}</label><input id="f-contact" type="text" name="contact" maxlength="200" required autocomplete="email"></div>
      <fieldset class="via">
        <legend>${esc(fx.via)}</legend>
        ${VIAS.map((v, i) => `<label class="opt opt--sm"><input type="radio" name="via" value="${v}"${i === 0 ? " checked" : ""}><span>${esc(fx.v[i])}</span></label>`).join("\n        ")}
      </fieldset>
      <div class="hp" aria-hidden="true"><label for="f-web">Website</label><input id="f-web" type="text" name="website" tabindex="-1" autocomplete="off"></div>
      <div class="send"><button class="bt" type="submit">${esc(t.send)}</button><p class="status" role="status" aria-live="polite"></p></div>
    </form>
  </div>
  <footer class="fo">
    <span>© ${new Date().getFullYear()} Munister Agency · <button type="button" class="fo-ck" data-ck-open>${esc(t.ck[5])}</button> · <a href="https://db-ip.com" target="_blank" rel="noopener">IP geolocation by DB-IP</a></span>
    <nav aria-label="${esc(t.langLabel)}">${langFoot}</nav>
    <span><a href="mailto:${MAIL}">${MAIL}</a> · <a href="https://instagram.com/munister.agency" target="_blank" rel="noopener">Instagram</a></span>
  </footer>
</section>

</main>
<a class="dock" id="dock" href="#brief" data-sv="cta:dock" hidden>${esc(t.getPrice)}</a>
<div class="ck" id="ck" role="region" aria-label="${esc(t.ck[5])}" hidden>
  <p>${esc(t.ck[0])} <button type="button" class="ck-more" aria-expanded="false" aria-controls="ck-d">${esc(t.ck[3])}</button></p>
  <p class="ck-d" id="ck-d" hidden>${esc(t.ck[4])}</p>
  <div class="ck-go"><button type="button" class="bt bt--solid" data-ck="yes">${esc(t.ck[1])}</button><button type="button" class="bt bt--solid" data-ck="no">${esc(t.ck[2])}</button></div>
</div>
<noscript><img src="${SV}/p.gif?s=agency&amp;p=${encodeURIComponent(path(l))}" alt="" width="1" height="1" style="position:absolute;left:-9999px"></noscript>
</body>
</html>
`;
}

for (const l of LANGS) {
  const out = l === "en" ? join(ROOT, "index.html") : join(ROOT, l, "index.html");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, legacyPictures(page(l)));
}

const today = new Date().toISOString().slice(0, 10);
const urls = LANGS.map((l) => `  <url>
    <loc>${SITE}${path(l)}</loc>
    <lastmod>${today}</lastmod>
${LANGS.map((x) => `    <xhtml:link rel="alternate" hreflang="${HL(x)}" href="${SITE}${path(x)}"/>`).join("\n")}
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/>
  </url>`).join("\n");
// The Ukrainian page is gone; old links to /uk/ go to the English page
mkdirSync(join(ROOT, "uk"), { recursive: true });
writeFileSync(join(ROOT, "uk", "index.html"), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Munister Agency</title>
<meta name="robots" content="noindex"><link rel="canonical" href="${SITE}/">
<meta http-equiv="refresh" content="0; url=/"><script>location.replace("/"+location.hash)</script></head>
<body><a href="/">Munister Agency</a></body></html>
`);

writeFileSync(join(ROOT, "robots.txt"), `# agency.munister.com
# The agency pages carry "noindex": search engines may open them so that they see it. Only /meridian/ is offered to search.
User-agent: *
Allow: /

User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: PerplexityBot
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: CCBot
User-agent: Bytespider
User-agent: Amazonbot
User-agent: meta-externalagent
Allow: /meridian/
Disallow: /

Sitemap: ${SITE}/sitemap.xml
`);
writeFileSync(join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${SITE}/meridian/</loc>
    <lastmod>${today}</lastmod>
  </url>
</urlset>
`);
console.log("built", LANGS.length, "pages");
