// The campaign map: land, sea and mountains, where every place stands, the roads, and path finding.
import { produce } from './market.js';
import { MAP, NAMES, TOWNS, HOMEC, noise, fbm, clamp, lerp, sstep, rng, hash } from './data.js';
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

export const land = { m: null };       // the country as last built, for the ground of a battle
export const WET = .15;                // the level of all water
// ---- the ground of a battle is the ground of the map: five metres to a step of the map, three to a step of height.
// o: x, z on the map; a: which way the attackers look. h(x, z) is the height in metres above the middle of the field
export const KM = 5, VM = 3;
export function lie(o) {
  const M = land.m; if (!M || !o) return null; const c = Math.cos(o.a || 0), s = Math.sin(o.a || 0), oz = o.oz || 0, to = (x, z) => [o.x + (x * c + (z - oz) * s) / KM, o.z + (-x * s + (z - oz) * c) / KM], h0 = Math.max(.6, M.smooth(o.x, o.z));
  const h = (x, z) => { const p = to(x, z); return (M.smooth(p[0], p[1]) - h0) * VM; };
  const back = (X, Z) => { const dx = (X - o.x) * KM, dz = (Z - o.z) * KM; return [dx * c - dz * s, dx * s + dz * c + oz]; };
  const roads = []; for (const r of M.roads) for (let i = 1; i < r.length; i++) { const a = back(...r[i - 1]), b = back(...r[i]); if (Math.min(Math.hypot(...a), Math.hypot(...b)) < 300) roads.push([...a, ...b]); }
  return { h, to, roads, wet: (WET - h0) * VM, wood: (x, z) => forestAt(...to(x, z)), bio: (x, z) => biomeAt(...to(x, z)), rough: (x, z) => fbm(x / 23, z / 23, 2, o.x | 0) };
}
// the ground where two armies would meet, in a word, and what it does to a fight
export function soil(x, z) { const M = land.m, b = biomeAt(x, z); let lo = 99, hi = -99, wet = 0; for (let j = -12; j <= 12; j += 6) for (let i = -12; i <= 12; i += 6) { const h = M.height(x + i, z + j); lo = Math.min(lo, h); hi = Math.max(hi, h); if (h < WET + .1) wet++; } return wet > 2 ? ['حد المي', 'المي بتبطّئ اللي بيقطعها للنص'] : forestAt(x, z) > .45 ? ['غابة', 'الشجر بيوقف الأسهم'] : b.snow > .5 ? ['ثلج', 'الكل أبطأ بالثلج'] : hi - lo > 6 ? ['تلال', 'اللي فوق بيرمي أبعد، والطلعة بتبطّئ'] : b.dry > .5 ? ['صحرا', 'الرمل بيبطّئ شوي'] : ['سهل', 'أرض مفتوحة، منيحة للخيل']; }
// a place stands on its own spot, its gate to the south as on the map
export const seat = p => ({ x: p.x, z: p.z, a: Math.PI, oz: p.type === 'village' ? 14 : p.type === 'castle' ? 27 : 44 });
// the best spot for a field close to where the armies met: little water and no great slope between them
export function field(x, z, a) {
  const M = land.m; if (!M) return null; let best = null, bs = 1e9; const c = Math.cos(a), s = Math.sin(a);
  for (const [i, j] of [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7], [10, 10], [-10, 10], [10, -10], [-10, -10], [18, 0], [-18, 0], [0, 18], [0, -18]]) { const X = x + i, Z = z + j; let q = Math.hypot(i, j) * .12, lo = 99, hi = -99; for (let v = -3; v <= 3; v++) for (let u = -2; u <= 2; u++) { const lx = u * 6, lz = v * 6, h = M.smooth(X + lx * c + lz * s, Z - lx * s + lz * c); if (h < WET + .3) q += 1; lo = Math.min(lo, h); hi = Math.max(hi, h); } q += Math.max(0, hi - lo - 15) * .9; if (q < bs) { bs = q; best = { x: Math.round(X * 10) / 10, z: Math.round(Z * 10) / 10, a: Math.round(a * 100) / 100 }; } }
  return best;
}

// Hills, valleys and rivers, laid over the country once every place and road has its spot, so none of those ever moves:
// the roads keep to the valleys and each place to its own level ground.
function shape(H, P, roads, height) {
  const D = new Float32Array(N * N).fill(99), K = new Float32Array(N * N).fill(1), W = new Float32Array(N * N).fill(99);
  const line = (F, ax, az, bx, bz, r) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1; for (let j = Math.max(0, (Math.min(az, bz) - r) / G | 0); j <= Math.min(N - 1, (Math.max(az, bz) + r) / G + 1); j++) for (let i = Math.max(0, (Math.min(ax, bx) - r) / G | 0); i <= Math.min(N - 1, (Math.max(ax, bx) + r) / G + 1); i++) { const x = i * G, z = j * G, t = clamp(((x - ax) * dx + (z - az) * dz) / l), d = Math.hypot(x - ax - dx * t, z - az - dz * t), k = j * N + i; if (d < F[k]) F[k] = d; } };
  for (const r of roads) for (let i = 1; i < r.length; i++) line(D, r[i - 1][0], r[i - 1][1], r[i][0], r[i][1], 46);
  for (const p of P) { const r = p.type === 'village' ? 25 : p.type === 'castle' ? 31 : 42; for (let j = Math.max(0, (p.z - r - 40) / G | 0); j <= Math.min(N - 1, (p.z + r + 40) / G + 1); j++) for (let i = Math.max(0, (p.x - r - 40) / G | 0); i <= Math.min(N - 1, (p.x + r + 40) / G + 1); i++) { const k = j * N + i; K[k] = Math.min(K[k], sstep(r, r + 38, Math.hypot(i * G - p.x, j * G - p.z))); } }
  // rivers: from the lake and the ranges down to the sea, around the places, over as few roads as can be
  const water = [], bridges = [], at = (x, z) => H[clamp(Math.round(z / G), 0, N - 1) * N + clamp(Math.round(x / G), 0, N - 1)];
  { const M = MAP / 10, cs = new Float32Array(M * M), used = new Uint8Array(M * M); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = i * 10 + 5, z = j * 10 + 5, h = at(x, z); let c = 1 + Math.max(0, h - 5) * .22 + noise(x / 40, z / 40, 131) * 3; const d = D[Math.round(z / G) * N + Math.round(x / G)]; if (d < 9) c += 9; else if (d < 20) c += 2.5; for (const p of P) { const e = Math.hypot(p.x - x, p.z - z), r = p.type === 'village' ? 34 : p.type === 'castle' ? 40 : 52; if (e < r) c += 400; else if (e < r + 14) c += 4; } cs[j * M + i] = h < .3 ? .4 : c; }
    for (const [u, v] of [[.60, .55], [.45, .33], [.86, .40], [.47, .73], [.80, .80]]) { const s = Math.round(v * M) * M + Math.round(u * M), g = new Float32Array(M * M).fill(1e9), f = new Int32Array(M * M).fill(-1), lake = q => Math.hypot(q % M / M - .60, ((q / M | 0) / M - .55) * 1.3) < .09; g[s] = 0; const Q = [s]; let e = -1; while (Q.length) { let b = 0; for (let i = 1; i < Q.length; i++) if (g[Q[i]] < g[Q[b]]) b = i; const k = Q.splice(b, 1)[0]; if (used[k] || (cs[k] === Math.fround(.4) && !(lake(s) && lake(k)))) { e = k; break; } const x = k % M, z = k / M | 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const a = x + dx, c = z + dz; if ((!dx && !dz) || a < 0 || c < 0 || a >= M || c >= M) continue; const n = c * M + a, w = g[k] + cs[n] * (dx && dz ? 1.414 : 1); if (w < g[n]) { if (g[n] === 1e9) Q.push(n); g[n] = w; f[n] = k; } } }
      if (e < 0) continue; const L = []; for (let k = e; k >= 0; k = f[k]) { L.push([k % M * 10 + 5, (k / M | 0) * 10 + 5]); } for (const [x, z] of L) used[(z / 10 | 0) * M + (x / 10 | 0)] = 1; L.reverse(); let S = L.map(([x, z], i) => i && i < L.length - 1 ? [x + (noise(x / 23, z / 23, 141) - .5) * 9, z + (noise(x / 23, z / 23, 142) - .5) * 9] : [x, z]); for (let n = 0; n < 2; n++) { const T = [S[0]]; for (let i = 1; i < S.length; i++) { const a = S[i - 1], b = S[i]; T.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } T.push(S[S.length - 1]); S = T; } water.push(S); } }
  const wide = 5.4; for (const S of water) for (let i = 1; i < S.length; i++) line(W, S[i - 1][0], S[i - 1][1], S[i][0], S[i][1], 60);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, x = i * G, z = j * G; let h = H[k]; if (h > 1.5) {
    const m = K[k] * sstep(5, 40, D[k]) * sstep(1.5, 6, h) * sstep(9, 34, W[k]), dry = biomeAt(x, z).dry;
    const a = clamp(noise(x / 88, z / 88, 151) * .72 + noise(x / 37, z / 37, 152) * .28), hill = Math.pow(sstep(.34, .92, a), 1.15) * 27; // rounded hills
    const rg = 1 - Math.abs(noise(x / 64 + 9, z / 64, 153) * 2 - 1), ridge = Math.pow(sstep(.62, .98, rg), 1.4) * sstep(.42, .66, noise(x / 150, z / 150, 154)) * 17;
    let q = (hill + ridge + (fbm(x / 21, z / 21, 2, 155)) * 3.2) * m; if (dry > .05) { const st = 6.5, t = q / st, f = t - Math.floor(t), y = (Math.floor(t) + sstep(.52, .95, f)) * st; q = lerp(q, y, dry * .8); } // flat topped in the dry south
    h += Math.max(-1.2, q); }
    if (W[k] < 40) { const c = W[k] < wide ? -2.4 + sstep(1.5, wide, W[k]) * 2.7 : .3 + (W[k] - wide) * .40 + Math.pow(Math.max(0, W[k] - 14), 1.6) * .10; if (h > c) { const e = clamp((h - c) / 5); h = lerp(h, c, e * e * (3 - 2 * e) * (W[k] < wide + 3 ? 1 : .96)); if (W[k] < wide) h = Math.min(h, c); } }
    H[k] = h; }
  // a bridge wherever a road goes over
  for (const r of roads) for (let i = 1; i < r.length; i++) for (const S of water) for (let n = 1; n < S.length; n++) { const [ax, az] = r[i - 1], [bx, bz] = r[i], [cx, cz] = S[n - 1], [dx, dz] = S[n], q = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (!q) continue; const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / q, v = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / q; if (t < 0 || t > 1 || v < 0 || v > 1) continue; const x = ax + (bx - ax) * t, z = az + (bz - az) * t, l = Math.hypot(bx - ax, bz - az); if (bridges.some(b => Math.hypot(b.x - x, b.z - z) < 16)) continue; bridges.push({ x, z, dx: (bx - ax) / l, dz: (bz - az) / l, half: 9.5, y: 2.6 }); }
  return { water, bridges };
}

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
  // the way that is open closest to a point, for whoever stood where the land is steep or wet now
  function nearest(x, z) { const i = clamp(x / CELL | 0, 0, C - 1), j = clamp(z / CELL | 0, 0, C - 1); if (cost[j * C + i] > 0) return null; let b = null, bd = 1e9; for (let r = 1; r < 60 && !b; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= C || c >= C || cost[c * C + a] <= 0) continue; const d = di * di + dj * dj; if (d < bd) { bd = d; b = [(a + .5) * CELL, (c + .5) * CELL]; } } return b; }
  function refit() { // what can be crossed once hills, valleys and rivers are in: roads always, the rest by slope
    const way = new Uint8Array(C * C); for (let k = 0; k < C * C; k++) if (cost[k] > 0 && cost[k] < .63) way[k] = 1; for (const p of P) { const c = (p.z / CELL | 0) * C + (p.x / CELL | 0); for (const d of [0, 1, -1, C, -C, C + 1, C - 1, 1 - C, -1 - C]) way[c + d] ||= 2; }
    for (let j = 1; j < C - 1; j++) for (let i = 1; i < C - 1; i++) { const k = j * C + i; if (way[k] !== 1) continue; for (const [a, b] of [[1, 1], [-1, 1]]) if (way[k + b * C + a] === 1 && way[k + a] !== 1 && way[k + b * C] !== 1) way[k + a] = 3; }
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { const k = j * C + i, x = (i + .5) * CELL, z = (j + .5) * CELL, h = height(x, z), sl = Math.max(Math.abs(height(x + 6, z) - height(x - 6, z)), Math.abs(height(x, z + 6) - height(x, z - 6))); if (way[k]) { cost[k] = way[k] === 1 ? .62 : 1; continue; } cost[k] = i > 1 && j > 1 && i < C - 2 && j < C - 2 && h > 1 && h < 31 && sl < 9.5 ? 1 + forestAt(x, z) * .8 + clamp((h - 9) / 16) * .7 + clamp((sl - 1.5) / 8) * 1.1 : 0; }
    const seen = new Uint8Array(C * C), q = [(P[0].z / CELL | 0) * C + (P[0].x / CELL | 0)]; seen[q[0]] = 1; while (q.length) { const k = q.pop(); for (const d of [1, -1, C, -C]) if (cost[k + d] > 0 && !seen[k + d]) { seen[k + d] = 1; q.push(k + d); } } for (let k = 0; k < C * C; k++) if (!seen[k]) cost[k] = 0; }
  const isOpen = (x, z) => cost[clamp(z / CELL | 0, 0, C - 1) * C + clamp(x / CELL | 0, 0, C - 1)] > 0;
  // whose land it is: the people of the nearest home, sooner over the same kind of ground
  { const hs = P.filter(p => p.type === 'home'); hs.forEach((h, i) => { h.cul = HOMEC[i % HOMEC.length]; }); { const far = (p, c) => Math.min(...hs.filter(h => h.cul === c).map(h => Math.hypot(h.x - p.x, h.z - p.z) * (h.biome === p.biome ? 1 : 1.35))), all = [...new Set(HOMEC)]; // every people gets a city and two castles of its own before the rest goes to whoever is nearest
      for (const [t, k] of [['city', 1], ['castle', 2]]) { const L = P.filter(p => p.type === t), E = []; for (const p of L) for (const c of all) E.push([far(p, c), p, c]); E.sort((a, b) => a[0] - b[0]); const n = {}; let need = all.length * k; for (const [d, p, c] of E) if (!p.cul && (n[c] || 0) < k) { p.cul = c; n[c] = (n[c] || 0) + 1; need--; } for (const [d, p, c] of E) p.cul ??= c; } } for (const p of P) if (!p.cul) p.cul = P[p.of].cul; const nth = {}; for (const p of P) { const k = p.cul + p.type, L = TOWNS[p.cul][p.type]; nth[k] = nth[k] || 0; p.old = p.name; p.name = L[nth[k]] || p.name; nth[k]++; } } produce(P, height, forestAt);
  const { water, bridges } = shape(H, P, roads, height); refit();
  // the height at a point without the corners of the grid: a battle is fought on this
  const B = (a, f) => a[0] * (1 - f) ** 3 / 6 + a[1] * (4 - 6 * f * f + 3 * f ** 3) / 6 + a[2] * (1 + 3 * f + 3 * f * f - 3 * f ** 3) / 6 + a[3] * f ** 3 / 6;
  const smooth = (x, z) => { if (x < 0 || z < 0 || x > MAP || z > MAP) { const d = Math.max(-x, -z, x - MAP, z - MAP); return lerp(smooth(clamp(x, 0, MAP), clamp(z, 0, MAP)), -9, clamp(d / 60)); } const u = x / G, v = z / G, i = Math.min(N - 2, u | 0), j = Math.min(N - 2, v | 0), q = [0, 0, 0, 0]; for (let b = 0; b < 4; b++) { const k = clamp(j + b - 1, 0, N - 1) * N; q[b] = B([H[k + Math.max(0, i - 1)], H[k + i], H[k + i + 1], H[k + Math.min(N - 1, i + 2)]], u - i); } return B(q, v - j); };
  // where a figure stands: on the ground, or on a bridge
  const surf = (x, z) => { for (const b of bridges) { const dx = x - b.x, dz = z - b.z; if (dx * dx + dz * dz < 420) { const s = dx * b.dx + dz * b.dz, a = Math.abs(dz * b.dx - dx * b.dz); if (a < 7.5 && Math.abs(s) < b.half + 3) return Math.max(height(x, z), b.y - Math.max(0, Math.abs(s) - b.half) * .5); } } return height(x, z); };
  // what kind of ground each castle and town stands on: it decides how hard it is to take
  for (const p of P) { p.tr = []; if (p.type === 'village') continue; let bd = 999, wd = 0; for (let x = -84; x <= 84; x += 4) for (let z = -84; z <= 84; z += 4) { const d = Math.hypot(x, z); if (d < bd && height(p.x + x, p.z + z) < WET) bd = d; } for (let a = 0; a < 24; a++) for (const r of [34, 44, 56]) wd += forestAt(p.x + Math.cos(a * .2618) * r, p.z + Math.sin(a * .2618) * r) / 72; if (p.type !== 'home' && p.h > 11.1) p.tr.push('hill'); else if (bd < 82) p.tr.push('water'); else if (wd > .24) p.tr.push('wood'); if (p.biome === 'dry') p.tr.push('sand'); if (p.biome === 'snow') p.tr.push('snow'); }
  return land.m = { H, N, G, height, smooth, surf, places: P, roads, path, speedAt, isOpen, cost, nearest, water, bridges };
}
