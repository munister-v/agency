/* Munister Agency: the language menu and the brief form. */
(function () {
  "use strict";
  // older browsers: the few things the code below leans on
  if (window.NodeList && !NodeList.prototype.forEach) NodeList.prototype.forEach = Array.prototype.forEach;
  var track = function (t, d) { if (window.sv) window.sv(t, d); };

  // Language menu: Escape, a click outside and the phone's Back button close it;
  // the language picked is remembered so the English page does not send you away again.
  var menu = document.querySelector(".lang");
  if (menu) {
    var pushed = false;
    menu.addEventListener("toggle", function () {
      if (menu.open && !pushed) { history.pushState({ langMenu: 1 }, ""); pushed = true; }
      else if (!menu.open && pushed) { pushed = false; if (history.state && history.state.langMenu) history.back(); }
    });
    addEventListener("popstate", function () { if (menu.open) { pushed = false; menu.open = false; } });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); }
    });
    document.addEventListener("click", function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  }
  document.querySelectorAll("a[data-lang]").forEach(function (a) {
    a.addEventListener("click", function () {
      try { localStorage.setItem("lang", a.getAttribute("data-lang")); } catch (e) {}
      track("click", { id: "lang:" + a.getAttribute("data-lang") });
    });
  });

  // Browsers without container-query units (iOS before 16, Chrome before 105): the phone fan reads the size of its
  // box from here instead, as --cw / --ch in pixels
  var cqOk = false;
  try { cqOk = !!(window.CSS && CSS.supports && CSS.supports("width", "1cqw")); } catch (e) {}
  if (!cqOk) {
    var boxes = document.querySelectorAll(".screens");
    var measureBoxes = function () {
      for (var i = 0; i < boxes.length; i++) {
        var b = boxes[i], cs = getComputedStyle(b);
        var w = b.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
        var h = b.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
        if (w > 0 && h > 0) { b.style.setProperty("--cw", w + "px"); b.style.setProperty("--ch", h + "px"); }
      }
    };
    measureBoxes();
    addEventListener("resize", measureBoxes);
    addEventListener("orientationchange", function () { setTimeout(measureBoxes, 250); });
    addEventListener("load", measureBoxes);
  }

  // Phones: once the first "Get a price" has scrolled away, the same button waits at the bottom of the screen.
  // It steps aside while another such button or the brief is on screen, while the cookie note is open and while the keyboard is up.
  var dock = document.getElementById("dock"), brief = document.getElementById("brief"), coverGo = document.querySelector(".cover .go");
  if (dock && brief && coverGo && window.IntersectionObserver && window.matchMedia) {
    var phone = matchMedia("(max-width:760px)"), ckBox = document.getElementById("ck");
    var past = false, atBrief = false, typing = false, inView = {};
    var sync = function () {
      var other = false; for (var k in inView) if (inView[k]) other = true;
      var show = phone.matches && past && !atBrief && !other && !typing && !(ckBox && !ckBox.hidden);
      if (show === !dock.hidden) return;
      dock.hidden = !show;
      document.documentElement.classList.toggle("has-dock", show);
    };
    new IntersectionObserver(function (es) { var e = es[0]; past = !e.isIntersecting && e.boundingClientRect.top < 0; sync(); }).observe(coverGo);
    new IntersectionObserver(function (es) { atBrief = es[0].isIntersecting; sync(); }, { rootMargin: "0px 0px -15% 0px" }).observe(brief);
    var ctas = document.querySelectorAll('main a.bt[href="#brief"]'), seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) { inView[e.target.getAttribute("data-sv")] = e.isIntersecting; }); sync();
    });
    for (var ci = 0; ci < ctas.length; ci++) seen.observe(ctas[ci]);
    if (ckBox && window.MutationObserver) new MutationObserver(sync).observe(ckBox, { attributes: true, attributeFilter: ["hidden"] });
    document.addEventListener("focusin", function (e) { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) { typing = true; sync(); } });
    document.addEventListener("focusout", function () { typing = false; setTimeout(sync, 100); });
    if (phone.addEventListener) phone.addEventListener("change", sync); else if (phone.addListener) phone.addListener(sync);
    dock.addEventListener("click", function () { var t = document.getElementById("f-what"); if (t) setTimeout(function () { try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); } }, 450); });
  }

  // Brief: sent without leaving the page; without JavaScript the form posts on its own
  var f = document.getElementById("brief-form");
  if (!f) return;
  var status = f.querySelector(".status"), btn = f.querySelector("button[type=submit]");
  var canAjax = !!window.XMLHttpRequest && !!window.JSON;
  var started = false, touched = {};
  // the funnel, one step at a time: first touch, each field once, the platform picked, the send, what went wrong
  f.addEventListener("focusin", function (e) {
    if (!started) { started = true; track("form", { id: "start" }); }
    var n = e.target && e.target.name;
    if ((n === "text" || n === "contact") && !touched[n]) { touched[n] = 1; track("form", { id: "f:" + n }); }
  });
  // the browser's own "please fill this in" stops the submit before our handler runs: count it here, once a field
  var bounced = {};
  f.addEventListener("invalid", function (e) {
    var n = e.target && e.target.name;
    if (n && !bounced[n]) { bounced[n] = 1; track("form", { id: "invalid:" + n }); }
  }, true);
  // what is asked for decides what else is shown: the platform only makes sense for an app
  var platformBox = f.querySelector("[data-platform]");
  function wanted() {
    var out = [];
    f.querySelectorAll("input[name=services]:checked").forEach(function (i) { out.push(i.value); });
    return out;
  }
  function syncPlatform() { if (platformBox) platformBox.hidden = wanted().indexOf("app") < 0; }
  syncPlatform();
  var tagged = { platform: "p:", budget: "b:", timeline: "w:", via: "v:" };
  f.addEventListener("change", function (e) {
    var n = e.target && e.target.name;
    if (n === "services") { syncPlatform(); track("form", { id: "s:" + e.target.value + (e.target.checked ? "" : "-") }); }
    else if (tagged[n] && e.target.value) track("form", { id: tagged[n] + e.target.value });
  });
  if (/[?&]sent=1/.test(location.search)) status.textContent = f.getAttribute("data-ok");

  f.addEventListener("submit", function (e) {
    if (!canAjax) return; // very old browser: the form posts the ordinary way and the server sends the visitor back
    e.preventDefault();
    if (btn.disabled) return;
    var data = {};
    for (var i = 0; i < f.elements.length; i++) {
      var el = f.elements[i], nm = el.name;
      if (!nm || nm === "services" || el.disabled || el.type === "submit" || el.type === "button") continue;
      if ((el.type === "radio" || el.type === "checkbox") && !el.checked) continue;
      data[nm] = String(el.value).trim();
    }
    data.services = wanted().join(",");
    if (data.services && data.services.split(",").indexOf("app") < 0) delete data.platform;
    if (window.sv && window.sv.pid) data.pid = window.sv.pid;
    if (!data.text || !data.contact) {
      track("form", { id: "invalid:" + (data.text ? "contact" : "text") });
      (data.text ? f.contact : f.text).focus();
      return;
    }
    track("form", { id: "submit" });
    btn.disabled = true;
    status.textContent = f.getAttribute("data-sending");
    // XMLHttpRequest, not fetch: it works on every browser that can open the page
    var x = new XMLHttpRequest();
    x.open("POST", f.action, true);
    x.setRequestHeader("Content-Type", "text/plain");
    x.onreadystatechange = function () {
      if (x.readyState !== 4) return;
      btn.disabled = false;
      if (x.status >= 200 && x.status < 300) {
        status.textContent = f.getAttribute("data-ok");
        f.text.value = ""; f.contact.value = "";
        track("lead", { platform: data.platform || data.services });
        if (window.sv && window.sv.track) window.sv.track("brief_sent", data.services || "any");
        track("form", { id: "sent" });
      } else {
        status.textContent = f.getAttribute("data-err");
        track("form", { id: "error" });
      }
    };
    x.send(JSON.stringify(data));
  });
})();
