// The figure in the middle of the army and bag screens: the prince or one of his leaders as he is dressed now, drawn once for every change.
import * as THREE from 'three';
import { Stage } from './stage.js';
import { Units, Bones, loadPeople, loadHero } from './units.js';
import { U as UNI } from './gfx.js';
import { HERO_IX, TIX, TROOPS } from '../shared/data.js';
import { bodyOf, headOf } from './looks.js';
export class Doll {
  constructor(app) {
    this.app = app; this.cv = document.createElement('canvas'); this.cv.className = 'doll'; this.yaw = .38; this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(.010, .013, .019); this.units = new Units(app.sets, this.scene, 4); this.cam = new THREE.PerspectiveCamera(24, 1, .1, 60);
    const L = new THREE.DirectionalLight(0xffe6c4, 3.3), R = new THREE.DirectionalLight(0x9cc4ff, 3.2); L.position.set(-2.6, 4.4, 4); R.position.set(3.2, 3.4, -2.4); this.scene.add(L, R, L.target, R.target);
    const g = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a3327, roughness: .95 })); g.position.y = -.012; this.scene.add(g); L.target.position.y = R.target.position.y = 1;
    // it borrows the way figures are posed from the battle, without a battle round it
    this.S = Object.assign(Object.create(Stage.prototype), { app, units: this.units, C: app.sets.units.clips, HC: app.sets.horse.clips, bones: new Bones(app.sets.units), time: 0, F: { floor: () => 0, L: { ramps: [] }, fl: [], tow: [] }, q: app.q, strings: { add() {} }, trails: { add() {} } });
    let x0 = null; this.cv.onpointerdown = e => { x0 = e.clientX; this.cv.setPointerCapture?.(e.pointerId); }; this.cv.onpointermove = e => { if (x0 === null) return; this.yaw += (e.clientX - x0) * .011; x0 = e.clientX; this.ask(); }; this.cv.onpointerup = this.cv.onpointercancel = () => { x0 = null; };
  }
  // who: { look, c1, c2, em, wear, plain } for the prince, { k, wear, c1, c2, em } for a leader
  show(who, w, h) { const sig = JSON.stringify([who, w, h]); if (sig === this.sig) return; this.sig = sig; this.who = who; this.w = w; this.h = h; this.ask(); const m = Object.values(who.wear || {}).map(k => String(k)).join(); const P = [loadPeople(this.app.sets, ['r', 's', 'j', 'm', 'b'].filter(c => m.includes(`B${c}_`) || m.includes(c) || who.k?.[0] === c))]; if (who.look) P.push(loadHero(this.app.sets, 'h' + who.look)); Promise.all(P).then(() => this.ask()); }
  ask() { if (this.due) return; this.due = setTimeout(() => { this.due = 0; this.draw(); }, 16); }
  draw() {
    if (!this.cv.isConnected || !this.who || this.app.busy) return; const E = this.app.E, W = this.who, S = this.S, h = this.h, w = this.w; if (!(w > 20 && h > 20)) return; const T = W.k ? TROOPS[W.k] : null;
    const a = S.man({ id: 11, t: W.k ? TIX[W.k] : HERO_IX, model: W.k ? bodyOf(W.k) : 'h' + (W.look || 1), c1: W.c1, c2: W.c2, em: W.em || 0, wp: W.wp || 0, sc: 1.02, hp: 1 }); a.yaw = a.by = this.yaw; a.idle = .3; if (W.k) a.hd = headOf(W.k, a.model, 3); S.dressed(a, W.wear, W.plain); if (!W.k && !W.wear?.shield) a.ns = 1;
    this.units.begin(); S.draw(a, .001, 0); this.units.end(); this.scene.environment = this.app.view?.scene.environment || this.app.map3?.scene.environment; this.scene.environmentIntensity = .7;
    const H0 = innerHeight, k = Math.min(1, w / h / .5), span = 2.32 / Math.max(.55, k), cam = this.cam; cam.aspect = innerWidth / H0; const vis = Math.min(1, innerWidth / (H0 * w / h)); cam.fov = 24; const d = span / vis / 2 / Math.tan(12 * Math.PI / 180); cam.position.set(0, 1.22, d); cam.lookAt(0, .97, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const f = UNI.uFogD.value, fx = E.fx?.hurt; UNI.uFogD.value = 0; if (fx !== undefined) E.fx.hurt = 0; try { E.render(this.scene, cam, this.app.view?.time || 0); } finally { UNI.uFogD.value = f; if (fx !== undefined) E.fx.hurt = fx; }
    const src = E.r.domElement, sh = Math.min(src.height, src.width * h / w), sw = sh * w / h, dpr = Math.min(2, devicePixelRatio || 1); this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); this.cv.getContext('2d').drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, this.cv.width, this.cv.height);
  }
}
