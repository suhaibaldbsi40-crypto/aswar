// What every kind of soldier looks like: body, what he may wear on his head, what he holds, the colour of his horse.
import { TROOPS, TIDS, SHIELD, HERO_IX, hash } from '../shared/data.js';
import { sideOf } from '../shared/items.js';
const HATS = { levy: ['hCap', 'hStraw', 'hHair', 'hHood', 'hCap'], spear: ['hKettle', 'hBand', 'hKettle', 'hCone'], guard: ['hCone', 'hBand', 'hCone', 'hKettle'], archer: ['hHood', 'hCap', 'hHair', 'hHood'], marks: ['hTurban', 'hWrap', 'hTurban'], rider: ['hWrap', 'hTurban', 'hCone'], knight: ['hGreat', 'hFace', 'hGreat', 'hCone'], hero: ['hHero'], hero2: ['hHero2'], man: ['hTurban', 'hCap', 'hHair', 'hTurban', 'hHood'] };
const LOOK = {
  r_levy: ['r_a', 'rVeil rKef'], r_spear: ['r_b', 'rKef rVeil'], r_guard: ['r_c', 'rSpike rVeil'], r_archer: ['r_a', 'rKef rVeil'], r_marks: ['r_b', 'rVeil rSpike'], r_rider: ['r_b', 'rSpike rVeil'], r_knight: ['r_d', 'rGold'],
  s_levy: ['s_a', 'sFur sHood'], s_spear: ['s_b', 'sSpec sFur'], s_guard: ['s_c', 'sSpec'], s_archer: ['s_a', 'sHood sFur'], s_marks: ['s_b', 'sHood sSpec'], s_rider: ['s_b', 'sSpec'], s_knight: ['s_d', 'sBear'],
  j_levy: ['j_a', 'jHood'], j_spear: ['j_b', 'jWide jSall'], j_guard: ['j_c', 'jSall'], j_archer: ['j_a', 'jWide jHood'], j_marks: ['j_b', 'jSall jWide'], j_rider: ['j_b', 'jSall'], j_knight: ['j_d', 'jArmet'],
  m_levy: ['m_a', 'mCap'], m_spear: ['m_b', 'mNasal mCoif'], m_guard: ['m_c', 'mNasal'], m_archer: ['m_a', 'mCap mCoif'], m_marks: ['m_b', 'mCoif mCap'], m_rider: ['m_b', 'mNasal'], m_knight: ['m_d', 'mCrest'],
  b_levy: ['b_a', 'bScarf'], b_spear: ['b_b', 'bCone bScarf'], b_guard: ['b_c', 'bCrest bCone'], b_archer: ['b_a', 'bScarf'], b_marks: ['b_c', 'bCone bScarf'], b_rider: ['b_b', 'bCone'], b_knight: ['b_d', 'bFace'],
};
for (const k in LOOK) LOOK[k][1] = LOOK[k][1].split(' ');
const BAY = [.30, .175, .108], DUN = [.185, .125, .092], WHITE = [.68, .655, .62], SAND = [.56, .39, .20], CHEST = [.42, .185, .09], BLACK = [.105, .09, .085], GREY = [.43, .425, .43];
export const COAT = [BAY, DUN, WHITE, SAND, CHEST, BLACK];
const COATS = { r: [WHITE, SAND, SAND, CHEST], s: [GREY, BLACK, DUN, GREY], j: [BLACK, DUN, BLACK, BAY], m: [BAY, CHEST, WHITE, BAY], b: [SAND, WHITE, GREY, BAY] };
export const coatOf = (T, id) => { const L = COATS[T?.cul] || COAT; return L[(hash(id, 8) * L.length) | 0]; };
export const bodyOf = id => LOOK[id]?.[0] || TROOPS[id]?.model || 'hero';
export const headOf = (id, model, n) => { const L = LOOK[id]?.[1] || HATS[model]; return L ? L[(hash(n || 1, 21) * L.length) | 0] : null; };
// how a weapon is handled
const CLASS = { pike: 'spear', reed: 'spear', halb: 'glaive', glaive: 'glaive', sword: 'sword', sabre: 'sword', axe: 'sword', mace: 'sword', axe2: 'great', bow: 'bow', long: 'bow', xbow: 'xbow', lance: 'lance' };
export const mesh = k => k; // names in the pack
export function weaponOf(T, mnt, act, hand, wp) { // hand: he has let go of the bow and drawn a blade; wp 1: the blade at his belt
  if (wp === 1) return 'sword';  if (T.jav && (act === 5 || act === 6)) return 'jav'; if (T.kind === 'cav') return T.shot ? (hand ? 'sword' : 'bow') : mnt ? 'lance' : CLASS[T.foot || 'sword']; return CLASS[T.w[0]];
}
export const bare = T => !SHIELD[T.w[1]]; // carries no shield at all
const memo = new Map(), BIG = { axe2: 1 };
export function armsOf(t, w, ns, act, wp) {
  if (wp === 1) { const T = TROOPS[TIDS[t]], s = sideOf(T) || 'sword', k = -t * 2 - (ns ? 1 : 0) - 1; let L = memo.get(k); if (!L) memo.set(k, L = [s, ...(T.shot ? [T.w[0] === 'xbow' ? 'bolts' : 'quiver'] : ns || !SHIELD[T.w[1]] ? [] : [T.w[1]])]); return L; }
  const k = t * 64 + (ns ? 1 : 0) + (act === 6 ? 2 : 0) + ({ jav: 4, sword: 8, great: 12, spear: 16, lance: 20, bow: 24, xbow: 28, glaive: 32 }[w] || 0); let L = memo.get(k); if (L) return L; const T = TROOPS[TIDS[t]], sh = ns || !SHIELD[T.w[1]] ? [] : [T.w[1]];
  if (w === 'jav') L = act === 6 ? sh : ['jav', ...sh]; else if (w === 'bow') L = [T.w[0], 'quiver']; else if (w === 'xbow') L = ['xbow', 'bolts']; else if (w === 'lance') L = ['lance', ...sh]; else if (T.kind === 'cav') L = [T.shot ? 'sabre' : T.foot || 'sword', ...(T.shot ? ['quiver'] : sh)]; else L = BIG[T.w[0]] ? [T.w[0]] : [T.w[0], ...sh]; memo.set(k, L); return L;
}
export const plain = id => id.includes('_') ? (LOOK[id] ? TROOPS[id].model : id) : id;
