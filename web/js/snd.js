// Recorded sounds, few at a time. What they are and whose: LICENSES.md
// v: how loud, n: how many at once from other people, gap: seconds before others may repeat it, r: how far it carries
const K = {
  clang: { v: .34, n: 2, gap: .16, r: 48 }, mail: { v: .34, n: 2, gap: .16, r: 34 }, shield: { v: .40, n: 2, gap: .14, r: 44 }, flesh: { v: .42, n: 2, gap: .15, r: 26 },
  swing: { v: .13, n: 1, gap: .22, r: 12 }, bow: { v: .30, n: 2, gap: .16, r: 34 }, draw: { v: .14, n: 1, gap: .2, r: 10 }, arrow: { v: .12, n: 1, gap: .3, r: 10 }, thunk: { v: .24, n: 2, gap: .16, r: 18 },
  hoof: { v: .26, n: 3, gap: .07, r: 40 }, step: { v: .11, n: 1, gap: .2, r: 10 }, plank: { v: .13, n: 1, gap: .2, r: 10 }, die: { v: .30, n: 1, gap: .7, r: 40 }, grunt: { v: .30, n: 1, gap: .4, r: 20 }, neigh: { v: .26, n: 1, gap: 2.5, r: 50 },
  crack: { v: .28, n: 1, gap: .25, r: 40 }, thud: { v: .22, n: 2, gap: .2, r: 24 }, coin: { v: .20, n: 1, gap: .1, r: 9 }, ui: { v: .12, n: 1, gap: .06, r: 9 }, horn: { v: .22, n: 1, gap: 2, r: 200 }, cheer: { v: .24, n: 1, gap: 5, r: 200 },
  ram: { v: .5, n: 1, gap: .5, r: 130 }, roll: { v: .30, n: 1, gap: 1, r: 60 }, cat: { v: .42, n: 1, gap: .5, r: 120 }, stone: { v: .50, n: 2, gap: .3, r: 130 }, crash: { v: .50, n: 1, gap: 1, r: 150 }, gate: { v: .42, n: 1, gap: 1.5, r: 90 },
};
const ALIAS = { swing2: ['swing', .82], horn2: ['horn', 1.12, .5], win: ['ui', 1] };
// the beds under each scene: name and level
const BED = { map: ['wind', .10], menu: ['wind', .08], battle: ['wind', .07], town: ['town', .16], hall: ['town', .05], village: ['farm', .14] };
export class Sound {
  constructor() { this.vol = .6; this.mus = .35; this.off = false; this.b = {}; this.c = {}; this.last = {}; this.live = []; this.mode = ''; this.heat = 0; this.max = 12; this.log = null; }
  async on() {
    if (this.ac) { if (this.ac.state === 'suspended' && !document.hidden) this.ac.resume().catch(() => {}); return; }
    try {
      const A = this.ac = new (window.AudioContext || window.webkitAudioContext)(); this.master = A.createGain(); this.fxg = A.createGain(); this.lim = A.createDynamicsCompressor(); const L = this.lim; L.threshold.value = -13; L.knee.value = 10; L.ratio.value = 5; L.attack.value = .004; L.release.value = .18;
      this.fxg.connect(L).connect(this.master).connect(A.destination); this.mg = A.createGain(); this.mg.gain.value = 0; this.mg.connect(this.master); this.bed = A.createGain(); this.bed.connect(this.master); this.level0();
      document.addEventListener('visibilitychange', () => { if (document.hidden) A.suspend().catch(() => {}); else A.resume().catch(() => {}); }); A.resume?.().catch(() => {});
      const [ix, raw] = await Promise.all([fetch('assets/snd.json').then(r => r.json()), fetch('assets/snd.mp3').then(r => r.arrayBuffer())]); this.cut(ix, await A.decodeAudioData(raw)); this.scene(this.mode); setInterval(() => this.road(), 1000);
    } catch (e) { this.err = e; }
  }
  // one file holds every sound. Browsers start a decoded mp3 a little early or late, so the click at its head says where it begins
  cut(ix, B) { const d = B.getChannelData(0), r = B.sampleRate; let p = 0, m = 0; for (let i = 0; i < r * .19; i++) { const a = Math.abs(d[i]); if (a > m) { m = a; p = i; } } const t0 = p / r - .1; for (const k in ix) { const a = Math.max(0, Math.round((ix[k][0] + t0) * r)), n = Math.round((ix[k][1] + .01) * r), q = this.ac.createBuffer(1, n, r); q.copyToChannel(d.subarray(a, a + n), 0); this.b[k] = q; const s = k.replace(/\d+$/, ''); if (s !== k) this.c[s] = (this.c[s] || 0) + 1; } this.t0 = t0; }
  level0() { if (this.master) this.master.gain.setTargetAtTime(this.off ? 0 : 1, this.ac.currentTime, .05); if (this.fxg) { this.fxg.gain.value = this.vol * 2; this.bed.gain.value = this.vol * 1.5; } }
  setVol(v) { this.vol = v; this.level0(); } setMus(v) { this.mus = v; this.tune(); } mute(v) { this.off = v; this.level0(); }
  scene(m) { this.mode = m; if (!this.b.wind) return; const A = this.ac, t = A.currentTime, [k, v] = BED[m] || []; if (this.bk !== k) { const o = this.bs; if (o) { o.g.gain.setTargetAtTime(0, t, .5); o.s.stop(t + 3); } this.bs = null; this.bk = k; if (k) { const s = A.createBufferSource(), g = A.createGain(); s.buffer = this.b[k]; s.loop = true; s.loopEnd = s.buffer.duration - .01; g.gain.value = 0; s.connect(g).connect(this.bed); s.start(); this.bs = { s, g }; } } if (this.bs) this.bs.g.gain.setTargetAtTime(v, t, 1); this.tune(); }
  // one quiet tune on the road, then minutes of nothing. None in battle
  tune() { if (this.mg) this.mg.gain.setTargetAtTime(this.mode && this.mode !== 'battle' ? this.mus * .5 : 0, this.ac.currentTime, this.mode === 'battle' ? .6 : 1.5); }
  async road() { const A = this.ac; if (A.state !== 'running' || !this.mode || this.mode === 'battle' || !this.mus || this.off || this.rs) return; this.rn ??= A.currentTime + 4; if (A.currentTime < this.rn) return; this.rs = 1; try { this.rb ??= await A.decodeAudioData(await (await fetch('assets/road.mp3')).arrayBuffer()); const s = A.createBufferSource(); s.buffer = this.rb; s.connect(this.mg); s.start(); s.onended = () => { this.rs = 0; if (document.body.classList.contains('touch')) this.rb = null; this.rn = A.currentTime + 100 + Math.random() * 100; }; } catch { this.rn = Infinity; this.rs = 0; } }
  // hooves by gait: a walk is four even beats, a trot two, a gallop three close ones and a rest
  hooves(o, sp, v, x) { const t = this.ac.currentTime; if (o.t > t) return; const g = sp > 6.5; if (g) { const T = .56 * Math.min(1.15, 9.5 / sp); for (const [d, a] of [[0, .75], [.095, .85], [.2, 1]]) this.play('hoof', v * a, .95 + Math.random() * .1, x, 0, d * T / .56, 1); o.t = t + T; } else { this.play('hoof', v * .7, .96 + Math.random() * .12, x, 0, 0, 1); o.t = t + (sp > 2.8 ? .33 : .28); } }
  level(gal, fights, mine, foot, wood) {
    const A = this.ac; if (!A || !this.b.hoof0 || A.state !== 'running') return; const t = A.currentTime; this.own ??= { t: 0 }; this.oth ??= { t: 0 };
    if (mine > .6) this.hooves(this.own, mine, .5, 0); else if (foot > .8 && t > (this.ft || 0)) { this.ft = t + (foot > 3.2 ? .34 : .5); this.play(wood ? 'plank' : 'step', foot > 3.2 ? .75 : .5, .92 + Math.random() * .16); }
    if (gal > (mine > .6 ? 1 : 0) && t > this.oth.t + .25) this.hooves(this.oth, 9, Math.min(.30, .10 + gal * .025), Math.random() * 1.2 - .6);
  }
  play(k, v = 1, rate = 0, pan = 0, far = 0, when = 0, mine = 0) {
    const A = this.ac; if (!A || A.state !== 'running' || this.off) return; let f = 1; if (ALIAS[k]) { const a = ALIAS[k]; k = a[0]; f = a[1]; v *= a[2] || 1; } const S = K[k], n = this.c[k]; if (!S || !n) return; const t = A.currentTime + when;
    const own = !far, L = this.live = this.live.filter(o => o.e > A.currentTime); let g = S.v * v;
    if (!own) { if (t - (this.last[k] ?? -9) < S.gap) return; let c = 0; for (const o of L) if (o.k === k && !o.own) c++; if (c >= S.n) return; g /= 1 + this.hot() * .5; if (g < .012) return; if (L.length >= this.max - 4) return; this.last[k] = t; this.heat += g * 3; }
    if (L.length >= this.max) { const q = L.reduce((a, b) => b.g < a.g ? b : a); if (q.g > g) return; try { q.s.stop(); } catch {} q.e = 0; }
    let i = Math.random() * n | 0; if (n > 1 && i === this['p' + k]) i = (i + 1) % n; this['p' + k] = i; const s = A.createBufferSource(), q = A.createGain(); s.buffer = this.b[k + i]; s.playbackRate.value = f * (rate || .95 + Math.random() * .1); q.gain.value = g; let o = s;
    if (far > 9) { const l = A.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = Math.max(700, 9000 / (1 + far * .09)); o.connect(l); o = l; } o.connect(q); o = q; if (pan && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = Math.max(-.85, Math.min(.85, pan)); o.connect(p); o = p; } o.connect(this.fxg); s.start(when ? t : 0);
    L.push({ k, s, g, own, e: t + s.buffer.duration / s.playbackRate.value }); if (this.log) this.log.push([+A.currentTime.toFixed(3), k, +g.toFixed(3), L.length, own ? 1 : 0]);
  }
  hot() { const t = this.ac.currentTime; this.heat *= Math.exp(-(t - (this.ht || t)) / .8); this.ht = t; return this.heat; }
  at(k, x, y, z, cam, v = 1) { const S = K[ALIAS[k]?.[0] || k]; if (!S || !this.ac) return; const c = cam.position, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); if (d > S.r && v < 1) return; if (v >= 1 && d < 9) return this.play(k, 1, 0, 0, 0); const e = cam.matrixWorld.elements, pan = (dx * e[0] + dz * e[2]) / (d + 4); this.play(k, v / (1 + (d / (S.r > 100 ? 26 : 8)) ** 1.5), 0, pan * .8, Math.max(.1, d)); }
}
