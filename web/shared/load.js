// What an army carries and what carries it: men with their arms, spare arms, food, goods and prisoners on one side, pack animals on the other.
// Only a player's own army is weighed; the armies of computer kings, hired leaders, caravans and scouts keep the pace they had.
import { TROOPS, FOOD_PER_MAN, count, clamp, hash } from './data.js';
import { kitOf, ITEMS, itemOf, horsesIn, put } from './items.js';
import { buyAt } from './market.js';
export const PACK = 300, HORSEKG = 80; // kilos the army carries without any animal; a spare horse
export const BEASTS = { mule: { n: 'بغل', kg: 120, p: 70, d: 'رخيص وموجود بكل مكان' }, camel: { n: 'جمل', kg: 260, p: 150, d: 'بيحمل أكثر من بغلين، وأرخص عند العرب والصحرا' } }, PKS = Object.keys(BEASTS);
export const NAG = 'hs1.2'; // the plain horse that every market has
export const SLOW = .45; // the most that a load can take off the pace
// one man with his arms: a rider's horse takes most of his. The Mongols travel light
const memo = {};
export const manKg = k => { if (memo[k]) return memo[k]; const T = TROOPS[k]; if (!T) return 0; let g = 0; for (const i of kitOf(k)) g += ITEMS[i]?.kg || 0; return memo[k] = Math.max(2, Math.round((4 + g * .6) * (T.kind === 'cav' ? .3 : 1) * (T.cul === 'j' ? .72 : 1))); };
export const bagKg = b => { let g = 0; for (const k in b || {}) { const it = itemOf(k); if (it && it.s !== 'horse') g += (it.kg || (it.s === 'bard' ? it.hv ? 18 : 6 : 2)) * b[k]; } return g; };
export const slowOf = (w, c) => w <= c ? 0 : Math.min(SLOW, .5 * (1 - c / w));
// p: troops, food, goods, pris, pk; bag: what is in his bag
export function weigh(p, bag) {
  let m = 0, foot = 0, cav = 0; for (const k in p.troops) { const n = p.troops[k]; m += manKg(k) * n; if (TROOPS[k]?.kind === 'cav') cav += n; else foot += n; }
  const hs = horsesIn(bag).length, pk = p.pk || {}, a = [m, bagKg(bag), p.food * 1, count(p.goods || {}) * 12, count(p.pris || {}) * 6].map(Math.round), c = [PACK, (pk.mule || 0) * BEASTS.mule.kg, (pk.camel || 0) * BEASTS.camel.kg, hs * HORSEKG], w = a.reduce((x, y) => x + y, 0), cc = c.reduce((x, y) => x + y, 0), n = foot + cav || 1;
  return { w, c: cc, s: slowOf(w, cc), a, k: c, hs, up: (cav + Math.min(foot, hs) * .5) / n * .25 }; // up: what riding adds
}
// what an army eats in a day: men, riders' and spare horses, pack animals, prisoners, and what a crowd wastes, more the larger it is
export const EATS = { horse: .28, mule: .32, camel: .55 }, crowd = n => Math.min(.45, n / 400);
export function rations(p, bag) {
  let n = 0, cav = 0; for (const k in p.troops) { n += p.troops[k]; if (TROOPS[k]?.kind === 'cav') cav += p.troops[k]; } const pk = p.pk || {}, hs = bag ? horsesIn(bag).length : 0;
  const a = [n * FOOD_PER_MAN, (cav + hs) * EATS.horse, (pk.mule || 0) * EATS.mule + (pk.camel || 0) * EATS.camel, count(p.pris || {}) * FOOD_PER_MAN * .5], s = a.reduce((x, y) => x + y, 0); a.push(s * crowd(n)); return { t: s + a[4], a, n: [n, cav + hs, (pk.mule || 0) + (pk.camel || 0), count(p.pris || {})] };
}
// where each is sold and for how much. Camels: in dry country, with the Arabs, and dearer in the big towns
export const beastP = (q, k, pf = 1) => { const B = Object.hasOwn(BEASTS, k) ? BEASTS[k] : null; if (!B) return 0; let f = .9 + hash(q.id * 7 + 3, k.length) * .25; if (k === 'mule') f *= q.type === 'village' ? .85 : 1; else if (q.biome === 'dry' || q.cul === 'r') f *= .8; else if (q.type === 'home' || q.type === 'city') f *= 1.35; else return 0; return Math.ceil(B.p * f * pf); };
export const beastS = (q, k) => Math.floor((beastP(q, k) || BEASTS[k].p) * .5);
export const herdTop = p => 8 + count(p.troops);
const keep = new WeakMap();
export const Loads = {
  loadOf(p, now) { let o = keep.get(p); if (!o || now || this.s.t - o.t > 1 || this.s.t < o.t) keep.set(p, o = { t: this.s.t, ...weigh(p, this.s.players[p.pid]?.bagI) }); return o; },
  eatOf(p) { return rations(p, this.s.players[p.pid]?.bagI); },
  // a world from before food ran out faster: everyone goes on with some days of it
  giftFood() { for (const k in this.s.parties) { const p = this.s.parties[k]; if (p.kind === 'player') p.food = Math.max(p.food, Math.min(this.bag(p), this.eatOf(p).t * 4)); } },
  beast(p, r, q, m, say) { if (q && m.k === 'horse') { const c = buyAt(this.map.places[q.id], itemOf(NAG), this.pf(q)), pl = this.s.players[p.pid]; if (r.gold < c) return say('المال ما بيكفي'); if (count(pl.bagI) >= this.bagMax(p)) return say('الشنطة مليانة'); r.gold -= c; put(pl.bagI, NAG); return; } const k = PKS.includes(m.k) ? m.k : null, n = clamp(m.n | 0, -50, 50); if (!q || !k || !n) return; const mp = this.map.places[q.id], pk = p.pk ??= {}, B = BEASTS[k];
    if (n < 0) { const c = Math.min(-n, pk[k] || 0); if (!c) return; const g = beastS(mp, k) * c; pk[k] -= c; if (!pk[k]) delete pk[k]; r.gold += g; return say(`بعت ${c === 1 ? `ال${B.n}` : c} بـ${g} دينار`, 'ok'); }
    const c = beastP(mp, k, this.pf(q)); if (!c) return say(`ما في ${k === 'camel' ? 'جمال' : 'بغال'} للبيع هون`); const top = herdTop(p) - count(pk); if (top <= 0) return say('ما في رجال يسوقوا حيوانات أكثر. كبّر جيشك أول'); const d = Math.min(n, top, Math.floor(r.gold / c)); if (d <= 0) return say('المال ما بيكفي'); r.gold -= d * c; pk[k] = (pk[k] || 0) + d; },
  // beaten: half of the animals, rounded up, go to whoever won if he is a player
  loseHerd(p) { const o = {}; for (const k of PKS) { const n = Math.ceil((p.pk?.[k] || 0) / 2); if (n) { o[k] = n; p.pk[k] -= n; if (!p.pk[k]) delete p.pk[k]; } } return o; },
  gainHerd(p, o) { if (!p?.pid || !count(o)) return 0; const pk = p.pk ??= {}; let g = 0; for (const k of PKS) { const n = Math.min(o[k] || 0, Math.max(0, herdTop(p) - count(pk))); if (n > 0) { pk[k] = (pk[k] || 0) + n; g += n; } } return g; },
  // a world from before the weights: each army gets the mules it needs to go on almost as before
  giftHerd() { for (const k in this.s.parties) { const p = this.s.parties[k]; if (p.kind !== 'player' || p.pk) continue; p.pk = {}; const o = weigh(p, this.s.players[p.pid]?.bagI), n = clamp(Math.ceil((o.w * .85 - o.c) / BEASTS.mule.kg), 1, 14); p.pk.mule = n; } },
};
