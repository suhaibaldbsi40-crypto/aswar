// Meeting face to face: who can speak with whom, where, and what was said. Offers, gifts and refusals only happen while two sides stand before each other.
import { biomeAt, field } from './map.js';
import { DAY, clamp } from './data.js';
export const PASSREL = 10; // how well a computer king must think of you before his gates open
const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), NEAR = 24, FAR = 210, LONG = 150;
export const Talks = {
  talkOf(p) { return p?.talk ? this.talks.get(p.talk) || null : null; },
  across(tk, rid) { return tk.ra === rid ? tk.rb : tk.ra; },
  // go and speak with the ruler of a realm: at once when he is here, else set out for him
  meetWith(p, rid, there = 0) {
    const say = x => this.sendTo(p.pid, { t: 'feed', x, k: 'no', me: 1 }), T = this.realm(rid); if (!T || rid === p.realm || !this.met(p.pid, rid) || p.b || p.talk) return; if (p.siege !== null) return say('جيشك محاصِر. فكّ الحصار أول');
    const F = this.fogOf(p.pid), on = T.pid && this.conns.has(T.pid), L = T.kind === 'ai' ? this.s.parties[T.party] : on ? this.partyOf(T.pid) : null, free = L && !L.b && !L.hidden && !L.talk && !L.hold; let H = this.P[T.home]; if (H?.owner !== rid) H = this.P.filter(q => q.owner === rid && q.type !== 'village').sort((a, b) => D(a, p) - D(b, p))[0]; const knownH = H && this.knows(p.pid, H), atH = H && (p.in === H.id || (p.in === null && D(p, H) < NEAR + 4));
    if (p.in !== null && !atH) return say('اطلع من المكان أول');
    if (free && D(p, L) < NEAR * 1.35 && (L.in === null || (H && L.in === H.id))) { const home = atH && D(L, H) < NEAR + 6; if (T.kind === 'ai') return this.openTalk(p, T, home ? 'home' : 'field', { L, H: home ? H : null }); if (L.siege === null) return this.askTalk(p, L, T); }
    if (atH) return this.openTalk(p, T, 'steward', { H }); if (p.in !== null) return say('اطلع من المكان أول');
    if (there > 2) return say(`ما قدرت توصل ${T.name}. جرّب كمان مرة`);
    const seen = free && L.in === null && D(p, L) < FAR && (!F || this.seen(F, L.x, L.z)); if (seen && (!knownH || D(p, L) < D(p, H))) { this.go(p, L.x, L.z, { k: 'party', id: L.id, talk: rid, n: there + 1 }); if (p.path) return this.sendTo(p.pid, { t: 'feed', x: `رايح تقابل ${T.name}`, k: '', me: 1 }); }
    if (!H) return say(`${T.name} ما إله مكان هلأ. لازم تلاقي جيشه على الخريطة`); if (!knownH) return say(`لسا ما اكتشفت وين مدينة ${T.name}. ابعث كشاف`); if (!this.go(p, H.x, H.z, { k: 'place', id: H.id, talk: rid, n: there + 1 })) return say('ما في طريق لهناك'); this.sendTo(p.pid, { t: 'feed', x: `رايح على ${H.name} لتقابل ${T.name}`, k: '', me: 1 });
  },
  // ---- who may go in where. Villages are open to all but an enemy of their lord, free cities to everyone; any other castle or town only to its lord, his allies and those he let in
  passed(o, g) { return !!this.s.dip.ps?.[o + '>' + g]; },
  mayIn(q, rid) { if (q.type === 'village') return true; const o = this.ownerOf(q); return o ? o === rid || this.allied(o, rid) || (this.passed(o, rid) && !this.hostile(o, rid)) : q.type === 'city'; },
  letIn(o, g) { (this.s.dip.ps ??= {})[o + '>' + g] = 1 + Math.round(this.s.t); this.tellRealm(g, `${this.realm(o)?.name} سمحلك تدخل مدنه وقلاعه وتشتري منها`, 'ok'); this.dipChanged(); },
  shutOut(o, g, why = '') { if (!this.passed(o, g)) return; delete this.s.dip.ps[o + '>' + g]; this.tellRealm(g, `${this.realm(o)?.name} سحب إذن الدخول${why}`, 'no'); this.dipChanged(); },
  // the gift, in money, that would make a computer king agree. 0: he agrees as it is; -1: no money helps today
  passGift(o, g) { const need = PASSREL - this.rel(o, g); if (need <= 0) return 0; const T = this.realm(o), e = T?.gifts?.[g], left = 30 - (e?.d === Math.floor(this.s.t / DAY) ? e.n : 0); return need > left ? -1 : Math.ceil(need * 9 / 10) * 10; },
  // doors that closed while somebody was inside: he is shown out, unless the place is besieged
  gates() { const d = this.s.dip; for (const k in d.ps || {}) { const [o, g] = k.split('>'), O = this.realm(o); if (!O || !this.realm(g)) delete d.ps[k]; else if (O.kind === 'ai' && this.rel(o, g) < -5) this.shutOut(o, g, '، لأن العلاقة بينكم ساءت'); } for (const pid in this.s.players) { const p = this.partyOf(pid); if (!p || p.in === null || p.b || p.talk) continue; const q = this.P[p.in]; if (q.siege || this.mayIn(q, p.realm)) continue; p.in = null; p.vis = null; p.path = null; p.x = q.x; p.z = q.z; this.sendTo(pid, { t: 'out' }); this.tellP(p.id, `${q.name} ما بتقدر تضل فيها بدون إذن صاحبها. جيشك صار برّا الباب`, 'no'); if (this.conns.has(pid)) this.sendMe(pid); } },
  // two people: the other one is asked first
  askTalk(p, q, T) { this.asks ??= new Map(); for (const a of this.asks.values()) if (a.a === p.id) return; const id = this.id(); this.asks.set(id, { a: p.id, b: q.id, t: this.s.t + 25 }); p.path = null; this.sendTo(q.pid, { t: 'talkq', id, name: p.name, realm: p.realm }); this.sendTo(p.pid, { t: 'feed', x: `طلبت تقابل ${T.name}. بانتظار الرد`, k: '', me: 1 }); },
  answerTalk(pid, id, v) { const a = this.asks?.get(id); if (!a) return; const q = this.s.parties[a.b], p = this.s.parties[a.a]; if (q?.pid !== pid) return; this.asks.delete(id); if (!p) return; if (!v) return this.sendTo(p.pid, { t: 'feed', x: `طلب اللقاء مع ${q.name} انرفض`, k: 'no', me: 1 }); if (p.b || q.b || p.talk || q.talk || D(p, q) > NEAR * 2.4) return this.sendTo(pid, { t: 'feed', x: 'صار بعيد. قرّبوا على بعض أول', k: 'no', me: 1 }); this.openTalk(p, this.realm(q.realm), 'field', { L: q }); },
  // a messenger brings an offer that was left for you
  envoy(p, id) { const o = this.s.dip.pr.find(o => o.id === id && o.to === p.realm); if (!o || p.b || p.talk) return; const T = this.realm(o.from); if (T) this.openTalk(p, T, 'envoy', { pr: o }); },
  openTalk(p, T, way, { L, H, pr } = {}) {
    const id = this.id(), tk = { id, a: p.id, pa: p.pid, ra: p.realm, rb: T.id, way, pb: L?.pid || null, L: L?.id, t: this.s.t + LONG }; this.talks.set(id, tk); for (const q of [p, L]) if (q) { q.talk = id; if (q.siege === null) { q.path = null; q.goal = null; } }
    const at = H || p, b = biomeAt(at.x, at.z), base = { t: 'talk', id, way, land: H ? null : field(at.x, at.z, p.dir || 0), place: H ? H.id : null, biome: b.snow > .5 ? 'snow' : b.dry > .5 ? 'dry' : 'green', seed: Math.round(at.x * 3 + at.z * 7) % 9973, hour: this.s.t / DAY % 1, live: L?.pid ? 1 : 0 };
    const pend = (from, to) => { const o = pr || this.s.dip.pr.find(o => o.from === from && o.to === to); return o ? { id: o.id, k: o.k, gold: o.gold || 0 } : null; };
    const gear = r => r.pid ? 1 : Math.min(2, L ? Math.floor(Object.values(L.troops).reduce((a, b) => a + b, 0) / 30) : 1);
    this.sendTo(p.pid, { ...base, who: T.id, armor: gear(T), pr: pend(T.id, p.realm) }); if (L?.pid) this.sendTo(L.pid, { ...base, who: p.realm, host: 1, armor: gear(this.realm(p.realm)), pr: pend(p.realm, T.id) });
  },
  endTalk(tk, by = null, why = '') { if (!tk || !this.talks.delete(tk.id)) return; for (const k of [tk.a, tk.L]) { const q = this.s.parties[k]; if (q?.talk === tk.id) delete q.talk; } for (const pid of [tk.pa, tk.pb]) if (pid) { this.sendTo(pid, { t: 'talkx', id: tk.id, k: 'end', me: pid === by ? 1 : 0, why }); if (this.conns.has(pid)) this.sendMe(pid); } },
  tickTalks() { for (const tk of [...this.talks.values()]) { const a = this.s.parties[tk.a], b = tk.L ? this.s.parties[tk.L] : null; if (!a || a.b || (tk.L && (!b || b.b))) this.endTalk(tk, null, 'fight'); else if (this.s.t > tk.t) this.endTalk(tk, null, 'late'); } if (this.asks) for (const [k, a] of this.asks) if (a.t < this.s.t) { this.asks.delete(k); const p = this.s.parties[a.a], q = this.s.parties[a.b]; if (p) this.sendTo(p.pid, { t: 'feed', x: `ما وصل رد من ${q?.name || "اللاعب"}`, k: 'no', me: 1 }); if (q) this.sendTo(q.pid, { t: 'talkq', id: 0 }); } },
  // say something that changes things, and hear the answer
  speak(p, m) {
    const tk = this.talkOf(p), me = p.realm, r = this.realm(me), nay = x => this.sendTo(p.pid, { t: 'feed', x, k: 'no', me: 1 }); const o = m.k === 'reply' ? this.s.dip.pr.find(o => o.id === (m.id | 0) && o.to === me) : null; if (m.k === 'reply' && !o) return; const to = o ? o.from : String(m.to || ''); if (!tk || this.across(tk, me) !== to) return nay('التفاوض بصير وجه لوجه. روح قابله أول'); tk.t = this.s.t + LONG;
    const had = this.passed(o ? me : to, o ? to : me), was = this.allied(me, to), war = this.hostile(me, to), g0 = r.gold, n0 = this.s.dip.pr.length; const ear = this.ear = { rid: me, out: [] }; try { if (o) this.reply(me, o.id, m.v); else if (m.k === 'gift') this.gift(p, to, m.gold | 0); else if (m.k === 'break') this.unally(me, to); else this.offer(me, to, m.k, Math.max(0, Math.min(2000, m.gold | 0))); } finally { this.ear = null; }
    const what = o ? o.k : m.k, ok = what === 'pass' ? !had && this.passed(o ? me : to, o ? to : me) : what === 'ally' ? !was && this.allied(me, to) : what === 'peace' ? war && !this.hostile(me, to) : what === 'gift' ? r.gold < g0 : was && !this.allied(me, to); const left = !o && this.s.dip.pr.length > n0 ? this.s.dip.pr.at(-1) : null; const gold = o ? o.gold || 0 : m.gold | 0, note = ear.out.map(x => x[0]).join('. ');
    this.sendTo(p.pid, { t: 'talkx', id: tk.id, k: 'ans', q: what, mine: 1, re: o ? (m.v ? 1 : 2) : 0, ok: ok ? 1 : 0, wait: left ? 1 : 0, gold, note }); const b = tk.pa === p.pid ? tk.pb : tk.pa; if (b) this.sendTo(b, { t: 'talkx', id: tk.id, k: 'ans', q: what, mine: 0, re: o ? (m.v ? 1 : 2) : 0, ok: ok ? 1 : 0, wait: left ? 1 : 0, gold, pr: left ? left.id : 0 });
  },
};
