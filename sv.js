/* Visit counter for Munister sites (server: munister-pulse on the VPS). One file for every site: the original lives next to
   the server (munister-pulse/sv.js), the sites carry copies of it.
   With data-spa="1" (EPRIS) every change of address inside the page is a page of its own (history.pushState / replaceState /
   back and forward), counted once, with the page title and the reading time of the page left.
   Pages opened with ?preview= are not counted at all, and a page the browser loads ahead only when it is really opened.
   data-cookies="0" turns the visitor cookie and the fingerprint off for the whole site: then the server tells visitors
   apart by a hash that changes every day, and a cookie left from before is removed.
   Sends one view per page, the sections seen, clicks on marked buttons and outbound links,
   and on leaving how long the page was in front and how far it was scrolled.

   Cookies are on by default, with no banner:
     sv_a  (13 months)  a random visitor id, the number of visits, and the first touch (referrer, utm, page)
     sv_c  (1 year)     only written when the visitor uses the panel: "1" on, "0" off
   Every view then carries the id, so a return visit and the first link or ad are known.
   Off ("0" from the panel, or the browser's Global Privacy Control signal) means no cookie and an anonymous page;
   turning it off deletes sv_a. The footer button [data-ck-open] opens the panel (#ck, written by the page).

   <script src="/sv.js" data-site="agency" data-endpoint="https://api.munister.com/sv" defer></script>
   Campaign links made in the dashboard carry ?c=<code>: the code is kept for the whole visit (and in the
   cookie as part of the first touch), so every page and every brief is counted for that link.
   Other scripts can add an event: window.sv("lead", {platform: "ios"}),
   or, like Meta's fbq("track", "Lead"): window.sv.track("price_viewed", 300).
   The server keeps these kinds: view, sec, click, out, form, lead, leave, consent, track, err, fp. */
(function () {
  "use strict";
  // older browsers: the few things the code below leans on
  if (window.Element && !Element.prototype.closest) {
    Element.prototype.closest = function (sel) {
      var el = this, m = el.matches || el.msMatchesSelector || el.webkitMatchesSelector;
      while (el && el.nodeType === 1) { if (m.call(el, sel)) return el; el = el.parentElement || el.parentNode; }
      return null;
    };
  }
  if (window.NodeList && !NodeList.prototype.forEach) NodeList.prototype.forEach = Array.prototype.forEach;
  var raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };

  var me = document.currentScript || document.querySelector("script[data-endpoint][src*='sv.js']");
  if (!me || !me.getAttribute("data-endpoint") || window.sv) return;
  var EP = me.getAttribute("data-endpoint").replace(/\/$/, "") + "/e";
  // data-site is the site id; data-hosts="daily.eprisjournal.com=daily,..." gives other hosts of the same build their own id
  var SITE = me.getAttribute("data-site") || location.hostname;
  (me.getAttribute("data-hosts") || "").split(",").forEach(function (x) { var kv = x.split("="); if (kv[0].trim() === location.hostname && kv[1]) SITE = kv[1].trim(); });
  var SPA = me.getAttribute("data-spa") === "1";
  // the new look of the journal lives under /new/…: it is the same page, so it is counted under its regular address
  var here = function () { return location.pathname.replace(/^\/new(?=\/|$)/, "") || "/"; };
  // data-cookie-domain="eprisjournal.com": one visitor cookie for every host of that domain (the journal and Daily),
  // so a reader of both is one visitor with one fingerprint. Only on that domain: local copies keep their own.
  var CDOM = (me.getAttribute("data-cookie-domain") || "").replace(/^\./, "");
  if (CDOM && location.hostname !== CDOM && location.hostname.slice(-CDOM.length - 1) !== "." + CDOM) CDOM = "";
  var newPid = function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); };
  var pid = newPid();
  var active = 0, since = document.hidden ? 0 : Date.now(), depth = 0, seen = {}, n = 0, lastAct = Date.now();
  var hand = 0; // 1 once a real hand touched the page (scripts that press buttons are not trusted events)

  function send(type, data) {
    if (++n > 200) return; // a runaway page must not flood the server
    var body = JSON.stringify({ s: SITE, pid: pid, t: type, p: here(), d: data || null });
    // sendBeacon survives the page closing; then fetch; then a plain XMLHttpRequest for old browsers
    try { if (navigator.sendBeacon && navigator.sendBeacon(EP, body)) return; } catch (e) {}
    try {
      if (window.fetch) { fetch(EP, { method: "POST", body: body, keepalive: true, credentials: "omit", headers: { "Content-Type": "text/plain" } }).catch(function () {}); return; }
    } catch (e) {}
    try { var x = new XMLHttpRequest(); x.open("POST", EP, true); x.setRequestHeader("Content-Type", "text/plain"); x.send(body); } catch (e) {}
  }
  send.pid = pid;
  // the site's own events, in one line: sv.track("price_viewed", 300). Names are letters, digits and _ : . -
  send.track = function (name, value) { if (name) send("track", { n: String(name).slice(0, 30), v: value === undefined ? "" : String(value).slice(0, 30) }); };
  send.campaign = function () { return cmp; };
  window.sv = send;

  // cookies: the answer and the visitor record, only after "Allow"
  function getCookie(name) {
    var m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    try { return m ? decodeURIComponent(m[1]) : ""; } catch (e) { return ""; }
  }
  var tail = "; Path=/; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
  function setCookie(name, value, days) {
    // the copy this host kept for itself before the cookie was shared by the whole domain goes, so only one is left
    if (CDOM) document.cookie = name + "=; Max-Age=0" + tail;
    document.cookie = name + "=" + encodeURIComponent(value) + "; Max-Age=" + Math.round(days * 86400) + tail + (CDOM ? "; Domain=" + CDOM : "");
  }
  function delCookie(name) {
    document.cookie = name + "=; Max-Age=0" + tail;
    if (CDOM) document.cookie = name + "=; Max-Age=0" + tail + "; Domain=" + CDOM;
  }
  var gpc = !!navigator.globalPrivacyControl, never = me.getAttribute("data-cookies") === "0";
  var choice = getCookie("sv_c"); // "1" on, "0" off, "" never touched the panel: on
  if (never) { choice = "0"; if (getCookie("sv_a")) delCookie("sv_a"); } else
  if (choice === "") choice = gpc ? "0" : "1"; // the browser already said no: set nothing
  else if (CDOM && !never) setCookie("sv_c", choice, 365);

  // the view: where from, which language and screen
  var q = {
    get: function (k) {
      var m = location.search.match(new RegExp("[?&]" + k + "=([^&#]*)"));
      if (!m) return "";
      try { return decodeURIComponent(m[1].replace(/\+/g, " ")); } catch (e) { return m[1]; }
    }
  }, utm = {};
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid", "ref"].forEach(function (k) {
    var v = q.get(k); if (v) utm[k] = v.slice(0, 100);
  });
  // a campaign link (?c=abc123): remembered for this visit, so the next pages and the brief belong to it too
  var cmp = (q.get("c") || "").toLowerCase();
  if (!/^[a-z0-9]{3,16}$/.test(cmp)) cmp = "";
  try { if (cmp) sessionStorage.setItem("sv_cmp", cmp); else cmp = sessionStorage.getItem("sv_cmp") || ""; } catch (e) {}
  var tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  // the English page may have just sent us here by the browser's language: keep the visitor's own referrer
  var ref = document.referrer;
  try { var kept = sessionStorage.getItem("svref"); if (kept !== null) { ref = kept; sessionStorage.removeItem("svref"); } } catch (e) {}

  // the visitor record: made on the first "Allow", counted once per browsing session
  function newId() {
    var b = new Uint8Array(16);
    try { crypto.getRandomValues(b); } catch (e) { for (var i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256); }
    return Array.prototype.map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
  }
  function visitor() {
    var a = null, now = Date.now();
    try { a = JSON.parse(getCookie("sv_a")); } catch (e) {}
    if (!a || !/^[a-f0-9]{32}$/.test(a.i || "")) {
      var own = false; try { own = !!ref && new URL(ref).host === location.host; } catch (e) {}
      a = { i: newId(), n: 0, f: { r: own ? "" : ref.slice(0, 200), u: utm, p: here().slice(0, 100), c: cmp } };
    }
    var fresh;
    try { fresh = !sessionStorage.getItem("sv_s"); sessionStorage.setItem("sv_s", "1"); } catch (e) { fresh = !a.l || now - a.l > 30 * 60e3; }
    if (fresh || !a.n) a.n++;
    a.l = now;
    setCookie("sv_a", JSON.stringify(a), 395);
    return { ck: 1, cid: a.i, vn: a.n, ft: { ref: a.f.r || "", utm: a.f.u || {}, p: a.f.p || "", c: a.f.c || "" } };
  }

  // what this browser cannot do, so the dashboard shows how many visitors are on old phones and computers
  var fx = [];
  try { if (!(window.CSS && CSS.supports && CSS.supports("width", "1cqw"))) fx.push("cq"); } catch (e) { fx.push("cq"); }
  try { if (!(window.CSS && CSS.supports && CSS.supports("width", "clamp(1px,2px,3px)"))) fx.push("clamp"); } catch (e) { fx.push("clamp"); }
  try {
    var g = document.createElement("div"); g.style.cssText = "display:flex;flex-direction:column;gap:3px;position:absolute;left:-99px";
    g.innerHTML = "<i style='height:1px'></i><i style='height:1px'></i>"; document.body.appendChild(g);
    if (g.offsetHeight !== 5) fx.push("gap"); document.body.removeChild(g);
  } catch (e) {}
  if (!window.IntersectionObserver) fx.push("io");
  if (!navigator.sendBeacon) fx.push("beacon");
  if (!window.Promise || !window.Symbol) fx.push("es5");
  var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  var net = conn ? (conn.saveData ? "save-" : "") + (conn.effectiveType || "") : "";
  document.documentElement.className += (fx.indexOf("cq") > -1 ? " nocq" : "") + (fx.length ? " legacy" : "");

  // Core Web Vitals, collected quietly and sent with "leave" (browsers without the observers send nothing)
  var lcp = 0, cls = 0, inp = 0;
  function watchPerf(type, fn, extra) {
    try { var o = { type: type, buffered: true }; for (var k in extra) o[k] = extra[k]; new PerformanceObserver(function (l) { fn(l.getEntries()); }).observe(o); } catch (e) {}
  }
  watchPerf("largest-contentful-paint", function (es) { var x = es[es.length - 1]; if (x && !pageNo) lcp = Math.round(x.startTime); }); // only the page the browser loaded: after an in-app move the clock still runs from the first load, so the number would be the time since then
  watchPerf("layout-shift", function (es) { es.forEach(function (x) { if (!x.hadRecentInput) cls += x.value; }); });
  watchPerf("event", function (es) { es.forEach(function (x) { if (x.duration > inp) inp = x.duration; }); }, { durationThreshold: 40 });
  // the phone got the PNG pictures: the browser has no WebP
  addEventListener("load", function () {
    var im = document.querySelector("picture img");
    if (im && /\.png/.test(im.currentSrc || im.src)) send("track", { n: "fx:png" });
  });

  var firstView = true, lastKey = "", lastHref = "", pageNo = 0, pageTitleTimer = 0;
  var isPreview = function () { return /[?&]preview=/.test(location.search); };
  function sendView(from) {
  var view = {
    title: (document.title || "").slice(0, 120),
    ref: (firstView ? ref : from).slice(0, 300), lang: document.documentElement.lang, bl: (navigator.language || "").slice(0, 20),
    tz: tz, w: innerWidth, h: innerHeight, sw: screen.width || 0, sh: screen.height || 0, dpr: Math.round((devicePixelRatio || 1) * 10) / 10,
    own: getCookie("sv_own").slice(0, 16), // only in the browsers of the people who run the site: the dashboard puts it there, so they are left out
    utm: firstView ? utm : {}, c: cmp, // the link that brought them belongs to the first page only
    wd: navigator.webdriver || (navigator.languages && !navigator.languages.length) ? 1 : 0, touch: "ontouchstart" in window || navigator.maxTouchPoints > 0 ? 1 : 0,
    dark: window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? 1 : 0,
    fx: fx.join(","), net: net, mem: navigator.deviceMemory || 0, cpu: navigator.hardwareConcurrency || 0
  };
  if (choice === "1") { var who = visitor(); for (var k in who) view[k] = who[k]; }
  send("view", view);
  }
  // one page: its own id, its own time, depth, sections and vitals; the visitor and the fingerprint stay
  function resetPage() {
    pid = newPid(); send.pid = pid; pageNo++; n = 0; active = 0; depth = 0; seen = {}; lcp = 0; cls = 0; inp = 0; taps = []; raged = false; sentMs = 0;
    lastAct = Date.now(); since = document.hidden ? 0 : lastAct;
  }
  function pageKey() { return location.hostname + here(); }
  function enter() {
    if (document.prerendering) return;
    var key = pageKey(), from = lastHref;
    lastHref = location.href;
    if (isPreview()) { lastKey = key; return; }
    if (key === lastKey) return; // the same address again (the site tidies /article/12 into its slug with replaceState)
    if (lastKey) { leave(depth > 0); resetPage(); } // the next page may already be drawn: trust the depth we have
    lastKey = key;
    if (firstView) { sendView(from); firstView = false; return; }
    clearTimeout(pageTitleTimer);
    pageTitleTimer = setTimeout(function () { sendView(from); }, 400); // the app sets the title just after the address changes
  }

  // Browser fingerprint: a short code worked out from device settings (screen, language, graphics, a few more).
  // Computed when the page is idle and sent only while cookies are on; a visitor who turns cookies off, or whose browser
  // sends the Global Privacy Control signal, is never fingerprinted. The server drops it after 90 days.
  var imul = Math.imul || function (a, b) { var ah = (a >>> 16) & 0xffff, al = a & 0xffff, bh = (b >>> 16) & 0xffff, bl = b & 0xffff; return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0) | 0); };
  function fingerprint() {
    var n = navigator, parts = [n.userAgent, n.language, (n.languages || []).join(","), n.platform, screen.width + "x" + screen.height + "x" + screen.colorDepth,
      devicePixelRatio, tz, n.hardwareConcurrency, n.deviceMemory, n.maxTouchPoints, (n.plugins || []).length];
    try {
      var c = document.createElement("canvas"); c.width = 220; c.height = 40;
      var x = c.getContext("2d"); x.textBaseline = "top"; x.font = "16px Arial"; x.fillStyle = "#f60"; x.fillRect(10, 5, 80, 24);
      x.fillStyle = "#069"; x.fillText("Munister \u00e9\u00fc\u4e2d 1.0", 4, 8); parts.push(c.toDataURL());
    } catch (e) {}
    try {
      var g = document.createElement("canvas").getContext("webgl"), ext = g && g.getExtension("WEBGL_debug_renderer_info");
      if (ext) parts.push(g.getParameter(ext.UNMASKED_VENDOR_WEBGL), g.getParameter(ext.UNMASKED_RENDERER_WEBGL));
    } catch (e) {}
    try { parts.push(matchMedia("(color-gamut:p3)").matches, matchMedia("(dynamic-range:high)").matches); } catch (e) {}
    var str = parts.join("|"), h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) { var ch = str.charCodeAt(i); h1 = imul(h1 ^ ch, 2654435761); h2 = imul(h2 ^ ch, 1597334677); }
    h1 = imul(h1 ^ (h1 >>> 16), 2246822507) ^ imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = imul(h2 ^ (h2 >>> 16), 2246822507) ^ imul(h1 ^ (h1 >>> 13), 3266489909);
    return ("0000000" + (h2 >>> 0).toString(16)).slice(-8) + ("0000000" + (h1 >>> 0).toString(16)).slice(-8);
  }
  function sendPrint() { try { if (choice === "1") send("fp", { f: fingerprint() }); } catch (e) {} }
  (window.requestIdleCallback ? function (f) { requestIdleCallback(f, { timeout: 4000 }); } : function (f) { setTimeout(f, 2000); })(sendPrint);

  // the panel behind the footer link: cookies are on until the visitor turns them off
  var box = document.getElementById("ck");
  if (box) {
    var more = box.querySelector(".ck-more"), detail = box.querySelector(".ck-d"), opener = document.querySelector("[data-ck-open]");
    var open = function () {
      var on = choice === "1"; // show only the button that changes the current state
      box.querySelector("[data-ck=yes]").hidden = on; box.querySelector("[data-ck=no]").hidden = !on;
      box.hidden = false; box.querySelector("[data-ck=" + (on ? "no" : "yes") + "]").focus();
    };
    var close = function () { box.hidden = true; if (opener) opener.focus(); };
    var answer = function (yes) {
      choice = yes ? "1" : "0";
      if (yes) {
        setCookie("sv_c", "1", 365);
        var w = visitor();
        send("consent", { v: "yes", cid: w.cid, vn: w.vn, ft: w.ft });
        setTimeout(sendPrint, 800); // after the server has the cookie id of this visit
      } else {
        setCookie("sv_c", "0", 365);
        delCookie("sv_a");
        try { sessionStorage.removeItem("sv_s"); } catch (e) {}
        send("consent", { v: "no" });
      }
      close();
    };
    box.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-ck]");
      if (b) answer(b.getAttribute("data-ck") === "yes");
    });
    if (more && detail) more.addEventListener("click", function () {
      var on = detail.hidden; detail.hidden = !on; more.setAttribute("aria-expanded", on ? "true" : "false");
    });
    if (opener) opener.addEventListener("click", function () { box.hidden ? open() : close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !box.hidden) close(); });
    document.addEventListener("click", function (e) { if (!box.hidden && !box.contains(e.target) && !(opener && opener.contains(e.target))) box.hidden = true; });
  }

  // sections that came into view, once each. A section counts when it crosses the middle band of the
  // screen, so a section taller than the phone (the apps grid, the payments) is still seen.
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var id = e.target.getAttribute("data-sec");
        if (e.isIntersecting && !seen[id]) { seen[id] = 1; send("sec", { id: id }); io.unobserve(e.target); }
      });
    }, { rootMargin: "-40% 0px -40% 0px", threshold: 0 });
    var watch = function () { document.querySelectorAll("[data-sec]").forEach(function (el) { io.observe(el); }); };
    if (document.readyState !== "loading") watch(); else document.addEventListener("DOMContentLoaded", watch);
  } else {
    // no IntersectionObserver: look on scroll, twice a second at most
    var last = 0;
    var look = function () {
      var els = document.querySelectorAll("[data-sec]"), mid = innerHeight / 2;
      for (var i = 0; i < els.length; i++) {
        var id = els[i].getAttribute("data-sec"), r = els[i].getBoundingClientRect();
        if (!seen[id] && r.top <= mid && r.bottom >= mid) { seen[id] = 1; send("sec", { id: id }); }
      }
    };
    addEventListener("scroll", function () { var t = Date.now(); if (t - last > 500) { last = t; look(); } }, { passive: true });
    setTimeout(look, 600);
  }

  // the address is copied instead of clicked: still a lead worth knowing about
  document.addEventListener("copy", function () {
    try { if (/@/.test(String(getSelection()))) send("click", { id: "mail:copy" }); } catch (e) {}
  });

  // clicks on marked buttons, mail links and links to other sites
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest && ev.target.closest("[data-sv],a[href]");
    if (!el) return;
    if (el.hasAttribute("data-sv")) { send("click", { id: el.getAttribute("data-sv").slice(0, 60) }); return; }
    var href = el.getAttribute("href") || "";
    if (/^mailto:|^tel:/i.test(href)) { send("click", { id: href.split(":")[0].toLowerCase() }); return; }
    try {
      var u = new URL(href, location.href);
      if (u.host !== location.host) send("out", { u: (u.host + u.pathname).slice(0, 160) });
    } catch (e) {}
  }, true);

  // rage taps: three taps or clicks in one spot within a second and a half, on something that did nothing.
  // Usually a button that looks alive and is not, or a page that is too slow; sent once per page.
  var taps = [], raged = false;
  document.addEventListener(window.PointerEvent ? "pointerdown" : "click", function (e) {
    var t = Date.now(); taps.push({ t: t, x: e.clientX, y: e.clientY });
    taps = taps.filter(function (p) { return t - p.t < 1500 && Math.abs(p.x - e.clientX) < 40 && Math.abs(p.y - e.clientY) < 40; });
    if (taps.length >= 3 && !raged) {
      raged = true;
      var el = e.target && e.target.closest ? e.target.closest("a,button,[data-sv],input,label,summary") : null;
      send("click", { id: "rage:" + (el ? (el.getAttribute("data-sv") || el.tagName.toLowerCase()) : "page").slice(0, 40) });
    }
  }, true);

  // script errors: a short message, a few per page (the server keeps three)
  addEventListener("error", function (e) { send("err", { m: ((e && e.message) || "error") + (e && e.filename ? " @" + String(e.filename).split("/").pop() + ":" + e.lineno : "") }); });
  addEventListener("unhandledrejection", function (e) { send("err", { m: "promise: " + String((e && e.reason && e.reason.message) || (e && e.reason) || "").slice(0, 80) }); });

  // How far down the page. An article can live in a layer with a scroll of its own, so the thing measured is what scrolls under
  // the middle of the screen. Small scrolling boxes, picture rows and menus say nothing about the page.
  function tall(el) { return el.scrollHeight - el.clientHeight > 40 && el.clientHeight > innerHeight * 0.6; }
  function scroller() {
    var el = null; try { el = document.elementFromPoint(innerWidth / 2, innerHeight / 2); } catch (e) {}
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      if (tall(el) && /auto|scroll/.test(getComputedStyle(el).overflowY)) return el;
    }
    return null;
  }
  function measure(el) {
    var top, max;
    if (!el || el === document || el === document.documentElement || el === document.body) el = scroller();
    else if (!tall(el)) return;
    if (el) { top = el.scrollTop; max = el.scrollHeight - el.clientHeight; }
    else { top = window.pageYOffset || document.documentElement.scrollTop || 0; max = document.documentElement.scrollHeight - innerHeight; }
    var d = max > 40 ? Math.round(Math.max(0, Math.min(1, top / max)) * 100) : 100;
    if (d > depth) depth = d;
  }
  var tick = 0;
  addEventListener("scroll", function (ev) { var t = ev && ev.target; if (!tick) { tick = 1; raf(function () { tick = 0; measure(t); }); } }, { passive: true, capture: true });

  // Time in front: counts while the page is in front and the visitor is doing something. 30 seconds after the last touch,
  // scroll, key or move it stops, so a tab left open on a desk does not count as an hour of reading. Added up every few
  // seconds, so a pause in the middle is left out too.
  function count() {
    if (!since) return;
    var now = Date.now(), end = Math.min(now, lastAct + 30000);
    if (end > since) active += end - since;
    since = now;
  }
  function alive(e) { count(); lastAct = Date.now(); if (e && e.isTrusted && e.type !== "scroll") hand = 1; }
  ["pointerdown", "keydown", "touchstart", "mousemove", "wheel"].forEach(function (t) { addEventListener(t, alive, { passive: true, capture: true }); });
  addEventListener("scroll", alive, { passive: true, capture: true });
  function loadTime() {
    try {
      var nav = performance.getEntriesByType("navigation")[0];
      if (nav && nav.loadEventEnd > 0 && !pageNo) return Math.round(nav.loadEventEnd); // only the page the browser loaded, not the screens the app swaps in
    } catch (e) {}
    return 0;
  }
  var sentMs = 0;
  function report() {
    sentMs = active;
    send("leave", { ms: Math.round(active), sc: depth, act: hand, lt: loadTime(), lcp: lcp, cls: Math.round(cls * 1000), inp: Math.round(inp) });
  }
  function leave(known) { count(); since = 0; if (!known) measure(); report(); }
  // A phone may close the page without a word (Instagram's browser does), so the time also goes out on the way:
  // at 5, 15 and 30 seconds, then once a minute. The server keeps the largest number.
  setInterval(function () {
    if (!since || isPreview() || !lastKey) return;
    count();
    var next = sentMs < 5000 ? 5000 : sentMs < 15000 ? 15000 : sentMs < 30000 ? 30000 : sentMs + 60000;
    if (active >= next && n < 150) { measure(); report(); }
  }, 2500);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) leave(); else { since = Date.now(); lastAct = since; }
  });
  addEventListener("pagehide", function () { if (since) leave(); });

  if (SPA) {
    ["pushState", "replaceState"].forEach(function (m) {
      var orig = history[m];
      history[m] = function () { var r = orig.apply(this, arguments); try { enter(); } catch (e) {} return r; };
    });
    addEventListener("popstate", function () { try { enter(); } catch (e) {} });
  }
  // a page the browser opened ahead of the click is not a visit until it is shown
  if (document.prerendering) document.addEventListener("prerenderingchange", function () { since = Date.now(); lastAct = since; enter(); }, { once: true });
  else enter();
})();
