/* Visit counter for Munister sites (server: munister-pulse on the VPS).
   By default no cookies: the server tells visitors apart by a hash that changes every day.
   Sends one view per page, the sections seen, clicks on marked buttons and outbound links,
   and on leaving how long the page was in front and how far it was scrolled.

   Cookies are on by default, with no banner:
     sv_a  (13 months)  a random visitor id, the number of visits, and the first touch (referrer, utm, page)
     sv_c  (1 year)     only written when the visitor uses the panel: "1" on, "0" off
   Every view then carries the id, so a return visit and the first link or ad are known.
   Off ("0" from the panel, or the browser's Global Privacy Control signal) means no cookie and an anonymous page;
   turning it off deletes sv_a. The footer button [data-ck-open] opens the panel (#ck, written by the page).

   <script src="/sv.js" data-site="agency" data-endpoint="https://api.munister.com/sv" defer></script>
   Other scripts can add an event: window.sv("lead", {platform: "ios"}).
   The server keeps eight kinds: view, sec, click, out, form, lead, leave, consent. */
(function () {
  "use strict";
  var me = document.currentScript;
  if (!me || !me.dataset.endpoint || window.sv) return;
  var EP = me.dataset.endpoint.replace(/\/$/, "") + "/e";
  var SITE = me.dataset.site || location.hostname;
  var pid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  var active = 0, since = document.hidden ? 0 : Date.now(), depth = 0, seen = {}, n = 0;

  function send(type, data) {
    if (++n > 200) return; // a runaway page must not flood the server
    var body = JSON.stringify({ s: SITE, pid: pid, t: type, p: location.pathname, d: data || null });
    try { if (navigator.sendBeacon && navigator.sendBeacon(EP, body)) return; } catch (e) {}
    try { fetch(EP, { method: "POST", body: body, keepalive: true, credentials: "omit", headers: { "Content-Type": "text/plain" } }).catch(function () {}); } catch (e) {}
  }
  send.pid = pid;
  window.sv = send;

  // cookies: the answer and the visitor record, only after "Allow"
  function getCookie(name) {
    var m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    try { return m ? decodeURIComponent(m[1]) : ""; } catch (e) { return ""; }
  }
  function setCookie(name, value, days) {
    document.cookie = name + "=" + encodeURIComponent(value) + "; Max-Age=" + Math.round(days * 86400) + "; Path=/; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
  }
  function delCookie(name) { document.cookie = name + "=; Max-Age=0; Path=/; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : ""); }
  var gpc = !!navigator.globalPrivacyControl;
  var choice = getCookie("sv_c"); // "1" on, "0" off, "" never touched the panel: on
  if (choice === "") choice = gpc ? "0" : "1"; // the browser already said no: set nothing

  // the view: where from, which language and screen
  var q = new URLSearchParams(location.search), utm = {};
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid", "ref"].forEach(function (k) {
    var v = q.get(k); if (v) utm[k] = v.slice(0, 100);
  });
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
      a = { i: newId(), n: 0, f: { r: own ? "" : ref.slice(0, 200), u: utm, p: location.pathname.slice(0, 100) } };
    }
    var fresh;
    try { fresh = !sessionStorage.getItem("sv_s"); sessionStorage.setItem("sv_s", "1"); } catch (e) { fresh = !a.l || now - a.l > 30 * 60e3; }
    if (fresh || !a.n) a.n++;
    a.l = now;
    setCookie("sv_a", JSON.stringify(a), 395);
    return { ck: 1, cid: a.i, vn: a.n, ft: { ref: a.f.r || "", utm: a.f.u || {}, p: a.f.p || "" } };
  }

  var view = {
    ref: ref.slice(0, 300), lang: document.documentElement.lang, bl: (navigator.language || "").slice(0, 20),
    tz: tz, w: innerWidth, h: innerHeight, sw: screen.width || 0, sh: screen.height || 0, dpr: Math.round((devicePixelRatio || 1) * 10) / 10,
    utm: utm, wd: navigator.webdriver ? 1 : 0, touch: "ontouchstart" in window ? 1 : 0,
    dark: window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? 1 : 0
  };
  if (choice === "1") { var who = visitor(); for (var k in who) view[k] = who[k]; }
  send("view", view);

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

  // how far down the page
  function measure() {
    var h = document.documentElement.scrollHeight - innerHeight;
    var d = h > 0 ? Math.round(Math.min(1, scrollY / h) * 100) : 100;
    if (d > depth) depth = d;
  }
  var tick = 0;
  addEventListener("scroll", function () { if (!tick) { tick = 1; requestAnimationFrame(function () { tick = 0; measure(); }); } }, { passive: true });

  // time in front; sent every time the page goes to the background (the server keeps the largest)
  function leave() {
    if (since) { active += Date.now() - since; since = 0; }
    measure();
    send("leave", { ms: active, sc: depth });
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) leave(); else since = Date.now();
  });
  addEventListener("pagehide", function () { if (since) leave(); });
})();
