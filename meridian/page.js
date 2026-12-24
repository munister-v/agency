// The night map: a meridian goes over Europe from west to east and lights up every company it passes.
const $ = (id) => document.getElementById(id), num = (n) => Math.round(n).toLocaleString("ru").replace(/,/g, "\u00a0"), plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c; };

// ---- the button offers the file for this very computer
async function own() {
  const u = navigator.userAgent, d = navigator.userAgentData, phone = /Android|iPhone|iPad|Mobile/i.test(u) || (/Mac/.test(u) && navigator.maxTouchPoints > 1), os = phone ? "" : /Windows/.test(u) ? "windows" : /Mac/.test(u) ? "mac" : /Linux|X11/.test(u) ? "linux" : "";
  if (!os) return;
  const arch = d?.getHighEntropyValues ? (await d.getHighEntropyValues(["architecture"]).catch(() => ({}))).architecture : "", a = document.querySelector(`[data-k="${os === "mac" ? (arch === "x86" ? "mac-intel" : "mac-apple") : os + (arch === "arm" ? "-arm64" : "-x64")}"]`);
  // Safari does not say which processor a Mac has: both are offered below
  if (os === "mac" && !arch) { $("main").textContent = "Скачать для Mac"; $("main").href = "#get"; return; }
  $("main").textContent = `Скачать для ${{ windows: "Windows", mac: "Mac", linux: "Linux" }[os]}`; $("main").href = a.href;
}
own();

// ---- the map
const R = 6371, rad = Math.PI / 180, S0 = Math.sin(52 * rad), C0 = Math.cos(52 * rad);
const project = (lon, lat) => { const l = (lon - 10) * rad, p = lat * rad, sp = Math.sin(p), cp = Math.cos(p), k = Math.sqrt(2 / (1 + S0 * sp + C0 * cp * Math.cos(l))); return [R * k * cp * Math.sin(l), -R * k * (C0 * sp - S0 * cp * Math.cos(l))]; };
const lonAt = (x, y) => { const r = Math.hypot(x, y), c = 2 * Math.asin(Math.min(1, r / (2 * R))); return 10 + Math.atan2(x * Math.sin(c), r * C0 * Math.cos(c) + y * S0 * Math.sin(c)) / rad; };
const canvas = $("map"), ctx = canvas.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)"), WEST = -27, EAST = 46;
let map, cells, W = 0, H = 0, D = 1, k = 1, ox = 0, oy = 0, ground, lights, line = WEST, done = false, aim = null, busy = false, seen = true, began = 0;

function unpack(buf) {
  const b = new Uint8Array(buf), out = []; let at = 0, key = 0;
  while (at < b.length) { let n = 0, s = 1, c; do { c = b[at++]; n += (c & 127) * s; s *= 128; } while (c & 128); key += Math.floor(n / 8); out.push(((key % 4096) - 2000) * 3, (Math.floor(key / 4096) - 2000) * 3, n & 7); }
  return Float32Array.from(out);
}
const layer = () => { const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height; const x = c.getContext("2d"); return [c, x]; };
const world = (x) => x.setTransform(k * D, 0, 0, k * D, ox * D, oy * D);

function lay() {
  const box = canvas.getBoundingClientRect(), small = innerWidth <= 900;
  W = box.width; H = box.height; D = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(W * D); canvas.height = Math.round(H * D);
  // on a wide screen Europe stands to the right of the words, on a phone above them
  k = small ? Math.max(W / 3300, H / 4300) : Math.max(H / 3950, W / 5900);
  ox = small ? W * 0.46 : W * 0.6; oy = small ? H * 0.5 : H * 0.52;
  const path = (rings) => {
    const p = new Path2D();
    for (const r of rings) { let first = true; for (const i of r) { const a = pts[i < 0 ? ~i : i], n = a.length / 2; for (let j = 0; j < n; j++) { const q = i < 0 ? n - 1 - j : j; if (first) p.moveTo(a[2 * q], a[2 * q + 1]); else p.lineTo(a[2 * q], a[2 * q + 1]); first = false; } } p.closePath(); }
    return p;
  }, pts = map.pts, strokes = (kinds) => { const p = new Path2D(); pts.forEach((a, i) => { if (!kinds.includes(map.kind[i])) return; p.moveTo(a[0], a[1]); for (let j = 2; j < a.length; j += 2) p.lineTo(a[j], a[j + 1]); }); return p; };
  let x;
  [ground, x] = layer();
  const sea = x.createRadialGradient(ox * D, oy * D, 0, ox * D, oy * D, Math.max(W, H) * D * 0.8);
  sea.addColorStop(0, "#0e2549"); sea.addColorStop(1, "#081730"); x.fillStyle = sea; x.fillRect(0, 0, canvas.width, canvas.height);
  world(x);
  x.lineJoin = "round";
  // the net of the globe
  x.strokeStyle = "rgba(120,160,225,.11)"; x.lineWidth = 1 / k;
  for (let l = -60; l <= 80; l += 10) curve(x, l);
  for (let p = 30; p <= 80; p += 10) { x.beginPath(); for (let l = -70; l <= 90; l += 2) x.lineTo(...project(l, p)); x.stroke(); }
  x.fillStyle = "#0c1f3e"; x.fill(path(map.other)); x.fillStyle = "#10264a"; x.fill(path(map.shut));
  x.save(); x.shadowColor = "rgba(96,150,240,.5)"; x.shadowBlur = 22 * D; x.fillStyle = "#16315d"; const open = path(map.open); x.fill(open); x.restore();
  x.fillStyle = "#16315d"; x.fill(open);
  if (!small) { x.strokeStyle = "rgba(125,165,230,.13)"; x.lineWidth = 0.6 / k; x.stroke(strokes("2")); }
  x.strokeStyle = "rgba(140,180,240,.42)"; x.lineWidth = 0.9 / k; x.stroke(strokes("1"));
  x.strokeStyle = "rgba(150,190,250,.6)"; x.lineWidth = 0.9 / k; x.stroke(strokes("0"));
  // lights: a company that has shown its address is warm, the rest are cold; many together glow, one alone is a point
  [lights, x] = layer();
  const glow = (color) => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, color + ".5)"); r.addColorStop(0.35, color + ".16)"); r.addColorStop(1, color + "0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; };
  const warm = glow("rgba(255,170,60,"), dot = Math.max(1, k * 3.4 * D), at = (i) => [(cells[i] * k + ox) * D, (cells[i + 1] * k + oy) * D], out = (cx, cy) => cx < -20 || cy < -20 || cx > canvas.width + 20 || cy > canvas.height + 20;
  for (let i = 0; i < cells.length; i += 3) { const f = cells[i + 2]; if ((f & 3) < 2 || !(f >> 2)) continue; const [cx, cy] = at(i), s = dot * ((f & 3) === 3 ? 9 : 5); if (out(cx, cy)) continue; x.globalAlpha = (f & 3) === 3 ? 0.42 : 0.2; x.drawImage(warm, cx - s, cy - s, 2 * s, 2 * s); }
  const COLD = [["#6d9bea", 0.34], ["#86b0f5", 0.5], ["#a9c8ff", 0.65], ["#c9dcff", 0.8]], WARM = [["#ffb84d", 0.55], ["#ffc561", 0.8], ["#ffd685", 1], ["#fff0cc", 1]];
  for (const pass of [0, 1]) for (let level = 0; level < 4; level++) {
    const [color, alpha] = (pass ? WARM : COLD)[level], s = dot * (0.82 + level * 0.16);
    x.fillStyle = color; x.globalAlpha = alpha;
    for (let i = 0; i < cells.length; i += 3) { const f = cells[i + 2]; if (f >> 2 !== pass || (f & 3) !== level) continue; const [cx, cy] = at(i); if (!out(cx, cy)) x.fillRect(cx - s / 2, cy - s / 2, s, s); }
  }
  draw();
}
// both numbers grow together
const tell = (id, part) => { const all = Math.round(map.all * part), b = document.createElement("b"); b.textContent = num(all); $(id).replaceChildren(b, ` ${plural(all, "гостиницу", "гостиницы", "гостиниц")} нашёл Меридиан, ${num(map.mail * part)} с почтой`); };
const trace = (x, lon, back) => { for (let i = 0; i <= 34; i++) { const lat = 14 + (back ? 34 - i : i) * 2; x.lineTo(...project(lon, lat)); } };
function curve(x, lon) { x.beginPath(); trace(x, lon); x.stroke(); }

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
  ctx.drawImage(ground, 0, 0);
  const cut = (a, b, how, alpha) => { ctx.save(); world(ctx); ctx.beginPath(); trace(ctx, a); trace(ctx, b, true); ctx.closePath(); ctx.clip(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = how; ctx.globalAlpha = alpha; ctx.drawImage(lights, 0, 0); ctx.restore(); };
  if (done) ctx.drawImage(lights, 0, 0); else if (line > WEST) cut(-75, line, "source-over", 1);
  // near the line everything burns brighter
  for (const [w, a] of [[3.2, 0.22], [1.8, 0.3], [0.7, 0.5]]) cut(line - w, line + (done ? w : 0.01), "lighter", a);
  world(ctx);
  for (const [w, c] of [[16, "rgba(255,203,102,.06)"], [7, "rgba(255,203,102,.13)"], [1.6, "#ffcb66"]]) { ctx.strokeStyle = c; ctx.lineWidth = w / k; curve(ctx, line); }
  mark();
}

const sum = (to) => { let s = 0; for (let i = 0; i < map.lon.length; i++) { const part = Math.max(0, Math.min(1, to - (map.west + i))); if (!part) break; s += map.lon[i] * part; } return s; };
function mark() {
  tell("n", done ? 1 : sum(line) / map.sum);
  const tag = $("tag"), lon = Math.round(line), here = map.lon[lon - map.west] || 0;
  tag.hidden = !done || innerWidth <= 900;
  if (tag.hidden) return;
  // the point of the line that stands at this height of the screen
  let y = 118, best = null; for (let lat = 20; lat <= 84; lat += 0.5) { const p = project(line, lat), sy = p[1] * k + oy; if (!best || Math.abs(sy - y) < Math.abs(best[1] - y)) best = [p[0] * k + ox, sy]; }
  tag.firstChild.textContent = lon ? `${Math.abs(lon)}° ${lon < 0 ? "з." : "в."}\u00a0д.` : "0°"; tag.lastChild.textContent = `${num(here)} ${plural(here, "гостиница", "гостиницы", "гостиниц")}`;
  const w = tag.offsetWidth, left = best[0] + 14 + w > W - 12 ? best[0] - w - 14 : best[0] + 14;
  tag.style.transform = `translate(${Math.round(left)}px,${y}px)`;
}

function step(now) {
  busy = false;
  if (!seen) return;
  if (!done) {
    began ||= now;
    const t = Math.min(1, (now - began) / 5200), e = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    line = WEST + (EAST - WEST) * e;
    if (t === 1) { done = true; aim = 14; }
  } else if (aim != null) { const d = aim - line; line += d * 0.14; if (Math.abs(d) < 0.02) { line = aim; aim = null; } }
  draw();
  if (!done || aim != null) go();
}
const go = () => { if (!busy && map) { busy = true; requestAnimationFrame(step); } };

async function open() {
  const [m, l] = await Promise.all([fetch("map.json?v=1").then((r) => r.json()), fetch("lights.bin?v=1").then((r) => r.arrayBuffer())]);
  m.pts = m.arcs.map((a) => { const p = new Float32Array(a.length); let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { p[i] = x += a[i]; p[i + 1] = y += a[i + 1]; } return p; });
  m.sum = m.lon.reduce((s, n) => s + n, 0); map = m; cells = unpack(l);
  tell("full", 1);
  $("fact").hidden = false;
  if (still.matches) { done = true; line = 14; }
  lay(); if (!done) go();
  let wait; new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => { const b = canvas.getBoundingClientRect(); if (Math.round(b.width) !== Math.round(W) || Math.abs(b.height - H) > 90) lay(); }, 120); }).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && (!done || aim != null)) go(); }).observe(canvas);
  $("hero").addEventListener("pointermove", (e) => {
    if (!done || e.pointerType === "touch") return;
    const b = canvas.getBoundingClientRect(), to = Math.max(-24, Math.min(44, lonAt((e.clientX - b.left - ox) / k, (e.clientY - b.top - oy) / k)));
    if (still.matches) { line = to; draw(); } else { aim = to; go(); }
  });
}
open().catch(() => { /* without the picture the page still says everything */ });
