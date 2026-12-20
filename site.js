/* Munister Agency: the language menu and the brief form. */
(function () {
  "use strict";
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

  // Brief: sent without leaving the page; without JavaScript the form posts on its own
  var f = document.getElementById("brief-form");
  if (!f) return;
  var status = f.querySelector(".status"), btn = f.querySelector("button[type=submit]");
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
  f.addEventListener("change", function (e) {
    if (e.target && e.target.name === "platform") track("form", { id: "p:" + e.target.value });
  });
  if (/[?&]sent=1/.test(location.search)) status.textContent = f.getAttribute("data-ok");

  f.addEventListener("submit", function (e) {
    e.preventDefault();
    if (btn.disabled) return;
    var data = {};
    new FormData(f).forEach(function (v, k) { data[k] = String(v).trim(); });
    if (window.sv && window.sv.pid) data.pid = window.sv.pid;
    if (!data.text || !data.contact) {
      track("form", { id: "invalid:" + (data.text ? "contact" : "text") });
      (data.text ? f.contact : f.text).focus();
      return;
    }
    track("form", { id: "submit" });
    btn.disabled = true;
    status.textContent = f.getAttribute("data-sending");
    fetch(f.action, { method: "POST", body: JSON.stringify(data), credentials: "omit", headers: { "Content-Type": "text/plain" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function () {
        status.textContent = f.getAttribute("data-ok");
        f.text.value = ""; f.contact.value = "";
        track("lead", { platform: data.platform });
        track("form", { id: "sent" });
      })
      .catch(function () {
        status.textContent = f.getAttribute("data-err");
        track("form", { id: "error" });
      })
      .then(function () { btn.disabled = false; });
  });
})();
