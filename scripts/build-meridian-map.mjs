// The night map on /meridian/: border lines and lights, made from the program's own map and a base it has filled.
// node scripts/build-meridian-map.mjs <folder of the program> <base.db>
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const [root, base] = process.argv.slice(2), out = path.join(import.meta.dirname, "../meridian");
const { openTopo, project } = await import(path.join(root, "web/topo.js"));
const topo = openTopo(JSON.parse(fs.readFileSync(path.join(root, "web/europe.json"), "utf8")));

// lines in kilometres, thinned out: what is closer than 2 km to the straight one is not seen at this size
const thin = (p, eps = 2) => {
  const keep = new Uint8Array(p.length), stack = [[0, p.length - 1]];
  keep[0] = keep[p.length - 1] = 1;
  while (stack.length) {
    const [a, b] = stack.pop(), [ax, ay] = p[a], [bx, by] = p[b], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    let far = 0, at = -1;
    for (let i = a + 1; i < b; i++) { const d = len ? Math.abs((p[i][0] - ax) * dy - (p[i][1] - ay) * dx) / len : Math.hypot(p[i][0] - ax, p[i][1] - ay); if (d > far) { far = d; at = i; } }
    if (far > eps) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return p.filter((_, i) => keep[i]);
};
const area = (r) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(s / 2); };
const flat = topo.arcs.map((a) => a.map(([x, y]) => project(x, y))), whole = (ring) => ring.flatMap((i) => (i < 0 ? flat[~i].slice().reverse() : flat[i]));

const open = [], shut = [], users = new Map();
for (const r of topo.regions) for (const poly of r.a) for (const ring of poly) {
  if (ring.length < 4 && area(whole(ring)) < 45) continue;
  (r.lock ? shut : open).push(ring);
  for (const i of ring) { const k = i < 0 ? ~i : i; users.set(k, [...(users.get(k) || []), r.lock ? "lock" : r.id.slice(0, 2)]); }
}
const other = [];
for (const poly of topo.land) for (const ring of poly) if (ring.length > 3 || area(whole(ring)) > 400) other.push(ring);
const used = new Map(), arcs = [], kind = [];
const ref = (i) => {
  const k = i < 0 ? ~i : i;
  if (!used.has(k)) {
    used.set(k, arcs.length);
    const p = thin(flat[k]).map(([x, y]) => [Math.round(x), Math.round(y)]), d = [p[0][0], p[0][1]];
    for (let j = 1; j < p.length; j++) if (p[j][0] !== p[j - 1][0] || p[j][1] !== p[j - 1][1]) d.push(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]);
    // 0 coast and outer edge, 1 between countries, 2 between provinces, 3 land that is only background
    const u = users.get(k) || []; arcs.push(d); kind.push(!u.length ? 3 : u.length < 2 ? 0 : u[0] === u[1] ? 2 : 1);
  }
  return i < 0 ? ~used.get(k) : used.get(k);
};
const map = { open: open.map((r) => r.map(ref)), shut: shut.map((r) => r.map(ref)), other: other.map((r) => r.map(ref)) };

// lights: squares of 3 km, how many companies stand in each and whether one of them has shown its address
const db = new DatabaseSync(base, { readOnly: true }), cells = new Map(), byLon = {};
let all = 0, mail = 0;
for (const { lat, lon, has } of db.prepare("SELECT lat, lon, status IN ('OK', 'VALID') AS has FROM contacts WHERE status <> 'DOUBLE' AND lat IS NOT NULL").iterate()) {
  const [x, y] = project(lon, lat), k = (Math.round(y / 3) + 2000) * 4096 + Math.round(x / 3) + 2000, c = cells.get(k) || [0, 0];
  c[0]++; if (has) { c[1]++; mail++; } all++; cells.set(k, c);
  const d = Math.floor(lon); byLon[d] = (byLon[d] || 0) + 1;
}
const total = db.prepare("SELECT COUNT(*) n, SUM(status IN ('OK', 'VALID')) m FROM contacts WHERE status <> 'DOUBLE'").get(), bytes = [];
const put = (n) => { while (n > 127) { bytes.push((n & 127) | 128); n >>>= 7; } bytes.push(n); };
let last = 0;
for (const k of [...cells.keys()].sort((a, b) => a - b)) { const [n, m] = cells.get(k); put((k - last) * 8 + (m ? 4 : 0) + Math.min(3, Math.floor(Math.log2(n) / 1.5))); last = k; }
const west = Math.min(...Object.keys(byLon).map(Number)), east = Math.max(...Object.keys(byLon).map(Number));
fs.writeFileSync(path.join(out, "lights.bin"), Buffer.from(bytes));
fs.writeFileSync(path.join(out, "map.json"), JSON.stringify({ ...map, arcs, kind: kind.join(""), all: total.n, mail: Number(total.m), west, lon: Array.from({ length: east - west + 1 }, (_, i) => byLon[west + i] || 0) }));
console.log({ rings: open.length, arcs: arcs.length, points: arcs.reduce((n, a) => n + a.length / 2, 0), cells: cells.size, all, mail, total, west, east, bin: bytes.length, json: fs.statSync(path.join(out, "map.json")).size });
