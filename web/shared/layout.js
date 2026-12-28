// Battle grounds and towns: what stands where, what blocks, what can be walked on. Metres; attackers come from -z.
import { fbm, noise, rng, clamp, lerp, sstep } from './data.js';
export const STEPS = 24;       // treads in a flight of stairs
export const CLIMB = { up: 1.0, down: 1.25, stU: 1.5, stD: 1.75 }; // metres a second: up and down a ladder (height), up and down stairs (along the ground)
export const WALL_H = 6;      // height of the wall walk

export function buildLayout(o) { // {kind:'field'|'fort'|'village', seed, biome, size:'castle'|'city'}
  const R = rng(o.seed * 7 + 3), L = { ...o, boxes: [], circles: [], plats: [], ramps: [], ladders: [], houses: [], props: [], trees: [], towers: [], posts: [], gate: null };
  const S = o.seed % 997;
  if (o.kind === 'field') {
    L.half = 135; const amp = o.biome === 'dry' ? 4.5 : 6.5;
    L.ground = (x, z) => fbm(x / 74 + S, z / 74, 3, 5) * amp + fbm(x / 21, z / 21 + S, 2, 9) * .55;
    const dens = o.biome === 'dry' ? .22 : o.biome === 'snow' ? .5 : .42;
    for (let i = 0; i < 460; i++) { const x = (R() * 2 - 1) * 175, z = (R() * 2 - 1) * 175; const f = noise(x / 34 + S, z / 34, 15); const edge = Math.max(Math.abs(x), Math.abs(z)); if (f < 1 - dens - (edge > 128 ? .35 : 0)) continue; if (edge < 125 && Math.abs(x) < 60 && Math.abs(z) < 74 && f < .86) continue; L.trees.push({ x, z, s: .8 + R() * .5, k: R() }); if (edge < 140) L.circles.push([x, z, .45]); }
    for (let i = 0; i < 26; i++) { const x = (R() * 2 - 1) * 130, z = (R() * 2 - 1) * 130, s = .5 + R() * 1.5; L.props.push({ t: 'rock', x, z, r: R() * 6.28, s }); if (s > .8) L.circles.push([x, z, s * .8]); }
    L.spawnA = { x: 0, z: -72, yaw: 0 }; L.spawnD = { x: 0, z: 72, yaw: Math.PI };
    if (o.pit) { const g = L.ground; L.ground = (x, z) => { const d = Math.hypot(x, z), k = sstep(26, 70, d); return k ? g(x, z) * k : 0; }; const far = p => Math.hypot(p.x ?? p[0], p.z ?? p[1]) > 30; L.trees = L.trees.filter(far); L.props = L.props.filter(far); L.circles = L.circles.filter(far); L.spawnA = { x: 0, z: -7, yaw: 0 }; L.spawnD = { x: 0, z: 7, yaw: Math.PI }; }
  } else if (o.kind === 'village') {
    L.half = 110; L.ground = (x, z) => { const d = Math.hypot(x, z - 14); return (fbm(x / 70 + S, z / 70, 3, 5) * 5) * sstep(34, 78, d) + fbm(x / 24, z / 24 + S, 2, 9) * .25; };
    const put = (x, z, w, d, h, r, k) => { L.houses.push({ x, z, w, d, h, r, k }); const c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r)); const bw = (w * c + d * s) / 2, bd = (w * s + d * c) / 2; L.boxes.push([x - bw, z - bd, x + bw, z + bd, -2, 6]); };
    const ring = 9 + (R() * 3 | 0); for (let i = 0; i < ring; i++) { const a = i / ring * 6.283 + R() * .25, d = 19 + R() * 17; const x = Math.cos(a) * d, z = 14 + Math.sin(a) * d * .85; if (Math.abs(x) < 6 && z < 10) continue; put(x, z, 7 + R() * 3, 6 + R() * 2.5, 3.2 + R() * .8, (R() * 4 | 0) * Math.PI / 2, i % 4 === 0 ? 'dome' : 'flat'); }
    L.props.push({ t: 'well', x: 0, z: 13, r: 0, s: 1 }); L.circles.push([0, 13, 1.5]);
    for (let i = 0; i < 16; i++) { const a = R() * 6.283, d = 9 + R() * 34, x = Math.cos(a) * d, z = 14 + Math.sin(a) * d; if (hitBox(L, x, z, 1.2)) continue; L.props.push({ t: ['hay', 'cart', 'crate', 'sacks', 'barrel', 'jar'][i % 6], x, z, r: R() * 6.28, s: 1 }); L.circles.push([x, z, i % 6 === 1 ? 1.2 : .7]); }
    for (let i = 0; i < 150; i++) { const a = R() * 6.283, d = 46 + R() * 90, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 16 && z < 0 && z > -95) continue; if (R() < .4 && d < 95) continue; L.trees.push({ x, z, s: .75 + R() * .5, k: R() }); L.circles.push([x, z, .45]); }
    L.fields = [{ x: -52, z: -4, w: 34, d: 26 }, { x: 54, z: 2, w: 30, d: 30 }]; L.spawnA = { x: 0, z: -64, yaw: 0 }; L.spawnD = { x: 0, z: 2, yaw: Math.PI }; L.enter = { x: 0, z: -22, yaw: 0 };
    L.spots = [{ t: 'market', x: 5, z: 9 }, { t: 'recruit', x: -5.5, z: 10 }];
  } else {
    const city = o.size === 'city', W = city ? 46 : 32, D = city ? 88 : 54; L.half = 105; L.W = W; L.D = D; L.city = city;
    L.ground = (x, z) => { const inX = Math.abs(x) - W - 6, k = sstep(-9, -46, z), side = sstep(0, 40, inX); const out = Math.max(k, side); return (fbm(x / 66 + S, z / 66, 3, 5) * 4 - 1.6) * out; };
    const T = 3.4, H = WALL_H; // wall thickness and walk height
    const box = (a, b, c, d, y0, y1, k) => L.boxes.push([a, b, c, d, y0, y1, k]);
    const lad = city ? [-31, -20, 20, 31] : [-22, -13, 13, 22];
    // front wall: solid below the walk, parapet on the outer edge with gaps where ladders go up
    box(-W, 0, -3, T, -4, H - .02); box(3, 0, W, T, -4, H - .02); box(-3, 0, 3, T, 4.2, H - .02);
    L.plats.push([-W, 0, W, T, H]);
    { let x = -W; for (const l of lad) { box(x, 0, l - .95, .55, H - .1, H + 1.25); x = l + .95; } box(x, 0, W, .55, H - .1, H + 1.25); }
    // side and back walls
    box(-W - T, -1, -W, D + T, -4, 14); box(W, -1, W + T, D + T, -4, 14); box(-W, D, W, D + T, -4, 14);
    // towers: gate pair in front of the wall line, corners, and along the sides
    for (const s of [-1, 1]) { L.towers.push({ x: s * 6.2, z: -.6, r: 3.0, h: 10.5, sq: 1 }); box(s * 6.2 - 3, -3.6, s * 6.2 + 3, .05, -4, 13); L.towers.push({ x: s * (W + 1.6), z: .8, r: 4.4, h: 11.5 }); L.circles.push([s * (W + 1.6), .8, 4.4]); L.towers.push({ x: s * (W + 1.6), z: D + 1.6, r: 4.4, h: 11.5 }); if (city) L.towers.push({ x: s * (W + 1.8), z: D * .5, r: 3.8, h: 10.5 }); }
    L.gate = { x: 0, z: .9, w: 6, hp: 1 }; L.ladderX = lad;
    for (const x of lad) L.ladders.push({ x, z0: -3.72, z1: 0, y: H, w: 1.15 });
    // stairs from the yard up to the walk
    const st = city ? [-26, 26] : [-17, 17]; for (const x of st) { const d = x < 0 ? 1 : -1; const x0 = x, x1 = x + d * 9.5; L.ramps.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: T, z1: T + 2.3, y0: x1 > x0 ? H : 0, y1: x1 > x0 ? 0 : H, foot: { x: x1 + d * .9, z: T + 1.2 }, top: { x: x0 + d * .5, z: T - 1.2 } }); }
    // keep
    const kz = D - (city ? 13 : 11), kw = city ? 11 : 9; L.keep = { x: 0, z: kz, w: kw * 2, d: 14, h: 13 }; box(-kw, kz - 7, kw, kz + 7, -2, 20);
    // houses in streets, a square in the middle
    const okH = (x, z, w, d) => { if (Math.abs(x) - w / 2 < 4.2 && z < kz) return false; for (const r of L.ramps) if (x - w / 2 < r.x1 + 2 && x + w / 2 > r.x0 - 2 && z - d / 2 < r.z1 + 3) return false; if (z - d / 2 < T + 6.5) return false; const sq = city ? [14, 30, 52] : [12, 18, 34]; if (Math.abs(x) - w / 2 < sq[0] && z + d / 2 > sq[1] && z - d / 2 < sq[2]) return false; if (Math.abs(x) - w / 2 < kw + 2.5 && z + d / 2 > kz - 11) return false; for (const h of L.houses) if (Math.abs(h.x - x) < (h.w + w) / 2 + 2.6 && Math.abs(h.z - z) < (h.d + d) / 2 + 2.6) return false; return Math.abs(x) + w / 2 < W - 1.2 && z + d / 2 < D - 1; };
    for (let i = 0, n = 0; i < 1500 && n < (city ? 26 : 7); i++) { const w = 7 + R() * 4, d = 6.5 + R() * 4, x = (R() * 2 - 1) * (W - w / 2 - 1.3), z = 11 + R() * (D - 16); if (!okH(x, z, w, d)) continue; const h = 3.4 + (city && R() < .45 ? 3 : 0) + R() * .6; L.houses.push({ x, z, w, d, h, r: 0, k: n === 0 && city ? 'hall' : n % 5 === 1 ? 'dome' : 'flat' }); box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, -2, h + 1); n++; }
    const sz = city ? 41 : 26; L.props.push({ t: city ? 'fountain' : 'well', x: 0, z: sz, r: 0, s: 1 }); L.circles.push([0, sz, city ? 2.7 : 1.5]);
    if (city) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * 10.5, z = 33.5 + i * 7; L.props.push({ t: 'stall', x, z, r: s > 0 ? -Math.PI / 2 : Math.PI / 2, s: 1, c: i + (s > 0 ? 3 : 0) }); box(x - 1.3, z - 1.9, x + 1.3, z + 1.9, -1, 2.4); }
    for (let i = 0; i < (city ? 26 : 16); i++) { const x = (R() * 2 - 1) * (W - 3), z = 9 + R() * (D - 14); if (hitBox(L, x, z, 1.0) || Math.abs(x) < 3.4 || L.circles.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + 1.2) || L.ramps.some(r => x > r.x0 - 1.8 && x < r.x1 + 1.8 && z < r.z1 + 2)) continue; L.props.push({ t: ['crate', 'barrel', 'sacks', 'cart', 'jar', 'hay', 'rack'][i % 7], x, z, r: R() * 6.28, s: 1 }); L.circles.push([x, z, i % 7 === 3 ? 1.1 : .6]); }
    for (let i = 0; i < 90; i++) { const x = (R() * 2 - 1) * 150, z = (R() * 2 - 1) * 150; if (Math.abs(x) < W + 16 && z > -20 && z < D + 18) continue; if (Math.abs(x) < 62 && z > -92 && z < 0) continue; L.trees.push({ x, z, s: .8 + R() * .5, k: R() }); if (Math.max(Math.abs(x), Math.abs(z)) < 118) L.circles.push([x, z, .45]); }
    for (let i = 0; i < (city ? 9 : 4); i++) { const x = (R() * 2 - 1) * (W - 4), z = 10 + R() * (D - 18); if (hitBox(L, x, z, 1.6) || Math.abs(x) < 4 || L.circles.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + 1.4) || L.ramps.some(r => x > r.x0 - 2 && x < r.x1 + 2 && z < r.z1 + 2)) continue; L.trees.push({ x, z, s: .7 + R() * .3, k: R(), in: 1 }); L.circles.push([x, z, .45]); }
    for (let x = -W + 3; x <= W - 3; x += 2.6) if (!lad.some(l => Math.abs(l - x) < .8)) L.posts.push({ x, z: 1.35 });
    L.spawnA = { x: 0, z: -66, yaw: 0 }; L.spawnD = { x: 0, z: city ? 22 : 16, yaw: Math.PI }; L.enter = { x: 0, z: 10, yaw: 0 };
    L.spots = city ? [{ t: 'market', x: 6.5, z: 40 }, { t: 'smith', x: -6.5, z: 47 }, { t: 'recruit', x: -6.5, z: 34 }, { t: 'keep', x: 0, z: kz - 9 }] : [{ t: 'recruit', x: -6, z: 22 }, { t: 'market', x: 6, z: 22 }, { t: 'keep', x: 0, z: kz - 9 }];
  }
  return L;
}
function hitBox(L, x, z, r) { for (const b of L.boxes) if (x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r && b[4] < 1) return true; return false; }

// ---------------------------------------------------------------- ground, walls and stairs, for people and arrows
export class Field {
  constructor(L, ladders = true) {
    this.L = L; this.gateOpen = !L.gate; this.useLadders = ladders; this.half = L.half; const G = this.g = 6, o = this.o = L.half + 60, n = this.n = Math.ceil(o * 2 / G); this.cb = Array.from({ length: n * n }, () => null); this.cc = Array.from({ length: n * n }, () => null);
    const put = (arr, x0, z0, x1, z1, v) => { for (let j = Math.max(0, (z0 + o) / G | 0); j <= Math.min(n - 1, (z1 + o) / G | 0); j++) for (let i = Math.max(0, (x0 + o) / G | 0); i <= Math.min(n - 1, (x1 + o) / G | 0); i++) (arr[j * n + i] ??= []).push(v); };
    for (const b of L.boxes) put(this.cb, b[0] - 1, b[1] - 1, b[2] + 1, b[3] + 1, b); for (const c of L.circles) put(this.cc, c[0] - c[2] - 1, c[1] - c[2] - 1, c[0] + c[2] + 1, c[1] + c[2] + 1, c);
    if (L.gate) { this.door = [-3, .3, 3, 1.3, -2, 4.4]; put(this.cb, -4, -1, 4, 2, this.door); }
  }
  // the highest surface at or below foot level (plus a step)
  floor(x, z, y) {
    const L = this.L; let h = L.ground(x, z); const step = y + .75;
    for (const p of L.plats) if (x >= p[0] && x <= p[2] && z >= p[1] && z <= p[3] && p[4] <= step && p[4] > h) h = p[4];
    for (const r of L.ramps) if (x >= r.x0 && x <= r.x1 && z >= r.z0 - .1 && z <= r.z1) { const v = lerp(r.y0, r.y1, (x - r.x0) / (r.x1 - r.x0)); if (v <= step + .25 && v > h) h = v; }
    if (this.useLadders) for (const l of L.ladders) if (Math.abs(x - l.x) < l.w * .62 && z >= l.z0 && z <= l.z1 + .02) { const v = (z - l.z0) / (l.z1 - l.z0) * l.y; if (v <= step + .6 && v > h) h = v; }
    return h;
  }
  onLadder(x, z, y) { if (this.useLadders) for (const l of this.L.ladders) if (Math.abs(x - l.x) < l.w * .75 && z > l.z0 - .3 && z < l.z1 && y < l.y - .2 && y > -1.5) return l; return null; }
  onRamp(x, z, y) { for (const r of this.L.ramps) if (x >= r.x0 && x <= r.x1 && z >= r.z0 - .1 && z <= r.z1) { const v = lerp(r.y0, r.y1, (x - r.x0) / (r.x1 - r.x0)); if (Math.abs(v - y) < .9) return r; } return null; }
  // how far a step may go: ladders and stairs are climbed, not run over. Returns the part of the step that is allowed
  pace(e, dx, dz, dt) { const lad = this.onLadder(e.x, e.z, e.y); if (lad && e.y > this.L.ground(e.x, e.z) + .06 || lad && dz > 0) { const top = (dz > 0 ? CLIMB.up : CLIMB.down) / (lad.y / (lad.z1 - lad.z0)) * dt; const d = Math.abs(dz); return d > top ? top / d : 1; } const r = this.onRamp(e.x, e.z, e.y); if (r) { const up = dx * (r.y1 > r.y0 ? 1 : -1), d = Math.hypot(dx, dz), top = (up > d * .3 ? CLIMB.stU : up < -d * .3 ? CLIMB.stD : 3) * dt; return d > top ? top / d : 1; } return 1; }
  // slide along walls; e has x,z,y; r is the body radius
  move(e, dx, dz, r = .38) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .3)); dx /= n; dz /= n; const lad = this.onLadder(e.x, e.z, e.y);
    for (let i = 0; i < n; i++) { let x = e.x + dx, z = e.z + dz; const H = this.half + (this.L.kind === 'field' ? 8 : 0); x = clamp(x, -H, H); z = clamp(z, -H, H); if (this.L.pit) { const d = Math.hypot(x, z), m = this.L.pit - r; if (d > m) { x *= m / d; z *= m / d; } }
      if (lad) { x = lerp(x, lad.x, .25); if (z > lad.z0 && z < lad.z1 + .8) { const y = this.floor(x, z, e.y + .4); if (y - e.y < 1.6) { e.x = clamp(x, lad.x - .45, lad.x + .45); e.z = z; e.y = Math.max(e.y, y); continue; } } }
      const y0 = e.y + .45, y1 = e.y + 1.5; const k = this.cellAt(x, z); const B = this.cb[k];
      if (B) for (let q = 0; q < 2; q++) for (const b of B) { if (b === this.door && this.gateOpen) continue; if (b[4] >= y1 || b[5] <= y0) continue; const cx = clamp(x, b[0], b[2]), cz = clamp(z, b[1], b[3]); let ex = x - cx, ez = z - cz, d = ex * ex + ez * ez; if (d >= r * r) continue; if (this.useLadders && this.onLadder(x, z, e.y)) continue; if (d > 1e-7) { d = Math.sqrt(d); x = cx + ex / d * r; z = cz + ez / d * r; } else { const a = x - b[0], c = b[2] - x, f = z - b[1], g = b[3] - z, m = Math.min(a, c, f, g); if (m === a) x = b[0] - r; else if (m === c) x = b[2] + r; else if (m === f) z = b[1] - r; else z = b[3] + r; } }
      const Cc = this.cc[k]; if (Cc && e.y < 3) for (const c of Cc) { const ex = x - c[0], ez = z - c[1], R = c[2] + r, d = ex * ex + ez * ez; if (d < R * R && d > 1e-7) { const s = R / Math.sqrt(d); x = c[0] + ex * s; z = c[1] + ez * s; } }
      e.x = x; e.z = z; const h = this.floor(x, z, e.y); if (h > e.y) e.y = h; }
  }
  cellAt(x, z) { const n = this.n; return clamp((z + this.o) / this.g | 0, 0, n - 1) * n + clamp((x + this.o) / this.g | 0, 0, n - 1); }
  // does a point hit something solid?
  solid(x, y, z) { if (y < this.L.ground(x, z)) return true; const B = this.cb[this.cellAt(x, z)]; if (B) for (const b of B) if (!(b === this.door && this.gateOpen) && x > b[0] && x < b[2] && z > b[1] && z < b[3] && y > b[4] && y < b[5]) return true; return false; }
  clear(x0, z0, x1, z1, y = 1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 1.1); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; const B = this.cb[this.cellAt(x, z)]; if (B) for (const b of B) if (!(b === this.door && this.gateOpen) && x > b[0] - .5 && x < b[2] + .5 && z > b[1] - .5 && z < b[3] + .5 && b[4] < y && b[5] > y) return false; } return true; }
  zone(x, z, y) { if (this.L.kind !== 'fort') return 0; if (y > WALL_H - 1.6 && z > -.4 && z < 6) return 1; return z > 1.2 && Math.abs(x) < this.L.W ? 2 : 0; } // 0 outside, 1 on the wall, 2 inside
  // ground routes through streets, on a 2 m grid
  route(x0, z0, x1, z1) {
    if (!this.nav) this.buildNav(); const { n, o, ok, g, fr, mk } = this.nav; const at = (x, z) => { const i = clamp((x + o) / 2 | 0, 1, n - 2), j = clamp((z + o) / 2 | 0, 1, n - 2); const k = j * n + i; if (ok[k]) return k; for (let r = 1; r < 6; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const q = k + dj * n + di; if (ok[q]) return q; } return k; };
    const s = at(x0, z0), e = at(x1, z1); if (s === e) return null; const ex = e % n, ez = e / n | 0; const st = ++this.nav.st; const open = [[0, s]]; g[s] = 0; fr[s] = -1; mk[s] = st; let it = 0, found = false;
    while (open.length && it++ < 6000) { let bi = 0; const k0 = open[0]; { const last = open.pop(); if (open.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++; if (open[c][0] >= last[0]) break; open[i] = open[c]; i = c; } open[i] = last; } } const k = k0[1]; if (k === e) { found = true; break; } for (const d of [1, -1, n, -n, n + 1, n - 1, 1 - n, -1 - n]) { const q = k + d; if (!ok[q]) continue; const dg = Math.abs(d) !== 1 && Math.abs(d) !== n; if (dg && (!ok[k + (d > 0 ? n : -n)] || !ok[k + (d > 0 ? d - n : d + n)])) continue; const ng = g[k] + (dg ? 1.414 : 1) * (ok[q] === 1 ? 1 : 1.6); if (mk[q] !== st || ng < g[q] - 1e-4) { mk[q] = st; g[q] = ng; fr[q] = k; const f = ng + Math.hypot(q % n - ex, (q / n | 0) - ez); let i = open.length; open.push([f, q]); while (i > 0) { const p = (i - 1) >> 1; if (open[p][0] <= f) break; open[i] = open[p]; i = p; } open[i] = [f, q]; } } }
    if (!found) return null; const c = []; for (let k = e; k >= 0; k = fr[k]) c.push([(k % n + .5) * 2 - o, ((k / n | 0) + .5) * 2 - o]); c.reverse(); const out = []; let i = 0; while (i < c.length - 1) { let j = Math.min(c.length - 1, i + 12); while (j > i + 1 && !this.clear(c[i][0], c[i][1], c[j][0], c[j][1])) j--; out.push(c[j]); i = j; } return out;
  }
  buildNav() { const o = this.half, n = Math.ceil(o); const ok = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) * 2 - o, z = (j + .5) * 2 - o; let v = 1; const near = r => { const B = this.cb[this.cellAt(x, z)]; if (B) for (const b of B) if (!(b === this.door && this.gateOpen) && x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r && b[4] < 1.4 && b[5] > .5) return true; const Cc = this.cc[this.cellAt(x, z)]; if (Cc) for (const c of Cc) if (Math.hypot(x - c[0], z - c[1]) < c[2] + r) return true; return false; }; if (near(.35)) v = 0; else if (near(1.1)) v = 2; for (const r of this.L.ramps) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) v = 0; ok[j * n + i] = i && j && i < n - 1 && j < n - 1 ? v : 0; } this.nav = { n, o, ok, g: new Float32Array(n * n), fr: new Int32Array(n * n), mk: new Int32Array(n * n), st: 0 }; }
  openGate() { this.gateOpen = true; this.nav = null; }
}
