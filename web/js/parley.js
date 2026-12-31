// Two people face to face: the place they meet in, their people behind them, the camera going from one to the other.
import * as THREE from 'three';
import { Stage } from './stage.js';
import { TROOPS, TIX, HERO_IX, kindOf, PALETTE, clamp, lerp, rng } from '../shared/data.js';
import { bodyOf } from './looks.js';
import { WALL_H } from '../shared/layout.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), GAP = 1.75, HANDS = 1.12, UP = V3(0, 1, 0);
export class TalkView extends Stage {
  constructor(app, m, layout, info) {
    super(app, layout, info); this.m = m; this.F.useLadders = false; this.F.openGate?.(); if (this.fort) this.fort.userData.doors.visible = false; const mine = app.realms[app.me.realm], his = info.his || { c: PALETTE[1], em: 0 }, R = rng(m.seed + 5);
    // where: before the keep of a town, or on a level spot in the open
    let cx = 0, cz = 0; const L = this.L, k = L.spots?.find(s => s.t === 'keep'); if (this.fort && k) { cx = k.x; cz = k.z - 1.6; } else { let best = -1e9; for (let i = 0; i < 60; i++) { const x = (R() - .5) * 70, z = (R() - .5) * 70, g = (a, b) => L.ground(x + a, z + b), h = g(0, 0); const flat = Math.max(...[[3, 0], [-3, 0], [0, 4], [0, -4]].map(q => Math.abs(g(...q) - h))); let near = 99; for (const t of L.trees) near = Math.min(near, Math.hypot(t.x - x, t.z - z)); for (const t of L.rocks || []) near = Math.min(near, Math.hypot(t.x - x, t.z - z)); const v = Math.min(near, 9) - flat * 14 - (h < (L.wet ?? -999) + .7 ? 60 : 0); if (v > best) { best = v; cx = x; cz = z; } } }
    this.c = [cx, cz]; const hero = (id, r, armor, x) => this.dressed(this.man({ id, t: HERO_IX, model: r.lk ? 'h' + r.lk : armor >= 2 ? 'hero2' : 'hero', c1: r.c[0], c2: r.c[1], em: r.em || 0, w: 'none', arms: [], hp: 1, ...x }), r.lk ? r.wv : null);
    const A = this.me = hero(7, mine, info.armor, { sc: 1.02, yaw: 0 }), lord = m.way === 'field' || m.way === 'home'; const lady = /^الأميرة /.test(his.name || ''); const B = this.him = lord && !lady ? hero(8 + m.seed % 50, his, m.armor, { sc: .99 + (m.seed % 5) * .012, yaw: Math.PI }) : this.man({ id: 60 + m.seed % 9, t: -1, model: lord && lady ? 'woman' : 'man', c1: his.c[0], c2: his.c[1], em: his.em || 0, w: 'none', arms: [], yaw: Math.PI, hp: 1 });
    this.gap = GAP; this.walk = m.way === 'envoy' ? 0 : 3.4; this.back = m.way === 'envoy' ? 3.4 : 0; this.crowd = []; const troop = (cul, r, x, z, yaw, c, mnt) => { const id = kindOf(cul, r); const a = this.man({ id: 100 + this.crowd.length, t: TIX[id], model: bodyOf(id), c1: c.c[0], c2: c.c[1], em: c.em || 0, x, z, yaw, mnt: mnt ? 1 : 0, hp: 1 }); this.crowd.push(a); };
    const n = m.way === 'field' ? 4 : 2; for (let i = 0; i < n; i++) troop(info.cul, i % 2 ? 'spear' : 'guard', cx + (i < 2 ? (i ? 1.9 : -1.9) : (i === 2 ? -3.6 : 3.6)), cz + GAP / 2 + 2.3 + (i > 1 ? .8 : R() * .3), Math.PI + (R() - .5) * .2, his); for (let i = 0; i < 3; i++) troop(info.myCul, i === 1 ? 'guard' : 'spear', cx + [-2.1, 2.2, 3.7][i], cz - GAP / 2 - 2.6 - R() * .4 - (i === 2 ? .7 : 0), (R() - .5) * .2, mine); if (m.way === 'field') { troop(info.cul, 'rider', cx - 1.2, cz + 7.4, Math.PI, his, 1); troop(info.cul, 'rider', cx + 2.2, cz + 8, Math.PI, his, 1); }
    for (const a of this.crowd) a.y = this.F.floor(a.x, a.z, .6); this.place(0); this.shot = 'him'; this.shotT = 0; this.q_ = []; this.ui = app.ui.talk(this, m); app.input.stop({ key: c => this.ui.key(c) }); app.snd.scene(this.fort ? 'town' : 'map'); this.t0 = 0;
  }
  place(dt) {
    const [cx, cz] = this.c, A = this.me, B = this.him, v = 1.45; const want = this.want || GAP; const mv = (a, s, off) => { const z = cz + s * (this.gap / 2 + off), o = a.z; a.x = cx; a.z = z; a.y = this.F.floor(a.x, a.z, .6); a.vx = 0; a.vz = dt && o ? (z - o) / dt : 0; a.sp = Math.abs(a.vz); }; if (this.walk > 0) this.walk = Math.max(0, this.walk - v * dt); if (this.back > 0) this.back = Math.max(0, this.back - v * dt); this.gap += clamp(want - this.gap, -1.3 * dt, 1.3 * dt); mv(A, -1, this.walk); mv(B, 1, this.back);
  }
  // one gesture; talking goes on in turns for as long as the line takes
  act(a, n) { a.pose = 'tk' + n; a.idle = 0; a.left = this.C[a.pose].d; }
  say(a, len) { a.talk = clamp(len * .055, 1.1, 5); this.act(a, len % 2 ? 'a' : 'b'); }
  cut(s) { this.shot = s; this.shotT = 0; }
  // both step in, shake hands, and step back
  clasp() { this.want = HANDS; this.q_.push([.55, () => { this.act(this.me, 'shake'); this.act(this.him, 'shake'); this.cut('wide'); }], [3.3, () => { this.want = GAP; }], [3.9, () => this.cut('him')]); this.cut('wide'); }
  later(t, f) { this.q_.push([t, f]); }
  frameStep(dt) {
    this.time += dt; this.shotT += dt; this.t0 += dt; if (!this.hi && this.walk + this.back < .02) { this.hi = 1; this.act(this.me, 'bow'); this.later(.15, () => this.act(this.him, 'bow')); this.later(1.1, () => this.ui.begin()); } for (const q of this.q_) q[0] -= dt; const due = this.q_.filter(q => q[0] <= 0); this.q_ = this.q_.filter(q => q[0] > 0); for (const q of due) q[1]();
    this.place(dt); for (const a of [this.me, this.him]) { if (a.talk > 0) a.talk -= dt; if (a.left > 0) { a.left -= dt; if (a.left <= .05) { if (a.talk > .5) this.act(a, a.pose === 'tka' ? 'b' : 'a'); else { a.pose = null; a.left = 0; } } } }
    this.camera(dt); this.units.begin(); this.draw(this.me, dt, 0); this.draw(this.him, dt, 0); for (const a of this.crowd) this.draw(a, dt, Math.max(0, this.lod(a))); this.finish(dt);
  }
  camera(dt) {
    const A = this.me, B = this.him, c = this.cam, tall = innerHeight / innerWidth, up = tall > 1.1, low = innerHeight < 481, w = Math.sin(this.time * .32) * .03, s = this.walk + this.back > .02 && this.shot === 'him' ? 'come' : this.shot; let p, t, f = up ? 46 : 33; const [cx, cz] = this.c, y = (A.y + B.y) / 2, far = up ? 1.5 : 1;
    // people stand left of the words on a low wide screen, above them on any other
    if (s === 'wide') { p = V3(cx - 2.9 * far, y + 1.5, cz - .5 + w); t = V3(cx, y + (up ? .78 : low ? 1.1 : .98), cz); f = up ? 46 : 38; }
    else if (s === 'come') { const k = clamp((this.walk + this.back) / 3.4, 0, 1); p = V3(cx - 1.5 - k * .9, y + 1.66 + k * .25, cz - GAP / 2 - 1.1 - k * 1.5); t = V3(cx, y + (up ? .9 : 1.15), cz + .5); f = up ? 52 : 42; }
    else { const me = s === 'me', a = me ? B : A, b = me ? A : B, d = Math.sign(b.z - a.z); p = V3(a.x - .74 - w, a.y + 1.66, a.z - d * (up ? 1.25 : 1.05)); t = V3(b.x + (up ? 0 : .02), b.y + (up ? 1.10 : low ? 1.42 : 1.28), b.z); if (low) t.x += me ? -.22 : .22; }
    c.position.copy(p); c.lookAt(t); if (Math.abs(c.fov - f) > .01) { c.fov = f; c.updateProjectionMatrix(); } c.updateMatrixWorld(); const d = V3(0, 0, 0).subVectors(t, p); this.yaw = Math.atan2(d.x, d.z); this.fx_ = Math.sin(this.yaw); this.fz_ = Math.cos(this.yaw);
  }
  // an answer from the server, once my own words are out
  heard(m) { const f = () => this.ui.heard(m); this.busyT > this.time ? this.later(this.busyT - this.time, f) : f(); }
  dispose() { this.ui.close(); super.dispose(); }
}
