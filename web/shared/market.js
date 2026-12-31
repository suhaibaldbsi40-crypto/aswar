// What each place is known for, what things cost there, and the smith's bench: making arms from parts, melting them down, changing their balance.
import { DAY, GOODS, GIDS, count, clamp, hash } from './data.js';
import { ITEMS, IIDS, SELL, BUY, WEARS, isW, itemOf, itemKey, put } from './items.js';
// ---- places
export const VILW = { fish: 'قرية السمك', wood: 'قرية الخشب', wheat: 'قرية القمح', wool: 'قرية الصوف', fur: 'قرية الفرو', honey: 'قرية العسل', oil: 'قرية الزيت', salt: 'قرية الملح', iron: 'قرية الحديد', cloth: 'قرية القماش', spice: 'قرية البهارات' };
const LAND = { green: ['wood', 'wheat', 'honey', 'wool', 'iron'], snow: ['fur', 'wood', 'iron', 'wool', 'salt'], dry: ['oil', 'salt', 'wheat', 'spice', 'cloth', 'iron'] };
// each village lives off one thing: those by the water fish, the rest work what their land gives, as evenly as can be
export function produce(P, height, forest) {
  const V = P.filter(p => p.type === 'village'), wet = p => { for (let d = 12; d < 200; d += 12) for (let a = 0; a < 6.28; a += .4) if (height(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d) < 0) return d; return 999; }, n = {};
  const S = V.map(p => [wet(p), p]).sort((a, b) => a[0] - b[0]); for (const [d, p] of S.slice(0, 4)) if (d < 190) p.prod = 'fish'; for (const p of V) if (!p.prod && forest(p.x, p.z) > .55 && (n.wood || 0) < 3) { p.prod = 'wood'; n.wood = (n.wood || 0) + 1; }
  for (const p of V) if (!p.prod) { const L = LAND[p.biome] || LAND.green, k = L.slice().sort((a, b) => (n[a] || 0) - (n[b] || 0) || hash(p.id, L.indexOf(a)) - hash(p.id, L.indexOf(b)))[0]; p.prod = k; n[k] = (n[k] || 0) + 1; }
}
export const CATS = { blade: 'السيوف', axe: 'الفؤوس والدبابيس', pole: 'الرماح', bow: 'الأقواس', shield: 'التروس', armor: 'الدروع', horse: 'الخيل' }, CATK = Object.keys(CATS), HOMEOF = { r: 'blade', j: 'horse', b: 'armor', s: 'axe', m: 'bow' };
export const catOf = it => WEARS.includes(it.s) ? 'armor' : it.s === 'horse' || it.s === 'bard' ? 'horse' : it.s === 'shield' ? 'shield' : it.s === 'bow' ? 'bow' : it.s === 'pole' || it.s === 'glv' ? 'pole' : ['axe', 'axe2', 'mace'].includes(it.m) ? 'axe' : 'blade';
// a town is known for what its people make best and for one craft of its own; a castle for its own craft
export const own = p => { const L = CATK.filter(c => c !== HOMEOF[p.cul]); return L[hash(p.id * 13 + 5, 31) * L.length | 0]; };
export const known = p => p.type === 'village' ? [] : p.type === 'castle' ? [own(p)] : [HOMEOF[p.cul], own(p)];
export const fameOf = p => p.type === 'village' ? VILW[p.prod] || '' : 'أرخص مكان لل' + known(p).map(c => CATS[c]).join(' و').replace(/^ال/, '');
export const gearF = (p, it) => { const c = catOf(it); return known(p).includes(c) ? .70 + hash(p.id, 71) * .08 : .90 + hash(p.id * 5 + CATK.indexOf(c), 23) * .42; };
export const buyAt = (p, it, pf = 1) => Math.ceil(it.p * BUY * pf * gearF(p, it)), sellAt = (p, it) => Math.max(1, Math.floor(it.p * SELL * clamp(gearF(p, it), .8, 1.2) * (p.type === 'village' ? .9 : 1)));
export const dearW = f => f < .86 ? ['رخيص هون', 'g'] : f > 1.14 ? ['غالي هون', 'b'] : null;
// goods: a village sells its own at half price; elsewhere each place has a price of its own that moves with what is bought and sold
export function goodsOf(p, sup) { const o = {}; GIDS.forEach((k, i) => { const h = hash(p.id * 3 + 1, i * 7 + 2), mine = p.prod === k; if (!mine && (p.type === 'castle' ? i % 2 : p.type === 'village' ? hash(p.id, i + 50) > .38 : hash(p.id, i + 90) > .82)) return; o[k] = Math.max(3, Math.round(GOODS[k].p * (mine ? .42 + h * .12 : p.type === 'village' ? .72 + h * .5 : .74 + h * .85) * (1 + (sup?.[k] || 0)))); }); return o; }
export const foodF = p => p.prod === 'fish' || p.prod === 'wheat' ? .6 : 1;
// what stands on the stalls today
export function stock(p, day) {
  const l = {}, R = Math.random, v = p.type === 'village', c = p.cul, top = v ? 2 : p.type === 'city' ? 4 : 3, K = known(p), n = v ? 5 : { home: 18, city: 22, castle: 11 }[p.type]; const mine = I => { const m = I.s === 'body' ? I.m : I.s === 'head' ? I.m : ''; return I.s === 'body' ? (m[1] === '_' ? m[0] : '') : 'rsjmb'.includes(m[0]) && m[1] === m[1]?.toUpperCase() ? m[0] : ''; };
  for (let i = 0; i < n; i++) { const w = R(), t = Math.min(top, w < .34 ? 1 : w < .68 ? 2 : w < .91 ? 3 : 4), sp = K.length && R() < .42 ? K[R() * K.length | 0] : null, ow = R() < .78; const L = IIDS.filter(k => { const I = ITEMS[k]; if (I.t !== t || (sp && catOf(I) !== sp)) return false; if (v && (I.x || !['bow', 'pole', 'one', 'horse', ...WEARS].includes(I.s))) return false; const of = mine(I); return !of || !ow || of === c; }); if (L.length) put(l, `${L[R() * L.length | 0]}.${R() < (v ? .5 : .22) ? 1 : R() < .06 ? 3 : 2}`, 1); }
  if (!v) { const L = IIDS.filter(k => ['glv', 'twin'].includes(ITEMS[k].s) && ITEMS[k].t <= top); if (R() < (top > 3 ? .85 : .5)) put(l, `${L[R() * L.length | 0]}.${R() < .4 ? 1 : 2}`, 1); } return l;
}

// ---- the smith's bench
export const MATN = { wood: 'خشب', iron: 'حديد', steel: 'فولاذ', hide: 'جلد' }, MATK = Object.keys(MATN), PART = [['w', 'الوزن', ['خفيف', 'عادي', 'ثقيل']], ['l', 'الطول', ['قصير', 'عادي', 'طويل']], ['e', 'الحدّ', ['حاد', 'عادي', 'متين']]];
export const PARTW = { w: ['أسرع، بس ضربته أخف', '', 'أقوى، بس أبطأ'], l: ['أسرع، بس لازم تقرّب', '', 'بيوصل أبعد، بس أبطأ'], e: ['بيقطع أكثر، بس صدّه أضعف', '', 'بيصدّ وبيكسر التروس أحسن، بس بيقطع أقل'] };
export const matPrice = (g, k) => k === 'wood' ? Math.max(3, Math.round((g?.wood || GOODS.wood.p * 1.15) * .28)) : k === 'iron' ? Math.max(8, Math.round((g?.iron || GOODS.iron.p * 1.15) * .18)) : k === 'hide' ? Math.max(5, Math.round((g?.fur || GOODS.fur.p * 1.15) * .14)) : 0;
export const MAKES = IIDS.filter(k => (isW(ITEMS[k].s) && !ITEMS[k].x) || ITEMS[k].s === 'shield').sort((a, b) => ITEMS[a].t - ITEMS[b].t);
export const tierOf = eff => eff >= 6 ? 4 : eff >= 3 ? 3 : 2, needLv = t => [0, 0, 0, 3, 6][t];
export function makeCost(it, m = '111') {
  const o = {}, a = (k, n) => { if (n > 0) o[k] = (o[k] || 0) + n; }, dw = +m[0] - 1; if (it.s === 'bow') { a('wood', 3 + it.t + dw); a('hide', 1); a('steel', it.t - 2); return o; } if (it.s === 'shield') { a('wood', 2 + it.t + dw); a('hide', 1); a(it.t > 3 ? 'steel' : 'iron', it.t > 2 ? 2 : 1); return o; }
  const n = Math.max(2, { one: 4, pole: 2, great: 6, glv: 4, twin: 6 }[it.s] + dw), st = it.t > 3 ? n : it.t > 2 ? Math.ceil(n / 2) : 0; a('steel', st); a('iron', n - st); a('wood', { one: 1, pole: 3, great: 1, glv: 3, twin: 1 }[it.s]); return o;
}
export function meltOf(it) {
  if (it.s === 'horse') return null; const o = {}, a = (k, n) => { n = Math.floor(n + .01); if (n > 0) o[k] = n; }, f = it.q ? 1 : .7; if (it.s === 'bard') { a(it.hv ? 'iron' : 'hide', it.hv ? 6 * f : 2); return o; } if (WEARS.includes(it.s)) { const big = it.s === 'body' ? 1 : .45, n = (1 + it.t * 1.3) * big * f; if (['cloth', 'pad', 'leather'].includes(it.mat)) a('hide', Math.max(1, n)); else { a(it.t > 3 ? 'steel' : 'iron', Math.max(1, n)); if (it.s === 'body') a('hide', 1); } return o; }
  const c = it.x ? { wood: 3, iron: 2 } : makeCost(it, it.md || '111'); for (const k in c) a(k, Math.max(k === 'iron' || k === 'steel' ? 1 : 0, c[k] * .6 * f)); return o;
}
export const makeE = it => 10 + it.t * it.t * 3, meltE = 5, steelE = 4, tuneE = 10;
export const tuneCost = it => WEARS.includes(it.s) ? (['cloth', 'pad', 'leather'].includes(it.mat) ? { hide: it.t } : { [it.t > 2 ? 'steel' : 'iron']: Math.ceil(it.t / 2) + (it.s === 'body' ? 1 : 0) }) : { [it.t > 2 && it.s !== 'bow' && it.s !== 'shield' ? 'steel' : it.s === 'bow' || it.s === 'shield' ? 'wood' : 'iron']: 1 + (it.t > 2), ...(it.s === 'bow' || it.s === 'shield' ? null : { wood: 1 }) };
export const canTune = it => (isW(it.s) && !it.x) || it.s === 'shield' || WEARS.includes(it.s), tuneParts = it => isW(it.s) ? (it.s === 'bow' ? ['w'] : ['w', 'l', 'e']) : ['w'];
export const smithNeed = lv => 30 + lv * 25;
const ok = m => typeof m === 'string' && /^[012]{3}$/.test(m), has = (M, c) => Object.keys(c).every(k => (M[k] || 0) >= c[k]), take = (M, c, s = -1) => { for (const k in c) { M[k] = (M[k] || 0) + s * c[k]; if (M[k] <= 0) delete M[k]; } };
export const Forge = {
  bench(pl) { const F = pl.forge ??= { lv: 0, x: 0, e: 100, t: this.s.t }; F.e = Math.min(100, F.e + (this.s.t - F.t) / DAY * 100); F.t = this.s.t; pl.mat ??= { wood: 4, iron: 4 }; return F; },
  smithHelp(pl) { let n = 0, who = ''; for (const c of pl.caps) if (!c.led && (c.hurt || 0) <= this.s.t && (c.sk?.smith || 0) > n) { n = c.sk.smith; who = c.n; } return { n, who }; },
  benchView(pl) { const F = this.bench(pl), H = this.smithHelp(pl); return { lv: F.lv, x: F.x, need: smithNeed(F.lv), e: Math.floor(F.e), help: H.n, who: H.who, mat: pl.mat }; },
  smithXp(pl, n, say) { const F = pl.forge; F.x += n; while (F.lv < 10 && F.x >= smithNeed(F.lv)) { F.x -= smithNeed(F.lv); F.lv++; say(`حدادتك صارت ${F.lv}`, 'ok'); } },
  smithMsg(pl, p, r, place, m, say) {
    if (!place || place.type === 'village') return say('الحدّاد بالمدن والقلاع'); const F = this.bench(pl), M = pl.mat, eff = F.lv + this.smithHelp(pl).n, tired = n => F.e < n ? (say('تعبت اليوم. ارتاح شوي وبترجع طاقتك مع الوقت'), true) : false;
    switch (m.t) {
      case 'mbuy': { const k = String(m.k), n = clamp(m.n | 0, 1, 20), c = ['wood', 'iron', 'hide'].includes(k) ? matPrice(this.goodsAt(place), k) * n : 0; if (!c) return; if (r.gold < c) return say('المال ما بيكفي'); if ((M[k] || 0) + n > 200) return say('المخزن مليان'); r.gold -= c; take(M, { [k]: n }, 1); break; }
      case 'steel': { const n = clamp(m.n | 0, 1, 10); let d = 0; while (d < n && has(M, { iron: 3, wood: 1 }) && F.e >= steelE) { take(M, { iron: 3, wood: 1 }); take(M, { steel: 1 }, 1); F.e -= steelE; d++; } if (!d) return F.e < steelE ? tired(steelE) : say('كل قطعة فولاذ بدها 3 حديد و1 خشب'); this.smithXp(pl, d * 3, say); break; }
      case 'melt': { const L = m.L && typeof m.L === 'object' ? m.L : { [String(m.k)]: 1 }; let n = 0; const got = {}; for (const k of Object.keys(L).slice(0, 60)) { const it = itemOf(k), y = it && meltOf(it); if (!y) continue; for (let i = Math.min(L[k] | 0, Object.hasOwn(pl.bagI, k) ? pl.bagI[k] : 0); i > 0; i--) { if (F.e < meltE) break; F.e -= meltE; put(pl.bagI, k, -1); take(M, y, 1); for (const q in y) got[q] = (got[q] || 0) + y[q]; n++; this.smithXp(pl, 3 * it.t, say); } } if (!n) return tired(meltE); say(`طلع معك ${Object.keys(got).map(k => `${got[k]} ${MATN[k]}`).join('، ')}`, 'ok'); break; }
      case 'forge': { const b = MAKES.includes(m.id) ? itemOf(m.id + '.2') : null; if (!b || !ok(m.m)) return; const md = tuneParts(b).length > 1 ? m.m : m.m[0] + '11'; if (b.t > tierOf(eff)) return say(`هاي القطعة بدها حدادة ${needLv(b.t)}`); const c = makeCost(b, md); if (!has(M, c)) return say('المواد ما بتكفي'); if (tired(makeE(b))) return; if (count(pl.bagI) >= this.bagMax(p)) return say('الشنطة مليانة'); take(M, c); F.e -= makeE(b); const x = Math.random() + (eff - b.t * 1.5) * .08, q = x < .22 ? 1 : x < .95 ? 2 : 3, k = itemKey(m.id, md, q); put(pl.bagI, k); say(q === 3 ? `طلعت معك قطعة متقنة: ${itemOf(k).n}` : q === 2 ? `صنعت ${itemOf(k).n}` : `صنعت ${itemOf(k).n}، بس طلعت مش مزبوطة كثير`, 'ok'); this.smithXp(pl, 9 * b.t, say); break; }
      // one part a step lighter, longer, sharper
      case 'tune': { const c0 = m.w ? pl.caps.find(c => c.id === (m.w | 0)) : null, W = m.on ? (m.w ? c0?.wear : pl.wear) : null, s = String(m.on || ''), k = W ? (Object.hasOwn(W, s) ? W[s] : null) : String(m.k), it = itemOf(k); if (!it || !canTune(it) || (!W && !(Object.hasOwn(pl.bagI, k) && pl.bagI[k] > 0))) return; const i = ['w', 'l', 'e'].indexOf(m.p), v = m.v | 0; if (i < 0 || v < 0 || v > 2 || !tuneParts(it).includes(m.p)) return; const md = (it.md || '111').split(''); if (Math.abs(+md[i] - v) !== 1) return; if (it.t > tierOf(eff)) return say(`هاي القطعة بدها حدادة ${needLv(it.t)}`); const c = tuneCost(it); if (!has(M, c)) return say('المواد ما بتكفي'); if (tired(tuneE)) return; take(M, c); F.e -= tuneE; md[i] = v; const n = itemKey(it.id, md.join(''), it.q); if (W) W[s] = n; else { put(pl.bagI, k, -1); put(pl.bagI, n); } say(`صارت: ${itemOf(n).n}`, 'ok'); this.smithXp(pl, 5 * it.t, say); break; }
    }
  },
};
