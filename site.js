/* Munister Agency: the language menu and the brief form. */
(function () {
  "use strict";
  // older browsers: the few things the code below leans on
  if (window.NodeList && !NodeList.prototype.forEach) NodeList.prototype.forEach = Array.prototype.forEach;
  var track = function (t, d) { if (window.sv) window.sv(t, d); };
  // the page itself puts the cursor into the brief: nobody has started filling it in yet, so it does not count as a start
  var byScript = false;
  function put(el) {
    byScript = true; if (window.sv) window.sv.quiet = true;
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    byScript = false; if (window.sv) window.sv.quiet = false;
  }

  // The idea and an unfinished brief wait for the visitor in this browser for 30 days. They go nowhere until "Send" is pressed;
  // with cookies turned off nothing is kept, and turning them off wipes what was there.
  var KEY = "ag_draft", MONTH = 30 * 864e5, draft = null, came = false;
  function mayKeep() { return !navigator.globalPrivacyControl && !/(^|; )sv_c=0/.test(document.cookie); }
  function forget() { draft = null; try { localStorage.removeItem(KEY); } catch (e) {} }
  function keep(part) {
    if (!mayKeep()) return;
    draft = draft || {};
    for (var k in part) draft[k] = part[k];
    draft.at = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(draft)); } catch (e) {}
  }
  try {
    draft = JSON.parse(localStorage.getItem(KEY) || "null");
    if (draft && (typeof draft !== "object" || !(Date.now() - draft.at < MONTH) || !mayKeep())) forget();
    came = !sessionStorage.getItem("ag_s"); sessionStorage.setItem("ag_s", "1"); // a new visit, not a reload or another language
  } catch (e) { draft = null; }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-ck=no]"); if (b) forget(); });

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

  // The bar on top turns solid once the night picture starts to leave
  var head = document.getElementById("head");
  if (head) {
    var solid = function () { head.classList.toggle("on", (window.pageYOffset || 0) > 24); };
    solid(); addEventListener("scroll", solid, { passive: true });
  }

  // The first screen: a kind of business writes its idea into the line; the line goes on into the brief
  var idea = document.getElementById("idea"), line = document.getElementById("f-idea"), what = document.getElementById("f-what");
  var birds = [];
  var carried = "", lineNew = false; // what the line has already put into the brief, and whether the visitor changed it since
  if (idea && line) {
    var kinds = document.querySelectorAll(".kinds button");
    // on phones the idea has room for two lines; a short one stands in the middle
    var press = function () { kinds.forEach(function (x) { x.setAttribute("aria-pressed", String(line.value === x.getAttribute("data-idea"))); }); };
    // a ready idea is kept by its number, so it comes back in the language of the page
    var number = function (v) { for (var i = 0; i < kinds.length; i++) if (kinds[i].getAttribute("data-idea") === v) return i + 1; return 0; };
    var keepIdea = function () { keep({ idea: line.value.slice(0, 300), n: number(line.value) }); };
    if (draft && (draft.n || draft.idea)) {
      line.value = draft.n && kinds[draft.n - 1] ? kinds[draft.n - 1].getAttribute("data-idea") : String(draft.idea);
      lineNew = draft.n ? draft.n !== draft.cn : draft.idea !== draft.c; press(); // chosen, but not yet put into the brief
    }
    var fit = function () { line.classList.remove("one"); line.style.height = "0"; var h = line.scrollHeight; line.style.height = ""; line.classList.toggle("one", h < 46); };
    fit(); line.addEventListener("input", fit); addEventListener("resize", fit); addEventListener("load", fit);
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(fit); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", fit); }
    kinds.forEach(function (b) {
      b.addEventListener("click", function () {
        kinds.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        line.value = b.getAttribute("data-idea"); fit(); lineNew = true; keepIdea();
        birds.forEach(function (look) { look(); });
      });
    });
    line.addEventListener("input", function () { press(); lineNew = true; keepIdea(); });
    line.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); idea.querySelector("button").click(); } });
    idea.addEventListener("submit", function (e) {
      e.preventDefault();
      // the idea opens the brief; words already written there stay
      var v = line.value.trim(), old = what ? what.value : "";
      if (what && v) {
        if (!old.trim()) what.value = v;
        else if (lineNew && carried && old.indexOf(carried) === 0) what.value = v + old.slice(carried.length);
        else if (lineNew && old.indexOf(v) < 0) what.value = v + "\n" + old;
        if (what.value.indexOf(v) === 0) carried = v;
        lineNew = false;
        keep({ idea: v, n: number(v), text: what.value, c: carried, cn: number(v) });
      }
      // to the line just written, with the contact under it; a phone gets no keyboard over them until a field is pressed
      var c = document.getElementById("f-contact"), wide = !window.matchMedia || matchMedia("(min-width:761px)").matches;
      ((what && what.parentNode) || document.getElementById("brief")).scrollIntoView();
      if (c && wide) setTimeout(function () { put(c); }, 600);
    });
  }

  // The page has loaded: now the second half of the city's windows
  addEventListener("load", function () { var n = document.querySelector(".night"); if (n) n.classList.add("lit"); });

  // The heron: still for a long time, then a blink or a look at you, and still again. Not for those who asked for less motion.
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!calm) addEventListener("load", function () {
    document.querySelectorAll("[data-heron]").forEach(function (h) {
      var img = h.querySelector(".hh"), pics = {}, busy = false, names = ["y0", "y1", "y2", "y3", "y4", "b0h", "b0c", "b4h", "b4c"];
      // the other frames come in the size and format the browser picked for the first one
      var kind = (/\/y0(-\d+\.avif)$/.exec(img.currentSrc || "") || [])[1] || ".webp";
      names.forEach(function (n) { var p = new Image(); p.src = "/img/heron/" + n + kind; pics[n] = p; });
      var play = function (steps, done) {
        var box = img.parentNode, s = box.querySelector && box.nodeName === "PICTURE" && box.querySelector("source");
        if (s) { img.src = pics.y0.src; box.removeChild(s); } // a <source> would win over the frames set below
        var i = 0;
        (function next() { if (i >= steps.length) { busy = false; if (done) done(); return; } img.src = pics[steps[i][0]].src; setTimeout(next, steps[i++][1]); })();
      };
      var blink = function () { if (busy) return; busy = true; play([["b0h", 35], ["b0c", 90], ["b0h", 45], ["y0", 0]]); };
      var look = function () {
        if (busy) return; busy = true;
        play([["y1", 42], ["y2", 42], ["y3", 42], ["y4", 1300], ["b4h", 35], ["b4c", 90], ["b4h", 45], ["y4", 1700], ["y3", 50], ["y2", 50], ["y1", 50], ["y0", 0]]);
      };
      birds.push(look);
      h.addEventListener("pointerdown", look);
      (function live() { setTimeout(function () { if (!document.hidden) { if (Math.random() < 0.6) blink(); else look(); } live(); }, 3500 + Math.random() * 4500); })();
    });
  });

  // The automation section: a process runs block by block, the wire lights up to the next one and the window follows.
  // Classes tell the styles where the run is: r0..r6 on the process, "on" and "ok" on its blocks and wires.
  var auto = document.getElementById("auto-run");
  if (auto && document.documentElement.classList) (function () {
    var flows = auto.querySelectorAll(".fl"), tabs = auto.querySelectorAll("[data-tab]"), go = auto.querySelector(".pl"), rail = auto.querySelector(".pb i");
    var fl = null, runs = [], turn = 0, at = 0, timer = 0, playing = false, near = false, first = !calm;
    var path = function () { return runs[turn % runs.length]; };
    var sweep = function () { auto.querySelectorAll(".wi-l,.wi-s").forEach(function (p) { p.parentNode.removeChild(p); }); };
    // the state after the block number k of the run, with nothing moving
    var paint = function (k, over) {
      var way = path(), cls = ["fl", "run" + (turn % runs.length)], lit = {};
      for (var i = 0; i <= k; i++) { cls.push("r" + way[i]); if (i) lit[way[i - 1] + "-" + way[i]] = 1; }
      sweep();
      fl.setAttribute("class", cls.join(" "));
      fl.querySelectorAll(".nd").forEach(function (b) {
        var n = way.indexOf(+b.getAttribute("data-n")), now = n >= 0 && n === k && !over;
        b.classList.toggle("on", now); b.classList.toggle("ok", n >= 0 && n <= k && !now);
        if (now) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
      fl.querySelectorAll(".wi").forEach(function (w) { w.classList.toggle("ok", !!lit[w.getAttribute("data-w")]); });
      rail.style.transform = "scaleX(" + Math.max(0, k) / (way.length - 1) + ")";
      at = k;
    };
    var later = function (f, ms) { clearTimeout(timer); timer = setTimeout(f, ms); };
    var next = function () {
      var way = path();
      if (at >= way.length - 1) { // done: let it be seen, then the other way round
        paint(at, true);
        later(function () { turn++; paint(-1); later(function () { paint(0); later(next, 1500); }, 500); }, 2600);
        return;
      }
      if (at < 0) { paint(0); later(next, 1500); return; }
      var from = fl.querySelector('.nd[data-n="' + way[at] + '"]');
      from.classList.remove("on"); from.classList.add("ok");
      if (!calm) fl.querySelectorAll('.wi[data-w="' + way[at] + "-" + way[at + 1] + '"]').forEach(function (w) {
        ["wi-l", "wi-s"].forEach(function (c) { var p = w.cloneNode(false); p.setAttribute("class", w.getAttribute("class").replace(/\bwi\b(?!-)/, c)); w.parentNode.insertBefore(p, w.nextSibling); });
      });
      later(function () { paint(at + 1); later(next, 1450); }, calm ? 0 : 600);
    };
    // the first run starts on its own; a press before that means the visitor drives
    auto.addEventListener("click", function () { first = false; }, true);
    var sync = function () { // moves only while it is wanted, on the screen and in the open tab
      clearTimeout(timer); sweep();
      go.classList.toggle("go", playing);
      go.querySelector("span").textContent = go.getAttribute(playing ? "data-pause" : "data-play");
      if (playing && near && !document.hidden) later(next, 700);
    };
    var pick = function (i) {
      flows.forEach(function (x, k) { x.hidden = k !== i; });
      tabs.forEach(function (x, k) { x.setAttribute("aria-pressed", String(k === i)); });
      fl = flows[i]; turn = 0;
      runs = fl.getAttribute("data-runs").split("|").map(function (r) { return r.split(",").map(Number); });
    };
    pick(0);
    auto.querySelector(".au-t").hidden = false; auto.querySelector(".au-b").hidden = false;
    paint(path().length - 1, true);
    tabs.forEach(function (b, i) { b.addEventListener("click", function () {
      pick(i);
      if (calm) paint(path().length - 1, true); else { paint(-1); playing = true; }
      sync();
    }); });
    go.addEventListener("click", function () { playing = !playing; if (playing && at >= path().length - 1) paint(-1); sync(); });
    auto.addEventListener("click", function (e) {
      var b = e.target; while (b && b !== auto && !(b.classList && b.classList.contains("nd"))) b = b.parentNode;
      if (!b || b === auto) return;
      var n = +b.getAttribute("data-n");
      if (path().indexOf(n) < 0) turn = turn % runs.length ? 0 : 1;
      playing = false; paint(path().indexOf(n)); sync();
    });
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) {
        near = es[es.length - 1].isIntersecting;
        if (near && first) { first = false; playing = true; paint(-1); }
        sync();
      }, { rootMargin: "-22% 0px -22% 0px" }).observe(auto);
    } else near = true;
    document.addEventListener("visibilitychange", sync);
  })();

  // Phones: once the first "Get a price" has scrolled away, the same button waits at the bottom of the screen.
  // It steps aside while another such button or the brief is on screen, while the cookie note is open and while the keyboard is up.
  var dock = document.getElementById("dock"), brief = document.getElementById("brief"), coverGo = document.querySelector("#idea");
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
    dock.addEventListener("click", function () { var t = document.getElementById("f-what"); if (t) setTimeout(function () { put(t); }, 450); });
  }

  // Brief: sent without leaving the page; without JavaScript the form posts on its own
  var f = document.getElementById("brief-form");
  if (!f) return;
  var status = f.querySelector(".status"), btn = f.querySelector("button[type=submit]");
  var canAjax = !!window.XMLHttpRequest && !!window.JSON;
  var started = false, touched = {};
  // the funnel, one step at a time: first touch, each field once, the platform picked, the send, what went wrong
  f.addEventListener("focusin", function (e) {
    if (byScript || (again && again.contains(e.target))) return;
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
  // the brief as it was left: put back quietly, and on a new visit said so, with a way to start again
  var again = f.querySelector(".draft"), go = idea && idea.querySelector("button"), goText = go && go.textContent;
  var keepForm = function () {
    var on = function (n) { var r = f.querySelector("input[name=" + n + "]:checked"); return r ? r.value : ""; };
    keep({ text: f.text.value, contact: f.contact.value, budget: f.budget.value, timeline: f.timeline.value, services: wanted(), platform: on("platform"), via: on("via"), c: carried, cn: kindOf(carried) || (draft && draft.c === carried && draft.cn) || 0 });
  };
  function kindOf(v) { var k = document.querySelectorAll(".kinds button"); for (var i = 0; v && i < k.length; i++) if (k[i].getAttribute("data-idea") === v) return i + 1; return 0; }
  function welcome(on) {
    if (again) again.hidden = !on;
    if (go && go.getAttribute("data-back")) go.textContent = on ? go.getAttribute("data-back") : goText;
  }
  if (draft && !/[?&]sent=1/.test(location.search)) (function () {
    var d = draft, list = d.services, tick = function (n, v) { f.querySelectorAll("input[name=" + n + "]").forEach(function (i) { if (i.value === v) i.checked = true; }); };
    carried = String(d.c || "");
    if (d.text) {
      var ready = d.cn && d.text === d.c && document.querySelectorAll(".kinds button")[d.cn - 1];
      if (ready) carried = ready.getAttribute("data-idea");
      f.text.value = ready ? carried : String(d.text);
    }
    if (d.contact) f.contact.value = String(d.contact);
    if (d.budget) f.budget.value = d.budget;
    if (d.timeline) f.timeline.value = d.timeline;
    if (list && list.length) f.querySelectorAll("input[name=services]").forEach(function (i) { i.checked = list.indexOf(i.value) >= 0; });
    tick("platform", d.platform); tick("via", d.via);
    syncPlatform();
    if (came && (d.text || d.contact)) { welcome(true); track("click", { id: "draft:back" }); }
  })();
  if (again) again.querySelector("button").addEventListener("click", function () {
    forget(); welcome(false); carried = ""; lineNew = false; chosen = false;
    f.reset(); syncPlatform();
    if (idea && line) { idea.reset(); line.dispatchEvent(new Event("input")); lineNew = false; forget(); }
    track("click", { id: "draft:new" });
    put(f.text);
  });
  // a button of a section brings its own service into the brief; the app ticked beforehand gives way to it
  var chosen = false;
  f.addEventListener("change", function (e) { if (e.target && e.target.name === "services") chosen = true; });
  f.addEventListener("input", keepForm); f.addEventListener("change", keepForm);
  // typing in a field the page had focused is the start that focusin above left out
  f.addEventListener("input", function (e) {
    if (!started) { started = true; track("form", { id: "start" }); }
    var n = e.target && e.target.name;
    if ((n === "text" || n === "contact") && !touched[n]) { touched[n] = 1; track("form", { id: "f:" + n }); }
  });
  document.querySelectorAll("a[data-want]").forEach(function (a) {
    a.addEventListener("click", function () {
      var box = f.querySelector('input[name=services][value="' + a.getAttribute("data-want") + '"]'), app = f.querySelector('input[name=services][value="app"]');
      if (box) box.checked = true;
      if (app && !chosen) app.checked = false;
      syncPlatform();
      if (draft) keepForm(); // nothing written yet: a press alone does not make a draft
    });
  });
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
        forget(); carried = ""; welcome(false);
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
