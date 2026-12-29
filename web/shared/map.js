// The campaign map: land, sea and mountains, where every place stands, the roads, and path finding.
import { MAP, NAMES, HOMEC, noise, fbm, clamp, lerp, sstep, rng, hash } from './data.js';
export const SEED = 7411;
const G = 4, N = MAP / G + 1;                // height grid
export const CELL = 8, C = MAP / CELL;       // path grid

function rawHeight(x, z) {
  const u = x / MAP, v = z / MAP;
  // sea to the west and south, with a bay
  const w = fbm(x / 210, z / 210, 4, 3) * .085, w2 = fbm(x / 60, z / 60, 3, 13) * .016;
  let land = Math.min(u - .085, 1.02 - v * .96 - .03 + (u - .5) * .10, 1.035 - u, v + .035) + w + w2;
  const bay = Math.hypot((u - .13) * 1.0, (v - .60) * 1.35) - .13 + w * .8; land = Math.min(land, bay);
  const lake = Math.hypot(u - .60, (v - .55) * 1.3) - .052 + w2 * 1.2 + w * .18; land = Math.min(land, lake * 1.4);
  let h = sstep(0, .10, land) * 7 + (land < 0 ? Math.max(-9, land * 130) : land * 14);
  h += (fbm(x / 95, z / 95, 4, 21) * 4.2 + fbm(x / 34, z / 34, 3, 41) * 1.3) * sstep(.01, .10, land);
  // ranges: one long spine and two spurs, each with passes
  const seg = (ax, az, bx, bz, wd) => { const dx = bx - ax, dz = bz - az, t = clamp(((u - ax) * dx + (v - az) * dz) / (dx * dx + dz * dz)); const d = Math.hypot(u - ax - dx * t, v - az - dz * t) + fbm(x / 120, z / 120, 3, 61) * .035; const pass = noise(t * 5.2 + ax * 9, 3.7, 71); return sstep(wd, 0, d) * sstep(.24, .42, pass); };
  const m = Math.max(seg(.34, .06, .52, .42, .062), seg(.72, .30, .93, .46, .055), seg(.36, .62, .56, .80, .055), seg(.78, .70, .84, .96, .045), seg(.16, .22, .26, .33, .035));
  if (m > 0) { let r = 0, a = 1, f = 1 / 62; for (let i = 0; i < 4; i++) { r += (1 - Math.abs(noise(x * f, z * f, 81 + i) * 2 - 1)) * a; a *= .5; f *= 2.1; } h += Math.pow(m, 1.25) * (3 + Math.pow(r / 1.875, 2.2) * 62); }
  return h;
}
export function biomeAt(x, z) { // 0 green, 1 dry south-east, 2 snowy north
  const v = z / MAP + fbm(x / 170, z / 170, 3, 91) * .09, u = x / MAP; const dry = sstep(.52, .72, v * .72 + u * .42), snow = sstep(.235, .13, v - (u - .5) * .10); return { dry, snow };
}
export function forestAt(x, z) { const f = fbm(x / 78, z / 78, 3, 101) + .14; const b = biomeAt(x, z); return clamp((f - .16 - b.dry * .22 + b.snow * .06) * 4.2); }

export function buildMap(seed = SEED) {
  const H = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = rawHeight(i * G, j * G);
  const height = (x, z) => { x = clamp(x / G, 0, N - 1.001); z = clamp(z / G, 0, N - 1.001); const i = x | 0, j = z | 0, f = x - i, g = z - j, k = j * N + i; return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + N] * (1 - f) + H[k + N + 1] * f) * g; };
  const okAt = (x, z) => { const h = height(x, z); if (h < 1.0 || h > 17) return false; const s = Math.max(Math.abs(height(x + 6, z) - height(x - 6, z)), Math.abs(height(x, z + 6) - height(x, z - 6))); return s < 9.5; };
  let open = new Uint8Array(C * C); for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) open[j * C + i] = i > 1 && j > 1 && i < C - 2 && j < C - 2 && okAt((i + .5) * CELL, (j + .5) * CELL) ? 1 : 0;
  // keep only the largest connected land
  { const lab = new Int32Array(C * C); let best = 0, bn = 0, id = 0; for (let s = 0; s < C * C; s++) if (open[s] && !lab[s]) { id++; let n = 0; const q = [s]; lab[s] = id; while (q.length) { const k = q.pop(); n++; for (const d of [1, -1, C, -C]) if (open[k + d] && !lab[k + d]) { lab[k + d] = id; q.push(k + d); } } if (n > bn) { bn = n; best = id; } } for (let k = 0; k < C * C; k++) if (lab[k] !== best) open[k] = 0; }
  // places: homes far apart first, then the rest in the gaps
  const R = rng(seed), P = []; const flat = (x, z, r) => { let lo = 99, hi = -99; for (let a = 0; a < 8; a++) { const h = height(x + Math.cos(a * .785) * r, z + Math.sin(a * .785) * r); lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo; };
  const free = (x, z) => open[(z / CELL | 0) * C + (x / CELL | 0)];
  const put = (type, count, gap, margin, tries = 900) => { for (let n = 0; n < count; n++) { let best = null, bs = -1; for (let t = 0; t < tries; t++) { const x = margin + R() * (MAP - margin * 2), z = margin + R() * (MAP - margin * 2); if (!free(x, z)) continue; const f = flat(x, z, 24); if (f > (type === 'castle' ? 7 : 4.5)) continue; let d = 1e9; for (const p of P) d = Math.min(d, Math.hypot(p.x - x, p.z - z) * (type === 'home' && p.type !== 'home' ? 1 : 1)); if (d < gap && t < tries - 200) continue; const s = Math.min(d, gap * 1.7) - f * 4 + (type === 'castle' ? height(x, z) * 2.5 : 0) + R() * 12; if (s > bs) { bs = s; best = { x, z }; } } if (best) P.push({ id: P.length, type, name: NAMES[type][n], x: Math.round(best.x), z: Math.round(best.z) }); } };
  put('home', 10, 235, 95); put('city', 6, 135, 90); put('castle', 12, 92, 70); 
  // villages stand near a fortress, which rules them
  const forts = P.slice(); let vi = 0; const order = [...forts.filter(p => p.type === 'home'), ...forts.filter(p => p.type !== 'home')];
  for (const f of order) { if (vi >= NAMES.village.length) break; let best = null, bs = -1e9; for (let t = 0; t < 300; t++) { const a = R() * 6.283, d = 52 + R() * 46, x = f.x + Math.cos(a) * d, z = f.z + Math.sin(a) * d; if (x < 50 || z < 50 || x > MAP - 50 || z > MAP - 50 || !free(x, z)) continue; const fl = flat(x, z, 16); if (fl > 4) continue; let q = 1e9; for (const p of P) q = Math.min(q, Math.hypot(p.x - x, p.z - z)); const s = Math.min(q, 70) - fl * 3; if (q > 40 && s > bs) { bs = s; best = { x, z }; } } if (best) { P.push({ id: P.length, type: 'village', name: NAMES.village[vi++], x: Math.round(best.x), z: Math.round(best.z), of: f.id }); } }
  // level the ground each place stands on
  for (const p of P) { const r = p.type === 'village' ? 15 : p.type === 'castle' ? 19 : 25, h0 = height(p.x, p.z) + (p.type === 'castle' ? 1.2 : .3); p.h = Math.max(1.8, h0); for (let j = Math.max(0, (p.z - r * 2) / G | 0); j <= Math.min(N - 1, (p.z + r * 2) / G + 1 | 0); j++) for (let i = Math.max(0, (p.x - r * 2) / G | 0); i <= Math.min(N - 1, (p.x + r * 2) / G + 1 | 0); i++) { const d = Math.hypot(i * G - p.x, j * G - p.z); const k = sstep(r * 1.9, r * .95, d); H[j * N + i] = lerp(H[j * N + i], p.h, k); } }
  for (const p of P) { const c = (p.z / CELL | 0) * C + (p.x / CELL | 0); for (const d of [0, 1, -1, C, -C, C + 1, C - 1, 1 - C, -1 - C]) open[c + d] = 1; const b = biomeAt(p.x, p.z); p.biome = b.snow > .5 ? 'snow' : b.dry > .5 ? 'dry' : 'green'; }
  const cost = new Float32Array(C * C); for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { const x = (i + .5) * CELL, z = (j + .5) * CELL; cost[j * C + i] = open[j * C + i] ? 1 + forestAt(x, z) * .8 + clamp((height(x, z) - 9) / 10) : 0; }
  // binary-heap A*
  const g = new Float32Array(C * C), from = new Int32Array(C * C), mark = new Int32Array(C * C); let stamp = 0;
  const path = (x0, z0, x1, z1, raw) => {
    const near = (x, z) => { let i = clamp(x / CELL | 0, 0, C - 1), j = clamp(z / CELL | 0, 0, C - 1); if (cost[j * C + i] > 0) return j * C + i; for (let r = 1; r < 40; r++) { let b = -1, bd = 1e9; for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= C || c >= C || cost[c * C + a] <= 0) continue; const d = di * di + dj * dj; if (d < bd) { bd = d; b = c * C + a; } } if (b >= 0) return b; } return -1; };
    const s = near(x0, z0), e = near(x1, z1); if (s < 0 || e < 0) return null; const ex = e % C, ez = e / C | 0; stamp++;
    const hp = [], hf = []; const push = (k, f) => { let i = hp.length; hp.push(k); hf.push(f); while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hp[i] = hp[p]; hf[i] = hf[p]; i = p; } hp[i] = k; hf[i] = f; };
    const pop = () => { const r = hp[0], k = hp.pop(), f = hf.pop(); if (hp.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= hp.length) break; if (c + 1 < hp.length && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; hp[i] = hp[c]; hf[i] = hf[c]; i = c; } hp[i] = k; hf[i] = f; } return r; };
    g[s] = 0; from[s] = -1; mark[s] = stamp; push(s, 0); let found = false, guard = 0;
    while (hp.length && guard++ < 60000) { const k = pop(); if (k === e) { found = true; break; } const kx = k % C, kz = k / C | 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const nx = kx + dx, nz = kz + dz; if (nx < 0 || nz < 0 || nx >= C || nz >= C) continue; const q = nz * C + nx, c = cost[q]; if (c <= 0) continue; if (dx && dz && (cost[kz * C + nx] <= 0 || cost[nz * C + kx] <= 0)) continue; const ng = g[k] + (dx && dz ? 1.414 : 1) * (c + cost[k]) * .5; if (mark[q] !== stamp || ng < g[q] - 1e-4) { g[q] = ng; from[q] = k; mark[q] = stamp; push(q, ng + Math.hypot(nx - ex, nz - ez) * .62); } } }
    if (!found) return null; const cells = []; for (let k = e; k >= 0; k = from[k]) cells.push(k); cells.reverse(); if (raw) return cells;
    // straighten where the way is clear
    const pts = cells.map(k => [(k % C + .5) * CELL, ((k / C | 0) + .5) * CELL]); pts[0] = [x0, z0]; const endOk = cost[clamp(z1 / CELL | 0, 0, C - 1) * C + clamp(x1 / CELL | 0, 0, C - 1)] > 0; if (endOk) pts[pts.length - 1] = [x1, z1];
    const clear = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 4); let c0 = 0; for (let i = 0; i <= n; i++) { const c = cost[((a[1] + (b[1] - a[1]) * i / n) / CELL | 0) * C + ((a[0] + (b[0] - a[0]) * i / n) / CELL | 0)]; if (c <= 0) return false; if (i && Math.abs(c - c0) > .22) return false; c0 = c; } return true; };
    const out = [pts[0]]; let i = 0; while (i < pts.length - 1) { let j = Math.min(pts.length - 1, i + 14); while (j > i + 1 && !clear(pts[i], pts[j])) j--; out.push(pts[j]); i = j; } return out;
  };
  // roads: a spanning tree over the places, plus a few short cuts
  const roads = []; { const E = []; for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) E.push([Math.hypot(P[a].x - P[b].x, P[a].z - P[b].z), a, b]); E.sort((a, b) => a[0] - b[0]); const r = P.map((_, i) => i), f = i => r[i] === i ? i : (r[i] = f(r[i])); const deg = P.map(() => 0); const add = (a, b) => { const c = path(P[a].x, P[a].z, P[b].x, P[b].z, true); if (!c) return; for (const k of c) cost[k] = Math.min(cost[k], .62); deg[a]++; deg[b]++; const pts = []; for (let i = 0; i < c.length; i++) if (i % 2 === 0 || i === c.length - 1) pts.push([(c[i] % C + .5) * CELL, ((c[i] / C | 0) + .5) * CELL]); pts[0] = [P[a].x, P[a].z]; pts[pts.length - 1] = [P[b].x, P[b].z]; roads.push(pts); }; for (const [d, a, b] of E) if (f(a) !== f(b)) { r[f(a)] = f(b); add(a, b); } for (const [d, a, b] of E) if (d < 230 && ((deg[a] < 2 && P[a].type !== 'village') || (deg[b] < 2 && P[b].type !== 'village')) && deg[a] < 4 && deg[b] < 4) add(a, b); }
  const speedAt = (x, z) => { const c = cost[clamp(z / CELL | 0, 0, C - 1) * C + clamp(x / CELL | 0, 0, C - 1)]; return c <= 0 ? .55 : clamp(1.32 - (c - .62) * .55, .62, 1.32); };
  const isOpen = (x, z) => cost[clamp(z / CELL | 0, 0, C - 1) * C + clamp(x / CELL | 0, 0, C - 1)] > 0;
  // whose land it is: the people of the nearest home, sooner over the same kind of ground
  { const hs = P.filter(p => p.type === 'home'); hs.forEach((h, i) => { h.cul = HOMEC[i % HOMEC.length]; }); for (const p of P) if (!p.cul && p.type !== 'village') { let b = 1e9; for (const h of hs) { const d = Math.hypot(h.x - p.x, h.z - p.z) * (h.biome === p.biome ? 1 : 1.7); if (d < b) { b = d; p.cul = h.cul; } } } for (const p of P) if (!p.cul) p.cul = P[p.of].cul; }
  return { H, N, G, height, places: P, roads, path, speedAt, isOpen, cost };
}
