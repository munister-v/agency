/* Visit counter for Munister sites (server: munister-pulse on the VPS).
   No cookies and nothing kept in the browser: the server tells visitors apart by a hash
   that changes every day. Sends one view per page, the sections seen, clicks on marked
   buttons and outbound links, and on leaving how long the page was in front and how far
   it was scrolled.
   <script src="/sv.js" data-site="agency" data-endpoint="https://api.munister.com/sv" defer></script>
   Other scripts can add an event: window.sv("lead", {platform: "ios"}).
   The server keeps seven kinds: view, sec, click, out, form, lead, leave. */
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

  // the view: where from, which language and screen
  var q = new URLSearchParams(location.search), utm = {};
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid", "ref"].forEach(function (k) {
    var v = q.get(k); if (v) utm[k] = v.slice(0, 100);
  });
  var tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  // the English page may have just sent us here by the browser's language: keep the visitor's own referrer
  var ref = document.referrer;
  try { var kept = sessionStorage.getItem("svref"); if (kept !== null) { ref = kept; sessionStorage.removeItem("svref"); } } catch (e) {}
  send("view", {
    ref: ref.slice(0, 300), lang: document.documentElement.lang, bl: (navigator.language || "").slice(0, 20),
    tz: tz, w: innerWidth, h: innerHeight, dpr: Math.round((devicePixelRatio || 1) * 10) / 10,
    utm: utm, wd: navigator.webdriver ? 1 : 0, touch: "ontouchstart" in window ? 1 : 0
  });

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
