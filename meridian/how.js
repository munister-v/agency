// The matrix on the page: the visitor marks what is seen on a site, the page counts as the program does.
import { scoreOf, weightOf } from "./score.js";
import { offerWord } from "./needs-text.js";
import { grounds } from "./needs-why.js";

const form = document.getElementById("calc"), $ = (id) => document.getElementById(id), year = new Date().getFullYear(), M = await (await fetch("needs.json?v=1")).json();
const boxes = [...form.querySelectorAll(".signs input")], num = (n) => String(Math.round(n * 100) / 100).replace(".", ","), DETAIL = { down: "503", ancient: year - 11, stale: year - 5, half: "www.firma.at", broken: "/kontakt", nobook: 3, noshop: 3, nomenu: 3, nowrite: 3, nolangs: 3 };
const TOP = Math.max(...Object.values(M.weight)), PAIRS = [["ancient", "stale"], ["free", "maker"]];
const el = (tag, text, ...kids) => { const e = document.createElement(tag); if (text) e.textContent = text; e.append(...kids); return e; };

function show() {
  const sphere = $("sphere").value, reach = Number($("reach").value), on = new Set(boxes.filter((b) => b.checked).map((b) => b.value)), r = scoreOf(M, on, sphere, reach, $("net").checked), level = M.levels.find((l) => r.score >= l[2]);
  for (const b of boxes) {
    const w = weightOf(M, b.value, sphere), row = b.closest("label");
    row.style.setProperty("--w", `${(w / TOP) * 100}%`);
    row.lastElementChild.textContent = num(w);
    const away = M.only[b.value] && !M.only[b.value].includes(sphere);
    b.disabled = !!away;
    row.classList.toggle("idle", b.checked && !away && !r.why.includes(b.value));
  }
  $("score").replaceChildren(el("b", String(r.score)), el("span", level ? `${level[1]} приоритет` : "Не в списке"));
  $("score").dataset.level = level?.[0] || "none";
  $("dot").style.left = r.score + "%";
  $("sumline").textContent = r.base ? [r.parts.length > 1 ? (r.score && [r.pull, reach, r.chain].some((x) => x !== 1) ? `(${r.parts.map(num).join(" + ")})` : r.parts.map(num).join(" + ")) : num(r.base), r.pull !== 1 && `${num(r.pull)} сфера`, reach !== 1 && `${num(reach)} связь`, r.chain !== 1 && `${num(r.chain)} сеть`].filter(Boolean).join(" × ") : "";
  const needs = r.why.map((k) => (DETAIL[k] ? `${k}:${DETAIL[k]}` : k)).join(), [g] = grounds(needs, sphere);
  $("case").replaceChildren(...(g ? [el("h3", offerWord(needs)), el("dl", "", ...[["Увидено", g.seen], ["Мешает", g.harm], ["Работа", g.work]].flatMap(([t, x]) => [el("dt", t), el("dd", x)]))] : []));
}
form.addEventListener("submit", (e) => e.preventDefault());
form.addEventListener("change", (e) => {
  if (e.target.checked) for (const p of PAIRS) if (p.includes(e.target.value)) for (const b of boxes) if (b !== e.target && p.includes(b.value)) b.checked = false;
  show();
});
show();
