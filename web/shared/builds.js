// What a ruler builds inside his castles and towns: seven buildings, three levels each, one at a time in every place.
import { DAY, PLACE, HORDE, clamp } from './data.js';
const R = Math.random;
export const TOP = 3;
// c: price of each level, t: game days each takes
export const BLD = {
  bar: { n: 'الثكنة', ic: 'men', c: [200, 360, 600], t: [1.5, 2.5, 4], s: 'جيشك بيكبر', up: l => `جيشك +${l * 5} جنود` },
  drill: { n: 'ساحة التدريب', ic: 'recruit', c: [140, 250, 420], t: [1.2, 2, 3.2], s: 'متطوعين أكثر وبيجوا أسرع', up: l => `المتطوعين هون +${l * 30}%` },
  farm: { n: 'المزارع', ic: 'rise', c: [160, 290, 480], t: [1.2, 2, 3.2], s: 'أكل كل يوم لجيشك وين ما كان', up: l => `+${l * 2} أكل باليوم لجيشك` },
  gran: { n: 'مخزن الحبوب', ic: 'food', c: [120, 210, 360], t: [1, 1.8, 3], s: 'بتصمد بالحصار أكثر', up: l => `المخزن بيوسع +${l * 40}%` },
  trade: { n: 'دار التجّار', ic: 'gold', c: [240, 430, 720], t: [1.5, 2.5, 4], s: 'دخل أكثر من هالمكان', up: l => `دخل المكان +${l * 20}%` },
  bath: { n: 'الحمّام', ic: 'heal', c: [150, 270, 450], t: [1.2, 2, 3.2], s: 'الناس بيرضوا أكثر، والانقلاب أبعد', up: l => `رضا الناس +${l * 5}` },
  wall: { n: 'تدعيم البوابة', ic: 'keep', c: [180, 320, 540], t: [1.5, 2.5, 4], s: 'باب أقوى بكل حصار، وبيضل بعده', up: l => `الباب أقوى +${l * 15}%` },
};
export const BIDS = Object.keys(BLD);
export const lvOf = (q, k) => Math.min(TOP, q.bl?.[k] | 0);
export const Builds = {
  foodTop(q) { return Math.round(PLACE[q.type].foodMax * (1 + .4 * lvOf(q, 'gran'))); },
  poolTop(q) { return PLACE[q.type].pool * (1 + .3 * lvOf(q, 'drill')); },
  farms(r) { let n = 0; for (const q of this.P) if (q.bl && !q.siege && q.owner === r.id) n += 2 * lvOf(q, 'farm'); return n; },
  buildSpeed(q) { const r = this.realm(q.owner), pl = r?.pid && this.s.players[r.pid]; return 1 + .15 * (pl ? this.best(pl, 'build') : 0); },
  // what the owner reads inside
  blView(q) { const o = { j: q.blj ? { k: q.blj.k, left: Math.ceil(q.blj.t / this.buildSpeed(q)), p: Math.round((1 - q.blj.t / q.blj.T) * 100) / 100 } : null, v: 1 / this.buildSpeed(q) }; for (const k of BIDS) o[k] = lvOf(q, k); return o; },
  startBuild(q, r, k, say) {
    const B = typeof k === 'string' && Object.hasOwn(BLD, k) ? BLD[k] : null; if (!B || !q || q.type === 'village') return;
    if (q.owner !== r.id) return say('المباني لصاحب المكان بس'); if (q.siege) return say('المكان محاصر، ما في بناء هلأ'); if (q.blj) return say(`خلّص ${BLD[q.blj.k].n} أول، كل مكان بيبني إشي واحد بالمرّة`);
    const l = lvOf(q, k); if (l >= TOP) return say(`${B.n} وصل آخر مستوى`); if (r.gold < B.c[l]) return say(`${B.n} بيكلّف ${B.c[l]} دينار، والمال ما بيكفي`);
    r.gold -= B.c[l]; q.blj = { k, t: B.t[l] * DAY, T: B.t[l] * DAY }; say(`بلّش بناء ${B.n}`, 'ok'); this.touch(q); return true; },
  buildTick(d) { for (const q of this.P) {
    if (q.blj && !q.siege) { q.blj.t -= d * this.buildSpeed(q); if (q.blj.t <= 0) { const k = BLD[q.blj.k] ? q.blj.k : null; delete q.blj; if (k) { (q.bl ??= {})[k] = Math.min(TOP, lvOf(q, k) + 1); if (q.owner) this.tellRealm(q.owner, `خلص بناء ${BLD[k].n} بـ${q.name}: ${BLD[k].up(q.bl[k])}`, 'in'); } this.touch(q); } }
    // computer kings build too, slowly, from what they can spare, and never to the top
    else if (q.owner && !q.siege && !q.blj && q.type !== 'village' && R() < d / DAY * .05) { const r = this.realm(q.owner); if (r?.kind !== 'ai') continue; const L = BIDS.filter(k => lvOf(q, k) < (k === 'bar' ? 1 : 2)), k = L[R() * L.length | 0]; if (!k || r.gold < BLD[k].c[lvOf(q, k)] + 300) continue; this.startBuild(q, r, k, () => {}); } } },
  // a place taken by force: unfinished work is lost, and its highest building loses a level
  sackBuilds(q) { const had = !!q.blj; delete q.blj; if (!q.bl) return had ? '' : null; let top = null; for (const k of BIDS) if (lvOf(q, k) > (top ? lvOf(q, top) : 0)) top = k; if (!top) return null; if (--q.bl[top] <= 0) delete q.bl[top]; return BLD[top].n; },
};
