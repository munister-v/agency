// One-off, idempotent: puts a plain fallback declaration in front of every declaration an older browser drops
// (clamp, svh, cq units, inset, sticky), so the page still lays out on iOS 12-14 and old Android.
// The modern declaration stays right after it and wins wherever it is understood.
import { readFileSync, writeFileSync } from "node:fs";
const file = new URL("../site.css", import.meta.url);
let css = readFileSync(file, "utf8");
let added = 0;
const fb = (prop, val) => {
  let v = val;
  v = v.replace(/clamp\(([^,()]+),[^,()]+,[^()]+\)/g, "$1");
  v = v.replace(/(-?[\d.]+)cq([wh])/g, (_, n, a) => `calc(var(--c${a}) * ${(parseFloat(n) / 100).toFixed(4).replace(/0+$/, "").replace(/\.$/, "")})`);
  v = v.replace(/(\d)svh/g, "$1vh");
  return v;
};
css = css.replace(/([{;]\s*)(?!--)([a-z-]+)\s*:\s*([^;{}]*(?:clamp\(|svh|cq[wh])[^;{}]*)(?=[;}])/g, (m, pre, prop, val) => {
  const f = fb(prop, val);
  if (f === val) return m;
  // already there from an earlier run?
  const before = css.slice(Math.max(0, css.indexOf(m) - 400), css.indexOf(m));
  if (before.trimEnd().endsWith(`${prop}:${f}`) || before.trimEnd().endsWith(`${prop}:${f};`)) return m;
  added++;
  return `${pre}${prop}:${f};${prop}:${val}`;
});
css = css.replace(/([{;]\s*)inset:0(?=[;}])/g, (m, pre) => (css.includes("top:0;right:0;bottom:0;left:0;inset:0") && false ? m : `${pre}top:0;right:0;bottom:0;left:0;inset:0`)).replace(/(top:0;right:0;bottom:0;left:0;)(top:0;right:0;bottom:0;left:0;)+/g, "$1");
css = css.replace(/position:sticky/g, (m, i) => (css.slice(i - 24, i).includes("-webkit-sticky") ? m : "position:-webkit-sticky;position:sticky")).replace(/(position:-webkit-sticky;)+position:-webkit-sticky;position:sticky/g, "position:-webkit-sticky;position:sticky");
// grouped selectors with :focus-visible: an old browser drops the whole rule, hover included; split them
css = css.replace(/^(\.apps a:hover \.st img),(\.apps a:focus-visible \.st img)\{([^}]*)\}/m, "$1{$3}\n$2{$3}");
css = css.replace(/^(\.apps a:hover figure),(\.apps a:focus-visible figure)\{([^}]*)\}/m, "$1{$3}\n$2{$3}");
css = css.replace(/^(\.form textarea:focus-visible),(\.form input\[type=text\]:focus-visible)\{([^}]*)\}/m, "$1{$3}\n$2{$3}");
writeFileSync(file, css);
console.log("fallbacks added:", added);
